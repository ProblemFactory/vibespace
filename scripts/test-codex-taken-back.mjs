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
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const Module = require('node:module');
const CHECKOUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const HOME = scratch('codex-taken-back');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the codex modules load: their sessions root is the scratch HOME's ~/.codex/sessions
// THE PRODUCT IS READ FROM A COPY OF src/ IN THIS RUN's OWN FOLDER: a paired machine's copies lie in the data folder beside the running src/
// (section 14 writes them), and a killed run left them in the checkout's own, which may be a live one
const REPO = path.join(HOME, 'tree');
fs.cpSync(path.join(CHECKOUT, 'src'), path.join(REPO, 'src'), { recursive: true });
fs.mkdirSync(path.join(REPO, 'data')); fs.symlinkSync(path.join(CHECKOUT, 'data', 'bin'), path.join(REPO, 'data', 'bin')); fs.symlinkSync(path.join(CHECKOUT, 'node_modules'), path.join(REPO, 'node_modules')); fs.copyFileSync(path.join(CHECKOUT, 'package.json'), path.join(REPO, 'package.json'));
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

const C = require(path.join(REPO, 'src/adapters/codex.js'));
const S = require(path.join(REPO, 'src/codex-session-store.js'));
const F = require(path.join(REPO, 'src/discovery-facts.js'));
const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
const FIX = JSON.parse(fs.readFileSync(path.join(CHECKOUT, 'scripts/fixtures/codex-taken-back-0.177.3.json'), 'utf8')).files;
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
/** a copy of a product file with ONE anchored edit (or a list of them), compiled where the file lives (its relative requires are the tree's) */
function copyOf(file, anchor, to, name) {
  const full = path.join(REPO, file), m = new Module(full, null);
  m.filename = full; m.paths = Module._nodeModulePaths(path.dirname(full));
  m._compile((Array.isArray(anchor) ? anchor : [[anchor, to]]).reduce((text, [a, b]) => anchored(text, a, b, name), read(file)), full);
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
  ok(later(A2, `/copies/${ONE}.jsonl`) && !later(`/copies/${ONE}.jsonl`, A2) && !later(`/copies/${ONE}.jsonl`, A1) && !later(A1, `/copies/${ONE}.jsonl`), 'a first file\'s copy from a paired machine bears its conversation\'s id alone: it is a first file');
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
  // its present file compressed and kept for a minute, then a walk that cannot list its folder: the earlier file is not taken back up
  const aged = async (A) => {
    await lay([A1, A3, [A4 + '.zst', NEXT, 'x']], { walk: false }); A._resetRolloutIndexForTests(); await A.refreshCodexRolloutIndex();
    const first = A.codexRolloutLookup(ONE).fp, clock = Date.now, list = fs.promises.readdir, warn = console.warn;
    Date.now = () => clock() + 61000; console.warn = () => { };
    fs.promises.readdir = (d, ...a) => (String(d) === NEXT ? Promise.reject(Object.assign(new Error('a stand-in refusal'), { code: 'EIO' })) : list.call(fs.promises, d, ...a));
    try { await A.refreshCodexRolloutIndex(); return [first, A.codexRolloutLookup(ONE).fp].map((f) => path.basename(f || '')).join(' '); }
    finally { Date.now = clock; fs.promises.readdir = list; console.warn = warn; A._resetRolloutIndexForTests(); }
  };
  const stays = await aged(C), Back = copyOf(ADAPTER, ' && !codexLaterFile(k.fp, fp) && fs.existsSync(fp)) return keepCodexPath(threadId, fp);', ' && fs.existsSync(fp)) return keepCodexPath(threadId, fp);', 'any other file of it'), back = await aged(Back);
  ok(stays === `${A4}.zst ${A4}.zst` && back === `${A4}.zst ${A3}`, 'a compressed present file a minute old, and a walk that could not list its folder: never back to an earlier file; RED (whatever that walk found): the turns taken back would be shown again', { stays, back });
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
  // the file is here, and nothing says how far the history goes in it (no ordinal, no byte place): said as one that could not be read, never as not found
  const NOWHERE = '01a29d59-0000-7000-8000-0000000000fe', unplaced = (id, base) => ({ timestamp: '2026-12-22T10:43:00.000Z', type: 'session_meta', payload: { id, cwd: '/srv/stand-in', history_base: { thread_id: base } } });
  await lay([A1, A3, [`rollout-2026-12-22T19-43-00-${NOWHERE}.jsonl`, DAY, JSON.stringify(unplaced(NOWHERE, own(A3))) + '\n'], [A4, DAY, [JSON.stringify(unplaced(ONE, own(A3))), ...FIX[A4].slice(1)].join('\n') + '\n']]);
  const fork = await hubRead(NOWHERE), later = await hubRead(ONE), pages = await S.codexEarlierFiles(ONE, at(A4));
  ok(fork[0].why === 'unread' && said(fork) === '' && later[0].why === 'unread' && said(later) === '17 (17) 101 (101)' && pages.before === 'unread' && drawn(later)[0].content[0].params.why === 'unread', 'a base that names a file which is here and no place in it, of a fork and of a take-back: «could not be read», on the page and in the older pages', { fork: fork[0], later: later[0], pages });
  // a head that was NOT READ is never «nothing before it» (lane hub-loop-stalls' read of the join): a read that failed once refuses the ask, by
  // name; one that can never be read here is said in the page; a first file is the first by its name
  const refusing = async (name, code, fn) => {
    const open = fs.openSync, warn = console.warn; let left = 1;
    fs.openSync = function (p, ...a) { if (left && path.basename(String(p)) === name) { left = 0; throw Object.assign(new Error('a stand-in refusal'), { code }); } return open.call(this, p, ...a); }; console.warn = () => { };
    try { return await fn(); } finally { fs.openSync = open; console.warn = warn; }
  };
  const back = (Store) => Store.codexEarlierFiles(ONE, at(A4)).then((r) => (r ? `${r.files.length} ${r.before}` : 'nothing'), (e) => e.code);
  let aged = 0; const fresh = (n) => { const s = new Date(Date.UTC(2026, 11, 22, 12, 0, ++aged)); fs.utimesSync(at(n), s, s); };   // a head is remembered by its file's time: no two layings share one
  const heads = async (Store) => { const r = []; for (const [n, code] of [[A4, 'EMFILE'], [A4, 'ENOENT'], [A3, 'EIO'], [A4, 'EZSTHEAD'], [A3, 'EZSTHEAD'], [A1, 'EZSTHEAD']]) { await lay([A1, A3, A4]); fresh(n); r.push(await refusing(n, code, () => back(Store))); } return r.join(' · '); };
  const unread = await heads(S), taken = await heads(copyOf(STORE, '  if (m.threadId) return { base: m.historyBase };\n', '  return { base: m.historyBase };\n', 'a head not read taken for a file with nothing before it'));
  ok(unread === 'transcript-unreadable · transcript-unreadable · transcript-unreadable · 0 unread · 1 unread · 2 null' && taken === 'nothing · nothing · 1 null · nothing · 1 null · 2 null', `the head of one of its files is not read: ${unread}; RED (taken for «nothing before it»): ${taken}`, { unread, taken });
  const walked = async (Store) => { await lay([A1, A3, A4]); fresh(A4); return refusing(A4, 'EIO', () => { const p = {}; Store.resolveCodexForkAncestry(ONE, [], { partial: p }); return `${p.gap} ${p.gapOwn} ${p.steps.length}`; }); };
  const heldPart = await walked(S), silent = await walked(copyOf(STORE, 'if (!m.threadId && codexTakenBack(fp)) {', 'if (false) {', 'the same, in the walk of the held part'));
  ok(heldPart === 'unread true 0' && silent === 'null false 1', `the held part says it too, and the search drops no turn for it: ${heldPart}; RED (nothing said, every earlier turn taken for taken back): ${silent}`, { heldPart, silent });
  // …and the search is not done with it while such a head may still be read (主开发 r16162): when the turns before it were taken back is not known yet
  const owed = async (Store, code) => { await lay([A1, A3, A4]); return refusing(A3, code, async () => { const r = await Store.codexTakenBackSpans(ONE); return `${r.spans.length} ${r.missed}`; }); };
  const later1 = await owed(S, 'EIO'), never = await owed(S, 'EZSTHEAD'), done = await owed(copyOf(STORE, 'headLate = !forks && ', 'headLate = false && ', 'a head not read, nothing owed'), 'EIO');
  ok(later1 === '1 passes' && never === '1 null' && done === '1 null', `the head of an earlier file not read: ${later1}; one that is never read here: ${never}; RED (nothing owed): ${done}, and what was taken back there is found for good`, { later1, never, done });
  const tookOver = async (Store) => { await lay([A1, A3, A4]); fresh(A4); return refusing(A4, 'EIO', () => { const p = {}; Store.resolveCodexForkAncestry('01a2b000-0000-7000-8000-0000000000aa', [ONE], { partial: p }); return `${p.gap} ${p.gapOwn}`; }); };
  const over = await tookOver(S), unsaid = await tookOver(copyOf(STORE, "{ ends('unread', !within && !forks && codexTakenBack(present)); ", "{ if (!within) ends('unread', !forks && codexTakenBack(present)); ", 'the same, unsaid of a conversation it took over'));
  ok(over === 'unread false' && unsaid === 'null false', `and of a conversation this one took over: ${over}; RED: ${unsaid}`, { over, unsaid });
  // the walk ends on its own: a head that names its own file, and one that names a later one of the conversation
  const naming = (n, id) => { const r = JSON.parse(FIX[n][0]); r.payload.history_base.thread_id = id; return [n, DAY, [JSON.stringify(r), ...FIX[n].slice(1)].join('\n') + '\n']; };
  const rounds = async (Store) => { const r = []; for (const id of [own(A3), own(A4)]) { await lay([A1, naming(A3, id), A4]); fresh(A3); r.push(await back(Store)); } return r.join(' · '); };
  const ends = await rounds(S), endless = await rounds(copyOf(STORE, "    if (seen.has(base.fileId)) { before = 'missing'; break; }\n", '', 'the files seen, not looked at'));
  ok(ends === '1 missing · 1 missing' && endless === '64 depth · 64 depth', `an earlier file whose head names itself, or a later file: ${ends}; RED (gone round until the bound): ${endless}`, { ends, endless });
  // what a head names is looked for only as an id in Codex's closed form: any other text would be joined into a path beside the copies of a paired
  // machine. It names a file all the same: said as one that is not here, never «nothing before it» (every earlier turn dropped from the search)
  const farHost = path.join(REPO, 'data', 'remote-jsonl', `tb${process.pid}form`), outside = '../outside';
  fs.mkdirSync(path.join(farHost, 'codex'), { recursive: true }); fs.writeFileSync(path.join(farHost, 'outside.jsonl'), textOf(B1));
  const forkOf = (n) => { const r = JSON.parse(FIX[n][0]); delete r.payload.history_base; Object.assign(r.payload, { forked_from_id: outside, forked_from_ordinal_exclusive: 9 }); return [n, DAY, [JSON.stringify(r), ...FIX[n].slice(1)].join('\n') + '\n']; };
  const reached = async (Store) => { const r = []; for (const f of [naming(A4, outside), forkOf(A4)]) { await lay([f]); fresh(A4); const partial = {}, files = await Store.resolveCodexForkAncestryAsync(ONE, [], { partial }); r.push(`${files.map((e) => e.id).join() || 'nothing'} ${partial.gap} ${partial.steps.length}`); } return r.join(' · '); };
  const strict = C.extractCodexThreadMeta, BASE = 'fileId: isCodexId(hb.thread_id) ? hb.thread_id : null', FORK = '|| (m.forkedFromId && Number.isInteger(m.forkedFromOrdinal) ? { fileId: isCodexId(m.forkedFromId) ? m.forkedFromId : null';
  const reading = (a, b, fork, name) => { C.extractCodexThreadMeta = copyOf(ADAPTER, a, b, name).extractCodexThreadMeta; try { return copyOf(STORE, FORK, fork, name); } finally { C.extractCodexThreadMeta = strict; } };   // a store that reads heads by a copy's rule
  const anyText = reading(BASE, 'fileId: hb.thread_id', '|| (m.forkedFromId && Number.isInteger(m.forkedFromOrdinal) ? { fileId: m.forkedFromId', 'any text taken for an id');
  const dropped = reading("!historyBase && hb && typeof hb.thread_id === 'string' && hb.thread_id", '!historyBase && hb && isCodexId(hb.thread_id)', FORK.replace('(m.forkedFromId && ', '(isCodexId(m.forkedFromId) && '), 'a name that is no id, dropped');
  const form = await reached(S), loose = await reached(anyText), quiet = await reached(dropped); fs.rmSync(farHost, { recursive: true, force: true });
  ok(form === 'nothing missing 0 · nothing missing 0' && loose === `${outside} null 1 · ${outside} null 1` && quiet === 'nothing null 1 · nothing null 1', `a head that names a file by no id, of a take-back and of a fork: ${form.split(' · ')[0]} (what is read for it, what is said, the turns known as taken back); RED (any text looked for): ${loose.split(' · ')[0]}; RED (dropped without a word): ${quiet.split(' · ')[0]}`, { form, loose, quiet });
  // the mark of the file is of all its files: with a file before it not here the lines count otherwise, and the page is told «file-moved»
  await lay([A1, A3, A4]);
  const all = await S.codexEarlierFiles(ONE, at(A4)), marks = (Codex) => [all, all, { files: all.files.slice(1), before: 'missing' }].map((pieces) => { const g = Codex.jsonlGapInfo(at(A4), null, { always: true, pieces }); return `${g.fid.dev} ${g.fid.ino}`; });
  const mark = marks(C), same = marks(copyOf(ADAPTER, 'ino: `${ino}+${from}`', 'ino', 'the present file\'s mark alone'));
  ok(mark[0] === mark[1] && mark[0] !== mark[2] && same[0] === same[2], 'one file fewer before it is another mark, the same files the same one; RED (the present file\'s alone): one mark for two counts of lines', { mark, same });
  // the bound: 66 files, each a take-back of the one before
  const id = '01a2b000-0000-7000-8000-000000000000', files = [];
  for (let i = 0; i < 67; i++) {
    const f = i ? `01a2b000-${String(1000 + i)}-7000-8000-000000000000` : id, prev = i > 1 ? `01a2b000-${String(1000 + i - 1)}-7000-8000-000000000000` : id;
    files.push([`rollout-2026-12-22T20-00-00-${id}${i ? '_' + f : ''}.jsonl`, DAY, JSON.stringify({ timestamp: '2026-12-22T11:00:00.000Z', ordinal: i, type: 'session_meta', payload: { id, cwd: '/srv/stand-in', ...(i ? { history_base: { thread_id: prev, end_ordinal_exclusive: i, end_byte_offset: 0 } } : {}) } }) + '\n']);
  }
  await lay(files);
  const partial = {}, far = S.resolveCodexForkAncestry(id, [], { partial });
  ok(far.length === 64 && partial.gap === 'depth' && drawn(syncRead(id))[0].content[0].params.why === 'depth', `a chain of ${files.length} files is read ${far.length} back and says that it stopped`, partial);
  const pagesFar = await S.codexEarlierFiles(id, at(files.at(-1)[0])), unbound = await copyOf(STORE, "    if (files.length >= TAKEN_BACK_UP) { before = 'depth'; break; }\n", '', 'no bound').codexEarlierFiles(id, at(files.at(-1)[0]));
  ok(pagesFar.files.length === 64 && pagesFar.before === 'depth' && unbound.files.length === 66 && unbound.before === null, `…and by the older pages: ${pagesFar.files.length} back, «${pagesFar.before}»; RED (no bound): ${unbound.files.length}`, { n: pagesFar.files.length, before: pagesFar.before, red: unbound.files.length });
  // each step reads one file's head: the loop turns between them
  const turnsIn = async (fn) => { let n = 0, im = null; const tick = () => { n++; im = setImmediate(tick); }; im = setImmediate(tick); try { await fn(); } finally { clearImmediate(im); } return n; };
  const YIELD = { walk: "    if (n % 4 === 0) await new Promise((res) => setImmediate(res));   // each step reads one file's head: a long chain never holds the loop\n", pages: '    if (files.length % 4 === 0) await new Promise((res) => setImmediate(res));\n' };
  const chainRead = (Store) => turnsIn(() => Store.resolveCodexForkAncestryAsync(id)), pagesRead = (Store) => turnsIn(() => Store.codexEarlierFiles(id, at(files.at(-1)[0])));
  const turns = [await chainRead(S), await pagesRead(S), await chainRead(copyOf(STORE, YIELD.walk, '', 'no turn between them')), await pagesRead(copyOf(STORE, YIELD.pages, '', 'no turn between them'))];
  ok(turns[0] >= 12 && turns[1] >= 12 && turns[2] <= 1 && turns[3] <= 1, `the 64 files are asked for in ${turns[0]} turns of the loop, and in ${turns[1]} for the older pages; RED (no turn between them): ${turns[2]} and ${turns[3]}`, turns);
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
    const LOW = [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;', 'const JSONL_HEAD_BYTES = 16384;'], ['const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', 'const JSONL_TAIL_BYTES = 65536;']];
    const Low = copyOf(ADAPTER, LOW, null, 'a bound of 64 KB'), Late = copyOf(ADAPTER, [...LOW, ['const cut = opts.tailOnly ? cutOf(opts.cut) : null;', 'const cut = null;']], null, 'tail before cut');
    green = ['endOffset', 'untilOrdinal'].map((k) => Low.readJsonlBounded(fp, { tailOnly: true, cut: { [k]: cut[k], untilOrdinal: cut.untilOrdinal } }));
    red = Late.readJsonlBounded(fp, { tailOnly: true, cut });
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
    // two histories leave one file at two places, read in the same moment
    const pair = async (Codex) => (await Promise.all([cut, {}].map((c) => Codex.readCodexRolloutSliced(at(A1), { cut: c })))).map(said).join(' | ');
    const Joins = copyOf(ADAPTER, [["return _slicedTurn(c ? `rollout:${c.untilOrdinal}:${c.endOffset}:${c.max || ''}` : 'rollout', fp, async () => {", "return _slicedTurn('rollout', fp, async () => {"], ['module.exports = { codexTranscriptIndex,', 'module.exports = { noteFileRefusal, codexTranscriptIndex,']], null, 'one name for every cut');
    Joins._setSlicedForTest({ afterMs: 0, storageRetryMs: 0 }); Joins.noteFileRefusal(at(A1), { why: 'a stand-in refusal' }, { history: true });   // the copy's own module: the readers refuse there too
    const two = await pair(C), joined = await pair(Joins);
    ok(two === '11 (11) | 11 (11) 12 (12) 13 (13)' && joined === '11 (11) | 11 (11)', `two cuts of one file asked at once are two reads: ${two}; RED (one name for both): the second is given the first one's, ${joined}`, { two, joined });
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
  // the ids it took over stand in its FIRST file: no file of the program's own making carries that list (measured), one a take-back began neither
  const HARNESS = 'src/harnesses/codex.js', OVER = '01a29d00-0000-7000-8000-000000000001', head1 = JSON.parse(FIX[A1][0]);
  await lay([[A1, DAY, [JSON.stringify({ ...head1, payload: { ...head1.payload, forked_from: [OVER] } }), ...FIX[A1].slice(1)].join('\n') + '\n'], A3, A4]);
  const { store } = require(path.join(REPO, HARNESS)), chains = [store.forkChain(ONE), await store.forkChainAsync(ONE)], { store: Late } = copyOf(HARNESS, 'return chainOf(p && codexTakenBack(p) && codexFileLookup(id).fp, p);', 'return chainOf(p);', 'the present file alone');
  ok(chains.every((c) => c.join() === OVER) && Late.forkChain(ONE).length === 0, 'the conversations it took over are named by its first file, and a Resume hands them on after a take-back too; RED (the present file alone): none', chains);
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

/** the hub's index of every conversation, over one of them: read() = the hub's list, then the index's own round; found(…n) → '1 0 …' */
async function indexOf(sid, over = {}) {
  const SI = require(path.join(REPO, 'src/server/search-index.js')), quiet = { log() { }, warn() { }, error() { } };
  const data = path.join(HOME, `index-${++indexes}`); fs.mkdirSync(data, { recursive: true });
  const ix = SI.create({ dataDir: data, homeDir: HOME, log: quiet, exitHook: false, bootDelayMs: 1e9, listConversations: async () => [{ sid, backend: 'codex', cwd: '/srv/stand-in' }], ...over });
  ix.start(); await ix.call('status', {});
  return {
    read: async () => { S.listCodexThreads({ activeSessions: new Map() }); await ix.backfill(); },
    found: async (...ns) => { const got = []; for (const n of ns) got.push((await ix.search({ q: `VS-U${n}` })).hits.length); return got.join(' '); },
    ask: (op, x) => ix.call(op, x),
    close: () => ix.close({ final: true }),
  };
}
let indexes = 0;
console.log('— ⑪ the search over every conversation: a taken-back turn is found no more');
{
  const one = await indexOf(ONE);
  await lay([A1]); await one.read();
  const first = await one.found(11, 12, 13);
  fs.writeFileSync(at(A3), textOf(A3)); await one.read();
  const then = await one.found(11, 12, 13, 15, 16);
  ok(first === '1 1 1' && then === '1 0 0 1 1', `11 12 13, then back before 12 and on with 15 16: found ${then} of 11 12 13 15 16`, { first, then });
  await one.close();
  const WORK = 'src/search-index-worker.js', kept = path.join(REPO, 'src', 'search-index-worker-red.js');
  fs.writeFileSync(kept, anchored(read(WORK), ' else if (spans.length) dropTakenBack(sid, host, msgs, keepTyped, spans);', '', 'nothing dropped'));
  const Keeps = await indexOf(ONE, { workerFile: kept });
  await lay([A1]); await Keeps.read(); fs.writeFileSync(at(A3), textOf(A3)); await Keeps.read();
  const still = await Keeps.found(11, 12, 13, 15, 16); await Keeps.close();
  ok(still === '1 1 1 1 1', `RED (nothing is dropped from the index): the two taken back are still found, ${still}`, still);
  // the first read of the new file is cut off (its worker ended): what was taken back is dropped by the read that comes through, later
  const died = path.join(HOME, 'ended-once'), ends = path.join(REPO, 'src', 'search-index-worker-ends.js'), TRYING = " 'trying'); // committed (autocommit): a death on this file is remembered\n";
  const cutOff = async (edits = []) => {
    fs.writeFileSync(ends, [[TRYING, `${TRYING}  if (fs.existsSync(${JSON.stringify(died)})) { fs.unlinkSync(${JSON.stringify(died)}); throw new Error('a stand-in: its worker ended'); }\n`], ...edits].reduce((text, [a, b]) => anchored(text, a, b, 'a first read that is cut off'), read(WORK)));
    const ix = await indexOf(ONE, { workerFile: ends }), grow = async () => { fs.appendFileSync(at(A3), JSON.stringify({ timestamp: '2026-12-22T23:59:00.000Z', type: 'event_msg', payload: { type: 'token_count' } }) + '\n'); await ix.read(); };
    await lay([A1]); await ix.read(); fs.writeFileSync(at(A3), textOf(A3)); fs.writeFileSync(died, '1'); await ix.read();
    const cut = await ix.found(11, 12, 13, 15); await grow(); await grow();
    const got = await ix.found(11, 12, 13, 15); await ix.close(); return `${cut} · ${got}`;
  };
  const late = await cutOff(), lateR = await cutOff([["(!cur || cur.state !== 'done')", "(!cur || cur.state === 'not-read')"]]);
  ok(late === '1 1 1 0 · 1 0 0 1' && lateR === '1 1 1 0 · 1 1 1 1', `the first read of the new file cut off, then a whole one: ${late} of 11 12 13 15; RED (a first look alone drops them): ${lateR}`, { late, lateR });
  const two = await indexOf(TWO);
  await lay([B1]); await two.read();
  const both = await two.found(41, 42);
  fs.writeFileSync(at(B2), textOf(B2)); await two.read();
  const only = await two.found(41, 42, 43), stands = said(syncRead(TWO));
  ok(both === '1 1' && only === '0 0 1' && stands === '43 (43)', `its very first turn taken back: found ${only} of 41 42 43 (the read holds «${stands}» and says nothing of the two before it)`, { both, only });
  await two.close();
  const bare = await indexOf(ONE);
  await lay([A1]); await bare.read();
  fs.writeFileSync(at(A3), FIX[A3][0] + '\n'); await bare.read();
  const none = await bare.found(11, 12, 13);
  ok(none === '1 0 0', `taken back, and nothing said since: found ${none} of 11 12 13`, none);
  await bare.close();
  await lay([A1, A2, A3, A4, B1, B2]);
  const got2 = await Promise.all([ONE, TWO].map((id) => S.codexTakenBackSpans(id))), spans = got2.map((x) => x.spans), when = (n, k) => Date.parse(FIX[n].map((l) => JSON.parse(l)).find((r) => r.type === 'response_item' && JSON.stringify(r).includes(`VS-U${k} `)).timestamp), inside = (ss, t) => ss.some((s) => t > s.after && t < s.before);
  ok(got2.every((x) => x.missed === null) && spans[0].length === 2 && spans[1].length === 1 && [[A1, 12], [A1, 13], [A2, 14], [A3, 16]].every(([n, k]) => inside(spans[0], when(n, k))) && ![[A1, 11], [A3, 15], [A4, 17], [A4, 101]].some(([n, k]) => inside(spans[0], when(n, k))) && inside(spans[1], when(B1, 41)) && !inside(spans[1], when(B2, 43)),
    'when the taken-back turns were written is read from the files: every one of them lies in a span, the file passed over too, and no turn that stands does', spans);
  // a message another session sent has no record of its own: its card is named by the list it stands in (`s<count>`), and the row goes with the turns unless that very card stands (主开发 r16354)
  const told = async (later) => {
    const live = new Map(), ix = await indexOf(ONE, { activeSessions: () => live }), ts = when(A1, 12) + 1;
    await lay([A1]); await ix.read();
    await ix.ask('appendMessages', { sid: ONE, host: '', backend: 'codex', msgs: [{ mid: 'w:s3', ts, role: 'user', who: 'peer', content: [{ type: 'text', text: 'VS-U77 from another session' }] }] });
    live.set('w', { backend: 'codex', backendSessionId: ONE, host: '', _normalizer: { messages: [{ id: 'w:s3', ts: ts + later, role: 'user' }] } });
    fs.writeFileSync(at(A3), textOf(A3)); await ix.read();
    const got = await ix.found(77, 13, 15); await ix.close(); return got;
  };
  const itself = await told(0), another = await told(5);
  ok(itself === '1 0 1' && another === '0 0 1', `a message told among the turns taken back: found while its card stands (${itself} of 77 13 15), and not for another list's card of the same name (${another})`, { itself, another });
}

console.log('— ⑫ a long one: its files share one bound, and the older pages go on where the held part begins');
{
  const TS = 'src/transcript-service.js', X = '01a2c000-0000-7000-8000-000000000000', fid = (i) => `01a2c000-000${i}-7000-8000-000000000000`, nm = (i) => `rollout-2026-12-22T21-00-0${i}-${X}${i ? '_' + fid(i) : ''}.jsonl`;
  const pad = 'x'.repeat(2 * 1048576), rec = (o, type, payload) => JSON.stringify({ timestamp: new Date(Date.UTC(2026, 11, 22, 11, minute, o)).toISOString(), ordinal: o, type, payload }) + '\n';
  let minute = 0;   // each file is begun after the last record of the one before it
  const msg = (o, n) => rec(o, 'response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: `VS-U${n} go on` }] }), fat = (o) => rec(o, 'event_msg', { type: 'stand_in_padding', text: pad });
  // the first file: 12 turns of 2 MiB, the last two taken back; the second: 10 more, the last taken back; the present one: two short turns
  const lines = [[rec(0, 'session_meta', { id: X, cwd: '/srv/stand-in' })], [], []], byte = (i, k) => Buffer.byteLength(lines[i].slice(0, k).join(''));
  for (let i = 0; i < 12; i++) lines[0].push(msg(1 + 2 * i, 200 + i), fat(2 + 2 * i));
  minute = 1; lines[1].push(rec(21, 'session_meta', { id: X, cwd: '/srv/stand-in', history_base: { thread_id: X, end_ordinal_exclusive: 21, end_byte_offset: byte(0, 21) } }));
  for (let i = 0; i < 10; i++) lines[1].push(msg(22 + 2 * i, 300 + i), fat(23 + 2 * i));
  minute = 2; lines[2].push(rec(40, 'session_meta', { id: X, cwd: '/srv/stand-in', history_base: { thread_id: fid(1), end_ordinal_exclusive: 40, end_byte_offset: byte(1, 19) } }), msg(41, 400), msg(42, 401));
  await lay([0, 1, 2].map((i) => [nm(i), DAY, lines[i].join('')]));
  const all = [...Array.from({ length: 10 }, (_, i) => 200 + i), ...Array.from({ length: 9 }, (_, i) => 300 + i), 400, 401], textIn = (ms) => ms.map((m) => Number((/VS-U(\d+)/.exec(JSON.stringify(m.content)) || [])[1])).filter(Boolean);
  const log = console.warn; console.warn = () => { };
  try {
    const svc = require(path.join(REPO, TS)).createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null }), ref = { backend: 'codex', sessionId: X, cwd: '/srv/stand-in' };
    const held = await hubRead(X), sync = syncRead(X), nums = said(held).split(' ').map(Number), bytes = held.reduce((n, r) => n + JSON.stringify(r).length, 0);
    const g = await svc.gapInfo(ref), total = 21 + 19 + 3;
    ok(nums.length < all.length && bytes < 33 * 1048576 && said(sync) === said(held) && !held.some((r) => r.subtype === 'vs_earlier_not_here'), `three files of ${Math.round([0, 1, 2].reduce((n, i) => n + byte(i, 99), 0) / 1048576)} MiB hold ${Math.round(bytes / 1048576)} MiB together, the latest: turns ${nums[0]} to ${nums.at(-1)}, the same on both roads`, { nums, bytes });
    // the worker refuses to say how much each file gives: the places the history names and the sizes seen say the same
    const asked = [...(await S.codexEarlierFiles(X, g.fp)).files, { fp: g.fp }].map((f) => ({ ...f, threadId: X })), pool = C.transcriptPool(), plan = async (Codex) => JSON.stringify((await Codex.codexHeldAsync(asked)).gives);
    const byWorker = await plan(C), refusing = { call: () => Promise.reject(Object.assign(new Error('a stand-in refusal'), { status: 503, code: 'no-worker' })) };
    C._setTranscriptPoolForTest(refusing); let bySize; try { bySize = await plan(C); } finally { C._setTranscriptPoolForTest(pool); }
    const Loose = copyOf(ADAPTER, '  return codexHeld(files, (f) => (f.refused ? null : Number.isInteger(f.endOffset) ? f.endOffset : codexHeadSize(f.fp)));\n', '  return { gives: files.map(() => ({})), whole: true };\n', 'no bound without a worker'); Loose._setTranscriptPoolForTest(refusing);
    const loose = await plan(Loose);
    ok(/"max":\d+/.test(byWorker) && bySize === byWorker && !loose.includes('max'), `the worker refusing that question: the same shares by the sizes, ${bySize}; RED (every file whole): ${loose}`, { byWorker, bySize, loose });
    const older = await svc.gapSlabAt(ref, g.fp, 0, g.gap.tailStartLine, { totalLines: g.gap.totalLines }), below = textIn(older.messages);
    ok(g.gap.totalLines === total && [...below, ...nums].join() === all.join(), `the older pages give the rest: ${below[0]} to ${below.at(-1)}, then ${nums[0]} — no turn missing, none twice, none that was taken back`, { gap: g.gap, below, nums });
    ok(!Object.keys(g.gap).includes('parts') && !JSON.stringify(g.gap).includes(HOME) && g.gap.parts.length === 3, 'the answer names no file of this machine');
    const map = await svc.fullTurnmap(ref, g.fp), mid = await svc.gapSlabAt(ref, g.fp, map[9].line, map[10].line + 1, { totalLines: total });
    ok(map.length === all.length && map.every((t, i) => !i || t.line > map[i - 1].line) && textIn(mid.messages).join() === '209,300', `the map of all ${map.length} turns, in one count of lines; a jump to a line lands on its turn, over the seam of two files (${textIn(mid.messages).join(' then ')})`, map.map((t) => t.line));
    const pages = []; let before = null;
    for (let i = 0; i < 9; i++) { const p = await svc.searchPage(ref, g.fp, 'go on', { before, gap: g.gap }); pages.push(p); if (!p.more) break; before = p.before; }
    const hits = pages.flatMap((p) => p.hits.map((h) => h.line)), lineOf = new Set(map.map((t) => t.line));
    ok(new Set(hits).size === all.length && hits.every((l) => lineOf.has(l)) && pages.at(-1).more === false, `the search on disk: ${hits.length} hits over ${pages.length} pages, a file at a time, each on its turn's line`, pages.map((p) => ({ hits: p.hits.map((h) => h.line), covered: p.covered, before: p.before, not: p.notSearched })));
    const One = copyOf(TS, 'const st = wentBack(r, fp);', 'const st = null;', 'the present file alone').createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null });
    const red = await One.gapInfo(ref);
    ok(red.gap === null, `RED (the present file alone): no older page is offered, and turns ${below[0]} to ${below.at(-1)} cannot be reached`, red.gap);
    const Each = copyOf(STORE, 'const held = files.length > 1 || partial.gap ? codexHeld(files, ', 'const held = files.length > 1 || partial.gap ? ((list) => ({ gives: list.map(() => ({})), whole: true }))(files, ', 'a bound a file');
    const much = said(syncRead(X, Each)).split(' ').length;
    ok(much === all.length, `RED (a bound a file): all ${much} turns at once, ${Math.round((byte(0, 21) + byte(1, 19)) / 1048576)} MiB held for one conversation`, much);
    // a machine's own agent scans its files with this same service (the page of a paired machine asks it so)
    const agent = await svc.searchFull(ref, g.fp, 'go on'), alone = C.searchJsonlFull(g.fp, 'codex', 'go on').matches.map((m) => m.line);
    ok(agent.matches.map((m) => m.line).join() === map.map((t) => t.line).join() && agent.truncated === false, `a machine's own scan: ${agent.matches.length} hits, each on its turn's line in them all; RED (the present file alone): ${alone.length}, on the lines ${alone.join(' and ')}`, agent);
    ok(C.searchJsonlFull(g.gap.parts[0].fp, 'codex', 'go on', 3, { to: 6 }).truncated === false && C.searchJsonlFull(g.gap.parts[0].fp, 'codex', 'go on', 3, { to: 7 }).truncated === true, 'a scan that ends at its file\'s last line in this history is whole; one that ends at its hits is not');
    // TAKEN BACK ONCE MORE WHILE A PERSON PAGES (主开发 r16162): a line's number is of the list of files it was counted over, so the next ask names
    // another mark (the route answers «file-moved» and the page begins again); a page being read ends over the files it began with
    const Lone = copyOf(TS, 'file: fileMark(conv, fid.dev, fid.ino)', 'file: fileMark(conv, 0, 0)', 'a mark of the conversation alone').createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null });
    const ask = async (v = svc) => v.gapInfo(ref, { always: true, mark: true }), at32 = async (a) => textIn((await svc.gapSlabAt(ref, a.fp, 32, 34, { totalLines: a.gap.totalLines })).messages).join();
    const was = await ask(), wasR = await ask(Lone), there = await at32(was);
    minute = 3; fs.writeFileSync(at(nm(3)), rec(32, 'session_meta', { id: X, cwd: '/srv/stand-in', history_base: { thread_id: fid(1), end_ordinal_exclusive: 32, end_byte_offset: byte(1, 11) } }) + msg(33, 500) + msg(34, 501));
    S.listCodexThreads({ activeSessions: new Map() });
    const is = await ask(), isR = await ask(Lone), now32 = await at32(is), still = await at32(was);
    ok(was.fp === at(nm(2)) && is.fp === at(nm(3)) && there === '305' && now32 === '500' && still === '305' && !!was.gap.file && was.gap.file !== is.gap.file, `taken back once more between two older pages: lines 32 and 33 held turn ${there} and hold ${now32} now; the next ask names another mark, and the page begun before still reads ${still}`, { was, is, there, now32, still });
    ok(!!wasR.gap.file && wasR.gap.file === isR.gap.file, 'RED (a mark of the conversation alone): one mark for two counts of lines, and the next page is of another turn', { was: wasR.gap.file, is: isR.gap.file });
    // the index over it, read at each stage: what the read does not hold is not what was taken back
    const ix = await indexOf(X), stage = async (n) => { await lay(Array.from({ length: n }, (_, i) => [nm(i), DAY, lines[i].join('')])); await ix.read(); };
    await stage(1); const s1 = await ix.found(200, 209, 210, 211);
    await stage(2); const s2 = await ix.found(200, 209, 210, 211, 300, 309);
    await stage(3); const s3 = await ix.found(200, 201, 209, 210, 211, 300, 308, 309, 400, 401);
    await ix.close();
    ok(s1 === '1 1 1 1' && s2 === '1 1 0 0 1 1' && s3 === '1 1 1 0 0 1 1 0 1 1', `the index over it: turns 200 and 201 are older than the held part and are still found; the ones taken back (210 211, then 309) are not`, { s1, s2, s3 });
    // its present file compressed: the same part is held, by its real bytes, and the older pages meet it there
    const meets = async (files) => { await lay(files); const h = said(await hubRead(X)), z = await svc.gapInfo(ref), o = textIn((await svc.gapSlabAt(ref, z.fp, 0, z.gap.tailStartLine, { totalLines: z.gap.totalLines })).messages); return { h, o, gap: z.gap, ok: h === said(held) && said(syncRead(X)) === h && [...o, ...nums].join() === all.join() }; };
    if (F.ZSTD_SUPPORTED) {
      const z = await meets([...[0, 1].map((i) => [nm(i), DAY, lines[i].join('')]), [nm(2) + '.zst', DAY, zlib.zstdCompressSync(Buffer.from(lines[2].join('')))]]);
      const fresh = await indexOf(X); await fresh.read(); const f = await fresh.found(300, 308, 309, 400); await fresh.close();
      ok(z.ok && f === '1 1 0 1', `its present file compressed: the same turns are held, the older pages meet them, and the index's first read of it finds an earlier file's turns: ${f} of 300 308 309 400`, { ...z, f });
    }
    // the byte place it was handed is not one (or not there): the ordinal says the place, to the read and to the pages alike
    for (const place of [7, undefined]) {
      const head = JSON.parse(lines[2][0]); head.payload.history_base.end_byte_offset = place;
      const z = await meets([...[0, 1].map((i) => [nm(i), DAY, lines[i].join('')]), [nm(2), DAY, JSON.stringify(head) + '\n' + lines[2].slice(1).join('')]]);
      ok(z.ok, `a take-back whose byte place is ${place === undefined ? 'absent' : 'wrong'}: the same part is held and the older pages meet it`, z);
    }
    // its first file is not here: the held part begins in the middle, so the page where the history starts says it, and no other
    const early = '01a2c000-0000-7000-8000-0000000000aa', from = (i, base) => { minute = i; return rec(i ? 21 : 0, 'session_meta', { id: X, cwd: '/srv/stand-in', history_base: base }) + lines[i].slice(1).join(''); };
    const second = from(0, { thread_id: X, end_ordinal_exclusive: 0, end_byte_offset: 0 }), end = Buffer.byteLength(second.split('\n').slice(0, 21).join('\n') + '\n');
    await lay([[`rollout-2026-12-22T21-00-00-${X}_${early}.jsonl`, DAY, second], [nm(1), DAY, from(1, { thread_id: early, end_ordinal_exclusive: 21, end_byte_offset: end })], [nm(2), DAY, lines[2].join('')]]);
    const held2 = await hubRead(X), g2 = await svc.gapInfo(ref), top = (await svc.gapSlabAt(ref, g2.fp, 0, 3, { totalLines: g2.gap.totalLines })).messages, next = (await svc.gapSlabAt(ref, g2.fp, 3, g2.gap.tailStartLine, { totalLines: g2.gap.totalLines })).messages;
    const notice = (ms) => ms.filter((m) => (m.content[0] || {}).say === 'earlier-not-here').length;
    // …and what that costs: which files come before is asked for ONCE a page, and that ask walks the folders once, for the one that is not here
    const RT = 'src/routes/sessions.js', pageOf = (R) => {
      R.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: () => null, BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: () => undefined });
      const handle = R.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
      return async (query) => { let body = null; const res = { status: () => res, json: (x) => { body = x; return res; }, set: () => res, setHeader() { }, on() { }, end() { } }; await handle({ query: { backend: 'codex', backendSessionId: X, cwd: '/srv/stand-in', ...query }, headers: {}, on() { } }, res); return body; };
    };
    const costs = async (R) => { const page = pageOf(R), was = pool.call, ops = []; pool.call = function (op, ...a) { ops.push(op); return was.call(this, op, ...a); }; try { const lines = await page({ endLine: '3', count: '3' }), n = ops.filter((x) => x === 'earlierFiles').length, m = await page({ fullturnmap: '1' }); return `${textIn(lines.messages).length} ${n} · ${m.fullTurns.length} ${ops.filter((x) => x === 'earlierFiles').length - n}`; } finally { pool.call = was; } };
    const walks = (known) => new Promise((res, rej) => { const w = new Worker(`const fs = require('node:fs'), real = fs.readdirSync; let n = 0; fs.readdirSync = function (d, ...a) { if (d === ${JSON.stringify(SESSIONS)}) n++; return real.call(this, d, ...a); }; require(${JSON.stringify(path.join(REPO, STORE))}).codexEarlierFiles(${JSON.stringify(X)}, ${JSON.stringify(g2.fp)}, ${JSON.stringify(known)}).then((r) => require('node:worker_threads').parentPort.postMessage(r.before + ' ' + n));`, { eval: true }); w.once('message', (m) => { res(m); w.terminate(); }); w.once('error', rej); });
    const cost = await costs(require(path.join(REPO, RT))), twice = await costs(copyOf(RT, [['fullTurnmap(ref, fp, gap, ', 'fullTurnmap(ref, fp, null, '], ['parts: gap.parts || null, ', '']], null, 'the parts not handed on')), walk = await walks(C.knownCodexFiles(X)), blind = await walks([]);
    ok(/^[1-9]\d* 1 · \d+ 1$/.test(cost) && twice === cost.replace(/ 1 · /, ' 2 · ').replace(/ 1$/, ' 2') && walk === 'missing 1' && blind === 'missing 3', `one earlier file that is not here costs a page one ask and one walk (turns and asks, of a page and of the turn map: ${cost}; ${walk}); RED: ${twice}, and with no name handed on ${blind}`, { cost, twice, walk, blind });
    ok(!held2.some((r) => r.subtype) && notice(top) === 1 && top[0].content[0].params.why === 'missing' && notice(next) === 0 && [...textIn(top), ...textIn(next), ...said(held2).split(' ').map(Number)].join() === all.join(), 'its first file is not here: the oldest page says so, first; the held part and the page after it do not', { held: said(held2), top: top[0].content[0], next: notice(next) });
  } finally { console.warn = log; }
}

console.log('— ⑬ a file of it that cannot be unpacked: said in its place, and the rest is read');
if (F.ZSTD_SUPPORTED) {
  // THE DOOR OF THE COMPRESSED RECORDS (B-574d, src/zst-plain.js) stands before every read, as on the hub: a copy that is not made yet is made, here with
  // a bound of 1000 bytes, and a record past it is marked in the ask
  const DOOR = 'src/zst-plain.js', ZP = require(path.join(REPO, DOOR)), Small = C, copies = new Set();
  const bounded = (head, tail) => copyOf(ADAPTER, [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;', `const JSONL_HEAD_BYTES = ${head};`], ['const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', `const JSONL_TAIL_BYTES = ${tail};`]], null, 'small bounds'), Tight = bounded(100, 2000);
  const zst = (n) => [n + '.zst', DAY, zlib.zstdCompressSync(Buffer.from(textOf(n)))], WORKER = 'src/transcript-worker.js';
  // the worker's body, in this process, over a given copy of the adapter; its merged read, and the older pages' answer over the same copy
  const OVER = ["function _codex() { return require('./adapters/codex'); }", 'function _codex() { return globalThis.__standInCodex; }'], Over = copyOf(WORKER, ...OVER, 'a given adapter in the worker\'s body');
  const road = (Codex, { Door = ZP, Body = Over, max = 1000, slow = false, plan = true, then = null } = {}) => Door.withDoor({ call: async (op, q) => {
    if (q.plan && !plan) throw Object.assign(new Error('a stand-in: no turn free'), { code: 'history_busy' });
    if (op === 'unpack') { Codex = then || Codex; if (slow) throw Object.assign(new Error('not unpacked within its time'), { code: 'EZSTSLOW' }); const r = await Door.landPlain(q.fp, { known: q.known, keep: q.keep, limits: { max } }); if (r.plain) copies.add(r.plain); return r; }
    globalThis.__standInCodex = Codex; let out; try { out = Body.runOp(op, q); } finally { delete globalThis.__standInCodex; }
    return (await out).result;
  } });
  const bare = () => { for (const f of copies) fs.rmSync(f, { force: true }); copies.clear(); };   // no copy of this section's stands
  const merged = async (Codex, id = ONE, by = {}) => {
    const partial = {}, { files } = S.codexHistoryFiles(id, S.resolveCodexForkAncestry(id, [], { partial })), pool = road(Codex, by), { token } = await pool.call('codexHistoryMergedPage', { files, gap: partial });
    return (await pool.call('codexHistoryMergedPage', { token, start: 0, count: 1e6, liveBuffer: '' })).records;
  };
  const pagesOf = async (Codex, n = A4, id = ONE, by = {}) => road(Codex, by).call('gapInfo', { fp: at(n), always: true, pieces: await S.codexEarlierFiles(id, at(n)) });
  const refusedBy = async (ask) => { try { return shown(await ask); } catch (e) { return e.code; } };
  const whys = (g) => g.parts.map((p) => (p.holes || []).map((h) => h.why).join('+')).join('|');
  const shown = (recs) => recs.map((r) => (r.subtype === 'vs_earlier_not_here' ? `[${r.why}]` : said([r]))).filter(Boolean).join(' '), quiet = (g) => !g.parts.some((p) => p.holes);
  await lay([A1, zst(A3), A4]);
  const MIDDLE = '11 (11) [unread] 17 (17) 101 (101)', recs = await merged(Small), mm = new CodexMessageManager('w-hole'); mm.convertHistory(recs);
  const card = mm.messages.find((m) => m.content[0] && m.content[0].say === 'earlier-not-here');
  ok(shown(recs) === MIDDLE && card.content[0].params.why === 'unread' && /could not be read/.test(card.content[0].text), `the file in the middle: what came before it and after it is shown, and the notice stands between them: ${shown(recs)}`, card);
  // the hub's own roads with that door: the merged read; a file at a time by the worker's plan; the same where the worker gives none; the
  // search index's thread, which makes the copies first (unpackHere) and then only looks
  const real = C.transcriptPool(), warned = console.warn; C._setTranscriptPoolForTest(road(C)); console.warn = () => { };
  try {
    const noMerge = ["const got = await require('./adapters/codex').codexHistoryMergedPagedAsync(", 'const got = await (async () => null)('];
    const Paged = copyOf(STORE, [noMerge], null, 'no merged read'), REST = '11 (11) 17 (17) 101 (101)';
    const via = async (Store) => { const r = reader(ONE, Store), got = await r.rawAsync(); return `${shown(got)} ${r.notLoaded ? 'not loaded: ' + r.notLoadedReaderCause : 'loaded'}`; };
    const all = async (by = {}) => { const out = []; for (const [Store, more] of [[S], [Paged], [Paged, { plan: false }]]) { C._setTranscriptPoolForTest(road(C, { ...by, ...more })); out.push(await via(Store)); } C._setTranscriptPoolForTest(road(C, by)); return out; };
    const roads = await all();
    ok(roads.every((x) => x === `${MIDDLE} loaded`), 'the hub\'s three roads say it in the same place, and the conversation is loaded: it scrolls', roads);
    globalThis.__standInZst = { ...ZP, unpackedHere: async (fp) => { const r = fp.endsWith('.zst') ? await ZP.landPlain(fp, { limits: { max: 1000 } }) : {}; if (r.refused) throw Object.assign(new Error('a record past the bound'), { code: r.refused }); return true; } };
    const Index = (more = []) => copyOf(STORE, [["= require('./zst-plain.js'), threadId = getCodexHistorySessionId(this._session), partial = {}, files = [];", '= globalThis.__standInZst, threadId = getCodexHistorySessionId(this._session), partial = {}, files = [];'], ...more], null, 'that bound on the search index\'s thread');
    const thread = async (Store) => { const r = reader(ONE, Store); await r.unpackHere(); return `${shown(r.raw())} ${r.notLoaded ? 'not loaded' : 'loaded'}`; };
    const ix = await thread(Index()), blind = await thread(Index([['no = this._passed && this._passed.get(fp), r = no', 'no = null, r = no']]));
    ok(ix === `${MIDDLE} loaded` && blind === `${REST} not loaded`, `the search index's thread reads the others of it too: ${ix}; RED (what the door said of it not kept): ${blind}`, { ix, blind });
    // every file of it refused: no hole among others, the cause by name
    await lay([zst(A1), zst(A3), zst(A4)]);
    const none = await all(); let word = null; try { await reader(ONE, Index()).unpackHere(); } catch (e) { word = e.code; }
    ok(none.every((x) => x === ' not loaded: too-large') && word === 'EZSTBIG', `every file of it past the bound, on the three roads:${none.join(' |')}; the search index is refused by name`, { none, word });
    await lay([A1, zst(A3), A4]);
    // refused for a cause that passes (its time ran out): it may still come, so nothing is said in its place and the page asks again
    const HOLE = 'if (STAYS.includes(code)) holes.push({ fp: f.fp, after: S.lastTimeOf(history) });', body = (to, why) => copyOf(WORKER, [OVER, [HOLE, to]], null, why);
    bare();
    const late = await all({ slow: true }); C._setTranscriptPoolForTest(road(C, { slow: true, Body: body(HOLE.slice(HOLE.indexOf('holes')), 'a hole whatever the cause') }));
    const lateR = await via(S); C._setTranscriptPoolForTest(road(C, { Body: body(';', 'no word in its place') }));
    const mute = await via(S);
    ok(late.every((x) => x === `${REST} not loaded: busy`) && lateR === `${MIDDLE} not loaded: busy`, `one whose unpacking ran out of its time, on the three roads: ${late.join(' | ')}; RED (a hole whatever the cause): ${lateR}`, { late, lateR });
    ok(mute === `${REST} loaded`, `RED (no word in its place): turns are gone and nothing says so — ${mute}`, mute);
    // the door was asked for a file, and by the read's next turn the held part ends before it: it is no part of what is read
    await lay([zst(A1), A3, A4]);
    const EACH = 'this._sayNotRead((got.refused || []).map((r) => (went.get(r.fp) ? notRead(r.fp) : notReadOf(r, r.fp))), got.historyCount);', Counts = copyOf(STORE, EACH, 'this._sayNotRead(files.filter((f) => went.get(f.fp)).map((f) => notRead(f.fp)), got.historyCount);', 'every file the door refused');
    const past = []; for (const Store of [S, Counts]) { C._setTranscriptPoolForTest(road(C, { slow: true, then: Tight })); past.push(await via(Store)); }
    const HELD = shown(await merged(Tight));
    ok(!HELD.includes('[') && past[0] === `${HELD} loaded` && past[1] === `${HELD} not loaded: busy`, `a file the held part no longer reaches: ${past[0]}; RED (every file the door refused): ${past[1]}`, past);
    // the older pages come in pages of work: a file refused for good is asked of the door once, not at every one
    const paged = async (Door) => {
      let asked = 0, n = 0; const file = { fp: at(A3) + '.zst' };
      C._setTranscriptPoolForTest(Door.withDoor({ call: async (op, q) => {
        if (op === 'unpack') { asked++; return { refused: 'EZSTBIG', state: 'as it is' }; }
        if (!q.pieces.files[0].refused) throw Object.assign(new Error('no copy yet'), { code: 'EZSTNOTREADY', params: { fp: file.fp } });
        return ++n < 4 ? { __foldMore: { pos: n, size: 4, long: null } } : { parts: [] };
      } }));
      await C.jsonlGapInfoAsync(at(A4), null, { always: true, pieces: { files: [file], before: null } }); return asked;
    };
    const once = await paged(ZP), every = await paged(copyOf(DOOR, 'opts.onMarked(p);', ';', 'the marks not handed on'));
    ok(once === 1 && every === 4, `an answer in four pages: the door is asked for the refused file ${once} time; RED (the marks not handed on): ${every}`, { once, every });
    await lay([A1, zst(A3), A4]);
    // WHAT LIES BEHIND IT KEEPS ITS PLACE: every turn of the whole map opens on that turn, the ones behind the hole too (a jump, 主开发 r16162). The map's
    // first entry is the program's own message, the environment it runs in: it names no turn of these
    C._setTranscriptPoolForTest(road(C));
    const TS = 'src/transcript-service.js', jumps = async (T) => {
      const svc = T.createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null }), ref = { backend: 'codex', sessionId: ONE, cwd: '/srv/stand-in' }, { gap, fp } = await svc.gapInfo(ref, { always: true }), on = [];
      const map = await svc.fullTurnmap(ref, fp);
      for (const [i, t] of map.entries()) on.push((/VS-U(\d+)/.exec(JSON.stringify((await svc.gapSlabAt(ref, fp, t.line, map[i + 1] ? map[i + 1].line : gap.totalLines, { totalLines: gap.totalLines })).messages)) || [])[1] || 'none');
      return on.join(' ');
    };
    const jump = await jumps(require(path.join(REPO, TS))), jumpR = await jumps(copyOf(TS, 'line: x.line + p.from });', `line: x.line + p.from + (p.from ? ${FIX[A3].length} : 0) });`, 'the refused file counted in the map'));
    ok(jump === 'none 11 17 101' && jumpR.startsWith('none 11 ') && jumpR !== jump, `a jump to each turn, the refused file between them: ${jump}; RED (the refused file counted in the map): ${jumpR}`, { jump, jumpR });
  } finally { C._setTranscriptPoolForTest(real); console.warn = warned; delete globalThis.__standInZst; }
  // the mark itself: the merged read passes over a marked file without a look at its copy, and the older pages' ask carries the mark too
  const Looks = copyOf(ADAPTER, '  if (f.refused) return null;\n', '', 'the mark not read'), Files = copyOf(DOOR, '  if (!othersOf(p).length) return null;\n', '  return null;\n', 'the mark for a list of files alone');
  const m1 = await refusedBy(merged(Looks)), m2 = await refusedBy(pagesOf(Small, A4, ONE, { Door: Files }).then(() => []));
  ok(m1 === 'EZSTNOTREADY' && m2 === 'EZSTBIG', `RED (the mark not read): the merged read asks for that copy until its tries are gone, ${m1}; RED (the older pages' files not marked): no older page at all, ${m2}`, { m1, m2 });
  // what each of its files gives, where the worker has no turn for it: a refused one is a hole there too, never bytes that push out the ones before it
  {
    const HEAD = Buffer.byteLength(textOf(A4)) + 100, small = (more = [], name = 'a bound just past the present file') => copyOf(ADAPTER, [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;', 'const JSONL_HEAD_BYTES = 100;'], ['const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', `const JSONL_TAIL_BYTES = ${HEAD};`], ...more], null, name);
    const chain = () => S.codexHistoryFiles(ONE, S.resolveCodexForkAncestry(ONE, [], { partial: {} })).files, tell = (r) => JSON.stringify(r.gives);
    const ask = async (Codex, files, by) => { for (const f of files) if (f.fp) Codex.extractCodexThreadMeta(f.fp); Codex._setTranscriptPoolForTest(road(Codex, by)); try { return tell(await Codex.codexHeldAsync(files)); } finally { Codex._setTranscriptPoolForTest(null); } };
    const files = chain().map((f) => (f.fp.endsWith('.zst') ? { ...f, refused: 'EZSTBIG' } : f)), P = small(), Blind = small([['(f.refused ? null : Number.isInteger(f.endOffset)', '(Number.isInteger(f.endOffset)']], 'the mark not read there');
    const byWorker = tell(P.codexHeld(files)), byHand = await ask(P, files, { plan: false }), byBlind = await ask(Blind, files, { plan: false });
    ok(byWorker === '[{"max":100},{"hole":true},{}]' && byHand === byWorker && byBlind === '[null,{"max":100},{}]', `with no turn of the worker's: ${byHand}, as the worker says it; RED (the mark not read there): ${byBlind}, the first file shown nowhere`, { byWorker, byHand, byBlind });
    // a superseded id of the conversation whose file is not here gives nothing, and the others are still asked of the worker (by their real bytes)
    await lay([A1, A3, zst(A4)]);
    const four = [{ fp: null, threadId: 'superseded' }, ...chain()], wide = { max: 1e6 }, Lone = small([['const here = files.filter((f) => f.fp), pool', 'const here = files.some((f) => !f.fp) ? [] : files, pool']], 'none asked where one is not here');
    const asked = await ask(P, four, wide), alone = await ask(Lone, four, wide); bare();
    ok(asked === '[{},null,{"max":100},{}]' && alone !== asked, `one of its files is not here: ${asked}; RED (none asked then): the present file by its packed size, ${alone}`, { asked, alone });
    await lay([A1, zst(A3), A4]);
  }
  const g = await pagesOf(Small);
  ok(g.parts.length === 2 && g.whole && quiet(g) && g.totalLines === g.parts[0].lines + FIX[A4].length, 'the older pages, the turn map and the search count the files that can be read (a throw here left the conversation with none of them)', g);
  await lay([zst(A1), A3, A4]);
  const t = await pagesOf(Tight);
  ok(!shown(await merged(Tight)).includes('[') && t.parts.length === 2 && t.tailStartLine > t.parts[1].from && whys(t) === 'unread|' && t.parts[0].holes[0].uuid.endsWith(own(A1)), 'and where the held part does not reach it, the older page that does says it, and the held part does not', t.parts);
  await lay([zst(A1), zst(A3), A4]);
  const Edge = bounded(100, Buffer.byteLength(textOf(A4)) - 50), e = await pagesOf(Edge);
  const edge = shown(await merged(Edge));
  ok(edge === '[unread] [unread] 17 (17) 101 (101)' && e.whole && e.parts.length === 1 && quiet(e), 'none of its earlier files can be, and the present one fills the bound: both are said, though no older page is offered', { edge, e });
  // …and one with no text in it at all: it has no head either, so what came before it is not known
  await lay([A1, [A3 + '.zst', DAY, Buffer.from('no compressed record')], A4]);
  const Throws = copyOf(DOOR, "(x && x.code === 'EZSTBAD' && othersOf(p).length)", '(false)', 'no mark for one with no text'), none = await pagesOf(Small), noneR = await refusedBy(pagesOf(Small, A4, ONE, { Door: Throws }).then(() => []));
  ok(none.whole && none.parts.length === 1 && noneR === 'EZSTBAD' && shown(await merged(Small)) === '[unread] [unread] 17 (17) 101 (101)', `one with no text in it is a hole as well, and the older pages answer; RED (no mark for it): no older page at all, ${noneR}`, { none, noneR });
  await lay([A1, A3, zst(A4)]);
  const p = await pagesOf(Small, A4 + '.zst'), last = shown(await merged(Small));
  ok(last === '11 (11) 15 (15) [unread]' && p.whole && p.parts.length === 2 && p.totalLines === p.parts[0].lines + p.parts[1].lines, `its present file is the one: the earlier ones are shown and the notice stands last: ${last}`, p);
  const Own = copyOf(DOOR, '...(fp === p.fp ? { refused: code } : {})', '', 'the present file not marked'), m3 = await refusedBy(pagesOf(Small, A4 + '.zst', ONE, { Door: Own }).then(() => []));
  ok(m3 === 'EZSTNOTREADY', `RED (the present file not marked): no older page at all, ${m3}`);
  // a file before is not here at all: one place says it, and it is where the history begins
  await lay([A4]);
  const far = await pagesOf(Tight), near = await pagesOf(Small), held = shown(await merged(Tight)), whole = shown(await merged(Small));
  ok(whole === '[missing] 17 (17) 101 (101)' && quiet(near) && !held.includes('[') && far.tailStartLine > 0 && whys(far) === 'missing', 'the file before is not here: the held part says so where it begins there; where the present file is too long to be held whole, its oldest page does', { whole, held, far: far.parts, near: near.parts });
  const alone = (gate) => copyOf(STORE, 'const held = files.length > 1 || partial.gap ? codexHeld(files, ', `const held = ${gate} ? globalThis.__standInHeld(files, `, 'that bound on the synchronous road');
  globalThis.__standInHeld = (files) => Tight.codexHeld(files);
  try {
    const now = shown(syncRead(ONE, alone('files.length > 1 || partial.gap'))), red = shown(syncRead(ONE, alone('files.length > 1')));
    ok(now === '17 (17) 101 (101)' && red === '[missing] ' + now, `the synchronous road says it no second time; RED (a lone file taken for whole): ${red}`, { now, red });
  } finally { delete globalThis.__standInHeld; }
  // …and the one before it cannot be unpacked: two things to say in one place
  await lay([zst(A3), A4]);
  const both = await pagesOf(Tight), Last = copyOf(ADAPTER, [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;', 'const JSONL_HEAD_BYTES = 100;'], ['const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', 'const JSONL_TAIL_BYTES = 2000;'], ["holes.push(notHereRecord('unread', p.fp))", "holes = [notHereRecord('unread', p.fp)]"]], null, 'the last of them alone');
  ok(whys(both) === 'missing+unread' && !shown(await merged(Tight)).includes('['), 'one file before it cannot be unpacked and the one before that is not here: both are said, the older first', both.parts);
  ok(whys(await pagesOf(Last)) === 'unread', 'RED (the last of them alone): nothing says that the beginning is not here');
  // a fork whose parent is not here, taken back after its first turn: the walk over its own files ends at its first one
  const X = '01a2d000-0000-7000-8000-000000000000', Y = '01a2d100-0000-7000-8000-000000000000', y1 = '01a2d100-0001-7000-8000-000000000000';
  const line = (o, type, payload) => JSON.stringify({ timestamp: new Date(Date.UTC(2026, 11, 22, 13, 0, o)).toISOString(), ordinal: o, type, payload }) + '\n', turn = (o, n) => line(o, 'response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: `VS-U${n} ${'y'.repeat(900)}` }] });
  const forked = line(5, 'session_meta', { id: Y, cwd: '/srv/stand-in', forked_from_id: X, history_base: { thread_id: X, end_ordinal_exclusive: 5, end_byte_offset: 4000 } }) + turn(6, 501) + turn(7, 502);
  const after = line(8, 'session_meta', { id: Y, cwd: '/srv/stand-in', forked_from_id: X, history_base: { thread_id: Y, end_ordinal_exclusive: 8, end_byte_offset: Buffer.byteLength(forked) } }) + turn(9, 503) + turn(10, 504);
  const y = [`rollout-2026-12-22T13-00-00-${Y}.jsonl`, `rollout-2026-12-22T13-00-08-${Y}_${y1}.jsonl`];
  await lay([[y[0], DAY, forked], [y[1], DAY, after]]);
  const twice = async (Codex) => { const pages = whys(await pagesOf(Codex, y[1], Y)); return [shown(await merged(Codex, Y)), pages].join(' · '); };   // the older pages first: they wait for the walk that knows what is not here
  const big = await twice(Tight), little = await twice(Small);
  ok(little === '[missing] 501 502 503 504 · |' && big === '504 · missing|', `a fork of a conversation that is not here, taken back: said once, where its own first file begins — held: ${little}; too long to be held: ${big}`, { big, little });
  await lay([[y[0], DAY, forked], [y[1], DAY, after], A4]);
  const partial = {}; await S.resolveCodexForkAncestryAsync(Y, [ONE], { partial });
  ok(partial.gap === 'missing' && partial.gapOwn === false && (await S.codexEarlierFiles(Y, at(y[1]))).before === 'missing', 'and where a conversation it took over lacks a file too, the held part says that one: its oldest page speaks of its own files alone', partial);
  // taken back five times, every earlier file compressed and none unpacked yet: one ask waits for them all
  const V = '01a2d200-0000-7000-8000-000000000000', idOf = (i) => (i ? `01a2d200-000${i}-7000-8000-000000000000` : V), chain = [];
  for (let i = 0, base = null, o = 0; i < 6; i++) {
    const text = line(o, 'session_meta', { id: V, cwd: '/srv/stand-in', ...(base ? { history_base: base } : {}) }) + turn(o + 1, 601 + i);
    base = { thread_id: idOf(i), end_ordinal_exclusive: o + 2, end_byte_offset: Buffer.byteLength(text) }; o += 2;
    const all = text + (i < 5 ? turn(o, 701 + i) : ''), name = `rollout-2026-12-22T14-00-0${i}-${V}${i ? '_' + idOf(i) : ''}.jsonl`;
    chain.push(i < 5 ? [name + '.zst', DAY, zlib.zstdCompressSync(Buffer.from(all))] : [name, DAY, all]);
  }
  await lay(chain); bare();
  const last5 = chain[5][0], wide = { max: 1e6 }, five = await pagesOf(Small, last5, V, wide), made = copies.size; bare();
  const read5 = shown(await merged(Small, V, wide)), KEPT = '601 602 603 604 605 606';
  ok(five.parts.length === 6 && five.totalLines === 12 && quiet(five) && made === 5 && read5 === KEPT, `taken back five times, every earlier file compressed: one ask makes the ${made} copies and answers over all six files; the merged read: ${read5}`, { five, made, read5 });
  const Few = copyOf(DOOR, 'most = DOOR_TRIES + othersOf(p).length;', 'most = DOOR_TRIES;', 'three tries, however many files'), few = [];
  for (const ask of [() => pagesOf(Small, last5, V, { ...wide, Door: Few }).then(() => []), () => merged(Small, V, { ...wide, Door: Few })]) { bare(); few.push(await refusedBy(ask())); }
  bare();
  // …and where the present file alone fills the held part, none of those before it is unpacked for that read
  const SHORT = '    if (share && !share.whole()) { gives.unshift(null); continue; }', full = Buffer.byteLength(chain[5][2]) - 10, All = copyOf(ADAPTER, [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;', 'const JSONL_HEAD_BYTES = 1;'], ['const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', `const JSONL_TAIL_BYTES = ${full};`], [SHORT, '    ;']], null, 'every size asked for');
  const made1 = [];
  for (const Codex of [bounded(1, full), All]) { bare(); await merged(Codex, V, wide); made1.push(copies.size); }
  bare();
  ok(made1.join() === '0,5', `a present file that fills the held part: ${made1[0]} of the five before it unpacked for the merged read; RED (every size asked for): ${made1[1]}`, made1);
  // the search index's thread makes them in one go: all are held in hand together, and one behind the held part is not made
  const keeps = [], ixRead = async ({ hold = ZP.hold, held = null } = {}) => {
    bare(); keeps.length = 0; globalThis.__standInHeld = held;
    globalThis.__standInZst = { ...ZP, hold, unpackedHere: (fp) => ZP.plainReady(fp, async (f, known, keep) => { keeps.push(keep.length); const r = await ZP.landPlain(f, { known, keep, limits: wide }); copies.add(r.plain); return r; }).then(() => true) };
    try {
      const Ix = copyOf(STORE, [["= require('./zst-plain.js'), threadId = getCodexHistorySessionId(this._session), partial = {}, files = [];", '= globalThis.__standInZst, threadId = getCodexHistorySessionId(this._session), partial = {}, files = [];'], ...(held ? [['const { gives } = codexHeld(files, ', 'const { gives } = globalThis.__standInHeld(files, ']] : [])], null, 'the index\'s thread'), r = reader(V, Ix);
      await r.unpackHere(); return held ? String(copies.size) : `${shown(r.raw())} · ${keeps.join()}`;
    } finally { delete globalThis.__standInZst; delete globalThis.__standInHeld; bare(); }
  };
  const inHand = await ixRead(), loose = await ixRead({ hold: () => () => { } }), few1 = await ixRead({ held: bounded(1, full).codexHeld }), all1 = await ixRead({ held: All.codexHeld });
  ok(inHand === `${KEPT} · 6,6,6,6,6` && loose === `${KEPT} · 0,0,0,0,0`, `on the search index's thread: ${inHand} — the six files' copies are in hand while each is made; RED (not held): ${loose}, so the folder's bound may take one before it is read`, { inHand, loose });
  ok(few1 === '0' && all1 === '5', `and ${few1} are made where the present file fills the held part; RED (every size asked for): ${all1}`, { few1, all1 });
  ok(few.join() === 'EZSTNOTREADY,EZSTNOTREADY', `RED (three tries, however many files it names): the older pages and the merged read are refused, ${few.join(' and ')}`, few);
}

console.log('— ⑭ on a paired machine: each of its files is fetched under its own name, and it reads as it does here');
{
  const HOSTS = 'src/hosts.js', { HostManager } = require(path.join(REPO, HOSTS)), CX = require(path.join(REPO, 'src/harnesses/codex.js'));
  const FAR = path.join(HOME, 'far'), farDay = path.join(FAR, '.codex', 'sessions', '2026', '12', '22'), COPIES = path.join(REPO, 'data', 'remote-jsonl');   // the copies' folder is the running tree's (the finder's root), here this run's own
  const sh = (cmd) => execFileSync('sh', ['-c', cmd], { env: { PATH: process.env.PATH, HOME: FAR }, cwd: FAR, maxBuffer: 64 * 1048576 });
  const farLay = (files) => { fs.rmSync(farDay, { recursive: true, force: true }); fs.mkdirSync(farDay, { recursive: true }); for (const f of files) { const [n, text] = Array.isArray(f) ? f : [f, textOf(f)]; fs.writeFileSync(path.join(farDay, n), text); } };
  // another file put under a name that stands, as a program does it: written beside and renamed over, so its number is another one (deleted and written anew, a
  // disk may give the number out again within the same second)
  const farOver = ([n, text]) => { fs.writeFileSync(path.join(farDay, n + '.new'), text); fs.renameSync(path.join(farDay, n + '.new'), path.join(farDay, n)); };
  const inWorker = () => new Promise((res, rej) => { const w = new Worker(`require('node:worker_threads').parentPort.postMessage(require(${JSON.stringify(path.join(REPO, ADAPTER))}).codexConversationFiles(${JSON.stringify(ONE)}))`, { eval: true }); w.once('message', (m) => { res(m); w.terminate(); }); w.once('error', rej); });
  const made = [], quiet = console.warn, clock = Date.now; let k = 0, asked = [], broken = null, slip = 0;
  const machine = (rung, HM = HostManager) => {
    const id = `tb${process.pid}n${++k}`, hm = new HM({ dataDir: path.join(HOME, 'hub', id) });
    hm.dataDir = path.join(REPO, 'data'); made.push(path.join(COPIES, id));
    hm._state.hosts.push({ id, name: 'P', ...(rung === 'slab' ? { transport: 'dial' } : {}) });
    const ask = (what) => { asked.push(what); if (broken && what.includes(broken)) { if (slip) Date.now = () => clock() + slip; throw new Error('the link was lost'); } };
    hm._ssh = async (h, cmd) => { if (rung === 'slab') throw new Error('not on this rung'); ask(cmd); return sh(cmd); };
    hm.deviceBounded = async () => ({
      runCmd: async (c, args) => { ask(args.at(-1)); return { stdout: sh(args.at(-1)).toString(), stderr: '', code: 0 }; },
      fsStat: async (p) => { ask(p); const s = fs.statSync(p); return { stat: { size: s.size, mtimeMs: s.mtimeMs } }; },
      fsReadRange: async (p, off, len) => { ask(p); return { data: fs.readFileSync(p).subarray(off, off + len), counted: true }; },
    });
    const fetch = async () => { asked = []; const fp = await hm.fetchTranscript(id, 'codex', ONE); return fp && path.relative(path.join(COPIES, id, 'codex'), fp); };
    return { id, hm, fetch, copies: () => fs.readdirSync(path.join(COPIES, id, 'codex')).filter((n) => !n.endsWith('.meta')).sort() };
  };
  const here = async (id) => said(await hubRead(ONE, S, { host: id })), FIRST = said(textOf(A1).trim().split('\n').map((l) => JSON.parse(l)));
  try {
    for (const rung of ['slab', 'ssh']) {
      const far = machine(rung), name = rung === 'slab' ? 'over its agent' : 'over ssh';
      await lay([]); farLay([A1]);
      const f1 = await far.fetch(), h1 = await here(far.id), c1 = far.copies();
      ok(f1 === `${ONE}.jsonl` && c1.join() === f1 && h1 === FIRST && FIRST !== ONE_WHOLE, `${name}: never taken back — one copy, under the conversation's id, as before`, { f1, c1, h1 });
      farLay([A1, A2, A3, A4]);
      const f2 = await far.fetch(), h2 = await here(far.id), c2 = far.copies();
      ok(f2 === A4 && h2 === ONE_WHOLE && c2.join() === [`${ONE}.jsonl`, A3, A4].sort().join(), `${name}: taken back three times there — its latest file, the ones it goes on from, never the one passed over: ${h2}`, { f2, h2, c2 });
      const f3 = await far.fetch(), again = asked.filter((x) => x.includes(own(A3))).length;
      fs.appendFileSync(path.join(farDay, A4), FIX[A4].at(-1) + '\n');
      const f4 = await far.fetch(), grown = fs.statSync(path.join(COPIES, far.id, 'codex', A4)).size === Buffer.byteLength(textOf(A4) + FIX[A4].at(-1) + '\n');
      ok(f3 === A4 && again === 0 && f4 === A4 && grown, `${name}: the next look asks that machine nothing of the earlier file (no one writes to it again), and the present one goes on growing here`, { again, grown });
      const svc = require(path.join(REPO, 'src/transcript-service.js')).createTranscriptService({ activeSessions: new Map(), createSessionMessages: null, hosts: null });
      const lines = await svc.gapInfo({ backend: 'codex', sessionId: ONE, cwd: '/srv/stand-in', host: far.id }, { always: true });
      ok(lines.gap.parts.length === 3 && lines.gap.whole && lines.gap.totalLines === lines.gap.parts[2].from + FIX[A4].length + 1 && lines.gap.parts[2].from === 15 + 14, `${name}: its older pages count the lines of every copy, as they do here`, lines.gap.parts);
      C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();
      const copy = (n) => path.join(COPIES, far.id, 'codex', n), woke = C.codexRolloutLookup(ONE).fp, mid = C.codexFileLookup(own(A3)).fp, first = C.codexFileLookup(ONE).fp;
      const files = C.codexConversationFiles(ONE), worker = await inWorker(), known = await C.codexTranscriptIndex({});
      ok(woke === copy(A4) && mid === copy(A3) && first === copy(`${ONE}.jsonl`) && files.join() === [woke, mid, first].join() && worker.join() === files.join() && known.has(ONE) && C.knownCodexRolloutPath(ONE) === null, `${name}: after a restart the same three are found from the copies, by the hub and by its reader's own thread`, { woke, mid, first, files, worker });
      C._resetRolloutIndexForTests();
      far.hm._ssh = async () => { throw new Error('no route to that machine'); }; far.hm.deviceBounded = async () => { throw new Error('no route to that machine'); };
      console.warn = () => { };
      await far.fetch(); await C.refreshCodexRolloutIndex();
      console.warn = quiet;
      ok(C.codexRolloutLookup(ONE).fp === copy(A4) && (await here(far.id)).startsWith(ONE_WHOLE), `${name}: that machine down after a restart — the copies here are still read whole`, C.codexRolloutLookup(ONE));
      fs.rmSync(path.join(COPIES, far.id), { recursive: true, force: true });
    }
    // a conversation never taken back: no copy's head is asked for
    const stat = fs.statSync, pool = C.transcriptPool(), poolCall = pool.call, heads = async (files, HM, next = null) => {
      const m = machine(next ? 'ssh' : 'slab', HM), ops = [], read = new Set(); await lay([]); farLay(files);
      fs.statSync = function (p, ...a) { if (String(p).startsWith(path.join(COPIES, m.id)) && /extractCodexThreadMeta/.test(new Error().stack)) read.add(path.basename(String(p))); return stat.call(this, p, ...a); };
      pool.call = function (op, ...a) { ops.push(op); return poolCall.call(this, op, ...a); };
      const heard = () => ops.filter((op) => op === 'goesOnFrom').length;
      try { const got = await m.fetch(), asks = heard(), copies = m.copies().length, seen = read.size; if (next) farOver(next); await m.fetch(); return { got, copies, read: seen, asks, again: heard() - asks }; } finally { pool.call = poolCall; fs.statSync = stat; fs.rmSync(path.join(COPIES, m.id), { recursive: true, force: true }); }
    };
    const never = await heads([A1]), find = CX.store.remoteFind; CX.store.remoteFind = copyOf('src/harnesses/codex.js', '        if (!laterNames(id, names).length) return null;', '', 'its head asked all the same').store.remoteFind;
    const all = await heads([A1]).finally(() => { CX.store.remoteFind = find; });
    ok(never.got === `${ONE}.jsonl` && never.read + never.asks === 0 && all.got === never.got && all.asks === 1, `never taken back: the head of its copy is asked for ${never.asks} times; RED (asked all the same): ${all.asks}`, { never, all });
    // taken back: which file a copy goes on from is written in its head: the transcript worker reads that head, never the hub's loop (主开发 r15241)
    const byWorker = await heads([A1, A3, A4]), onLoop = await heads([A1, A3, A4], copyOf(HOSTS, 'const f = await rf.fileBefore(names, copy);', "require('./adapters/codex').extractCodexThreadMeta(copy); const f = await rf.fileBefore(names, copy);", 'a head read on this thread').HostManager);
    ok(byWorker.got === A4 && byWorker.copies === 3 && byWorker.read === 0 && byWorker.asks === 2 && onLoop.got === A4 && onLoop.read === 2, `the files before its present one: ${byWorker.asks} heads read by the worker, ${byWorker.read} on the hub's loop; RED (each read here first): ${onLoop.read}`, { byWorker, onLoop });
    CX.store.remoteFind = copyOf('src/harnesses/codex.js', '    keepBounded(COPY_BASES, copy, base);\n', '    keepBounded(COPY_BASES, copy, base); setImmediate(() => COPY_BASES.delete(copy));\n', 'what it named, not kept').store.remoteFind;
    const everyLook = await heads([A1, A3, A4]).finally(() => { CX.store.remoteFind = find; });
    ok(byWorker.again === 0 && everyLook.asks === 2 && everyLook.again === 2, `at the next look no head is asked for (${byWorker.again}): a copy's is written once; RED (not kept): ${everyLook.again}`, { byWorker, everyLook });
    // …but another file under the same name has another head: this one goes on from the first file
    const lines4 = [...FIX[A4]], head4 = JSON.parse(lines4[0]); head4.payload.history_base = JSON.parse(FIX[A3][0]).payload.history_base; lines4[0] = JSON.stringify(head4);
    const other = [A4, lines4.join('\n') + '\n'], anew = await heads([A1, A3, A4], HostManager, other), Keeps = copyOf(HOSTS, ' && rf.replaced) rf.replaced(', ' && false) rf.replaced(', 'the old head kept').HostManager, old = await heads([A1, A3, A4], Keeps, other);
    ok(anew.asks === 2 && anew.again === 1 && old.asks === 2 && old.again === 0, `a file replaced under its name: its new head is asked for (${anew.again}); RED (the old one kept): ${old.again}`, { anew, old });
    const far = machine('slab'); await lay([]); farLay([A1, A3, A4]);
    broken = A3; console.warn = () => { };
    const cut = await far.fetch(), gap = await hubRead(ONE, S, { host: far.id });
    broken = null; console.warn = quiet; far.hm._hostDownUntil.clear();   // a minute later: a machine that did not answer is not asked meanwhile
    const whole = await far.fetch(), then = await here(far.id);
    ok(cut === A4 && gap[0].subtype === 'vs_earlier_not_here' && said(gap) === '17 (17) 101 (101)' && whole === A4 && then === ONE_WHOLE, 'an earlier file that could not be read: the present one is shown, the page says the rest is not here, and the next look brings it', { cut, gap: gap[0], then });
    // its agent answers, and the FIRST file cannot be read (over the bound, say): that is one file, not the machine
    const grows = async (HM, after = 0) => {
      const m = machine('slab', HM); await lay([]); farLay([A1, A3, A4]); await m.fetch();
      const more = textOf(A4) + FIX[A4].at(-1) + '\n'; fs.writeFileSync(path.join(farDay, A4), more);
      broken = A1; slip = after; console.warn = () => { };
      const got = await m.fetch(); broken = null; slip = 0; Date.now = clock; console.warn = quiet;
      const size = fs.statSync(path.join(COPIES, m.id, 'codex', A4)).size; fs.rmSync(path.join(COPIES, m.id), { recursive: true, force: true });
      return { got, grown: size === Buffer.byteLength(more), down: !!(m.hm._hostDownUntil && m.hm._hostDownUntil.size) };
    };
    const one = await grows(), asDown = await grows(copyOf(HOSTS, "const there = h.transport === 'dial' && answered > 0 && Date.now() - answered < 10000;", 'const there = false;', 'one file not read taken for a machine that is down').HostManager);
    ok(one.got === A4 && one.grown && !one.down, 'its first file cannot be read though its agent answers: the present one goes on growing here, and the machine is not taken for one that is down', one);
    const hung = await grows(HostManager, 30000);
    ok(hung.got === A4 && hung.down, 'its agent answers and then hangs for half a minute: down for a minute as before, never waited for at every look', hung);
    ok(asDown.got === A4 && !asDown.grown && asDown.down, 'RED (that file taken for the machine): the present file is not asked for, for a minute at every look', asDown);
    const gone = machine('ssh'); await lay([]); farLay([A3, A4]);
    fs.rmSync(path.join(COPIES, far.id), { recursive: true, force: true });
    const last = await gone.fetch(), left = await hubRead(ONE, S, { host: gone.id });
    ok(last === A4 && gone.copies().join() === [A3, A4].join() && left[0].subtype === 'vs_earlier_not_here' && said(left) === '15 (15) 17 (17) 101 (101)', 'its first file is no longer on that machine: what is there is read, and the page says so', { last, left: said(left) });
    gone.hm._ssh = async () => { asked.push('ssh'); throw new Error('no route to that machine'); }; console.warn = () => { };
    const off = [await gone.fetch(), asked.length, await gone.fetch(), asked.length]; console.warn = quiet;
    ok(off[0] === A4 && off[1] > 0 && off[2] === A4 && off[3] === 0, 'that machine off, and no copy of a first file here: the latest copy kept is the answer, and for a minute the machine is not asked again', off);
    if (F.ZSTD_SUPPORTED) {
      const zst = machine('ssh'); await lay([]); farLay([A1, [A3 + '.zst', zlib.zstdCompressSync(Buffer.from(textOf(A3)))], A4]);
      const z1 = await zst.fetch(), zr = await here(zst.id), z2 = await zst.fetch(), more = asked.filter((x) => x.includes(own(A3))).length;
      ok(z1 === A4 && z2 === A4 && zr === ONE_WHOLE && more === 0, `an earlier file that machine has compressed: read whole, and not asked for again: ${zr}`, { z1, z2, zr, more });
      fs.rmSync(path.join(COPIES, zst.id), { recursive: true, force: true });
    }
    await lay([A1]); C.noteCodexRollout(ONE, path.join(COPIES, gone.id, 'codex', A4));
    ok(C.codexRolloutLookup(ONE).fp === at(A1) && C.knownCodexRolloutPath(ONE) === at(A1), 'a file of it on this machine is never passed over for a copy of another machine\'s');
    fs.rmSync(path.join(COPIES, gone.id), { recursive: true, force: true });
    // its present file cannot be brought: what is here ends before it, and says so there, on every road that reads it
    const Slow = copyOf(STORE, "const got = await require('./adapters/codex').codexHistoryMergedPagedAsync(", 'const got = await (async () => null)(', 'a file at a time');
    const ends = async (HM) => {
      const m = machine('slab', HM); await lay([]); farLay([A1, A3, A4]); broken = A4; console.warn = () => { };
      const threw = await m.fetch().then(() => false, () => true); broken = null; console.warn = quiet;
      const roads = [await hubRead(ONE, S, { host: m.id }), await hubRead(ONE, Slow, { host: m.id }), syncRead(ONE, S, { host: m.id })], last = roads.map((r) => (r.at(-1).subtype === 'vs_earlier_not_here' ? `${r.at(-1).why} ${r.at(-1).uuid.endsWith(own(A4))}` : 'none')).join(' · ');
      m.hm._hostDownUntil.clear(); await m.fetch(); const then = await hubRead(ONE, S, { host: m.id });
      fs.rmSync(path.join(COPIES, m.id), { recursive: true, force: true });
      return { threw, last, first: roads.every((r) => said(r) === FIRST), then: said(then) === ONE_WHOLE && !then.some((r) => r.subtype === 'vs_earlier_not_here') };
    };
    const cutOff = await ends(), silent = await ends(copyOf(HOSTS, 'got ? null : path.basename(now.cacheRel)', 'null', 'the file not brought, unsaid').HostManager);
    ok(cutOff.threw && cutOff.first && cutOff.last === 'unread true · unread true · unread true' && cutOff.then, 'its present file cannot be brought: the older one is shown and the history says, where it ends, that a part is not here; the next look brings it and the notice is gone', cutOff);
    ok(silent.last === 'none · none · none' && silent.first, 'RED (that file unsaid): the turns taken back stand as the conversation\'s last', silent);
    // the copies of two machines: the latest is the present one whichever folder is read first, on the hub's thread and in a reader's
    const two = [];
    for (const pair of [[A3, A4], [A4, A3], [null, A4], [A4, null]]) {
      await lay([], { walk: false });
      const dirs = pair.map((n, i) => { const d = path.join(COPIES, `tb${process.pid}m${i}`); made.push(d); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'codex'), { recursive: true }); fs.writeFileSync(path.join(d, 'codex', n || `${ONE}.jsonl`), textOf(n || A1)); return d; });
      await C.refreshCodexRolloutIndex();
      two.push([C.codexRolloutLookup(ONE).fp, (await inWorker())[0]].map((f) => path.basename(f || '')).join(' '));
      for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
    }
    ok(two.every((t) => t === `${A4} ${A4}`), 'copies of it from two machines: the latest one, whichever folder comes first, on the hub\'s thread and in its reader\'s', two);
    const rf = CX.store.remoteFind(ONE), bad = ['$(touch taken)', '"; touch taken; "', '../../../x', '2026-12-22T10-50-00'].map((t) => `/h/.codex/sessions/rollout-${t}-${ONE}_${own(A4)}${t.startsWith('2026') ? '.jsonl/x' : ''}.jsonl`);
    ok(rf.laterFile(bad) === null && rf.laterFile([...bad, `/h/${A4}`]).cacheRel === path.join('codex', A4) && rf.laterFile([`/h/${B2}`]) === null, 'a name on that machine is taken only in Codex\'s own form, and only of this conversation: it goes into a command and a path');
    const Old = copyOf(HOSTS, 'const now = names && rf.laterFile(names, null);', 'const now = null;', 'the first name of a sort alone').HostManager, red = machine('slab', Old);
    await lay([]); farLay([A1, A2, A3, A4]);
    const rf1 = await red.fetch(), rh = await here(red.id);
    ok(rf1 === `${ONE}.jsonl` && rh === FIRST, `RED (the first name alone, as it was): the turns taken back are shown and the ones after are missing: ${rh}`, { rf1, rh });
  } finally { console.warn = quiet; Date.now = clock; for (const d of made) fs.rmSync(d, { recursive: true, force: true }); }
}

console.log('— ⑮ what it cost: the requests of all its files, each once, under the conversation');
{
  const WALK = 'src/usage-walker.js', who = new Map([[ONE, 'ONE'], [TWO, 'TWO'], [FORK, 'FORK']]);
  const total = (r) => r.type === 'event_msg' && r.payload.type === 'token_count' && r.payload.info ? r.payload.info.total_token_usage.total_tokens : null;
  const want = names.flatMap((n) => FIX[n].map((l) => total(JSON.parse(l))).filter((t) => t != null).map((t) => `${who.get(conv(n))} ${t}`)).sort();
  const rows = (lines) => lines.map((l) => JSON.parse(l)).filter((e) => e.be === 'codex').map((e) => `${who.get(e.sid) || e.sid} ${String(e.rid).split(':').at(-1)}`).sort();
  await lay(names);
  const walk = (W, cursors = {}) => W.runUsageWalk({ home: HOME, codexSessionsDir: SESSIONS, cursors }), hub = walk(require(path.join(REPO, WALK)));
  const far = execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-usage-scan')], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME, VIBESPACE_USAGE_CURSOR: path.join(HOME, 'scan-cursor.json') } }).split('\n').filter(Boolean);
  ok(want.length === new Set(want).size && rows(hub.events).join() === want.join() && rows(far).join() === want.join(), `${want.length} requests in ${names.length} files, none twice: the hub's own walk and the one a paired machine without an agent runs`, { want, hub: rows(hub.events), far: rows(far) });
  ok(walk(require(path.join(REPO, WALK)), hub.cursors).events.length === 0, 'a second walk adds nothing');
  // THE RISK TAKEN, PLANTED: a request is known by the conversation and its running total (the page's own key), so one after a take-back whose
  // total is, to the token, a taken-back one's has that one's id. The ledger keeps one row of an id: it counts less there, never more
  const until = JSON.parse(FIX[A3][0]).payload.history_base.end_ordinal_exclusive, gone = FIX[A1].map((l) => JSON.parse(l)).filter((r) => r.ordinal >= until && total(r) != null).at(-1);
  let planted = false; const same = FIX[A3].map((l) => { const r = JSON.parse(l); if (!planted && total(r) != null) { planted = true; r.payload.info.total_token_usage.total_tokens = total(gone); } return JSON.stringify(r); }).join('\n') + '\n';
  await lay([A1, [A3, DAY, same]]);
  const ids = walk(require(path.join(REPO, WALK))).events.map((l) => JSON.parse(l)).filter((e) => e.be === 'codex').map((e) => e.rid);
  const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js')), uh = new UsageHistory({ dataDir: path.join(HOME, 'ledger'), homeDir: HOME });
  uh.ledgerWindowMs = uh.ledgerHotMaxBytes = 1e15;   // the rows' dates are fixed: none is moved out of the resident list by a later day's run
  await uh.scan(true);
  const kept = uh._loadEvents().map((e) => e.rid);
  ok(planted && ids.length > 2 && ids.filter((id) => id === `cx:${ONE}:${total(gone)}`).length === 2 && new Set(ids).size === ids.length - 1 && [...kept].sort().join() === [...new Set(ids)].sort().join(), `the risk taken, planted: a request after the take-back that ends at the same running total (${total(gone)}) as a taken-back one bears its id: the walk hands both on, the ledger keeps one row of the two`, { ids, kept });
  await lay(names);
  const red = rows(walk(copyOf(WALK, '(?:_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?\\.jsonl', '\\.jsonl', 'one id alone')).events);
  ok(red.length === want.length - 7 && red.every((r) => want.includes(r)), `RED (a name with two ids is nobody's): ${want.length - red.length} requests after a take-back are never counted`, red);
}

report();
