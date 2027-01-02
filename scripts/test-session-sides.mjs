#!/usr/bin/env node
// test-session-sides.mjs — WHOSE FACT IS IT: THE WINDOW'S, OR THE CONVERSATION'S? (row B-0848, unit one). A terminal's own program can go on
// with another conversation in the same window; whoever then changes what the window shows has to know, of every fact kept about it, whether
// it stays. src/session-sides.js is that answer, scripts/fixtures/session-stores.mjs the one for what stands beside the session object. This
// suite holds both to the code, by reading text alone (scripts/lib/session-sides-read.mjs), nothing started and no page:
//   ① every field of src/session-schema.js and every plain name of the session's own literals is in ONE list, and nothing else is ·
//   ② what becomes of it: a field that differs from its side says so with a reason, and only one that differs ·
//   ③ THE RECORD: every name it is written or read by is in the table, and stands on the side of the live field it keeps: the code's own pairs
//      are read off the writers and the restore, and one that names a field on another side is red · ④ the id a start began has ONE writer ·
//   ⑤ every store in memory keyed by a session, a window's name or a socket has a row, and every row its store.
//   RED beside each: a copy of the table with one row moved, or a planted file the detector has to find.
// Run: node scripts/test-session-sides.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { hubFiles, sessionWrites } from './lib/session-writes.mjs';
import { born, recordNames, storesBeside, writesElsewhere } from './lib/session-sides-read.mjs';
import { STORES, RELEASED, NAMED_BY_THE_WINDOW, ON_DISK } from './fixtures/session-stores.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { ok, report } = checker({ whole: true });
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), J = JSON.stringify, none = (l) => l.length === 0;
const S = require(path.join(REPO, 'src/session-sides.js')), { SESSION_FIELDS } = require(path.join(REPO, 'src/session-schema.js'));
const SRC = read('src/session-sides.js'), MC = mutantCopies('session-sides', REPO);
const copy = (from, to, tag) => MC.load('src/session-sides.js', anchored(SRC, from, to, tag), tag);
const CODE = (t) => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');   // a file's text without its comments
const plant = (tag, files) => { const root = scratchDir(`sides-${tag}`); for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); } return root; };

/** Plain names met on a receiver called `session`, or in a literal, that is not the live session. */
const NOT_THE_SESSION = {};
/** Plain names of the live session that are written under another receiver, or born where no three registered fields stand beside them. */
const PLAIN_ELSEWHERE = { tmuxTarget: "a view of a person's own tmux window (src/ws-handler.js)", isTmuxView: "a view of a person's own tmux window (src/ws-handler.js)" };

console.log('— ① EVERY FIELD IN ONE LIST');
const listed = (T) => { const n = new Map(); for (const side of T.SIDES) for (const f of [...T.FIELDS[side], ...T.PLAIN[side]]) n.set(f, [...(n.get(f) || []), side]); return n; };
const lists = (T, fields = Object.keys(SESSION_FIELDS)) => { const l = listed(T), plain = new Set(T.SIDES.flatMap((x) => T.PLAIN[x]));
  return { missing: fields.filter((f) => !l.has(f)), twice: [...l].filter(([, s]) => s.length > 1).map(([f]) => f), dead: [...l.keys()].filter((f) => !plain.has(f) && !(f in SESSION_FIELDS)) }; };
{
  const g = lists(S), n = S.SIDES.map((x) => `${x} ${S.FIELDS[x].length}`).join(', ');
  ok(none(g.missing) && none(g.twice) && none(g.dead) && Object.keys(SESSION_FIELDS).length > 300, `every field of src/session-schema.js stands in one list (${n})`, g);
  const lost = lists(copy(' _begunNot _birthBind ', ' _birthBind ', 'lost')), two = lists(copy('_todos _resumedBy', '_todos _picks _resumedBy', 'two')), grown = lists(S, [...Object.keys(SESSION_FIELDS), '_plantedField']);
  ok(J(lost.missing) === '["_begunNot"]' && J(two.twice) === '["_picks"]' && J(grown.missing) === '["_plantedField"]', 'RED: a field in no list, one in two, and a new one of the schema are each named', { lost, two, grown });
  const lit = born(REPO, Object.keys(SESSION_FIELDS)), plains = new Map(lit.plain), known = new Set(S.SIDES.flatMap((x) => S.PLAIN[x]));
  for (const f of hubFiles(REPO)) for (const m of read(f).matchAll(/\bsession\.([a-z][A-Za-z0-9]*) (?:\|\||\?\?)?= /g)) plains.set(m[1], new Set([...(plains.get(m[1]) || []), f]));
  const gapsOf = (at) => ({ stray: [...at.keys()].filter((k) => !known.has(k) && !NOT_THE_SESSION[k]).sort(), gone: [...known].filter((k) => !at.has(k) && !PLAIN_ELSEWHERE[k]) }), { stray, gone } = gapsOf(plains);
  ok(plains.size >= 25 && none(stray) && none(gone), `every plain name the session is born with or given is in one list too (${known.size})`, { stray: stray.map((k) => `${k} (${[...plains.get(k)].slice(0, 3).join(' ')})`), gone });
  const grew = gapsOf(new Map([...plains, ['plantedName', new Set(['src/x.js'])]])), shrank = gapsOf(new Map([...plains].filter(([k]) => k !== 'cwd')));
  ok(J(grew) === '{"stray":["plantedName"],"gone":[]}' && J(shrank) === '{"stray":[],"gone":["cwd"]}', 'RED: a plain name in no list, and a listed one that nothing gives any more, are each named', { grew, shrank });
}

console.log('— ② WHAT BECOMES OF IT WHEN THE WINDOW GOES ON WITH A CONVERSATION OF ITS OWN');
const WORDS = new Set(['stays', 'empty', 'ended', 'anew', 'owed-again', 'carried', 'released', 'chat']);
const nexts = (T) => { const l = listed(T); return {
  word: [...Object.values(T.SIDE_NEXT), ...Object.values(T.NEXT).map((r) => r[0]), ...Object.values(T.RECORD_ONLY).map((r) => r[1])].filter((w) => !WORDS.has(w)),
  nobody: Object.keys(T.NEXT).filter((f) => !l.has(f)), idle: Object.keys(T.NEXT).filter((f) => l.has(f) && T.NEXT[f][0] === T.SIDE_NEXT[T.sideOf(f)]), bare: Object.keys(T.NEXT).filter((f) => !(String(T.NEXT[f][1] || '').length > 5)) }; };
{
  const g = nexts(S);
  ok(Object.values(g).every(none) && S.nextOf('_accountId') === 'stays' && S.nextOf('_turnState') === 'ended' && S.nextOf('_artifacts') === 'empty' && S.nextOf('_picks') === 'owed-again' && S.nextOf('_poolPin') === 'carried' && S.nextOf('_autoResume') === 'carried' && S.nextOf('_noField') === null,
    `a side says it for all its fields; the ${Object.keys(S.NEXT).length} that differ each say why`, g);
  const w = nexts(copy("_openedThere: ['empty', ", "_openedThere: ['kept', ", 'word')), i = nexts(copy("_openedThere: ['empty', ", "_openedThere: ['stays', ", 'idle'));
  ok(J(w.word) === '["kept"]' && J(i.idle) === '["_openedThere"]', 'RED: a word that is none, and a row that says what its side says already, are named', { w, i });
  const no = nexts(copy("_openedThere: ['empty', ", "_openedNowhere: ['empty', ", 'nobody')), b = nexts(copy("_openedThere: ['empty', ", "_openedThere: ['empty', '', ", 'bare'));
  ok(J(no.nobody) === '["_openedNowhere"]' && J(b.bare) === '["_openedThere"]', 'RED: a row of a field that is in no list, and one with no reason, are named', { no, b });
}
{
  // AN OLDER ONE THAT THE WINDOW GOES ON WITH (step two): whatever a conversation of the window's own is given has a row here too, with its reason, and what is put by of the one before is a name of the record. A field with no row keeps, in silence, what the one before had
  const GIVEN = new Set(['anew', 'owed-again', 'carried']), HAS = new Set(['read', 'none', 'anew', 'stays']), olders = (T) => { const l = listed(T); return { missing: Object.keys(T.NEXT).filter((f) => GIVEN.has(T.NEXT[f][0]) && !Object.hasOwn(T.OLDER, f)), nobody: Object.keys(T.OLDER).filter((f) => !l.has(f)), word: Object.values(T.OLDER).map((r) => r[0]).filter((w) => !HAS.has(w)), bare: Object.keys(T.OLDER).filter((f) => !(String(T.OLDER[f][1] || '').length > 5)), home: T.HOME_KEEPS.filter((r) => !Object.hasOwn(T.RECORD, r)) }; };
  const g = olders(S), kept = new Set(S.HOME_KEEPS.map((r) => S.RECORD[r])), lost = Object.keys(S.OLDER).filter((f) => ['none', 'anew', 'read'].includes(S.OLDER[f][0]) && ['window', 'run'].includes(S.sideOf(f)) && !kept.has(f) && !['_nobody', '_nextWaits', '_begunId', '_begunNot', '_home'].includes(f));
  ok(Object.values(g).every(none) && none(lost), `an older conversation: ${Object.keys(S.OLDER).length} fields, each with what it has there and why; whatever of the window's or of its run is written over for it is put by for the way back (${S.HOME_KEEPS.length})`, { g, lost });
  const gone = olders(copy("  _poolPin: ['none', ", "  _poolMark2: ['none', ", 'older-gone')), odd = olders(copy("  _autoResume: ['read', ", "  _autoResume: ['kept', ", 'older-word')), by = olders(copy("'poolPin', 'autoResume', 'openedMode'", "'poolPins', 'autoResume', 'openedMode'", 'older-home'));
  ok(J(gone.missing) === '["_poolPin"]' && J(gone.nobody) === '["_poolMark2"]' && J(odd.word) === '["kept"]' && J(by.home) === '["poolPins"]', "RED: a field that the window's own is given and that has no row for an older one (it would pay from the pool member of the one before), a word that is none, and a name that no record has, are each named", { gone, odd, by });
}

console.log('— ②b …AND A CHAT, WHERE IT ANSWERS OTHERWISE');
{
  const mine = new Set([...WORDS, 'running']), chats = (T) => { const l = listed(T), without = (f) => (Object.hasOwn(T.NEXT, f) ? T.NEXT[f][0] : T.CHAT_SIDE[T.sideOf(f)] || T.SIDE_NEXT[T.sideOf(f)]); return {
    word: [...Object.values(T.CHAT_SIDE), ...Object.values(T.CHAT).map((r) => r[0]), ...Object.values(T.CHAT_RECORD)].filter((w) => !mine.has(w)), nobody: [...Object.keys(T.CHAT).filter((f) => !l.has(f)), ...Object.keys(T.CHAT_SIDE).filter((x) => !T.SIDES.includes(x)), ...Object.keys(T.CHAT_RECORD).filter((n) => !Object.hasOwn(T.RECORD_ONLY, n))],
    idle: [...Object.keys(T.CHAT).filter((f) => l.has(f) && T.CHAT[f][0] === without(f)), ...Object.keys(T.CHAT_RECORD).filter((n) => Object.hasOwn(T.RECORD_ONLY, n) && T.CHAT_RECORD[n] === T.RECORD_ONLY[n][1])], bare: Object.keys(T.CHAT).filter((f) => !(String(T.CHAT[f][1] || '').length > 5)) }; };
  const g = chats(S), chat = { chat: true }, row = "  _vcs: ['stays', 'the branch of the folder the program works in'],";
  ok(Object.values(g).every(none) && S.nextOf('_turnState', chat) === 'stays' && S.nextOf('_taskRecords', chat) === 'running' && S.recordOf('taskRecords', chat).next === 'running' && S.recordOf('mainAskedAt', chat).next === 'stays' && S.nextOf('_artifacts', chat) === S.nextOf('_artifacts') && S.nextOf('_picks', chat) === S.nextOf('_picks'),
    `the ${Object.keys(S.CHAT).length} fields that a chat answers for otherwise each say why, and none says what it would without its row; for all else a chat is a terminal`, g);
  const [w, n, i, b] = [["['kept', 'the branch of the folder the program works in']", '_vcs', 'word'], ["['stays', 'the branch of the folder the program works in']", '_vcsNowhere', 'nobody'], [`['${S.nextOf('_vcs')}', 'the branch of the folder the program works in']`, '_vcs', 'idle'], ["['stays', '']", '_vcs', 'bare']].map(([to, f, tag]) => chats(copy(row, `  ${f}: ${to},`, 'chat-' + tag)));
  ok(J([w.word, n.nobody, i.idle, b.bare]) === '[["kept"],["_vcsNowhere"],["_vcs"],["_vcs"]]', 'RED: a word that is none, a field in no list, a row that says nothing new, and one with no reason, are each named', { w, n, i, b });
}

console.log('— ③ THE RECORD: A NAME STANDS ON THE SIDE OF ITS LIVE FIELD');
const code = recordNames(REPO);
/** Written through a name this reading cannot follow, each with the record's names it carries. */
const ADOPTED = ['backendSessionId', 'claudeSessionId', 'forkedFrom', 'forkRequested'];   // src/claude-lock-capture.js adoptCapturedId
const HANDED = [
  ['src/ws-create.js', 'adoptCapturedId(', ADOPTED], ['src/server/boot-restore.js', 'adoptCapturedId(', ADOPTED], ['src/server/claude-there.js', 'LC.adoptCapturedId(', ADOPTED], ['src/server/claude-there.js', 'its', ['begunId', 'begunNot']],   // (…`its`: whose that conversation is, src/server/conversation-ops.js begunTold)
  ...['server.js', 'src/server/boot-restore.js', 'src/server/conversation-ops.js', 'src/ws-create.js'].map((f) => [f, f === 'server.js' ? 'f' : 'CALLED.facts(', ['name', 'nameExplicit', 'ownName', 'calledBefore', 'namesGiven']]),   // what it is called: src/server/called.js facts, and the hub's `persist`, which it hands them to
  ['src/server/boot-restore.js', 'inHand.patch', ['poolPin', 'heldPoolOrigin', 'startOwes', 'letGoThreads', 'letGoAt', 'letGoOlder']],   // what a restore changed of the record in its hand
];
const record = (T, c = code) => { const all = new Map(c.names); for (const [, , ns] of HANDED) for (const n of ns) if (!all.has(n)) all.set(n, new Set(['by name']));
  return { stray: [...all.keys()].filter((n) => !T.recordOf(n)).sort(), both: Object.keys(T.RECORD).filter((n) => n in T.RECORD_ONLY),
    nobody: Object.keys(T.RECORD).filter((n) => !T.recordOf(n).side), dead: [...Object.keys(T.RECORD), ...Object.keys(T.RECORD_ONLY)].filter((n) => !all.has(n) && !new RegExp(`\\b(?:m|meta|dm|prev)\\.${n}\\b`).test(RECORD_TEXT)),
    apart: [...c.pairs].flatMap(([n, fs]) => [...fs].filter((f) => T.recordOf(n) && T.sideOf(f) && (T.sideOf(f) !== T.recordOf(n).side || T.nextOf(f) !== T.recordOf(n).next)).map((f) => `${n} / ${f}`)),
    twin: [...c.pairs].filter(([n, fs]) => T.RECORD[n] && !fs.has(T.RECORD[n])).map(([n, fs]) => `${n}: ${T.RECORD[n]}, the code ${[...fs].join(' ')}`),
    unnamed: Object.keys(SESSION_FIELDS).filter((f) => /^(?:session-)?meta$/.test(SESSION_FIELDS[f].persisted || '') && !Object.values(T.RECORD).includes(f) && !KEPT_ELSEWHERE[f]),
    schema: Object.entries(SESSION_FIELDS).flatMap(([f, r]) => { const m = /(?:session-)?meta ([A-Za-z]+)$/.exec(r.persisted || ''); return m && (!T.recordOf(m[1]) || T.recordOf(m[1]).side !== T.sideOf(f)) ? [`${f} / ${m[1]}`] : []; }) }; };
/** What the schema calls kept in the «meta» and is in the WRAPPER's file (`<buffers>/<id>.json`), not in the record. */
const KEPT_ELSEWHERE = { _childPid: "the wrapper's own file", _childIdentity: "the wrapper's own file" };
const RECORD_TEXT = ['src/server/session-stdout.js', 'src/server/boot-restore.js', 'src/server/model-ask.js', 'src/seen-marks.js'].map(read).join('\n');
{
  const g = record(S), handed = code.byName.filter((x) => !HANDED.some(([f, what]) => f === x.file && x.what.startsWith(what))), idle = HANDED.filter(([f, what]) => !code.byName.some((x) => x.file === f && x.what.startsWith(what)));
  ok(none(handed) && none(idle), `every write of the record is read to its names (${code.names.size}), ${HANDED.length} through a name handed on, each a row here`, { handed: handed.map((x) => `${x.file}:${x.line} ${x.what}`), idle });
  ok(code.names.size > 90 && none(g.stray) && none(g.both) && none(g.nobody) && none(g.dead) && none(g.unnamed), `every name of the record is in the table (${Object.keys(S.RECORD).length} with a live field, ${Object.keys(S.RECORD_ONLY).length} with none), none in it that no code knows, and every field the schema calls kept there has its name`, g);
  ok(code.pairs.size > 70 && none(g.apart) && none(g.twin) && none(g.schema), `…and each stands with the field the code keeps under it (${code.pairs.size} pairs read off the writers and the restore, the schema's own words beside them)`, g);
  const both = record(copy("  seenMarks: ['conversation', ", "  begunId: ['conversation', 'empty', 'planted'],\n  seenMarks: ['conversation', ", 'both'));
  ok(J(both.both) === '["begunId"]', 'RED: a name with a row of its own beside its live field is named', both);
  const only = MC.load('src/session-sides.js', anchored(anchored(SRC, "begunNot: '_begunNot', begunId: '_begunId', ", "begunNot: '_begunNot', ", 'begunId loses its field'), "  seenMarks: ['conversation', ", "  begunId: ['conversation', 'empty', 'planted'],\n  seenMarks: ['conversation', ", 'and stands apart'), 'apart');
  ok(J(record(only).apart) === '["begunId / _begunId"]', "RED: the record's name on another side than its live field (as the page before this one had four): the pair is named", record(only));
  const without = record(copy("begunNot: '_begunNot', begunId: '_begunId', ", "begunNot: '_begunNot', ", 'unsaid')), bare = record(copy("msgReachability: '_msgReachability', ", '', 'unnamed')), wrong = record(copy("begunId: '_begunId', ", "begunId: '_begunNot', ", 'twin')), more = record(copy("  seenMarks: ['conversation', ", "  neverKept: ['conversation', 'empty', 'planted'],\n  seenMarks: ['conversation', ", 'dead'));
  ok(J([without.stray, without.schema]) === '[["begunId"],["_begunId / begunId"]]' && J([bare.stray, bare.unnamed]) === '[["msgReachability"],["_msgReachability"]]' && J(wrong.twin) === '["begunId: _begunNot, the code _begunId"]' && J(more.dead) === '["neverKept"]', 'RED: a name of the record in no list, a field the schema calls kept with no name, a name given to another field, and one no code knows, are each named', { without, bare, wrong, more });
  const root = plant('record', { 'src/x.js': "function f(s) { const patch = { plantedName: s._picks || null }; patchSessionMeta(s.sockName, patch); writeSessionMeta(s.sockName, { ...readSessionMeta(s.sockName), begunId: s._accountId }); }\nfunction g(s, more) { writeSessionMeta(s.sockName, { ...more }); }\ng(session, { handedName: 1 });\n// patchSessionMeta(s, { aComment: 1 })\n" });
  const p = recordNames(root), r = record(S, { ...code, names: new Map([...code.names, ...p.names]), pairs: p.pairs });
  ok(J(r.stray) === '["handedName","plantedName"]' && J(r.apart) === '["begunId / _accountId"]' && !p.names.has('aComment'), 'RED, a planted writer: a new name in a patch handed on by its name, one handed to a function, and an old name given another field, are each named; a comment is no writer', { names: [...p.names.keys()], r });
}

console.log('— ④ WHO WRITES THE ID A START BEGAN');
{
  const listedFiles = hubFiles(REPO), w = (root, files) => [...new Set([...((sessionWrites(root, files).writes.get('_begunId')) || []), ...((writesElsewhere(root, files).writes.get('_begunId')) || [])])];
  ok(J(w(REPO, listedFiles)) === '["src/server/conversation-ops.js","src/server/window-standing.js"]', 'src/server/conversation-ops.js assigns `_begunId`, and src/server/window-standing.js alone beside it: emptied as the conversation is let go, back with it (a create and a restore bear it)', w(REPO, listedFiles));
  const root = plant('begun', { 'src/server/conversation-ops.js': 's._begunId = cid;\n', 'src/window.js': 'session._begunId ||= cid;\n' });
  ok(J(w(root, ['src/server/conversation-ops.js'])) === '["src/server/conversation-ops.js","src/window.js"]', 'RED: a second one, in a file no list holds, is found', w(root, ['src/server/conversation-ops.js']));
}

console.log('— ⑤ WHAT STANDS BESIDE THE OBJECT');
{
  const KINDS = new Set(['window', 'run', 'turn', 'begun-again', 'released', 'chat', 'other']), row = new Map();
  const byHand = new Set();   // a key the reader cannot name: the store itself has to stand there, and a row the reader finds by now is no such one
  for (const [f, names, word, why, hand] of STORES) for (const n of names.split(' ')) { row.set(`${f} ${n}`, [...(row.get(`${f} ${n}`) || []), [word, why]]); if (hand) byHand.add(`${f} ${n}`); }
  const found = storesBeside(REPO), keys = new Set(found.map((s) => `${s.file} ${s.name}`));
  const strays = found.filter((s) => !row.has(`${s.file} ${s.name}`)), dead = [...row.keys()].filter((k) => { const [f, n] = k.split(' '); return byHand.has(k) ? keys.has(k) || !new RegExp(`\\b${n}(?: =|:) new (?:Weak)?(?:Map|Set)\\(`).test(CODE(read(f))) : !keys.has(k); }), bad = [...row].filter(([, r]) => r.length !== 1 || !KINDS.has(r[0][0]) || !(r[0][1].length > 8)).map(([k]) => k);
  ok(found.length > 80 && none(strays) && none(dead) && none(bad), `every store in memory asked by a session, a window's name or a socket has its row (${found.length} in ${new Set(found.map((s) => s.file)).size} files; ${byHand.size} more by hand, whose key no reader can name)`,
    { strays: strays.map((s) => `${s.file}:${s.line} ${s.name} ${s.kind} by ${s.by.join('+')}`), dead, bad });
  const lostOf = (rows, text = read) => rows.filter(([f, w]) => !CODE(text(f)).includes(w)).map((x) => x.join(' · '));   // in the code: a comment that says the same holds nothing
  const pins = [...RELEASED.map((r) => [r[0], r[1]]), ...NAMED_BY_THE_WINDOW.map((r) => [r[0], r[1]]), ...ON_DISK.map((r) => [r[0], r[1]])], lost = lostOf(pins);
  ok(pins.length >= 18 && none(lost) && ON_DISK.every((r) => KINDS.has(r[2])), `the ${pins.length} by another key, whose owner is «the window or the conversation», or on the disk: each still stands where its row says`, lost);
  const said = lostOf([['x.js', 'const held = new Map()'], ['x.js', 'pool-pins']], () => "// const held = new Map() keeps it\n/* pool-pins */ const other = 'a//b';\n"), stands = lostOf([['x.js', 'const held = new Map()']], () => 'const held = new Map();   // kept');
  ok(said.length === 2 && none(stands), 'RED: a place whose words stand in a comment alone is lost', { said, stands });
  const root = plant('stores', { 'src/server/planted.js': `class Arms extends Map { delete(k) { return super.delete(k); } }
const seen = new WeakMap(), names = new Map(), plain = new Map(), byId = new Map(), held = { asks: new Map(), pages: new Set() };
let armed = new Arms();
class Keeper { kept = new Map(); constructor() { this.owed = new Set(); } note(session) { this.kept.set(session.sockName, 1); this.owed.add(session); this.asks.get(session); } }
function create({ activeSessions }) {
  const socks = new Set(), here = new Set();
  const note = (session) => { seen.set(session, 1); socks.add(session.sockName); };
  const ask = (id) => { const s = activeSessions.get(id); names.set(\`webui:\${id}\`, s); byId.set(id, s); };
  const pass = () => { const local = new Set(); for (const [sid, s] of activeSessions) local.add(sid); return local.size + here.size; };
  const arm = (sessionId, q) => { armed.set(sessionId, 1); q.part.asks.set(sessionId, 1); held.pages.add(q.id); };
  const other = (id) => plain.get(id);   // names.get(sessionId)
  return { note, ask, pass, arm, other, Keeper };
}
` });
  const p = storesBeside(root);
  ok(J(p.map((s) => `${s.name} ${s.by.join('+')}`).sort()) === '["armed window","asks session+window","byId window","kept socket","names window","owed session","seen session","socks socket"]', "RED, a planted file: a WeakMap by the object, a Set by the socket, two Maps by the window's id, one of a class made from Map, one held as an object's property and two of a class's own are found; one pass's own list, a Map by another id and a comment are not", p);
}
report('test-session-sides');
