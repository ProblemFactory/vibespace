#!/usr/bin/env node
// test-kept-record-acts — r12547 F5 (主开发 r12639): TWO ACTS ON ONE KEPT RECORD BOTH END IN THE FILE, IN EVERY ORDER. FAST, in process: the
// REAL boot-restore (src/server/boot-restore.js) over a scratch data folder, the REAL store writer on a stand-in thread
// (scripts/fixtures/store-stand-writer.cjs) whose write of the kept file is HELD or REFUSED by a fact the leg places — never a clock.
//   ① the start mark after a vendor's error (markAfterErrorStart, r7701 (2)) and the move's follow (followHolder, B-4373 1a) at once on one
//     record, BOTH ORDERS: the FILE holds the mark AND the account, memory equals the file, each caller hears its own landing.
//     RED: an act that hands a WHOLE COPY of the record as it stood (the base's road) — one of the two is gone from the file.
//   ② (a) THE START's PATH: the move's write refused by the storage, the mark asked after it — the mark hears false at its OWN write's
//     failure (one, never a chain of bounds) and nothing would start; its change stays owed and lands with the move's once the storage
//     answers (the base's owed copy did the same).
//   ③ (c) THE HUB's STOP: the mark and the move owed (their lane held by another store's write), then the exit's flush — the FILE holds
//     both (every change was the writer's the turn its act ran). RED: the whole copy — one gone.
//   ④ (d) A CONSUME while the mark's bytes fly: the record leaves memory and its file; the landing that follows makes NO entry again and
//     the file is removed once it lands (the writer's forget).
//   ⑤ WITHDRAW: an end road's record (an exit after the vendor's error, again) that did not land keeps nothing — ITS change leaves the
//     owed list, the move's stays: the FILE holds the move once the storage answers. RED: the base's forget of the file whole.
//   ⑦ (主开发 r12659 (1), (4)) A DROP BETWEEN TWO ACTS: the mark's bytes made and DROPPED by a flush (F1's road, not posted), the move asked
//     after — the next make lays both, the FILE holds both; the drop says no «not written yet» (the writer's own line says it).
//   ⑧ (r12659 (2)) THE LAW BESIDE THE QUEUE — every apply pure and THE SAME LAID TWICE: the carried count, the take-back and the mark (the
//     module's own builders, laid twice = once); and a take-back on a record a PRIOR life wrote (memory-first: its start already holds it) —
//     the FILE equals ONE laying.
//   ⑨ (r12659 (3)) a take-back said while the mark's bytes fly: the mark's landing LAYS its change over memory and the still-owed take-back
//     again — memory never shows the mark; both land, memory equals the file without it.
//   ⑥ THE CENSUS (r12639): one writer of a kept record — `kept-copy.write` handed in keepCopy only; no other write of a `.json.stopped`
//     file in src/ or server.js; every keepCopy call hands a CHANGE ({ apply } / { whole }), never a copy. RED: a planted copy.
// Run: node scripts/test-kept-record-acts.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
const { require, REPO, MUT, SWm, sleep, waitFor, onDisk, writerOf, inflight, heldLane, asShared, srcOf, droppedSaid, close } = world('kept-record-acts');
const { ok, report } = checker();
const BR_REL = 'src/server/boot-restore.js', BR_SRC = srcOf(BR_REL);
const BR = require(path.join(REPO, BR_REL));
// the product's own lines hushed while an act runs — ONE depth for every act at once (two acts overlap: a save-and-restore each would put
// the hush back for good when they end out of order, and every later line of the suite would go unseen)
const REAL_CONSOLE = { log: console.log, warn: console.warn }; let hush = 0;
const quietly = async (fn) => { if (hush++ === 0) { console.log = () => { }; console.warn = () => { }; } try { return await fn(); } finally { if (--hush === 0) { console.log = REAL_CONSOLE.log; console.warn = REAL_CONSOLE.warn; } } };
const PART = { at: Date.now() };
const partSaid = (name) => { const now = Date.now(); console.log(`    · ${name} took ${now - PART.at} ms`); PART.at = now; };
const CID = 'a1b2c3d4-0000-4000-8000-0000000000f5', KEY = `antigravity:${CID}`, ACCT = 'acct-moved-to';
const ERR = { error: 'NOT_FOUND (code 404): Requested entity was not found.', code: 3, at: 1 };
const RAN = { type: 'result', subtype: 'success', is_error: false };
let seq = 0;
/** the REAL boot-restore over a scratch data folder (as test-agy-exit-after-error's hub) */
const hub = (BRm, d) => {
  const META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), SOCK = path.join(d, 'sockets');
  for (const x of [META, BUF, SOCK]) fs.mkdirSync(x, { recursive: true });
  const br = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { }, broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
  return { br, META };
};
const sessionOf = () => ({ backend: 'antigravity', backendSessionId: CID, mode: 'chat', cwd: '/w/proj', host: null, name: 'f5', sockName: `cw-${++seq}-1793600000000` });
const fileRec = (f) => { try { return JSON.parse(onDisk(f)); } catch { return null; } };
/** a hub over this scene's writer, with ONE kept record (an exit after the vendor's error) LANDED */
const sceneOf = async (BRm, tag) => {
  const ctx = writerOf(SWm, tag), h = hub(BRm, path.join(ctx.dir, 'hub')), s = sessionOf();
  const file = path.join(h.META, s.sockName + '.json.stopped');
  const kept = await quietly(() => h.br.keepExitedAfterError(s.sockName, s, 'sess-f5', ERR));
  return { ...ctx, h, s, file, base: path.basename(file), first: !!kept && !!fileRec(file) };
};
const facts = async (c) => { const f = fileRec(c.file), r = await c.h.br.keptRecordOf(KEY); const m = r ? r.meta : null;
  return { marked: !!(f && f.afterError && f.afterError.startedAt), account: (f && f.accountId) || null, memEq: !!f && JSON.stringify(m) === JSON.stringify(f), mem: !!m, file: !!f }; };
const MARK = (c) => quietly(() => c.h.br.markAfterErrorStart(KEY, true));
const MOVE = (c) => quietly(() => c.h.br.followHolder(KEY, ACCT));

// ① THE MARK AND THE MOVE AT ONCE — both orders
console.log('① the start mark and the move\'s follow at once on one kept record, both orders');
const sceneBoth = (BRm, tag, markFirst) => { let c; return (async () => { c = await sceneOf(BRm, tag); return asShared(c.W, async () => {
  c.S.holdUntil(c.base);
  const pA = markFirst ? MARK(c) : MOVE(c);
  await waitFor(() => inflight(c.W, c.file) && c.S.applied(c.base).includes('hold'), 5000, 'the first act\'s write held on the stand-in');
  const pB = markFirst ? MOVE(c) : MARK(c);
  await sleep(40);
  c.S.unhold(c.base);
  const [rA, rB] = await Promise.all([pA, pB]);
  await sleep(30);
  return { first: c.first, rA, rB, ...(await facts(c)) };
}); })(); };
for (const markFirst of [true, false]) {
  const r = await sceneBoth(BR, markFirst ? 'one-mf' : 'one-vf', markFirst);
  ok(r.first === true && r.rA === true && r.rB === true && r.marked === true && r.account === ACCT && r.memEq === true,
    `① ${markFirst ? 'the MARK first (held), the move after it' : 'the MOVE first (held), the mark after it'}: the FILE holds the mark AND the account, memory equals the file, each caller heard its own landing`, r);
}
const WHOLE = MUT.load(BR_REL, anchored(anchored(BR_SRC, 'keepCopy(file, { apply: (m) => afterErrorMarked(m, on, at), memoryFirst: !on }', 'keepCopy(file, { whole: marked, memoryFirst: !on }', 'f5-red-mark'),
  'keepCopy(file, { apply: (m) => ({ ...m, accountId: acct }) }', 'keepCopy(file, { whole: next }', 'f5-red-move'), 'f5-red-whole');
for (const markFirst of [true, false]) {
  const r = await sceneBoth(WHOLE, markFirst ? 'one-mf-red' : 'one-vf-red', markFirst);
  ok(r.rA === true && r.rB === true && (markFirst ? (r.marked === false && r.account === ACCT) : (r.marked === true && r.account === null)),
    `① RED (each act hands a WHOLE COPY of the record as it stood — the base's road), ${markFirst ? 'mark first' : 'move first'}: both callers heard «landed», and ${markFirst ? 'the MARK is gone from the file (a second billed start after a hub that was down)' : 'the MOVE is gone from the file'}`, r);
}

// ② (a) THE START's PATH: an act before it that did NOT land
partSaid('the part before');
console.log('② (a) the start\'s path: the move\'s write refused, the mark asked after it');
{ const c = await sceneOf(BR, 'two');
  const r = await asShared(c.W, async () => {
    c.S.failOn(c.base, true);
    const rMove = await MOVE(c);
    const t0 = Date.now(), rMark = await MARK(c), markMs = Date.now() - t0;
    const at = await facts(c);
    c.S.failOn(c.base, false);
    await c.W.durable(c.file, { timeoutMs: 5000 });
    await sleep(30);
    return { rMove, rMark, markMs, bound: c.W.durableMs, at, after: await facts(c) };
  });
  ok(r.rMove === false && r.rMark === false && r.markMs < r.bound && r.at.marked === false && r.at.account === null,
    `② (a) the move did NOT land (the storage refused it) and the mark was asked after it: the mark heard FALSE at its own write's failure (${r.markMs} ms, within ONE bound of ${r.bound} ms — never a chain of bounds); nothing would start (no mark on disk)`, r);
  ok(r.after.marked === true && r.after.account === ACCT && r.after.memEq === true,
    '② …both changes stayed owed (the record as memory holds it, with every owed change laid over it) and landed together once the storage answered — the base\'s owed copy did the same; memory equals the file', r.after); }

// ③ (c) THE HUB's STOP
partSaid('the part before');
console.log('③ (c) the hub\'s stop: the mark and the move owed, then the exit\'s flush');
const sceneStop = async (BRm, tag) => { const c = await sceneOf(BRm, tag); return asShared(c.W, async () => {
  const L = await heldLane(c);   // another store's write holds the whole-write lane: the kept file's job is not made yet
  const pMark = MARK(c), pMove = MOVE(c);
  await waitFor(() => c.W.pending(c.file), 3000, 'the kept file owed');
  await sleep(40);
  const owed = c.W.pending(c.file);
  c.S.unhold('held-x.json');
  c.W.beginExit(); c.W.exitFlush();
  await Promise.all([pMark, pMove].map((p) => p.catch(() => null)));
  const f = fileRec(c.file);
  return { owed, marked: !!(f && f.afterError && f.afterError.startedAt), account: (f && f.accountId) || null };
}); };
{ const r = await sceneStop(BR, 'three');
  ok(r.owed === true && r.marked === true && r.account === ACCT, '③ (c) the mark and the move OWED (their lane held) when the hub stops: the exit\'s flush makes the ONE producer — the FILE holds both (no act waited outside the writer)', r);
  const q = await sceneStop(WHOLE, 'three-red');
  ok(q.owed === true && (q.marked === false || q.account === null), '③ RED (whole copies): at the stop the file holds only ONE of the two', q); }

// ④ (d) A CONSUME WHILE THE MARK's BYTES FLY
partSaid('the part before');
console.log('④ (d) a consume while the mark\'s bytes fly');
{ const c = await sceneOf(BR, 'four');
  const r = await asShared(c.W, async () => {
    c.S.holdUntil(c.base);
    const pMark = MARK(c);
    await waitFor(() => inflight(c.W, c.file) && c.S.applied(c.base).includes('hold'), 5000, 'the mark\'s write held');
    const consumed = await quietly(() => c.h.br.consumeKeptOf({ backend: 'antigravity', backendSessionId: CID }, RAN));
    c.S.unhold(c.base);
    await pMark.catch(() => null);
    await sleep(80);
    const r0 = await c.h.br.keptRecordOf(KEY);
    return { consumed: consumed === c.s.sockName, mem: !!r0, file: fs.existsSync(c.file) };
  });
  ok(r.consumed === true && r.mem === false && r.file === false, '④ (d) a consume while the mark\'s bytes flew: the record left memory and its file; the landing that followed made NO entry again, and the file was removed once it landed (the writer\'s forget)', r); }

// ⑤ WITHDRAW: an end road's record that did not land, beside a move
partSaid('the part before');
console.log('⑤ an end road\'s record that did not land keeps nothing — the move beside it stays');
const sceneWithdraw = async (BRm, tag) => { const c = await sceneOf(BRm, tag); return asShared(c.W, async () => {
  c.S.failOn(c.base, true);
  const rMove = await MOVE(c);
  const again = await quietly(() => c.h.br.keepExitedAfterError(c.s.sockName, c.s, 'sess-f5-2', ERR));
  c.S.failOn(c.base, false);
  await c.W.durable(c.file, { timeoutMs: 5000 });
  await sleep(30);
  const f = fileRec(c.file);
  return { rMove, again: again === null, account: (f && f.accountId) || null, count: f && f.afterError ? f.afterError.count : null };
}); };
{ const r = await sceneWithdraw(BR, 'five');
  ok(r.rMove === false && r.again === true && r.account === ACCT && r.count === 1, '⑤ the move did not land (refused) and an end road\'s record (the exit again) did not land either — it kept nothing (ITS change withdrawn): the move\'s change stayed owed and the FILE holds it once the storage answered (the earlier count 1, never the withdrawn 2)', r);
  const FORGET = MUT.load(BR_REL, anchored(BR_SRC, '  if (q) { const i = q.changes.findIndex((c) => c.src === change);', '  if (q) { keptOwed.delete(file); } if (false) { const i = q.changes.findIndex((c) => c.src === change);', 'f5-red-forget'), 'f5-red-forget');
  const q = await sceneWithdraw(FORGET, 'five-red');
  ok(q.account === null, '⑤ RED (the base: the end road forgets the file WHOLE) — the move\'s change is gone with it', q); }

// ⑦ (1) (4) A DROP BETWEEN TWO ACTS
partSaid('the part before');
console.log('⑦ a drop between two acts: the mark\'s bytes made and dropped (not posted), the move after');
{ const c = await sceneOf(BR, 'seven');
  const warns = [];
  const r = await asShared(c.W, async () => {
    const L = await heldLane(c);   // another store's write holds the whole-write lane
    const cw = console.warn; console.warn = (m) => warns.push(String(m));
    let pMark, pMove;
    try {
      pMark = c.h.br.markAfterErrorStart(KEY, true);
      await waitFor(() => c.W.pending(c.file), 3000, 'the mark owed');
      L.drop(c.file);   // the mark's bytes MADE by a synchronous flush and given up at its bound: DROPPED (F1)
      pMove = c.h.br.followHolder(KEY, ACCT);
      await sleep(30);
    } finally { console.warn = cw; }
    const dropped = droppedSaid(c, 'kept-copy.write');
    await L.release();
    const [rMark, rMove] = await Promise.all([pMark, pMove]);
    await sleep(30);
    return { dropped, rMark, rMove, said: warns.filter((w) => /not written yet/.test(w)), ...(await facts(c)) };
  });
  ok(r.dropped === true && r.rMark === true && r.rMove === true && r.marked === true && r.account === ACCT && r.memEq === true && r.said.length === 0,
    '⑦ (1) the mark\'s bytes made and DROPPED between two acts (the writer\'s drop line its witness): the hook heard it before the next make, which laid BOTH — the FILE holds the mark and the account, memory equals it; (4) no «not written yet» said for a drop', r); }

// ⑧ (2) THE LAW BESIDE THE QUEUE
partSaid('the part before');
console.log('⑧ every apply is pure and the same laid twice');
{ const dead = { backend: 'antigravity', backendSessionId: CID, stopReason: 'exited-after-error', afterError: { count: 1, dead: true, error: 'x' } };
  const earlier = { backend: 'antigravity', backendSessionId: CID, stopReason: 'exited-after-error', afterError: { count: 2, error: 'y' } };
  const once = BR.afterErrorCarried(dead, earlier), twice = BR.afterErrorCarried(once, earlier);
  const m1 = BR.afterErrorMarked(dead, true, 1234), m2 = BR.afterErrorMarked(m1, true, 1234);
  const b1 = BR.afterErrorMarked(m1, false, 1235), b2 = BR.afterErrorMarked(b1, false, 1235);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(same(once, twice) && once.afterError.count === 3 && same(m1, m2) && same(b1, b2) && !('startedAt' in b1.afterError),
    '⑧ (2) the module\'s own builders laid TWICE equal ONCE: the carried count (made from the OTHER record\'s count: 2 → 3, laid again 3), the mark at one instant, the take-back', { once: once.afterError, twice: twice.afterError });
  const c = await sceneOf(BR, 'eight-prior');
  const r = await asShared(c.W, async () => {
    // A PRIOR LIFE's record carrying a mark, on disk; a FRESH hub loads it (nothing of that file landed in this life)
    const prior = { ...fileRec(c.file), afterError: { ...fileRec(c.file).afterError, startedAt: 1111 } };
    fs.writeFileSync(c.file, JSON.stringify(prior));
    const h2 = hub(BR, path.join(c.dir, 'hub2'));
    fs.writeFileSync(path.join(h2.META, path.basename(c.file)), JSON.stringify(prior));
    const file2 = path.join(h2.META, path.basename(c.file));
    const back = await quietly(() => h2.br.markAfterErrorStart(KEY, false));   // the take-back: memory FIRST, then its change from memory's record
    await sleep(30);
    const f = fileRec(file2), m = (await h2.br.keptRecordOf(KEY)) || {};
    return { back, oneLaying: JSON.stringify(f) === JSON.stringify(BR.afterErrorMarked(prior, false)) , startedAt: f && f.afterError ? ('startedAt' in f.afterError) : null, memEq: JSON.stringify(m.meta) === JSON.stringify(f) };
  });
  ok(r.back === true && r.oneLaying === true && r.startedAt === false && r.memEq === true, '⑧ (2) a take-back on a record a PRIOR life wrote (memory-first: the queue\'s start already holds it): the FILE equals ONE laying, memory equals the file', r); }

// ⑨ (3) A TAKE-BACK SAID WHILE THE MARK's BYTES FLY
partSaid('the part before');
console.log('⑨ a take-back said while the mark\'s bytes fly');
{ const c = await sceneOf(BR, 'nine');
  const r = await asShared(c.W, async () => {
    c.S.holdUntil(c.base);
    const pOn = MARK(c);
    await waitFor(() => inflight(c.W, c.file) && c.S.applied(c.base).includes('hold'), 5000, 'the mark\'s write held');
    const pOff = quietly(() => c.h.br.markAfterErrorStart(KEY, false));
    await sleep(30);
    const memDuring = (await c.h.br.keptRecordOf(KEY)).meta;
    c.S.unhold(c.base);
    await pOn;
    const memAfterOn = (await c.h.br.keptRecordOf(KEY)).meta;   // the mark's landing heard; the take-back's bytes still to land
    const rOff = await pOff;
    await sleep(30);
    return { duringMarked: !!(memDuring.afterError && memDuring.afterError.startedAt), afterOnMarked: !!(memAfterOn.afterError && memAfterOn.afterError.startedAt), rOff, ...(await facts(c)) };
  });
  ok(r.duringMarked === false && r.afterOnMarked === false && r.rOff === true && r.marked === false && r.memEq === true,
    '⑨ (3) the take-back said while the mark\'s bytes flew: memory never showed the mark — not before the mark\'s landing, not at it (its change LAID over memory, the owed take-back laid again) — both landed, memory equals the file, no mark', r); }

// ⑥ THE CENSUS
partSaid('the part before');
console.log('⑥ the census: one writer of a kept record, every act a change');
const listJs = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('.')) continue; const f = path.join(dir, e.name); if (e.isDirectory()) listJs(f, out); else if (/\.c?js$/.test(e.name)) out.push(f); } return out; };
const acorn = require('acorn');
const keptCensus = (texts) => {
  const bad = [];
  for (const [rel, src] of texts) {
    const sites = (src.match(/name: 'kept-copy\.write'/g) || []).length;
    if (sites && (rel !== BR_REL || sites !== 1)) bad.push(`${rel}: ${sites} hand-off(s) of kept-copy.write (one, in keepCopy, meant)`);
    src.split('\n').forEach((l, i) => { if (/\b(?:writeFile|writeFileSync|rename|renameSync|copyFile|copyFileSync|appendFile|appendFileSync)\(/.test(l) && /\.json\.stopped|\.stopped['`"]/.test(l)) bad.push(`${rel}:${i + 1}: a write of a kept record outside keepCopy — «${l.trim().slice(0, 100)}»`); });
  }
  const br = texts.get(BR_REL) || '';
  let ast = null; try { ast = acorn.parse(br, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true }); } catch { bad.push(`${BR_REL}: does not parse`); }
  const decl = new Map(); const calls = [];
  const walk = (n) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') decl.set(n.id.name, n.init); if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'keepCopy') calls.push(n); for (const k in n) { const v = n[k]; if (k === 'type') continue; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  if (ast) walk(ast);
  const isChange = (a) => !!a && a.type === 'ObjectExpression' && a.properties.some((p) => p.key && (p.key.name === 'whole' || p.key.name === 'apply'));
  for (const c of calls) { const a = c.arguments[1]; const ok2 = isChange(a) || (a && a.type === 'Identifier' && isChange(decl.get(a.name))); if (!ok2) bad.push(`${BR_REL}:${br.slice(0, c.start).split('\n').length}: keepCopy handed «${br.slice(a ? a.start : c.start, a ? a.end : c.end).slice(0, 60)}» — not a change ({ apply } / { whole })`); }
  return { bad, calls: calls.length };
};
const TEXTS = new Map([...listJs(path.join(REPO, 'src')), path.join(REPO, 'server.js')].filter((f) => fs.existsSync(f)).map((f) => [path.relative(REPO, f), fs.readFileSync(f, 'utf8')]));
{ const r = keptCensus(TEXTS);
  ok(r.bad.length === 0 && r.calls >= 7, `⑥ ONE WRITER of a kept record: kept-copy.write handed in keepCopy only, no other write of a .json.stopped file in src/ or server.js, and every one of the ${r.calls} keepCopy calls hands a CHANGE`, r.bad);
  const planted = new Map(TEXTS); planted.set(BR_REL, anchored(BR_SRC, 'keepCopy(file, { apply: (m) => ({ ...m, accountId: acct }) }', 'keepCopy(file, next', 'f5-census-plant'));
  const p = keptCensus(planted);
  ok(p.bad.some((b) => /not a change/.test(b)), '⑥ RED (planted in a copy\'s text): a keepCopy handed a COPY of the record (the move\'s next) is red by name', p.bad); }

partSaid('⑥');
close(ok, { minCopies: 2 });
report();
