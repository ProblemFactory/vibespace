#!/usr/bin/env node
// B-437e unit 1 B1: A CODEX CONVERSATION TAKEN BACK IN CODEX's OWN TERMINAL, READ WHOLE. The real Codex (0.177.3) begins a NEW file —
// rollout-<time>-<conversation id>_<its own id>.jsonl — that copies nothing: its first line names the FILE the turn lies in (that file's
// own id) and where in it (an ordinal and a byte place). The hub looked a conversation up by the end of a file's name: it found the
// first file for ever, so the taken-back turns were shown and everything after the take-back was missing.
// THE BYTES ARE THE REAL PROGRAM's: scripts/fixtures/codex-taken-back-0.177.3.json is cut from one offline run (its `about` says what was
// replaced). No real CLI here, no vendor call, no billed turn; everything lives in this run's scratch HOME.
//   conversation ONE: 11 12 13 → back before 13 → 14 → back before 12 → 15 16 → back before 16 → 17 101
//   its FORK: 102 → back before 15 → 103    ·    conversation TWO: 41 42 → back before 41 (its very first turn) → 43
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const Module = require('node:module');
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const HOME = scratch('codex-taken-back');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the codex modules load: their sessions root is the scratch HOME's ~/.codex/sessions

const C = require(path.join(REPO, 'src/adapters/codex.js'));
const S = require(path.join(REPO, 'src/codex-session-store.js'));
const F = require(path.join(REPO, 'src/discovery-facts.js'));
const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
const FIX = JSON.parse(read('scripts/fixtures/codex-taken-back-0.177.3.json')).files;
const SESSIONS = path.join(HOME, '.codex', 'sessions'), DAY = path.join(SESSIONS, '2026', '12', '22'), NEXT = path.join(SESSIONS, '2026', '12', '23');
const names = Object.keys(FIX).sort(), own = (n) => F.codexFileIdOf(n), conv = (n) => F.codexThreadIdOf(n);
const nameOf = (tail) => names.find((n) => own(n).endsWith(tail));
const [A1, A2, A3, A4, B1, B2, K1, K2] = ['01', '1a', '25', '30', '31', '46', '47', '53'].map((t) => nameOf('0000000000' + t));   // ONE's four files, TWO's two, the fork's two
const ONE = conv(A1), TWO = conv(B1), FORK = conv(K1);
const textOf = (n) => FIX[n].join('\n') + '\n';
/** lay these files (name → folder, the day's by default) into an empty store, and let the index walk it */
async function lay(files, { walk = true } = {}) {
  fs.rmSync(SESSIONS, { recursive: true, force: true }); fs.mkdirSync(DAY, { recursive: true }); fs.mkdirSync(NEXT, { recursive: true });
  for (const f of files) { const [n, dir = DAY, text = textOf(n)] = Array.isArray(f) ? f : [f]; fs.writeFileSync(path.join(dir, n), text); }
  C._resetRolloutIndexForTests();
  if (walk) await C.refreshCodexRolloutIndex();
}
const at = (n, dir = DAY) => path.join(dir, n);
/** the numbers of the messages a read holds, in its order: a person's as they are, an answer's in brackets */
const said = (recs) => recs.filter((r) => r.type === 'response_item' && r.payload.type === 'message').map((r) => /VS-([UA])(\d+)/.exec((r.payload.content || []).map((c) => c.text || '').join(''))).filter(Boolean).map((m) => (m[1] === 'U' ? m[2] : `(${m[2]})`)).join(' ');
const reader = (id, Store = S, extra = {}) => new Store.CodexSessionMessages({ backend: 'codex', mode: 'chat', backendSessionId: id, cwd: '/srv/stand-in', buffer: '', ...extra }, id, {});
const syncRead = (id, Store, extra) => reader(id, Store, extra).raw();
const hubRead = (id, Store, extra) => reader(id, Store, extra).rawAsync();
const ONE_WHOLE = '11 (11) 15 (15) 17 (17) 101 (101)', FORK_BACK = '11 (11) 103 (103)', FORK_FIRST = '11 (11) 15 (15) 17 (17) 101 (101) 102 (102)';
/** a copy of a product file with ONE anchored edit, compiled where the file lives (its relative requires are the tree's) */
function copyOf(file, anchor, to, name) {
  const full = path.join(REPO, file), m = new Module(full, null);
  m.filename = full; m.paths = Module._nodeModulePaths(path.dirname(full));
  m._compile(anchored(read(file), anchor, to, name), full);
  return m.exports;
}
const STORE = 'src/codex-session-store.js', ADAPTER = 'src/adapters/codex.js';

console.log('— ① the names: whose file, which file, and which of two is the later one');
{
  ok([A1, A2, A3, A4].every((n) => conv(n) === ONE) && [K1, K2].every((n) => conv(n) === FORK) && conv(B2) === TWO && own(A1) === ONE && own(A2) !== ONE && new Set(names.map(own)).size === names.length,
    'the first id of a name is the conversation\'s, a file\'s own is the second where there are two (a first file\'s is the conversation\'s)');
  const later = F.codexLaterFile, zst = (n) => n + '.zst';
  ok(later(A2, A1) && later(A3, A2) && later(A4, A3) && !later(A1, A4) && !later(A3, A4), 'of one conversation\'s files the later one is known by name alone, and never both ways');
  ok(B1.slice(8, 27) === B2.slice(8, 27) && later(B2, B1) && !later(B1, B2), `two files of one second (${B1.slice(8, 27)}) are still told apart: by the file id's own time`);
  ok(!later(A4, A4) && !later(zst(A4), A4) && !later(A4, zst(A4)) && !later(`/another/${A4}`, A4) && !later(null, A4) && !later(A4, null), 'two names of one file (compressed, or in another folder) are never later than each other; no name, no answer');
  const v4 = (n, t) => n.replace(own(n), '9f8e7d6c-1111-4222-8333-444455556666').replace(/T\d\d-\d\d-\d\d/, t);
  ok(later(v4(A2, 'T23-00-00'), A4) && !later(v4(A2, 'T01-00-00'), A4), 'a file id that carries no time falls back to the time in the names');
}

console.log('— ② the fixture is what the program wrote: every byte place is where that record begins');
{
  const bases = names.map((n) => ({ n, b: JSON.parse(FIX[n][0]).payload.history_base })).filter((x) => x.b);
  const fits = bases.every(({ b }) => { const t = Buffer.from(textOf(names.find((n) => own(n) === b.thread_id))); const rest = t.subarray(b.end_byte_offset).toString(); return (b.end_byte_offset === 0 || t[b.end_byte_offset - 1] === 10) && (rest === '' || JSON.parse(rest.slice(0, rest.indexOf('\n'))).ordinal === b.end_ordinal_exclusive); });
  ok(bases.length === 5 && fits && !bases.some((x) => x.n === B2), `${bases.length} files name a base, each at the first byte of the record it stops before (or the file's end); the one whose first turn was taken back names none`);
}

console.log('— ③ which file is the conversation\'s now — and the one with a given id');
{
  await lay([A1]);
  const w0 = C.rolloutIndexStats().walks, before = C.codexRolloutLookup(ONE).fp;
  for (const n of [A2, A3, A4]) fs.writeFileSync(at(n, n === A4 ? NEXT : DAY), textOf(n));   // taken back three times, in Codex's own terminal
  const unseen = C.codexRolloutLookup(ONE).fp;
  S.listCodexThreads({ activeSessions: new Map() });   // the list's own walk reads the folders' names
  const after = C.codexRolloutLookup(ONE), third = C.codexFileLookup(own(A3)), first = C.codexFileLookup(ONE);
  ok(before === at(A1) && unseen === at(A1) && after.fp === at(A4, NEXT) && third.fp === at(A3) && first.fp === at(A1) && C.rolloutIndexStats().walks === w0,
    'an open conversation taken back elsewhere: the list\'s walk names the new files and the next lookup answers the latest — the index walked no folder for it; each file is still found by its own id', { after, third, first });
  const kept = C.codexRolloutLookup(ONE).fp, resume = C.knownCodexRolloutPath(ONE);
  ok(kept === at(A4, NEXT) && resume === at(A4, NEXT), 'and it stays: the kept path and the file a resume names are the present one');
  const Deaf = copyOf(STORE, "  noteCodexTakenBack(facts.takenBack);   // B-437e unit 1 B1: the rollout index learns a take-back's file from the list's own walk\n", '', 'the list tells nobody');
  await lay([A1]); C.codexRolloutLookup(ONE); for (const n of [A2, A3, A4]) fs.writeFileSync(at(n), textOf(n));
  Deaf.listCodexThreads({ activeSessions: new Map() });
  ok(C.codexRolloutLookup(ONE).fp === at(A1), 'RED (a copy whose list tells nobody): the first file for ever');
  await lay([A4, A2, A1, A3, B1, B2]);
  ok(C.codexRolloutLookup(ONE).fp === at(A4) && C.codexRolloutLookup(TWO).fp === at(B2) && C.codexFileLookup(TWO).fp === at(B1), 'a walk of the store answers the same two questions, two files of one second too');
  fs.rmSync(at(A4)); const gone = C.codexRolloutLookup(ONE); await C.refreshCodexRolloutIndex();
  ok(gone.fp !== at(A4) && C.codexRolloutLookup(ONE).fp === at(A3), 'the present file gone from the disk: the one before it, once a walk has seen that');
  await lay([A3, A4]); const walked = await C.codexTranscriptIndex({});
  ok(walked.has(ONE) && walked.pathOf(ONE) === at(A4) && walked.fileOf(ONE) === null && walked.filesOf(ONE).length === 2, 'its first file archived: the conversation is still known (its channels and pictures are kept), though no file has that id for its own');
  await lay([A1, A3]);
  const W = await C.transcriptWorkerCall('locate', { backend: 'codex', id: ONE });
  ok(W === true, 'a worker\'s own walk finds it too');
}

console.log('— ④ the history: the earlier files up to where it left them, then the present one');
{
  await lay(names.filter((n) => n !== K2));
  const roads = async (id, Store) => ({ sync: said(syncRead(id, Store)), hub: said(await hubRead(id, Store)) });
  const one = await roads(ONE), two = await roads(TWO), fork = await roads(FORK), st = C.mergedReadStats();
  ok(one.sync === ONE_WHOLE && one.hub === ONE_WHOLE, `taken back three times: «${one.hub}» — no taken-back turn, every later one, on both roads`, one);
  ok(two.sync === '43 (43)' && two.hub === '43 (43)', `its very first turn taken back: «${two.hub}», and nothing is said to be missing`, two);
  ok(fork.sync === FORK_FIRST && fork.hub === FORK_FIRST, `a fork of it: «${fork.hub}»`, fork);
  ok(st.failed === 0 && st.reads === 3, 'the hub\'s road was the worker\'s merged read each time', st);
  await lay(names);
  const back = await roads(FORK), still = await roads(ONE);
  ok(back.sync === FORK_BACK && back.hub === FORK_BACK && still.hub === ONE_WHOLE, `a take-back inside the fork, to a turn of the conversation it came from: «${back.hub}»; that conversation is as it was`, { back, still });
  const recs = await hubRead(ONE), tags = new Set(recs.map((r) => S.recordThreadOf(r)));
  ok(tags.size === 1 && tags.has(ONE) && !recs.some((r) => r.subtype), 'every record keeps the conversation\'s id for its tag, whichever file it came from; no notice stands there', [...tags]);
  ok(JSON.stringify(recs) === JSON.stringify(syncRead(ONE)), 'the two roads hold the same records in the same order');
  const Slow = copyOf(STORE, '      const { files, fps } = codexHistoryFiles(threadId, ancestry, partial.present);\n', '      const { fps } = codexHistoryFiles(threadId, ancestry, partial.present); const files = null;\n', 'no worker merge');
  ok(JSON.stringify(await hubRead(ONE, Slow)) === JSON.stringify(recs), 'and so does the road the hub takes when the merged read is refused (a file at a time)');
  const Circle = copyOf(STORE, 'seen.add(codexFileIdOf(fp) || fp);', 'seen.add(codexThreadIdOf(fp) || fp);', 'seen by conversation');
  ok(said(syncRead(TWO, Circle)) === '43 (43)' && said(syncRead(ONE, Circle)) === '15 (15) 17 (17) 101 (101)', 'RED (a walk that counts conversations, not files): the first file reads as a circle and its turns are gone', said(syncRead(ONE, Circle)));
  const chain = await hubRead('01a2a000-0000-7000-8000-0000000000aa', S, { forkedFrom: [ONE] });
  ok(said(chain) === ONE_WHOLE, 'a superseded id (the wrapper\'s chain) that was taken back is merged as it stands now, not as its first file reads', said(chain));
}

console.log('— ⑤ an older fork that names no file, only its parent\'s conversation');
{
  const OLD = '01a29d59-0000-7000-8000-0000000000ff', name = `rollout-2026-12-22T19-43-00-${OLD}.jsonl`;
  const meta = { timestamp: '2026-12-22T10:43:00.000Z', type: 'session_meta', payload: { id: OLD, cwd: '/srv/stand-in', cli_version: '0.153.4', forked_from_id: ONE, forked_from_ordinal_exclusive: 30 } };
  await lay([A1, A3, A4, [name, DAY, JSON.stringify(meta) + '\n']]);
  ok(said(syncRead(OLD)) === '11 (11) 12 (12)', 'it was made before any take-back: its parent is read from the conversation\'s FIRST file, below the fork', said(syncRead(OLD)));
  const Present = copyOf(STORE, 'const got = r.value.file ? codexFileLookup(r.value.id) : codexRolloutLookup(r.value.id);', 'const got = codexRolloutLookup(r.value.id);', 'one question');
  ok(S.resolveCodexForkAncestry(OLD).length === 1 && Present.resolveCodexForkAncestry(OLD).length === 3, 'RED (one question for both): the parent\'s present file, and what lies behind it', Present.resolveCodexForkAncestry(OLD));
}

console.log('— ⑥ a file that is not here is said, where the history starts');
{
  const drawn = (recs) => { const mm = new CodexMessageManager('w-drawn'); mm.convertHistory(recs); return mm.messages; };
  await lay([A3, A4]);
  const recs = await hubRead(ONE), first = drawn(recs)[0], block = first && first.content && first.content[0];
  ok(said(recs) === '15 (15) 17 (17) 101 (101)' && recs[0].subtype === 'vs_earlier_not_here' && said(syncRead(ONE)) === said(recs) && syncRead(ONE)[0].why === 'missing', 'the first file is gone: what is here is shown, and the first record says that more came before', recs[0]);
  ok(first.role === 'system' && block.type === 'harness_informational' && block.say === 'earlier-not-here' && block.params.why === 'missing' && /was not found/.test(block.text), 'the page draws it as one notice line, first', first);
  await lay([A3, A4], { walk: false });
  const real = fs.promises.readdir; fs.promises.readdir = () => Promise.reject(Object.assign(new Error('a stand-in refusal'), { code: 'EIO' }));
  try {
    await C.refreshCodexRolloutIndex(); C.noteCodexTakenBack([at(A3), at(A4)]);
    const r = reader(ONE), got = r.raw();
    ok(r.notLoadedNotKnown && !got.some((x) => x.subtype), 'a store that cannot be listed: «not known yet», never «not found»', { mark: r.notLoadedNotKnown });
  } finally { fs.promises.readdir = real; }
  // the bound: 66 files, each a take-back of the one before
  const id = '01a2b000-0000-7000-8000-000000000000', files = [];
  for (let i = 0; i < 67; i++) {
    const f = i ? `01a2b000-${String(1000 + i)}-7000-8000-000000000000` : id, prev = i > 1 ? `01a2b000-${String(1000 + i - 1)}-7000-8000-000000000000` : id;
    files.push([`rollout-2026-12-22T20-00-00-${id}${i ? '_' + f : ''}.jsonl`, DAY, JSON.stringify({ timestamp: '2026-12-22T11:00:00.000Z', ordinal: i, type: 'session_meta', payload: { id, cwd: '/srv/stand-in', ...(i ? { history_base: { thread_id: prev, end_ordinal_exclusive: i, end_byte_offset: 0 } } : {}) } }) + '\n']);
  }
  await lay(files);
  const partial = {}, far = S.resolveCodexForkAncestry(id, [], { partial });
  ok(far.length === 64 && partial.gap === 'depth' && drawn(syncRead(id))[0].content[0].params.why === 'depth', `a chain of ${files.length} files is read ${far.length} back and says that it stopped`, partial);
}

console.log('— ⑦ cut before tail: where an earlier file ends, whatever was written after');
{
  await lay([]);
  const F1 = textOf(A1), base = JSON.parse(FIX[A3][0]).payload.history_base, cut = { untilOrdinal: base.end_ordinal_exclusive, endOffset: base.end_byte_offset };
  const place = (text, c) => { const fp = path.join(HOME, 'cut.jsonl'); fs.writeFileSync(fp, text); const fd = fs.openSync(fp, 'r'); try { return C.cutPlaceSync(fd, Buffer.byteLength(text), c); } finally { fs.closeSync(fd); } };
  const N = Buffer.byteLength(F1);
  ok(place(F1, cut) === cut.endOffset && place(F1, { untilOrdinal: cut.untilOrdinal }) === cut.endOffset, `the byte place it is given, and the same one found from the ordinal alone (${cut.endOffset} of ${N})`);
  ok([0, 7, cut.endOffset - 1, cut.endOffset + 1, N, N + 500].every((x) => place(F1, { untilOrdinal: cut.untilOrdinal, endOffset: x }) === cut.endOffset), 'a place that is no line\'s start, another record\'s or past the end is not believed: the ordinal decides');
  ok(place(F1, { untilOrdinal: 9999 }) === N && place(F1, {}) === N && place(F1, { untilOrdinal: 0 }) === 0 && place('', { untilOrdinal: 3 }) === 0, 'a bound past the last record keeps the whole file; one at the first keeps nothing');
  const plain = F1.split('\n').filter(Boolean).map((l) => { const { ordinal, ...r } = JSON.parse(l); return JSON.stringify({ ...r, ordinal }); }).join('\n') + '\n', bare = F1.replace(/"ordinal":\d+,/g, '');
  ok(plain.slice(0, place(plain, { untilOrdinal: 15 })).split('\n').length - 1 === 15 && place(bare, { untilOrdinal: 15 }) === Buffer.byteLength(bare), 'an ordinal written last in its record is read too; a file whose records carry none is kept whole');
  // the older file went on for 3 MB after the point (one record longer than a slab among them), and the read keeps the last 64 KB before it
  const line = (o, n) => JSON.stringify({ timestamp: '2026-12-22T10:42:28.000Z', ordinal: o, type: 'event_msg', payload: { type: 'agent_message', message: 'x'.repeat(n) } });
  const kept = Buffer.from(F1).subarray(0, cut.endOffset).toString(), long = kept + [line(15, 1300000), ...Array.from({ length: 1800 }, (_, i) => line(16 + i, 900))].join('\n') + '\n';
  const fp = path.join(HOME, 'long.jsonl'); fs.writeFileSync(fp, long);
  const warn = console.warn; console.warn = () => { };
  let green, red;
  try {
    green = ['endOffset', 'untilOrdinal'].map((k) => C.readJsonlBounded(fp, { tailOnly: true, tail: 65536, cut: { [k]: cut[k], untilOrdinal: cut.untilOrdinal } }));
    const Late = copyOf(ADAPTER, 'const cut = opts.tailOnly ? cutOf(opts.cut) : null;', 'const cut = null;', 'tail before cut');
    red = Late.readJsonlBounded(fp, { tailOnly: true, tail: 65536, cut });
  } finally { console.warn = warn; }
  const below = (t) => t.split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.ordinal < cut.untilOrdinal).length;
  ok(green.every((t) => t === kept) && below(red) === 0, `${Math.round(long.length / 1e6)} MB written after the point: the ${below(green[0])} records before it are read, by the place and by the ordinal; RED (the tail first, then the cut): ${below(red)} of them`);
  // the main process's own sliced read, when the readers refuse
  const pool = C.transcriptPool(), log = console.warn; console.warn = () => { };
  C._setSlicedForTest({ afterMs: 0, storageRetryMs: 0 });
  C._setTranscriptPoolForTest({ call() { return Promise.reject(Object.assign(new Error('a stand-in refusal'), { status: 503, code: 'no-worker' })); } });
  try {
    await lay([A1, A3, A4]);
    const r = reader(ONE), got = await r.rawAsync();
    ok(said(got) === ONE_WHOLE && !r.notLoaded, `the readers refusing: the main process reads the same history in slices («${said(got)}»)`, { why: r.notLoadedWhy, notLoaded: r.notLoaded });
  } finally { C._setTranscriptPoolForTest(pool); C._setSlicedForTest(); console.warn = log; }
}

console.log('— ⑧ one card for one conversation, whatever folders its files lie in');
{
  const old = new Date(Date.UTC(2026, 11, 22, 9)), now = new Date(Date.UTC(2026, 11, 22, 12));
  const card = async (dirs, Store = S) => {
    await lay([[A1, dirs[0]], [A3, dirs[1]], [A4, dirs[2]]]);
    for (const [n, d, t] of [[A1, dirs[0], old], [A3, dirs[1], old], [A4, dirs[2], now]]) fs.utimesSync(at(n, d), t, t);
    const got = Store.listCodexThreads({ activeSessions: new Map() }).filter((x) => x.backendSessionId === ONE);
    return got.map((x) => `${x.name} · ${x.startedAt === now.getTime() ? 'the present time' : 'an old time'}`).join(' | ');
  };
  const orders = [await card([DAY, DAY, DAY]), await card([DAY, DAY, NEXT]), await card([NEXT, DAY, DAY])];
  ok(orders.every((x) => x === 'VS-U11 go on · the present time'), `its first message names it, its present file gives its time — in any folder order: «${orders[0]}»`, orders);
  const First = copyOf(STORE, '      else if (codexLaterFile(fp, at.last.fp)) at.last = { fp, meta };\n      else if (codexLaterFile(at.first.fp, fp)) at.first = { fp, meta };\n', '', 'the first one met');
  const met = [await card([DAY, DAY, NEXT], First), await card([NEXT, DAY, DAY], First)];
  ok(met.some((x) => x !== orders[0]), 'RED (the first file met wins): the card hangs on the folders\' order', met);
}

console.log('— ⑨ what a Resume runs at: a file that holds no turn yet says it itself');
{
  const [head, , set] = FIX[A3], set2 = JSON.parse(set), fresh = (s) => [head, JSON.stringify({ ...set2, payload: { ...set2.payload, thread_settings: { ...set2.payload.thread_settings, ...s } } })].join('\n') + '\n';
  const ran = textOf(A1).replace(/"model":"[^"]*"/g, '"model":"stand-in-old"');
  await lay([[A1, DAY, ran], [A3, DAY, fresh({ model: 'stand-in-new', reasoning_effort: 'high' })]]);
  const now = await C.lastCodexTurnContextAsync(ONE);
  await lay([[A1, DAY, ran], [A3, DAY, fresh({ model: 'stand-in-new', collaboration_mode: { mode: 'default', settings: { reasoning_effort: 'low' } } })]]);
  const mode = await C.lastCodexTurnContextAsync(ONE);
  ok(now.model === 'stand-in-new' && now.effort === 'high' && mode.effort === 'low', 'just taken back, no turn since: the model and the effort of the new file\'s own settings record', { now, mode });
  await lay([[A1, DAY, ran], [A3, DAY, textOf(A3).replace(/"model":"[^"]*"/g, '"model":"stand-in-turn"') + fresh({ model: 'stand-in-later', reasoning_effort: 'high' }).split('\n')[1] + '\n']]);
  const turned = await C.lastCodexTurnContextAsync(ONE);
  ok(turned.model === 'stand-in-turn' && turned.effort === null, 'once a turn has run there, that turn\'s own words, as ever', turned);
  const Turns = copyOf(ADAPTER, "if (!turn && !set && l.indexOf('\"thread_settings_applied\"') >= 0) {", 'if (false) {', 'turns only');
  await lay([[A1, DAY, ran], [A3, DAY, fresh({ model: 'stand-in-new' })]]);
  Turns._resetRolloutIndexForTests(); await Turns.refreshCodexRolloutIndex();
  const red = await Turns.lastCodexTurnContextAsync(ONE);
  ok(red.model === null && red.effort === null, 'RED (turns alone are read): nothing, and the Resume falls to the instance\'s default', red);
}

console.log('— ⑩ a picture of any of its files, through the hub\'s own picture reader');
{
  const TS = 'src/transcript-service.js', shot = (n, id, b64) => textOf(n) + JSON.stringify({ timestamp: '2026-12-22T10:50:00.000Z', ordinal: 900, type: 'response_item', payload: { type: 'function_call_output', call_id: id, output: [{ type: 'input_image', image_url: `data:image/png;base64,${b64}` }] } }) + '\n';
  const service = (T) => T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null });
  const ref = { backend: 'codex', sessionId: ONE, cwd: '/srv/stand-in' }, ask = (svc, key) => svc.picture(ref, { key, n: 0 });
  const run = async (svc) => {
    await lay([[A1, DAY, shot(A1, 'call_old', 'T0xE')]]);
    const before = await ask(svc, 'call_old');   // the reader's own thread walks here, and keeps what it found
    fs.writeFileSync(at(A3), shot(A3, 'call_new', 'TkVX'));
    S.listCodexThreads({ activeSessions: new Map() });
    const fresh = await ask(svc, 'call_new'), old = await ask(svc, 'call_old'), none = await ask(svc, 'call_none');
    return { before, fresh, old, none };
  };
  const g = await run(service(require(path.join(REPO, TS))));
  ok(g.before.ok && g.fresh.ok && g.fresh.fp === at(A3) && g.old.ok && g.old.fp === at(A1) && g.none.gone === 'missing', 'taken back while its reader held the first file: the new file\'s picture, the older file\'s too, and one of no file is missing', g);
  const r = await run(service(copyOf(TS, '    if (now) q.present = now;\n', '', 'the reader is told nothing')));
  ok(r.fresh.gone === 'missing', 'RED (the hub does not say which file is the present one): the new picture is «no longer there»', r.fresh);
  const TP = require(path.join(REPO, 'src/transcript-picture.js'));
  ok((await TP.findAmong(at(A3), { backend: 'codex', key: 'call_old', n: 0 }, {}, ONE)).gone === 'missing', 'RED (the present file alone is asked): the older picture is «no longer there»');
}

console.log('— ⑪ the search over every conversation: a taken-back turn is found no more');
{
  const SI = require(path.join(REPO, 'src/server/search-index.js')), quiet = { log() { }, warn() { }, error() { } };
  const data = path.join(HOME, 'index'); fs.mkdirSync(data, { recursive: true });
  const ix = SI.create({ dataDir: data, homeDir: HOME, log: quiet, exitHook: false, bootDelayMs: 1e9, listConversations: async () => [{ sid: ONE, backend: 'codex', cwd: '/srv/stand-in' }] });
  const found = async (n) => (await ix.search({ q: `VS-U${n}` })).hits.length;
  await lay([A1]); ix.start(); await ix.call('status', {}); await ix.backfill();
  const first = [await found(11), await found(12), await found(13)];
  fs.writeFileSync(at(A3), textOf(A3)); S.listCodexThreads({ activeSessions: new Map() });
  await ix.backfill();
  const then = [await found(11), await found(12), await found(13), await found(15), await found(16)];
  ok(first.join() === '1,1,1' && then.join() === '1,0,0,1,1', `11 12 13, then back before 12 and on with 15 16: found ${then.join(' ')} of 11 12 13 15 16`, { first, then });
  await ix.close({ final: true });
}

console.log('— ⑫ a long one: its files share one bound, and the older pages go on where the held part begins');
{
  const TS = 'src/transcript-service.js', X = '01a2c000-0000-7000-8000-000000000000', fid = (i) => `01a2c000-000${i}-7000-8000-000000000000`, nm = (i) => `rollout-2026-12-22T21-00-0${i}-${X}${i ? '_' + fid(i) : ''}.jsonl`;
  const pad = 'x'.repeat(2 * 1048576), rec = (o, type, payload) => JSON.stringify({ timestamp: new Date(Date.UTC(2026, 11, 22, 11, 0, o)).toISOString(), ordinal: o, type, payload }) + '\n';
  const msg = (o, n) => rec(o, 'response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: `VS-U${n} go on` }] }), fat = (o) => rec(o, 'event_msg', { type: 'stand_in_padding', text: pad });
  // the first file: 12 turns of 2 MiB, the last two taken back; the second: 10 more, the last taken back; the present one: two short turns
  const lines = [[rec(0, 'session_meta', { id: X, cwd: '/srv/stand-in' })], [], []], byte = (i, k) => Buffer.byteLength(lines[i].slice(0, k).join(''));
  for (let i = 0; i < 12; i++) lines[0].push(msg(1 + 2 * i, 200 + i), fat(2 + 2 * i));
  lines[1].push(rec(21, 'session_meta', { id: X, cwd: '/srv/stand-in', history_base: { thread_id: X, end_ordinal_exclusive: 21, end_byte_offset: byte(0, 21) } }));
  for (let i = 0; i < 10; i++) lines[1].push(msg(22 + 2 * i, 300 + i), fat(23 + 2 * i));
  lines[2].push(rec(40, 'session_meta', { id: X, cwd: '/srv/stand-in', history_base: { thread_id: fid(1), end_ordinal_exclusive: 40, end_byte_offset: byte(1, 19) } }), msg(41, 400), msg(42, 401));
  await lay([0, 1, 2].map((i) => [nm(i), DAY, lines[i].join('')]));
  const all = [...Array.from({ length: 10 }, (_, i) => 200 + i), ...Array.from({ length: 9 }, (_, i) => 300 + i), 400, 401], textIn = (ms) => ms.map((m) => Number((/VS-U(\d+)/.exec(JSON.stringify(m.content)) || [])[1])).filter(Boolean);
  const log = console.warn; console.warn = () => { };
  try {
    const svc = require(path.join(REPO, TS)).createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null }), ref = { backend: 'codex', sessionId: X, cwd: '/srv/stand-in' };
    const held = await hubRead(X), sync = syncRead(X), nums = said(held).split(' ').map(Number), bytes = held.reduce((n, r) => n + JSON.stringify(r).length, 0);
    const g = await svc.gapInfo(ref), total = 21 + 19 + 3;
    ok(nums.length < all.length && bytes < 33 * 1048576 && said(sync) === said(held) && !held.some((r) => r.subtype === 'vs_earlier_not_here'), `three files of ${Math.round([0, 1, 2].reduce((n, i) => n + byte(i, 99), 0) / 1048576)} MiB hold ${Math.round(bytes / 1048576)} MiB together, the latest: turns ${nums[0]} to ${nums.at(-1)}, the same on both roads`, { nums, bytes });
    const older = await svc.gapSlabAt(ref, g.fp, 0, g.gap.tailStartLine, { totalLines: g.gap.totalLines }), below = textIn(older.messages);
    ok(g.gap.totalLines === total && [...below, ...nums].join() === all.join(), `the older pages give the rest: ${below[0]} to ${below.at(-1)}, then ${nums[0]} — no turn missing, none twice, none that was taken back`, { gap: g.gap, below, nums });
    ok(!Object.keys(g.gap).includes('parts') && !JSON.stringify(g.gap).includes(HOME) && g.gap.parts.length === 3, 'the answer names no file of this machine');
    const map = await svc.fullTurnmap(ref, g.fp), mid = await svc.gapSlabAt(ref, g.fp, map[9].line, map[10].line + 1, { totalLines: total });
    ok(map.length === all.length && map.every((t, i) => !i || t.line > map[i - 1].line) && textIn(mid.messages).join() === '209,300', `the map of all ${map.length} turns, in one count of lines; a jump to a line lands on its turn, over the seam of two files (${textIn(mid.messages).join(' then ')})`, map.map((t) => t.line));
    const pages = []; let before = null;
    for (let i = 0; i < 9; i++) { const p = await svc.searchPage(ref, g.fp, 'go on', { before, gap: g.gap }); pages.push(p); if (!p.more) break; before = p.before; }
    const hits = pages.flatMap((p) => p.hits.map((h) => h.line)), lineOf = new Set(map.map((t) => t.line));
    ok(new Set(hits).size === all.length && hits.every((l) => lineOf.has(l)) && pages.at(-1).more === false, `the search on disk: ${hits.length} hits over ${pages.length} pages, a file at a time, each on its turn's line`, pages.map((p) => ({ hits: p.hits.map((h) => h.line), covered: p.covered, before: p.before, not: p.notSearched })));
    const One = copyOf(TS, "typeof st.earlierFiles === 'function' ? st.earlierFiles(r.sessionId, fp) : null", 'false ? 0 : null', 'the present file alone').createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null });
    const red = await One.gapInfo(ref);
    ok(red.gap === null, `RED (the present file alone): no older page is offered, and turns ${below[0]} to ${below.at(-1)} cannot be reached`, red.gap);
    const Each = copyOf(STORE, 'if (room > 0) put(id, size > room ? { ...e, max: room } : e);', 'put(id, e);', 'a bound a file');
    const much = said(syncRead(X, Each)).split(' ').length;
    ok(much === all.length, `RED (a bound a file): all ${much} turns at once, ${Math.round((byte(0, 21) + byte(1, 19)) / 1048576)} MiB held for one conversation`, much);
  } finally { console.warn = log; }
}

report();
