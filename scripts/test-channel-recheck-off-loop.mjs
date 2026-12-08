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
const H_BLOCK_NEW = "    const kept = keptFor('revisions', rec, '', fresh, t);\n    // ROAD 2 (r10025;";
const H_TAIL_NEW = "      try { const got = await store.readTailSettled(rec.id, convId, { limit: 40 }); tail = got && got.stale ? null : ((got && got.records) || []); } catch { tail = []; }\n      if (tail === null || !standsAs(k, en)) continue;   // a log replaced under both reads, or the row gone / born again / linked again: the next pass asks\n      ens.set(convId, en);\n";
const H_TAIL_OLD = "      try { tail = store.readTail(rec.id, convId, { limit: 40 }) || []; } catch { tail = []; }\n";
const H_PRE_NEW = "      if (!standsAs(`${rec.id}/${convId}`, ens.get(convId))) continue;   // r10252: before the ask (after the last wait) — gone or linked again: never asked\n";
const H_ASK_NEW = "      const ckey = `${rec.id}/${convId}`, en0 = ens.get(convId);\n      if (!standsAs(ckey, en0)) continue;\n";
const H_IDX_NEW = "        if (!standsAs(ckey, en0)) continue;   // r10252: after the index's wait\n";
const H_NOTE_NEW = "        if (!standsAs(ckey, en0)) continue;   // r10252: after the note's wait\n";
const block = (() => { const i = ENG_SRC.indexOf(H_BLOCK_NEW), j = ENG_SRC.indexOf('    for (const k of kept.set) {\n', i); return i >= 0 && j > i ? ENG_SRC.slice(i, j) : null; })();
const todaySrc = anchored(anchored(anchored(anchored(anchored(anchored(ENG_SRC,
  block || '\u0000no block', "    const kept = keptFor('revisions', rec, '', fresh, t);\n", "today's pass: no fresh-entry law"),
  H_TAIL_NEW, H_TAIL_OLD, "today's pass: the synchronous tail"),
  H_PRE_NEW, '', "today's pass: no check before the ask"),
  H_ASK_NEW, '', "today's pass: no check after the vendor's wait"),
  H_IDX_NEW, '', "today's pass: no check after the index's wait"),
  H_NOTE_NEW, '', "today's pass: no check after the note's wait");
const TODAY = MC.load(ENG_REL, todaySrc, 'today-recheck');
// the async form WITHOUT its fresh-entry checks before the ask (after the tail's wait, before each ask) — the read's own red
const NOCHECK = MC.load(ENG_REL, anchored(anchored(ENG_SRC, '      if (tail === null || !standsAs(k, en)) continue;', '      if (tail === null) continue;', 'the tail read without its check'), H_PRE_NEW, '', 'the ask without its check'), 'no-check-recheck');

/** one engine over its own folder: the setup pass stores the fake's two rooms; `woke` plants a woken-for row on OPS's newest message
 *  (the plan asks it first); the seams: `afterTail(convId)` runs after a row's tail read, `staleFor` makes the store say a row's log
 *  was replaced under both reads, `during(vid)` runs while the vendor answers that message; `tails` counts store.readTail calls */
async function world(ENGM, tag) {
  const dataDir = path.join(ROOT, tag); fs.mkdirSync(dataDir, { recursive: true });
  const REVS = path.join(dataDir, 'revisions.json'); fs.writeFileSync(REVS, J({ revisions: {} }));
  const clock = dayClock(), asked = [];
  const w = { asked, clock, afterTail: null, staleFor: null, during: null, counting: false, tails: 0, calls: 0 };
  const registry = CH.createChannelRegistry();
  const fk = FAKE.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'], now: clock, revisionsFile: REVS });
  const mk0 = fk.create;
  fk.create = (record, deps) => { const a = mk0(record, deps); const by = a.revisionOf; a.revisionOf = async (convId, o) => { const vid = o && o.messageId; asked.push(String(vid)); if (w.during) { const d = w.during; w.during = null; await d(String(vid)); } return by(convId, o); }; return a; };
  registry.register(fk);
  const eng = ENGM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, broadcast: () => {}, userTodos: new UserTodoManager({ dataDir, now: clock }), deliver: { deliverToConversation: async () => ({ ok: true }), stashFor: () => ({ stored: true }) }, now: clock, log: quiet, liveSessions: () => [] });
  w.eng = eng;
  const realT = eng.store.readTail, realTS = eng.store.readTailSettled;
  // the count: a synchronous tail read made BY the recheck (its frame on the stack) — the side push's debounced flush, a timer of its
  // own that may run while the pass waits, is not the recheck's read (136a404bd's gate read it as one: today's form counted it too)
  eng.store.readTail = (...a) => { if (w.counting) { w.calls++; if (/\brevisionsPass\b/.test(new Error().stack || '')) w.tails++; } return realT(...a); };
  eng.store.readTailSettled = async (a, c, o) => { const r = await realTS(a, c, o); if (w.afterTail) await w.afterTail(c); return w.staleFor === c ? { records: [], whole: true, stale: true } : r; };
  await eng.pass(A, { force: true });
  w.recOf = () => eng.adapterRecords().adapters.find((r) => r.id === A);
  w.m = realT(A, OPS, { limit: 40 }).filter((r) => r && r.vendorId && r.kind !== 'system').slice(-1)[0];   // the stored record, raw
  await eng.store.index.update(() => { const en = eng.store.index.entry(A, OPS, { create: false }); en.wokeFor = [{ cid: 'agent-1', vid: w.m.vendorId, at: clock(), msgAt: w.m.at }]; });
  w.recall = (vid) => { const j = JSON.parse(fs.readFileSync(REVS, 'utf8')); j.revisions[vid] = { state: 'recalled' }; fs.writeFileSync(REVS, J(j)); };
  w.remove = async (c) => { await eng.store.index.update(() => { const rows = eng.store.index.rows(), k = `${A}/${c}`; eng.store.index.touch(k); delete rows[k]; }); };
  w.reborn = async (c) => { await w.remove(c); await eng.store.index.update(() => { eng.store.index.entry(A, c); }); };
  w.relink = async () => { await eng.store.adapters.update(() => { w.recOf().linkedAt = clock() + 1; }); };
  w.fx = (c, vid) => eng.store.readSide(A, c, { msgs: new Set([vid]) }).filter((x) => x && x.k === 'fx').length;
  w.recheck = async () => { clock.advance(61 * 60e3); const from = asked.length; w.counting = true; w.tails = 0; w.calls = 0; const res = await eng.revisionsPassOf(A); w.counting = false; return { res, asks: asked.slice(from), tails: w.tails, calls: w.calls }; };
  return w;
}

console.log('① THE COUNT AND THE EQUALITY: no tail read on the loop; the asks, the sides and the answer equal to today\'s on a quiet store');
{
  const run = async (E, tag) => { const w = await world(E, tag); w.recall(w.m.vendorId); const r = await w.recheck(); const out = { ...r, fx: w.fx(OPS, w.m.vendorId), m: w.m.vendorId }; await w.eng.stop(); return out; };
  const g = await run(ENG, 'quiet'), t = await run(TODAY, 'quiet-today');
  ok(g.tails === 0 && t.tails >= 2, `the recheck reads ${g.tails} tails by the synchronous road (RED today's form, in a copy: ${t.tails} — one a kept row); calls by any road meanwhile ${g.calls} / ${t.calls}`, { g: [g.tails, g.calls], t: [t.tails, t.calls] });
  ok(g.asks.length > 0 && g.asks.length <= Rev.RECHECK_PER_PASS && J(g.asks) === J(t.asks) && g.asks[0] === g.m && J(g.res) === J(t.res) && g.fx === 1 && t.fx === 1,
    `the vendor's asks the same, in the same order (${g.asks.length}, the woken-for message first), the recall written once, the answer ${J(g.res)} — today's form's`, { g, t });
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
  w.afterTail = async (c) => { if (c !== OPS) return; w.afterTail = null; w.eng.store.appendRecords(A, OPS, [late]); };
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
  f.during = async (vid) => { if (vid === f.m.vendorId) f.eng.store.appendSide(A, OPS, [R.validateSide({ k: 'fx', msg: vid, at: f.clock(), src: 'feed', facts: Rev.recallFacts() }).side]); };
  const fr = await f.recheck();
  ok(fr.asks.includes(f.m.vendorId) && f.fx(OPS, f.m.vendorId) === 1, `a recall the feed wrote while the vendor answered: ${f.fx(OPS, f.m.vendorId)} recall line (the pass reads the sides after the answer)`, fr.res);
  await f.eng.stop();
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
