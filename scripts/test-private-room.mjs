#!/usr/bin/env node
// test-private-room — THE PERSON'S TALK WITH ONE MEMBER OF A TEAM, READ FROM THAT MEMBER'S OWN CHAT (row B-5418, 主开发 r18284 / r18288, lane bl-design; src/private-room.js, src/server/private-rooms.js).
// In this process, the product's own: the converters of the chats, the transcript service over files in a home of its own, the reader. The records in a person's place are the measured ones of scripts/fixtures/message-origin.
// Stood in for: the records of the small group (the message groups' own, and the hub's wiring: test-team-room ⑬), a machine that does not answer, the sender of what a person types and the road that starts a chat again (⑩).
//   ① what of a chat is talk, and which words answer it: the list, and the same from the file · ② a page, and the ones before it · ③ a chat that runs: its list, and the file above it · ④ a chat that was cleared
//   ⑤ what the member reported there · ⑥ what cannot be read is said · ⑦ a program that gives a list alone is asked for pieces of it · ⑧ from when on, and how long a line may be
//   ⑨ read by a conversation of the team · ⑩ what the person writes there is typed in that chat, and starts it · ⑪ what is typed while it works, a picture without a word, what was taken back · ⑫ a chat in which the person typed nothing for long
// Run: node scripts/test-private-room.mjs
import { scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J } from './layout-dup-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const HOME = scratchHome('proom-home'); process.env.HOME = HOME;   // before the first of the product's files: where Codex keeps its records is read as its module loads
const require = createRequire(import.meta.url), at = (f) => path.join(REPO, f), load = (f) => require(at(f)), text = (f) => fs.readFileSync(at(f), 'utf8');
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) }), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
const PF = 'src/private-room.js', RF = 'src/server/private-rooms.js', ROOM = load(PF), READS = load(RF), N = load('src/normalizers.js'), { SessionMessages } = load('src/session-store.js'), { CodexSessionMessages } = load('src/codex-session-store.js');
const M = mutantCopies('private-room', REPO), cut = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
/** the reader with `own` in the place of its rules */
const under = (own) => { const was = [PF, RF].map((x) => [at(x), require.cache[at(x)]]); try { require.cache[at(PF)] = { id: at(PF), filename: at(PF), loaded: true, exports: own, children: [], paths: [] }; delete require.cache[at(RF)]; return require(at(RF)); } finally { for (const [k, m] of was) if (m) require.cache[k] = m; else delete require.cache[k]; } };
const svc = load('src/transcript-service.js').createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => (s && s.backend === 'codex' ? new CodexSessionMessages(s, undefined, {}) : new SessionMessages(s, undefined, {})), hosts: null });

const CWD = '/w/vsproj', NOON = Date.UTC(2026, 11, 20, 12), MIN = 60e3, when = (m) => NOON + m * MIN, iso = (m) => new Date(when(m)).toISOString();
let made = 0; const newId = () => `${String(++made).padStart(8, '0')}-0000-4000-8000-000000000000`;
/** the records of a chat of each program, as its file has them; `m`: minutes past noon */
const claude = {
  typed: (m, words, more) => ({ type: 'user', promptSource: 'sdk', uuid: `u-${++made}`, timestamp: iso(m), message: { role: 'user', content: [{ type: 'text', text: words }] }, ...more }),
  says: (m, words) => ({ type: 'assistant', uuid: `a-${++made}`, timestamp: iso(m), message: { id: `m-${made}`, role: 'assistant', model: 'x', content: [{ type: 'text', text: words }] } }),
  tool: (m) => { const id = `t-${++made}`; return [{ type: 'assistant', uuid: `a-${id}`, timestamp: iso(m), message: { id: `m-${id}`, role: 'assistant', model: 'x', content: [{ type: 'tool_use', id, name: 'Bash', input: { command: 'ls' } }] } }, { type: 'user', uuid: `r-${id}`, timestamp: iso(m), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'quay' }] } }]; },
  file: (id, recs) => { const dir = path.join(HOME, '.claude', 'projects', '-w-vsproj'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `${id}.jsonl`), recs.map((r) => J({ ...r, sessionId: id })).join('\n') + '\n'); },
};
const codex = {
  item: (m, role, words, more) => ({ timestamp: iso(m), type: 'response_item', payload: { type: 'message', role, id: `i-${++made}`, content: [{ type: role === 'user' ? 'input_text' : 'output_text', text: words }], ...more } }),
  typed: (m, words) => codex.item(m, 'user', words), says: (m, words) => codex.item(m, 'assistant', words),
  file: (id, recs) => { const dir = path.join(HOME, '.codex', 'sessions', '2026', '12', '20'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `rollout-2026-12-20T12-00-00-${id}.jsonl`), [{ timestamp: iso(-1), type: 'session_meta', payload: { id, cwd: CWD } }, ...recs].map((r) => J(r)).join('\n') + '\n'); },
};
const listOf = (backend, recs, id = 'x') => { const mm = N.createMessageManager(backend, 'w-1', { threadId: id }); mm.convertHistory(recs); return mm.messages; };
const fixture = (f) => text(`scripts/fixtures/message-origin/${f}`).trim().split('\n').map((l) => JSON.parse(l));
/** a chat that runs, its list loaded */
const running = (id, messages, backend = 'claude') => new Map([['w-1', { backend, backendSessionId: id, claudeSessionId: id, cwd: CWD, _historyLoaded: true, _normalizer: { messages } }]]);
const rep = (m, words) => ({ id: `r-${m}`, vendorId: `r-${m}`, at: when(m), author: { id: 'one', name: 'name-b' }, text: words, mentions: [], raw: { kind: 'message', report: true } });
/** the reader of one member's room; `said`: what it wrote into the journal */
const said = []; const room = ({ R = READS, ids, backend = 'claude', since = 0, spans = [[since, Infinity]], live = new Map(), reports = [], S = svc, place = { cwd: CWD, host: null }, textMax, archived = false, ended = false, more = {} } = {}) => R.create({ aloneAt: (g) => (g === 'g-0000000a' ? { id: g, backend, member: String(ids[0]), name: 'name-b', spans, archived, ended, ids: ids.map((x) => (Array.isArray(x) ? x : [x, Infinity])) } : null),
  readGroup: ({ before, limit }) => ({ ok: true, group: { id: 'g-0000000a' }, records: reports.filter((r) => before === null || r.at < before).slice(-limit) }), transcripts: S, sessions: () => live, placeOf: async () => place, ...(textMax ? { textMax } : {}), warn: (m) => said.push(m), ...more });
const read = (o, q = {}) => room(o).read({ group: 'g-0000000a', limit: 100, ...q });
/** a page as a person reads it: the minute, who, the words, what stands beside them */
const lines = (p) => p.records.map((r) => `${(r.at - NOON) / MIN} ${r.raw.report ? 'report' : r.raw.words ? 'it' : 'me'}: ${r.text}${['stopped', 'behind', 'newest', 'cut'].filter((k) => r.raw[k]).map((k) => ` [${k}]`).join('')}${r.raw.quote ? ' [quote]' : ''}${r.raw.pictures ? ` [${r.raw.pictures} picture]` : ''}`);
/** …and page by page up to the first, joined → { lines, pages } */
const whole = async (o, limit) => { const R = room(o), pages = []; let before = null; for (let i = 0; i < 40; i++) { const p = await R.read({ group: 'g-0000000a', limit, before }); pages.push(lines(p)); if (!p.more) break; before = p.next; } return { lines: [...pages].reverse().flat(), pages }; };

say('① what of a chat is talk, and which words answer it');
{
  /** each measured record in a person's place, and behind each one line of the agent's that names it */
  const woven = (recs, S, nameOf, stamp) => recs.flatMap((r, i) => [stamp(r, 2 * i), S.says(2 * i + 1, `after ${nameOf(r)}`)]);
  const cl = woven(fixture('claude-user-records.jsonl'), claude, (r) => r.uuid, (r, m) => ({ ...r, timestamp: iso(m) })), cx = woven(fixture('codex-user-items.jsonl'), codex, (r) => r.payload.id, (r, m) => ({ ...r, timestamp: iso(m) }));
  const brief = (turns) => turns.map((t) => `${t.text.split('\n')[0].slice(0, 40)} | ${t.said ? t.said.text : '-'}${t.stopped ? ' [stopped]' : ''}${t.quote ? ' [quote]' : ''}${t.pictures ? ' [picture]' : ''}`);
  const WANT = { cl: ['mo-typed-1', 'mo-tray-answer-1', 'mo-noturn-imagesource', 'mo-noturn-skill', 'mo-noturn-nudge', 'mo-typed-2'], cx: ['cx-noturn-goal', 'cx-typed-framelike', 'cx-typed-2'] }, words = (turns) => turns.map((t) => (t.said ? t.said.text : '-').replace('after ', ''));
  const a = ROOM.turnsOf(listOf('claude', cl)), b = ROOM.turnsOf(listOf('codex', cx));
  ok(same(words(a), WANT.cl) && a[1].quote.includes('Install the virtual sound card') && !a[1].text.includes('For you reply') && a[2].pictures === 1 && a[3].stopped === true && a[5].until === Infinity, 'Claude\'s list: what the person typed and answered to a question, and nothing a command, the program, VibeSpace or another conversation put there; the words behind the program\'s own lines are its turn\'s still', brief(a));
  ok(same(words(b), WANT.cx) && a.length === 6 && b.length === 3, 'Codex\'s list: the same', brief(b));
  const reply = load('src/inbox-reply.js').composeReply({ id: 'ut-1a2b3c4d5e', createdAt: NOON, urgency: 'high', text: 'Which berth is it?', detail: 'North or south\n\nBoth are free.', options: ['North', 'South'] }, 'The north one'), asked = (R) => (R.turnsOf([{ role: 'user', content: [{ type: 'text', text: reply }], ts: NOON }])[0] || {}).quote;
  const plain = asked(ROOM), filed = asked(cut(PF, 'quote: askedOn(ans.quote)', 'quote: ans.quote', 'as-the-agent-reads-it')); ok(plain === 'Which berth is it?\nNorth or south\n\nBoth are free.' && /^filed .+urgency high/.test(filed), 'above an answer stands the question as it was asked. RED (as its agent reads it): when it was filed, and how urgent', { plain, filed });
  const cid = newId(), xid = newId(); claude.file(cid, cl); codex.file(xid, cx);
  const fromFile = [await read({ ids: [cid] }), await read({ ids: [xid], backend: 'codex' })], fromList = [await read({ ids: [cid], live: running(cid, listOf('claude', cl, cid)) }), await read({ ids: [xid], backend: 'codex', live: running(xid, listOf('codex', cx, xid), 'codex') })];
  for (const [i, who] of ['Claude', 'Codex'].entries()) ok(same(lines(fromFile[i]), lines(fromList[i])) && fromFile[i].records.length === [12, 6][i] && !fromFile[i].more && !fromFile[i].unread && !fromList[i].unread, `${who}'s chat, stopped, is read from its file: line by line what its list says`, { file: lines(fromFile[i]), list: lines(fromList[i]) });
  ok(fromList[0].records.every((r) => typeof r.raw.card === 'string') && fromFile[0].records.every((r) => !('card' in r.raw)) && new Set(fromFile[0].records.map((r) => r.id)).size === 12, 'a line names its card where the chat has one to go to; each has an id of its own');

  // what ends an answer, and what does not: by the list and by the file
  const NOTE = fixture('claude-user-records.jsonl').find((r) => r.uuid === 'mo-note-1'), rec = (u, m) => ({ ...fixture('claude-user-records.jsonl').find((r) => r.uuid === u), timestamp: iso(m), uuid: `${u}-${++made}` });
  const T = [
    ['VibeSpace\'s note at the turn\'s end: what is said behind it is no answer', ['the pumps?', 'They run.', NOTE.uuid, 'Status set.'], 'They run.'],
    ['a note before any words ends nothing', ['the pumps?', NOTE.uuid, 'They run.', NOTE.uuid, 'Status set.'], 'They run.'],
    ['a continue after a limit goes on with it', ['the pumps?', 'Looking.', 'mo-auto-resume-1', 'They run.'], 'They run.'],
    ['so does a compaction', ['the pumps?', 'Looking.', 'mo-compact-1', 'They run.'], 'They run.'],
    ['a message of another conversation begins something else', ['the pumps?', 'They run.', 'mo-peer-group', 'Told it.'], 'They run.'],
    ['a command too', ['the pumps?', 'They run.', 'mo-command-1', 'Compacted.'], 'They run.'],
    ['nothing was said yet', ['the pumps?'], null],
  ], chat = (steps) => steps.flatMap((s, m) => (s === 'the pumps?' ? [claude.typed(m, s), ...claude.tool(m)] : s.startsWith('mo-') ? [rec(s, m)] : [claude.says(m, s)]));
  const wordsOf = async (steps, P = ROOM, R = READS) => { const recs = chat(steps), id = newId(); claude.file(id, recs); const l = P.turnsOf(listOf('claude', recs)).map((t) => (t.said ? t.said.text : null)), f = (await read({ R, ids: [id] })).records.filter((r) => r.raw.words).map((r) => r.text); return { list: l[0], file: f[0] || null, n: l.length }; };
  for (const [what, steps, want] of T) { const g = await wordsOf(steps); ok(g.n === 1 && g.list === want && g.file === want, what, g); }
  const any = cut(PF, "if (!who.person || who.why === 'command') return null;", 'if (!who.person) return null;', 'commands-are-talk'); ok(ROOM.turnsOf(listOf('claude', cl)).length === 6 && any.turnsOf(listOf('claude', cl)).length === 7, 'RED (a command is talk): /compact stands in the room as a line of the person\'s');
  const on = await wordsOf(T[0][1], cut(PF, "else if (how === 'words' && open && open.said) shut = true;", '', 'a-note-ends-nothing')); ok(on.list === 'Status set.', 'RED (a note ends nothing): what the agent said about its bookkeeping stands as its answer', on);
  const pic = cut(PF, "if (m.synthetic && m.startsTurn === false) return 'no';", '', 'its-own-line-ends-it'); ok(words(pic.turnsOf(listOf('claude', cl)))[2] === 'mo-typed-picture', 'RED (the program\'s line beside a picture ends the turn): what was said of the picture is not there');
  const all = await wordsOf(T[2][1], ROOM, under(cut(PF, "r.other ? endsBy(r.other) : 'typed'", "'typed'", 'whoever-typed-it'))); ok(all.file === 'Looking.' && all.list === 'They run.', 'RED (the file\'s map is not asked who typed): a continue ends the answer in the file, and not in the list', all);
}

/** `n` turns of the person's, ten minutes apart, `tools` calls in each */
const long = (n, tools = 3, from = 1) => Array.from({ length: n }, (_, i) => { const m = 10 * (from + i); return [claude.typed(m, `ask ${from + i}`), ...Array.from({ length: tools }, () => claude.tool(m + 1)).flat(), claude.says(m + 2, `answer ${from + i}`)]; }).flat();
const talk = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [`${10 * (a + i)} me: ask ${a + i}`, `${10 * (a + i) + 2} it: answer ${a + i}`]).flat();

say('② a page, and the ones before it');
{
  const id = newId(); claude.file(id, long(13)); const p = await read({ ids: [id] }, { limit: 10 }), all = await whole({ ids: [id] }, 10);
  ok(same(lines(p), talk(9, 13)) && p.more === true && p.next === when(90) && p.group.id === 'g-0000000a', 'the newest five turns, whole, and that there are more', { got: lines(p), next: p.next });
  ok(same(all.lines, talk(1, 13)) && all.pages.length === 3, 'page by page up to the first: each turn once, in its place', all.pages.map((x) => x.length));
  const none = await whole({ ids: [id], R: { create: (o) => cut(RF, 'floor: i < found.length ? found[i - 1].at : -Infinity', 'floor: -Infinity', 'no-more-is-said').create(o) } }, 10); ok(same(none.lines, talk(9, 13)), 'RED (it is not said that there are more): the talk begins at the ninth turn', none.lines.length);
  const id2 = newId(); claude.file(id2, [...long(3), ...Array.from({ length: 40 }, (_, i) => [{ type: 'user', uuid: `c-${++made}`, timestamp: iso(100 + i), message: { role: 'user', content: '<command-name>/context</command-name>\n<command-message>context</command-message>\n<command-args></command-args>' } }]).flat()]);
  const far = await whole({ ids: [id2] }, 4); ok(same(far.lines, talk(1, 3)) && far.pages.length < 12, 'behind forty commands the talk is found, some of them a page', far.pages.map((x) => x.length));
  ok((await room({ ids: [id] }).read({ group: 'g-0000000b' })) === null, 'of any other group it says nothing: the groups\' own reader answers');
}

say('③ a chat that runs: its list, and the file above it');
{
  const recs = long(12), id = newId(); claude.file(id, recs); const from = recs.findIndex((r) => r.timestamp === iso(81)), list = listOf('claude', recs.slice(from), id), o = { ids: [id], live: running(id, list) };
  ok(same(lines(await read(o)), talk(1, 12)) && same((await whole(o, 10)).lines, talk(1, 12)), 'its list begins in the middle of the eighth turn: that turn whole, and each once', lines(await read(o)));
  const more = [...list, ...listOf('claude', [claude.typed(130, 'ask 13'), claude.says(132, 'on it')])], o2 = { ids: [id], live: running(id, more) }; ok(same(lines(await read(o2)).slice(-2), ['130 me: ask 13', '132 it: on it']), 'what is not in the file yet stands there from the list');
  // the hub stamped its list forty seconds behind the file
  const late = recs.map((r) => ({ ...r, timestamp: new Date(Date.parse(r.timestamp) + 40e3).toISOString() })).slice(recs.findIndex((r) => r.timestamp === iso(80))), o3 = { ids: [id], live: running(id, listOf('claude', late, id)) }, asked = (p) => p.records.filter((r) => !r.raw.words).map((r) => r.text);
  const want = Array.from({ length: 12 }, (_, i) => `ask ${i + 1}`); ok(same(asked(await read(o3)), want), 'the file has the list\'s first line stamped a little earlier: it stands once', asked(await read(o3)));
  const twice = asked(await read({ ...o3, R: under(cut(PF, 'for (let k = Math.min(own.length, rest.length); k > 0; k--)', 'for (let k = 0; k > 0; k--)', 'no-seam')) })); ok(twice.length === 13 && twice.filter((x) => x === 'ask 8').length === 2, 'RED (the two are laid together as they are): the line stands twice', twice);
  const same2 = [{ text: 'go on', at: 9 }, { text: 'go on', at: 8 }]; ok(same(ROOM.above(same2, [{ text: 'go on', at: 7 }, { text: 'a', at: 6 }]).map((t) => t.at), [6]) && ROOM.above(same2, [{ text: 'b', at: 7 }]).length === 1 && ROOM.above([], same2).length === 2 && ROOM.above([{ text: 'a', at: 0 }], [{ text: 'a', at: 11 * MIN }]).length === 1, 'told by the words in their order, and only where the two are near in time');
}

say('④ a chat that was cleared');
{
  const [was, now] = [newId(), newId()], old = long(4), fresh = [...old.slice(old.findIndex((r) => r.timestamp === iso(40))), ...long(2, 1, 5)]; claude.file(was, old); claude.file(now, fresh);
  ok(same(lines(await read({ ids: [now, was] })), talk(1, 6)) && same((await whole({ ids: [now, was] }, 4)).lines, talk(1, 6)), 'what was said before stands above, also where the new file has taken a part of it along: each turn once', lines(await read({ ids: [now, was] })));
  const red = lines(await read({ ids: [now, was], R: cut(RF, 'q.before = Math.min(q.before, x.first); if (i <', 'if (i <', 'each-as-it-is') })); ok(red.length === 14, 'RED (the earlier one is read whole): the turn both have stands twice', red.length);
  const next = newId(), o2 = { ids: [next, [was, when(35)]], live: running(next, []) }, up = await read(o2); ok(same(lines(up), talk(1, 3)) && !up.unread, 'the one of before was taken up again as a conversation of its own: what is said there now is not of this room', lines(up));
  const both = await read({ ...o2, R: cut(RF, 'q.before = Math.min(q.before, until);', '', 'without-its-end') }); ok(same(lines(both), talk(1, 4)), 'RED (it is not asked until when it was): both rooms have its new lines', lines(both));
  const empty = newId(), o = { ids: [empty, was], live: running(empty, []) }, p = await read(o); ok(same(lines(p), talk(1, 4)) && !p.unread, 'just cleared, nothing said yet and no record of it: the room is not emptied, and nothing is reported as lost', { got: lines(p), unread: p.unread });
}

say('⑤ what the member reported there');
{
  { const id = newId(); claude.file(id, long(6)); const last = lines(await read({ ids: [id], reports: [rep(61.5, 'One more.')] })).slice(-2); ok(same(last, ['61.5 report: One more.', '62 it: answer 6 [behind] [newest]']), 'the words of the newest turn are marked as that: while it runs, they are not its last', last); }
  const id = newId(); claude.file(id, long(6)); const reports = [rep(5, 'We are three.'), rep(51.5, 'The crane is stuck.'), rep(55, 'It turns again.')], o = { ids: [id], reports };
  const got = lines(await read(o)); ok(same(got, ['5 report: We are three.', ...talk(1, 4), '50 me: ask 5', '51.5 report: The crane is stuck.', '52 it: answer 5 [behind]', '55 report: It turns again.', ...talk(6, 6)]), 'a turn that reported there shows the report, its last words behind a press; the others stand as they are', got);
  const p = await read(o, { limit: 4 }), all = await whole(o, 4); ok(!lines(p).some((l) => l.startsWith('5 ')) && p.more && same(all.lines, got), 'a report older than the page\'s own turns waits for its page: nothing seems to lie between', all.pages);
  const flat = await read({ ...o, R: under(cut(PF, 'filter((r) => r.at >= floor && r.at < before)', 'filter((r) => r.at < before)', 'a-hole-in-it')) }, { limit: 4 }); ok(lines(flat)[0].startsWith('5 report'), 'RED (the page takes all it has): the first report stands right above the newest turns', lines(flat));
  const both = await read({ ...o, R: under(cut(PF, 'reports.list.some((r) => r.at >= t.at && r.at < t.until)', 'false', 'both-of-them')) }); ok(!lines(both).some((l) => l.includes('[behind]')), 'RED (it is not asked): the report and the last words of the same turn stand one below the other');
}

say('⑥ what cannot be read is said');
{
  const id = newId(), gone = newId(), reports = [rep(5, 'We are three.')], none = { gap: null, fp: null, hostFetchError: null }, S = (gapInfo) => ({ ...svc, gapInfo }); claude.file(id, long(3));
  const away = { S: S(async () => ({ ...none, hostFetchError: 'no answer' })), place: { cwd: CWD, host: 'h-1' }, ids: [id], reports }, p = await read(away); ok(p.ok && p.unread === 'machine' && same(lines(p), ['5 report: We are three.']) && !p.more, 'its machine does not answer: the room says so, and shows what was reported', { unread: p.unread, got: lines(p) });
  const q = await read({ ids: [gone], reports }); ok(q.unread === 'no-file' && q.records.length === 1, 'its record is not there any more', q.unread);
  const r = await read({ S: S(async () => ({ ...none, refused: new Error('x') })), ids: [id], reports }), t = await read({ S: S(async () => { throw Object.assign(new Error('ask 1 answer 1'), { code: 'EIO' }); }), ids: [id], reports }); ok(r.unread === 'unreadable' && t.unread === 'unreadable' && r.records.length === 1 && t.records.length === 1 && said.length === 1 && said[0].includes('EIO') && !said[0].includes('answer 1') && !said[0].includes(id), 'it cannot be read: the same, and the journal has the cause without a word of the talk', { r: r.unread, t: t.unread, said });
  const live = running(id, listOf('claude', long(2, 1, 2), id)); live.get('w-1').host = 'h-1'; const u = await read({ ...away, live }); ok(u.unread === 'machine' && same(lines(u).slice(1), talk(2, 3)), 'one that runs shows what its list holds beside it', lines(u));
  const mute = await read({ ...away, R: cut(RF, 'if (x.unread) unread.add(x.unread);', '', 'nothing-is-said') }); ok(!mute.unread, 'RED (it is dropped): the room looks as if nothing was ever said there');
  // …nobody pressed, and the machine it is on holds such looks back (row B-0577): the real reader over a machine that says so, with a copy here and with none
  const TF = 'src/transcript-service.js', over = (TS, fetchTranscript) => ({ place: { cwd: CWD, host: 'h-1' }, reports, S: TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s) => new SessionMessages(s, undefined, {}), hosts: { fetchTranscript } }) }), held = async (h, b, s, { look }) => { look.held = 'hub_act_denied'; }, copy = () => { const x = newId(); claude.file(x, long(3)); return x; };
  const whole3 = lines(await read({ ids: [id], reports })), k = await read({ ...over(load(TF), held), ids: [copy()] }), n = await read({ ...over(load(TF), held), ids: [newId()] }), d = await read({ ...over(load(TF), async () => { throw new Error('no answer'); }), ids: [copy()] });
  ok(k.unread === 'not-looked' && same(lines(k), whole3) && n.unread === 'not-looked' && n.records.length === 1 && d.unread === 'machine' && same(lines(d), whole3), 'nobody looked at its machine: said as that, with what the copy here has beside it, and where there is none; one that does not answer is said beside its copy too', { k: [k.unread, k.records.length], n: [n.unread, n.records.length], d: [d.unread, d.records.length] });
  const quiet = await read({ ...over(cut(TF, ', ...(r.held ? { hostFetchCause: NOT_LOOKED } : {})', '', 'the-copy-says-nothing'), held), ids: [copy()] }); ok(!quiet.unread, 'RED (the reader does not say it where a copy is here): an old copy is shown as if it were all there is', quiet.unread);
  const listed = (more) => ({ ids: [id], reports, S: { ...S(async () => none), page: async () => ({ messages: [], total: 0, ...more }) } }), restarting = { notLoaded: 'transcript_reader_restarting' }, l = await read(listed({ ...restarting, readerCause: 'not-looked' })), m = await read(listed(restarting)), g = await read({ ...listed(restarting), R: cut(RF, 'end.refused || end.notLoaded ? causeOf(end)', 'end.refused ? causeOf(end)', 'not-loaded-is-gone') });
  ok(l.unread === 'not-looked' && m.unread === 'unreadable' && g.unread === 'no-file', 'a list that could not be loaded says why it is empty. RED (that is not asked): its record is called gone', { l: l.unread, m: m.unread, g: g.unread });
  const how = [], asked = { ids: [id], reports, S: S(async (ref, q2) => { how.push([ref.by, !!q2.press]); return none; }) }; await read(asked, { by: 'system:page' }); await read(asked, { by: 'person', press: true }); ok(same(how, [['system:page', false], ['person', true]]), 'whose look it is and whether it was pressed for go to the machine\'s reader', how);
}

say('⑦ a program that gives a list alone');
{
  const id = newId(); claude.file(id, long(150, 9)); const asks = [], S = { ...svc, gapInfo: async () => ({ gap: null, fp: null, hostFetchError: null }), page: async (ref, o) => { const p = await svc.page(ref, o); asks.push({ n: p.messages.length, total: p.total }); return p; } }, sum = () => asks.splice(0).reduce((a, x) => ({ n: a.n + x.n, total: x.total }), { n: 0 });
  const p = await read({ ids: [id], S }, { limit: 20 }), one = sum(); ok(same(lines(p), talk(141, 150)) && p.more && one.n < one.total / 2, 'ten turns of a hundred and fifty: from its end, and not the whole list', { got: lines(p).length, ...one });
  const red = await read({ ids: [id], S, R: cut(RF, 'const PIECE = 400;', 'const PIECE = 1e9;', 'the-whole-list') }, { limit: 100 }), all = sum(); await read({ ids: [id], S }, { limit: 100 }); const piece = sum(); ok(red.records.length === 100 && all.n >= all.total && piece.n < all.n, 'RED (it is asked for whole): fifty turns cost the whole list', { all, piece });
  const w = await whole({ ids: [id], S }, 50); ok(same(w.lines, talk(1, 150)) && w.pages.length === 6, 'page by page up to the first, each turn once', w.pages.map((x) => x.length));
}

say('⑧ from when on, and how long a line may be');
{
  const id = newId(); claude.file(id, long(5)); const o = { ids: [id], since: when(30) }; ok(same(lines(await read(o)), talk(3, 5)) && !(await read(o)).more && same(lines(await read({ ...o, live: running(id, listOf('claude', long(5), id)) })), talk(3, 5)), 'what was said to it before it came into the team is not shown, from the file nor from the list', lines(await read(o)));
  const open = lines(await read({ ...o, R: cut(RF, 'const open = (at) => room.spans.some(([a, b]) => at >= a && at < b), last = room.spans[room.spans.length - 1], q = { open, since: last ? room.spans[0][0] : Infinity', 'const open = () => true, last = room.spans[room.spans.length - 1], q = { open, since: 0', 'from-its-beginning') })); ok(same(open, talk(1, 5)), 'RED (it is not asked since when): the team reads what the person said to it before', open.length);
  // it left the team, and came back: what the person said to it between the two is none of the team's, from the file, from the list, nor for whoever leads
  const id3 = newId(); claude.file(id3, long(6)); const away = { ids: [id3], spans: [[when(15), when(33)], [when(55), Infinity]] }, came = [...talk(2, 3), ...talk(6, 6)], gone = [[when(15), when(31)]], [byFile, byList] = [await read(away), await read({ ...away, live: running(id3, listOf('claude', long(6), id3)) })]; ok(same(lines(byFile), came) && same(lines(byList), came) && !byFile.more, 'it left the team for a while: what was said to it meanwhile stands in its own chat alone', { file: lines(byFile), list: lines(byList) });
  const left = await read({ ids: [id3], spans: gone }), never = await read({ ids: [id3], spans: [] }); ok(same(lines(left), [...talk(2, 2), '30 me: ask 3']) && never.ok && !never.records.length && !never.more, 'it left in the middle of an answer: the room ends there, and the answer that came later is not in it', { left: lines(left), never: lines(never) });
  const all3 = await read({ ...away, R: cut(RF, '.filter((t) => q.open(t.at)), slab', ', slab', 'its-file-has-no-gap') }); ok(lines(all3).length > came.length, 'RED (the file is not asked): the team reads what was said to it while it was of no team', lines(all3)); const late = await read({ ids: [id3], spans: gone, R: cut(RF, 't.said && !open(t.said.at) ? { ...t, said: null } : t', 't', 'its-late-answer') }); ok(lines(late).some((l) => l.includes('answer 3')), 'RED (the answer\'s own time is not asked): it is read there too', lines(late));
  const id2 = newId(); claude.file(id2, [claude.typed(1, 'quay '.repeat(100)), claude.says(2, 'crane '.repeat(100))]); const p = await read({ ids: [id2], textMax: 200 }); ok(p.records.length === 2 && p.records.every((r) => r.raw.cut === true && r.text.length < 200) && (await read({ ids: [id2] })).records.every((r) => !r.raw.cut), 'a line that is too long is cut and says so; its chat has the whole of it', p.records.map((r) => r.text.length));
}

say('⑨ read by a conversation of the team');
{
  const id = newId(); claude.file(id, long(6)); const R = 'g-0000000a', o = { ids: [id], reports: [rep(5, 'We are three.')] }, small = { id: R, what: 'user', of: id, spans: [[0, Infinity]] }, asks = [], who = { rooms: [small] }, S = { ...svc, gapInfo: async (ref, q) => { asks.push(ref.by); if (who.meanwhile) who.rooms = []; return svc.gapInfo(ref, q); } };
  const made2 = (M2 = READS) => { who.rooms = [small]; return room({ ...o, S, R: { create: (deps) => M2.create({ ...deps, roomsFor: () => ({ ok: true, rooms: who.rooms }), roomPage: ({ room: g, limit }) => (who.rooms.some((r) => r.id === g) ? { ok: true, theirs: limit } : { ok: false, code: 'no-room' }) }) } }); };
  const p = await made2().pageFor({ by: 'c-lead', room: R, limit: 4 }), q = await made2().pageFor({ by: 'c-lead', room: R, limit: 4, before: p.next }); ok(p.ok && p.room === small && same([...lines(q), ...lines(p)], talk(3, 6)) && p.more && asks.length > 0 && asks.every((b) => b === 'agent:c-lead'), 'a page of so many lines, and the one before it; the machine it is on is asked in the name of whoever reads', { p: lines(p), q: lines(q), asks });
  const few = await made2().pageFor({ by: 'c-lead', room: R, limit: 40, most: 300 }), rest = await made2().pageFor({ by: 'c-lead', room: R, limit: 40, before: few.next }); ok(few.records.length < 4 && few.more && same([...lines(rest), ...lines(few)], lines(await read(o))), 'of long lines as many as fit; the next page goes on where it ended', { few: lines(few) });
  const other = await made2().pageFor({ by: 'c-lead', room: 'g-0000000b', limit: 7 }); who.meanwhile = true; const gone = await made2().pageFor({ by: 'c-lead', room: R }); ok(other.code === 'no-room' && gone.code === 'no-room', 'any other room is the groups\' to answer; the right went while the record was read: nothing is handed over', { other, gone });
  const late = await made2(cut(RF, 'now = roomsFor(by); if (!now.ok) return now;', 'now = r;', 'asked-once')).pageFor({ by: 'c-lead', room: R }); ok(late.ok && late.records.length > 0, 'RED (asked before the wait alone): another one leads by then, and the one before reads it all');
  // the member was taken out of the team while its record was read: what came after that is not for whoever leads
  const parted = async (M2) => { const base = made2(M2), y = { ...small, spans: [[0, when(35)]] }; who.meanwhile = false; let asked = 0; const S2 = { ...S, gapInfo: async (ref, q) => { asked++; return svc.gapInfo(ref, q); } }, R2 = room({ ...o, S: S2, R: { create: (deps) => (M2 || READS).create({ ...deps, roomsFor: () => ({ ok: true, rooms: [asked ? y : small] }), roomPage: async () => ({ ok: false, code: 'no-room' }) }) } }); void base; return (await R2.pageFor({ by: 'c-lead', room: R, limit: 40 })).records.map((r) => (r.at - NOON) / MIN); };
  const cut1 = await parted(), cut2 = await parted(cut(RF, 'const stands = p.records.filter((m) => is.spans.some(([a, b]) => Number(m.at) >= a && Number(m.at) < b));', 'const stands = p.records;', 'what-was-read-is-shown')); ok(cut1.length > 0 && cut1.every((m) => m < 35) && cut2.some((m) => m >= 35), 'it is taken out of the team while its record is read: what was said after that is not handed over. RED (what was read is shown): it is', { cut1, cut2 });
}

say('⑩ what the person writes there');
{
  const id = newId(), src = newId(), G0 = 'g-0000000a', row = (mode, more) => ({ backend: 'claude', backendSessionId: id, claudeSessionId: id, mode, cwd: CWD, ...more }), turn = () => new Promise((r) => setImmediate(r));
  /** the room of a chat over a sender and a road that say what they were asked; `slow`: a line's file has to be written first, `answers`: what the road says */
  const desk = (o = {}) => {
    const did = [], seen = [], send = (at2, words, q) => { did.push(`typed ${at2} ${words} ${q.origin} ${q.door}`); return o.refused || { ok: true, msgId: q.msgId }; }; send.landing = () => (o.slow ? turn().then(() => did.push('on the disk')) : null);
    const reopen = async (item, by) => { did.push(`start ${item.sessionKey === `claude:${id}`} ${item.sessionName} ${item.cwd} ${by.by}`); await turn(); return o.answers || { ok: true, sessionId: 'w-new' }; };
    const R = room({ ids: [id], live: new Map(), ...o, more: { typeIn: () => (o.booting ? null : send), reopen, now: () => NOON, seen: (g) => seen.push(g) } }); return { did, seen, say: (words, q = {}) => R.say({ group: G0, text: words, by: 'a person', ...q }) };
  };
  const live = new Map([['w-t', row('terminal')], ['w-v', row('chat', { isTmuxView: true })], ['w-c', row('chat')]]), a = desk({ live }), r = await a.say('  is the gate shut?\n'); ok(r.ok && r.msgId === `${NOON}-room` && !('started' in r) && !('aside' in r) && same(a.did, ['typed w-c is the gate shut? room enter']), 'it runs: typed in its chat by that chat\'s own Enter, not in a terminal of the same conversation nor in a view', { r, did: a.did }); ok(same(a.seen, [G0]), 'whoever writes there has seen what stands there', a.seen);
  const b = desk(), rb = await b.say('and the crane?'); ok(rb.ok && rb.started === true && same(b.did, [`start true name-b ${CWD} a person`, 'typed w-new and the crane? room enter']), 'it is stopped: it is started where it worked last, and then has the words', { rb, did: b.did });
  const c = desk({ slow: true }); await c.say('a long one'); ok(same(c.did.slice(1), ['on the disk', 'typed w-new a long one room enter']), 'a long one is on the disk before it is typed', c.did);
  const cmd = desk({ live }), rc = await cmd.say('/compact'), sh = await cmd.say('!ls'); ok(rc.ok && rc.aside === true && cmd.did.length === 2 && sh.ok, 'a command goes the same way, and the answer says that it is not shown in the room', { rc, sh });
  const bare = [['/compact', 'Compacted.'], ['/tmp/list.md is short, why?', 'It was cut.']].map(([t, u], i) => [{ id: `b-${i}`, role: 'user', typed: true, content: [{ type: 'text', text: t }], ts: when(i * 2) }, { id: `s-${i}`, role: 'assistant', content: [{ type: 'text', text: u }], ts: when(i * 2 + 1) }]).flat(), shown = (P) => P.turnsOf(bare).map((t) => t.text);
  ok(same(shown(ROOM), ['/tmp/list.md is short, why?']) && same(shown(cut(PF, 'if (m.typed && localCommandText(textOf(m))) return null;', '', 'its-bare-words')), ['/compact', '/tmp/list.md is short, why?']), 'typed from here it stands as its bare words until the program has written it down: no talk either; a line that begins with a path is. RED (not asked): it stands in the room, and is gone when the chat is read from its file', shown(ROOM));
  const no = async (o, words = 'x', q) => { const d = desk(o), x = await d.say(words, q); return { x, typed: d.did.filter((l) => l.startsWith('typed')).length }; };
  const mode = await no({ answers: { ok: false, code: 'no_mode_fits', why: 'none', i18n: { key: 'Your reply was not sent.' } } }), other = await no({ answers: { ok: false, why: 'its folder is gone' } }), theirs = await no({ answers: { ok: false, why: 'held', i18n: { key: 'words of its own' } } });
  ok(!mode.typed && mode.x.code === 'not-started' && mode.x.i18n.params.name === 'name-b' && mode.x.i18n.then[0].key.startsWith('No permission mode') && other.x.i18n.params.why === 'its folder is gone' && /its folder is gone/.test(other.x.error) && theirs.x.i18n.then[0].key === 'words of its own' && !other.typed && !theirs.typed, 'it was not started: nothing is typed, and it says who and why, in words a page has where there are some', { mode: mode.x, other: other.x });
  const none = [await no({}, ' \n '), await no({ archived: true }), await no({ ended: true }), await no({ live: new Map([['w-t', row('terminal')]]) }), await no({ booting: true }), await no({}, { toString: () => 'x' })]; ok(same(none.map((n) => n.x.code), ['bad-request', 'archived', 'archived', 'in-terminal', 'not-ready', 'bad-request']) && none.every((n) => !n.typed && !n.x.ok), 'nothing written, the room of a member that left, a conversation that is put away, one in a terminal, a hub that still starts: refused by name, nobody is started', none.map((n) => n.x.code));
  const not = await no({ refused: { ok: false, code: 'not_chat', error: 'it is ending', i18n: { key: 'It is ending.' } } }); const blind = desk({ live, refused: { ok: false, error: 'it is ending' } }); await blind.say('x'); ok(!blind.seen.length && not.x.code === 'not-sent' && not.x.error === 'it is ending' && not.x.i18n.key === 'It is ending.' && not.x.started === true && (await room({ ids: [id] }).say({ group: 'g-0000000b', text: 'x' })) === null, 'what its chat refuses is handed on, with the word that it runs now; of any other group it says nothing', not.x);
  const d = desk(), two = await Promise.all([d.say('once'), d.say('once'), d.say('twice')]), again = await d.say('once'); ok(same(two.map((x) => x.code || 'ok'), ['ok', 'on-its-way', 'ok']) && again.ok && d.did.filter((l) => l.startsWith('typed') && l.includes('once')).length === 2, 'the same words pressed again while the first wait are one message; later they are a new one', { two: two.map((x) => x.code || 'ok'), did: d.did });
  /** a copy that waits for its first message shows its source\'s id until then */
  const copy = new Map([['w-copy', { ...row('chat'), _forkRequested: true, _forkSourceId: id }]]), e = desk({ live: copy }); await e.say('x'); ok(e.did.length === 2 && e.did[1].startsWith('typed w-new'), 'a copy of it that has no conversation of its own yet is not it', e.did);
  copy.get('w-copy')._historyLoaded = true; copy.get('w-copy')._normalizer = { messages: [{ id: 'q', role: 'user', typed: true, content: [{ type: 'text', text: 'said to the copy' }], ts: when(1) }] }; claude.file(id, long(1)); ok(same(lines(await read({ ids: [id], live: copy })), talk(1, 1)), '…and what is said to that copy is not read as said to it');
  const byShown = desk({ live: copy, R: cut(RF, 'addressableId(s) === cid', '(s.backendSessionId || s.claudeSessionId) === cid', 'by-the-id-it-shows') }); await byShown.say('x'); ok(same(byShown.did, ['typed w-copy x room enter']), 'RED (by the id it shows): the words go to the copy', byShown.did);
  const first = desk({ live, R: cut(RF, "its.find(([, x]) => x.mode === 'chat') || its[0]", 'its[0]', 'the-first-of-them') }), rf = await first.say('x'); ok(rf.code === 'in-terminal' && !first.did.length, 'RED (the first of them is taken): a member whose chat is open is said to run in a terminal', rf.code);
  const early = desk({ slow: true, R: cut(RF, 'if (landing) await landing;', '', 'before-the-disk') }); await early.say('x'); ok(early.did[1].startsWith('typed'), 'RED (its file is not waited for): it is typed first', early.did);
  const twice = desk({ R: cut(RF, 'going.add(it);', '', 'each-press') }); await Promise.all([twice.say('once'), twice.say('once')]); ok(twice.did.filter((l) => l.startsWith('typed')).length === 2, 'RED (each press is a message): it reads the same words twice', twice.did);
  const put = desk({ ended: true, R: cut(RF, 'if (room.archived || room.ended) return', 'if (room.archived) return', 'whoever-is-put-away') }), rp = await put.say('x'); ok(rp.ok && put.did.length === 2, 'RED (it is not asked whether the conversation is put away): a line in its room brings it back and starts it', put.did);
}

say('⑪ what is typed while it works, a picture without a word, what was taken back');
{
  /** as Claude Code writes them: a line handed into a running turn is an attachment, not a record in a person's place */
  const into = (m, words, more) => ({ type: 'attachment', uuid: `q-${++made}`, timestamp: iso(m), attachment: { type: 'queued_command', prompt: [{ type: 'text', text: words }], commandMode: 'prompt', ...more } }), shot = (m) => claude.typed(m, '', { message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }] } });
  const recs = [claude.typed(10, 'ask 1'), ...claude.tool(11), into(12, 'and the crane?'), into(12.5, 'from another one', { origin: { kind: 'peer', name: 'name-c' } }), into(12.7, '<task-notification>\n<task-id>t</task-id>\n<status>completed</status>\n</task-notification>'), ...claude.tool(13), claude.says(14, 'Both are dry.'), shot(20), claude.says(22, 'A quay.')], id = newId(); claude.file(id, recs);
  const want = ['10 me: ask 1', '12 me: and the crane?', '14 it: Both are dry.', '20 me:  [1 picture]', '22 it: A quay.'], file = await read({ ids: [id] }), list = await read({ ids: [id], live: running(id, listOf('claude', recs, id)) }); ok(same(lines(file), want) && same(lines(list), want), 'typed into a turn that ran, and a picture alone: both stand in the room, read from the file as from the list; what another conversation or the program put into that turn does not', { file: lines(file), list: lines(list) });
  // the messages of a group, handed over into the turn by the person's press: the file has them like a typed line, and the hub's own record says whose they are
  const SP = load('src/sent-provenance.js'), GRP = 'name-c in "quay": the crane is stuck', hid = newId(), hr = [claude.typed(10, 'ask 1'), ...claude.tool(11), into(12, GRP), ...claude.tool(13), claude.says(14, 'Dry.')]; claude.file(hid, hr); const readBoth = async () => [lines(await read({ ids: [hid] })), lines(await read({ ids: [hid], live: running(hid, listOf('claude', hr, hid)) }))];
  const typed0 = await readBoth(), row0 = SP.rowOf(GRP, 'peer', when(12)); SP.setSource((c) => (c === hid ? [row0] : null)); const given = await readBoth(); SP.setSource(null);
  ok(given.every((l) => same(l, ['10 me: ask 1', '14 it: Dry.'])) && typed0.every((l) => l.includes(`12 me: ${GRP}`)), 'the messages of a group that the person had handed over into a running turn are none of the person\'s words, read from the file as from the list; where VibeSpace has no record of it they read as typed', { given, typed0 });
  const map = await svc.fullTurnmap({ backend: 'claude', sessionId: id, cwd: CWD }, path.join(HOME, '.claude', 'projects', '-w-vsproj', `${id}.jsonl`), null); ok(map.length === 1 && !map.some((t) => t.mid || t.picture), 'the chat\'s own map of turns has neither, as before', map);
  const blind = await read({ ids: [id], R: cut(RF, ', { talk: true })', ')', 'the-map-alone') }); ok(!lines(blind).some((l) => /crane|picture/.test(l)), 'RED (the chat\'s map is asked as it is): the line and the picture are missing as soon as the chat is stopped', lines(blind));
  const cid = newId(), cx = [codex.typed(10, 'ask 1'), codex.says(12, 'answer 1'), codex.item(20, 'user', '', { content: [{ type: 'input_image', image_url: 'data:image/png;base64,iVBORw0KGgo=' }] }), codex.says(22, 'A quay.')]; codex.file(cid, cx); const c = await read({ ids: [cid], backend: 'codex' }), cl = await read({ ids: [cid], backend: 'codex', live: running(cid, listOf('codex', cx, cid), 'codex') }); ok(same(lines(c), ['10 me: ask 1', '12 it: answer 1', '20 me:  [1 picture]', '22 it: A quay.']) && same(lines(c), lines(cl)), 'Codex: a picture alone, the same', { file: lines(c), list: lines(cl) });
  // a message of another conversation that is drawn while a turn runs has not ended it: the program goes on with what the person asked
  const card = (role, m, text2, more) => ({ id: `c-${++made}`, role, content: [{ type: 'text', text: text2 }], ts: when(m), ...more }), peer = { originKind: 'peer-message', midTurn: true }, turns = [card('user', 1, 'the pumps?', { typed: true, turnStart: true }), card('assistant', 2, 'Looking.'), card('user', 3, 'name-c: done', peer), card('assistant', 4, 'They run.'), card('assistant', 9, 'Good that it is done.', { turnStart: true })], saidOf = (P) => P.turnsOf(turns).map((t) => t.said.text);
  ok(same(saidOf(ROOM), ['They run.']), 'another conversation writes while it works on the person\'s line: the words behind it still answer the person, those of the next turn do not', saidOf(ROOM)); ok(same(saidOf(cut(PF, "if (how === 'yes' && c.midTurn === true && c.turnStart !== true) rode = true; else if", 'if', 'any-card-ends-it')), ['Looking.']), 'RED (it ends the turn): what was said last on the person\'s line is not in the room'); ok(same(saidOf(cut(PF, "if (rode && c.turnStart === true && c.role !== 'user') end(at);", '', 'and-nothing-does')), ['Good that it is done.']), 'RED (the next turn is not told apart): what it answers the other one stands under the person\'s line');

  // the person took a line back: the file keeps it, with a row that says so
  const two = long(2), kept = two.filter((r) => r.type === 'assistant' && r.timestamp === iso(12)).pop().uuid, taken = two.find((r) => r.timestamp === iso(20)).uuid, back = [...two, { type: 'last-prompt', lastPrompt: 'ask 1', leafUuid: kept, explicit: true, rewound: true, cutUuid: taken }, ...long(1, 1, 3)], bid = newId(); claude.file(bid, back);
  const stands = await read({ ids: [bid] }), run = await read({ ids: [bid], live: running(bid, listOf('claude', back, bid)) }); ok(same(lines(stands), [...talk(1, 1), ...talk(3, 3)]) && same(lines(run), lines(stands)), 'a line that was taken back is in the room no more, whether the chat runs or not', { file: lines(stands), list: lines(run) });
  const all = await read({ ids: [bid], R: cut(RF, 'const cuts = !ref.host &&', 'const cuts = false &&', 'nothing-is-taken-back') }); ok(same(lines(all), talk(1, 3)), 'RED (the file is not asked): it comes back as soon as the chat stops', lines(all));
}

say('⑫ a chat in which the person typed nothing for long');
{
  const id = newId(); claude.file(id, [...long(3), ...Array.from({ length: 4000 }, (_, i) => claude.tool(100 + i / 100)).flat()]); let read2 = 0;   // (each call a card of its own; words that follow words are one)
  const S = { ...svc, gapInfo: async () => ({ gap: null, fp: null, hostFetchError: null }), page: async (ref, o) => { const p = await svc.page(ref, o); read2 += p.messages.length; return p; } }, sum = () => { const n = read2; read2 = 0; return n; };
  const first = await read({ ids: [id], S }, { limit: 10 }), n = sum(); ok(first.ok && first.more && !first.records.length && n < 3600, 'nothing of the person\'s near its end: a bounded part is read, and the page says that there is more', { n, more: first.more });
  const w = await whole({ ids: [id], S }, 10), m = sum(); ok(same(w.lines, talk(1, 3)) && w.pages.length < 6 && m < 4100 + 3600 * w.pages.length, 'the pages before it find what there is, each from where its time stands', { pages: w.pages.map((x) => x.length), m });
  const greedy = await read({ ids: [id], S, R: cut(RF, 'const PIECES_MAX = 8;', 'const PIECES_MAX = 1e9;', 'all-of-it') }, { limit: 10 }); ok(greedy.records.length === 6 && sum() > 4000, 'RED (no bound): one look at the room reads the whole chat', greedy.records.length);
}
report();
