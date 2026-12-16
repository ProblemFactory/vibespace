#!/usr/bin/env node
// THE HUB's OWN MEMORY, SAID TO A PERSON (主开发 r12251 / r12252; lane hub-loop-stalls; PURE src/hub-memory.js, ORCH
// src/server/hub-memory.js, fed by src/server/memory-sampler.js onReading, wired in server.js). FAST, in-process, stand-ins only.
//   ① THE EPISODE: two samples at or past 80 % of the heap's bound open it, ONE does not; two under 70 % close it; at 90 % ONE update;
//      a new episode only 30 min after the last closed. RED: a copy that opens at one sample.
//   ② THE WORDS: the item names conversations ONLY (no count of characters; the journal keeps ids and counts) and the act the release
//      road makes true (over the budget: close the windows; within it: ending a conversation; the release off: its setting by name).
//      RED: a copy that prints each name's characters.
//   ③ THE ITEM's LIFE (the ORCH over a stand-in For-you store): filed once at the open, edited once at 90 % while open, never edited
//      after the person resolved it, resolved at the close; the switch off ⇒ no item, the journal line stays.
//   ④ THE MARK's WRITE (r12252 (4)): a reading that moved by less than a tenth of the bound since the last LANDED write is not written;
//      a tenth, a band crossed or an hour is. RED: a copy that writes every reading.
//   ⑤ THE NEXT START (HM.endVerdict through the ORCH's boot): no mark (a first start after the update), a clean stop and the SAME run
//      re-executed (pid and process start time equal: the heap bound's execve) say NOTHING; an end that was not a clean stop says so with
//      its last kept reading, «close to its bound» only at or past 90 %, never «out of memory»; another boot id: a machine that has restarted, or another one (r12372 S4);
//      crashedAt: an error of its own; a throwaway hub files no item (its journal says so); the switch off: no item, the journal stays.
//      REDS: a copy with no clean-stop guard; one with no same-run guard; one that calls every reading close to its bound.
//   ⑥ STOP AND CRASH: stoppedAt / crashedAt written at rank 0 (the exit flush lands it); nothing written after.
//   ⑦ THE BOOT OFF THE LISTEN's TURN: boot() returns before the previous mark is read (nothing synchronous at the listen).
//   ⑧ THE WORDS IN THREE LANGUAGES: every key the PURE module files is in src/lib/i18n-zh.js and src/lib/i18n-ja.js.
//   ⑨ THE WIRING (server.js / the sampler): the census hands onReading; boot after the sampler starts; stop before the clean
//      shutdown's beginExit; crash before the crash road's beginExit.
//   主开发 r12896 — the neighbours the train moves, each through the REAL module (the heavy leg of law (a) is test-boot-loop-hold's ④b):
//   ⑩ THROUGH THE REAL FOR-YOU LIST (src/user-todos.js on a scratch data folder, the real store writer): ONE item at the open, the
//      nine-tenths words in place under its id, retired at the close (so on disk); a HELD list (a folder where the file is: its read
//      fails) refuses both filings and the engine keeps no id; an item a previous run left open, read back by the next start's list,
//      is retired at the boot. (5) a later start's episode 1 has the same key: it reopens the settled item IN PLACE (same id, open,
//      created now, the new words) whether the hub or the person settled it; an item the person CLEARED is never reopened — a new item.
//   ⑪ THE RELEASE's WIRING AS server.js WRITES IT: its text read from server.js and run with the real src/server/history-release.js
//      over an activeSessions map — the fields the engine reads (on, envHeld, budget, resident), and the act's words through the
//      engine. REDS: a copy with a renamed export (the act falls to the setting's words); a copy whose census names its weight otherwise.
//   ⑫ A REAL READING: src/server/memory-sampler.js's own reading object, handed on as server.js hands it — the engine reads its
//      heapUsed, heapLimit and rss (its mark). RED: a copy that names the bound otherwise — the engine reads nothing.
// Run: node scripts/test-hub-memory.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const HM = require(path.join(REPO, 'src/hub-memory.js'));
const ORCH = require(path.join(REPO, 'src/server/hub-memory.js'));
const M = mutantCopies('hub-memory', REPO);
const { ok, report } = checker();
const SRC = fs.readFileSync(path.join(REPO, 'src/hub-memory.js'), 'utf8');
const built = (fn, what) => { try { return fn(); } catch (e) { console.log(`  · the red copy ${what} is not built — ${String((e && e.message) || e).split('\n')[0].slice(0, 160)}`); return null; } };
const red = (from, to, what, tag) => built(() => M.load('src/hub-memory.js', anchored(SRC, from, to, what), tag), what);
const G = 2 ** 30, LIMIT = 4 * G, MIN = 60 * 1000;
const at = (frac) => ({ heapUsed: Math.round(frac * LIMIT), heapLimit: LIMIT, rss: 6 * G });

try {
  // ═══ ① the episode ═══
  console.log('① THE EPISODE — two samples past 80 % open it, two under 70 % close it, one update at 90 %, a 30-minute gap');
  const run = (H, fracs, step = MIN, t0 = 0) => { let s = null; const ev = []; fracs.forEach((f, k) => { const r = H.episodeStep(s, { used: f * LIMIT, limit: LIMIT, at: t0 + k * step }); s = r.state; if (r.open) ev.push(`open@${k}`); if (r.urgent) ev.push(`urgent@${k}`); if (r.close) ev.push(`close@${k}`); }); return { ev: ev.join(' '), s }; };
  const e1 = run(HM, [0.5, 0.85, 0.6, 0.85, 0.86, 0.95, 0.97, 0.72, 0.65, 0.66, 0.85, 0.85]);
  ok(e1.ev === 'open@4 urgent@5 close@9', `one sample past 80 % opens nothing; two do (sample 4); ONE update at 90 %; two under 70 % close it; the gap holds the next two highs shut — ${e1.ev}`, e1.ev);
  const e2 = run(HM, [0.85, 0.85, 0.6, 0.6, ...Array(31).fill(0.5), 0.85, 0.85]);
  ok(e2.ev === 'open@1 close@3 open@36', `a new episode opens again once 30 minutes passed after the close — ${e2.ev}`, e2.ev);
  const R1 = red('    if (s.hi >= OPEN_SAMPLES && Number(at) - s.closedAt >= GAP_MS) {', '    if (s.hi >= 1 && Number(at) - s.closedAt >= GAP_MS) {', 'opens at one sample', 'one-sample');
  const r1 = R1 ? run(R1, [0.5, 0.85, 0.6]) : { ev: null };
  ok(!!R1 && r1.ev.startsWith('open@1'), `RED (a copy that opens at one sample): ${r1.ev}`, r1.ev);

  // ═══ ② the words ═══
  console.log('② THE WORDS — names only; the act the release road makes true');
  const sessions = [['c-1', { name: 'Big refactor' }], ['c-2', { name: 'Docs pass' }], ['c-3', { webuiName: 'Night run' }], ['c-4', { name: 'Tiny' }]];
  const W = { 'c-1': 41000000, 'c-2': 9000000, 'c-3': 22000000, 'c-4': 0 };
  const weightOf = (s) => W[Object.entries(Object.fromEntries(sessions)).find(([, x]) => x === s)[0]];
  const heavy = HM.heaviest(sessions, weightOf);
  ok(heavy.map((h) => h.id).join(',') === 'c-1,c-3,c-2' && heavy[1].name === 'Night run', `the heaviest three by the kept weight, a conversation weighing nothing left out: ${heavy.map((h) => `${h.id}=${h.name}`).join(', ')}`, heavy);
  const acts = ['close', 'end', 'setting'].map((a) => HM.heapItem({ used: 0.83 * LIMIT, limit: LIMIT, heavy, act: a }));
  const noCounts = acts.every((it) => !/41000000|22000000|9000000|\b41\b|million/i.test(it.text + it.detail));
  ok(noCounts && acts[0].detail.includes('Big refactor, Night run, Docs pass'), `the item names the conversations and no count of characters: «${acts[0].detail.split('\n')[1]}»`, acts[0].detail);
  ok(/Close the windows/.test(acts[0].detail) && /ending a conversation/.test(acts[1].detail) && /Let go of chat histories off screen/.test(acts[2].detail),
    'the acts\' words: close the windows (ten minutes off screen lets the history go); ending a conversation; the release off ⇒ its setting by name (which act, by ②b)');
  const urgentItem = HM.heapItem({ used: 0.93 * LIMIT, limit: LIMIT, heavy, act: 'close', urgent: true });
  ok(/close to its bound: 93%/.test(urgentItem.text) && /at 83% of its bound/.test(acts[0].text), `the head: «${acts[0].text}» / at 90 %: «${urgentItem.text}»`);
  const R2 = red('const namesOf = (heavy) => (heavy || []).map((h) => h.name).join', 'const namesOf = (heavy) => (heavy || []).map((h) => `${h.name} (${h.chars})`).join', 'names with their counts', 'counts');
  const r2 = R2 ? R2.heapItem({ used: 0.83 * LIMIT, limit: LIMIT, heavy, act: 'close' }) : null;
  ok(!!r2 && /41000000/.test(r2.detail), 'RED (a copy that prints each name\'s characters): the count shows', r2 && r2.detail);
  ok(/c-1 41000000/.test(HM.heapLine({ episode: 1, used: 0.83 * LIMIT, limit: LIMIT, heavy, filed: 'filed' })) && !/Big refactor/.test(HM.heapLine({ episode: 1, used: 0.83 * LIMIT, limit: LIMIT, heavy, filed: 'filed' })), 'the journal line: ids and counts, never a name');

  // ═══ ②b 主开发 r12372 M-A, S1, S2: the act named is TRUE for the conversations it names — the release's OWN bar decides ═══
  console.log('②b M-A (r12372): «close» only where closing the window lets weight go; else «end»; the names follow the act — against the REAL release order');
  {
    const SHOWN = require(path.join(REPO, 'src/shown-clock.js'));
    const T0 = 5_000_000_000;
    const mk = (name, ring, chars) => ({ name, _ring: ring, _w: chars, _historyLoaded: true, _shown: { by: new Set(['page']), endAt: 0 } });
    const wOf = (s) => s._w;
    const barReal = (s) => SHOWN.letGoBar(s, T0, { ringOk: s._ring === true, weight: s._w });
    const HR = require(path.join(REPO, 'src/server/history-release.js'));
    const freeReal = (s) => HR.freeAt(s, T0, { ringOk: s._ring === true, weight: s._w });   // r12379 (1): the product's own reading of the same judge with the page set aside
    const ringOk = (s) => s._ring === true;
    const closeAll = (list) => { for (const [, s] of list) { s._shown.by = new Set(); s._shown.endAt = T0 - 11 * MIN; } };
    const rel = { on: true, budget: 100, resident: 150 };
    const noRing = [['n1', mk('Long A', false, 60)], ['n2', mk('Long B', false, 50)], ['n3', mk('Long C', false, 40)]];
    const wNo = HM.weighed(noRing, wOf, barReal, freeReal);
    const aNo = HM.actOf(rel, wNo);
    ok(aNo === 'held' && wNo.every((c) => c.bar === 'harness'), `three long conversations of a harness with NO ring over the budget: the act is «${aNo}» (end a conversation), never «close» (their bars: ${wNo.map((c) => c.bar).join(', ')})`, wNo);
    closeAll(noRing);
    const planNo = SHOWN.releaseOrder(noRing.map(([, s]) => s), T0, { budget: 100, weightOf: wOf, ringOk });
    ok(planNo.order.length === 0 && planNo.stop === null, `…and the REAL releaseOrder agrees: their windows closed and ten minutes past, it lets go of none (${planNo.order.length})`, planNo);
    const RA = red("  return closable >= over ? 'close' : 'held';", "  return 'close';", 'the resident-only choice', 'resident-only');
    ok(!!RA && RA.actOf(rel, HM.weighed(noRing, wOf, barReal, freeReal)) === 'close', 'RED (the tip\'s resident-only choice): «close» is said for three conversations of a harness with no ring — closing them would free nothing');
    const mixed = [['r1', mk('Ring A', true, 60)], ['r2', mk('Ring B', true, 30)], ['n4', mk('Plain', false, 50)]];
    const wMix = HM.weighed(mixed, wOf, barReal, freeReal);
    const aMix = HM.actOf({ on: true, budget: 100, resident: 140 }, wMix);   // over by 40; a page alone holds 90 of it
    const named = HM.namedFor(aMix, wMix).map((c) => c.name);
    ok(aMix === 'close' && named.join(',') === 'Ring A,Ring B', `conversations a page alone holds carry what stands over: «close», naming only them (${named.join(', ')}), never the heavier one with no ring — the names follow the act`, { aMix, named });
    closeAll(mixed);
    const planMix = SHOWN.releaseOrder(mixed.map(([, s]) => s), T0, { budget: 100, weightOf: wOf, ringOk });
    ok(planMix.order.map((s) => s.name).sort().join(',') === 'Ring A,Ring B', `…and the REAL releaseOrder, their windows closed, lets go of exactly the named ones (${planMix.order.map((s) => s.name).join(', ')})`, planMix.order.map((s) => s.name));
    const few = [['r3', mk('Ring small', true, 10)], ['n5', mk('Plain big', false, 120)]];
    ok(HM.actOf({ on: true, budget: 100, resident: 130 }, HM.weighed(few, wOf, barReal, freeReal)) === 'held', '«close» only when what a page alone holds covers what stands over (10 of 30 over: «end a conversation»)');
    ok(HM.actOf({ on: false, envHeld: true }) === 'service' && /service's own environment keeps the release/.test(HM.ACT_WORDS.service) && !/off in Settings/.test(HM.ACT_WORDS.service)
      && HM.actOf({ on: false }) === 'setting' && HM.actOf({ on: true, budget: 100, resident: 50 }, wMix) === 'end',
      'S1: the release held off by the service\'s environment says THAT (never «off in Settings»); off in Settings names its setting; within the budget «end»');
    // r12379 (1): a ring conversation SHOWN and RUNNING (or asking) reads «shown» first — nothing but a page does NOT hold it: not counted, not named
    const busy = [['b1', { ...mk('Shown and running', true, 60), _isStreaming: true }], ['b2', mk('Plain', false, 50)]];
    const wBusy = HM.weighed(busy, wOf, barReal, freeReal);
    const aBusy = HM.actOf({ on: true, budget: 100, resident: 110 }, wBusy);
    ok(wBusy.find((c) => c.name === 'Shown and running').bar === 'shown' && !wBusy.find((c) => c.name === 'Shown and running').free && aBusy === 'held' && !HM.namedFor('close', wBusy).length,
      `r12379 (1): a conversation shown AND running reads «shown» but is not held by a page alone — not counted, not named: «${aBusy}»`, wBusy);
    const RB = red("  const closable = (Array.isArray(convs) ? convs : []).filter((c) => c.free === true)", "  const closable = (Array.isArray(convs) ? convs : []).filter((c) => ['shown', 'attaching', 'recent', 'old-page'].includes(c.bar))", 'the first reason taken for the only one', 'first-reason');
    ok(!!RB && RB.actOf({ on: true, budget: 100, resident: 110 }, wBusy) === 'close', 'RED (5ed6a8867\'s choice: the bar\'s first reason, «shown»): «close» for a conversation whose turn runs — its window closed, nothing is let go');
    const rt = HM.heapItem({ used: 0.83 * LIMIT, limit: LIMIT, heavy, act: 'held', readAt: 1_800_000_000_000 });
    ok(/were read at 2027-01-15 08:00 UTC; this item is not redrawn/.test(rt.detail), `S2: the act's line says when it was read («${rt.detail.split('\n').pop()}»)`, rt.detail);
  }

  // ═══ ③ the item's life (ORCH) ═══
  console.log('③ THE ITEM\'s LIFE — filed at the open, edited once at 90 % while open, resolved at the close; the switch off');
  function storeOf() {
    const items = [];
    return { items, add(key, o) { const ex = items.find((i) => i.sessionKey === key && i.itemKey === o.itemKey && !i.clearedAt); if (ex) { if (ex.status !== 'open') { ex.status = 'open'; ex.reopened = (ex.reopened || 0) + 1; } ex.text = o.text; ex.detail = o.detail; ex.edits = (ex.edits || 0) + 1; return { id: ex.id }; } const it = { id: `ut-${items.length + 1}`, sessionKey: key, status: 'open', ...o, edits: 0 }; items.push(it); return { id: it.id }; },
      get(id) { return items.find((i) => i.id === id) || null; }, setStatus(id, st) { const i = items.find((x) => x.id === id); if (i) i.status = st; }, idsWhere(p) { return items.filter((i) => p(i)).map((i) => i.id); } };
  }
  function hubOf({ store = storeOf(), prev = null, self = { pid: 41, starttime: 900, bootId: 'boot-A' }, throwaway = false, fileHeapItem = HM.FILE_HEAP_ITEM, fileEndItem = HM.FILE_END_ITEM, sess = sessions, proc = null, wire = null } = {}) {
    const lines = [], writes = []; let clock = 1_000_000;
    const writer = () => ({ dirty: (f, o) => { writes.push({ rank: o.rank, doc: JSON.parse(o.produce()) }); if (o.onWritten) o.onWritten(true); } });
    const h = ORCH.create({ dataDir: '/nowhere', getUserTodos: () => store, sessions: () => sess, weightOf, releaseState: () => ({ on: true, budget: 100, resident: 150 }), ...(wire || {}), writer,   // wire (⑪): server.js's own sessions / weightOf / barOf / freeOf / releaseState
      log: { log: (l) => lines.push(l), warn: (l) => lines.push(l) }, now: () => clock, readText: async () => { if (prev == null) throw Object.assign(new Error('no such file'), { code: 'ENOENT' }); return JSON.stringify(prev); },
      procFacts: proc || (async () => self), throwaway, fileHeapItem, fileEndItem, schedule: (fn) => setImmediate(fn) });
    return { h, store, lines, writes, tick: (frac, ms = MIN) => { clock += ms; return h.onReading(at(frac)); }, setClock: (t) => { clock = t; }, now: () => clock };
  }
  {
    const X = hubOf(); await X.h.boot();
    for (const f of [0.5, 0.85, 0.86]) X.tick(f);
    const it = X.store.items.find((i) => i.sessionKey === HM.ITEM_KEY);
    X.tick(0.92); X.tick(0.95);
    const edits = it ? it.edits : null;
    X.tick(0.6); X.tick(0.6);
    ok(!!it && X.store.items.filter((i) => i.sessionKey === HM.ITEM_KEY).length === 1 && edits === 1 && it.status === 'done' && /close to its bound/.test(it.text),
      `ONE item filed at the open, edited ONCE at 90 % (${edits}), resolved at the close (${it && it.status})`, it);
    ok(X.lines.some((l) => /^\[memory\] the hub's heap is at 86% .*episode 1; the heaviest loaded histories c-1 41000000/.test(l)) && X.lines.some((l) => /episode 1 ends/.test(l)), 'the journal: the open by ids and counts, the close', X.lines);
    const Y = hubOf(); await Y.h.boot();
    Y.tick(0.85); Y.tick(0.85);
    const yi = Y.store.items.find((i) => i.sessionKey === HM.ITEM_KEY); yi.status = 'done';   // the person resolved it
    Y.tick(0.95);
    ok(yi.edits === 0 && !yi.reopened && yi.status === 'done', 'an item the person resolved is never edited or reopened by the 90 % update', yi);
    // r12372 S3: at most ONE heap item in six hours — an episode inside the span says its journal line only
    const S = hubOf(); await S.h.boot();
    S.tick(0.85); S.tick(0.85); S.tick(0.6); S.tick(0.6);
    S.tick(0.85, 40 * MIN); S.tick(0.85);
    const n2 = S.store.items.filter((i) => i.sessionKey === HM.ITEM_KEY).length;
    S.tick(0.6); S.tick(0.6);
    S.tick(0.85, 6 * 60 * MIN); S.tick(0.85);
    const n3 = S.store.items.filter((i) => i.sessionKey === HM.ITEM_KEY).length;
    ok(n2 === 1 && n3 === 2 && S.lines.some((l) => /episode 2; .*not filed \(one item in six hours/.test(l)), `S3: a second episode forty minutes later files no item (its journal line says why); one six hours later does (${n2} → ${n3})`, S.lines.filter((l) => /episode/.test(l)));
    // r12379 (2): THE SPAN NEVER SILENCES NINE TENTHS — an episode inside it that reaches nine tenths files its item once (the urgent words)
    const S9 = hubOf(); await S9.h.boot();
    S9.tick(0.85); S9.tick(0.85); S9.tick(0.6); S9.tick(0.6);
    S9.tick(0.85, 40 * MIN); S9.tick(0.85);
    const before9 = S9.store.items.filter((i) => i.sessionKey === HM.ITEM_KEY).length;
    S9.tick(0.93);
    const its9 = S9.store.items.filter((i) => i.sessionKey === HM.ITEM_KEY);
    ok(before9 === 1 && its9.length === 2 && /close to its bound/.test(its9[1].text) && S9.lines.some((l) => /filed at nine tenths/.test(l)), `r12379 (2): inside the six hours the first mark files nothing (${before9}); nine tenths files its item once, the urgent words (${its9.length})`, S9.lines.filter((l) => /episode/.test(l)));
    const S2b = hubOf({ prev: { v: 1, runId: 'run-p', pid: 41, starttime: 900, bootId: 'boot-A', stoppedAt: 1, heapItemAt: 1_000_000 - 10 * MIN } }); await S2b.h.boot();
    S2b.tick(0.85); S2b.tick(0.85);
    ok(!S2b.store.items.some((i) => i.sessionKey === HM.ITEM_KEY) && S2b.writes.some((w) => w.doc.heapItemAt === 1_000_000 - 10 * MIN), 'S3: the six hours cross a restart (the previous mark\'s heapItemAt, carried into this run\'s mark)');
    // r12372 S5 + S6
    const F = hubOf({ proc: async () => { throw new Error('planted: the process facts could not be read'); } }); await F.h.boot();
    ok(F.writes.length >= 1 && !!(F.writes[F.writes.length - 1].doc.runId), 'S5: a start whose own boot step failed still writes THIS run\'s mark (the next start judges it, not the previous end again)', F.writes.map((w) => w.doc.runId));
    const st6 = storeOf(); st6.items.push({ id: 'ut-old', sessionKey: HM.ITEM_KEY, status: 'open', itemKey: 'hub-memory:1' });
    const H6 = hubOf({ store: st6 }); await H6.h.boot();
    ok(st6.items[0].status === 'done', 'S6: an item of an episode still open when the hub ended is resolved at the next start');
    {
      const dir = scratch('hub-memory-flush');
      const SWR = require(path.join(REPO, 'src/store-writer.js'));
      const w = SWR.create({ log: { log() {}, info() {}, warn() {}, error() {} } });
      const R = ORCH.create({ dataDir: dir, writer: () => w, log: { log() {}, warn() {} }, readText: async () => { throw Object.assign(new Error('none'), { code: 'ENOENT' }); }, procFacts: async () => ({ pid: 41, starttime: 900, bootId: 'boot-A' }), schedule: (fn) => setImmediate(fn) });
      await R.boot();
      R.stop(); w.beginExit(); w.exitFlush({ only: 'rank0' });
      let onDisk = null; try { onDisk = JSON.parse(fs.readFileSync(path.join(dir, 'hub-run.json'), 'utf8')); } catch { onDisk = null; }
      ok(!!onDisk && Number(onDisk.stoppedAt) > 0, 'S6: the stop\'s mark lands through the REAL exit flush (store-writer beginExit + exitFlush rank 0): stoppedAt on disk before the process would leave', onDisk);
      try { w.stop && w.stop(); } catch { }
    }
    const Z = hubOf({ fileHeapItem: false }); await Z.h.boot();
    Z.tick(0.85); Z.tick(0.85);
    ok(!Z.store.items.some((i) => i.sessionKey === HM.ITEM_KEY) && Z.lines.some((l) => /episode 1; .* — For-you item not filed \(switched off\)/.test(l)), 'the switch off: no item, the journal line stays (said «switched off»)', Z.lines);
  }

  // ═══ ④ the mark's write ═══
  console.log('④ THE MARK\'s WRITE — only a reading moved by a tenth of the bound, a band crossed or an hour');
  {
    const X = hubOf(); await X.h.boot();
    const w0 = X.writes.length;
    for (const f of [0.40, 0.42, 0.45, 0.47, 0.51, 0.52, 0.53, 0.79, 0.81]) X.tick(f);
    const kept = X.writes.slice(w0).map((w) => Math.round((w.doc.last.heapUsed / LIMIT) * 100));
    ok(kept.join(',') === '40,51,79,81', `nine readings, four written: the first, a tenth moved (51), a tenth again (79), a band crossed (81) — ${kept.join(',')}`, kept);
    const n1 = X.writes.length; X.tick(0.81, 61 * MIN);
    ok(X.writes.length === n1 + 1, 'an hour since the last landed write: written again (the last word\'s bound)');
    const R5 = red('  return Number(at) - Number(landed.at) >= FLOOR_WRITE_MS;', '  return true;', 'writes every reading', 'every-reading');
    const r5 = R5 ? [0.40, 0.42, 0.45].filter((f, k, a) => k === 0 || R5.worthWriting({ at: 0, heapUsed: a[k - 1] * LIMIT, heapLimit: LIMIT }, { at: MIN, heapUsed: f * LIMIT, heapLimit: LIMIT }, MIN)).length : null;
    ok(r5 === 3, `RED (a copy that writes every reading): ${r5} of 3 written`, r5);
  }

  // ═══ ⑤ the next start ═══
  console.log('⑤ THE NEXT START — what the previous run\'s mark lets VibeSpace say, and what it never says');
  const markOf = (o) => ({ v: 1, runId: 'run-a1', pid: 7, starttime: 100, bootId: 'boot-A', startedAt: 500, writtenAt: 9_000_000, last: { at: 8_990_000, heapUsed: 0.97 * LIMIT, heapLimit: LIMIT, rss: 6 * G, heaviest: [{ id: 'c-1', chars: 41000000 }] }, stoppedAt: null, crashedAt: null, ...o });
  async function startWith(prev, o = {}) { const X = hubOf({ prev, ...o }); const v = await X.h.boot(); const it = X.store.items.find((i) => i.sessionKey === HM.END_KEY); return { v, it, lines: X.lines, X }; }
  const none = await startWith(null), clean = await startWith(markOf({ stoppedAt: 9_000_100 })), reexec = await startWith(markOf({ pid: 41, starttime: 900 }));
  const said = (r) => !!r.it || r.lines.some((l) => /previous run/.test(l));
  ok(!said(none) && !said(clean) && !said(reexec), `NOTHING said: no mark (a first start after the update) ${said(none)}, a clean stop ${said(clean)}, the same run re-executed ${said(reexec)}`);
  const near = await startWith(markOf({})), low = await startWith(markOf({ last: { at: 8_990_000, heapUsed: 0.3 * LIMIT, heapLimit: LIMIT, heaviest: [] } }));
  const machine = await startWith(markOf({ bootId: 'boot-B' })), crash = await startWith(markOf({ crashedAt: 9_000_050 }));
  ok(!!near.it && /did not stop cleanly/.test(near.it.text) && /97% of its bound .*close to its bound/.test(near.it.detail) && /weighed most then: Big refactor/.test(near.it.detail),
    `an end that was not a clean stop, the last reading at 97 %: «${near.it && near.it.text}» — «close to its bound», with the heaviest then by name`, near.it && near.it.detail);
  ok(!!low.it && /30% of its bound/.test(low.it.detail) && !/close to its bound/.test(low.it.detail) && !/weighed most/.test(low.it.detail), 'at 30 %: the reading only, never «close to its bound»', low.it && low.it.detail);
  ok(!!machine.it && /started on a machine that has restarted, or on another one/.test(machine.it.text) && !!crash.it && /error of its own/.test(crash.it.text), `another boot id: «${machine.it && machine.it.text}»; crashedAt: «${crash.it && crash.it.text}»`);
  const all = [near, low, machine, crash].map((r) => r.it.text + ' ' + r.it.detail).join(' ');
  ok(!/out of memory|ran out/i.test(all) && /cannot tell a stop at its memory bound from a kill by the machine/.test(near.it.detail), 'never «out of memory» as a fact; the item says it cannot tell the bound from a kill by the machine');
  ok(near.lines.some((l) => /^\[memory\] the previous run run-a1 ended without a clean stop \(last kept reading 97% at .*\) — For-you item filed$/.test(l)), 'the journal line: the run by its id, the reading, filed', near.lines);
  const thr = await startWith(markOf({}), { throwaway: true }), off = await startWith(markOf({}), { fileEndItem: false });
  ok(!thr.it && thr.lines.some((l) => /not filed \(a throwaway hub\)/.test(l)) && !off.it && off.lines.some((l) => /not filed \(switched off\)/.test(l)), 'a throwaway hub and the switch off: no item, the journal line stays');
  const ra = await startWith(markOf({}), {}), replaced = await (async () => { const S = storeOf(); const a = hubOf({ store: S, prev: markOf({}) }); await a.h.boot(); const b = hubOf({ store: S, prev: markOf({ runId: 'run-b2', last: { at: 1, heapUsed: 0.2 * LIMIT, heapLimit: LIMIT, heaviest: [] } }) }); await b.h.boot(); return S.items.filter((i) => i.sessionKey === HM.END_KEY); })();
  ok(!!ra.it && replaced.length === 1 && /20% of its bound/.test(replaced[0].detail), 'ONE end item: the next end replaces it', replaced.map((i) => i.detail));
  const R6 = red('  if (prev.stoppedAt) return null;   // a clean stop', '', 'no clean-stop guard', 'no-clean-guard');
  ok(!!R6 && !!R6.endVerdict(markOf({ stoppedAt: 9_000_100 }), { pid: 41, starttime: 900, bootId: 'boot-A' }), 'RED (a copy with no clean-stop guard): a clean stop is said as an end');
  const R7 = red('    && Number(prev.starttime) === Number(self.starttime) && (!prev.bootId || !self.bootId || prev.bootId === self.bootId)) return null;', '    && false) return null;', 'no same-run guard', 'no-reexec-guard');
  ok(!!R7 && !!R7.endVerdict(markOf({ pid: 41, starttime: 900 }), { pid: 41, starttime: 900, bootId: 'boot-A' }), 'RED (a copy with no same-run guard): the heap bound\'s re-execution is said as an end');
  const R8 = red('  const near = !!(last && fracOf(last.heapUsed, last.heapLimit) >= URGENT_FRAC);', '  const near = !!last;', 'every reading close to its bound', 'always-near');
  const r8 = R8 ? R8.endItem(R8.endVerdict(markOf({ last: { at: 1, heapUsed: 0.3 * LIMIT, heapLimit: LIMIT, heaviest: [] } }), { pid: 41, starttime: 900, bootId: 'boot-A' })) : null;
  ok(!!r8 && /close to its bound/.test(r8.detail), 'RED (a copy that calls every reading close to its bound): 30 % said close to its bound', r8 && r8.detail);

  // ═══ ⑥ stop and crash ═══
  console.log('⑥ STOP AND CRASH — the mark\'s last word at rank 0');
  {
    const X = hubOf(); await X.h.boot(); X.tick(0.4); X.h.stop(); const n = X.writes.length; X.tick(0.9); X.h.crash();
    const last = X.writes[X.writes.length - 1];
    ok(last.rank === 0 && last.doc.stoppedAt > 0 && !last.doc.crashedAt && X.writes.length === n, `a clean stop: stoppedAt written at rank 0 (the exit flush lands it); nothing written after it (${X.writes.length - n})`, last);
    const Y = hubOf(); await Y.h.boot(); Y.h.crash(); const yl = Y.writes[Y.writes.length - 1];
    ok(yl.rank === 0 && yl.doc.crashedAt > 0 && !yl.doc.stoppedAt, 'the crash road: crashedAt written at rank 0', yl);
  }

  // ═══ ⑦ the boot off the listen's turn ═══
  console.log('⑦ THE BOOT OFF THE LISTEN\'s TURN — nothing read in the caller\'s turn');
  {
    let readInTurn = null, inTurn = true;
    const h = ORCH.create({ dataDir: '/nowhere', getUserTodos: () => null, readText: async () => { readInTurn = inTurn; throw new Error('none'); }, procFacts: async () => ({ pid: 1, starttime: 1, bootId: 'b' }), writer: () => ({ dirty() { } }), log: { log() { }, warn() { } } });
    const p = h.boot(); inTurn = false; await p;
    ok(readInTurn === false, `the previous mark is read after the caller's turn (read in it: ${readInTurn})`);
  }

  // ═══ ⑧ the words in three languages ═══
  console.log('⑧ THE WORDS IN THREE LANGUAGES');
  {
    const keys = new Set();
    const collect = (it) => { keys.add(it.i18n.text.key); for (const r of it.i18n.detail) keys.add(r.key); };
    for (const a of ['close', 'end', 'setting']) for (const u of [false, true]) collect(HM.heapItem({ used: 0.9 * LIMIT, limit: LIMIT, heavy, act: a, urgent: u }));
    for (const k of ['unclean', 'machine', 'crash']) for (const last of [null, { at: 1, heapUsed: 0.95 * LIMIT, heapLimit: LIMIT }, { at: 1, heapUsed: 0.3 * LIMIT, heapLimit: LIMIT }]) collect(HM.endItem({ kind: k, lastWordAt: 1, last, near: !!last && last.heapUsed / LIMIT >= 0.9 }, 'Big refactor'));
    const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const miss = [...keys].filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
    ok(keys.size === 16 && miss.length === 0, `every key the module files (${keys.size}) is in both catalogs — missing: ${miss.length}`, miss);
  }

  // ═══ ⑨ the wiring ═══
  console.log('⑨ THE WIRING — server.js and the census');
  {
    const S = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), samp = fs.readFileSync(path.join(REPO, 'src/server/memory-sampler.js'), 'utf8');
    const stopAt = S.indexOf('try { hubMemory.stop(); } catch {}'), beginAt = S.indexOf("SW0.beginExit(); SW0.exitFlush({ only: 'rank0' })");
    const crashAt = S.indexOf('try { hubMemory.crash(); } catch {}'), crashBegin = S.indexOf("w0.beginExit({ crash: true })");
    ok(stopAt > 0 && beginAt > stopAt && beginAt - stopAt < 400 && crashAt > 0 && crashBegin > crashAt && crashBegin - crashAt < 400, 'stop just before the clean shutdown\'s beginExit; crash just before the crash road\'s');
    ok(/memSampler\.start\(\); try \{ hubMemory\.boot\(\); \} catch \{\}/.test(S) && /onReading: \(m\) => hubMemory\.onReading\(m\)/.test(S) && /if \(typeof onReading === 'function'\) \{ try \{ onReading\(main\); \} catch \{ \} \}/.test(samp),
      'the census hands each reading on (outside its timed part); the boot right after the sampler starts');
  }

  // ═══ ⑩ through the real For-you list (主开发 r12896 (1), and (5) answered by the same list) ═══
  console.log('⑩ THROUGH THE REAL FOR-YOU LIST — the real manager on a scratch data folder: one item, the edit in place, the close; a held list; the boot\'s retire; a later start\'s episode');
  {
    const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
    const SWR = require(path.join(REPO, 'src/store-writer.js'));
    const w = SWR.create({ log: { log() {}, info() {}, warn() {}, error() {} } });
    let tc = 5_000_000;   // the list's own clock (an item's createdAt)
    const listAt = (dir) => new UserTodoManager({ dataDir: dir, expirySweepMs: 0, writer: w, now: () => tc });
    const onDisk = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'user-todos.json'), 'utf8')).items; } catch { return null; } };
    const heapItems = (T) => T.idsWhere((i) => i.sessionKey === HM.ITEM_KEY).map((id) => ({ ...T.get(id) }));   // a COPY as it stands now: get() hands the list's live item, which the edit and the close change in place
    const lists = [];
    try {
      // (1) ONE item at the open, the nine-tenths words in place, retired at the close
      const d = scratch('hub-memory-real-list'); fs.mkdirSync(d, { recursive: true });
      const T = listAt(d); lists.push(T);
      const X = hubOf({ store: T }); await X.h.boot();
      for (const f of [0.5, 0.85, 0.86]) X.tick(f);
      const a = heapItems(T), id = a.length === 1 ? a[0].id : null, w86 = a.length ? a[0].text : null;
      X.tick(0.92);
      const b = heapItems(T), w92 = b.length ? b[0].text : null;
      X.tick(0.6); X.tick(0.6);
      const c = id ? T.get(id) : null;
      T.flush();
      const disk = (onDisk(d) || []).filter((i) => i.sessionKey === HM.ITEM_KEY);
      ok(a.length === 1 && a[0].status === 'open' && a[0].itemKey === `${HM.ITEM_KEY}:1` && /is at 86% of its bound/.test(String(w86))
        && b.length === 1 && b[0].id === id && /close to its bound: 92%/.test(String(w92))
        && !!c && c.status === 'done' && c.resolvedBy === 'agent' && disk.length === 1 && disk[0].id === id && disk[0].status === 'done',
        `the real list: ONE item at the open (${a.length}: «${w86}»), the nine-tenths words IN PLACE under the same id (${b.length}: «${w92}»), retired at the close (${c && c.status} by ${c && c.resolvedBy}) — and so in data/user-todos.json (${disk.length})`, { a, b, c, disk });

      // a HELD list: a folder where the file is — its read FAILS (EISDIR), the list is held, never read as empty
      const dh = scratch('hub-memory-held-list'); fs.mkdirSync(path.join(dh, 'user-todos.json'), { recursive: true });
      const TH = listAt(dh); lists.push(TH);
      const H = hubOf({ store: TH }); await H.h.boot();
      H.tick(0.85); H.tick(0.85); const idOpen = H.h.state().itemId;
      H.tick(0.93); const idUrgent = H.h.state().itemId;
      H.tick(0.6); H.tick(0.6);
      const refusals = H.lines.filter((l) => /^\[memory\] the For-you item hub-memory was not filed: /.test(l)).length;
      let folderStays = false; try { folderStays = fs.statSync(path.join(dh, 'user-todos.json')).isDirectory(); } catch { folderStays = false; }
      const notFiled = H.lines.filter((l) => /episode 1; .* — For-you item NOT filed$/.test(l)).length;
      ok(TH.isHeldUnread() && idOpen === null && idUrgent === null && TH.idsWhere(() => true).length === 0 && refusals === 2 && notFiled === 2 && folderStays,
        `a held list refuses the open's filing and nine tenths' (${refusals} refusals in the journal), the engine keeps no id (${idOpen} / ${idUrgent}), nothing is written over the file (still a folder: ${folderStays})`, H.lines);

      // an item a previous run left open: the run ends with its episode open (its list flushed at its stop, as the hub's exit does);
      // the next start's list reads it back from the file, and that start's boot retires it
      const dr = scratch('hub-memory-left-open'); fs.mkdirSync(dr, { recursive: true });
      const T1 = listAt(dr);
      const A = hubOf({ store: T1 }); await A.h.boot();
      A.tick(0.85); A.tick(0.85); const leftId = A.h.state().itemId;
      T1.stop();
      const T2 = listAt(dr); lists.push(T2);
      const readBack = leftId && T2.get(leftId) ? T2.get(leftId).status : null;
      const B = hubOf({ store: T2 }); await B.h.boot();
      const retired = leftId ? T2.get(leftId) : null;
      ok(!!leftId && readBack === 'open' && !!retired && retired.status === 'done' && retired.resolvedBy === 'agent',
        `an item a previous run left open (read back from the file by the next start's list: ${readBack}) is retired at the boot (${retired && retired.status} by ${retired && retired.resolvedBy})`, retired);

      // (5) THE KEY ACROSS STARTS: each start counts its episodes from 1, so a later start's episode 1 files under the key the earlier
      // run's item holds. Settled by the hub (B's boot above) or by the person's ✓, it is REOPENED in place — the same id, open again,
      // created now, the new words; a CLEARED item is never matched — a new item under the next derived id, the cleared one untouched
      tc += 3_600_000;
      B.tick(0.85); B.tick(0.85);
      const re1 = T2.get(leftId);
      const reopenedByHub = B.h.state().itemId === leftId && !!re1 && re1.status === 'open' && re1.createdAt === tc && re1.resolvedBy === null;
      T2.setStatus(leftId, 'done', 'user');   // the person's ✓ («done»): no decision of theirs is kept on a notice
      tc += 3_600_000;
      const C = hubOf({ store: T2 }); await C.h.boot();
      C.tick(0.85); C.tick(0.93);
      const re2 = T2.get(leftId);
      const reopenedAfterPerson = C.h.state().itemId === leftId && !!re2 && re2.status === 'open' && re2.createdAt === tc && /close to its bound: 93%/.test(re2.text) && heapItems(T2).length === 1;
      const cl = T2.clearItems([leftId], { by: 'owner' });
      tc += 3_600_000;
      const D = hubOf({ store: T2 }); await D.h.boot();
      D.tick(0.85); D.tick(0.85);
      const newId = D.h.state().itemId, cleared = T2.get(leftId), fresh = newId ? T2.get(newId) : null;
      const newAfterClear = cl.cleared.length === 1 && !!newId && newId !== leftId && !!cleared && !!cleared.clearedAt && !!fresh && fresh.status === 'open' && fresh.itemKey === `${HM.ITEM_KEY}:1` && fresh.createdAt === tc;
      ok(reopenedByHub && reopenedAfterPerson && newAfterClear,
        `(5) a later start's episode 1 has the earlier run's key: settled by the hub's boot, it is reopened in place (${reopenedByHub}); after the person's ✓, reopened in place again, created now, the new words (${reopenedAfterPerson}); after the person CLEARED it, never reopened — a new item, the cleared one kept as cleared (${newAfterClear})`,
        { re1, re2, cleared, fresh });
    } finally {
      for (const L of lists) { try { L.stop(); } catch { } }
      try { w.stop && w.stop(); } catch { }
    }
  }

  // ═══ ⑪ the release's wiring as server.js writes it (主开发 r12896 (2)) ═══
  console.log('⑪ THE RELEASE\'s WIRING AS server.js WRITES IT — its calls on the real history-release give the fields the engine reads; a changed name or shape there is red');
  {
    const S = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    const HEAD = "const hubMemory = require('./src/server/hub-memory.js').create({ ";
    const FROM = 'sessions: () => activeSessions.entries(), ', TO = ", version: require('./package.json').version";
    const at0 = S.indexOf(HEAD), line = at0 < 0 ? '' : S.slice(at0, S.indexOf('\n', at0));
    const a = line.indexOf(FROM), b = line.indexOf(TO);
    const text = a > 0 && b > a ? line.slice(a, b) : null;
    ok(!!text && text.includes('releaseState: () => {') && text.includes('barOf: (s) =>') && text.includes('freeOf: (s) =>') && text.includes('weightOf: (s) =>'),
      `server.js's own wiring of the engine found (${text ? `${text.length} characters, «sessions» to «version»` : 'NOT FOUND — the legs below read no wiring'})`);
    const serverRequire = createRequire(path.join(REPO, 'server.js'));
    const active = new Map([['w-1', { name: 'Wired A', _normalizer: { fedChars: 30_000 }, _historyLoaded: true }], ['w-2', { name: 'Wired B', _normalizer: { fedChars: 12_000 }, _historyLoaded: true }]]);
    const wiringOf = (HRmod) => new Function('require', 'activeSessions', `return ({ ${text} });`)((p) => (p === './src/server/history-release.js' ? HRmod : serverRequire(p)), active);
    const fieldsOf = (HRmod) => { try { return wiringOf(HRmod).releaseState(); } catch (e) { return { threw: (e && e.constructor && e.constructor.name) || 'an error' }; } };
    const fieldsOk = (r) => !!r && typeof r.on === 'boolean' && typeof r.envHeld === 'boolean' && Number.isFinite(r.budget) && r.resident === 42_000;
    const wordsVia = async (HRmod) => {
      let W = null; try { W = wiringOf(HRmod); } catch { W = null; }
      if (!W) return null;
      const E = hubOf({ wire: { sessions: W.sessions, weightOf: W.weightOf, barOf: W.barOf, freeOf: W.freeOf, releaseState: W.releaseState } }); await E.h.boot();
      E.tick(0.85); E.tick(0.85);
      const it = E.store.items.find((i) => i.sessionKey === HM.ITEM_KEY);
      return it ? it.detail : null;
    };
    const HR = require(path.join(REPO, 'src/server/history-release.js'));
    const real = text ? fieldsOf(HR) : null;
    ok(fieldsOk(real) && real.on === HR.isOn() && real.envHeld === HR.envHolds() && real.budget === HR.budgetNow(),
      `the wiring's calls on the real module: on ${real && real.on}, envHeld ${real && real.envHeld}, budget ${real && real.budget}, resident ${real && real.resident} (its census of the activeSessions map: 30000 + 12000)`, real);
    const actWords = !real || real.threw ? null : real.on ? /ending a conversation you are done with/ : real.envHeld ? /service's own environment keeps the release/ : /Let go of chat histories off screen/;
    const dReal = text ? await wordsVia(HR) : null;
    ok(!!actWords && actWords.test(String(dReal)) && /weigh most: Wired A, Wired B\./.test(String(dReal)),
      `…through the engine, with server.js's sessions / weightOf / barOf / freeOf too: the act the real release makes true, and the conversations by name — «${String(dReal).split('\n').slice(1, 3).join(' / ')}»`, dReal);
    const HRSRC = fs.readFileSync(path.join(REPO, 'src/server/history-release.js'), 'utf8');
    const RN = built(() => M.load('src/server/history-release.js', anchored(HRSRC, 'attachStamps, budgetNow, isOn, stats,', 'attachStamps, budgetAt: budgetNow, isOn, stats,', 'a renamed export'), 'renamed-export'), 'a renamed export');
    const rn = RN && text ? fieldsOf(RN) : null, dRn = RN && text ? await wordsVia(RN) : null;
    ok(!!rn && !fieldsOk(rn) && rn.threw === 'TypeError' && /Let go of chat histories off screen/.test(String(dRn)) && !/Let go of chat histories off screen/.test(String(dReal)),
      `RED (a copy of history-release whose budgetNow is exported under another name): the wiring throws (${rn && rn.threw}) — and the engine, catching it, says the release's SETTING to a person whose release is on`, { rn, dRn });
    const RS = built(() => M.load('src/server/history-release.js', anchored(HRSRC, '  const row = HW.historyCensus(sessions);', '  const { chars: weight, ...rest } = HW.historyCensus(sessions); const row = { ...rest, weight };', 'the census names its weight otherwise'), 'census-shape'), 'the census names its weight otherwise');
    const rs = RS && text ? fieldsOf(RS) : null;
    ok(!!rs && !rs.threw && !fieldsOk(rs) && rs.resident === 0,
      `RED (a copy whose census answers its weight under another name): resident reads ${rs && rs.resident} — never the map's 42000`, rs);
  }

  // ═══ ⑫ a real reading (主开发 r12896 (3)) ═══
  console.log('⑫ A REAL READING — the sampler\'s own reading object, handed on as server.js hands it; the engine reads its heapUsed, heapLimit and rss');
  {
    const SAMP = fs.readFileSync(path.join(REPO, 'src/server/memory-sampler.js'), 'utf8');
    const readingThrough = async (MS) => {
      const X = hubOf(); await X.h.boot();
      const w0 = X.writes.length; let got = null;
      const s = MS.create({ log: { log() {}, warn() {} }, ask: async () => [], readSmapsText: async () => null, onReading: (m) => { got = m; X.h.onReading(m); } });   // server.js: onReading: (m) => hubMemory.onReading(m)
      try { await s.sample(); } finally { s.stop(); }
      const marks = X.writes.slice(w0).map((x) => x.doc.last).filter(Boolean);
      return { got, mark: marks.length ? marks[marks.length - 1] : null };
    };
    const MSR = require(path.join(REPO, 'src/server/memory-sampler.js'));
    const r = await readingThrough(MSR), g = r.got || {}, m = r.mark;
    ok(Number(g.heapUsed) > 0 && Number(g.heapLimit) > 0 && Number(g.rss) > 0 && !!m && m.heapUsed === g.heapUsed && m.heapLimit === g.heapLimit && m.rss === g.rss,
      `the real sampler's reading (heapUsed ${g.heapUsed}, heapLimit ${g.heapLimit}, rss ${g.rss}) read by the engine: its mark keeps the same three (${m ? `${m.heapUsed} / ${m.heapLimit} / ${m.rss}` : 'NO MARK'})`, { got: r.got, mark: m });
    const RL = built(() => M.load('src/server/memory-sampler.js', anchored(SAMP, 'heapLimit: hs.heap_size_limit };', 'limit: hs.heap_size_limit };', 'the bound named otherwise'), 'bound-renamed'), 'the bound named otherwise');
    const rl = RL ? await readingThrough(RL) : null;
    ok(!!rl && !!rl.got && rl.mark === null,
      `RED (a copy of the sampler that names the heap's bound otherwise): the engine reads nothing — no mark (${rl && rl.mark})`, rl && rl.mark);
  }
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
