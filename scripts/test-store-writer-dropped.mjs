#!/usr/bin/env node
// test-store-writer-dropped — r12547 F1 (主开发 r12585 / r12590 / r12594): A MADE JOB ALWAYS ENDS IN ITS STORE'S HEARING. FAST, in
// process, over the REAL store writer on a stand-in thread (scripts/fixtures/store-stand-writer.cjs):
//   A THE WRITER'S FOUR ROADS that ended a made job with nobody told — now each calls dropped() (src/store-writer.js): the store owed
//     again and onWritten(false, EDROPPED) once with its road and whether it was POSTED; nothing counted as failed. ITS WAITERS (r12608)
//     keep the base's end — the re-made landing: TRUE with the FILE holding the bytes; their own bound: «queued» WITH the road; a store
//     that keeps no copy hears false at the drop.
//     A1 a synchronous flush that made a job and found its lane held (not posted) · A2 a parked job at a flush's bound (not posted) ·
//     A3 a whole write's thread lost — before its rename, and AFTER it (maybe landed: the re-made twin gives ONE result) · A5 a store
//     that keeps NO COPY (noCopy) is said «not kept», never owed again · A6 a flush asked during the exit names what it leaves ·
//     A7 THE ONE PLACE STAYS THE ONE: every statement of the writer where a made job leaves its lane is a row here with the end it
//     meets — a fifth road is red BY NAME. Each road's RED: the writer with that road's call taken away (no hearing; the next ask of a
//     producer that cleared its own mark answers null; the waiter hears TRUE over a file that holds nothing — the hunt's bug).
//   C THE CENSUS (r12608 (1)): every producer handed to the store writer in src/ and server.js, read by an acorn walk — one that sets or
//     clears a mark its next answer reads is KIND ONE and its hook must read EDROPPED or owe that mark again on a false answer; RED: a
//     planted hook with no road. The hooks' legs: test-store-writer-dropped-hooks and -doors (the shared world: scripts/lib/store-dropped-world.mjs).
// Run: node scripts/test-store-writer-dropped.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, MUT, SWm, STAND, T, sleep, waitFor, onDisk, writers, writerOf, inflight, kindOne, heldLane, asShared, srcOf, droppedSaid, cutLine, close } = world('store-dropped');
const { ok, report } = checker();
const PART = { at: Date.now() };
const partSaid = (name) => { const now = Date.now(); console.log(`    · ${name} took ${now - PART.at} ms`); PART.at = now; };

const SW_SRC = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
const redCopy = (tag, from, to) => MUT.load('src/store-writer.js', anchored(SW_SRC, from, to, tag), tag);

// ── A1 · a synchronous flush made the job and its lane was held by another store's write: NOT POSTED ──────────────────────────────
console.log('A1 a flush that made a job and found its lane held (not posted)');
const sceneHeld = async (SWmod, tag, { noCopy = false } = {}) => {
  const { W, S, dir, said } = writerOf(SWmod, tag);
  const X = path.join(dir, 'x.json'), Y = path.join(dir, 'y.json');
  S.holdUntil('x.json'); W.dirty(X, { name: 'x.write', makeDir: true, produce: () => '{"x":1}\n' }); W.durable(X).catch(() => { });
  await waitFor(() => inflight(W, X), 5000, 'the other store\'s write held on the lane');
  const y = kindOne(W, Y, 'y.write', { noCopy }); y.change('{"y":1}\n');
  let early = 'unanswered'; const earlyP = W.durable(Y, { timeoutMs: 5000, answer: (v) => { early = v; } });
  const r = W.flushSync([Y], { budgetMs: 80 });
  const at = { heard: y.heard.slice(), early, pending: W.pending(Y), left: (r.left || []).some((x) => x.file === Y), onDisk: onDisk(Y), why: W.whyNotDurable(Y) };
  // r12608 (3): a caller whose OWN bound passes while the lane is still held reads «queued» WITH the road
  let bound = 'unanswered'; W.durable(Y, { timeoutMs: 60, answer: (v) => { bound = v; } });
  await sleep(150);
  at.bound = bound; at.boundWhy = W.whyNotDurable(Y);
  S.unhold('x.json');
  let later = null;
  if (noCopy) { await W.durable(X, { timeoutMs: 3000 }); await sleep(60); later = W.whyNotDurable(Y); }   // nothing writes that version again: no waiter is asked of it (kept-seed's state has none)
  else later = await W.durable(Y, { timeoutMs: 3000 });
  const earlyEnd = await earlyP;   // the waiter asked BEFORE the drop: its end
  await sleep(20);
  const after = { later, earlyEnd, onDisk: onDisk(Y), makes: y.makes, heard: y.heard.slice(), said: said.filter((l) => /y\.write: .*(?:not posted|not known landed|not kept)/.test(l)) };
  return { at, after };
};
{ const r = await sceneHeld(SWm, 'a1');
  ok(r.at.heard.length === 1 && r.at.heard[0].ok === false && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].road === 'its lane was held' && r.at.heard[0].posted === false && r.at.early === 'unanswered' && r.at.pending === true && r.at.left === true && r.at.onDisk === null && !!r.at.why && r.at.why.why === 'queued' && r.at.why.dropped === 'its lane was held',
    'A1 the store HEARS the drop at once — onWritten(false, EDROPPED) once, «its lane was held», not posted; it stays owed; its waiter is NOT answered at the drop (主开发 r12608: it keeps the end the base gave it)', r.at);
  ok(r.at.bound === false && !!r.at.boundWhy && r.at.boundWhy.why === 'queued' && r.at.boundWhy.dropped === 'its lane was held',
    'A1 a caller whose own bound passes while the lane is still held hears false and reads «queued» WITH the road (r12608 (3))', { bound: r.at.bound, why: r.at.boundWhy });
  ok(r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === '{"y":1}\n' && r.after.makes === 2 && r.after.said.length === 1 && /a write it made was not posted \(its lane was held\) — kept in memory, written again by itself/.test(r.after.said[0]) && !/\//.test(r.after.said[0].replace('y.write', '')),
    'A1 …once the lane frees, the store makes its bytes AGAIN (its hook owed them) and they land: the waiter hears TRUE and the FILE holds the bytes; ONE journal line by its code name, no path', r.after); }
{ const RED = redCopy('a1-red', "dropped(s, since, 'its lane was held');", 's.dirty = true; s.dirtySince = since;');
  const r = await sceneHeld(RED, 'a1r');
  ok(r.at.heard.length === 0 && r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === null,
    'A1 RED — the base road (dirty only, nobody told): the store never hears; its producer, its mark cleared at the making, answers null at the next ask; the waiter hears TRUE over a FILE that holds nothing (the old fault)', { at: r.at, after: r.after }); }

// ── A2 · a job PARKED for a busy lane, dropped at a flush's bound: NOT POSTED ──────────────────────────────────────────────────────
console.log('A2 a parked job at a flush\'s bound (not posted)');
const sceneParked = async (SWmod, tag) => {
  const { W, S, dir } = writerOf(SWmod, tag);
  const X = path.join(dir, 'x.ndjson'), Y = path.join(dir, 'y.ndjson');
  // X: an append held in flight on the APPEND lane; Y: a new store (its lane guessed whole) whose bytes are an append — picked by the
  // whole lane, its job is PARKED for the busy append lane
  S.holdUntil('x.ndjson'); W.dirty(X, { name: 'x.append', makeDir: true, produce: () => ({ append: 'x\n' }) }); W.durable(X).catch(() => { });
  await waitFor(() => inflight(W, X), 5000, 'the append lane held');
  const y = kindOne(W, Y, 'y.append', { append: true }); y.change('y1\n');
  W.durable(Y, { timeoutMs: 5000 }).catch(() => { });
  await waitFor(() => y.makes === 1, 5000, 'the append made (and parked behind the held lane)');
  const parked = W.pending(Y) && onDisk(Y) === null;   // made once, owed, nothing on disk: its job waits on the held append lane
  let early = 'unanswered'; const earlyP = W.durable(Y, { timeoutMs: 5000, answer: (v) => { early = v; } });
  W.flushSync(null, { budgetMs: 80 });
  const at = { parked, heard: y.heard.slice(), early, pending: W.pending(Y), onDisk: onDisk(Y) };
  S.unhold('x.ndjson');
  const later = await W.durable(Y, { timeoutMs: 3000 });
  const earlyEnd = await earlyP;
  await sleep(20);
  return { at, after: { later, earlyEnd, onDisk: onDisk(Y), makes: y.makes } };
};
{ const r = await sceneParked(SWm, 'a2');
  ok(r.at.heard.length === 1 && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].road === 'the bound was spent while it waited' && r.at.heard[0].posted === false && r.at.early === 'unanswered' && r.at.pending === true && r.at.parked === true,
    'A2 a PARKED job dropped at the flush\'s bound — the store hears EDROPPED once (not posted), owed again; its waiter not answered at the drop', r.at);
  ok(r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === 'y1\n' && r.after.makes === 2, 'A2 …made again and appended ONCE when the lane frees: the waiter hears TRUE and the FILE holds the line', r.after); }
{ const RED = redCopy('a2-red', "dropped(j.s, j.since, 'the bound was spent while it waited');", 'j.s.dirty = true; j.s.dirtySince = j.since;');
  const r = await sceneParked(RED, 'a2r');
  ok(r.at.heard.length === 0 && r.after.earlyEnd === true && r.after.later === true && r.after.onDisk === null, 'A2 RED — the base road: never told; the line is never appended and the waiter hears TRUE over a FILE that holds nothing', { at: r.at, after: r.after }); }

// ── A3 · a WHOLE write's thread lost — before its rename, and after it (MAYBE LANDED): POSTED ───────────────────────────────────────
console.log('A3 a whole write lost with its thread (posted — not known landed)');
const sceneLost = async (SWmod, tag, after) => {
  const { W, S, dir } = writerOf(SWmod, tag);
  const Y = path.join(dir, 'y.json');
  if (after) S.dieAfter('y.json'); else S.die('y.json');
  const y = kindOne(W, Y, 'y.write'); y.change('{"y":1}\n');
  let first = 'unanswered'; const firstP = W.durable(Y, { timeoutMs: 5000, answer: (v) => { first = v; } });
  await waitFor(() => y.heard.length >= 1 || (first !== 'unanswered'), 5000, 'the thread lost');
  const at = { heard: y.heard.slice(), first };
  const later = await W.durable(Y, { timeoutMs: 3000 });
  const firstEnd = await firstP;
  await sleep(20);
  return { at, after: { later, firstEnd, onDisk: onDisk(Y), makes: y.makes, heard: y.heard.slice() } };
};
{ const r = await sceneLost(SWm, 'a3', false);
  ok(!!r.at.heard[0] && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].road === 'its thread was lost' && r.at.heard[0].posted === true && /not known landed/.test(r.at.heard[0].words || '') && r.at.first === 'unanswered',
    'A3 its thread lost BEFORE the rename — the store hears EDROPPED, POSTED («not known landed»); its waiter not answered at the loss', r.at);
  ok(r.after.firstEnd === true && r.after.later === true && r.after.onDisk === '{"y":1}\n' && r.after.makes === 2, 'A3 …the restarted thread writes the bytes made again: the waiter hears TRUE and the FILE holds them', r.after); }
{ const r = await sceneLost(SWm, 'a3b', true);
  ok(!!r.at.heard[0] && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].posted === true && r.after.firstEnd === true && r.after.later === true && r.after.onDisk === '{"y":1}\n' && r.after.makes === 2,
    'A3 its thread lost AFTER the rename (MAYBE LANDED) — told «not known landed»; the twin made again lands over it: ONE result on disk', { at: r.at, after: r.after }); }
{ const RED = redCopy('a3-red', "dropped(s, f.since, 'its thread was lost', { posted: true });", '{ if (!s.dirty) { s.dirty = true; s.dirtySince = f.since; } }');
  const r = await sceneLost(RED, 'a3r', false);
  ok(r.at.heard.length === 0 && r.after.firstEnd === true && r.after.later === true && r.after.onDisk === null, 'A3 RED — the base road: never told; the bytes are never written again and the waiter hears TRUE over a FILE that holds nothing', { at: r.at, after: r.after }); }

// ── A5 · a store that keeps NO COPY of what it hands: «not kept», never owed again ───────────────────────────────────────────────────
console.log('A5 a store that keeps no copy (noCopy)');
{ const r = await sceneHeld(SWm, 'a5', { noCopy: true });
  ok(r.at.heard.length === 1 && r.at.heard[0].code === 'EDROPPED' && r.at.heard[0].noCopy === true && /not kept: this store keeps no copy/.test(r.at.heard[0].words || '') && r.at.early === false && r.at.pending === false && !!r.at.why && r.at.why.why === 'not-kept',
    'A5 a noCopy store\'s dropped job is said NOT KEPT (its hearing and its notDurable), never «written again by itself»; it is not owed again and its waiter hears FALSE at the drop (nothing writes it again — r12608)', r.at);
  ok(r.at.bound === false && !!r.at.boundWhy && r.at.boundWhy.why === 'not-kept' && r.at.boundWhy.dropped === 'its lane was held', 'A5 …a waiter asked AFTER the drop hears false at once, «not kept» with the road — never «queued» for a version nothing writes', { bound: r.at.bound, why: r.at.boundWhy });
  ok(r.after.onDisk === null && r.after.makes === 1 && !!r.after.later && r.after.later.why === 'not-kept' && r.after.said.length === 1 && /not kept: this store keeps no copy of what it hands/.test(r.after.said[0]),
    'A5 …the lane freed, NOTHING is made again (one making), nothing on disk, still «not kept»; its journal line says so', r.after); }

// ── A6 · 8 (a): a flush asked during the exit NAMES what it leaves ──────────────────────────────────────────────────────────────────
console.log('A6 a flush asked during the exit names what it leaves');
const sceneExit = (SWmod, tag) => { const { W, dir } = writerOf(SWmod, tag); const Y = path.join(dir, 'y.json'), Z = path.join(dir, 'z.json');
  W.dirty(Y, { name: 'y.write', makeDir: true, produce: () => '{"y":1}\n' }); W.beginExit(); const r = W.flushSync([Y, Z]); return { deferred: !!r.deferred, left: (r.left || []).map((x) => ({ file: path.basename(x.file), deferred: !!x.deferred, why: x.why })) }; };
{ const r = sceneExit(SWm, 'a6');
  ok(r.deferred === true && r.left.length === 1 && r.left[0].file === 'y.json' && r.left[0].deferred === true && /the hub is stopping/.test(r.left[0].why), 'A6 the owed file is NAMED in left (deferred, its words), a clean one is not — a caller reading left only never reads «written» over nothing', r); }
{ const RED = redCopy('a6-red', "    if (exiting && !exited && names) { for (const f of names) if (pending(f)) {", "    if (exiting && !exited && names) return { written, left, ms: 0, budgetMs, deferred: true };\n    if (false) { for (const f of names) if (pending(f)) {");
  const r = sceneExit(RED, 'a6r');
  ok(r.deferred === true && r.left.length === 0, 'A6 RED — the base: an EMPTY left (the For-you flush read it as written, the ledger notice\'s flushed() said «on disk»)', r); }

// ── A7 · THE ONE PLACE STAYS THE ONE (r12585 (3)): every exit of a made job from a lane, by name ────────────────────────────────────
console.log('A7 every statement where a made job leaves a lane meets the landing, fail, dropped — or is named here');
// [a unique piece of its line, the end it meets]
const EXITS = [
  ["l.worker = null; l.S = null; l.inflight = null; l.posted = 0; l.heldBy = null;", 'sideline(): the job moves WHOLE to its sidelined thread — that thread\'s answer or end meets finish / fail / dropped'],
  ["if (m.ev === 'unlinked') { const f = side.inflight; side.inflight = null; sideOver(l, side);", 'a sidelined unlink answered: no made bytes'],
  ["if (m.ev !== 'written') return;\n    const f = side.inflight; side.inflight = null;", 'a sidelined thread\'s answer: finish / fail'],
  ["catch { side.inflight = null; say(`[store-write] ${storeWordOf(s)}: its sidelined thread could not take the unlink", 'an unlink a gone sidelined thread could not take: no made bytes (said)'],
  ["    side.inflight = null;\n    const s = stores.get(f.name), failed = Atomics.load(S, 2) === 2", 'a sidelined job settled through its cells at the exit: finish / fail'],
  ["catch { side.inflight = null; say(`[store-write] ${storeWordOf(s)}: at the exit its sidelined thread", 'an unlink at the exit a gone sidelined thread could not take: no made bytes (said)'],
  ["  function sideEnded(l, side) {\n    const f = side.inflight; side.inflight = null;", 'a sidelined thread that ended: fail (an append) / DROPPED «its sidelined thread was lost» (posted)'],
  ["  function requeueInflight(l) {\n    const f = l.inflight; l.inflight = null; l.feed = null;", 'a lane\'s thread lost: fail (an append) / DROPPED «its thread was lost» (posted) / a removal handed again'],
  ["catch (e) { l.inflight = null; l.posted--; settleRemoval(r,", 'a removal its thread could not take: the removal\'s own answer'],
  ["    l.inflight = null;\n    settleRemoval(r, Atomics.load(l.S, 2) === 2", 'a removal settled through its cells: the removal\'s own answer'],
  ["while (l.parked.length && folderHeld(l.parked[0].s)) { const j = l.parked.shift(); folderRefused(", 'a parked job of a refused folder: folderRefused (onWritten(false, EFOLDER))'],
  ["{ l.parked.shift(); post(l, j.s, j.p, j.since, j.cls); return; }", 'a parked job handed to its lane: post'],
  ["catch (e) { l.inflight = null; l.posted--; fail(s, since, e); }", 'a job its thread could not take: fail'],
  ["if (l.inflight && l.inflight.id === f.msg.id) { l.inflight = null; l.posted--; } fail(f.s, f.since, e);", 'a piece its thread could not take: fail'],
  ["if (m.ev === 'unlinked') { const f = l.inflight; l.inflight = null; if (f.removal)", 'an unlink answered: no made bytes (a removal: its own answer)'],
  ["if (m.ev !== 'written') return;\n    const f = l.inflight; l.inflight = null;", 'a thread\'s answer: finish / fail'],
  ["catch { l.inflight = null; l.posted--; stores.delete(s.file); schedule(); }", 'an unlink its thread could not take: no made bytes'],
  ["waitSaidOf(f0, now() - w0, waitedBy, true, asked);\n    const f = l.inflight; l.inflight = null;", 'a job settled through its cells (a synchronous flush): finish / fail'],
  ["return 'unposted';", 'a synchronous flush\'s made job, its lane held at the bound: DROPPED «its lane was held» (not posted)'],
  ["      l.parked.splice(l.parked.indexOf(j), 1);", 'a parked job in a synchronous flush: land() (post / DROPPED «its lane was held») / DROPPED «the bound was spent while it waited» (not posted)'],
];
const exitLines = (src) => src.split('\n').map((l, i) => ({ l, i })).filter(({ l }) => /\binflight = null\b|\.parked\.(?:splice|shift)\(|return 'unposted'/.test(l));
const exitFindings = (src) => {
  const found = exitLines(src), bad = [];
  const owners = found.map(({ l, i }) => EXITS.filter(([piece]) => { const at = src.indexOf(piece); if (at < 0) return false; const line0 = src.slice(0, at).split('\n').length - 1; const span = piece.split('\n').length; return i >= line0 && i < line0 + span; }));
  found.forEach(({ l, i }, k) => { if (owners[k].length !== 1) bad.push(`line ${i + 1} «${l.trim().slice(0, 90)}» — ${owners[k].length ? 'named twice' : 'A MADE JOB LEAVES ITS LANE HERE, NAMED BY NO ROW (the landing, fail, dropped?)'}`); });
  for (const [piece] of EXITS) { const n = src.split(piece).length - 1; if (n !== 1) bad.push(`row «${piece.trim().slice(0, 60)}» found ${n} times`); }
  return { n: found.length, bad };
};
{ const f = exitFindings(SW_SRC);
  ok(f.bad.length === 0 && f.n === EXITS.length, `A7 every one of the writer's ${f.n} exits of a job from a lane is a row with the end it meets (${EXITS.length} rows)`, f.bad.join(' · '));
  const planted = anchored(SW_SRC, '  function goMain(l, why) {', "  function goMain(l, why) {\n    if (l.inflight && l.inflight.name === '-never-') l.inflight = null;   // a fifth road, planted", 'a7-planted');
  const g = exitFindings(planted);
  ok(g.bad.some((b) => /NAMED BY NO ROW/.test(b)), 'A7 RED — a planted fifth exit (a job taken off its lane by a line no row names) is red BY NAME', g.bad.join(' · ')); }


partSaid('part A (the writer\'s roads)');
// ── C · THE CENSUS (主开发 r12585 (2), r12608 (1)): every call that hands a store writer a PRODUCER (a `produce` in its options) in src/
// and server.js, found by its own read (an acorn walk), never by a list of names. A producer that SETS OR CLEARS A MARK ITS NEXT ANSWER
// READS (a member or an outer name it both writes and reads — `this._dirty`, `q.ids`, `stampsDirty`) is KIND ONE: since r12608 a
// waiter's TRUE after a drop is honest only because such a store owes its bytes again, so its HOOK must have a road for the drop — it
// reads EDROPPED, or it writes that mark again on a road a false answer takes. Kind one with no such road: RED BY NAME. Every site is
// PRINTED with what the read found (its marks, its hook's road); a ROW below only adds a reason where the read cannot see (each row's
// claim carries a PIECE of the code that says it, checked once in its file); a row whose site is gone is red by name.
console.log('C the census: every producer handed to the store writer — kind one by its own read, its hook\'s road for the drop');
const acorn = require('acorn');
const parseJs = (src) => { for (const sourceType of ['script', 'module']) { try { return acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch { } } return null; };
const walkJs = (n, fn, anc = []) => { if (!n || typeof n.type !== 'string') return; fn(n, anc); anc.push(n); for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = n[k]; if (Array.isArray(v)) { for (const c of v) walkJs(c, fn, anc); } else if (v && typeof v.type === 'string') walkJs(v, fn, anc); } anc.pop(); };
const FN = new Set(['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration']);
const MUTATORS = new Set(['clear', 'delete', 'add', 'set', 'push', 'pop', 'shift', 'unshift', 'splice']);
const OKNAMES = ['ok', 'landed', 'written', 'success', 'good', 'fine'];
/** the census of ONE file's text → [{ rel, line, name, kind1, marks, road, why }] */
function censusOf(rel, src) {
  const ast = parseJs(src); if (!ast) return [{ rel, line: 0, name: '(the file does not parse)', kind1: false, marks: [], road: 'unread', why: 'unparsed' }];
  const text = (n) => src.slice(n.start, n.end);
  const chain = (n) => (n && (n.type === 'Identifier' || n.type === 'ThisExpression' || (n.type === 'MemberExpression' && !n.computed && chain(n.object))) ? true : false);
  const fnsByName = new Map();   // a name → the function nodes it names in this file (declarations, const x = () =>, methods, object properties)
  const addFn = (k, f) => { if (!k || !f || !FN.has(f.type)) return; if (!fnsByName.has(k)) fnsByName.set(k, []); fnsByName.get(k).push(f); };
  walkJs(ast, (n) => {
    if (n.type === 'FunctionDeclaration' && n.id) addFn(n.id.name, n);
    else if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') addFn(n.id.name, n.init);
    else if (n.type === 'MethodDefinition' && n.key && !n.computed) addFn(n.key.name || n.key.value, n.value);
    else if (n.type === 'Property' && n.key && !n.computed && n.value && FN.has(n.value.type)) addFn(n.key.name || n.key.value, n.value);
  });
  const resolve = (v) => { if (!v) return null; if (FN.has(v.type)) return v; if (v.type === 'Identifier') return (fnsByName.get(v.name) || [])[0] || null; if (v.type === 'MemberExpression' && !v.computed && v.property) return (fnsByName.get(v.property.name) || [])[0] || null; return null; };
  const calledIn = (f) => { const out = []; walkJs(f.body, (n) => { if (n.type === 'CallExpression') { const g = n.callee.type === 'Identifier' ? resolve(n.callee) : n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.object.type === 'ThisExpression' ? resolve(n.callee) : null; if (g && g !== f) out.push(g); } }); return out; };
  // a WRAPPER (its whole body one call: `() => this._archiveProduce(file)`) is read through to that call's function
  const through = (f) => { if (!f) return f; const b = f.body, one = b.type === 'BlockStatement' ? (b.body.length === 1 ? (b.body[0].type === 'ReturnStatement' ? b.body[0].argument : b.body[0].type === 'ExpressionStatement' ? b.body[0].expression : null) : null) : b; if (one && one.type === 'CallExpression') { const g = one.callee.type === 'Identifier' || (one.callee.type === 'MemberExpression' && !one.callee.computed) ? resolve(one.callee) : null; if (g && g !== f) return g; } return f; };
  const localsOf = (f) => { const s = new Set(); const pat = (p) => { if (!p) return; if (p.type === 'Identifier') s.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((x) => pat(x.value || x.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(pat); else if (p.type === 'AssignmentPattern') pat(p.left); else if (p.type === 'RestElement') pat(p.argument); };
    walkJs(f, (n) => { if (FN.has(n.type)) n.params.forEach(pat); if (n.type === 'VariableDeclarator') pat(n.id); }); return s; };
  /** the writes of a function: [{ key, node, target }] (a local name never; a member or an outer name) */
  const writesOf = (f, locals) => { const out = []; walkJs(f.body, (n, anc) => {
    const keyOf = (x) => { if (!x) return null; if (x.type === 'Identifier') return locals.has(x.name) ? null : x.name; if (x.type === 'MemberExpression') { const o = x.computed ? x.object : x; return chain(o) ? text(o) : null; } return null; };
    if (n.type === 'AssignmentExpression') { const k = keyOf(n.left); if (k) out.push({ key: k, node: n, target: n.left, anc: anc.slice() }); }
    else if (n.type === 'UpdateExpression') { const k = keyOf(n.argument); if (k) out.push({ key: k, node: n, target: n.argument, anc: anc.slice() }); }
    else if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && MUTATORS.has(n.callee.property.name)) { const o = n.callee.object; const k = o.type === 'Identifier' ? (locals.has(o.name) ? null : o.name) : chain(o) ? text(o) : null; if (k) out.push({ key: k, node: n, target: o, anc: anc.slice() }); }
  }); return out; };
  const readsOf = (f, targets) => { const out = new Set(); walkJs(f.body, (n, anc) => { const up = anc[anc.length - 1];
    if (n.type === 'Identifier' && up && ((up.type === 'MemberExpression' && !up.computed && up.property === n) || (up.type === 'Property' && up.key === n && !up.computed))) return;   // a property's name is no read of an outer name
    if ((n.type === 'Identifier' || (n.type === 'MemberExpression' && !n.computed)) && chain(n) && !targets.has(n)) out.add(text(n)); }); return out; };
  /** a hook's ROAD for the drop → 'EDROPPED' | 'owes <key>' | null */
  const roadOf = (hook, marks) => {
    if (!hook) return null;
    const fns = [hook, ...calledIn(hook)];
    let edropped = false; for (const f of fns) walkJs(f.body, (n) => { if (n.type === 'Literal' && n.value === 'EDROPPED') edropped = true; });
    if (edropped) return 'EDROPPED';
    for (const f of fns) {
      const okName = (f.params.find((p) => p.type === 'Identifier' && OKNAMES.includes(p.name)) || f.params[0] || {}).name || null;
      const isOk = (x) => !!x && x.type === 'Identifier' && x.name === okName, isNotOk = (x) => !!x && x.type === 'UnaryExpression' && x.operator === '!' && isOk(x.argument);
      const endsInReturn = (s) => !!s && (s.type === 'ReturnStatement' || (s.type === 'BlockStatement' && s.body.length && s.body[s.body.length - 1].type === 'ReturnStatement'));
      for (const w of writesOf(f, new Set()).filter((x) => marks.includes(x.key))) {
        const chainUp = [...w.anc, w.node];
        let okOnly = false;
        for (let i = 0; i < chainUp.length - 1; i++) { const a = chainUp[i], c = chainUp[i + 1]; if (a.type === 'IfStatement' && ((isOk(a.test) && c === a.consequent) || (isNotOk(a.test) && c === a.alternate))) okOnly = true; }
        const body = f.body.type === 'BlockStatement' ? f.body.body : [], top = chainUp.find((x) => body.includes(x)), at = top ? body.indexOf(top) : -1;
        for (let j = 0; j < at; j++) { const s = body[j]; if (s.type === 'IfStatement' && isNotOk(s.test) && endsInReturn(s.consequent)) okOnly = true; }
        if (!okOnly) return 'owes ' + w.key;
      }
    }
    return null;
  };
  /** a producer FACTORY (`produce: jsonOf(() => ad)`, `memoBytes(file)`): the function it RETURNS is the producer */
  const madeBy = (v) => { if (!v || v.type !== 'CallExpression') return null; const F = resolve(v.callee); if (!F) return null; if (FN.has(F.body.type)) return F.body;
    let got = null; walkJs(F.body, (n) => { if (!got && n.type === 'ReturnStatement' && n.argument && FN.has(n.argument.type)) got = n.argument; }); return got; };
  /** a hook handed through a SPREAD of a call (`...firstWrite(file, indexWritten)`): that call's function argument */
  const spreadHook = (a) => { for (const x of a.properties) if (x.type === 'SpreadElement' && x.argument.type === 'CallExpression') for (const g of x.argument.arguments) { const f = resolve(g); if (f) return f; } return null; };
  const sites = [];
  walkJs(ast, (n) => {
    if (n.type !== 'CallExpression') return;
    for (const a of n.arguments) {
      if (!a || a.type !== 'ObjectExpression') continue;
      const prop = (k) => a.properties.find((x) => x.type === 'Property' && !x.computed && x.key && (x.key.name === k || x.key.value === k));
      const pr = prop('produce'); if (!pr) continue;
      const nm = prop('name'); const name = nm ? (nm.value.type === 'Literal' ? String(nm.value.value) : text(nm.value)) : '(no name)';
      const line = src.slice(0, n.start).split('\n').length;
      const pf0 = pr.shorthand ? resolve(pr.key) : (resolve(pr.value) || madeBy(pr.value)), pf = through(pf0);
      const ow = prop('onWritten'), hook = ow ? (ow.shorthand ? resolve(ow.key) : resolve(ow.value)) : spreadHook(a);
      const noCopy = !!prop('noCopy');
      if (!pf) { sites.push({ rel, line, name, kind1: null, marks: [], road: hook ? (roadOf(hook, []) || 'none') : 'no hook', why: 'its producer is not read here (' + text(pr.value).slice(0, 60) + ')', noCopy }); continue; }
      const locals = localsOf(pf), ws = writesOf(pf, locals), reads = readsOf(pf, new Set(ws.map((w) => w.target)));
      const marks = [...new Set(ws.map((w) => w.key))].filter((k) => [...reads].some((r) => r === k || r.startsWith(k + '.')));
      const kind1 = marks.length > 0;
      sites.push({ rel, line, name, kind1, marks, road: kind1 ? roadOf(hook, marks) : null, why: null, noCopy, hook: !!hook });
    }
  });
  return sites;
}
const listJs = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('.')) continue; const f = path.join(dir, e.name); if (e.isDirectory()) listJs(f, out); else if (/\.(c?js)$/.test(e.name)) out.push(f); } return out; };
const CENSUS_FILES = [...listJs(path.join(REPO, 'src')), path.join(REPO, 'server.js')].filter((f) => fs.existsSync(f));
const SITES = CENSUS_FILES.flatMap((f) => { const src = fs.readFileSync(f, 'utf8'); return src.includes('produce') ? censusOf(path.relative(REPO, f), src) : []; });
// THE ROWS: a reason where the read cannot see — keyed «file · store name»; `piece` = the code that says it (found ONCE in that file)
const ROWS = {
  'src/server/sent-record.js · STORE_NAME': { why: 'its two «marks» are a MEMO of an encoding (filled at the making, emptied at a change): the bytes are the whole record from memory at every ask — a drop makes them again whole', piece: '(fromEnc === null ? (fromEnc = JSON.stringify(Object.fromEntries(fromIds))) : fromEnc)' },
  'src/turn-carry.js · turn-carry-outstanding.write': { why: 'its «mark» is a suite\'s PLANTED fault, cleared only by a making that THROWS (a failure, never a made job): a made job\'s bytes are the whole table from memory', piece: "produce: () => { if (planted) { planted = false; throw new Error('planted at the file write'); } return JSON.stringify(rows); }" },
  'src/usage-history.js · usage-cursors.write': { why: 'what it owes (_cursorsOwed) is cleared only at a LANDING; _cursorsWriting / _cursorsWritingGen are noted again at each making — a drop\'s next ask answers the owed cursors again (store-hold\'s form)', piece: 'produce: () => { const t = this._cursorsOwed; this._cursorsWriting = t; this._cursorsWritingGen = this._markCommittedGen;' },
  'src/hosts.js · remote-jsonl-meta.write': { why: 'its producer is the cell `() => held` of _landCacheBytes: it answers the fetched bytes while durable() waits, emptied only once that wait answered — a drop leaves the waiter waiting (r12608), so the re-make answers the same bytes', piece: 'hand(W, () => held);' },
  'src/store-hold.js · name': { why: '主开发 r12596 (1): AT THE NEXT ASK AFTER A DROP its producer answers the bytes of the store\'s value NOW (the dropped one, or a newer change); producedValue / producedSeq are noted again at that making, so the value told at the landing is the one whose bytes landed — leg B3', piece: 'produce: () => { const v = value; const bytes = bytesOf(v); producedValue = v; producedSeq++; return bytes; }' },
};
const keyOfSite = (s) => `${s.rel} · ${s.name}`;
const bad = [];
for (const s of SITES) {
  const row = ROWS[keyOfSite(s)];
  const word = s.kind1 === null ? `NOT READ (${s.why})` : s.kind1 ? `KIND ONE — marks ${s.marks.join(', ')} — its hook's road: ${s.road || 'NONE'}` : 'whole (no mark its next answer reads)';
  console.log(`    ${s.rel}:${s.line} ${s.name}${s.noCopy ? ' (noCopy)' : ''} — ${word}${row ? ` · row: ${row.why}` : ''}`);
  if (s.kind1 && !s.road && !row) bad.push(`${s.rel}:${s.line} ${s.name}: KIND ONE (its producer sets and reads ${s.marks.join(', ')}) and its hook has NO ROAD for the drop (no EDROPPED, no owe-again of its mark on a false answer)`);
  if (s.kind1 === null && !row) bad.push(`${s.rel}:${s.line} ${s.name}: its producer is NOT READ by the census (${s.why}) — a row names where it lives`);
}
for (const k of Object.keys(ROWS)) { const s = SITES.find((x) => keyOfSite(x) === k); if (!s) { bad.push(`row «${k}»: its site is gone`); continue; }
  const r = ROWS[k]; const src = fs.readFileSync(path.join(REPO, s.rel), 'utf8'); if (!r.piece || src.split(r.piece).length !== 2) bad.push(`row «${k}»: its piece «${String(r.piece).slice(0, 60)}» is not in ${s.rel} once — the row's reason is no longer the code's`); }
const k1 = SITES.filter((s) => s.kind1);
ok(SITES.length >= 80 && bad.length === 0, `C every one of the ${SITES.length} producers handed to the store writer read: ${k1.length} KIND ONE, each with its hook's road for the drop (${k1.filter((s) => s.road === 'EDROPPED').length} read EDROPPED, ${k1.filter((s) => s.road && s.road !== 'EDROPPED').length} owe their mark again); none unread without a row`, bad);
{ // RED: the status map with its hook's two owe-again lines taken away — a KIND ONE store whose hook has no road: red BY NAME
  const SS = srcOf('src/session-status.js');
  const planted = anchored(SS, "        this._dirty = true;\n        if (e && e.code === 'EDROPPED') return;", "        void 0;", 'c-planted');
  const got = censusOf('src/session-status.js', planted).filter((s) => s.name === 'session-status.write');
  ok(got.length === 1 && got[0].kind1 === true && got[0].road === null, 'C RED — the status map\'s hook with no road for the drop (its owe-again and its EDROPPED line taken away): KIND ONE with NO ROAD, red by name', got);
  const real = censusOf('src/session-status.js', SS).filter((s) => s.name === 'session-status.write');
  ok(real.length === 1 && real[0].kind1 === true && real[0].marks.includes('this._dirty') && real[0].road === 'EDROPPED', 'C …and the real one read: KIND ONE (this._dirty), its road EDROPPED', real);
}

partSaid('part C (the census)');

close(ok, { minCopies: 4 });
report();
