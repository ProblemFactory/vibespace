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
//      its last kept reading, «close to its bound» only at or past 90 %, never «out of memory»; another boot id: the machine restarted;
//      crashedAt: an error of its own; a throwaway hub files no item (its journal says so); the switch off: no item, the journal stays.
//      REDS: a copy with no clean-stop guard; one with no same-run guard; one that calls every reading close to its bound.
//   ⑥ STOP AND CRASH: stoppedAt / crashedAt written at rank 0 (the exit flush lands it); nothing written after.
//   ⑦ THE BOOT OFF THE LISTEN's TURN: boot() returns before the previous mark is read (nothing synchronous at the listen).
//   ⑧ THE WORDS IN THREE LANGUAGES: every key the PURE module files is in src/lib/i18n-zh.js and src/lib/i18n-ja.js.
//   ⑨ THE WIRING (server.js / the sampler): the census hands onReading; boot after the sampler starts; stop before the clean
//      shutdown's beginExit; crash before the crash road's beginExit.
// Run: node scripts/test-hub-memory.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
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
  ok(HM.actOf({ on: true, budget: 100, resident: 150 }) === 'close' && HM.actOf({ on: true, budget: 100, resident: 50 }) === 'end' && HM.actOf({ on: false }) === 'setting'
    && /Close the windows/.test(acts[0].detail) && /ending a conversation/.test(acts[1].detail) && /Let go of chat histories off screen/.test(acts[2].detail),
    'the act by the release road: over the budget ⇒ close the windows (ten minutes off screen lets the history go); within it ⇒ ending a conversation; the release off ⇒ its setting by name');
  const urgentItem = HM.heapItem({ used: 0.93 * LIMIT, limit: LIMIT, heavy, act: 'close', urgent: true });
  ok(/close to its bound: 93%/.test(urgentItem.text) && /at 83% of its bound/.test(acts[0].text), `the head: «${acts[0].text}» / at 90 %: «${urgentItem.text}»`);
  const R2 = red('const namesOf = (heavy) => (heavy || []).map((h) => h.name).join', 'const namesOf = (heavy) => (heavy || []).map((h) => `${h.name} (${h.chars})`).join', 'names with their counts', 'counts');
  const r2 = R2 ? R2.heapItem({ used: 0.83 * LIMIT, limit: LIMIT, heavy, act: 'close' }) : null;
  ok(!!r2 && /41000000/.test(r2.detail), 'RED (a copy that prints each name\'s characters): the count shows', r2 && r2.detail);
  ok(/c-1 41000000/.test(HM.heapLine({ episode: 1, used: 0.83 * LIMIT, limit: LIMIT, heavy, filed: 'filed' })) && !/Big refactor/.test(HM.heapLine({ episode: 1, used: 0.83 * LIMIT, limit: LIMIT, heavy, filed: 'filed' })), 'the journal line: ids and counts, never a name');

  // ═══ ③ the item's life (ORCH) ═══
  console.log('③ THE ITEM\'s LIFE — filed at the open, edited once at 90 % while open, resolved at the close; the switch off');
  function storeOf() {
    const items = [];
    return { items, add(key, o) { const ex = items.find((i) => i.sessionKey === key && i.itemKey === o.itemKey && !i.clearedAt); if (ex) { if (ex.status !== 'open') { ex.status = 'open'; ex.reopened = (ex.reopened || 0) + 1; } ex.text = o.text; ex.detail = o.detail; ex.edits = (ex.edits || 0) + 1; return { id: ex.id }; } const it = { id: `ut-${items.length + 1}`, sessionKey: key, status: 'open', ...o, edits: 0 }; items.push(it); return { id: it.id }; },
      get(id) { return items.find((i) => i.id === id) || null; }, setStatus(id, st) { const i = items.find((x) => x.id === id); if (i) i.status = st; }, idsWhere(p) { return items.filter((i) => p(i)).map((i) => i.id); } };
  }
  function hubOf({ store = storeOf(), prev = null, self = { pid: 41, starttime: 900, bootId: 'boot-A' }, throwaway = false, fileHeapItem = HM.FILE_HEAP_ITEM, fileEndItem = HM.FILE_END_ITEM, sess = sessions } = {}) {
    const lines = [], writes = []; let clock = 1_000_000;
    const writer = () => ({ dirty: (f, o) => { writes.push({ rank: o.rank, doc: JSON.parse(o.produce()) }); if (o.onWritten) o.onWritten(true); } });
    const h = ORCH.create({ dataDir: '/nowhere', getUserTodos: () => store, sessions: () => sess, weightOf, releaseState: () => ({ on: true, budget: 100, resident: 150 }), writer,
      log: { log: (l) => lines.push(l), warn: (l) => lines.push(l) }, now: () => clock, readText: async () => { if (prev == null) throw Object.assign(new Error('no such file'), { code: 'ENOENT' }); return JSON.stringify(prev); },
      procFacts: async () => self, throwaway, fileHeapItem, fileEndItem, schedule: (fn) => setImmediate(fn) });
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
  ok(!!machine.it && /machine VibeSpace runs on restarted/.test(machine.it.text) && !!crash.it && /error of its own/.test(crash.it.text), `another boot id: «${machine.it && machine.it.text}»; crashedAt: «${crash.it && crash.it.text}»`);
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
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
