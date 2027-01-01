#!/usr/bin/env node
// Migration framework (2.328.0, plan B): shared runner semantics + the first
// real local migration, against a THROWAWAY data dir (never production data/).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import net from 'node:net';
import crypto from 'node:crypto';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';   // a control's edit through its anchor (mutant-copy imports scratch.mjs already: no new side effect)
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO_ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)
const { runMigrations } = require('../src/migration-runner.js');
const { create } = require('../src/server/migrations.js');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + JSON.stringify(e) : '')); } };
// r4456 (the flake census, round 2): a wait on the FACT a leg judges — its bound generous, its expiry a NAMED harness row (red), never a
// silent read of whatever is there
// waitFact: the wait alone (→ its ms, or -1 at its bound) — for a wait inside a hushed span, its expiry named once the span is over
const waitFact = async (fn, ms = 10000) => { const t0 = Date.now(); for (;;) { let v = false; try { v = fn(); } catch { v = false; } if (v) return Date.now() - t0; if (Date.now() - t0 >= ms) return -1; await new Promise((r) => setTimeout(r, 15)); } };
const untilFact = async (fn, what, ms = 10000) => { const t = await waitFact(fn, ms); if (t < 0) ok(false, `harness: ${what} — the state never came within ${ms / 1000} s (the row after it judges nothing)`); return t; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mig-'));
// EVERY create() here NAMES the home it gets. One of these migrations (the
// origin backfill) reads the transcript tree, and inheriting a home would make
// this suite read — and take its runtime from — whatever ~/.claude the
// developer happens to have (measured on this box: 3.9 GB, 27 s, in the FAST
// tier). The default stays os.homedir() for production.
const scratchHomeDir = path.join(tmp, 'home-empty');
// lane grants-unify: "Who can use it" is judged over THE grants store's rows — a pre-unify record is judged as the
// migration 2026-10-grants-unify carries it (the same mapper: withUse), and an old migration's live-keeper legs run that
// migration after it (the chain old reshape → rows is what the upgrade does)
const { withUse } = await import('./grant-fixtures.mjs');
const runGrantsUnify = (r, opts = {}) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { }, ...opts }).MIGRATIONS.filter((x) => x.id === '2026-10-grants-unify'), log: () => { }, warn: () => { } }).find((x) => x.id === '2026-10-grants-unify');
fs.mkdirSync(path.join(scratchHomeDir, '.claude', 'projects'), { recursive: true });
try {
  // ── runner semantics ──
  const ledger = path.join(tmp, 'ledger.json');
  let ran = 0, boom = 0;
  const mig = [
    { id: 'a', run: () => { ran++; } },
    { id: 'b', run: () => { boom++; throw new Error('disk full'); } },
  ];
  let r = runMigrations({ ledgerPath: ledger, migrations: mig, log: () => {}, warn: () => {} });
  ok(ran === 1 && r.find((x) => x.id === 'a').status === 'ran', 'migration runs once');
  ok(r.find((x) => x.id === 'b').status === 'failed', 'failure reported, not thrown');
  r = runMigrations({ ledgerPath: ledger, migrations: mig, log: () => {}, warn: () => {} });
  ok(ran === 1 && r.find((x) => x.id === 'a').status === 'already', 'second run: applied id skipped (ledger)');
  ok(boom === 2, 'FAILED migration re-attempts next run (never recorded)');
  const led = JSON.parse(fs.readFileSync(ledger, 'utf-8'));
  ok(gateOf(led.applied.a) && !led.applied.b, 'ledger records success only');

  // ── lane lg-store-writes, the U4/U5 cure (U5 reader 3's should 0): `landStores` — what the migrations that ran handed the
  // store writer lands before the ledger is stamped; a reshape NOT on disk is not recorded (it runs again next boot), said ──
  {
    const lsl = path.join(tmp, 'ledger-land.json');
    const filed = [], asked = [];
    const todos = { add: (k, it) => filed.push(it.itemKey), idsWhere: () => [], setStatus: () => { } };
    const mig2 = [{ id: 'land-a', run: () => { } }, { id: 'land-b', run: () => { } }];
    const rL = runMigrations({ ledgerPath: lsl, migrations: mig2, log: () => { }, warn: () => { }, todos, landStores: () => { asked.push(1); return [{ name: 'task-groups.write', file: 'x', why: 'its write was still held by the storage at the bound (30.0 s)' }]; } });
    const ledL = JSON.parse(fs.readFileSync(lsl, 'utf8'));
    ok(asked.length === 1 && !ledL.applied['land-a'] && !ledL.applied['land-b'] && rL.length === 2 && gateOf(rL.every((x) => x.status === 'failed' && /^task-groups\.write not on disk yet \(its write was still held/.test(x.error))) && filed.join() === 'land-a,land-b',
      'U4/U5 cure: a reshape whose store did not land is NOT recorded — every migration that ran comes off the ledger, failed by name, its For-you row opened (it runs again next boot)', { asked, applied: ledL.applied, rL, filed });
    const rOk = runMigrations({ ledgerPath: lsl, migrations: mig2, log: () => { }, warn: () => { }, todos, landStores: () => [] });
    ok(gateOf(rOk.every((x) => x.status === 'ran')) && !!JSON.parse(fs.readFileSync(lsl, 'utf8')).applied['land-a'], 'U4/U5 cure CONTROL: the same migrations with their stores landed ([]) are recorded', rOk);
    const rThrow = runMigrations({ ledgerPath: path.join(tmp, 'ledger-land-throw.json'), migrations: [{ id: 'land-c', run: () => { } }], log: () => { }, warn: () => { }, landStores: () => { throw new Error('the writer is gone'); } });
    ok(rThrow.length === 1 && rThrow[0].status === 'failed' && verdictOf(/^the store writer not on disk yet \(the writer is gone\)/.test(rThrow[0].error)), 'U4/U5 cure: a landing that THREW counts as a store not on disk (failed by name, not recorded)', rThrow);
    const rNoRun = runMigrations({ ledgerPath: lsl, migrations: mig2, log: () => { }, warn: () => { }, landStores: () => { asked.push(2); return []; } });
    ok(gateOf(rNoRun.every((x) => x.status === 'already')) && !asked.includes(2), 'U4/U5 cure: a boot where no migration ran asks the store writer nothing', { rNoRun, asked });
    // the U5b cure's ORDER LAW (both readers of lg-store-writes-u5b-keeper-cure): a migration that threw EVSNOTONDISK (a store
    // reshaped in memory, its write not on disk) HOLDS the pass — the migration after it (it may read that store's FILE, as
    // grants-unify reads browser-profiles.json) neither runs nor is recorded this boot; any OTHER failure keeps going, as before
    {
      const orderMigs = (ran) => [
        { id: 'ord-reshape', run: () => { throw Object.assign(new Error('browser-profiles.json: the reshape is in memory and not on disk yet'), { code: 'EVSNOTONDISK' }); } },
        { id: 'ord-reader', run: () => { ran.push('ord-reader'); } },
      ];
      const appliedOf = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')).applied || {}; } catch { return {}; } };
      const ranH = [], lh = path.join(tmp, 'ledger-order.json');
      const rH = runMigrations({ ledgerPath: lh, migrations: orderMigs(ranH), log: () => { }, warn: () => { }, landStores: () => [] });
      ok(rH.length === 2 && rH[0].status === 'failed' && rH[1].status === 'held' && gateOf(/ord-reshape's write is not on disk yet/.test(rH[1].why || '')) && !ranH.length && !appliedOf(lh)['ord-reader'] && !appliedOf(lh)['ord-reshape'],
        'U5b cure ORDER LAW: a migration whose write is NOT ON DISK (EVSNOTONDISK) holds the pass — the reader after it neither runs nor is recorded this boot (the next boot runs both, in order)', { rH, ranH, applied: appliedOf(lh) });
      const ranP = [];
      const rP = runMigrations({ ledgerPath: path.join(tmp, 'ledger-order-plain.json'), migrations: [{ id: 'ord-plain', run: () => { throw new Error('a plain failure'); } }, { id: 'ord-next', run: () => { ranP.push('ord-next'); } }], log: () => { }, warn: () => { }, landStores: () => [] });
      ok(rP.length === 2 && rP[0].status === 'failed' && rP[1].status === 'ran' && ranP.length === 1, 'U5b cure ORDER LAW: any OTHER failure keeps the pass going, as before', rP);
      // RED: a runner copy without the hold runs the reader over the older bytes and records it
      const runSrc = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src/migration-runner.js'), 'utf8');
      const aHold = "    if (held) { results.push({ id: m.id, status: 'held', why: held }); continue; }\n";
      ok(runSrc.split(aHold).length === 2, 'U5b cure ANCHOR: the runner\'s hold');
      const NoHold = mutantCopies('migrations-order', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/migration-runner.js', anchored(runSrc, aHold, '', 'mig-no-hold'), 'no-hold');
      const ranM = [], lm = path.join(tmp, 'ledger-order-red.json');
      NoHold.runMigrations({ ledgerPath: lm, migrations: orderMigs(ranM), log: () => { }, warn: () => { }, landStores: () => [] });
      ok(ranM.length === 1 && !!appliedOf(lm)['ord-reader'], 'U5b cure CONTROL: a runner without the hold runs the reader after a write not on disk AND records it — the check above would be red', { ranM, applied: appliedOf(lm) });
    }
    // which stores the hub's boot lands (src/server/migrations.js storesToLand — the selector runLocalMigrations' landStores uses)
    const { storesToLand } = require('../src/server/migrations.js');
    const before = new Map([['/d/owed-touched.json', 3], ['/d/owed-untouched.json', 5], ['/d/clean-touched.json', 1]]);
    const now = [
      { file: '/d/owed-touched.json', version: 4, dirty: true },        // owed before the run AND reshaped by a migration ⇒ landed
      { file: '/d/owed-untouched.json', version: 5, dirty: true },      // owed before, untouched since ⇒ not the migrations'
      { file: '/d/clean-touched.json', version: 2, inflight: true },    // clean before, written by a migration (in flight) ⇒ landed
      { file: '/d/new.json', version: 1, dirty: true },                 // a store new since the start ⇒ landed
      { file: '/d/landed.json', version: 9, dirty: false },             // moved but already on disk ⇒ nothing to wait for
    ];
    ok(JSON.stringify(storesToLand(before, now)) === JSON.stringify(['/d/owed-touched.json', '/d/clean-touched.json', '/d/new.json']),
      'U4/U5 cure: the boot lands every store a migration DIRTIED — told by its change count (one owed before AND reshaped lands too); one owed before and untouched, or already on disk, is not waited on', storesToLand(before, now));
  }

  // ── a STEPPED migration (lane ledger-dedup-law): its run() returns a promise — the boot goes on at once, the ledger records
  // it when it ENDS; a restart before that records nothing (it runs again); a rejection is a failure like any other ──
  {
    const sl = path.join(tmp, 'ledger-stepped.json');
    let resolveS, rejectS, hung = 0; const late = [];
    const steppedMig = [
      { id: 's1', run: () => new Promise((r) => { resolveS = r; }) },
      { id: 's2', run: () => { hung++; return new Promise(() => { }); } }, // the process dies before it ends
      { id: 's3', run: () => new Promise((_, rj) => { rejectS = rj; }) },
      { id: 's4', run: () => ({ n: 1 }) },
    ];
    const warned = [];
    const r1 = runMigrations({ ledgerPath: sl, migrations: steppedMig, log: () => { }, warn: (m) => warned.push(m), onLate: (x) => late.push(x) });
    const st = Object.fromEntries(r1.map((x) => [x.id, x.status]));
    const led0 = JSON.parse(fs.readFileSync(sl, 'utf-8'));
    ok(st.s1 === 'started' && st.s2 === 'started' && st.s3 === 'started' && st.s4 === 'ran' && !led0.applied.s1 && verdictOf(led0.applied.s4), 'a stepped migration: the boot goes on at once (started), nothing recorded yet — a sync one beside it is recorded as always', st);
    resolveS({ shards: 2, deduped: 1 }); rejectS(new Error('ENOSPC'));
    for (let i = 0; i < 400 && !(late.length === 2); i++) await new Promise((r) => setTimeout(r, 5));   // (r20215: its line is written beside the loop, and its end is said behind it)
    const led1 = JSON.parse(fs.readFileSync(sl, 'utf-8'));
    ok(gateOf(led1.applied.s1) && led1.reports.s1.deduped === 1 && gateOf(led1.applied.s4) && !led1.applied.s2 && !led1.applied.s3, 'it is recorded when it ENDS (its report beside it; the ledger re-read, the sync one kept); the hung and the failed are not', led1);
    ok(gateOf(late.some((x) => x.id === 's1' && x.status === 'ran')) && gateOf(late.some((x) => x.id === 's3' && x.status === 'failed' && /ENOSPC/.test(x.error))) && verdictOf(warned.some((m) => /s3 FAILED \(will retry next boot\): ENOSPC/.test(m))), 'onLate hears the end (ran / failed); a failure is said VERBATIM like a sync one\'s', { late, warned });
    const r2 = runMigrations({ ledgerPath: sl, migrations: steppedMig, log: () => { }, warn: () => { } });
    const st2 = Object.fromEntries(r2.map((x) => [x.id, x.status]));
    ok(st2.s1 === 'already' && st2.s2 === 'started' && st2.s3 === 'started' && hung === 2, 'the next boot: the ended one is skipped; the one a restart cut short and the failed one run again', st2);
  }

  // ── 主开发 r20215: WHAT IS RECORDED BEHIND THE OPEN DOOR HOLDS NOBODY — a disk that takes its time for each rename and each sync, the loop's own calls of it counted ──
  {
    const RUN = 'src/migration-runner.js', SLOW = 60, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), ids = (f) => Object.keys(JSON.parse(fs.readFileSync(f, 'utf8')).applied).sort().join();
    /** the runner over a disk whose renames and syncs take SLOW ms; `held`: how many of them the loop did itself */
    const over = async (R, play) => { const was = { renameSync: fs.renameSync, fsyncSync: fs.fsyncSync, rename: fs.promises.rename }, s = { held: 0, out: 0, most: 0, landed: 0 }, spin = () => { const t = Date.now(); while (Date.now() - t < SLOW); };
      for (const k of ['renameSync', 'fsyncSync']) fs[k] = (...a) => { s.held++; spin(); return was[k].apply(fs, a); };
      fs.promises.rename = async (...a) => { s.most = Math.max(s.most, ++s.out); await sleep(SLOW); const r = await was.rename.apply(fs.promises, a); s.out--; s.landed++; return r; };
      try { return await play(R.runMigrations, s); } finally { Object.assign(fs, { renameSync: was.renameSync, fsyncSync: was.fsyncSync }); fs.promises.rename = was.rename; } };
    const quiet = { log: () => { }, warn: () => { } }, stepped = (id, ends) => ({ id, run: () => new Promise((r) => ends.push(r)) }), all = async (late, n) => { for (let i = 0; i < 800 && late.length < n; i++) await sleep(5); };
    const play = (name) => async (run, s) => { const f = path.join(tmp, name), ends = [], late = []; fs.writeFileSync(f, JSON.stringify({ applied: { old: 1 } })); const onLate = (x) => late.push(x.id);
      run({ ledgerPath: f, migrations: ['a', 'b', 'c'].map((id) => stepped(id, ends)), onLate, ...quiet }); const atPass = [s.held, ids(f)];
      for (const e of ends) e({ n: 1 }); await sleep(15); const seen = run({ ledgerPath: f, migrations: [{ id: 'a', run: () => { throw new Error('run a second time'); } }, { id: 'pass', run: () => ({ n: 2 }) }], beside: true, ...quiet }).map((x) => x.status);
      await all(late, 3); for (let i = 0; i < 400 && !/pass/.test(ids(f)); i++) await sleep(5); const L = JSON.parse(fs.readFileSync(f, 'utf8')); return { atPass, held: s.held, seen, ids: ids(f), late: late.join(), reports: Object.keys(L.reports).sort().join(), most: s.most, temps: fs.readdirSync(tmp).filter((x) => x.startsWith(name + '.')).length }; };
    const now = { runMigrations }, g = await over(now, play('ledger-beside.json')), WANT = { atPass: [0, 'old'], held: 0, seen: ['already', 'ran'], ids: 'a,b,c,old,pass', late: 'a,b,c', reports: 'a,b,c,pass', most: 1, temps: 0 };
    ok(JSON.stringify(g) === JSON.stringify(WANT), 'three that end at once, and a pass behind the open door while they are written down: the loop does not one sync or rename itself; each is in the ledger with its report, one write at a time; the pass sees what is on its way, and runs none a second time', g);
    const MC = mutantCopies("migrations-beside", REPO_ROOT), SRC = fs.readFileSync(path.join(REPO_ROOT, RUN), 'utf8'), HELD = require(MC.write(RUN, anchored(SRC, 'await DFILE.writeDurableBeside({', 'DFILE.writeDurable({', 'on the loop'), 'on-the-loop')), r = await over(HELD, play('ledger-held.json')); ok(r.held >= 4, 'RED CONTROL (the ledger written on the loop, as it was): the hub is held for each of them', r);
    const BLIND = require(MC.write(RUN, anchored(SRC, 'if (q && !ledger.unread) for (const o of q.owed) o.change(ledger);', '', 'what is on its way is not seen'), 'blind')), b = await over(BLIND, play('ledger-blind.json')).catch((e) => ({ seen: [String(e.message)] })); ok(b.seen[0] !== 'already', 'RED CONTROL (a pass that reads the file alone): one that has ended runs again', b.seen);
    // a hub that dies before the line is there: nothing is torn, the next start runs it again and records it
    const dies = await over(now, async (run) => { const f = path.join(tmp, 'ledger-dies.json'), ends = []; fs.writeFileSync(f, JSON.stringify({ applied: { old: 1 } })); run({ ledgerPath: f, migrations: [stepped('a', ends)], ...quiet }); ends[0](); await sleep(15); const copy = f + '.as-it-died'; fs.copyFileSync(f, copy); const ends2 = [], late = [], st = run({ ledgerPath: copy, migrations: [stepped('a', ends2)], onLate: (x) => late.push(x.id), ...quiet })[0].status; ends2[0](); await all(late, 1); return [ids(f).length > 0, st, ids(copy)]; });
    ok(JSON.stringify(dies) === JSON.stringify([true, 'started', 'a,old']), 'a hub that dies before its line is there: the ledger is whole, and the next start runs it again and records it', dies);
    // a ledger that cannot be read as the step ends is not written over
    { const said = [], ends = [], late = []; runMigrations({ ledgerPath: path.join(tmp, 'ledger-torn.json'), migrations: [stepped('a', ends)], onLate: (x) => late.push([x.status, x.code]), log: () => { }, warn: (l) => said.push(l) }); fs.writeFileSync(path.join(tmp, 'ledger-torn.json'), '{"applied": {'); ends[0](); await all(late, 1);
      ok(JSON.stringify(late) === JSON.stringify([['failed', 'ledger-unread']]) && fs.readFileSync(path.join(tmp, 'ledger-torn.json'), 'utf8') === '{"applied": {' && said.some((l) => /is not recorded/.test(l)), 'a ledger that does not read as the step ends: said, not written over, and run again at the next start', { late, said }); }
  }

  // ── the dormant-plan archive migration ──
  const rootDir = path.join(tmp, 'inst');
  fs.mkdirSync(path.join(rootDir, 'data'), { recursive: true });
  fs.writeFileSync(path.join(rootDir, 'data', 'task-groups.json'), JSON.stringify({
    tasks: {
      t1: { title: 'A', plan: [{ text: 'old item', done: false }] },
      t2: { title: 'B', plan: [] },
      t3: { title: 'C' },
    },
  }));
  // a pre-2.368.19 collapse-kinds save (no 'agent' — the option didn't exist)
  fs.writeFileSync(path.join(rootDir, 'data', 'settings.json'), JSON.stringify({
    'chat.collapseKinds': ['thinking', 'bash', 'read'], 'window.closeBehavior': 'detach',
  }));
  const notices = [];
  const m = create({ rootDir, homeDir: scratchHomeDir, serverNotice: (k, txt) => notices.push(k) });
  m.runLocalMigrations();
  {
    const st = JSON.parse(fs.readFileSync(path.join(rootDir, 'data', 'settings.json'), 'utf-8'));
    ok(verdictOf(st['chat.collapseKinds'].includes('agent')), "pre-'agent' collapse saves gain the new default-on kind once (a saved multiSelect can't tell 'unchecked' from 'predates the option')");
    ok(st['window.closeBehavior'] === 'detach' && st['chat.collapseKinds'][0] === 'thinking', 'everything else in settings.json untouched');
    // after the one-shot, an explicit un-tick sticks (ledger, not content-sniffing)
    st['chat.collapseKinds'] = st['chat.collapseKinds'].filter((k) => k !== 'agent');
    fs.writeFileSync(path.join(rootDir, 'data', 'settings.json'), JSON.stringify(st));
    m.runLocalMigrations();
    const st2 = JSON.parse(fs.readFileSync(path.join(rootDir, 'data', 'settings.json'), 'utf-8'));
    ok(!st2['chat.collapseKinds'].includes('agent'), 'a post-migration explicit un-tick is never re-added');
    // lane S3: the 'note' kind (VibeSpace's notes to the assistant) rides the same one-shot rule
    ok(verdictOf(st['chat.collapseKinds'].includes('note')), "lane S3: a saved collapse-kinds selection gains the default-on 'note' kind once");
    st2['chat.collapseKinds'] = st2['chat.collapseKinds'].filter((k) => k !== 'note');
    fs.writeFileSync(path.join(rootDir, 'data', 'settings.json'), JSON.stringify(st2));
    m.runLocalMigrations();
    const st3 = JSON.parse(fs.readFileSync(path.join(rootDir, 'data', 'settings.json'), 'utf-8'));
    ok(!st3['chat.collapseKinds'].includes('note'), "…and unticking 'note' afterwards sticks (the ledger, not content-sniffing)");
  }
  const doc = JSON.parse(fs.readFileSync(path.join(rootDir, 'data', 'task-groups.json'), 'utf-8'));
  ok(!('plan' in doc.tasks.t1) && !('plan' in doc.tasks.t2), 'plan keys stripped from the live store');
  ok(doc.tasks.t1.title === 'A' && doc.tasks.t3.title === 'C', 'everything else untouched');
  const arch = JSON.parse(fs.readFileSync(path.join(rootDir, 'data', 'archive', 'task-plans-legacy.json'), 'utf-8'));
  ok(arch.t1?.[0]?.text === 'old item', 'non-empty plans ARCHIVED, never destroyed');
  ok(!('t2' in arch), 'empty plans stripped without archiving noise');
  // idempotent: second boot changes nothing and archives nothing twice
  fs.writeFileSync(path.join(rootDir, 'data', 'task-groups.json'), JSON.stringify({ tasks: { t9: { title: 'later', plan: [{ text: 'x' }] } } }));
  m.runLocalMigrations();
  const doc2 = JSON.parse(fs.readFileSync(path.join(rootDir, 'data', 'task-groups.json'), 'utf-8'));
  ok('plan' in doc2.tasks.t9, 'already-applied migration never re-runs (ledger, not content-sniffing)');
  ok(notices.length === 0, 'no failure notices on the happy path');

  // ── the test-fixture ledger purge (2026-09-09) ────────────────────────────
  // Two suites wrote SYNTHETIC transcripts into the developer's real
  // ~/.claude/projects and the production usage walk ingested them: 79,533
  // fabricated rows on this instance claiming tokens nobody spent, attributed
  // to the machine login and counted into the costSince of its anchor pairs.
  // The fixture below is built in the SHAPE OF DISK (an ndjson shard, a cursor
  // map keyed by absolute path, anchor records with prevFetchedAt/costSince) —
  // a self-consistent invented shape is how the readings-repair r3 defect
  // stayed green.
  {
    const root2 = path.join(tmp, 'inst2');
    const hist = path.join(root2, 'data', 'usage-history');
    const anch = path.join(root2, 'data', 'usage-anchors');
    fs.mkdirSync(hist, { recursive: true });
    fs.mkdirSync(anch, { recursive: true });
    const FX = 'e2e00000-0000-4000-8000-000000000001';
    const REAL = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const row = (o) => JSON.stringify({ rid: o.rid, ts: o.ts, sid: o.sid, be: 'claude', model: 'claude-fable-5', acct: o.acct ?? null, atype: 'global', cwd: o.cwd ?? null, i: o.i ?? 10, cw5: 0, cw1: 0, cr: 0, o: o.o ?? 50, tier: null });
    fs.writeFileSync(path.join(hist, 'events-2026-08.ndjson'), [
      row({ rid: 'real_1', ts: 1000, sid: REAL, cwd: '/home/u/work', i: 7, o: 3 }),      // keep
      row({ rid: 'fx_sid_1', ts: 2000, sid: FX, i: 10, o: 50 }),                          // FABRICATED (no cwd — the real shape)
      row({ rid: 'fx_cwd_1', ts: 3000, sid: REAL, cwd: '/tmp/vs-chat-e2e-cwd-Q9oyO8', i: 1, o: 2 }), // real turn, fixture cwd
      row({ rid: 'real_2', ts: 9000, sid: REAL, cwd: '/home/u/work', i: 5, o: 5 }),      // keep
      'not json at all',                                                                  // unparseable stays
    ].join('\n') + '\n');
    fs.writeFileSync(path.join(hist, '_cursors.json'), JSON.stringify({
      '/home/u/.claude/projects/-home-u-work/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.jsonl': { offset: 12, lastRid: 'real_2' },
      '/home/u/.claude/projects/-tmp-vs-chatpage-test-620924/e2e00000-0000-4000-8000-000000000001.jsonl': { offset: 4, lastRid: 'fx_sid_1' },
      '/home/u/.claude/projects/-home-u-work/e2e00000-0000-4000-8000-000000000002.jsonl': { offset: 4, lastRid: 'x' },
    }));
    fs.writeFileSync(path.join(hist, 'attribution.ndjson'),
      [JSON.stringify({ sid: REAL, acct: 'sub-a', ts: 1000 }), JSON.stringify({ sid: FX, acct: 'sub-a', ts: 2000 })].join('\n') + '\n');
    fs.writeFileSync(path.join(anch, 'anchors-org_x.ndjson'), [
      JSON.stringify({ accountId: 'sub-a', fetchedAt: 2500, prevFetchedAt: 1500, costSince: { total: 9 } }),  // interval holds fx_sid_1 (ts 2000) ⇒ VOID
      JSON.stringify({ accountId: 'sub-a', fetchedAt: 8000, prevFetchedAt: 4000, costSince: { total: 4 } }),  // holds nothing removed ⇒ KEEP
      JSON.stringify({ accountId: 'sub-a', fetchedAt: 3500, prevFetchedAt: 2900, costSince: { total: 2 } }),  // holds fx_cwd_1 (ts 3000) ⇒ VOID
    ].join('\n') + '\n');
    fs.writeFileSync(path.join(anch, 'rates.json'), JSON.stringify({ 'sub-a': { rate: 1.5 } }));

    const notices2 = [];
    const m2 = create({ rootDir: root2, homeDir: scratchHomeDir, serverNotice: (k) => notices2.push(k) });
    const res2 = m2.runLocalMigrations();
    ok(res2.find((r) => r.id === '2026-09-purge-test-fixture-ledger')?.status === 'ran', 'the fixture purge is registered and ran');

    const left = fs.readFileSync(path.join(hist, 'events-2026-08.ndjson'), 'utf-8').split('\n').filter(Boolean);
    const rids = left.map((l) => { try { return JSON.parse(l).rid; } catch { return '<unparseable>'; } });
    ok(rids.join(',') === 'real_1,real_2,<unparseable>',
      `only the real rows survive, and an unparseable line is NEVER removed (we only drop what we can NAME): ${rids.join(',')}`);

    const arch = fs.readdirSync(path.join(root2, 'data', 'archive')).filter((f) => f.startsWith('fixture-ledger-rows-'));
    ok(arch.length === 1, `the archive shard is DATED (append-only; two rotations in one millisecond must not overwrite): ${arch.join(',')}`);
    const archLines = fs.readFileSync(path.join(root2, 'data', 'archive', arch[0]), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const rowLines = archLines.filter((l) => l.store === 'usage-history');
    ok(rowLines.length === 2 && verdictOf(rowLines.every((l) => l.entry && l.reason && l.migration === '2026-09-purge-test-fixture-ledger')),
      'every archived row keeps the WHOLE record plus a reason and the migration id');
    ok(gateOf(/no API request ever happened/.test(rowLines.find((l) => l.entry.rid === 'fx_sid_1').reason))
      && verdictOf(/throwaway cwd/.test(rowLines.find((l) => l.entry.rid === 'fx_cwd_1').reason)),
      'the two classes carry DIFFERENT reasons (fabricated vs a real turn in a fixture cwd) — the whole subject of this repair');

    const cur2 = JSON.parse(fs.readFileSync(path.join(hist, '_cursors.json'), 'utf-8'));
    const curKeys = Object.keys(cur2);
    ok(curKeys.length === 1 && verdictOf(/-home-u-work\/aaaaaaaa/.test(curKeys[0])),
      `dead cursors dropped by project dir AND by synthetic sid, the real one kept (${curKeys.length} left)`);

    const attr2 = fs.readFileSync(path.join(hist, 'attribution.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    ok(attr2.length === 1 && attr2[0].sid === REAL, 'attribution entries naming a synthetic conversation are archived');

    const anchors2 = fs.readFileSync(path.join(anch, 'anchors-org_x.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const voided = anchors2.filter((a) => a.costSince === null);
    ok(voided.length === 2 && verdictOf(voided.every((a) => a.repairedBy === '2026-09-purge-test-fixture-ledger')),
      `only the anchors whose interval CONTAINED a removed row are voided (${voided.length}/3), and they say who did it`);
    ok(anchors2.find((a) => a.fetchedAt === 8000).costSince.total === 4,
      'NEGATIVE CONTROL: an anchor whose interval held nothing removed keeps its costSince (this is not a blanket wipe)');
    ok(anchors2.length === 3, 'no anchor RECORD is removed — the readings are real, only the cost measured beside them is not');
    ok(!fs.existsSync(path.join(anch, 'rates.json')) && verdictOf(archLines.some((l) => l.store === 'usage-anchors/rates.json')),
      'the learned rates are archived and dropped so the estimator re-learns from the cleaned pairs');
    ok(verdictOf(notices2.includes('fixture-ledger-purged')), 'the user is TOLD (a repair nobody can see ran is a repair nobody can verify ran)');

    // IDEMPOTENT — and, because the ledger is keyed by id, a second boot does
    // not even re-enter it.
    const beforeBytes = fs.readFileSync(path.join(hist, 'events-2026-08.ndjson'), 'utf-8');
    const beforeArch = fs.readFileSync(path.join(root2, 'data', 'archive', arch[0]), 'utf-8');
    m2.runLocalMigrations();
    ok(fs.readFileSync(path.join(hist, 'events-2026-08.ndjson'), 'utf-8') === beforeBytes
      && fs.readFileSync(path.join(root2, 'data', 'archive', arch[0]), 'utf-8') === beforeArch,
      'second boot: the ledger row keeps it from re-running, and nothing is archived twice');
    // …and running the FUNCTION again on the cleaned stores is also a no-op
    // (the ledger is a belt; the repair itself must be idempotent).
    const { purgeFixtureLedger } = require('../src/fixture-ledger-purge.js');
    const again = purgeFixtureLedger({ dataDir: path.join(root2, 'data'), id: 'again' });
    ok(again.rowsRemoved === 0 && again.cursors === 0 && again.anchorsVoided === 0,
      'the repair itself is idempotent on already-clean stores', JSON.stringify(again));

    // A CLEAN instance is untouched and says so.
    const root3 = path.join(tmp, 'inst3');
    fs.mkdirSync(path.join(root3, 'data', 'usage-history'), { recursive: true });
    fs.writeFileSync(path.join(root3, 'data', 'usage-history', 'events-2026-08.ndjson'), row({ rid: 'r', ts: 1, sid: REAL, cwd: '/home/u/work' }) + '\n');
    const notices3 = [];
    create({ rootDir: root3, homeDir: scratchHomeDir, serverNotice: (k) => notices3.push(k) }).runLocalMigrations();
    ok(gateOf(fs.readFileSync(path.join(root3, 'data', 'usage-history', 'events-2026-08.ndjson'), 'utf-8').includes('"rid":"r"'))
      && !notices3.includes('fixture-ledger-purged'),
      'a clean instance keeps every row and is not told about a repair that did nothing');
  }

  // ── the usage-origin backfill (2026-09-10) ───────────────────────────────
  // Rows written before the walk stamped `origin` say nothing about WHICH kind
  // of transcript produced them, and an agent row carries the agent's own cwd —
  // so a git-worktree agent is its own row in "By project". The fixture is
  // built in the SHAPE OF DISK: a real transcript tree (main + subagent +
  // workflow, the workflow agent running in a worktree) beside an ndjson shard.
  {
    const root4 = path.join(tmp, 'inst4');
    const home4 = path.join(tmp, 'home4');
    const hist4 = path.join(root4, 'data', 'usage-history');
    fs.mkdirSync(hist4, { recursive: true });
    const SID = 'cccccccc-dddd-4eee-8fff-aaaaaaaaaaaa';
    const PROJ = path.join(home4, '.claude', 'projects', '-home-u-work');
    const REPO = '/home/u/work';
    const TREE = '/home/u/work/.claude/worktrees/agent-bbb';
    const rec = (rid, cwd) => JSON.stringify({
      type: 'assistant', requestId: rid, timestamp: '2026-08-09T08:00:00.000Z', cwd,
      message: { id: 'msg_' + rid, model: 'claude-fable-5', usage: { input_tokens: 100, output_tokens: 50 } },
    }) + '\n';
    const w = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
    w(path.join(PROJ, SID + '.jsonl'), rec('req_main', REPO));
    w(path.join(PROJ, SID, 'subagents', 'agent-aaa.jsonl'), rec('req_sub', REPO));
    w(path.join(PROJ, SID, 'subagents', 'workflows', 'wf_run7', 'agent-bbb.jsonl'), rec('req_wf', TREE));

    const ev = (o) => JSON.stringify({ rid: o.rid, ts: o.ts, sid: SID, be: o.be || 'claude', model: 'claude-fable-5', acct: null, atype: 'global', cwd: o.cwd ?? null, ...(o.origin ? { origin: o.origin, agent: o.agent } : {}), i: 10, cw5: 0, cw1: 0, cr: 0, o: 50, tier: null });
    const shard4 = path.join(hist4, 'events-2026-08.ndjson');
    fs.writeFileSync(shard4, [
      ev({ rid: 'req_main', ts: 1000, cwd: REPO }),
      ev({ rid: 'req_sub', ts: 2000, cwd: REPO }),
      ev({ rid: 'req_wf', ts: 3000, cwd: TREE }),                                  // the worktree row — the whole point
      ev({ rid: 'cx:tid:1050', ts: 4000, cwd: '/tmp/cx', be: 'codex' }),
      ev({ rid: 'req_gone', ts: 5000, cwd: REPO }),                                // transcript rotated away
      ev({ rid: 'req_walked', ts: 6000, cwd: REPO, origin: 'workflow', agent: 'agent-zzz' }), // already stamped by the walk
      'not json at all',
    ].join('\n') + '\n');
    const preRows = fs.readFileSync(shard4, 'utf-8').split('\n').filter(Boolean);
    ok(preRows.filter((l) => /"origin"/.test(l)).length === 1,
      'NEGATIVE CONTROL: before the migration only the one walk-stamped row carries an origin (the assertions below are not vacuous)');

    create({ rootDir: root4, homeDir: home4, serverNotice: () => {} }).runLocalMigrations();
    const rows = fs.readFileSync(shard4, 'utf-8').split('\n').filter(Boolean);
    const by = {}; for (const l of rows) { let r; try { r = JSON.parse(l); } catch { continue; } by[r.rid] = r; }
    ok(by.req_main?.origin === 'main' && by.req_main.cwd === REPO && !by.req_main.wcwd && !by.req_main.agent,
      'a row from the conversation\'s own transcript is "main" and gains nothing else');
    ok(by.req_sub?.origin === 'subagent' && by.req_sub.agent === 'agent-aaa' && by.req_sub.cwd === REPO && by.req_sub.wcwd === undefined,
      'a subagent row names its agent file; its cwd already WAS the project\'s, so no wcwd is invented');
    ok(by.req_wf?.origin === 'workflow' && by.req_wf.wf === 'wf_run7' && by.req_wf.agent === 'agent-bbb'
      && by.req_wf.cwd === REPO && by.req_wf.wcwd === TREE,
      `a workflow row is attributed to the PARENT project and keeps its worktree as wcwd (${by.req_wf?.cwd} / ${by.req_wf?.wcwd})`);
    ok(by['cx:tid:1050']?.origin === 'main' && by['cx:tid:1050'].cwd === '/tmp/cx',
      'a codex row is "main" by RULE (sub-agent rollouts are merged into the parent thread) — no transcript lookup, no cwd change');
    ok(by.req_gone?.origin === 'unknown',
      'a row whose transcript is gone is HONESTLY "unknown" — never guessed into "main"');
    ok(by.req_walked?.origin === 'workflow' && by.req_walked.agent === 'agent-zzz',
      'a row the WALK already stamped is left exactly as it is');
    ok(rows[rows.length - 1] === 'not json at all', 'an unparseable line is kept verbatim (we only rewrite what we can name)');

    const adirs = fs.readdirSync(path.join(root4, 'data', 'archive')).filter((f) => f.startsWith('usage-origin-backfill-'));
    ok(adirs.length === 1, `the shard copies are archived in a DATED directory: ${adirs.join(',')}`);
    const acopy = fs.readFileSync(path.join(root4, 'data', 'archive', adirs[0], 'events-2026-08.ndjson'), 'utf-8');
    ok(acopy.split('\n').filter(Boolean).length === preRows.length && acopy.split('\n').filter(Boolean).filter((l) => /"origin"/.test(l)).length === 1,
      'the archive is a VERBATIM copy of the pre-migration shard (archive, then rewrite — never destroy)');
    const man = JSON.parse(fs.readFileSync(path.join(root4, 'data', 'archive', adirs[0], '_migration.json'), 'utf-8'));
    ok(man.migration === '2026-09-usage-origin-backfill' && verdictOf(man.shards.includes('events-2026-08.ndjson')),
      'the archive says WHICH migration copied it (a directory of unlabelled ndjson is not a recovery path)');

    // IDEMPOTENT — the function itself, not just the ledger belt.
    const { backfillUsageOrigin } = require('../src/usage-origin-backfill.js');
    const again = backfillUsageOrigin({ dataDir: path.join(root4, 'data'), projectsDir: path.join(home4, '.claude', 'projects'), id: 'again' });
    ok(again.changed === 0 && again.shardsRewritten === 0 && again.already === 6,
      'the repair itself is idempotent on an already-stamped ledger', JSON.stringify(again));

    // A clean instance with no ledger at all must not walk anything.
    const root5 = path.join(tmp, 'inst5');
    fs.mkdirSync(path.join(root5, 'data'), { recursive: true });
    const rep5 = backfillUsageOrigin({ dataDir: path.join(root5, 'data'), projectsDir: path.join(home4, '.claude', 'projects'), id: 'none' });
    ok(rep5.shards === 0 && rep5.transcripts === 0 && rep5.rowsIn === 0,
      'no ledger ⇒ no transcript walk at all (the expensive half is never paid for nothing)', JSON.stringify(rep5));

    // row B-54e3 (主开发 r9237): THE LINE BOUND — a transcript record past it is never handed on (never held whole or parsed): its
    // rid is not found, so its row is honestly «unknown», and the report says how many were not read. The suite's small bound
    // (64 KiB) through the module's seam; the record 200 KiB
    {
      const BF = require('../src/usage-origin-backfill.js');
      const root6 = path.join(tmp, 'inst6'), home6 = path.join(tmp, 'home6'), hist6 = path.join(root6, 'data', 'usage-history');
      fs.mkdirSync(hist6, { recursive: true });
      const big = JSON.stringify({ type: 'assistant', requestId: 'req_big', timestamp: '2026-08-09T08:00:00.000Z', cwd: REPO, message: { id: 'msg_big', model: 'claude-fable-5', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: 'q'.repeat(200 * 1024) }] } }) + '\n';
      w(path.join(home6, '.claude', 'projects', '-home-u-work', SID + '.jsonl'), rec('req_m6', REPO) + big);
      const shard6 = path.join(hist6, 'events-2026-08.ndjson');
      const run6 = (bound) => {
        fs.writeFileSync(shard6, [ev({ rid: 'req_m6', ts: 1000, cwd: REPO }), ev({ rid: 'req_big', ts: 2000, cwd: REPO })].join('\n') + '\n');
        BF._setBackfillLineBoundForTest(bound);
        try { return BF.backfillUsageOrigin({ dataDir: path.join(root6, 'data'), projectsDir: path.join(home6, '.claude', 'projects'), id: 'line-bound' }); } finally { BF._setBackfillLineBoundForTest(null); }
      };
      const origins = () => Object.fromEntries(fs.readFileSync(shard6, 'utf-8').split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return [r.rid, r.origin]; }));
      const rep6 = run6(64 * 1024), o6 = origins();
      const rep6r = run6(null), o6r = origins();
      ok(o6.req_m6 === 'main' && o6.req_big === 'unknown' && !!rep6.notRead && rep6.notRead.records === 1 && rep6.notRead.bytes === Buffer.byteLength(big) - 1 && o6r.req_big === 'main' && !rep6r.notRead,
        `B-54e3: a ${Math.round(Buffer.byteLength(big) / 1024)} KiB transcript record past a 64 KiB line bound is never handed on — its row honestly «unknown», the report says it (${JSON.stringify(rep6.notRead)}) — RED (the bound off): it is read (${o6r.req_big})`, JSON.stringify({ o6, o6r }));
    }
  }

  // ── the weekly-lanes unfold (inc-mubu23bd-5vxi, 2026-09-21) ─────────────
  // Since 2.361.2 a `seven_day_overage_included` rate_limit_event (the 2.1.274
  // binary's own "per-model bucket", about twice the plan week on every capped
  // account) was written into the PLAN weekly lane. The fixture is the
  // incident's cache VERBATIM (plan 7d 86 %, source rate-limit-event, the
  // Fable cap right), the account's api-phase-verified window sidecar, a pool
  // whose per-session link names the account, and the owner's session buffer
  // whose tail holds an OLDER windowed event, the owner's record verbatim, and
  // non-event lines after it. Beside it: a PANEL-sourced key with the same
  // wrong number (never touched), an event-sourced key with no linked buffer
  // (left), an event-sourced key whose linked event states ANOTHER account's
  // weekly reset (left, by the readings-by-window rule), and a codex session
  // linked to the fixture account that must not count as evidence.
  {
    const root6 = path.join(tmp, 'inst6');
    const d6 = path.join(root6, 'data');
    const cache6 = path.join(d6, 'usage-cache');
    for (const sub of ['usage-cache', 'session-meta', 'session-buffers', 'subs/sub-fixture-max', 'subs/sub-orphan', 'subs/sub-foreign', 'subs/sub-panel', 'pool-links/pool-p1']) fs.mkdirSync(path.join(d6, sub), { recursive: true });
    const OWNER_RECORD = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', resetsAt: 1790535600, rateLimitType: 'seven_day_overage_included', utilization: 0.87, isUsingOverage: false, surpassedThreshold: 0.75, unifiedWindows: { five_hour: { utilization: 0.09, resetsAt: 1790048400 }, seven_day: { utilization: 0.43, resetsAt: 1790535600 }, seven_day_overage_included: { utilization: 0.87, resetsAt: 1790535600 } } }, uuid: 'e2e00000-0000-4000-8000-000000000001', session_id: 'e2e00000-0000-4000-8000-000000000002' };
    const OLDER = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: 1790048400, rateLimitType: 'five_hour', unifiedWindows: { five_hour: { utilization: 0.05, resetsAt: 1790048400 }, seven_day: { utilization: 0.40, resetsAt: 1790535600 }, seven_day_overage_included: { utilization: 0.80, resetsAt: 1790535600 } } }, uuid: 'e2e00000-0000-4000-8000-000000000003', session_id: 'e2e00000-0000-4000-8000-000000000002' };
    const incident = { fiveHour: { utilization: 0.09, resetsAt: 1790048400 }, sevenDay: { utilization: 0.86, resetsAt: 1790535600, status: 'allowed_warning' }, scopedWeekly: [{ name: 'Fable', utilization: 0.87, resetsAt: 1790535600, severity: 'normal' }], fetchedAt: 1790031730410, source: 'rate-limit-event', scopedFetchedAt: 1790030899274, overage: { inUse: false, asOf: 1790031730410, status: 'rejected', disabledReason: 'org_level_disabled' }, overallStatus: 'allowed' };
    // the sidecar is the PANEL's minute-precise instant, 60 s before the API's (the production shape on every account here)
    const sidecar = { sevenDay: 1790535540, fiveHour: 1790048340, scoped: { fable: 1790535540 }, at: 1790030899275, source: 'on-demand', verifiedAt: 1790030899275, verifiedBy: 'api-phase' };
    fs.writeFileSync(path.join(cache6, 'sub-fixture-max.json'), JSON.stringify(incident));
    fs.writeFileSync(path.join(cache6, '.window-sub-fixture-max'), JSON.stringify(sidecar));
    // the PANEL wrote this one (the same wrong number, but a producer that states the week): never touched
    const panelBytes = JSON.stringify({ ...incident, source: 'on-demand' });
    fs.writeFileSync(path.join(cache6, 'sub-panel.json'), panelBytes);
    fs.writeFileSync(path.join(cache6, '.window-sub-panel'), JSON.stringify(sidecar));
    // event-sourced, no buffer anywhere names it
    const orphanBytes = JSON.stringify({ ...incident, sevenDay: { utilization: 0.7, resetsAt: 1790535600 } });
    fs.writeFileSync(path.join(cache6, 'sub-orphan.json'), orphanBytes);
    fs.writeFileSync(path.join(cache6, '.window-sub-orphan'), JSON.stringify(sidecar));
    // event-sourced, its linked session's event states a DIFFERENT weekly reset (2 days off)
    const foreignBytes = JSON.stringify({ ...incident, sevenDay: { utilization: 0.9, resetsAt: 1790708400 } });
    fs.writeFileSync(path.join(cache6, 'sub-foreign.json'), foreignBytes);
    fs.writeFileSync(path.join(cache6, '.window-sub-foreign'), JSON.stringify({ ...sidecar, sevenDay: 1790708400, scoped: {} }));
    // the pool: default link → the fixture account; the owner's session carries its own per-session link
    fs.symlinkSync(path.join(d6, 'subs', 'sub-fixture-max'), path.join(d6, 'subs', 'pool-p1'));
    fs.symlinkSync(path.join(d6, 'subs', 'sub-fixture-max'), path.join(d6, 'pool-links', 'pool-p1', 'sess-1-100'));
    fs.writeFileSync(path.join(d6, 'session-meta', 'cw-1-100.json'), JSON.stringify({ accountId: 'pool-p1', backend: 'claude', host: null, mode: 'chat' }));
    fs.writeFileSync(path.join(d6, 'session-buffers', 'sess-1-100.buf'), [
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'hello' }] } }),
      JSON.stringify(OLDER),
      JSON.stringify({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', unifiedWindows: { five_hour: { utilization: 1, resetsAt: 1790048400 }, seven_day: { utilization: 0.99, resetsAt: 1790535600 } } } }), // a REJECTION is never the evidence
      JSON.stringify(OWNER_RECORD),
      JSON.stringify({ type: 'result', subtype: 'success' }),
      'not json at all',
    ].join('\n') + '\n');
    // a codex session linked to the same account: not claude ⇒ not evidence (its buffer would say 0.99)
    fs.writeFileSync(path.join(d6, 'session-meta', 'cw-2-101.json'), JSON.stringify({ accountId: 'sub-fixture-max', backend: 'codex', mode: 'chat' }));
    fs.writeFileSync(path.join(d6, 'session-buffers', 'sess-2-101.buf'), JSON.stringify({ ...OWNER_RECORD, rate_limit_info: { ...OWNER_RECORD.rate_limit_info, unifiedWindows: { ...OWNER_RECORD.rate_limit_info.unifiedWindows, seven_day: { utilization: 0.99, resetsAt: 1790535600 } } } }) + '\n');
    // the foreign account's own session, stating the fixture account's window (a lag shadow's shape)
    fs.writeFileSync(path.join(d6, 'session-meta', 'cw-1-102.json'), JSON.stringify({ accountId: 'sub-foreign', backend: 'claude', mode: 'chat' }));
    fs.writeFileSync(path.join(d6, 'session-buffers', 'sess-1-102.buf'), JSON.stringify(OWNER_RECORD) + '\n');
    const notices6 = [];
    const m6 = create({ rootDir: root6, homeDir: scratchHomeDir, serverNotice: (k) => notices6.push(k) });
    const res6 = m6.runLocalMigrations();
    ok(res6.find((r) => r.id === '2026-09-weekly-lanes-unfold')?.status === 'ran', 'the weekly-lanes unfold is registered and ran');
    const rd6 = (k) => JSON.parse(fs.readFileSync(path.join(cache6, k + '.json'), 'utf-8'));
    const fx = rd6('sub-fixture-max');
    ok(Math.abs(fx.sevenDay.utilization - 0.43) < 1e-9 && fx.sevenDay.resetsAt === 1790535600 && fx.sevenDay.status === 'allowed',
      'the plan week reads 0.43 — the NEWEST windowed event\'s unifiedWindows.seven_day, not the older 0.40, not the rejection\'s 0.99, not the bucket\'s 0.86', JSON.stringify(fx.sevenDay));
    const fable = (fx.scopedWeekly || []).find((s) => s.name === 'Fable');
    ok(gateOf(fable) && Math.abs(fable.utilization - 0.87) < 1e-9 && fable.status === 'allowed_warning' && !(fx.scopedWeekly || []).some((s) => s.name === 'Model cap'),
      'Fable reads 0.87 with the representative\'s warning — named through the sidecar, no placeholder', JSON.stringify(fx.scopedWeekly));
    ok(Math.abs(fx.fiveHour.utilization - 0.09) < 1e-9 && fx.fiveHour.resetsAt === 1790048400, 'the 5-hour lane is exactly what it was (a tail line has no clock; the 5h was never the bucket\'s victim)', JSON.stringify(fx.fiveHour));
    const plan = (fx.limits || []).find((l) => l.limitId === 'plan'), fl = (fx.limits || []).find((l) => l.limitId === 'model:fable');
    ok(gateOf(plan) && plan.windows.find((w) => w.kind === '7d').usedPct === 43 && plan.source === 'rate-limit-event' && gateOf(fl) && fl.windows[0].usedPct === 87,
      'the typed limits agree (plan 7d 43, model:fable 87) and the plan\'s provenance stays the event\'s — the number came from the session\'s own record', JSON.stringify((fx.limits || []).map((l) => [l.limitId, l.source, l.windows.map((w) => [w.kind, w.usedPct])])));
    ok(fx.fetchedAt > incident.fetchedAt && plan.windows.find((w) => w.kind === '7d').measuredAt > incident.fetchedAt,
      'the reading\'s clock never regresses the file\'s freshness stamp (the anchors sweep and both newest-wins merges rank on it)', JSON.stringify({ was: incident.fetchedAt, now: fx.fetchedAt }));
    // (the registry's earlier quota-limits backfill stamps `limits` onto every
    // pre-model file first — its job — so "untouched" is judged on the numbers,
    // the producer and the freshness stamp, never on bytes)
    const same = (k, u) => { const o = rd6(k); return Math.abs(o.sevenDay.utilization - u) < 1e-9 && o.fetchedAt === incident.fetchedAt && (o.limits || []).find((l) => l.limitId === 'plan')?.windows.find((w) => w.kind === '7d').usedPct === Math.round(u * 100); };
    ok(gateOf(same('sub-panel', 0.86)) && rd6('sub-panel').source === 'on-demand', 'a PANEL-sourced plan week is never touched — its number, its producer and its freshness stamp are what the panel left');
    ok(verdictOf(same('sub-orphan', 0.7)), 'a candidate with no linked windowed event is left as it was (the next panel or event corrects it)');
    ok(verdictOf(same('sub-foreign', 0.9)), 'a candidate whose linked event states ANOTHER account\'s weekly reset is left as it was (the readings-by-window rule)');
    ok(gateOf(fs.existsSync(path.join(cache6, '.window-sub-fixture-max'))) && fs.readFileSync(path.join(cache6, '.window-sub-fixture-max'), 'utf-8') === JSON.stringify(sidecar), 'the established-window sidecar is read, never written');
    const { unfoldWeeklyLanes } = require('../src/weekly-lanes-unfold.js');
    // the archive: the pre-repair object verbatim + a manifest naming the migration
    const adirs6 = fs.readdirSync(path.join(d6, 'archive')).filter((f) => f.startsWith('weekly-lanes-unfold-'));
    const arch6 = adirs6.length === 1 ? JSON.parse(fs.readFileSync(path.join(d6, 'archive', adirs6[0], 'sub-fixture-max.json'), 'utf-8')) : null;
    ok(gateOf(arch6) && Math.abs(arch6.sevenDay.utilization - 0.86) < 1e-9 && arch6.fetchedAt === incident.fetchedAt && arch6.source === 'rate-limit-event',
      `the pre-repair object (plan 7d 0.86, the incident's stamp) is archived in a dated directory before the rewrite (${adirs6.join(',')})`);
    const man6 = JSON.parse(fs.readFileSync(path.join(d6, 'archive', adirs6[0], '_migration.json'), 'utf-8'));
    ok(man6.migration === '2026-09-weekly-lanes-unfold' && man6.keys.length === 1 && man6.keys[0] === 'sub-fixture-max' && !fs.existsSync(path.join(d6, 'archive', adirs6[0], 'sub-panel.json')),
      'the manifest names the migration and exactly the key it rewrote', JSON.stringify(man6));
    ok(notices6.filter((k) => k === 'weekly-lanes-unfolded').length === 1, 'ONE server notice says what was repaired (a repair nobody can see ran is a repair nobody can verify ran)', JSON.stringify(notices6));
    // the report, per key
    const rep6 = unfoldWeeklyLanes({ dataDir: d6, id: 'again' });
    const verb = (k) => rep6.keys.find((r) => r.key === k)?.action;
    ok(rep6.candidates === 3 && verb('sub-fixture-max') === 'already' && verb('sub-orphan') === 'left' && verb('sub-foreign') === 'left' && verb('sub-panel') === 'kept',
      'IDEMPOTENT + a verb per key: the rewritten key is now `already`, the two candidates without evidence stay `left`, the panel-sourced key is `kept`', JSON.stringify(rep6));
    ok(gateOf(/is not this account's/.test(rep6.keys.find((r) => r.key === 'sub-foreign').why)) && verdictOf(/no live buffer/.test(rep6.keys.find((r) => r.key === 'sub-orphan').why)),
      'each `left` names its reason (foreign window vs no linked buffer)');
    ok(fs.readdirSync(path.join(d6, 'archive')).filter((f) => f.startsWith('weekly-lanes-unfold-')).length === 1 && fs.readdirSync(path.join(d6, 'archive', adirs6[0])).length === 2,
      'a second run archives nothing twice');
    // r12999 (主开发 r12994 / r12999): THE REPORT NAMES NO ADDRESS — migrations.js journals it whole (the weekly-lanes-unfold line, its
    // json); its keys are the reading files' NAMES, where an address's at sign is «_» (cacheFileName): each is its journal word
    // (usage-cache-write fileKeyWordOf — a dotted key by its kind), a row id as itself (the verbs above)
    {
      const dw = path.join(tmp, 'unfold-words'), cw = path.join(dw, 'usage-cache'), SEEN = /example\.test|someone[@_]/;
      fs.mkdirSync(cw, { recursive: true });
      fs.copyFileSync(path.join(cache6, 'sub-panel.json'), path.join(cw, 'someone_example.test.json'));   // a panel-sourced plan week, filed under a key holding an address
      const repW = unfoldWeeklyLanes({ dataDir: dw, id: 'words' });
      ok(repW.kept === 1 && repW.keys.length === 1 && repW.keys[0].key === 'email:…' && repW.keys[0].action === 'kept' && !SEEN.test(JSON.stringify(repW)),
        'r12999 the report over a file of a key holding an address: its key is said by its kind (email:…) — the address (or its file spelling) nowhere in the report the journal prints whole', JSON.stringify(repW));
      // 主开发 r13008 (2) at the unfold's own line: the capture's write THROWS a storage error quoting the reading file's path — the
      // report's refusal says its code (the capture's catch), never its message (r2's scene below, its archive writable)
      const dT = path.join(tmp, 'unfold-throw'), cT = path.join(dT, 'usage-cache');
      for (const sub of ['usage-cache', 'session-meta', 'session-buffers', 'subs/sub-r']) fs.mkdirSync(path.join(dT, sub), { recursive: true });
      fs.writeFileSync(path.join(cT, 'sub-r.json'), JSON.stringify(incident));
      fs.writeFileSync(path.join(cT, '.window-sub-r'), JSON.stringify(sidecar));
      fs.writeFileSync(path.join(dT, 'session-meta', 'cw-7-100.json'), JSON.stringify({ accountId: 'sub-r', backend: 'claude', mode: 'chat' }));
      fs.writeFileSync(path.join(dT, 'session-buffers', 'sess-7-100.buf'), JSON.stringify(OWNER_RECORD) + '\n');
      const UWm = require('../src/usage-cache-write.js'), realW = UWm.writeCacheObject;
      UWm.writeCacheObject = (a) => { if (a && a.key === 'sub-r') throw Object.assign(new Error(`EIO: i/o error, open '${path.join(cT, 'someone_example.test.json')}'`), { code: 'EIO' }); return realW(a); };
      let repT; try { repT = unfoldWeeklyLanes({ dataDir: dT, id: 'words-throw' }); } finally { UWm.writeCacheObject = realW; }
      const kT = repT.keys.find((k) => k.key === 'sub-r');
      ok(repT.refused === 1 && !!kT && kT.action === 'refused' && kT.why === 'write refused: EIO' && !SEEN.test(JSON.stringify(repT)),
        'r13008 (2) the unfold\'s write throwing a storage error that quotes the file\'s path: its refusal says the code (write refused: EIO) — the file spelling nowhere in the report', JSON.stringify(repT.keys));
      // B-574d U2a: a reading that is held and not on the disk yet is no window repaired (the ledger must not say «done» of a file that would hold the old figures after a kill)
      fs.writeFileSync(path.join(cT, 'sub-r.json'), JSON.stringify(incident));
      UWm.writeCacheObject = (a) => { const r = realW(a); return a && a.key === 'sub-r' ? { ...r, unsaved: 'EROFS' } : r; };
      let repH; try { repH = unfoldWeeklyLanes({ dataDir: dT, id: 'words-held' }); } finally { UWm.writeCacheObject = realW; }
      const kH = repH.keys.find((k) => k.key === 'sub-r'); ok(repH.refused === 1 && !!kH && kH.action === 'refused' && kH.why === 'write refused: EROFS', 'B-574d: a window whose write waits for the disk counts as refused, by its code', JSON.stringify(repH.keys));
      // 主开发 r13008 (1): THE BACKFILL's JOURNAL LINE, through the registry itself (the journal lines are migrations.js's): two files of
      // keys holding an address are two LIST rows with the same word (a list never merges them); neither spelling in any line of the run
      const rootJ = path.join(tmp, 'inst-words'), cJ = path.join(rootJ, 'data', 'usage-cache'), SEEN2 = /example\.test|someone[@_]|another[@_]/;
      fs.mkdirSync(cJ, { recursive: true });
      for (const n of ['someone_example.test', 'another_example.test']) fs.copyFileSync(path.join(cache6, 'sub-panel.json'), path.join(cJ, n + '.json'));
      const heard = [], keep = { log: console.log, warn: console.warn, error: console.error };
      console.log = (...a) => heard.push(a.join(' ')); console.warn = (...a) => heard.push(a.join(' ')); console.error = (...a) => heard.push(a.join(' '));
      try { create({ rootDir: rootJ, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations(); } finally { Object.assign(console, keep); }
      const lineOf = (head) => { const l = heard.find((x) => x.startsWith(head)); try { return l ? JSON.parse(l.slice(head.length)) : null; } catch { return null; } };
      const bf = lineOf('[migrate] quota-limits backfill: '), uf = lineOf('[migrate] weekly-lanes-unfold: ');
      ok(!!bf && Array.isArray(bf.files) && bf.files.length === 2 && bf.files.every((p) => Array.isArray(p) && p[0] === 'email:…' && typeof p[1] === 'number') && !('byKey' in bf)
        && !!uf && Array.isArray(uf.keys) && uf.keys.length === 2 && uf.keys.every((k) => k.key === 'email:…') && !heard.some((x) => SEEN2.test(x)),
        'r13008 (1) the registry over two files of keys holding an address: the backfill\'s journal line holds the counts and two LIST rows (email:…, n), no map; the unfold\'s line two rows of email:… — neither spelling in any journal line of the run',
        JSON.stringify({ bf, uf: uf && uf.keys, seen: heard.filter((x) => SEEN2.test(x)) }).slice(0, 900));
    }
    // the second run's ledger belt: the registry does not re-run it
    ok(m6.runLocalMigrations().find((r) => r.id === '2026-09-weekly-lanes-unfold')?.status === 'already', 'the ledger records the run (never re-run by content sniffing)');
    // WHAT THE TASKBAR READS: /api/usage's per-account payload over the repaired directory
    // (usage-routes' ingestPassiveUsage re-reads the cache dir on every call)
    {
      const routes = {};
      const app = { get: (p, h) => { routes[`GET ${p}`] = h; }, post: (p, h) => { routes[`POST ${p}`] = h; }, locals: {} };
      const roster = [{ id: 'sub-fixture-max', name: 'Member Max', type: 'subscription', email: null }, { id: 'sub-panel', name: 'Member P', type: 'subscription', email: null }];
      const accounts = { list: () => ({ accounts: roster }), decisionList: () => ({ accounts: roster }), signinFactsSettled: async () => ({ since: 0, facts: new Map() }), displayReaderOf: () => null, subscriptionStatus: () => ({ loggedIn: false, email: null }), codexGlobalStatus: () => ({ loggedIn: false, email: null }), subCredsPath: (id) => path.join(d6, 'subs', id, '.credentials.json') };
      const { setupUsage } = require('../src/usage-routes.js');
      setupUsage({ app, accounts, activeSessions: new Map(), serverSetting: () => null, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), USAGE_CACHE_FILE: path.join(d6, 'usage-cache.json'), USAGE_CACHE_DIR: cache6, CODEX_SESSIONS_DIR: path.join(d6, 'codex-sessions'), META_DIR: path.join(d6, 'session-meta'), AVAILABLE_MODELS: { claude: [] }, BUFFERS_DIR: path.join(d6, 'session-buffers') });
      const payload = await new Promise((resolve) => routes['GET /api/usage']({}, { json: resolve }));
      const a = payload?.accounts?.['sub-fixture-max'];
      ok(gateOf(a) && Math.abs(a.sevenDay.utilization - 0.43) < 1e-9 && Math.abs(a.fiveHour.utilization - 0.09) < 1e-9 && (a.scopedWeekly || []).find((s) => s.name === 'Fable')?.utilization === 0.87,
        '/api/usage for the repaired key says sevenDay 0.43 · fiveHour 0.09 · Fable 0.87 — what the taskbar donut draws', JSON.stringify(a && { f: a.fiveHour, s: a.sevenDay, sc: a.scopedWeekly }));
      ok(Math.abs(payload?.accounts?.['sub-panel']?.sevenDay?.utilization - 0.86) < 1e-9, '…and the panel-sourced neighbour still says what its panel said (0.86)');
    }
    // ── r2: a REFUSED repair is a FAILED run — retried next boot, never recorded ──
    // (the runner's contract; a report that swallowed an unwritable archive was recorded as applied
    // and the plan week kept the bucket's number for good)
    {
      const root7 = path.join(tmp, 'inst7'); const d7 = path.join(root7, 'data'); const cache7 = path.join(d7, 'usage-cache');
      for (const sub of ['usage-cache', 'session-meta', 'session-buffers', 'subs/sub-r']) fs.mkdirSync(path.join(d7, sub), { recursive: true });
      fs.writeFileSync(path.join(cache7, 'sub-r.json'), JSON.stringify(incident));
      fs.writeFileSync(path.join(cache7, '.window-sub-r'), JSON.stringify(sidecar));
      fs.writeFileSync(path.join(d7, 'session-meta', 'cw-7-100.json'), JSON.stringify({ accountId: 'sub-r', backend: 'claude', mode: 'chat' }));
      fs.writeFileSync(path.join(d7, 'session-buffers', 'sess-7-100.buf'), JSON.stringify(OWNER_RECORD) + '\n');
      fs.writeFileSync(path.join(d7, 'archive'), 'a file where the archive dir must go'); // mkdirSync(archiveDir) fails
      const m7 = create({ rootDir: root7, homeDir: scratchHomeDir, serverNotice: () => { } });
      const res7 = m7.runLocalMigrations().find((r) => r.id === '2026-09-weekly-lanes-unfold');
      const led7 = () => { try { return JSON.parse(fs.readFileSync(path.join(d7, 'migrations.json'), 'utf-8')); } catch { return { applied: {} }; } };
      const plan7 = () => JSON.parse(fs.readFileSync(path.join(cache7, 'sub-r.json'), 'utf-8')).sevenDay.utilization;
      ok(res7?.status === 'failed' && gateOf(/refused/.test(res7.error || '')) && verdictOf(/sub-r \(archive failed/.test(res7.error || '')), 'r2: an unwritable archive makes the run FAIL, naming the key and why', JSON.stringify(res7));
      ok(!led7().applied['2026-09-weekly-lanes-unfold'] && Math.abs(plan7() - 0.86) < 1e-9, 'r2: …no ledger row, and the plan week untouched (archive-before-rewrite held)', JSON.stringify({ ledger: led7().applied, plan: plan7() }));
      const rep7 = unfoldWeeklyLanes({ dataDir: d7, id: 'probe' });
      ok(rep7.refused === 1 && rep7.left === 0 && rep7.keys.find((k) => k.key === 'sub-r')?.action === 'refused', 'r2: the report says `refused`, not `left` (a refusal is the repair\'s own failure, not missing evidence)', JSON.stringify(rep7.keys));
      fs.rmSync(path.join(d7, 'archive'));
      const res7b = m7.runLocalMigrations().find((r) => r.id === '2026-09-weekly-lanes-unfold');
      ok(res7b?.status === 'ran' && !!led7().applied['2026-09-weekly-lanes-unfold'] && Math.abs(plan7() - 0.43) < 1e-9, 'r2: …the next boot retries, repairs (plan 7d 0.43) and records the run', JSON.stringify({ res7b, plan: plan7() }));
      const root8 = path.join(tmp, 'inst8'); fs.mkdirSync(path.join(root8, 'data'), { recursive: true });
      const rep8 = unfoldWeeklyLanes({ dataDir: path.join(root8, 'data'), id: 'probe' });
      ok(rep8.unreadable === null && rep8.refused === 0 && rep8.scanned === 0, 'r2 CONTROL: no usage-cache dir at all (a fresh instance) is nothing to repair — a success, never a retry loop', JSON.stringify(rep8));
    // ── r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): a session buffer's tail read SHORT (its
    // older event answered, then a zero count) is «not read»: in the run the repair is NOT run (failed, migration-input-unread:
    // no ledger row, the plan week untouched; the next boot retries); outside a run the key is left. Never the plan week written
    // from the older event because the newest was in bytes not read. RED CONTROL: the release's read (its count unread)
    {
      const root9 = path.join(tmp, 'inst9-short'); const d9 = path.join(root9, 'data'); const cache9 = path.join(d9, 'usage-cache');
      for (const sub of ['usage-cache', 'session-meta', 'session-buffers', 'subs/sub-s']) fs.mkdirSync(path.join(d9, sub), { recursive: true });
      const fresh = () => { fs.writeFileSync(path.join(cache9, 'sub-s.json'), JSON.stringify(incident)); fs.writeFileSync(path.join(cache9, '.window-sub-s'), JSON.stringify(sidecar)); };
      fresh();
      fs.writeFileSync(path.join(d9, 'session-meta', 'cw-9-100.json'), JSON.stringify({ accountId: 'sub-s', backend: 'claude', mode: 'chat' }));
      const buf9 = path.join(d9, 'session-buffers', 'sess-9-100.buf'), olderLine = JSON.stringify(OLDER) + '\n';
      fs.writeFileSync(buf9, olderLine + JSON.stringify(OWNER_RECORD) + '\n');
      const short = (fn) => {   // the buffer's descriptors only: its first read answers the older event, then 0
        const ro = fs.openSync, rr = fs.readSync, fds = new Set(); let k = 0;
        fs.openSync = function (f, ...a) { const fd = ro.call(this, f, ...a); if (String(f) === buf9) fds.add(fd); return fd; };
        fs.readSync = function (fd, b, off, len, pos, ...a) { if (fds.has(fd)) { const c = k++ === 0 ? Buffer.byteLength(olderLine) : 0; return c > 0 ? rr.call(this, fd, b, off, Math.min(c, len), pos) : 0; } return rr.call(this, fd, b, off, len, pos, ...a); };
        try { return fn(); } finally { fs.openSync = ro; fs.readSync = rr; }
      };
      const led9 = () => { try { return JSON.parse(fs.readFileSync(path.join(d9, 'migrations.json'), 'utf-8')); } catch { return { applied: {} }; } };
      const plan9 = () => JSON.parse(fs.readFileSync(path.join(cache9, 'sub-s.json'), 'utf-8')).sevenDay.utilization;
      const m9 = create({ rootDir: root9, homeDir: scratchHomeDir, serverNotice: () => { } });
      const res9 = short(() => m9.runLocalMigrations().find((r) => r.id === '2026-09-weekly-lanes-unfold'));
      ok(res9?.status === 'failed' && /could not be read/.test(res9.error || '') && !led9().applied['2026-09-weekly-lanes-unfold'] && Math.abs(plan9() - 0.86) < 1e-9,
        'r7308: the buffer\'s tail read short in the run ⇒ «not read» — the run FAILS by name, no ledger row, the plan week untouched', JSON.stringify({ res9, plan: plan9() }));
      const res9b = m9.runLocalMigrations().find((r) => r.id === '2026-09-weekly-lanes-unfold');
      ok(res9b?.status === 'ran' && Math.abs(plan9() - 0.43) < 1e-9, 'r7308: …the next boot reads it whole and repairs from the NEWEST event (0.43)', JSON.stringify({ res9b, plan: plan9() }));
      fresh();
      const WLU_SRC = fs.readFileSync(path.join(REPO_ROOT, 'src/weekly-lanes-unfold.js'), 'utf8');
      const NOW_TL = "    let got = 0;\n    while (got < len) { const n = fs.readSync(fd, buf, got, len - got, st.size - len + got); if (!(n > 0)) break; got += n; }\n    if (got < len) throw Object.assign(new Error(`${got} of ${len} bytes read — not read`), { code: 'ESHORTREAD' });\n";
      const OLD_TL = "    fs.readSync(fd, buf, 0, len, st.size - len);\n";   // stale-pins: kept — the release's read, planted back as the RED CONTROL
      const Rel = mutantCopies('migrations-short-read', REPO_ROOT).load('src/weekly-lanes-unfold.js', anchored(WLU_SRC, NOW_TL, OLD_TL, 'r7308 the release tail read'), 'release-tail-read');
      const now9 = short(() => unfoldWeeklyLanes({ dataDir: d9, id: 'probe' })), planNow = plan9();
      fresh();
      const rel9 = short(() => Rel.unfoldWeeklyLanes({ dataDir: d9, id: 'probe' })), planRel = plan9();
      ok(Math.abs(planNow - 0.86) < 1e-9 && now9.keys.find((k) => k.key === 'sub-s')?.action !== 'repaired', 'r7308: outside a run the short read leaves the key (nothing written)', JSON.stringify({ planNow, keys: now9.keys }));
      ok(Math.abs(planRel - 0.40) < 1e-9, 'r7308 RED CONTROL: the release\'s read (its count unread) takes the OLDER event for the newest and writes the plan week 0.40', JSON.stringify({ planRel }));
    }
    }
  }

  // ── the channel credential-key stamp (2026-09-22: the account model) ──
  // A record from before the model is stamped ONCE with the integration's
  // CURRENT key through the ENGINE (adapters.json's one writer); a record
  // with no integration row is left alone; an already-stamped account keeps
  // its own key; a second boot with the row's pick flipped changes nothing.
  {
    const ENG = require('../src/server/channels-engine.js');
    const STORE = require('../src/server/integration-store.js');
    const quiet = { log() {}, warn() {}, error() {} };
    const PRESETS = [
      { key: 'org1', label: 'Org 1', clientId: 'org1.apps.googleusercontent.com', clientSecret: 'org1-secret-000000' },
      { key: 'channels', label: 'Channels', clientId: 'ch.apps.googleusercontent.com', clientSecret: 'channels-secret-0000' },
    ];
    const legacyRec = (id, kind, extra = {}) => ({ id, kind, label: kind, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [], user: null }, options: {}, state: {}, lastPass: null, consecutiveFailures: 0, failureItem: null, lastAuthError: null, lastAuthAt: null, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null, ...extra });
    const root9 = path.join(tmp, 'inst9'); const d9 = path.join(root9, 'data'); fs.mkdirSync(path.join(d9, 'channels'), { recursive: true });
    const adaptersFile = path.join(d9, 'channels', 'adapters.json');
    fs.writeFileSync(adaptersFile, JSON.stringify({ v: 1, adapters: [legacyRec('gmail', 'gmail'), legacyRec('fake-poll', 'fake-poll'), legacyRec('gmail:0badcafe', 'gmail', { credentialKey: 'cluster:channels' })] }));
    // r4: an account-bound row has no card any more — its keyless pick is the
    // cluster's (`prefer` > the only one), so the pick is driven by the preset
    // LIST: org1 alone at the upgrade boot, both (⇒ prefer `channels`) after
    const presets9 = { list: [PRESETS[0]] };
    const integrations = STORE.create({ dataDir: d9, env: {}, broadcast: () => {}, drivePresets: () => presets9.list, log: quiet });
    const eng = ENG.create({ dataDir: d9, env: {}, integrations, log: quiet });   // never started: no scheduler, no flows
    const m9 = create({ rootDir: root9, homeDir: scratchHomeDir, serverNotice: () => { }, channels: eng });
    const disk = () => JSON.parse(fs.readFileSync(adaptersFile, 'utf-8')).adapters;
    const drain = () => eng.store.adapters.update(() => { });   // the serialized door — the stamp's write is queued behind it
    const res9 = m9.runLocalMigrations().find((r) => r.id === '2026-09-channel-credential-key');
    await drain();
    // B-a09e: a STEPPED migration — «started» at the boot, recorded in the ledger once its write LANDED (the drain lands after it)
    const led9 = () => { try { return JSON.parse(fs.readFileSync(path.join(d9, 'migrations.json'), 'utf-8')).applied || {}; } catch { return {}; } };
    for (let i = 0; i < 400 && !led9()['2026-09-channel-credential-key']; i++) await new Promise((r) => setTimeout(r, 5));   // (r20215: beside the loop)
    ok(res9?.status === 'started' && !!led9()['2026-09-channel-credential-key'], 'B-a09e: the stamp is a STEPPED migration — «started» at the boot, recorded once adapters.json holds the stamp', JSON.stringify({ res9, applied: !!led9()['2026-09-channel-credential-key'] }));
    ok(disk().find((r) => r.id === 'gmail').credentialKey === 'cluster:org1', 'a legacy gmail record is stamped with the integration\'s CURRENT key (cluster:org1) through the engine\'s door', JSON.stringify({ res9, disk: disk().map((r) => [r.id, r.credentialKey]) }));
    ok(!('credentialKey' in disk().find((r) => r.id === 'fake-poll')), 'a record with no integration row is left alone');
    ok(disk().find((r) => r.id === 'gmail:0badcafe').credentialKey === 'cluster:channels', 'an already-stamped further account keeps ITS key');
    ok(eng.adapterRecords().adapters.find((r) => r.id === 'gmail').credentialKey === 'cluster:org1', 'the LIVE record carries the stamp (an adapter built from now on reads it)');
    presets9.list = PRESETS.slice();   // the pick flips (prefer channels) before the next boot
    ok(integrations.resolveIntegration('gmail').credentialKey === 'cluster:channels', 'FIXTURE: the row\'s pick is now channels');
    const res9b = m9.runLocalMigrations().find((r) => r.id === '2026-09-channel-credential-key');
    await drain();
    ok(res9b?.status === 'already' && disk().find((r) => r.id === 'gmail').credentialKey === 'cluster:org1', 'idempotent: the next boot skips it by ledger and the stamp stays org1 whatever the pick says now');
    const again = eng.stampCredentialKeys(); await again.write;
    ok(again.stamped.length === 0 && again.skipped.map((s) => `${s.id}:${s.why}`).sort().join() === 'fake-poll:no-integration,gmail:0badcafe:already,gmail:already', 'the stamp itself is idempotent: every record `already` or `no-integration`', JSON.stringify(again.skipped));
    // no engine on this boot: a legacy REAL record makes the run FAIL by name (retried next boot); no records at all is a success
    const root10 = path.join(tmp, 'inst10'); const d10 = path.join(root10, 'data'); fs.mkdirSync(path.join(d10, 'channels'), { recursive: true });
    fs.writeFileSync(path.join(d10, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [legacyRec('gmail', 'gmail')] }));
    const res10 = create({ rootDir: root10, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === '2026-09-channel-credential-key');
    const led10 = JSON.parse(fs.readFileSync(path.join(d10, 'migrations.json'), 'utf-8'));
    ok(res10?.status === 'failed' && gateOf(/no channels engine/.test(res10.error)) && gateOf(/gmail/.test(res10.error)) && !led10.applied['2026-09-channel-credential-key'], 'without an engine a legacy real record FAILS the run by name — never recorded as a no-op', JSON.stringify(res10));
    const root11 = path.join(tmp, 'inst11'); fs.mkdirSync(path.join(root11, 'data'), { recursive: true });
    const res11 = create({ rootDir: root11, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === '2026-09-channel-credential-key');
    ok(res11?.status === 'ran', 'CONTROL: a fresh instance (no adapters.json) is nothing to stamp — a success');
    // the resolver names nothing (no presets, no own values): the record is left unstamped and the run still succeeds
    const root12 = path.join(tmp, 'inst12'); const d12 = path.join(root12, 'data'); fs.mkdirSync(path.join(d12, 'channels'), { recursive: true });
    fs.writeFileSync(path.join(d12, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [legacyRec('gmail', 'gmail')] }));
    const s12 = STORE.create({ dataDir: d12, env: {}, broadcast: () => {}, drivePresets: () => [], log: quiet });
    const e12 = ENG.create({ dataDir: d12, env: {}, integrations: s12, log: quiet });
    const res12 = create({ rootDir: root12, homeDir: scratchHomeDir, serverNotice: () => { }, channels: e12 }).runLocalMigrations().find((r) => r.id === '2026-09-channel-credential-key');
    await e12.store.adapters.update(() => { });
    ok(res12?.status === 'started' && !('credentialKey' in JSON.parse(fs.readFileSync(path.join(d12, 'channels', 'adapters.json'), 'utf-8')).adapters[0]), 'a record whose integration resolves to nothing is left unstamped (it keeps following the row\'s pick) and the run succeeds');
    // ── verifier r1: THE TOKEN'S OWN EVIDENCE WINS ──
    // A Gmail token records the preset key it was exchanged under
    // (`clusterKey`; null = the user's own values); the stamp names THAT
    // client when this instance still offers it, whatever the row's pick says
    // now — the pre-fix migration stamped the pick, so an org1-minted token
    // was re-bound to the channels client the moment the pick had flipped
    // before the upgrade (Google: invalid_client), the exact case the model
    // exists for. A key the token names but the env withdrew, a token that
    // names nothing (Lark), no token, an undecryptable token ⇒ the row's pick.
    const SB = require('../src/secret-box.js');
    const root13 = path.join(tmp, 'inst13'); const d13 = path.join(root13, 'data'); fs.mkdirSync(path.join(d13, 'channels'), { recursive: true });
    const box13 = SB.secretBox(path.join(d13, ENG.KEY_FILE));   // the engine's own box — the key file is minted here, the engine reads the same one
    const held = (id, kind, tok, extra = {}) => legacyRec(id, kind, { auth: { tokenEnc: box13.enc(JSON.stringify({ access_token: 'at-x', expiresAt: 1, refresh_token: 'rt-x', scopes: ['s'], ...tok })), expiresAt: null, scopes: ['s'], user: 'member.x@example.com' }, ...extra });
    fs.writeFileSync(path.join(d13, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [
      held('gmail', 'gmail', { clusterKey: 'org1' }),                   // minted under org1 — the row's pick is channels
      held('gmail:00000001', 'gmail', { clusterKey: null }),            // minted under the user's OWN values (gmail writes null for source user) — none saved now
      held('gmail:00000002', 'gmail', { clusterKey: 'gone' }),          // minted under a preset the env no longer offers
      held('lark', 'lark', {}),                                         // a Lark token names nothing
      legacyRec('gmail:00000003', 'gmail'),                             // never authenticated
      legacyRec('gmail:00000004', 'gmail', { auth: { tokenEnc: 'not-a-blob', expiresAt: null, scopes: [], user: null } }),   // undecryptable
    ] }));
    const s13 = STORE.create({ dataDir: d13, env: { VIBESPACE_INTEGRATIONS: JSON.stringify([{ id: 'lark', key: 'tA', label: 'Tenant A', values: { appId: 'cli_a', appSecret: 'fs-a' } }]) }, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
    // the row's pick is `channels` (both presets, prefer) — flipped BEFORE the upgrade, the pre-fix symptom
    const larkPick = s13.resolveIntegration('lark').credentialKey;
    ok(s13.resolveIntegration('gmail').credentialKey === 'cluster:channels' && larkPick === 'cluster:tA', `FIXTURE: the gmail row's pick is channels, the lark row's is its one tenant (${larkPick})`);
    const e13 = ENG.create({ dataDir: d13, env: {}, integrations: s13, log: quiet });
    const res13 = create({ rootDir: root13, homeDir: scratchHomeDir, serverNotice: () => { }, channels: e13 }).runLocalMigrations().find((r) => r.id === '2026-09-channel-credential-key');
    await e13.store.adapters.update(() => { });
    const k13 = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(d13, 'channels', 'adapters.json'), 'utf-8')).adapters.map((r) => [r.id, r.credentialKey || null]));
    ok(res13?.status === 'started' && k13.gmail === 'cluster:org1', `the token's OWN client wins: an org1-minted token is stamped cluster:org1 although the row's pick is channels (${JSON.stringify(k13)})`);
    ok(k13['gmail:00000001'] === 'cluster:channels' && k13['gmail:00000002'] === 'cluster:channels' && k13['gmail:00000003'] === 'cluster:channels' && k13['gmail:00000004'] === 'cluster:channels', 'a token naming `own` with no values saved, a withdrawn preset, no token, an undecryptable token ⇒ the row\'s pick (what refreshed them until now)');
    ok(k13.lark === 'cluster:tA', 'a Lark token names nothing ⇒ the row\'s pick');
    // the report names the evidence per record (the [migrate] line prints it)
    const root14 = path.join(tmp, 'inst14'); const d14 = path.join(root14, 'data'); fs.mkdirSync(path.join(d14, 'channels'), { recursive: true });
    const box14 = SB.secretBox(path.join(d14, ENG.KEY_FILE));
    const held14 = (id, tok) => legacyRec(id, 'gmail', { auth: { tokenEnc: box14.enc(JSON.stringify({ access_token: 'at-y', expiresAt: 1, refresh_token: 'rt-y', scopes: ['s'], ...tok })), expiresAt: null, scopes: ['s'], user: null } });
    fs.writeFileSync(path.join(d14, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [held14('gmail', { clusterKey: null }), held14('gmail:00000005', { clusterKey: 'org1' }), held14('gmail:00000006', { clusterKey: 'gone' })] }));
    // the retired card's own values, as a pre-r4 instance left them in
    // integrations.json (the card that wrote them is gone — r4 — so they are
    // written here the way the store sealed them: under `.integrations-key`)
    fs.writeFileSync(path.join(d14, 'integrations.json'), JSON.stringify({ version: 1, integrations: { gmail: { values: { clientId: 'own.apps.googleusercontent.com', clientSecret: SB.secretBox(path.join(d14, STORE.KEY_FILE)).enc('own-sec-01') }, clusterKey: null } } }));
    const s14 = STORE.create({ dataDir: d14, env: {}, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
    const e14 = ENG.create({ dataDir: d14, env: {}, integrations: s14, log: quiet });
    const rep14 = e14.stampCredentialKeys(); await rep14.write;
    const by14 = Object.fromEntries(rep14.stamped.map((r) => [r.id, r]));
    ok(gateOf(by14.gmail) && by14.gmail.key === 'own' && by14.gmail.evidence === 'token' && by14.gmail.tokenKey === 'own', `a token minted under the user's own values is stamped \`own\` with evidence 'token' while those values are complete (r4: \`own\` is no longer OFFERED, but a token minted under it stays bound to it — the own → custom copy below moves the values onto the record) (${JSON.stringify(by14.gmail)})`);
    ok(gateOf(by14['gmail:00000005']) && by14['gmail:00000005'].key === 'cluster:org1' && by14['gmail:00000005'].evidence === 'token', 'an org1-minted token is stamped org1 with evidence \'token\'');
    ok(gateOf(by14['gmail:00000006']) && by14['gmail:00000006'].key === 'cluster:channels' && by14['gmail:00000006'].evidence === 'row-pick' && by14['gmail:00000006'].tokenKey === 'cluster:gone', 'a withdrawn key falls to the row\'s pick (r4: the cluster\'s — the saved own values are never a pick) with evidence \'row-pick\' and the token\'s own key NAMED beside it', JSON.stringify(by14['gmail:00000006']));
    try { eng.stop(); e12.stop(); e13.stop(); e14.stop(); } catch { }
  }

  // ── 2026-09-channel-custom-client-inline (r4, docs/design-integrations-per-account.zh.md §2.6) ──
  // A channel account still naming `own` gets the retired card's values
  // (`.integrations-key`) RE-SEALED under `.channels-key` onto its OWN record,
  // stamped `custom` only after that write landed — reader-side (the engine
  // runs it when the record is read) AND at boot through this migration (the
  // same function). Idempotent twice; a missing integration key fails BY NAME
  // and mints no key; the PRE-FIX engine (348aa226) as the control: under the
  // r4 store its `own` account resolves to NOTHING (own-retired) — the account
  // would be dead without the copy.
  {
    const ENG = require('../src/server/channels-engine.js');
    const STORE = require('../src/server/integration-store.js');
    const SB = require('../src/secret-box.js');
    const quiet = { log() {}, warn() {}, error() {} };
    const ID = '2026-09-channel-custom-client-inline';
    const OWN_SECRET = 'own-client-SECRET-9q8w7e';
    const PRESETS = [{ key: 'channels', label: 'Channels', clientId: 'ch.apps.googleusercontent.com', clientSecret: 'channels-secret-0000' }];
    const legacyOwn = (d, extra = {}) => {
      fs.mkdirSync(path.join(d, 'channels'), { recursive: true });
      const ch = SB.secretBox(path.join(d, ENG.KEY_FILE));
      const rec = { id: 'gmail', kind: 'gmail', label: 'Gmail', enabled: true, credentialKey: 'own', auth: { tokenEnc: ch.enc(JSON.stringify({ access_token: 'at', expiresAt: 1, refresh_token: 'rt', scopes: ['s'], clusterKey: null })), expiresAt: null, scopes: ['s'], user: 'member.o@example.com' }, options: { query: 'label:INBOX' }, state: {}, lastPass: null, consecutiveFailures: 0, failureItem: null, lastAuthError: null, lastAuthAt: null, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null, ...extra };
      fs.writeFileSync(path.join(d, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [rec, { ...rec, id: 'gmail:0000cafe', credentialKey: 'cluster:channels', auth: { tokenEnc: null, expiresAt: null, scopes: [], user: null } }] }));
      const ib = SB.secretBox(path.join(d, STORE.KEY_FILE));
      fs.writeFileSync(path.join(d, 'integrations.json'), JSON.stringify({ version: 1, integrations: { gmail: { values: { clientId: 'own.apps.googleusercontent.com', clientSecret: ib.enc(OWN_SECRET) }, clusterKey: null } } }));
      return { ch, ib };
    };
    const disk = (d) => JSON.parse(fs.readFileSync(path.join(d, 'channels', 'adapters.json'), 'utf-8')).adapters;
    // ① the migration: copy + stamp, in that order, idempotent twice
    const root15 = path.join(tmp, 'inst15'); const d15 = path.join(root15, 'data');
    const { ch: ch15, ib: ib15 } = legacyOwn(d15);
    const s15 = STORE.create({ dataDir: d15, env: {}, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
    const e15 = ENG.create({ dataDir: d15, env: {}, integrations: s15, log: quiet });
    const writes15 = [];
    const upd = e15.store.adapters.update;
    e15.store.adapters.update = (fn) => upd(fn).then((r) => { const g = disk(d15).find((x) => x.id === 'gmail'); writes15.push({ key: g.credentialKey, copied: !!(g.credential && g.credential.appSecretEnc) }); return r; });
    const m15 = create({ rootDir: root15, homeDir: scratchHomeDir, serverNotice: () => { }, channels: e15 });
    const res15 = m15.runLocalMigrations().find((r) => r.id === ID);
    await e15.inlineLegacyClient(e15.adapterRecords().adapters.find((x) => x.id === 'gmail'));   // the in-flight copy (single-flight: THIS call returns it)
    const lg15 = await waitLedger(d15, ID);   // B-a09e: a STEPPED migration — recorded once every copy LANDED
    const g15 = disk(d15).find((x) => x.id === 'gmail');
    ok(res15?.status === 'started' && !!lg15.applied && g15.credentialKey === 'custom' && g15.credential.appId === 'own.apps.googleusercontent.com', 'the legacy `own` account now names `custom` with the saved client id ON its record', JSON.stringify({ res15, key: g15.credentialKey, cred: g15.credential && g15.credential.appId }));
    ok(ch15.dec(g15.credential.appSecretEnc) === OWN_SECRET, 'the secret is RE-SEALED under `.channels-key` (it opens with the channels key)…');
    let openedByIntegrationsKey = true; try { ib15.dec(g15.credential.appSecretEnc); } catch { openedByIntegrationsKey = false; }
    ok(!openedByIntegrationsKey && !fs.readFileSync(path.join(d15, 'channels', 'adapters.json'), 'utf-8').includes(OWN_SECRET), '…and NOT under `.integrations-key` (a new seal, not a copied blob); no plaintext on disk');
    ok(writes15.length >= 2 && writes15[0].key === 'own' && writes15[0].copied === true && writes15.slice(-1)[0].key === 'custom', `the client landed FIRST (own + credential) and the \`custom\` stamp AFTER it (${JSON.stringify(writes15)})`);
    ok(disk(d15).find((x) => x.id === 'gmail:0000cafe').credentialKey === 'cluster:channels' && !disk(d15).find((x) => x.id === 'gmail:0000cafe').credential, 'a preset account is untouched');
    ok(JSON.parse(fs.readFileSync(path.join(d15, 'integrations.json'), 'utf-8')).integrations.gmail.values.clientId === 'own.apps.googleusercontent.com', 'integrations.json\'s values stay in place (no reader, never deleted)');
    const again15 = e15.inlineLegacyClients(); await again15.write;
    const res15b = m15.runLocalMigrations().find((r) => r.id === ID);
    ok(again15.copied.length === 0 && again15.failed.length === 0 && res15b?.status === 'already' && disk(d15).find((x) => x.id === 'gmail').credentialKey === 'custom', 'idempotent twice: the function finds nothing to copy and the ledger skips the row');
    ok(e15.clientFor(e15.adapterRecords().adapters.find((x) => x.id === 'gmail')).values.clientSecret === OWN_SECRET, 'the account resolves its OWN client from the record now');
    // ② reader-side: no migration at all, the record is merely READ
    const root16 = path.join(tmp, 'inst16'); const d16 = path.join(root16, 'data');
    legacyOwn(d16);
    const s16 = STORE.create({ dataDir: d16, env: {}, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
    const e16 = ENG.create({ dataDir: d16, env: {}, integrations: s16, log: quiet });
    const live16 = e16.adapterRecords().adapters.find((x) => x.id === 'gmail');
    const served = e16.clientFor(live16);
    ok(served.source === 'user' && served.values.clientId === 'own.apps.googleusercontent.com' && served.credentialKey === 'own', 'reader-side: a read of the `own` record is SERVED from the legacy values…');
    await e16.inlineLegacyClient(live16);
    ok(disk(d16).find((x) => x.id === 'gmail').credentialKey === 'custom', '…and the read itself scheduled the copy: the record is `custom` without any migration having run');
    // ③ a missing integration key fails BY NAME and mints no key
    const root17 = path.join(tmp, 'inst17'); const d17 = path.join(root17, 'data');
    legacyOwn(d17);
    fs.unlinkSync(path.join(d17, STORE.KEY_FILE));
    const s17 = STORE.create({ dataDir: d17, env: {}, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
    const e17 = ENG.create({ dataDir: d17, env: {}, integrations: s17, log: quiet });
    const res17 = create({ rootDir: root17, homeDir: scratchHomeDir, serverNotice: () => { }, channels: e17 }).runLocalMigrations().find((r) => r.id === ID);
    const led17 = JSON.parse(fs.readFileSync(path.join(d17, 'migrations.json'), 'utf-8'));
    ok(res17?.status === 'failed' && gateOf(/gmail \(integration-key-missing/.test(res17.error)) && gateOf(/\.integrations-key is missing/.test(res17.error)) && !led17.applied[ID], 'a missing `.integrations-key` FAILS the run BY NAME (the account, the code, the file) — never recorded, retried next boot', JSON.stringify(res17));
    ok(!fs.existsSync(path.join(d17, STORE.KEY_FILE)) && disk(d17).find((x) => x.id === 'gmail').credentialKey === 'own', 'no key was minted over the missing one, and the account keeps `own`');
    // no engine: an `own` record fails the run by name; none is a success
    const root18 = path.join(tmp, 'inst18'); const d18 = path.join(root18, 'data'); legacyOwn(d18);
    const res18 = create({ rootDir: root18, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(res18?.status === 'failed' && gateOf(/no channels engine/.test(res18.error)) && verdictOf(/gmail/.test(res18.error)), 'without an engine an `own` record FAILS the run by name');
    const root19 = path.join(tmp, 'inst19'); fs.mkdirSync(path.join(root19, 'data'), { recursive: true });
    ok(create({ rootDir: root19, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID)?.status === 'ran', 'CONTROL: a fresh instance (no adapters.json) is a dry run — a success (this instance: zero `own` accounts)');
    // ④ THE PRE-FIX CONTROL: the base engine under the r4 store — its `own` account resolves to nothing
    const __dirname_ = path.dirname(new URL(import.meta.url).pathname);
    const { gitEnvFrom } = await import('./git-env.mjs');   // a pre-push hook exports GIT_DIR — the one sanitized git env
    let preSrc = null;
    try { preSrc = require('node:child_process').execFileSync('git', ['show', '348aa226:src/server/channels-engine.js'], { cwd: path.join(__dirname_, '..'), env: gitEnvFrom(process.env), encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { preSrc = null; }
    if (!preSrc) console.log('  … SKIP the pre-fix engine control (git history for 348aa226 not present — a shallow clone)');
    else {
      // the copy lives OUTSIDE the tree (scripts/mutant-copy.mjs, B-0220 — `require`
      // re-bound to the real engine's path, so its relative requires resolve as a
      // sibling's); the scratch dir goes at exit
      const { mutantCopies } = await import('./mutant-copy.mjs');
      const MUTM = mutantCopies('migrations', path.join(__dirname_, '..'));
      const copy = MUTM.write(path.join(__dirname_, '..', 'src', 'server', 'channels-engine.js'), preSrc, 'pre-r4');
      ok(!path.relative(path.join(__dirname_, '..'), copy).startsWith('src'), 'the pre-fix engine copy is written outside the tree');
      try {
        const PRE = require(copy);
        const root20 = path.join(tmp, 'inst20'); const d20 = path.join(root20, 'data'); legacyOwn(d20);
        const s20 = STORE.create({ dataDir: d20, env: {}, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
        const e20 = PRE.create({ dataDir: d20, env: {}, integrations: s20, log: quiet });
        const res20 = create({ rootDir: root20, homeDir: scratchHomeDir, serverNotice: () => { }, channels: e20 }).runLocalMigrations().find((r) => r.id === ID);
        const f20 = e20.adapterView(e20.adapterRecords().adapters.find((x) => x.id === 'gmail')).credential;
        ok(res20?.status === 'failed' && disk(d20).find((x) => x.id === 'gmail').credentialKey === 'own' && f20.source === 'none' && f20.whyCode === 'own-retired', `PRE-FIX CONTROL: the pre-r4 engine has no copy (the run fails "no channels engine" — it lacks the function) and its \`own\` account resolves to NOTHING under the r4 store (${f20.whyCode}) — the account the copy keeps alive`);
        e20.stop();
      } finally { try { fs.rmSync(MUTM.dir, { recursive: true, force: true }); } catch { } }
    }
    try { e15.stop(); e16.stop(); e17.stop(); } catch { }
  }

  // ── 2026-09-spend-notices-expire (2.369.152, "SPEND NOTICES LIVED FOREVER AS ACTIONS") ──
  // The fixture is shaped like the owner's store (measured 2026-09-22, every
  // text redacted to a template): 13 Spending items filed before the notice
  // lane existed (no kind ⇒ action) and 137–288 h old, 2 fresh Spending
  // notices, one real action from a session, one resolved Spending item.
  {
    const { UserTodoManager } = require('../src/user-todos.js');
    const { badgeCounts } = await import('../src/lib/user-todos-layout.js');
    const ID = '2026-09-spend-notices-expire';
    const H = 3600e3;
    const fixture = (now) => {
      const items = [];
      const ages = [288, 285, 283, 268, 268, 247, 192, 188, 187, 174, 147, 147, 137];
      ages.forEach((h, i) => items.push({ id: 'ut-old' + i, sessionKey: 'accounts', text: i % 3 === 2 ? `VibeSpace refused the Stop bookkeeping mini-turn in "conv ${i}"` : `Account ${i} has used 10 of its 12 unattended turns ${i % 2 ? 'today' : 'this hour'} (83%).`, detail: 'd', urgency: 'normal', status: 'open', by: 'agent', sessionName: 'Spending', jobId: null, createdAt: now - h * H, resolvedAt: null, resolvedBy: null }));
      for (const i of [0, 1]) items.push({ id: 'ut-fresh' + i, sessionKey: 'accounts', text: `Account F${i} has used 24 of its 30 unattended turns this hour (80%).`, detail: 'd', urgency: 'normal', kind: 'notice', status: 'open', by: 'agent', sessionName: 'Spending', jobId: null, i18n: null, createdAt: now - 10 * 60e3, resolvedAt: null, resolvedBy: null });
      items.push({ id: 'ut-act', sessionKey: 'claude:00000000-0000-4000-8000-000000000001', text: 'Pick the schema for the export', detail: null, urgency: 'high', kind: 'action', status: 'open', by: 'agent', sessionName: 'some conversation', jobId: null, createdAt: now - 200 * H, resolvedAt: null, resolvedBy: null });
      items.push({ id: 'ut-res', sessionKey: 'accounts', text: 'Account R has used 10 of its 12 unattended turns this hour (83%).', detail: 'd', urgency: 'normal', status: 'done', by: 'agent', sessionName: 'Spending', jobId: null, createdAt: now - 300 * H, resolvedAt: now - 290 * H, resolvedBy: 'user' });
      return { items };
    };
    const setup = (name) => {
      const root = path.join(tmp, name); const d = path.join(root, 'data'); fs.mkdirSync(d, { recursive: true });
      const now = Date.now();
      fs.writeFileSync(path.join(d, 'user-todos.json'), JSON.stringify(fixture(now)));
      return { root, d, now };
    };
    const byId = (items) => Object.fromEntries(items.map((i) => [i.id, i]));
    const judge = (items, t0, t1) => {
      const b = byId(items);
      const old = Array.from({ length: 13 }, (_, i) => b['ut-old' + i]);
      return {
        // resolvedAt = when it SHOULD have expired (filing + 24 h: the fixture's
        // details name no scope), never the upgrade boot — the LOW-2 finding
        oldAll: old.every((x) => x.kind === 'notice' && x.status === 'done' && x.resolvedBy === 'expired' && x.resolvedAt === x.createdAt + 24 * H),
        fresh: [b['ut-fresh0'], b['ut-fresh1']].every((x) => x.kind === 'notice' && x.status === 'open' && x.expiresAt === x.createdAt + 24 * H),
        action: b['ut-act'].status === 'open' && b['ut-act'].kind === 'action' && b['ut-act'].expiresAt == null,
        badge: badgeCounts(items.filter((x) => x.status === 'open')),
      };
    };

    // (a) THROUGH THE LIVE STORE (the production wiring: server.js hands the manager in)
    {
      const { root, d, now } = setup('inst-spend-live');
      let broadcasts = 0;
      const live = new UserTodoManager({ dataDir: d, expirySweepMs: 0, onChange: () => { broadcasts++; } });
      const b0 = broadcasts;
      const t0 = Date.now();
      const res = create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: () => live }).runLocalMigrations().find((r) => r.id === ID);
      const t1 = Date.now();
      // LOW-1: read the FILE before anything else touches the store — the
      // migration flushed the live store's 500 ms debounce itself, so the
      // reshaping is on disk before the runner wrote applied[id]
      const disk0 = JSON.parse(fs.readFileSync(path.join(d, 'user-todos.json'), 'utf-8')).items;
      ok(gateOf(judge(disk0, t0, t1).oldAll) && gateOf(judge(disk0, t0, t1).fresh) && !live.writeOwed(), 'the live path FLUSHES too: when run() returns the file already carries the reshaping and no debounced write is pending (the ledger row never lands before the data)', { pending: live.writeOwed() });
      const j = judge(live._state.items, t0, t1);
      ok(res?.status === 'ran' && verdictOf(j.oldAll), 'the 13 stale Spending items become notices AND are resolved done/expired at the end of the window they were about (kept in the store, never deleted)', res);
      const newestRetired = Math.max(...live._state.items.filter((x) => /^ut-old/.test(x.id)).map((x) => x.resolvedAt));
      ok(newestRetired <= t0 - (137 - 24) * H, 'the retirements sort as OLD history: the newest is 113 h in the past, not the upgrade boot', { hoursAgo: (t0 - newestRetired) / H });
      ok(verdictOf(j.fresh), 'the 2 fresh Spending notices stay open and gain expiresAt = filing + 24 h (they can no longer live forever either)', live._state.items.filter((x) => /^ut-fresh/.test(x.id)).map((x) => [x.status, x.expiresAt - x.createdAt]));
      ok(verdictOf(j.action), 'the session\'s own action is untouched (no kind change, no expiry)', byId(live._state.items)['ut-act']);
      const r = byId(live._state.items)['ut-res'];
      ok(r.status === 'done' && r.resolvedBy === 'user' && r.resolvedAt === now - 290 * H && r.kind === 'notice', 'the already-resolved Spending item keeps its status/resolvedBy/resolvedAt (it is only re-kinded, so a later ↺ reopens it as a notice)', r);
      ok(j.badge.action.length === 1 && j.badge.notices === 2, 'the badge: 1 action (the real one), 2 notices — was 14 actions', { action: j.badge.action.length, notices: j.badge.notices });
      ok(broadcasts - b0 === 1, 'ONE broadcast for the whole reshaping (every client sees it live)', broadcasts - b0);
      live.setStatus('ut-act', 'done');
      ok(live.snapshot().resolved[0]?.id === 'ut-act', 'a resolution made after the upgrade tops Recently resolved (the 13 retirements do not crowd it out)', live.snapshot().resolved.slice(0, 3).map((x) => x.id));
      live.setStatus('ut-act', 'open');
      live.flush();
      const disk = JSON.parse(fs.readFileSync(path.join(d, 'user-todos.json'), 'utf-8')).items;
      ok(verdictOf(judge(disk, t0, t1).oldAll), 'the live store persisted it through its own atomic writer');
      const led = JSON.parse(fs.readFileSync(path.join(d, 'migrations.json'), 'utf-8'));
      const rep = led.reports && led.reports[ID];
      ok(!!led.applied[ID] && gateOf(rep) && rep.matched === 16 && rep.rekinded === 14 && rep.expired === 13 && rep.stamped === 2 && rep.store === 'live' && rep.at === led.applied[ID], 'the ledger row carries the counts (matched 16, rekinded 14, expired 13, stamped 2) beside its timestamp', rep);
      // run-at-most-once: a stale Spending action added after the upgrade is NOT swept by a second boot
      live._state.items.push({ ...fixture(Date.now()).items[0], id: 'ut-late' });
      const res2 = create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: live }).runLocalMigrations().find((r) => r.id === ID);
      ok(res2?.status === 'already' && byId(live._state.items)['ut-late'].status === 'open', 'run-at-most-once: the next boot skips it by ledger (a later item is untouched)', res2);
    }

    // (b) NO LIVE STORE (a suite, a boot without the inbox): a PRIVATE manager on the file, flushed, no timer left behind
    {
      const { root, d } = setup('inst-spend-private');
      const t0 = Date.now();
      const res = create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
      const t1 = Date.now();
      const disk = JSON.parse(fs.readFileSync(path.join(d, 'user-todos.json'), 'utf-8')).items;
      const j = judge(disk, t0, t1);
      ok(res?.status === 'ran' && res.report?.store === 'private' && gateOf(j.oldAll) && gateOf(j.fresh) && verdictOf(j.action), 'without a live store the migration writes through a private manager and flushes before it returns', res);
      const root2 = path.join(tmp, 'inst-spend-absent'); fs.mkdirSync(path.join(root2, 'data'), { recursive: true });
      const res3 = create({ rootDir: root2, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
      ok(res3?.status === 'ran' && res3.report?.store === 'absent' && !fs.existsSync(path.join(root2, 'data', 'user-todos.json')), 'CONTROL: no store on disk is nothing to do — no file is created', res3);
    }

    // (c) NEGATIVE CONTROL — the pre-fix registry (this row absent): the same
    // fixture keeps 13 stale open ACTIONS colouring the badge, so the legs above
    // fail on the code without the migration
    {
      const { root, d } = setup('inst-spend-control');
      const m = create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: () => { } });
      runMigrations({ ledgerPath: path.join(d, 'migrations.json'), migrations: m.MIGRATIONS.filter((x) => x.id !== ID), log: () => { }, warn: () => { } });
      const disk = JSON.parse(fs.readFileSync(path.join(d, 'user-todos.json'), 'utf-8')).items;
      const j = judge(disk, 0, Date.now());
      ok(!j.oldAll && j.badge.action.length === 14, 'CONTROL: without the row the 13 stale items stay open actions (badge 14 actions) — the leg fails on it', { action: j.badge.action.length });
      // a store-age sweep alone would not do it either: expireDue never touches an item without expiresAt
      const live = new UserTodoManager({ dataDir: d, expirySweepMs: 0 });
      ok(live.expireDue(Date.now() + 1000 * H) === 0, 'CONTROL: the store\'s own sweep leaves them (expiry is declared by a producer, never inferred) — the migration is what moves them');
    }

    // (d) NEGATIVE CONTROL for the live-path flush (LOW-1): a patched copy of
    // the registry whose flush is back behind `if (priv)` — the pre-fix run —
    // leaves the FILE unchanged when run() returns (the runner has already
    // written applied[id]) until the store's 500 ms debounce fires.
    // B-0248 step 2 (lane bl-loop-b): the list's write is the STORE WRITER's now, so the runner's own landing (lg-store-writes
    // U5, `landStores`: every store a migration dirtied lands before the ledger is stamped) lands the reshaping too — a second
    // belt. The copy turns BOTH off for the red; (d2) below proves the runner's belt alone
    {
      const { root, d } = setup('inst-spend-noflush');
      const srcDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'src');
      const orig = fs.readFileSync(path.join(srcDir, 'server', 'migrations.js'), 'utf-8');
      const FIXED = '          store.flush();\n        } finally { if (priv) store.stop(); }';
      const LAND = '      const owed = storesToLand(before, SWm.stats());';
      const relink = (t) => t.replace(/require\('\.\.\//g, `require('${srcDir}/`).replace(/require\('\.\//g, `require('${srcDir}/server/`);
      const noFlush = orig.split(FIXED).join('          if (priv) store.flush();\n        } finally { if (priv) store.stop(); }');
      const patched = relink(noFlush.split(LAND).join('      const owed = [];   // the copy: the runner lands nothing'));
      ok(orig.split(FIXED).length === 2 && orig.split(LAND).length === 2 && patched !== orig, 'CONTROL setup: the patched copy differs from the registry in exactly the live-path flush and the runner\'s landing');
      const pdir = path.join(tmp, 'patched-registry'); fs.mkdirSync(pdir, { recursive: true });
      fs.writeFileSync(path.join(pdir, 'migrations.js'), patched);
      const pre = require(path.join(pdir, 'migrations.js'));
      const before = fs.readFileSync(path.join(d, 'user-todos.json'), 'utf-8');
      const live = new UserTodoManager({ dataDir: d, expirySweepMs: 0 });
      const res = pre.create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: live }).runLocalMigrations().find((r) => r.id === ID);
      const led = JSON.parse(fs.readFileSync(path.join(d, 'migrations.json'), 'utf-8'));
      ok(res?.status === 'ran' && !!led.applied[ID] && fs.readFileSync(path.join(d, 'user-todos.json'), 'utf-8') === before && verdictOf(live.writeOwed()),
        'CONTROL: the pre-fix run left the file UNCHANGED with the ledger row already written (a crash now would lose the reshaping for good) — the flush leg above fails on it');
      // r4456: the second half reads the file once the store's OWN write has landed (writeOwed() false: its 500 ms debounce, then the
      // store writer off the main thread — late on a loaded machine), never after a fixed 700 ms
      await untilFact(() => !live.writeOwed(), 'the store\'s own write LANDED (writeOwed() false)');
      const disk = JSON.parse(fs.readFileSync(path.join(d, 'user-todos.json'), 'utf-8')).items;
      ok(verdictOf(disk.filter((x) => /^ut-old/.test(x.id)).every((x) => x.status === 'done')), 'CONTROL: …and the change reached the file only when the debounce fired');
      live.stop();
      // r4456 (1) PLACED: what runs late is the store's debounced write. While that write is HELD (the leg's own hold on the store's
      // writer seam, src/user-todos.js `writer`: its hand-over is KEPT until the leg lets it go; every other ask goes to the hub's one
      // writer), the control's old fixed 700 ms reads the OLD file — a red with nothing wrong, at will; the wait on the store's own
      // landing reads the change once the held write has landed
      {
        const { root: rootH, d: dH } = setup('inst-spend-noflush-held');
        const realW = require(path.join(srcDir, 'store-writer.js')).storeWriter();
        let holding = true; const kept = [];
        const heldW = { dirty: (f, o) => (holding ? void kept.push([f, o]) : realW.dirty(f, o)), pending: (f) => (holding && kept.some(([k]) => k === f)) || realW.pending(f),
          durable: (f, o) => realW.durable(f, o), flushSync: (n, o) => realW.flushSync(n, o) };
        const liveH = new UserTodoManager({ dataDir: dH, expirySweepMs: 0, writer: heldW });
        const resH = pre.create({ rootDir: rootH, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: liveH }).runLocalMigrations().find((r) => r.id === ID);
        await new Promise((r) => setTimeout(r, 700));   // the control's old wait, replayed under the hold: what it reads is the hold's doing, not the clock's
        const doneOf = () => JSON.parse(fs.readFileSync(path.join(dH, 'user-todos.json'), 'utf-8')).items.filter((x) => /^ut-old/.test(x.id)).every((x) => x.status === 'done');
        const oldDone = doneOf(), heldN = kept.length;
        holding = false; for (const [f, o] of kept.splice(0)) realW.dirty(f, o);   // the leg lets the write go
        await untilFact(() => !liveH.writeOwed(), 'the held store write LANDED once let go (writeOwed() false)');
        const newDone = doneOf();
        ok(resH?.status === 'ran' && heldN >= 1 && !oldDone && verdictOf(newDone), 'PLACED (r4456): while the store\'s write is HELD, the control\'s old fixed 700 ms reads the OLD file (a red with nothing wrong); the wait on the store\'s own landing reads the change once the held write lands', { status: resH && resH.status, heldN, oldDone, newDone });
        liveH.stop();
      }
      // (d2) THE RUNNER's BELT: the copy with ONLY the live-path flush behind `if (priv)` — the store writer's landing puts the
      // list's owed write on disk before the runner stamps applied[id]
      const { root: root2, d: d2 } = setup('inst-spend-noflush-landed');
      const pdir2 = path.join(tmp, 'patched-registry-landed'); fs.mkdirSync(pdir2, { recursive: true });
      fs.writeFileSync(path.join(pdir2, 'migrations.js'), relink(noFlush));
      const live2 = new UserTodoManager({ dataDir: d2, expirySweepMs: 0 });
      const t2a = Date.now();
      const res2 = require(path.join(pdir2, 'migrations.js')).create({ rootDir: root2, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: live2 }).runLocalMigrations().find((r) => r.id === ID);
      const t2b = Date.now(), disk2 = JSON.parse(fs.readFileSync(path.join(d2, 'user-todos.json'), 'utf-8')).items;
      ok(res2?.status === 'ran' && gateOf(judge(disk2, t2a, t2b).oldAll) && !live2.writeOwed(), 'the RUNNER lands it too (B-0248 step 2): with the live-path flush gone, the store writer\'s landing puts the reshaping on disk before applied[id] — nothing owed when run() returns', { status: res2?.status, owed: live2.writeOwed() });
      live2.stop();
    }

    // (e) THE WINDOW A NOTICE WAS ABOUT (the verifier's INFO): an open Spending
    // item with no expiresAt dies at the end of the window its own detail names
    // — spend-guard writes `Scope: hour|day|instance` on a warning and a
    // `Refusal:` line on a refusal — through the same noticeExpiry(); no such
    // line ⇒ 24 h. Past ⇒ retired at that end; ahead ⇒ stamped with it.
    {
      const root = path.join(tmp, 'inst-spend-scope'); const d = path.join(root, 'data'); fs.mkdirSync(d, { recursive: true });
      const now = Date.now();
      const warn = (scope) => `Reason of the latest turn: auto-resume\nScope: ${scope}\nUsed: 10 of 12`;
      const refusal = 'Reason: stop-nudge\nIdentity: Account A\nRefusal: identity-hour\nUnattended turns used: 12/12 this hour';
      const mk = (id, detail, ageMin) => ({ id, sessionKey: 'accounts', text: 'Account A has used 10 of its 12 unattended turns this hour (83%).', detail, urgency: 'normal', kind: 'notice', status: 'open', by: 'agent', sessionName: 'Spending', jobId: null, createdAt: now - ageMin * 60e3, resolvedAt: null, resolvedBy: null });
      fs.writeFileSync(path.join(d, 'user-todos.json'), JSON.stringify({ items: [
        mk('h-fresh', warn('hour'), 10), mk('h-old', warn('hour'), 180),
        mk('r-fresh', refusal, 120), mk('r-old', refusal, 480),
        mk('i-mid', warn('instance'), 180), mk('none-mid', null, 180),
      ] }));
      const live = new UserTodoManager({ dataDir: d, expirySweepMs: 0 });
      const res = create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: live }).runLocalMigrations().find((r) => r.id === ID);
      const b = byId(live._state.items);
      const stamped = (x, ms) => x.status === 'open' && x.expiresAt === x.createdAt + ms;
      const retired = (x, ms) => x.status === 'done' && x.resolvedBy === 'expired' && x.resolvedAt === x.createdAt + ms;
      ok(gateOf(stamped(b['h-fresh'], H)) && verdictOf(retired(b['h-old'], H)), '`Scope: hour` ⇒ filing + 1 h: a 10-min-old warning is stamped, a 3 h-old one is retired at the hour\'s end', [b['h-fresh'], b['h-old']].map((x) => [x.status, (x.expiresAt || x.resolvedAt) - x.createdAt]));
      ok(gateOf(stamped(b['r-fresh'], 6 * H)) && verdictOf(retired(b['r-old'], 6 * H)), 'a refusal ⇒ filing + 6 h (its re-file cadence): 2 h old stamped, 8 h old retired', [b['r-fresh'], b['r-old']].map((x) => [x.status, (x.expiresAt || x.resolvedAt) - x.createdAt]));
      ok(gateOf(stamped(b['i-mid'], 24 * H)) && verdictOf(stamped(b['none-mid'], 24 * H)), '`Scope: instance` (the instance DAY) and a detail naming nothing ⇒ filing + 24 h', [b['i-mid'], b['none-mid']].map((x) => x.expiresAt - x.createdAt));
      ok(res?.report?.matched === 6 && res.report.expired === 2 && res.report.stamped === 4, 'the report counts it (matched 6, expired 2, stamped 4)', res?.report);
      live.stop();
    }
  }
  // ── B-f69c ②: the ledger-by-slot backfill (2026-09-23) ────────────────────
  // A synthetic instance in shape only: fixture-family conversation ids, a
  // scratch data dir, no transcript tree. The other migrations are marked as
  // already applied so ONLY the backfill runs (the fixture purge would, rightly,
  // archive every synthetic row first).
  {
    const ID = '2026-09-backfill-ledger-by-slot';
    const root = path.join(tmp, 'inst-ledger-slot'); const d = path.join(root, 'data');
    const hd = path.join(d, 'usage-history'), ad = path.join(d, 'usage-anchors');
    for (const x of [hd, ad, path.join(d, 'session-meta')]) fs.mkdirSync(x, { recursive: true });
    const MIN = 60e3, T0 = Date.UTC(2026, 7, 25, 12), P = 'pool-0123456789ab';
    const S1 = 'e2e00000-0000-4000-8000-0000000f6901', S2 = 'e2e00000-0000-4000-8000-0000000f6902', S3 = 'e2e00000-0000-4000-8000-0000000f6903', S4 = 'e2e00000-0000-4000-8000-0000000f6904';
    const K1 = `sess-11-${T0 - 1000}`, K2 = `sess-12-${T0 - 1000}`;
    fs.writeFileSync(path.join(d, 'session-meta', `cw-11-${T0 - 1000}.json`), JSON.stringify({ claudeSessionId: S1, accountId: P }));
    fs.writeFileSync(path.join(d, 'session-meta', `cw-12-${T0 - 1000}.json`), JSON.stringify({ claudeSessionId: S2, accountId: P }));
    fs.writeFileSync(path.join(d, 'accounts.json'), JSON.stringify({ accounts: [
      { id: 'sub-a', type: 'subscription', name: 'Member A' }, { id: 'sub-b', type: 'subscription', name: 'Member B' },
      { id: 'sub-c', type: 'subscription', name: 'Member C' }, { id: P, type: 'pooled', name: 'Pool' },
    ] }));
    const creds = (exp) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: exp, refreshTokenExpiresAt: exp } });
    for (const [m, exp] of [['sub-a', Date.now() + 36e5], ['sub-b', Date.now() + 36e5], ['sub-c', T0 + 5 * MIN]]) {
      fs.mkdirSync(path.join(d, 'subs', m), { recursive: true });
      fs.writeFileSync(path.join(d, 'subs', m, '.credentials.json'), creds(exp));
    }
    // the OTel stash: known orgs, one per request the override baked (+ the two
    // observations that wrote corrective entries)
    const obs = (rid, sid, acct, ts) => ({ rid, sid, orgUuid: 'org-' + acct, acct, acctKnown: true, ts });
    fs.writeFileSync(path.join(hd, 'otel-truth.ndjson'), [
      obs('req_1', S1, 'sub-a', T0 + 10 * MIN), obs('req_2', S1, 'sub-a', T0 + 90 * MIN), obs('req_3', S1, 'sub-a', T0 + 63 * MIN),
      obs('req_c1', S1, 'sub-a', T0 + 60 * MIN - 5000), obs('req_c2', S1, 'sub-a', T0 + 95 * MIN),
      obs('req_6', S2, 'sub-a', T0 + 50 * MIN), obs('req_7', S3, 'sub-a', T0 + 20 * MIN), obs('req_8', S4, 'sub-a', T0 + 20 * MIN),
      obs('req_10', S3, 'sub-a', T0 + 25 * MIN), obs('req_11', S1, 'sub-b', T0 + 62 * MIN),
    ].map((r) => JSON.stringify(r)).join('\n') + '\n');
    // attribution: S1 spawned on A, re-pointed to B at +60 min; two CORRECTIVE
    // entries (A) in the two spellings the OTel writer used — lastTs + 1 ms (a
    // late observation) and the observation's own ts; S2's own entry says A
    // (the walk) while the slot ledger says B; S4 on the dead member C.
    const att = (sid, acct, ts) => ({ sid, acct, pool: P, ts });
    const attLines = [att(S1, 'sub-a', T0), att(S1, 'sub-b', T0 + 60 * MIN), att(S1, 'sub-a', T0 + 60 * MIN + 1), att(S1, 'sub-a', T0 + 95 * MIN), att(S2, 'sub-a', T0), att(S4, 'sub-c', T0)];
    fs.writeFileSync(path.join(hd, 'attribution.ndjson'), attLines.map((r) => JSON.stringify(r)).join('\n') + '\n');
    fs.writeFileSync(path.join(d, 'slot-transitions.jsonl'), [
      { sessionId: K2, poolId: P, from: null, to: 'sub-a', at: T0, why: 'spawn' },
      { sessionId: K2, poolId: P, from: 'sub-a', to: 'sub-b', at: T0 + 30 * MIN, why: 'per-session-switch' },
    ].map((r) => JSON.stringify(r)).join('\n') + '\n');
    const row = (rid, sid, acct, ts, extra = {}) => ({ rid, mid: 'msg_' + rid, ts, sid, be: 'claude', model: 'claude-fable-5-1', acct, pool: P, atype: 'subscription', aname: acct, mode: 'chat', host: null, cwd: '/tmp/vs-ledger-fixture', origin: 'main', i: 10, cw5: 0, cw1: 0, cr: 1000, o: 100, ...extra });
    const rows = [
      row('req_1', S1, 'sub-a', T0 + 10 * MIN),   // OTel = walk (A) → confirmed, untouched
      row('req_2', S1, 'sub-a', T0 + 90 * MIN),   // OTel A, walk (correctives set aside) B, 30 min after the re-point → re-keyed B
      row('req_3', S1, 'sub-a', T0 + 63 * MIN),   // OTel A, walk B 3 min after the re-point → lag shadow → archived
      row('req_4', S1, 'sub-a', T0 + 100 * MIN),  // NOT in the stash, inherited the corrective entry at +95 → re-keyed B
      row('req_5', S1, 'sub-b', T0 + 120 * MIN),  // not written by OTel at all → untouched
      row('req_6', S2, 'sub-a', T0 + 50 * MIN),   // OTel A; the SLOT LEDGER says B (its walk says A) → re-keyed B, rung slot-ledger
      row('req_7', S3, 'sub-a', T0 + 20 * MIN),   // OTel A; no record of any slot → archived
      row('req_8', S4, 'sub-a', T0 + 20 * MIN),   // OTel A; the walk names C, dead since +5 min → archived
      row('req_9', S1, 'sub-a', T0 + 30 * MIN, { be: 'codex' }),                     // codex: out of scope
      row('h:host-1:req_x', S1, 'host-1', T0 + 30 * MIN, { atype: 'host' }),         // remote host: out of scope
      row('req_10', S3, 'sub-a', T0 + 25 * MIN, { pool: undefined }),                 // NO pool: one credential dir for life — observed org = slot by construction, out of scope
      row('req_11', S1, 'sub-b', T0 + 62 * MIN),  // OTel B = walk B, 2 min after the re-point — CONFIRMED: the shadow is not this migration's question when nothing disagrees
    ];
    const shard = path.join(hd, 'events-2026-08.ndjson');
    fs.writeFileSync(shard, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    // anchors for the relearn: A and B each have a stream; rates.json holds a stale entry for A and one for an untouched identity
    const anchor = (key, acct, fetchedAt, u, prev) => ({ ts: fetchedAt, fetchedAt, source: 'on-demand', accountId: acct, identityKey: key, buckets: { fiveHour: null, sevenDay: { u, resetsAt: Math.floor((T0 + 5 * 86400e3) / 1000) }, scopedWeekly: [] }, prevFetchedAt: prev, elapsedSec: null, costSince: prev ? { total: 1, byFamily: { fable: 1 } } : null });
    fs.writeFileSync(path.join(ad, 'anchors-acct_sub-a.ndjson'), [anchor('acct:sub-a', 'sub-a', T0, 0.1, null), anchor('acct:sub-a', 'sub-a', T0 + 200 * MIN, 0.2, T0)].map((r) => JSON.stringify(r)).join('\n') + '\n');
    fs.writeFileSync(path.join(ad, 'anchors-acct_sub-b.ndjson'), [anchor('acct:sub-b', 'sub-b', T0, 0.1, null), anchor('acct:sub-b', 'sub-b', T0 + 200 * MIN, 0.3, T0)].map((r) => JSON.stringify(r)).join('\n') + '\n');
    fs.writeFileSync(path.join(ad, 'rates.json'), JSON.stringify({ 'acct:sub-a': { stale: true }, 'acct:untouched': { keep: true } }));
    fs.cpSync(root, path.join(tmp, 'inst-ledger-slot-pristine'), { recursive: true }); // quota r2: the crash legs below replay THIS fixture
    const mm = create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: (k, t) => notices2.push([k, t]) });
    const notices2 = [];
    ok(verdictOf(mm.MIGRATIONS.some((m) => m.id === ID)), 'the backfill is registered as a ledger-keyed one-shot');
    fs.writeFileSync(path.join(d, 'migrations.json'), JSON.stringify({ applied: Object.fromEntries(mm.MIGRATIONS.filter((m) => m.id !== ID).map((m) => [m.id, 1])) }));
    fs.writeFileSync(path.join(d, 'grants.json'), JSON.stringify({ v: 1, rows: [] }), { mode: 0o600 });   // lane grants-unify: an instance whose ledger names 2026-10-grants-unify holds its store (none ⇒ grants_store_missing — verify F2)
    const logs = [];
    const oLog = console.log; console.log = (...a) => { logs.push(a.join(' ')); };
    let res; try { res = mm.runLocalMigrations(); } finally { console.log = oLog; }
    const me = res.find((r) => r.id === ID);
    ok(gateOf(me) && me.status === 'ran', 'the backfill ran (and only it)', res.filter((r) => r.status !== 'already'));
    const after = fs.readFileSync(shard, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const by = Object.fromEntries(after.map((r) => [r.rid, r]));
    ok(gateOf(by.req_1) && by.req_1.acct === 'sub-a' && !by.req_1.slotRekeyedBy, 'a row whose OTel account IS its slot is confirmed and left byte-for-byte alone', by.req_1);
    ok(gateOf(by.req_2) && by.req_2.acct === 'sub-b' && by.req_2.slotRekeyedBy === ID && by.req_2.slotRekeyedFrom === 'sub-a' && by.req_2.aname === 'Member B' && by.req_2.atype === 'subscription' && by.req_2.cr === 1000, 'PROVABLE: 30 min after the re-point the walk (corrective entries set aside) names B — re-keyed, tokens kept, relabelled', by.req_2);
    ok(gateOf(by.req_4) && by.req_4.acct === 'sub-b' && by.req_4.slotRekeyedBy === ID, 'a row that INHERITED a corrective entry (no stash row of its own) is a candidate too — re-keyed to B', by.req_4);
    ok(gateOf(by.req_6) && by.req_6.acct === 'sub-b', 'the SLOT LEDGER outranks the conversation\'s own walk (the walk said A, the transition ledger says B)', by.req_6);
    ok(!by.req_3 && !by.req_7 && !by.req_8, 'UNPROVABLE rows leave the live ledger (lag shadow, no slot record, a dead slot)', Object.keys(by));
    ok(gateOf(by.req_5) && by.req_5.acct === 'sub-b' && !by.req_5.slotRekeyedBy, 'a row the OTel path did not write is untouched', by.req_5);
    ok(gateOf(by.req_9) && by.req_9.acct === 'sub-a' && gateOf(by['h:host-1:req_x']) && by['h:host-1:req_x'].acct === 'host-1', 'codex rows and remote-host rows are out of scope', [by.req_9, by['h:host-1:req_x']]);
    ok(gateOf(by.req_10) && by.req_10.acct === 'sub-a' && !by.req_10.slotRekeyedBy, 'a row billed through NO pool is out of scope even with no slot record (its observed org IS its one credential)', by.req_10);
    ok(gateOf(by.req_11) && by.req_11.acct === 'sub-b' && !by.req_11.slotRekeyedBy, 'a row whose OTel account AGREES with its slot is confirmed even inside a re-point\'s shadow (nothing was mis-attributed)', by.req_11);
    const archFile = fs.readdirSync(path.join(d, 'archive')).find((f) => /^ledger-by-slot-\d{4}-\d{2}-\d{2}\.ndjson$/.test(f));
    const arch = archFile ? fs.readFileSync(path.join(d, 'archive', archFile), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    const archOf = (rid) => arch.find((a) => a.store === 'usage-history' && a.entry && a.entry.rid === rid);
    ok(gateOf(archOf('req_3')) && gateOf(/lag shadow/.test(archOf('req_3').reason)) && verdictOf(/cannot be proven/.test(archOf('req_3').reason)), 'the lag-shadow row is archived VERBATIM with its reason', archOf('req_3')?.reason);
    ok(gateOf(archOf('req_7')) && verdictOf(/no slot transition and no attribution entry/.test(archOf('req_7').reason)), 'the no-record row is archived with its reason', archOf('req_7')?.reason);
    ok(gateOf(archOf('req_8')) && verdictOf(/sub-c, whose login was expired/.test(archOf('req_8').reason)), 'the dead-slot row is archived with its reason (the walk named a member whose login had died)', archOf('req_8')?.reason);
    ok(gateOf(archOf('req_2')) && archOf('req_2').entry.acct === 'sub-a' && verdictOf(/re-keyed to sub-b/.test(archOf('req_2').reason)), 'every RE-KEYED row\'s original is archived too (reversible) with the rung that proved it', archOf('req_2')?.reason);
    const attAfter = fs.readFileSync(path.join(hd, 'attribution.ndjson'), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    ok(attAfter.length === 4 && !attAfter.some((e) => e.sid === S1 && e.acct === 'sub-a' && e.ts > T0), 'both CORRECTIVE entries (either spelling) are set aside; the real entries stay', attAfter);
    ok(arch.filter((a) => a.store === 'attribution').length === 2, '…and archived with their reason', arch.filter((a) => a.store === 'attribution').map((a) => a.reason.slice(0, 60)));
    const rep = me.report || {};
    ok(rep.rows === 12 && rep.candidates === 8 && rep.rekeyed === 3 && rep.archived === 3 && rep.untouched === 6 && rep.confirmed === 2 && rep.corrective === 2, 'the ledger report row counts re-keyed / archived / untouched (rows 12, candidates 8, re-keyed 3, archived 3, untouched 6, confirmed 2, corrective 2)', rep);
    const led2 = JSON.parse(fs.readFileSync(path.join(d, 'migrations.json'), 'utf-8'));
    ok(gateOf(led2.reports) && gateOf(led2.reports[ID]) && led2.reports[ID].rekeyed === 3 && led2.reports[ID].archived === 3 && led2.reports[ID].untouched === 6, 'the counts ride data/migrations.json', led2.reports?.[ID]);
    const line = logs.filter((l) => l.startsWith('[migrate] ledger-by-slot:'));
    ok(line.length === 1 && gateOf(/"rekeyed":3/.test(line[0])) && gateOf(/"archived":3/.test(line[0])) && verdictOf(/"untouched":6/.test(line[0])), 'ONE log line says what happened', line);
    ok(notices2.length === 1 && notices2[0][0] === 'ledger-by-slot' && verdictOf(/3 ledger row\(s\)/.test(notices2[0][1])), 'the user is told once (an info notice naming both counts)', notices2);
    const rates = JSON.parse(fs.readFileSync(path.join(ad, 'rates.json'), 'utf-8'));
    ok(gateOf(rates['acct:sub-a']) && !rates['acct:sub-a'].stale && gateOf(rates['acct:sub-a'].buckets) && gateOf(rates['acct:sub-b']) && gateOf(rates['acct:sub-b'].buckets) && rates['acct:untouched']?.keep === true, 'the estimator RE-LEARNED the touched identities (A lost rows, B gained them) and left an untouched one alone', Object.keys(rates));
    ok(rep.relearned === 2 && verdictOf(arch.some((a) => a.store === 'usage-anchors/rates.json' && a.entry['acct:sub-a']?.stale === true)), '…the stale learned entry archived first (relearned 2)', rep.relearned);
    // the re-bake: a row the slot LEDGER proved must survive a later re-bake of the walk
    {
      const { UsageHistory } = require('../src/usage-history.js');
      try { fs.unlinkSync(path.join(hd, '.attrib-rebake-v1')); } catch { }
      const uh = new UsageHistory({ dataDir: d, homeDir: scratchHomeDir });
      uh._maybeRebakeAttribution();
      const rb = Object.fromEntries(fs.readFileSync(shard, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((r) => [r.rid, r]));
      ok(gateOf(rb.req_6) && rb.req_6.acct === 'sub-b', 'a later re-bake of the walk (which says A for S2) leaves the slot-ledger-proven row on B', rb.req_6);
    }
    // idempotent: a second run finds nothing to do and rewrites nothing
    {
      const { backfillLedgerBySlot } = require('../src/ledger-slot-backfill.js');
      const before = fs.readFileSync(shard, 'utf-8'), attBefore = fs.readFileSync(path.join(hd, 'attribution.ndjson'), 'utf-8');
      const r2 = backfillLedgerBySlot({ dataDir: d, id: ID });
      ok(r2.rekeyed === 0 && r2.archived === 0 && r2.corrective === 0 && fs.readFileSync(shard, 'utf-8') === before && fs.readFileSync(path.join(hd, 'attribution.ndjson'), 'utf-8') === attBefore, 'SECOND RUN is a no-op (nothing re-keyed, archived or rewritten)', r2);
      const r3 = backfillLedgerBySlot({ dataDir: path.join(tmp, 'inst-no-stash-data'), id: ID });
      ok(r3.stash === 0 && r3.rows === 0 && r3.rekeyed === 0, 'an instance that never ran the OTel path has nothing to do', r3);
    }
  }
  // ── quota r2 (the r2 verifier's crash probe): a pass killed between an
  // archive append and the rewrite it guards ─────────────────────────────────
  // The runner retries a migration that never recorded itself, and the retry
  // re-archived every row it found again (32 837 duplicate lines on the
  // production-shaped copy), counted only the remainder in its report and
  // notice, and — killed after the shards — never re-learned the estimator at
  // all (nothing left to touch). A REAL SIGKILL in a child process at three
  // kill points, each retried through the runner; the reference is the same
  // fixture run uninterrupted. Negative control: a scratch-dir patched copy of
  // the backfill with no memory of an earlier pass (the quota r1 behaviour).
  {
    const { spawnSync } = await import('node:child_process');
    const ID = '2026-09-backfill-ledger-by-slot';
    const PRISTINE = path.join(tmp, 'inst-ledger-slot-pristine');
    const MIG = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src/server/migrations.js');
    const BACKFILL = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src/ledger-slot-backfill.js');
    const child = path.join(tmp, 'ledger-slot-crash-child.cjs');
    fs.writeFileSync(child, `
const fs = require('fs'); const path = require('path');
const point = process.env.KILL_POINT, BF = process.env.BACKFILL_MOD;
if (BF) { const Module = require('module'); const orig = Module._resolveFilename; Module._resolveFilename = function (req, parent, ...r) { if (/ledger-slot-backfill\\.js$/.test(req)) return BF; return orig.call(this, req, parent, ...r); }; }
// B-6604 follow (主开发 r11852 F1, lane hub-loop-stalls, leg (F) below): an estimator copy by its path (the red), and a stand-in
// failure of the ESTIMATOR's own stat of rates.json (RATES_STAT_FAIL = its code) — the backfill's archive read of that file
// (a whole read, no stat) lands as ever
const EM = process.env.ESTIMATOR_MOD;
if (EM) { const Module = require('module'); const orig = Module._resolveFilename; Module._resolveFilename = function (req, parent, ...r) { if (/usage-estimator\\.js$/.test(req)) return EM; return orig.call(this, req, parent, ...r); }; }
let ratesStatMet = 0;
if (process.env.RATES_STAT_FAIL) { const RRm = require(${JSON.stringify(path.join(REPO_ROOT, 'src/run-reads.js'))}); const st0 = RRm.stat; RRm.stat = function (p, ...a) { if (path.basename(String(p)) === 'rates.json' && path.basename(path.dirname(String(p))) === 'usage-anchors') { ratesStatMet++; throw Object.assign(new Error(process.env.RATES_STAT_FAIL + ': a stand-in failure'), { code: process.env.RATES_STAT_FAIL }); } return st0.call(this, p, ...a); }; }
const origRename = fs.renameSync;
fs.renameSync = function (a, b) {
  const base = path.basename(String(b));
  if ((point === 'shard' && /^events-\\d{4}-\\d{2}\\.ndjson$/.test(base)) || (point === 'attribution' && base === 'attribution.ndjson') || (point === 'rates' && base === 'rates.json') || (point === 'ledger' && base === 'migrations.json')) process.kill(process.pid, 'SIGKILL');
  return origRename.apply(this, arguments);
};
// lane hub-loop-stalls commit 2 round 3 (law 2): a store writer's synchronous flush (the estimator's flushRates) runs its
// rename on the WRITER'S THREAD — the kill follows it there: a stand-in thread runs the real writeJob with a renameSync that
// kills the process at the same file
{
  const SWm = require(${JSON.stringify(path.join(REPO_ROOT, 'src/store-writer.js'))});
  const KW = path.join(process.argv[2], 'kill-writer-thread.cjs');
  fs.writeFileSync(KW, "'use strict';\\n" +
    "const { parentPort, workerData } = require('worker_threads'); const fs = require('fs'), path = require('path');\\n" +
    "const { writeJob } = require(" + JSON.stringify(${JSON.stringify(path.join(REPO_ROOT, 'src/store-writer-worker.js'))}) + ");\\n" +
    "const S = new Int32Array(workerData.sab), point = process.env.KILL_POINT;\\n" +
    "const pf = Object.assign({}, fs, { renameSync: (a, b) => { if (point === 'rates' && path.basename(String(b)) === 'rates.json') process.kill(process.pid, 'SIGKILL'); return fs.renameSync(a, b); } });\\n" +
    "parentPort.on('message', (m) => { if (!m || (m.ev !== 'write' && m.ev !== 'unlink')) return; Atomics.store(S, 0, m.id); let err = null; const t0 = process.hrtime.bigint();\\n" +
    "  if (m.ev === 'unlink') { try { fs.unlinkSync(m.file); } catch (e) { } } else { try { writeJob(m, pf); } catch (e) { err = { code: e.code || null, message: e.message }; try { fs.unlinkSync(m.tmp); } catch (e2) { } } }\\n" +
    "  const ms = Number(process.hrtime.bigint() - t0) / 1e6; Atomics.store(S, 2, err ? 2 : 1); Atomics.store(S, 1, S[1] + 1); Atomics.store(S, 0, 0); Atomics.notify(S, 0);\\n" +
    "  parentPort.postMessage({ ev: m.ev === 'unlink' ? 'unlinked' : 'written', id: m.id, ms, err }); });\\n");
  const wr = SWm.create({ workerPath: KW }); SWm.storeWriter = () => wr;
}
// 主开发 r11886 (1): what a failed re-learn lets go — the estimator's close and the pricing file's hold's stop, counted
let estClosed = 0, pricingStops = 0;
{ const UEm = require(EM || ${JSON.stringify(path.join(REPO_ROOT, 'src/usage-estimator.js'))}); const c0 = UEm.UsageEstimator.prototype.close; UEm.UsageEstimator.prototype.close = function (...a) { estClosed++; return c0.apply(this, a); }; }
{ const SRHm = require(${JSON.stringify(path.join(REPO_ROOT, 'src/store-read-hold.js'))}); const cr0 = SRHm.create; SRHm.create = function (o, ...a) { const h = cr0.call(this, o, ...a); if (h && o && /pricing\.json$/.test(String(o.file)) && typeof h.stop === 'function') { const s0 = h.stop; try { h.stop = function (...b) { pricingStops++; return s0.apply(this, b); }; } catch { } } return h; }; }
const { create } = require(${JSON.stringify(MIG)});
const root = process.argv[2], d = path.join(root, 'data'), ID = ${JSON.stringify(ID)}, notices = [];
const mm = create({ rootDir: root, homeDir: path.join(root, 'home'), serverNotice: (k, t) => notices.push([k, t]) });
let led = { applied: {} }; try { led = JSON.parse(fs.readFileSync(path.join(d, 'migrations.json'), 'utf-8')); } catch { }
led.applied = led.applied || {}; for (const m of mm.MIGRATIONS) if (m.id !== ID) led.applied[m.id] = led.applied[m.id] || 1;
fs.writeFileSync(path.join(d, 'migrations.json'), JSON.stringify(led));
if (!fs.existsSync(path.join(d, 'grants.json'))) fs.writeFileSync(path.join(d, 'grants.json'), JSON.stringify({ v: 1, rows: [] }), { mode: 0o600 });   // lane grants-unify: the store an instance whose ledger names 2026-10-grants-unify holds
const res = mm.runLocalMigrations(); const me = res.find((r) => r.id === ID);
console.log('RESULT ' + JSON.stringify({ status: me && me.status, report: me && me.report, error: me && me.error, ratesStatMet, estClosed, pricingStops, notices }));
`);
    fs.mkdirSync(path.join(tmp, 'home-empty', '.claude'), { recursive: true });
    const inst = (name) => { const r = path.join(tmp, name); fs.rmSync(r, { recursive: true, force: true }); fs.cpSync(PRISTINE, r, { recursive: true }); fs.mkdirSync(path.join(r, 'home', '.claude', 'projects'), { recursive: true }); return r; };
    const runChild = (root, point, extraEnv = {}) => { const r = spawnSync(process.execPath, [child, root], { env: { ...process.env, KILL_POINT: point, VIBESPACE_SKIP_AGENT_HOOKS: '1', ...extraEnv }, encoding: 'utf-8' }); const m = /RESULT (.*)/.exec(r.stdout || ''); return { signal: r.signal, res: m ? JSON.parse(m[1]) : null, err: (r.stderr || '').slice(-400) }; };
    const archLines = (root) => { const ad = path.join(root, 'data', 'archive'); let fl = []; try { fl = fs.readdirSync(ad).filter((f) => /^ledger-by-slot-/.test(f)); } catch { } return fl.flatMap((f) => fs.readFileSync(path.join(ad, f), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l))).filter((a) => a.store !== 'pass'); };
    const dupCount = (lines) => { const seen = new Map(); for (const a of lines) { const e = a.entry || {}; const k = [a.store, a.file, e.rid, e.mid, e.ts, e.sid, e.acct, a.store === 'usage-anchors/rates.json' ? JSON.stringify(e) : ''].join('|'); seen.set(k, (seen.get(k) || 0) + 1); } let n = 0; for (const v of seen.values()) n += v - 1; return n; };
    const liveOf = (root) => ['events-2026-08.ndjson', 'attribution.ndjson'].map((f) => fs.readFileSync(path.join(root, 'data', 'usage-history', f), 'utf-8')).join('\n--\n');
    const ref = inst('inst-ls-ref'); const rr = runChild(ref, 'none');
    const refArch = archLines(ref);
    ok(gateOf(rr.res) && rr.res.status === 'ran' && rr.res.report.rekeyed === 3 && rr.res.report.archived === 3 && refArch.length === 9 && dupCount(refArch) === 0, 'reference: the fixture uninterrupted (re-keyed 3, archived 3, corrective 2, one rates line = 9 archive lines, no duplicate)', { rep: rr.res?.report, lines: refArch.length, err: rr.err });
    const refRates = JSON.parse(fs.readFileSync(path.join(ref, 'data', 'usage-anchors', 'rates.json'), 'utf-8'));
    // (A) killed after the shard's archive append, before its rename
    {
      const r = inst('inst-ls-kill-shard');
      const k = runChild(r, 'shard');
      const afterCrash = archLines(r).length;
      const led = JSON.parse(fs.readFileSync(path.join(r, 'data', 'migrations.json'), 'utf-8'));
      ok(k.signal === 'SIGKILL' && afterCrash === 6 && !led.applied[ID] && verdictOf(fs.existsSync(path.join(r, 'data', 'usage-history', 'events-2026-08.ndjson.tmp'))), '(A) the kill lands between the shard\'s archive append (6 lines) and its rename; the id is not recorded', { signal: k.signal, afterCrash, applied: led.applied[ID] });
      const re = runChild(r, 'none'); const lines = archLines(r);
      ok(gateOf(re.res) && re.res.status === 'ran' && lines.length === refArch.length && dupCount(lines) === 0, `(A) the retry archives nothing twice: ${lines.length} archive lines = the uninterrupted run's ${refArch.length} (red on quota r1: 15, 6 duplicates)`, { lines: lines.length, dups: dupCount(lines) });
      ok(liveOf(r) === liveOf(ref), '(A) …and the live ledger is byte-identical to the uninterrupted run');
      ok(re.res.report.rekeyed === 3 && re.res.report.archived === 3 && re.res.report.resumed === true && re.res.notices.length === 1 && verdictOf(/: 3 ledger row\(s\)/.test(re.res.notices[0][1])), '(A) the retry\'s report + notice state the WHOLE repair (3 / 3), and say it resumed', re.res.report);
    }
    // (B) killed after every shard, before the attribution rename — the retry has nothing left to re-key
    {
      const r = inst('inst-ls-kill-attr');
      runChild(r, 'attribution');
      const re = runChild(r, 'none'); const lines = archLines(r);
      const rep = re.res && re.res.report;
      ok(gateOf(rep) && dupCount(lines) === 0 && lines.length === refArch.length, `(B) the corrective entries are archived once (${lines.length} lines; red on quota r1: 10, 2 duplicates — and no rates line, the relearn never ran)`, { lines: lines.length, dups: dupCount(lines) });
      ok(gateOf(rep) && rep.rekeyed === 3 && rep.archived === 3 && rep.corrective === 2 && gateOf(rep.thisPass) && rep.thisPass.rekeyed === 0 && re.res.notices.length === 1 && gateOf(/: 3 ledger row\(s\)/.test(re.res.notices[0][1])) && verdictOf(/, and 3 row\(s\)/.test(re.res.notices[0][1])), '(B) the ledger report and the notice carry the crashed pass\'s counts (3 re-keyed, 3 archived — this pass found 0) (red on quota r1: 0 / 0 and NO notice at all)', { rep, notices: re.res?.notices });
      ok(gateOf(rep) && rep.relearned === 2, '(B) …and the estimator is re-learned for the accounts the crashed pass moved (red on quota r1: relearned 0 — the rates stayed learned from the OTel-attributed ledger)', rep);
    }
    // (C) killed inside the relearn (the first rates.json rename)
    {
      const r = inst('inst-ls-kill-rates');
      runChild(r, 'rates');
      const re = runChild(r, 'none'); const rep = re.res && re.res.report;
      const rates = JSON.parse(fs.readFileSync(path.join(r, 'data', 'usage-anchors', 'rates.json'), 'utf-8'));
      ok(gateOf(rep) && rep.relearned === 2 && gateOf(rates['acct:sub-a']) && !rates['acct:sub-a'].stale && JSON.stringify(rates['acct:sub-a'].buckets) === JSON.stringify(refRates['acct:sub-a'].buckets), '(C) a pass killed inside the relearn is re-learned by the retry (red on quota r1: relearned 0, the stale rate kept)', { rep, rates: Object.keys(rates) });
      ok(dupCount(archLines(r)) === 0, '(C) …nothing archived twice');
    }
    // (D) quota r3: killed AFTER the pass marker, before the runner's migrations.json rename — the retry found every row
    //     already re-keyed and nothing open, and recorded the 37,399-row repair as 0 / 0 with no notice
    const markersOf = (root) => { const ad = path.join(root, 'data', 'archive'); let fl = []; try { fl = fs.readdirSync(ad).filter((f) => /^ledger-by-slot-/.test(f)); } catch { } return fl.flatMap((f) => fs.readFileSync(path.join(ad, f), 'utf-8').split('\n').filter(Boolean)).filter((l) => /"store":"pass"/.test(l)).length; };
    {
      const r = inst('inst-ls-kill-ledger');
      const k = runChild(r, 'ledger');
      const led = JSON.parse(fs.readFileSync(path.join(r, 'data', 'migrations.json'), 'utf-8'));
      ok(k.signal === 'SIGKILL' && !led.applied[ID] && markersOf(r) === 1, '(D) the kill lands after the pass marker, before the runner records the id', { signal: k.signal, markers: markersOf(r) });
      const re = runChild(r, 'none'); const rep = re.res && re.res.report;
      ok(gateOf(re.res) && re.res.status === 'ran' && gateOf(rep) && rep.rekeyed === 3 && rep.archived === 3 && rep.corrective === 2 && rep.relearned === 2 && re.res.notices.length === 1 && verdictOf(/: 3 ledger row\(s\)/.test(re.res.notices[0][1])), '(D) the retry states the FINISHED pass\'s repair (3 / 3 / 2, relearned 2) and files its notice (red on quota r2: 0 / 0, no notice)', { rep, notices: re.res?.notices });
      ok(markersOf(r) === 1 && dupCount(archLines(r)) === 0 && liveOf(r) === liveOf(ref), '(D) …writing no second marker and nothing twice; the live ledger equals the uninterrupted run');
      let txt = fs.readFileSync(BACKFILL, 'utf-8').replace(/require\('\.\/([\w.-]+)'\)/g, (_, f) => `require(${JSON.stringify(path.join(path.dirname(BACKFILL), f))})`);
      const a = 'if (nothingNow && lc && lc.total';
      ok(verdictOf(txt.includes(a)), 'control anchor present (D)');
      const pc = path.join(tmp, 'ledger-slot-backfill-norecover.js'); fs.writeFileSync(pc, txt.replace(a, 'if (false && nothingNow && lc && lc.total'));
      const rc = inst('inst-ls-ctl-ledger'); runChild(rc, 'ledger', { BACKFILL_MOD: pc }); const rec = runChild(rc, 'none', { BACKFILL_MOD: pc });
      ok(gateOf(rec.res) && rec.res.report.rekeyed === 0 && rec.res.notices.length === 0, 'NEGATIVE CONTROL (no recovery from the marker): the same kill leaves the repair recorded as 0 re-keyed and nobody told', rec.res?.report);
    }
    // (F) B-6604 follow (主开发 r11852 F1, lane hub-loop-stalls): THE BOOT'S RELEARN NEVER RECORDS ITSELF DONE WITH NOTHING WRITTEN.
    //     The estimator's own read of rates.json fails (a stand-in EIO at its stat; the backfill's archive read of the file lands):
    //     learnNow throws «not read», the pass is not recorded and nothing is written; a second start with the file readable
    //     re-learns, writes and records. RED: the estimator whose persist returns in silence — the pass recorded done over the
    //     old entries (its scene read first: the stand-in met)
    {
      const ratesOf = (root) => fs.readFileSync(path.join(root, 'data', 'usage-anchors', 'rates.json'), 'utf-8');
      const appliedOf = (root) => { try { return !!JSON.parse(fs.readFileSync(path.join(root, 'data', 'migrations.json'), 'utf-8')).applied[ID]; } catch { return false; } };
      const r = inst('inst-ls-rates-unread'), before = ratesOf(r);
      const f1 = runChild(r, 'none', { RATES_STAT_FAIL: 'EIO' });
      ok(gateOf(f1.res) && f1.res.ratesStatMet >= 1 && f1.res.status === 'failed' && verdictOf(/not read \(EIO\)/.test(String(f1.res.error))) && !appliedOf(r) && ratesOf(r) === before,
        `(F) the estimator's read of rates.json failed (EIO, met ${f1.res && f1.res.ratesStatMet}): the pass FAILED by «not read» and is not recorded; the file is as it was`, { res: f1.res, err: f1.err });
      // 主开发 r11886 (1): THE FAILED RE-LEARN LETS GO — its estimator closed, its prices' hold stopped (out of the live list) —
      // never one open estimator and one live hold behind a failed boot pass. RED: the release's relearnNow (nothing let go on a throw)
      ok(gateOf(f1.res) && f1.res.status === 'failed' && f1.res.estClosed >= 1 && f1.res.pricingStops >= 1,
        `(F) r11886 (1): the failed re-learn let its estimator go (closed ${f1.res && f1.res.estClosed}) and its prices' hold leave the live list (stopped ${f1.res && f1.res.pricingStops})`, { res: f1.res, err: f1.err });
      const BF_SRC = fs.readFileSync(BACKFILL, 'utf-8');
      const noFinally = mutantCopies('migrations-relearn-no-finally', REPO_ROOT).write('src/ledger-slot-backfill.js', anchored(BF_SRC, '          try { est.close(); } catch { }\n          try { uh._pricingHold && uh._pricingHold.stop(); } catch { }\n          throw e;\n', '          throw e;\n', "r11886 (1) the release's let-go after a success only"), 'relearn-no-finally');
      const nf = runChild(inst('inst-ls-rates-unread-nofinally'), 'none', { RATES_STAT_FAIL: 'EIO', BACKFILL_MOD: noFinally });
      ok(gateOf(nf.res) && nf.res.ratesStatMet >= 1 && nf.res.status === 'failed' && nf.res.estClosed === 0 && nf.res.pricingStops === 0,
        `RED (r11886 (1) undone: the release's let-go after a success only) — its scene read first (the rates stat failed, met ${nf.res && nf.res.ratesStatMet}; the pass failed): its estimator NOT closed (${nf.res && nf.res.estClosed}), its prices' hold NOT stopped (${nf.res && nf.res.pricingStops})`, { res: nf.res, err: nf.err });
      const f2 = runChild(r, 'none'); let rates = {}; try { rates = JSON.parse(ratesOf(r)); } catch { rates = {}; }
      ok(gateOf(f2.res) && f2.res.status === 'ran' && gateOf(f2.res.report) && f2.res.report.relearned === 2 && appliedOf(r) && gateOf(rates['acct:sub-a']) && !rates['acct:sub-a'].stale && JSON.stringify(rates['acct:sub-a'].buckets) === JSON.stringify(refRates['acct:sub-a'].buckets) && rates['acct:untouched']?.keep === true,
        '(F) …a second start with the file readable: re-learned (2), written (the uninterrupted run\'s rates, the untouched entry kept), recorded', { res: f2.res, err: f2.err });
      const EST_SRC = fs.readFileSync(path.join(REPO_ROOT, 'src/usage-estimator.js'), 'utf-8');
      const silent = mutantCopies('migrations-relearn-unread', REPO_ROOT).write('src/usage-estimator.js', anchored(EST_SRC, '    if (unread && unread.notRead) throw unread;', '    if (false) throw unread;', 'r11852 F1 a persist that did not land'), 'persist-silent');
      const rc = inst('inst-ls-rates-unread-red'), beforeRed = ratesOf(rc);
      const red = runChild(rc, 'none', { RATES_STAT_FAIL: 'EIO', ESTIMATOR_MOD: silent });
      ok(gateOf(red.res) && red.res.ratesStatMet >= 1 && red.res.status === 'ran' && appliedOf(rc) && ratesOf(rc) === beforeRed,
        `RED (F1 undone: the persist returns in silence) — its scene read first (the estimator's read of rates.json failed, met ${red.res && red.res.ratesStatMet}): the pass RECORDED DONE over the old entries, nothing written`, { res: red.res, err: red.err });
    }
    // (E) quota r3: a TORN archive tail (ENOSPC / a short write: a fragment with no newline) swallowed the first line of
    //     the next append — one archived original left the ledger with no readable archive record
    {
      const { backfillLedgerBySlot } = require('../src/ledger-slot-backfill.js');
      const tornRun = (mod) => {
        const r = inst('inst-ls-torn-' + path.basename(mod, '.js'));
        const ad = path.join(r, 'data', 'archive'); fs.mkdirSync(ad, { recursive: true });
        const now = Date.UTC(2026, 8, 24, 12);
        fs.writeFileSync(path.join(ad, 'ledger-by-slot-2026-09-24.ndjson'), '{"migration":"' + ID + '","at":17902334'); // no newline
        const rep = require(mod).backfillLedgerBySlot({ dataDir: path.join(r, 'data'), id: ID, relearn: false, now });
        const lines = fs.readFileSync(path.join(ad, 'ledger-by-slot-2026-09-24.ndjson'), 'utf-8').split('\n').filter(Boolean);
        let bad = 0; const good = []; for (const l of lines) { try { good.push(JSON.parse(l)); } catch { bad++; } }
        return { rep, bad, uh: good.filter((a) => a.store === 'usage-history').length };
      };
      const t = tornRun(BACKFILL);
      ok(t.bad === 1 && t.uh === 6 && t.rep.archiveUnparseable === 1, `(E) after a torn tail every archived original still has its readable line (${t.uh} of 6); the fragment stays alone on its line and is counted (report.archiveUnparseable) (red on quota r2: 5 — the first line of the append was swallowed)`, { bad: t.bad, uh: t.uh, unparseable: t.rep.archiveUnparseable });
      let txt = fs.readFileSync(BACKFILL, 'utf-8').replace(/require\('\.\/([\w.-]+)'\)/g, (_, f) => `require(${JSON.stringify(path.join(path.dirname(BACKFILL), f))})`);
      const a = 'torn = b[0] !== 0x0a;';
      ok(verdictOf(txt.includes(a)), 'control anchor present (E)');
      const pc = path.join(tmp, 'ledger-slot-backfill-notorn.js'); fs.writeFileSync(pc, txt.replace(a, 'torn = false;'));
      const tc = tornRun(pc);
      ok(tc.uh === 5, '(E) NEGATIVE CONTROL (patched copy that appends straight after the fragment): one archived original has no readable line', tc);
    }
    // NEGATIVE CONTROL: the backfill with no memory of an earlier pass (patched copy in the scratch dir)
    {
      let txt = fs.readFileSync(BACKFILL, 'utf-8').replace(/require\('\.\/([\w.-]+)'\)/g, (_, f) => `require(${JSON.stringify(path.join(path.dirname(BACKFILL), f))})`);
      const a = 'const prior = readPriorArchive(archiveDir, id);';
      ok(verdictOf(txt.includes(a)), 'control anchor present');
      txt = txt.replace(a, 'const prior = { keys: new Set(), open: [] };');
      const pc = path.join(tmp, 'ledger-slot-backfill-nomemory.js'); fs.writeFileSync(pc, txt);
      const rA = inst('inst-ls-ctl-shard'); runChild(rA, 'shard', { BACKFILL_MOD: pc }); runChild(rA, 'none', { BACKFILL_MOD: pc });
      const rB = inst('inst-ls-ctl-attr'); runChild(rB, 'attribution', { BACKFILL_MOD: pc }); const reB = runChild(rB, 'none', { BACKFILL_MOD: pc });
      ok(dupCount(archLines(rA)) === 6 && gateOf(reB.res) && reB.res.report.rekeyed === 0 && reB.res.report.relearned === 0 && reB.res.notices.length === 0, 'NEGATIVE CONTROL (no memory of the crashed pass): (A) 6 duplicate archive lines, (B) the retry reports 0 re-keyed, re-learns nothing and tells nobody', { dupA: dupCount(archLines(rA)), repB: reB.res?.report });
    }
    // a row the ledger GENUINELY holds twice is two rows leaving it: the retry
    // dedupe is against EARLIER passes only, never inside a pass
    {
      const { backfillLedgerBySlot } = require('../src/ledger-slot-backfill.js');
      const r = inst('inst-ls-dup-row'); const sh = path.join(r, 'data', 'usage-history', 'events-2026-08.ndjson');
      const l7 = fs.readFileSync(sh, 'utf-8').split('\n').find((l) => l.includes('"req_7"'));
      fs.appendFileSync(sh, l7 + '\n');
      const rep = backfillLedgerBySlot({ dataDir: path.join(r, 'data'), id: ID, relearn: false });
      const a7 = archLines(r).filter((a) => a.store === 'usage-history' && a.entry && a.entry.rid === 'req_7');
      ok(rep.archived === 4 && rep.total.archived === 4 && a7.length === 2 && !fs.readFileSync(sh, 'utf-8').includes('"req_7"'), 'a row the ledger holds TWICE leaves it with TWO archive lines (the dedupe never drops an unarchived row)', { archived: rep.archived, total: rep.total, lines: a7.length });
    }
    // ── the relearn keys ONE spelling per anchors file (quota r2, low) ───────
    {
      const { backfillLedgerBySlot } = require('../src/ledger-slot-backfill.js');
      const r = inst('inst-ls-spellings'); const ad = path.join(r, 'data', 'usage-anchors');
      const fa = path.join(ad, 'anchors-acct_sub-a.ndjson');
      const drift = fs.readFileSync(fa, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((a) => ({ ...a, identityKey: 'acct_sub-a', ts: a.ts + 1 }));
      fs.appendFileSync(fa, drift.map((a) => JSON.stringify(a)).join('\n') + '\n'); // the production shape: a second, file-name spelling of the same identity inside the same file
      const rep = backfillLedgerBySlot({ dataDir: path.join(r, 'data'), id: ID });
      const rates = JSON.parse(fs.readFileSync(path.join(ad, 'rates.json'), 'utf-8'));
      ok(rep.identities.join(',') === 'acct:sub-a,acct:sub-b' && rep.relearned === 2 && !('acct_sub-a' in rates) && gateOf(rates['acct:sub-a']) && verdictOf(rates['acct:sub-a'].buckets), 'one identity per anchors file: the \':\' spelling is relearned and reported ONCE, no phantom \'acct_sub-a\' rates entry (red on quota r1: identities 3, relearned 3, a phantom entry)', { ids: rep.identities, relearned: rep.relearned, rates: Object.keys(rates) });
      ok(rep.anchorKeySpellings.join(',') === 'acct_sub-a', '…and the drifted spelling is named in the report for a separate cleanup', rep.anchorKeySpellings);
    }
  }
  // ── quota r1 (B-f69c ② verifier): a `from:null` re-point is a RE-POINT ─────
  // The slot ledger spells "no earlier slot" (a spawn) and "the machine login /
  // a previous member whose record is gone" the same way — `from: null`. The
  // rung must tell them apart by the row's `why`, as the walk rung does by the
  // entry's position: a re-point off the machine login has a lag shadow (the
  // walk's prevSlot null → '__global__'), a spawn has none (a brand-new process
  // has no in-flight request on any earlier token), whatever `from` it names
  // (spawn records `from` = the pool DEFAULT poolCurrentFor read before the link).
  {
    const { backfillLedgerBySlot } = require('../src/ledger-slot-backfill.js');
    const root = path.join(tmp, 'inst-ledger-slot-null-from'); const d = path.join(root, 'data');
    const hd = path.join(d, 'usage-history');
    for (const x of [hd, path.join(d, 'session-meta')]) fs.mkdirSync(x, { recursive: true });
    const MIN = 60e3, T0 = Date.UTC(2026, 7, 25, 12), P = 'pool-0123456789ab';
    const S5 = 'e2e00000-0000-4000-8000-0000000f6905', S6 = 'e2e00000-0000-4000-8000-0000000f6906';
    const K5 = `sess-15-${T0 - 1000}`, K6 = `sess-16-${T0 - 1000}`;
    fs.writeFileSync(path.join(d, 'session-meta', `cw-15-${T0 - 1000}.json`), JSON.stringify({ claudeSessionId: S5, accountId: P }));
    fs.writeFileSync(path.join(d, 'session-meta', `cw-16-${T0 - 1000}.json`), JSON.stringify({ claudeSessionId: S6, accountId: P }));
    fs.writeFileSync(path.join(d, 'accounts.json'), JSON.stringify({ accounts: [{ id: 'sub-a', type: 'subscription', name: 'Member A' }, { id: 'sub-b', type: 'subscription', name: 'Member B' }, { id: P, type: 'pooled', name: 'Pool' }] }));
    const creds = JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 36e5 } });
    for (const m of ['sub-a', 'sub-b']) { fs.mkdirSync(path.join(d, 'subs', m), { recursive: true }); fs.writeFileSync(path.join(d, 'subs', m, '.credentials.json'), creds); }
    const obs = (rid, sid, acct, ts) => ({ rid, sid, orgUuid: 'org-' + (acct || 'machine'), acct, acctKnown: true, ts });
    fs.writeFileSync(path.join(hd, 'otel-truth.ndjson'), [obs('rq_n1', S5, null, T0 + 60 * MIN + 3000), obs('rq_n2', S5, null, T0 + 80 * MIN), obs('rq_s1', S6, 'sub-a', T0 + 3000)].map((r) => JSON.stringify(r)).join('\n') + '\n');
    fs.writeFileSync(path.join(hd, 'attribution.ndjson'), [{ sid: S5, acct: null, pool: P, ts: T0 }, { sid: S6, acct: 'sub-a', pool: P, ts: T0 }].map((r) => JSON.stringify(r)).join('\n') + '\n');
    fs.writeFileSync(path.join(d, 'slot-transitions.jsonl'), [
      { sessionId: K5, poolId: P, from: null, to: 'sub-b', at: T0 + 60 * MIN, why: 'per-session-switch' }, // off the machine login (or a member whose record is gone)
      { sessionId: K6, poolId: P, from: 'sub-a', to: 'sub-b', at: T0, why: 'spawn' },                       // a SPAWN: `from` = the pool default read before the link existed
    ].map((r) => JSON.stringify(r)).join('\n') + '\n');
    const row = (rid, sid, acct, ts) => ({ rid, mid: 'msg_' + rid, ts, sid, be: 'claude', model: 'claude-fable-5-1', acct, pool: P, atype: acct ? 'subscription' : 'global', aname: acct, mode: 'chat', host: null, cwd: '/tmp/vs-ledger-fixture', origin: 'main', i: 10, cw5: 0, cw1: 0, cr: 1000, o: 100 });
    const shard = path.join(hd, 'events-2026-08.ndjson');
    fs.writeFileSync(shard, [row('rq_n1', S5, null, T0 + 60 * MIN + 3000), row('rq_n2', S5, null, T0 + 80 * MIN), row('rq_s1', S6, 'sub-a', T0 + 3000)].map((r) => JSON.stringify(r)).join('\n') + '\n');
    const rep = backfillLedgerBySlot({ dataDir: d, id: '2026-09-backfill-ledger-by-slot', relearn: false });
    const by = Object.fromEntries(fs.readFileSync(shard, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((r) => [r.rid, r]));
    const archFile = fs.readdirSync(path.join(d, 'archive')).find((f) => /^ledger-by-slot-/.test(f));
    const arch = archFile ? fs.readFileSync(path.join(d, 'archive', archFile), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    const archOf = (rid) => arch.find((a) => a.store === 'usage-history' && a.entry && a.entry.rid === rid);
    ok(!by.rq_n1 && gateOf(archOf('rq_n1')) && gateOf(/lag shadow/.test(archOf('rq_n1').reason)) && gateOf(/machine login → sub-b/.test(archOf('rq_n1').reason)) && rep.archivedWhy['lag-shadow'] === 1,
      'a row 3 s after a `from:null` per-session re-point is inside the LAG SHADOW (machine login → sub-b) — archived, never re-keyed (red on 2.369.163 quota 3: re-keyed to sub-b by the slot ledger)', { live: by.rq_n1, arch: archOf('rq_n1')?.reason, why: rep.archivedWhy });
    ok(gateOf(by.rq_n2) && by.rq_n2.acct === 'sub-b' && verdictOf(by.rq_n2.slotRekeyedBy), '…20 min after the same re-point the slot ledger proves sub-b — re-keyed', by.rq_n2);
    ok(gateOf(by.rq_s1) && by.rq_s1.acct === 'sub-b' && by.rq_s1.slotRekeyedFrom === 'sub-a', 'a row 3 s after a SPAWN is not in any shadow (a new process has no in-flight request on the pool default `from` names) — re-keyed to the spawn\'s slot', { live: by.rq_s1, arch: archOf('rq_s1')?.reason });
  }
  // ── 2026-09-runaway-parks-void (2026-09-25, the owner's ruling: a resource guard never stops an app a person uses) ──
  {
    console.log('2026-09-runaway-parks-void');
    const ID = '2026-09-runaway-parks-void';
    const { OLD_RUNAWAY_PREFIX, RUNAWAY_VOID_TEXT } = require('../src/server/migrations.js');
    const OLD = 'stopped as a runaway: RSS 2.0 GB (limit 2.0 GB)';
    const CPU = 'stopped as a runaway: 280% CPU sustained for 5 min (limit 150%)';
    const mkInst = (name) => { const r = path.join(tmp, name); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    // (a) the FILE path (no live keeper — a suite, a boot without the feature)
    const r1 = mkInst('rpv-file');
    const daFile = path.join(r1, 'data', 'desktop-apps.json'), bpFile = path.join(r1, 'data', 'browser-profiles.json');
    fs.writeFileSync(daFile, JSON.stringify({ apps: { 'da-1': { id: 'da-1', label: 'Google Chrome', state: 'failed', stoppedBy: 'runaway', lastError: OLD }, 'da-2': { id: 'da-2', label: 'xterm', state: 'exited', lastError: 'application exited (code 0)' }, 'da-3': { id: 'da-3', label: 'burner', state: 'failed', lastError: CPU } }, runawayParkedUntil: { chromium: Date.now() + 3600e3 } }), { mode: 0o644 });
    fs.writeFileSync(bpFile, JSON.stringify({ version: 1, profiles: [], leases: [], browsers: { 'bp-00000001': { profileId: 'bp-00000001', state: 'failed', lastError: OLD } }, pins: {}, runawayParkedUntil: { 'bp-00000001': Date.now() + 3600e3 } }), { mode: 0o600 });
    const mm1 = create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } });
    ok(verdictOf(mm1.MIGRATIONS.some((x) => x.id === ID)), 'registered as a ledger-keyed one-shot');
    const res1 = runOnly(mm1, r1).find((x) => x.id === ID);
    const da = JSON.parse(fs.readFileSync(daFile, 'utf-8')), bp = JSON.parse(fs.readFileSync(bpFile, 'utf-8'));
    ok(gateOf(res1) && res1.status === 'ran' && !('runawayParkedUntil' in da) && !('runawayParkedUntil' in bp), 'both park maps are REMOVED from disk (a park no longer exists)', { res1, da, bp });
    ok(da.apps['da-1'].lastError === RUNAWAY_VOID_TEXT && bp.browsers['bp-00000001'].lastError === RUNAWAY_VOID_TEXT && verdictOf(RUNAWAY_VOID_TEXT.startsWith('stopped by the old resource guard (a per-process RSS sum')), 'an RSS-sum runaway lastError is rewritten to name the retired guard and its metric', { da: da.apps['da-1'].lastError });
    ok(da.apps['da-2'].lastError === 'application exited (code 0)' && da.apps['da-3'].lastError === CPU && gateOf(OLD.startsWith(OLD_RUNAWAY_PREFIX)) && !CPU.startsWith(OLD_RUNAWAY_PREFIX), 'every other lastError is untouched (an app exit, the CPU-rule sentence — only the RSS sum was a lie)');
    ok((fs.statSync(daFile).mode & 0o777) === 0o644 && (fs.statSync(bpFile).mode & 0o777) === 0o600 && !fs.readdirSync(path.join(r1, 'data')).some((f) => /\.tmp$/.test(f)), 'atomic tmp+rename, each file keeps its own mode (browser-profiles.json stays 0600), no temp left');
    ok(gateOf(res1.report) && res1.report.desktop.parks === 1 && res1.report.desktop.rewritten === 1 && res1.report.browser.parks === 1 && res1.report.browser.rewritten === 1, 'the report counts what it voided', res1.report);
    ok(runOnly(mm1, r1).find((x) => x.id === ID).status === 'already', 'run-at-most-once (the ledger)');
    // (b) missing files are not a failure, and nothing is CREATED
    const r2 = mkInst('rpv-none');
    const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
    ok(gateOf(res2) && res2.status === 'ran' && !fs.existsSync(path.join(r2, 'data', 'desktop-apps.json')) && !fs.existsSync(path.join(r2, 'data', 'browser-profiles.json')), 'no store on disk ⇒ ran, nothing created (a missing file is not a failure)', res2);
    // (c) THROUGH THE LIVE KEEPER — the real desktop-app keeper loaded its store at construction and its next save
    //     would overwrite a file edit; the reshape goes through reshapeStore and the keeper's own atomic save
    const r3 = mkInst('rpv-keeper');
    const da3 = path.join(r3, 'data', 'desktop-apps.json');
    fs.writeFileSync(da3, JSON.stringify({ apps: { 'da-9': { id: 'da-9', label: 'Google Chrome', state: 'failed', stoppedBy: 'runaway', lastError: OLD, pids: {}, starts: {} } }, runawayParkedUntil: { chromium: Date.now() + 3600e3 } }));
    const K = require('../src/server/desktop-app-keeper.js').create({ dataDir: path.join(r3, 'data'), env: () => ({ PATH: process.env.PATH, HOME: scratchHomeDir }), broadcast: () => { }, log: { log() { }, warn() { }, error() { } } });
    const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { }, desktopKeeper: K }), r3).find((x) => x.id === ID);
    const disk3 = JSON.parse(fs.readFileSync(da3, 'utf-8'));
    ok(res3.status === 'ran' && res3.report.desktop.via === 'keeper' && K.get('da-9').lastError === RUNAWAY_VOID_TEXT, 'with a live keeper the IN-MEMORY record is rewritten (what it saves next)', res3.report);
    ok(disk3.apps['da-9'].lastError === RUNAWAY_VOID_TEXT && !('runawayParkedUntil' in disk3), '…and the keeper\'s own save put it on disk, park map gone', disk3);
    K.shutdown();
    // (d) CONTROL: the file path beside a loaded keeper IS overwritten by the keeper's next save — why (c) exists
    const r4 = mkInst('rpv-ctl');
    const da4 = path.join(r4, 'data', 'desktop-apps.json');
    fs.writeFileSync(da4, JSON.stringify({ apps: { 'da-8': { id: 'da-8', label: 'x', state: 'failed', lastError: OLD, pids: {}, starts: {} } } }));
    const K4 = require('../src/server/desktop-app-keeper.js').create({ dataDir: path.join(r4, 'data'), env: () => ({ PATH: process.env.PATH, HOME: scratchHomeDir }), broadcast: () => { }, log: { log() { }, warn() { }, error() { } } });
    runOnly(create({ rootDir: r4, homeDir: scratchHomeDir, serverNotice: () => { } }), r4);
    K4.reshapeStore(() => 0); // any commit of the loaded keeper
    ok(JSON.parse(fs.readFileSync(da4, 'utf-8')).apps['da-8'].lastError === OLD, 'CONTROL: a file-only edit beside a loaded keeper is lost at its next save (the store it holds in memory wins)');
    K4.shutdown();
  }
  // ── 2026-09-desktop-apps-host-key (desktop apps lane C1, design-desktop-apps-seamless §3.5 / D8) ──
  {
    console.log('2026-09-desktop-apps-host-key');
    const ID = '2026-09-desktop-apps-host-key';
    const mkInst = (name) => { const r = path.join(tmp, name); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    // (a) the FILE path: every record without a machine gains 'local'; one that names a machine is left alone
    const r1 = mkInst('hk-file');
    const f1 = path.join(r1, 'data', 'desktop-apps.json');
    fs.writeFileSync(f1, JSON.stringify({ apps: { 'da-1': { id: 'da-1', label: 'xterm', state: 'exited' }, 'da-2': { id: 'da-2', label: 'calc', state: 'ready', pids: {}, starts: {} }, 'da-3': { id: 'da-3', label: 'remote', state: 'exited', hostId: 'dev-abc' } } }), { mode: 0o640 });
    const mm1 = create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } });
    ok(verdictOf(mm1.MIGRATIONS.some((x) => x.id === ID)), 'registered as a ledger-keyed one-shot');
    const res1 = runOnly(mm1, r1).find((x) => x.id === ID);
    const d1 = JSON.parse(fs.readFileSync(f1, 'utf-8'));
    ok(gateOf(res1) && res1.status === 'ran' && d1.apps['da-1'].hostId === 'local' && d1.apps['da-2'].hostId === 'local', 'every record written before the lane names THIS machine (hostId: local)', d1);
    ok(d1.apps['da-3'].hostId === 'dev-abc' && res1.report.stamped === 2 && res1.report.records === 3 && res1.report.via === 'file', 'a record that already names a machine is left alone; the report counts what it stamped', res1.report);
    ok((fs.statSync(f1).mode & 0o777) === 0o640 && !fs.readdirSync(path.join(r1, 'data')).some((f) => /\.tmp$/.test(f)), 'atomic tmp+rename, the file keeps its mode, no temp left');
    ok(runOnly(mm1, r1).find((x) => x.id === ID).status === 'already', 'run-at-most-once (the ledger)');
    // (b) no store ⇒ ran, nothing created
    const r2 = mkInst('hk-none');
    const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
    ok(gateOf(res2) && res2.status === 'ran' && !fs.existsSync(path.join(r2, 'data', 'desktop-apps.json')), 'no store on disk ⇒ ran, nothing created (a missing file is not a failure)', res2);
    // (c) THROUGH THE LIVE KEEPER (its in-memory store is what it saves next) — the same reason as runaway-parks-void (c)/(d)
    const r3 = mkInst('hk-keeper');
    const f3 = path.join(r3, 'data', 'desktop-apps.json');
    fs.writeFileSync(f3, JSON.stringify({ apps: { 'da-7': { id: 'da-7', label: 'xterm', state: 'exited', pids: {}, starts: {} } } }));
    const K = require('../src/server/desktop-app-keeper.js').create({ dataDir: path.join(r3, 'data'), env: () => ({ PATH: process.env.PATH, HOME: scratchHomeDir }), broadcast: () => { }, log: { log() { }, warn() { }, error() { } } });
    const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { }, desktopKeeper: K }), r3).find((x) => x.id === ID);
    ok(res3.status === 'ran' && res3.report.via === 'keeper' && K.get('da-7').hostId === 'local' && JSON.parse(fs.readFileSync(f3, 'utf-8')).apps['da-7'].hostId === 'local', 'with a live keeper the IN-MEMORY record is stamped and the keeper\'s own save puts it on disk', res3.report);
    K.shutdown();
    // (d) a record born after the lane already names its machine — the migration is for the past only
    const M = require('../src/desktop-apps.js');
    ok(M.newRecord({ id: 'da-n', label: 'n', exec: '/x', source: 'adhoc', backend: 'xpra', now: 1 }).hostId === 'local', 'a NEW record is born with hostId: local (M.newRecord)');
  }
  // ── 2026-09-browser-profiles-all-conversations (owner ruling A, 2026-09-26: "A吧") ──
  // A NAMED profile is usable by ALL of the owner's conversations; before the ruling an agent's `new` made one owned by
  // its conversation (owner kind 'session'), and the study's path A died on it (`use work` from the next chat ⇒ not_owner,
  // then a recreate with `--sharing instance` that still said not_owner — owner and sharing contradicting each other).
  {
    console.log('2026-09-browser-profiles-all-conversations');
    const ID = '2026-09-browser-profiles-all-conversations';
    const BP = require('../src/browser-profiles.js');
    const mkInst = (name) => { const r = path.join(tmp, name); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    // the pre-ruling registry fixture: an agent's `new work` (session-owned), the study's path-A record (session-owned AND
    // sharing:'instance'), a UI-made one (instance), the legacy record, an ephemeral one, a task-owned one, a child-key owner
    const KA = 'bk-0000a001', KB = 'bk-0000a002';
    const fixture = () => ({ version: 1, profiles: [
      { id: 'bp-0000a001', label: 'work', dir: '/x/w', provider: 'chromium', owner: { kind: 'session', id: KA }, sharing: 'owner' },
      { id: 'bp-0000a002', label: 'work-shared', dir: '/x/ws', provider: 'chromium', owner: { kind: 'session', id: KB }, sharing: 'instance' },
      { id: 'bp-0000a003', label: 'Team', dir: '/x/t', provider: 'chromium', owner: { kind: 'instance', id: null }, sharing: 'owner' },
      { id: 'bp-0000a004', label: 'Shared (legacy)', dir: '/x/l', provider: 'chromium', owner: { kind: 'instance', id: null }, sharing: 'instance', legacy: true },
      { id: 'bp-0000a005', label: '(ephemeral) chat', dir: null, provider: 'chromium', owner: { kind: 'conversation', id: KA }, sharing: 'owner', ephemeral: true },
      { id: 'bp-0000a006', label: 'Group', dir: '/x/g', provider: 'chromium', owner: { kind: 'task', id: 'T-1' }, sharing: 'owner' },
      { id: 'bp-0000a007', label: 'helper-made', dir: '/x/h', provider: 'chromium', owner: { kind: 'session', id: KA + '.2' }, sharing: 'owner' },
    ], leases: [], browsers: {}, pins: { [KB]: { profileId: 'bp-0000a001', origin: 'chosen', at: 1 } } });
    // PURE first: the table
    const doc = fixture();
    const rp = BP.migrateScopeAll(doc);
    const byId = Object.fromEntries(doc.profiles.map((p) => [p.id, p]));
    ok(rp.migrated.map((m) => m.id).join(',') === 'bp-0000a001,bp-0000a002,bp-0000a007' && byId['bp-0000a001'].owner.kind === 'instance' && byId['bp-0000a001'].createdBy === KA && byId['bp-0000a002'].createdBy === KB && byId['bp-0000a007'].createdBy === KA, 'PURE: every session-owned NAMED record becomes all-conversations (owner instance), its old owner kept as createdBy (a helper\'s child key → its conversation)', rp);
    ok(byId['bp-0000a002'].sharing === 'instance' && byId['bp-0000a001'].sharing === 'owner', '…`sharing` (the tab-isolation knob) is never touched');
    ok(byId['bp-0000a005'].owner.kind === 'conversation' && byId['bp-0000a006'].owner.kind === 'task' && byId['bp-0000a004'].legacy === true && rp.kept.length === 4, 'the ephemeral record, the task-owned record (an explicit scope) and the legacy one are left alone; the UI-made one already is all', rp.kept);
    ok(gateOf(doc.profiles.filter((p) => !p.ephemeral).every((p) => p.owner.kind !== 'session')) && BP.migrateScopeAll(doc).migrated.length === 0, 'idempotent: a second pass migrates nothing');
    ok(gateOf(BP.mayAttach(withUse(byId['bp-0000a002']), { browserKey: 'bk-0000a0ff' }).ok) && verdictOf(BP.mayAttach(withUse(byId['bp-0000a001']), { browserKey: KB }).ok), 'the study\'s path-A records now admit another conversation');
    // (a) the FILE path
    const r1 = mkInst('bpall-file');
    const f1 = path.join(r1, 'data', 'browser-profiles.json');
    fs.writeFileSync(f1, JSON.stringify(fixture()), { mode: 0o600 });
    const mm1 = create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } });
    ok(verdictOf(mm1.MIGRATIONS.some((x) => x.id === ID)), 'registered as a ledger-keyed one-shot');
    const res1 = runOnly(mm1, r1).find((x) => x.id === ID);
    const d1 = JSON.parse(fs.readFileSync(f1, 'utf-8'));
    ok(gateOf(res1) && res1.status === 'ran' && res1.report.via === 'file' && res1.report.migrated.length === 3 && d1.profiles.find((p) => p.id === 'bp-0000a001').owner.kind === 'instance' && d1.pins[KB].profileId === 'bp-0000a001', 'the file is reshaped (3 migrated, the report names them); pins are untouched', res1.report);
    ok((fs.statSync(f1).mode & 0o777) === 0o600 && !fs.readdirSync(path.join(r1, 'data')).some((f) => /\.tmp$/.test(f)), 'atomic tmp+rename, browser-profiles.json stays 0600, no temp left');
    ok(runOnly(mm1, r1).find((x) => x.id === ID).status === 'already', 'run-at-most-once (the ledger)');
    // (b) no store ⇒ ran, nothing created
    const r2 = mkInst('bpall-none');
    const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
    ok(gateOf(res2) && res2.status === 'ran' && !fs.existsSync(path.join(r2, 'data', 'browser-profiles.json')), 'no store on disk ⇒ ran, nothing created (a missing file is not a failure)', res2);
    // (c) THROUGH THE LIVE KEEPER (its in-memory registry is what it saves next)
    const r3 = mkInst('bpall-keeper');
    const f3 = path.join(r3, 'data', 'browser-profiles.json');
    fs.writeFileSync(f3, JSON.stringify(fixture()), { mode: 0o600 });
    const Kp = require('../src/server/browser-keeper.js').create({ dataDir: path.join(r3, 'data'), homeDir: scratchHomeDir, install: false, log: { log() { }, warn() { }, error() { } } });
    Kp.list(); // loaded
    const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { }, browserKeeper: () => Kp }), r3).find((x) => x.id === ID);
    ok(res3.status === 'ran' && res3.report.via === 'keeper' && Kp.profile('bp-0000a001').owner.kind === 'instance' && Kp.profile('bp-0000a001').createdBy === KA && JSON.parse(fs.readFileSync(f3, 'utf-8')).profiles.find((p) => p.id === 'bp-0000a001').owner.kind === 'instance', 'with a live keeper the IN-MEMORY record is reshaped and the keeper\'s own save puts it on disk', res3.report);
    const gu3 = runGrantsUnify(r3, { browserKeeper: () => Kp });   // lane grants-unify: then the rows (what the upgrade does next)
    ok(gateOf(gu3) && gu3.status === 'ran' && Kp.list().profiles.find((p) => p.id === 'bp-0000a001').scope === 'all', '…and the digest says every conversation can use it (scope all)', gu3);
    Kp.shutdown();
    // (e) VERIFY S5 (2026-09-26): a CORRUPT / unreadable registry FAILS BY NAME — the ledger is not stamped, the file is
    // not touched, and the next run (the file whole again) migrates it; only a MISSING file is "nothing to migrate"
    const r5 = mkInst('bpall-corrupt');
    const f5 = path.join(r5, 'data', 'browser-profiles.json');
    const torn = '{"version":1,"profiles":[{"id":"bp-0000a001","label":"work"';
    fs.writeFileSync(f5, torn, { mode: 0o600 });
    const mm5 = create({ rootDir: r5, homeDir: scratchHomeDir, serverNotice: () => { } });
    const res5 = runOnly(mm5, r5).find((x) => x.id === ID);
    let led5 = null; try { led5 = JSON.parse(fs.readFileSync(path.join(r5, 'data', 'migrations.json'), 'utf-8')); } catch { led5 = null; }
    ok(gateOf(res5) && res5.status !== 'ran' && res5.status !== 'already' && gateOf(/browser-profiles\.json could not be read/.test(String(res5.error || ''))) && fs.readFileSync(f5, 'utf-8') === torn && !(led5 && led5.applied && led5.applied[ID]), `a torn registry: the run FAILS by name (${res5 && res5.status}), the file is untouched, the ledger is NOT stamped`, res5);
    fs.writeFileSync(f5, JSON.stringify(fixture()), { mode: 0o600 });
    const res5b = runOnly(mm5, r5).find((x) => x.id === ID);
    ok(gateOf(res5b) && res5b.status === 'ran' && res5b.report.via === 'file' && res5b.report.migrated.length === 3, 'the file whole again ⇒ the next run migrates it (never blocked, never skipped)', res5b);
    fs.writeFileSync(f5, 'null', { mode: 0o600 });
    const r6 = mkInst('bpall-null'); fs.writeFileSync(path.join(r6, 'data', 'browser-profiles.json'), 'null');
    const res6 = runOnly(create({ rootDir: r6, homeDir: scratchHomeDir, serverNotice: () => { } }), r6).find((x) => x.id === ID);
    ok(gateOf(res6) && res6.status !== 'ran' && verdictOf(/not a registry document/.test(String(res6.error || ''))), 'a file holding `null` is not a registry — fails by name too', res6);
    // (d) CONTROL: the pre-ruling registry refuses the study's path A — what the migration exists for
    const pre = fixture();
    ok(BP.mayAttach(withUse(pre.profiles[0]), { browserKey: KB }).code === 'not_owner' && BP.mayAttach(withUse(pre.profiles[1]), { browserKey: 'bk-0000a0ff' }).code === 'not_owner', 'CONTROL: before the migration both path-A records refuse another conversation (not_owner) — the legs above can go red');
  }
  // ── 2026-09-browser-profiles-who-list ("Who can use it" becomes a LIST, 2026-09-27) ──
  // A record kept to ONE conversation / Task Group becomes a one-row list, and every conversation whose USER pin let it
  // in yesterday (owner ruling A (4): by the user, made no earlier than the record's last change) is folded into the
  // list — a pin never authorizes after this release, so nothing anyone could open yesterday may be refused today.
  {
    console.log('2026-09-browser-profiles-who-list');
    const ID = '2026-09-browser-profiles-who-list';
    const BP = require('../src/browser-profiles.js');
    const mkInst = (name) => { const r = path.join(tmp, name); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    const K1 = 'bk-0000e001', K2 = 'bk-0000e002', K3 = 'bk-0000e003', K4 = 'bk-0000e004', K5 = 'bk-0000e005', K6 = 'bk-0000e006', K7 = 'bk-0000e007';
    const fixture = () => ({ version: 1, profiles: [
      { id: 'bp-0000e001', label: 'Team', dir: '/x/t', provider: 'chromium', owner: { kind: 'instance', id: null }, sharing: 'owner' },
      { id: 'bp-0000e002', label: 'work', dir: '/x/w', provider: 'chromium', owner: { kind: 'session', id: K1 + '.2' }, sharing: 'owner', scopeAt: 100 },
      { id: 'bp-0000e003', label: 'Group', dir: '/x/g', provider: 'chromium', owner: { kind: 'task', id: 'T-OPS' }, sharing: 'owner', scopeAt: 50 },
      { id: 'bp-0000e004', label: '(ephemeral) chat', dir: null, provider: 'chromium', owner: { kind: 'conversation', id: K1 }, sharing: 'owner', ephemeral: true },
      { id: 'bp-0000e005', label: 'Shared (legacy)', dir: '/x/l', provider: 'chromium', owner: { kind: 'instance', id: null }, sharing: 'instance', legacy: true },
    ], leases: [], browsers: {}, pins: {
      [K2]: { profileId: 'bp-0000e002', origin: 'chosen', at: 150, by: 'user' },        // the user's pick after the narrowing ⇒ FOLDED
      [K3]: { profileId: 'bp-0000e002', origin: 'chosen', at: 170, by: 'agent' },       // an agent's own pin ⇒ never
      [K4]: { profileId: 'bp-0000e002', origin: 'chosen', at: 90, by: 'user' },         // older than the narrowing ⇒ not
      [K5]: { profileId: 'bp-0000e001', origin: 'chosen', at: 200, by: 'user' },        // another profile ⇒ not
      [K6]: { profileId: 'bp-0000e002', origin: 'conversation', at: 90, by: 'user' },   // a fork's copy of an old pin ⇒ not
      [K7]: { profileId: 'bp-0000e003', origin: 'chosen', at: 60 },                     // a pre-ruling pin (no `by` = the user's) on the task record ⇒ FOLDED
    } });
    // the 2.369.194 admission, verbatim (owner / task / a USER pin no older than scopeAt) — what the fold must preserve
    const oldAdmits = (p, bk, pins, taskIds = []) => {
      const o = p.owner || {};
      if (o.kind === 'instance' || p.legacy) return true;
      if (o.kind === 'session' && BP.parentKeyOf(o.id) === bk) return true;
      if (o.kind === 'task' && taskIds.includes(o.id)) return true;
      const pin = pins[bk];
      return !!(pin && pin.profileId === p.id && pin.by !== 'agent' && (Number(pin.at) || 0) >= (Number(p.scopeAt) || 0));
    };
    const pre = fixture();
    ok(gateOf(oldAdmits(pre.profiles[1], K2, pre.pins)) && !BP.mayAttach(withUse(pre.profiles[1]), { browserKey: K2 }).ok && gateOf(oldAdmits(pre.profiles[2], K7, pre.pins)) && !BP.mayAttach(withUse(pre.profiles[2]), { browserKey: K7 }).ok, 'CONTROL: yesterday\'s admission let the pinned chats in (K2 on work, K7 on Group) and today\'s — a pin never authorizes — refuses them on the pre-migration file: the fold below is what keeps them in');
    const doc = fixture();
    const rp = BP.migrateWhoList(doc);
    const byId = Object.fromEntries(doc.profiles.map((p) => [p.id, p]));
    ok(rp.migrated.map((m) => m.id).join() === 'bp-0000e002,bp-0000e003' && rp.kept === 3, 'PURE: the session-owned and the task-owned records are converted; the instance, ephemeral and legacy ones are kept', rp);
    ok(JSON.stringify(byId['bp-0000e002'].owner) === JSON.stringify({ kind: 'only', who: [{ kind: 'session', id: K1 }, { kind: 'session', id: K2 }] }) && rp.migrated[0].folded.join() === K2, 'work ⇒ [its conversation (a helper\'s key → its parent), + K2 folded]; the agent\'s pin, the older pin, another profile\'s pin and the fork\'s old copy are NOT folded', byId['bp-0000e002'].owner);
    ok(JSON.stringify(byId['bp-0000e003'].owner) === JSON.stringify({ kind: 'only', who: [{ kind: 'task', id: 'T-OPS' }, { kind: 'session', id: K7 }] }), 'Group ⇒ [Task Group T-OPS, + K7 folded] (a pre-ruling pin with no `by` is the user\'s)', byId['bp-0000e003'].owner);
    ok(byId['bp-0000e001'].owner.kind === 'instance' && byId['bp-0000e004'].owner.kind === 'conversation' && byId['bp-0000e005'].legacy === true && JSON.stringify(doc.pins) === JSON.stringify(fixture().pins), 'the instance / ephemeral / legacy records and every pin are untouched');
    ok(gateOf(BP.mayAttach(withUse(byId['bp-0000e002']), { browserKey: K2 }).ok) && gateOf(BP.mayAttach(withUse(byId['bp-0000e003']), { browserKey: K7 }).ok) && !BP.mayAttach(withUse(byId['bp-0000e002']), { browserKey: K3 }).ok && !BP.mayAttach(withUse(byId['bp-0000e002']), { browserKey: K4 }).ok, 'after the fold, everyone yesterday admitted is admitted by the LIST (and nobody else)');
    doc.pins[K3] = { profileId: 'bp-0000e002', origin: 'chosen', at: 999, by: 'user' }; // a fresh user pin present at the second pass
    const again = JSON.stringify(doc.profiles);
    const rp2 = BP.migrateWhoList(doc);
    ok(!rp2.migrated.length && JSON.stringify(doc.profiles) === again, 'idempotent: a second pass converts nothing and folds nothing (even with a fresh user pin present — step 2 needs step 1\'s shape)');
    // (a) the FILE path
    const r1 = mkInst('whol-file');
    const f1 = path.join(r1, 'data', 'browser-profiles.json');
    fs.writeFileSync(f1, JSON.stringify(fixture()), { mode: 0o600 });
    const mm1 = create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } });
    ok(gateOf(mm1.MIGRATIONS.some((x) => x.id === ID)) && mm1.MIGRATIONS.findIndex((x) => x.id === ID) > mm1.MIGRATIONS.findIndex((x) => x.id === '2026-09-browser-profiles-all-conversations'), 'registered as a ledger-keyed one-shot, AFTER 2026-09-browser-profiles-all-conversations');
    const res1 = runOnly(mm1, r1).find((x) => x.id === ID);
    const d1 = JSON.parse(fs.readFileSync(f1, 'utf-8'));
    ok(gateOf(res1) && res1.status === 'ran' && res1.report.via === 'file' && res1.report.migrated.length === 2 && d1.profiles.find((p) => p.id === 'bp-0000e002').owner.kind === 'only' && (fs.statSync(f1).mode & 0o777) === 0o600 && !fs.readdirSync(path.join(r1, 'data')).some((f) => /\.tmp$/.test(f)), 'the file is reshaped atomically (0600 kept, no temp left); the report names both records', res1.report);
    ok(runOnly(mm1, r1).find((x) => x.id === ID).status === 'already', 'run-at-most-once (the ledger)');
    // (b) through the LIVE keeper
    const r3 = mkInst('whol-keeper');
    fs.writeFileSync(path.join(r3, 'data', 'browser-profiles.json'), JSON.stringify(fixture()), { mode: 0o600 });
    const Kp = require('../src/server/browser-keeper.js').create({ dataDir: path.join(r3, 'data'), homeDir: scratchHomeDir, install: false, log: { log() { }, warn() { }, error() { } } });
    Kp.list();
    const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { }, browserKeeper: () => Kp }), r3).find((x) => x.id === ID);
    const gu3 = runGrantsUnify(r3, { browserKeeper: () => Kp });   // lane grants-unify: then the rows (what the upgrade does next)
    ok(res3.status === 'ran' && res3.report.via === 'keeper' && gateOf(gu3) && gu3.status === 'ran' && Kp.list().profiles.find((p) => p.id === 'bp-0000e002').use.who.map((w) => w.key).join() === [K1, K2].join(), 'with a live keeper the IN-MEMORY record is reshaped (the digest\'s `use` lists both conversations) and its own save puts it on disk', res3.report);
    Kp.shutdown();
    // (c) no store ⇒ ran, nothing created; (d) an unparsable store FAILS by name, the ledger unstamped, retried when whole
    const r2 = mkInst('whol-none');
    const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
    ok(gateOf(res2) && res2.status === 'ran' && !fs.existsSync(path.join(r2, 'data', 'browser-profiles.json')), 'no store ⇒ ran, nothing created', res2);
    const r5 = mkInst('whol-corrupt');
    const f5 = path.join(r5, 'data', 'browser-profiles.json');
    const torn = '{"version":1,"profiles":[{"id":"bp-0000e002","owner":{"kind":"session"';
    fs.writeFileSync(f5, torn, { mode: 0o600 });
    const mm5 = create({ rootDir: r5, homeDir: scratchHomeDir, serverNotice: () => { } });
    const res5 = runOnly(mm5, r5).find((x) => x.id === ID);
    let led5 = null; try { led5 = JSON.parse(fs.readFileSync(path.join(r5, 'data', 'migrations.json'), 'utf-8')); } catch { led5 = null; }
    ok(gateOf(res5) && res5.status !== 'ran' && gateOf(/browser-profiles\.json could not be read/.test(String(res5.error || ''))) && fs.readFileSync(f5, 'utf-8') === torn && !(led5 && led5.applied && led5.applied[ID]), 'an unparsable registry FAILS by name — the file untouched, the ledger NOT stamped', res5);
    fs.writeFileSync(f5, JSON.stringify(fixture()), { mode: 0o600 });
    const res5b = runOnly(mm5, r5).find((x) => x.id === ID);
    ok(gateOf(res5b) && res5b.status === 'ran' && res5b.report.migrated.length === 2, 'the file whole again ⇒ the next boot migrates it', res5b);
    // (e) the 2.369.196 integration: "yesterday" is 2.369.195 — its B-f7ab r3 rule: a pin DATED 0 (the late browser key's
    //     LANDING on the current default) authorized NOTHING, even on a narrowed record that carries no `scopeAt`; a dated
    //     user pick did. The fold preserves exactly that: the landing is never folded into the list, the dated pick is.
    {
      const PZ = 'bp-0000e006', L0 = 'bk-0000e010', LD = 'bk-0000e011';
      const docZ = () => ({ version: 1, profiles: [{ id: PZ, label: 'bank', dir: '/x/b', provider: 'chromium', owner: { kind: 'session', id: K1 }, sharing: 'owner' }], leases: [], browsers: {}, pins: {
        [L0]: { profileId: PZ, origin: 'instance', at: 0, by: 'user' },  // a 2.369.195 late-key landing ⇒ never folded
        [LD]: { profileId: PZ, origin: 'chosen', at: 5, by: 'user' },    // a dated user pick ⇒ folded
      } });
      const admits195 = (p, bk, pins) => { const pin = pins[bk]; const at = pin ? Number(pin.at) || 0 : 0; return !!(pin && pin.profileId === p.id && pin.by !== 'agent' && at > 0 && at >= (Number(p.scopeAt) || 0)); };
      const z = docZ(); const pz = z.profiles[0];
      ok(!admits195(pz, L0, z.pins) && gateOf(admits195(pz, LD, z.pins)) && verdictOf(oldAdmits(pz, L0, z.pins)), 'setup (e): 2.369.195 refused the landing dated 0 and admitted the dated pick; the 2.369.194 rule (no date clause) would have admitted the landing — the fixture tells the two apart');
      const rz = BP.migrateWhoList(z);
      ok(rz.migrated.length === 1 && rz.migrated[0].folded.join() === LD && JSON.stringify(z.profiles[0].owner) === JSON.stringify({ kind: 'only', who: [{ kind: 'session', id: K1 }, { kind: 'session', id: LD }] })
        && !BP.mayAttach(withUse(z.profiles[0]), { browserKey: L0 }).ok && verdictOf(BP.mayAttach(withUse(z.profiles[0]), { browserKey: LD }).ok),
      '(e) the fold preserves 2.369.195\'s admission: the late key\'s landing (dated 0) is NOT folded — nothing yesterday refused is opened — the dated user pick is', rz);
      // CONTROL: migrateWhoList without the date clause (the 2.369.194 rule the lane was written against) folds the landing
      const { mutantCopies } = await import('./mutant-copy.mjs');
      const repoRoot = path.dirname(path.dirname(new URL(import.meta.url).pathname));
      const MZ = mutantCopies('migrations-wholist', repoRoot);
      const bpSrc = fs.readFileSync(path.join(repoRoot, 'src', 'browser-profiles.js'), 'utf-8');
      const DATED = "      if (!(at > 0) || at < (Number(p.scopeAt) || 0)) continue; // 2.369.195's rule: a pin dated 0 (a landing) authorized nothing\n";
      const foundDated = bpSrc.split(DATED).length === 2; // (this suite's ok() returns nothing — the condition is kept)
      ok(verdictOf(foundDated), 'CONTROL (e) setup: the fold\'s date clause is found exactly once');
      if (foundDated) {
        try {
          const B0 = MZ.load('src/browser-profiles.js', editAnchor(bpSrc, DATED, "      if (at < (Number(p.scopeAt) || 0)) continue;\n", "src/browser-profiles.js"), 'fold-undated');
          const z0 = docZ(); const r0 = B0.migrateWhoList(z0);
          ok(r0.migrated.length === 1 && gateOf(r0.migrated[0].folded.includes(L0)) && verdictOf(B0.mayAttach(withUse(z0.profiles[0]), { browserKey: L0 }).ok), 'CONTROL (e): that copy folds the landing into the list — a conversation 2.369.195 refused would be let in by the upgrade; the date clause is what keeps it out', r0);
        } finally { try { fs.rmSync(MZ.dir, { recursive: true, force: true }); } catch { } }
      }
    }
  }
  // ── 2026-09-channels-aggregated-im (lane R2 verify, 2026-09-26) ──
  // The runner is SYNCHRONOUS and the engine's edits land through the index's
  // promise chain: the report used to be filled INSIDE that chain, so the
  // boot line always said zeros, and a BLOCKED index (a corrupt file that
  // could not be set aside) was recorded as a success while every edit was
  // refused. The counts are now computed synchronously from the live index and
  // equal the rows the queued write changes; a blocked index FAILS the run.
  {
    const ENG = require('../src/server/channels-engine.js');
    const quiet = { log() {}, warn() {}, error() {} };
    const ID = '2026-09-channels-aggregated-im';
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    const seed = (d, index) => {
      fs.mkdirSync(path.join(d, 'channels'), { recursive: true });
      fs.writeFileSync(path.join(d, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: 'fake-poll', kind: 'fake-poll', label: 'Fake', enabled: true, linkedAt: 1, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: null, scan: null }] }));
      fs.writeFileSync(path.join(d, 'channels', 'index.json'), typeof index === 'string' ? index : JSON.stringify(index));
    };
    const twoRows = { v: 1, updatedAt: 0, conversations: {
      'fake-poll/t1': { key: 'fake-poll/t1', id: 't1', adapterId: 'fake-poll', title: 'tracked, anchored', tracked: true, anchor: 'x', readAt: 5, lane: {} },
      'fake-poll/t2': { key: 'fake-poll/t2', id: 't2', adapterId: 'fake-poll', title: 'already migrated', anchor: 'y', readAt: 3, lane: {} },
    } };
    // (a) the logged counts ARE the rows changed
    const rA = path.join(tmp, 'agg-a'); const dA = path.join(rA, 'data');
    seed(dA, twoRows);
    const eA = ENG.create({ dataDir: dA, env: {}, log: quiet });
    const lines = [];
    const origLog = console.log;
    console.log = (...a) => { lines.push(a.join(' ')); };
    let resA;
    try { resA = runOnly(create({ rootDir: rA, homeDir: scratchHomeDir, serverNotice: () => { }, channels: eA }), rA).find((x) => x.id === ID); }
    finally { console.log = origLog; }
    const line = lines.find((l) => /\[migrate\] channels-aggregated-im:/.test(l)) || '';
    let counts = null; try { counts = JSON.parse(line.slice(line.indexOf('{'))); } catch { }
    ok(gateOf(resA) && resA.status === 'started' && gateOf(counts) && counts.hot === 1 && counts.cleared === 1 && counts.readStamped === 0 && gateOf(Array.isArray(counts.linked)) && counts.linked.length === 0, 'the boot line reports the rows the migration changes (hot 1, cleared 1) — not the zeros of a report filled a microtask later', line);
    const lgA = await waitLedger(dA, ID);   // B-a09e: a STEPPED migration — recorded (its report beside it) once the index LANDED
    ok(!!lgA.applied && gateOf(lgA.report) && lgA.report.hot === 1 && lgA.report.cleared === 1, 'the same counts ride the ledger\'s report row (B-a09e: written once the index holding them landed)', JSON.stringify(lgA));
    await eA.store.index.update(() => { });   // the write queued by the run lands ahead of anything after it
    const lA = eA.store.index.live();
    ok(gateOf(lA['fake-poll/t1'].refresh) && lA['fake-poll/t1'].refresh.every === 30 && !('tracked' in lA['fake-poll/t1']) && !lA['fake-poll/t2'].refresh && lA['fake-poll/t2'].readAt === 3, 'the edits that landed are exactly the counted ones (t1 hot + cleared, t2 untouched)');
    eA.stop();
    // (b) a BLOCKED index: the run FAILS by name and the ledger does not record it
    const rB = path.join(tmp, 'agg-b'); const dB = path.join(rB, 'data');
    seed(dB, '{ this is not json');
    for (const sub of ['msgs', 'archive']) fs.mkdirSync(path.join(dB, 'channels', sub), { recursive: true });   // what the store creates at boot
    fs.chmodSync(path.join(dB, 'channels'), 0o500);          // B-f276 1b: the torn index is HELD as damaged (never set aside at a start) ⇒ the channels are paused
    let resB = null, eB = null;
    try {
      eB = ENG.create({ dataDir: dB, env: {}, log: quiet });
      resB = runOnly(create({ rootDir: rB, homeDir: scratchHomeDir, serverNotice: () => { }, channels: eB }), rB).find((x) => x.id === ID);
    } finally { fs.chmodSync(path.join(dB, 'channels'), 0o700); }
    const ledB = JSON.parse(fs.readFileSync(path.join(dB, 'migrations.json'), 'utf-8'));
    ok(gateOf(resB) && resB.status === 'failed' && gateOf(/blocked|refus|paused/i.test(resB.error || '')) && !(ledB.applied || {})[ID], 'a blocked index FAILS the run by name and the ledger does not record success (retried next boot)', JSON.stringify(resB));
    if (eB) eB.stop();
  }
  // ── 2026-09-channels-access-watchers (R4, 2026-09-27) ──
  // ACCESS and NOTIFICATION are two operations: every pre-split single
  // assignment becomes ONE access row + ONE watcher row, the reach grants'
  // origin `assignment` becomes `access`, untagged pending hits are tagged with
  // the watcher they were held for — the three legacy shapes, the carried-over
  // cap still refusing, idempotent, a blocked index FAILS, no engine FAILS by name.
  {
    const ENG = require('../src/server/channels-engine.js');
    const F = require('../src/channel-filter.js');
    const quiet = { log() {}, warn() {}, error() {} };
    const ID = '2026-09-channels-access-watchers';
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    const T = Date.now();
    const wakes = Array.from({ length: 3 }, (_, i) => ({ at: T - 1000 * (i + 1), n: 1, ok: true, grain: 'conversation' }));
    const legacyIndex = () => ({ v: 1, updatedAt: 0,
      conversations: {
        'fake-poll/c1': { key: 'fake-poll/c1', id: 'c1', adapterId: 'fake-poll', title: 'own assignment', anchor: 'x', readAt: 1, lane: {},
          assignment: { principal: { kind: 'agent', id: 'agent-A', name: 'Alpha' }, mode: 'all', notify: 'wake', authority: 'draft', dailyWakeCap: 3, receiptWake: true, scope: { kind: 'conversation', id: 'fake-poll/c1' } },
          reachEntries: [{ principal: { kind: 'agent', id: 'agent-A' }, scope: { kind: 'conversation', id: 'fake-poll/c1' }, level: 'visible', origin: 'assignment', at: 1, by: 'user' }, { principal: { kind: 'agent', id: 'agent-U' }, scope: { kind: 'conversation', id: 'fake-poll/c1' }, level: 'visible', origin: 'user', at: 1, by: 'user' }],
          stats: { wakes: [...wakes, { at: T - 500, n: 1, ok: true, grain: 'account' }], hits: [], msgs: [] }, pending: [{ record: { id: 'r1', text: 'held' }, why: [], at: T }], pendingElided: 2 },
        'fake-poll/c2': { key: 'fake-poll/c2', id: 'c2', adapterId: 'fake-poll', title: 'inherits the account', anchor: 'y', readAt: 1, lane: {}, assignment: null, reachEntries: [], stats: { wakes: [], hits: [], msgs: [] }, pending: [{ record: { id: 'r2', text: 'held for the account' }, why: [], at: T }], pendingElided: 0 },
      },
      accountAssignments: { 'fake-poll': { adapterId: 'fake-poll', scope: { kind: 'account', id: 'fake-poll' }, principal: { kind: 'group', id: 'tg-work', name: '工作' }, mode: 'all', notify: 'digest', digestMinutes: 30, authority: 'draft', dailyWakeCap: 40, receiptWake: false, createdAt: 5, stats: { wakes: [{ at: T - 10, n: 4, ok: true }], hits: [] } } },
      patternAssignments: { 'pa-1': { id: 'pa-1', adapterId: 'fake-poll', scope: { kind: 'pattern', id: 'pa-1' }, pattern: { match: 'any', rules: [{ kind: 'title', value: 'zzz-none' }] }, principal: { kind: 'agent', id: 'agent-P', name: 'Pat' }, mode: 'filtered', filterId: 'f-pattern-pa-1', notify: 'wake', authority: 'draft', dailyWakeCap: 9, createdAt: 7, stats: { wakes: [], hits: [] } } },
      accountGrants: [{ principal: { kind: 'group', id: 'tg-work', name: '工作' }, scope: { kind: 'adapter', id: 'fake-poll' }, level: 'visible', origin: 'assignment', at: 5, by: 'user' }],
      filters: { 'f-pattern-pa-1': { id: 'f-pattern-pa-1', match: 'any', rules: [{ kind: 'keyword', value: 'gpu' }] } },
    });
    const seed = (d, index) => {
      fs.mkdirSync(path.join(d, 'channels'), { recursive: true });
      fs.writeFileSync(path.join(d, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: 'fake-poll', kind: 'fake-poll', label: 'Fake', enabled: true, linkedAt: 1, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: null, scan: null }] }));
      fs.writeFileSync(path.join(d, 'channels', 'index.json'), typeof index === 'string' ? index : JSON.stringify(index));
    };
    // (a) THE THREE LEGACY SHAPES, before the run: every reader already sees the split
    const rA = path.join(tmp, 'aw-a'); const dA = path.join(rA, 'data');
    seed(dA, legacyIndex());
    const eA = ENG.create({ dataDir: dA, env: {}, log: quiet, liveSessions: () => [] });
    // lane grants-unify: who may see / be woken is THE grants store's rows — 2026-10-grants-unify carries a pre-split
    // record's single assignment over (its mapper lifts it the way every pre-unify reader did); the watcher's SETTINGS
    // are still read off the pre-split record until this pass lifts it
    const guA = runGrantsUnify(rA, { channels: eA });
    const pre = eA.effectiveFor('fake-poll', 'c1');
    ok(gateOf(guA) && guA.status === 'ran' && gateOf(pre) && gateOf(pre.access.some((x) => x.row.principal.id === 'agent-A')) && gateOf(pre.watchers.some((x) => x.watcher.principal.id === 'agent-A')) && verdictOf(pre.access.some((x) => x.row.principal.id === 'tg-work' && x.source === 'account')), 'BEFORE the run the engine already reads each pre-split record as one access row + one watcher row (merged, never a fallback)');
    const lines = [];
    const origLog = console.log;
    console.log = (...a) => { lines.push(a.join(' ')); };
    let resA;
    try { resA = runOnly(create({ rootDir: rA, homeDir: scratchHomeDir, serverNotice: () => { }, channels: eA }), rA).find((x) => x.id === ID); }
    finally { console.log = origLog; }
    const lgW = await waitLedger(dA, ID);   // B-a09e: a STEPPED migration — recorded (its report beside it) once the lifted index LANDED
    ok(gateOf(resA) && resA.status === 'started' && !!lgW.applied && gateOf(lgW.report) && lgW.report.conversations === 1 && lgW.report.accounts === 1 && lgW.report.patterns === 1 && lgW.report.grantsRenamed === 2 && lgW.report.pendingTagged === 3, 'the run reports the rows it changes: 1 conversation, 1 account, 1 rule, 2 grants renamed, 3 pending tagged (two hits + the elided count)', JSON.stringify(resA && resA.report));
    await eA.store.index.update(() => { });
    const ix = eA.store.index.snapshot();
    const c1 = ix.conversations['fake-poll/c1'], c2 = ix.conversations['fake-poll/c2'];
    const acct = ix.accountAssignments['fake-poll'], pat = ix.patternAssignments['pa-1'];
    ok(!('assignment' in c1) && c1.access.length === 1 && c1.access[0].authority === 'draft' && c1.watchers.length === 1 && c1.watchers[0].receiptWake === true && c1.watchers[0].dailyWakeCap === 3, 'conversation: `assignment` ⇒ one access row (draft) + one watcher (wake, receipt opted in, cap 3)');
    ok(c1.watchers[0].stats.wakes.length === 3, 'the watcher carries the conversation\'s OWN pace ledger — the inherited grain\'s mirror is not counted against it');
    ok(!F.paceVerdict(c1.watchers[0].stats.wakes, T, c1.watchers[0].dailyWakeCap).ok, 'the carried-over cap STILL REFUSES (3 of 3 in 24 h) — the migration never hands a watcher a fresh allowance');
    ok(c1.reachEntries.find((g) => g.principal.id === 'agent-A').origin === 'access' && c1.reachEntries.find((g) => g.principal.id === 'agent-U').origin === 'user', 'its reach grant is renamed origin access; the user\'s own grant is untouched');
    ok(c1.pending[0].for === 'agent:agent-A' && c1.pendingElidedBy['agent:agent-A'] === 2 && !c1.pendingElided, 'its held hits (and the elided count) are tagged for the watcher they were held for');
    ok(c2.pending[0].for === 'group:tg-work', 'an INHERITED conversation\'s held hit is tagged for the account\'s watcher (the one in effect)');
    ok(!('principal' in acct) && acct.access[0].principal.id === 'tg-work' && acct.watchers[0].notify === 'digest' && acct.watchers[0].stats.wakes.length === 1 && acct.createdAt === 5, 'account: the top-level principal ⇒ one access row + one watcher row (the ledger rides on the watcher; the grain keeps createdAt)');
    ok(!('principal' in pat) && gateOf(pat.pattern) && pat.access[0].principal.id === 'agent-P' && pat.watchers[0].filterId === 'f-pattern-pa-1' && pat.createdAt === 7, 'rule: same, and its pattern and filter reference stay');
    ok(ix.accountGrants[0].origin === 'access', 'the account-scope grant is renamed origin access');
    const again = eA.migrateGrants(); await again.write;
    ok(again.conversations === 0 && again.accounts === 0 && again.patterns === 0 && again.grantsRenamed === 0 && again.pendingTagged === 0, 'idempotent: a second run finds nothing to lift');
    eA.stop();
    // (b) a BLOCKED index: the run FAILS by name and the ledger does not record it
    const rB = path.join(tmp, 'aw-b'); const dB = path.join(rB, 'data');
    seed(dB, '{ this is not json');
    for (const sub of ['msgs', 'archive']) fs.mkdirSync(path.join(dB, 'channels', sub), { recursive: true });
    fs.chmodSync(path.join(dB, 'channels'), 0o500);
    let resB = null, eB = null;
    try {
      eB = ENG.create({ dataDir: dB, env: {}, log: quiet });
      resB = runOnly(create({ rootDir: rB, homeDir: scratchHomeDir, serverNotice: () => { }, channels: eB }), rB).find((x) => x.id === ID);
    } finally { fs.chmodSync(path.join(dB, 'channels'), 0o700); }
    const ledB = JSON.parse(fs.readFileSync(path.join(dB, 'migrations.json'), 'utf-8'));
    ok(gateOf(resB) && resB.status === 'failed' && gateOf(/refus|blocked|paused/i.test(resB.error || '')) /* B-f276 1b: a held index pauses the channels — the run fails in the pause's words */ && !(ledB.applied || {})[ID], 'a blocked index FAILS the run by name and the ledger does not record success (retried next boot)', JSON.stringify(resB));
    if (eB) eB.stop();
    // (c) NO ENGINE on this boot: a pre-split record fails the run BY NAME; none is a success
    const rC = path.join(tmp, 'aw-c'); const dC = path.join(rC, 'data');
    seed(dC, legacyIndex());
    const resC = runOnly(create({ rootDir: rC, homeDir: scratchHomeDir, serverNotice: () => { }, channels: null }), rC).find((x) => x.id === ID);
    ok(gateOf(resC) && resC.status === 'failed' && verdictOf(/no channels engine to split 1 conversation assignment\(s\) and 2 account\/rule/.test(resC.error || '')), 'without an engine a pre-split index FAILS the run by name (retried on a boot that has one)', JSON.stringify(resC));
    const rD = path.join(tmp, 'aw-d'); const dD = path.join(rD, 'data');
    seed(dD, { v: 1, conversations: {}, updatedAt: 0 });
    const resD = runOnly(create({ rootDir: rD, homeDir: scratchHomeDir, serverNotice: () => { }, channels: null }), rD).find((x) => x.id === ID);
    ok(gateOf(resD) && resD.status === 'ran', '…and an index with nothing to split is a success');
    // (e) B-a09e's small (主开发 09:18Z) — THE INDEX'S LANDING: its ordering write answering false (held past the writer's bound, or
    // failed and still owed) ⇒ the stepped migration FAILS by name and is NOT recorded (the next boot runs it again); the same
    // scene with the write landing is recorded (the leg discriminates)
    const indexLeg = async (tag, answer) => {
      const rE = path.join(tmp, 'aw-e-' + tag); const dE = path.join(rE, 'data');
      seed(dE, legacyIndex());
      const eE = ENG.create({ dataDir: dE, env: {}, log: quiet, liveSessions: () => [] });
      runGrantsUnify(rE, { channels: eE });
      const real = eE.store.index.durable.bind(eE.store.index);
      eE.store.index.durable = () => (answer ? real() : Promise.resolve(false));
      const warns = [];
      const resE = runMigrations({ ledgerPath: path.join(dE, 'migrations.json'), migrations: create({ rootDir: rE, homeDir: scratchHomeDir, serverNotice: () => { }, channels: eE }).MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: (m) => warns.push(String(m)) }).find((x) => x.id === ID);
      const lg = answer ? await waitLedger(dE, ID) : null;
      const failedSaid = () => warns.some((w) => /FAILED/.test(w) && /index\.json is not on disk yet/.test(w));   // (line 1045's round) THE fact the judge reads
      if (!answer) await untilFact(failedSaid, 'the stepped run SAID its failure (its FAILED warn: index.json is not on disk yet)');   // r4456 (主开发's word): its fact, its expiry named — now the judge's own (an earlier warn naming the id no longer ends it)
      let applied = false; try { applied = !!(JSON.parse(fs.readFileSync(path.join(dE, 'migrations.json'), 'utf-8')).applied || {})[ID]; } catch { applied = false; }
      eE.store.index.durable = real;
      try { eE.stop(); } catch { }
      return { status: resE && resE.status, failedSaid: failedSaid(), applied, lg: !!(lg && lg.applied) };
    };
    const notLanded = await indexLeg('held', false);
    ok(notLanded.status === 'started' && gateOf(notLanded.failedSaid) && !notLanded.applied, 'B-a09e small: the index NOT landing (its ordering write answers false) fails the stepped run BY NAME — NOT recorded, the next boot runs it again', notLanded);
    const landedE = await indexLeg('lands', true);
    ok(landedE.status === 'started' && gateOf(landedE.applied) && !landedE.failedSaid, '…and the same scene with the index landing is recorded (the leg discriminates)', landedE);
  }
  // ── 2026-09-exit-access-lists (lane-pairing ⑥, B-7007): ONE `allowExit` boolean → two lists per machine ──
  {
    console.log('2026-09-exit-access-lists');
    const ID = '2026-09-exit-access-lists';
    const E = require('../src/exit-reach.js');
    const { HostManager } = require('../src/hosts.js');
    const mkInst = (name) => { const r = path.join(tmp, name); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    const FIX = { hosts: [
      { id: 'host-dial-Macbook', name: 'Macbook', transport: 'dial', deviceId: 'Macbook', allowExit: true, dialTokenHash: 'h1' },
      { id: 'host-box', name: 'Box', user: 'u', host: '10.0.0.2', port: 22, allowExit: false },
      { id: 'host-plain', name: 'Plain', user: 'u', host: '10.0.0.3', port: 22 },
      { id: 'host-new', name: 'New', transport: 'dial', deviceId: 'New', exit: { use: { mode: 'only', who: [{ kind: 'group', id: 'G' }] }, run: { mode: 'nobody', ask: false } } },
    ] };
    // (a) the FILE path (a suite — no live manager)
    const r1 = mkInst('ex-file');
    const f1 = path.join(r1, 'data', 'hosts.json');
    fs.writeFileSync(f1, JSON.stringify(FIX), { mode: 0o600 });
    const mm1 = create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } });
    ok(verdictOf(mm1.MIGRATIONS.some((x) => x.id === ID)), 'registered as a ledger-keyed one-shot');
    const res1 = runOnly(mm1, r1).find((x) => x.id === ID);
    const d1 = JSON.parse(fs.readFileSync(f1, 'utf-8'));
    const byId = (d, id) => d.hosts.find((h) => h.id === id);
    ok(gateOf(res1) && res1.status === 'ran' && JSON.stringify(byId(d1, 'host-dial-Macbook').exit.use) === '{"mode":"everyone"}' && JSON.stringify(byId(d1, 'host-dial-Macbook').exit.run) === '{"mode":"everyone","ask":false}', 'allowExit on ⇒ everyone / everyone (behaviour unchanged)', byId(d1, 'host-dial-Macbook'));
    ok(byId(d1, 'host-box').exit.use.mode === 'nobody' && byId(d1, 'host-plain').exit.run.mode === 'nobody', 'off ⇒ nobody, absent ⇒ nobody');
    ok(JSON.stringify(byId(d1, 'host-new').exit) === JSON.stringify(FIX.hosts[3].exit), 'a record that already carries `exit` is kept untouched');
    ok(gateOf(d1.hosts.every((h) => !('allowExit' in h))) && byId(d1, 'host-dial-Macbook').dialTokenHash === 'h1', 'every allowExit is stripped; nothing else on the record changes (the dial token hash kept)');
    ok(byId(d1, 'host-dial-Macbook').exit.updatedBy === 'migration' && Number(byId(d1, 'host-dial-Macbook').exit.updatedAt) > 0, 'stamped updatedBy migration');
    const arch = fs.readdirSync(path.join(r1, 'data', 'archive')).filter((f) => /^hosts-allow-exit-\d+\.json$/.test(f));
    const archDoc = arch.length === 1 ? JSON.parse(fs.readFileSync(path.join(r1, 'data', 'archive', arch[0]), 'utf-8')) : null;
    ok(gateOf(archDoc) && archDoc['host-dial-Macbook'] === true && archDoc['host-box'] === false && archDoc['host-plain'] === false, 'the ARCHIVE holds every record\'s old value (written before the strip)', archDoc);
    ok(res1.report.converted.length === 1 && res1.report.converted[0] === 'host-dial-Macbook' && res1.report.defaulted === 2 && res1.report.kept === 1 && res1.report.via === 'file', 'the report: converted [ids] / defaulted n / kept n', res1.report);
    ok((fs.statSync(f1).mode & 0o777) === 0o600 && !fs.readdirSync(path.join(r1, 'data')).some((f) => /\.tmp$/.test(f)), 'atomic tmp+rename, the file keeps its mode (it holds dial token hashes)');
    ok(runOnly(mm1, r1).find((x) => x.id === ID).status === 'already', 'run-at-most-once (the ledger)');
    // a second PASS of the reshape itself (the ledger aside) changes nothing
    const before = fs.readFileSync(f1, 'utf-8');
    const r1b = mkInst('ex-second'); fs.writeFileSync(path.join(r1b, 'data', 'hosts.json'), before);
    const res1b = runOnly(create({ rootDir: r1b, homeDir: scratchHomeDir, serverNotice: () => { } }), r1b).find((x) => x.id === ID);
    ok(res1b.status === 'ran' && fs.readFileSync(path.join(r1b, 'data', 'hosts.json'), 'utf-8') === before && !fs.existsSync(path.join(r1b, 'data', 'archive')), 'a second pass over migrated data changes nothing and archives nothing');
    // (b) THROUGH THE LIVE HostManager (it holds hosts.json in memory and saves it whole)
    const r2 = mkInst('ex-live');
    fs.writeFileSync(path.join(r2, 'data', 'hosts.json'), JSON.stringify(FIX));
    const HM = new HostManager({ dataDir: path.join(r2, 'data') });
    const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { }, hosts: HM }), r2).find((x) => x.id === ID);
    ok(res2.status === 'ran' && res2.report.via === 'hosts' && HM.get('host-dial-Macbook').exit.use.mode === 'everyone' && !('allowExit' in HM.get('host-dial-Macbook')), 'with a live HostManager the IN-MEMORY records are reshaped', res2.report);
    HM.flushThrottled();   // B-48a4: the live HostManager's save goes through the store writer — what it owes, on disk now
    ok(verdictOf(JSON.parse(fs.readFileSync(path.join(r2, 'data', 'hosts.json'), 'utf-8')).hosts.every((h) => !('allowExit' in h) && h.exit)), '…and its own save puts them on disk');
    // (c) an unreadable hosts.json FAILS the run by name, the ledger stays unstamped, nothing touched
    const r3 = mkInst('ex-bad');
    fs.writeFileSync(path.join(r3, 'data', 'hosts.json'), '{not json');
    const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { } }), r3).find((x) => x.id === ID);
    const led3 = JSON.parse(fs.readFileSync(path.join(r3, 'data', 'migrations.json'), 'utf-8'));
    ok(res3.status === 'failed' && gateOf(/hosts\.json is unreadable/.test(res3.error || '')) && !(led3.applied || {})[ID] && fs.readFileSync(path.join(r3, 'data', 'hosts.json'), 'utf-8') === '{not json', 'an unparsable hosts.json fails BY NAME, the ledger unstamped (retried next boot), the file untouched', JSON.stringify(res3));
    // (d) no store ⇒ ran, nothing created
    const r4 = mkInst('ex-none');
    const res4 = runOnly(create({ rootDir: r4, homeDir: scratchHomeDir, serverNotice: () => { } }), r4).find((x) => x.id === ID);
    ok(res4.status === 'ran' && !fs.existsSync(path.join(r4, 'data', 'hosts.json')), 'no hosts.json ⇒ ran, nothing created');
    // CONTROL (behaviour preserved): the 2.369.195 ExitProxyManager.list() filtered `h.allowExit` — every machine it
    // listed (every agent could use AND run it) reads everyone for BOTH grants after the migration, every other none
    const oldList = FIX.hosts.filter((h) => h && h.allowExit).map((h) => h.id);
    ok(JSON.stringify(oldList) === '["host-dial-Macbook"]', 'CONTROL: the pre-lane list() over the pre-migration fixture lists the allowExit machine');
    // lane grants-unify: the reader judges THE grants store's rows — the rows 2026-10-grants-unify carries a record to
    const GMx = require('../src/grant-model.js');
    const accessAfter = (h) => { const m = GMx.rowsOfHosts([h]); const of = (g) => m.rows.filter((r) => r.resource === `${h.id}:${g}`); return E.exitAccessOf(h, { use: of('use'), run: of('run') }); };
    ok(verdictOf(d1.hosts.every((h) => { const a = accessAfter(h); const was = oldList.includes(h.id); return h.id === 'host-new' || (was ? (a.use.mode === 'everyone' && a.run.mode === 'everyone') : (a.use.mode === 'nobody' && a.run.mode === 'nobody')); })), '…and exactly those read everyone / everyone after it (on ⇒ everyone preserves what the old boolean granted)');
    ok(accessAfter(FIX.hosts[0]).use.mode === 'everyone', '…and the grants migration carries the boolean the same way BEFORE 2026-09 ran (a boot where it failed: the mapper reads the boolean)');
  }
  // ── 2026-09-pool-manual-priority (2026-09-28: the whole-pool manual switch is retired — manual PRIORITY replaces it) ──
  {
    console.log('2026-09-pool-manual-priority');
    const ID = '2026-09-pool-manual-priority';
    const { AccountManager } = require('../src/accounts.js');
    waitEverySave(AccountManager);
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    const mkRoot = (tag) => { const r = path.join(tmp, 'pmp-' + tag); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const r1 = mkRoot('live');
    const am = new AccountManager({ dataDir: path.join(r1, 'data') });
    if (!am.poolSupported()) { ok(true, 'SKIP — pooled accounts are unsupported on ' + process.platform); }
    else {
      const login = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'x', refreshToken: 'r', expiresAt: Date.now() + 36e5 } }), { mode: 0o600 });
      const A = am.createSubscription({ name: 'A' }).id, B = am.createSubscription({ name: 'B' }).id, C = am.createSubscription({ name: 'C' }).id;
      [A, B, C].forEach(login);
      const manual = am.createPool({ name: 'manual', members: [A, B, C] }).id;
      const auto = am.createPool({ name: 'auto', members: [A, B] }).id;
      const bare = am.createPool({ name: 'bare', members: [A, C] }).id; // verify r1: a record with NO `auto` field
      const gone = am.createPool({ name: 'gone', members: [A, B, C] }).id; // …a manual pool whose target is no longer a member
      const none = am.createPool({ name: 'none', members: [A, B] }).id; // …and one with no current target at all
      am.setPoolTarget(manual, B); am.setPoolTarget(bare, C); am.setPoolTarget(gone, C);
      // a MANUAL pool as the retired switch left it (createPool is auto now — write the old shape the way an old store holds it)
      am.get(manual).auto = false; am.get(auto).auto = true; am.get(auto).priority = [];
      delete am.get(bare).auto; delete am.get(bare).priority;
      am.get(gone).auto = false; am.get(gone).members = [A, B]; delete am.get(gone).priority;
      am.get(none).auto = false; delete am.get(none).priority; fs.unlinkSync(am.subDir(none));
      am._save();
      const before = am.poolCurrent(manual);
      const res = runOnly(create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { }, accounts: () => am }), r1).find((x) => x.id === ID);
      ok(gateOf(res) && res.status === 'ran', 'the migration runs through the LIVE account store');
      const m = am.get(manual);
      ok(m.auto === true && JSON.stringify(m.priority) === JSON.stringify([B, A, C]), 'a manual pool becomes auto with priority [its current target, …the others in list order] — the owner\'s pick is #1', JSON.stringify(m));
      ok(am.poolCurrent(manual) === before, 'nothing moves by itself: the default is still the member it sat on');
      ok(JSON.stringify(am.get(auto).priority) === '[]' && am.get(auto).auto === true, 'a pool that was already automatic is untouched (no priority invented)');
      // verify r1 (M5): the shapes an old store can hold
      ok(am.get(bare).auto === true && JSON.stringify(am.get(bare).priority) === JSON.stringify([C, A]), 'a record with NO `auto` field was a manual pool to the retired switch (`!!auto`) — its hand-picked target is #1 too', JSON.stringify(am.get(bare)));
      ok(am.get(gone).auto === true && JSON.stringify(am.get(gone).priority) === JSON.stringify([A, B]), 'a manual pool whose target is no longer a member: the order is its members, the stale target is in no place', JSON.stringify(am.get(gone)));
      ok(am.get(none).auto === true && JSON.stringify(am.get(none).priority) === JSON.stringify([A, B]) && am.poolCurrent(none) == null, 'a manual pool with NO current target: its members in list order, and the migration points it nowhere by itself', JSON.stringify(am.get(none)));
      const onDisk = JSON.parse(fs.readFileSync(path.join(r1, 'data', 'accounts.json'), 'utf-8')).accounts.find((x) => x.id === manual);
      ok(onDisk.auto === true && onDisk.priority.length === 3, 'the reshape is saved by the store itself (not written beside it)');
      const snap = fs.readFileSync(path.join(r1, 'data', 'accounts.json'), 'utf-8');
      const again = runMigrations({ ledgerPath: path.join(r1, 'data', 'migrations.json'), migrations: create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { }, accounts: () => am }).MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } }).find((x) => x.id === ID);
      ok(gateOf(again) && again.status === 'already', 'ledger-keyed: a second boot does not run it again');
      ok(am.migrateManualPools().length === 0, '…and the reshape itself is idempotent (a reshaped pool is auto)');
      ok(fs.readFileSync(path.join(r1, 'data', 'accounts.json'), 'utf-8') === snap, '…the second run and the second reshape left the record BYTE-identical');
      // no store on this boot: an old manual pool FAILS by name (retried next boot); nothing manual = success
      const r2 = mkRoot('nostore');
      fs.writeFileSync(path.join(r2, 'data', 'accounts.json'), JSON.stringify({ version: 1, accounts: [{ id: 'pool-x', type: 'pooled', auto: false }] }));
      const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
      const led2 = JSON.parse(fs.readFileSync(path.join(r2, 'data', 'migrations.json'), 'utf-8'));
      ok(gateOf(res2) && res2.status === 'failed' && gateOf(/no live account store to reshape 1 manual pool/.test(res2.error || '')) && !(led2.applied || {})[ID], 'without the live store a manual pool FAILS the run by name (never written beside the store; retried next boot)', res2);
      // verify r2 (census adequacy): r1's F10 fixed BOTH readings of "manual" (the reshape and this no-store count),
      // but only the reshape had a leg — reverting the count to `auto === false` left the suite green
      const r2b = mkRoot('nostore-bare');
      fs.writeFileSync(path.join(r2b, 'data', 'accounts.json'), JSON.stringify({ version: 1, accounts: [{ id: 'pool-y', type: 'pooled' }, { id: 'pool-z', type: 'pooled', auto: true }] }));
      const res2b = runOnly(create({ rootDir: r2b, homeDir: scratchHomeDir, serverNotice: () => { } }), r2b).find((x) => x.id === ID);
      ok(gateOf(res2b) && res2b.status === 'failed' && verdictOf(/no live account store to reshape 1 manual pool/.test(res2b.error || '')), 'without the live store a record with NO `auto` field is a manual pool too (`!!auto` — the switch it retires) — counted and FAILED by name; an auto:true record is not counted', res2b);
      const r3 = mkRoot('nothing');
      const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { } }), r3).find((x) => x.id === ID);
      ok(gateOf(res3) && res3.status === 'ran', '…and a boot with nothing manual is a success');
    }
  }
  // ── 2026-10-design-kit-removed (lane design-docs: the Design window replaces the Claude CLI's /design kit) ──
  {
    console.log('2026-10-design-kit-removed');
    const ID = '2026-10-design-kit-removed';
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    const mkRoot = (tag) => { const r = path.join(tmp, 'dk-' + tag); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const put = (f, text) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
    // (a) the shape the kit left: one dir per CLI version, three files each — and the neighbours that must survive
    const r1 = mkRoot('dir');
    const kit = path.join(r1, 'data', 'design-kit');
    for (const v of ['2.1.238', '2.1.274']) for (const [n, t] of [['SKILL.md', 'x'.repeat(100)], ['seed-canvas.mjs', 'y'.repeat(40)], ['payload.template.html', 'z'.repeat(1000)]]) put(path.join(kit, v, n), t);
    put(path.join(r1, 'data', 'designs.json'), '{"designs":[]}');
    put(path.join(r1, 'data', 'published-pages', 'pgabc.html'), '<html>canvas</html>');
    put(path.join(r1, 'data', 'design-kit-notes.txt'), 'a neighbour whose name starts the same');
    const outside = path.join(tmp, 'dk-outside'); put(path.join(outside, 'keep.txt'), 'never followed');
    fs.symlinkSync(outside, path.join(kit, '2.1.274', 'linked'));   // a link INSIDE the kit
    const mm1 = create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } });
    ok(verdictOf(mm1.MIGRATIONS.some((x) => x.id === ID)), 'registered as a ledger-keyed one-shot');
    const res1 = runOnly(mm1, r1).find((x) => x.id === ID);
    ok(gateOf(res1) && res1.status === 'ran' && !fs.existsSync(kit), 'data/design-kit/ is gone (the extracted vendor kit — deleted, not archived)', res1);
    ok(gateOf(res1.report) && res1.report.removed === true && res1.report.kind === 'dir' && res1.report.versions === 2 && res1.report.files === 7 && res1.report.bytes >= 2280, 'the report counts what went: 2 versions, 6 files + 1 link, the bytes (it rides the ledger)', res1 && res1.report);
    ok(fs.readFileSync(path.join(outside, 'keep.txt'), 'utf8') === 'never followed', 'a link inside the kit is removed as a link — what it pointed at is untouched');
    ok(gateOf(fs.existsSync(path.join(r1, 'data', 'designs.json'))) && fs.readFileSync(path.join(r1, 'data', 'published-pages', 'pgabc.html'), 'utf8') === '<html>canvas</html>' && verdictOf(fs.existsSync(path.join(r1, 'data', 'design-kit-notes.txt'))), 'everything else in data/ is untouched — the published canvases stay on /p/<id>, a look-alike name stays');
    ok(!fs.readdirSync(path.join(r1, 'data')).some((f) => /archive/.test(f)), 'nothing is archived (keeping a copy of the vendor text is the thing to stop)');
    ok(JSON.parse(fs.readFileSync(path.join(r1, 'data', 'migrations.json'), 'utf8')).reports[ID].versions === 2, 'the ledger keeps the report beside the timestamp');
    ok(runOnly(create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } }), r1).find((x) => x.id === ID).status === 'already', 'run-at-most-once (the ledger)');
    // (b) nothing there
    const r2 = mkRoot('none');
    const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
    ok(gateOf(res2) && res2.status === 'ran' && res2.report.removed === false && res2.report.why === 'absent' && !fs.existsSync(path.join(r2, 'data', 'design-kit')), 'no kit on disk ⇒ ran, nothing created');
    // (c) a SYMLINK at data/design-kit: unlinked, never followed
    const r3 = mkRoot('link');
    const target = path.join(tmp, 'dk-target'); put(path.join(target, 'SKILL.md'), 'the target survives');
    fs.symlinkSync(target, path.join(r3, 'data', 'design-kit'));
    const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { } }), r3).find((x) => x.id === ID);
    let linkGone = false; try { fs.lstatSync(path.join(r3, 'data', 'design-kit')); } catch (e) { linkGone = e.code === 'ENOENT'; }
    ok(gateOf(res3) && res3.status === 'ran' && res3.report.kind === 'symlink' && gateOf(linkGone) && fs.readFileSync(path.join(target, 'SKILL.md'), 'utf8') === 'the target survives', 'a link at data/design-kit is unlinked — the directory it named is never entered', res3 && res3.report);
    // (c2) a link at data/design-kit that NAMES data/published-pages (L4 B④): unlinked, the pages behind it untouched
    const r3b = mkRoot('link-pages');
    put(path.join(r3b, 'data', 'published-pages', 'pgxyz.html'), '<html>kept</html>');
    fs.symlinkSync(path.join(r3b, 'data', 'published-pages'), path.join(r3b, 'data', 'design-kit'));
    const res3b = runOnly(create({ rootDir: r3b, homeDir: scratchHomeDir, serverNotice: () => { } }), r3b).find((x) => x.id === ID);
    let linkGone2 = false; try { fs.lstatSync(path.join(r3b, 'data', 'design-kit')); } catch (e) { linkGone2 = e.code === 'ENOENT'; }
    ok(gateOf(res3b) && res3b.status === 'ran' && res3b.report.kind === 'symlink' && gateOf(linkGone2) && fs.readFileSync(path.join(r3b, 'data', 'published-pages', 'pgxyz.html'), 'utf8') === '<html>kept</html>' && fs.readdirSync(path.join(r3b, 'data', 'published-pages')).length === 1, 'a link at data/design-kit pointing AT data/published-pages is unlinked — the pages behind it are never entered, nothing of them removed', res3b && res3b.report);
    // (d) a failure is retried next boot (never recorded, the notice names it)
    if (typeof process.getuid === 'function' && process.getuid() === 0) ok(true, 'SKIP — running as root: a read-only parent does not refuse root');
    else {
      const r4 = mkRoot('fail');
      put(path.join(r4, 'data', 'design-kit', '2.1.274', 'SKILL.md'), 'x');
      const ver = path.join(r4, 'data', 'design-kit', '2.1.274');
      fs.chmodSync(ver, 0o555);   // its file cannot be unlinked
      const notices = [];
      const mm4 = create({ rootDir: r4, homeDir: scratchHomeDir, serverNotice: (k, t) => notices.push([k, t]) });
      const res4 = mm4.runLocalMigrations().find((x) => x.id === ID);
      const led4 = JSON.parse(fs.readFileSync(path.join(r4, 'data', 'migrations.json'), 'utf8'));
      ok(gateOf(res4) && res4.status === 'failed' && !(led4.applied || {})[ID] && verdictOf(notices.some(([k]) => k === 'migration-failed:' + ID)), 'a removal the disk refuses FAILS (not recorded; the server notice names it) — retried next boot', res4);
      fs.chmodSync(ver, 0o755);
      const res4b = runOnly(create({ rootDir: r4, homeDir: scratchHomeDir, serverNotice: () => { } }), r4).find((x) => x.id === ID);
      ok(gateOf(res4b) && res4b.status === 'ran' && !fs.existsSync(path.join(r4, 'data', 'design-kit')), '…and the next boot finishes it');
    }
  }
  // ── 2026-10-settings-rows-retired (B-df40 part 1, lane settings-prune: the VibeSpace channel + three dead rows out) ──
  {
    console.log('2026-10-settings-rows-retired');
    const ID = '2026-10-settings-rows-retired';
    const { RETIRED_SETTING_KEYS, stripRetiredSettings } = require('../src/retired-settings.js');
    const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
    const mkRoot = (tag) => { const r = path.join(tmp, 'sr-' + tag); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
    const settingsOf = (r) => path.join(r, 'data', 'settings.json');
    // a data/ fingerprint minus the two things this migration may touch (V4: nothing else under data/ changes)
    const dataHash = (r) => {
      const h = crypto.createHash('sha256');
      (function walk(d, rel) {
        for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
          const rp = rel + '/' + e.name;
          if (rp === '/settings.json' || rp === '/channel-socks' || rp === '/migrations.json') continue;
          if (e.isDirectory()) walk(path.join(d, e.name), rp); else h.update(rp + '\0' + (e.isFile() ? fs.readFileSync(path.join(d, e.name)) : '') + '\0');
        }
      })(path.join(r, 'data'), '');
      return h.digest('hex');
    };
    ok(RETIRED_SETTING_KEYS.length >= 7 && require('../src/retired-settings.js').RETIRED_2026_10.length === 7 && gateOf(['agents.vibespaceChannel', 'window.enableBounceOnFocus', 'terminal.preserveCustomTitle', 'sessionCard.detailTruncation', 'agentd.dataPlane', 'agentd.remoteSessions', 'agentd.sessions'].every((k) => RETIRED_SETTING_KEYS.includes(k))) && verdictOf(Object.isFrozen(RETIRED_SETTING_KEYS)), 'the retired list names the seven keys of the design (frozen)');
    // the PURE strip: input untouched, order kept, an own "__proto__" stays an own key
    {
      const input = JSON.parse('{"a":1,"agents.vibespaceChannel":true,"__proto__":{"x":1},"b":[2]}');
      const before = JSON.stringify(input);
      const { doc, stripped } = stripRetiredSettings(input);
      ok(JSON.stringify(input) === before && JSON.stringify(doc) === '{"a":1,"__proto__":{"x":1},"b":[2]}' && JSON.stringify(stripped) === '{"agents.vibespaceChannel":true}' && Object.getPrototypeOf(doc) === Object.prototype, 'stripRetiredSettings: a NEW doc (input never mutated), the rest in its order, an own "__proto__" kept as data');
      ok(stripRetiredSettings([1]).doc.length === 1 && JSON.stringify(stripRetiredSettings(null).stripped) === '{}', 'a non-object document comes back as-is, nothing stripped');
    }
    // the check the controls re-run: (a) every retired key + live keys, (b) none of them (a compact, hand-written file), (c) no file
    const live = { 'chat.compactMode': true, 'channels.offHoursTz': 'Asia/Shanghai', 'agents.vibespaceIntegration': false, 'toolbar.zz': { nested: [1, 'two', { three: 3 }] } };
    const retiredVals = { 'agents.vibespaceChannel': true, 'window.enableBounceOnFocus': true, 'terminal.preserveCustomTitle': false, 'sessionCard.detailTruncation': 'right', 'agentd.dataPlane': true, 'agentd.remoteSessions': true, 'agentd.sessions': true };
    const scenario = async (create, tag) => {
      const out = {};
      const r1 = mkRoot(tag + '-a');
      const mixed = { 'chat.compactMode': true, 'agents.vibespaceChannel': true, 'channels.offHoursTz': 'Asia/Shanghai', 'window.enableBounceOnFocus': true, 'agents.vibespaceIntegration': false, 'terminal.preserveCustomTitle': false, 'toolbar.zz': live['toolbar.zz'], 'sessionCard.detailTruncation': 'right', 'agentd.dataPlane': true, 'agentd.remoteSessions': true, 'agentd.sessions': true };
      fs.writeFileSync(settingsOf(r1), JSON.stringify(mixed, null, 2), { mode: 0o600 });
      fs.mkdirSync(path.join(r1, 'data', 'archive'), { recursive: true });
      fs.writeFileSync(path.join(r1, 'data', 'archive', 'old.json'), '{"keep":1}');
      fs.writeFileSync(path.join(r1, 'data', 'jobs.json'), '{"jobs":{}}');
      const sockDir = path.join(r1, 'data', 'channel-socks');
      fs.mkdirSync(sockDir, { recursive: true, mode: 0o700 });
      const servers = [];
      for (const w of ['w-1', 'w-2']) { const srv = net.createServer(); await new Promise((res) => srv.listen(path.join(sockDir, w + '.sock'), res)); servers.push(srv); }
      const h0 = dataHash(r1);
      const res = runOnly(create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } }), r1).find((x) => x.id === ID);
      for (const srv of servers) await new Promise((res2) => srv.close(() => res2()));
      const after = fs.readFileSync(settingsOf(r1), 'utf8');
      out.ran = !!res && res.status === 'ran';
      out.stripsExactly = JSON.stringify(JSON.parse(after)) === JSON.stringify(live);
      out.liveBytes = after === JSON.stringify(live, null, 2) && (fs.statSync(settingsOf(r1)).mode & 0o777) === 0o600;
      const led = JSON.parse(fs.readFileSync(path.join(r1, 'data', 'migrations.json'), 'utf8'));
      out.archived = !!led.reports && !!led.reports[ID] && JSON.stringify(led.reports[ID].stripped) === JSON.stringify(retiredVals);
      out.socks = res && res.report && res.report.socks && res.report.socks.dir === 'removed' && res.report.socks.sockets === 2 && !fs.existsSync(sockDir);
      out.restUntouched = dataHash(r1) === h0;
      out.once = runOnly(create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } }), r1).find((x) => x.id === ID).status === 'already';
      // (b) a file holding none of them, written compactly by hand: never rewritten (byte-identical, mtime kept)
      const r2 = mkRoot(tag + '-b');
      const compact = '{"chat.compactMode":true,  "sidebar.position":"right"}\n';
      fs.writeFileSync(settingsOf(r2), compact);
      const old = new Date(Date.now() - 3600e3); fs.utimesSync(settingsOf(r2), old, old);
      const mt = fs.statSync(settingsOf(r2)).mtimeMs;
      const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
      out.cleanUntouched = res2.status === 'ran' && fs.readFileSync(settingsOf(r2), 'utf8') === compact && fs.statSync(settingsOf(r2)).mtimeMs === mt && res2.report.settings === 'untouched' && res2.report.socks.dir === 'absent';
      // (c) no settings file, no socket dir: a no-op that creates nothing
      const r3 = mkRoot(tag + '-c');
      const res3 = runOnly(create({ rootDir: r3, homeDir: scratchHomeDir, serverNotice: () => { } }), r3).find((x) => x.id === ID);
      out.absentNoop = res3.status === 'ran' && res3.report.settings === 'absent' && !fs.existsSync(settingsOf(r3)) && !fs.existsSync(path.join(r3, 'data', 'channel-socks'));
      return { out, res };
    };
    const { out, res } = await scenario(create, 'real');
    ok(verdictOf(out.ran), 'registered as a ledger-keyed one-shot and ran', res);
    ok(verdictOf(out.stripsExactly), 'strips EXACTLY the seven retired keys — every live key keeps its value, in its order');
    ok(verdictOf(out.liveBytes), 'V2: the live keys are byte-for-byte what the settings route writes (2-space JSON, no reformat of a value), the file mode kept');
    ok(verdictOf(out.archived), 'the stripped values are ARCHIVED in the ledger report ({stripped: {key: value}}), each value as it was stored', res && res.report);
    ok(verdictOf(out.socks), 'data/channel-socks/: both live sockets removed, the directory gone', res && res.report && res.report.socks);
    ok(verdictOf(out.restUntouched), 'V4: nothing else under data/ changed (a hash of data/ minus settings.json, channel-socks/ and the ledger)');
    ok(verdictOf(out.once), 'run-at-most-once (the ledger)');
    ok(verdictOf(out.cleanUntouched), 'a settings.json holding none of the keys is NOT rewritten (byte-identical, mtime kept) and an absent socket dir is reported absent');
    ok(verdictOf(out.absentNoop), 'no settings.json, no socket dir ⇒ ran, nothing created');
    // the socket half keeps what is not a socket, and never follows a link
    {
      const r4 = mkRoot('keep');
      const sd = path.join(r4, 'data', 'channel-socks'); fs.mkdirSync(sd, { recursive: true });
      const srv = net.createServer(); await new Promise((res4) => srv.listen(path.join(sd, 'w-9.sock'), res4));
      fs.writeFileSync(path.join(sd, 'notes.txt'), 'not a socket');
      const res4 = runOnly(create({ rootDir: r4, homeDir: scratchHomeDir, serverNotice: () => { } }), r4).find((x) => x.id === ID);
      await new Promise((r) => srv.close(() => r()));
      ok(res4.status === 'ran' && res4.report.socks.dir === 'kept' && res4.report.socks.sockets === 1 && fs.readFileSync(path.join(sd, 'notes.txt'), 'utf8') === 'not a socket' && !fs.existsSync(path.join(sd, 'w-9.sock')), 'a non-socket entry in data/channel-socks/ is kept (and named), the directory with it; the socket beside it goes', res4.report);
      const r5 = mkRoot('link');
      const target = path.join(tmp, 'sr-link-target'); fs.mkdirSync(target, { recursive: true });
      const srv5 = net.createServer(); await new Promise((res5) => srv5.listen(path.join(target, 'w-1.sock'), res5));
      fs.symlinkSync(target, path.join(r5, 'data', 'channel-socks'));
      const res5 = runOnly(create({ rootDir: r5, homeDir: scratchHomeDir, serverNotice: () => { } }), r5).find((x) => x.id === ID);
      const targetSockLives = fs.existsSync(path.join(target, 'w-1.sock'));
      await new Promise((r) => srv5.close(() => r()));
      ok(res5.status === 'ran' && res5.report.socks.dir === 'kept' && res5.report.socks.why === 'symlink' && gateOf(targetSockLives) && verdictOf(fs.lstatSync(path.join(r5, 'data', 'channel-socks')).isSymbolicLink()), 'a link at data/channel-socks is never followed (what it names keeps its socket)', res5.report);
      const r6 = mkRoot('bad');
      fs.writeFileSync(settingsOf(r6), '{"agents.vibespaceChannel": true,');
      const res6 = runOnly(create({ rootDir: r6, homeDir: scratchHomeDir, serverNotice: () => { } }), r6).find((x) => x.id === ID);
      // B-225b R9 (the persistence holds): settings that are not the settings are HELD — the migration fails BY NAME, rewrites nothing
      // and is not recorded (it runs again at the next start; the release recorded «unparseable» as done, for good)
      ok(res6.status === 'failed' && gateOf(/settings\.json could not be read \(damaged/.test(res6.error || '')) && fs.readFileSync(settingsOf(r6), 'utf8') === '{"agents.vibespaceChannel": true,', 'an unparseable settings.json is left exactly as it is (never rewrite what we cannot read) — and the migration fails by name, not recorded', res6);
    }
    // NEGATIVE CONTROLS — PATCHED COPIES of src/server/migrations.js (scripts/mutant-copy.mjs): the same scenario must go red
    {
      const M = mutantCopies('migrations-retired', REPO_ROOT);
      const src = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
      const guard = "    if (!Object.keys(stripped).length) return { settings: 'untouched', stripped };\n";
      const ret = "    return { settings: 'rewritten', stripped };\n";
      ok(src.split(guard).length === 2 && src.split(ret).length === 2, 'CONTROL scope: the two lines the patched copies remove are present once each');
      const always = M.load('src/server/migrations.js', editAnchor(src, guard, '', "src/server/migrations.js"), 'always-rewrite');
      const c1 = (await scenario(always.create, 'mut1')).out;
      ok(!c1.cleanUntouched && verdictOf(c1.stripsExactly), 'NEGATIVE CONTROL: a copy that rewrites even when nothing was stripped is caught by the byte-identical leg (and only by it)');
      const noArchive = M.load('src/server/migrations.js', editAnchor(src, ret, "    return { settings: 'rewritten', stripped: {} };\n", "src/server/migrations.js"), 'no-archive');
      const c2 = (await scenario(noArchive.create, 'mut2')).out;
      ok(!c2.archived && verdictOf(c2.stripsExactly), 'NEGATIVE CONTROL: a copy that strips without archiving is caught by the archive leg');
      // 主开发's pin (lane engine-spi-egress L3 interim, 2026-11-03): THIS migration strips ITS OWN seven keys, ever — re-run where
      // its ledger was lost, it must not take the two keys a LATER retirement appended (browser.cloak.*), which
      // 2026-11-cloak-to-plugin still has to READ and carry. The control: the pre-correction call (the whole retired list)
      const ownSeven = (createFn, tag) => {
        const r0 = mkRoot(tag);
        const P1 = 'browser.cloak.executablePath', P2 = 'browser.cloak.egressAllowlist';
        fs.writeFileSync(settingsOf(r0), JSON.stringify({ 'agents.vibespaceChannel': true, [P1]: '/opt/x/chrome', [P2]: 'a.example', 'chat.compactMode': true }), { mode: 0o600 });
        runOnly(createFn({ rootDir: r0, homeDir: scratchHomeDir, serverNotice: () => { } }), r0);
        const after = JSON.parse(fs.readFileSync(settingsOf(r0), 'utf8'));
        return { after, kept: after[P1] === '/opt/x/chrome' && after[P2] === 'a.example', own: !('agents.vibespaceChannel' in after) && after['chat.compactMode'] === true };
      };
      const o7 = ownSeven(create, 'own-seven');
      ok(gateOf(o7.own) && gateOf(o7.kept) && gateOf(RETIRED_SETTING_KEYS.includes('browser.cloak.executablePath')) && !require('../src/retired-settings.js').RETIRED_2026_10.includes('browser.cloak.executablePath'),
        '2026-10-settings-rows-retired strips ITS OWN seven keys only: re-run where its ledger was lost, it keeps the two later-retired browser.cloak.* values for 2026-11-cloak-to-plugin to carry', o7.after);
      const cut7 = 'stripRetiredSettings(doc, RETIRED_2026_10)';
      ok(src.split(cut7).length === 2, 'CONTROL scope: the own-seven call is present once');
      const wholeList = M.load('src/server/migrations.js', editAnchor(src, cut7, 'stripRetiredSettings(doc)', "src/server/migrations.js"), 'whole-list');
      const c7 = ownSeven(wholeList.create, 'own-seven-mut');
      ok(gateOf(c7.own) && !c7.kept, 'NEGATIVE CONTROL: the pre-correction call (the whole retired list) strips the browser.cloak.* values a lost ledger re-runs over — the leg above would be red', c7.after);
    }
    // settings-prune verify r1: the strip must SURVIVE the running server. Boot reads settings.json into the persistence
    // cache BEFORE the migrations run, so GET kept serving the stripped keys and the first save (the client POSTs its whole
    // `_values`) wrote all seven back for good; a tab loaded before the update (refetch never deletes a key) did the same.
    // Reproduced on a real boot (/var/tmp/vibespace-lanes/settings-prune/r1-repro/boot-cache.mjs): 7 back, 0 after the fix.
    {
      const sv = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
      ok(verdictOf(/\.runLocalMigrations\(\)\)?; persistenceRouter\.reloadSettings\?\.\(\)/.test(sv)), 'server.js drops the settings cache right after the boot migrations ran (lane hub-loop-stalls: the run is the boot trace\'s «migrations» step)');
      const express = require('express');
      const survive = async (P, tag) => {
        const r = mkRoot('cache-' + tag);
        fs.writeFileSync(settingsOf(r), JSON.stringify({ 'chat.compactMode': true, ...retiredVals }, null, 2));
        P.setup({ dataDir: path.join(r, 'data'), wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null });
        const early = Object.keys(P.router.readSettings()).length;   // boot: a setting is read before the migrations run
        runOnly(create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { } }), r);
        P.router.reloadSettings?.();                                   // what server.js does next
        const app = express(); app.use(express.json()); app.use(P.router);
        const srv = await new Promise((res) => { const x = app.listen(0, '127.0.0.1', () => res(x)); });
        const base = `http://127.0.0.1:${srv.address().port}/api/settings`;
        const backOnDisk = () => Object.keys(JSON.parse(fs.readFileSync(settingsOf(r), 'utf8'))).filter((k) => k in retiredVals).length;
        const served = await (await fetch(base)).json();
        const post = (body) => fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        await post({ ...served, 'chat.fontSize': 15 });                // a fresh tab: _values = what GET served
        const fresh = backOnDisk();
        await post({ 'chat.compactMode': true, ...retiredVals, 'chat.fontSize': 16 });   // a tab loaded before the update
        const stale = backOnDisk();
        await new Promise((res) => srv.close(res));
        return { early, served: Object.keys(served).filter((k) => k in retiredVals).length, fresh, stale, kept: JSON.parse(fs.readFileSync(settingsOf(r), 'utf8'))['chat.fontSize'] === 16 };
      };
      const PSRC = fs.readFileSync(path.join(REPO_ROOT, 'src/routes/persistence.js'), 'utf8');
      const v = await survive(require('../src/routes/persistence.js'), 'real');
      ok(v.early === 8 && v.served === 0 && v.fresh === 0 && v.stale === 0 && verdictOf(v.kept), 'r1: after the boot migration GET serves no retired key, and neither a fresh tab\'s save nor a stale tab\'s whole-object save writes one back (the live value lands)', v);
      const M2 = mutantCopies('migrations-retired-cache', REPO_ROOT);
      const guardLine = '    if (back.length) { data = { ...data }; for (const k of back) delete data[k]; }\n';
      const reloadLine = "    _settingsCache = v; _settingsRead = true; try { settingsHold.adoptRead(v); } catch { /* held since: its own ladder reads it */ }   // (the file is THERE now: a start read «missing» no longer makes the next write an exclusive create that meets it)\n";   // (B-225b: the re-read replaces the copy only with settings it READ — and the hold adopts it: the file is there now)
      ok(PSRC.split(guardLine).length === 2 && PSRC.split(reloadLine).length === 2, 'CONTROL scope: the writer guard and the cache drop are present once each');
      const noGuard = await survive(M2.load('src/routes/persistence.js', editAnchor(PSRC, guardLine, '', "src/routes/persistence.js"), 'no-guard'), 'mut-guard');
      ok(noGuard.stale === 7 && noGuard.fresh === 0, 'NEGATIVE CONTROL: without the writer guard a stale tab writes all seven retired keys back', noGuard);
      const noReload = await survive(M2.load('src/routes/persistence.js', editAnchor(PSRC, reloadLine, '', "src/routes/persistence.js"), 'no-reload'), 'mut-reload');
      ok(noReload.served === 7 && noReload.fresh === 7, 'NEGATIVE CONTROL: without the cache drop GET still serves the seven stripped keys and the first save writes them back (the guard trusts the stale cache as "the file still holds it")', noReload);
    }
  }
  // ── 2026-10-archive-codex-fork-replays (2.369.203): a forked codex rollout's
  // replay of its ancestors' requests was counted under the fork's thread. Only
  // a LOCAL row of a fork's thread, inside the 2 s replay window, whose ORIGINAL
  // (earlier, another thread, same total + tokens) is still in the ledger goes —
  // archived with a reason, every copy of its rid; idempotent.
  {
    const ID = '2026-10-archive-codex-fork-replays';
    const { purgeCodexForkReplays } = require('../src/codex-fork-ledger-purge.js');
    const root = path.join(tmp, 'cxfork'), hist = path.join(root, 'data', 'usage-history');
    const fhome = path.join(tmp, 'cxfork-home'), sess = path.join(fhome, '.codex', 'sessions', '2026', '08', '24');
    fs.mkdirSync(hist, { recursive: true }); fs.mkdirSync(sess, { recursive: true });
    const P = '01a035c8-ae04-75a1-b116-5c1859cdbcd5', F = '01a0371e-4f99-7102-bae2-125bb8f992b1', G = '01a0371e-4f99-7102-bae2-000000000003', N = '01a0371e-4f99-7102-bae2-000000000004';
    const T0 = Date.parse('2026-08-24T22:00:00Z'), TF = Date.parse('2026-08-25T04:12:08.473Z'), TG = Date.parse('2026-08-25T05:00:00.000Z');
    const meta = (id, forkOf, ts) => fs.writeFileSync(path.join(sess, `rollout-2026-08-24T21-12-08-${id}.jsonl`), JSON.stringify({ timestamp: new Date(ts).toISOString(), type: 'session_meta', payload: { id, ...(forkOf ? { forked_from_id: forkOf } : {}), timestamp: new Date(ts).toISOString(), base_instructions: 'x'.repeat(300000) } }) + '\n');
    meta(P, null, T0 - 1000); meta(F, P, TF); meta(G, F, TG); meta(N, null, TF);
    const row = (sid, total, ts, tok, extra = {}) => JSON.stringify({ rid: `cx:${sid}:${total}`, be: 'codex', ts, sid, model: 'gpt-5.6-sol', i: tok[0], cr: tok[1], o: tok[2], cw5: 0, cw1: 0, ...extra });
    const lines = [
      row(P, 69585610, T0, [1203, 230784, 94]),                       // the original — KEEP
      row(P, 69900000, T0 + 9000, [500, 1000, 10]),                   // KEEP
      row(F, 69585610, TF + 25, [1203, 230784, 94], { model: null }), // the fork's replay — ARCHIVE
      row(F, 69585610, TF + 25, [1203, 230784, 94], { model: null }), // …a crash-duplicate line of it — ARCHIVE too
      row(F, 69900000, TF + 27, [999, 1000, 10]),                     // same total, DIFFERENT tokens — a real request, KEEP
      row(F, 70100000, TF + 14000, [3000, 0, 70]),                    // the fork's own request — KEEP
      row(G, 69585610, TG + 10, [1203, 230784, 94]),                  // depth-2 replay — ARCHIVE
      row(N, 69585610, TF + 40, [1203, 230784, 94]),                  // a NON-fork thread's identical request — KEEP
      row(F, 69585610, TF + 3000, [1203, 230784, 94], { rid: `cx:${F}:69585610-late` }), // not a cx:<thread>:<total> rid — KEEP
      row(G, 69900000, TG + 5000, [500, 1000, 10]),                   // twin, but outside the 2 s window — KEEP
      JSON.stringify({ rid: 'req_claude', be: 'claude', ts: T0, sid: 's', model: 'claude-opus-5-5', i: 1, cr: 0, o: 1, cw5: 0, cw1: 0 }),
      'not json',
    ];
    lines.splice(9, 0, row(P, 69585610, TF + 30, [1203, 230784, 94], { sid: P, host: 'h1', rid: `cx:${'01a0371e-4f99-7102-bae2-000000000009'}:69585610` })); // a HOST row: its rollout is not here — KEEP
    fs.writeFileSync(path.join(hist, 'events-2026-08.ndjson'), lines.join('\n') + '\n');
    const prevCH = process.env.CODEX_HOME; delete process.env.CODEX_HOME;
    try {
      const mm = create({ rootDir: root, homeDir: fhome, serverNotice: () => { } });
      ok(verdictOf(mm.MIGRATIONS.some((x) => x.id === ID)), 'registered as a ledger-keyed one-shot');
      const res = runMigrations({ ledgerPath: path.join(root, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } }).find((x) => x.id === ID);
      ok(gateOf(res) && res.status === 'ran', 'it ran', res);
    } finally { if (prevCH !== undefined) process.env.CODEX_HOME = prevCH; }
    const left = fs.readFileSync(path.join(hist, 'events-2026-08.ndjson'), 'utf8').split('\n').filter(Boolean);
    const gone = lines.filter((l) => !left.includes(l));
    ok(left.length === lines.length - 3 && gone.length === 3 && verdictOf(gone.every((l) => /"rid":"cx:01a0371e-4f99-7102-bae2-(125bb8f992b1|000000000003):69585610"/.test(l))),
      `exactly the fork's replay (both copies) and the depth-2 replay left the shard; the original, the real same-total request, the fork's own request, the non-fork twin, the out-of-window twin, the host row, the claude row and the unparseable line stay (${left.length}/${lines.length})`, gone);
    const arch = fs.readdirSync(path.join(root, 'data', 'archive')).filter((f) => /^codex-fork-replays-\d{4}-\d{2}-\d{2}\.ndjson$/.test(f));
    const al = arch.length ? fs.readFileSync(path.join(root, 'data', 'archive', arch[0]), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    ok(al.length === 3 && verdictOf(al.every((a) => a.migration === ID && /fork replay/.test(a.reason) && a.entry && a.file === 'events-2026-08.ndjson')), 'each archived line carries the migration, a reason and the row itself', al.map((a) => a.reason));
    const again = purgeCodexForkReplays({ dataDir: path.join(root, 'data'), codexSessionsDir: path.join(fhome, '.codex', 'sessions'), id: 'again' });
    ok(again.archived === 0 && again.keptNotFork >= 1 && again.keptOutsideWindow === 1 && again.keptHost === 1, 'idempotent: a second run archives nothing (and names what it kept)', again);
  }
  // …a CRASH between a shard's archive append and its rename (verify r1): the
  // runner records nothing, the next boot reruns — the rows leave the shard,
  // and the archive holds each exactly ONCE. A ledger with no codex row is
  // byte-identical and gets no archive. CONTROL: the rerun without the
  // already-archived check writes the shard's rows a second time.
  {
    const ID = '2026-10-archive-codex-fork-replays';
    const PURGE = require.resolve('../src/codex-fork-ledger-purge.js');
    const { purgeCodexForkReplays } = require(PURGE);
    const root = path.join(tmp, 'cxcrash'), hist = path.join(root, 'data', 'usage-history');
    const fhome = path.join(tmp, 'cxcrash-home'), sess = path.join(fhome, '.codex', 'sessions', '2026', '08', '24');
    fs.mkdirSync(hist, { recursive: true }); fs.mkdirSync(sess, { recursive: true });
    const P = '01a035c8-ae04-75a1-b116-5c1859cd0001', F = '01a0371e-4f99-7102-bae2-125bb8f90002';
    const T0 = Date.parse('2026-08-24T22:00:00Z'), TF = Date.parse('2026-08-25T04:12:08.473Z');
    const meta = (id, forkOf, ts) => fs.writeFileSync(path.join(sess, `rollout-2026-08-24T21-12-08-${id}.jsonl`), JSON.stringify({ timestamp: new Date(ts).toISOString(), type: 'session_meta', payload: { id, ...(forkOf ? { forked_from_id: forkOf } : {}), timestamp: new Date(ts).toISOString() } }) + '\n');
    meta(P, null, T0 - 1000); meta(F, P, TF);
    const row = (sid, total, ts, tok) => JSON.stringify({ rid: `cx:${sid}:${total}`, be: 'codex', ts, sid, model: 'gpt-5.6-sol', i: tok[0], cr: tok[1], o: tok[2], cw5: 0, cw1: 0 });
    // the originals in July's shard, the fork's replays in August's (two shards ⇒ the crash lands on the SECOND)
    const jul = [row(P, 100, T0 - 86400e3 * 30, [10, 20, 3]), row(P, 200, T0 - 86400e3 * 30 + 5, [11, 21, 4])];
    const aug = [row(F, 100, TF + 20, [10, 20, 3]), row(F, 200, TF + 21, [11, 21, 4]), row(F, 300, TF + 9000, [50, 0, 5])];
    fs.writeFileSync(path.join(hist, 'events-2026-07.ndjson'), jul.join('\n') + '\n');
    fs.writeFileSync(path.join(hist, 'events-2026-08.ndjson'), aug.join('\n') + '\n');
    const go = (mod) => mod.purgeCodexForkReplays({ dataDir: path.join(root, 'data'), codexSessionsDir: path.join(fhome, '.codex', 'sessions'), id: ID, now: Date.parse('2026-10-03T05:00:00Z') });
    const realRename = fs.renameSync;
    fs.renameSync = (a, b) => { if (String(b).endsWith('events-2026-08.ndjson')) throw new Error('simulated crash before the shard rename'); return realRename(a, b); };
    let crashed = null;
    try { go({ purgeCodexForkReplays }); } catch (e) { crashed = e.message; } finally { fs.renameSync = realRename; }
    const archFile = path.join(root, 'data', 'archive', 'codex-fork-replays-2026-10-03.ndjson');
    const archLines = () => fs.readFileSync(archFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    ok(gateOf(crashed) && archLines().length === 2 && fs.readFileSync(path.join(hist, 'events-2026-08.ndjson'), 'utf8').split('\n').filter(Boolean).length === 3, 'the crash: the 2 replay rows are archived, the shard still holds them', crashed);
    const re = go({ purgeCodexForkReplays });
    const al = archLines();
    const left = fs.readFileSync(path.join(hist, 'events-2026-08.ndjson'), 'utf8').split('\n').filter(Boolean);
    ok(re.archived === 2 && re.alreadyArchived === 2 && al.length === 2 && new Set(al.map((a) => a.entry.rid)).size === 2 && left.length === 1 && JSON.parse(left[0]).rid === `cx:${F}:300`,
      `the rerun finishes the shard and archives NOTHING twice (${al.length} archive lines, ${left.length} row left)`, re);
    ok(fs.readFileSync(path.join(hist, 'events-2026-07.ndjson'), 'utf8') === jul.join('\n') + '\n', "the originals' shard is untouched");
    // CONTROL: a copy without the already-archived check, same crash, same rerun
    const ctlRoot = path.join(tmp, 'cxcrash-ctl'); fs.mkdirSync(path.join(ctlRoot, 'data', 'usage-history'), { recursive: true });
    fs.writeFileSync(path.join(ctlRoot, 'data', 'usage-history', 'events-2026-07.ndjson'), jul.join('\n') + '\n');
    fs.writeFileSync(path.join(ctlRoot, 'data', 'usage-history', 'events-2026-08.ndjson'), aug.join('\n') + '\n');
    const psrc = fs.readFileSync(PURGE, 'utf8').replace(/require\('\.\/([\w.-]+)'\)/g, (_, f) => `require(${JSON.stringify(path.join(path.dirname(PURGE), f))})`);   // its own relative requires (MG1: ./migration-reads.js) resolve from the copy's folder
    const cut = "const fresh = out.filter((line) => !archived.has(name + '\\n' + JSON.parse(line).rid));";
    const ctlFile = path.join(tmp, 'purge-no-resume.js');
    fs.writeFileSync(ctlFile, psrc.replace(cut, 'const fresh = out;'));
    const ctlMod = require(ctlFile);
    const goC = () => ctlMod.purgeCodexForkReplays({ dataDir: path.join(ctlRoot, 'data'), codexSessionsDir: path.join(fhome, '.codex', 'sessions'), id: ID, now: Date.parse('2026-10-03T05:00:00Z') });
    fs.renameSync = (a, b) => { if (String(b).endsWith('events-2026-08.ndjson')) throw new Error('simulated crash'); return realRename(a, b); };
    try { goC(); } catch { } finally { fs.renameSync = realRename; }
    goC();
    const ctlArch = fs.readFileSync(path.join(ctlRoot, 'data', 'archive', 'codex-fork-replays-2026-10-03.ndjson'), 'utf8').split('\n').filter(Boolean);
    ok(gateOf(psrc.includes(cut)) && ctlArch.length === 4, `CONTROL: without the check the rerun archives the 2 rows a second time (${ctlArch.length} archive lines)`);
    // a ledger with no codex row: byte-identical, no archive
    const nroot = path.join(tmp, 'cxnone'); fs.mkdirSync(path.join(nroot, 'data', 'usage-history'), { recursive: true });
    const claudeOnly = JSON.stringify({ rid: 'req_1', be: 'claude', ts: T0, sid: 's', model: 'claude-opus-5-5', i: 1, cr: 0, o: 1, cw5: 0, cw1: 0 }) + '\r\n\n' + 'not json\n';
    fs.writeFileSync(path.join(nroot, 'data', 'usage-history', 'events-2026-08.ndjson'), claudeOnly);
    const nr = purgeCodexForkReplays({ dataDir: path.join(nroot, 'data'), codexSessionsDir: path.join(fhome, '.codex', 'sessions'), id: ID });
    ok(nr.archived === 0 && fs.readFileSync(path.join(nroot, 'data', 'usage-history', 'events-2026-08.ndjson'), 'utf8') === claudeOnly && !fs.existsSync(path.join(nroot, 'data', 'archive')), 'a ledger without codex rows: byte-identical (even a CRLF, a blank and a torn line), no archive dir', nr);
  }
  // ── 2026-10-llm-rename (lane llm-plugin-rename): the Decision API plugin → the LLM plugin — settings.json keys,
  // plugins.json's record (THROUGH the live PluginManager), integrations.json's row (THROUGH the live store) + the card's
  // retired `model` → plugin.llm.judgeModel; the decision-* data files untouched; idempotent; new wins on a half move ──
  {
    console.log('2026-10-llm-rename');
    const ID = '2026-10-llm-rename', OLD = 'decision-' + 'api';   // the pre-rename id, as the stores on disk spell it
    const { PluginManager } = require('../src/plugins.js');
    const S = require('../src/server/integration-store.js');
    const KEY = ['sk-or-v1-', 'a'.repeat(40)].join(''), KEY2 = ['sk-or-v1-', 'b'.repeat(40)].join('');
    const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
    // the settings store the server hands the plugin manager: ONE writer over data/settings.json (null deletes)
    const fileSettings = (dataDir) => {
      const f = path.join(dataDir, 'settings.json');
      return { read: () => { try { return rd(f); } catch { return {}; } }, patch: (p) => { const m = { ...(fs.existsSync(f) ? rd(f) : {}), ...p }; for (const [k, v] of Object.entries(m)) if (v === null) delete m[k]; fs.writeFileSync(f, JSON.stringify(m, null, 2)); } };
    };
    /** an instance on disk as the old release left it: the old row's record (an encrypted key through a REAL store, then
     *  re-keyed under the old id the way that release wrote it), its plugins.json record, its settings keys */
    const oldInstance = (tag, { settings = {}, plugins = {}, row = null, extraRows = {} } = {}) => {
      const root = path.join(tmp, 'llm-' + tag), dataDir = path.join(root, 'data'); fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'settings.json'), JSON.stringify(settings, null, 2));
      fs.writeFileSync(path.join(dataDir, 'plugins.json'), JSON.stringify({ plugins }, null, 2));
      if (row) {
        const st0 = S.create({ dataDir, env: {}, log: { warn() {}, log() {}, error() {} } });
        st0.setIntegration('llm', { provider: row.provider, apiKey: row.apiKey });
        const doc = rd(path.join(dataDir, 'integrations.json'));
        const rec = doc.integrations.llm; delete doc.integrations.llm;
        if (row.model !== undefined) rec.values.model = row.model;
        Object.assign(rec, { clusterKey: row.clusterKey || null, testedAt: 1700000000000, lastOk: true, lastError: null });
        doc.integrations[row.id || OLD] = rec;
        for (const [id, r] of Object.entries(extraRows)) { st0.setIntegration('llm', { provider: r.provider, apiKey: r.apiKey }); const d2 = rd(path.join(dataDir, 'integrations.json')); doc.integrations[id] = d2.integrations.llm; }
        fs.writeFileSync(path.join(dataDir, 'integrations.json'), JSON.stringify(doc, null, 2));
      }
      for (const n of ['decision-memo.json', 'decision-usage.json', 'decision-journal.jsonl']) fs.writeFileSync(path.join(dataDir, n), `{"kept":"${n}"}\n`);
      const live = () => ({ pm: new PluginManager({ dataDir, settings: fileSettings(dataDir) }), st: S.create({ dataDir, env: {}, log: { warn() {}, log() {}, error() {} } }) });
      return { root, dataDir, live };
    };
    const runOne = (inst, handles) => create({ rootDir: inst.root, homeDir: scratchHomeDir, serverNotice: () => { }, ...handles }).runLocalMigrations().find((r) => r.id === ID);

    // (1) the whole move, one instance: every store before → after
    const a = oldInstance('full', {
      settings: { [`plugin.${OLD}.attention`]: true, [`plugin.${OLD}.dailyBudgetUsd`]: 2.5, [`plugin.${OLD}.inbox`]: true, 'plugin.llm.inbox': false, 'decision.threshold': 0.8, 'decision.attentionBlock': 'Invoices matter.', 'chat.compactMode': true },
      plugins: { [OLD]: { enabled: true }, tailscale: { enabled: false, mode: 'auto' } },
      row: { provider: 'openrouter', apiKey: KEY, model: 'openai/gpt-6-luna-decisions', clusterKey: null },
    });
    const before = { s: rd(path.join(a.dataDir, 'settings.json')), p: rd(path.join(a.dataDir, 'plugins.json')), i: rd(path.join(a.dataDir, 'integrations.json')) };
    const h = a.live();
    const ra = runOne(a, { plugins: h.pm, integrations: h.st });
    const s1 = rd(path.join(a.dataDir, 'settings.json')), p1 = rd(path.join(a.dataDir, 'plugins.json')), i1 = rd(path.join(a.dataDir, 'integrations.json'));
    ok(gateOf(ra) && ra.status === 'ran', 'the migration ran (recorded once)', ra);
    ok(!Object.keys(s1).some((k) => k.startsWith(`plugin.${OLD}.`)) && s1['plugin.llm.attention'] === true && s1['plugin.llm.dailyBudgetUsd'] === 2.5 && s1['plugin.llm.inbox'] === false,
      'settings: plugin.<old>.* → plugin.llm.* (attention, the budget); the NEW key that already held a value WINS (inbox stays false); no old key left', s1);
    ok(s1['decision.threshold'] === 0.8 && s1['decision.attentionBlock'] === 'Invoices matter.' && s1['chat.compactMode'] === true, 'settings: the legacy decision.* spellings and every other key are untouched');
    ok(s1['plugin.llm.judgeModel'] === 'openai/gpt-6-luna-decisions', `settings: the card's model → plugin.llm.judgeModel (${s1['plugin.llm.judgeModel']})`);
    ok(!p1.plugins[OLD] && gateOf(p1.plugins.llm) && p1.plugins.llm.enabled === true && JSON.stringify(p1.plugins.tailscale) === JSON.stringify(before.p.plugins.tailscale) && h.pm.list().find((x) => x.id === 'llm').enabled === true,
      'plugins.json: the record moved whole (enabled kept) THROUGH the live manager — its list says the LLM plugin is on; tailscale untouched', p1);
    const oldRec = before.i.integrations[OLD], newRec = i1.integrations.llm;
    ok(!i1.integrations[OLD] && gateOf(newRec) && newRec.values.apiKey === oldRec.values.apiKey && newRec.values.provider === 'openrouter' && !('model' in newRec.values) && newRec.testedAt === oldRec.testedAt && newRec.lastOk === true && newRec.clusterKey === null,
      'integrations.json: the row moved (the ciphertext byte for byte, the provider, the Test state, the own|cluster choice); the retired model left it', i1);
    ok(h.st.resolveIntegration('llm').source === 'user' && h.st.resolveIntegration('llm').values.apiKey === KEY, 'the live store answers the moved key (it decrypts under the same key file)');
    ok(verdictOf(['decision-memo.json', 'decision-usage.json', 'decision-journal.jsonl'].every((n) => fs.readFileSync(path.join(a.dataDir, n), 'utf8') === `{"kept":"${n}"}\n`)), 'data/decision-memo.json / decision-usage.json / decision-journal.jsonl keep their names and bytes');
    console.log(`    report: ${JSON.stringify(ra.report)}`);
    // (2) idempotent: the ledger says already; the move itself run again changes nothing
    const again = runOne(a, { plugins: h.pm, integrations: h.st });
    const mig = create({ rootDir: a.root, homeDir: scratchHomeDir, plugins: h.pm, integrations: h.st }).MIGRATIONS.find((m) => m.id === ID);
    const r2 = mig.run();
    ok(again.status === 'already' && r2.plugins === 'none' && !r2.integrations.moved && !r2.integrations.dropped && !r2.settings.moved.length && !r2.settings.seeded.length
      && JSON.stringify(rd(path.join(a.dataDir, 'settings.json'))) === JSON.stringify(s1) && JSON.stringify(rd(path.join(a.dataDir, 'plugins.json'))) === JSON.stringify(p1) && JSON.stringify(rd(path.join(a.dataDir, 'integrations.json'))) === JSON.stringify(i1),
      'running twice is a no-op (the ledger, and the move itself: every store byte-identical)', r2);
    // (3) a HALF-migrated store: both ids present ⇒ the new one wins, the old one is removed — never merged
    const b = oldInstance('half', {
      settings: { [`plugin.${OLD}.rules`]: true, 'plugin.llm.rules': false, 'plugin.llm.judgeModel': 'mine/model' },
      plugins: { [OLD]: { enabled: false, stale: 1 }, llm: { enabled: true } },
      row: { provider: 'openai', apiKey: KEY2, model: 'gpt-6-luna-mini' }, extraRows: { llm: { provider: 'openrouter', apiKey: KEY } },
    });
    const hb = b.live();
    const rb = runOne(b, { plugins: hb.pm, integrations: hb.st });
    const sb = rd(path.join(b.dataDir, 'settings.json')), pb = rd(path.join(b.dataDir, 'plugins.json')), ib = rd(path.join(b.dataDir, 'integrations.json'));
    ok(rb.status === 'ran' && rb.report.plugins === 'dropped' && rb.report.integrations.dropped === true, 'half-migrated: reported as dropped (the old record), not moved', rb.report);
    ok(JSON.stringify(pb.plugins.llm) === '{"enabled":true}' && !pb.plugins[OLD] && sb['plugin.llm.rules'] === false && !(`plugin.${OLD}.rules` in sb), 'half-migrated: plugins.json and settings keep the NEW values whole (no `stale` field merged in), the old ones are gone', { pb, sb });
    ok(!ib.integrations[OLD] && hb.st.resolveIntegration('llm').values.apiKey === KEY && hb.st.resolveIntegration('llm').values.provider === 'openrouter', 'half-migrated: the integrations row under the new id wins (its key, its provider); the old one is removed');
    ok(sb['plugin.llm.judgeModel'] === 'mine/model', 'a judgeModel the person already set is never overwritten by the card\'s old model');
    // (4) an instance that SKIPPED the config → settings move (it upgrades straight past it): the old record still holds
    // `config`; the shipped move runs first (the table now has the new id: nothing under it), the rename moves the record
    // and runs the config → settings move again
    const c = oldInstance('jump', { plugins: { [OLD]: { enabled: true, config: { attention: true, dailyBudgetCents: 250, threshold: 0.75 } } } });
    const hc = c.live();
    const rc = create({ rootDir: c.root, homeDir: scratchHomeDir, serverNotice: () => { }, plugins: hc.pm, integrations: hc.st }).runLocalMigrations();
    const sc = rd(path.join(c.dataDir, 'settings.json')), pc = rd(path.join(c.dataDir, 'plugins.json'));
    ok(rc.find((r) => r.id === '2026-10-plugin-config-to-settings').status === 'ran' && rc.find((r) => r.id === ID).status === 'ran' && sc['plugin.llm.attention'] === true && sc['plugin.llm.dailyBudgetUsd'] === 2.5 && JSON.stringify(pc.plugins.llm) === '{"enabled":true}',
      'a jump past both: the old record\'s config lands in settings under the new id, plugins.json keeps only enabled', { sc, pc });
    // (5) no live store handed in while the disk holds something to move ⇒ FAILED by name, never recorded (retried next boot)
    const d = oldInstance('nohandle', { plugins: { [OLD]: { enabled: true } } });
    const rd5 = runOne(d, {});
    const led = rd(path.join(d.dataDir, 'migrations.json'));
    ok(rd5.status === 'failed' && gateOf(/no live PluginManager/.test(rd5.error)) && !led.applied[ID] && verdictOf(rd(path.join(d.dataDir, 'plugins.json')).plugins[OLD]), 'no manager + an old record on disk ⇒ FAILED by name, not recorded, nothing touched', rd5);
    const e = oldInstance('nostore', { row: { provider: 'openai', apiKey: KEY2 } });
    const re5 = runOne(e, { plugins: e.live().pm });
    ok(re5.status === 'failed' && verdictOf(/no live integration store/.test(re5.error)), 'no integration store + the old row on disk ⇒ FAILED by name', re5);
    const fresh = path.join(tmp, 'llm-fresh'); fs.mkdirSync(path.join(fresh, 'data'), { recursive: true });
    const rf = create({ rootDir: fresh, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(rf.status === 'ran' && rf.report.plugins === 'none' && rf.report.judgeModel === 'none', 'CONTROL: a fresh instance (nothing under the old id, no handles) is a dry run — a success', rf);
    // RED CONTROL: a plugin manager whose rename MERGED would carry the stale field over (the rule above is what keeps it out)
    const merged = oldInstance('merge-ctl', { plugins: { [OLD]: { enabled: false, stale: 1 }, llm: { enabled: true } } });
    const hm = merged.live();
    hm.pm.renamePlugin = function (from, to) { const P = this._state.plugins; P[to] = { ...P[from], ...P[to] }; delete P[from]; this._save({ loud: true }); return { settings: { moved: [], dropped: [], seeded: [] }, record: 'merged', config: null }; };
    runOne(merged, { plugins: hm.pm, integrations: hm.st });
    ok('stale' in rd(path.join(merged.dataDir, 'plugins.json')).plugins.llm, 'RED CONTROL: a merging rename carries the old record\'s stale field into the new one (the half-migrated leg would go red)');
  }
  // ── 2026-10-grants-unify (lane grants-unify, the owner 2026-10-23: 「权限系统要 unify 一下」) ──
  // Every pre-unify who-list → rows of THE grants store by the model's own mappers; each resource JUDGED (old reader ≡ new
  // reader for every principal the rows name) before it is written; a disagreement is NOT written, NAMED, and fails the
  // run (retried next boot) — everything that agreed is written; a row the store holds is kept; the asks carried.
  {
    console.log('2026-10-grants-unify');
    const ID = '2026-10-grants-unify';
    const GS = require('../src/server/grants-store.js');
    const GMx = require('../src/grant-model.js');
    const mk = (name) => { const r = path.join(tmp, name); fs.mkdirSync(path.join(r, 'data', 'channels'), { recursive: true }); return r; };
    const W = (r, rel, doc) => fs.writeFileSync(path.join(r, 'data', rel), JSON.stringify(doc), { mode: 0o600 });
    const BK1 = 'bk-0a0a0a01', CID1 = 'cid-one-0001';
    const fixture = (r, { mirrorBroken = false } = {}) => {
      W(r, 'hosts.json', { hosts: [
        { id: 'h-1', name: 'One', exit: { use: { mode: 'only', who: [{ kind: 'session', id: `claude:${CID1}` }, { kind: 'group', id: 'tg-ops' }] }, run: { mode: 'only', who: [{ kind: 'group', id: 'tg-ops' }], ask: true }, hub: { mode: 'nobody' } } },
        { id: 'h-2', name: 'Two', allowExit: true },
        { id: 'h-3', name: 'Three', exit: { use: { mode: 'nobody' }, run: { mode: 'nobody' } } },
        // verify F4: a spelled-out default hub the old reader could not read (both lists refused) — no grant carried, named
        { id: 'h-4', name: 'Four', exit: { use: { mode: 'everyone' }, run: { mode: 'everyone', ask: false }, hub: { mode: 'default' } } },
      ] });
      W(r, 'browser-profiles.json', { version: 1, leases: [], browsers: {}, pins: {}, profiles: [
        { id: 'bp-0000f001', label: 'all', dir: '/x/1', provider: 'chromium', owner: { kind: 'instance', id: null } },
        { id: 'bp-0000f002', label: 'kept', dir: '/x/2', provider: 'chromium', owner: { kind: 'only', who: [{ kind: 'session', id: BK1 }, { kind: 'task', id: 'tg-ops' }] } },
        { id: 'bp-0000f003', label: 'eph', dir: '/x/3', provider: 'chromium', ephemeral: true, owner: { kind: 'conversation', id: BK1 } },
        { id: 'bp-0000f004', label: 'legacy', dir: '/x/4', provider: 'chromium', legacy: true },
      ] });
      W(r, 'automation-keys.json', { v: 1, keys: [{ id: 'ak-0000000000a1', name: 'k', scopes: ['conversations.list'], digest: 'd', at: 1 }], opened: [], grants: [
        { id: 'ag-000000000001', keyId: 'ak-0000000000a1', subject: `session:${CID1}`, mode: 'always', at: 1, reach: 'instance' },
        { id: 'ag-000000000002', keyId: 'ak-0000000000a1', subject: 'group:tg-ops', mode: 'always', at: 1, reach: { taskGroups: ['tg-ops'] } },
      ] });
      W(r, 'window-reach.json', { v: 1, savedAt: 1, windows: { 'da-1': { windowId: 'da-1', mode: 'reach', rows: [{ principal: { kind: 'session', id: `claude:${CID1}` }, grantedAt: 1, by: 'self-open' }, { principal: { kind: 'group', id: 'tg-ops' }, grantedAt: 2, by: 'user' }] } } });
      W(r, 'task-groups.json', { version: 2, tasks: { 'tg-ops': { id: 'tg-ops', title: 'Ops', externalVisibility: 'messageable' }, 'tg-quiet': { id: 'tg-quiet', title: 'Quiet' } } });
      W(r, path.join('channels', 'index.json'), { v: 1, updatedAt: 0,
        conversations: { 'lark-1/c1': { key: 'lark-1/c1', id: 'c1', adapterId: 'lark-1', access: [{ principal: { kind: 'agent', id: CID1 }, authority: 'send', createdAt: 3 }], watchers: [{ principal: { kind: 'agent', id: CID1 }, notify: 'wake', mode: 'all' }],
          reachEntries: [{ principal: { kind: 'agent', id: CID1 }, scope: { kind: 'conversation', id: 'lark-1/c1' }, level: 'visible', origin: 'access', at: 3 }, { principal: { kind: 'group', id: 'tg-ops' }, scope: { kind: 'conversation', id: 'lark-1/c1' }, level: 'requestable', origin: 'user', at: 4 }, { principal: { kind: 'agent', id: 'cid-asker-1' }, scope: { kind: 'conversation', id: 'lark-1/c1' }, level: 'visible', origin: 'request', at: 5 }] } },
        accountAssignments: { 'lark-1': { adapterId: 'lark-1', scope: { kind: 'account', id: 'lark-1' }, access: [{ principal: { kind: 'group', id: 'tg-ops' }, authority: 'draft' }], watchers: [{ principal: { kind: 'group', id: 'tg-ops' }, notify: 'digest', mode: 'all' }] } },
        patternAssignments: {},
        accountGrants: [{ principal: { kind: 'group', id: 'tg-ops' }, scope: { kind: 'adapter', id: 'lark-1' }, level: 'visible', origin: 'access', at: 1 }, ...(mirrorBroken ? [{ principal: { kind: 'agent', id: 'cid-stray-1' }, scope: { kind: 'adapter', id: 'lark-1' }, level: 'visible', origin: 'access', at: 2 }] : [])],
        apiGrants: [{ principal: { kind: 'group', id: 'tg-ops' }, scope: { kind: 'adapter', id: 'lark-1' }, level: 'hidden', origin: 'api', api: 'write-auto', at: 1 }],
      });
    };
    const runIt = (r, opts = {}) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { }, ...opts }).MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } }).find((x) => x.id === ID);
    // (a) every source carried over
    const rA = mk('gu-all');
    fixture(rA);
    const before = { hosts: fs.readFileSync(path.join(rA, 'data', 'hosts.json'), 'utf-8') };
    const res = runIt(rA);
    const st = GS.forDir(path.join(rA, 'data'));
    const rowOf = (door, res2) => st.rowsFor(door, res2)[0] || null;
    const admits = (door, res2, facts) => GMx.admits(st.rowsFor(door, res2), facts).ok;
    ok(gateOf(res) && res.status === 'ran' && gateOf(res.report) && res.report.refused === 0 && res.report.seeded > 0, 'registered and run: every resource agreed, the rows are seeded', res && res.report);
    ok(gateOf(admits('exit', 'h-1:use', { conversationKey: CID1 })) && gateOf(admits('exit', 'h-1:use', { conversationKey: 'x9', groupIds: ['tg-ops'] })) && !admits('exit', 'h-1:use', { conversationKey: 'x9' }) && gateOf(admits('exit', 'h-2:use', { conversationKey: 'x9' })) && gateOf(admits('exit', 'h-2:run', { conversationKey: 'x9' })) && !rowOf('exit', 'h-3:use'), 'exit: the listed conversation (by its id) and the Task Group admit, an outsider does not; a pre-list allowExit is everyone / everyone; nobody ⇒ no row');
    ok(!rowOf('exit', 'h-4:use') && !rowOf('exit', 'h-4:run') && res.report.counts.exit.unknown === 2 && gateOf((res.report.unread || []).includes('exit h-4:use')) && verdictOf((res.report.unread || []).includes('exit h-4:run')), 'exit (verify F4): a stored hub the OLD reader could not read (`{mode:\'default\'}` spelled out — it refused both lists) carries NO grant, and the run NAMES it (`unread`) — never everyone', res.report);
    const hostsAfter = JSON.parse(fs.readFileSync(path.join(rA, 'data', 'hosts.json'), 'utf-8')).hosts;
    ok(hostsAfter.find((h) => h.id === 'h-1').exit.ask === true && hostsAfter.find((h) => h.id === 'h-1').exit.run.mode === 'only' && hostsAfter.find((h) => h.id === 'h-2').allowExit === true, 'exit: «Ask me each time» is carried to the record\'s own `exit.ask`; the old fields stay on disk, unread', hostsAfter.map((h) => h.exit));
    ok(gateOf(admits('browser-profile', 'bp-0000f001', { conversationKey: 'anyone' })) && gateOf(admits('browser-profile', 'bp-0000f002', { conversationKeys: [BK1] })) && gateOf(admits('browser-profile', 'bp-0000f002', { conversationKey: 'x9', groupIds: ['tg-ops'] })) && !admits('browser-profile', 'bp-0000f002', { conversationKey: 'x9' }) && !rowOf('browser-profile', 'bp-0000f003') && verdictOf(admits('browser-profile', 'bp-0000f004', { conversationKey: 'x9' })), 'browser: instance / legacy ⇒ everyone; a list keeps its conversation (a key no binding names stands for itself) and its Task Group; an ephemeral record is no grant');
    // verify F6 — ONE spelling: the suites' fixture mapper (GM.rowsOfBrowserProfiles) writes exactly the rows the migration wrote
    const bpFix = JSON.parse(fs.readFileSync(path.join(rA, 'data', 'browser-profiles.json'), 'utf-8')).profiles;
    const bpMig = st.rowsOfDoor('browser-profile').map((x) => ({ resource: x.resource, to: x.to.map((e) => GMx.principalKey(e)) })).sort((x, y) => x.resource.localeCompare(y.resource));
    const bpMap = GMx.rowsOfBrowserProfiles(bpFix).rows.filter((x) => x.to.length).map((x) => ({ resource: x.resource, to: x.to.map((e) => GMx.principalKey(e)) })).sort((x, y) => x.resource.localeCompare(y.resource));
    ok(JSON.stringify(bpMig) === JSON.stringify(bpMap) && verdictOf(bpMig.some((x) => x.to.includes(`conversation:${BK1}`))), 'browser (verify F6): the fixture mapper and the migration spell a key no binding names the SAME way (its own conversation) — one spelling, the rows identical', { bpMig, bpMap });
    ok(gateOf(admits('automation-key-use', 'ag-000000000001', { conversationKey: CID1 })) && !admits('automation-key-use', 'ag-000000000001', { conversationKey: 'x9' }) && gateOf(admits('automation-key-reach', 'ag-000000000001', { conversationKey: 'x9' })) && gateOf(admits('automation-key-use', 'ag-000000000002', { conversationKey: 'x9', groupIds: ['tg-ops'] })) && gateOf(admits('automation-key-reach', 'ag-000000000002', { conversationKey: 'x9', groupIds: ['tg-ops'] })) && !admits('automation-key-reach', 'ag-000000000002', { conversationKey: 'x9' }), 'automation: a conversation subject / a Task Group subject, reach instance ⇒ everyone, reach {taskGroups} ⇒ those groups');
    ok(gateOf(admits('window', 'da-1', { conversationKey: CID1 })) && gateOf(admits('window', 'da-1', { conversationKey: 'x9', groupIds: ['tg-ops'] })) && rowOf('window', 'da-1').to.find((e) => e.kind === 'conversation').origin === 'self-open', 'window: a `<backend>:<cid>` key becomes its conversation id; the opener\'s origin rides the entry');
    ok(gateOf(admits('group-visibility', 'tg-ops', { conversationKey: 'x9', groupIds: ['tg-ops'] })) && rowOf('group-visibility', 'tg-ops').to[0].level === 'messageable' && !rowOf('group-visibility', 'tg-quiet'), 'group visibility: the level rides the entry; a group with none has no row');
    ok(rowOf('channel-reach', 'conversation:lark-1/c1').to[0].authority === 'send' && rowOf('channel-reach', 'conversation:lark-1/c1#user').to[0].level === 'requestable' && rowOf('channel-reach', 'conversation:lark-1/c1#request').to[0].key === 'cid-asker-1' && rowOf('channel-reach', 'account:lark-1').to[0].id === 'tg-ops' && rowOf('channel-watch', 'account:lark-1').to[0].id === 'tg-ops' && rowOf('channel-watch', 'conversation:lark-1/c1').to[0].key === CID1 && rowOf('channel-api', 'lark-1').to[0].tier === 'write-auto', 'channels: the grains\' access (authority), the owner\'s and the approved rows (level), who each notification wakes, the API tier');
    ok(runIt(rA).status === 'already', 'run-at-most-once (the ledger)');
    // (b) RED: the old reader admits what the rows cannot carry (an account grant no access row backs) ⇒ NOT written, named, FAILED
    const rB = mk('gu-red');
    fixture(rB, { mirrorBroken: true });
    const resB = runIt(rB);
    const stB = GS.forDir(path.join(rB, 'data'));
    const ledB = JSON.parse(fs.readFileSync(path.join(rB, 'data', 'migrations.json'), 'utf-8'));
    ok(gateOf(resB) && resB.status === 'failed' && gateOf(/channel-reach account:lark-1/.test(resB.error)) && gateOf(/cid-stray-1/.test(resB.error)) && !(ledB.applied && ledB.applied[ID]), 'RED FIXTURE: an account grant no access row backs ⇒ the run FAILS naming the row and who (the ledger is not stamped — retried next boot)', resB && resB.error);
    ok(!stB.rowsFor('channel-reach', 'account:lark-1').length && stB.rowsFor('exit', 'h-1:use').length === 1 && stB.rowsFor('channel-api', 'lark-1').length === 1, '…that resource is NOT written (nobody may use it — closed, never widened or guessed); every resource that agreed IS (the owner\'s grants never all go dark)');
    // (c) a row the store already holds is kept (a door wrote it since the upgrade) — and the next run passes
    stB.set('channel-reach', 'account:lark-1', { to: [{ kind: 'group', id: 'tg-ops', authority: 'draft' }], except: [] }, 'user');
    const resB2 = runIt(rB);
    ok(resB2.status === 'ran' && stB.rowsFor('channel-reach', 'account:lark-1')[0].to.length === 1 && resB2.report.counts['channel-reach'].kept >= 1, 'a resource the owner gave again is KEPT (never judged against the old field) — the retry then passes', resB2);
    // (d) an unreadable grants.json ⇒ failed by name, nothing written over it
    const rD = mk('gu-torn');
    fixture(rD);
    fs.writeFileSync(path.join(rD, 'data', 'grants.json'), '{"v":1,"rows":[{"door":"exit"', { mode: 0o600 });
    const resD = runIt(rD, { grants: GS.create({ dataDir: path.join(rD, 'data') }) });
    ok(resD.status === 'failed' && gateOf(/grants\.json cannot be read/.test(resD.error)) && verdictOf(fs.readFileSync(path.join(rD, 'data', 'grants.json'), 'utf-8').startsWith('{"v":1,"rows":[{"door":"exit"')), 'an unreadable grants.json ⇒ FAILED by name; the file is not written over', resD);
    // (e) verify F2 — THE ROLLBACK ROAD: data/grants.json deleted after the migration ran (the ledger stamped). Each boot is a
    // fresh store read from disk (as server.js builds it) through the real runLocalMigrations.
    const bootIn = (r, mod = { create }) => { const said = [], notices = []; const res = mod.create({ rootDir: r, homeDir: scratchHomeDir, grants: GS.create({ dataDir: path.join(r, 'data') }), note: (l) => said.push(l), serverNotice: (k) => notices.push(k) }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID); return { res, said, notices }; };
    const gfile = (r) => path.join(r, 'data', 'grants.json');
    const rowsOnDisk = (r) => { try { return JSON.stringify(JSON.parse(fs.readFileSync(gfile(r), 'utf-8')).rows.map((x) => ({ door: x.door, resource: x.resource, to: x.to, except: x.except }))); } catch (e) { return e.code === 'ENOENT' ? 'absent' : 'unreadable'; } };
    const rR = mk('gu-rollback');
    fixture(rR);
    const b1 = bootIn(rR), rows1 = rowsOnDisk(rR), n1 = JSON.parse(rows1).length;
    ok(b1.res.status === 'ran' && n1 > 10, `rollback: boot 1 runs the migration (${n1} rows)`, b1.res);
    fs.unlinkSync(gfile(rR));
    const b2 = bootIn(rR);
    ok(b2.res.status === 'rearmed' && rowsOnDisk(rR) === rows1 && verdictOf(b2.said.some((l) => /2026-10-grants-unify rearmed: data\/grants\.json was missing/.test(l))), `rollback: grants.json DELETED with the ledger stamped ⇒ boot 2 RE-RUNS it — the same ${n1} rows, byte-identical (door / resource / to / except), said by name in ⚙ Diagnostics (pre-fix: \`already\`, 0 rows, every door closed silently)`, { res: b2.res, said: b2.said });
    const b3 = bootIn(rR);
    ok(b3.res.status === 'already' && !b3.said.length && rowsOnDisk(rR) === rows1, 'rollback: boot 3 (the store on disk) runs nothing and says nothing', b3);
    // a store missing with NOTHING left to carry ⇒ grants_store_missing by name, every boot, nothing made up
    const rM = mk('gu-missing');
    const m1 = bootIn(rM);
    ok(m1.res.status === 'ran' && rowsOnDisk(rM) === '[]' && !m1.said.length, 'a fresh instance (nothing to carry): the first run still leaves an empty store on disk — so a later boot can tell a deleted one');
    ok(bootIn(rM).said.length === 0, '…and the next boot (the store on disk) is silent');
    fs.unlinkSync(gfile(rM));
    const m3 = bootIn(rM), m4 = bootIn(rM);
    ok(m3.res.status === 'already' && m3.res.missing === 'grants_store_missing' && gateOf(m3.said.some((l) => /^grants_store_missing: data\/grants\.json is missing/.test(l))) && gateOf(m3.notices.includes('grants_store_missing')) && rowsOnDisk(rM) === 'absent', 'no store AND no old list ⇒ `grants_store_missing` in the log, ⚙ Diagnostics and a notice — every door closed (nobody), no file made up', m3);
    ok(m4.res.missing === 'grants_store_missing' && m4.said.length === 1, '…and the next boot says it again (never silence until access is given)', m4);
    // CONTROL: the boot check removed ⇒ boot 2 answers `already` with no store — the rollback leg goes red
    const MR = mutantCopies('migrations-rearm', REPO_ROOT);
    try {
      const msrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'server', 'migrations.js'), 'utf-8');
      const RLINE = "    for (const r of results) if (r.id === '2026-10-grants-unify' && r.status === 'already') Object.assign(r, grantsStoreBoot());   // verify F2: the ledger stamped, the store deleted\n";
      ok(msrc.split(RLINE).length === 2, 'CONTROL setup: the boot-check line is found exactly once');
      const MM = MR.load('src/server/migrations.js', editAnchor(msrc, RLINE, '', "src/server/migrations.js"), 'no-rearm');
      const rX = mk('gu-rollback-ctl'); fixture(rX);
      bootIn(rX, MM); fs.unlinkSync(gfile(rX));
      const x2 = bootIn(rX, MM);
      ok(x2.res.status === 'already' && rowsOnDisk(rX) === 'absent' && !x2.said.length, 'CONTROL: without the boot check boot 2 answers `already`, no store, nothing said — the rollback leg goes red', x2);
    } finally { try { fs.rmSync(MR.dir, { recursive: true, force: true }); } catch { } }
    // CONTROL: a migration that writes without judging carries the stray account grant as a live row — the RED leg would go red
    const MZ = mutantCopies('grants-migration', REPO_ROOT);
    try {
      const src = fs.readFileSync(path.join(REPO_ROOT, 'src', 'server', 'grants-migration.js'), 'utf-8');
      const LINE = "    const bad = probes.filter((pr) => !!oldOf(pr) !== !!newOf(pr)).map((pr) => pr.label);";
      ok(src.split(LINE).length === 2, 'CONTROL setup: the judge line is found exactly once');
      const GMZ = MZ.load('src/server/grants-migration.js', editAnchor(editAnchor(src, LINE, '    const bad = [];', "src/server/grants-migration.js"), "const off = probes.filter((pr) => oldLevel(pr.ctx, target, oldGrants) !== newLevel(pr.ctx, target, newGrants)).map((pr) => pr.label);", 'const off = [];', "src/server/grants-migration.js"), 'no-judge');
      const rC = mk('gu-ctl'); fixture(rC, { mirrorBroken: true });
      const stC = GS.create({ memory: true });
      let threw = null; try { GMZ.migrate({ dataDir: path.join(rC, 'data'), store: stC }); } catch (e) { threw = e; }
      const p = GMx.admits(stC.rowsFor('channel-reach', 'account:lark-1'), { conversationKey: 'x9', groupIds: ['tg-ops'] });
      ok(!threw && gateOf(p.ok) && !GMx.admits(stC.rowsFor('channel-reach', 'account:lark-1'), { conversationKey: 'cid-stray-1' }).ok, 'CONTROL: without the judge the run PASSES and the stray grant silently disappears (the old reader let cid-stray-1 see the whole account) — the RED leg is what names it');
    } finally { try { fs.rmSync(MZ.dir, { recursive: true, force: true }); } catch { } }
  }
  // ── 2026-10-task-group-context-rows (lane task-group-context): a Task Group's folders[] + contextDir → its Context
  // table's rows, THROUGH the live TaskGroupManager (it holds task-groups.json and saves it whole), the file without one;
  // the old fields kept in the file one release; run at most once; an unreadable store fails by name ──
  {
    console.log('2026-10-task-group-context-rows');
    const ID = '2026-10-task-group-context-rows';
    const { TaskGroupManager } = require('../src/task-groups.js');
    const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
    const oldStore = (tag) => {
      const root = path.join(tmp, 'tgc-' + tag), dataDir = path.join(root, 'data'), w = path.join(root, 'work');
      fs.mkdirSync(path.join(w, 'shared'), { recursive: true }); fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'task-groups.json'), JSON.stringify({ version: 1, tasks: {
        'T-1-a': { id: 'T-1-a', title: 'a', kind: 'task', archived: false, objective: '', backlog: [], progress: [], sessions: [], folders: [{ path: w, recursive: true }], contextDir: path.join(w, 'shared'), createdAt: 1, updatedAt: 1 },
        'T-1-b': { id: 'T-1-b', title: 'b', kind: 'task', archived: false, objective: '', backlog: [], progress: [], sessions: [], folders: [], contextDir: null, createdAt: 2, updatedAt: 2 },
      } }, null, 2));
      return { root, dataDir, w };
    };
    // (1) THROUGH the live store
    const a = oldStore('live');
    const live = new TaskGroupManager({ dataDir: a.dataDir, homeDir: scratchHomeDir });
    const ra = create({ rootDir: a.root, homeDir: scratchHomeDir, serverNotice: () => { }, tasks: live }).runLocalMigrations().find((r) => r.id === ID);
    const doc = rd(path.join(a.dataDir, 'task-groups.json'));
    ok(gateOf(ra) && ra.status === 'ran' && ra.report.groups === 2 && ra.report.rows === 2 && ra.report.notes === 1, 'the migration ran through the live store (2 groups, 2 rows, 1 notes row)', ra);
    ok(JSON.stringify(live.get('T-1-a').ctx.map((r) => [r.path, r.tell, r.tags])) === JSON.stringify([[a.w, 'names', ['discover']], [path.join(a.w, 'shared'), 'names', ['notes']]]) && live.get('T-1-b').ctx.length === 0,
      'folders[] → 文件名 + 自动发现会话, contextDir → 文件名 + agent 在这里记笔记; a group with neither gets an empty table', live.get('T-1-a').ctx);
    ok(live.groupsForSession({ cwd: path.join(a.w, 'deep') }).map((g) => g.id).join() === 'T-1-a' && live.contextDirOf('T-1-a') === path.join(a.w, 'shared'), 'the live store answers from the rows at once (membership, the notes folder)');
    ok(doc.tasks['T-1-a'].folders.length === 1 && doc.tasks['T-1-a'].contextDir === path.join(a.w, 'shared') && doc.tasks['T-1-a'].ctx.length === 2, 'the file holds the rows AND the old fields (kept one release — an older build reads them)');
    const again = create({ rootDir: a.root, homeDir: scratchHomeDir, serverNotice: () => { }, tasks: live }).runLocalMigrations().find((r) => r.id === ID);
    const mig = create({ rootDir: a.root, homeDir: scratchHomeDir, tasks: live }).MIGRATIONS.find((m) => m.id === ID);
    ok(again.status === 'already' && mig.run().groups === 0, 'at most once: the ledger says already, and the move itself finds nothing to do');
    // (2) no live store (a suite): the file, atomically
    const b = oldStore('file');
    const rb = create({ rootDir: b.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    const db = rd(path.join(b.dataDir, 'task-groups.json'));
    ok(rb.status === 'ran' && rb.report.via === 'file' && db.tasks['T-1-a'].ctx.length === 2 && db.tasks['T-1-a'].folders.length === 1, 'without a live store: the file, the rows beside the old fields', rb.report);
    const reread = new TaskGroupManager({ dataDir: b.dataDir, homeDir: scratchHomeDir });
    ok(reread.foldersOf('T-1-a')[0].path === b.w && !('folders' in reread.get('T-1-a')), 'a store loaded afterwards reads the rows and holds the old fields aside');
    // (3) no store at all: nothing to do; an unreadable one: FAILED by name, retried
    const empty = path.join(tmp, 'tgc-none'); fs.mkdirSync(path.join(empty, 'data'), { recursive: true });
    const rn = create({ rootDir: empty, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(rn.status === 'ran' && rn.report.skipped === 'no store', 'a fresh instance (no task-groups.json) is a dry run', rn);
    const bad = path.join(tmp, 'tgc-bad'); fs.mkdirSync(path.join(bad, 'data'), { recursive: true }); fs.writeFileSync(path.join(bad, 'data', 'task-groups.json'), '{ not json');
    const rx = create({ rootDir: bad, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(rx.status === 'failed' && !rd(path.join(bad, 'data', 'migrations.json')).applied[ID] && fs.readFileSync(path.join(bad, 'data', 'task-groups.json'), 'utf8') === '{ not json', 'an unreadable store FAILS by name, is not recorded, and is left untouched', rx);
    // RED CONTROL: a store that never ran it reads no old field — the cwd joins nothing (what the migration keeps)
    const c = oldStore('ctl');
    const unmigrated = new TaskGroupManager({ dataDir: c.dataDir, homeDir: scratchHomeDir });
    ok(unmigrated.groupsForSession({ cwd: path.join(c.w, 'deep') }).length === 0 && unmigrated.contextDirOf('T-1-a') === null, 'RED CONTROL: without the migration the group\'s folder and notes folder are gone (the old fields are no longer read)');
  }

  // ── 2026-10-task-group-archived-members (lane task-group-fanout): the keys the archive list names leave every group's
  // members (sessions[]) — archived first (data/archive/task-group-archived-members.json), THROUGH the live store when
  // there is one, else the file; a key merely not discovered is never pruned; at most once; an unreadable store fails ──
  {
    console.log('2026-10-task-group-archived-members');
    const ID = '2026-10-task-group-archived-members';
    const { TaskGroupManager } = require('../src/task-groups.js');
    const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
    const MEMBERS = ['claude:a1', 'claude:b2', 'claude:c3', 'codex:b2x', 'webui:w9'];
    const seed = (tag, { archived = ['claude:a1', 'b2', 'claude:gone'], store = true } = {}) => {
      const root = path.join(tmp, 'tgam-' + tag), dataDir = path.join(root, 'data');
      fs.mkdirSync(dataDir, { recursive: true });
      if (store) fs.writeFileSync(path.join(dataDir, 'task-groups.json'), JSON.stringify({ version: 1, tasks: {
        'T-1-a': { id: 'T-1-a', title: 'a', kind: 'task', archived: false, objective: '', backlog: [], progress: [], sessions: MEMBERS.slice(), ctx: [], createdAt: 1, updatedAt: 1 },
        'T-1-b': { id: 'T-1-b', title: 'b', kind: 'task', archived: false, objective: '', backlog: [], progress: [], sessions: ['claude:c3'], ctx: [], createdAt: 2, updatedAt: 2 },
      } }, null, 2));
      if (archived) fs.writeFileSync(path.join(dataDir, 'user-state.json'), JSON.stringify({ archivedSessions: archived }));
      return { root, dataDir };
    };
    const KEEP = ['claude:c3', 'codex:b2x', 'webui:w9'];
    // (1) THROUGH the live store
    const a = seed('live');
    let notes = 0;
    const live = new TaskGroupManager({ dataDir: a.dataDir, homeDir: scratchHomeDir, onChange: () => { notes++; } });
    const ra = create({ rootDir: a.root, homeDir: scratchHomeDir, serverNotice: () => { }, tasks: live }).runLocalMigrations().find((r) => r.id === ID);
    const arch = rd(path.join(a.dataDir, 'archive', 'task-group-archived-members.json'));
    ok(gateOf(ra) && ra.status === 'ran' && ra.report.via === 'store' && ra.report.groups === 1 && ra.report.keys === 2 && JSON.stringify(live.get('T-1-a').sessions) === JSON.stringify(KEEP) && JSON.stringify(live.get('T-1-b').sessions) === '["claude:c3"]',
      'through the live store: the archived key and the BARE archived id (claude:b2) leave the group; a not-archived member (claude:c3, codex:b2x — another id) stays', ra);
    ok(JSON.stringify(arch) === JSON.stringify({ 'T-1-a': ['claude:a1', 'claude:b2'] }) && notes === 1 && JSON.stringify(rd(path.join(a.dataDir, 'task-groups.json')).tasks['T-1-a'].sessions) === JSON.stringify(KEEP),
      'ARCHIVE FIRST: the pruned keys per group are in data/archive/task-group-archived-members.json; the store saved once and notified once', { arch, notes });
    const again = create({ rootDir: a.root, homeDir: scratchHomeDir, serverNotice: () => { }, tasks: live }).runLocalMigrations().find((r) => r.id === ID);
    const mig = create({ rootDir: a.root, homeDir: scratchHomeDir, tasks: live }).MIGRATIONS.find((m) => m.id === ID);
    ok(again.status === 'already' && mig.run().keys === 0, 'at most once: the ledger says already, and the prune itself finds nothing left');
    // (2) no live store (a suite): the file, atomically
    const b = seed('file');
    const rb = create({ rootDir: b.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(rb.status === 'ran' && rb.report.via === 'file' && rb.report.keys === 2 && JSON.stringify(rd(path.join(b.dataDir, 'task-groups.json')).tasks['T-1-a'].sessions) === JSON.stringify(KEEP), 'without a live store: the file (the same rule — task-membership membersWithout)', rb.report);
    // (3) nothing to do: no archive list, no store; an unreadable store FAILS by name, untouched, retried
    const n1 = seed('noarch', { archived: null });
    const r1 = create({ rootDir: n1.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    const n2 = seed('nostore', { store: false });
    const r2 = create({ rootDir: n2.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(r1.status === 'ran' && r1.report.archived === 0 && r2.status === 'ran' && r2.report.groups === 0 && !fs.existsSync(path.join(n2.dataDir, 'archive', 'task-group-archived-members.json')), 'no archive list / no store: a dry run (no archive file made)', { r1, r2 });
    const x = seed('bad'); fs.writeFileSync(path.join(x.dataDir, 'task-groups.json'), '{ not json');
    const rx = create({ rootDir: x.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(rx.status === 'failed' && !rd(path.join(x.dataDir, 'migrations.json')).applied[ID] && fs.readFileSync(path.join(x.dataDir, 'task-groups.json'), 'utf8') === '{ not json', 'an unreadable store FAILS by name, is not recorded (retried next boot), and is left untouched', rx);
    // the LIVE door beside it: a conversation archived from now on leaves every group through the same writer
    const c = seed('door', { archived: [] });
    const st = { archivedSessions: [] };
    const running = new Set(['codex:b2x']);
    const door = new TaskGroupManager({ dataDir: c.dataDir, homeDir: scratchHomeDir, readUserState: () => st, isLiveKey: (k) => running.has(k) });
    const d1 = door.noteArchived(['claude:c3']);
    door.bind('T-1-b', 'claude:c3');
    const d2 = door.noteArchived(['claude:c3', 'claude:a1']);
    ok(JSON.stringify(d1) === '["T-1-a","T-1-b"]' && JSON.stringify(d2) === '["T-1-a"]' && gateOf(door.get('T-1-b').sessions.includes('claude:c3')) && !door.get('T-1-a').sessions.includes('claude:a1'),
      'the live door (the user-state write hook): a NEW archive key leaves every group; a conversation bound again after its archive stays (only keys new to the list)', { d1, d2 });
    const d3 = door.noteArchived(['claude:c3', 'claude:a1', 'codex:b2x']);
    const kept = door.get('T-1-a').sessions.includes('codex:b2x');
    running.delete('codex:b2x');
    const d4 = door.noteArchived(['claude:c3', 'claude:a1', 'codex:b2x']);
    ok(JSON.stringify(d3) === '[]' && gateOf(kept) && JSON.stringify(d4) === '["T-1-a"]' && !door.get('T-1-a').sessions.includes('codex:b2x'),
      'an archived conversation still RUNNING keeps its groups (its next turn needs their context) and leaves them at the first write after it ended', { d3, d4 });
  }

  // ── 2026-10-closed-access-pointers-hidden (lane wake-approve-card r4): an access request's pointer the PERSON closed before
  // round 3 (resolvedBy 'user') over a request still OPEN becomes a HIDDEN pointer (what round 3 writes for that close) —
  // through the live store, flushed — and the engine's resurface brings it back now; at most once; no engine ⇒ fails by name ──
  {
    console.log('2026-10-closed-access-pointers-hidden');
    try {
    const ID = '2026-10-closed-access-pointers-hidden';
    const { UserTodoManager } = require('../src/user-todos.js');
    const FA = require('../src/foryou-actions.js');
    const seed = (tag, { channelsDir = true } = {}) => {
      const root = path.join(tmp, 'cap-' + tag), dataDir = path.join(root, 'data');
      fs.mkdirSync(channelsDir ? path.join(dataDir, 'channels') : dataDir, { recursive: true });
      const st = new UserTodoManager({ dataDir, expirySweepMs: 0 });
      const add = (text, key, by, status) => { const it = st.add('channels', { origin: 'channels', by: 'agent', sessionName: 'Channels', text, about: 'claude:c-ops', action: { type: 'open-channel', adapterId: 'lark', convId: key, key: `lark/${key}` } }); if (status) { const x = st._state.items.find((i) => i.id === it.id); x.status = status; x.resolvedBy = by; x.resolvedAt = 1000; } return it.id; };
      const ids = {
        doneByUser: add('ops-agent requests access to Ops room', 'oc_ops', 'user', 'done'),          // ✓ before r3 — the request still open
        dismissedByUser: add('ops-agent requests access to Dev room', 'oc_dev', 'user', 'dismissed'), // ✕ before r3 — still open
        decided: add('ops-agent requests access to HR room', 'oc_hr', 'user', 'done'),             // closed by the person, its request since DECIDED
        byProducer: add('ops-agent requests access to Fin room', 'oc_fin', 'system', 'done'),      // its producer's own close — never the person's
        hidden: add('ops-agent requests access to QA room', 'oc_qa', 'hidden', 'dismissed'),        // already hidden by round 3
        open: add('ops-agent requests access to Web room', 'oc_web', null, null),                  // still open
      };
      st.flush();
      return { root, dataDir, ids };
    };
    /** the engine's two doors as channels-access answers them: the pointers of the OPEN requests, and resurface (a HIDDEN one reopened) */
    const engineOver = (ids, store) => ({ openAccessPointers: () => [ids.doneByUser, ids.dismissedByUser, ids.byProducer, ids.hidden, ids.open],
      resurfacePointers: () => { let n = 0; for (const id of [ids.doneByUser, ids.dismissedByUser, ids.byProducer, ids.hidden, ids.open]) { const it = store.get(id); if (it && FA.isHidden(it)) { store.setStatus(id, 'open', 'system'); n++; } } return n; } });
    // RED CONTROL first: the store as round 3 left it — the person's pre-r3 close is not a hidden pointer, so resurface never brings it back
    const c = seed('ctl');
    const ctlStore = new UserTodoManager({ dataDir: c.dataDir, expirySweepMs: 0 });
    const ctlBack = engineOver(c.ids, ctlStore).resurfacePointers();
    ok(ctlBack === 1 && ctlStore.get(c.ids.doneByUser).status === 'done' && ctlStore.get(c.ids.dismissedByUser).status === 'dismissed', 'RED CONTROL: without the migration the pointers the person closed before round 3 never come back (resurface reopens only the one round 3 hid) — the owner never sees them again', { back: ctlBack });
    // (1) THROUGH the live store, then back in For you
    const a = seed('live');
    const live = new UserTodoManager({ dataDir: a.dataDir, expirySweepMs: 0 });
    const ra = create({ rootDir: a.root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: live, channels: engineOver(a.ids, live) }).runLocalMigrations().find((r) => r.id === ID);
    const g = (id) => { const it = live.get(id); return it && [it.status, it.resolvedBy]; };
    ok(gateOf(ra) && ra.status === 'ran' && ra.report.hidden === 2 && ra.report.store === 'live', 'the two pointers the PERSON closed (✓ / ✕) over an OPEN request are rewritten as round 3 writes that close — hidden («hidden — nothing was decided»)', ra && ra.report);
    ok(ra.report.back === 3 && verdictOf([a.ids.doneByUser, a.ids.dismissedByUser, a.ids.hidden].every((id) => JSON.stringify(g(id)) === '["open",null]')), '…and the engine\'s resurface brings them back to For you NOW (with the one round 3 hid) — the boot reconcile ran before this run', { back: ra.report.back, a: g(a.ids.doneByUser), b: g(a.ids.dismissedByUser) });
    ok(JSON.stringify(g(a.ids.decided)) === '["done","user"]' && JSON.stringify(g(a.ids.byProducer)) === '["done","system"]' && JSON.stringify(g(a.ids.open)) === '["open",null]', 'untouched: a pointer whose request was DECIDED since, a producer\'s own close, an open pointer', { decided: g(a.ids.decided), producer: g(a.ids.byProducer), open: g(a.ids.open) });
    const disk = JSON.parse(fs.readFileSync(path.join(a.dataDir, 'user-todos.json'), 'utf8'));
    const onDisk = (id) => { const it = (disk.items || []).find((x) => x.id === id); return it && it.status; };
    ok(onDisk(a.ids.doneByUser) !== 'done' && onDisk(a.ids.dismissedByUser) !== undefined, 'flushed BEFORE the ledger row (the file holds the rewrite, not the old close)', { a: onDisk(a.ids.doneByUser) });
    const again = create({ rootDir: a.root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: live, channels: engineOver(a.ids, live) }).runLocalMigrations().find((r) => r.id === ID);
    const mig = create({ rootDir: a.root, homeDir: scratchHomeDir, userTodos: live, channels: engineOver(a.ids, live) }).MIGRATIONS.find((m) => m.id === ID);
    ok(again.status === 'already' && mig.run().hidden === 0, 'at most once: the ledger says already, and the rewrite itself finds nothing left');
    // (2) no live store: a private one on the same file (no resurface — the engine holds another store)
    const b = seed('file');
    const rb = create({ rootDir: b.root, homeDir: scratchHomeDir, serverNotice: () => { }, channels: engineOver(b.ids, new UserTodoManager({ dataDir: b.dataDir, expirySweepMs: 0 })) }).runLocalMigrations().find((r) => r.id === ID);
    const fileStore = new UserTodoManager({ dataDir: b.dataDir, expirySweepMs: 0 });
    ok(rb.status === 'ran' && rb.report.store === 'private' && rb.report.hidden === 2 && rb.report.back === 0 && gateOf(FA.isHidden(fileStore.get(b.ids.doneByUser))) && verdictOf(FA.isHidden(fileStore.get(b.ids.dismissedByUser))), 'without a live store: a private store on the file (hidden; the boot reconcile brings them back on the next boot)', rb.report);
    // (3) no engine: channels data present ⇒ FAILS by name (retried next boot), nothing touched; none ⇒ nothing to do
    const x = seed('noeng');
    const rx = create({ rootDir: x.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    const xs = new UserTodoManager({ dataDir: x.dataDir, expirySweepMs: 0 });
    ok(rx.status === 'failed' && gateOf(/no channels engine/.test(rx.error)) && !JSON.parse(fs.readFileSync(path.join(x.dataDir, 'migrations.json'), 'utf8')).applied[ID] && xs.get(x.ids.doneByUser).resolvedBy === 'user', 'no engine while channels data exists ⇒ FAILS by name, not recorded (retried next boot), nothing touched', rx);
    const n = seed('nochan', { channelsDir: false });
    const rn = create({ rootDir: n.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations().find((r) => r.id === ID);
    ok(rn.status === 'ran' && rn.report.store === 'absent', 'no channels data ⇒ nothing to do (recorded)', rn.report);
    } catch (e) { ok(false, '2026-10-closed-access-pointers-hidden threw on this tree (the migration it asks for is missing): ' + ((e && e.message) || e)); }
  }

  // ── 2026-10-job-secrets-retired (lane job-secrets-retire r2): data/job-secrets.json — the plaintext store of a job's secrets
  // nothing reads any more (its routes are gone) — is RENAMED to data/job-secrets.retired.json (0600, its bytes KEPT — never
  // deleted by us) and the owner is told ONCE in For you (origin vault): the file, the names it held (NEVER a value) and the
  // recipe. No file ⇒ nothing; a second boot ⇒ nothing again; a failed notice ⇒ not recorded, the next boot files it. Every
  // leg reads `?.` so a tree without the migration is RED leg by leg, never one throw. ──
  {
    const ID = '2026-10-job-secrets-retired';
    const { UserTodoManager } = require('../src/user-todos.js');
    const SRC = 'job-secrets.json', RET = 'job-secrets.retired.json';
    const seedJS = (name, store, mode = 0o644) => {
      const root = path.join(tmp, 'jsr-' + name), dataDir = path.join(root, 'data');
      fs.mkdirSync(dataDir, { recursive: true });
      if (store !== undefined) fs.writeFileSync(path.join(dataDir, SRC), typeof store === 'string' ? store : JSON.stringify(store), { mode });
      return { root, dataDir, src: path.join(dataDir, SRC), ret: path.join(dataDir, RET), ledger: () => { try { return JSON.parse(fs.readFileSync(path.join(dataDir, 'migrations.json'), 'utf8')); } catch { return { applied: {} }; } } };
    };
    const boot = (r, opts = {}) => create({ rootDir: r.root, homeDir: scratchHomeDir, serverNotice: () => { }, ...opts }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID);
    const V = ['gh', 'npm', 'pasted', 'bot'].map((w) => `${w}-${crypto.randomBytes(12).toString('hex')}`);   // values built at runtime
    const PASTED_NAME = 'sk-' + crypto.randomBytes(16).toString('hex');   // a VALUE pasted into the name field — the accident class
    const notesOf = (store) => store.forSession('vault');
    const leaks = (text) => [...V, PASTED_NAME].filter((x) => String(text).includes(x));
    ok(verdictOf(create({ rootDir: tmp, homeDir: scratchHomeDir, serverNotice: () => { } }).MIGRATIONS.some((m) => m.id === ID)), `the registry carries ${ID} (append-only, dated)`);
    // (1) a planted store, the LIVE inbox store
    const a = seedJS('live', { GH_TOKEN: V[0], NPM_TOKEN: V[1], [PASTED_NAME]: V[2] });
    const bytes = fs.readFileSync(a.src);
    const live = new UserTodoManager({ dataDir: a.dataDir, expirySweepMs: 0 });
    const ra = boot(a, { userTodos: live });
    const retMode = fs.existsSync(a.ret) ? fs.statSync(a.ret).mode & 0o777 : null;
    ok(ra?.status === 'ran' && !fs.existsSync(a.src) && gateOf(fs.existsSync(a.ret)) && gateOf(fs.readFileSync(a.ret).equals(bytes)) && retMode === 0o600,
      'a planted data/job-secrets.json (0644) ⇒ RENAMED to data/job-secrets.retired.json — its bytes KEPT, 0600', { ra, retMode });
    const na = notesOf(live), it = na[0] || {};
    ok(na.length === 1 && it.origin === 'vault' && it.kind === 'notice' && it.urgency === 'high' && it.status === 'open' && gateOf(it.text.includes('data/job-secrets.retired.json')) && verdictOf(/put each into the vault, then delete the file/.test(it.text)),
      'ONE For-you notice (origin vault, a notice): it names the file and says put each into the vault, then delete it', it);
    ok(gateOf(/It holds 3 name\(s\): GH_TOKEN, NPM_TOKEN —/.test(it.detail || '')) && gateOf(/…and 1 more not shown/.test(it.detail || '')) && gateOf(/--vault NAME=vault:\/\/… \(vibespace-docs jobs\)/.test(it.detail || '')) && gateOf(/deletes it only when you say so: «Move into the vault» seals each value as a vault entry and then deletes the file, «Delete the file» deletes it as it is/.test(it.detail || '')) && it.action?.type === 'job-secrets-retired',
      '…its detail: the 3 names it held (the 2 variable names shown, the one shaped like a pasted value COUNTED, never shown) and the recipe (B-ef1b: the two buttons ARE the step — its action job-secrets-retired; a job reads --vault)', { detail: it.detail, action: it.action });
    ok(gateOf(it.i18n?.text?.key) && gateOf(Array.isArray(it.i18n?.detail)) && it.i18n.detail.length === 3 && it.i18n?.source?.key === 'Vault', '…and its words ride as structure (the client says them in zh / ja — the group\'s name too, r3)', it.i18n);
    const todosText = fs.existsSync(path.join(a.dataDir, 'user-todos.json')) ? fs.readFileSync(path.join(a.dataDir, 'user-todos.json'), 'utf8') : '';
    ok(gateOf(todosText.includes('job-secrets.retired.json')) && leaks(JSON.stringify(na)).length === 0 && leaks(todosText).length === 0,
      'NO VALUE in the notice (text, detail, i18n) nor in data/user-todos.json — flushed before the ledger row', leaks(JSON.stringify(na)).length + leaks(todosText).length);
    const la = a.ledger();
    ok(!!la.applied[ID] && la.reports?.[ID]?.names === 3 && la.reports?.[ID]?.store === 'renamed' && leaks(JSON.stringify(la)).length === 0 && !JSON.stringify(la).includes('GH_TOKEN'),
      'the ledger row: applied, its report a COUNT (names: 3) — never a name or a value', la.reports?.[ID]);
    // (2) a second boot ⇒ nothing again
    const again = boot(a, { userTodos: live });
    ok(again?.status === 'already' && notesOf(live).length === 1 && gateOf(fs.existsSync(a.ret)) && verdictOf(fs.readFileSync(a.ret).equals(bytes)), 'a second boot ⇒ nothing again (the ledger: already; still ONE notice; the retired file untouched)', again);
    live.stop();
    // (3) no file ⇒ nothing
    const n = seedJS('none');
    const rn = boot(n);
    ok(rn?.status === 'ran' && rn?.report?.store === 'absent' && !fs.existsSync(n.ret) && !fs.existsSync(path.join(n.dataDir, 'user-todos.json')), 'no file ⇒ nothing (no file made, no notice — recorded)', rn);
    // (4) no live store: a private one on the same file, flushed before the row
    const b = seedJS('file', { API_KEY: V[3] }, 0o600);
    const rb = boot(b);
    const fileStore = new UserTodoManager({ dataDir: b.dataDir, expirySweepMs: 0 });
    const nb = notesOf(fileStore);
    ok(rb?.status === 'ran' && rb?.report?.via === 'private' && nb.length === 1 && gateOf(/It holds 1 name\(s\): API_KEY —/.test(nb[0]?.detail || '')) && leaks(JSON.stringify(nb)).length === 0, 'without a live store: a PRIVATE store on the same file — the notice is on disk when the row is recorded', rb);
    fileStore.stop();
    // (5) the notice FAILS ⇒ the run is not recorded (the file renamed and kept); the next boot files it from the retired file
    const c = seedJS('retry', { BOT_TOKEN: V[3] });
    const rc1 = boot(c, { userTodos: { add() { throw new Error('the store refused it'); }, flush() { } } });
    ok(rc1?.status === 'failed' && !c.ledger().applied[ID] && !fs.existsSync(c.src) && verdictOf(fs.existsSync(c.ret)), 'the notice cannot be filed ⇒ the run FAILS (not recorded; said at boot) — the file already renamed and KEPT', rc1);
    const liveC = new UserTodoManager({ dataDir: c.dataDir, expirySweepMs: 0 });
    const rc2 = boot(c, { userTodos: liveC });
    ok(rc2?.status === 'ran' && rc2?.report?.store === 'renamed-earlier' && notesOf(liveC).length === 1 && gateOf(/BOT_TOKEN/.test(notesOf(liveC)[0]?.detail || '')) && !!c.ledger().applied[ID], '…the next boot finds the retired file, files the ONE notice and records the row', rc2);
    liveC.stop();
    // (6) both names present ⇒ FAILS by name, nothing moved — and (r3, review F2: the runner runs inside hub.listen's callback,
    // before any client connects) the Vault For-you item says it first: two files, nothing moved, move one out of data/. Its
    // error is `told` (the runner files no second item); the boot after the owner moved one aside re-words that ONE item
    const d = seedJS('both', { A_KEY: V[0] });
    fs.writeFileSync(d.ret, JSON.stringify({ B_KEY: V[1] }), { mode: 0o600 });
    const dBefore = [fs.readFileSync(d.src), fs.readFileSync(d.ret)];
    const rd = boot(d);   // no live store: the private one on the same file
    ok(rd?.status === 'failed' && gateOf(/already exists/.test(rd?.error || '')) && gateOf(fs.readFileSync(d.src).equals(dBefore[0])) && gateOf(fs.readFileSync(d.ret).equals(dBefore[1])) && !d.ledger().applied[ID],
      'both names present ⇒ FAILS by name — nothing moved, never over the owner\'s bytes, not recorded', rd);
    const tdD = new UserTodoManager({ dataDir: d.dataDir, expirySweepMs: 0 });
    const nd = notesOf(tdD), itD = nd[0] || {};
    ok(nd.length === 1 && itD.origin === 'vault' && itD.kind === 'notice' && gateOf(/^Two files hold secrets for background jobs and nothing was moved: data\/job-secrets\.json and data\/job-secrets\.retired\.json\. Move one of them out of data\//.test(itD.text || '')) && itD.i18n?.text?.key === require('../src/server/migrations.js').JOB_SECRETS_WORDS?.both && leaks(JSON.stringify(nd)).length === 0,
      '…and ONE Vault For-you notice says it where the owner looks — two files, nothing moved, move one out of data/ (no value)', { n: nd.length, text: itD.text });
    const rd2 = boot(d, { userTodos: tdD });
    ok(rd2?.status === 'failed' && notesOf(tdD).length === 1 && notesOf(tdD)[0]?.id === itD.id && tdD.forSession('migrations').length === 0,
      'a second boot with both still there ⇒ still ONE item; the error is `told` — the runner files no second (generic) item for it', { n: notesOf(tdD).length, generic: tdD.forSession('migrations').length });
    fs.rmSync(d.ret);   // the owner moved one aside
    const rd3 = boot(d, { userTodos: tdD });
    const nd3 = notesOf(tdD);
    ok(rd3?.status === 'ran' && nd3.length === 1 && nd3[0]?.id === itD.id && gateOf(/^A plain file kept secrets/.test(nd3[0]?.text || '')) && verdictOf(/It holds 1 name\(s\): A_KEY —/.test(nd3[0]?.detail || '')),
      '…one moved aside ⇒ the next boot renames the other and the SAME item (one id) now says the retired file\'s words', { status: rd3?.status, n: nd3.length, same: nd3[0]?.id === itD.id });
    tdD.stop();
    // (6b) r4 (review R3-F2): a state with nothing left to tell SETTLES the «Two files…» item — it never stays open over files
    // the owner already removed: both removed (`absent`), the one left an EMPTY store (no name), a non-file by the name. The
    // resolve is on disk before the row is recorded (that row never runs again)
    const twoThen = (tag, fix) => {
      const x = seedJS('two-' + tag, { A_KEY: V[0] });
      fs.writeFileSync(x.ret, JSON.stringify({ B_KEY: V[1] }), { mode: 0o600 });
      const tx = new UserTodoManager({ dataDir: x.dataDir, expirySweepMs: 0 });
      const r1 = boot(x, { userTodos: tx });
      const it1 = notesOf(tx)[0] || {};
      fix(x);
      const r2 = boot(x, { userTodos: tx });
      const t2 = new UserTodoManager({ dataDir: x.dataDir, expirySweepMs: 0 });
      const out = { filed: r1?.status === 'failed' && /^Two files hold secrets/.test(it1.text || ''), store: r2?.report?.store, recorded: r2?.status === 'ran' && !!x.ledger().applied[ID], item: tx.get(it1.id)?.status, open: notesOf(tx).length, onDisk: t2.get(it1.id)?.status };
      t2.stop(); tx.stop();
      return out;
    };
    for (const [tag, fix, store, words] of [
      ['gone', (x) => { fs.rmSync(x.src); fs.rmSync(x.ret); }, 'absent', 'both files removed'],
      ['empty', (x) => { fs.rmSync(x.ret); fs.writeFileSync(x.src, '{}'); }, 'renamed', 'the one left an EMPTY store (it held no name)'],
      ['dir', (x) => { fs.rmSync(x.src); fs.rmSync(x.ret); fs.mkdirSync(x.src); }, 'not-a-file', 'both removed and a directory by the name'],
    ]) {
      const o = twoThen(tag, fix);
      ok(gateOf(o.filed) && o.store === store && gateOf(o.recorded) && o.item === 'done' && o.open === 0 && o.onDisk === 'done', `«Two files…» filed, then ${words} ⇒ the next boot (\`${store}\`) RESOLVES that item — on disk, never left open over files that are gone`, o);
    }
    // (7) a store that is not a JSON object: renamed and told — its names could not be read
    const u = seedJS('unread', 'not json ' + V[2]);
    const tu = new UserTodoManager({ dataDir: u.dataDir, expirySweepMs: 0 });
    const ru = boot(u, { userTodos: tu });
    ok(ru?.status === 'ran' && ru?.report?.names === null && gateOf(fs.existsSync(u.ret)) && gateOf(/Its names could not be read/.test(notesOf(tu)[0]?.detail || '')) && leaks(JSON.stringify(notesOf(tu))).length === 0, 'a store that is not a JSON object ⇒ renamed, and the notice says its names could not be read (no byte of it shown)', ru);
    tu.stop();
    // (8) an EMPTY store: renamed (kept), nothing to tell
    const e0 = seedJS('empty', {});
    const te = new UserTodoManager({ dataDir: e0.dataDir, expirySweepMs: 0 });
    const re = boot(e0, { userTodos: te });
    ok(re?.status === 'ran' && re?.report?.names === 0 && gateOf(fs.existsSync(e0.ret)) && notesOf(te).length === 0, 'an empty store ⇒ renamed (kept), no notice — it held no name', re);
    te.stop();
    // (9) the words: each key is a dict ENTRY in zh AND ja (the client words the notice; the build's lint does not scan this file)
    const { dictHasEntry } = await import('./i18n-check.mjs');
    const W = (() => { try { return Object.values(require('../src/server/migrations.js').JOB_SECRETS_WORDS || {}); } catch { return []; } })();
    const dicts = ['zh', 'ja'].map((l) => fs.readFileSync(path.join(REPO_ROOT, `src/lib/i18n-${l}.js`), 'utf8'));
    ok(W.length === 6 && verdictOf(W.every((k) => dicts.every((dt) => dictHasEntry(dt, k)))), `the notice's ${W.length} keys are entries in BOTH dicts (zh, ja)`, W.filter((k) => !dicts.every((dt) => dictHasEntry(dt, k))));
    const FW = Object.values(require('../src/migration-runner.js').FAILED_WORDS || {});
    ok(FW.length === 4 && verdictOf(FW.every((k) => dicts.every((dt) => dictHasEntry(dt, k)))), `the runner's failed-migration notice: its ${FW.length} keys are entries in BOTH dicts (zh, ja)`, FW.filter((k) => !dicts.every((dt) => dictHasEntry(dt, k))));
    // (10) r3 (review F1): a TOKEN pasted as a NAME is never shown — six families built at runtime by concatenation; five of them
    // fit an environment variable's shape (ghp_…, npm_…, hf_…, AKIA…, a 40-hex run). Ordinary names are still shown
    const alnum = (k, set = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') => Array.from(crypto.randomBytes(k), (b) => set[b % set.length]).join('');
    const TOKENS = [
      ['s', 'k-'].join('') + crypto.randomBytes(16).toString('hex'),
      ['gh', 'p_'].join('') + alnum(36),
      ['np', 'm_'].join('') + alnum(36),
      ['h', 'f_'].join('') + alnum(34),
      ['AK', 'IA'].join('') + alnum(16, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'),
      ['a', '1'].join('') + crypto.randomBytes(19).toString('hex'),
    ];
    const tk = seedJS('tokens', Object.fromEntries([['GH_TOKEN', V[0]], ['API_KEY', V[1]], ['PASSWORD', V[2]], ...TOKENS.map((t, i) => [t, V[i % V.length]])]));
    const tt = new UserTodoManager({ dataDir: tk.dataDir, expirySweepMs: 0 });
    const rt = boot(tk, { userTodos: tt });
    tt.flush();
    const nt = notesOf(tt), blobT = JSON.stringify(nt) + (fs.existsSync(path.join(tk.dataDir, 'user-todos.json')) ? fs.readFileSync(path.join(tk.dataDir, 'user-todos.json'), 'utf8') : '') + JSON.stringify(tk.ledger());
    const shownT = TOKENS.filter((t) => blobT.includes(t)).length;
    ok(rt?.status === 'ran' && nt.length === 1 && shownT === 0 && gateOf(/It holds 9 name\(s\): GH_TOKEN, API_KEY, PASSWORD —/.test(nt[0]?.detail || '')) && verdictOf(/…and 6 more not shown \(past the first 20, or shaped like a value rather than a name\)/.test(nt[0]?.detail || '')),
      'six token families pasted as NAMES (sk-, ghp_, npm_, hf_, AKIA, a 40-hex run) ⇒ 0 shown, 6 counted; GH_TOKEN / API_KEY / PASSWORD shown', { status: rt?.status, notices: nt.length, tokensShown: shownT });
    ok(shownT === 0 && leaks(blobT).length === 0, '…no token and no value in the notice, data/user-todos.json or the ledger', { tokens: shownT, values: leaks(blobT).length });
    tt.stop();
    // (11) r3 (review F2b) THE HUB'S WIRING: runLocalMigrations hands its live store to the runner — a run whose own notice could
    // not be filed (not `told`) is the runner's ONE item under «migrations»; the boot that runs it resolves that item
    const g = seedJS('wired', { BOT_TOKEN: V[3] });
    const tg = new UserTodoManager({ dataDir: g.dataDir, expirySweepMs: 0 });
    const half = { add: (k, o) => { if (k === 'vault') throw new Error('the vault section refused it'); return tg.add(k, o); }, flush: () => tg.flush(), idsWhere: (f) => tg.idsWhere(f), setStatus: (...a) => tg.setStatus(...a), get: (x) => tg.get(x) };
    const rg1 = boot(g, { userTodos: half });
    const sg1 = tg.forSession('migrations');
    ok(rg1?.status === 'failed' && sg1.length === 1 && sg1[0]?.itemKey === ID && sg1[0]?.origin === 'server' && sg1[0]?.text === `A data migration failed at startup: ${ID}` && gateOf(/Its error: the vault section refused it/.test(sg1[0]?.detail || '')) && leaks(JSON.stringify(sg1)).length === 0,
      'the hub\'s wiring: the one-shot fails (its own notice refused) ⇒ the runner files ONE For-you item naming it (origin server, no value)', { status: rg1?.status, n: sg1.length, text: sg1[0]?.text });
    const rg2 = boot(g, { userTodos: tg });
    ok(rg2?.status === 'ran' && tg.forSession('migrations').length === 0 && tg.get(sg1[0]?.id)?.status === 'done' && notesOf(tg).length === 1, '…the next boot runs it ⇒ the runner\'s item is RESOLVED and the ONE Vault notice is filed', { status: rg2?.status, item: tg.get(sg1[0]?.id)?.status });
    tg.stop();
  }

  // ── 2026-11-job-secrets-buttons (B-ef1b): the ONE notice an earlier boot filed (no action — words only) is re-filed WITH its two
  // buttons while the retired file is still there and the notice still OPEN; one the owner closed stays closed (pruned too); no
  // file, or a second store beside it ⇒ nothing filed
  {
    console.log('2026-11-job-secrets-buttons');
    const ID = '2026-11-job-secrets-buttons', ITEM = '2026-10-job-secrets-retired', RET = 'job-secrets.retired.json';
    const { UserTodoManager } = require('../src/user-todos.js');
    const MJ = require('../src/server/migrations.js');
    const seed = (name, { store = { GH_TOKEN: 'v-' + crypto.randomBytes(8).toString('hex') }, item = 'open', both = false } = {}) => {
      const root = path.join(tmp, 'jsb-' + name), dataDir = path.join(root, 'data');
      fs.mkdirSync(dataDir, { recursive: true });
      if (store !== null) fs.writeFileSync(path.join(dataDir, RET), JSON.stringify(store), { mode: 0o600 });
      if (both) fs.writeFileSync(path.join(dataDir, 'job-secrets.json'), '{}', { mode: 0o600 });
      const live = new UserTodoManager({ dataDir, expirySweepMs: 0 });
      if (item) {   // the OLD filing: the words, no action (what 2026-10-job-secrets-retired filed before this release)
        const it = live.add('vault', { origin: 'vault', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Vault', itemKey: ITEM, text: 'A plain file kept secrets for background jobs outside the vault: data/job-secrets.retired.json — put each into the vault, then delete the file.' });
        if (item === 'done') live.setStatus(it.id, 'done', 'user');
      }
      return { root, dataDir, live };
    };
    const boot = (r) => create({ rootDir: r.root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: r.live }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID);
    const items = (r) => { const sn = r.live.snapshot() || {}; return [...(sn.open || []), ...(sn.resolved || [])].filter((i) => i.sessionKey === 'vault' && i.itemKey === ITEM); };   // open AND resolved (forSession lists the open ones only)
    ok(gateOf(create({ rootDir: tmp, homeDir: scratchHomeDir, serverNotice: () => { } }).MIGRATIONS.some((m) => m.id === ID)) && MJ.JOB_SECRETS_ACTION === 'job-secrets-retired', `the registry carries ${ID} (append-only, dated); the notice's action is job-secrets-retired`);
    const a = seed('open'); const ra = boot(a); const ia = items(a);
    ok(ra?.status === 'ran' && ia.length === 1 && ia[0].status === 'open' && ia[0].action?.type === 'job-secrets-retired' && gateOf(/deletes it only when you say so/.test(ia[0].detail || '')) && verdictOf(/It holds 1 name\(s\): GH_TOKEN/.test(ia[0].detail || '')),
      'an OPEN notice from an earlier boot + the retired file ⇒ re-filed as the SAME one item, now with its buttons (its action) and the new words', { status: ra?.status, items: ia.map((i) => ({ status: i.status, action: i.action })) });
    const b = seed('closed', { item: 'done' }); const rb = boot(b); const ib = items(b);
    ok(rb?.status === 'ran' && ib.length === 1 && ib[0].status === 'done' && !ib[0].action, 'a notice the owner CLOSED stays closed — no buttons pushed back onto it', { status: rb?.status, items: ib.map((i) => ({ status: i.status, action: i.action })) });
    const c = seed('gone', { store: null }); const rc = boot(c);
    ok(rc?.status === 'ran' && items(c).length === 1 && !items(c)[0].action && verdictOf(/no retired file/.test(JSON.stringify(rc?.report || ''))), 'no retired file ⇒ nothing filed (the old notice untouched)', rc);
    const d = seed('both', { both: true }); const rd = boot(d);
    ok(rd?.status === 'ran' && !items(d)[0].action && verdictOf(/two files/.test(JSON.stringify(rd?.report || ''))), 'a second store beside it ⇒ nothing filed (2026-10-job-secrets-retired says «Two files…» until the owner chooses)', rd);
    const e = seed('none', { item: null }); const re2 = boot(e);
    ok(re2?.status === 'ran' && items(e).length === 0 && verdictOf(/no open notice/.test(JSON.stringify(re2?.report || ''))), 'the file there and NO notice at all (closed and pruned from the tray — the read, r1) ⇒ nothing filed: a notice the owner closed never comes back', { report: re2?.report, items: items(e).length });
    for (const r of [a, b, c, d, e]) r.live.stop();
  }

  // ── THE SHARED RUNNER SAYS A FAILURE WHERE THE OWNER LOOKS (lane job-secrets-retire r3, review F2b): the hub runs its registry
  // inside hub.listen's callback, before any client connects, so a failed boot migration was a journal line. With `todos` a
  // failed row is ONE For-you item keyed by its id: a second failing boot is still ONE (the same id), the run that succeeds
  // resolves it, a `told` failure files none, an error's token is masked; no store (a device daemon) ⇒ nothing, as before ──
  {
    const { UserTodoManager } = require('../src/user-todos.js');
    const R = require('../src/migration-runner.js');
    const dir = path.join(tmp, 'runner-said'), dir2 = path.join(tmp, 'runner-quiet');
    fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(dir2, { recursive: true });
    const ledgerPath = path.join(dir, 'migrations.json');
    const td = new UserTodoManager({ dataDir: dir, expirySweepMs: 0 });
    const TOK = ['gh', 'p_'].join('') + crypto.randomBytes(18).toString('hex');   // a token in an error line, built at runtime
    let failing = true;
    const M = [{ id: '2099-01-runner-said', run() { if (failing) throw new Error(`the store could not be read (${TOK})\nthe second line`); return { ok: 1 }; } }];
    const said = () => td.forSession('migrations');
    const quiet = { log: () => { }, warn: () => { } };
    const r1 = runMigrations({ ledgerPath, migrations: M, todos: td, ...quiet })[0];
    td.flush();
    const s1 = said(), i1 = s1[0] || {};
    ok(R.FAILED_INBOX_KEY === 'migrations' && r1?.status === 'failed' && s1.length === 1 && i1.origin === 'server' && i1.kind === 'notice' && i1.itemKey === '2099-01-runner-said' && i1.text === 'A data migration failed at startup: 2099-01-runner-said' && gateOf(/Its error: the store could not be read/.test(i1.detail || '')) && gateOf(/it retries at the next start/.test(i1.detail || '')) && !/the second line/.test(i1.detail || '') && i1.i18n?.text?.key === R.FAILED_WORDS?.text && i1.i18n?.source?.key === 'Migrations',
      'a migration that throws ⇒ ONE For-you notice (origin server): the migration, its error\'s FIRST line, «it retries at the next start» — words as structure', { status: r1?.status, n: s1.length, text: i1.text });
    const todosFile = () => (fs.existsSync(path.join(dir, 'user-todos.json')) ? fs.readFileSync(path.join(dir, 'user-todos.json'), 'utf8') : '');
    ok(s1.length === 1 && !JSON.stringify(s1).includes(TOK) && gateOf(todosFile().includes('2099-01-runner-said')) && !todosFile().includes(TOK), '…a token in the error line is masked by the secret-shapes belt — never in the item nor in data/user-todos.json');
    const r2 = runMigrations({ ledgerPath, migrations: M, todos: td, ...quiet })[0];
    ok(r2?.status === 'failed' && said().length === 1 && said()[0]?.id === i1.id, 'a second failing boot ⇒ still ONE item (the same id), never a second', { n: said().length });
    failing = false;
    const r3 = runMigrations({ ledgerPath, migrations: M, todos: td, ...quiet })[0];
    ok(r3?.status === 'ran' && said().length === 0 && td.get(i1.id)?.status === 'done', 'the boot that runs it ⇒ the item is RESOLVED', { status: r3?.status, item: td.get(i1.id)?.status });
    const r4 = runMigrations({ ledgerPath, migrations: [{ id: '2099-01-runner-told', run() { throw Object.assign(new Error('said in its own words'), { told: true }); } }], todos: td, ...quiet })[0];
    ok(r4?.status === 'failed' && said().length === 0, 'a failure the migration already said in its own For-you words (`told`) ⇒ no second item', { status: r4?.status, n: said().length });
    const r5 = runMigrations({ ledgerPath, migrations: [{ id: '2099-01-runner-stepped', run: () => Promise.reject(new Error('a slice failed')) }], todos: td, ...quiet })[0];
    await new Promise((res) => setImmediate(res));
    ok(r5?.status === 'started' && said().length === 1 && said()[0]?.itemKey === '2099-01-runner-stepped', 'a STEPPED migration that rejects ⇒ the same ONE item', { n: said().length });
    let late = null;
    runMigrations({ ledgerPath, migrations: [{ id: '2099-01-runner-stepped', run: () => Promise.resolve({}) }], todos: td, onLate: (x) => { late = x; }, ...quiet });
    for (let i = 0; i < 400 && !late; i++) await new Promise((res) => setTimeout(res, 5));   // (r20215: said behind its line, which is written beside the loop)
    ok(late?.status === 'ran' && said().length === 0, '…and the run of it that ends resolves it', { late: late?.status, n: said().length });
    td.stop();
    const r6 = runMigrations({ ledgerPath: path.join(dir2, 'migrations.json'), migrations: [{ id: '2099-01-runner-device', run() { throw new Error('no'); } }], ...quiet })[0];
    ok(r6?.status === 'failed' && !fs.existsSync(path.join(dir2, 'user-todos.json')), 'no store (a device daemon passes none) ⇒ nothing filed — failed, not recorded, as before', r6);
    const warns = [];
    const r7 = runMigrations({ ledgerPath: path.join(dir2, 'm2.json'), migrations: [{ id: '2099-01-runner-y', run() { throw new Error('no'); } }, { id: '2099-01-runner-z', run() { return null; } }], todos: { add() { throw new Error('the store refused it'); } }, log: () => { }, warn: (l) => warns.push(l) });
    ok(r7.map((x) => x.status).join() === 'failed,ran' && verdictOf(warns.some((l) => /2099-01-runner-y: its For-you notice was not filed — the store refused it/.test(l))), 'a store that refuses the item ⇒ a warn line by name, never a failed boot — the next row still runs', { statuses: r7.map((x) => x.status), warns: warns.length });
    // r4 (review R3-F1): the belt sees the WHOLE line, THEN the cut — a token straddling character 300 was no longer a shape the
    // belt knows once cut first (r3 showed ghp_ + 14 of its 36; 31 of a prefix-free 40). Each: no run of ≥ 6 of it visible
    const { redactSecrets } = require('../src/secret-shapes.js');
    const an = (k, set = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') => Array.from(crypto.randomBytes(k), (b) => set[b % set.length]).join('');
    const visible = (secret, text) => { for (let L = secret.length; L >= 6; L--) for (let s = 0; s + L <= secret.length; s++) if (String(text).includes(secret.slice(s, s + L))) return L; return 0; };
    const dirC = path.join(tmp, 'runner-cut');
    fs.mkdirSync(dirC, { recursive: true });
    const tc = new UserTodoManager({ dataDir: dirC, expirySweepMs: 0 });
    for (const [name, secret, before] of [['ghp_ + 36', ['gh', 'p_'].join('') + an(36), 18], ['a prefix-free 40-char key', an(37) + 'Qz7', 31]]) {
      const id = `2099-01-runner-cut-${before}`;
      const msg = ('the shard could not be read:' + ' .'.repeat(150)).slice(0, 300 - before) + secret + ' — and the rest of that first line\nthe second line';
      const r = runMigrations({ ledgerPath: path.join(dirC, 'migrations.json'), migrations: [{ id, run() { throw new Error(msg); } }], todos: tc, ...quiet })[0];
      tc.flush();
      const it = tc.forSession('migrations').find((x) => x.itemKey === id) || {};
      const blob = JSON.stringify(it) + (fs.existsSync(path.join(dirC, 'user-todos.json')) ? fs.readFileSync(path.join(dirC, 'user-todos.json'), 'utf8') : '');
      const cutFirst = visible(secret, redactSecrets(msg.split('\n')[0].slice(0, 300), { runs: true }).text);   // r3's order — the control
      const line = R.failedLine?.(new Error(msg)) ?? '';
      ok(r?.status === 'failed' && !!it.id && visible(secret, blob) === 0 && visible(secret, line) === 0 && line.length <= 300 && cutFirst >= 8, `a token straddling the 300-char cut (${name}) ⇒ 0 chars of it in the item + data/user-todos.json — the belt sees the whole line, then the cut (r3's order showed ${cutFirst} of ${secret.length})`, { status: r?.status, filed: !!it.id, visible: visible(secret, blob), cutFirst, len: line.length });
    }
    tc.stop();
  }

  // ── THE `migration-failed:` TOAST CARRIES THE BELTED LINE (lane job-secrets-retire r4, review N3): a serverNotice reaches every
  // connected client's screen — a stepped migration's later failure does — so its error is the runner's `failedLine` (the
  // secret-shapes belt over the whole first line, then the cut), as the For-you item's is; only the journal keeps it whole.
  // Every road with a token in the thrown error (built at runtime, never printed): 0 chars of it in the toast ──
  {
    const an = (k, set = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') => Array.from(crypto.randomBytes(k), (b) => set[b % set.length]).join('');
    const visible = (secret, text) => { for (let L = secret.length; L >= 6; L--) for (let s = 0; s + L <= secret.length; s++) if (String(text).includes(secret.slice(s, s + L))) return L; return 0; };
    const TOKN = ['gh', 'p_'].join('') + an(36);
    const hush = async (fn) => {   // the journal lines carry the raw token — kept off this suite's output, counted
      const o = [console.log, console.warn, console.error], said = [];
      console.log = console.warn = console.error = (...a) => said.push(a.join(' '));
      try { await fn(); } finally { [console.log, console.warn, console.error] = o; }
      return said;
    };
    const toastOf = (list, id) => list.filter(([k]) => k === 'migration-failed:' + id).map(([, t]) => String(t)).join('\n');
    const MS = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8').split('\n').filter((l) => l.includes("'migration-failed:'"));
    // B-44f3: the stepped migration's late failure is said through the SAME door as a sync one's (migrations.js sayFailures) — two toast lines, never a third
    ok(MS.length === 2 && verdictOf(MS.every((l) => /failedLine\((e|r\.error)\)/.test(l) && !/\$\{(e\.message|r\.error)\}/.test(l))), `every \`migration-failed:\` toast in src/server/migrations.js (${MS.length}) carries its error through the runner's failedLine — never the raw line`, MS.map((l) => l.trim().slice(0, 100)));
    // (a) the boot's sync failure — the job-secrets one-shot whose own notice the store refused with a token in its words
    const JID = '2026-10-job-secrets-retired';
    const dA = path.join(tmp, 'toast-sync', 'data');
    fs.mkdirSync(dA, { recursive: true });
    fs.writeFileSync(path.join(dA, 'job-secrets.json'), JSON.stringify({ BOT_TOKEN: crypto.randomBytes(12).toString('hex') }), { mode: 0o600 });
    const toastsA = []; let resA = null;
    const saidA = await hush(() => { resA = create({ rootDir: path.dirname(dA), homeDir: scratchHomeDir, serverNotice: (k, t) => toastsA.push([k, t]), userTodos: { add() { throw new Error('the vault section refused it: ' + TOKN); }, flush() { } } }).runLocalMigrations({ only: [JID] }).find((x) => x.id === JID); });
    const tA = toastOf(toastsA, JID);
    ok(resA?.status === 'failed' && gateOf(String(resA?.error).includes(TOKN)) && gateOf(tA.includes(JID)) && gateOf(/the vault section refused it/.test(tA)) && visible(TOKN, tA) === 0 && verdictOf(saidA.some((l) => l.includes(TOKN))),
      'the boot\'s sync failure: a token in the thrown error (the raw r.error carries it) ⇒ 0 chars of it in the `migration-failed:` toast, its id and words kept; the journal keeps the line whole', { status: resA?.status, toast: !!tA, visible: visible(TOKN, tA), journal: saidA.filter((l) => l.includes(TOKN)).length });
    // (b) a STEPPED migration's later failure (onLate — clients are connected by then): the ledger dedup over a shard of repeated
    // rows, through a usageHistory whose dedupShard rejects with a token in its words
    const LID = '2026-10-usage-ledger-dedup';
    const dB = path.join(tmp, 'toast-stepped', 'data');
    fs.mkdirSync(path.join(dB, 'usage-history'), { recursive: true });
    fs.writeFileSync(path.join(dB, 'usage-history', 'events-2026-10.ndjson'), ['{"rid":"r-1"}', '{"rid":"r-1"}', '{"rid":"r-1"}', '{"rid":"r-2"}'].join('\n') + '\n');
    const toastsB = []; let resB = null, tookB = -1;
    const saidB = await hush(async () => {
      resB = create({ rootDir: path.dirname(dB), homeDir: scratchHomeDir, serverNotice: (k, t) => toastsB.push([k, t]), usageHistory: { dedupShard: () => Promise.reject(new Error('the shard could not be rewritten: ' + TOKN)) } }).runLocalMigrations({ only: [LID] }).find((x) => x.id === LID);
      tookB = await waitFact(() => !!toastOf(toastsB, LID));   // r4456 (主开发's word): its fact; its expiry named below, once the hush is over (was a silent 400 × 5 ms)
    });
    if (tookB < 0) ok(false, 'harness: the stepped migration\'s late toast — the state never came within 10 s (the row after it judges nothing)');
    const tB = toastOf(toastsB, LID);
    ok(resB?.status === 'started' && gateOf(tB.includes(LID)) && gateOf(/the shard could not be rewritten/.test(tB)) && visible(TOKN, tB) === 0 && verdictOf(saidB.some((l) => l.includes(TOKN))),
      'a STEPPED migration that rejects after the boot (onLate): 0 chars of the token in its `migration-failed:` toast; the journal keeps the line whole', { status: resB?.status, toast: !!tB, visible: visible(TOKN, tB), journal: saidB.filter((l) => l.includes(TOKN)).length });
    // (c) the grants REARM (data/grants.json deleted after its row ran) whose store refuses with a token: the toast AND ⚙ Diagnostics
    const dC = path.join(tmp, 'toast-rearm', 'data');
    fs.mkdirSync(dC, { recursive: true });
    const refusing = new Proxy({}, { get: (t, k) => (k === 'onDisk' ? () => false : k === 'then' ? undefined : () => { throw new Error('the grants store refused it: ' + TOKN); }) });
    const toastsC = [], diag = []; let resC = null;
    const saidC = await hush(() => { resC = create({ rootDir: path.dirname(dC), homeDir: scratchHomeDir, grants: refusing, note: (l) => diag.push(String(l)), serverNotice: (k, t) => toastsC.push([k, t]) }).grantsStoreBoot(); });
    const tC = toastOf(toastsC, '2026-10-grants-unify');
    ok(resC?.status === 'failed' && gateOf(String(resC?.error).includes(TOKN)) && gateOf(/the grants store refused it/.test(tC)) && gateOf(/rearmed .*FAILED: the grants store refused it/.test(diag.join('\n'))) && visible(TOKN, tC + '\n' + diag.join('\n')) === 0 && verdictOf(saidC.some((l) => l.includes(TOKN))),
      'the grants rearm that fails: 0 chars of the token in its `migration-failed:` toast and its ⚙ Diagnostics line; the journal keeps it whole', { status: resC?.status, toast: !!tC, diag: diag.length, visible: visible(TOKN, tC + diag.join('')), journal: saidC.filter((l) => l.includes(TOKN)).length });
  }
  // lane vault-standing-request r4 (THE ROOT MODEL — 主开发: «a MIGRATION of existing members from one-end to per-scope ends
  // through the shared runner — ledger-keyed, idempotent, a notice if any row cannot be mapped»)
  console.log('2026-10-vault-use-per-scope-ends — a vault-use member\'s scopes carry their own ends; the mark carries over (no vault at boot)');
  {
    const ID = '2026-10-vault-use-per-scope-ends';
    try {
      const VE = require('../src/server/vault-engine.js'), GS = require('../src/server/grants-store.js'), UG = require('../src/server/vault-use-grants.js'), U = require('../src/vault-use-grant.js');
      const root = path.join(tmp, 'vault-per-scope'), dataDir = path.join(root, 'data');
      fs.mkdirSync(dataDir, { recursive: true });
      const vault = VE.create({ dataDir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() {}, warn() {} }, idleTimer: false, register: false, bcast: () => {} });
      await vault.setup(['per', 'scope', 'mig', crypto.randomBytes(4).toString('hex')].join('-'));
      const T0 = Date.now(), END = T0 + 30 * 86400e3;
      const RES = 'secrets:secret:abcdef1234#secret', RES2 = 'secrets:secret:bcdef12345#secret';
      const g = GS.create({ dataDir });
      const marked = (res, e) => ({ ...e, mac: vault.macOf('vault-use', U.canonOf(res, e, [], 0)) });   // the r3b writer's canon (U.canonOf of a one-end member is it verbatim)
      const a = { kind: 'conversation', key: 'cid-a', name: 'A', hosts: ['a.example', '*.amazonaws.com'], toolFor: { '*.amazonaws.com': 'aws' }, commands: [{ program: '/usr/bin/python3', pre: [], arg: '/w/job.py', sha: 'c'.repeat(64), psha: null }], until: END, source: 'card', at: T0 };
      const b = { kind: 'conversation', key: 'cid-b', name: 'B', hosts: ['*.legacy.example'], tool: 'curl' };   // a legacy single `tool`: its mark would move — kept as it is
      g.set('vault-use', RES, { to: [marked(RES, a)], except: [] }, 'test');
      g.set('vault-use', RES2, { to: [marked(RES2, b)], except: [] }, 'test');
      const ug0 = UG.create({ grants: () => g, vault, dataDir, log: () => { } });
      const before = JSON.stringify(ug0.publicFor(RES).to.map((m) => [m.grant || m.id, m.hosts, m.toolFor, m.until, m.commands.length]));   // lane vault-standing-request r11: the grant id rides `grant`
      const notices = [];
      const mm = () => create({ rootDir: root, homeDir: scratchHomeDir, serverNotice: (k, t) => notices.push([k, t]), grants: g });
      const res = mm().runLocalMigrations().find((r) => r.id === ID);
      const stored = g.rowsFor('vault-use', RES)[0].to[0], stored2 = g.rowsFor('vault-use', RES2)[0].to[0];
      const ug = UG.create({ grants: () => g, vault, dataDir, log: () => { } });
      const pub = ug.publicFor(RES).to, after = JSON.stringify(pub.map((m) => [m.grant || m.id, m.hosts, m.toolFor, m.until, m.commands.length]));
      ok(gateOf(res) && res.status === 'ran' && res.report.reshaped === 1 && gateOf(Array.isArray(stored.scopes)) && stored.scopes.length === 3 && gateOf(stored.scopes.every((s) => s.until === END)) && stored.hosts === undefined && stored.until === undefined && stored.mac === marked(RES, a).mac && pub.length === 1 && after === before, 'a one-end member is RESHAPED to its scopes — each with the member\'s end, tool and writer — its mark kept AS IT WAS and still VERIFIED by the writer (the vault reads it held, its hosts, tool, end and command unchanged): no vault at boot', { res: res && res.report, stored, before, after });
      ok(gateOf(Array.isArray(stored2.hosts)) && stored2.scopes === undefined && stored2.tool === 'curl' && ug.publicFor(RES2).to.length === 1 && res.report.kept === 1 && notices.filter(([k]) => k === 'vault-use-per-scope-kept').length === 1 && verdictOf(/1 grant\(s\) could not be given per-host ends/.test((notices.find(([k]) => k === 'vault-use-per-scope-kept') || [])[1] || '')), 'a member that CANNOT be mapped (a legacy single tool — its mark would move) is left as it is, still read as before, and named in ONE notice', { stored2, notices });
      const again = mm().runLocalMigrations().find((r) => r.id === ID);
      const rerun = mm().MIGRATIONS.find((m) => m.id === ID).run();
      ok(again.status === 'already' && rerun.reshaped === 0 && rerun.kept === 1 && JSON.stringify(g.rowsFor('vault-use', RES)[0].to[0]) === JSON.stringify(stored), 'LEDGER-KEYED + IDEMPOTENT: a second boot says already, and the run itself finds nothing left to reshape (the row byte for byte)', { again: again.status, rerun });
      const broken = path.join(tmp, 'vault-per-scope-broken'); fs.mkdirSync(path.join(broken, 'data'), { recursive: true });
      fs.writeFileSync(path.join(broken, 'data', 'grants.json'), '{ not json');
      const rb = create({ rootDir: broken, homeDir: scratchHomeDir, serverNotice: () => { }, grants: GS.create({ dataDir: path.join(broken, 'data') }) }).runLocalMigrations().find((r) => r.id === ID);
      ok(gateOf(rb) && rb.status === 'failed' && gateOf(/could not be read/.test(rb.error)) && !JSON.parse(fs.readFileSync(path.join(broken, 'data', 'migrations.json'), 'utf8')).applied[ID], 'an UNREADABLE grants store fails the run BY NAME — not recorded, retried on the next boot (never «nothing to reshape»)', rb);
    } catch (e) { ok(false, `${ID} threw on this tree (the migration it asks for is missing): ${(e && e.message) || e}`); }
  }
  // ── B-2e7b r1: 2026-11-warmth-derived-current — the ONE rule drops a value equal to its key's CURRENT derivation (trimmed)
  // too; the row runs it once over the stored file. A chosen colour, another key's string and a .374 string's neighbour stay
  {
    const ID = '2026-11-warmth-derived-current';
    const NZ = require('../src/custom-theme-normalize.js');
    const CUR = { ...NZ.DERIVED_WARMTH };
    const r = path.join(tmp, 'warmth-current'); fs.mkdirSync(path.join(r, 'data'), { recursive: true });
    const STORE = { savedSince: { css: { '--bg-window': '#101018', ...CUR, '--warmth-mid': ' var(--blue, #3b82f6) ' }, terminal: {} }, chosen: { css: { '--warmth-fresh': '#00ff88', '--warmth-late': 'var(--red)' }, terminal: {} } };
    fs.writeFileSync(path.join(r, 'data', 'custom-themes.json'), JSON.stringify(STORE, null, 2));
    let res = null, doc = null;
    try { res = create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID); doc = JSON.parse(fs.readFileSync(path.join(r, 'data', 'custom-themes.json'), 'utf8')); } catch (e) { res = { status: 'threw', error: (e && e.message) || String(e) }; }
    ok(gateOf(res) && res.status === 'ran' && gateOf(doc) && gateOf(Object.keys(CUR).every((k) => !(k in doc.savedSince.css))) && doc.savedSince.css['--bg-window'] === '#101018',
      `${ID}: a theme saved since the r5 ramp loses the five CURRENT derivation strings (a padded copy too) — the theme keeps deriving; its other rows stay`, { res, css: doc && doc.savedSince.css });
    ok(gateOf(doc) && doc.chosen.css['--warmth-fresh'] === '#00ff88' && doc.chosen.css['--warmth-late'] === 'var(--red)', '…a chosen colour and ANOTHER key\'s derivation string are the person\'s — kept', doc && doc.chosen.css);
    const NSRC = fs.readFileSync(path.join(REPO_ROOT, 'src/custom-theme-normalize.js'), 'utf8');
    const CURRULE = " || (typeof v === 'string' && v.trim() === DERIVED_WARMTH[k])";
    ok(NSRC.split(CURRULE).length === 2, 'ANCHOR: the current-derivation rule, spelled once');
    const MN = mutantCopies('theme-normalize', REPO_ROOT).load('src/custom-theme-normalize.js', editAnchor(NSRC, CURRULE, '', "src/custom-theme-normalize.js"), 'superseded-only');
    const mres = MN.normalizeCustomThemes(STORE);
    ok(!(mres.dropped && mres.dropped.savedSince), 'CONTROL RED: the release\'s rule (the .374 strings only) keeps every current string — the next derivation change needs another migration', mres.dropped);
  }
  // ── 2026-11-warmth-ramp-derived (lane cache-warmth-ramp r2, q-059 r5): a custom theme saved on .374 froze the OLD warmth
  // derivation strings (the editor seeded each «Cache warmth» row with it); its injected rule outranks style.css's raw-hue
  // derivation. Each of the five keys whose value byte-equals ITS .374 string is dropped; anything else is the person's ──
  {
    const ID = '2026-11-warmth-ramp-derived';
    const OLD = { '--warmth-fresh': 'var(--ok-text)', '--warmth-mid': 'var(--accent)', '--warmth-late': 'var(--warn-text)', '--warmth-critical': 'var(--bad-text)', '--warmth-expired': 'var(--border)' };
    const STORE = {
      saved374: { css: { '--bg-window': '#101018', ...OLD, '--text': '#eeeeee' }, terminal: { background: '#000000' } },   // saved from a built-in base on .374: all five frozen
      mine: { css: { '--warmth-fresh': '#00ff88', '--warmth-mid': 'var(--ok-text)', '--warmth-late': 'var(--warn-text) ', '--warmth-critical': 'var(--bad-text)' }, terminal: {} },   // a colour, ANOTHER key's string, a trailing space — and one equal
      before374: { css: { '--accent': '#ff00ff' }, terminal: {} },   // saved before .374: no warmth row at all
      broken: 'not a theme', nocss: { terminal: {} }, listcss: { css: ['--warmth-mid', 'var(--accent)'] },
    };
    const rootOf = (tag, store) => { const r = path.join(tmp, 'warmth-ramp-' + tag); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); if (store !== undefined) fs.writeFileSync(path.join(r, 'data', 'custom-themes.json'), typeof store === 'string' ? store : JSON.stringify(store, null, 2), { mode: 0o600 }); return r; };
    const fileOf = (r) => path.join(r, 'data', 'custom-themes.json');
    const notices = [];
    const boot = (r) => create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: (k, t) => notices.push([k, t]) }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID);
    const rowOf = (r) => create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { } }).MIGRATIONS.find((x) => x.id === ID);
    let r1 = null, res = null, doc = null;
    try { r1 = rootOf('main', STORE); res = boot(r1); doc = JSON.parse(fs.readFileSync(fileOf(r1), 'utf8')); } catch (e) { res = { status: 'threw', error: (e && e.message) || String(e) }; }
    const rep = (res && res.report) || {};
    ok(gateOf(res) && res.status === 'ran' && rep.store === 'rewritten' && rep.themes === 6, `${ID}: the row runs at boot over data/custom-themes.json and rewrites it (RED on 749aa7bf9: there is no such row)`, res);
    ok(gateOf(doc) && gateOf(Object.keys(OLD).every((k) => !(k in doc.saved374.css))) && doc.saved374.css['--bg-window'] === '#101018' && doc.saved374.css['--text'] === '#eeeeee' && doc.saved374.terminal.background === '#000000'
      && JSON.stringify(rep.dropped && rep.dropped.saved374) === JSON.stringify(Object.keys(OLD)), 'EQUAL ⇒ DROPPED: a theme saved on .374 loses all five frozen strings (the derivation applies); its other rows and its terminal stay', doc && doc.saved374);
    ok(gateOf(doc) && doc.mine.css['--warmth-fresh'] === '#00ff88' && doc.mine.css['--warmth-mid'] === 'var(--ok-text)' && doc.mine.css['--warmth-late'] === 'var(--warn-text) ' && !('--warmth-critical' in doc.mine.css) && rep.kept === 3
      && JSON.stringify(rep.dropped && rep.dropped.mine) === '["--warmth-critical"]', 'DIFFERENT ⇒ KEPT: a colour, another key\'s .374 string and a value with a trailing space are the person\'s; only the byte-equal one goes', doc && { mine: doc.mine.css, kept: rep.kept });
    const ran = !!(res && res.status === 'ran');   // the legs below judge a run that HAPPENED (on a tree without the row they are red, never vacuous)
    ok(gateOf(ran) && gateOf(doc) && JSON.stringify(doc.before374) === JSON.stringify(STORE.before374) && !(rep.dropped && rep.dropped.before374), 'ABSENT ⇒ UNTOUCHED: a theme with no warmth rows is byte-for-byte what it was', doc && doc.before374);
    ok(gateOf(doc) && doc.broken === 'not a theme' && JSON.stringify(doc.nocss) === '{"terminal":{}}' && JSON.stringify(doc.listcss) === JSON.stringify(STORE.listcss) && JSON.stringify(rep.skipped) === '["broken","nocss","listcss"]',
      'NOT AN OBJECT ⇒ SKIPPED, SAID: a theme that is not an object, one with no css, one whose css is a list — each kept as it was and named in the report', rep.skipped);
    let led = null; try { led = JSON.parse(fs.readFileSync(path.join(r1, 'data', 'migrations.json'), 'utf8')); } catch { }
    ok(gateOf(led) && typeof led.applied[ID] === 'number' && gateOf(led.reports) && gateOf(led.reports[ID]) && JSON.stringify(led.reports[ID].dropped) === JSON.stringify(rep.dropped),
      'THE LEDGER: data/migrations.json stamps the id and keeps the report (every dropped key by theme — the archive; the values are the five .374 constants)', led && led.reports && led.reports[ID]);
    let mode = null; try { mode = fs.statSync(fileOf(r1)).mode & 0o777; } catch { }
    ok(gateOf(ran) && rep.store === 'rewritten' && mode === 0o600 && fs.readFileSync(fileOf(r1), 'utf8') === JSON.stringify(doc, null, 2) && !fs.readdirSync(path.join(r1, 'data')).some((f) => f.includes('.tmp')), 'ATOMIC: written whole as the route writes it (2-space JSON), the file\'s mode kept, no tmp left behind', { mode });
    ok(gateOf(ran) && notices.length === 0 && !fs.existsSync(path.join(r1, 'data', 'user-todos.json')), 'NOTHING IS SAID to the person: no notice, no For-you item (nothing they chose changed)', notices);
    let again = null, rerun = null, before = null, after = null;
    try { before = fs.readFileSync(fileOf(r1), 'utf8'); again = boot(r1); rerun = rowOf(r1).run(); after = fs.readFileSync(fileOf(r1), 'utf8'); } catch (e) { again = { status: 'threw', error: e.message }; }
    ok(gateOf(again) && again.status === 'already' && gateOf(rerun) && rerun.store === 'untouched' && JSON.stringify(rerun.dropped) === '{}' && rerun.kept === 3 && before === after,
      'IDEMPOTENT: a second boot answers `already`; the row run again by hand changes nothing (untouched, the store byte-identical)', { again, rerun });
    // a TORN first run: the store is computed whole and written once, so a throw anywhere before the rename (after the first
    // theme or the last) leaves the file as it was — planted here at the rename itself, the last instant it can tear
    const r2 = rootOf('torn', STORE), text0 = fs.readFileSync(fileOf(r2), 'utf8');
    const realRename = fs.renameSync;
    let torn = null;
    fs.renameSync = (a, b) => { if (String(b).endsWith('custom-themes.json')) throw new Error('ENOSPC: planted — the disk filled at the rename'); return realRename(a, b); };
    try { torn = boot(r2); } catch (e) { torn = { status: 'threw', error: e.message }; } finally { fs.renameSync = realRename; }
    let led2 = null; try { led2 = JSON.parse(fs.readFileSync(path.join(r2, 'data', 'migrations.json'), 'utf8')); } catch { }
    ok(gateOf(torn) && torn.status === 'failed' && gateOf(/planted/.test(torn.error || '')) && fs.readFileSync(fileOf(r2), 'utf8') === text0 && !(led2 && led2.applied && led2.applied[ID]) && !fs.readdirSync(path.join(r2, 'data')).some((f) => f.includes('.tmp')),
      'A TORN FIRST RUN fails loudly, records nothing and leaves the store byte-identical with no tmp behind (the runner retries next boot)', torn);
    let retry = null; try { retry = boot(r2); } catch (e) { retry = { status: 'threw', error: e.message }; }
    ok(gateOf(retry) && retry.status === 'ran' && fs.readFileSync(fileOf(r2), 'utf8') === fs.readFileSync(fileOf(r1), 'utf8'), '…and THE RETRY CONVERGES: the next boot writes exactly what an untorn run wrote', retry);
    // torn the other way: the write landed, the process died before the runner stamped the ledger ⇒ the next boot runs it again
    const r3 = rootOf('late', STORE);
    let lateRes = null; try { rowOf(r3).run(); lateRes = boot(r3); } catch (e) { lateRes = { status: 'threw', error: e.message }; }
    ok(gateOf(lateRes) && lateRes.status === 'ran' && lateRes.report.store === 'untouched' && fs.readFileSync(fileOf(r3), 'utf8') === fs.readFileSync(fileOf(r1), 'utf8'),
      '…and a run whose write landed but whose ledger stamp did not: the next boot finds nothing left to drop and records it', lateRes);
    const ra = rootOf('absent'), ru = rootOf('unparseable', '{ not json');
    let absent = null, unp = null; try { absent = boot(ra); unp = boot(ru); } catch (e) { absent = absent || { status: 'threw', error: e.message }; }
    // B-225b R9 (the persistence holds): a store that is not the set is HELD — the migration THROWS by name, never rewrites it, and is
    // NOT recorded: it runs again at the next start (the release recorded «unparseable» as done, for good, over a file it never read)
    ok(gateOf(absent) && absent.status === 'ran' && absent.report.store === 'absent' && !fs.existsSync(fileOf(ra)) && gateOf(unp) && unp.status === 'failed' && gateOf(/custom-themes\.json could not be read \(damaged/.test(unp.error || '')) && fs.readFileSync(fileOf(ru), 'utf8') === '{ not json',
      'no store ⇒ none made (recorded); a store that is not the set ⇒ never rewritten, the migration fails BY NAME and is not recorded (it runs again at the next start)', { absent, unp });

    // r3 (the acceptance of 3ba074455): ① a by-name map is PROTOTYPE-LESS — themes named `constructor`, `__proto__` and
    // `toString` beside an ordinary one are rewritten like any other (an Object accumulator threw on `constructor` before the
    // write, and `out.__proto__ = theme` set a prototype instead of keeping the theme)
    {
      const row = (n) => `{"css": {"--bg-window": "#0${n}0${n}0${n}", "--warmth-fresh": "var(--ok-text)", "--warmth-mid": "var(--accent)", "--warmth-late": "var(--warn-text)", "--warmth-critical": "var(--bad-text)", "--warmth-expired": "var(--border)"}, "terminal": {}}`;
      const NAMES = ['constructor', '__proto__', 'toString', 'ordinary'];
      const rp = rootOf('proto', `{${NAMES.map((n, i) => `"${n}": ${row(i + 1)}`).join(', ')}}`);
      let rpr = null, back = null;
      try { rpr = boot(rp); back = JSON.parse(fs.readFileSync(fileOf(rp), 'utf8')); } catch (e) { rpr = rpr || { status: 'threw', error: (e && e.message) || String(e) }; }
      const ownOf = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
      const fixed = (n, i) => ownOf(back, n) && ownOf(back[n], 'css') && Object.keys(back[n].css).join(',') === '--bg-window' && back[n].css['--bg-window'] === `#0${i + 1}0${i + 1}0${i + 1}`;
      ok(gateOf(rpr) && rpr.status === 'ran' && gateOf(rpr.report) && rpr.report.store === 'rewritten' && gateOf(NAMES.every(fixed)) && Object.keys(rpr.report.dropped).sort().join(',') === [...NAMES].sort().join(','),
        'r3 PROTOTYPE NAMES: themes named constructor / __proto__ / toString beside an ordinary one — all four rewritten (the five strings gone, their own row kept), none thrown (RED on 3ba074455: `dropped[name].push` threw on constructor)', rpr && (rpr.error || rpr.report));
      let nz = {};   // a tree without the ONE rule (3ba074455) reds the leg by name, never the suite
      try { nz = require('../src/custom-theme-normalize.js').normalizeCustomThemes(JSON.parse(`{"__proto__": ${row(9)}}`)); } catch (e) { nz = { error: (e && e.message) || String(e) }; }
      ok(!nz.error && Object.getPrototypeOf(nz.dropped) === null && Object.getPrototypeOf(nz.doc) === null && Object.keys(nz.doc).join(',') === '__proto__' && Object.keys(nz.doc.__proto__.css).join(',') === '--bg-window',
        '…the ONE rule (src/custom-theme-normalize.js) builds every by-name map prototype-less: a `__proto__` theme stays a theme, never a prototype', nz.error || Object.keys(nz.doc || {}));
    }
    // ③ «WRITE ONLY WHEN SOMETHING DROPPED», pinned by the FILE, not the report's label: zero themes / no css / none of the five
    // keys ⇒ the same inode and the same mtime (the mtime set in the past first, so a rewrite in the same instant still shows)
    {
      const PAST = new Date('2020-01-02T03:04:05Z');
      const statOf = (f) => { const st = fs.statSync(f); return { ino: st.ino, mtimeMs: st.mtimeMs }; };
      const same = (a, b) => a.ino === b.ino && a.mtimeMs === b.mtimeMs;
      const shapes = { zero: {}, nocss: { a: { terminal: {} }, b: 'not a theme' }, nofive: { a: { css: { '--accent': '#ff00ff', '--warmth-fresh': '#00ff88' }, terminal: {} } } };
      const seen = {};
      for (const [tag, store] of Object.entries(shapes)) {
        const r = rootOf('pin-' + tag, store); fs.utimesSync(fileOf(r), PAST, PAST);
        const a = statOf(fileOf(r)); let res = null; try { res = boot(r); } catch (e) { res = { status: 'threw', error: e.message }; }
        seen[tag] = { status: res && res.status, store: res && res.report && res.report.store, same: same(a, statOf(fileOf(r))) };
      }
      ok(verdictOf(Object.values(seen).every((x) => x.status === 'ran' && x.store === 'untouched' && x.same)),
        'r3 WRITE PIN: zero themes / no css / none of the five keys ⇒ the run is recorded and the store keeps its inode AND its mtime (never rewritten)', seen);
      const rc = rootOf('pin-control', { a: { css: { '--accent': '#ff00ff' }, terminal: {} } }); fs.utimesSync(fileOf(rc), PAST, PAST);
      const c0 = statOf(fileOf(rc)), tmpc = fileOf(rc) + '.ctl'; fs.writeFileSync(tmpc, fs.readFileSync(fileOf(rc))); fs.renameSync(tmpc, fileOf(rc));
      ok(!same(c0, statOf(fileOf(rc))), '…CONTROL: the same bytes rewritten the migration\'s way (tmp + rename) change the inode — the pin sees a rewrite that changes no byte');
    }
    // ② THE OTHER WRITER: the store's ONE writer (persistence.js writeCustomThemes — the config import and the POST save) drops a
    // superseded value with the same rule — an import of a bundle exported on .374 after the one-shot is stamped is dropped AT THE DOOR
    {
      const express = require('express'), http = (await import('node:http')).default;
      delete require.cache[require.resolve('../src/routes/persistence.js')];   // a FRESH router: an earlier leg set the shared one up on its own data dir
      const PR = require('../src/routes/persistence.js');
      const rw = rootOf('writer'), D = path.join(rw, 'data');
      PR.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => {} });
      const app = express(); app.use(express.json({ limit: '2mb' })); app.use(PR.router);
      const srv = await new Promise((r) => { const x = app.listen(0, '127.0.0.1', () => r(x)); });
      const req = (method, p, body) => new Promise((r) => { const q = http.request({ host: '127.0.0.1', port: srv.address().port, method, path: p, headers: { 'sec-fetch-site': 'same-origin', 'Content-Type': 'application/json' } }, (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => r({ status: res.statusCode, body: b })); }); q.on('error', (e) => r({ status: 0, body: e.message })); q.end(JSON.stringify(body)); });
      const stored = () => { try { return JSON.parse(fs.readFileSync(fileOf(rw), 'utf8')); } catch { return null; } };
      try {
        const bundle = { exported374: { css: { '--bg-window': '#101018', ...OLD, '--text': '#eeeeee' }, terminal: { background: '#000000' } }, theirs: { css: { '--warmth-mid': '#3366ff', '--accent': '#ff00ff' }, terminal: {} } };
        const im = await req('POST', '/api/config/import', { file: { app: 'vibespace-config', sections: { customThemes: bundle } }, sections: ['customThemes'] });
        const s1 = stored();
        ok(im.status === 200 && gateOf(s1) && gateOf(Object.keys(OLD).every((k) => !(k in s1.exported374.css))) && JSON.stringify(s1.exported374.css) === '{"--bg-window":"#101018","--text":"#eeeeee"}' && JSON.stringify(s1.exported374.terminal) === '{"background":"#000000"}'
          && JSON.stringify(s1.theirs) === JSON.stringify(bundle.theirs),
          'r3 THE IMPORT DOOR: a bundle exported on .374 (the five strings) imported AFTER the one-shot ⇒ dropped at the store\'s one writer; its other rows and the other theme byte-identical (RED on 3ba074455: written back frozen)', { status: im.status, body: im.body.slice(0, 200), files: fs.readdirSync(D), s1 });
        const sv = await req('POST', '/api/custom-themes', { name: 'Saved', css: { '--bg-window': '#202020', '--warmth-fresh': 'var(--ok-text)', '--warmth-expired': 'var(--border)', '--warmth-late': '#ffaa00' }, terminal: {} });
        const s2 = stored(), got = await req('GET', '/api/custom-themes');
        let served = null; try { served = JSON.parse(got.body); } catch { }
        ok(sv.status === 200 && gateOf(s2) && JSON.stringify(s2.Saved.css) === '{"--bg-window":"#202020","--warmth-late":"#ffaa00"}' && gateOf(served) && JSON.stringify(served.Saved.css) === JSON.stringify(s2.Saved.css) && JSON.stringify(s2.theirs) === JSON.stringify(bundle.theirs),
          'r3 THE SAVE ROAD: a POST save carrying .374 strings (an old tab) ⇒ dropped at the same writer — on disk AND in what GET serves; the person\'s #ffaa00 and the other themes untouched (RED on 3ba074455)', { status: sv.status, saved: s2 && s2.Saved, served: served && served.Saved });
      } finally { await new Promise((r) => srv.close(r)); }
    }
  }
  // ── 2026-11-cloak-to-plugin (lane engine-spi-egress L3): CloakBrowser leaves the core — what an instance holds of it moves ONCE
  // to the plugin `vibespace.cloak-browser`: the profiles (their seeds into the plugin's seeds.json, merged), the two path facts and
  // the site list into the plugin's rows (never over a value the plugin holds), a running CloakBrowser marked for the keeper to end
  // by identity, an open proposal closed, ONE notice — and nothing at all for an instance that never ran it. Every leg reads `?.`
  // so a tree without the migration is RED leg by leg, never one throw. ──
  {
    console.log('2026-11-cloak-to-plugin');
    const ID = '2026-11-cloak-to-plugin', PID = 'vibespace.cloak-browser';
    const EXE = `plugin.${PID}.executablePath`, SITES = `plugin.${PID}.egressAllowlist`;
    const { UserTodoManager } = require('../src/user-todos.js');
    const Kmod = require('../src/server/browser-keeper.js');
    const MW = (() => { try { return require('../src/server/migrations.js').CLOAK_PLUGIN_WORDS || {}; } catch { return {}; } })();
    const quiet = { log() { }, warn() { }, error() { } };
    const GONE_PID = 2147483000; // never a live pid (pid_max is far below)
    const prof = (n, label, x = {}) => ({ id: `bp-0000c0${n}`, label, dir: `/x/c2p/${n}`, provider: 'chromium', owner: { kind: 'instance', id: null }, sharing: 'owner', fingerprintSeed: null, defaultBackend: null, lastBackend: null, createdAt: 1, ...x });
    const proposal = (itemId = null) => ({ id: 'bl-0000c001', url: 'https://bank.example/login', host: 'bank.example', why: 'sign-in-refused', by: 'agent', tier: 2, browserKey: 'bk-0000c001', at: 1,
      proposal: { id: 'bl-0000c001', backend: 'cloak', site: 'bank.example', url: 'https://bank.example/login', install: 'needed', installWhy: null, installBytes: 100000000, plan: { kind: 'switch', profileId: 'bp-0000c0a4', profileLabel: 'Other', confirm: false, others: 0 }, state: 'open', by: 'agent', at: 1, decided: null, outcome: null, progress: null, told: false, digest: 'pd-00000000', itemId } });
    const world = (x = {}) => ({ version: 1, profiles: [
      prof('a1', 'Bank', { provider: 'cloak', fingerprintSeed: 17 }),
      prof('a2', 'Shop', { provider: 'cloak', fingerprintSeed: 99, defaultBackend: 'cloak' }),
      prof('a3', 'Plain', { defaultBackend: 'cloak', lastBackend: 'cloak' }),
      prof('a4', 'Other'),
    ], leases: [], browsers: {
      'bp-0000c0a1': { profileId: 'bp-0000c0a1', ns: 'vs-bp-0000c0a1', pid: GONE_PID, starttime: 1, state: 'ready', hostId: null, external: false, egress: { port: 41999, cloak: true } },
      'bp-0000c0a2': { profileId: 'bp-0000c0a2', ns: 'vs-bp-0000c0a2', pid: GONE_PID - 1, starttime: 1, state: 'stopped', hostId: null, external: false },
    }, seats: { cloak: { tier: 'free', total: 1, at: 1, source: 'none' } }, majors: { cloak: { major: 146, at: 1 }, chromium: { major: 150, at: 1 } }, blocked: [proposal(x.itemId || null)] });
    const seedC = (name, { reg, settings, seeds, integrations, download = false } = {}) => {
      const root = path.join(tmp, 'c2p-' + name), dataDir = path.join(root, 'data'); fs.mkdirSync(dataDir, { recursive: true });
      const sp = path.join(dataDir, 'plugins-state', PID, 'seeds.json');
      if (reg !== undefined) fs.writeFileSync(path.join(dataDir, 'browser-profiles.json'), typeof reg === 'string' ? reg : JSON.stringify(reg), { mode: 0o600 });
      if (settings !== undefined) fs.writeFileSync(path.join(dataDir, 'settings.json'), typeof settings === 'string' ? settings : JSON.stringify(settings, null, 2));
      if (seeds !== undefined) { fs.mkdirSync(path.dirname(sp), { recursive: true }); fs.writeFileSync(sp, typeof seeds === 'string' ? seeds : JSON.stringify(seeds), { mode: 0o600 }); }
      if (integrations !== undefined) fs.writeFileSync(path.join(dataDir, 'integrations.json'), JSON.stringify(integrations));
      const dl = path.join(dataDir, 'browser-tools', 'cloak-cache', 'chromium-146.0.7680.177.5', 'chrome');
      if (download) { fs.mkdirSync(path.dirname(dl), { recursive: true }); fs.writeFileSync(dl, '#!/bin/sh\n', { mode: 0o755 }); }
      const J = (f) => { try { return JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')); } catch { return null; } };
      const B = (f) => { try { return fs.readFileSync(path.join(dataDir, f), 'utf8'); } catch { return null; } };
      const ledger = () => J('migrations.json') || { applied: {} };
      return { root, dataDir, dl, J, B, ledger, seedsFile: sp, seeds: () => { try { return JSON.parse(fs.readFileSync(sp, 'utf8')); } catch { return null; } }, archive: path.join(dataDir, 'archive', ID + '.json') };
    };
    const boot = (w, opts = {}) => create({ rootDir: w.root, homeDir: scratchHomeDir, serverNotice: () => { }, ...opts }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID);
    const notes = (store) => store.forSession('browser').filter((i) => i.itemKey === ID);
    const MIGM = require('../src/server/migrations.js');
    /** round 3: a boot whose row may run STEPPED (its proof streams the download's hash): waits for the gate the keeper's boot waits
     *  for, then answers what the ledger recorded (`stepped: true`) — a synchronous row answers as boot() does */
    const bootA = async (w, opts = {}, mod = MIGM) => {
      let no = false; const r = mod.create({ rootDir: w.root, homeDir: scratchHomeDir, ...opts, serverNotice: (k, ...a) => { if (k === 'migration-failed:' + ID) no = true; if (opts.serverNotice) opts.serverNotice(k, ...a); } }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID);
      if (!r || r.status !== 'started') return r;
      await (mod.beforeBrowserBoot ? mod.beforeBrowserBoot() : Promise.resolve());
      for (let i = 0; i < 600 && !no && !(w.ledger().applied || {})[ID]; i++) await new Promise((x) => setTimeout(x, 5));   // (r20215: its line is written beside the loop)
      const l = w.ledger();
      return { id: ID, status: (l.applied || {})[ID] ? 'ran' : 'failed', report: (l.reports || {})[ID], stepped: true };
    };
    ok(verdictOf(create({ rootDir: tmp, homeDir: scratchHomeDir, serverNotice: () => { } }).MIGRATIONS.some((m) => m.id === ID)), `the registry carries ${ID} (append-only, dated)`);
    // M1 THE WORLD — two CloakBrowser profiles (seeds 17 / 99), a running one with the old proxy shape, the program path + the site list,
    // a chromium profile CloakBrowser was made the default of, an open proposal with its For-you Approve, a stored licence key — through
    // the LIVE keeper and the LIVE inbox store (what the boot hands in)
    const LIC = 'lic-' + crypto.randomBytes(9).toString('hex');
    const w1 = seedC('world', { reg: world(), settings: { 'browser.cloak.executablePath': '/opt/cloak/chrome', 'browser.cloak.egressAllowlist': 'bank.example, .shop.example', 'browser.headed': true }, integrations: { integrations: { cloak: { values: { licenseKey: LIC }, clusterKey: null } } } });
    const live1 = new UserTodoManager({ dataDir: w1.dataDir, expirySweepMs: 0 });
    const item1 = live1.add('bk-0000c001', { text: 'The agent proposes switching its browser to CloakBrowser (bank.example refused it)', kind: 'action', urgency: 'high', by: 'agent', origin: 'browser', action: { type: 'browser-proposal', id: 'bl-0000c001', shown: 'pd-00000000' } });
    { const d = world({ itemId: item1.id }); fs.writeFileSync(path.join(w1.dataDir, 'browser-profiles.json'), JSON.stringify(d), { mode: 0o600 }); }
    const K1 = Kmod.create({ dataDir: w1.dataDir, homeDir: scratchHomeDir, install: false, log: quiet }); K1.list();
    const r1 = boot(w1, { browserKeeper: () => K1, userTodos: live1 });
    const reg1 = K1._reg(), P1 = (n) => reg1.profiles.find((p) => p.id === `bp-0000c0${n}`) || {};
    ok(r1?.status === 'ran' && r1?.report?.via === 'keeper', 'M1 ran THROUGH the live keeper (it holds the registry in memory and saves it whole)', r1);
    ok(gateOf(['a1', 'a2'].every((n) => P1(n).provider === 'chromium' && JSON.stringify(P1(n).browser) === JSON.stringify({ kind: 'plugin', id: PID }) && P1(n).fingerprintSeed === null)) && P1('a4').provider === 'chromium' && P1('a4').browser === undefined,
      'M1 every CloakBrowser profile is chromium with the plugin as its build — its seed off the record (it is in the plugin\'s table); another profile untouched', { a1: P1('a1'), a4: P1('a4') });
    const sd1 = w1.seeds(), sdMode = fs.existsSync(w1.seedsFile) ? fs.statSync(w1.seedsFile).mode & 0o777 : null;
    ok(gateOf(sd1) && sd1['bp-0000c0a1'] === 17 && sd1['bp-0000c0a2'] === 99 && Object.keys(sd1).length === 2 && sdMode === 0o600, 'M1 the seeds are in the plugin\'s seeds.json {profile: seed} (0600) — the same fingerprint at its next start', { sd1, sdMode });
    const st1 = w1.J('settings.json') || {};
    ok(st1[EXE] === '/opt/cloak/chrome' && st1[SITES] === 'bank.example, .shop.example' && !('browser.cloak.executablePath' in st1) && !('browser.cloak.egressAllowlist' in st1) && st1['browser.headed'] === true,
      'M1 the program path (verbatim) and the site list are the plugin\'s rows; both old keys are gone; every other setting kept', st1);
    const b1 = reg1.browsers['bp-0000c0a1'] || {}, b2 = reg1.browsers['bp-0000c0a2'] || {};
    ok(gateOf(b1.endAtBoot) && b1.endAtBoot.why === MW.closed && b1.endAtBoot.by === ID && !('egress' in b1) && !b2.endAtBoot,
      'M1 the RUNNING CloakBrowser is marked for the keeper to end at its boot (the migration\'s words), its old proxy shape dropped; a stopped one is not marked', { b1, b2 });
    ok(P1('a2').defaultBackend === null && P1('a3').defaultBackend === null && P1('a3').lastBackend === 'cloak' && !reg1.seats.cloak && !reg1.majors.cloak && gateOf(reg1.majors.chromium) && reg1.majors.chromium.major === 150,
      'M1/M11 a defaultBackend of CloakBrowser is cleared on EVERY profile (a chromium one too — the history field lastBackend stays); its seat and Chromium-major readings dropped, chromium\'s kept', { a3: P1('a3'), seats: reg1.seats, majors: reg1.majors });
    const pr1 = ((reg1.blocked || []).find((b) => b.id === 'bl-0000c001') || {}).proposal || {};
    const it1 = live1.get(item1.id) || {};
    ok(pr1.state === 'unavailable' && gateOf(pr1.plan) && pr1.plan.kind === 'none' && pr1.install === 'unavailable' && !('installBytes' in pr1) && it1.status === 'dismissed',
      'M10 an open proposal to switch to CloakBrowser is re-judged UNAVAILABLE (nothing to approve) and its For-you Approve is closed', { pr1, item: it1.status });
    const n1 = notes(live1), x1 = n1[0] || {};
    const det1 = String(x1.detail || '');
    ok(n1.length === 1 && x1.origin === 'browser' && x1.kind === 'notice' && x1.status === 'open' && x1.text === 'CloakBrowser now installs as a plugin — ⚙ → Plugins → Install plugin…',
      'M1 ONE For-you notice (origin browser): «CloakBrowser now installs as a plugin — ⚙ → Plugins → Install plugin…»', x1);
    ok(gateOf(/^2 browser profile\(s\) ran CloakBrowser: Bank, Shop\./m.test(det1)) && gateOf(/^1 of them were running and were closed at the update/m.test(det1)) && gateOf(/program path was carried/.test(det1)) && gateOf(/site list was carried/.test(det1)) && gateOf(/^1 open proposal\(s\) to switch/m.test(det1)) && gateOf(/licence key is no longer used/.test(det1)) && !det1.includes(LIC),
      '…its lines say what moved: the profiles by name, the one closed, the path and the list carried, the proposal closed, the licence key unused (its value never shown)', det1);
    ok(gateOf(Array.isArray(x1.i18n?.detail)) && x1.i18n.detail.length === 6 && x1.i18n?.text?.key === MW.text && x1.i18n?.source?.key === 'Agent browser', '…and its words ride as structure (the client says them in zh / ja)', x1.i18n);
    const arch1 = (() => { try { return fs.readFileSync(w1.archive, 'utf8'); } catch { return ''; } })(), archMode = fs.existsSync(w1.archive) ? fs.statSync(w1.archive).mode & 0o777 : null;
    ok(gateOf(arch1.includes('"bp-0000c0a1"')) && gateOf(arch1.includes('/opt/cloak/chrome')) && gateOf(arch1.includes('"seed": 17')) && archMode === 0o600 && !arch1.includes(LIC) && w1.J('integrations.json')?.integrations?.cloak?.values?.licenseKey === LIC,
      'M1 the report is archived (data/archive/2026-11-cloak-to-plugin.json, 0600: the profiles, their seeds, the old values) — the licence key NEVER copied, left where it is', { archMode, hasLic: arch1.includes(LIC) });
    ok((w1.J('browser-profiles.json')?.profiles || []).filter((p) => p.provider === 'cloak').length === 0, 'M1 the keeper\'s own save put it on disk (no profile on CloakBrowser in the file)');
    // …the keeper's FIRST BOOT of the new version ends the marked record by identity (its pid is gone here: nothing to signal) and says why
    K1.shutdown();
    const K1b = Kmod.create({ dataDir: w1.dataDir, homeDir: scratchHomeDir, install: false, log: quiet, daemonTable: async () => [], endIdentity: async () => 'ended' });
    await K1b.boot();
    const e1 = K1b._reg().browsers['bp-0000c0a1'] || {};
    ok(e1.state === 'stopped' && !e1.endAtBoot && gateOf(/closed at the update: it ran CloakBrowser, which is now a plugin — ended at the update \(gone\)/.test(e1.lastError || '')) && verdictOf(/closed at the update/.test(e1.note || '')),
      'M1 the next keeper boot ENDS the marked record (never adopted): stopped, the mark gone, its row says why', e1);
    let ed1 = null; try { ed1 = K1b.updateProfile('bp-0000c0a3', { label: 'Plain renamed' }); } catch (e) { ed1 = { error: e.code || e.message }; }
    ok(gateOf(ed1) && !ed1.error && (K1b.profile('bp-0000c0a3') || {}).label === 'Plain renamed', 'M11 the chromium profile CloakBrowser was the default of still edits (a rename answers ok)', ed1);
    K1b.shutdown(); live1.stop();
    // M2 no program path set; VibeSpace's earlier download is there ⇒ THAT FILE, where it is (no rename, no receipt)
    const w2 = seedC('download', { reg: world(), settings: { 'browser.cloak.egressAllowlist': '' }, download: true });
    const t2 = new UserTodoManager({ dataDir: w2.dataDir, expirySweepMs: 0 });
    const seam2 = (() => { const sha = crypto.createHash('sha256').update(fs.readFileSync(w2.dl)).digest('hex'); fs.writeFileSync(path.join(w2.dataDir, 'browser-tools', 'cloak-installed.json'), JSON.stringify({ chromium: '146.0.7680.177.5', sha256: sha, path: 'cloak-cache/chromium-146.0.7680.177.5/chrome', at: 1 })); return { cloakMeasured: { chromium: '146.0.7680.177.5', sha256: sha } }; })(); // its install proof (round 2: law A)
    const r2 = await bootA(w2, { userTodos: t2, ...seam2 });
    const st2 = w2.J('settings.json') || {}, d2 = String((notes(t2)[0] || {}).detail || '');
    ok(r2?.status === 'ran' && r2?.report?.via === 'file' && st2[EXE] === w2.dl && gateOf(fs.existsSync(w2.dl)) && !(SITES in st2) && !('browser.cloak.egressAllowlist' in st2) && verdictOf(/earlier download at data\/browser-tools\/cloak-cache\/chromium-146\.0\.7680\.177\.5\/chrome is now the program/.test(d2)),
      'M2 no path set ⇒ the earlier download — its install stamp naming the file — becomes the plugin\'s program row (the file stays where it is); an EMPTY old site list is stripped, never carried; said', { st2, d2 });
    // …and the hub dies before the step stands as done (r20215): the person emptied that row in between, and closed the notice; the second run lays nothing in and says nothing
    const second = async (name, mod) => {
      const w = seedC(name, { reg: world(), download: true }), t = new UserTodoManager({ dataDir: w.dataDir, expirySweepMs: 0 }), sha = crypto.createHash('sha256').update(fs.readFileSync(w.dl)).digest('hex'); fs.writeFileSync(path.join(w.dataDir, 'browser-tools', 'cloak-installed.json'), JSON.stringify({ chromium: '146.0.7680.177.5', sha256: sha, path: 'cloak-cache/chromium-146.0.7680.177.5/chrome', at: 1 }));
      const run = () => bootA(w, { userTodos: t, cloakMeasured: { chromium: '146.0.7680.177.5', sha256: sha } }, mod), first = await run(), laid = (w.J('settings.json') || {})[EXE] === w.dl; for (const x of notes(t)) t.setStatus(x.id, 'done', 'user');
      const s = w.J('settings.json') || {}; delete s[EXE]; fs.writeFileSync(path.join(w.dataDir, 'settings.json'), JSON.stringify(s)); fs.rmSync(path.join(w.dataDir, 'migrations.json'), { force: true }); const r = await run(), out = { first: first?.status, laid, again: r?.status, row: (w.J('settings.json') || {})[EXE] ? 'laid in again' : '', open: notes(t).filter((x) => x.status === 'open').length }; t.stop(); return out;
    };
    const oneRun = await second('again'); ok(JSON.stringify(oneRun) === JSON.stringify({ first: 'ran', laid: true, again: 'ran', row: '', open: 0 }), 'M2b the step runs again behind a person who emptied that row: it stays empty, and no second notice', oneRun);
    t2.stop();
    // M3 neither ⇒ the row stays empty and the notice says the plugin needs CloakBrowser installed by the user
    const w3 = seedC('neither', { reg: world() });
    const t3 = new UserTodoManager({ dataDir: w3.dataDir, expirySweepMs: 0 });
    const r3 = boot(w3, { userTodos: t3 });
    const d3 = String((notes(t3)[0] || {}).detail || '');
    ok(r3?.status === 'ran' && !fs.existsSync(path.join(w3.dataDir, 'settings.json')) && gateOf(/needs CloakBrowser installed by you — see its README/.test(d3)) && !/github|https?:\/\//i.test(d3 + (notes(t3)[0] || {}).text),
      'M3 neither ⇒ no row written (no settings file made) and the notice says the plugin needs CloakBrowser installed by the user — the door only, no address', d3);
    t3.stop();
    // M4 the plugin was installed and set on .372–.374 ⇒ NOTHING of the plugin's is overwritten (its rows, a seed it minted)
    const w4 = seedC('kept', { reg: world(), settings: { 'browser.cloak.executablePath': '/opt/old/chrome', 'browser.cloak.egressAllowlist': 'old.example', [EXE]: '/home/u/cloak/chrome', [SITES]: 'mine.example' }, seeds: { 'bp-0000c0a1': 5, 'bp-0000feed': 7 } });
    const t4 = new UserTodoManager({ dataDir: w4.dataDir, expirySweepMs: 0 });
    const r4 = boot(w4, { userTodos: t4 });
    const st4 = w4.J('settings.json') || {}, sd4 = w4.seeds() || {}, d4 = String((notes(t4)[0] || {}).detail || ''), a4 = (() => { try { return fs.readFileSync(w4.archive, 'utf8'); } catch { return ''; } })();
    ok(r4?.status === 'ran' && st4[EXE] === '/home/u/cloak/chrome' && st4[SITES] === 'mine.example' && sd4['bp-0000c0a1'] === 5 && sd4['bp-0000c0a2'] === 99 && sd4['bp-0000feed'] === 7 && gateOf(/own program path was kept/.test(d4)) && gateOf(/own site list was kept/.test(d4)) && gateOf(a4.includes('/opt/old/chrome')) && verdictOf(a4.includes('old.example')),
      'M4 the plugin\'s own rows and its own seed are KEPT (the new seed merged beside them) — the old values are in the archive, the notice says so', { st4, sd4, d4 });
    t4.stop();
    // M5 a TORN registry ⇒ failed by name before ANY write (settings untouched, no seeds), the ledger not stamped; whole again ⇒ ran
    const torn = '{"version":1,"profiles":[{"id":"bp-0000c0a1","provider":"cloak"';
    const set5 = { 'browser.cloak.executablePath': '/opt/cloak/chrome' };
    const w5 = seedC('torn', { reg: torn, settings: set5 });
    const s5 = w5.B('settings.json');
    const r5 = boot(w5);
    ok(gateOf(r5) && r5.status === 'failed' && gateOf(/browser-profiles\.json could not be read/.test(String(r5.error || ''))) && w5.B('settings.json') === s5 && !fs.existsSync(w5.seedsFile) && !(w5.ledger().applied || {})[ID] && w5.B('browser-profiles.json') === torn,
      'M5 a torn registry: FAILED by name — nothing written (settings byte-identical, no seeds.json), the ledger NOT stamped', r5);
    fs.writeFileSync(path.join(w5.dataDir, 'browser-profiles.json'), JSON.stringify(world()));
    const t5 = new UserTodoManager({ dataDir: w5.dataDir, expirySweepMs: 0 });
    const r5b = boot(w5, { userTodos: t5 });
    ok(r5b?.status === 'ran' && (w5.J('settings.json') || {})[EXE] === '/opt/cloak/chrome' && (w5.seeds() || {})['bp-0000c0a1'] === 17, 'M5 whole again ⇒ the next boot migrates it (never blocked, never skipped)', r5b);
    // M6 a second boot ⇒ `already`, and still ONE item
    const r6 = boot(w5, { userTodos: t5 });
    ok(r6?.status === 'already' && notes(t5).length === 1, 'M6 a second boot answers `already`; still one For-you item', { r6: r6 && r6.status, n: notes(t5).length });
    t5.stop();
    // M7 an instance that never ran CloakBrowser ⇒ ran with nothing moved: NO notice, no file rewritten, no archive, no seeds.json
    const reg7 = { version: 1, profiles: [prof('b1', 'Work')], leases: [], browsers: {} }, set7 = { 'browser.headed': false };
    const w7 = seedC('nothing', { reg: reg7, settings: set7 });
    const [s7, g7] = [w7.B('settings.json'), w7.B('browser-profiles.json')];
    const t7 = new UserTodoManager({ dataDir: w7.dataDir, expirySweepMs: 0 });
    const K7 = Kmod.create({ dataDir: w7.dataDir, homeDir: scratchHomeDir, install: false, log: quiet }); K7.list();
    const r7 = boot(w7, { userTodos: t7, browserKeeper: () => K7 });
    ok(r7?.status === 'ran' && r7?.report?.notice === 'none' && notes(t7).length === 0 && t7.forSession('browser').length === 0 && w7.B('settings.json') === s7 && w7.B('browser-profiles.json') === g7 && !fs.existsSync(w7.archive) && !fs.existsSync(w7.seedsFile),
      'M7 a user who never ran CloakBrowser is told NOTHING: ran with nothing moved, no item, settings and registry byte-identical, no archive, no seeds.json', r7 && r7.report);
    K7.shutdown(); t7.stop();
    // M8 the plugin's seeds.json UNREADABLE ⇒ failed by name, nothing written: the record keeps its seed, the table left as it is
    const w8 = seedC('seeds-torn', { reg: world(), settings: { 'browser.cloak.executablePath': '/opt/cloak/chrome' }, seeds: '{ not json' });
    const r8 = boot(w8);
    const g8 = w8.J('browser-profiles.json') || {};
    ok(gateOf(r8) && r8.status === 'failed' && gateOf(/seeds\.json could not be read/.test(String(r8.error || ''))) && fs.readFileSync(w8.seedsFile, 'utf8') === '{ not json' && (g8.profiles || []).find((p) => p.id === 'bp-0000c0a1')?.fingerprintSeed === 17 && (g8.profiles || []).find((p) => p.id === 'bp-0000c0a1')?.provider === 'cloak' && (w8.J('settings.json') || {})['browser.cloak.executablePath'] === '/opt/cloak/chrome' && !(w8.ledger().applied || {})[ID],
      'M8 an unreadable seeds.json: FAILED by name — the table untouched, every profile keeps its seed and its provider, settings untouched, not stamped', r8);
    // M9 the install slot found a CloakBrowser install running at the update (the keeper's restart, before this) ⇒ said
    const w9 = seedC('install', { reg: { version: 1, profiles: [], leases: [], browsers: {} } });
    const t9 = new UserTodoManager({ dataDir: w9.dataDir, expirySweepMs: 0 });
    const r9 = boot(w9, { userTodos: t9, browserKeeper: () => ({ retiredInstall: () => ({ kind: 'cloak', result: 'ended', pid: 4242, step: 'package' }) }) });
    const d9 = String((notes(t9)[0] || {}).detail || '');
    ok(r9?.status === 'ran' && gateOf(/CloakBrowser install that was running at the update was stopped/.test(d9)) && r9?.report?.install?.result === 'ended', 'M9 a CloakBrowser install the slot stopped at the restart is said in the notice', { d9, rep: r9 && r9.report && r9.report.install });
    t9.stop();
    // M12 the notice could not be filed ⇒ not stamped; the next boot (nothing left to move) files it FROM THE ARCHIVE — one item
    const w12 = seedC('refile', { reg: world(), settings: { 'browser.cloak.executablePath': '/opt/cloak/chrome' } });
    const r12 = boot(w12, { userTodos: { add() { throw new Error('the inbox refused it'); }, flush() { } } });
    const t12 = new UserTodoManager({ dataDir: w12.dataDir, expirySweepMs: 0 });
    const r12b = boot(w12, { userTodos: t12 });
    const d12 = String((notes(t12)[0] || {}).detail || '');
    ok(gateOf(r12) && r12.status === 'failed' && gateOf(fs.existsSync(w12.archive)) && r12b?.status === 'ran' && r12b?.report?.resumed === true && r12b?.report?.earlierRuns === 0 && notes(t12).length === 1 && gateOf(/^2 browser profile\(s\) ran CloakBrowser: Bank, Shop/m.test(d12)) && verdictOf(/program path was carried/.test(d12)),
      'M12 a run whose notice failed is NOT stamped; the next boot RESUMES the run its archive holds (nothing left to move) and files the notice — once, with the first run\'s lines', { r12: r12 && r12.status, r12b: r12b && r12b.report, d12 });
    t12.stop();
    // ── round 2 (主开发's laws A, B, D on c5c6c6599) ──
    const sha256C = (b) => crypto.createHash('sha256').update(b).digest('hex');
    const MEAS = '146.0.7680.177.5';
    /** plant VibeSpace's earlier download with its install proof: `match` (the stamp names the file's own hash), `mismatch` (the
     *  stamp names another file's), `marker` (an unpack the update cut: its marker, no stamp), `other-build` (a stamp the measured
     *  build never wrote) — and the measured facts the run is handed (the seam: a suite cannot ship the 200 MB Chromium) */
    const proofOf = (w, kind) => {
      const body = Buffer.from('#!/bin/sh\n# a fake CloakBrowser chrome\n');
      fs.mkdirSync(path.dirname(w.dl), { recursive: true }); fs.writeFileSync(w.dl, body, { mode: 0o755 });
      const tools = path.join(w.dataDir, 'browser-tools');
      const stamp = (sha, chromium = MEAS) => fs.writeFileSync(path.join(tools, 'cloak-installed.json'), JSON.stringify({ chromium, version: '0.5.10', sha256: sha, path: path.relative(tools, w.dl), at: 1 }));
      if (kind === 'match') stamp(sha256C(body));
      if (kind === 'mismatch') stamp(sha256C(Buffer.from('another file')));
      if (kind === 'marker') fs.writeFileSync(path.join(tools, 'cloak-unpacking.json'), JSON.stringify({ dir: path.dirname(w.dl), at: 1 }));
      if (kind === 'other-build') stamp(sha256C(body));
      return { cloakMeasured: { chromium: MEAS, sha256: kind === 'mismatch' ? sha256C(Buffer.from('another file')) : kind === 'other-build' ? 'f'.repeat(64) : sha256C(body) } };
    };
    for (const [kind, carried, words] of [['match', true, /earlier download at data\/browser-tools\/cloak-cache\/chromium-146\.0\.7680\.177\.5\/chrome is now the program/], ['mismatch', false, /was left out as unverified/], ['marker', false, /was left out as unverified/], ['other-build', false, /was left out as unverified/]]) {
      const w = seedC('proof-' + kind, { reg: world() });
      const seam = proofOf(w, kind);
      const t = new UserTodoManager({ dataDir: w.dataDir, expirySweepMs: 0 });
      const r = await bootA(w, { userTodos: t, ...seam });
      const st = w.J('settings.json') || {}, d = String((notes(t)[0] || {}).detail || '');
      const name = { match: 'STAMPED + MATCHING ⇒ the earlier download IS the plugin\'s program row (the file stays where it is), said', mismatch: 'stamped but the file is not the one the stamp names (its SHA-256 differs) ⇒ NOT carried: the row left for the plugin\'s own download, the notice says it was left out as unverified',
        marker: 'an unpack the update cut (its marker, no install stamp) ⇒ NOT carried — the sentence says so', 'other-build': 'a stamp that names a build the measured one never was (another SHA-256) ⇒ NOT carried' }[kind];
      ok(r?.status === 'ran' && (carried ? st[EXE] === w.dl : !(EXE in st)) && r?.report?.settings?.program === (carried ? 'download' : 'unverified') && gateOf(words.test(d)) && (gateOf(carried) || !/is now the program/.test(d)) && (kind !== 'marker' || verdictOf(/unpack the update cut/.test(r?.report?.download?.why || ''))),
        `A ${name}`, { st, program: r?.report?.settings?.program, download: r?.report?.download, d });
      t.stop();
    }
    try { // A — MUTANT: the proof dropped (an executable file is enough again) ⇒ the cut unpack is carried — A's legs go red
      const MA = mutantCopies('migrations-cloak-proof', REPO_ROOT);
      const srcA = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
      const gate = "    const mark = MR.exists(path.join(dataDir, CLOAK_OLD.unpackMark), CLOAK_OLD.unpackMark);";   // MG1: the mark read strictly (existsSync answered false for any stat error)
      ok(srcA.split(gate).length === 2, 'A CONTROL scope: the proof is read where the patched copy drops it');
      const noProof = MA.load('src/server/migrations.js', editAnchor(srcA, gate, "    return { present: true, proven: true, why: 'executable' };\n" + gate, "src/server/migrations.js"), 'no-proof');
      const wm = seedC('proof-mut', { reg: world() }); const seamM = proofOf(wm, 'marker');
      noProof.create({ rootDir: wm.root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: { add: () => ({ id: 'x' }), flush() { } }, ...seamM }).runLocalMigrations({ only: [ID] });
      ok((wm.J('settings.json') || {})[EXE] === wm.dl, 'A NEGATIVE CONTROL: a copy that takes an executable file as proof carries the CUT unpack into the plugin\'s program row — A\'s «marker» leg goes red');
    } catch (e) { ok(false, `A: the negative control could not run on this tree (${(e && e.message) || e})`); }
    // A′ (round 3) — THE PROOF NEVER HOLDS THE BOOT (server.js runs this registry inside hub.listen's callback; §19's 250 ms clause)
    {
      const srcP = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
      const rowSrc = srcP.slice(srcP.indexOf('  function cloakDownloadFacts()'), srcP.indexOf('  /** 2026-10-settings-rows-retired, the settings half:'));
      ok(gateOf(/const sha256Of = \(file\) => new Promise\(.*fs\.createReadStream\(file/.test(srcP)) && gateOf(/sha256Of\(f\.file\)/.test(rowSrc)) && !/update\(fs\.readFileSync/.test(rowSrc) && rowSrc.length > 1000,
        'A′ STRUCTURE: the proof streams through the named sha256Of (fs.createReadStream) — no readFileSync feeds a hash anywhere in the row');
      const wiring = fs.readFileSync(path.join(REPO_ROOT, 'src/server/mounts-plugins-wiring.js'), 'utf8');
      // r10918 (lane hub-loop-stalls): the gate also waits on the roads into the live set (one line) — the function's head read to 1400
      const bk = wiring.slice(wiring.indexOf('  function bootBrowserKeeper('), wiring.indexOf('  function bootBrowserKeeper(') + 1400);
      ok(gateOf(/gate = require\('\.\/migrations\.js'\)\.beforeBrowserBoot\(\)/.test(bk)) && gateOf(/Promise\.resolve\(gate\)\.catch\(\(\) => null\)\.then\(\(\) => browserKeeper\.boot\(\)\)/.test(bk)) && verdictOf(/browserBootGate = run\.then\(/.test(srcP)),
        'A′ THE ORDER LAW: the keeper\'s boot (mounts-plugins-wiring bootBrowserKeeper) waits on the migration\'s gate before boot() — a STEPPED row is still judged before any record is adopted');
      const lagRun = async (mod, tag) => {
        const w = seedC('proof-big-' + tag, { reg: world() });
        fs.mkdirSync(path.dirname(w.dl), { recursive: true });
        const big = Buffer.alloc(64 * 1024 * 1024, 0x61); fs.writeFileSync(w.dl, big, { mode: 0o755 });
        const sha = sha256C(big);
        fs.writeFileSync(path.join(w.dataDir, 'browser-tools', 'cloak-installed.json'), JSON.stringify({ chromium: MEAS, sha256: sha, path: 'cloak-cache/x/chrome', at: 1 }));
        // the loop-lag sampler: one setImmediate per loop turn, the longest gap between two turns = the longest hold (running
        // BEFORE the row starts, so a hold in the row's own first tick is seen too)
        let maxGap = 0, last = process.hrtime.bigint(), on = true, turn = 0;
        const tick = () => { const n = process.hrtime.bigint(); const g = Number(n - last) / 1e6; if (g > maxGap) maxGap = g; last = n; turn++; if (on) setImmediate(tick); };
        await new Promise((res) => setImmediate(() => { last = process.hrtime.bigint(); setImmediate(tick); res(); }));
        // THE WORK LAW (B-9662): the bytes the row HASHES in one loop turn — a count, never a clock (a loaded runner read the
        // stepped hold 43 ms against a 38 ms bar, and 57 ms of a 162 ms run): every Hash#update is tallied under the turn it ran in
        const H = Object.getPrototypeOf(crypto.createHash('sha256')), update = H.update, perTurn = new Map(); // a real Hash's prototype (crypto.Hash itself is a deprecated export)
        H.update = function (d, enc) { perTurn.set(turn, (perTurn.get(turn) || 0) + (typeof d === 'string' ? Buffer.byteLength(d, enc) : d.byteLength)); return update.call(this, d, enc); };
        const t0 = Date.now();
        let r = null;
        try { r = await bootA(w, { userTodos: { add: () => ({ id: 'x' }), flush() { } }, cloakMeasured: { chromium: MEAS, sha256: sha } }, mod); } finally { H.update = update; }
        await new Promise((res) => setTimeout(res, 10)); // the turn after the end is sampled too
        on = false; const ms = Date.now() - t0;
        return { stepped: !!(r && r.stepped), status: r && r.status, ms, maxLag: Math.round(maxGap), carried: (w.J('settings.json') || {})[EXE] === w.dl, turnBytes: Math.max(0, ...perTurn.values()), hashed: [...perTurn.values()].reduce((a, b) => a + b, 0) };
      };
      const BIG = 64 * 1024 * 1024, MB = (n) => `${(n / 1048576).toFixed(1)} MB`;
      // the 250 ms boot clause (§19) is test-boot-loop-hold's (a real boot, its literal law); a fast suite judges a hold against a
      // CONTROL MEASURED IN THE RUN (test-ci-gate's wall-clock law): the same row with the sync spelling planted back
      let lgS = null;
      try {
        const MS = mutantCopies('migrations-cloak-sync-hash', REPO_ROOT);
        const streamCall = '    const run = sha256Of(f.file).then(';
        ok(srcP.split(streamCall).length === 2, 'A′ CONTROL scope: the streamed hash is where the patched copy puts the sync spelling back');
        const syncHash = MS.load('src/server/migrations.js', editAnchor(srcP, streamCall, "    const run = Promise.resolve(require('crypto').createHash('sha256').update(fs.readFileSync(f.file)).digest('hex')).then(", "src/server/migrations.js"), 'sync-hash');
        lgS = await lagRun(syncHash, 'sync');
      } catch (e) { ok(false, `A′: the negative control could not run on this tree (${(e && e.message) || e})`); }
      const lg = await lagRun(MIGM, 'stream');
      ok(gateOf(lg.stepped) && lg.status === 'ran' && gateOf(lg.carried) && lg.hashed >= BIG && lg.turnBytes * 8 <= BIG,
        `A′ a 64 MB stand-in, its stamp naming it: the row runs STEPPED (the keeper's boot waits on its gate), carries the file, and hashes its ${MB(lg.hashed)} over many loop turns — at most ${MB(lg.turnBytes)} in one (≤ 1/8; counted, not timed — its longest hold read ${lg.maxLag} ms of a ${lg.ms} ms run)`, { lg, lgS });
      ok(!!lgS && gateOf(lgS.carried) && lgS.turnBytes >= BIG, `A′ NEGATIVE CONTROL: the sync spelling (readFileSync → createHash) hashes ${lgS ? MB(lgS.turnBytes) : '?'} in ONE loop turn (its hold read ${lgS ? lgS.maxLag : '?'} ms) — the leg above goes red with it planted back`, lgS);
    }
    // B — ARCHIVE BEFORE STRIP: a crash after EACH write (an env-gated throw the suite plants — never a patched copy), then the retry:
    // it converges to the uncrashed run's end state with ONE notice whose words are the first run's truth; the archive holds the old
    // values in every torn shape (the plugin's own rows set before the update, or not)
    const FAULT = 'VIBESPACE_TEST_MIGRATION_FAULT';
    const settingsB = (kept) => ({ 'browser.cloak.executablePath': '/opt/old/chrome', 'browser.cloak.egressAllowlist': 'old.example', 'browser.headed': true, ...(kept ? { [EXE]: '/home/u/cloak/chrome', [SITES]: 'mine.example' } : {}) });
    const endOf = (w, t) => ({ settings: w.J('settings.json'), seeds: w.seeds(), profiles: ((w.J('browser-profiles.json') || {}).profiles || []).map((p) => [p.id, p.provider, p.browser || null, p.fingerprintSeed, p.defaultBackend]),
      marks: Object.entries((w.J('browser-profiles.json') || {}).browsers || {}).map(([id, r]) => [id, !!r.endAtBoot, 'egress' in r]), detail: String((notes(t)[0] || {}).detail || ''), n: notes(t).length });
    for (const kept of [false, true]) {
      const wr = seedC(`fault-ref-${kept}`, { reg: world(), settings: settingsB(kept) });
      const tr = new UserTodoManager({ dataDir: wr.dataDir, expirySweepMs: 0 });
      const rr = boot(wr, { userTodos: tr });
      const ref = endOf(wr, tr); tr.stop();
      ok(rr?.status === 'ran' && ref.n === 1, `B the uncrashed reference run (the plugin's rows ${kept ? 'set' : 'unset'} before the update)`, rr);
      for (const step of ['archive', 'seeds', 'settings', 'registry', 'notice']) {
        const w = seedC(`fault-${step}-${kept}`, { reg: world(), settings: settingsB(kept) });
        const t1 = new UserTodoManager({ dataDir: w.dataDir, expirySweepMs: 0 });
        process.env[FAULT] = `${ID}:${step}`;
        let r1; try { r1 = boot(w, { userTodos: t1 }); } finally { delete process.env[FAULT]; }
        t1.flush?.(); t1.stop();
        const a1 = (() => { try { return fs.readFileSync(w.archive, 'utf8'); } catch { return ''; } })();
        const t2 = new UserTodoManager({ dataDir: w.dataDir, expirySweepMs: 0 });
        const r2 = boot(w, { userTodos: t2 });
        const end = endOf(w, t2); t2.stop();
        const a2 = (() => { try { return fs.readFileSync(w.archive, 'utf8'); } catch { return ''; } })();
        const same = JSON.stringify({ ...end, detail: null }) === JSON.stringify({ ...ref, detail: null });
        ok(r1?.status === 'failed' && gateOf(new RegExp(`planted fault after the ${step} write`).test(String(r1?.error || ''))) && gateOf(a1.includes('/opt/old/chrome')) && gateOf(a1.includes('old.example'))
          && r2?.status === 'ran' && gateOf(same) && end.n === 1 && end.detail === ref.detail && gateOf(a2.includes('/opt/old/chrome')) && gateOf(a2.includes('old.example')) && !a2.includes('"pending": true'),
          `B a crash right after the ${step} write (the plugin's rows ${kept ? 'set' : 'unset'}): the archive already held the old values; the retry converges to the uncrashed end state, ONE notice, the first run's words`,
          { r1: r1 && { status: r1.status, error: r1.error }, r2: r2 && r2.status, same, end: same ? null : end, ref: same ? null : ref, detail: end.detail, refDetail: ref.detail });
        if (step === 'registry') {
          const runsV = (() => { try { return JSON.parse(a2).runs || []; } catch { return []; } })();
          const viaArch = (runsV[runsV.length - 1] || {}).via, viaLedger = ((w.ledger().reports || {})[ID] || {}).via;
          ok(viaArch === 'file' && viaLedger === 'file' && r2?.report?.via === 'file', `B′ the run resumed after the registry write (the plugin's rows ${kept ? 'set' : 'unset'}) says the FIRST run's via — the archive and the ledger «file», never «none»`, { viaArch, viaLedger, rep: r2?.report?.via });
        }
      }
      // the verdict's ARCHFAIL shape (a real failure, no planted code): data/archive is a FILE ⇒ the run fails before ANY write; once it
      // is gone, the next boot moves everything and tells the person — never a stamped run that told nobody
      const wa = seedC(`archfail-${kept}`, { reg: world(), settings: settingsB(kept) });
      fs.writeFileSync(path.join(wa.dataDir, 'archive'), 'not a directory');
      const [sa, ga] = [wa.B('settings.json'), wa.B('browser-profiles.json')];
      const ra1 = boot(wa);
      const untouched = wa.B('settings.json') === sa && wa.B('browser-profiles.json') === ga && !fs.existsSync(wa.seedsFile);
      fs.rmSync(path.join(wa.dataDir, 'archive'));
      const ta = new UserTodoManager({ dataDir: wa.dataDir, expirySweepMs: 0 });
      const ra2 = boot(wa, { userTodos: ta });
      const enda = endOf(wa, ta); ta.stop();
      const aa = (() => { try { return fs.readFileSync(wa.archive, 'utf8'); } catch { return ''; } })();
      ok(ra1?.status === 'failed' && gateOf(/archive.*could not be read/.test(String(ra1?.error || ''))) && gateOf(untouched) && ra2?.status === 'ran' && enda.n === 1 && enda.detail === ref.detail && gateOf(aa.includes('/opt/old/chrome')) && verdictOf(aa.includes('old.example')),
        `B the archive cannot be written (data/archive is a file; the plugin's rows ${kept ? 'set' : 'unset'}): FAILED before any write — boot 2 moves everything, tells the person once, archives the old values`, { ra1: ra1 && { status: ra1.status, error: ra1.error }, untouched, ra2: ra2 && ra2.status, n: enda.n, d: enda.detail });
    }
    // D — a per-site hint naming CloakBrowser: a hint names a provider or a tier (never an engine) — kept as tier 2 (the tier the
    // removed row declared: an anti-bot browser) when the plugin has a program row, else dropped and archived; never left naming it
    const hintsW = () => ({ ...world(), siteHints: [{ host: 'bank.example', backend: 'cloak', tier: null, by: 'user', at: 1, why: 'blocks chromium' }, { host: 'shop.example', backend: 'cdp', tier: null, by: 'user', at: 1, why: '' }] });
    for (const program of [true, false]) {
      const w = seedC(`hints-${program}`, { reg: hintsW(), settings: program ? { 'browser.cloak.executablePath': '/opt/cloak/chrome' } : undefined });
      const t = new UserTodoManager({ dataDir: w.dataDir, expirySweepMs: 0 });
      const r = boot(w, { userTodos: t });
      const hs = (w.J('browser-profiles.json') || {}).siteHints || [], d = String((notes(t)[0] || {}).detail || '');
      const bank = hs.find((h) => h.host === 'bank.example'), shop = hs.find((h) => h.host === 'shop.example');
      const arch = (() => { try { return fs.readFileSync(w.archive, 'utf8'); } catch { return ''; } })();
      const Kd = Kmod.create({ dataDir: w.dataDir, homeDir: scratchHomeDir, install: false, log: quiet });
      const served = Kd.siteHints(); Kd.shutdown();
      const cliLine = fs.readFileSync(path.join(REPO_ROOT, 'data/bin/vibespace-browser'), 'utf8').includes("console.log(`site hint already on file: ${r.hint.host} → ${r.hint.backend || 'tier ' + r.hint.tier} (by ${r.hint.by})`)");
      const printed = bank ? `${bank.host} → ${bank.backend || 'tier ' + bank.tier}` : null;
      ok(r?.status === 'ran' && gateOf(shop) && shop.backend === 'cdp' && !hs.some((h) => h.backend === 'cloak') && !served.some((h) => h.backend === 'cloak') && (program
        ? gateOf(bank) && bank.backend === null && bank.tier === 2 && bank.by === 'user' && printed === 'bank.example → tier 2' && gateOf(cliLine) && verdictOf(/^1 per-site note\(s\) that named CloakBrowser now say the site needs an anti-bot browser \(tier 2\)\./m.test(d))
        : !bank && gateOf(arch.includes('"host": "bank.example"')) && verdictOf(/^1 per-site note\(s\) that named CloakBrowser were removed \(no plugin program is set\); they are in data\/archive\/2026-11-cloak-to-plugin\.json\./m.test(d))),
        program ? 'D a site hint naming CloakBrowser becomes tier 2 (the plugin has a program row): the keeper serves no hint naming it, the CLI\'s «site hint already on file» prints «bank.example → tier 2», the notice says so; another hint untouched'
          : 'D …with no plugin program row the hint is DROPPED and archived, the notice says where; another hint untouched', { hs, served, printed, d });
      t.stop();
    }
    // the words: every key is an entry in zh AND ja
    const { dictHasEntry } = await import('./i18n-check.mjs');
    const dictsC = ['zh', 'ja'].map((l) => fs.readFileSync(path.join(REPO_ROOT, `src/lib/i18n-${l}.js`), 'utf8'));
    const WC = Object.values(MW);
    ok(WC.length === 17 && verdictOf(WC.every((k) => dictsC.every((dt) => dictHasEntry(dt, k)))), `the notice's ${WC.length} keys are entries in BOTH dicts (zh, ja)`, WC.filter((k) => !dictsC.every((dt) => dictHasEntry(dt, k))));
    // NEGATIVE CONTROLS — patched copies of src/server/migrations.js: the legs above can go red
    try {
      const MC = mutantCopies('migrations-cloak', REPO_ROOT);
      const srcC = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
      const keepRow = "      if (str(sdoc[exeRow]).trim()) { if (oldExe.trim() || had.proven) { rep.settings.program = 'kept'; rep.settings.kept[exeRow] = sdoc[exeRow]; } }\n      else if (oldExe.trim())";
      const applyRow = '      for (const [row, v] of Object.entries(plan.set)) if (!str(next[row]).trim() || next[row] === v) next[row] = v;';
      const readSeeds = "      const T = readJson(seedsFile, `data/plugins-state/${CLOAK_PLUGIN_ID}/seeds.json`);";
      ok(srcC.split(keepRow).length === 2 && srcC.split(applyRow).length === 2 && srcC.split(readSeeds).length === 2, 'CONTROL scope: the lines the patched copies change are present once each');
      const over = MC.load('src/server/migrations.js', editAnchor(editAnchor(srcC, keepRow, '      if (oldExe.trim())', "src/server/migrations.js"), applyRow, '      for (const [row, v] of Object.entries(plan.set)) next[row] = v;', "src/server/migrations.js"), 'overwrite');
      const wc = seedC('mut-over', { reg: world(), settings: { 'browser.cloak.executablePath': '/opt/old/chrome', [EXE]: '/home/u/cloak/chrome' } });
      over.create({ rootDir: wc.root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: { add: () => ({ id: 'x' }), flush() { } } }).runLocalMigrations({ only: [ID] });
      ok((wc.J('settings.json') || {})[EXE] === '/opt/old/chrome', 'NEGATIVE CONTROL: a copy without the never-overwrite rule writes over the plugin\'s own program row — M4 goes red');
      const everyRun = await second('mut-again', MC.load('src/server/migrations.js', editAnchor(srcC, 'const had = doneRuns.length ? { present: false, proven: false } : download;', 'const had = download;', "src/server/migrations.js"), 'every-run'));
      ok(everyRun.row === 'laid in again' && everyRun.open === 1, 'NEGATIVE CONTROL: a copy that judges the earlier download at every run lays it in over the emptied row, and tells it again — M2b goes red', everyRun);
      const blind = MC.load('src/server/migrations.js', editAnchor(srcC, readSeeds, "      const T = (() => { try { return readJson(seedsFile, 'seeds'); } catch { return { doc: {} }; } })();", "src/server/migrations.js"), 'blind-seeds');
      const wd = seedC('mut-seeds', { reg: world(), seeds: '{ not json' });
      blind.create({ rootDir: wd.root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: { add: () => ({ id: 'x' }), flush() { } } }).runLocalMigrations({ only: [ID] });
      ok(fs.readFileSync(wd.seedsFile, 'utf8') !== '{ not json', 'NEGATIVE CONTROL: a copy that reads past an unreadable seeds.json writes over the plugin\'s table — M8 goes red');
    } catch (e) { ok(false, `${ID}: the negative controls could not run on this tree (${(e && e.message) || e})`); }
  }
  // B-8033 (B-ba47 pick A, 主开发 ruling 2): THE HOME-RENAME MIGRATION KEEPS ONE MARKER PER HALF, each beside what it changed —
  // the projdirs move's with the HOME (~/.vibespace), the recorded-path rewrite's in the data/ (it kept one in data/ for both:
  // a second real install over the same HOME moved that HOME's projdirs again — and, the projdirs moved, found no old user:
  // its own stores kept /home/<old>). Over the REAL claude-home hook (src/harnesses/claude-home.js) and a scratch HOME.
  console.log('— B-8033: the home-rename migration — one marker per half (src/server/home-rename.js)');
  {
    const HRS = 'src/server/home-rename.js';
    const CH = require('../src/harnesses/claude-home.js');
    const base = path.join(tmp, 'b8033');
    const mkHome = (n, dirs) => { const h = path.join(base, n, 'home', 'userN'); for (const d of dirs) { fs.mkdirSync(path.join(h, '.claude', 'projects', d), { recursive: true }); fs.writeFileSync(path.join(h, '.claude', 'projects', d, 's1.jsonl'), JSON.stringify({ type: 'user', cwd: d === '-home-olduser' ? '/home/olduser' : '/home/olduser/' + d.slice('-home-olduser-'.length) }) + '\n'); } fs.mkdirSync(h, { recursive: true }); return h; };   // B-8033 cure 2: each folder's transcript names its working folder
    const mkData = (n) => { const d = path.join(base, n, 'data'); fs.mkdirSync(path.join(d, 'session-meta'), { recursive: true }); fs.writeFileSync(path.join(d, 'mounts.json'), JSON.stringify({ m: [{ path: '/home/olduser/proj' }] })); return d; };
    const hook = () => { const calls = []; return { calls, staleUsers: CH.staleUsers, leftAfterMove: CH.leftAfterMove, moveUser: (h, old, user, ctx) => { calls.push([old, user]); return CH.moveUser(h, old, user, ctx); } }; };
    const GONE = () => true;   // B-8033 cure (3): every old home is gone HERE — the leg asks no /home/<name> of the machine running it
    const quiet = { log() { }, warn() { } };
    const run = async (Mod, dataDir, home, hk, homeGone = GONE, said = null) => { const r = Mod.migrateHomeRename({ dataDir, metaDir: path.join(dataDir, 'session-meta'), home, hooks: [hk], log: said ? { log() { }, warn: (l) => said.push(String(l)) } : quiet, homeGone }); await r.written; return r; };
    const mountOf = (d) => JSON.parse(fs.readFileSync(path.join(d, 'mounts.json'), 'utf8')).m[0].path;
    const projOf = (h) => fs.readdirSync(path.join(h, '.claude', 'projects')).sort().join();
    const NAME = '.home-migrated-olduser-to-userN';
    const scenes = async (Mod, tag) => {
      const hk = hook(), home = mkHome(`w-${tag}`, ['-home-olduser-proj']), dA = mkData(`w-${tag}/a`), dB = mkData(`w-${tag}/b`);
      const a = await run(Mod, dA, home, hk), projA = projOf(home), b = await run(Mod, dB, home, hk), a2 = await run(Mod, dA, home, hk);
      // an install migrated BEFORE the split (one data/ marker for both halves) over a HOME whose rename had left a projdir behind
      const hk2 = hook(), home2 = mkHome(`l-${tag}`, ['-home-olduser-left']), dC = mkData(`l-${tag}/c`);
      fs.writeFileSync(path.join(dC, NAME), JSON.stringify({ at: 1, moved: 3, rewrote: 1 }));
      const c = await run(Mod, dC, home2, hk2);
      return { hk, hk2, home, home2, dA, dB, dC, a, b, a2, c, projA, projC: projOf(home2) };
    };
    const S = await scenes(require('../' + HRS), 'real');
    ok(S.hk.calls.length === 1 && S.a.length === 1 && S.a[0].home === true && S.a[0].data === true && S.projA === '-home-userN-proj' && mountOf(S.dA) === '/home/userN/proj' && gateOf(fs.existsSync(path.join(S.dA, NAME))) && verdictOf(fs.existsSync(path.join(S.home, '.vibespace', NAME))),
      'the first install: the projdir re-encoded ONCE (the real hook), its data/ stores rewritten, a marker per half — data/ and ~/.vibespace', { calls: S.hk.calls, a: S.a, proj: S.projA });
    ok(S.hk.calls.length === 1 && S.b.length === 1 && S.b[0].home === false && S.b[0].data === true && mountOf(S.dB) === '/home/userN/proj' && verdictOf(fs.existsSync(path.join(S.dB, NAME))),
      'a SECOND install over the same HOME (a fresh data/, no stale projdir left): the HOME marker names the old user — its OWN stores rewritten, nothing moved again', { calls: S.hk.calls, b: S.b, mountB: mountOf(S.dB) });
    ok(!S.a2.length && S.hk.calls.length === 1, 'the first install\'s next start: both markers there — nothing runs');
    ok(S.hk2.calls.length === 1 && S.c.length === 1 && S.c[0].home === true && S.c[0].data === false && S.projC === '-home-userN-left' && mountOf(S.dC) === '/home/olduser/proj' && verdictOf(fs.existsSync(path.join(S.home2, '.vibespace', NAME))),
      'an install migrated before the split (a data/ marker only, a projdir left behind): the move runs — a merge — and writes the HOME marker; no second rewrite', { calls: S.hk2.calls, c: S.c, proj: S.projC });
    const SRC = fs.readFileSync(path.join(REPO_ROOT, HRS), 'utf8');
    const ONE = 'const hmState = homeMarkerState(hm), homeDone = hmState.exists, dmState = dataMarkerState(dm), dataDone = dmState.done;';   // B-574d follow: the data marker read for its state; follow 3: the HOME marker's too
    const MARKED = 'const oldUsers = new Set([...hrs.flatMap((hr) => hr.staleUsers(home, user, { homeGone: gone, say })), ...markedOldUsers(home, user, gone, say)]);';
    ok(SRC.split(ONE).length === 2 && SRC.split(MARKED).length === 2, 'ANCHOR: the two markers read once, the old users from the hooks AND the markers — each spelled once');
    const MH = mutantCopies('home-rename', REPO_ROOT);
    const M1 = await scenes(MH.load(HRS, SRC.replace(ONE, 'const hmState = homeMarkerState(hm), dmState = dataMarkerState(dm), dataDone = dmState.done, homeDone = dataDone;'), 'one-marker'), 'm1');
    ok(M1.hk.calls.length === 2, 'MUTANT RED: one marker in data/ for both halves (the release\'s) ⇒ the second install moves the HOME\'s projdirs again', M1.hk.calls);
    const M2 = await scenes(MH.load(HRS, SRC.replace(MARKED, 'const oldUsers = new Set(hrs.flatMap((hr) => hr.staleUsers(home, user, { homeGone: gone, say })));'), 'no-markers'), 'm2');
    ok(!M2.b.length && mountOf(M2.dB) === '/home/olduser/proj', 'MUTANT RED: old users from the projdirs alone ⇒ the second install finds none — its stores keep /home/<old>', { b: M2.b, mountB: mountOf(M2.dB) });
    // B-8033 cure (1): THE HOME MARKER SAYS THE MOVE IS WHOLE — a project folder whose rename failed withholds it (tried again
    // at the next start); one left behind by same-name transcripts is SAID with its count and needs no retry. (2) an old user a
    // marker names is checked like a stale folder's: its old home must be gone.
    const cureScenes = async (Mod, tag) => {
      const hk = hook(), home = mkHome(`c-${tag}`, ['-home-olduser-blocked', '-home-olduser-dup']);
      const P = path.join(home, '.claude', 'projects');
      fs.writeFileSync(path.join(P, '-home-userN-blocked'), 'a FILE where the new folder would go');   // the rename cannot land (ENOTDIR)
      fs.mkdirSync(path.join(P, '-home-userN-dup')); fs.writeFileSync(path.join(P, '-home-userN-dup', 's1.jsonl'), '{}\n');   // the same transcript on both sides
      const said = [], d1 = mkData(`c-${tag}/a`);
      const r1 = await run(Mod, d1, home, hk, GONE, said);
      const marker1 = fs.existsSync(path.join(home, '.vibespace', NAME));
      fs.rmSync(path.join(P, '-home-userN-blocked'));   // the next start: the obstacle gone
      const said2 = [], r2 = await run(Mod, d1, home, hk, GONE, said2);
      const marker2 = fs.existsSync(path.join(home, '.vibespace', NAME));
      // (2) an old home that EXISTS again: neither source takes it (a fresh data/ over a HOME carrying the old marker)
      const dBack = mkData(`c-${tag}/back`), rBack = await run(Mod, dBack, home, hook(), (o) => o !== 'olduser');
      return { said, said2, r1, r2, marker1, marker2, rBack, mountBack: mountOf(dBack), projs: projOf(home) };
    };
    const CS = await cureScenes(require('../' + HRS), 'real');
    ok(!CS.marker1 && gateOf(CS.r1[0]) && CS.r1[0].whole === false && verdictOf(CS.said.some((l) => /could not be moved — no marker; tried again at the next start/.test(l))),
      'B-8033 cure (1): a project folder whose rename FAILED withholds the HOME marker — said, tried again at the next start (it was marked done and never retried)', { r1: CS.r1, said: CS.said });
    ok(gateOf(CS.marker2) && gateOf(CS.r2[0]) && CS.r2[0].whole === true && gateOf(CS.projs.includes('-home-userN-blocked')) && CS.r2[0].sameName === 1 && verdictOf(CS.said2.some((l) => /^\[migrate\] home rename: 1 project folder\(s\) of \/home\/olduser stay under the old name/.test(l))),
      '…the next start moves it and writes the marker; a folder left behind by same-name transcripts is SAID with its count (never overwritten), no retry', { r2: CS.r2, said2: CS.said2, projs: CS.projs });
    ok(!CS.rBack.length && CS.mountBack === '/home/olduser/proj', 'B-8033 cure (2): an old user a marker names whose /home/<old> EXISTS again is taken by neither source — a fresh data/ keeps its paths', { rBack: CS.rBack, mount: CS.mountBack });
    const WHOLE = '        if (!whole && !gaveUp) {';
    const GONE2 = '.filter((o) => o && OLD_RE.test(o) && o !== user && homeGone(o));';   // B-574d follow 3: the tries name old users too
    ok(SRC.split(WHOLE).length === 2 && SRC.split(GONE2).length === 2, 'ANCHOR: the whole-move gate and the marker source\'s gone-home check, each spelled once');
    const MC1 = await cureScenes(MH.load(HRS, SRC.replace("          if (typeof hr.leftAfterMove === 'function') {", "          if (false && typeof hr.leftAfterMove === 'function') {"), 'marker-regardless'), 'm3');
    ok(MC1.marker1 === true, 'MUTANT RED: the marker written however the move went (the release\'s) ⇒ the failed folder is marked done, never tried again', MC1.r1);
    const MC2 = await cureScenes(MH.load(HRS, SRC.replace(GONE2, '.filter((o) => o && OLD_RE.test(o) && o !== user);'), 'marker-unchecked'), 'm4');
    ok(MC2.rBack.length === 1 && MC2.mountBack === '/home/userN/proj', 'MUTANT RED: a marker\'s old user unchecked ⇒ a fresh data/ rewrites /home/<old> paths though that home exists again', MC2.rBack);
    // B-8033 cure r2 (the cure's own read): a NEW name that STARTS with the old one (olduser → olduser-x). The new user's own
    // -home-olduser-x-… folders are never moved — the release renamed them once (-x-x-), the cure's whole-gate at every start
    const CHSRC = fs.readFileSync(path.join(REPO_ROOT, 'src/harnesses/claude-home.js'), 'utf8');
    // B-8033 cure 2 (主开发's law): THE PERSON'S OWN FOLDERS ARE NEVER MOVED. A folder name is claude's encoding (every character but
    // a letter or a digit ⇒ '-'), so a name alone never says whose a folder is: it MOVES only when its transcripts say «an old project
    // still in place» (all of those that name a working folder agree), read past records that carry none; undecided ⇒ it stays, said
    const line = (o) => JSON.stringify(o);
    const padTo = (n) => { const base = line({ type: 'summary', summary: '' }); return line({ type: 'summary', summary: 'S'.repeat(n - base.length) }); };
    const prefixScene = async (CHm, tag, user = 'olduser-x') => {
      const h = path.join(base, `p-${tag}`, 'home', user), P = path.join(h, '.claude', 'projects');
      const tx = {   // folder → { transcript → its lines }
        '-home-olduser-p': { 's1.jsonl': [line({ type: 'user', cwd: '/home/olduser/p' })] },                        // an old project: moved
        '-home-olduser-x': { 's1.jsonl': [line({ type: 'user', cwd: `/home/${user}` })] },                           // the new user's BARE home folder: own
        '-home-olduser-x-q': { 's1.jsonl': [line({ type: 'user', cwd: `/home/${user}/q` })] },                       // the new user's own
        // an old project whose name only LOOKS new: its first transcript names no working folder at all; the second opens with a
        // record of 65 500 bytes carrying none, and its working folder straddles the reader's 64 KiB chunk
        '-home-olduser-x-notes': { 'a.jsonl': [line({ type: 'summary', summary: 'none here' })], 'b.jsonl': [padTo(65500), line({ type: 'user', cwd: '/home/olduser/x-notes' })] },
        '-home-olduser-x-zz': { 's1.jsonl': [line({ type: 'summary', summary: 'no working folder anywhere' })] },   // no record says: stays, said
        '-home-olduser-x-mix': { 'a.jsonl': [line({ cwd: '/home/olduser/x-mix' })], 'b.jsonl': [line({ cwd: `/home/${user}/mix` })] },   // they DISAGREE: stays, said
        '-home-olduser-doe-repo': { 's1.jsonl': [line({ type: 'user', cwd: '/home/olduser.doe/repo' })] },          // a colleague's /home/olduser.doe — never «old» on its name alone
        '-home-olduser-x-sub': { 's1.jsonl': [line({ type: 'user', cwd: '/home/olduser/x-sub/deeper' })] },         // cure 3: under the old home but NOT this name's encoding — undecided, said (never silently «own»)
      };
      for (const [d, files] of Object.entries(tx)) { fs.mkdirSync(path.join(P, d), { recursive: true }); for (const [f, lines] of Object.entries(files)) fs.writeFileSync(path.join(P, d, f), lines.join('\n') + '\n'); }
      const hk = { staleUsers: CHm.staleUsers, leftAfterMove: CHm.leftAfterMove, moveUser: CHm.moveUser };
      const Mod = require('../' + HRS), said = [];
      await run(Mod, mkData(`p-${tag}/a`), h, hk, GONE, said);
      const p1 = projOf(h), m1 = fs.existsSync(path.join(h, '.vibespace', `.home-migrated-olduser-to-${user}`));
      await run(Mod, mkData(`p-${tag}/b`), h, hk);
      return { p1, m1, p2: projOf(h), said };
    };
    const WANT = '-home-olduser-doe-repo,-home-olduser-x,-home-olduser-x-mix,-home-olduser-x-p,-home-olduser-x-q,-home-olduser-x-sub,-home-olduser-x-x-notes,-home-olduser-x-zz';
    const PS = await prefixScene(CH, 'real');
    ok(PS.p1 === WANT && gateOf(PS.m1) && PS.p2 === PS.p1 && verdictOf(PS.said.some((l) => /^\[migrate\] home rename: 3 project folder\(s\) of \/home\/olduser could not be told apart/.test(l))),
      'B-8033 cure 2: olduser → olduser-x moves the old projects ONCE (x-notes too — its transcripts read past records with no working folder, across a chunk) and nothing else: the person\'s own (-x, the BARE home folder; -x-q) and a colleague\'s /home/olduser.doe stay; -x-zz (none says) and -x-mix (they disagree) stay, said; marked; the next start renames nothing', PS);
    for (const [nm, u] of [['dotted', 'olduser.x'], ['underscored', 'olduser_x']]) {
      const D = await prefixScene(CH, nm, u);
      ok(D.p1 === WANT && gateOf(D.m1) && D.p2 === D.p1, `B-8033 cure 2: a ${nm} new name (${u} — claude encodes it -home-olduser-x) keeps the person's own folders where resume looks; the old ones land there too`, D);
    }
    const MUT = (from, to, tag, user) => { ok(CHSRC.split(from).length === 2, `ANCHOR (${tag}): spelled once`, from.slice(0, 80)); return prefixScene(MH.load('src/harnesses/claude-home.js', editAnchor(CHSRC, from, to, "src/harnesses/claude-home.js", 'join'), tag), tag, user); };
    const N1 = await MUT("    if (owners.get(d) !== 'old') continue;", "    if (owners.get(d) === 'own') continue;", 'm-move-unless-own');
    ok(N1.p1 !== WANT && !N1.p1.split(',').includes('-home-olduser-x-zz'), 'MUTANT RED: a folder moved unless it is surely the person\'s own ⇒ the undecided ones are moved on a guess', N1);
    const N2 = await MUT("const ownPrefixOf = (user) => projDirOf(path.posix.join('/home', String(user)));", 'const ownPrefixOf = (user) => `-home-${user}`;', 'm-raw', 'olduser.x');
    ok(N2.p1 !== WANT, 'MUTANT RED: the raw user name as the new prefix ⇒ a dotted name\'s old projects land where claude never looks', N2);
    const N3 = await MUT('      let c = cwdOfLine(rest + text.slice(0, at));\n      if (c != null) return c;', '      return cwdOfLine(rest + text.slice(0, at));', 'm-first-record');
    ok(verdictOf(N3.p1.split(',').includes('-home-olduser-x-notes')), 'MUTANT RED: the first record decides ⇒ the old project whose transcript opens with a summary stays under its old name for good', N3);
    const N4 = await MUT("projDirOf(cwd) === path.basename(dir) ? 'old' : '?');", "projDirOf(cwd) === path.basename(dir) ? '?' : '?');", 'm-never-old');
    ok(verdictOf(N4.p1.split(',').includes('-home-olduser-p')), 'MUTANT RED: nothing ever «old» ⇒ the old projects are stranded', N4);
    const N5 = await MUT("  return seen.size === 1 && !seen.has('?') ? [...seen][0] : null;", '  return seen.size ? [...seen][0] : null;', 'm-first-transcript');
    ok(verdictOf(N5.p1.split(',').includes('-home-olduser-x-x-mix')), 'MUTANT RED: the first transcript decides ⇒ a folder whose transcripts disagree is moved (a conversation started in ~ goes with it)', N5);
    const N6 = await MUT('    if (cwd == null) continue;\n    const underOld', '    if (cwd == null) return null;\n    const underOld', 'm-stop-at-silent');
    ok(verdictOf(N6.p1.split(',').includes('-home-olduser-x-notes')), 'MUTANT RED: a transcript naming no working folder ends the search ⇒ x-notes stranded', N6);
    const N7 = await MUT('const CWD_READ_MAX = 1024 * 1024;', 'const CWD_READ_MAX = 1;', 'm-short-read');
    ok(verdictOf(N7.p1.split(',').includes('-home-olduser-x-notes')), 'MUTANT RED: a read that stops at the first chunk ⇒ the working folder past it is never seen', N7);
    const N8 = await MUT("      rest = text.slice(text.lastIndexOf('\\n') + 1);", "      rest = '';", 'm-no-carry');
    ok(verdictOf(N8.p1.split(',').includes('-home-olduser-x-notes')), 'MUTANT RED: a line split across chunks not carried ⇒ the straddling working folder is lost', N8);
    const N9 = await MUT("projDirOf(cwd) === path.basename(dir) ? 'old' : '?');", "projDirOf(cwd) === path.basename(dir) ? 'old' : 'own');", 'm-mismatch-own');   // stale-pins: kept — a deliberate mutant restoring cure 2's silent «own»
    ok(N9.p1 === WANT && !N9.said.some((l) => /^\[migrate\] home rename: 3 project folder\(s\)/.test(l)), 'MUTANT RED (cure 3): a working folder under the old home that is not the name\'s encoding taken as «own» ⇒ the folder stays SILENTLY (not counted, not said)', N9.said);
    // the OLD user's BARE home folder (conversations started in ~): it names the old user and moves to the new bare folder
    const bareScene = async (CHm, tag) => {
      const hk = { staleUsers: CHm.staleUsers, leftAfterMove: CHm.leftAfterMove, moveUser: CHm.moveUser }, home = mkHome(`bare-${tag}`, ['-home-olduser']);
      await run(require('../' + HRS), mkData(`bare-${tag}/a`), home, hk);
      return { projs: projOf(home), marker: fs.existsSync(path.join(home, '.vibespace', NAME)) };
    };
    const BS = await bareScene(CH, 'real');
    ok(BS.projs === '-home-userN' && verdictOf(BS.marker), 'B-8033 cure 2: the old user\'s BARE home folder alone names the old user, and moves to the new bare folder (resume in ~ finds its conversations)', BS);
    const STALE = '    const m = /^-home-([a-z][a-z0-9]*)(?:-|$)/.exec(d);';
    ok(CHSRC.split(STALE).length === 2, 'ANCHOR: staleUsers reads the bare folder too, spelled once');
    const MB = await bareScene(MH.load('src/harnesses/claude-home.js', editAnchor(CHSRC, STALE, '    const m = /^-home-([a-z][a-z0-9]*)-/.exec(d);', "src/harnesses/claude-home.js"), 'bare-unread'), 'mb');
    ok(MB.projs === '-home-olduser', 'MUTANT RED: the bare folder unread ⇒ the old user is never found from it; its conversations stay where resume no longer looks', MB);
    // relinkLegacy (the symlinked-home deploy) follows the same law — pinned, not driven: its new prefix is the encoding of the
    // WHOLE home path, and a scratch home never encodes to -home-<name>
    ok(gateOf(CHSRC.includes('  const newPrefix = projDirOf(home);')) && verdictOf(CHSRC.includes('    if (underPrefix(d, newPrefix)) continue;')), 'B-8033 cure 3: relinkLegacy uses the same encoder and never renames a folder under the new name (the bare one included)');
    // cure 3: THE RELINK READS NO TRANSCRIPT — lstat FIRST, a link is skipped before anything is opened; it runs at EVERY boot of
    // a symlink deploy, so a read here would be paid at every start
    const relinkReads = (CHm, tag) => {
      const rh = path.join(base, `rl-${tag}`, 'home', 'userN'), RP = path.join(rh, '.claude', 'projects'), TG = path.join(base, `rl-${tag}`, 'target');
      fs.mkdirSync(TG, { recursive: true }); fs.writeFileSync(path.join(TG, 's1.jsonl'), JSON.stringify({ cwd: '/home/olduser/l' }) + '\n');
      fs.mkdirSync(path.join(RP, '-home-olduser-d'), { recursive: true }); fs.writeFileSync(path.join(RP, '-home-olduser-d', 's1.jsonl'), JSON.stringify({ cwd: '/home/olduser/d' }) + '\n');
      fs.symlinkSync(TG, path.join(RP, '-home-olduser-l'));
      const r0 = CHm.readCounts().opens, quietLog = console.log; console.log = () => { };
      try { CHm.relinkLegacy(rh, 'olduser'); CHm.relinkLegacy(rh, 'olduser'); } finally { console.log = quietLog; }
      return CHm.readCounts().opens - r0;
    };
    ok(relinkReads(CH, 'real') === 0, 'B-8033 cure 3: two relinks over a link and a folder open NO transcript (lstat first)');
    const LST = '    let ds; try { ds = fs.lstatSync(full); } catch { continue; }';
    ok(CHSRC.split(LST).length === 2, 'ANCHOR: the relink\'s lstat, spelled once');
    ok(relinkReads(MH.load('src/harnesses/claude-home.js', editAnchor(CHSRC, LST, '    ownerByCwd(full, old);\n' + LST, "src/harnesses/claude-home.js"), 'relink-reads'), 'm9') > 0, 'MUTANT RED: a relink that asks a transcript before its lstat ⇒ reads through the link, at every boot');
    // cure 3 (A): ONE VERDICT PER FOLDER PER BOOT — the move and the count of what is left share it; counted on a fixture of N folders
    const countScene = async (CHm, tag, k = 5) => {
      const h = path.join(base, `n-${tag}`, 'home', 'olduser-x'), P = path.join(h, '.claude', 'projects');
      for (let i = 1; i <= k; i++) for (const [d, cwd] of [[`-home-olduser-p${i}`, `/home/olduser/p${i}`], [`-home-olduser-x-q${i}`, `/home/olduser-x/q${i}`]]) {
        fs.mkdirSync(path.join(P, d), { recursive: true });
        for (const f of ['a.jsonl', 'b.jsonl']) fs.writeFileSync(path.join(P, d, f), JSON.stringify({ type: 'user', cwd }) + '\n');
      }
      const before = CHm.readCounts();
      await run(require('../' + HRS), mkData(`n-${tag}/a`), h, { staleUsers: CHm.staleUsers, leftAfterMove: CHm.leftAfterMove, moveUser: CHm.moveUser });
      const after = CHm.readCounts();
      return { folders: after.folders - before.folders, opens: after.opens - before.opens, n: 2 * k, transcripts: 4 * k, projs: projOf(h).split(',').length };
    };
    const NC = await countScene(CH, 'real');
    console.log(`    B-8033 cure 3 — reads for a fixture of ${NC.n} candidate folders (${NC.transcripts} transcripts): ${NC.folders} folder verdicts, ${NC.opens} transcript opens`);
    ok(NC.folders === NC.n && NC.opens === NC.transcripts, `B-8033 cure 3: ONE verdict per folder per boot — ${NC.n} folders, ${NC.transcripts} transcripts ⇒ ${NC.folders} verdicts and ${NC.opens} opens (each transcript once)`, NC);
    const CTX = 'const ctxOwners = (ctx, home, old) => (ctx && ctx.owners) || (ctx ? (ctx.owners = ownersOf(home, old)) : ownersOf(home, old));';
    ok(CHSRC.split(CTX).length === 2, 'ANCHOR: the shared verdicts, spelled once');
    const NB = await countScene(MH.load('src/harnesses/claude-home.js', editAnchor(CHSRC, CTX, 'const ctxOwners = (ctx, home, old) => ownersOf(home, old);', "src/harnesses/claude-home.js"), 'two-passes'), 'm10');
    console.log(`    …the two passes of cure 2 (the move, then the count of what is left, each reading): ${NB.folders} folder verdicts, ${NB.opens} transcript opens`);
    ok(NB.opens > NC.opens && NB.folders > NC.folders, 'MUTANT RED: each pass reads for itself (cure 2) ⇒ the transcripts are read again by the count of what is left', NB);
    // cure 3 (B): THE STORES ARE REWRITTEN ONLY FOR A USER THE MOVE JUDGED OLD — the person olduser.x, no /home/olduser here: its own
    // folders name «olduser» by their name alone; a paired machine's /home/olduser/proj in mounts.json is NOT rewritten
    const judgedScene = async (Mod, tag) => {
      const h = path.join(base, `j-${tag}`, 'home', 'olduser.x'), P = path.join(h, '.claude', 'projects');
      for (const [d, cwd] of [['-home-olduser-x', '/home/olduser.x'], ['-home-olduser-x-q', '/home/olduser.x/q']]) { fs.mkdirSync(path.join(P, d), { recursive: true }); fs.writeFileSync(path.join(P, d, 's1.jsonl'), JSON.stringify({ type: 'user', cwd }) + '\n'); }
      const dA = mkData(`j-${tag}/a`), dB = mkData(`j-${tag}/b`);
      await run(Mod, dA, h, hook()); await run(Mod, dB, h, hook());   // the first install, then a second one over the same HOME
      return { a: mountOf(dA), b: mountOf(dB), marker: fs.existsSync(path.join(h, '.vibespace', '.home-migrated-olduser-to-olduser.x')) };
    };
    const JS = await judgedScene(require('../' + HRS), 'real');
    ok(JS.a === '/home/olduser/proj' && JS.b === '/home/olduser/proj' && verdictOf(JS.marker), 'B-8033 cure 3: no folder judged «old» ⇒ NO rewrite — a paired machine\'s /home/olduser/proj stays, for the first install and a second one over the same HOME (the marker\'s judged count)', JS);
    const JG = 'if (judgedOld > 0) rewrote = rewriteStores(dataDir, metaDir, old, user, log, retry);';   // B-574d follow: the call hands its retry
    ok(SRC.split(JG).length === 2, 'ANCHOR: the judged gate, spelled once');
    const JM = await judgedScene(MH.load(HRS, SRC.replace(JG, 'if (true) rewrote = rewriteStores(dataDir, metaDir, old, user, log, retry);'), 'rewrite-ungated'), 'm11');
    ok(JM.a === '/home/olduser.x/proj', 'MUTANT RED: the rewrite for an old user named by a folder name alone ⇒ the paired machine\'s path is rewritten', JM);
    // cure 3 (C): A TRANSCRIPT THAT CANNOT BE READ is a FAILED move — not marked, tried again at the next start (a directory named
    // *.jsonl: open succeeds, read fails EISDIR — on every machine, root included)
    const unreadScene = async (CHm, tag) => {
      const home = mkHome(`u-${tag}`, ['-home-olduser-r']), RD = path.join(home, '.claude', 'projects', '-home-olduser-r', 'z.jsonl');
      fs.mkdirSync(RD);
      const hk = { staleUsers: CHm.staleUsers, leftAfterMove: CHm.leftAfterMove, moveUser: CHm.moveUser }, d1 = mkData(`u-${tag}/a`), said = [];
      await run(require('../' + HRS), d1, home, hk, GONE, said);
      const m1 = fs.existsSync(path.join(home, '.vibespace', NAME)), p1 = projOf(home), mount1 = mountOf(d1);
      fs.rmSync(RD, { recursive: true });
      const r2 = Date.now() + 3600e3, rr = require('../' + HRS).migrateHomeRename({ dataDir: d1, metaDir: path.join(d1, 'session-meta'), home, hooks: [hk], log: quiet, homeGone: GONE, now: () => r2 });
      await rr.written;
      return { m1, p1, said, mount1, m2: fs.existsSync(path.join(home, '.vibespace', NAME)), p2: projOf(home), mount2: mountOf(d1) };
    };
    const US = await unreadScene(CH, 'real');
    ok(!US.m1 && US.p1 === '-home-olduser-r' && gateOf(US.said.some((l) => l.includes('could not be made — -home-olduser-r/z.jsonl (EISDIR: a folder has its name: move the folder) — no marker, nothing judged from them; tried again at every start'))) && US.mount1 === '/home/olduser/proj' && gateOf(US.m2) && US.p2 === '-home-userN-r' && US.mount2 === '/home/userN/proj',
      'B-8033 cure 3: a transcript that cannot be read ⇒ a FAILED move — not marked, said (B-574d follow 3: as a look that failed — owed, tried at every start, no try spent), the stores NOT decided yet; once it reads, the next start moves the folder, marks, and rewrites the stores', US);
    const RE = "    if (cwd === READ_ERR) { if (why) { why.code = budget.err || 'error'; why.file = f; } return 'error'; }";
    ok(CHSRC.split(RE).length === 2, 'ANCHOR: the unreadable verdict, spelled once');
    const UM = await unreadScene(MH.load('src/harnesses/claude-home.js', editAnchor(CHSRC, RE, '    if (cwd === READ_ERR) return null;', "src/harnesses/claude-home.js"), 'unread-undecided'), 'm12');
    ok(UM.m1 === true, 'MUTANT RED: an unreadable transcript taken as «undecided» ⇒ the move is marked whole at once — one NFS hiccup strands the old project for good', UM);
    // …and a folder that can NEVER move does not make the whole move run again at every start for ever: MOVE_TRIES starts (one a
    // TRY_GAP_MS — a restart loop spends one), then said once and marked
    const HOUR = 3600e3, T0 = Date.UTC(2026, 10, 18, 4, 0);
    const triesScene = async (Mod, tag, stepMs) => {
      const hk = hook(), home = mkHome(`t-${tag}`, ['-home-olduser-blocked']);
      fs.writeFileSync(path.join(home, '.claude', 'projects', '-home-userN-blocked'), 'a FILE where the new folder would go — it stays');
      const d1 = mkData(`t-${tag}/a`), out = [];
      for (let i = 0; i < 4; i++) {
        const said = [];
        const r = Mod.migrateHomeRename({ dataDir: d1, metaDir: path.join(d1, 'session-meta'), home, hooks: [hk], log: { log() { }, warn: (l) => said.push(String(l)) }, homeGone: GONE, now: () => T0 + i * stepMs });
        await r.written;
        out.push({ marker: fs.existsSync(path.join(home, '.vibespace', NAME)), said });
      }
      return out;
    };
    const tried = (o) => o.said.some((l) => /could not be moved — no marker; tried again at the next start/.test(l)), gave = (o) => o.said.some((l) => /could not be moved in 3 starts — it stays under the old name; marked, not tried again/.test(l));
    const TS = await triesScene(require('../' + HRS), 'real', HOUR);
    ok(!TS[0].marker && gateOf(tried(TS[0])) && !TS[1].marker && gateOf(tried(TS[1])) && gateOf(TS[2].marker) && gateOf(gave(TS[2])) && gateOf(TS[3].marker) && !tried(TS[3]) && !gave(TS[3]),
      'B-8033 cure 2: a folder that can never move is tried at 3 starts an hour apart, then the move is MARKED and said once — the 4th start runs nothing', TS.map((o) => ({ marker: o.marker, said: o.said.length })));
    const vsDir = path.join(base, 't-real', 'home', 'userN', '.vibespace');
    ok(!fs.readdirSync(vsDir).some((f) => /\.tries(\.tmp)?$/.test(f)), 'B-8033 cure 3: the tries are written by temp and rename and REMOVED once the move is marked', fs.readdirSync(vsDir));
    const TL = await triesScene(require('../' + HRS), 'loop', 60e3);
    ok(verdictOf(TL.every((o) => !o.marker && tried(o))), 'B-8033 cure 2: a restart LOOP (4 starts a minute apart) spends one try — it never gives up in minutes', TL.map((o) => o.marker));
    const TRIES = 'const MOVE_TRIES = 3, TRY_GAP_MS = 10 * 60e3;';
    ok(SRC.split(TRIES).length === 2, 'ANCHOR: the bound of tries and their gap, spelled once');
    const TM = await triesScene(MH.load(HRS, SRC.replace(TRIES, 'const MOVE_TRIES = Infinity, TRY_GAP_MS = 10 * 60e3;'), 'tries-unbounded'), 'm7', HOUR);
    ok(!TM[3].marker && verdictOf(tried(TM[3])), 'MUTANT RED: no bound ⇒ the whole move runs again at every start for ever', TM.map((o) => o.marker));
    const TG = await triesScene(MH.load(HRS, SRC.replace(TRIES, 'const MOVE_TRIES = 3, TRY_GAP_MS = 0;'), 'tries-no-gap'), 'm8', 60e3);
    ok(verdictOf(TG[2].marker), 'MUTANT RED: every start a try ⇒ a restart loop gives up for good in three minutes', TG.map((o) => o.marker));
    // …and a new folder that LACKS a transcript the old one still holds is a FAILED move (tried again), never a same-name leftover
    const lh = path.join(base, 'left', 'home', 'userN'), LP = path.join(lh, '.claude', 'projects');
    fs.mkdirSync(path.join(LP, '-home-olduser-a'), { recursive: true }); fs.mkdirSync(path.join(LP, '-home-userN-a'), { recursive: true });
    for (const f of ['s1.jsonl', 's2.jsonl']) fs.writeFileSync(path.join(LP, '-home-olduser-a', f), JSON.stringify({ cwd: '/home/olduser/a' }) + '\n');
    fs.writeFileSync(path.join(LP, '-home-userN-a', 's1.jsonl'), '{}\n');
    const LA = CH.leftAfterMove(lh, 'olduser', 'userN');
    ok(LA.failed === 1 && LA.sameName === 0, 'B-8033 cure r2: the new folder lacks s2.jsonl the old one holds ⇒ failed (no marker, tried again)', LA);
    const FSOME = "    if (bad) cannot(`${nd}/${bad[0]}`, bad[1]); else if (looks.some(([, l]) => l === 'absent')) failed++; else sameName++;";
    ok(CHSRC.split(FSOME).length === 2, 'ANCHOR: leftAfterMove\'s missing-transcript test, spelled once');
    const MLA = MH.load('src/harnesses/claude-home.js', editAnchor(CHSRC, FSOME, '    sameName++;   // MUTANT: the transcripts not compared', "src/harnesses/claude-home.js"), 'left-names-unread').leftAfterMove(lh, 'olduser', 'userN');
    ok(MLA.sameName === 1 && MLA.failed === 0, 'MUTANT RED: the transcripts not compared ⇒ the move is called whole, s2.jsonl stranded under the old name for good', MLA);
    const SJ = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
    ok(gateOf(/require\('\.\/src\/server\/home-rename\.js'\)\.migrateHomeRename\(\{ dataDir: path\.join\(__dirname, 'data'\), metaDir: META_DIR \}\);/.test(SJ)) && !/function migrateHomeRename/.test(SJ),
      'server.js runs it at boot through the module (its data/, its session metas) and keeps no copy of its own');
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
// ── B-a09e: A MIGRATION WHOSE STORE WRITE IS DEFERRED IS A STEPPED ONE (the census) ──────────────────────────────────────
// Every migration body in src/server/migrations.js that holds a report's `.write` (an engine's queued store write) RETURNS the promise
// of it landing — the runner records it then; never a write that only gets a .catch (recorded before it lands). RED (anchored): the
// stamp's old body (the write not returned) is named.
{
  const { anchored } = await import('./scratch.mjs');
  const MIG = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src/server/migrations.js'), 'utf8');
  const steppedCensus = (src) => {
    const bad = [];
    const parts = src.split(/\n {6}id: '/).slice(1);
    for (const part of parts) {
      const id = part.slice(0, part.indexOf("'"));
      const body = part.split(/\n {4}\},?\n/)[0];
      if (!/\brep\.write\b/.test(body)) continue;
      if (!/return Promise\.resolve\(rep\.write\)\.then\(/.test(body) || /rep\.write\.catch\(/.test(body)) bad.push(id);   // stale-pins: kept — a deliberate absence check (no body only catches its write)
    }
    return bad;
  };
  const badNow = steppedCensus(MIG);
  ok(badNow.length === 0 && verdictOf(/return Promise\.resolve\(rep\.write\)\.then\(/.test(MIG)), 'B-a09e census: every migration holding a report\'s queued write RETURNS the promise of its landing (a stepped migration) — none is recorded before its write lands', badNow);
  const RET = "        return Promise.resolve(rep.write).then(() => ({ stamped: rep.stamped.length, skipped: rep.skipped.length }));\n";
  const planted = anchored(MIG, RET, "        rep.write.catch(() => { });   // MUTANT: the release's road — recorded before the write lands\n", 'the stamp returns its landing');
  ok(verdictOf(steppedCensus(planted).includes('2026-09-channel-credential-key')), 'B-a09e CONTROL (the stamp\'s write not returned, in a copy of the text): the census names it', steppedCensus(planted));
}
// ── 主开发 r20215: A SECOND RUN BEHIND WHAT A PERSON DID IN BETWEEN ─────────────────────────────────────────────────────────────
// A step that is written down behind the open door (a stepped one, one of the landing of the channels' index, one that waited for the For-you list) has its line a moment after its work, and a hub that dies in that moment runs it
// again, over whatever was done since. So each of them has a row here: why that run undoes nobody's act. A new one with no row is red, and so is a row whose step is gone.
{
  const { anchored } = await import('./scratch.mjs'), MIG = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src/server/migrations.js'), 'utf8');
  const AGAIN = {
    '2026-09-channel-credential-key': 'stamps only an account that has no stamp', '2026-09-channel-custom-client-inline': 'moves only an account that still says «own», which the move takes away', '2026-09-channels-aggregated-im': 'its mark (`tracked`) is gone with the first run; an account and a conversation are stamped only where they have no time',
    '2026-09-channels-access-watchers': 'lifts the old shape, and nothing has it behind the first run', '2026-09-channel-threads-derive': 'stamps only an account with no reaction rule; what it asks to be read anew is no act', '2026-09-spend-notices-expire': 'only the notices of before structured words, and only open ones get an end',
    '2026-09-backfill-ledger-by-slot': 'goes on from its own archive: a row that was turned is not turned again', '2026-10-grants-unify': 'the old lists STAY: what was carried is written in the store with its rows, and a row that was taken away since is not carried again (test-grants-landing ⑤ b)',
    '2026-10-closed-access-pointers-hidden': 'only what was closed in the old way: a close of today has another word', '2026-10-usage-ledger-dedup': 'takes doubles out of files that no person writes', '2026-10-job-secrets-retired': 'its notice, once closed, stays closed as long as the list keeps it; behind that it is told once more, and nothing moves', CLOAK_MIGRATION_ID: 'nothing has the old shape behind the first run, and the earlier download is laid in once: behind a run that ended, an empty row is a person\'s',
    '2026-11-job-secrets-buttons': 'only an open notice is filed again', '2026-11-kept-browser-notes': 'writes a note only where there is none', '2026-12-folder-set-keys': 'turns only a key that has the old form; a turned one stands', '2026-12-plan-beside-mode': 'the list says that it was done, in the write that did it: a «plan» picked since for every start is the mode itself, and stays (test-plan-layer ⑦)',
    '2026-12-task-group-member-names': 'adds nobody: a name taken out since is not in the list it reads, and a mark keeps it out', '2026-12-kept-seeds-gone': 'takes away a folder that nothing writes any more',
  };
  const behind = (src) => src.slice(0, src.indexOf('  /** 2026-12-kept-seeds-gone, its pass')).split(/\n {6}id: /).slice(1).map((part) => { const id = (/^'([^']+)'/.exec(part) || /^(\w+)/.exec(part) || [])[1], body = part.split(/\n {4}\},?\n/)[0], run = body.slice(Math.max(0, body.search(/\brun\(/))); return /after: 'channels-index'/.test(body) || /\.then\(|\basync\b|liveTodos\(|jsTell\(|migrateCloakToPlugin\(|keptSeedsGone\(/.test(run) ? id : null; }).filter(Boolean);
  const judge = (src) => { const ids = behind(src); return { none: ids.filter((id) => !AGAIN[id]), gone: Object.keys(AGAIN).filter((id) => !ids.includes(id)) }; }, now = judge(MIG);
  ok(!now.none.length && !now.gone.length && behind(MIG).length === Object.keys(AGAIN).length, 'r20215: each step that is written down behind the open door says why a second run undoes no act of a person', now);
  const ROW = "    {\n      id: '2026-12-team-record',", planted = judge(anchored(MIG, ROW, "    {\n      id: '2099-01-made-up',\n      run() { return Promise.resolve(lists()).then(() => ({})); },\n    },\n" + ROW, 'a step with no row'));
  ok(JSON.stringify(planted) === JSON.stringify({ none: ['2099-01-made-up'], gone: [] }), 'RED CONTROL: a new stepped migration with no word on its second run is named', planted);
}
// ── r2999 (row B-f276, MG1 first): THE LEDGER's OWN READ — a ledger that is THERE and could not be read is NOT an empty ledger ──
// NOTHING runs at that start (hub and device alike), the ledger is NOT rewritten, the start goes on and SAYS SO once; only «not
// there» is a first start. The unreadable file is a PLACED refusal of the read call (fs.readFileSync answers EIO for that one
// path) — never a mount, never a mode change
{
  console.log('r2999 the ledger\'s own read');
  const REPO_R = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const runSrc2 = fs.readFileSync(path.join(REPO_R, 'src/migration-runner.js'), 'utf8');
  const refused = (file, code, fn) => { const real = fs.readFileSync; fs.readFileSync = function (p, ...a) { if (String(p) === file) throw Object.assign(new Error(`${code}: a placed refusal of the read, '${p}'`), { code }); return real.call(this, p, ...a); }; try { return fn(); } finally { fs.readFileSync = real; } };
  const probe = (ran) => [{ id: 'r2999-a', run: () => { ran.push('a'); } }, { id: 'r2999-b', run: () => { ran.push('b'); } }];
  const world = (name, text) => { const d = path.join(tmp, name); fs.mkdirSync(d, { recursive: true }); const f = path.join(d, 'migrations.json'); if (text !== null) fs.writeFileSync(f, text); return f; };
  const LEDGER = JSON.stringify({ applied: { 'r2999-a': 1795000000000 } }, null, 2);
  const runWith = (R, f, code) => { const ran = [], warned = []; const go = () => R.runMigrations({ ledgerPath: f, migrations: probe(ran), log: () => { }, warn: (m) => warned.push(m) }); const res = code ? refused(f, code, go) : go(); return { res, ran, warned, bytes: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null }; };
  // (a) THERE AND UNREADABLE (EIO): nothing runs, nothing rewritten, said once
  const fa = world('r2999-eio', LEDGER), a = runWith(require('../src/migration-runner.js'), fa, 'EIO');
  ok(a.ran.length === 0 && a.bytes === LEDGER && a.res.length === 2 && gateOf(a.res.every((r) => r.status === 'failed' && r.code === 'ledger-unread')) && !!a.res.ledgerUnread && a.warned.filter((m) => /is there and could not be read \(EIO\)/.test(m)).length === 1,
    'r2999 a ledger THERE and unreadable (EIO): NOTHING runs (not even the one it never recorded), the ledger is NOT rewritten, every migration answers failed by that one cause, said ONCE', { ran: a.ran, res: a.res, warned: a.warned });
  // (b) THERE AND TORN (its bytes do not parse): the same
  const torn = LEDGER.slice(0, 20), fb = world('r2999-torn', torn), b = runWith(require('../src/migration-runner.js'), fb, null);
  ok(b.ran.length === 0 && b.bytes === torn && gateOf(b.res.every((r) => r.code === 'ledger-unread')) && verdictOf(/its bytes do not parse/.test(b.res.ledgerUnread || '')), 'r2999 a TORN ledger (its bytes do not parse): nothing runs, its bytes stay as they are, said', { ran: b.ran, res: b.res });
  // (c) NOT THERE: a first start — every migration runs and the ledger is written
  const fc = world('r2999-none', null), c = runWith(require('../src/migration-runner.js'), fc, null);
  ok(c.ran.join() === 'a,b' && !!c.bytes && JSON.parse(c.bytes).applied['r2999-b'] > 0, 'r2999 a ledger NOT THERE is a first start: every migration runs and the ledger is written', { ran: c.ran });
  // (d) the next start, the read answering again: the ledger it kept is read — only the one never recorded runs
  const d = runWith(require('../src/migration-runner.js'), fa, null);
  ok(d.ran.join() === 'b', 'r2999 the NEXT start (the read answers): the ledger it kept is read — only the migration it never recorded runs', { ran: d.ran });
  // RED: today's read (any failure = «nothing was ever applied»)
  const OLD_READ = "function readLedger(ledgerPath) {\n  let ledger = { applied: {} };\n  try { ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf-8')); } catch { }\n  if (!ledger || typeof ledger !== 'object') ledger = { applied: {} };\n  if (!ledger.applied || typeof ledger.applied !== 'object') ledger.applied = {};\n  return ledger;\n}\n";   // stale-pins: kept (today's read, the red control)
  const NEW_HEAD = runSrc2.slice(runSrc2.indexOf('function readLedger(ledgerPath) {\n'), runSrc2.indexOf('const ledgerBytes = '));
  const OldRead = mutantCopies('migrations-ledger', REPO_R).load('src/migration-runner.js', anchored(runSrc2, NEW_HEAD, OLD_READ, 'today\'s ledger read'), 'old-ledger-read');
  const fr = world('r2999-red', LEDGER), r = runWith(OldRead, fr, 'EIO');
  ok(r.ran.join() === 'a,b' && r.bytes !== LEDGER, 'r2999 RED today\'s read: an unreadable ledger reads as «nothing applied» — every migration runs AGAIN and the ledger is rewritten', { ran: r.ran });
  // (e) A STEPPED migration that ENDS while the ledger cannot be read: not recorded, the ledger not rewritten, said as failed
  // (it runs again at the next start) — RED: the late record without its guard: said to have run, and recorded nowhere
  const stepped = (R, f) => new Promise((done) => {
    const warned = [], late = [];
    let release = null; const gate = new Promise((r) => { release = r; });
    const res = R.runMigrations({ ledgerPath: f, migrations: [{ id: 'r2999-step', run: () => gate.then(() => ({ n: 1 })) }], log: () => { }, warn: (m) => warned.push(m), onLate: (r) => late.push(r) });
    const real = fs.readFileSync, unhandled = [];
    const onUn = (e) => unhandled.push(String((e && e.message) || e));
    process.on('unhandledRejection', onUn);
    const no = (p0) => Object.assign(new Error(`EIO: a placed refusal of the read, '${p0}'`), { code: 'EIO' }), beside = fs.promises.readFile;   // (r20215: an end reads it beside the loop)
    fs.readFileSync = function (p0, ...a) { if (String(p0) === f) throw no(p0); return real.call(this, p0, ...a); }; fs.promises.readFile = async (p0, ...a) => { if (String(p0) === f) throw no(p0); return beside.call(fs.promises, p0, ...a); };
    release();
    const t0 = Date.now(), settle = () => { if (!(late.length || unhandled.length) && Date.now() - t0 < 2000) return setTimeout(settle, 5); setTimeout(() => { fs.readFileSync = real; fs.promises.readFile = beside; process.off('unhandledRejection', onUn); done({ res, warned, late, unhandled, bytes: real.call(fs, f, 'utf8') }); }, 5); };   // r3244 / r3288 (4): the late answer awaited on a short timer, bounded — never a fixed sleep nor a spinning immediate
    setTimeout(settle, 5);
  });
  const fe = world('r2999-step', LEDGER), e = await stepped(require('../src/migration-runner.js'), fe);
  ok(gateOf(e.res[0]) && e.res[0].status === 'started' && e.bytes === LEDGER && e.late.length === 1 && e.late[0].status === 'failed' && e.late[0].code === 'ledger-unread' && e.unhandled.length === 0 && verdictOf(e.warned.some((m) => /r2999-step ended but is not recorded/.test(m))),
    'r2999 a STEPPED migration ending while the ledger cannot be read (EIO): not recorded, the ledger NOT rewritten, said as failed (it runs again next start)', { late: e.late, warned: e.warned, unhandled: e.unhandled });
  const LATE_GUARD = runSrc2.slice(runSrc2.indexOf('          if (late) {'), runSrc2.indexOf('          log(`[migrate] ${m.id} ✓ (stepped)`);'));
  const NoGuard = mutantCopies('migrations-ledger-late', REPO_R).load('src/migration-runner.js', anchored(runSrc2, LATE_GUARD, '', 'the late record without its guard'), 'late-no-guard');
  const fe2 = world('r2999-step-red', LEDGER), e2 = await stepped(NoGuard, fe2);
  ok(e2.late.length === 1 && e2.late[0].status === 'ran' && e2.bytes === LEDGER, 'r2999 RED the late record without its guard: it is said to have run, and no ledger holds it', { late: e2.late, unhandled: e2.unhandled });
  // THE SHAPES THAT HOLD NO LEDGER (r3244): an object with no `applied` map (none, a string, a list) is TORN — never «nothing applied»
  for (const [tag, text] of [['no-applied', JSON.stringify({ reports: {} })], ['applied-string', JSON.stringify({ applied: 'x' })], ['applied-list', JSON.stringify({ applied: ['r2999-a'] })]]) {
    const fs1 = world('r2999-shape-' + tag, text), s1 = runWith(require('../src/migration-runner.js'), fs1, null);
    ok(s1.ran.length === 0 && s1.bytes === text && gateOf(s1.res.every((r) => r.code === 'ledger-unread')) && verdictOf(/holds no list of what ran/.test(s1.res.ledgerUnread || '')), `r3244 a ledger whose bytes hold no list of what ran (${tag}) is TORN: nothing runs, its bytes stay`, { ran: s1.ran, res: s1.res });
  }
  // THE ONE FOR-YOU ITEM (r3244): the boot's notice reaches no page — the runner files ONE item with a fixed key through the failed
  // migration's road: the file by its plain name and the person's way out; the first start whose ledger reads closes it
  const forYou = () => { const items = []; return { items, add(key, it) { const x = { id: 't' + (items.length + 1), key, ...it, status: 'open' }; const old = items.find((y) => y.itemKey === it.itemKey && y.status === 'open'); if (old) { Object.assign(old, it); return old; } items.push(x); return x; }, idsWhere(fn) { return items.filter((i) => fn({ ...i, sessionKey: i.key })).map((i) => i.id); }, setStatus(id, st) { const i = items.find((y) => y.id === id); if (i) i.status = st; } }; };
  const RUN = require('../src/migration-runner.js');
  const itemRun = (R, f, code, todos) => { const go = () => R.runMigrations({ ledgerPath: f, migrations: probe([]), log: () => { }, warn: () => { }, todos }); return code ? refused(f, code, go) : go(); };
  {
    const T1 = forYou(), fe1 = world('r3244-item-eio', LEDGER);
    itemRun(RUN, fe1, 'EIO', T1); itemRun(RUN, fe1, 'EIO', T1);   // two starts, the read still refused: still ONE item
    const it = T1.items.filter((i) => i.itemKey === RUN.LEDGER_ITEM);
    ok(it.length === 1 && it[0].status === 'open' && gateOf(/data migrations did not run at startup: r3244-item-eio\/migrations\.json could not be read/i.test(it[0].text)) && gateOf(/Reading it failed \(EIO\); it is read again at the next start\./.test(it[0].detail)) && gateOf(/closes by itself/.test(it[0].detail)) && !it[0].text.includes(tmp),
      'r3244 THE LEDGER UNREAD (EIO), twice: ONE For-you item with its fixed key — the file by its plain name, «read again at the next start», never an absolute path', T1.items);
    itemRun(RUN, fe1, null, T1);   // the read answers
    ok(T1.items.filter((i) => i.itemKey === RUN.LEDGER_ITEM && i.status === 'open').length === 0, 'r3244 …the first start whose ledger reads CLOSES it', T1.items);
    const T2 = forYou(), fe2 = world('r3244-item-torn', LEDGER.slice(0, 15));
    itemRun(RUN, fe2, null, T2);
    const it2 = T2.items.filter((i) => i.itemKey === RUN.LEDGER_ITEM);
    ok(it2.length === 1 && verdictOf(/does not mend by itself: restore it from a copy, or move it aside/.test(it2[0].detail)), 'r3244 A TORN LEDGER: its item says the way out (restore it from a copy, or move it aside) — it does not mend by itself', it2);
    const NoItem = mutantCopies('migrations-ledger-item', REPO_R).load('src/migration-runner.js', anchored(runSrc2, '    sayLedgerUnread(todos, ledgerPath, ledger, warn);', '    // (r3244 red: no item)', 'the unread ledger without its item'), 'no-ledger-item');
    const T3 = forYou(); itemRun(NoItem, world('r3244-item-red', LEDGER), 'EIO', T3);
    ok(T3.items.length === 0, 'r3244 RED without the item (today): the unread ledger is a journal line only — nothing in For you', T3.items);
  }
  // THE HUB: one notice, never one an id — and the For-you item rides the hub's own store (the registry hands it)
  const rootH = path.join(tmp, 'r2999-hub'); fs.mkdirSync(path.join(rootH, 'data'), { recursive: true });
  const ledH = path.join(rootH, 'data', 'migrations.json'); fs.writeFileSync(ledH, LEDGER);
  const notices = [], TH = forYou();
  const mmH = create({ rootDir: rootH, homeDir: scratchHomeDir, serverNotice: (k) => notices.push(k), userTodos: TH });
  refused(ledH, 'EIO', () => mmH.runLocalMigrations({ only: ['2026-10-vault-always-to-grants'] }));
  ok(notices.filter((k) => k === 'migrations-ledger-unread').length === 1 && !notices.some((k) => /^migration-failed:/.test(k)) && fs.readFileSync(ledH, 'utf8') === LEDGER && TH.items.filter((i) => i.itemKey === RUN.LEDGER_ITEM).length === 1 && verdictOf(/data\/migrations\.json could not be read/.test(TH.items[0].text)),   // stale-pins: kept (the item's words built at run time: «{file} could not be read» with the ledger's plain name)
    'r2999 THE HUB: its boot\'s migrations over an unreadable ledger — ONE notice (migrations-ledger-unread), no notice an id, the ledger untouched, and ONE For-you item naming data/migrations.json (r3244)', { notices, items: TH.items });
  {
    const MIG_SRC2 = fs.readFileSync(path.join(REPO_R, 'src/server/migrations.js'), 'utf8');
    const EARLY = "    if (results && results.ledgerUnread) { try { serverNotice?.('migrations-ledger-unread', `Data migrations did not run at this start: ${results.ledgerUnread}.`, { level: 'warn' }); } catch { } return; }\n";
    const PerId = mutantCopies('migrations-hub-notice', REPO_R).load('src/server/migrations.js', anchored(MIG_SRC2, EARLY, '', 'the hub without its one notice'), 'hub-per-id');
    const rootR = path.join(tmp, 'r2999-hub-red'); fs.mkdirSync(path.join(rootR, 'data'), { recursive: true });
    const ledR = path.join(rootR, 'data', 'migrations.json'); fs.writeFileSync(ledR, LEDGER);
    const nR = [];
    refused(ledR, 'EIO', () => PerId.create({ rootDir: rootR, homeDir: scratchHomeDir, serverNotice: (k) => nR.push(k) }).runLocalMigrations({ only: ['2026-10-vault-always-to-grants'] }));
    ok(gateOf(nR.some((k) => /^migration-failed:/.test(k))) && !nR.includes('migrations-ledger-unread'), 'r3244 RED the hub without its one notice (a reader\'s point): one notice an id, never the cause once', nR);
  }
  // THE VAULT's SETUP over an unread ledger names THAT cause (r3244's should) — pinned: the setup needs a vault world (its suite runs it)
  {
    const VE = fs.readFileSync(path.join(REPO_R, 'src/server/vault-engine.js'), 'utf8');
    ok(gateOf(VE.includes("if (res && res.code === 'ledger-unread' && !lost.length) return { ok: false, code: 'migration_failed', why: `${ledgerFileOf(path.join(dataDir, 'migrations.json'))} could not be read (${res.unread || 'unread'}) — no key file was sealed, every file is as it was` };")) && gateOf(VE.includes("const { runMigrations, ledgerFileOf } = require('../migration-runner.js');")) && verdictOf(/unread: ledger\.unread \}\)\);/.test(runSrc2)),
      'r3244 PIN: the vault\'s setup over an unread ledger refuses with THAT cause (data/migrations.json could not be read), never «a key file could not be sealed»; the runner hands the cause on each held row');
  }
  // THE DEVICE: its registry goes through the same runner (src/agentd/agentd.js) — its own journal line, nothing rewritten
  const AG = fs.readFileSync(path.join(REPO_R, 'src/agentd/agentd.js'), 'utf8');
  const fd = world('r2999-device', LEDGER), lines = [];
  const dv = refused(fd, 'EIO', () => require('../src/migration-runner.js').runMigrations({ ledgerPath: fd, migrations: [], log: (m) => lines.push(m), warn: (m) => lines.push(m) }));
  ok(gateOf(AG.includes("runMigrations({ ledgerPath: path.join(STATE, 'migrations.json'), migrations: DEVICE_MIGRATIONS, log: (m) => process.stderr.write(m + '\\n'), warn: (m) => process.stderr.write(m + '\\n') });")) && !!dv.ledgerUnread && lines.filter((m) => /is there and could not be read \(EIO\)/.test(m)).length === 1 && fs.readFileSync(fd, 'utf8') === LEDGER,
    'r2999 THE DEVICE: its registry\'s ledger goes through the same runner (pinned) — an unreadable one runs nothing, rewrites nothing, and says it once in the device\'s journal (its warn → stderr)', lines);
}
// ── MG1 (row B-f276, r2929 / r2944): A MIGRATION WHOSE INPUT COULD NOT BE READ HAS NOT RUN — one leg for each kind of read, each with
// a PLACED refusal of the read call (that fs function answers EIO for that one path: never a mount, never a mode change) and its red
// (today's read planted back in a copy); only «not there» is nothing to do. The device registry has no migration of its own
// (DEVICE_MIGRATIONS is empty): its ledger's read is r2999's leg above.
{
  console.log('MG1 a migration whose input could not be read has not run');
  const MIG_SRC = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
  const MUT = mutantCopies('migrations-mg1', REPO_ROOT);
  const today = (from, to, what, mode) => MUT.load('src/server/migrations.js', editAnchor(MIG_SRC, from, to, 'src/server/migrations.js', mode), what);
  const placed = (calls, file) => {   // → restore(): `calls` refused (EIO) for `file`
    const real = {};
    for (const k of calls) { real[k] = fs[k]; fs[k] = function (p0, ...a) { if (String(p0) === file) throw Object.assign(new Error(`EIO: a placed refusal of ${k}, '${p0}'`), { code: 'EIO' }); return real[k].call(this, p0, ...a); }; }
    return () => { for (const k of calls) fs[k] = real[k]; };
  };
  const refusing = (calls, file, fn) => { const undo = placed(calls, file); try { return fn(); } finally { undo(); } };
  const quietly = (fn) => { const o = [console.log, console.warn]; console.log = console.warn = () => { }; try { return fn(); } finally { [console.log, console.warn] = o; } };
  const world = (name) => { const r = path.join(tmp, 'mg1-' + name); fs.mkdirSync(path.join(r, 'data', 'archive'), { recursive: true }); return { r, d: path.join(r, 'data') }; };
  const runOne = (mod, r, id, opts = {}) => {
    const notices = [];
    const res = quietly(() => mod.create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: (k) => notices.push(k), ...opts }).runLocalMigrations({ only: [id] }).find((x) => x.id === id));
    let led = {}; try { led = JSON.parse(fs.readFileSync(path.join(r, 'data', 'migrations.json'), 'utf8')); } catch { }
    return { res, notices, recorded: !!(led.applied && led.applied[id]), report: led.reports ? led.reports[id] : undefined };
  };
  const notRun = (x) => !!(x.res && x.res.status === 'failed' && x.res.code === 'migration-input-unread' && !x.recorded);
  const MIG = { create };
  // ① THE MIGRATION'S OWN READ OF A STORE (2026-08-archive-dormant-task-plans, data/task-groups.json): unreadable, torn, not there
  {
    const ID = '2026-08-archive-dormant-task-plans', DOC = JSON.stringify({ tasks: { t1: { plan: ['a', 'b'] } } });
    const a = world('own-eio'), fa = path.join(a.d, 'task-groups.json'); fs.writeFileSync(fa, DOC);
    const ra = refusing(['readFileSync'], fa, () => runOne(MIG, a.r, ID));
    ok(gateOf(notRun(ra)) && fs.readFileSync(fa, 'utf8') === DOC && gateOf(/^task-groups\.json is there and could not be read \(EIO\) — not run: the next start tries again/.test(ra.res.error)) && !ra.res.error.includes(tmp), 'MG1 ① its OWN read of a store refused (EIO): NOT RUN — failed by that cause, not recorded, the store untouched; the notice names the file plainly and says the next start tries again', ra.res);
    const b = world('own-torn'), fb = path.join(b.d, 'task-groups.json'); fs.writeFileSync(fb, DOC.slice(0, 15));
    const rb = runOne(MIG, b.r, ID);
    ok(gateOf(notRun(rb)) && verdictOf(/its bytes do not parse — not run: it does not mend by itself; move it aside \(or restore it\)/.test(rb.res.error)), 'MG1 ① …its bytes there and TORN: not run (never «no store»), and the notice says the way out — it does not mend by itself: move it aside or restore it (r3246)', rb.res);
    const c = world('own-none'), rc = runOne(MIG, c.r, ID);
    ok(gateOf(rc.res) && rc.res.status === 'ran' && verdictOf(rc.recorded), 'MG1 ① …NOT THERE: nothing to do — recorded as before', rc.res);
    const Today = today("        const doc = MR.readJson(f, 'task-groups.json'); if (!doc) return; // no store yet = nothing to do; MG1: unread or torn = not run\n",
      "        let doc; try { doc = JSON.parse(fs.readFileSync(f, 'utf-8')); } catch { return; } // no store yet = nothing to do\n", 'mg1-own-today');   // stale-pins: kept (today's read — the red control's line)
    const red = world('own-red'), fr = path.join(red.d, 'task-groups.json'); fs.writeFileSync(fr, DOC);
    const rr = refusing(['readFileSync'], fr, () => runOne(Today, red.r, ID));
    ok(gateOf(rr.res) && rr.res.status === 'ran' && verdictOf(rr.recorded), 'MG1 ① RED today\'s read: the unreadable store reads as «no store yet» — recorded as run, never tried again', rr.res);
    // ⑨ AN EARLIER ARCHIVE it adds to, refused: never written over with this run's plans alone
    const e = world('arch-eio'), fe = path.join(e.d, 'task-groups.json'), arch = path.join(e.d, 'archive', 'task-plans-legacy.json');
    fs.writeFileSync(fe, DOC); const ARCH = JSON.stringify({ t0: ['earlier'] }); fs.writeFileSync(arch, ARCH);
    const re = refusing(['readFileSync'], arch, () => runOne(MIG, e.r, ID));
    ok(gateOf(notRun(re)) && fs.readFileSync(arch, 'utf8') === ARCH && fs.readFileSync(fe, 'utf8') === DOC, 'MG1 ⑨ the earlier ARCHIVE it adds to refused (EIO): not run — the archive and the store as they were', re.res);
    const TodayA = today("        const prev = MR.readJson(out, 'archive/' + path.basename(out)) || {};   // MG1: an earlier archive unread is never written over with this run's alone\n",
      "        let prev = {}; try { prev = JSON.parse(fs.readFileSync(out, 'utf-8')); } catch { }\n", 'mg1-arch-today', 'first');   // stale-pins: kept (today's read); 'first': the archived members' read has the same text, after it
    const e2 = world('arch-red'), fe2 = path.join(e2.d, 'task-groups.json'), arch2 = path.join(e2.d, 'archive', 'task-plans-legacy.json');
    fs.writeFileSync(fe2, DOC); fs.writeFileSync(arch2, ARCH);
    const re2 = refusing(['readFileSync'], arch2, () => runOne(TodayA, e2.r, ID));
    ok(gateOf(re2.recorded) && !JSON.parse(fs.readFileSync(arch2, 'utf8')).t0, 'MG1 ⑨ RED today\'s read: the earlier archive is written over with this run\'s plans alone (its entry lost)', re2.res);
  }
  // r3246 (1): A REFUSAL NAMES A FILE PLAINLY — under the run's data folder «data/<its place>», anywhere else its last name alone,
  // never an absolute path (a helper's own catch hands its whole path)
  {
    const MRD = require('../src/migration-reads.js'), D = path.join(tmp, 'mg1-names', 'data'), eio = () => Object.assign(new Error('EIO'), { code: 'EIO' });
    const said = (fn) => { try { fn(); return null; } catch (e) { return e && e.message; } };
    const inData = said(() => MRD.during(() => MRD.absentOr(eio(), path.join(D, 'session-meta', 'cw-a.json')), D));
    const elsewhere = said(() => MRD.during(() => MRD.absentOr(eio(), path.join(scratchHomeDir, '.agent-browser', 'config.json')), D));
    const outside = said(() => MRD.absentOr(eio(), path.join(D, 'session-meta', 'cw-a.json')));
    ok(gateOf(/^data\/session-meta\/cw-a\.json is there and could not be read \(EIO\)/.test(inData || '')) && gateOf(/^config\.json is there/.test(elsewhere || '')) && !String(inData).includes(tmp) && !String(elsewhere).includes(tmp) && outside === null,
      'MG1 r3246 (1): a refusal names a file under the data folder as data/<its place> and any other by its last name — never an absolute path; outside a migration the helper keeps its answer', { inData, elsewhere, outside });
  }
  // ② ITS OWN LISTING (2026-10-usage-ledger-dedup, data/usage-history)
  {
    const ID = '2026-10-usage-ledger-dedup';
    const a = world('list-eio'), dir = path.join(a.d, 'usage-history'); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'events-2026-10.ndjson'), '{"rid":"r1"}\n');
    const ra = refusing(['readdirSync'], dir, () => runOne(MIG, a.r, ID));
    ok(verdictOf(notRun(ra)), 'MG1 ② its own LISTING refused (EIO): not run (never «no shards»)', ra.res);
    const Today = today("        names = (MR.list(dir, 'usage-history') || []).filter((f) => LD.SHARD_RE.test(f)).sort();   // MG1: not there = no shards; any other failed list = not run\n",
      "        try { names = fs.readdirSync(dir).filter((f) => LD.SHARD_RE.test(f)).sort(); } catch { }\n", 'mg1-list-today');   // stale-pins: kept (today's listing)
    const b = world('list-red'), dirb = path.join(b.d, 'usage-history'); fs.mkdirSync(dirb); fs.writeFileSync(path.join(dirb, 'events-2026-10.ndjson'), '{"rid":"r1"}\n');
    const rb = refusing(['readdirSync'], dirb, () => runOne(Today, b.r, ID));
    ok(gateOf(rb.recorded) && gateOf(rb.report) && rb.report.shards === 0, 'MG1 ② RED today\'s listing: «no shards» — recorded, the dedup never runs', rb.report);
  }
  // ③ ITS OWN STAT (2026-10-vault-always-to-grants, data/vault-run.json — a report that says «nothing waits»)
  {
    const ID = '2026-10-vault-always-to-grants', DOC = JSON.stringify({ always: [{ shape: 'x' }, { shape: 'y' }] });
    const a = world('stat-eio'), f = path.join(a.d, 'vault-run.json'); fs.writeFileSync(f, DOC);
    const ra = refusing(['statSync'], f, () => runOne(MIG, a.r, ID));
    ok(verdictOf(notRun(ra)), 'MG1 ③ its own STAT refused (EIO): not run (never «nothing waits»)', ra.res);
    const ok2 = runOne(MIG, world('stat-ok').r, ID);
    ok(gateOf(ok2.recorded) && gateOf(ok2.report) && ok2.report.alwaysRows === 0 && ok2.report.store === false, 'MG1 ③ …not there: «nothing waits», recorded as before', ok2.report);
    const Today = today("        { const st = MR.stat(f, 'vault-run.json'); present = !!(st && st.isFile()); if (present && st.size <= 1024 * 1024) { const d = MR.readJson(f, 'vault-run.json'); n = Array.isArray(d && d.always) ? d.always.length : 0; } }   // MG1: not there = nothing waits; unread or torn = not run\n",
      "        try { const st = fs.statSync(f); present = st.isFile(); if (present && st.size <= 1024 * 1024) { const d = JSON.parse(fs.readFileSync(f, 'utf-8')); n = Array.isArray(d && d.always) ? d.always.length : 0; } } catch { /* absent / unreadable: nothing waits */ }\n", 'mg1-stat-today');   // stale-pins: kept (today's read)
    const b = world('stat-red'), fb = path.join(b.d, 'vault-run.json'); fs.writeFileSync(fb, DOC);
    const rb = refusing(['statSync'], fb, () => runOne(Today, b.r, ID));
    ok(gateOf(rb.recorded) && gateOf(rb.report) && rb.report.alwaysRows === 0, 'MG1 ③ RED today\'s stat: an unreadable file reads «nothing waits» — recorded', rb.report);
  }
  // ④ A SHARED HELPER'S READ (2026-09-backfill-quota-limits → src/quota-model-migrate.js, the usage-cache folder's listing):
  // strict inside the migration's run, the helper's own answer for every other caller
  {
    const ID = '2026-09-backfill-quota-limits';
    const mk = (name) => { const w = world(name), dir = path.join(w.d, 'usage-cache'); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'sub-a.json'), JSON.stringify({ fetchedAt: 1, fiveHour: { utilization: 0.1, resetsAt: 2 } })); return { ...w, dir }; };
    const a = mk('helper-eio');
    const ra = refusing(['readdirSync'], a.dir, () => runOne(MIG, a.r, ID));
    ok(verdictOf(notRun(ra)), 'MG1 ④ a SHARED HELPER\'s read inside the migration refused (EIO): not run', ra.res);
    const QM = require('../src/quota-model-migrate.js');
    let direct = null, threw = null; try { direct = refusing(['readdirSync'], a.dir, () => QM.backfillLimits({ cacheDir: a.dir, archiveDir: path.join(a.d, 'archive') })); } catch (e) { threw = e; }
    ok(!threw && gateOf(direct) && direct.scanned === 0, 'MG1 ④ …the same helper called OUTSIDE a migration keeps its own answer (no throw)', threw ? threw.message : direct);
    const Today = today('MIGRATIONS).map(strictRun), todos: userTodos,', 'MIGRATIONS), todos: userTodos,', 'mg1-helper-today');
    const b = mk('helper-red');
    const rb = refusing(['readdirSync'], b.dir, () => runOne(Today, b.r, ID));
    ok(gateOf(rb.res) && rb.res.status === 'ran' && verdictOf(rb.recorded), 'MG1 ④ RED the registry without its strict runs (today): the helper\'s catch reads «no readings» — recorded', rb.res);
  }
  // ⑤ THE LIVE ACCOUNT STORE UNREAD (accounts.json, the live AccountManager — 2026-09-pool-manual-priority). On the train the store
  // holds itself when its read fails, and the migration asks that hold (heldThrows, r3044 (3)): MG1's own guard for a store with no
  // hold is not carried (the move onto the train, r3509) — these legs judge the guard that stands
  {
    const ID = '2026-09-pool-manual-priority';
    const DOC = JSON.stringify({ accounts: [{ id: 'pool-m', type: 'pooled', name: 'Pool', auto: false, members: [] }] }, null, 2);
    const failedUnrecorded = (x) => !!(x.res && x.res.status === 'failed' && !x.recorded);   // the train's refusals (heldThrows, accountsUnread) carry no MG1 code
    const { AccountManager } = require('../src/accounts.js');
    const mk = (name) => { const w = world(name), f = path.join(w.d, 'accounts.json'); fs.writeFileSync(f, DOC); const am = quietly(() => refusing(['readFileSync'], f, () => new AccountManager({ dataDir: w.d }))); return { ...w, f, am }; };
    const a = mk('acct-loaded-empty');
    ok(!a.am.get('pool-m') && !!(typeof a.am.held === 'function' && a.am.held()), 'MG1 ⑤ the scene is real: the live store\'s load was refused (EIO), it holds nothing, and its hold says so');
    const ra = runOne(MIG, a.r, ID, { accounts: a.am });
    ok(gateOf(failedUnrecorded(ra)) && gateOf(/could not be read/.test(ra.res.error)) && fs.readFileSync(a.f, 'utf8') === DOC, 'MG1 ⑤ the file reads now but the live store is still held (its read again not yet landed): not run — the file as it was', ra.res);
    const b = mk('acct-still-eio');
    const rb = refusing(['readFileSync'], b.f, () => runOne(MIG, b.r, ID, { accounts: b.am }));
    ok(gateOf(failedUnrecorded(rb)) && verdictOf(/could not be read/.test(rb.res.error)), 'MG1 ⑤ …the file still refused (EIO): not run', rb.res);
    const Today = today('        heldThrows(am);   // r3044 (3): never «ran» over an unread list — the runner tries again at the next start\n        accountsReadItsFile(am);   // r3615 (MG1, r2944): a start whose read said «not there» while the file IS there — the list is empty and unheld\n        const rep = am.migrateManualPools();\n', '        const rep = am.migrateManualPools();\n', 'mg1-acct-today');
    const c = mk('acct-red');
    const rc = runOne(Today, c.r, ID, { accounts: c.am });
    ok(!!(rc.recorded && JSON.parse(fs.readFileSync(c.f, 'utf8')).accounts[0].auto === false), 'MG1 ⑤ RED without both guards (the hold asked and the file read): the empty store reshapes nothing — recorded, the manual pool never reshaped', rc.res);    // r3615 (the verifier's re-read of line 784): a start whose read of accounts.json answered «NOT THERE» while the file IS there by
    // the step — the list starts fresh, EMPTY and UNHELD (heldThrows passes): the migration's own file-ids check refuses it
    const notThere = (file, fn) => { const real = fs.readFileSync; fs.readFileSync = function (p0, ...rest) { if (String(p0) === file) throw Object.assign(new Error(`ENOENT: a placed «not there», '${p0}'`), { code: 'ENOENT' }); return real.call(this, p0, ...rest); }; try { return fn(); } finally { fs.readFileSync = real; } };
    const mkNt = (name) => { const w = world(name), f = path.join(w.d, 'accounts.json'); fs.writeFileSync(f, DOC); const am = quietly(() => notThere(f, () => new AccountManager({ dataDir: w.d }))); return { ...w, f, am }; };
    const d = mkNt('acct-not-there');
    ok(!d.am.get('pool-m') && !(typeof d.am.held === 'function' && d.am.held()) && fs.readFileSync(d.f, 'utf8') === DOC, 'r3615 the scene is real: the store\'s read was answered «not there» (ENOENT, placed): it holds nothing and is NOT held, while the file is there');
    const rd = runOne(MIG, d.r, ID, { accounts: d.am });
    ok(gateOf(notRun(rd)) && gateOf(/did not load/.test(rd.res.error)) && fs.readFileSync(d.f, 'utf8') === DOC, 'r3615 the file there at the step holds a record the live store never loaded: not run, nothing recorded — the file as it was', rd.res);
    const TodayNt = today('        accountsReadItsFile(am);   // r3615 (MG1, r2944): a start whose read said «not there» while the file IS there — the list is empty and unheld\n        const rep = am.migrateManualPools();\n', '        const rep = am.migrateManualPools();\n', 'mg1-acc-not-there');
    const e = mkNt('acct-not-there-red');
    const re = runOne(TodayNt, e.r, ID, { accounts: e.am });
    ok(!!(re.recorded && JSON.parse(fs.readFileSync(e.f, 'utf8')).accounts[0].auto === false), 'r3615 RED without the file-ids check (heldThrows alone): the empty unheld list runs — RECORDED applied over a manual pool it never saw', re.res);
    // r3615's should (r3246 (2)'s words): TORN bytes in the store-less road say they never mend by themselves, and the way out
    const t = world('acct-torn-words'); fs.writeFileSync(path.join(t.d, 'accounts.json'), '{"accounts": [');
    const rt = runOne(MIG, t.r, ID);
    ok(gateOf(failedUnrecorded(rt)) && gateOf(/does not mend by itself/.test(rt.res.error)) && verdictOf(/move it aside \(or restore it\)/.test(rt.res.error)), 'r3615 torn bytes in accounts.json (no live store): not run, and the words say it does not mend by itself and the way out', rt.res);
  }
  // ⑥ A KEEPER'S STORE (2026-09-runaway-parks-void, data/desktop-apps.json): never recorded «via none» over an unread file
  const OLD_RUNAWAY = 'stopped as a runaway: RSS 9 GB over the limit';
  const OLD_APPS = () => JSON.stringify({ apps: { a1: { lastError: OLD_RUNAWAY } }, runawayParkedUntil: { a1: 1 } });
  {
    const ID = '2026-09-runaway-parks-void';
    const a = world('keeper-eio'), f = path.join(a.d, 'desktop-apps.json'); fs.writeFileSync(f, OLD_APPS());
    const ra = refusing(['readFileSync'], f, () => runOne(MIG, a.r, ID));
    ok(gateOf(notRun(ra)) && fs.readFileSync(f, 'utf8') === OLD_APPS(), 'MG1 ⑥ a keeper\'s store refused (EIO): not run — never recorded «via none», the store as it was', ra.res);
    const Today = today("    disk = MR.readJson(file, path.basename(file));   // MG1: not there = no store; unread or torn = not run (never recorded over a false «none», the keeper never skipped)\n",
      "    try { disk = JSON.parse(fs.readFileSync(file, 'utf-8')); } catch { disk = null; }\n", 'mg1-keeper-today', 'first');   // stale-pins: kept (today's read)
    const b = world('keeper-red'), fb = path.join(b.d, 'desktop-apps.json'); fs.writeFileSync(fb, OLD_APPS());
    const rb = refusing(['readFileSync'], fb, () => runOne(Today, b.r, ID));
    ok(gateOf(rb.recorded) && gateOf(rb.report) && gateOf(rb.report.desktop) && rb.report.desktop.via === 'none', 'MG1 ⑥ RED today\'s read: recorded with its report «via none» over a store that is there', rb.report);
  }
  // (b) MACHINES ALREADY MARKED: the record tells «ran over nothing» (via none) from «ran» (via keeper / file) — 2026-11-keeper-reshapes-retried
  // reshapes once more each store whose record says none (or has no report: a ledger from before reports) and that is there in the old shape
  {
    const ID = '2026-11-keeper-reshapes-retried';
    const marked = (name, reports) => {
      const w = world(name);
      fs.writeFileSync(path.join(w.d, 'desktop-apps.json'), JSON.stringify({ apps: { a1: { lastError: OLD_RUNAWAY } }, runawayParkedUntil: { a1: 1 } }));
      fs.writeFileSync(path.join(w.d, 'browser-profiles.json'), JSON.stringify({ browsers: { b1: { lastError: OLD_RUNAWAY } }, runawayParkedUntil: { b1: 1 } }));
      fs.writeFileSync(path.join(w.d, 'migrations.json'), JSON.stringify({ applied: { '2026-09-runaway-parks-void': 1, '2026-09-desktop-apps-host-key': 1 }, ...(reports ? { reports } : {}) }));
      return w;
    };
    const read = (w, n) => JSON.parse(fs.readFileSync(path.join(w.d, n), 'utf8'));
    const a = marked('retry-none', { '2026-09-runaway-parks-void': { at: 1, desktop: { via: 'none', parks: 0, rewritten: 0 }, browser: { via: 'file', parks: 1, rewritten: 1 } }, '2026-09-desktop-apps-host-key': { at: 1, via: 'none', records: 0, stamped: 0 } });
    const ra = runOne(MIG, a.r, ID), da = read(a, 'desktop-apps.json'), ba = read(a, 'browser-profiles.json');
    ok(gateOf(ra.recorded) && !('runawayParkedUntil' in da) && da.apps.a1.lastError !== OLD_RUNAWAY && da.apps.a1.hostId === 'local' && ('runawayParkedUntil' in ba),
      'MG1 (b) a store whose record says «via none» and is there in the old shape is reshaped once more (desktop apps: voided and keyed); one whose record says it RAN (via file) is left as it is', { da, ba, report: ra.report });
    const b = marked('retry-noreport', null);
    const rb = runOne(MIG, b.r, ID), db = read(b, 'desktop-apps.json'), bb = read(b, 'browser-profiles.json');
    ok(gateOf(rb.recorded) && !('runawayParkedUntil' in db) && !('runawayParkedUntil' in bb), 'MG1 (b) THE LIMIT, said: a ledger from before reports cannot tell — both stores are reshaped once more (each reshape is idempotent)', rb.report);
    const c = world('retry-fresh');
    const rc = runOne(MIG, c.r, ID);
    ok(!!(rc.recorded && rc.report && !Object.keys(rc.report).filter((k) => k !== 'at').length), 'MG1 (b) an instance where the two never ran before (they run, read strictly, in the same pass): nothing retried', rc.report);
  }
  // ⑧ A STEPPED MIGRATION'S READ (2026-10-usage-ledger-dedup, a shard's sample): the step fails — never recorded with an error row
  {
    const ID = '2026-10-usage-ledger-dedup';
    const stepped = async (mod, name) => {
      const w = world(name), dir = path.join(w.d, 'usage-history'), shard = path.join(dir, 'events-2026-10.ndjson');
      fs.mkdirSync(dir); fs.writeFileSync(shard, '{"rid":"r1"}\n{"rid":"r1"}\n');
      const notices = [], undo = placed(['statSync'], shard);
      try {
        const res = quietly(() => mod.create({ rootDir: w.r, homeDir: scratchHomeDir, serverNotice: (k) => notices.push(k) }).runLocalMigrations({ only: [ID] }).find((x) => x.id === ID));
        let led = {};
        // r4456 (主开发's word): the run's END on its fact — its ledger row or its failure notice — with a named expiry (was a silent 100 × 10 ms)
        await untilFact(() => { try { led = JSON.parse(fs.readFileSync(path.join(w.d, 'migrations.json'), 'utf8')); } catch { led = {}; } return !!((led.applied && led.applied[ID]) || notices.includes('migration-failed:' + ID)); }, `the stepped run's end (its ledger row or its failure notice) — ${name}`);
        return { res, notices, recorded: !!(led.applied && led.applied[ID]) };
      } finally { undo(); }
    };
    const a = await stepped(MIG, 'step-eio');
    ok(gateOf(a.res) && a.res.status === 'started' && !a.recorded && verdictOf(a.notices.includes('migration-failed:' + ID)), 'MG1 ⑧ a STEPPED migration\'s read refused (EIO, a shard\'s sample): the step fails — not recorded, said (the next start tries again)', a);
    const Today = today("            let sh; try { sh = LD.shapeOf(path.join(dir, f)); } catch (e) { if (e && e.code === 'ENOENT') { rep.sampled.push({ shard: f, error: 'ENOENT' }); continue; } throw MR.unread('usage-history/' + f, e); }   // MG1: a shard gone since the list is skipped; one unread = the step fails (not recorded)\n",
      "            let sh; try { sh = LD.shapeOf(path.join(dir, f)); } catch (e) { rep.sampled.push({ shard: f, error: e.code || e.message }); continue; }\n", 'mg1-step-today');   // stale-pins: kept (today's sample)
    const b = await stepped(Today, 'step-red');
    ok(verdictOf(b.recorded), 'MG1 ⑧ RED today\'s sample: the refused shard is an error row of the report — recorded, its dedup never runs', b);
  }
}
// ── r3288 (MG1's follow, line 703's round w07bu3d00): the unread ledger's item WAITS for a held For you and is filed at its read;
// a read error that stays names its way out; the closing call has its red; the server hands the store; a SECOND run over its own
// result (a ledger moved aside runs every migration again) reopens no closed notice and expires only the notices it was written for
{
  console.log('r3288 the unread ledger\'s item and a second run');
  const RUN = require('../src/migration-runner.js'), RSRC = fs.readFileSync(path.join(REPO_ROOT, 'src/migration-runner.js'), 'utf8');
  const MUTF = mutantCopies('migrations-r3288', REPO_ROOT);
  const ledgerAt = (name, text) => { const d = path.join(tmp, name); fs.mkdirSync(d, { recursive: true }); const f = path.join(d, 'migrations.json'); fs.writeFileSync(f, text); return f; };
  const LED = JSON.stringify({ applied: { 'r3288-a': 1795000000000 } });
  const refusing = (file, code, fn) => { const real = fs.readFileSync; fs.readFileSync = function (p0, ...a) { if (String(p0) === file) throw Object.assign(new Error(`${code}: a placed refusal of the read, '${p0}'`), { code }); return real.call(this, p0, ...a); }; try { return fn(); } finally { fs.readFileSync = real; } };
  const forYou = ({ held = false } = {}) => {
    const st = { held, items: [], waits: [] };
    Object.assign(st, {
      isHeldUnread: () => st.held, whenRead: (fn) => { st.waits.push(fn); },
      add(key, it) { if (st.held) throw Object.assign(new Error('For you is held unread'), { code: 'todos-unread' }); const old = st.items.find((y) => y.itemKey === it.itemKey && y.status === 'open'); if (old) { Object.assign(old, it); return old; } const x = { id: 't' + (st.items.length + 1), key, ...it, status: 'open' }; st.items.push(x); return x; },
      idsWhere(fn) { return st.items.filter((i) => fn({ ...i, sessionKey: i.key })).map((i) => i.id); },
      setStatus(id, s2) { const i = st.items.find((y) => y.id === id); if (i) i.status = s2; },
      read() { st.held = false; for (const fn of st.waits.splice(0)) fn(); },
    });
    return st;
  };
  const start = (R, f, code, todos) => { const go = () => R.runMigrations({ ledgerPath: f, migrations: [{ id: 'r3288-a', run: () => { } }], log: () => { }, warn: () => { }, todos }); return code ? refusing(f, code, go) : go(); };
  const mine = (T) => T.items.filter((i) => i.itemKey === RUN.LEDGER_ITEM);
  // (1) FOR YOU ITSELF HELD at that start: the item waits for the store's own «when it reads» door
  {
    const T = forYou({ held: true }), f = ledgerAt('r3288-held', LED);
    start(RUN, f, 'EIO', T);
    const before = mine(T).length; T.read();
    ok(before === 0 && mine(T).length === 1 && mine(T)[0].status === 'open', 'r3288 (1) For you ITSELF held at that start: the item is not refused into a journal line — it is filed at the store\'s read, ONE item', { before, items: T.items });
    const NoWait = MUTF.load('src/migration-runner.js', anchored(RSRC, "  if (typeof store.isHeldUnread === 'function' && store.isHeldUnread()) { try { store.whenRead(() => sayLedgerUnread(", "  if (false) { try { store.whenRead(() => sayLedgerUnread(", 'the item without its wait'), 'r3288-no-wait');
    const T2 = forYou({ held: true }); start(NoWait, ledgerAt('r3288-held-red', LED), 'EIO', T2); T2.read();
    ok(mine(T2).length === 0, 'r3288 (1) RED without the wait (today): the refused add is a journal line — nothing is filed when the store reads', T2.items);
  }
  // (3) A READ ERROR THAT STAYS names its way out: from the second start that cannot read it, and at once for a folder in its place
  {
    const T = forYou(), f = ledgerAt('r3288-stays', LED);
    start(RUN, f, 'EACCES', T); const first = mine(T)[0] ? mine(T)[0].detail : '';
    start(RUN, f, 'EACCES', T); const second = mine(T)[0] ? mine(T)[0].detail : '';
    ok(!/second start/.test(first) && gateOf(/It does not read at a second start either: check that r3288-stays\/migrations\.json is a file the server can read, or move it aside/.test(second)) && mine(T).length === 1,
      'r3288 (3) a read error that STAYS (EACCES twice): the first start says «read again at the next start», the second adds the way out — still ONE item', { first, second });
    const TD = forYou(); start(RUN, ledgerAt('r3288-dir', LED), 'EISDIR', TD);
    ok(verdictOf(/It does not read at a second start either/.test((mine(TD)[0] || {}).detail || '')), 'r3288 (3) …the ledger\'s name a FOLDER (EISDIR, which never mends): the way out at the first start', TD.items);
  }
  // (4) THE CLOSING CALL's red; the server hands the For-you store to the registry
  {
    const NoClose = MUTF.load('src/migration-runner.js', anchored(RSRC, '  sayRan(todos, LEDGER_ITEM);', '  // (r3288 red: no close)', 'the start without its close'), 'r3288-no-close');
    const T = forYou(), f = ledgerAt('r3288-close-red', LED);
    start(NoClose, f, 'EIO', T); start(NoClose, f, null, T);
    ok(mine(T).length === 1 && mine(T)[0].status === 'open', 'r3288 (4) RED without the closing call: the ledger reads again and the item stays OPEN for good', T.items);
    const SV = fs.readFileSync(path.join(REPO_ROOT, 'server.js'), 'utf8');
    ok(verdictOf(SV.split('\n').some((l) => l.includes("require('./src/server/migrations.js').create({ rootDir: __dirname, serverNotice,") && /\buserTodos \/\* 2\.369\.152/.test(l) && l.includes('.runLocalMigrations('))), 'r3288 (4) PIN: the server hands the registry its LIVE For-you store (the item\'s road on production, never a leg\'s hand)');
  }
  // (2) A SECOND RUN over its own result reopens no closed notice and expires only the notices it was written for
  {
    const { UserTodoManager } = require('../src/user-todos.js');
    const MIG_SRC3 = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
    // (a) the retired job secrets: renamed by its first run, its notice CLOSED by the person — the second run keeps it closed
    const jsWorld = (name) => {
      const root = path.join(tmp, 'r3288-js-' + name), dataDir = path.join(root, 'data'); fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'job-secrets.retired.json'), JSON.stringify({ GH_TOKEN: 'v-' + crypto.randomBytes(8).toString('hex') }), { mode: 0o600 });
      const live = new UserTodoManager({ dataDir, expirySweepMs: 0 });
      const it = live.add('vault', { origin: 'vault', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Vault', itemKey: '2026-10-job-secrets-retired', text: 'A plain file kept secrets for background jobs outside the vault', detail: 'd' });
      live.setStatus(it.id, 'done', 'user');
      return { root, live };
    };
    const jsItems = (w) => { const sn = w.live.snapshot() || {}; return [...(sn.open || []), ...(sn.resolved || [])].filter((i) => i.sessionKey === 'vault' && i.itemKey === '2026-10-job-secrets-retired'); };
    const jsRun = (mod, w) => mod.create({ rootDir: w.root, homeDir: scratchHomeDir, serverNotice: () => { }, userTodos: w.live }).runLocalMigrations({ only: ['2026-10-job-secrets-retired'] }).find((x) => x.id === '2026-10-job-secrets-retired');
    const wa = jsWorld('cure'), ra = jsRun({ create }, wa), ia = jsItems(wa);
    ok(gateOf(ra) && ra.status === 'ran' && ia.length === 1 && ia[0].status === 'done' && verdictOf(/kept as the owner left it \(closed\)/.test(JSON.stringify(ra.report || ''))), 'r3288 (2a) the retired job secrets\' SECOND run (its file renamed by the first): the notice the person CLOSED stays closed (its sibling\'s rule)', { ra, items: ia.map((i) => i.status) });
    const NoGuard = MUTF.load('src/server/migrations.js', anchored(MIG_SRC3, '        if (!st) {\n          const live = liveTodos();', '        if (false) {\n          const live = liveTodos();', 'the second run without its guard'), 'r3288-js-red');
    const wb = jsWorld('red'); jsRun(NoGuard, wb);
    ok(verdictOf(jsItems(wb).some((i) => i.status === 'open')), 'r3288 (2a) RED without the guard (today): the second run REOPENS the notice the person closed', jsItems(wb).map((i) => i.status));
    // (b) the spending notices' expiry: a setting-holds notice (structured words, no expiry) is not the notices it was written for
    const H = 3600e3, spWorld = (name) => {
      const root = path.join(tmp, 'r3288-sp-' + name), d = path.join(root, 'data'); fs.mkdirSync(d, { recursive: true });
      const now = Date.now();
      fs.writeFileSync(path.join(d, 'user-todos.json'), JSON.stringify({ items: [
        { id: 'ut-holds', sessionKey: 'accounts', text: 'The setting holds could not be read', detail: 'data/setting-holds.json could not be read (EIO).', urgency: 'high', kind: 'notice', status: 'open', by: 'agent', sessionName: 'Spending', origin: 'spend', i18n: { text: { key: 'The setting holds could not be read' } }, createdAt: now - 48 * H, resolvedAt: null, resolvedBy: null },
        { id: 'ut-old', sessionKey: 'accounts', text: 'Account A has used 10 of its 12 unattended turns this hour (83%).', detail: 'd', urgency: 'normal', status: 'open', by: 'agent', sessionName: 'Spending', createdAt: now - 48 * H, resolvedAt: null, resolvedBy: null },
      ] }));
      return { root, d };
    };
    const spRun = (mod, w) => { mod.create({ rootDir: w.root, homeDir: scratchHomeDir, serverNotice: () => { } }).runLocalMigrations({ only: ['2026-09-spend-notices-expire'] }); const j = JSON.parse(fs.readFileSync(path.join(w.d, 'user-todos.json'), 'utf8')); return Object.fromEntries((j.items || []).map((i) => [i.id, i])); };
    const sa = spRun({ create }, spWorld('cure'));
    ok(gateOf(sa['ut-holds']) && sa['ut-holds'].status === 'open' && gateOf(sa['ut-old']) && sa['ut-old'].status === 'done' && sa['ut-old'].resolvedBy === 'expired',
      'r3288 (2b) the spending notices\' expiry takes only the notices it was WRITTEN FOR: an old spend notice expires; a setting-holds notice (structured words, no expiry) stays open', { holds: sa['ut-holds'] && sa['ut-holds'].status, old: sa['ut-old'] && sa['ut-old'].status });
    const NoOwn = MUTF.load('src/server/migrations.js', anchored(MIG_SRC3, " && !(it.i18n && typeof it.i18n === 'object');", ';', 'the expiry without its own notices\' test'), 'r3288-sp-red');
    const sb = spRun(NoOwn, spWorld('red'));
    ok(gateOf(sb['ut-holds']) && sb['ut-holds'].status === 'done', 'r3288 (2b) RED without the test (today): the expiry closes the setting-holds notice too — older than a day, no expiry of its own', sb['ut-holds'] && sb['ut-holds'].status);
  }
}
// ── B-574d, the slice «hub-migrations» (lane nl-migrations, 主开发 r4750): A STORE A MIGRATION REWRITES TAKES ITS NAME ONLY AFTER ONE
// SYNC OF ITS TEMP — src/server/migrations.js replaceSynced (the tree's one synced replace, src/fd-close.js renameSynced) and
// src/server/home-rename.js (the recorded-path rewrite through the same door; the HOME tries through their own async synced replace).
// The sync's answer is PLACED (fs.fsyncSync / a FileHandle's sync() answer a code for the ONE temp named; every other sync is the real
// one) — never a mount. A sync that FAILS is a failed write: the migration NOT recorded (it runs again at the next start), the store
// byte-identical, no temp left; a file system with no sync at all lands, said ONCE (the file's name and the code, no path); the real
// sync comes before the rename. RED (anchored copies): each helper back to the bare temp + rename.
{
  console.log('B-574d the migrations\' synced replace');
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mig574-'));
  try {
    const M574 = mutantCopies('migrations-574d', REPO_ROOT);
    const MIG = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
    const HRT = fs.readFileSync(path.join(REPO_ROOT, 'src/server/home-rename.js'), 'utf8');
    const home0 = path.join(base, 'home-empty'); fs.mkdirSync(home0, { recursive: true });
    // the placed answer: a sync of a temp whose path ends in `tail` answers `code` (null: the real sync); the events of THAT temp
    // (open, sync, rename) in their order; console's lines kept (said), the suite's own ✓ lines untouched (no ok() inside)
    const placed = async (tail, code, fn, closeCode = null) => {
      const P = fs.promises, open0 = fs.openSync, sync0 = fs.fsyncSync, rename0 = fs.renameSync, close0 = fs.closeSync, popen0 = P.open, prename0 = P.rename;
      const probe = await P.open(path.join(REPO_ROOT, 'package.json'), 'r'), FHP = Object.getPrototypeOf(probe); await probe.close();
      const fsync0 = FHP.sync, fds = new Set(), handles = new WeakSet(), events = [], said = [], warn0 = console.warn, log0 = console.log;
      const answer = () => { events.push('sync'); if (code) throw Object.assign(new Error(`${code}: a placed answer of the sync`), { code }); };
      fs.openSync = function (p, ...a) { const fd = open0.call(this, p, ...a); if (String(p).endsWith(tail)) { fds.add(fd); events.push('open'); } return fd; };
      fs.fsyncSync = function (fd) { if (fds.has(fd)) answer(); return sync0.call(this, fd); };
      fs.closeSync = function (fd) { fds.delete(fd); return close0.call(this, fd); };   // a number is FORGOTTEN at its close: the next open may get it again
      fs.renameSync = function (a, b) { if (String(a).endsWith(tail)) events.push('rename'); return rename0.call(this, a, b); };
      // a FileHandle's close() is its OWN field (not the prototype's): the close's placed answer goes on the handle the temp opened —
      // closed for real first, so nothing leaks
      P.open = async function (p, ...a) { const h = await popen0.call(this, p, ...a); if (String(p).endsWith(tail)) { handles.add(h); events.push('open');
        if (closeCode) { const c0 = h.close; h.close = async () => { await c0.call(h); events.push('close'); throw Object.assign(new Error(`${closeCode}: a placed answer of the close`), { code: closeCode }); }; } }
        return h; };
      P.rename = async function (a, b) { if (String(a).endsWith(tail)) events.push('rename'); return prename0.call(this, a, b); };
      FHP.sync = async function () { if (handles.has(this)) answer(); return fsync0.call(this); };
      console.warn = (...a) => { said.push(a.map(String).join(' ')); }; console.log = () => { };
      try { return { out: await fn(), events, said }; }
      finally { fs.openSync = open0; fs.fsyncSync = sync0; fs.renameSync = rename0; fs.closeSync = close0; P.open = popen0; P.rename = prename0; FHP.sync = fsync0; console.warn = warn0; console.log = log0; }
    };
    const noSyncLines = (said, code) => said.filter((l) => l.includes(`does not do a sync (${code})`));
    const ledgerOf = (d) => { try { return JSON.parse(fs.readFileSync(path.join(d, 'migrations.json'), 'utf8')).applied || {}; } catch { return {}; } };
    // (a) a migration's own temp (`<store>.tmp`): settings.json, 2026-08-collapse-kinds-agent-default
    const ID_A = '2026-08-collapse-kinds-agent-default', SET0 = JSON.stringify({ 'chat.collapseKinds': ['tool'] }, null, 2);
    const sceneA = async (mod, tag, code) => {
      const root = path.join(base, tag), d = path.join(root, 'data'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'settings.json'), SET0);
      const r = await placed('settings.json.tmp', code, () => mod.create({ rootDir: root, homeDir: home0, serverNotice: () => { } }).runLocalMigrations({ only: [ID_A] }).find((x) => x.id === ID_A));
      const text = fs.readFileSync(path.join(d, 'settings.json'), 'utf8');
      return { status: r.out && r.out.status, events: r.events.join(), said: r.said, text, agent: (() => { try { return JSON.parse(text)['chat.collapseKinds'].includes('agent'); } catch { return false; } })(), tmpLeft: fs.existsSync(path.join(d, 'settings.json.tmp')), recorded: !!ledgerOf(d)[ID_A], d };
    };
    const a1 = await sceneA({ create }, 'a-eio', 'EIO');
    ok(a1.status === 'failed' && !a1.recorded && a1.text === SET0 && !a1.tmpLeft && a1.events === 'open,sync',
      'B-574d (a) a migration whose temp\'s SYNC FAILS (EIO) is a failed write: NOT recorded (it runs again at the next start), settings.json byte-identical, no temp left', { status: a1.status, recorded: a1.recorded, tmpLeft: a1.tmpLeft, events: a1.events });
    const a1r = await placed('settings.json.tmp', null, () => create({ rootDir: path.join(base, 'a-eio'), homeDir: home0, serverNotice: () => { } }).runLocalMigrations({ only: [ID_A] }).find((x) => x.id === ID_A));
    const a1t = fs.readFileSync(path.join(a1.d, 'settings.json'), 'utf8');
    ok(gateOf(a1r.out) && a1r.out.status === 'ran' && !!ledgerOf(a1.d)[ID_A] && gateOf(JSON.parse(a1t)['chat.collapseKinds'].includes('agent')) && a1r.events.join() === 'open,sync,rename',
      'B-574d (a) …and the NEXT start (the sync answering) runs it again over the store as it was: migrated, synced before its name, recorded', { status: a1r.out && a1r.out.status, events: a1r.events.join() });
    const a2 = await sceneA({ create }, 'a-einval', 'EINVAL'), n2 = noSyncLines(a2.said, 'EINVAL');
    ok(a2.status === 'ran' && gateOf(a2.recorded) && gateOf(a2.agent) && n2.length === 1 && gateOf(n2[0].startsWith('[migrate] settings.json: ')) && !n2[0].includes(a2.d),
      'B-574d (a) a file system with NO sync (EINVAL): the store takes its name and the migration is recorded; ONE journal line says so — the file\'s name, no path', { status: a2.status, said: n2 });
    const a3 = await sceneA({ create }, 'a-real', null);
    ok(a3.status === 'ran' && gateOf(a3.recorded) && gateOf(a3.agent) && a3.events === 'open,sync,rename' && !noSyncLines(a3.said, 'EINVAL').length,
      'B-574d (a) the real sync: the temp written, SYNCED, then renamed over settings.json — in that order — and recorded', { status: a3.status, events: a3.events });
    // (b) a helper's own temp (`<store>.<pid>.tmp`, the file's mode kept): desktop-apps.json on the FILE road (no keeper handed in)
    const ID_B = '2026-09-desktop-apps-host-key', DA0 = JSON.stringify({ apps: { a1: { name: 'one' } } }, null, 2);
    const sceneB = async (mod, tag, code) => {
      const root = path.join(base, tag), d = path.join(root, 'data'), f = path.join(d, 'desktop-apps.json'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(f, DA0, { mode: 0o600 }); fs.chmodSync(f, 0o600);
      const r = await placed(`desktop-apps.json.${process.pid}.tmp`, code, () => mod.create({ rootDir: root, homeDir: home0, serverNotice: () => { } }).runLocalMigrations({ only: [ID_B] }).find((x) => x.id === ID_B));
      const text = fs.readFileSync(f, 'utf8');
      return { status: r.out && r.out.status, events: r.events.join(), text, stamped: text.includes('"hostId": "local"'), mode: fs.statSync(f).mode & 0o777, tmpLeft: fs.readdirSync(d).some((n) => n.endsWith('.tmp')), recorded: !!ledgerOf(d)[ID_B] };
    };
    const b1 = await sceneB({ create }, 'b-eio', 'EIO'), b3 = await sceneB({ create }, 'b-real', null);
    ok(b1.status === 'failed' && !b1.recorded && b1.text === DA0 && b1.mode === 0o600 && !b1.tmpLeft && b1.events === 'open,sync',
      'B-574d (b) the file road\'s pid temp: a sync that FAILS (EIO) leaves desktop-apps.json byte-identical, its mode kept, no temp, the migration NOT recorded', { status: b1.status, recorded: b1.recorded, mode: b1.mode.toString(8), tmpLeft: b1.tmpLeft, events: b1.events });
    ok(b3.status === 'ran' && gateOf(b3.recorded) && gateOf(b3.stamped) && b3.mode === 0o600 && b3.events === 'open,sync,rename',
      'B-574d (b) the real sync on the file road: stamped, the mode kept (0600), synced before the rename', { status: b3.status, mode: b3.mode.toString(8), events: b3.events });
    // (f) the round's should: a TWO-STORE migration failing HALFWAY — 2026-08-archive-dormant-task-plans writes its archive, then the
    // store; the store's sync refused (EIO) after the archive landed: not recorded; the next start runs it again — the archive MERGES with
    // what it held (an earlier run's t0 stays: a merge, never an overwrite; t1's plans never doubled), the store reshaped once, recorded.
    // RED (anchored copy): the archive written from this run's plans alone (prev dropped) — t0 is lost
    {
      const ID_F = '2026-08-archive-dormant-task-plans', TG0 = JSON.stringify({ tasks: { t1: { name: 'one', plan: [{ step: 'a' }, { step: 'b' }] }, t2: { name: 'two' } } }, null, 2);
      const fScene = async (mod, tag) => {
        const root = path.join(base, tag), d = path.join(root, 'data'), arch = path.join(d, 'archive', 'task-plans-legacy.json');
        fs.mkdirSync(path.dirname(arch), { recursive: true }); fs.writeFileSync(path.join(d, 'task-groups.json'), TG0); fs.writeFileSync(arch, JSON.stringify({ t0: [{ step: 'z' }] }));
        const runF = (code) => placed(path.sep + 'task-groups.json.tmp', code, () => mod.create({ rootDir: root, homeDir: home0, serverNotice: () => { } }).runLocalMigrations({ only: [ID_F] }).find((x) => x.id === ID_F));
        const f1 = await runF('EIO'), arch1 = JSON.parse(fs.readFileSync(arch, 'utf8')), tg1 = fs.readFileSync(path.join(d, 'task-groups.json'), 'utf8'), rec1 = !!ledgerOf(d)[ID_F];
        const f2 = await runF(null), arch2 = JSON.parse(fs.readFileSync(arch, 'utf8')), tg2 = JSON.parse(fs.readFileSync(path.join(d, 'task-groups.json'), 'utf8'));
        return { f1: f1.out && f1.out.status, ev1: f1.events.join(), rec1, tg1, arch1, f2: f2.out && f2.out.status, rec2: !!ledgerOf(d)[ID_F], arch2, tg2 };
      };
      const F1 = await fScene({ create }, 'f-half');
      ok(F1.f1 === 'failed' && !F1.rec1 && F1.tg1 === TG0 && F1.ev1 === 'open,sync' && Object.keys(F1.arch1).sort().join() === 't0,t1'
        && F1.f2 === 'ran' && gateOf(F1.rec2) && Object.keys(F1.arch2).sort().join() === 't0,t1' && F1.arch2.t0.length === 1 && F1.arch2.t1.length === 2 && !('plan' in F1.tg2.tasks.t1) && F1.tg2.tasks.t2.name === 'two',
        'B-574d follow (f) a two-store migration failing HALFWAY (its archive landed, the store\'s sync refused): not recorded, the store as it was; the next start MERGES the archive (an earlier run\'s t0 kept, t1\'s two plans never doubled), reshapes the store once, records it',
        { first: [F1.f1, F1.rec1, F1.ev1], archive: F1.arch2, store: F1.tg2 });
      const FM = await fScene(M574.load('src/server/migrations.js', anchored(MIG, 'JSON.stringify({ ...prev, ...archived }, null, 2)', 'JSON.stringify({ ...archived }, null, 2)', 'the archive\'s merge'), 'archive-overwrite'), 'f-red');
      ok(FM.f2 === 'ran' && !('t0' in FM.arch2), 'B-574d follow RED (anchored copy: the archive from this run\'s plans alone): the earlier t0 is lost — (f) goes red on an overwrite', FM.arch2);
    }
    // (s2-a) B-574d «usage-ledger-repairs» (主开发 r4881): the usage ledger's run-once repairs rewrite through src/fd-close.js renameSynced —
    // the fixture purge (2026-09-purge-test-fixture-ledger) with its shard's sync refused (EIO): failed, NOT recorded, the shard
    // byte-identical, no temp; the next start purges it and records it (no number of the ledger changes but by the repair itself).
    // RED (anchored copy): src/fixture-ledger-purge.js's helper back to the bare write + rename — the refused scene reads «applied»
    {
      const ID_P = '2026-09-purge-test-fixture-ledger', FXS = 'e2e00000-0000-4000-8000-000000000001', REALS = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
      const prow = (rid, ts, sid, cwd) => JSON.stringify({ rid, ts, sid, be: 'claude', model: 'claude-fable-5', acct: null, atype: 'global', cwd, i: 10, cw5: 0, cw1: 0, cr: 0, o: 5, tier: null });
      const SHARD0 = [prow('real_1', 1000, REALS, '/home/u/work'), prow('fx_sid_1', 2000, FXS, null), prow('real_2', 9000, REALS, '/home/u/work')].join('\n') + '\n';
      const archRids = (root) => { const d = path.join(root, 'data', 'archive'); let out = []; try { for (const n of fs.readdirSync(d)) if (n.startsWith('fixture-ledger-rows-')) out = out.concat(fs.readFileSync(path.join(d, n), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.store === 'usage-history').map((x) => x.entry.rid)); } catch { } return out.sort(); };
      const pScene = async (mod, tag) => {
        const root = path.join(base, tag), hist = path.join(root, 'data', 'usage-history'), shard = path.join(hist, 'events-2026-08.ndjson');
        fs.mkdirSync(hist, { recursive: true }); fs.writeFileSync(shard, SHARD0);
        const runP = (code) => placed(path.sep + 'events-2026-08.ndjson.tmp', code, () => mod.create({ rootDir: root, homeDir: home0, serverNotice: () => { } }).runLocalMigrations({ only: [ID_P] }).find((x) => x.id === ID_P));
        const p1 = await runP('EIO'), t1 = fs.readFileSync(shard, 'utf8'), rec1 = !!ledgerOf(path.join(root, 'data'))[ID_P], tmp1 = fs.existsSync(shard + '.tmp');
        const p2 = await runP(null), rids2 = fs.readFileSync(shard, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).rid);
        return { p1: p1.out && p1.out.status, ev1: p1.events.join(), t1, rec1, tmp1, p2: p2.out && p2.out.status, rec2: !!ledgerOf(path.join(root, 'data'))[ID_P], rids2, archived: archRids(root).join() };
      };
      const P1 = await pScene({ create }, 'p-real');
      ok(P1.p1 === 'failed' && !P1.rec1 && P1.t1 === SHARD0 && !P1.tmp1 && P1.ev1 === 'open,sync' && P1.p2 === 'ran' && gateOf(P1.rec2) && P1.rids2.join() === 'real_1,real_2' && P1.archived === 'fx_sid_1',
        'B-574d usage-ledger-repairs (s2-a) the fixture purge whose shard sync is refused (EIO): not recorded, the shard byte-identical, no temp; the next start purges the fabricated row and records it — and its ARCHIVE holds that row ONCE (主开发 r4936 (1): a rerun never archives again what an earlier run archived)', { first: [P1.p1, P1.rec1, P1.ev1], second: [P1.p2, P1.rec2, P1.rids2], archived: P1.archived });
      const FLP = fs.readFileSync(path.join(REPO_ROOT, 'src/fixture-ledger-purge.js'), 'utf8');
      const PHELP = "  renameSynced(fp + '.tmp', fp, text, { where: `[migrate] ${path.basename(fp)}`, say: (l) => console.warn(l) });\n";
      const PB = mutantCopies('migrations-574d-s2', REPO_ROOT);
      const pPath = PB.write('src/fixture-ledger-purge.js', anchored(FLP, PHELP, "  fs.writeFileSync(fp + '.tmp', text); fs.renameSync(fp + '.tmp', fp);   // MUTANT: the bare temp + rename\n", 'the purge\'s synced replace'), 'bare-purge');
      // a closed world of copies: the migrations copy requires the purge copy by its path (every other require is the real file's)
      const MIG2 = anchored(MIG, "require('../fixture-ledger-purge.js')", `require(${JSON.stringify(pPath)})`, 'the purge\'s require');
      const PM = await pScene(PB.load('src/server/migrations.js', MIG2, 'mig-bare-purge'), 'p-red');
      ok(PM.p1 === 'ran' && verdictOf(PM.rec1), 'B-574d usage-ledger-repairs RED (anchored copy: the purge\'s helper back to the bare temp + rename): no sync is asked, the refused scene reads «applied»', PM);
      // (s2-b) the slice's own read (F3): A RUN THAT FAILED PARTWAY IS RESUMED — two shards, the first lands and the second's sync is refused;
      // an anchor whose interval held ONLY the first shard's fabricated row: the rerun finds that shard clean, and still voids the anchor
      // (the earlier run's removed instants read from its own archive). RED (anchored copy): the archive not read — the anchor keeps its
      // inflated costSince for good
      const hScene = async (mod, tag) => {
        const root = path.join(base, tag), hist = path.join(root, 'data', 'usage-history'), anch = path.join(root, 'data', 'usage-anchors');
        fs.mkdirSync(hist, { recursive: true }); fs.mkdirSync(anch, { recursive: true });
        fs.writeFileSync(path.join(hist, 'events-2026-08.ndjson'), [prow('real_1', 1000, REALS, '/home/u/work'), prow('fx_a', 2000, FXS, null)].join('\n') + '\n');
        fs.writeFileSync(path.join(hist, 'events-2026-09.ndjson'), [prow('real_2', 4000, REALS, '/home/u/work'), prow('fx_b', 5000, FXS, null)].join('\n') + '\n');
        fs.writeFileSync(path.join(anch, 'anchors-org_x.ndjson'), [JSON.stringify({ accountId: 'sub-a', fetchedAt: 2500, prevFetchedAt: 1500, costSince: { total: 9 } }), JSON.stringify({ accountId: 'sub-a', fetchedAt: 8000, prevFetchedAt: 6000, costSince: { total: 4 } })].join('\n') + '\n');
        const runH = (code) => placed(path.sep + 'events-2026-09.ndjson.tmp', code, () => mod.create({ rootDir: root, homeDir: home0, serverNotice: () => { } }).runLocalMigrations({ only: [ID_P] }).find((x) => x.id === ID_P));
        const h1 = await runH('EIO'), s08 = fs.readFileSync(path.join(hist, 'events-2026-08.ndjson'), 'utf8');
        const h2 = await runH(null), an = fs.readFileSync(path.join(anch, 'anchors-org_x.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
        return { h1: h1.out && h1.out.status, firstLanded: !s08.includes('fx_a'), h2: h2.out && h2.out.status, rec: !!ledgerOf(path.join(root, 'data'))[ID_P], voided: an.find((x) => x.fetchedAt === 2500).costSince, kept: an.find((x) => x.fetchedAt === 8000).costSince, archived: archRids(root).join() };
      };
      const H1 = await hScene({ create }, 'h-real');
      ok(H1.h1 === 'failed' && gateOf(H1.firstLanded) && H1.h2 === 'ran' && gateOf(H1.rec) && H1.voided === null && gateOf(H1.kept) && H1.kept.total === 4 && H1.archived === 'fx_a,fx_b',
        'B-574d usage-ledger-repairs (s2-b) a fixture purge that failed PARTWAY (the first shard landed, the second\'s sync refused) is resumed: the rerun voids the anchor whose interval held only the FIRST shard\'s fabricated row (read from its own archive); the anchor that held nothing keeps its cost', H1);
      const RESUME = "        if (a.store === 'usage-history' && a.entry && typeof a.entry.ts === 'number') removedTs.push(a.entry.ts);\n";
      const rPath = PB.write('src/fixture-ledger-purge.js', anchored(FLP, RESUME, "        void a;   // MUTANT: the earlier run's archive not read\n", 'the purge\'s resume'), 'purge-no-resume');
      const HM = await hScene(PB.load('src/server/migrations.js', anchored(MIG, "require('../fixture-ledger-purge.js')", `require(${JSON.stringify(rPath)})`, 'the purge\'s require'), 'mig-no-resume'), 'h-red');
      ok(HM.h2 === 'ran' && gateOf(HM.voided) && HM.voided.total === 9, 'B-574d usage-ledger-repairs RED (anchored copy: the earlier run\'s archive not read): the anchor keeps its inflated costSince (9) for good — (s2-b) goes red', HM);
      const SEEN = '  if (seen) rows = rows.filter((r) => !seen.has(_archKey(r)));\n';
      const dPath = PB.write('src/fixture-ledger-purge.js', anchored(FLP, SEEN, '', 'the archive\'s earlier rows filtered'), 'purge-archives-twice');
      const DM = await pScene(PB.load('src/server/migrations.js', anchored(MIG, "require('../fixture-ledger-purge.js')", `require(${JSON.stringify(dPath)})`, 'the purge\'s require'), 'mig-archives-twice'), 'p-red2');
      ok(DM.p2 === 'ran' && DM.archived === 'fx_sid_1,fx_sid_1', 'B-574d usage-ledger-repairs RED (anchored copy: the earlier run\'s rows not filtered): the rerun archives the fabricated row a SECOND time — (s2-a)\'s archive goes red', DM.archived);
    }
    // RED: the helper back to the bare temp + rename (the release's road) — the EIO scenes read «applied»
    const HELP = "  renameSynced(tmp, file, text, { mode, where: `[migrate] ${path.basename(file)}`, say: (line) => console.warn(line) });\n";
    const bare = M574.load('src/server/migrations.js', anchored(MIG, HELP, "  fs.writeFileSync(tmp, text, mode === undefined ? undefined : { mode }); fs.renameSync(tmp, file);   // MUTANT: the bare temp + rename\n", 'the migrations\' synced replace'), 'bare-replace');
    const ra = await sceneA(bare, 'a-red', 'EIO'), rb = await sceneB(bare, 'b-red', 'EIO');
    ok(ra.status === 'ran' && gateOf(ra.recorded) && rb.status === 'ran' && gateOf(rb.recorded) && !ra.events.includes('sync') && !rb.events.includes('sync'),
      'B-574d RED (anchored copy: replaceSynced back to the bare temp + rename): no sync is asked, the EIO scenes read «applied» — (a) and (b) go red on it', { a: [ra.status, ra.events], b: [rb.status, rb.events] });
    // (c) + (d) the home rename (through migrateHomeRename, the boot's own call): the recorded-path rewrite and the HOME tries
    const MOUNTS0 = JSON.stringify({ m: [{ path: '/home/olduser/proj' }] }), NAME = '.home-migrated-olduser-to-userN';
    const hrScene = async (Mod, tag, tail, code, { failedMove = false, tries0 = null, closeCode = null } = {}) => {
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), d = path.join(root, 'data');
      fs.mkdirSync(path.join(d, 'session-meta'), { recursive: true }); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0);
      const tf = path.join(home, '.vibespace', NAME + '.tries'); if (tries0) fs.writeFileSync(tf, tries0);
      const hk = { staleUsers: () => ['olduser'], moveUser: () => 1, leftAfterMove: () => ({ failed: failedMove ? 1 : 0, judged: 1 }) };
      const warned = [];
      const r = await placed(path.sep + tail, code, async () => { const o = Mod.migrateHomeRename({ dataDir: d, metaDir: path.join(d, 'session-meta'), home, hooks: [hk], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, homeGone: () => true, throwaway: () => false }); await o.written; return o; }, closeCode);
      return { out: r.out, events: r.events.join(), warned, root, mounts: fs.readFileSync(path.join(d, 'mounts.json'), 'utf8'), tmpLeft: fs.existsSync(path.join(d, 'mounts.json.tmp')), tries: fs.existsSync(tf) ? fs.readFileSync(tf, 'utf8') : null, triesTmpLeft: fs.existsSync(tf + '.tmp') };
    };
    const HR = require('../src/server/home-rename.js');
    const c1 = await hrScene(HR, 'c-eio', 'mounts.json.tmp', 'EIO');
    ok(c1.out.length === 1 && c1.out[0].rewrote === 0 && c1.mounts === MOUNTS0 && !c1.tmpLeft && c1.events === 'open,sync' && c1.warned.length === 1 && verdictOf(c1.warned[0].includes('could not be rewritten — mounts.json (EIO: tried again at the next start)')),
      'B-574d (c) the recorded-path rewrite: a sync that FAILS (EIO) is that store\'s failed rewrite — mounts.json byte-identical, no temp, said, not counted as rewritten', { out: c1.out, events: c1.events, warned: c1.warned });
    const c2 = await hrScene(HR, 'c-einval', 'mounts.json.tmp', 'EINVAL'), nc2 = noSyncLines(c2.warned, 'EINVAL');
    ok(c2.out[0].rewrote === 1 && gateOf(c2.mounts.includes('/home/userN/proj')) && nc2.length === 1 && gateOf(nc2[0].startsWith('[migrate] mounts.json: ')) && !nc2[0].includes(c2.root),
      'B-574d (c) a file system with NO sync (EINVAL): mounts.json rewritten, ONE line says so (the file\'s name, no path)', { out: c2.out, said: nc2 });
    const c3 = await hrScene(HR, 'c-real', 'mounts.json.tmp', null);
    ok(c3.out[0].rewrote === 1 && gateOf(c3.mounts.includes('/home/userN/proj')) && c3.events === 'open,sync,rename', 'B-574d (c) the real sync: mounts.json\'s temp synced before its rename', { events: c3.events });
    const TRIES0 = JSON.stringify({ tries: 1, at: 0 });   // one try spent long ago: this start counts the second
    const d1 = await hrScene(HR, 'd-eio', NAME + '.tries.tmp', 'EIO', { failedMove: true, tries0: TRIES0 });
    ok(d1.tries === TRIES0 && !d1.triesTmpLeft && d1.events === 'open,sync' && verdictOf(d1.warned.some((l) => l.includes('the tries could not be written (EIO'))),
      'B-574d (d) the HOME tries (async, off the boot\'s synchronous road): a sync that FAILS (EIO) is a failed write — the old tries file stands, no temp left, said («tried again at the next start»)', { tries: d1.tries, tmpLeft: d1.triesTmpLeft, events: d1.events, warned: d1.warned });
    const d4 = await hrScene(HR, 'd-close', NAME + '.tries.tmp', null, { failedMove: true, tries0: TRIES0, closeCode: 'EIO' });
    ok(d4.tries === TRIES0 && !d4.triesTmpLeft && d4.events === 'open,sync,close' && verdictOf(d4.warned.some((l) => l.includes('the tries could not be written (EIO'))),
      'B-574d (d) a CLOSE that fails after the write (a deferred write error, EIO) is a failed write too: the old tries stand, no temp left, said', { tries: d4.tries, tmpLeft: d4.triesTmpLeft, events: d4.events, warned: d4.warned });
    const d2 = await hrScene(HR, 'd-einval', NAME + '.tries.tmp', 'EINVAL', { failedMove: true, tries0: TRIES0 }), nd2 = noSyncLines(d2.warned, 'EINVAL');
    ok(gateOf(d2.tries) && JSON.parse(d2.tries).tries === 2 && nd2.length === 1 && !nd2[0].includes(d2.root),
      'B-574d (d) a file system with NO sync (EINVAL): the tries take their name (2), ONE line says so, no path', { tries: d2.tries, said: nd2 });
    const d3 = await hrScene(HR, 'd-real', NAME + '.tries.tmp', null, { failedMove: true, tries0: TRIES0 });
    ok(gateOf(d3.tries) && JSON.parse(d3.tries).tries === 2 && d3.events === 'open,sync,rename', 'B-574d (d) the real sync: the tries\' temp synced before its rename', { tries: d3.tries, events: d3.events });
    // (e)–(h) 主开发 r4866 + the follow's own adversarial read: a store whose rewrite FAILED withholds «done» — the data marker says the
    // rewrite OWED (the stores, the verdict, the tries); the next start tries ONLY those stores, cures them, then marks done; said once a
    // start, with what a person can do; a session meta's own backup is never rewritten; a move that is not whole carries the first start's
    // verdict; THE LAW (主开发 r4897): the marker NEVER says done while a store is owed (no count). Each start is migrateHomeRename itself
    // over a placed refusal; the clock is the leg's
    const LAY0 = JSON.stringify({ l: { cwd: '/home/olduser/proj' } }), META0 = JSON.stringify({ cwd: '/home/olduser/proj', id: 'cw-1' });
    const markOf = (d) => { try { return JSON.parse(fs.readFileSync(path.join(d, NAME), 'utf8')); } catch { return null; } };
    const doneOf = (m) => !!m && !Array.isArray(m.owed);
    const eScene = async (Mod, tag, codes, { move = 'whole', layouts = LAY0, between = null, pre = null } = {}) => {
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), d = path.join(root, 'data'), meta = path.join(d, 'session-meta');
      fs.mkdirSync(meta, { recursive: true }); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0); fs.writeFileSync(path.join(d, 'layouts.json'), layouts); fs.writeFileSync(path.join(meta, 'cw-1.json'), META0);
      if (pre) pre(d, meta);
      let k = 0, t = 1795000000000;
      // the projdirs: a WHOLE move names the old user only at its first start (then only the HOME marker does — markedOldUsers); a move
      // that is NOT whole keeps naming it, and judges its folder old only at the first start (the later ones find it moved)
      const hk = { staleUsers: () => (move === 'whole' && k > 1 ? [] : ['olduser']), moveUser: () => 1, leftAfterMove: () => (move === 'whole' ? { failed: 0, judged: 1 } : { failed: 1, judged: k === 1 ? 1 : 0 }) };
      const out = [];
      for (const code of codes) {
        k++; t += 11 * 60e3;   // each start past the move's try gap
        if (between && between[k]) between[k](d, home);   // a hand between two starts
        const warned = [];
        const r = await placed(path.sep + 'layouts.json.tmp', code, async () => { const o = Mod.migrateHomeRename({ dataDir: d, metaDir: meta, home, hooks: [hk], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, homeGone: () => true, throwaway: () => false, now: () => t }); await o.written; return o; });
        out.push({ out: r.out, warned, failSaid: warned.filter((l) => l.includes('could not be rewritten')).length, mounts: fs.readFileSync(path.join(d, 'mounts.json'), 'utf8'), layouts: fs.readFileSync(path.join(d, 'layouts.json'), 'utf8'),
          meta: fs.readFileSync(path.join(meta, 'cw-1.json'), 'utf8'), metaBackup: fs.existsSync(path.join(meta, 'cw-1.json.pre-home-migrate')) ? fs.readFileSync(path.join(meta, 'cw-1.json.pre-home-migrate'), 'utf8') : null,
          twice: fs.readdirSync(meta).filter((n) => n.includes('.pre-home-migrate.pre-home-migrate')).length, mark: markOf(d), dir: d });
      }
      return out;
    };
    const [E1, E2, E3] = await eScene(HR, 'e-real', ['EIO', null, null]);
    ok(E1.out.length === 1 && E1.out[0].rewrote === 2 && E1.out[0].notMarked === 1 && gateOf(E1.mounts.includes('/home/userN/proj')) && gateOf(E1.meta.includes('/home/userN/proj')) && E1.layouts === LAY0
      && !doneOf(E1.mark) && JSON.stringify(E1.mark.owed) === '["layouts.json"]' && E1.mark.judgedOld === 1 && !('tries' in E1.mark) && E1.warned.length === 1 && E1.failSaid === 1 && verdictOf(E1.warned[0].includes('layouts.json (EIO: tried again at the next start)')),
      'B-574d follow (e) ONE store\'s rewrite refused (layouts.json\'s sync, EIO), the others landing: the marker says the rewrite OWED (layouts.json, the verdict; no count) — not done; ONE line this start, naming it and what can be done', { out: E1.out, mark: E1.mark, warned: E1.warned });
    ok(E2.out.length === 1 && E2.out[0].home === false && E2.out[0].data === true && E2.out[0].rewrote === 1 && !E2.out[0].notMarked && gateOf(E2.layouts.includes('/home/userN/proj')) && gateOf(doneOf(E2.mark)) && E2.warned.length === 0
      && E2.metaBackup === META0 && E2.twice === 0 && E2.meta === E1.meta,
      'B-574d follow (e) …the NEXT start (the old user named by the HOME marker only) tries ONLY layouts.json: cured, then the marker DONE; the session meta rewritten at the first start is left as it is and its backup is never rewritten (no backup of a backup)', { out: E2.out, mark: E2.mark, backup: E2.metaBackup, twice: E2.twice });
    ok(E3.out.length === 0, 'B-574d follow (e) …and the start after it runs nothing (both halves done)', E3.out);
    // (g) the follow's adversarial read R2: a move that is NOT whole — the later starts judge no folder old (it moved): the first start's
    // verdict carries in the owed marker, so the owed store is still cured
    const [G1, G2] = await eScene(HR, 'g-real', ['EIO', null], { move: 'partial' });
    ok(!doneOf(G1.mark) && G1.mark.judgedOld === 1 && G2.out.length === 1 && G2.out[0].home === true && gateOf(G2.layouts.includes('/home/userN/proj')) && gateOf(doneOf(G2.mark)) && !G2.mark.kept,
      'B-574d follow (g) a move that is not whole: the second start judges no folder old, yet the owed rewrite runs on the first start\'s verdict — layouts.json cured, marked done (never «kept»)', { first: G1.mark, second: [G2.out, G2.mark] });
    // (h) THE LAW (主开发 r4897): a store refused at EVERY start stays OWED — never marked done, tried and said once at each start —
    // and the start that finds it healed cures it and marks done
    const H = await eScene(HR, 'h-real', ['EIO', 'EIO', 'EIO', 'EIO', null]);
    ok(gateOf(H.slice(0, 4).every((x) => !doneOf(x.mark) && JSON.stringify(x.mark.owed) === '["layouts.json"]' && x.warned.length === 1 && x.failSaid === 1 && x.layouts === LAY0)) && gateOf(H.slice(1, 4).every((x) => x.out.length === 1 && x.out[0].rewrote === 0))
      && gateOf(H[4].layouts.includes('/home/userN/proj')) && gateOf(doneOf(H[4].mark)) && H[4].warned.length === 0,
      'B-574d follow (h) a store refused at every start (four of them): OWED after each — never marked done, one line each start, tried each start — and the fifth start, the store healed, cures it and marks done', { marks: H.map((x) => x.mark), said: H.map((x) => x.failSaid) });
    // (h2) a failure no start can mend by itself — bytes that do not parse: the line says what a person can do; once the store is
    // restored by hand between two starts, the next start cures it (none of the rewrite's failures is a failure by nature)
    const H2 = await eScene(HR, 'h2-real', [null, null], { layouts: '{ "l": { "cwd": "/home/olduser/proj"', between: { 2: (d) => fs.writeFileSync(path.join(d, 'layouts.json'), LAY0) } });
    ok(!doneOf(H2[0].mark) && H2[0].warned.length === 1 && gateOf(H2[0].warned[0].includes('layouts.json (unparsable: its bytes do not parse: move it aside or restore it)')) && gateOf(H2[1].layouts.includes('/home/userN/proj')) && verdictOf(doneOf(H2[1].mark)),
      'B-574d follow (h2) a store whose bytes do not parse: owed, the line tells a person to move it aside or restore it; restored by hand, the next start cures it and marks done', { first: [H2[0].mark, H2[0].warned], second: [H2[1].mark, H2[1].layouts] });
    // (e1) the second read (R1, R-J): a session meta is a <key>.json FILE — a backup an earlier run left (holding /home/<old>), a folder
    // named like a meta and a set-aside copy are passed by: the first start rewrites the stores and marks done, the backup byte-identical
    const PREB = (d, meta) => { fs.writeFileSync(path.join(meta, 'cw-0.json.pre-home-migrate'), META0); fs.mkdirSync(path.join(meta, 'sub.json')); fs.writeFileSync(path.join(meta, 'cw-2.json.corrupt-1'), META0); };
    const bk0 = (x) => fs.readFileSync(path.join(x.dir, 'session-meta', 'cw-0.json.pre-home-migrate'), 'utf8');
    const [B1] = await eScene(HR, 'e1-real', [null], { pre: PREB });
    ok(B1.out.length === 1 && B1.out[0].rewrote === 3 && gateOf(doneOf(B1.mark)) && B1.twice === 0 && bk0(B1) === META0 && B1.warned.length === 0,
      'B-574d follow (e1) an earlier backup holding /home/olduser, a folder named sub.json and a set-aside copy in session-meta are NOT stores: three stores rewritten, marked done, the backup byte-identical, nothing owed', { out: B1.out, mark: B1.mark, warned: B1.warned });
    // (e4) the second read (R4, R-C): a retry tries ONLY the owed stores — a /home/<old> path recorded into a store that is not owed
    // between two starts (a paired machine of the old name) stays as recorded
    const NEWP = (d) => fs.writeFileSync(path.join(d, 'mounts.json'), JSON.stringify({ m: [{ path: '/home/userN/proj' }, { path: '/home/olduser/paired' }] }));
    const [, R2] = await eScene(HR, 'e4-real', ['EIO', null], { between: { 2: NEWP } });
    ok(gateOf(R2.layouts.includes('/home/userN/proj')) && gateOf(R2.mounts.includes('/home/olduser/paired')) && gateOf(doneOf(R2.mark)) && R2.out[0].rewrote === 1,
      'B-574d follow (e4) the retry rewrites ONLY the owed layouts.json: the /home/olduser path recorded into mounts.json after the first start stays as recorded', { mounts: R2.mounts, mark: R2.mark });
    // (e5) the second read (R-B): a whole move whose HOME marker never landed — no hook names the old user any more (its folders moved)
    // and no HOME marker does: the OWED data marker names it, so the owed store is still cured (and the HOME marker written, carrying the
    // first start's verdict)
    const NOHM = (d, home) => fs.rmSync(path.join(home, '.vibespace', NAME), { force: true });
    const [, S2] = await eScene(HR, 'e5-real', ['EIO', null], { between: { 2: NOHM } });
    ok(S2.out.length === 1 && gateOf(S2.layouts.includes('/home/userN/proj')) && verdictOf(doneOf(S2.mark)), 'B-574d follow (e5) the HOME marker lost after the first start: the owed data marker names the old user — layouts.json cured, marked done', { out: S2.out, mark: S2.mark });
    // their REDs (anchored copies): the listing without its file rule; the retry without ONLY; the owed marker named by nobody
    const LIST = "  try { for (const e of fs.readdirSync(metaDir, { withFileTypes: true })) if (e.isFile() && e.name.endsWith('.json')) stores.push({ f: path.join(metaDir, e.name), key: 'session-meta/' + e.name }); }\n";
    const [BM1] = await eScene(M574.load('src/server/home-rename.js', anchored(HRT, LIST, "  try { for (const n of fs.readdirSync(metaDir)) stores.push({ f: path.join(metaDir, n), key: 'session-meta/' + n }); }   // MUTANT: every name a store\n", 'the metas\' file rule'), 'metas-any-name'), 'e1-red', [null], { pre: PREB });
    ok(BM1.twice > 0 || !doneOf(BM1.mark), 'B-574d follow RED (anchored copy: every name in session-meta a store): the earlier backup is rewritten (a backup of a backup) or the folder makes the rewrite owed — (e1) goes red', { twice: BM1.twice, mark: BM1.mark });
    const ONLY = "    if (only && !only.has(key) && !(only.has('session-meta/') && key.startsWith('session-meta/'))) continue;   // a listing owed: every meta\n";
    const [, RM2] = await eScene(M574.load('src/server/home-rename.js', anchored(HRT, ONLY, '', 'the retry\'s owed stores only'), 'retry-all'), 'e4-red', ['EIO', null], { between: { 2: NEWP } });
    ok(!RM2.mounts.includes('/home/olduser/paired'), 'B-574d follow RED (anchored copy: the retry tries every store): the path recorded after the first start is rewritten — (e4) goes red', RM2.mounts);
    const OWEDSRC = '    for (const o of owedOldUsers(dataDir, user, gone, say)) oldUsers.add(o);   // B-574d follow: an owed rewrite names its old user too\n';
    const [, SM2] = await eScene(M574.load('src/server/home-rename.js', anchored(HRT, OWEDSRC, '', 'the owed marker as a source'), 'owed-unnamed'), 'e5-red', ['EIO', null], { between: { 2: NOHM } });
    ok(SM2.out.length === 0 && SM2.layouts === LAY0 && !doneOf(SM2.mark), 'B-574d follow RED (anchored copy: the owed marker names no old user): with the HOME marker lost the owed store is never tried — (e5) goes red', { out: SM2.out, layouts: SM2.layouts });
    // RED (anchored copies): the tip 93829d26a's line (the marker written whatever failed); the verdict NOT carried (the R2 road); no bound
    const MARK = '        if (mark) writeDataMarker(dm, mark, log);\n';
    const E_OLD = "        if (mark) writeDataMarker(dm, (judgedOld > 0 || marked) ? { at: Date.now(), rewrote, ...(judgedOld > 0 ? {} : { kept: true }) } : mark, log);   // MUTANT: the tip 93829d26a's line — done whatever failed\n";
    const [EM1, EM2] = await eScene(M574.load('src/server/home-rename.js', anchored(HRT, MARK, E_OLD, 'the owed marker'), 'marker-regardless'), 'e-red', ['EIO', null]);   // stale-pins: kept — the RED copy puts the tip 93829d26a's marker back on purpose
    ok(gateOf(doneOf(EM1.mark)) && EM2.out.length === 0 && EM2.layouts === LAY0,
      'B-574d follow RED (anchored copy: the tip 93829d26a\'s marker — done whatever failed): marked done at the first start, layouts.json keeps /home/olduser for good (the next start runs nothing)', { first: EM1.mark, second: [EM2.out, EM2.layouts] });
    const CARRY = '        const judgedOld = Math.max(!homeDone ? judgedAll : hmState.judged, prior ? prior.judgedOld : 0);\n';
    const [, GM2] = await eScene(M574.load('src/server/home-rename.js', anchored(HRT, CARRY, '        const judgedOld = !homeDone ? judged : hmState.judged;   // MUTANT: the verdict carried by neither the owed marker nor the tries (follow 3)\n', 'the carried verdict'), 'verdict-dropped'), 'g-red', ['EIO', null], { move: 'partial' });
    ok(GM2.layouts === LAY0 && !doneOf(GM2.mark), 'B-574d follow RED (anchored copy: the earlier start\'s verdict not carried — by the owed marker nor, since follow 3, by the tries record): on a move that is not whole the owed store is never cured (layouts.json keeps /home/olduser)', { mark: GM2.mark, layouts: GM2.layouts });
    // (i)–(v) 主开发 r4981 and its own read: a LISTING or a STAT that fails for any cause but «not there» is OWED for that start, never read as
    // absent — on a retry the metas are listed only when one is owed, and a failed listing owes exactly those; a data marker that CANNOT BE
    // READ is not done and is never written over (the data half waits for a start that can read it), one whose bytes DO NOT PARSE runs the
    // whole rewrite; never «kept» over a marker that could not be read. Each by a PLACED refusal of the read call (that one path; a stat
    // refused to existsSync too), each with its RED (the release's lines, or the follow's first form)
    const refusing = (fn, tail, code) => {
      const real = fs[fn], realEx = fs.existsSync;
      fs[fn] = function (p, ...a) { if (String(p).endsWith(tail)) throw Object.assign(new Error(`${code}: a placed refusal of the read`), { code }); return real.call(this, p, ...a); };
      if (fn === 'statSync') fs.existsSync = function (p) { if (String(p).endsWith(tail)) return false; return realEx.call(this, p); };   // one stat: both roads see it
      return () => { fs[fn] = real; fs.existsSync = realEx; };
    };
    const rScene = async (Mod, tag, codes, reads, { between = null, later = 1, tail = path.sep + 'layouts.json.tmp' } = {}) => {
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), d = path.join(root, 'data'), meta = path.join(d, 'session-meta');
      fs.mkdirSync(meta, { recursive: true }); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0); fs.writeFileSync(path.join(d, 'layouts.json'), LAY0); fs.writeFileSync(path.join(meta, 'cw-1.json'), META0);
      // the projdirs: named and judged at the first start; later starts find them moved (named by the markers only; judged `later`)
      let k = 0; const hk = { staleUsers: () => (k > 1 ? [] : ['olduser']), moveUser: () => (k > 1 ? 0 : 1), leftAfterMove: () => ({ failed: 0, judged: k > 1 ? later : 1 }) };
      const out = [];
      for (const code of codes) {
        k++;
        if (between && between[k]) between[k](d, home);
        const warned = [], undo = reads[k] ? refusing(...reads[k]) : null;
        let r;
        try { r = await placed(tail, code, async () => { const o = Mod.migrateHomeRename({ dataDir: d, metaDir: meta, home, hooks: [hk], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, homeGone: () => true, throwaway: () => false }); await o.written; return o; }); }
        finally { if (undo) undo(); }
        out.push({ out: r.out, warned, mounts: fs.readFileSync(path.join(d, 'mounts.json'), 'utf8'), layouts: fs.readFileSync(path.join(d, 'layouts.json'), 'utf8'), meta: fs.readFileSync(path.join(meta, 'cw-1.json'), 'utf8'), mark: markOf(d), markText: (() => { try { return fs.readFileSync(path.join(d, NAME), 'utf8'); } catch { return null; } })(), homeMark: fs.existsSync(path.join(home, '.vibespace', NAME)), homeJudged: (() => { try { return JSON.parse(fs.readFileSync(path.join(home, '.vibespace', NAME), 'utf8')).judgedOld; } catch { return null; } })() });
      }
      return out;
    };
    const LISTR = { 1: ['readdirSync', path.sep + 'session-meta', 'EIO'] }, STATR = { 1: ['statSync', path.sep + 'layouts.json', 'EACCES'] }, MARKR = { 2: ['readFileSync', path.sep + 'data' + path.sep + NAME, 'EIO'] };
    const UNREAD = 'the data marker of /home/olduser could not be read (EIO: tried again at the next start) — not taken as done';
    const [I1, I2] = await rScene(HR, 'i-real', [null, null], LISTR);
    ok(!doneOf(I1.mark) && JSON.stringify(I1.mark.owed) === '["session-meta/"]' && I1.meta === META0 && gateOf(I1.layouts.includes('/home/userN/proj')) && I1.warned.length === 1 && gateOf(I1.warned[0].includes('session-meta (its listing) (EIO'))
      && gateOf(doneOf(I2.mark)) && verdictOf(I2.meta.includes('/home/userN/proj')),
      'B-574d follow 2 (i) the session metas\' LISTING refused (EIO) on a whole rewrite: OWED (key session-meta/), never «no metas» — said once; the next start lists again, rewrites the meta and marks done', { first: [I1.mark, I1.warned], second: [I2.mark, I2.meta] });
    const [S1, S2b] = await rScene(HR, 'ii-real', [null, null], STATR);
    ok(!doneOf(S1.mark) && JSON.stringify(S1.mark.owed) === '["layouts.json"]' && S1.layouts === LAY0 && S1.warned.length === 1 && gateOf(S1.warned[0].includes('layouts.json (EACCES'))
      && gateOf(doneOf(S2b.mark)) && verdictOf(S2b.layouts.includes('/home/userN/proj')),
      'B-574d follow 2 (ii) a store\'s STAT refused (EACCES): that store\'s failure, OWED — never skipped as absent; the next start rewrites it and marks done', { first: [S1.mark, S1.warned], second: S2b.mark });
    const [, U2, U3] = await rScene(HR, 'iii-real', ['EIO', null, null], MARKR);
    ok(!doneOf(U2.mark) && JSON.stringify(U2.mark.owed) === '["layouts.json"]' && U2.layouts === LAY0 && U2.warned.length === 1 && gateOf(U2.warned[0].includes(UNREAD)) && gateOf(U3.layouts.includes('/home/userN/proj')) && verdictOf(doneOf(U3.mark)),
      'B-574d follow 2 (iii) the data marker\'s READ refused (EIO): not taken as done and never written over — said ONCE, the data half waits; the next start that can read it cures the owed store and marks done', { second: [U2.mark, U2.warned], third: U3.mark });
    const [, P2] = await rScene(HR, 'iiib-real', ['EIO', null], {}, { between: { 2: (d) => fs.writeFileSync(path.join(d, NAME), '{') } });
    ok(P2.warned.length === 1 && gateOf(P2.warned[0].includes('does not parse')) && gateOf(P2.layouts.includes('/home/userN/proj')) && verdictOf(doneOf(P2.mark)),
      'B-574d follow 2 (iii) a data marker whose bytes do not parse is NOT done either: said once, the whole rewrite runs (a torn marker keeps no owed list; layouts.json cured), marked done', { second: [P2.mark, P2.warned] });
    // (iv) its own read (F1): a retry that owes NO meta lists no metas — a refused listing there owes nothing, and a /home/<old> path recorded
    // into a meta since the first start stays as recorded
    const PAIRED = (d) => fs.writeFileSync(path.join(d, 'session-meta', 'cw-1.json'), JSON.stringify({ cwd: '/home/userN/proj', paired: '/home/olduser/paired' }));
    const [, V2] = await rScene(HR, 'iv-real', ['EIO', null], { 2: LISTR[1] }, { between: { 2: PAIRED } });
    ok(gateOf(doneOf(V2.mark)) && gateOf(V2.layouts.includes('/home/userN/proj')) && gateOf(V2.meta.includes('/home/olduser/paired')) && V2.warned.length === 0,
      'B-574d follow 2 (iv) a retry that owes no meta: the metas are not listed (the refused listing never met), the owed store cured, marked done — the meta\'s path recorded since stays as recorded', { second: [V2.mark, V2.meta] });
    // (v) its own read (F2, F3): the HOME marker lost and the data marker unreadable at the next start, the folders long moved (judged 0): the
    // UNREADABLE marker names its old user (said once), the move half re-marks the HOME, and the data half WAITS — never a «kept» over it; the
    // start after, the marker readable, cures the owed store on its own carried verdict
    const LOSE = (d, home) => fs.rmSync(path.join(home, '.vibespace', NAME), { force: true });
    const [, W2, W3] = await rScene(HR, 'v-real', ['EIO', null, null], MARKR, { between: { 2: LOSE }, later: 0 });
    ok(W2.warned.length === 1 && gateOf(W2.warned[0].includes(UNREAD)) && !W2.homeMark && !doneOf(W2.mark) && JSON.stringify(W2.mark.owed) === '["layouts.json"]' && gateOf(W3.layouts.includes('/home/userN/proj')) && gateOf(doneOf(W3.mark)) && !W3.mark.kept && W3.homeJudged === 1,
      'B-574d follow 2 (v) the HOME marker lost, the data marker unreadable, the folders long moved: the unreadable marker names its old user (said once); the owed marker NEVER written over with «kept», and the HOME marker WAITS with it (no lost verdict written); the next start cures the store on the carried verdict and writes the HOME marker with it (judged 1)', { second: [W2.warned, W2.mark, W2.homeMark], third: [W3.mark, W3.homeJudged] });
    // (vi) the second read (R2, R3): a TORN marker and no verdict surviving (the HOME marker lost, the folders long moved): nothing rewritten
    // and NOTHING written over it (never «kept») — said once, with what a person can do; RED below: «kept» allowed alone
    const TORNLOSE = (d, home) => { LOSE(d, home); fs.writeFileSync(path.join(d, NAME), '{'); };
    const [, T2] = await rScene(HR, 'vi-real', ['EIO', null], {}, { between: { 2: TORNLOSE }, later: 0 });
    ok(T2.markText === '{' && T2.warned.length === 1 && gateOf(T2.warned[0].includes('does not parse (its bytes do not parse: move it aside or restore it)')) && gateOf(T2.warned[0].includes('no verdict survives it')) && T2.layouts === LAY0,
      'B-574d follow 2 (vi) a TORN marker with no verdict surviving: nothing rewritten, the torn marker never written over (no «kept»), said ONCE with what a person can do', { second: [T2.markText, T2.warned] });
    // (vii) the second read (R4): a retry that owes ONE meta (its write refused at the first start) with the listing refused: it re-owes
    // EXACTLY that meta, never the wildcard; the next start lists, rewrites it and marks done
    const [, X2, X3] = await rScene(HR, 'vii-real', ['EIO', null, null], { 2: LISTR[1] }, { tail: path.sep + 'cw-1.json.tmp' });
    ok(JSON.stringify(X2.mark.owed) === '["session-meta/cw-1.json"]' && X2.warned.length === 1 && gateOf(X2.warned[0].includes('cw-1.json (its folder\'s listing) (EIO')) && gateOf(doneOf(X3.mark)) && verdictOf(X3.meta.includes('/home/userN/proj')),
      'B-574d follow 2 (vii) a retry owing ONE meta, its listing refused: re-owes exactly session-meta/cw-1.json (never the wildcard), said once; the next start rewrites it and marks done', { second: [X2.mark, X2.warned], third: X3.mark });
    // their REDs (anchored copies: the release's lines, or the follow's first form)
    const LISTC = HRT.slice(HRT.indexOf('  catch (e) {\n    const code = (e && e.code) || \'error\';\n'), HRT.indexOf('  }\n  }\n  const only = retry && retry.only;') + 4);
    const [IM1] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, LISTC, '  catch { }   // MUTANT: the release\'s empty catch\n', 'the listing owed'), 'listing-swallowed'), 'i-red', [null], LISTR);
    ok(gateOf(doneOf(IM1.mark)) && IM1.meta === META0, 'B-574d follow 2 RED (anchored copy: the release\'s empty catch): the start marks DONE while the meta keeps /home/olduser — (i) goes red', IM1.mark);
    const STATC = "      try { fs.statSync(f); } catch (e) { if (e && e.code === 'ENOENT') continue; throw e; }";
    const [SM1] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, STATC, '      if (!fs.existsSync(f)) continue;', 'the stat owed'), 'stat-absent'), 'ii-red', [null], STATR);   // stale-pins: kept — the RED copy puts the release's existsSync back on purpose
    ok(gateOf(doneOf(SM1.mark)) && SM1.layouts === LAY0, 'B-574d follow 2 RED (anchored copy: the release\'s existsSync): the refused stat reads as absent — marked DONE, layouts.json keeps /home/olduser — (ii) goes red', SM1.mark);
    const READC = "  let text; try { text = fs.readFileSync(dm, 'utf8'); } catch (e) { return e && e.code === 'ENOENT' ? { done: false, owed: null } : { done: false, owed: null, unreadable: (e && e.code) || 'error' }; }\n";
    const [, UM2] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, READC, "  let text; try { text = fs.readFileSync(dm, 'utf8'); } catch (e) { return { done: !(e && e.code === 'ENOENT'), owed: null }; }   // MUTANT: unread is done\n", 'the unread marker owed'), 'unread-done'), 'iii-red', ['EIO', null], MARKR);   // stale-pins: kept — the RED copy puts the release's answer back on purpose
    ok(UM2.out.length === 0 && UM2.warned.length === 0, 'B-574d follow 2 RED (anchored copy: an unreadable marker read as done): the start takes the rename as done and says NOTHING — (iii)\'s «said once, not done» goes red', { second: [UM2.out, UM2.warned] });
    const PARSEC = "  let j = null; try { j = JSON.parse(text); } catch { return { done: false, owed: null, unreadable: 'unparsable' }; }\n";
    const [, PM2] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, PARSEC, "  let j = null; try { j = JSON.parse(text); } catch { return { done: true, owed: null }; }   // MUTANT: torn is done\n", 'the torn marker owed'), 'torn-done'), 'iiib-red', ['EIO', null], {}, { between: { 2: (d) => fs.writeFileSync(path.join(d, NAME), '{') } });
    ok(PM2.layouts === LAY0 && PM2.out.length === 0, 'B-574d follow 2 RED (anchored copy: a marker that does not parse read as done): the start runs nothing — (iii) goes red', { out: PM2.out });
    const GUARD = '  if (!onlyMetas || onlyMetas.length) {\n', WIDE = "(onlyMetas && !onlyMetas.includes('session-meta/') ? onlyMetas : ['session-meta/'])";
    const [, VM2, VM3] = await rScene(M574.load('src/server/home-rename.js', anchored(anchored(HRT, GUARD, '  if (true) {   // MUTANT: always listed\n', 'the retry lists only owed metas'), WIDE, "['session-meta/']", 'the owed metas only'), 'retry-widens'), 'iv-red', ['EIO', null, null], { 2: LISTR[1] }, { between: { 2: PAIRED } });
    ok(!doneOf(VM2.mark) && verdictOf(VM3.meta.includes('/home/userN/paired')), 'B-574d follow 2 RED (anchored copy: the follow\'s first form — the listing on every retry, its failure the wildcard): the retry owes every meta and rewrites the path recorded since — (iv) goes red', { second: VM2.mark, third: VM3.meta });
    const SKIP = '      if (!dataDone && !unread) {\n', KEPT = '        } else if (judgedOld > 0 || (marked && !dmState.unreadable)) mark =';
    const [, WM2, WM3] = await rScene(M574.load('src/server/home-rename.js', anchored(anchored(anchored(HRT, SKIP, '      if (!dataDone) {   // MUTANT: the data half runs over an unread marker\n', 'the data half waits'), KEPT, '        } else if (judgedOld > 0 || marked) mark =', 'never kept over an unread marker'), '          if (!unread) {\n', '          if (true) {   // MUTANT: the HOME marker written over an unread verdict\n', 'the HOME marker waits'), 'kept-over-unread'), 'v-red', ['EIO', null, null], MARKR, { between: { 2: LOSE }, later: 0 });   // stale-pins: kept — the RED copy puts the first form's lines back on purpose
    ok(gateOf(doneOf(WM2.mark)) && WM2.mark.kept === true && WM3.layouts === LAY0, 'B-574d follow 2 RED (anchored copy: the follow\'s first form whole — the data half run over an unread marker, «kept» allowed, the HOME marker written over it): a false «kept» at the second start, layouts.json keeps /home/olduser for good — (v) goes red', { second: WM2.mark, third: WM3.layouts });
    const [, SK2] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, SKIP, '      if (!dataDone) {   // MUTANT: the data half runs over an unread marker\n', 'the data half waits'), 'skip-alone'), 'iii-red2', ['EIO', null], MARKR);   // stale-pins: kept — the RED copy puts the first form's line back on purpose
    ok(gateOf(doneOf(SK2.mark)) && gateOf(SK2.layouts.includes('/home/userN/proj')) && SK2.mark.owed === undefined, 'B-574d follow 2 RED (anchored copy: the data half run over an unread marker, alone): the unread owed list is dropped and the whole rewrite runs over it — (iii)\'s «waits» goes red', { second: SK2.mark });
    const [, KE2] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, KEPT, '        } else if (judgedOld > 0 || marked) mark =', 'never kept over an unread marker'), 'kept-alone'), 'vi-red', ['EIO', null], {}, { between: { 2: TORNLOSE }, later: 0 });   // stale-pins: kept — the RED copy puts the first form's line back on purpose
    ok(gateOf(KE2.mark) && KE2.mark.kept === true, 'B-574d follow 2 RED (anchored copy: «kept» allowed over a torn marker, alone): a false «kept» is written over it — (vi) goes red', { second: KE2.markText });
    const [, XW2] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, WIDE, "['session-meta/']", 'the owed metas only'), 'wide-alone'), 'vii-red', ['EIO', null], { 2: LISTR[1] }, { tail: path.sep + 'cw-1.json.tmp' });
    ok(JSON.stringify(XW2.mark.owed) === '["session-meta/"]', 'B-574d follow 2 RED (anchored copy: a failed listing re-owes the wildcard, alone): the retry widens to every meta — (vii) goes red', XW2.mark);
    const HOMEWAIT = '          if (!unread) {\n';
    const [, HW2] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, HOMEWAIT, '          if (true) {   // MUTANT: the HOME marker written over an unread verdict\n', 'the HOME marker waits'), 'home-over-unread'), 'v-red3', ['EIO', null], MARKR, { between: { 2: LOSE }, later: 0 });
    ok(gateOf(HW2.homeMark) && HW2.homeJudged === 0, 'B-574d follow 2 RED (anchored copy: the HOME marker written while the data marker is unread): it is written with a LOST verdict (judged 0) — (v) goes red', { home: [HW2.homeMark, HW2.homeJudged] });
    const NAMES = 'return !!st.owed || !!st.unreadable;';
    const [, NM2] = await rScene(M574.load('src/server/home-rename.js', anchored(HRT, NAMES, 'return !!st.owed;', 'an unread marker names its old user'), 'unread-unnamed'), 'v-red2', ['EIO', null], MARKR, { between: { 2: LOSE }, later: 0 });
    ok(NM2.warned.length === 0 && NM2.out.length === 0, 'B-574d follow 2 RED (anchored copy: an unreadable marker names nobody): with the HOME marker lost the start says nothing at all — (v)\'s «said once» goes red', { second: NM2.warned });
    // RED: each home-rename helper back to the bare write + rename
    const REW = "      renameSynced(f + '.tmp', f, fixed, { where: `[migrate] ${path.basename(f)}`, say: (l) => log.warn(l) });";
    const HSYNC = "    try { await fh.sync(); } catch (e) { if (!SYNC_UNSUPPORTED.has(e && e.code)) throw e; try { log.warn(syncUnsupportedWords(`[migrate] home rename: ${what}`, e.code)); } catch { /* a sink that throws says nothing more */ } }\n";
    const HCLOSE = '  try { await fh.close(); } catch (e) { if (!failed) failed = e; }';
    const HB = M574.load('src/server/home-rename.js', anchored(anchored(anchored(HRT, REW, "      const tmp = f + '.tmp'; fs.writeFileSync(tmp, fixed); fs.renameSync(tmp, f);   // MUTANT: the bare temp + rename", 'the rewrite\'s synced replace'), HSYNC, '', 'the tries\' sync'), HCLOSE, '  try { await fh.close(); } catch (e) { void e; }   // MUTANT: a failed close swallowed', 'the tries\' judged close'), 'bare-home');
    const rc = await hrScene(HB, 'c-red', 'mounts.json.tmp', 'EIO'), rd = await hrScene(HB, 'd-red', NAME + '.tries.tmp', 'EIO', { failedMove: true, tries0: TRIES0 }), rd4 = await hrScene(HB, 'd-close-red', NAME + '.tries.tmp', null, { failedMove: true, tries0: TRIES0, closeCode: 'EIO' });
    ok(rc.out[0].rewrote === 1 && !rc.events.includes('sync') && gateOf(rd.tries) && JSON.parse(rd.tries).tries === 2 && !rd.events.includes('sync') && gateOf(rd4.tries) && JSON.parse(rd4.tries).tries === 2,
      'B-574d RED (anchored copy: the rewrite back to the bare temp + rename, the tries without their sync and with their close swallowed): no sync is asked, the EIO scenes land — (c) and (d) go red on it', { c: [rc.out, rc.events], d: [rd.tries, rd.events], close: [rd4.tries, rd4.events] });
    {   // its own block: its names never meet the legs' above
    const CH = require('../src/harnesses/claude-home.js');
    // (viii)–(xiii) B-574d follow 3 (主开发 r5068): (R5) THE HOME MARKER IS WRITTEN BY THE SYNCED REPLACE, and a HOME marker that cannot be
    // read or does not parse is HELD — never read as «judged none» (a second install over this HOME would write «kept»); (R6) on the HOME
    // side «not there» is the only absent — the old home's stat, the listings, the claude hook's looks. Each by a placed refusal (that one
    // path; a stat refused to existsSync too), each with its RED (anchored copies: follow 2's lines)
    const HMT = '.vibespace' + path.sep + NAME + '.tmp', hmOf = (x) => { const f = path.join(x.root, 'home', 'userN', '.vibespace', NAME); return { mark: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null, tmpLeft: fs.existsSync(f + '.tmp') }; };
    const k1 = await hrScene(HR, 'viii-eio', HMT, 'EIO'), k1h = hmOf(k1);
    ok(k1.events === 'open,sync' && k1h.mark === null && !k1h.tmpLeft && verdictOf(k1.warned.some((l) => l.includes('the projdirs marker could not be written (EIO'))),
      'B-574d follow 3 (viii) THE HOME MARKER BY THE SYNCED REPLACE: its temp\'s sync refused (EIO) ⇒ no marker (another install over this HOME moves again: a merge), no temp left, said', { events: k1.events, home: k1h, warned: k1.warned });
    const k2 = await hrScene(HR, 'viii-einval', HMT, 'EINVAL'), k2h = hmOf(k2), nk2 = noSyncLines(k2.warned, 'EINVAL');
    ok(!!k2h.mark && JSON.parse(k2h.mark).judgedOld === 1 && nk2.length === 1 && gateOf(nk2[0].startsWith('[migrate] home rename: the HOME marker: ')) && !nk2[0].includes(k2.root),
      'B-574d follow 3 (viii) a file system with NO sync (EINVAL): the HOME marker lands (its verdict, judged 1), ONE line says so by its name, no path', { home: k2h, said: nk2 });
    const k3 = await hrScene(HR, 'viii-real', HMT, null), k3h = hmOf(k3);
    ok(k3.events === 'open,sync,rename' && !!k3h.mark && JSON.parse(k3h.mark).judgedOld === 1 && !k3h.tmpLeft, 'B-574d follow 3 (viii) the real sync: the HOME marker\'s temp synced before its rename, no temp left', { events: k3.events, home: k3h });
    const HMW = ".then(() => replaceSyncedAsync(`${hm}.tmp`, hm, mark, log, 'the HOME marker'))   // R5: through the synced replace\n";
    const kR = await hrScene(M574.load('src/server/home-rename.js', anchored(HRT, HMW, ".then(() => fs.promises.writeFile(hm, mark))   // MUTANT: follow 2's plain write\n", 'the HOME marker\'s synced replace'), 'home-plain-write'), 'viii-red', HMT, 'EIO'), kRh = hmOf(kR);   // stale-pins: kept — the RED copy puts follow 2's plain write back on purpose
    ok(kRh.mark !== null && !kR.events.includes('sync'), 'B-574d follow 3 RED (anchored copy: follow 2\'s plain write of the HOME marker): no sync is asked, the marker lands over the refusal — (viii) goes red', { events: kR.events, home: kRh });
    // the HOME marker READ: a second install over this HOME (a data/ of its own, no data marker), the folders long moved — only the HOME
    // marker names the old user and holds the verdict (judged 1)
    const HM1 = JSON.stringify({ at: 1, moved: 1, judgedOld: 1 }), HMR = path.sep + '.vibespace' + path.sep + NAME, TORNH = '{"at":1,"mov';
    const kScene = async (Mod, tag, steps) => {
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), d = path.join(root, 'data'), meta = path.join(d, 'session-meta'), hm = path.join(home, '.vibespace', NAME);
      fs.mkdirSync(meta, { recursive: true }); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0); fs.writeFileSync(path.join(d, 'layouts.json'), LAY0); fs.writeFileSync(path.join(meta, 'cw-1.json'), META0);
      const hk = { staleUsers: () => [], moveUser: () => 0, leftAfterMove: () => ({ failed: 0, judged: 0 }) };
      const out = [];
      for (const st of steps) {
        if (st.homeDir) { fs.rmSync(hm, { recursive: true, force: true }); fs.mkdirSync(hm); }   // follow 4 (xxx): a folder in the HOME marker's name
        if (typeof st.home === 'string') fs.writeFileSync(hm, st.home);
        if (typeof st.dm === 'string') fs.writeFileSync(path.join(d, NAME), st.dm);   // a data marker placed by hand (xix)
        const warned = [], undo = st.refuse ? refusing(...st.refuse) : null;
        let r = null, reads = 0;
        const rf0 = fs.readFileSync;   // follow 4 (its read): the PRODUCT's reads of the HOME marker in this step (a plant's witness — never the leg's own read below)
        fs.readFileSync = function (p, ...a) { if (String(p) === hm) reads++; return rf0.call(this, p, ...a); };
        try { r = Mod.migrateHomeRename({ dataDir: d, metaDir: meta, home, hooks: [hk], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, ...(st.diskGone ? {} : { homeGone: () => true }), throwaway: () => false }); await r.written; }
        finally { fs.readFileSync = rf0; if (undo) undo(); }
        let homeNow = null; try { homeNow = fs.statSync(hm).isFile() ? fs.readFileSync(hm, 'utf8') : '<not a file>'; } catch { homeNow = null; }   // follow 4: a folder in its name is read as such, never thrown
        out.push({ out: r, warned, reads, layouts: fs.readFileSync(path.join(d, 'layouts.json'), 'utf8'), mark: markOf(d), home: homeNow, backups: [d, meta].flatMap((x) => { try { return fs.readdirSync(x); } catch { return []; } }).filter((n) => n.endsWith('.pre-home-migrate')).length });
      }
      return out;
    };
    const [P0] = await kScene(HR, 'ix-control', [{ home: HM1 }]);
    ok(gateOf(P0.layouts.includes('/home/userN/proj')) && gateOf(doneOf(P0.mark)) && !P0.mark.kept && P0.warned.length === 0, 'B-574d follow 3 (ix) control: a READABLE HOME marker carries its verdict to a second install — layouts.json cured, marked done (never «kept»)', { mark: P0.mark, warned: P0.warned });
    const [P1, P2] = await kScene(HR, 'ix-real', [{ home: HM1, refuse: ['readFileSync', HMR, 'EIO'] }, {}]);
    ok(P1.layouts === LAY0 && P1.mark === null && P1.home === HM1 && P1.warned.length === 1 && gateOf(P1.warned[0].includes('the HOME marker of /home/olduser could not be read (EIO: tried again at the next start) — not taken as judged'))
      && gateOf(P2.layouts.includes('/home/userN/proj')) && gateOf(doneOf(P2.mark)) && !P2.mark.kept && P2.warned.length === 0 && P2.home === HM1,
      'B-574d follow 3 (ix) the HOME marker\'s READ refused (EIO): HELD — never «judged none»: no data marker (no «kept»), nothing rewritten, the HOME marker never written over, said ONCE; the next start that can read it cures layouts.json on its verdict and marks done', { first: [P1.mark, P1.warned], second: [P2.mark, P2.warned] });
    const [Q1, Q2] = await kScene(HR, 'x-real', [{ home: TORNH }, { home: HM1 }]);
    ok(Q1.layouts === LAY0 && Q1.mark === null && Q1.home === TORNH && Q1.warned.length === 1 && gateOf(Q1.warned[0].includes('could not be read (unparsable: its bytes do not parse: restore it from a backup — never move it aside'))
      && gateOf(Q2.layouts.includes('/home/userN/proj')) && gateOf(doneOf(Q2.mark)) && !Q2.mark.kept,
      'B-574d follow 3 (x) a TORN HOME marker (bytes that do not parse): HELD the same — no «kept», nothing rewritten, never written over, said once with the one safe hand (restore it — never move it aside: the move would be judged again over folders already moved); restored, the next start cures and marks done', { first: [Q1.mark, Q1.warned], second: Q2.mark });
    const HELD = '      const unread = dmUnread || (!!hmState.unreadable && !ownVerdict);\n';
    const HMut = M574.load('src/server/home-rename.js', anchored(HRT, HELD, "      const unread = dmUnread;   // MUTANT: follow 2's road — a held HOME marker read as judged none\n", 'a held HOME marker holds the data half'), 'home-held-none');
    const [PR1] = await kScene(HMut, 'ix-red', [{ home: HM1, refuse: ['readFileSync', HMR, 'EIO'] }]), [QR1] = await kScene(HMut, 'x-red', [{ home: TORNH }]);
    ok(!!PR1.mark && PR1.mark.kept === true && PR1.layouts === LAY0 && !!QR1.mark && QR1.mark.kept === true, 'B-574d follow 3 RED (anchored copy: a held HOME marker read as judged none): a false «kept» is written and layouts.json keeps /home/olduser for good — (ix) and (x) go red', { unreadable: PR1.mark, torn: QR1.mark });
    // (xi) R6: the OLD HOME's own stat (the default look, no homeGone handed): refused (EACCES) ⇒ NOT gone — nothing acted on, said once;
    // «not there» (ENOENT) ⇒ gone, the rewrite runs
    const [G1] = await kScene(HR, 'xi-eacces', [{ home: HM1, diskGone: true, refuse: ['statSync', '/home/olduser', 'EACCES'] }]), [G2] = await kScene(HR, 'xi-enoent', [{ home: HM1, diskGone: true, refuse: ['statSync', '/home/olduser', 'ENOENT'] }]);
    ok(G1.layouts === LAY0 && G1.mark === null && G1.warned.length === 1 && gateOf(G1.warned[0].includes('/home/olduser could not be looked at (EACCES) — not taken as gone')) && gateOf(G2.layouts.includes('/home/userN/proj')) && gateOf(doneOf(G2.mark)) && G2.warned.length === 0,
      'B-574d follow 3 (xi) the old home\'s stat refused (EACCES): NOT gone — nothing rewritten, no marker, said once; «not there» (ENOENT) is gone: cured, marked done', { refused: [G1.mark, G1.warned], absent: G2.mark });
    const GONEF = "function homeGoneOnDisk(old, say = null) {\n  try { fs.statSync(`/home/${old}`); return false; }\n  catch (e) { if (e && e.code === 'ENOENT') return true; if (say) say(`[migrate] home rename: /home/${old} could not be looked at (${(e && e.code) || 'error'}) — not taken as gone; its old user waits for a start that can see it`); return false; }\n}\n";
    const GMut = M574.load('src/server/home-rename.js', anchored(HRT, GONEF, "const homeGoneOnDisk = (old) => !fs.existsSync(`/home/${old}`);\n", 'the old home asked by its stat'), 'home-gone-exists');   // stale-pins: kept — the RED copy puts follow 2's existsSync back on purpose
    const [GR1] = await kScene(GMut, 'xi-red', [{ home: HM1, diskGone: true, refuse: ['statSync', '/home/olduser', 'EACCES'] }]);
    ok(gateOf(GR1.layouts.includes('/home/userN/proj')) && GR1.warned.length === 0, 'B-574d follow 3 RED (anchored copy: follow 2\'s existsSync of the old home): a refused stat reads as GONE — the rewrite acts on an old home that may be there, said nowhere — (xi) goes red', { mark: GR1.mark });
    // (xii) R6: the HOME side's listings — ~/.vibespace (the HOME markers) and data/ (the owed markers): refused ⇒ said (their old users
    // wait for a start that can list); «not there» says nothing
    const [L1] = await kScene(HR, 'xii-vs', [{ home: HM1, refuse: ['readdirSync', path.sep + '.vibespace', 'EACCES'] }]), [L2] = await kScene(HR, 'xii-data', [{ refuse: ['readdirSync', path.sep + 'data', 'EACCES'] }]), [L3] = await kScene(HR, 'xii-none', [{ home: HM1, refuse: ['readdirSync', path.sep + '.vibespace', 'ENOENT'] }]);
    ok(L1.layouts === LAY0 && L1.mark === null && L1.warned.length === 1 && gateOf(L1.warned[0].includes('~/.vibespace could not be listed (EACCES: its permissions refuse the hub')) && L2.warned.length === 1 && gateOf(L2.warned[0].includes('data/ could not be listed (EACCES')) && L3.warned.length === 0,
      'B-574d follow 3 (xii) the HOME markers\' listing (~/.vibespace) and the owed markers\' (data/) refused (EACCES): each SAID, nothing acted on; a ~/.vibespace not there says nothing', { vs: L1.warned, data: L2.warned, none: L3.warned });
    const LV = "catch (e) { if (say && !(e && e.code === 'ENOENT')) say(`[migrate] home rename: ~/.vibespace could not be listed", LD = "catch (e) { if (say && !(e && e.code === 'ENOENT')) say(`[migrate] home rename: data/ could not be listed";
    const LMut = M574.load('src/server/home-rename.js', anchored(anchored(HRT, LV, "catch (e) { if (false && !(e && e.code === 'ENOENT')) say(`[migrate] home rename: ~/.vibespace could not be listed", 'the HOME markers\' listing said'), LD, "catch (e) { if (false && !(e && e.code === 'ENOENT')) say(`[migrate] home rename: data/ could not be listed", 'the owed markers\' listing said'), 'listings-silent');
    const [LR1] = await kScene(LMut, 'xii-red1', [{ home: HM1, refuse: ['readdirSync', path.sep + '.vibespace', 'EACCES'] }]), [LR2] = await kScene(LMut, 'xii-red2', [{ refuse: ['readdirSync', path.sep + 'data', 'EACCES'] }]);
    ok(LR1.warned.length === 0 && LR2.warned.length === 0, 'B-574d follow 3 RED (anchored copy: follow 2\'s silent catches): a refused listing reads as «no marker» and says nothing — (xii) goes red', { vs: LR1.warned, data: LR2.warned });
    // (xiii) R6 in the claude hook (src/harnesses/claude-home.js): its looks on the HOME side — a refusal is never «absent»
    const CHT = fs.readFileSync(path.join(REPO_ROOT, 'src/harnesses/claude-home.js'), 'utf8');
    const chWorld = (tag) => { const h = path.join(base, tag, 'home', 'userN'), P = path.join(h, '.claude', 'projects'); fs.mkdirSync(path.join(P, '-home-olduser-a'), { recursive: true }); fs.writeFileSync(path.join(P, '-home-olduser-a', 's1.jsonl'), JSON.stringify({ cwd: '/home/olduser/a' }) + '\n'); return { h, P }; };
    const chScenes = (C, tag) => {
      const r = {};
      { const { h } = chWorld(tag + '-gone'); let u = refusing('statSync', '/home/olduser', 'EACCES'); try { r.refused = C.staleUsers(h, 'userN'); } finally { u(); } u = refusing('statSync', '/home/olduser', 'ENOENT'); try { r.gone = C.staleUsers(h, 'userN'); } finally { u(); } }
      { const { h } = chWorld(tag + '-list'); r.listSaid = []; r.noneSaid = []; let u = refusing('readdirSync', path.sep + 'projects', 'EIO'); try { r.listed = C.staleUsers(h, 'userN', { homeGone: () => true, say: (l) => r.listSaid.push(l) }); } finally { u(); }
        u = refusing('readdirSync', path.sep + 'projects', 'ENOENT'); try { C.staleUsers(h, 'userN', { homeGone: () => true, say: (l) => r.noneSaid.push(l) }); } finally { u(); } }
      { const { h } = chWorld(tag + '-cand'); const u = refusing('lstatSync', path.sep + '-home-olduser-a', 'EIO'); try { r.cand = C.leftAfterMove(h, 'olduser', 'userN'); } finally { u(); } }
      { const { h } = chWorld(tag + '-after'); const ctx = {}; r.moved = C.moveUser(h, 'olduser', 'userN', ctx); const u = refusing('readdirSync', path.sep + 'projects', 'EIO'); try { r.after = C.leftAfterMove(h, 'olduser', 'userN', ctx); } finally { u(); } }
      { const { h } = chWorld(tag + '-src'); const ctx = { owners: C.ownersOf(h, 'olduser') }; const u = refusing('lstatSync', path.sep + '-home-olduser-a', 'EIO'); try { r.src = C.leftAfterMove(h, 'olduser', 'userN', ctx); } finally { u(); } }
      { const { h, P } = chWorld(tag + '-merge'); fs.mkdirSync(path.join(P, '-home-userN-a')); fs.writeFileSync(path.join(P, '-home-userN-a', 's1.jsonl'), 'NEW\n');
        const u = refusing('statSync', path.sep + '-home-userN-a' + path.sep + 's1.jsonl', 'EIO'); try { C.moveUser(h, 'olduser', 'userN', {}); } finally { u(); }
        r.newKept = fs.readFileSync(path.join(P, '-home-userN-a', 's1.jsonl'), 'utf8') === 'NEW\n'; r.oldKept = fs.existsSync(path.join(P, '-home-olduser-a', 's1.jsonl')); }
      return r;
    };
    const CR = chScenes(CH, 'xiii-real');
    ok(CR.refused.length === 0 && CR.gone.join() === 'olduser', 'B-574d follow 3 (xiii) the hook\'s own look at the old home: a refused stat (EACCES) names NO old user (not gone); «not there» names it', { refused: CR.refused, gone: CR.gone });
    ok(CR.listed.length === 0 && CR.listSaid.length === 1 && gateOf(CR.listSaid[0].includes('~/.claude/projects could not be listed (EIO)')) && CR.noneSaid.length === 0, 'B-574d follow 3 (xiii) the projects listing refused (EIO): said, its old users wait; not there: nothing said', { said: CR.listSaid, none: CR.noneSaid });
    ok(CR.cand.failed === 1 && CR.cand.unread === 1, 'B-574d follow 3 (xiii) a candidate folder\'s lstat refused while its verdicts are taken: a FAILED move (no marker, tried again) — never «no candidate», never «whole»', CR.cand);
    ok(CR.moved === 1 && CR.after.failed === 1 && CR.after.judged === 1 && CR.after.unread === 1, 'B-574d follow 3 (xiii) the listing refused AFTER the move ran: not whole (tried again) and THIS start\'s verdict kept (judged 1: its rewrite runs now) — never «nothing left, judged none» (a «kept» for good)', { moved: CR.moved, after: CR.after });
    ok(CR.src.failed === 1 && CR.src.unread === 1, 'B-574d follow 3 (xiii) an old folder\'s own lstat refused in the count of what is left: not known moved — failed (tried again)', CR.src);
    ok(gateOf(CR.newKept) && verdictOf(CR.oldKept), 'B-574d follow 3 (xiii) a merge whose look at a name in the new folder is refused (EIO): the old transcript is NOT renamed over the new folder\'s own (merge, never overwrite) — it stays where it is', { newKept: CR.newKept, oldKept: CR.oldKept });
    const CHM = M574.load('src/harnesses/claude-home.js', anchored(anchored(anchored(anchored(anchored(anchored(CHT,
      'const homeGoneOnDisk = (old) => absentOnDisk(`/home/${old}`);\n', 'const homeGoneOnDisk = (old) => !fs.existsSync(`/home/${old}`);\n', 'the hook\'s old home by its stat'),   // stale-pins: kept — follow 2's lines in the RED copy on purpose
      "catch (e) { if (say && !(e && e.code === 'ENOENT')) say(`[migrate] home rename: ~/.claude/projects could not be listed", "catch (e) { if (false && !(e && e.code === 'ENOENT')) say(`[migrate] home rename: ~/.claude/projects could not be listed", 'the projects listing said'),
      "catch (e) { if (!(e && e.code === 'ENOENT')) { out.set(d, 'error'); whyOf(out).set(d, { name: d, code: (e && e.code) || 'error' }); } continue; }", 'catch { continue; }', 'a candidate\'s refused lstat'),
      "catch (e) { if (!(e && e.code === 'ENOENT')) cannot('~/.claude/projects', (e && e.code) || 'error'); return { failed, sameName, undecided, judged, unread, refused }; }", 'catch { return { failed, sameName, undecided, judged: 0 }; }', 'the listing after the move'),   // stale-pins: kept — follow 2's line in the RED copy
      "catch (e) { if (!(e && e.code === 'ENOENT')) cannot(d, (e && e.code) || 'error'); continue; }   // R6: gone = moved", 'catch { continue; }   // R6: gone = moved', 'an old folder\'s refused lstat'),
      'if (absentOnDisk(path.join(dst, f))) fs.renameSync', 'if (!fs.existsSync(path.join(dst, f))) fs.renameSync', 'a name in the new folder by its stat'), 'ch-r6-old');   // stale-pins: kept — follow 2's line in the RED copy
    const CM = chScenes(CHM, 'xiii-red');
    ok(CM.refused.join() === 'olduser' && CM.listSaid.length === 0 && CM.cand.failed === 0 && CM.after.failed === 0 && CM.after.judged === 0 && CM.src.failed === 0 && !CM.newKept,
      'B-574d follow 3 RED (anchored copy: follow 2\'s hook — every refusal «absent»): the refused old home is gone, the refused listing silent, the refused looks «whole, judged none», and the merge REPLACES the new folder\'s transcript — every (xiii) leg goes red', { refused: CM.refused, said: CM.listSaid, cand: CM.cand, after: CM.after, src: CM.src, newKept: CM.newKept });
    // (xiv)–(xvi) follow 3's own read: (xiv) a move not whole because a LOOK was refused never «gives up» — its verdict is not taken, so it
    // is never marked and the data half never writes «kept» (the claude hook end to end: a candidate folder's lstat refused at every start);
    // (xv) the HOME marker is read ONCE a start (a second read refused was «judged none»); (xvi) a projects folder not there while an
    // OWED rewrite waits: nothing to move, the owed store cured (the hook's listing threw and ended the whole start)
    const HOURN = 3600e3;
    const xScene = async (Mod, CHmod, tag, starts) => {
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), d = path.join(root, 'data'), meta = path.join(d, 'session-meta'), hm = path.join(home, '.vibespace', NAME);
      fs.mkdirSync(meta, { recursive: true }); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0); fs.writeFileSync(path.join(d, 'layouts.json'), LAY0); fs.writeFileSync(path.join(meta, 'cw-1.json'), META0);
      const P = path.join(home, '.claude', 'projects'); fs.mkdirSync(path.join(P, '-home-olduser-a'), { recursive: true }); fs.writeFileSync(path.join(P, '-home-olduser-a', 's1.jsonl'), JSON.stringify({ cwd: '/home/olduser/a' }) + '\n');
      const out = []; let t = 1795000000000;
      for (const st of starts) {
        t += HOURN;
        if (st.pre) st.pre({ d, home, P, hm });
        const warned = [], undo = st.refuse ? refusing(...st.refuse) : null;
        let r = null;
        try { r = Mod.migrateHomeRename({ dataDir: d, metaDir: meta, home, hooks: [CHmod], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, homeGone: () => true, throwaway: () => false, now: () => t }); await r.written; }
        finally { if (undo) undo(); }
        out.push({ out: r, warned, layouts: fs.readFileSync(path.join(d, 'layouts.json'), 'utf8'), mark: markOf(d), home: fs.existsSync(hm) ? fs.readFileSync(hm, 'utf8') : null, moved: fs.existsSync(path.join(P, '-home-userN-a')) });
      }
      return out;
    };
    const LREF = { refuse: ['lstatSync', path.sep + '-home-olduser-a', 'EIO'] };
    const X = await xScene(HR, CH, 'xiv-real', [LREF, LREF, LREF, LREF, {}]);
    ok(gateOf(X.slice(0, 4).every((x) => x.home === null && x.mark === null && x.layouts === LAY0 && !x.moved && x.warned.some((l) => l.includes('look(s) for the move of /home/olduser could not be made — -home-olduser-a (EIO: tried again at the next start) — no marker, nothing judged from them; tried again at every start'))))
      && gateOf(X[4].moved) && !!X[4].home && JSON.parse(X[4].home).judgedOld === 1 && gateOf(X[4].layouts.includes('/home/userN/proj')) && gateOf(doneOf(X[4].mark)) && !X[4].mark.kept,
      'B-574d follow 3 (xiv) a candidate folder\'s look refused at FOUR starts (past the three tries): never «gave up» — no HOME marker, no data marker (never «kept»), nothing rewritten, said each start; the start that can look judges it old, moves it, marks the move (judged 1), cures the stores, marks done', { marks: X.map((x) => [x.home, x.mark]), said: X.map((x) => x.warned.length) });
    const GIVE = '        const gaveUp = !whole && !lookRefused && tries >= MOVE_TRIES;\n';
    const COUNTED = '          counted = !lookRefused && (!n0 || now() - at0 >= TRY_GAP_MS);   // follow 3: a REFUSED look is owed, never a try spent\n';
    const XMT = anchored(anchored(HRT, COUNTED, "          counted = !n0 || now() - at0 >= TRY_GAP_MS;   // MUTANT: follow 3's first form — a refused look spends a try\n", 'a refused look spends no try'),   // stale-pins: kept — follow 3's first form in the RED copy
      GIVE, "        const gaveUp = !whole && tries >= MOVE_TRIES;   // MUTANT: …and gives up\n", 'a refused look never gives up');   // stale-pins: kept — follow 3's first form in the RED copy
    const XM = await xScene(M574.load('src/server/home-rename.js', XMT, 'gives-up-on-refusal'), CH, 'xiv-red', [LREF, LREF, LREF, LREF, {}]);
    ok(gateOf(XM.slice(2).some((x) => !!x.mark && x.mark.kept === true)) && XM[4].layouts === LAY0, 'B-574d follow 3 RED (anchored copy: a refused look counts a try and gives up): the third start marks the move with «judged none» and the data half writes «kept» — the stores keep /home/olduser for good, the healed start does nothing — (xiv) goes red', { marks: XM.map((x) => x.mark) });
    const CHT2 = fs.readFileSync(path.join(REPO_ROOT, 'src/harnesses/claude-home.js'), 'utf8');
    const XC = await xScene(HR, M574.load('src/harnesses/claude-home.js', anchored(CHT2, "    if (who === 'error') { const w = owners.why && owners.why.get(d); cannot(w ? w.name : d, w ? w.code : 'error'); continue; }\n", "    if (who === 'error') { failed++; continue; }   // MUTANT: a verdict not taken counted as a failed move only\n", 'a verdict not taken is a refused look'), 'ch-error-counted'), 'xiv-red2', [LREF, LREF, LREF, LREF, {}]);
    ok(gateOf(XC.slice(2).some((x) => !!x.mark && x.mark.kept === true)) && XC[4].layouts === LAY0, 'B-574d follow 3 RED (anchored copy: the hook counts a verdict not taken as a failed move only): the move gives up, «kept» for good — (xiv) goes red on the hook\'s side too', { marks: XC.map((x) => x.mark) });
    // (xv) the HOME marker read once a start: its SECOND read refused (a network HOME's EIO) is never asked — cured on the first read's verdict
    const secondRead = () => { const real = fs.readFileSync; let n = 0; fs.readFileSync = function (p, ...a) { if (String(p).endsWith(HMR) && ++n === 2) throw Object.assign(new Error('EIO: a placed refusal of the second read'), { code: 'EIO' }); return real.call(this, p, ...a); }; return () => { fs.readFileSync = real; }; };
    const oneRead = async (Mod, tag) => {   // the refusal placed around the start alone: the leg's own reads after it are the real ones
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), d = path.join(root, 'data'), meta = path.join(d, 'session-meta'), hm = path.join(home, '.vibespace', NAME);
      fs.mkdirSync(meta, { recursive: true }); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0); fs.writeFileSync(path.join(d, 'layouts.json'), LAY0); fs.writeFileSync(path.join(meta, 'cw-1.json'), META0); fs.writeFileSync(hm, HM1);
      const hk = { staleUsers: () => [], moveUser: () => 0, leftAfterMove: () => ({ failed: 0, judged: 0 }) }, warned = [], undo = secondRead();
      try { const r = Mod.migrateHomeRename({ dataDir: d, metaDir: meta, home, hooks: [hk], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, homeGone: () => true, throwaway: () => false }); await r.written; } finally { undo(); }
      return { warned, layouts: fs.readFileSync(path.join(d, 'layouts.json'), 'utf8'), mark: markOf(d) };
    };
    const O1 = await oneRead(HR, 'xv-real');
    ok(gateOf(O1.layouts.includes('/home/userN/proj')) && gateOf(doneOf(O1.mark)) && !O1.mark.kept && O1.warned.length === 0, 'B-574d follow 3 (xv) the HOME marker read ONCE a start: a second read that would be refused is never made — cured on its verdict, marked done (never «kept»)', { mark: O1.mark, warned: O1.warned });
    const ONCE = '        const judgedOld = Math.max(!homeDone ? judgedAll : hmState.judged, prior ? prior.judgedOld : 0);\n';
    const OM = await oneRead(M574.load('src/server/home-rename.js', anchored(HRT, ONCE, "        const judgedOld = Math.max(!homeDone ? judgedAll : homeMarkerState(hm).judged, prior ? prior.judgedOld : 0);   // MUTANT: follow 3's first form — read again\n", 'the HOME marker read once'), 'home-read-twice'), 'xv-red');
    ok(!!OM.mark && OM.mark.kept === true && OM.layouts === LAY0, 'B-574d follow 3 RED (anchored copy: the data half reads the HOME marker a second time): the refused second read is «judged none» — «kept» for good — (xv) goes red', { mark: OM.mark });
    // (xvi) an OWED rewrite (its HOME marker never landed), ~/.claude/projects not there: the hook moves nothing, the start goes on — the
    // owed store cured on the carried verdict, the HOME marker written with it
    const OWEDM = JSON.stringify({ at: 1, owed: ['layouts.json'], judgedOld: 1 });
    const owedPre = ({ d, P }) => { fs.rmSync(path.dirname(P), { recursive: true, force: true }); fs.writeFileSync(path.join(d, NAME), OWEDM); };
    const [V1] = await xScene(HR, CH, 'xvi-real', [{ pre: owedPre }]);
    ok(gateOf(V1.layouts.includes('/home/userN/proj')) && gateOf(doneOf(V1.mark)) && !V1.mark.kept && !!V1.home && JSON.parse(V1.home).judgedOld === 1, 'B-574d follow 3 (xvi) an owed rewrite whose projects folder is not there: nothing to move, the start goes on — layouts.json cured on the carried verdict, marked done, the HOME marker written with that verdict (judged 1)', { mark: V1.mark, home: V1.home, warned: V1.warned });
    const MLIST = "  let names = []; try { names = fs.readdirSync(projectsDir); } catch { return 0; }\n  for (const d of names) {\n    if (owners.get(d) !== 'old') continue;";
    const [VM1] = await xScene(HR, M574.load('src/harnesses/claude-home.js', anchored(CHT2, MLIST, "  for (const d of fs.readdirSync(projectsDir)) {   // MUTANT: the release's unguarded listing\n    if (owners.get(d) !== 'old') continue;", 'the move\'s listing'), 'ch-move-throws'), 'xvi-red', [{ pre: owedPre }]);   // stale-pins: kept — the release's listing in the RED copy on purpose
    ok(VM1.layouts === LAY0 && !doneOf(VM1.mark) && verdictOf(VM1.warned.some((l) => l.includes('home-rename check failed'))), 'B-574d follow 3 RED (anchored copy: the hook\'s unguarded listing): the start throws and ends — the owed store is never cured, at any start — (xvi) goes red', { mark: VM1.mark, warned: VM1.warned });
    // (xvii)–(xxii) follow 3's second read: (xvii) the tries record CARRIES the verdict a start took to the start that marks the move, and
    // NAMES its old user (a listing refused after the move ran: the next start finds nothing to name it by — the HOME marker then never
    // written, a second install over this HOME never rewriting); (xviii) a HOME marker that could not be written leaves the verdict in
    // the tries; (xix) a held HOME marker never holds an owed rewrite that carries its own verdict; (xx) a dangling transcript is «not
    // there»; (xxi) a tries record that cannot be read is HELD, said by name, never written over; (xxii) each guard of «a refused look
    // never gives up» red alone
    const fScene = async (Mod, tag, legs, { pre = null } = {}) => {
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), hm = path.join(home, '.vibespace', NAME), tf = hm + '.tries';
      const mk = (d) => { const meta = path.join(d, 'session-meta'); fs.mkdirSync(meta, { recursive: true }); fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0); fs.writeFileSync(path.join(d, 'layouts.json'), LAY0); fs.writeFileSync(path.join(meta, 'cw-1.json'), META0); return d; };
      const d1 = mk(path.join(root, 'data')), d2 = mk(path.join(root, 'data-second')); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      if (pre) pre({ d: d1, home, hm, tf });
      let k = 0, t = 1795000000000; const out = [];
      const hk = { staleUsers: () => (legs[k - 1].named ? ['olduser'] : []), moveUser: () => legs[k - 1].moved || 0, leftAfterMove: () => legs[k - 1].left };
      for (const leg of legs) {
        k++; t += HOURN;
        const d = leg.second ? d2 : d1, warned = [];
        const r = Mod.migrateHomeRename({ dataDir: d, metaDir: path.join(d, 'session-meta'), home, hooks: [hk], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, homeGone: () => true, throwaway: () => false, now: () => t });
        await r.written;
        const text = (f) => { try { return fs.statSync(f).isDirectory() ? 'DIR' : fs.readFileSync(f, 'utf8'); } catch { return null; } };
        out.push({ warned, home: text(hm), tries: text(tf), mark: markOf(d), layouts: fs.readFileSync(path.join(d, 'layouts.json'), 'utf8') });
      }
      return out;
    };
    const REF1 = { failed: 1, unread: 1, judged: 1, refused: [{ name: '~/.claude/projects', code: 'EIO' }] };
    const CARRYL = [{ named: true, moved: 1, left: REF1 }, { named: false, left: { failed: 0, judged: 0 } }, { named: false, second: true, left: { failed: 0, judged: 0 } }];
    const C3 = await fScene(HR, 'xvii-real', CARRYL);
    ok(C3[0].home === null && !!C3[0].tries && JSON.parse(C3[0].tries).judgedOld === 1 && gateOf(doneOf(C3[0].mark)) && gateOf(C3[0].layouts.includes('/home/userN/proj')) && gateOf(C3[0].warned.some((l) => l.includes('~/.claude/projects (EIO: tried again at the next start)')))
      && !!C3[1].home && JSON.parse(C3[1].home).judgedOld === 1 && C3[1].tries === null
      && gateOf(C3[2].layouts.includes('/home/userN/proj')) && gateOf(doneOf(C3[2].mark)) && !C3[2].mark.kept,
      'B-574d follow 3 (xvii) the listing refused AFTER the move ran (judged 1): no HOME marker, the verdict in the tries record (said by name); the next start — nothing left to name the old user but the tries — marks the move WITH that verdict and removes the tries; a second install over this HOME then rewrites its stores (never «kept»)', { marks: C3.map((x) => [x.home, x.tries, x.mark]) });
    const NAMEBY = 'n.endsWith(triesTail) ? n.slice(head.length, n.length - triesTail.length) : null';
    const C3a = await fScene(M574.load('src/server/home-rename.js', anchored(HRT, NAMEBY, 'null /* MUTANT: the tries name nobody */', 'the tries name their old user'), 'tries-name-nobody'), 'xvii-red1', CARRYL);
    ok(C3a[1].home === null && C3a[2].layouts === LAY0, 'B-574d follow 3 RED (anchored copy: the tries name nobody): the move is never marked and the second install never rewrites — (xvii) goes red', { marks: C3a.map((x) => [x.home, x.mark]) });
    const CARRYV = '        judgedAll = Math.max(judged, prevJudged);\n';
    const C3b = await fScene(M574.load('src/server/home-rename.js', anchored(HRT, CARRYV, '        judgedAll = judged;   // MUTANT: the verdict not carried by the tries\n', 'the tries carry the verdict'), 'tries-verdict-dropped'), 'xvii-red2', CARRYL);
    ok(!!C3b[1].home && JSON.parse(C3b[1].home).judgedOld === 0 && gateOf(C3b[2].mark) && C3b[2].mark.kept === true, 'B-574d follow 3 RED (anchored copy: the verdict not carried): the start that marks writes «judged none» and the second install writes «kept» — (xvii) goes red', { marks: C3b.map((x) => [x.home, x.mark]) });
    // (xviii) the HOME marker's write refused (its sync, EIO): the tries record keeps this start's verdict for the next start
    ok(!!k1.tries && JSON.parse(k1.tries).judgedOld === 1, 'B-574d follow 3 (xviii) a HOME marker that could not be written leaves THIS start\'s verdict in the tries record (judged 1), for the next start to mark with', { tries: k1.tries });
    const FALLB = '              return replaceSyncedAsync(`${tf}.tmp`, tf, triesRecord(), log)   // the verdict kept for the next start (a full disk may refuse it too: said)\n'
      + "                .catch((e2) => log.warn(`[migrate] home rename: the tries could not be written either (${e2.message}) — this start's verdict is NOT kept: the next start judges the move again`));\n";
    const k1R = await hrScene(M574.load('src/server/home-rename.js', anchored(HRT, FALLB, '              return null;   // MUTANT: the verdict dropped with the marker\n', 'the verdict kept in the tries'), 'verdict-dropped-with-marker'), 'xviii-red', HMT, 'EIO');
    ok(k1R.tries === null, 'B-574d follow 3 RED (anchored copy: nothing kept when the HOME marker cannot be written): no record of the verdict — (xviii) goes red', { tries: k1R.tries });
    // (xix) a TORN HOME marker and an OWED data marker with its own verdict (judged 1): the owed store is retried on it — cured, done
    const OWN1 = JSON.stringify({ at: 1, owed: ['layouts.json'], judgedOld: 1 });
    const [Y1] = await kScene(HR, 'xix-real', [{ home: TORNH, dm: OWN1 }]);
    ok(gateOf(Y1.layouts.includes('/home/userN/proj')) && gateOf(doneOf(Y1.mark)) && !Y1.mark.kept && Y1.home === TORNH && gateOf(Y1.warned.some((l) => l.includes('— not taken as judged; the owed rewrite runs on its own verdict'))) && !Y1.warned.some((l) => l.includes('write {"judgedOld":')),   // follow 5: no hands on the own-verdict road
      'B-574d follow 3 (xix) a held HOME marker beside an OWED rewrite that carries its own verdict: the owed store retried on it — cured, marked done (never «kept»), the HOME marker never written over, said', { mark: Y1.mark, warned: Y1.warned });
    const [YR1] = await kScene(M574.load('src/server/home-rename.js', anchored(HRT, HELD, "      const unread = dmUnread || !!hmState.unreadable;   // MUTANT: follow 3's first form — a held HOME marker holds an owed rewrite too\n", 'an owed verdict runs past a held HOME marker'), 'owed-held-too'), 'xix-red', [{ home: TORNH, dm: OWN1 }]);
    ok(YR1.layouts === LAY0 && !doneOf(YR1.mark), 'B-574d follow 3 RED (anchored copy: a held HOME marker holds the owed rewrite too): layouts.json never retried, for good — (xix) goes red', { mark: YR1.mark });
    // (xx) a transcript NOT THERE (a dangling link) is no evidence: the folder is judged by its other transcripts
    const { h: hx, P: Px } = chWorld('xx-real'); fs.symlinkSync(path.join(Px, 'gone-target.jsonl'), path.join(Px, '-home-olduser-a', 'z.jsonl'));
    ok(CH.ownersOf(hx, 'olduser').get('-home-olduser-a') === 'old', 'B-574d follow 3 (xx) a dangling transcript link (ENOENT) is «not there» — the folder judged old by its other transcript, never «a look refused»', { v: CH.ownersOf(hx, 'olduser').get('-home-olduser-a') });
    const CHM2 = M574.load('src/harnesses/claude-home.js', anchored(CHT2, "    if (e && e.code === 'ENOENT') return null;\n", '', 'a transcript not there is no evidence'), 'dangling-refused');
    ok(CHM2.ownersOf(hx, 'olduser').get('-home-olduser-a') === 'error', 'B-574d follow 3 RED (anchored copy: a dangling transcript read as a refused look): the folder is never judged — (xx) goes red', { v: CHM2.ownersOf(hx, 'olduser').get('-home-olduser-a') });
    // (xxi) a FOLDER in the tries record's name (EISDIR): HELD — never written over, the move never gives up, said by name with what a
    // person can do (follow 3's first form read it as «no tries» and wrote over it at every start)
    const RENF = { named: true, moved: 0, left: { failed: 1, judged: 1 } };
    const Z = await fScene(HR, 'xxi-real', [RENF, RENF, RENF, RENF], { pre: ({ tf }) => fs.mkdirSync(tf) });
    ok(verdictOf(Z.every((x) => x.home === null && x.tries === 'DIR' && x.warned.some((l) => l.includes(NAME + '.tries (EISDIR: a folder has its name: move the folder)')) && !x.warned.some((l) => l.includes('the tries could not be written')))),
      'B-574d follow 3 (xxi) a folder in the tries record\'s name: HELD at every start — never written over, never «gave up», said by name with what a person can do', { said: Z.map((x) => x.warned) });
    const HELDT = "if (e && e.code && e.code !== 'ENOENT') triesHeld = e.code; }";
    const ZR = await fScene(M574.load('src/server/home-rename.js', anchored(HRT, HELDT, 'void e; /* MUTANT: an unreadable tries record read as none */ }', 'a tries record that cannot be read is held'), 'tries-read-none'), 'xxi-red', [RENF, RENF], { pre: ({ tf }) => fs.mkdirSync(tf) });
    ok(verdictOf(ZR.some((x) => x.warned.some((l) => l.includes('the tries could not be written')))), 'B-574d follow 3 RED (anchored copy: an unreadable tries record read as «no tries»): every start tries to write over it — (xxi) goes red', { said: ZR.map((x) => x.warned) });
    // (xxii) each guard of «a refused look never gives up», red ALONE: (a) refused looks spend no try — four refused starts, then a start
    // whose move truly fails counts its FIRST try (never gives up at once); (b) a refused look over a tries record already at its bound
    // never gives up (with «judged none»: «kept» for good)
    const REFJ = { named: true, moved: 0, left: { failed: 1, unread: 1, judged: 1, refused: [{ name: '-home-olduser-a', code: 'EIO' }] } };
    const GA = [REFJ, REFJ, REFJ, REFJ, RENF];
    const G5 = await fScene(HR, 'xxii-a-real', GA);
    ok(G5[4].home === null && verdictOf(G5[4].warned.some((l) => l.includes('could not be moved — no marker; tried again at the next start (1 of 3)'))), 'B-574d follow 3 (xxii a) four refused starts spend no try: the first start whose move truly fails counts try 1 of 3 — not marked', { said: G5[4].warned, tries: G5[4].tries });
    const G5R = await fScene(M574.load('src/server/home-rename.js', anchored(HRT, COUNTED, "          counted = !n0 || now() - at0 >= TRY_GAP_MS;   // MUTANT: a refused look spends a try (the give-up guard kept)\n", 'a refused look spends no try'), 'refused-spends-try'), 'xxii-a-red', GA);   // stale-pins: kept — follow 3's first form in the RED copy
    ok(G5R[4].home !== null, 'B-574d follow 3 RED (anchored copy: refused looks spend tries, the give-up guard alone kept): the first true failure gives up AT ONCE and marks the move — (xxii a) goes red', { home: G5R[4].home });
    const BOUND = ({ tf }) => fs.writeFileSync(tf, JSON.stringify({ tries: 3, at: 0, judgedOld: 0 }));
    const REF0 = { named: true, moved: 0, left: { failed: 1, unread: 1, judged: 0, refused: [{ name: '-home-olduser-a', code: 'EIO' }] } };
    const [GB] = await fScene(HR, 'xxii-b-real', [REF0], { pre: BOUND });
    ok(GB.home === null && GB.mark === null && GB.layouts === LAY0, 'B-574d follow 3 (xxii b) a refused look over a tries record at its bound (3): never «gave up» — no HOME marker, no «kept»', { home: GB.home, mark: GB.mark });
    const [GBR] = await fScene(M574.load('src/server/home-rename.js', anchored(HRT, GIVE, "        const gaveUp = !whole && tries >= MOVE_TRIES;   // MUTANT: a refused look gives up (the try guard kept)\n", 'a refused look never gives up'), 'refused-gives-up'), 'xxii-b-red', [REF0], { pre: BOUND });   // stale-pins: kept — follow 3's first form in the RED copy
    ok(!!GBR.mark && GBR.mark.kept === true, 'B-574d follow 3 RED (anchored copy: the give-up guard cut, the try guard kept): the move gives up with «judged none» and the data half writes «kept» — (xxii b) goes red', { mark: GBR.mark });
    // (xxiii)–(xxv) follow 3's third read: a hook that MOVES for real (its folder in place until its one move; a later start judges none)
    // — (xxiii) nothing moves while the tries record is held (a move that ran then lost its verdict); (xxiv) a whole move beside a data
    // marker that cannot be read keeps its verdict and its old user in the tries while the HOME marker waits; (xxv) a TORN tries record
    // is held (never «no tries»: its verdict may be in it)
    const sScene = async (Mod, tag, starts, { pre = null } = {}) => {
      const root = path.join(base, tag), home = path.join(root, 'home', 'userN'), hm = path.join(home, '.vibespace', NAME), tf = hm + '.tries';
      const mk = (d) => { const meta = path.join(d, 'session-meta'); fs.mkdirSync(meta, { recursive: true }); fs.writeFileSync(path.join(d, 'mounts.json'), MOUNTS0); fs.writeFileSync(path.join(d, 'layouts.json'), LAY0); fs.writeFileSync(path.join(meta, 'cw-1.json'), META0); return d; };
      const d1 = mk(path.join(root, 'data')), d2 = mk(path.join(root, 'data-second')); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
      if (pre) pre({ d: d1, home, hm, tf });
      let inPlace = true, movedNow = false, calls = 0, t = 1795000000000; const out = [];
      const hk = { staleUsers: () => (inPlace ? ['olduser'] : []), moveUser: () => { calls++; movedNow = inPlace; inPlace = false; return movedNow ? 1 : 0; }, leftAfterMove: () => ({ failed: 0, judged: movedNow ? 1 : 0 }) };
      for (const st of starts) {
        movedNow = false; t += HOURN;
        if (st.before) st.before({ d: d1, home, hm, tf });
        const d = st.second ? d2 : d1, warned = [];
        const r = Mod.migrateHomeRename({ dataDir: d, metaDir: path.join(d, 'session-meta'), home, hooks: [hk], log: { log() { }, warn: (...a) => warned.push(a.map(String).join(' ')) }, homeGone: () => true, throwaway: () => false, now: () => t });
        await r.written;
        const text = (f) => { try { return fs.statSync(f).isDirectory() ? 'DIR' : fs.readFileSync(f, 'utf8'); } catch { return null; } };
        out.push({ calls, warned, home: text(hm), tries: text(tf), mark: markOf(d), layouts: fs.readFileSync(path.join(d, 'layouts.json'), 'utf8') });
      }
      return out;
    };
    const TDIR = ({ tf }) => fs.mkdirSync(tf), TGONE = ({ tf }) => fs.rmSync(tf, { recursive: true, force: true });
    const HSTARTS = [{}, { before: TGONE }, { second: true }];
    const A = await sScene(HR, 'xxiii-real', HSTARTS, { pre: TDIR });
    ok(A[0].calls === 0 && A[0].home === null && A[0].tries === 'DIR' && !!A[1].home && JSON.parse(A[1].home).judgedOld === 1 && gateOf(A[2].layouts.includes('/home/userN/proj')) && gateOf(doneOf(A[2].mark)) && !A[2].mark.kept,
      'B-574d follow 3 (xxiii) a folder in the tries record\'s name: NOTHING MOVES while it is held (no hook asked); the folder moved aside, the next start moves and marks with its real verdict (judged 1); a second install rewrites (never «kept»)', { calls: A.map((x) => x.calls), home: A[1].home });
    const MOVEG = '        if (!triesHeld) for (const hr of hrs) {\n';
    const AR = await sScene(M574.load('src/server/home-rename.js', anchored(HRT, MOVEG, '        for (const hr of hrs) {   // MUTANT: the move runs while the tries record is held\n', 'no move while the tries are held'), 'moves-while-held'), 'xxiii-red', HSTARTS, { pre: TDIR });
    ok(AR[0].calls === 1 && AR[1].home === null && AR[2].layouts === LAY0, 'B-574d follow 3 RED (anchored copy: the move runs while the tries record is held): its verdict is kept nowhere — no later start names the old user, the second install never rewrites — (xxiii) goes red', { home: AR.map((x) => x.home), second: AR[2].layouts });
    const DMDIR = ({ d }) => fs.mkdirSync(path.join(d, NAME)), DMGONE = ({ d }) => fs.rmSync(path.join(d, NAME), { recursive: true, force: true });
    const B4 = await sScene(HR, 'xxiv-real', [{}, { before: DMGONE }], { pre: DMDIR });
    ok(B4[0].calls === 1 && B4[0].home === null && !!B4[0].tries && JSON.parse(B4[0].tries).judgedOld === 1 && B4[0].layouts === LAY0 && !!B4[1].home && JSON.parse(B4[1].home).judgedOld === 1 && gateOf(B4[1].layouts.includes('/home/userN/proj')) && verdictOf(doneOf(B4[1].mark)),
      'B-574d follow 3 (xxiv) a WHOLE move beside a data marker that cannot be read (a folder in its name): the HOME marker waits and the tries keep its verdict (judged 1) and its old user; the marker made readable, the next start — the folders moved, no hook naming the old user — marks with that verdict and cures the stores', { tries: B4[0].tries, home: B4[1].home, mark: B4[1].mark });
    const WAITT = "            if (!prev || judgedAll > prevJudged || counted) writes.push(fs.promises.mkdir(path.dirname(hm), { recursive: true, mode: 0o700 }).then(() => replaceSyncedAsync(`${tf}.tmp`, tf, triesRecord(), log))   // only when it changed\n"
      + "              .catch((e) => log.warn(`[migrate] home rename: the tries could not be written (${e.message}) — this start's verdict is NOT kept: the next start judges the move again`)));\n";
    const B4R = await sScene(M574.load('src/server/home-rename.js', anchored(HRT, WAITT, '            void 0;   // MUTANT: nothing kept while the HOME marker waits\n', 'the tries kept while the HOME marker waits'), 'waits-keeps-nothing'), 'xxiv-red', [{}, { before: DMGONE }], { pre: DMDIR });
    ok(B4R[1].home === null && B4R[1].layouts === LAY0, 'B-574d follow 3 RED (anchored copy: nothing kept while the HOME marker waits): no later start names the old user — the stores keep /home/olduser for good — (xxiv) goes red', { home: B4R[1].home });
    const TORNT = '{"judgedOld":1,"tries":1,"at":0';   // the verdict first, as the product writes it
    const TTL = [{ named: false, left: { failed: 0, judged: 0 } }, { named: false, second: true, left: { failed: 0, judged: 0 } }];
    const TT = await fScene(HR, 'xxv-real', TTL, { pre: ({ tf }) => fs.writeFileSync(tf, TORNT) });
    ok(TT[0].home === null && TT[0].mark === null && TT[0].tries === TORNT && gateOf(TT[0].warned.some((l) => l.includes(NAME + '.tries (unparsable: its bytes do not parse: restore it from a backup — never move it aside'))) && TT[1].mark === null && TT[1].layouts === LAY0,
      'B-574d follow 3 (xxv) a TORN tries record (its verdict may be in it): HELD — nothing moves, no HOME marker with «judged none», no «kept» in either install, never written over, said with the one safe hand', { first: [TT[0].home, TT[0].mark, TT[0].warned], second: TT[1].mark });
    const TTR = await fScene(M574.load('src/server/home-rename.js', anchored(HRT, "if (triesText.startsWith('{\"j')) triesHeld = 'unparsable'; else ", 'if (false) triesHeld = \'unparsable\'; else ', 'a torn tries record is held'), 'torn-tries-none'), 'xxv-red', TTL, { pre: ({ tf }) => fs.writeFileSync(tf, TORNT) });
    ok(!!TTR[0].mark && TTR[0].mark.kept === true, 'B-574d follow 3 RED (anchored copy: a torn tries record read as «no tries»): the move is marked with «judged none» and «kept» is written — (xxv) goes red', { mark: TTR[0].mark });
    // (xxvi)–(xxvii) its fourth read: (xxvi) a TORN tries record that never carried a verdict (the release's {tries, at}, a zero-length
    // tear) is only a lost count — read as none, said, the move goes on (holding it would have had no way out); (xxvii) the verdict's last
    // copy failing is SAID — the HOME marker refused and the tries after it, and the tries while the HOME marker waits
    const LEGACYT = '{"tries":1,"at"';
    const LG = await fScene(HR, 'xxvi-real', [{ named: true, moved: 1, left: { failed: 0, judged: 1 } }], { pre: ({ tf }) => fs.writeFileSync(tf, LEGACYT) });
    ok(!!LG[0].home && JSON.parse(LG[0].home).judgedOld === 1 && LG[0].tries === null && verdictOf(LG[0].warned.some((l) => l.includes('does not parse and carries no verdict (a count only) — read as none'))),
      'B-574d follow 3 (xxvi) a torn tries record of the release (a count only): read as none and said — the move goes on and is marked with its verdict (judged 1), the record gone', { home: LG[0].home, warned: LG[0].warned });
    const TORNRULE = "if (triesText.startsWith('{\"j')) triesHeld = 'unparsable'; else ";
    const LGR = await fScene(M574.load('src/server/home-rename.js', anchored(HRT, TORNRULE, "if (true) triesHeld = 'unparsable'; else ", 'only a record that carried a verdict is held torn'), 'torn-count-held'), 'xxvi-red', [{ named: true, moved: 1, left: { failed: 0, judged: 1 } }], { pre: ({ tf }) => fs.writeFileSync(tf, LEGACYT) });
    ok(LGR[0].home === null, 'B-574d follow 3 RED (anchored copy: every torn tries record held): the release\'s count holds the move for ever (no backup exists to restore) — (xxvi) goes red', { home: LGR[0].home });
    const vsTmpRefused = async (fn) => { const P = fs.promises, o0 = P.open; P.open = async function (p, ...a) { const s = String(p); if (s.includes(path.sep + '.vibespace' + path.sep) && s.endsWith('.tmp')) throw Object.assign(new Error('EIO: a placed refusal of the open'), { code: 'EIO' }); return o0.call(this, p, ...a); }; try { return await fn(); } finally { P.open = o0; } };
    const SA = await vsTmpRefused(() => fScene(HR, 'xxvii-a', [{ named: true, moved: 1, left: { failed: 0, judged: 1 } }]));
    const SB = await vsTmpRefused(() => sScene(HR, 'xxvii-b', [{}], { pre: DMDIR }));
    ok(gateOf(SA[0].warned.some((l) => l.includes('the tries could not be written either (EIO'))) && verdictOf(SB[0].warned.some((l) => l.includes('the tries could not be written (EIO: a placed refusal of the open) — this start\'s verdict is NOT kept'))),
      'B-574d follow 3 (xxvii) the verdict\'s last copy failing is SAID: the HOME marker refused and the tries after it («either»), and the tries while the HOME marker waits («NOT kept»)', { a: SA[0].warned, b: SB[0].warned });
    const SILA = "                .catch((e2) => log.warn(`[migrate] home rename: the tries could not be written either (${e2.message}) — this start's verdict is NOT kept: the next start judges the move again`));\n";
    const SILB = "              .catch((e) => log.warn(`[migrate] home rename: the tries could not be written (${e.message}) — this start's verdict is NOT kept: the next start judges the move again`)));\n";
    const SAR = await vsTmpRefused(() => fScene(M574.load('src/server/home-rename.js', anchored(HRT, SILA, '                .catch(() => { });   // MUTANT: the last copy\'s failure silent\n', 'the fallback\'s failure said'), 'fallback-silent'), 'xxvii-a-red', [{ named: true, moved: 1, left: { failed: 0, judged: 1 } }]));
    const SBR = await vsTmpRefused(() => sScene(M574.load('src/server/home-rename.js', anchored(HRT, SILB, '              .catch(() => { }));   // MUTANT: the waiting tries\' failure silent\n', 'the waiting tries\' failure said'), 'waiting-silent'), 'xxvii-b-red', [{}], { pre: DMDIR }));
    ok(!SAR[0].warned.some((l) => l.includes('could not be written either')) && !SBR[0].warned.some((l) => l.includes('— this start\'s verdict is NOT kept')), 'B-574d follow 3 RED (anchored copies: each failure silent): nothing says the verdict was lost — (xxvii) goes red', { a: SAR[0].warned, b: SBR[0].warned });
    // (xxviii)–(xxxiii) B-574d follow 4 (主开发 r5221, the round's shoulds): each by a placed plant with a WITNESS that the product read it
    // (r5135 law 1: a plant never read is a NAMED SKIP, not judged), each with its anchored RED
    const skipF4 = (name, why) => console.log(`  SKIP ${name}: ${why} — its plant was never read (主开发 r5135 law 1): not judged`);
    const refusingN = (fn, tail, code) => {   // refusing() with its witness: how many calls met the plant
      const real = fs[fn], realEx = fs.existsSync; let hits = 0;
      fs[fn] = function (p, ...a) { if (String(p).endsWith(tail)) { hits++; throw Object.assign(new Error(`${code}: a placed refusal`), { code }); } return real.call(this, p, ...a); };
      if (fn === 'statSync') fs.existsSync = function (p) { if (String(p).endsWith(tail)) { hits++; return false; } return realEx.call(this, p); };
      return { undo: () => { fs[fn] = real; fs.existsSync = realEx; }, hits: () => hits };
    };
    // (xxviii) the claude hook's whole-folder move: a refused look at the DESTINATION folder is no free name (the round's one HOME-side look
    // still by an exists call) — nothing is renamed onto it
    const destScene = (C, tag) => { const { h, P } = chWorld(tag); const p = refusingN('statSync', path.sep + '-home-userN-a', 'EACCES'); let moved = null; try { moved = C.moveUser(h, 'olduser', 'userN', {}); } finally { p.undo(); }
      return { hits: p.hits(), moved, oldKept: fs.existsSync(path.join(P, '-home-olduser-a', 's1.jsonl')), destMade: fs.existsSync(path.join(P, '-home-userN-a')) }; };
    const DS = destScene(CH, 'xxviii-real');
    if (!DS.hits) skipF4('follow 4 (xxviii)', 'the destination folder was never looked at');
    else ok(gateOf(DS.oldKept) && !DS.destMade, 'B-574d follow 4 (xxviii) the claude hook\'s whole-folder move: a refused look (EACCES) at the destination is NO free name — nothing is renamed onto it, the old folder stays (tried again)', DS);
    { const DSx = destScene(M574.load('src/harnesses/claude-home.js', anchored(CHT, '      if (absentOnDisk(dst)) { fs.renameSync(src, dst); moved++; }', '      if (!fs.existsSync(dst)) { fs.renameSync(src, dst); moved++; }   /* RED: follow 3\'s exists call */', 'the destination by its stat'), 'f4-dest-exists'), 'xxviii-red');   // stale-pins: kept — follow 3's line in the RED copy
      if (!DSx.hits) skipF4('follow 4 (xxviii) RED', 'the copy never looked at the destination');
      else ok(!DSx.oldKept && verdictOf(DSx.destMade), 'RED (anchored copy: follow 3\'s exists call): the refused look reads as free and the whole folder is renamed onto it — (xxviii) goes red', DSx); }
    // (xxix) the verdicts' own listing (ownersOf) refused while the count of what is left lists fine: not whole, never «judged none»
    const ownScene = (C, tag) => { const { h } = chWorld(tag); const p = refusingN('readdirSync', path.sep + 'projects', 'EIO'); let owners = null; try { owners = C.ownersOf(h, 'olduser'); } finally { p.undo(); }
      return { hits: p.hits(), left: C.leftAfterMove(h, 'olduser', 'userN', { owners }) }; };
    const OS = ownScene(CH, 'xxix-real');
    if (!OS.hits) skipF4('follow 4 (xxix)', 'the verdicts\' listing was never asked');
    else ok(OS.left.failed === 1 && OS.left.unread === 1, 'B-574d follow 4 (xxix) the verdicts\' listing refused (EIO) while the count lists fine: a FAILED move (tried again) — never a whole move judged none (whose data half would write «kept»)', OS);
    { const GUARD = "  if (owners.unlisted) { cannot('~/.claude/projects', owners.unlisted); return { failed, sameName, undecided, judged, unread, refused }; }";
      const OSx = ownScene(M574.load('src/harnesses/claude-home.js', anchored(CHT, GUARD, '  /* RED: the refused listing of the verdicts never read */', 'the verdicts\' refused listing'), 'f4-unlisted'), 'xxix-red');
      if (!OSx.hits) skipF4('follow 4 (xxix) RED', 'the copy never asked the verdicts\' listing');
      else ok(OSx.left.failed === 0 && OSx.left.judged === 0, 'RED (anchored copy: the refused listing of the verdicts never read): the move reads WHOLE, judged 0 — (xxix) goes red', OSx); }
    // (xxx) a FOLDER in the HOME marker's name: held, with the words of that case; (xxxi) bytes that are no marker record (null; a count
    // that is no number): held; (xxxii) a torn HOME marker's words give the hands a person can use, and the hand works at the next start.
    // Each judged on the product's own reads of the marker in that step (kScene's `reads` — never the leg's read after it)
    const HDIR = { homeDir: true }, HNULL = 'null', HQUOTED = '{"judgedOld":"1"}', HNEG = '{"judgedOld":-1}', HAND = '{"judgedOld":1}', HAND0 = '{"judgedOld":0}';
    const [FD] = await kScene(HR, 'xxx-real', [HDIR]);
    if (!FD.reads) skipF4('follow 4 (xxx)', 'the HOME marker was never read');
    else ok(FD.layouts === LAY0 && FD.mark === null && FD.warned.length === 1 && verdictOf(FD.warned[0].includes('could not be read (EISDIR: something else stands in its name: restore it from a backup — never move it aside')), 'B-574d follow 4 (xxx) a FOLDER in the HOME marker\'s name: HELD (nothing rewritten, no data marker), said with that case\'s words', { mark: FD.mark, warned: FD.warned });
    { const EIS = "code === 'EISDIR' || code === 'ENOTDIR' || code === 'ELOOP' ? `something else stands in its name: ${HOME_KEEP}` : ";
      const [FDx] = await kScene(M574.load('src/server/home-rename.js', anchored(HRT, EIS, '', 'the HOME marker\'s other-thing words'), 'f4-eisdir-words'), 'xxx-red', [HDIR]);
      if (!FDx.reads) skipF4('follow 4 (xxx) RED', 'the copy never read the HOME marker');
      else ok(FDx.warned.length === 1 && !FDx.warned[0].includes('something else stands in its name'), 'RED (anchored copy: no words for something else in its name): the folder is said as a refused read — (xxx) goes red', { warned: FDx.warned }); }
    const [NU] = await kScene(HR, 'xxxi-null', [{ home: HNULL }]), [NQ] = await kScene(HR, 'xxxi-quoted', [{ home: HQUOTED }]), [NN] = await kScene(HR, 'xxxi-neg', [{ home: HNEG }]);   // follow 5 (r5258): a count below 0 is no record either
    if (!NU.reads || !NQ.reads || !NN.reads) skipF4('follow 4 (xxxi)', 'the HOME marker was never read');
    else ok(verdictOf([NU, NQ, NN].every((x) => x.layouts === LAY0 && x.mark === null && x.warned.length === 1 && x.warned[0].includes('could not be read (no-record: its bytes are no marker record'))), 'B-574d follow 4 (xxxi) a HOME marker whose bytes are NO marker record — `null`, a count that is no number ({"judgedOld":"1"}), a count below 0 ({"judgedOld":-1}, follow 5) — HELD like torn bytes: never «judged none» (no «kept»)', { null: NU.warned, quoted: NQ.warned, negative: NN.warned });
    { const NOBJ = "  if (!j || typeof j !== 'object' || Array.isArray(j) || (has('judgedOld') ? !countOk(j.judgedOld) : !countOk(j.moved))) return { exists: true, judged: 0, unreadable: 'no-record' };";
      const MN = M574.load('src/server/home-rename.js', anchored(HRT, NOBJ, '  /* RED: a non-record read as a verdict */', 'a non-record is no verdict'), 'f4-null-marker');
      const [NUx] = await kScene(MN, 'xxxi-red-null', [{ home: HNULL }]), [NQx] = await kScene(MN, 'xxxi-red-quoted', [{ home: HQUOTED }]), [NNx] = await kScene(MN, 'xxxi-red-neg', [{ home: HNEG }]);
      if (!NUx.reads || !NQx.reads || !NNx.reads) skipF4('follow 4 (xxxi) RED', 'the copy never read the HOME marker');
      else { const held = (x) => x.mark === null && x.warned.some((l) => l.includes('no-record')); ok(!held(NUx) && !held(NQx) && !held(NNx), 'RED (anchored copy: a non-record read as a verdict): neither is HELD any more (one throws out of the start, the other is read as a count) — (xxxi) goes red', { null: [NUx.mark, NUx.warned], quoted: [NQx.mark, NQx.warned], negative: [NNx.mark, NNx.warned] }); } }
    const [T1, T2] = await kScene(HR, 'xxxii-real', [{ home: TORNH }, { home: HAND }]);
    const T1HM = path.join(base, 'xxxii-real', 'home', 'userN', '.vibespace', NAME), T1DM = path.join(base, 'xxxii-real', 'data', NAME), T1PJ = path.join(base, 'xxxii-real', 'home', 'userN', '.claude', 'projects');   // the files the words must name, as kScene builds them
    if (!T1.reads) skipF4('follow 4 (xxxii)', 'the HOME marker was never read');
    else ok(T1.mark === null && T1.warned.length === 1 && gateOf(T1.warned[0].includes('ask the transcripts (a SIGN, not the hub\'s own judgement')) && gateOf(T1.warned[0].includes('an error of the grep is no answer')) && gateOf(T1.warned[0].includes('The marker speaks for EVERY data folder over this HOME')) && gateOf(T1.warned[0].includes(`grep -lF -e '"cwd":"/home/olduser/' -e '"cwd":"/home/olduser"' ${T1PJ}/*/*.jsonl prints a file`)) && gateOf(T1.warned[0].includes('write {"judgedOld":1} into ' + T1HM)) && gateOf(T1.warned[0].includes('<store>.pre-home-migrate')) && gateOf(T1.warned[0].includes('if it prints nothing, write {"judgedOld":0} into it'))
      && gateOf(T1.warned[0].includes('A wrong 0 is undone by writing 1 into ' + T1HM + ' and removing ' + T1DM)) && gateOf(T1.warned[0].includes('a wrong 1 only with the hub STOPPED')) && gateOf(T1.warned[0].includes('written since that start')) && gateOf(T1.warned[0].includes('remove ' + T1DM + ', write {"judgedOld":0} into ' + T1HM + ', then start it'))
      && T2.reads > 0 && gateOf(T2.layouts.includes('/home/userN/proj')) && gateOf(doneOf(T2.mark)) && !T2.mark.kept,
      'B-574d follow 4/5 (xxxii) a TORN HOME marker (an older release\'s plain write) is held with the hands a person can use, by the transcripts\' recorded cwd (the evidence the move judged by) — {"judgedOld":1} into the marker (its path named) when a conversation of the old home is there, the backups named; {"judgedOld":0} when none is; the way back from each wrong one — and the first cures this data folder at the next start (done, never «kept»)', { first: T1.warned, second: T2.mark });
    { const TORNW = "const homeHint = (code, who = null) => { const torn = who ? homeTorn(who.old, who.hm, who.dm, who.projects) : HOME_KEEP;";
      const [T1x] = await kScene(M574.load('src/server/home-rename.js', anchored(HRT, TORNW, "const homeHint = (code, who = null) => { const torn = HOME_KEEP;   /* RED: follow 3's words */", 'the torn marker\'s hand'), 'f4-torn-words'), 'xxxii-red', [{ home: TORNH }]);
      if (!T1x.reads) skipF4('follow 4 (xxxii) RED', 'the copy never read the HOME marker');
      else ok(T1x.warned.length === 1 && !T1x.warned[0].includes('write {"judgedOld":'), 'RED (anchored copy: follow 3\'s words — a backup nobody has): no hand — (xxxii) goes red', { warned: T1x.warned }); }
    // (xxxiv) follow 5 (r5258): the SECOND hand driven to the next start — {"judgedOld":0} written into a torn marker: the data half is
    // marked «kept», data/'s stores byte-identical, no backup written; RED (anchored copy: a count of 0 read as no record): held for good
    const [Z1, Z2] = await kScene(HR, 'xxxiv-real', [{ home: TORNH }, { home: HAND0 }]);
    if (!Z1.reads || !Z2.reads) skipF4('follow 5 (xxxiv)', 'the HOME marker was never read');
    else ok(Z1.mark === null && Z2.layouts === LAY0 && !!Z2.mark && !!Z2.mark.kept && Z2.backups === 0 && Z2.warned.length === 0, 'B-574d follow 5 (xxxiv) the SECOND hand ({"judgedOld":0} into the torn marker) at the next start: the data half marked «kept» — layouts.json byte-identical, no backup written, nothing said', { first: Z1.mark, second: Z2.mark, backups: Z2.backups, warned: Z2.warned });
    { const ZERO = "countOk = (n) => Number.isInteger(n) && n >= 0;";
      const [, Z2x] = await kScene(M574.load('src/server/home-rename.js', anchored(HRT, ZERO, "countOk = (n) => Number.isInteger(n) && n > 0;   /* RED: a count of 0 read as no record */", 'a count of 0 is a verdict'), 'f5-zero-none'), 'xxxiv-red', [{ home: TORNH }, { home: HAND0 }]);
      if (!Z2x.reads) skipF4('follow 5 (xxxiv) RED', 'the copy never read the HOME marker');
      else ok(Z2x.mark === null, 'RED (anchored copy: a count of 0 read as no record): the second hand holds the data half for good — (xxxiv) goes red', { mark: Z2x.mark }); }
    // (xxxiii) the HOME marker's final rename REFUSED: the temp does not stay behind
    const renameRefused = async (fn) => { const P = fs.promises, r0 = P.rename; let hits = 0; P.rename = async function (a, b) { if (String(a).endsWith(HMT)) { hits++; throw Object.assign(new Error('EIO: a placed refusal of the rename'), { code: 'EIO' }); } return r0.call(this, a, b); }; try { return { r: await fn(), hits }; } finally { P.rename = r0; } };
    const RR = await renameRefused(() => hrScene(HR, 'xxxiii-real', 'no-such-tail', null)), RRh = hmOf(RR.r);
    if (!RR.hits) skipF4('follow 4 (xxxiii)', 'the HOME marker\'s rename was never asked');
    else ok(RRh.mark === null && !RRh.tmpLeft, 'B-574d follow 4 (xxxiii) the HOME marker\'s final rename refused (EIO): no marker and NO temp left behind', { home: RRh });
    { const REN = '  try { await fs.promises.rename(tmp, final); } catch (e) { await fs.promises.unlink(tmp).catch(() => { }); throw e; }';
      const RRx = await renameRefused(() => hrScene(M574.load('src/server/home-rename.js', anchored(HRT, REN, '  await fs.promises.rename(tmp, final);   /* RED: follow 3\'s plain rename */', 'the temp removed at a failed rename'), 'f4-rename-tmp'), 'xxxiii-red', 'no-such-tail', null)), RRxh = hmOf(RRx.r);
      if (!RRx.hits) skipF4('follow 4 (xxxiii) RED', 'the copy never asked the HOME marker\'s rename');
      else ok(verdictOf(RRxh.tmpLeft), 'RED (anchored copy: follow 3\'s plain rename): the temp stays behind — (xxxiii) goes red', { home: RRxh }); }
    }
  } catch (e) { ok(false, `B-574d: the synced replace's legs could not run on this tree (${(e && e.stack) || e})`); }
  finally { fs.rmSync(base, { recursive: true, force: true }); }
}
// ── THE MACHINE RENAME's U1 (主开发 r11346): 2026-12-folder-set-keys — the stored folder sets keyed by the machine's ID, never its name ──
// The archived folders held a remote folder as «<host id>::<name>: <path>» (the list's label). The one-shot move makes it «<host id>::<path>»:
// (a) with no hub (the file road), (b) a held list not recorded, (c) THE HUB's road through the REAL user state writer, recorded once the
// write LANDED, and a page loaded before the update — its whole key and its un-archive op — lands in the new form; each with its RED.
{
  const ID = '2026-12-folder-set-keys';
  const runOnly = (mm, r) => runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { } });
  // (the rename U2's rows commit, r11586: the fast tier's 10 s — a STEPPED run is awaited at its own end (the runner's onLate), never a
  // fixed sleep; its row, `started`, is returned as runOnly returns it)
  const stepEnd = async (mm, r, what) => {
    let ended = null; const rows = runMigrations({ ledgerPath: path.join(r, 'data', 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === ID), log: () => { }, warn: () => { }, onLate: (rec) => { ended = rec || {}; } });
    const row = rows.find((x) => x.id === ID);
    if (row && row.status === 'started') await untilFact(() => ended !== null, what);
    return row;
  };
  const mkRoot = (tag) => { const r = path.join(tmp, 'fsk-' + tag); fs.mkdirSync(path.join(r, 'data'), { recursive: true }); return r; };
  const OLD = ['host-ab12::Mac: /work/x', 'host-ab12::/already', '/local/p', 'host-dial-pi::Pi box: ~/code', '/a::b: /c'];
  const NEW = ['host-ab12::/work/x', 'host-ab12::/already', '/local/p', 'host-dial-pi::~/code', '/a::b: /c'];
  const usOf = (r) => path.join(r, 'data', 'user-state.json');
  const writeUs = (r, folders) => fs.writeFileSync(usOf(r), JSON.stringify({ stateVersion: 2, starredSessions: ['claude:s1'], archivedSessions: [], archivedFolders: folders, customNames: { 'claude:s1': 'kept' } }));
  const readUs = (r) => JSON.parse(fs.readFileSync(usOf(r), 'utf8'));
  const ledgerOf = (r) => { try { return JSON.parse(fs.readFileSync(path.join(r, 'data', 'migrations.json'), 'utf8')); } catch { return {}; } };
  try {
    // (a) THE FILE ROAD
    const r1 = mkRoot('file'); writeUs(r1, OLD);
    const mm1 = create({ rootDir: r1, homeDir: scratchHomeDir, serverNotice: () => { } });
    ok(verdictOf(mm1.MIGRATIONS.some((x) => x.id === ID)), 'U1: 2026-12-folder-set-keys is registered as a ledger-keyed one-shot');
    const res1 = runOnly(mm1, r1).find((x) => x.id === ID), u1 = readUs(r1);
    ok(res1?.status === 'ran' && JSON.stringify(u1.archivedFolders) === JSON.stringify(NEW) && u1.customNames['claude:s1'] === 'kept' && u1.starredSessions[0] === 'claude:s1',
      'U1 (the file road): every «<id>::<name>: <path>» becomes «<id>::<path>»; a local path, a key already new and a local path holding :: stay; nothing else of the state moves', { res1, folders: u1.archivedFolders });
    writeUs(r1, ['host-zz::Late: /y']);
    ok(runOnly(mm1, r1).find((x) => x.id === ID)?.status === 'already' && readUs(r1).archivedFolders[0] === 'host-zz::Late: /y', 'U1: recorded ONCE by the ledger — a later start runs nothing');
    const MIGSRC = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8');
    const CUT = "        if (moved) replaceSynced(f + '.tmp', f, JSON.stringify({ ...st, archivedFolders: [...new Set(keys.map((k) => UO.folderSetKey(k)))], ...(st[UO.FACTS_KEY] !== undefined ? { [UO.FACTS_KEY]: UO.rekeyFolderFacts(st[UO.FACTS_KEY], pairs) } : {}) }));\n";
    ok(MIGSRC.split(CUT).length === 2, 'CONTROL scope: the file road\'s one write is present once');
    const MUM = mutantCopies('migrations-folder-keys-file', REPO_ROOT);
    const rR = mkRoot('file-red'); writeUs(rR, OLD);
    runOnly(MUM.load('src/server/migrations.js', anchored(MIGSRC, CUT, '', 'the file road writes nothing'), 'fsk-nowrite').create({ rootDir: rR, homeDir: scratchHomeDir, serverNotice: () => { } }), rR);
    ok(JSON.stringify(readUs(rR).archivedFolders) === JSON.stringify(OLD), 'RED (a copy whose file road writes nothing): the old keys stay — the leg above goes red');
    // (b) A HELD LIST: failed by name, nothing rewritten, NOT recorded — the next start that reads it moves it
    const r2 = mkRoot('held'); const TORN = '{"archivedFolders": ["host-ab12::Mac: /w"'; fs.writeFileSync(usOf(r2), TORN);
    const res2 = runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID);
    ok(res2?.status === 'failed' && !(ledgerOf(r2).applied || {})[ID] && fs.readFileSync(usOf(r2), 'utf8') === TORN, 'U1: an unreadable user-state.json fails by name, rewrites nothing and is not recorded', { res2 });
    writeUs(r2, OLD);
    ok(runOnly(create({ rootDir: r2, homeDir: scratchHomeDir, serverNotice: () => { } }), r2).find((x) => x.id === ID)?.status === 'ran' && JSON.stringify(readUs(r2).archivedFolders) === JSON.stringify(NEW), 'U1: …and the next start that reads it moves it');
    // (c) THE HUB's ROAD — the REAL writer (a fresh copy of src/routes/persistence.js, no edit), and a page from before the update
    const express = require('express');
    const PSRC = fs.readFileSync(path.join(REPO_ROOT, 'src/routes/persistence.js'), 'utf8');
    const MUP = mutantCopies('migrations-folder-keys-hub', REPO_ROOT);
    const hub = async (P, tag) => {
      const r = mkRoot('hub-' + tag); writeUs(r, OLD);
      P.setup({ dataDir: path.join(r, 'data'), wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null });
      const res = runOnly(create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { }, userState: { rekeyFolderSets: () => P.router.rekeyFolderSets() } }), r).find((x) => x.id === ID);
      const led = await waitLedger(path.join(r, 'data'), ID);
      const moved = readUs(r).archivedFolders.slice();
      const app = express(); app.use(express.json()); app.use(P.router);
      const srv = await new Promise((res2) => { const x = app.listen(0, '127.0.0.1', () => res2(x)); });
      const base = `http://127.0.0.1:${srv.address().port}/api/user-state`;
      // a page loaded BEFORE the update: its whole key (the PATCH door), then its un-archive op (the ops door), both in the old form
      await fetch(base, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ archivedFolders: [...moved, 'host-ab12::Mac: /later'] }) });
      const afterWhole = readUs(r).archivedFolders.slice();
      await fetch(base + '/batches', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ batches: [{ batch: 'oldpage:1', age: 0, ops: [{ key: 'archivedFolders', item: 'host-ab12::Mac: /work/x', value: false }] }] }) });
      const afterOp = readUs(r).archivedFolders.slice();
      await new Promise((res2) => srv.close(res2));
      return { res, led, moved, afterWhole, afterOp };
    };
    const v = await hub(MUP.load('src/routes/persistence.js', PSRC, 'fsk-real', { same: true }), 'real');   // a deliberate UNPATCHED copy: a fresh module of the real writer
    ok(v.res?.status === 'started' && !!v.led.applied && JSON.stringify(v.moved) === JSON.stringify(NEW),
      'U1 (the hub\'s road): moved THROUGH the user state\'s one writer and recorded only once its write landed (a stepped run)', { res: v.res, led: v.led, moved: v.moved });
    ok(verdictOf(v.afterWhole.includes('host-ab12::/later')) && !v.afterWhole.includes('host-ab12::Mac: /later') && JSON.stringify(v.afterWhole.slice(0, NEW.length)) === JSON.stringify(NEW),
      'U1: a page from before the update writing the OLD form (its whole key) lands in the new one — nothing it writes is lost', { afterWhole: v.afterWhole });
    ok(!v.afterOp.includes('host-ab12::/work/x'), 'U1: …and its un-archive op in the old form meets the stored new key (the folder is un-archived)', { afterOp: v.afterOp });
    const NORM = "      archivedFolders: Array.isArray(source.archivedFolders) ? [...new Set(source.archivedFolders.filter((x) => typeof x === 'string' && x).map((k) => UO.folderSetKey(k, hostNameOf)))] : [],\n";
    ok(PSRC.split(NORM).length === 2, 'CONTROL scope: the normaliser\'s turn of an old key is present once');
    const vr = await hub(MUP.load('src/routes/persistence.js', anchored(PSRC, NORM, "      archivedFolders: Array.isArray(source.archivedFolders) ? source.archivedFolders.filter((x) => typeof x === 'string' && x) : [],\n", 'the normaliser keeps an old key'), 'fsk-nonorm'), 'red');   // stale-pins: kept — the RED copy restores the normaliser of the base (no turn)
    ok(verdictOf(vr.afterWhole.includes('host-ab12::Mac: /later')), 'RED (a copy of the normaliser without the turn): the old page\'s key is stored in the old form — the leg above goes red', { afterWhole: vr.afterWhole });
    // ── THE FOLLOW (主开发 r11489) ──
    // F1: a Windows machine's stored keys (a drive letter, a UNC head) are moved by the ONE migration too, and each moved item keeps its fact (F5)
    const rW = mkRoot('win'); const slotF = (item) => 'f\t' + item.length + ':' + item;
    fs.writeFileSync(usOf(rW), JSON.stringify({ stateVersion: 2, archivedFolders: ['host-w::Win: C:\\Users\\x', 'host-w::Win: \\\\srv\\share', 'host-w::C:\\kept'], stateFacts: { [slotF('host-w::Win: C:\\Users\\x')]: { at: 7 } } }));
    runOnly(create({ rootDir: rW, homeDir: scratchHomeDir, serverNotice: () => { } }), rW);
    const uW = readUs(rW);
    ok(JSON.stringify(uW.archivedFolders) === JSON.stringify(['host-w::C:\\Users\\x', 'host-w::\\\\srv\\share', 'host-w::C:\\kept']) && !!(uW.stateFacts || {})[slotF('host-w::C:\\Users\\x')] && !(uW.stateFacts || {})[slotF('host-w::Win: C:\\Users\\x')],
      'F1/F5 (the file road): a Windows machine\'s drive-letter and UNC keys lose the machine\'s name, and each moved item keeps its fact', uW);
    // F2: THE READ turns the list — the ledger already stamped, old items seeded: a new page's un-archive stays un-archived, a whole write never brings it back
    const read2 = async (P, tag) => {
      const r = mkRoot('read-' + tag); writeUs(r, ['host-ab12::Mac: /w', '/local/p']);
      fs.writeFileSync(path.join(r, 'data', 'migrations.json'), JSON.stringify({ applied: { [ID]: 1 } }));   // the ledger stamped (a hub downgraded and updated again)
      P.setup({ dataDir: path.join(r, 'data'), wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null });
      const app = express(); app.use(express.json()); app.use(P.router);
      const srv = await new Promise((res2) => { const x = app.listen(0, '127.0.0.1', () => res2(x)); });
      const base = `http://127.0.0.1:${srv.address().port}/api/user-state`;
      const shown = ((await (await fetch(base)).json()).archivedFolders || []).slice();
      await fetch(base + '/batches', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ batches: [{ batch: 'newpage:1', age: 0, ops: [{ key: 'archivedFolders', item: 'host-ab12::/w', value: false }] }] }) });
      await fetch(base, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ starredSessions: ['claude:s9'] }) });
      // and an ARCHIVE op in the OLD form (F6) lands as the new key
      await fetch(base + '/batches', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ batches: [{ batch: 'oldpage:1', age: 0, ops: [{ key: 'archivedFolders', item: 'host-ab12::Mac: /arch', value: true }] }] }) });
      const after = readUs(r).archivedFolders.slice();
      await new Promise((res2) => srv.close(res2));
      return { shown, after };
    };
    const g2 = await read2(MUP.load('src/routes/persistence.js', PSRC, 'f2-real', { same: true }), 'real');
    ok(JSON.stringify(g2.shown) === JSON.stringify(['host-ab12::/w', '/local/p']) && !g2.after.includes('host-ab12::/w') && !g2.after.some((k) => k.includes('Mac: ')),
      'F2: with the ledger stamped and old items stored, the READ turns them — a new page sees one form, its un-archive stays un-archived and a whole write never brings it back', g2);
    ok(g2.after.includes('host-ab12::/arch'), 'F6: an ARCHIVE op in the old form lands as the new key', g2.after);
    const g2r = await read2(MUP.load('src/routes/persistence.js', anchored(PSRC, NORM, "      archivedFolders: Array.isArray(source.archivedFolders) ? source.archivedFolders.filter((x) => typeof x === 'string' && x) : [],\n", 'the read keeps an old key'), 'f2-red'), 'red');   // stale-pins: kept — the RED copy restores the normaliser of the base (no turn)
    ok(verdictOf(g2r.shown.includes('host-ab12::Mac: /w')), 'RED (a copy whose read keeps the old form): the page meets the old item and its un-archive misses it — the leg above goes red', g2r);
    // F6: THE HUB's ROAD over a HELD store: rejected by name, NOTHING recorded
    const rH = mkRoot('hub-held'); fs.writeFileSync(usOf(rH), '{"archivedFolders": ["host-ab12::Mac: /w"');
    const PH = MUP.load('src/routes/persistence.js', PSRC, 'f6-held', { same: true });
    PH.setup({ dataDir: path.join(rH, 'data'), wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null });
    const rhRes = await stepEnd(create({ rootDir: rH, homeDir: scratchHomeDir, serverNotice: () => { }, userState: { rekeyFolderSets: () => PH.router.rekeyFolderSets() } }), rH, 'the move\'s stepped run over a held store');
    ok(!(ledgerOf(rH).applied || {})[ID] && rhRes && rhRes.status !== 'ran', 'F6: the hub\'s road over a HELD user state is rejected by name — nothing recorded (the next start runs it again)', { rhRes, led: ledgerOf(rH) });
    // F6: a LANDING REFUSED — the run rejects, nothing recorded; a copy that resolves before the landing is RED
    const AFTER = "    userStateHold.after((ok) => (ok ? resolve({ keys: keys.length, moved }) : reject(";
    ok(PSRC.split(AFTER).length === 2, 'CONTROL scope: the move waits for its landing once');
    const landing = async (P, tag) => {
      const r = mkRoot('land-' + tag); writeUs(r, ['host-ab12::Mac: /w']);   // an old key on disk: the start's READ turns it and hands its own rewrite to the writer
      P.setup({ dataDir: path.join(r, 'data'), wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null });
      await stepEnd(create({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { }, userState: { rekeyFolderSets: () => P.router.rekeyFolderSets() } }), r, 'the move\'s stepped run (landing ' + tag + ')');
      return !!(ledgerOf(r).applied || {})[ID];
    };
    const refused = await landing(MUP.load('src/routes/persistence.js', anchored(PSRC, AFTER, "    ((cb) => cb(false))((ok) => (ok ? resolve({ keys: keys.length, moved }) : reject(", 'the landing refused'), 'f6-refused'), 'refused');
    ok(refused === false, 'F6: a landing REFUSED rejects the run — nothing recorded');
    const early = await landing(MUP.load('src/routes/persistence.js', anchored(PSRC, AFTER, "    resolve({ keys: keys.length, moved }); ((cb) => cb(false))((ok) => (ok ? resolve({ keys: keys.length, moved }) : reject(", 'resolved before the landing'), 'f6-early'), 'early');
    ok(early === true, 'RED (a copy that resolves before the landing): the run is recorded over a write that never landed — the leg above goes red');
    // ── ITS FOLLOW of unit two (主开发 r11541) ──
    // G9: THE MOVE IS RECORDED ONLY ONCE ITS REWRITE LANDED — a data folder that refuses the read's own rewrite (placed: the rewrite throws, in a copy)
    const REWRITE = "      try { userStateHold.write(_userStateCache, userStateText(_userStateCache)); }\n";
    ok(PSRC.split(REWRITE).length === 2, 'CONTROL scope: the read\'s own rewrite is present once');
    const THROWS = "      try { throw Object.assign(new Error('a data folder that refuses the write (placed)'), { code: 'EACCES' }); }\n";
    const GUARD = "    if (_userStateRewriteFailed) return reject(";
    ok(PSRC.split(GUARD).length === 2, 'CONTROL scope: the guard of a rewrite that threw is present once');
    const g9 = await landing(MUP.load('src/routes/persistence.js', anchored(PSRC, REWRITE, THROWS, 'the rewrite refused'), 'g9-refused'), 'g9-refused');
    ok(g9 === false, 'G9: a data folder that REFUSES the read\'s own rewrite leaves the move NOT recorded (the read turns the keys every time; the next start writes and records it)');
    const g9r = await landing(MUP.load('src/routes/persistence.js', anchored(anchored(PSRC, REWRITE, THROWS, 'the rewrite refused'), GUARD, '    if (false) return reject(', 'no guard'), 'g9-noguard'), 'g9-noguard');
    ok(g9r === true, 'RED (a copy without the guard): the ledger is stamped over a rewrite that never landed — the leg above goes red');
    // G8: a machine whose NAME the rule cannot take off (a slash — a record from before every door refused one): the start's read runs
    // before the machines list exists (server.js builds it later), so (1) the list is turned once more when the list is known, (2) an old
    // page's item is turned by the same name reader, (3) a key turned only at a later write keeps its fact
    const tF = (Date.now() - 60000).toString(36) + ':pgold:3', slotS = (item) => 'f\t' + item.length + ':' + item;
    const g8 = async (P, tag, mode) => {
      const r = mkRoot('g8-' + tag);
      fs.writeFileSync(usOf(r), JSON.stringify({ stateVersion: 2, starredSessions: [], archivedSessions: [], archivedFolders: ['host-s::dev/box: /x', 'host-s::dev/box: /y'], customNames: {}, stateFacts: { [slotS('host-s::dev/box: /x')]: tF } }));
      fs.writeFileSync(path.join(r, 'data', 'migrations.json'), JSON.stringify({ applied: { [ID]: 1 } }));
      let known = false; const hostsStub = { nameOf: (id) => (known && id === 'host-s' ? 'dev/box' : null) };
      P.setup({ dataDir: path.join(r, 'data'), wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => hostsStub });
      const app = express(); app.use(express.json()); app.use(P.router);
      const srv = await new Promise((res2) => { const x = app.listen(0, '127.0.0.1', () => res2(x)); });
      const base = `http://127.0.0.1:${srv.address().port}/api/user-state`;
      const atStart = ((await (await fetch(base)).json()).archivedFolders || []).slice();
      known = true;   // the machines list is built
      let turned = 0;
      if (mode === 'turn') turned = typeof P.router.turnFolderSetsByNames === 'function' ? P.router.turnFolderSetsByNames() : 0;
      else await fetch(base, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ starredSessions: ['claude:s9'] }) });   // a later write (answered after its landing)
      const shown = ((await (await fetch(base)).json()).archivedFolders || []).slice(), file = readUs(r);
      await fetch(base + '/batches', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ batches: [{ batch: 'oldpage:1', age: 0, ops: [{ key: 'archivedFolders', item: 'host-s::dev/box: /y', value: false }] }] }) });
      const afterOp = readUs(r).archivedFolders.slice();
      await new Promise((res2) => srv.close(res2));
      return { atStart, turned, shown, folders: file.archivedFolders, facts: file.stateFacts || {}, afterOp };
    };
    const g81 = await g8(MUP.load('src/routes/persistence.js', PSRC, 'g8-real', { same: true }), 'real', 'turn');
    ok(g81.atStart.includes('host-s::dev/box: /x') && g81.turned === 2 && JSON.stringify(g81.shown) === JSON.stringify(['host-s::/x', 'host-s::/y']) && JSON.stringify(g81.folders) === JSON.stringify(g81.shown) && g81.facts[slotS('host-s::/x')] === tF && !g81.facts[slotS('host-s::dev/box: /x')],
      'G8 (1): the start\'s read (no machines list yet) keeps a key whose name the rule cannot strip; once the list is KNOWN it is turned ONCE MORE by the exact name — in memory and on disk, the item KEEPING its fact', g81);
    ok(!g81.afterOp.includes('host-s::/y'), 'G8 (2): an OLD page\'s un-archive in the old form is turned by the same name reader — it meets the stored key (the folder is un-archived)', g81.afterOp);
    const TURN = '  router.turnFolderSetsByNames = ({ atStart = true } = {}) => {\n';
    ok(PSRC.split(TURN).length === 2, 'CONTROL scope: the turn once the list is known is present once');
    const g81r = await g8(MUP.load('src/routes/persistence.js', anchored(PSRC, TURN, '  router.turnFolderSetsByNamesGone = ({ atStart = true } = {}) => {\n', 'no turn when the list is known'), 'g8-noturn'), 'noturn', 'turn');
    ok(g81r.shown.includes('host-s::dev/box: /x'), 'RED (a copy without the turn): the key keeps its old form until a write — the leg above goes red', g81r);
    const NAMEOF = '    const r = UO.parseRequest(batches, { nameOf: hostNameOf });';
    ok(PSRC.split(NAMEOF).length === 2, 'CONTROL scope: the ops door hands its name reader once');
    const g82r = await g8(MUP.load('src/routes/persistence.js', anchored(PSRC, NAMEOF, '    const r = UO.parseRequest(batches);', 'the ops door by the rule alone'), 'g8-rule'), 'rule', 'turn');   // stale-pins: kept — the RED copy restores unit one's ops door
    ok(g82r.afterOp.includes('host-s::/y'), 'RED (a copy whose ops door turns by the rule alone): the old page\'s un-archive misses the stored key — the leg above goes red', g82r.afterOp);
    const g83 = await g8(MUP.load('src/routes/persistence.js', PSRC, 'g8-write', { same: true }), 'write', 'write');
    ok(JSON.stringify(g83.folders) === JSON.stringify(['host-s::/x', 'host-s::/y']) && g83.facts[slotS('host-s::/x')] === tF && !g83.facts[slotS('host-s::dev/box: /x')],
      'G8 (3): a key turned only at a LATER write keeps its fact, as the read\'s turned keys do (never an act of «now», never an orphan)', g83);
    const MOVE = '    if (turned.length) UO.moveFolderFacts(draft, turned);';
    ok(PSRC.split(MOVE).length === 2, 'CONTROL scope: the write\'s fact move is present once');
    const g83r = await g8(MUP.load('src/routes/persistence.js', anchored(PSRC, MOVE, '    if (false) UO.moveFolderFacts(draft, turned);', 'no fact move at the write'), 'g8-nomove'), 'nomove', 'write');
    ok(!g83r.facts[slotS('host-s::/x')], 'RED (a copy without the move): the turned key has no fact (its act lost) — the leg above goes red', g83r.facts);
    // ITS SECOND FOLLOW (主开发 r11573 H4): a turn by names that runs LATE (the machines list held at the start, read later) is the STORE
    // WRITER's — nothing synchronous on the loop after the start (RED: a copy that writes it at the call)
    const late = async (P, tag) => {
      const r = mkRoot('h4-' + tag);
      fs.writeFileSync(usOf(r), JSON.stringify({ stateVersion: 2, starredSessions: [], archivedSessions: [], archivedFolders: ['host-s::dev/box: /x'], customNames: {}, stateFacts: { [slotS('host-s::dev/box: /x')]: tF } }));
      fs.writeFileSync(path.join(r, 'data', 'migrations.json'), JSON.stringify({ applied: { [ID]: 1 } }));
      let known = false; const hostsStub = { nameOf: (id) => (known && id === 'host-s' ? 'dev/box' : null) };
      P.setup({ dataDir: path.join(r, 'data'), wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => hostsStub });
      known = true;   // the held machines list reads, long after the start
      const n = P.router.turnFolderSetsByNames({ atStart: false });
      const atCall = readUs(r).archivedFolders.slice();
      await untilFact(() => readUs(r).archivedFolders[0] === 'host-s::/x', 'the late turn\'s landing by the store writer');
      const after = readUs(r);
      return { n, atCall, landed: after.archivedFolders, fact: (after.stateFacts || {})[slotS('host-s::/x')] === tF };
    };
    const h4 = await late(MUP.load('src/routes/persistence.js', PSRC, 'h4-real', { same: true }), 'real');
    ok(h4.n === 1 && JSON.stringify(h4.atCall) === JSON.stringify(['host-s::dev/box: /x']) && JSON.stringify(h4.landed) === JSON.stringify(['host-s::/x']) && h4.fact,
      'H4: a LATE turn by names hands its rewrite to the store writer (the file is untouched when the call returns) and it lands — the item keeping its fact', h4);
    const LATE = '    if (!atStart) {\n';
    ok(PSRC.split(LATE).length === 2, 'CONTROL scope: the late road is present once');
    const h4r = await late(MUP.load('src/routes/persistence.js', anchored(PSRC, LATE, '    if (false) {\n', 'the late turn written at the call'), 'h4-atcall'), 'atcall');
    ok(JSON.stringify(h4r.atCall) === JSON.stringify(['host-s::/x']), 'RED (a copy writing the late turn at the call): the file is rewritten ON THE LOOP inside the call — the leg above goes red', h4r);
  } catch (e) { ok(false, `U1 2026-12-folder-set-keys: the legs could not run (${(e && e.stack) || e})`); }
}
// ── 2026-12-kept-seeds-gone (主开发 r17980): what 2.369.460 kept of long conversations goes once, at a start, off the loop ──
{
  const ID = '2026-12-kept-seeds-gone', S = (c) => c.repeat(64), MIG = fs.readFileSync(path.join(REPO_ROOT, 'src/server/migrations.js'), 'utf8'), MU = mutantCopies('migrations-kept-gone', REPO_ROOT);
  const go = async (tag, fill, { create: make = create, shut = false } = {}) => {
    const r = path.join(tmp, 'kept-gone-' + tag), dir = path.join(r, 'data', 'kept-seeds'), said = [], was = console.log; fs.mkdirSync(path.join(r, 'data'), { recursive: true });
    if (fill) { fs.mkdirSync(dir); for (const [n, size] of Object.entries(fill)) fs.writeFileSync(path.join(dir, n), Buffer.alloc(size)); }
    const real = fs.promises.unlink; if (shut) fs.promises.unlink = async (f) => { if (String(f).endsWith(S('b'))) throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); return real(f); };
    console.log = (...x) => said.push(x.join(' '));
    let p = null, rep = null, threw = null, stood = null;
    try { p = make({ rootDir: r, homeDir: scratchHomeDir, serverNotice: () => { } }).MIGRATIONS.find((m) => m.id === ID).run(); stood = fs.existsSync(dir) ? fs.readdirSync(dir).length : null; rep = await p; } catch (e) { threw = e.message; } finally { console.log = was; fs.promises.unlink = real; }
    return { stood, rep, threw, said: said.filter((l) => l.includes('kept-seeds-gone')), names: fs.existsSync(dir) ? fs.readdirSync(dir).sort() : null };
  };
  const ALL = { [S('a')]: 3 * 1048576, [S('b')]: 1048576, [S('c') + '.tmp-41-w']: 10, 'index.json': 200, 'index.json.tmp-41': 5 };
  const all = await go('all', ALL), none = await go('none', null), other = await go('other', { ...ALL, 'a note.txt': 7 }), shut = await go('shut', ALL, { shut: true });
  const wide = MU.load('src/server/migrations.js', anchored(MIG, 'const ours = names.filter((n) => OURS.test(n)),', 'const ours = names.filter(() => true),', 'every name taken for the store\'s'), 'kept-gone-wide'), otherRed = await go('other-red', { ...ALL, 'a note.txt': 7 }, { create: wide.create });
  ok(verdictOf(all.stood === 5 && all.names === null && all.rep.files === 5 && all.rep.bytes === 4 * 1048576 + 215 && all.said.length === 1 && /5 file\(s\) of data\/kept-seeds let go, 4\.0 MiB$/.test(all.said[0])),
    'the kept seeds of .460 go once: two states, a dead write\'s temp, the index and its temp, then the folder; nothing gone yet when the run answers (off the loop), one line with their size', all);
  ok(verdictOf(none.names === null && none.rep.files === 0 && none.said.length === 0), '…no folder: one look, nothing said, nothing made', none);
  ok(verdictOf(other.names.join() === 'a note.txt' && other.rep.left === 1 && other.said.length === 1 && /1 of another name left there$/.test(other.said[0])) && gateOf(otherRed.names === null), '…a file of another name stays, and the folder with it — RED (every name taken for the store\'s): it goes too', { other, otherRed });
  ok(verdictOf(/could not be let go whole \(EPERM\)/.test(shut.threw || '') && shut.names.join() === S('b')), '…one that would not go: the others go, the run fails by name, so it is not recorded and the next start tries again', shut);
}
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
/** B-a09e: a STEPPED migration's ledger row — polled on the scratch folder's own migrations.json (bounded: 10 s) until the runner
 *  records it at its write's landing → { applied, report } (both undefined when it never did) */
async function waitLedger(dataDir, id) {   // r4456 (主开发's word): on its fact, its expiry a named harness row (was a silent 500 × 20 ms)
  const read = () => { try { return JSON.parse(fs.readFileSync(path.join(dataDir, 'migrations.json'), 'utf-8')); } catch { return {}; } };
  let l = {};
  await untilFact(() => { l = read(); return !!(l.applied && l.applied[id]); }, `the stepped migration's ledger row ${id} (recorded at its write's landing)`);
  return l.applied && l.applied[id] ? { applied: l.applied[id], report: l.reports && l.reports[id] } : { applied: undefined, report: undefined };
}
