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
//   ⑤ THE REDRAW's WAIT (r10361; B-54e3): where the redrawn message stands is read off the loop (src/server/channel-places.js). A reply written inside
//      that read — the thread read whole (RED a build that hears no write meanwhile); the row removed inside it — nothing redrawn (RED without
//      the check after the wait).
//   ④ WRITTEN MEANWHILE: a message appended under the read is asked at the next pass, not this one; a log the store says was replaced
//      under both reads is skipped this pass and asked at the next; a side the feed wrote while the vendor answered — ONE recall line.
//   ⑥ THE THREAD INDEX's WORK, COUNTED for the hour's line (B-54e3, 主开发 r16155 B): each cause of an entry's build and of an index made whole,
//      driven once and counted once; who asked; the loop's time (a record whose view stands 40 ms is in it); what stands. RED in copies: the cause
//      of an entry's going not kept (every build «first»), a write that does not name itself («entry»), a mistyped word («other», never silence).
//   ⑦ THE READS OF A CONVERSATION's FILES THAT HOLD THE LOOP, COUNTED (主开发 r16194): the set a writer judges by, made at a conversation's
//      first message (off the loop since the appends' cure: its time is what that message waited); every other read of the log, a call one; the side log's window; the side log for a page. A set that stands is not read again; a
//      set over no record and a side log that is not there are no read; a window's page reads neither file there (B-54e3). RED in copies: a set made
//      and not told, a page that asks the side log on the loop.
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
const H_DRAW_NEW = "      if (!standsAs(ckey, en0)) continue;   // r10296: after that wait\n";
const H_LINE_NEW = "      if (!standsAs(ckey, en0)) continue;   // B-574d: after the line's write (off the loop) — gone or linked again meanwhile: nothing further\n";   // the release wrote that line on the loop: no wait, so no check
const block = (() => { const i = ENG_SRC.indexOf(H_BLOCK_NEW), j = ENG_SRC.indexOf('    for (const k of kept.set) {\n', i); return i >= 0 && j > i ? ENG_SRC.slice(i, j) : null; })();
const todaySrc = anchored(anchored(anchored(anchored(anchored(anchored(anchored(anchored(anchored(ENG_SRC,
  block || '\u0000no block', "    const kept = keptFor('revisions', rec, '', fresh, t);\n", "today's pass: no fresh-entry law"),
  H_TAIL_NEW, H_TAIL_OLD, "today's pass: the synchronous tail"),
  H_AGED_NEW, H_AGED_OLD, "today's pass: the kept set walked itself"),
  H_PRE_NEW, '', "today's pass: no check before the ask"),
  H_DRAW_NEW, '', "today's pass: no check before the redraw"),
  H_ASK_NEW, '', "today's pass: no check after the vendor's wait"),
  H_IDX_NEW, '', "today's pass: no check after the index's wait"),
  H_NOTE_NEW, '', "today's pass: no check after the note's wait"),
  H_LINE_NEW, '', "today's pass: no check after the line's write");
const TODAY = MC.load(ENG_REL, todaySrc, 'today-recheck');
// the engine over a copy of the module that says where messages stand
const PL_REL = 'src/server/channel-places.js', PL_SRC = fs.readFileSync(path.join(REPO, PL_REL), 'utf8');
const overPlaces = (src, tag) => MC.load(ENG_REL, anchored(ENG_SRC, "require('./channel-places.js')", `require(${J(MC.write(PL_REL, src, tag, { esm: false }))})`, 'the engine over that copy'), `${tag}-engine`);
// r10361 (1): a build that hears no write while its records are read
const UNHEARD = overPlaces(anchored(PL_SRC, '    if (b && b.began) b.heard.push(w);\n', '', 'a build that hears no write'), 'unheard');
// r10361 (4): the redraw WITHOUT the check after its wait
const NODRAWCHECK = MC.load(ENG_REL, anchored(ENG_SRC, H_DRAW_NEW, '', 'no check after the wait'), 'draw-no-check');
// the async form WITHOUT its fresh-entry checks before the ask (after the tail's wait, before each ask) — the read's own red
const NOCHECK = MC.load(ENG_REL, anchored(anchored(ENG_SRC, '      if (tail === null || !standsAs(k, en)) continue;', '      if (tail === null) continue;', 'the tail read without its check'), H_PRE_NEW, '', 'the ask without its check'), 'no-check-recheck');

// the fake's seeded threads: the first room holding a REPLY (a record whose root is another's) — its thread, its root, the reply
const threadOf = (realT) => { for (const c of [OPS, ANN]) { const recs = realT(A, c, { limit: 40 }).filter((r) => r && r.vendorId); const rep = recs.find((r) => r.root && r.root !== r.vendorId); if (rep) return { conv: c, root: String(rep.root), reply: rep }; } return null; };
/** one engine over its own folder: the setup pass stores the fake's two rooms; `woke` plants a woken-for row on OPS's newest message
 *  (the plan asks it first); the seams: `afterTail(convId)` runs after a row's tail read, `staleFor` makes the store say a row's log
 *  was replaced under both reads, `during(vid)` runs while the vendor answers that message; `tails` counts store.readTail calls */
async function world(ENGM, tag, { conv = OPS, limits = null } = {}) {
  const dataDir = path.join(ROOT, tag); fs.mkdirSync(dataDir, { recursive: true });
  const REVS = path.join(dataDir, 'revisions.json'); fs.writeFileSync(REVS, J({ revisions: {} }));
  const clock = dayClock(), asked = [];
  const w = { asked, clock, afterTail: null, staleFor: null, during: null, counting: false, tails: 0, calls: 0, sent: [] };
  const registry = CH.createChannelRegistry();
  const fk = FAKE.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'], now: clock, revisionsFile: REVS });
  const mk0 = fk.create;
  fk.create = (record, deps) => { const a = mk0(record, deps); const by = a.revisionOf; a.revisionOf = async (convId, o) => { const vid = o && o.messageId; asked.push(String(vid)); if (w.during) { const d = w.during; w.during = null; await d(String(vid)); } return by(convId, o); }; return a; };
  registry.register(fk);
  const eng = ENGM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, broadcast: (m) => w.sent.push(m), userTodos: new UserTodoManager({ dataDir, now: clock }), deliver: { deliverToConversation: async () => ({ ok: true }), stashFor: () => ({ stored: true }) }, now: clock, log: quiet, liveSessions: () => [], placesLimits: limits });
  w.eng = eng;
  const realT = eng.store.readTail, realTS = eng.store.readTailSettled;
  // the count: a synchronous tail read made BY the recheck (its frame on the stack) — the side push's debounced flush, a timer of its
  // own that may run while the pass waits, is not the recheck's read (136a404bd's gate read it as one: today's form counted it too)
  eng.store.readTail = (...a) => { if (w.counting) { w.calls++; if (/\brevisionsPass\b/.test(new Error().stack || '')) w.tails++; } return realT(...a); };
  eng.store.readTailSettled = async (a, c, o) => { const r = await realTS(a, c, o); if (w.afterTail) await w.afterTail(c, o, r); return w.staleFor === c ? { records: [], whole: true, stale: true } : r; };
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
  // today's form reads the two kept rows; where a redrawn message stands is read off the loop in both (B-54e3)
  ok(g.tails === 0 && t.tails === 2, `the recheck reads ${g.tails} tails by the synchronous road (RED today's form, in a copy: ${t.tails} — one a kept row); calls by any road meanwhile ${g.calls} / ${t.calls}`, { g: [g.tails, g.calls], t: [t.tails, t.calls] });
  ok(g.asks.length > 0 && g.asks.length <= Rev.RECHECK_PER_PASS && J(g.asks) === J(t.asks) && g.asks[0] === g.m && J(g.res) === J(t.res) && g.fx === 1 && t.fx === 1,
    `the vendor's asks the same, in the same order (${g.asks.length}, the woken-for message first), the recall written once, the answer ${J(g.res)} — today's form's`, { g, t });
  const ge = await run(ENG, 'quiet-edit', 'edit'), te = await run(TODAY, 'quiet-edit-today', 'edit');
  ok(ge.tails === 0 && te.tails === 2 && J(ge.asks) === J(te.asks) && J(ge.res) === J(te.res) && ge.rv === 1 && te.rv === 1,
    `a learned EDIT: the recheck reads ${ge.tails} tails by the synchronous road (RED today's form, in a copy: ${te.tails}); the asks and the answer ${J(ge.res)} today's, one version written`, { ge, te });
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

console.log('⑤ THE REDRAW\'s WAIT (r10361): a write to the conversation inside it — the thread read whole; the row removed inside it — nothing redrawn');
{
  // the room that holds a thread with a reply (the fake's seeded threads, the same in every world); the woken-for message planted there,
  // recalled, so the recheck's redraw asks where it stands — the read of THAT room's newest records held by the suite's seam
  const probe = await world(ENG, 'thread-probe'); const th = threadOf(probe.realT); await probe.eng.stop();
  if (!th) console.log('  ⊘ SKIPPED: NOT FORMED — ⑤: no room of the fake holds a reply (no thread to ask for)');
  else {
    const isPlaces = (c, o) => c === th.conv && o && o.limit === 5000;
    const written = async (E, tag) => {
      const w = await world(E, tag, { conv: th.conv }); w.recall(w.m.vendorId);
      const late = { ...th.reply, vendorId: `${th.conv}-late-reply`, at: w.clock() };
      let placed = false;
      w.afterTail = async (c, o) => { if (!isPlaces(c, o)) return; w.afterTail = null; placed = true; await w.eng.store.appendRecords(A, th.conv, [late]); };
      await w.recheck();
      const tr = await w.eng.threadRead(A, th.conv, th.root);
      const out = { placed, ok: !!(tr && tr.ok), has: !!(tr && Array.isArray(tr.records) && tr.records.some((r) => r && r.vendorId === late.vendorId)), n: tr && tr.records ? tr.records.length : null };
      await w.eng.stop(); return out;
    };
    const g = await written(ENG, 'draw-written'), r = await written(UNHEARD, 'draw-written-red');
    if (!g.placed || !r.placed) console.log(`  ⊘ SKIPPED: NOT FORMED — ⑤ a write inside the redraw's wait: its room was read ${g.placed} / ${r.placed} (its entry stands already)`);
    else ok(g.ok && g.has && r.ok && !r.has, `a reply appended while its room is read for the redraw: the thread read holds it ${g.has} — RED a build that hears no write meanwhile, in a copy: ${r.has} (the entry older than the log)`, { g, r });
    const removed = async (E, tag) => {
      const w = await world(E, tag, { conv: th.conv }); w.recall(w.m.vendorId);
      let placed = false;
      w.afterTail = async (c, o) => { if (!isPlaces(c, o)) return; w.afterTail = null; placed = true; await w.remove(th.conv); };
      await w.recheck();
      const key = `${A}/${th.conv}`, drawn = w.sent.some((m) => m && m.type === 'channels-updated' && m.revised && m.revised[key]);
      const out = { placed, drawn }; await w.eng.stop(); return out;
    };
    const gr = await removed(ENG, 'draw-removed'), rr = await removed(NODRAWCHECK, 'draw-removed-red');
    if (!gr.placed || !rr.placed) console.log(`  ⊘ SKIPPED: NOT FORMED — ⑤ the row removed inside the redraw's wait: its room was read ${gr.placed} / ${rr.placed}`);
    else ok(!gr.drawn && rr.drawn, `the row removed while its room is read for the redraw: a redrawn row pushed ${gr.drawn} — RED without the check after that wait, in a copy: ${rr.drawn} (a row drawn for a conversation that no longer stands)`, { gr, rr });
  }
}

console.log('⑥ THE THREAD INDEX\'s WORK, COUNTED (B-54e3, 主开发 r16155 B): each cause once, who asked, the loop\'s time, what stands');
{
  const LC = require(path.join(REPO, 'src/server/loop-counts.js')), WORDS = require(path.join(REPO, 'src/loop-day-report.js')).THREAD_WORDS;
  const nz = (o) => Object.entries(o).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join(', ');
  const did = async (f) => { LC.take(); const v = await f(); const g = LC.take(), e = g.threadEntries, i = g.threadIndexes; return { v, e: nz(e.why), eb: nz(e.by), i: nz(i.why), ib: nz(i.by), ms: e.ms, max: e.maxMs, warms: g.threadWarmsMax }; };
  const turns = async (until) => { for (let i = 0; i < 400 && !until(); i++) await new Promise((r) => setTimeout(r, 5)); return until(); };
  const AGP = { kind: 'agent', id: 'agent-1', name: 'Worker' }, AG = { ...AGP, groups: [], msgLevelFor: () => 'none' };
  /** a record whose first look stands 40 ms, as a slow view of it does */
  const standing = (r) => { const id = r.vendorId; let stood = false; Object.defineProperty(r, 'vendorId', { enumerable: true, configurable: true, get() { if (!stood) { stood = true; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40); } return id; } }); };
  const run = async (E0, tag) => {
    const w = await world(E0, tag), E = w.eng, st = E.store, th = threadOf(w.realT), o = {};
    const rec = (conv, id, over = {}) => ({ ...w.m, convId: conv, vendorId: id, ...over });
    const read = (conv = OPS, more = {}) => E.messagesAsync(A, conv, more);
    const oldest = (n) => ({ at: Math.min(...w.realT(A, OPS, { limit: 5000 }).map((r) => Number(r.at) || Infinity)) - n });
    o.first = await did(() => read()); o.again = await did(() => read());
    o.append = await did(async () => { await st.appendRecords(A, OPS, [rec(OPS, 'counted-late', { at: w.clock() })]); return read(); });
    const bare = w.realT(A, OPS, { limit: 40 }).find((r) => r && r.vendorId && !r.threadKey && !r.root && r.kind !== 'system');
    o.place = await did(async () => { const x = await st.widenPlaces(A, OPS, [{ vendorId: bare.vendorId, threadKey: 'omt_counted' }], { src: 'walk' }); await read(); await turns(() => w.sent.some((m) => m && m.threads && m.threads[`${A}/${OPS}`])); return x.widened.length; });
    o.older = await did(async () => { await st.prependRecords(A, OPS, [rec(OPS, 'counted-older', oldest(1000))]); return read(); });
    o.loadOlder = await did(async () => { await st.prependRecords(A, OPS, [rec(OPS, 'counted-older-2', oldest(1000))]); return E.loadOlder(A, OPS, { before: w.clock() + 1000, limit: 1 }); });
    o.scrolled = await did(async () => { await st.prependRecords(A, OPS, [rec(OPS, 'counted-older-3', oldest(1000))]); return read(OPS, { before: w.clock() + 1000, limit: 1 }); });
    await read(th.conv);
    for (const [k, agent] of [['thread', false], ['threadAgent', true]]) o[k] = await did(async () => { await st.appendRecords(A, th.conv, [rec(th.conv, `counted-${k}`, { at: w.clock() })]); return E.threadRead(A, th.conv, th.root, { agent }); });
    o.name = await did(async () => { await E.setAlias(A, String(w.m.author.id), 'Made-up Name'); await read(); });
    o.linked = await did(async () => { await w.relink(); await read(); });
    o.cleared = await did(async () => { st.rewriteRecords(A, OPS, [w.m.vendorId], (r) => ({ ...r })); await read(); });
    o.trim = await did(async () => {
      const t = st.trim(A, OPS, { days: 36500, maxRecords: 1, floorDays: 0 });
      w.afterTail = async (c, opt, r) => { if (c !== OPS || !opt || opt.limit !== 5000) return; w.afterTail = null; standing(r.records[0]); };
      await read(); return t.removed;
    });
    await st.index.update(() => { for (let k = 0; k < 32; k++) st.index.entry(A, `c${k}`); });
    for (let k = 0; k < 32; k++) await st.appendRecords(A, `c${k}`, [rec(`c${k}`, `r${k}`)]);
    o.many = await did(async () => { for (let k = 0; k < 32; k++) await read(`c${k}`); }); o.standing = E.threadIxStanding();
    o.pushed = await did(() => read());
    await E.stop();
    // an entry of three records: a page with a record outside it, a window's and an agent's; the chips of a thread nobody has read
    const s = await world(E0, `${tag}-three`, { limits: { records: 3 } }), S = s.eng, all = s.realT(A, OPS, { limit: 40 });
    const plain = all.find((r) => r && r.vendorId && !r.threadKey && !r.root && r.kind !== 'system');
    o.chips = await did(async () => { await S.store.widenPlaces(A, OPS, [{ vendorId: plain.vendorId, threadKey: 'omt_chips' }], { src: 'walk' }); return turns(() => S.threadIxStanding().entries === 1 && s.sent.some((m) => m && m.type === 'channels-updated' && m.threads)); });
    const old = all[all.length - 4], back = () => S.messagesAsync(A, OPS, { before: Number(old.at), beforeId: old.vendorId, limit: 2 });
    await S.messagesAsync(A, OPS, { limit: 2 });
    o.page = await did(back); o.pageAgain = await did(back);
    await S.setReach(A, OPS, { principal: AGP, level: 'visible' });
    o.agent = await did(async () => ((await S.readForAsync(AG, A, OPS, { limit: 10 })).records || []).length);
    await S.stop(); return o;
  };
  const g = await run(ENG, 'counts');
  ok(g.first.e === 'first 1' && g.first.eb === 'page 1' && g.first.i === 'entry 1' && g.first.ib === 'page 1' && !g.again.e && !g.again.i, `a conversation never read, asked for by a window's page: one entry («${g.first.e}», by ${g.first.eb}) and one index («${g.first.i}»); asked again, neither («${g.again.e || g.again.i || 'nothing'}»)`, { first: g.first, again: g.again });
  ok(!g.page.e && g.page.i === 'page 1' && g.page.ib === 'older 1' && g.pageAgain.i === 'page 1' && g.agent.v > 3 && !g.agent.e && g.agent.i === 'page 1' && g.agent.ib === 'agent 1', `a page with a record outside the entry: the index alone, for that page, and again when it is asked again («${g.page.i}», by ${g.page.ib}); an agent's: by ${g.agent.ib}`, { page: g.page, again: g.pageAgain, agent: g.agent });
  ok(g.many.e === 'first 32' && g.standing.entries === 32 && g.standing.records === 32 && g.pushed.e === 'pushed-out 1', `32 more conversations: «${g.many.e}», ${g.standing.entries} entries of ${g.standing.records} records stand, and the first one was pushed out («${g.pushed.e}»)`, { many: g.many, standing: g.standing, pushed: g.pushed });
  ok(!g.append.e && g.append.i === 'append 1' && g.place.v === 1 && !g.place.e && g.place.i === 'place 1', `a message appended, a place widened: the index alone, each by its name («${g.append.i}», «${g.place.i}»)`, { append: g.append, place: g.place });
  ok(!g.older.e && g.older.i === 'older-page 1' && g.older.ib === 'page 1' && !g.loadOlder.e && g.loadOlder.i === 'older-page 1' && g.loadOlder.ib === 'older 1' && !g.scrolled.e && g.scrolled.i === 'older-page 1' && g.scrolled.ib === 'older 1', `an older page landed: the index alone («${g.older.i}», by ${g.older.ib}; asked by the older page itself: ${g.loadOlder.ib}; by a page scrolled back to: ${g.scrolled.ib})`, { older: g.older, loadOlder: g.loadOlder, scrolled: g.scrolled });
  ok(g.name.e === 'name-given 1' && g.linked.e === 'account-changed 1' && g.cleared.e === 'cleared 1' && g.trim.v > 0 && g.trim.e === 'trim 1', `a name given («${g.name.e}»), the account signed in again («${g.linked.e}»), the log written anew («${g.cleared.e}»), a trim («${g.trim.e}»)`, { name: g.name, linked: g.linked, cleared: g.cleared, trim: g.trim });
  ok(!g.thread.e && g.thread.ib === 'thread 1' && !g.threadAgent.e && g.threadAgent.ib === 'agent 1' && g.chips.v === true && g.chips.e === 'first 1' && g.chips.eb === 'chips 1', `one thread read: by ${g.thread.ib}, an agent's: by ${g.threadAgent.ib}; the chips of a thread nobody has read: by ${g.chips.eb}`, { thread: g.thread, threadAgent: g.threadAgent, chips: g.chips });
  ok(g.trim.ms >= 39 && g.trim.max >= 39 && g.trim.max <= g.trim.ms && g.first.ms >= 0 && g.first.max !== null, `a record whose view stands 40 ms is in its entry's time (${Math.round(g.trim.ms)} ms, the longest ${Math.round(g.trim.max)})`, { ms: g.trim.ms, max: g.trim.max });
  { const w = await world(ENG, 'counts-redraw'); w.edit(w.m.vendorId, 'Made-up words, edited'); const r = await did(() => w.recheck()); await w.eng.stop();
    ok(r.eb === 'redraw 1' && r.warms === 1 && r.ib === 'redraw 1', `a revised row drawn again: its entry and index by ${r.eb}, ${r.warms} log read at once`, r); }
  const r1 = await run(overPlaces(anchored(PL_SRC, 'goneWhy.delete(k); goneWhy.set(k, why);', 'goneWhy.delete(k);', 'why an entry went not kept'), 'counts-no-why'), 'counts-red-1');
  ok(['pushed', 'name', 'linked', 'cleared', 'trim'].every((k) => r1[k].e === 'first 1'), `RED (why an entry went not kept): every build is «${r1.trim.e}»`, r1);
  const r2 = await run(overPlaces(anchored(PL_SRC, " e.why = w.kind === 'prepend' ? 'older-page' : w.kind;", '', 'a write that does not name itself'), 'counts-unnamed'), 'counts-red-2');
  ok(r2.append.i === 'entry 1' && r2.place.i === 'entry 1' && r2.older.i === 'entry 1', `RED (a write that does not name itself): «${r2.append.i}», «${r2.place.i}», «${r2.older.i}»`, r2);
  const r3 = await run(MC.load(ENG_REL, anchored(anchored(ENG_SRC, "places.dropAccount(adapterId, 'name-given')", "places.dropAccount(adapterId, 'name given')", 'a mistyped cause'), "pg.records, before === null || before === undefined ? 'page' : 'older')", 'pg.records)', 'a window\'s page that does not say so'), 'counts-mistyped'), 'counts-red-3');
  ok(r3.first.eb === 'other 1' && r3.scrolled.ib === 'other 1', `RED (a window's page that does not say so): by «${r3.first.eb}», never the page's`, { first: r3.first, scrolled: r3.scrolled });
  ok(r3.name.e === 'other 1', `RED (a mistyped cause): counted as «${r3.name.e}», never lost in silence`, r3.name);
  // who asks: every call of the three doors hands a word of the list, and every word of the list is handed somewhere
  const src = [ENG_SRC, ...['outbound', 'access'].map((x) => fs.readFileSync(path.join(REPO, `src/server/channels-${x}.js`), 'utf8'))].join('\n');
  const asked = src.split('\n').filter((l) => /\b(?:places\.placesFor|pageFacts|windowPage)\(/.test(l) && !/\bfunction (?:pageFacts|windowPage)\(/.test(l)).map((l) => l.trim());
  /** the words one call hands; ['by'] = it hands its own asker's on; none = nothing said */
  const wordsOf = (l) => { const m = /\bwindowPage\(.*, (?:before === null \|\| before === undefined \? )?('[a-z-]+'(?: : '[a-z-]+')?)\)/.exec(l) || /\{ by: (?:agent \? )?('[a-z-]+'(?: : '[a-z-]+')?)[, ]/.exec(l); if (!m) return /\{ by[, ]/.test(l) ? ['by'] : []; const two = /\} : \{ by: ('[a-z-]+')[, ]/.exec(l); return [...m[1].split(' : '), ...(two ? [two[1]] : [])].map((x) => x.slice(1, -1)); };   // «agent ? { by: 'agent', … } : { by: 'thread' }» hands two
  const judge = (list) => list.every((l) => { const ws = wordsOf(l); return ws.length > 0 && ws.every((x) => x === 'by' || WORDS.by.includes(x)); });
  const own = (/const wordOf = \(o\) => \(o\.page \? '([a-z-]+)' : '([a-z-]+)'\);/.exec(PL_SRC) || []).slice(1);   // told when it lands: the module's own two
  const handed = [...new Set([...asked.flatMap(wordsOf).filter((x) => x !== 'by'), ...own])].sort();
  ok(asked.length === 14 && judge(asked) && J(handed) === J(WORDS.by.filter((x) => x !== 'other').sort()) && !judge([...asked, 'await places.placesFor(rec.id, convId);']), `who asks: ${asked.length} calls of the three doors, each with its word; every word of the list is handed (${handed.join(', ')})`, { asked: asked.map((l) => [wordsOf(l), l.slice(0, 120)]), handed });
}

console.log('⑦ THE READS OF A CONVERSATION\'s FILES THAT HOLD THE LOOP, COUNTED (B-54e3, 主开发 r16194): a set made / the log read / the side log\'s window / the side log for a page');
{
  const LC = require(path.join(REPO, 'src/server/loop-counts.js')), KINDS = require(path.join(REPO, 'src/loop-day-report.js')).LOG_READS;
  const ST_REL = 'src/channel-store.js', ST_SRC = fs.readFileSync(path.join(REPO, ST_REL), 'utf8');
  const did = async (f) => { LC.take(); const v = await f(), g = LC.take(); return { v, n: KINDS.map((r) => g[`${r}Reads`]).join('/'), read: g.logReadReads, page: g.sidePageReads, ms: g.logSetMs, max: g.logSetMaxMs }; };
  const w = await world(ENG, 'counts-reads'), E = w.eng, st = E.store, o = {};
  const rec = (conv, id) => ({ ...w.m, convId: conv, vendorId: id, at: w.clock(), threadKey: null, root: null, replyTo: null });
  // a log whose every open stands 40 ms, while f runs
  const slow = async (f) => { const real = fs.promises.open; fs.promises.open = async (p, ...a) => { if (String(p).includes(ANN)) await new Promise((r) => setTimeout(r, 40)); return real(p, ...a); }; try { return await f(); } finally { fs.promises.open = real; } };
  o.known = await did(async () => (await st.appendRecords(A, ANN, [{ ...rec(ANN, 'read-0'), at: w.clock() - 2 * 86400e3 }])).appended);
  const cut = st.trim(A, ANN, { days: 1, maxRecords: 1e6, floorDays: 0 }).removed;   // that one is past the day: the log is written anew, its set goes with it
  o.first = await did(() => slow(async () => (await st.appendRecords(A, ANN, [rec(ANN, 'read-1')])).appended)); o.next = await did(async () => (await st.appendRecords(A, ANN, [rec(ANN, 'read-2')])).appended);
  const bare = w.realT(A, OPS, { limit: 40 }).find((r) => r && r.vendorId && !r.threadKey && !r.root && r.kind !== 'system');
  const wide = (await st.widenPlaces(A, OPS, [{ vendorId: bare.vendorId, threadKey: 'omt_read' }], { src: 'walk' })).widened.length;   // OPS has a side log from here on
  o.page = await did(async () => (await E.messagesAsync(A, OPS, {})).length); o.unread = await did(() => (st.countSince(A, OPS, 0) > 0 ? 1 : 0)); o.one = await did(() => (st.findRecord(A, OPS, bare.vendorId) ? 1 : 0)); o.oldest = await did(() => (st.oldestRecord(A, OPS) ? 1 : 0));
  await E.stop();
  ok(o.known.v === 1 && o.known.n === '0/0/0/0' && cut === 1 && o.first.v === 1 && o.first.n === '1/0/0/0' && o.next.v === 1 && o.next.n === '0/0/0/0', `in the hub's engine: a message into a log whose set stands reads nothing (${o.known.n}); the first one after its set went makes it once (${o.first.n}); the next one nothing (${o.next.n})`, { o, cut });
  ok(o.first.ms >= 39 && o.first.max >= 39 && o.first.max <= o.first.ms, `a log that stands 40 ms is in the set's time (${Math.round(o.first.ms)} ms, the longest ${Math.round(o.first.max)})`, o.first);
  const onLoop = await world(MC.load(ENG_REL, anchored(ENG_SRC, '() => store.readSideSettled(rec.id, convId, { msgs })', 'async () => store.readSide(rec.id, convId, { msgs })', 'a page that asks the side log on the loop'), 'counts-side-on-loop'), 'counts-side-red');
  await onLoop.eng.store.widenPlaces(A, OPS, [{ vendorId: bare.vendorId, threadKey: 'omt_read' }], { src: 'walk' });
  const rp = await did(async () => (await onLoop.eng.messagesAsync(A, OPS, {})).length); await onLoop.eng.stop();
  ok(wide === 1 && o.page.v > 0 && o.page.n === '0/0/0/0' && rp.v > 0 && rp.n === '0/0/0/1', `a window's page of a conversation with a side log reads neither file on the loop (${o.page.n}) — RED a page that asks the side log there: ${rp.n}`, { wide, page: o.page, rp });
  ok(['unread', 'one', 'oldest'].every((k) => o[k].v === 1 && o[k].n === '0/1/0/0'), `the unread counted anew, one message by its id, the oldest one: one read of the log each (${o.unread.n}, ${o.one.n}, ${o.oldest.n})`, { unread: o.unread, one: o.one, oldest: o.oldest });
  // the hub started again over the same folder: nothing of any conversation is in memory
  const again = async (S, tag) => {
    const dir = path.join(ROOT, `counts-reads-${tag}`); fs.cpSync(path.join(w.dataDir, 'channels'), dir, { recursive: true });
    const s = S.createChannelStore({ dir, log: quiet, onLoopRead: LC.read }), r = {};
    r.first = await did(async () => (await s.appendRecords(A, OPS, [rec(OPS, 'read-3')])).appended); r.next = await did(async () => (await s.appendRecords(A, OPS, [rec(OPS, 'read-4')])).appended);
    r.copy = await did(async () => (await s.appendRecords(A, OPS, [{ ...rec(OPS, 'read-3'), threadKey: 'omt_copy' }])).widened.length); r.copy2 = await did(async () => (await s.appendRecords(A, OPS, [{ ...rec(OPS, 'read-4'), threadKey: 'omt_copy' }])).widened.length);
    r.side = await did(() => s.readSide(A, OPS, { msgs: new Set(['read-3']) }).length);
    r.unread = await did(() => (s.countSince(A, OPS, 0) > 0 ? 1 : 0));
    const s2 = S.createChannelStore({ dir, log: quiet, onLoopRead: LC.read }); r.cold = await did(() => (s2.findRecord(A, OPS, 'read-4') || {}).threadKey);   // and once more over the same files, a message asked first
    r.none = await did(async () => (await s.appendRecords(A, 'made-up-room', [rec('made-up-room', 'read-5')])).appended + s.readSide(A, 'made-up-room', {}).length);
    return r;
  };
  const g = await again(require(path.join(REPO, ST_REL)), 'again');
  ok(g.first.n === '1/0/0/0' && g.next.n === '0/0/0/0' && g.copy.v === 1 && g.copy.n === '0/0/0/0' && g.copy2.v === 1 && g.copy2.n === '0/0/0/0' && g.cold.v === 'omt_copy' && g.cold.n === '0/1/1/0' && g.side.v === 1 && g.side.n === '0/0/0/1' && g.unread.v === 1 && g.unread.n === '0/1/0/0' && g.none.v === 1 && g.none.n === '0/0/0/0',
    `after a start: the first message makes the set (${g.first.n}), the next nothing (${g.next.n}); a copy that names a thread, the first (${g.copy.n}) and the next (${g.copy2.n}): the side log's keys and the places are read off the loop; one message asked for before anything else: the log, and the side log for its place (${g.cold.n}); one message's side lines (${g.side.n}); the unread counted anew (${g.unread.n}); a conversation with no file yet: ${g.none.n}`, g);
  const r1 = await again(MC.load(ST_REL, anchored(ST_SRC, "          if (set.size) loopRead('logSet', t0);\n", '', 'a set made and not told'), 'counts-set-untold'), 'red');
  ok(r1.first.v === 1 && r1.first.n === '0/0/0/0' && r1.unread.n === '0/1/0/0', `RED (a set made and not told): the first message reads ${r1.first.n}`, r1);
  const r2 = await again(MC.load(ST_REL, anchored(ST_SRC, 'countSince: toldRead(countSince),', 'countSince,', 'the unread counted anew and not told'), 'counts-unread-untold'), 'red-unread');
  ok(r2.unread.v === 1 && r2.unread.n === '0/0/0/0' && r2.first.n === '1/0/0/0', `RED (the unread counted anew and not told): ${r2.unread.n}`, r2);
  const told = [...ST_SRC.matchAll(/\bloopRead\('(\w+)'/g)].map((m) => m[1]).sort();
  ok(J(told) === J([...KINDS].sort()), `the store tells each kind of the line's list, and no other (${told.join(', ')})`, { told, KINDS });
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
