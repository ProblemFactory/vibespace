#!/usr/bin/env node
// ROW B-1309, STEP A: A COPY OF A PAIRED MACHINE's FILE THAT STANDS STILL. The file of a conversation became another one on its machine
// (replaced, or rewritten) and did not land on this hub: past the fetch's bound no look brings it. The window was drawn from the old copy
// as «not loaded»: every older page under it was refused, the turn map and the search asked the machine's agent (which reads the NEW file),
// and nobody told a window that was open. Now the copy is read as any copy is, a line behind its last record says what it is, and the
// pages, the map and the search under that line come from the same copy.
//   ① the line, in a Claude window   ② in a Codex one, of one file and of three   ③ the pages, the map, the search and the older lines, and
//   the mirror of it: a window the machine's agent drew, also where that machine packed its record and cannot unpack it (B-574d)
//   ④ the windows that are open: scripts/test-copy-stands-windows.mjs   ⑤ a hub started again, and a landing cut in the middle   ⑥ the sweep by age   ⑦ the words
//   ⑧ another file lands over the copy while windows drawn from the old one stand (step A3): scripts/test-copy-landing-windows.mjs
// A copy's windows are all that were drawn from it: a Codex fork (its parent's files are its own first ones), and a window whose own machine
// holds no copy (Claude's finder answers with the other machine's).
// No CLI, no machine, no network: a folder of this run's own is the machine, the real fetch, readers, service and socket handler run over it
// (scripts/lib/copy-stands-world.mjs).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { CHECKOUT, HOME, REPO, SRC, COPIES, read, start, copyOf, HOSTS, STORE, CODEX, SERVICE, SOCKET, CWD, farCodex, put, newId, turns, claude, refused, machine, cutLanding, readersOf, server, routes, numberOf, drawn, run } from './lib/copy-stands-world.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const packed = (text) => zlib.zstdCompressSync(Buffer.from(text));   // a record as Codex keeps it after a while: compressed, under the same name with .zst behind it
let hub = start();

console.log('— ① a Claude conversation: the copy is drawn as loaded, and the line behind its last record says that it stands still');
{
  const conv = newId(), m = machine(hub), page = server(hub, m).page();
  claude(conv, turns(conv, 1, 3));
  const before = await page.open('view-1', conv);
  claude(conv, turns(conv, 7, 12)); m.cap = 1000;
  const after = await page.open('view-1', conv), last = after.messages.at(-1), kept = after.messages.slice(0, -1).map((x) => x.id).join();
  ok(drawn(before.messages) === run(1, 3) && !('copyStands' in before) && drawn(after.messages) === `${run(1, 3)} |large` && after.copyStands === true && after.historyNotLoaded === null && after.historyNotLoadedInfo === null
    && after.totalCount === before.totalCount + 1 && kept === before.messages.map((x) => x.id).join() && last.role === 'system' && last.content[0].params.host === m.id && m.record(conv).stands === 'large',
  `replaced there by a file past the bound: «${drawn(after.messages)}» — loaded, every card as it was, one line more; its record keeps the word`, { before: drawn(before.messages), after: { ...after, messages: drawn(after.messages) }, last, record: m.record(conv) });
  const bare = await server({ ...hub, SS: copyOf(STORE, '    this._all = STANDS.withStands(', '    if (false) this._all = STANDS.withStands(', 'no line') }, m).page().open('view-1', conv);
  ok(drawn(bare.messages) === run(1, 3), `RED (the line not laid): the old copy reads as if it were the file: ${drawn(bare.messages)}`, bare);
  // under the bound, and the whole read lost: the new file is on its way
  m.cap = null; m.cut = true;
  const waits = await page.open('view-1', conv), word = m.record(conv).stands;
  m.cut = false; m.hm._hostDownUntil?.clear();
  const landed = await page.open('view-1', conv);
  ok(drawn(waits.messages) === `${run(1, 3)} |waits` && waits.copyStands === true && word === 'waits' && drawn(landed.messages) === run(7, 12) && !('copyStands' in landed) && !('stands' in m.record(conv)), `under the bound, its whole read lost: «${drawn(waits.messages)}»; the next look lands it, and the line and the word are gone: ${drawn(landed.messages)}`, { waits: drawn(waits.messages), word, landed: drawn(landed.messages), record: m.record(conv) });
  // the file is gone from the machine: its last copy is no more the file's than it was
  const gone = async ({ HostManager: HM }) => {
    const c = newId(), g = machine(hub, HM), w = server(hub, g).page();
    claude(c, turns(c, 1, 3)); await w.open('view-1', c); claude(c, turns(c, 7, 12)); g.cap = 1000; await w.open('view-1', c);
    g.gone = true; const r = await w.open('view-1', c);
    return `${drawn(r.messages)} ${r.copyStands === true} ${g.record(c).stands || null}`;
  };
  const left = await gone(hub), unlaid = await gone(copyOf(HOSTS, ' || said.unanswered || said.gone)) {', ' || said.unanswered)) {', 'none there, read as the file again'));
  ok(left === `${run(1, 3)} |large true large` && unlaid === `${run(1, 3)} false null`, `then no file of that name is there: the copy's line and its record's word stay: «${left}»; RED: ${unlaid}`, { left, unlaid });
  // a live conversation: what follows the file's records came from the live output, and stands behind the line
  const { STANDS } = hub, fp = path.join(COPIES, 'tb-pure', 'x.jsonl'), [a, b, live] = [{ n: 1 }, { n: 2 }, { n: 3 }];
  STANDS.note(fp, { host: 'tb-pure', id: 'x' }, 'large');
  const laid = STANDS.withStands([a, b, live], [a, b], fp), same = [a, b];
  // …and every reader of the same records gets the same list, for a history's task state is kept by it: another one only where the line says something else, or a record came
  const lists = (S) => { S.note(fp, { host: 'tb-pure', id: 'x' }, 'large'); const all = [a, b], first = S.withStands(all, all, fp), next = S.withStands(all, all, fp); S.note(fp, { host: 'tb-pure', id: 'x' }, 'waits'); const says = S.withStands(all, all, fp); all.push(live); const grew = S.withStands(all, all, fp); S.forgetHost('tb-pure'); return `${first === next} ${says === first} ${says[2].large} ${grew.length}`; };
  const KEEPS = 'src/copy-stands.js', one = lists(STANDS), anew = lists(copyOf(KEEPS, '  if (had && had.of === of && had.n === n && had.say === say) return had.list;\n', '', 'a list a reader')), stale = lists(copyOf(KEEPS, ' && had.n === n && had.say === say)', ')', 'the first list for good'));
  ok(one === 'true false false 4' && anew === 'false false false 4' && stale === 'true true true 3', `the second reader of the same records is handed the very list of the first: ${one}; RED (a list for each; the first one for good): ${anew} · ${stale}`, { one, anew, stale });
  STANDS.forgetHost('tb-pure');
  ok(laid.length === 4 && laid[1] === b && laid[2].subtype === 'vs_copy_stands' && laid[3] === live && STANDS.withStands(same, same, fp) === same, 'what came from the live output stands behind the line; a copy that is its file\'s gives the very list handed', laid);
}

console.log('— …of a file that holds a stretch twice, read by a conversation of this hub\'s own: each record once, and the line still behind the last');
{
  // its program went on with it and wrote what it kept a second time, record ids and all; the conversation names no machine, and Claude's finder
  // answers with that machine's copy: a record's second place is passed over in the list handed on (src/session-store.js _readOnce)
  const c = newId(), m = machine(hub), text = turns(c, 1, 3);
  claude(c, text + text.split('\n').slice(2).join('\n')); await m.look(c); claude(c, turns(c, 7, 12)); m.cap = 1000; await m.look(c);
  // by the merge, then by what that one kept: the file did not change
  const twice = async (SS) => { const p = server({ ...hub, SS }, m).page(), out = []; for (const sid of ['view-1', 'view-2']) { const w = await p.open(sid, c, { host: '' }); out.push(`${drawn(w.messages)} ${w.copyStands === true}`); } return out; };
  const DRAW = '    this._drawStands(jsonl, session, historySessionId);   // …before the list handed on is made of `_all` (_readOnce): both carry the line\n', LAST = '    this._readOnce(other, apart);\n', AGAIN = '      this._again = memo.again;\n      this._readOnce(memo.other, memo.apart);\n';
  const both = await twice(hub.SS), full = await twice(copyOf(STORE, DRAW + LAST, LAST + DRAW, 'laid behind it, by the merge')), kept = await twice(copyOf(STORE, '  ' + DRAW + AGAIN, AGAIN + '  ' + DRAW, 'laid behind it, by what was kept'));
  const [WITH, WITHOUT] = [`${run(1, 3)} |large true`, `${run(1, 3)} false`];
  ok(both.every((x) => x === WITH), `the file ends in records that stand in it twice: each is drawn once, the line is laid before they are passed over and stands: «${both[0]}», read again: the same`, both);
  ok(full.join() === `${WITHOUT},${WITH}` && kept.join() === `${WITH},${WITHOUT}`, `RED (laid behind it, on each of the two roads): the list handed on has no line, and the window is not told: ${full[0]}; ${kept[1]}`, { full, kept });
}

console.log('— …and a window that counts in the list it drew (row B-54e3, E8 unit 11): the line stands in that list at each later read too');
{
  // a View History that names no machine is handed the mark of its own list (src/view-list.js), and the finder answered with this machine's copy. More than a page of cards: the page asks
  // the map at the draw. Read again without the line, the list is one record short of what its window counted: refused as moved, and the window drawn anew meets the very same
  const HERE = { host: '' }, svcOf = (SS, m) => hub.TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf({ ...hub, SS }), hosts: m.hm });
  const asks = async (svc, c, sid, w) => {
    const ref = { backend: 'claude', sessionId: c, cwd: CWD }, by = { rs: w.residentMark, sid }, page = await svc.page(ref, { offset: 0, limit: 100, ...by }), map = await svc.turnmap(ref, by), hits = await svc.searchIndexed(ref, 'VS-A30 ', by);
    return `${page.refused || `${drawn(page.messages)} of ${page.total}`} · ${map.refused || `${map.turns.length} of ${map.total}`} · ${hits.refused || hits.matches.length}`;
  };
  // drawn, its map asked; refused: drawn anew, as the page does it, five times at most → what the last draw's asks were answered, the draws, the marks
  const settle = async (SS) => {
    const c = newId(), m = machine(hub), srv = server(hub, m), p = srv.page(), svc = svcOf(SS, m), marks = new Set(); let draws = 0, said = null, w = null;
    claude(c, turns(c, 1, 30)); await m.look(c);
    const first = await p.open('view-0', c, HERE), old = await asks(svc, c, 'view-0', first);   // drawn while the copy was the file's
    claude(c, turns(c, 7, 12)); m.cap = 1000; await m.look(c);
    const since = await asks(svc, c, 'view-0', first);   // …and asked once more, before it is drawn anew: its cards are where they were
    do { w = await p.open('view-1', c, HERE); marks.add(w.residentMark); draws++; said = await asks(svc, c, 'view-1', w); } while (/resident-moved/.test(said) && draws < 5);
    const again = await asks(svc, c, 'view-1', w), drew = `${drawn(w.messages).split(' ').pop()} of ${w.totalCount}`;
    m.cap = null; await m.look(c);   // the file lands: another file, so that list is refused, once
    const landed = await asks(svc, c, 'view-1', w), anew = await p.open('view-1', c, HERE), then = await asks(svc, c, 'view-1', anew);
    return { old, since, drew, said, again, draws, marks: marks.size, landed, then };
  };
  const WHOLE = `${run(1, 30)} of 60 · 30 of 60 · 1`, LINED = `${run(1, 30)} |large of 61 · 30 of 61 · 1`, NOT = 'resident-moved · resident-moved · resident-moved';
  const own = await settle(hub.SS), bare = await settle(copyOf(STORE, '      this._drawStands(jsonl, session, historySessionId); this._readOnce(other); return;', '      this._readOnce(other); return;', 'its own list without the line'));
  ok(own.old === WHOLE && own.since === LINED && own.drew === '|large of 61' && own.said === LINED && own.again === LINED && own.draws === 1, `its pages, its map and its search are answered from the list it drew, the line in it, and it is drawn once: ${own.said.slice(-28)}`, own);
  ok(own.landed === NOT && own.then === `${run(7, 12)} of 12 · 6 of 12 · 0`, `the file lands: that list is refused by name, and the window drawn anew has the new one's: ${own.then}`, own);
  ok(bare.old === WHOLE && bare.said === NOT && bare.draws === 5 && bare.marks === 5, `RED (that list read again without the line): every ask of it is refused, and so is each window drawn anew, under a new mark each time: ${bare.draws} draws, ${bare.marks} marks`, bare);
}

console.log('— ② a Codex conversation: of one file, and of three whose first one stands still');
{
  const FIX = JSON.parse(fs.readFileSync(path.join(CHECKOUT, 'scripts/fixtures/codex-taken-back-0.177.3.json'), 'utf8')).files, F = require(path.join(REPO, 'src/discovery-facts.js'));
  const [A1, A3, A4, K1] = ['01', '25', '30', '47'].map((t) => Object.keys(FIX).find((n) => F.codexFileIdOf(n).endsWith('0000000000' + t))), ONE = F.codexThreadIdOf(A1), textOf = (n) => FIX[n].join('\n') + '\n', inside = textOf(A1).replace(/VS-U11/g, 'VS-U81'), other = inside.replace('.750Z', '.751Z') + FIX[A1].at(-1) + '\n';
  const lay = (names) => { fs.rmSync(farCodex, { recursive: true, force: true }); for (const n of names) put(farCodex, n, textOf(n)); };
  const C = require(path.join(REPO, 'src/adapters/codex.js')), one = machine(hub), three = machine(hub), codex = { backend: 'codex' };
  lay([A1]);
  const w1 = server(hub, one).page(), first = await w1.open('view-1', ONE, codex);
  one.cap = put(farCodex, A1, other) - 1;
  const still = await w1.open('view-1', ONE, codex);
  ok(drawn(first.messages) === run(11, 13) && drawn(still.messages) === `${run(11, 13)} |large` && still.copyStands === true && still.historyNotLoaded === null, `one file, replaced and past the bound: «${drawn(still.messages)}»`, { first: drawn(first.messages), still: drawn(still.messages) });
  const leave = async (m) => { fs.rmSync(path.join(COPIES, m.id), { recursive: true, force: true }); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex(); };   // that machine's copies are gone: the next one's are the conversation's
  await leave(one);
  // THE LIMIT the handbook names (docs/kb-file-structure.md, «THE MIDDLE IS NOT COMPARED»), as it is today: a file whose first bytes and whose bytes at the
  // copy's end are the copy's, and whose middle alone is another, is taken for the same one. No line says it, and the old cards stay
  const near = async (Host, next) => {
    lay([A1]); const m = machine(hub, Host), w = server(hub, m).page(); await w.open('view-1', ONE, codex);
    m.cap = put(farCodex, A1, next) - 1; const r = await w.open('view-1', ONE, codex); await leave(m); return `${drawn(r.messages)} ${!!r.copyStands}`;
  };
  const missed = await near(hub.HostManager, inside), saidSo = await near(hub.HostManager, other), asked = await near(copyOf(HOSTS, 'const sameAnew = async (remotePath, size, localSize, fid, readAt) => {', 'const sameAnew = async (remotePath, size, localSize, fid, readAt) => { return false;', 'its content never asked for').HostManager, inside);
  ok(missed === `${run(11, 13)} false` && saidSo === `${run(11, 13)} |large true` && asked === `81 (11) ${run(12, 13)} false`, `THE LIMIT: another file there whose middle alone differs is taken for the same one, unsaid: «${missed}»; one that differs in its first bytes too is said: «${saidSo}»; without that rule the end that differs is fetched alone, and in so short a copy that is the whole of it (src/copy-end.js): ${asked}`, { missed, saidSo, asked });
  lay([A1, A3, A4]);
  const w3 = server(hub, three).page(), whole = await w3.open('view-1', ONE, codex), WHOLE = '11 (11) 15 (15) 17 (17) 101 (101)', PART = '11 (11) |large-part 15 (15) 17 (17) 101 (101)';
  put(farCodex, A1, other); three.cap = 20000;   // the first file alone is past it
  const part = await w3.open('view-1', ONE, codex);
  ok(drawn(whole.messages) === WHOLE && drawn(part.messages) === PART && part.copyStands === true, `of three files the first one stands still: the line lies behind that file's last card, the later files are read as ever: «${drawn(part.messages)}»`, { whole: drawn(whole.messages), part: drawn(part.messages) });
  // the three roads a Codex history is read by, and each without its line
  const marks = (recs) => recs.map((r) => (r.subtype === 'vs_copy_stands' ? `|${r.large ? 'large' : 'waits'}${r.part ? '-part' : ''}` : r.type === 'response_item' && r.payload.type === 'message' ? numberOf((r.payload.content || []).map((c) => c.text || '').join('')) : null)).filter(Boolean).join(' ');
  const reader = (CX) => readersOf({ CX })({ backend: 'codex', mode: 'chat', backendSessionId: ONE, cwd: CWD, buffer: '', host: three.id });
  const SLICES = ["const got = await require('./adapters/codex').codexHistoryMergedPagedAsync(", 'const got = await (async () => null)('], slices = copyOf(CODEX, [SLICES], null, 'a file at a time');
  const roads = [marks(await reader(hub.CX).rawAsync()), marks(await reader(slices).rawAsync()), marks(reader(hub.CX).raw())];
  const reds = [marks(await reader(copyOf(CODEX, 'if (stands) f.stands = stands; }', '}', 'not handed to the worker')).rawAsync()),
    marks(await reader(copyOf(CODEX, [SLICES, ['stood(fps.get(a)); }', '}']], null, 'not laid in the slices')).rawAsync()), marks(reader(copyOf(CODEX, 'stood(files[i].fp); }', '}', 'not laid at once')).raw())];
  ok(roads.every((r) => r === PART) && reds.every((r) => r === WHOLE), `by the worker, a file at a time and at once: the same «${roads[0]}»; RED (each road without it): ${reds.join(' · ')}`, { roads, reds });
  // the older pages of it count the lines of all three files: the page that passes the end of the first one says it, no other
  const lines = async (TS) => {
    const svc = TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf(hub), hosts: three.hm }), ref = { backend: 'codex', sessionId: ONE, cwd: CWD, host: three.id };
    const g = await svc.gapInfo(ref, { always: true }), [p0, p1] = g.gap.parts, total = g.gap.totalLines, slab = async (a, b) => drawn((await svc.gapSlabAt(ref, g.fp, a, b, { totalLines: total })).messages);
    return [await slab(0, total), await slab(0, p0.lines - 1), await slab(p1.from, total)];
  };
  const asks = three.ops.length, g = await lines(hub.TS), r = await lines(copyOf(SERVICE, '      if (line) out.push({ ...line, __line: p.from + p.lines });\n', '', 'the older lines without it'));
  ok(g[0] === PART && g[1] === '11 (11)' && g[2] === '15 (15) 17 (17) 101 (101)' && r[0] === WHOLE && three.ops.length === asks, `its older pages: «${g[0]}»; the page that ends before that place and the one that begins behind it say nothing; RED: ${r[0]}`, { g, r, ops: three.ops });
  // a fork of it is drawn from its parent's files: what becomes of the parent's copy is the fork's news too
  put(farCodex, K1, textOf(K1));
  const FORK = F.codexThreadIdOf(K1), OWN = ' 102 (102)', w4 = server({ ...hub, CX: copyOf(CODEX, '    if (id) STANDS.readBy(', '    if (false) STANDS.readBy(', 'read from it, unsaid') }, three).page(), deaf = await w4.open('view-2', FORK, codex), asks4 = (await w4.ask('view-2', FORK, true, codex)).type;
  const fork = await w3.open('view-2', FORK, codex), still2 = (await w3.ask('view-2', FORK, true, codex)).type, heard = w3.moved();
  const theirs = (Host) => machine(hub, Host, three.id).hm.copyIsOfAnother(three.id, 'codex', FORK), parents = [await theirs(hub.HostManager), await theirs(copyOf(HOSTS, 'if (!rf.drawnFrom || !all.length) return all;', 'return all;', 'its own copies alone').HostManager)];
  three.cap = null; const again = await w3.open('view-1', ONE, codex), news = w3.moved(), after = await w3.open('view-2', FORK, codex), NOW = WHOLE.replace('11', '81');
  ok(drawn(fork.messages) === PART + OWN && fork.copyStands === true && still2 === 'history-not-loaded' && drawn(again.messages) === NOW && drawn(after.messages) === NOW + OWN && !('copyStands' in after), `a fork of it: «${drawn(fork.messages)}», its quiet ask answered «still so»; the parent's file landed: ${drawn(after.messages)}`, { fork: drawn(fork.messages), stands: fork.copyStands, still2, again: drawn(again.messages), after: drawn(after.messages) });
  parents.push(await theirs(hub.HostManager));
  // …and a copy whose head cannot be read names no parent: that is not known, never «none»
  const headless = path.join(HOME, 'headless.jsonl'), HARNESS = 'src/harnesses/codex.js'; fs.writeFileSync(headless, 'no record\n');
  const before = (H) => H.store.remoteFind(FORK).drawnFrom(headless, []).then((n) => `${n}`, () => 'not known'), heads = [await before(require(path.join(REPO, HARNESS))), await before(copyOf(HARNESS, "        if (base === undefined) throw new Error('the head of that copy cannot be read here');\n", '', 'taken for a first file'))].join();
  ok(heads === 'not known,null', `…what a copy goes on from is not known where its head cannot be read; RED (taken for a first file): ${heads.split(',')[1]}`, heads);
  ok(parents.join() === 'true,false,false', `…a window of the fork that the machine's agent drew while its parent's copy was of another file is the agent's, and not once that file landed: ${parents.join()} (the second: RED, asked of the fork's own copy alone)`, parents);
  ok(heard === 'view-1' && news === 'view-1 view-1 view-2', `…and the open window of the fork is told of it as the parent's is: ${news}`, { heard, news });
  ok(drawn(deaf.messages) === PART + OWN && deaf.copyStands === true && asks4 === 'history-ready', 'RED (which copies a fork was drawn from not kept): its window has the line, is never told, and its own ask is answered «ready» each time: drawn again for nothing', { deaf: drawn(deaf.messages), stands: deaf.copyStands, asks4 });
  // THE SWEEP BY AGE OF A CONVERSATION THAT IS A LIST OF FILES: its copies stand or go together, and with them those that a branch goes on from
  const aged = async ({ HostManager: HM }, recent, o = {}) => {
    const m = machine(hub, HM, three.id), dir = path.join(HOME, `swept-list-${Math.random().toString(36).slice(2)}`), at = path.join(dir, 'remote-jsonl', m.id, 'codex'), LONE = newId(), old = new Date(Date.now() - 40 * 86400000); m.hm.dataDir = dir;
    fs.cpSync(path.join(COPIES, three.id, 'codex'), at, { recursive: true }); fs.copyFileSync(path.join(at, `${ONE}.jsonl`), path.join(at, `${LONE}.jsonl`)); fs.writeFileSync(path.join(at, `${LONE}.jsonl.meta`), '{}'); if (o.headless) fs.writeFileSync(path.join(at, `${FORK}.jsonl`), 'no record\n');
    const names = () => fs.readdirSync(at).filter((n) => n.endsWith('.jsonl')), whose = (n) => (n.startsWith(LONE) ? 'another' : n.startsWith(FORK) ? 'the branch' : n === `${ONE}.jsonl` ? 'its first' : n.includes(ONE) ? 'a later one' : n);
    for (const n of fs.readdirSync(at)) fs.utimesSync(path.join(at, n), old, old); for (const n of names()) if (recent.includes(whose(n))) fs.utimesSync(path.join(at, n), new Date(), new Date());
    await m.hm.sweepJsonlCache(); const left = names().map(whose).sort().join(', '), lost = fs.readdirSync(at).filter((n) => n.endsWith('.meta') && !fs.existsSync(path.join(at, n.slice(0, -5)))).length; fs.rmSync(dir, { recursive: true, force: true }); return `${left || 'none'}${lost ? `, and ${lost} record(s) of none` : ''}`;
  };
  const ALL = 'a later one, a later one, another, its first, the branch', KEPT = 'a later one, a later one, its first, the branch', swept = [await aged(hub, []), await aged(hub, ['its first']), await aged(hub, ['the branch']), await aged(hub, [], { headless: true }), await aged(hub, ['the branch'], { headless: true })];
  const byAge = await aged(copyOf(HOSTS, "wait.push(...names.filter((x) => !used.has(x) && (x === from || rf.conversationOf(x) === of)));", '', 'each by its own age'), ['the branch']), noParent = await aged(copyOf(HOSTS, '(x === from || rf.conversationOf(x) === of)', 'rf.conversationOf(x) === of', 'its parent not asked for'), ['the branch']);
  ok(JSON.stringify(swept) === JSON.stringify(['none', 'a later one, a later one, its first', KEPT, 'none', ALL]), `forty days on, the copies of a conversation of three files, of a branch of it and of another one: ${swept.map((x, i) => `${['none used since', 'one file come since', 'the branch used since', 'none used, a head not to be read', 'the branch used, its head not to be read'][i]}: ${x}`).join(' · ')}`, swept);
  ok(byAge === 'the branch' && noParent === 'the branch', `RED (each file by its own age; a branch's parent not asked for): ${byAge} · ${noParent}: the branch has lost its first part`, { byAge, noParent });
  // a file whose copy stood still while it was the present one, and that another file goes on from now: looked at until it lands (the whole
  // copy of a finished file is not asked for again)
  const middle = async ({ HostManager: HM }, before) => {
    await leave(before); lay([A1, A3]);
    const m = machine(hub, HM), w = server(hub, m).page(); await w.open('view-1', ONE, codex);
    put(farCodex, A3, textOf(A3).replace(/VS-U15/g, 'VS-U85') + FIX[A3].at(-1) + '\n'); m.cut = true;
    const first = drawn((await w.open('view-1', ONE, codex)).messages);
    m.cut = false; m.hm._hostDownUntil?.clear(); put(farCodex, A4, textOf(A4));
    return { m, first, then: drawn((await w.open('view-1', ONE, codex)).messages) };
  };
  const mid = await middle(hub, three), left = await middle(copyOf(HOSTS, ' && whole && !STANDS.copy(kept) ? kept', ' && whole ? kept', 'held as a finished file'), mid.m), WAS = '11 (11) 15 (15) 16 (16) |waits-part';
  ok(mid.first === WAS && mid.then === '11 (11) 85 (15) 17 (17) 101 (101)', `a file replaced while it was the present one («${mid.first}»), then another goes on from it: it is brought all the same: ${mid.then}`, { first: mid.first, then: mid.then });
  // a file that joins a conversation a window was drawn from: its lines are counted anew, a landing to that window (step A3)
  const joins = async ({ HostManager: HM }, before) => {
    await leave(before); lay([A1]);
    const m = machine(hub, HM), w = server(hub, m).page(), svc = hub.TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf(hub), hosts: m.hm }), a = await w.open('view-1', ONE, codex), rs = a.residentMark;
    put(farCodex, A3, textOf(A3)); await m.look(ONE, 'codex'); const p = await svc.page({ backend: 'codex', sessionId: ONE, cwd: CWD, host: m.id, rs }, { offset: 0, limit: 50, rs });
    return { m, said: `${drawn(a.messages)} · ${p.refused || drawn(p.messages)} · ${w.moved()}` };
  };
  const joined = await joins(hub, left.m), unjoined = await joins(copyOf(HOSTS, '(first ? STANDS.joined(slot, of) : STANDS.landed(slot, done))', '(first ? null : STANDS.landed(slot, done))', 'no landing to them'), joined.m);
  ok(joined.said === `${run(11, 13)} · resident-moved · view-1` && unjoined.said === `${run(11, 13)} · 11 (11) 15 (15) 16 (16) · `, `another file goes on from the one a window was drawn from: ${joined.said}; RED: ${unjoined.said}`, { joined: joined.said, unjoined: unjoined.said });
  // …and a LIVE one that is attached while another file is written over its copy: its history goes before that attach is through with reading, so
  // what it read is the old file's, and it is made of what stands now
  const meets = async (WSH, before, beside = false) => {
    await leave(before); lay([A1]);
    const gate = () => { let open; const on = new Promise((go) => { open = go; }); return { on, open }; }, [begins, bytes, read, out] = [gate(), gate(), gate(), gate()];
    const m = machine(hub), srv = server({ ...hub, WSH }, m), p = srv.page(), land = m.hm._landCacheWhole; srv.live('sess-1', ONE, m.id, 'codex');
    const a = await p.live('sess-1'); put(farCodex, A1, other);
    m.hm._landCacheWhole = async function (...x) { begins.open(); await bytes.on; return land.apply(this, x); };
    const look = m.look(ONE, 'codex'); await Promise.race([begins.on, look]);
    srv.held = async () => { read.open(); await out.on; };
    const second = p.live('sess-1'); await Promise.race([read.on, second]); bytes.open(); await look; const then = p.order('sess-1'); if (beside) await srv.page().live('sess-1'); const n = srv.reads; out.open();
    const b = await second; return { m, reads: `${drawn(b.messages)} · ${srv.reads - n}`, said: `${then} · ${drawn(a.messages)} · ${drawn(b.messages)} ${Number(b.residentMark) > Number(a.residentMark)} · ${p.order('sess-1')}` };
  };
  const TAKEN = '              if (session.host && (!session._historyLoaded || STANDS.movedSince(session.host, session.backend, SSH.getHistorySessionId(session), reAt, { whole: true }))) reSm = null;';
  const met = await meets(hub.WSH, unjoined.m), kept = await meets(copyOf(SOCKET, TAKEN, '              if (false) reSm = null;', 'what it read before taken'), met.m), NOW81 = run(11, 13).replace('11', '81');
  ok(met.said === `attached let-go · ${run(11, 13)} · ${NOW81} true · attached let-go attached`, `a live conversation attached while another file is written over its copy is drawn from the new one: ${met.said}`, met.said);
  ok(kept.said === `attached let-go · ${run(11, 13)} · ${run(11, 13)} true · attached let-go attached`, `RED (what that attach read before taken): the old file's turns under a mark that no landing is newer than: ${kept.said}`, kept.said);
  const aside = await meets(hub.WSH, kept.m, true), stale = await meets(copyOf(SOCKET, TAKEN, '              if (session.host && !session._historyLoaded) reSm = null;', 'loaded again by another page'), aside.m, true);
  ok(aside.reads === `${NOW81} · 1` && stale.reads === `${NOW81} · 0`, `…and where another page loaded it again meanwhile, that attach reads the new file for its status too: ${aside.reads} reader more; RED: ${stale.reads}`, { aside: aside.reads, stale: stale.reads });
  ok(left.first === WAS && left.then === '11 (11) 15 (15) |waits-part 17 (17) 101 (101)', `RED (its old copy held as a finished file's): the line stands for ever: ${left.then}`, { first: left.first, then: left.then });
  // …and the first of three stands still while the second one is packed and too large to unpack (B-574d): ONE list of holes, laid by one rule, each
  // with its own word: the copy's own record, or the missing part by its file
  await leave(left.m); fs.rmSync(farCodex, { recursive: true, force: true });
  const both = machine(hub); put(farCodex, A1, textOf(A1)); put(farCodex, A3 + '.zst', packed(textOf(A3))); put(farCodex, A4, textOf(A4));
  await both.look(ONE, 'codex'); put(farCodex, A1, other); both.cap = 20000; await both.look(ONE, 'codex'); const stood = hub.STANDS.conversation(both.id, 'codex', ONE); await C.refreshCodexRolloutIndex();   // (the look itself answers for the present file, which landed)
  const { SafeFs } = require(path.join(REPO, 'src', 'safe-fs.js')), WORKER = 'src/transcript-worker.js', RULE = 'const withHoles = (records, holes) => { for (const h of holes) {', only = (which) => [RULE, RULE.replace('of holes', `of holes.filter((x) => ${which})`)];
  /** read by the hub's own worker, or by a copy of it (each started once); that one file is answered «too large» in its place */
  const pools = new Map(); let refusedOne = A3;
  const poolOf = (cut) => {
    const name = cut ? cut[1] : 'the hub\'s own'; if (pools.has(name)) return pools.get(name);
    let workerPath = path.join(REPO, WORKER); if (cut) { workerPath = path.join(REPO, 'src', `${cut[1]}.js`); fs.writeFileSync(workerPath, anchored(read(WORKER), cut[0], '', cut[1])); }
    const pool = new SafeFs({ workerPath, name: 'transcript-holes', poolSize: 1, pathKeys: ['fp'], timeouts: { default: 20000 } }), own = pool.call;
    pool.call = function (op, p, o) { return op === 'unpack' && String(p.fp).includes(F.codexFileIdOf(refusedOne)) ? Promise.resolve({ refused: 'EZSTBIG', state: 'made-up' }) : own.call(this, op, p, o); };
    pools.set(name, pool); return pool;
  };
  const over = async (cut, read1, no = A3) => { refusedOne = no; C._setTranscriptPoolForTest(poolOf(cut)); try { return await read1(); } finally { C._setTranscriptPoolForTest(null); } };
  const seen = (recs) => marks(recs.flatMap((r) => (r.subtype === 'vs_earlier_not_here' && r.why === 'unread' ? [{ type: 'response_item', payload: { type: 'message', content: [{ text: 'VS-U0' }] } }] : [r])));   // the missing part: 0
  const from = (CX) => readersOf({ CX })({ backend: 'codex', mode: 'chat', backendSessionId: ONE, cwd: CWD, buffer: '', host: both.id }), offLoop = (CX) => async () => seen(await from(CX).rawAsync()), atOnce = (CX) => async () => { const s = from(CX), at = path.join(COPIES, both.id, 'codex'); s._passed = new Map([[path.join(at, fs.readdirSync(at).find((n) => n.endsWith('.jsonl') && n.includes(F.codexFileIdOf(A3)))), { message: 'made up', readerCause: 'too-large', stays: true }]]); return seen(s.raw()); };   // …as its unpackHere leaves it behind a file refused for good
  const [EACH, NO_LINE, NO_PART] = ['11 (11) |large-part 0 17 (17) 101 (101)', '11 (11) 0 17 (17) 101 (101)', '11 (11) |large-part 17 (17) 101 (101)'];
  const three3 = [await over(null, offLoop(hub.CX)), await over(null, offLoop(slices)), await over(null, atOnce(hub.CX))];
  ok(stood && three3.every((r) => r === EACH), `the line behind the first file's last card, then the word for the part that is missing, then the third file; by the worker, a file at a time and at once: «${three3[0]}»`, { stood, three3 });
  const noLine = [await over([' if (f.stands) holes.push({ record: f.stands, after: S.lastTimeOf(history) });', 'worker-no-line'], offLoop(hub.CX)), await over(null, offLoop(copyOf(CODEX, [SLICES, only('!x.record')], null, 'the copy\'s record not laid'))), await over(null, atOnce(copyOf(CODEX, [only('!x.record')], null, 'the copy\'s record not laid')))];
  const noPart = [await over([' if (STAYS.includes(code)) holes.push({ fp: f.fp, after: S.lastTimeOf(history) });', 'worker-no-part'], offLoop(hub.CX)), await over(null, offLoop(copyOf(CODEX, [SLICES, only('x.record')], null, 'the missing part not laid'))), await over(null, atOnce(copyOf(CODEX, [only('x.record')], null, 'the missing part not laid')))];
  ok(noLine.every((r) => r === NO_LINE) && noPart.every((r) => r === NO_PART), `RED (one of the two words lost, on each road): ${noLine[0]}; ${noPart[0]}`, { noLine, noPart });
  // …and where that copy ends in records that say no time: the merge lays them first, so both words still lie behind the last record that says one
  // (the last two that belong to the conversation, the next file says up to where this one is read: the very last one states what an earlier one
  // stated, and the merge keeps one of those)
  const at1 = path.join(COPIES, both.id, 'codex'), upTo = JSON.parse(FIX[A3][0]).payload.history_base.end_ordinal_exclusive; fs.writeFileSync(path.join(at1, fs.readdirSync(at1).find((n) => n.endsWith('.jsonl') && n.includes(F.codexFileIdOf(A1)))), FIX[A1].map((l, i) => (i >= upTo - 2 && i < upTo ? l.replace('"timestamp"', '"timestamq"') : l)).join('\n') + '\n');
  const LAST = ["require('./codex-merge.js')", `require(${JSON.stringify(mutantCopies('copy-stands', REPO).write('src/codex-merge.js', anchored(read('src/codex-merge.js'), '  sorted.sort(sortCompare);\n', '', 'not laid by time'), 'not-laid-by-time'))})`], undated = [await over(null, offLoop(hub.CX)), await over(null, offLoop(slices)), await over(null, atOnce(hub.CX))];
  const top = [await over(null, offLoop(copyOf(CODEX, [SLICES, LAST], null, 'not laid by time'))), await over(null, atOnce(copyOf(CODEX, [LAST], null, 'not laid by time')))], TOP = '|large-part 0 11 (11) 17 (17) 101 (101)';
  ok(undated.every((r) => r === EACH) && top.every((r) => r === TOP), `the first file's copy ends in records with no time: the same places on every road: «${undated[0]}»; RED (the merged list not laid by time): both words at the top: ${top[0]}`, { undated, top });
  // …and a copy that stands still whose file is ITSELF refused for good shows nothing: the missing part is said, and no line beside it
  await leave(both); hub.STANDS.forgetHost(both.id); fs.rmSync(farCodex, { recursive: true, force: true });
  const alike = machine(hub); put(farCodex, A1 + '.zst', packed(textOf(A1))); put(farCodex, A3, textOf(A3)); put(farCodex, A4, textOf(A4));
  await alike.look(ONE, 'codex'); put(farCodex, A1 + '.zst', packed(other)); alike.cap = 100; await alike.look(ONE, 'codex'); const itself = hub.STANDS.conversation(alike.id, 'codex', ONE); await C.refreshCodexRolloutIndex();
  const its = (CX) => async () => seen(await readersOf({ CX })({ backend: 'codex', mode: 'chat', backendSessionId: ONE, cwd: CWD, buffer: '', host: alike.id }).rawAsync()), BOTH = 'stood(fps.get(a)); }', SAYS = [BOTH, '} stood(fps.get(a));'];
  const [gone1, gone2, twice1] = [await over(null, its(hub.CX), A1), await over(null, its(slices), A1), await over(null, its(copyOf(CODEX, [SLICES, SAYS], null, 'a line for a part that is not shown')), A1)], MISSING = '0 15 (15) 17 (17) 101 (101)';
  ok(itself && gone1 === MISSING && gone2 === MISSING && twice1 !== MISSING && twice1.includes('|large-part'), `a copy that stands still and cannot be unpacked for good: one word for it, the missing part's: «${gone1}»; RED (its line said beside it): ${twice1}`, { itself, gone1, gone2, twice1 });
  await leave(alike); hub.STANDS.forgetHost(alike.id); for (const pool of pools.values()) pool.close();
}

console.log('— …of four, whose third one stands past the bound: the ones before it are asked for all the same');
{
  const FIX = JSON.parse(fs.readFileSync(path.join(CHECKOUT, 'scripts/fixtures/codex-taken-back-0.177.3.json'), 'utf8')).files, F = require(path.join(REPO, 'src/discovery-facts.js')), C = require(path.join(REPO, 'src/adapters/codex.js'));
  const [A1, A3, A4, K1] = ['01', '25', '30', '47'].map((t) => Object.keys(FIX).find((n) => F.codexFileIdOf(n).endsWith('0000000000' + t))), ONE = F.codexThreadIdOf(A1), text = (n) => FIX[n].join('\n') + '\n';
  // a fourth file of it: the fork's, whose head goes on from the third one too, under this conversation's name
  const A5 = K1.replace(F.codexFileIdOf(K1), `${ONE}_${F.codexFileIdOf(K1)}`), head = JSON.parse(FIX[K1][0]); Object.assign(head.payload, { id: ONE, session_id: ONE }); delete head.payload.forked_from_id; delete head.payload.forked_from_ordinal_exclusive;
  const four = async ({ HostManager: HM }) => {
    fs.rmSync(farCodex, { recursive: true, force: true }); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();
    const m = machine(hub, HM), at = path.join(COPIES, m.id, 'codex'), kept = () => fs.readdirSync(at).filter((n) => n.endsWith('.jsonl')).map((n) => (n.includes(F.codexFileIdOf(A3)) ? 'second' : n.includes(F.codexFileIdOf(A4)) ? 'third' : n.includes(F.codexFileIdOf(K1)) ? 'fourth' : 'first')).sort().join();
    for (const n of [A1, A3, A4]) put(farCodex, n, text(n)); await m.look(ONE, 'codex'); const had = kept();
    m.cap = put(farCodex, A4, text(A4).replace('.187Z', '.188Z') + (FIX[A4].at(-1) + '\n').repeat(200)) - 1; const word = await m.look(ONE, 'codex');   // another one: its first bytes differ
    for (const n of fs.readdirSync(at)) if (n.includes(F.codexFileIdOf(A3))) fs.rmSync(path.join(at, n));   // the second one is not here (its copy never came)
    put(farCodex, A5, JSON.stringify(head) + '\n' + FIX[K1].slice(1).join('\n') + '\n'); await m.look(ONE, 'codex');
    const r = `${had} · ${word} · ${kept()}`; fs.rmSync(path.join(COPIES, m.id), { recursive: true, force: true }); hub.STANDS.forgetHost(m.id); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex(); return r;
  };
  const past = await four(hub), stops = await four(copyOf(HOSTS, '        catch (e) { if (!STANDS.copy(kept)) throw e; warn(e); copy = kept; }', '        catch (e) { throw e; }', 'the walk ends there'));
  ok(past === 'first,second,third · ECOPYREPLACED · first,fourth,second,third' && stops === 'first,second,third · ECOPYREPLACED · first,fourth,third', `the second one is brought though the third is refused: ${past}; RED (the walk ends at the refusal): ${stops}`, { past, stops });
}

console.log('— ③ under the line the pages, the map and the search are the copy\'s, and the machine\'s agent is not asked');
{
  const conv = newId(), m = machine(hub), page = server(hub, m).page(), ref = { backend: 'claude', sessionId: conv, cwd: CWD, host: m.id };
  const service = (TS = hub.TS) => TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf(hub), hosts: m.hm }), pages = async (svc) => { const out = []; for (let k = 0; k < 6; k++) out.push(...(await svc.page(ref, { offset: k * 50, limit: 50 })).messages); return drawn(out); };
  claude(conv, turns(conv, 1, 130));
  await page.open('view-1', conv);
  const plain = await service().page(ref, { offset: 0, limit: 50 }), asked = m.ops.join();
  ok(drawn(plain.messages) === '999' && asked === 'page', 'a copy that is its file\'s: an older page is the agent\'s, as before', { plain, asked });
  claude(conv, turns(conv, 501, 504)); m.cap = 1000;
  const win = await page.open('view-1', conv), looks = m.looks, svc = service();
  const all = await pages(svc), cost = m.looks - looks, map = await svc.turnmap(ref), hits = await svc.searchIndexed(ref, 'VS-A77 '), none = await svc.searchIndexed(ref, 'VS-A502 '), handle = await svc.gapSlabAt(ref, `\u0000device:${m.id}`, 0, 5).then(() => 'answered', (e) => e.code);
  ok(win.totalCount === 261 && all === `${run(1, 130)} |large` && map.turns.length === 130 && map.total === 261 && hits.matches.length === 1 && none.matches.length === 0, 'the window is paged up to its first card, its map has all 130 turns, its search finds what the copy says and nothing of the new file', { total: win.totalCount, all: all.slice(0, 60) + ' … ' + all.slice(-40), map: map.turns.length, hits, none });
  ok(m.ops.join() === asked && cost === 1 && handle === 'device-unreachable', `the agent was asked nothing for them (${m.ops.length - 1}), six pages cost ${cost} look at the machine, and a page of lines begun on the agent's file is refused by name (${handle})`, { ops: m.ops, cost, handle });
  const before = m.looks, each = await pages(service(copyOf(SERVICE, '{ throttled: (r.since !== null && !r.end) || await standsStill(r) }', '{ throttled: false }', 'a look a page'))), looked = m.looks - before;
  ok(each === all && looked === 6, `RED (each page a look of its own): ${looked}`, looked);
  const two = await pages(service(copyOf(SERVICE, 'if (!r.byAgent && (liveWithHistory(r) || await standsStill(r))) return undefined;', 'if (!r.byAgent && liveWithHistory(r)) return undefined;', 'two sources')));
  ok(/^999/.test(two), 'RED (the agent asked under the line): its pages are of the new file, beside a window of the old one', two);
  // a conversation longer than what a window holds: its older lines
  const long = newId(), pad = 'x'.repeat(1048576), lref = { ...ref, sessionId: long }; m.cap = null;
  claude(long, turns(long, 1, 40, pad));
  await m.look(long); claude(long, turns(long, 501, 504)); m.cap = 1000;
  const code = await m.look(long); await require(path.join(SRC, 'harnesses', 'claude.js')).store.warmTranscript(long, CWD, { remote: true });
  const held = readersOf(hub)({ backend: 'claude', claudeSessionId: long, backendSessionId: long, cwd: CWD, host: m.id, buffer: '' }).raw(), n = m.ops.length;
  const g = await svc.gapInfo(lref), below = drawn((await svc.gapSlabAt(lref, g.fp, 0, g.gap.tailStartLine, { totalLines: g.gap.totalLines })).messages), full = await svc.fullTurnmap(lref, g.fp);
  const above = held.map((x) => (x.subtype === 'vs_copy_stands' ? '|large' : numberOf(JSON.stringify(x.message && x.message.content).slice(0, 60)))).filter(Boolean).join(' ');
  // …and its search: every line of the copy, not only what the hub holds of it
  const found = async (S) => { const at = []; for (let k = 0, before = null; k < 40; k++) { const p = await S.searchPage(lref, g.fp, 'VS-A2 ', { gap: g.gap, before }); at.push(...p.hits.map((h) => h.line), ...(p.oldWay ? ['the old way'] : [])); if (!p.more) break; before = p.before; } return at; };
  const hit = await found(svc), listed = await found(service(copyOf(SERVICE, '(r.host && (!gap || isDeviceHandle(fp)))', 'r.host', 'what the hub holds alone'))), there = hit.length === 1 ? drawn((await svc.gapSlabAt(lref, g.fp, hit[0], hit[0] + 1, { totalLines: g.gap.totalLines })).messages) : '';
  ok(there === '(2)' && listed.join() === 'the old way' && m.ops.length === n, `its search finds an answer far above what the window holds, by its line (${hit}: ${there}); RED (what the hub holds alone): ${listed}`, { hit, there, listed });
  ok(code === 'ECOPYREPLACED' && below.length > 0 && `${below} ${above}` === `${run(1, 40)} |large` && g.gap.totalLines === 80 && full.length === 40 && m.ops.length === n, `a conversation of 40 MB: the lines below what the window holds are the copy's own (${below}), its map all 40 turns, the agent asked nothing`, { code, below, above, gap: g.gap, full: full.length, ops: m.ops.slice(n) });
}

console.log('— …and the mirror of it: a window the machine\'s agent drew, past a copy of another file, keeps to the agent');
{
  // `later`: the file became another one after that window was drawn, not before; `loaded`: another page attached, and the copy is the live history;
  // `copied`: is there a copy here; `silent`: the machine is away from then on, and no look noted anything ('link': its link still counts as up); `says`: the new file bears the old
  // one's number, born so many seconds later; `shorter`: …and is shorter; `unlisted`: the machine is taken off the list then; `old`: its agent is put back to an older one then; the rest as the machine's
  const scene = async ({ Host = hub.HostManager, Service, later = false, loaded = false, copied = true, silent = false, stuck = false, deaf = false, bare = false, old = false, unlisted = false, says = null, shorter = false } = {}) => {   // `stuck`: how long its first page is waited for
    const c = newId(), x = machine(hub, Host), srv = server(hub, x), q = srv.page(), of = { backend: 'claude', backendSessionId: c, cwd: CWD, host: x.id };
    x.bare = bare; claude(c, turns(c, 1, 3)); if (copied) await x.look(c); if (!later) claude(c, turns(c, 7, shorter ? 8 : 12));
    if (says !== null) { const r = x.record(c); x.says = { ino: r.ino, born: (Number(r.born) + says) * 1000 }; }
    srv.live('sess-1', c); const lives = srv.madeBy('sess-1', q); lives.get('sess-1')._permissionMode = 'plan'; const ask = routes(hub, lives, x.hm, Service), [looks, stats] = [x.looks, x.stats];
    x.stuck = !!stuck; x.deaf = deaf === 'status' && deaf; const asked = ask('messages', { ...of, webuiId: 'sess-1', withStatus: '1' }), first = await (stuck ? Promise.race([asked, new Promise((r) => setTimeout(r, stuck, { messages: [] }))]) : asked); x.stuck = false;
    const drew = `${drawn(first.messages)}${first.byAgent ? ' its own' : ''}`, cost = `${x.looks - looks} ${x.stats - stats}`, by = first.byAgent ? { by: 'agent' } : {};
    if (!copied || stuck || x.deaf) return { drew, cost, status: JSON.stringify(first.chatStatus) };
    if (later) claude(c, turns(c, 7, 12));
    let other = null; if (silent) x[silent === 'link' ? 'lost' : 'away'] = true; else { x.cap = 1000; other = await q.open('view-1', c); if (loaded) await q.live('sess-1'); }   // another window's look sees the file past the bound
    if (unlisted) { fs.mkdirSync(path.dirname(x.hm._file), { recursive: true }); await x.hm.remove(x.id); x.away = true; }
    x.deaf = deaf; x.old = old; const place = { offset: '0', limit: '50' }, words = (a, say) => (a.notLoaded ? a.readerCause : say(a)), cards = (a) => words(a, (y) => drawn(y.messages));
    const older = await ask('messages', { ...of, ...by, ...place }), map = await ask('messages', { ...of, ...by, turnmap: '1' }), gap = await ask('history-gap', { ...of, ...by, info: '1' });
    if (silent) return { drew, cost, asks: `${cards(older)}, ${words(map, (y) => y.turns.length)}, ${gap.code || 'lines'}` };
    x.deaf = false; const beside = await ask('messages', { ...of, ...place });
    return { drew, cost, asks: `${cards(older)}, ${words(map, (y) => y.turns.length)}, ${gap.code || (gap.gap ? gap.gap.totalLines : 'no lines')}`, others: `${drawn(other.messages)} / ${cards(beside)}` };
  };
  const COPY = `${run(1, 3)} |large`, THEIRS = `${COPY} / ${COPY}`, OF_COPY = `${COPY}, 3, no lines`, SILENT = 'unreachable, unreachable, device-unreachable', served = (from, to, name) => copyOf(SERVICE, from, to, name);
  const own = await scene();
  ok(own.drew === '999 its own' && own.cost === '0 1' && own.asks === '999, 1, 2' && own.others === THEIRS, `the first page came by the agent, of the new file, and the copy here is of the old one (one stat told it: ${own.cost}); then another window's look notes that the copy stands still: the older page, the map and the lines stay the agent's (${own.asks}), and a window of the copy beside it reads the copy: ${own.others}`, own);
  const today = await scene({ Service: served("byAgent: ref.byAgent === true,", 'byAgent: false,', 'its word not heard') });
  ok(today.drew === own.drew && today.asks === OF_COPY, `RED (whose it is not heard): the pages above cards of the new file are the old copy's: ${today.asks}`, today);
  const loaded = await scene({ loaded: true }), live = await scene({ loaded: true, Service: served('if (!r.byAgent && (liveWithHistory(r) || await standsStill(r))) return undefined;', 'if (liveWithHistory(r) || (!r.byAgent && await standsStill(r))) return undefined;', 'the live history first') });
  ok(loaded.asks === own.asks && loaded.others === THEIRS && live.asks === SILENT, `…also where another page attached meanwhile and the copy is that conversation's live history: ${loaded.asks}; RED: ${live.asks}`, { loaded, live });
  // the other order: the copy was of the very file that window was drawn from, and it is THAT file whose place another one took
  const later = await scene({ later: true }), marked = await scene({ later: true, Host: copyOf(HOSTS, '        if (!same) another = true;\n', '        another = true;\n', 'any copy is of another file').HostManager });
  ok(later.drew === '999' && later.cost === '0 1' && later.asks === OF_COPY, `a window drawn by the agent from the very file the copy is of keeps to the copy when another file takes that one's place: ${later.asks}`, later);
  ok(marked.drew === '999 its own' && marked.asks === own.asks, `RED (every copy taken for one of another file): its pages are the new file's, above cards of the old: ${marked.asks}`, marked);
  // its agent fails, and the copy is no answer of that window
  const deaf = await scene({ deaf: true }), pages = await scene({ deaf: true, Service: served('    if (await notItsCopy(r)) return { mm:', '    if (false) return { mm:', 'a page of the copy') }), lines = await scene({ deaf: true, Service: served('    if (await notItsCopy(r)) { const old', '    if (false) { const old', 'the lines of the copy') });
  ok(deaf.asks === SILENT && deaf.others === THEIRS, `its agent fails while the copy stands still: the page, the map and the lines are refused by that name (${deaf.asks})`, deaf);
  ok(pages.asks === `${COPY}, 3, device-unreachable` && lines.asks === 'unreachable, unreachable, no lines', `RED (read from the copy instead): ${pages.asks}; ${lines.asks}`, { pages, lines });
  // …that agent is put back to one too old to give lines by their place, or to one that cuts them by the rule before this one's (主开发 r16099: beside a
  // copy such a one is asked for nothing that is counted from its own cut): all is refused, and by THAT name, for its machine is there
  const OLD = 'agent-old, agent-old, device-agent-old', PARTS = " || (runsIn(r) && !(met.says && (caps.includes('read-once') || !BY_PLACE.has(method))));   // …and that is the cause", AGE = "r.agentOld = (method.startsWith('gap') && !caps.includes('gap-snap'))" + PARTS;
  const aged = await scene({ old: true }), cutBy = await scene({ old: 'parts' }), untold = await scene({ old: true, Service: served(AGE, 'r.agentOld = false;   // …and that is the cause', 'its age not noted') }), asleep = await scene({ old: true, silent: true });
  const lines1 = await scene({ old: true, Service: served(', agentOld: r.agentOld });', ' });', 'its age kept from the hub\'s own read') }), noOp = await scene({ old: 'none' }), noWord = await scene({ old: 'none', Service: served('{ r.agentOld = Array.isArray(caps); return undefined; }', 'return undefined;', 'no word of the op, no age') });
  const noParts = await scene({ old: 'parts', Service: served(PARTS, ';   // …and that is the cause', 'the rule before this one\'s not taken for age') });
  ok([aged, cutBy, noOp].every((x) => x.drew === own.drew && x.asks === OLD && x.others === THEIRS) && asleep.asks === SILENT, `an agent too old to give lines, one that cuts them by the rule before, and one that reads no transcript at all: the page, the map and the older lines are refused by its age (${aged.asks}; ${cutBy.asks}; ${noOp.asks}), and a machine that is away by that name still: ${asleep.asks}`, { aged, cutBy, noOp, asleep });
  ok(lines1.asks === SILENT.replace('device-unreachable', 'device-agent-old') && noWord.asks === SILENT, `RED (kept from the page and the map; not told of one that reads none): ${lines1.asks}; ${noWord.asks}`, { lines1, noWord });
  // …and to one that does not say that it reads a record once (row B-54e3, unit B (c)): what is counted in the list's places is refused, by its age too; its lines by their place are this rule's, and are taken
  const places = await scene({ old: 'places' }), unnamed = await scene({ old: 'places', Service: served("(met.says && (caps.includes('read-once') || !BY_PLACE.has(method)))", 'met.says', 'its rule for the places not taken for age') });
  ok(places.drew === own.drew && places.asks === 'agent-old, agent-old, 2' && places.others === THEIRS && unnamed.asks === 'unreachable, unreachable, 2', `an agent that shows a record at both its places: the page and the map are refused by its age, the older lines come (${places.asks}); RED (that rule not taken for age): ${unnamed.asks}`, { places, unnamed });
  const cut = await scene({ old: true, silent: 'link' }), believed = await scene({ old: true, silent: 'link', Service: served('r.agentOld === true && !hosts.saidNothing?.(r.host);', 'r.agentOld === true;', 'the look not heard') });
  ok(cut.asks === SILENT && believed.asks === OLD, `…nor by its age while its link still counts as up: ${cut.asks}; RED (what that link remembers taken for an answer): ${believed.asks}`, { cut, believed });
  // …and that word goes with the machine's next answer, by whichever conversation's look
  const again = async (Host) => { const [a, b] = [newId(), newId()], x = machine(hub, Host); claude(a, turns(a, 1, 1)); claude(b, turns(b, 1, 1)); await x.look(a); x.lost = true; await x.look(a); const then = x.hm.saidNothing(x.id); x.lost = false; await x.look(b); return `${then} ${x.hm.saidNothing(x.id)}`; };
  const [heard, kept] = [await again(hub.HostManager), await again(copyOf(HOSTS, 'answered = Date.now(); this._hostDownUntil?.delete(id);', 'answered = Date.now();', 'the answer not heard').HostManager)];
  ok(heard === 'true false' && kept === 'true true', `a machine that answers again is no longer one that said nothing: ${heard}; RED (its answer not heard): ${kept}`, { heard, kept });
  ok(untold.asks === SILENT && noParts.asks === SILENT, `RED (its age not noted; the rule before this one's not taken for age): a machine that answers is said not to: ${untold.asks}; ${noParts.asks}`, { untold, noParts });
  // …the machine is taken off the list while that window is open: its copies go with it, and an ask is refused by name, never answered «nothing is there»
  const parted = await scene({ unlisted: true });
  ok(parted.drew === own.drew && parted.asks === SILENT, `its machine is taken off this hub while it is open: each ask is refused by name (${parted.asks}), where before it was answered (${own.asks})`, parted);
  // …and a page may name any machine: of a name that is not in the list no path is built, one that climbs out of the copies' folder least of all
  const unasked = copyOf(HOSTS, '    if (!this._state.hosts.some((x) => x && x.id === id)) return true;', '    ', 'the list not asked').HostManager, named = async (Host, name) => {
    const c = newId(), x = machine(hub, Host), at = [], doors = ['readFile', 'readdir', 'stat'], was = doors.map((k) => fs.promises[k]); put(path.join(REPO, 'data', 'elsewhere'), `${c}.jsonl`, turns(c, 1, 1)); put(path.join(REPO, 'data', 'elsewhere'), `${c}.jsonl.meta`, '{}');
    doors.forEach((k, i) => { fs.promises[k] = function (p, ...a) { if (String(p).includes(c)) at.push(path.relative(COPIES, String(p)).replaceAll(c, 'c')); return was[i].call(this, p, ...a); }; });
    try { return `${await x.hm.copyIsOfAnother(name, 'claude', c)} ${at.join()}`; } finally { doors.forEach((k, i) => { fs.promises[k] = was[i]; }); }
  };
  const [nobodys, climbs, opened] = [await named(hub.HostManager, 'nobody'), await named(hub.HostManager, '../elsewhere'), await named(unasked, '../elsewhere')];
  ok(nobodys === 'true ' && climbs === 'true ' && opened.includes('../elsewhere/c.jsonl.meta'), `a name that is no machine of the list, and one that climbs: another file's, and nothing is opened; RED (the list not asked): ${opened}`, { nobodys, climbs, opened });
  // …and the machine goes silent before any look noted that copy: what it is of is not known, and nothing here says so
  const silent = await scene({ silent: true }), noted = await scene({ silent: true, Service: served('(await standsStill(r) || await copyOfAnother(r))', 'await standsStill(r)', 'the note alone') });
  ok(silent.drew === own.drew && silent.asks === SILENT && noted.asks.startsWith(`${run(1, 3)}, 3, `), `its machine goes silent before any look noted the copy: refused as well (${silent.asks}); RED (by the note alone): pages of the old copy, with no line under them: ${noted.asks}`, { silent, noted });
  // …nor does a number that both files bear say that the copy is of the one the agent read: a file made anew may have the number of the one
  // before it, and one rewritten in its place has it
  const ANEW = { silent: true, says: 5 }, CUT = { silent: true, says: 0, shorter: true }, KEPT = 'if (its && (same || !ofIt(its))) agents.set(fp, its);', two = [await scene(ANEW), await scene(CUT)];
  const alike = [await scene({ ...ANEW, Host: copyOf(HOSTS, KEPT, 'if (its) agents.set(fp, { ino: its.ino });', 'its number alone').HostManager }), await scene({ ...CUT, Host: copyOf(HOSTS, KEPT, 'if (its) agents.set(fp, its);', 'whatever it is').HostManager })];
  ok(two.every((r) => r.drew === own.drew && r.asks === SILENT) && alike.every((r) => r.drew === own.drew && r.asks.startsWith(`${run(1, 3)}, 3, `)), `…also where the new file bears the number of the old one, made anew or rewritten shorter: ${two.map((r) => r.asks).join(' · ')}; RED (kept by its number alone; kept though it says nothing): ${alike.map((r) => r.asks).join(' · ')}`, { two, alike });
  // a machine that numbers no file: nobody knows which one the copy is of
  const blind = await scene({ bare: true }), taken = await scene({ bare: true, Host: copyOf(HOSTS, 'const same = s ? ofIt(its) && ', 'const same = s ? (!its || ofIt(its)) && ', 'no number for the same one').HostManager });
  ok(blind.drew === own.drew && blind.asks === own.asks && taken.drew === '999' && taken.asks === OF_COPY, `a machine that numbers no file: its agent's window is the agent's (${blind.asks}); RED (taken for the same file): pages of the old one under cards of the new: ${taken.asks}`, { blind, taken });
  // …its file landed meanwhile (any window's look): the copy is what that window was drawn from, and answers where the agent does not
  const landed = async ({ Host = hub.HostManager, Service, WSH = hub.WSH, beside = false, mark, ...how }) => {   // `beside`: another page attached while the machine was silent, and its live history is the old copy's; `mark`: an attach before its page came gave it one
    const c = newId(), x = machine(hub, Host), srv = server({ ...hub, WSH }, x), q = srv.page(), of = { backend: 'claude', backendSessionId: c, cwd: CWD, host: x.id };
    claude(c, turns(c, 1, 3)); await x.look(c); claude(c, turns(c, 7, 12)); srv.live('sess-1', c);
    const ask = routes(hub, srv.madeBy('sess-1', q), x.hm, Service), first = await ask('messages', { ...of, webuiId: 'sess-1' });
    if (beside) { x.away = true; await q.live('sess-1'); x.away = false; x.hm._hostDownUntil?.clear(); }
    const word = await x.look(c); Object.assign(x, how);
    const a = await ask('messages', { ...of, by: 'agent', offset: '0', limit: '50', rs: mark }); return `${first.byAgent} ${word} ${a.refused || (a.notLoaded ? a.readerCause : drawn(a.messages))}`;
  };
  const known = await landed({ away: true }), forgot = await landed({ away: true, Host: copyOf(HOSTS, KEPT, '', 'which file not kept').HostManager }), NEWER = `true null ${run(7, 12)}`;
  ok(known === NEWER && forgot === 'true null unreachable', `the file it was drawn from lands, and the machine goes away: its older page is that copy's (${known}); RED (what the agent read not kept): ${forgot}`, { known, forgot });
  const heldMark = await landed({ away: true, mark: '1' }), judged = await landed({ away: true, mark: '1', Service: served('ref.byAgent !== true && /^', '/^', 'its mark judged') });
  ok(heldMark === NEWER && judged === 'true null resident-moved', `…nor is that landing another file to it, whatever mark of a copy it holds: ${heldMark}; RED (judged by that mark): ${judged}`, { heldMark, judged });
  const KEEPS = copyOf(SOCKET, '(had === true || landedSince(s)) && !copyStandsNow(s);', 'had === true && !copyStandsNow(s);', 'kept past the landing');   // (step A3 lets that history go as the file lands: two guards for one thing)
  const alone = await landed({ beside: true, deaf: true, WSH: KEEPS }), with1 = await landed({ beside: true, deaf: true, WSH: KEEPS, Service: served('const own = r.byAgent, live', 'const own = false, live', 'by the live list') });
  ok(alone === NEWER && with1 === `true null ${run(1, 3)}`, `…and never by a live history that another page drew from the copy before it, were that one still there: ${alone}; RED: ${with1}`, { alone, with1 });
  const bare = await scene({ deaf: 'status' }), dressed = await scene({ deaf: 'status', Service: served('    if (await notItsCopy(r)) return { chatStatus: session', '    if (false) return { chatStatus: session', 'the numbers of the copy') });
  ok(bare.drew === own.drew && bare.status === '{"permissionMode":"plan"}' && /"stand-in"/.test(dressed.status), `its agent gives the page and not its numbers: none are said, and the mode, which this hub knows itself, is (${bare.status}); RED: the old copy's: ${dressed.status}`, { bare, dressed });
  const none = await scene({ copied: false }), SHORT = ['const COPY_STAT_MS = 3000;', 'const COPY_STAT_MS = 30;'], stuck = await scene({ stuck: 8000, Host: copyOf(HOSTS, ...SHORT, 'a short wait').HostManager }), waits = await scene({ stuck: 1000, Host: copyOf(HOSTS, [SHORT, ['s = await Promise.race([asked, silent]);', 's = await asked;']], null, 'a wait without end').HostManager });
  ok(none.drew === '999' && none.cost === '0 0' && stuck.drew === '999 its own' && waits.drew === '', `where no copy is here nothing is asked (${none.cost}) and nothing said; a machine that answers no stat holds the page no longer than its bound, and the page is the agent's: ${stuck.drew}; RED (waited for without end): no page`, { none, stuck, waits });
}

console.log('— …and where that machine packed its record and cannot unpack it (B-574d): the window keeps its rule, and is refused in that machine\'s own words');
{
  // the hub reads its own copy where the machine's Node cannot unpack a record; a window its agent drew is never filled from a copy of another file. Where
  // both apply the window's rule holds, for its cards, its count and its lines are of the file the agent read. The packed record lands: the copy is of it, and is read
  const FIX = JSON.parse(fs.readFileSync(path.join(CHECKOUT, 'scripts/fixtures/codex-taken-back-0.177.3.json'), 'utf8')).files, F = require(path.join(REPO, 'src/discovery-facts.js')), C = require(path.join(REPO, 'src/adapters/codex.js'));
  const A1 = Object.keys(FIX).find((n) => F.codexFileIdOf(n).endsWith('000000000001')), ONE = F.codexThreadIdOf(A1), text = FIX[A1].join('\n') + '\n', other = text.replace(/VS-U11/g, 'VS-U81') + FIX[A1].at(-1) + '\n', NODE = 'v20.11.0';
  const CANNOT = { readerCause: 'cannot-unpack', readerDetail: { node: NODE } }, REFUSES = 'transcript_reader_restarting', served = (from, to, name) => copyOf(SERVICE, from, to, name);
  const refuses = (op) => (op === 'gapInfo' ? { hasFile: true, gap: null, refused: REFUSES, ...CANNOT } : { messages: [], total: 0, turns: [], notLoaded: REFUSES, ...CANNOT }), small = (op) => (op === 'gapInfo' ? { hasFile: true, gap: null } : null), empty = (op) => small(op) || { messages: [], total: 0, turns: [] };
  /** `was`: the file the copy is of was the packed one, and the one its agent reads now is plain again (its program went on with it); else the plain one is packed behind the window's back */
  const scene = async ({ Service, Route, was = false, mute = false } = {}) => {   // `mute`: its agent is too old to say that it cannot unpack
    fs.rmSync(farCodex, { recursive: true, force: true }); C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();
    const x = machine(hub), of = { backend: 'codex', backendSessionId: ONE, cwd: CWD, host: x.id }, ask = routes(hub, new Map(), x.hm, Service, Route), becomes = (from, to, bytes) => { fs.renameSync(path.join(farCodex, from), path.join(HOME, `aside-${x.id}-${to}-${bytes.length}`)); put(farCodex, to, bytes); };   // (set aside, not removed: a number that is free again may be the next file's)
    x.node = NODE; put(farCodex, was ? A1 + '.zst' : A1, was ? packed(text) : text); await x.look(ONE, 'codex'); await C.refreshCodexRolloutIndex();
    becomes(was ? A1 + '.zst' : A1, A1, other);
    const first = await ask('messages', { ...of, webuiId: 'sess-1' }), by = first.byAgent ? { by: 'agent' } : {}, page = { ...of, ...by, offset: '0', limit: '50' };
    x.cap = 100; if (mute) x.old = 'parts'; if (was) x.tells = small; else { becomes(A1, A1 + '.zst', packed(other)); x.tells = mute ? empty : refuses; }
    const why = (a) => `${a.readerCause}${a.readerDetail ? ` ${a.readerDetail.node} on ${a.readerDetail.machine}` : ''}`, words = (a, say) => (a.notLoaded || a.code === REFUSES ? why(a) : say(a)), cards = (a) => words(a, (y) => drawn(y.messages));
    const gap = words(await ask('history-gap', { ...of, ...by, info: '1' }), (g) => g.code || (g.gap ? g.gap.totalLines : 'no lines')), older = cards(await ask('messages', page)), map = words(await ask('messages', { ...of, ...by, turnmap: '1' }), (y) => y.turns.length), r = { drew: `${drawn(first.messages)}${first.byAgent ? ' its own' : ''}`, asks: [gap, older, map], find: words(await ask('history-gap', { ...of, ...by, search: 'VS-', page: '1' }), (g) => g.code || `${g.hits.length} found`) };
    if (!was) { x.cap = null; x.hm._hostDownUntil?.clear(); r.landed = `${await x.look(ONE, 'codex')} ${cards(await ask('messages', page))}`; }
    fs.rmSync(path.join(COPIES, x.id), { recursive: true, force: true }); hub.STANDS.forgetHost(x.id); return r;
  };
  const SAID = `cannot-unpack ${NODE} on P`, NEW = run(11, 13).replace('11', '81'), OLD = `${run(11, 13)} |large`;
  const held = await scene(), copied = await scene({ Service: served('const notItsCopy = async (r) => r.byAgent && (', 'const notItsCopy = async (r) => r.byAgent && !cannotThereOf(r) && (', 'the copy read all the same') });
  ok(held.drew === '999 its own' && [...held.asks, held.find].every((a) => a === SAID) && held.landed === `null ${NEW}`, `the older lines, the page, the map and a search are refused by the machine and its Node («${SAID}»), and once the packed record landed the page is that copy's: ${held.landed}`, held);
  ok(copied.asks[0] === 'no lines' && copied.asks[1] === OLD && copied.asks[2] === 4, `RED (the hub's copy read all the same): above the cards of the new file a page of the old one: ${copied.asks[1]}`, copied);
  const [page, lines] = [await scene({ Service: served("'unreachable', ...cannotThereWhy(r), retryAt: null } };", "'unreachable', retryAt: null } };", 'the page\'s cause not said') }), await scene({ Service: served('    if (r.byAgent && cannotThereWhy(r) && await notItsCopy(r)) return {', '    if (false) return {', 'the lines\' cause not said') })];
  ok(page.asks.join() === `${SAID},unreachable,unreachable` && lines.asks.join() === `device-unreachable,${SAID},${SAID}`, `RED (the cause not said, for the page and for the lines): a machine that answers is said not to: ${page.asks[1]}; ${lines.asks[0]}`, { page, lines });
  // …packed between two asks: the machine told where its older lines are, and then cannot unpack the record. At the lines it says so; at the whole map and the old search it only fails, as its
  // agent does (src/agentd/agentd.js), and is asked once more. It answered, and that is the cause; one that gave no answer in time is not asked again
  const between = async (TS, how) => {
    const out = []; out.asked = [];
    for (const ask of [(svc, ref, fp) => svc.gapSlabAt(ref, fp, 0, 1), (svc, ref, fp) => svc.fullTurnmap(ref, fp), (svc, ref, fp) => svc.searchFull(ref, fp, 'VS-')]) {
      const x = machine(hub), svc = TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf(hub), hosts: x.hm }), ref = { backend: 'codex', sessionId: newId(), cwd: CWD, host: x.id }; x.node = NODE;
      const { fp } = await svc.gapInfo(ref); Object.assign(x, how); out.push(await ask(svc, ref, fp).then(() => 'answered', (e) => (e.readerCause ? `${e.readerCause} ${e.readerDetail.node} on ${e.readerDetail.machine}` : e.code))); out.asked.push(x.ops.length);
    }
    return out;
  };
  const fails = (more = {}) => ({ tells: (op) => { if (op === 'fullTurnmap' || op === 'searchFull') throw Object.assign(new Error('this file cannot be read here'), more); return refuses(op); } });
  const midway = await between(hub.TS, fails()), silent = await between(hub.TS, { deaf: true }), late = await between(hub.TS, fails({ code: 'request-timeout' })), once = await between(served('if (r.failed) await tryDevice(r, \'gapInfo\', {}); return nothingThere(r);', 'return nothingThere(r);', 'not asked once more'), fails()), unnamed = await between(served('return why ? Object.assign(new Error(\'the machine cannot unpack this record\')', 'return null ? Object.assign(new Error(\'the machine cannot unpack this record\')', 'the cause at hand not said'), fails());
  ok(midway.every((a) => a === SAID) && [...silent, ...unnamed].every((a) => a === 'device-unreachable'), `packed between two asks: the lines, the whole map and the old search name the machine and its Node (${midway.join(', ')}), one that gives no answer is not reached (${silent[0]}); RED (the cause not said): ${unnamed[0]}`, { midway, silent, unnamed });
  ok(once[0] === SAID && once[1] === 'device-unreachable' && once[2] === 'device-unreachable' && late[1] === 'device-unreachable' && late.asked.join() === '2,2,2' && midway.asked.join() === '2,3,3', `the map and the search only failed there: it is asked once more (${midway.asked.join()} asks), and not where its answer never came (${late.asked.join()}); RED (not asked): ${once.slice(1).join(', ')}`, { once, late, asked: [midway.asked, late.asked] });
  // a copy of another file tells nothing of the record that machine holds: its bytes are packed ones, and the small plain conversation there is answered by its agent
  const ITS = '(r.byAgent && await copyOfAnother(r) ? (met.says ? false : null) : copyPacked(r));', plain = await scene({ was: true }), judged = await scene({ was: true, Service: served(ITS, 'copyPacked(r);', 'judged by the copy of another file') });
  ok(plain.drew === '999 its own' && plain.asks.join() === 'no lines,999,1' && judged.asks.every((a) => a === SAID), `beside a packed copy of the file before it a small plain conversation is that machine's to answer: ${plain.asks.join()}; RED (judged by that copy's bytes): ${judged.asks[0]}, for all that follows`, { plain, judged });
  // …and an agent too old to say that it cannot unpack answers «nothing» and «no gap» of a packed record: with a copy of another file here nobody knows, so none of it is believed and its age is said; once the
  // record landed the copy says it. The small plain conversation keeps its page there, and its older lines are refused by the same name
  const AGE = ['device-agent-old', 'agent-old', 'agent-old'], unsaid = await scene({ mute: true }), little = await scene({ mute: true, was: true }), passed = await scene({ mute: true, Service: served(ITS, ITS.replace('null', 'false'), 'not known taken for no') });
  ok(unsaid.drew === '999 its own' && unsaid.asks.join() === AGE.join() && unsaid.landed === `null ${NEW}` && little.asks.join() === `${AGE[0]},999,1`, `an agent too old to say that its Node cannot unpack the record: its older lines, page and map are refused by its age (${unsaid.asks.join()}), and once the record landed the page is that copy's: ${unsaid.landed}`, { unsaid, little });
  const kept = await scene({ mute: true, was: true, Route: ["hostFetchCause === 'agent-old' && !pageAsk", "hostFetchCause === 'agent-old'"] });
  ok(little.find === '2 found' && unsaid.find === 'agent-old' && kept.find === AGE[0], `a search goes on past that age: the small conversation's is answered by its agent's own list (${little.find}), the packed one's is refused by the age (${unsaid.find}); RED (stopped at the older lines' refusal): ${kept.find}, where the words are there to be found`, { little, kept });
  ok(passed.asks[0] === 'no lines', `RED (what nobody knows taken for «not packed»): «${passed.asks[0]}» is believed, and the window's first card reads as the beginning`, passed);
}

console.log('— …what else a look that saw another file changes, and the line as a record of the hub\'s own');
{
  // «its machine did not answer», noted before: a look that saw another file there was answered
  const { store } = require(path.join(SRC, 'harnesses', 'claude.js')), left = async (Host, how) => {
    const c = newId(), x = machine(hub, Host); claude(c, turns(c, 1, 3)); await x.look(c); claude(c, turns(c, 7, 12));
    store.noteUnanswered(c, 'unreachable', x.id); Object.assign(x, how); await x.look(c); return store.hostUnanswered(c, x.id);
  };
  const [LOST, BIG] = [{ cut: true }, { cap: 1000 }], forgot = [await left(hub.HostManager, LOST), await left(hub.HostManager, BIG)];
  const keeps = await left(copyOf(HOSTS, '    if (!said.unanswered || said.landed || said.replaced) noteUn(null);', '    if (!said.unanswered || said.landed) noteUn(null);', 'only a copy that landed').HostManager, LOST), says = await left(copyOf(HOSTS, "STANDS.conversation(id, h.id, sessionId) ? null : 'unreadable'", "'unreadable'", 'a history not read').HostManager, BIG);
  ok(forgot.every((x) => x === null) && keeps === 'unreachable' && says === 'unreadable', `under the bound and past it the note is gone; RED: ${keeps} (only a copy that landed takes it back), ${says} (its history taken for one that was not read)`, { forgot, keeps, says });
  // the line is the hub's own record, and no program's that grew: one card, never an «unknown event»
  const LINE = { type: 'system', subtype: 'vs_copy_stands', uuid: 'vscopystands-x', host: 'h-1', large: true, part: false }, cardsOf = (M) => { const mm = new M('sess-1'); mm.convertHistory([LINE]); return mm.messages.map((x) => (x.content[0].say === 'copy-stands' ? 'the line' : x.noticeKind)).join(); };
  const FILES = [['src/message-manager.js', 'MessageManager', "    if (raw.subtype === 'vs_copy_stands') {"], ['src/codex-message-manager.js', 'CodexMessageManager', "    if (record.type === 'system' && record.subtype === 'vs_copy_stands') {"]];
  const kinds = FILES.map(([f, name]) => cardsOf(require(path.join(REPO, f))[name])).join(), strange = FILES.map(([f, name, line]) => cardsOf(copyOf(f, line, '    if (false) {', 'a record nobody knows')[name])).join();
  ok(kinds === 'the line,the line' && strange === 'unknown-record,unknown-record', `each program's reader draws it as one card (${kinds}); RED: ${strange}`, { kinds, strange });
}

console.log('— ⑤ a hub started again with the machine off; a landing cut in the middle');
{
  const conv = newId(), m = machine(hub);
  claude(conv, turns(conv, 1, 3)); await m.look(conv); claude(conv, turns(conv, 7, 12)); m.cap = 1000; await m.look(conv);
  const next = hub = start(), off = machine(next, next.HostManager, m.id); off.away = true;
  // a window that outlived the restart asks an older page first, before any look at the machine
  const paged = async (TS) => {
    next.STANDS.forgetHost(m.id);
    const x = machine(next, next.HostManager, m.id), svc = TS.createTranscriptService({ activeSessions: new Map(), createSessionMessages: readersOf(next), hosts: x.hm }); x.cap = 1000;
    return `${drawn((await svc.page({ backend: 'claude', sessionId: conv, cwd: CWD, host: m.id }, { offset: 0, limit: 50 })).messages)}, ${x.ops.length} asked`;
  };
  const older = await paged(next.TS), unread = await paged(copyOf(SERVICE, 'try { await hosts?.standsKnown?.(r.host, r.backend, r.sessionId); } catch { } ', '', 'its record not read first'));
  ok(older === `${run(1, 3)} |large, 0 asked`, `started again, the first thing asked an older page of a window that stands open: it is the copy's: ${older}`, older);
  ok(unread === '999, 1 asked', `RED (the record not read before it): the page is the agent's, of the new file: ${unread}`, unread);
  next.STANDS.forgetHost(m.id);
  const w = await server(next, off).page().open('view-1', conv);
  ok(drawn(w.messages) === `${run(1, 3)} |large` && w.copyStands === true && w.historyNotLoaded === null, `started again, the machine off: the copy's own record says it: «${drawn(w.messages)}»`, { w: drawn(w.messages), copyStands: w.copyStands });
  const amnesia = async ({ HostManager: HM }, c = conv) => { next.STANDS.forgetHost(m.id); const x = machine(next, HM, m.id); x.away = true; return drawn((await server(next, x).page().open('view-1', c)).messages); };   // the note forgotten, as at a start
  const silent = await amnesia(copyOf(HOSTS, '    await STANDS.readOnce(id, h.id, sessionId, () => this._standsOfRecords(of, rf));\n', '', 'the record not read'));
  ok(silent === run(1, 3), `RED (the record not read): ${silent}`, silent);
  // the new file lands, and the hub stops between its bytes and its record: the record still says «stands still» of bytes that are gone
  const back = machine(next, next.HostManager, m.id), { _landCacheWhole: whole, _landCacheMeta: meta } = back.hm; let bytes = false;
  back.hm._landCacheWhole = async function (...a) { const r = await whole.apply(this, a); bytes = true; return r; };
  back.hm._landCacheMeta = async function (...a) { if (bytes) throw Object.assign(new Error('the hub was stopped'), { code: 'ECACHEWRITE' }); return meta.apply(this, a); };
  await back.look(conv);
  const record = back.record(conv), then = await amnesia(next), kept = await amnesia(copyOf(HOSTS, 'delete out.ino; delete out.born; delete out.stands;', 'delete out.ino; delete out.born;', 'the word outlives its bytes'));
  ok(bytes && record.stands === 'large' && !!record.landing && then === run(7, 12), `a landing cut between the bytes and their record: the new file's own bytes carry no line: ${then}`, { record, then });
  ok(kept === `${run(7, 12)} |large`, `RED (the word outlives the bytes it was of): ${kept}`, kept);
  // …and the hub stops at the first look that saw another file, between the mark of its landing and its bytes: no record says «stands still» yet
  const early = newId(), x = machine(next, next.HostManager, m.id);
  claude(early, turns(early, 1, 3)); await x.look(early); claude(early, turns(early, 7, 12));
  const stopped = await cutLanding(x, early);
  const before = x.record(early), old = await amnesia(next, early), unsaid = await amnesia(copyOf(HOSTS, " || (meta.landingSeen || (meta.landingOther && meta.ino) ? 'waits' : null)", '', 'the mark not read'), early);
  ok(stopped && !before.stands && !!before.landing && old === `${run(1, 3)} |waits`, `stopped before the bytes of the first landing: the record names the other file, the old copy says so: ${old}`, { before, old });
  ok(unsaid === run(1, 3), `RED (the mark of that landing not read): ${unsaid}`, unsaid);
  // …of a machine that names its files by no number: what the hub SAW is the only mark of another file
  const nameless = async ({ HostManager: HM }) => {
    const c = newId(), b = machine(next, HM, m.id); b.bare = true;
    claude(c, turns(c, 1, 3)); await b.look(c); claude(c, turns(c, 7, 12));
    return `${await cutLanding(b, c)} ${'ino' in b.record(c)} ${await amnesia(next, c)}`;
  };
  const seen = await nameless(next), unseen = await nameless(copyOf(HOSTS, '...(landing.other === true ? { other: true } : {}), ', '', 'not said in the mark'));
  ok(seen === `true false ${run(1, 3)} |waits` && unseen === `true false ${run(1, 3)}`, `…and on a machine that gives a file no number: ${seen}; RED (what it saw not said in the mark): ${unseen}`, { seen, unseen });
  // the first window drawn from such a copy after a start may be one whose own look never comes near its record: the other machine's of ④
  const first = async (pick, waits) => {
    hub = start();
    const HM = pick(), x = machine(hub, HM, m.id), w = server(hub, x).page(), twin = { host: x.also = m.id + 'b' }; x.hm._state.hosts.push({ id: x.also, name: 'Q', transport: 'dial' });
    const a = await w.open('view-1', early, twin);
    for (let k = 0; k < waits && !w.moved(); k++) await new Promise((r) => setTimeout(r, 2));
    const said = w.moved(), b = await w.open('view-1', early, twin);
    return `${drawn(a.messages)} · ${said} · ${drawn(b.messages)}`;
  };
  const deaf = await first(() => copyOf(HOSTS, '    STANDS.recordsBy((fp) => this._copyRecord(fp));', '    ', 'its record nobody\'s to ask').HostManager, 40), hears = await first(() => hub.HostManager, 4000);
  ok(hears === `${run(1, 3)} · view-1@the other · ${run(1, 3)} |waits`, `started again, and first opened by the other machine's window: the copy's record is asked then, and that window told: ${hears}`, hears);
  ok(deaf === `${run(1, 3)} ·  · ${run(1, 3)}`, `RED (nobody asks its record): ${deaf}`, deaf);
  // …and a LIVE conversation of that machine: drawn before the record answered it bears no line, whatever is known by the time it is answered. Its
  // history goes once, and is read again with the line. `when`: the record's word comes while the history is being made, or behind the answer
  const lives = async (when, { WSH, SS } = {}) => {
    hub = start(); let word; const x = machine(hub, hub.HostManager, m.id), srv = server({ ...hub, ...(WSH ? { WSH: WSH() } : {}), ...(SS ? { SS: SS() } : {}) }, x), p = srv.page(); x.hm._state.hosts.push({ id: x.also = m.id + 'b', name: 'Q', transport: 'dial' });
    hub.STANDS.recordsBy(() => (when === 'meanwhile' ? { word: 'waits' } : new Promise((r) => { word = () => r({ word: 'waits' }); })));
    srv.live('sess-1', early, x.also);
    const a = await p.live('sess-1'); if (word) word(); await new Promise((r) => setTimeout(r, 5));
    const b = await p.live('sess-1'); await new Promise((r) => setTimeout(r, 5)); const c = await p.live('sess-1'); await new Promise((r) => setTimeout(r, 5));
    return `${[a, b, c].map((f) => `${drawn(f.messages)} ${f.copyStands}`).join(' · ')} · ${p.order('sess-1')}`;
  };
  const [BARE, LINE] = [`${run(1, 3)} false`, `${run(1, 3)} |waits true`];
  const meanwhile = await lives('meanwhile'), behind = await lives('behind');
  ok(meanwhile === `${BARE} · ${LINE} · ${LINE} · let-go attached let-go attached attached` && behind === `${BARE} · ${LINE} · ${LINE} · attached let-go attached attached`, `a live conversation drawn before the record answered says so (no line), goes once and comes back with it: ${meanwhile}; ${behind}`, { meanwhile, behind });
  const told = await lives('meanwhile', { WSH: () => copyOf(SOCKET, 'const now = copyStandsNow(s); s._copyStood = STANDS.lineIn(records);', 'const now = copyStandsNow(s); s._copyStood = now;', 'what the hub knows, not what was drawn') });
  ok(told === `${run(1, 3)} true · ${run(1, 3)} true · ${run(1, 3)} true · attached attached attached`, `RED (what the hub knows by then taken for what was drawn): the line never comes, and the window says that it has it: ${told}`, told);
  const unheard = await lives('behind', { WSH: () => copyOf(SOCKET, 'return stands ? old && typeof had', 'return stands ? false && typeof had', 'the record\'s word not heard') });
  ok(unheard === `${BARE} · ${BARE} · ${BARE} · attached attached attached`, `RED (the record's word not heard by a live one): ${unheard}`, unheard);
  // a copy the line cannot be laid in is not read for ever
  const noLine = () => copyOf(STORE, '    this._all = STANDS.withStands(this._all, jsonl, fp);\n', '', 'no place for the line');
  const onceOnly = await lives('behind', { SS: noLine }), ever = await lives('behind', { SS: noLine, WSH: () => copyOf(SOCKET, '(!agrees && s._copyLet !== now)', '(!agrees)', 'let go each time') });
  ok(onceOnly === `${BARE} · ${BARE} · ${BARE} · attached let-go attached attached` && (ever.match(/let-go/g) || []).length > 3, `a copy the line finds no place in: let go once: ${onceOnly}; RED: ${ever}`, { onceOnly, ever });
}

console.log('— ⑥ the sweep by age: the last copy of those records stays');
{
  const old = new Date(Date.now() - 40 * 86400000), swept = async ({ HostManager: HM }) => {
    const [stands, half, plain, long] = [newId(), newId(), newId(), newId()], m = machine(hub, HM), dir = path.join(HOME, 'swept', m.id); m.hm.dataDir = dir;
    for (const c of [stands, half, plain, long]) { claude(c, turns(c, 1, 3)); await m.look(c); }
    claude(half, turns(half, 7, 12)); await cutLanding(m, half);   // its record names the file that was landing, and no word
    claude(stands, turns(stands, 7, 12)); m.cap = 1000; await m.look(stands);
    const at = path.join(dir, 'remote-jsonl', m.id); fs.truncateSync(path.join(at, `${long}.jsonl`), 64 * 1024 * 1024 + 1); for (const n of fs.readdirSync(at)) fs.utimesSync(path.join(at, n), old, old);
    const had = fs.readdirSync(at).length; await m.hm.sweepJsonlCache();
    return `${had} ${fs.readdirSync(at).map((n) => (n.startsWith(stands) ? 'the one that stands' : n.startsWith(half) ? 'the one half landed' : n.startsWith(long) ? 'the one past the bound' : 'the other') + (n.endsWith('.meta') ? '\'s record' : '')).sort().join(', ')}`;
  };
  const g = await swept(hub), r = await swept(copyOf(HOSTS, ' && !(await this._standsOnDisk(fp))) await fs.promises.unlink(fp);', ') await fs.promises.unlink(fp);', 'by age alone')), h = await swept(copyOf(HOSTS, " || (meta.landingSeen || (meta.landingOther && meta.ino) ? 'waits' : null)", '', 'the mark not read')), byWord = await swept(copyOf(HOSTS, ' > FETCH_CAP || !!(await this._standsWord(slot))', ' > Infinity || !!(await this._standsWord(slot))', 'by the word alone'));
  ok(g === '8 the one half landed, the one half landed\'s record, the one past the bound, the one past the bound\'s record, the one that stands, the one that stands\'s record' && byWord === g.replace('the one past the bound, the one past the bound\'s record, ', ''), `forty days on, of four copies and their records: ${g.slice(2)} are left; RED (the word alone asked): the one past the bound is gone, and no fetch brings it back`, { g, byWord });
  // a record that could not be read is not one that says nothing: here a folder stands in its place
  const unread = async ({ HostManager: HM }) => {
    const c = newId(), m = machine(hub, HM), dir = path.join(HOME, 'swept', m.id), at = path.join(dir, 'remote-jsonl', m.id); m.hm.dataDir = dir;
    claude(c, turns(c, 1, 3)); await m.look(c); fs.rmSync(path.join(at, `${c}.jsonl.meta`)); fs.mkdirSync(path.join(at, `${c}.jsonl.meta`)); fs.utimesSync(path.join(at, `${c}.jsonl`), old, old);
    await m.hm.sweepJsonlCache(); return fs.existsSync(path.join(at, `${c}.jsonl`));
  };
  const kept = await unread(hub), lost = await unread(copyOf(HOSTS, "catch (e) { if (e && e.code === 'ENOENT') return { word: null, landedAt, read }; throw e; }", 'catch { return { word: null, landedAt, read }; }', 'a failed read is no word'));
  ok(kept === true && lost === false, 'a copy whose record could not be read stays until a sweep can read it; RED (a failed read taken for «it does not stand»): gone', { kept, lost });
  // …the word keeps no copy of a machine that is no more: one that left the list by another road, and one removed here
  const parted = async ({ HostManager: HM }, how) => {
    const c = newId(), m = machine(hub, HM), dir = path.join(HOME, 'swept', m.id), at = path.join(dir, 'remote-jsonl', m.id); m.hm.dataDir = dir;
    claude(c, turns(c, 1, 3)); await m.look(c); claude(c, turns(c, 7, 12)); m.cap = 1000; await m.look(c);
    const stood = [hub.STANDS.conversation(m.id, 'claude', c), fs.existsSync(at)]; fs.mkdirSync(path.dirname(m.hm._file), { recursive: true }); if (how === 'removed') await m.hm.remove(m.id); else { m.hm._state.hosts.length = 0; await m.hm.copiesWarm(); await m.hm.sweepJsonlCache(); }   // the list of set-aside records read again: this machine's folder is made here
    const r = `${[...stood, hub.STANDS.conversation(m.id, 'claude', c), fs.existsSync(at)]}`; hub.STANDS.forgetHost(m.id); return r;
  };
  const listed = await parted(hub, 'left'), removed = await parted(hub, 'removed'), noted = await parted(copyOf(HOSTS, '    STANDS.forgetHost(id);', '    ', 'its notes kept'), 'removed');
  ok(listed === 'true,true,true,false' && removed === 'true,true,false,false' && noted === 'true,true,true,false', `a machine that is no longer listed: its folder goes with the copy that stands still in it (${listed}); one removed here: its notes too (${removed}); RED (the notes kept): ${noted}`, { listed, removed, noted });
  ok(r === '8 ' && h === '8 the one past the bound, the one past the bound\'s record, the one that stands, the one that stands\'s record', `RED (by age alone): all are gone, and no fetch brings the first one back; (a landing that was cut not read): ${h.slice(2)}`, { r, h });
}

console.log('— ⑦ the words: one sentence a case, the hub\'s and the page\'s the same, in three languages');
{
  const { copyStandsBlock } = require(path.join(REPO, 'src/message-manager.js')), page = read('src/lib/chat-renderers.js');
  const texts = [[true, false], [false, false], [true, true], [false, true]].map(([large, part]) => copyStandsBlock({ large, part, host: '{machine}' }).text);
  const dicts = await Promise.all(['zh', 'ja'].map((l) => import(pathToFileURL(path.join(CHECKOUT, 'src/lib', `i18n-${l}.js`)).href).then((x) => x.default)));
  ok(new Set(texts).size === 4 && texts.every((t) => page.split(`t(${JSON.stringify(t)}, `).length === 2) && dicts.every((d) => texts.every((t) => typeof d[t] === 'string' && d[t].includes('{machine}'))), 'the four sentences', texts);
  ok(texts.filter((t) => /too large to fetch whole/.test(t)).length === 2 && texts.filter((t) => /has not reached this hub yet/.test(t)).length === 2 && !texts.some((t) => /again at|Trying/.test(t)), 'past the bound no try is promised; under it the new file is said to be on its way', texts);
}

report();
