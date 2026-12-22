#!/usr/bin/env node
// THE REVISIONS RECHECK READS NO TAIL ON THE LOOP (r10025's ROAD 2; lane hub-loop-stalls, 主开发 r10249 / r10252). The engine's
// revisionsPass (after every good pass of an account) read each kept fresh row's tail of 40 by the store's SYNCHRONOUS readTail, one
// row after another in ONE turn. Now each tail is read by the store's readTailSettled, one row at a time in the kept order, and after
// EVERY wait the entry and the account record are taken afresh before anything read before is used — a row gone, born again or
// linked again is skipped this round and asked nothing. The REAL engine over the fake adapter (its revisions file = the vendor's
// answer by id; every by-id ask counted), an injected clock; a row's message planted as woken-for so the plan asks it first.
//   ① THE COUNT AND THE EQUALITY: no store.readTail call during the pass; the vendor's asks (in order), the sides written and the
//      pass's answer equal to today's form's on a quiet store. RED today's form in a copy: one tail read a kept row.
//   ② REMOVED MEANWHILE (as an account's removal deletes its rows): (a) during a row's tail read — nothing asked of it (RED the async
//      form without the check, in a copy: asked); (b) while the vendor answers — no side written (RED TODAY's form, in a copy: a side
//      file left for a conversation that no longer stands).
//   ③ RE-KEYED MEANWHILE: the account linked again / the row born again during its tail read — nothing of the old asked (RED the copy
//      without the check).
//   ⑤ THE WARM's WAIT (r10361): a reply written inside it — nothing stored, the thread read whole (RED the warm without its watch);
//      the row removed inside it — nothing redrawn (RED without the check after its wait). The pin also reads a thread (threadRead).
//   ④ WRITTEN MEANWHILE: a message appended under the read is asked at the next pass, not this one; a log the store says was replaced
//      under both reads is skipped this pass and asked at the next; a side the feed wrote while the vendor answered — ONE recall line.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? ` — ${JSON.stringify(e)}` : ''}`); } };
const J = (x) => JSON.stringify(x);
const Rev = require(path.join(REPO, 'src/channel-revisions.js'));
const R = require(path.join(REPO, 'src/channel-record.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const FAKE = require(path.join(REPO, 'src/channels/fake.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const ENG_REL = 'src/server/channels-engine.js';
const ENG = require(path.join(REPO, ENG_REL));
const ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const ROOT = scratchDir('recheck-off-loop');
Error.stackTraceLimit = 64;   // the count reads a call's frames: a helper the recheck reaches through, however deep, is still its read
const MC = mutantCopies('recheck-off-loop', REPO);
const A = 'fake-poll', OPS = 'fake-poll-ops', ANN = 'fake-poll-announce', HOUR = 3600e3;
const quiet = { log() {}, warn() {}, error() {} };
function dayClock() { const t0 = Date.now(); const day0 = Math.floor(t0 / 86400e3) * 86400e3 + 60e3; let skew = 0; const f = () => day0 + (Date.now() - t0) + skew; f.advance = (ms) => { skew += ms; }; return f; }

// TODAY's FORM (the release's revisionsPass), in a copy: each hunk of the road taken back
const H_BLOCK_NEW = "    const keptAll = keptFor('revisions', rec, '', fresh, t);\n";
const H_AGED_NEW = "      if (!fresh(k, en)) { keptAll.set.delete(k); continue; }", H_AGED_OLD = "      if (!fresh(k, en)) { kept.set.delete(k); continue; }";
const H_TAIL_NEW = "      try { const got = await store.readTailSettled(rec.id, convId, { limit: 40 }); tail = got && got.stale ? null : ((got && got.records) || []); } catch { tail = []; }\n      if (tail === null || !standsAs(k, en)) continue;   // a log replaced under both reads, or the row gone / born again / linked again: the next pass asks\n      ens.set(convId, en);\n";
const H_TAIL_OLD = "      try { tail = store.readTail(rec.id, convId, { limit: 40 }) || []; } catch { tail = []; }\n";
const H_PRE_NEW = "      if (!standsAs(`${rec.id}/${convId}`, ens.get(convId))) continue;   // r10252: before the ask (after the last wait) — gone or linked again: never asked\n";
const H_ASK_NEW = "      const ckey = `${rec.id}/${convId}`, en0 = ens.get(convId);\n      if (!standsAs(ckey, en0)) continue;\n";
const H_IDX_NEW = "        if (!standsAs(ckey, en0)) continue;   // r10252: after the index's wait\n";
const H_NOTE_NEW = "        if (!standsAs(ckey, en0)) continue;   // r10252: after the note's wait\n";
const H_WARM_NEW = "      if (r0.text !== undefined) await threadIxWarm(rec, convId, () => standsAs(ckey, en0));   // r10296: the redraw's thread entry built off the loop first\n      if (!standsAs(ckey, en0)) continue;   // r10296: after the warm's wait\n";
const H_LINE_NEW = "      if (!standsAs(ckey, en0)) continue;   // B-574d: after the line's write (off the loop) — gone or linked again meanwhile: nothing further\n";   // the release wrote that line on the loop: no wait, so no check
// BASE: today's threadIxOf (its build inline, before r10296's one helper) — the four other callers' road as the release has it
const TH_NEW_HEAD = "  /** ROAD 2 (r10025; lane hub-loop-stalls, 主开发 r10296): ONE BUILD of a conversation's thread entry from its stored records (the\n   *  newest THREAD_IX_RECORDS) — threadIxOf hands it its synchronous read (as before: its callers unchanged), the recheck's warm\n   *  (threadIxWarm) the store's async one; the same entry either way */\n  function thIxEntryOf(adapterId, convId, records) {\n    const c = { recs: new Map(), ix: null };\n    const vrec = adapterRecords().adapters.find((x) => x.id === adapterId) || null;\n    const vField = vrec ? nameFieldOf(vrec.kind) : null;   // the name field ONCE for the build (主开发 r7855), never once a record\n    for (const r0 of records) { const r = vrec ? viewOf(vrec, r0, vField) : r0; if (r && r.vendorId) { c.recs.set(String(r.vendorId), r); noteMsgConv(adapterId, convId, String(r.vendorId)); } }\n    return c;\n  }\n  function threadIxOf(adapterId, convId, extra = null) {\n    const k = `${adapterId}/${convId}`;\n    let c = thIx.get(k);\n    if (!c) {\n";
const TH_OLD_HEAD = "  function threadIxOf(adapterId, convId, extra = null) {\n    const k = `${adapterId}/${convId}`;\n    let c = thIx.get(k);\n    if (!c) {\n      c = { recs: new Map(), ix: null };\n";
const TH_NEW_BUILD = "      c = thIxEntryOf(adapterId, convId, store.index.live()[k] ? store.readTail(adapterId, convId, { limit: THREAD_IX_RECORDS }) : []);\n";
const TH_OLD_BUILD = "      const vrec = adapterRecords().adapters.find((x) => x.id === adapterId) || null;\n      const vField = vrec ? nameFieldOf(vrec.kind) : null;   // the name field ONCE for the build (主开发 r7855), never once a record\n      if (store.index.live()[k]) for (const r0 of store.readTail(adapterId, convId, { limit: THREAD_IX_RECORDS })) { const r = vrec ? viewOf(vrec, r0, vField) : r0; if (r && r.vendorId) { c.recs.set(String(r.vendorId), r); noteMsgConv(adapterId, convId, String(r.vendorId)); } }\n";
const block = (() => { const i = ENG_SRC.indexOf(H_BLOCK_NEW), j = ENG_SRC.indexOf('    for (const k of kept.set) {\n', i); return i >= 0 && j > i ? ENG_SRC.slice(i, j) : null; })();
const todaySrc = anchored(anchored(anchored(anchored(anchored(anchored(anchored(anchored(anchored(ENG_SRC,
  block || '\u0000no block', "    const kept = keptFor('revisions', rec, '', fresh, t);\n", "today's pass: no fresh-entry law"),
  H_TAIL_NEW, H_TAIL_OLD, "today's pass: the synchronous tail"),
  H_AGED_NEW, H_AGED_OLD, "today's pass: the kept set walked itself"),
  H_PRE_NEW, '', "today's pass: no check before the ask"),
  H_WARM_NEW, '', "today's pass: no warm before the redraw"),
  H_ASK_NEW, '', "today's pass: no check after the vendor's wait"),
  H_IDX_NEW, '', "today's pass: no check after the index's wait"),
  H_NOTE_NEW, '', "today's pass: no check after the note's wait"),
  H_LINE_NEW, '', "today's pass: no check after the line's write");
const TODAY = MC.load(ENG_REL, todaySrc, 'today-recheck');
const BASE = MC.load(ENG_REL, anchored(anchored(todaySrc, TH_NEW_HEAD, TH_OLD_HEAD, "today's threadIxOf: its head"), TH_NEW_BUILD, TH_OLD_BUILD, "today's threadIxOf: its build inline"), 'base-thread-ix');
// r10361 (1): the warm WITHOUT its watch (it stores what it read whatever was written meanwhile) — 1ed1c624f's form
const NOWATCH = MC.load(ENG_REL, anchored(ENG_SRC, '    if (!got || got.stale || watch.written || thIx.has(k) || !stands()) return;', '    if (!got || got.stale || thIx.has(k) || !stands()) return;', 'the warm without its watch'), 'warm-no-watch');
// r10361 (4): the redraw WITHOUT the check after the warm's wait
const NOWARMCHECK = MC.load(ENG_REL, anchored(ENG_SRC, "      if (!standsAs(ckey, en0)) continue;   // r10296: after the warm's wait\n", '', 'no check after the warm'), 'warm-no-check');
// the async form WITHOUT its fresh-entry checks before the ask (after the tail's wait, before each ask) — the read's own red
const NOCHECK = MC.load(ENG_REL, anchored(anchored(ENG_SRC, '      if (tail === null || !standsAs(k, en)) continue;', '      if (tail === null) continue;', 'the tail read without its check'), H_PRE_NEW, '', 'the ask without its check'), 'no-check-recheck');

// the fake's seeded threads: the first room holding a REPLY (a record whose root is another's) — its thread, its root, the reply
const threadOf = (realT) => { for (const c of [OPS, ANN]) { const recs = realT(A, c, { limit: 40 }).filter((r) => r && r.vendorId); const rep = recs.find((r) => r.root && r.root !== r.vendorId); if (rep) return { conv: c, root: String(rep.root), reply: rep }; } return null; };
/** one engine over its own folder: the setup pass stores the fake's two rooms; `woke` plants a woken-for row on OPS's newest message
 *  (the plan asks it first); the seams: `afterTail(convId)` runs after a row's tail read, `staleFor` makes the store say a row's log
 *  was replaced under both reads, `during(vid)` runs while the vendor answers that message; `tails` counts store.readTail calls */
async function world(ENGM, tag, { conv = OPS } = {}) {
  const dataDir = path.join(ROOT, tag); fs.mkdirSync(dataDir, { recursive: true });
  const REVS = path.join(dataDir, 'revisions.json'); fs.writeFileSync(REVS, J({ revisions: {} }));
  const clock = dayClock(), asked = [];
  const w = { asked, clock, afterTail: null, staleFor: null, during: null, counting: false, tails: 0, calls: 0, sent: [] };
  const registry = CH.createChannelRegistry();
  const fk = FAKE.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'], now: clock, revisionsFile: REVS });
  const mk0 = fk.create;
  fk.create = (record, deps) => { const a = mk0(record, deps); const by = a.revisionOf; a.revisionOf = async (convId, o) => { const vid = o && o.messageId; asked.push(String(vid)); if (w.during) { const d = w.during; w.during = null; await d(String(vid)); } return by(convId, o); }; return a; };
  registry.register(fk);
  const eng = ENGM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, broadcast: (m) => w.sent.push(m), userTodos: new UserTodoManager({ dataDir, now: clock }), deliver: { deliverToConversation: async () => ({ ok: true }), stashFor: () => ({ stored: true }) }, now: clock, log: quiet, liveSessions: () => [] });
  w.eng = eng;
  const realT = eng.store.readTail, realTS = eng.store.readTailSettled;
  // the count: a synchronous tail read made BY the recheck (its frame on the stack) — the side push's debounced flush, a timer of its
  // own that may run while the pass waits, is not the recheck's read (136a404bd's gate read it as one: today's form counted it too)
  eng.store.readTail = (...a) => { if (w.counting) { w.calls++; if (/\brevisionsPass\b/.test(new Error().stack || '')) w.tails++; } return realT(...a); };
  eng.store.readTailSettled = async (a, c, o) => { const r = await realTS(a, c, o); if (w.afterTail) await w.afterTail(c, o); return w.staleFor === c ? { records: [], whole: true, stale: true } : r; };
  await eng.pass(A, { force: true });
  w.recOf = () => eng.adapterRecords().adapters.find((r) => r.id === A);
  w.realT = realT; w.conv = conv;
  w.m = realT(A, conv, { limit: 40 }).filter((r) => r && r.vendorId && r.kind !== 'system').slice(-1)[0];   // the stored record, raw
  await eng.store.index.update(() => { const en = eng.store.index.entry(A, conv, { create: false }); en.wokeFor = [{ cid: 'agent-1', vid: w.m.vendorId, at: clock(), msgAt: w.m.at }]; });
  w.recall = (vid) => { const j = JSON.parse(fs.readFileSync(REVS, 'utf8')); j.revisions[vid] = { state: 'recalled' }; fs.writeFileSync(REVS, J(j)); };
  w.edit = (vid, text) => { const j = JSON.parse(fs.readFileSync(REVS, 'utf8')); j.revisions[vid] = { state: 'edited', text, editedAt: clock() }; fs.writeFileSync(REVS, J(j)); };
  w.rv = (c, vid) => eng.store.readSide(A, c, { msgs: new Set([vid]) }).filter((x) => x && x.k === 'rv').length;
  w.dataDir = dataDir;
  w.remove = async (c) => { await eng.store.index.update(() => { const rows = eng.store.index.rows(), k = `${A}/${c}`; eng.store.index.touch(k); delete rows[k]; }); };
  w.reborn = async (c) => { await w.remove(c); await eng.store.index.update(() => { eng.store.index.entry(A, c); }); };
  w.relink = async () => { await eng.store.adapters.update(() => { w.recOf().linkedAt = clock() + 1; }); };
  w.fx = (c, vid) => eng.store.readSide(A, c, { msgs: new Set([vid]) }).filter((x) => x && x.k === 'fx').length;
  w.recheck = async () => { clock.advance(61 * 60e3); const from = asked.length; w.counting = true; w.tails = 0; w.calls = 0; const res = await eng.revisionsPassOf(A); w.counting = false; return { res, asks: asked.slice(from), tails: w.tails, calls: w.calls }; };
  return w;
}

console.log('① THE COUNT AND THE EQUALITY: no tail read on the loop; the asks, the sides and the answer equal to today\'s on a quiet store');
{
  const run = async (E, tag, learn = 'recall') => { const w = await world(E, tag); if (learn === 'edit') w.edit(w.m.vendorId, 'Made-up words, edited'); else w.recall(w.m.vendorId); const r = await w.recheck(); const out = { ...r, fx: w.fx(OPS, w.m.vendorId), rv: w.rv(OPS, w.m.vendorId), m: w.m.vendorId }; await w.eng.stop(); return out; };
  const g = await run(ENG, 'quiet'), t = await run(TODAY, 'quiet-today');
  // r10296: the redraw of a learned change reads its thread entry off the loop too (the warm) — NOUGHT; today's form 3: two kept rows and
  // the redraw's thread index (threadIxOf, a cold cache: one synchronous read)
  ok(g.tails === 0 && t.tails === 3, `the recheck reads ${g.tails} tails by the synchronous road (RED today's form, in a copy: ${t.tails} — one a kept row); calls by any road meanwhile ${g.calls} / ${t.calls}`, { g: [g.tails, g.calls], t: [t.tails, t.calls] });
  ok(g.asks.length > 0 && g.asks.length <= Rev.RECHECK_PER_PASS && J(g.asks) === J(t.asks) && g.asks[0] === g.m && J(g.res) === J(t.res) && g.fx === 1 && t.fx === 1,
    `the vendor's asks the same, in the same order (${g.asks.length}, the woken-for message first), the recall written once, the answer ${J(g.res)} — today's form's`, { g, t });
  const ge = await run(ENG, 'quiet-edit', 'edit'), te = await run(TODAY, 'quiet-edit-today', 'edit');
  ok(ge.tails === 0 && te.tails === 3 && J(ge.asks) === J(te.asks) && J(ge.res) === J(te.res) && ge.rv === 1 && te.rv === 1,
    `a learned EDIT: the recheck reads ${ge.tails} tails by the synchronous road (RED today's form, in a copy: ${te.tails}); the asks and the answer ${J(ge.res)} today's, one version written`, { ge, te });
  // r10296 (3): the four other callers of threadIxOf, unchanged — two engine forms over the SAME data and ONE clock (a restart each): this
  // form and today's threadIxOf (its build inline) read the two rooms' pages through messages() → withView → threadIxOf: the same rows,
  // the same order of tail reads
  const pinW = await world(ENG, 'pin'); await pinW.eng.stop();
  const T_PIN = pinW.clock();
  const pinRead = async (ENGM) => {
    const registry = CH.createChannelRegistry();
    registry.register(FAKE.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'], now: () => T_PIN, revisionsFile: path.join(pinW.dataDir, 'revisions.json') }));
    const eng = ENGM.create({ dataDir: pinW.dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, broadcast: () => {}, userTodos: new UserTodoManager({ dataDir: pinW.dataDir, now: () => T_PIN }), deliver: { deliverToConversation: async () => ({ ok: true }), stashFor: () => ({ stored: true }) }, now: () => T_PIN, log: quiet, liveSessions: () => [] });
    const reads = [], realT = eng.store.readTail;
    eng.store.readTail = (a, c, o) => { reads.push(`${a}/${c}:${(o && o.limit) || ''}`); return realT(a, c, o); };
    const pages = [OPS, ANN].map((c) => { const m = eng.messages(A, c, { limit: 20 }); return m.records || m; });
    // r10361 (4): a caller of the thread entry OTHER than the page view — the thread read (cc.recs only), in a restart of its own
    const th = threadOf(realT);
    const tread = th ? J(eng.threadRead(A, th.conv, th.root)) : null;
    await eng.stop();
    return { pages: J(pages), reads, tread, th: th ? `${th.conv}:${th.root}` : null };
  };
  const pn = await pinRead(ENG), pb = await pinRead(BASE);
  ok(pn.reads.length >= 4 && J(pn.reads) === J(pb.reads) && pn.pages === pb.pages && pn.pages.length > 100 && !!pn.tread && pn.tread === pb.tread && pn.th === pb.th,
    `threadIxOf's other callers unchanged: two rooms' pages through messages() and the thread read of ${pn.th} — the same rows, the same thread, the same tail reads in the same order (${pn.reads.join(', ')}) as today's threadIxOf (its build inline)`, { reads: [pn.reads, pb.reads], same: pn.pages === pb.pages });
}

console.log('② REMOVED MEANWHILE: a row gone during its tail read is asked nothing; gone while the vendor answers, nothing is written');
{
  const during = async (E, tag) => { const w = await world(E, tag); w.afterTail = async (c) => { if (c !== OPS) return; w.afterTail = null; await w.remove(OPS); }; const r = await w.recheck(); const out = { asked: r.asks.includes(w.m.vendorId), res: r.res }; await w.eng.stop(); return out; };
  const g = await during(ENG, 'removed-read'), n = await during(NOCHECK, 'removed-read-red');
  ok(!g.asked && n.asked, `a row removed while its tail is read: its woken-for message asked ${g.asked} (RED the async form without the check, in a copy: ${n.asked})`, { g, n });
  const answer = async (E, tag) => { const w = await world(E, tag); w.recall(w.m.vendorId); w.during = async (vid) => { if (vid === w.m.vendorId) await w.remove(OPS); }; const r = await w.recheck(); const out = { asked: r.asks.includes(w.m.vendorId), fx: w.fx(OPS, w.m.vendorId), gone: !w.eng.store.index.live()[`${A}/${OPS}`] }; await w.eng.stop(); return out; };
  const ga = await answer(ENG, 'removed-answer'), ta = await answer(TODAY, 'removed-answer-today');
  ok(ga.asked && ga.gone && ga.fx === 0 && ta.asked && ta.gone && ta.fx === 1, `a row removed while the vendor answers its recall: ${ga.fx} recall lines written for the conversation that no longer stands (RED TODAY's form, in a copy: ${ta.fx} — a side file left for it)`, { ga, ta });
}

console.log('③ RE-KEYED MEANWHILE: the account linked again, or the row born again, during the read — nothing of the old one asked');
{
  const leg = async (E, tag, act) => { const w = await world(E, tag); w.afterTail = async (c) => { if (c !== OPS) return; w.afterTail = null; await act(w); }; const r = await w.recheck(); const out = { asked: r.asks.includes(w.m.vendorId), asks: r.asks.length }; await w.eng.stop(); return out; };
  const gl = await leg(ENG, 'relinked', (w) => w.relink()), nl = await leg(NOCHECK, 'relinked-red', (w) => w.relink());
  ok(!gl.asked && gl.asks === 0 && nl.asked, `the account linked again during the read: ${gl.asks} asks (RED the copy without the check: the old link's message asked ${nl.asked})`, { gl, nl });
  const gb = await leg(ENG, 'reborn', (w) => w.reborn(OPS)), nb = await leg(NOCHECK, 'reborn-red', (w) => w.reborn(OPS));
  ok(!gb.asked && nb.asked, `the row born again during the read (another entry under its key): the old one's message asked ${gb.asked} (RED the copy without the check: ${nb.asked})`, { gb, nb });
}

console.log('④ WRITTEN MEANWHILE: what was read is used; the newer is asked at the next pass; a recall the feed wrote is written once');
{
  const w = await world(ENG, 'appended');
  const late = { ...w.m, vendorId: `${OPS}-late`, at: w.clock() };
  w.afterTail = async (c) => { if (c !== OPS) return; w.afterTail = null; await w.eng.store.appendRecords(A, OPS, [late]); };
  const r1 = await w.recheck(), r2 = await w.recheck();
  ok(!r1.asks.includes(late.vendorId) && r2.asks.includes(late.vendorId), `a message appended under the read: asked this pass ${r1.asks.includes(late.vendorId)}, at the next ${r2.asks.includes(late.vendorId)}`, { r1: r1.asks, r2: r2.asks });
  await w.eng.stop();
  const s = await world(ENG, 'stale');
  s.staleFor = OPS;
  const q1 = await s.recheck(); s.staleFor = null; const q2 = await s.recheck();
  ok(!q1.asks.includes(s.m.vendorId) && q2.asks.includes(s.m.vendorId), `a log the store says was replaced under both reads: skipped this pass (its woken-for message asked ${q1.asks.includes(s.m.vendorId)}), asked at the next (${q2.asks.includes(s.m.vendorId)})`, { q1: q1.asks, q2: q2.asks });
  await s.eng.stop();
  const f = await world(ENG, 'feed-side');
  f.recall(f.m.vendorId);
  f.during = async (vid) => { if (vid === f.m.vendorId) await f.eng.store.appendSide(A, OPS, [R.validateSide({ k: 'fx', msg: vid, at: f.clock(), src: 'feed', facts: Rev.recallFacts() }).side]); };
  const fr = await f.recheck();
  ok(fr.asks.includes(f.m.vendorId) && f.fx(OPS, f.m.vendorId) === 1, `a recall the feed wrote while the vendor answered: ${f.fx(OPS, f.m.vendorId)} recall line (the pass reads the sides after the answer)`, fr.res);
  await f.eng.stop();
}

console.log('⑤ THE WARM\'s WAIT (r10361): a write to the conversation inside it — nothing stored, the thread read whole; the row removed inside it — nothing redrawn');
{
  // the room that holds a thread with a reply (the fake's seeded threads, the same in every world); the woken-for message planted there,
  // recalled, so the recheck's redraw warms THAT room's thread entry — its read held by the suite's seam (limit THREAD_IX_RECORDS)
  const probe = await world(ENG, 'thread-probe'); const th = threadOf(probe.realT); await probe.eng.stop();
  if (!th) console.log('  ⊘ SKIPPED: NOT FORMED — ⑤: no room of the fake holds a reply (no thread to warm)');
  else {
    const isWarm = (c, o) => c === th.conv && o && o.limit === 5000;
    const written = async (E, tag) => {
      const w = await world(E, tag, { conv: th.conv }); w.recall(w.m.vendorId);
      const late = { ...th.reply, vendorId: `${th.conv}-late-reply`, at: w.clock() };
      let placed = false;
      w.afterTail = async (c, o) => { if (!isWarm(c, o)) return; w.afterTail = null; placed = true; await w.eng.store.appendRecords(A, th.conv, [late]); };
      await w.recheck();
      const tr = w.eng.threadRead(A, th.conv, th.root);
      const out = { placed, ok: !!(tr && tr.ok), has: !!(tr && Array.isArray(tr.records) && tr.records.some((r) => r && r.vendorId === late.vendorId)), n: tr && tr.records ? tr.records.length : null };
      await w.eng.stop(); return out;
    };
    const g = await written(ENG, 'warm-written'), r = await written(NOWATCH, 'warm-written-red');
    if (!g.placed || !r.placed) console.log(`  ⊘ SKIPPED: NOT FORMED — ⑤ a write inside the warm's wait: the warm read ${g.placed} / ${r.placed} (its room's thread entry already cached)`);
    else ok(g.ok && g.has && r.ok && !r.has, `a reply appended while the warm reads its room: the thread read holds it ${g.has} (nothing stored from the older bytes; the redraw built it from the log) — RED the warm without its watch, in a copy: ${r.has} (the entry older than the log)`, { g, r });
    const removed = async (E, tag) => {
      const w = await world(E, tag, { conv: th.conv }); w.recall(w.m.vendorId);
      let placed = false;
      w.afterTail = async (c, o) => { if (!isWarm(c, o)) return; w.afterTail = null; placed = true; await w.remove(th.conv); };
      await w.recheck();
      const key = `${A}/${th.conv}`, drawn = w.sent.some((m) => m && m.type === 'channels-updated' && m.revised && m.revised[key]);
      const out = { placed, drawn }; await w.eng.stop(); return out;
    };
    const gr = await removed(ENG, 'warm-removed'), rr = await removed(NOWARMCHECK, 'warm-removed-red');
    if (!gr.placed || !rr.placed) console.log(`  ⊘ SKIPPED: NOT FORMED — ⑤ the row removed inside the warm's wait: the warm read ${gr.placed} / ${rr.placed}`);
    else ok(!gr.drawn && rr.drawn, `the row removed while the warm reads its room: a redrawn row pushed ${gr.drawn} — RED without the check after the warm's wait, in a copy: ${rr.drawn} (a row drawn for a conversation that no longer stands)`, { gr, rr });
  }
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
