#!/usr/bin/env node
// test-store-landed — 主开发 r6051 (lane lg-store-writes, the pace unit's required follow): «EQUAL TO THE DISK» IS A FACT ABOUT BYTES THAT
// LANDED, on every road the writer has. FAST, in-process: a REAL store writer each, its thread a wrapper over the real one (a rename
// slowed, one that dies after its rename, one refused once); each red a change of a PRODUCT line in a copy, its plant witnessed.
//   (1) THE DOOR — the writer's public owed() runs a store's producer: the two producers that keep memory (the For-you list, the usage
//       cursors) declare it and the door never runs them; each in the failing order (changed, its write out, changed again, the door
//       asked, the landing): the disk holds the last change. RED: a door that runs every producer
//   (2) A THREAD THAT DIES AFTER ITS RENAME: the fact is unknown, a change back is written. RED: the requeue keeps the older fact
//   (4) A WRITE THAT FAILS records nothing (RED: it records its key); THE SYNCHRONOUS FLUSH carries its job's key (RED: that line cut);
//       port-forwards over the real writer, an outside call of its producer (RED: the release's producer, a PRODUCT line)
//   (3) port-forwards: a hand-off that throws leaves the gate open (RED: what was asked recorded before the hand-off)
// Run: node scripts/test-store-landed.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const DIRS = [];
let dirN = 0;
process.on('exit', () => { for (const d of DIRS) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* gone */ } } });
const dirOf = (name) => { const d = scratchDir(`stl-${name}-${++dirN}`); DIRS.push(d); return d; };
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const PLANTS = new Map();
globalThis.__swPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const quiet = { log() { }, warn() { }, error() { }, info() { } };

// ── 主开发 r6051: THE REQUIRED FOLLOW's LEGS — a real writer each (its thread a wrapper over the real one: a rename slowed, one dying after
// its rename, one refused once), each red a change of a PRODUCT line
console.log('R r6051: the door, a thread that dies after its rename, a failed write, the synchronous flush\'s key, the port-forwards\' gate');
{
  const SWmod = require(path.join(REPO, 'src/store-writer.js'));
  const SWsrc = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
  const copyW = (pairs, tag) => { let t = SWsrc; for (const [a, b] of pairs) t = anchored(t, a, b, tag); return asModule('src/store-writer.js', t); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (cond, n = 400) => { for (let i = 0; i < n && !cond(); i++) await sleep(10); return cond(); };
  // the writer has NOTHING of `f` owed or out (a fact, its ceiling counted) — a red's scene ends there too, never on a goal it never meets
  const idle = (w, f) => { const r = w.stats().find((x) => x.file === f) || {}; return !r.inflight && !r.dirty; };
  const WRAP = path.join(dirOf('wrap'), 'wrap-worker.cjs');
  fs.writeFileSync(WRAP, `'use strict';
const { parentPort, workerData } = require('worker_threads');
const FS = require('fs');
const W = require(${JSON.stringify(path.join(REPO, 'src/store-writer-worker.js'))});
const S = workerData && workerData.sab ? new Int32Array(workerData.sab) : null;
const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const wrap = Object.create(FS);
wrap.renameSync = (a, b) => {
  const t = String(b);
  if (/(user-todos|_cursors)\.json$/.test(t)) nap(150);   // a write held OUT
  if (/dies\.json$/.test(t) && !FS.existsSync(t + '.once')) { nap(150); FS.renameSync(a, b); FS.writeFileSync(t + '.once', '1'); process.exit(1); }   // renamed, then the thread dies before it answers
  if (/fails\.json$/.test(t) && !FS.existsSync(t + '.once')) { FS.writeFileSync(t + '.once', '1'); throw Object.assign(new Error('EIO: a placed refusal'), { code: 'EIO' }); }
  return FS.renameSync(a, b);
};
W.serve(parentPort, S, wrap);
`);
  const DOOR_LINE = SWsrc.split('\n').find((l) => l.startsWith('    if (s.memory) { if (!s.memorySaid)'));
  // (1) THE DOOR, the For-you list: changed (its write out), changed again, the door asked, the landing — the disk holds both, the wait true
  const todosDoor = async (SWm) => {
    const d = dirOf('door-ut'), F = path.join(d, 'user-todos.json'), w = SWm.create({ log: quiet, workerPath: WRAP });
    const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
    const m = new UserTodoManager({ dataDir: d, onChange() { }, expirySweepMs: 0, writer: w, onWriteError() { } });
    try {
      m.add('claude:s1', { text: 'one', urgency: 'normal', by: 'agent', origin: 'agent' }); void m.persisted();   // an act: the writer's next write (no debounce)
      const out = await until(() => (w.stats().find((x) => x.file === F) || {}).inflight, 300);
      m.add('claude:s2', { text: 'two', urgency: 'normal', by: 'agent', origin: 'agent' });
      const asked = w.owed(F);   // THE DOOR
      void m.persisted();   // the second change an act too: the writer's next write once the first lands
      const wait = m.whenWritten();
      const landed = await Promise.race([wait, sleep(6000).then(() => 'no answer')]);
      let texts = []; try { texts = JSON.parse(fs.readFileSync(F, 'utf8')).items.map((x) => x.text); } catch { }
      return { out: !!out, asked: asked == null ? null : 'bytes', landed, onDisk: texts };
    } finally { try { m.stop(); } catch { } w.stop(); }
  };
  const ut = await todosDoor(SWmod);
  ok(ut.out && ut.asked === null && ut.landed === true && ut.onDisk.includes('one') && ut.onDisk.includes('two'), '(1) THE DOOR, the For-you list (its producer keeps memory): its write out, changed again, owed() asked — not run; the older write landed, the next wrote the change: both items on disk, whenWritten true', ut);
  PLANTS.clear(); const utx = await todosDoor(copyW([[DOOR_LINE, "    globalThis.__swPlant && globalThis.__swPlant('DOOR');"]], 'the door runs every producer'));
  redIf((PLANTS.get('DOOR') || 0) > 0 && utx.out, `the copy's door ran ${PLANTS.get('DOOR') || 0} time(s), the write out: ${utx.out}`, !utx.onDisk.includes('two'), '(1) RED (the door runs a producer that keeps memory): the landing of the older write recorded the newer list — the change is NOT on disk', utx);
  // (1) THE DOOR, the usage cursors
  const cursorsDoor = async (SWm) => {
    const d = dirOf('door-uc'), w = SWm.create({ log: quiet, workerPath: WRAP }), real = SWmod.storeWriter; SWmod.storeWriter = () => w;
    try {
      const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
      fs.mkdirSync(path.join(d, 'usage-history'), { recursive: true });
      const uh = new UsageHistory({ dataDir: d, homeDir: d }), F = uh.cursorsFile;
      uh._cursors = { 'a.jsonl': 1 }; uh._writeCursors(null);
      const out = await until(() => (w.stats().find((x) => x.file === F) || {}).inflight, 300);
      uh._cursors = { 'a.jsonl': 2 }; uh._writeCursors(null);
      const asked = w.owed(F);   // THE DOOR
      await sleep(50); await until(() => idle(w, F), 300); await sleep(30);
      let disk = null; try { disk = JSON.parse(fs.readFileSync(F, 'utf8'))['a.jsonl']; } catch { }
      return { out: !!out, asked: asked == null ? null : 'bytes', disk };
    } finally { SWmod.storeWriter = real; w.stop(); }
  };
  const uc = await cursorsDoor(SWmod);
  ok(uc.out && uc.asked === null && uc.disk === 2, '(1) THE DOOR, the usage cursors (their producer keeps memory): the same order — the door not run, the disk holds the last cursor', uc);
  PLANTS.clear(); const ucx = await cursorsDoor(copyW([[DOOR_LINE, "    globalThis.__swPlant && globalThis.__swPlant('DOOR');"]], 'the door runs every producer'));
  redIf((PLANTS.get('DOOR') || 0) > 0 && ucx.out, `the copy's door ran ${PLANTS.get('DOOR') || 0} time(s), the write out: ${ucx.out}`, ucx.disk === 1, '(1) RED (the door runs the cursors\' producer): the older landing records the newer cursor, the last one is NOT on disk', ucx);
  // (2) A THREAD THAT DIES AFTER ITS RENAME: the fact is unknown — a change back to the older content is written, never skipped
  const REQ = SWsrc.split('\n').find((l) => l.startsWith('      if (s && !f.append && !f.unlink) s.landedKey = null;'));
  const dies = async (SWm) => {
    const d = dirOf('dies'), F = path.join(d, 'dies.json'); fs.writeFileSync(F, '{"v":0}'); const mem = { v: 0 };
    const w = SWm.create({ log: quiet, workerPath: WRAP }); const o = { name: 'dies.write', debounceMs: 0, produce: () => JSON.stringify(mem), keyOf: true };
    try {
      w.landedRead(F, '{"v":0}');
      mem.v = 1; w.dirty(F, o);
      await until(() => (w.stats().find((x) => x.file === F) || {}).inflight, 300);
      mem.v = 0; w.dirty(F, o);   // changed BACK while its write is out
      await until(() => fs.existsSync(F + '.once'), 300); await sleep(150);
      await until(() => { const r = w.stats().find((x) => x.file === F) || {}; return !r.inflight && !r.dirty; }, 400);
      return { died: fs.existsSync(F + '.once'), disk: JSON.parse(fs.readFileSync(F, 'utf8')).v, mem: mem.v };
    } finally { w.stop(); }
  };
  const dg = await dies(SWmod);
  ok(dg.died && dg.disk === 0 && dg.mem === 0, '(2) a writer\'s thread that DIES AFTER ITS RENAME: what is on disk is unknown, the fact cleared — the change back to the older content is written (the disk equals memory)', dg);
  PLANTS.clear(); const dx = await dies(copyW([[REQ, "      if (s && !f.append && !f.unlink) globalThis.__swPlant && globalThis.__swPlant('REQ');"]], 'the requeue keeps the older fact'));
  redIf((PLANTS.get('REQ') || 0) > 0 && dx.died, `the copy's requeue ran ${PLANTS.get('REQ') || 0} time(s), the thread died: ${dx.died}`, dx.disk === 1 && dx.mem === 0, '(2) RED (the requeue keeps the older landed fact): the change back is answered «equal to the disk» — the dead thread\'s bytes stay', dx);
  // (4) A WRITE THAT FAILS RECORDS NOTHING: refused once, retried by itself — the change lands
  const FAIL = SWsrc.split('\n').find((l) => l.startsWith('    if (err) { driveFailed(s, since, err); return; }   // r6005: a write that FAILED records nothing'));
  const fails = async (SWm) => {
    const d = dirOf('fails'), F = path.join(d, 'fails.json'); fs.writeFileSync(F, '{"v":0}'); const mem = { v: 1 };
    const w = SWm.create({ log: quiet, workerPath: WRAP });
    try {
      w.landedRead(F, '{"v":0}'); w.dirty(F, { name: 'fails.write', debounceMs: 0, produce: () => JSON.stringify(mem), keyOf: true });
      await until(() => fs.existsSync(F + '.once'), 300);
      w.flushSync([F]);   // the retry NOW (a synchronous flush settles the refused write first, then writes what is owed) — never its 1 s backoff
      await sleep(30); await until(() => idle(w, F), 400); await sleep(30);
      return { refused: fs.existsSync(F + '.once'), disk: JSON.parse(fs.readFileSync(F, 'utf8')).v };
    } finally { w.stop(); }
  };
  const fg = await fails(SWmod);
  ok(fg.refused && fg.disk === 1, '(4) a write that FAILS records nothing: refused once, the writer\'s own retry writes the change', fg);
  PLANTS.clear(); const fx = await fails(copyW([[FAIL, "    if (err) { globalThis.__swPlant && globalThis.__swPlant('FAIL'); if (land !== undefined) s.landedKey = land; fail(s, since, err); return; }"]], 'a failed write records its key'));
  redIf((PLANTS.get('FAIL') || 0) > 0 && fx.refused, `the copy's failure ran ${PLANTS.get('FAIL') || 0} time(s)`, fx.disk === 0, '(4) RED (a failed write records its key): the retry is answered «equal to the disk» — the change is never written', fx);
  // (4) THE SYNCHRONOUS FLUSH CARRIES THE KEY: written by a flush, then changed back — the next turn writes it
  const FLUSHKEY = SWsrc.split('\n').find((l) => l.startsWith('      if (key !== undefined) p.landKey = key;   // the flush\'s job carries it too'));
  const flushKey = async (SWm) => {
    const d = dirOf('fk'), F = path.join(d, 'fk.json'); fs.writeFileSync(F, '{"v":0}'); const mem = { v: 1 };
    const w = SWm.create({ log: quiet }); const o = { name: 'fk.write', debounceMs: 0, produce: () => JSON.stringify(mem), keyOf: true };
    try {
      w.landedRead(F, '{"v":0}'); w.dirty(F, o); w.flushSync([F]);
      const flushed = JSON.parse(fs.readFileSync(F, 'utf8')).v;
      mem.v = 0; w.dirty(F, o);
      await until(() => { const r = w.stats().find((x) => x.file === F) || {}; return !r.inflight && !r.dirty; }, 300); await sleep(50);
      return { flushed, disk: JSON.parse(fs.readFileSync(F, 'utf8')).v };
    } finally { w.stop(); }
  };
  const kg = await flushKey(SWmod);
  ok(kg.flushed === 1 && kg.disk === 0, '(4) the SYNCHRONOUS FLUSH carries its job\'s key: written by a flush, changed back — the next turn writes it', kg);
  PLANTS.clear(); const kx = await flushKey(copyW([[FLUSHKEY, "        globalThis.__swPlant && globalThis.__swPlant('FK');"]], 'the flush carries no key'));
  redIf((PLANTS.get('FK') || 0) > 0, `the copy's flush ran ${PLANTS.get('FK') || 0} time(s)`, kx.flushed === 1 && kx.disk === 1, '(4) RED (the flush\'s job carries no key — that line cut): the change back is answered «equal to the disk», the flushed bytes stay', kx);
  // (4) / (3) PORT-FORWARDS OVER THE REAL WRITER, a PRODUCT line's red: changed, its producer called from outside, then the change's own
  // save — written; and a hand-off that throws leaves the gate open (the same content handed again)
  const PFsrc = fs.readFileSync(path.join(REPO, 'src/port-forward.js'), 'utf8');
  const PROD = "      W.dirty(this.file, { name: 'port-forwards.write', keyOf: true, produce: () => JSON.stringify(this._state, null, 2) });";
  const pfOutside = async (PFm) => {
    const d = dirOf('pfo'), F = path.join(d, 'port-forwards.json'), w = SWmod.create({ log: quiet }); let o = null;
    const seam = { ...w, dirty: (f, x) => { o = x; return w.dirty(f, x); }, pending: (f) => w.pending(f), flushSync: (n, x) => w.flushSync(n, x), landedRead: (f, k) => w.landedRead(f, k), flushDeadline: () => w.flushDeadline() };
    const pf = new PFm.PortForwardManager({ hosts: {}, dataDir: d, broadcast: () => { }, log: () => { }, storeWriter: seam });
    try {
      pf._state.forwards.push({ id: 'pf-o1', hostId: '__local__', remotePort: 47201, label: 'o1', error: null }); pf._persist();
      await until(() => { try { return JSON.parse(fs.readFileSync(F, 'utf8')).forwards.length === 1; } catch { return false; } }, 300);
      pf._state.forwards.push({ id: 'pf-o2', hostId: '__local__', remotePort: 47202, label: 'o2', error: null });
      if (o) o.produce();   // its producer called from OUTSIDE, before the change's own save
      pf._persist();
      await sleep(50); await until(() => idle(w, F), 300); await sleep(30);
      let n = 0; try { n = JSON.parse(fs.readFileSync(F, 'utf8')).forwards.length; } catch { }
      return { onDisk: n };
    } finally { w.stop(); }
  };
  const po = await pfOutside(require(path.join(REPO, 'src/port-forward.js')));
  ok(po.onDisk === 2, '(4) THE TABLE\'s PRODUCT red\'s leg — port-forwards over the REAL writer: changed, its producer called from outside, then the change\'s save: the change is written', po);
  PLANTS.clear(); const pox = await pfOutside(asModule('src/port-forward.js', anchored(PFsrc, PROD, "      W.dirty(this.file, { name: 'port-forwards.write', keyOf: true, produce: () => { globalThis.__swPlant && globalThis.__swPlant('PFP'); const j = JSON.stringify(this._state, null, 2); this._asked = j; return j; } });", 'the release producer (it remembers what was asked)')));
  redIf((PLANTS.get('PFP') || 0) > 0, `the copy's producer ran ${PLANTS.get('PFP') || 0} time(s)`, pox.onDisk === 1, '(4) RED, a PRODUCT line (the release\'s producer remembers what was asked): the outside call closes the gate — the change is never handed, never written', pox);
  const pfThrow = async (PFm) => {
    const d = dirOf('pft'), F = path.join(d, 'port-forwards.json'), w = SWmod.create({ log: quiet }); let refuse = true;
    const seam = { ...w, dirty: (f, x) => { if (refuse) { refuse = false; throw Object.assign(new Error('placed: the hand-off refused'), { code: 'EPLACED' }); } return w.dirty(f, x); }, pending: (f) => w.pending(f), flushSync: (n, x) => w.flushSync(n, x), landedRead: (f, k) => w.landedRead(f, k), flushDeadline: () => w.flushDeadline() };
    const pf = new PFm.PortForwardManager({ hosts: {}, dataDir: d, broadcast: () => { }, log: () => { }, storeWriter: seam });
    try {
      pf._state.forwards.push({ id: 'pf-t1', hostId: '__local__', remotePort: 47301, label: 't1', error: null });
      pf._persist();   // the hand-off throws (said in the log)
      pf._persist();   // the same content: handed again
      await sleep(50); await until(() => idle(w, F), 300); await sleep(30);
      let n = 0; try { n = JSON.parse(fs.readFileSync(F, 'utf8')).forwards.length; } catch { }
      return { onDisk: n };
    } finally { w.stop(); }
  };
  const pt = await pfThrow(require(path.join(REPO, 'src/port-forward.js')));
  ok(pt.onDisk === 1, '(3) port-forwards: a hand-off that THROWS leaves the gate open — the same content is handed again and written', pt);
  const ASKED = "      this._asked = json;   // r6005 / r6051 (3): what is ASKED is recorded once the hand-off RETURNED — a hand-off that threw leaves the gate open, the same content is handed again";
  PLANTS.clear(); const ptx = await pfThrow(asModule('src/port-forward.js', anchored(anchored(PFsrc, ASKED + '\n', '', 'asked after: out'), PROD, "      globalThis.__swPlant && globalThis.__swPlant('PFA'); this._asked = json;\n" + PROD, 'asked BEFORE the hand-off (the tip)')));
  redIf((PLANTS.get('PFA') || 0) > 0, `the copy's gate ran ${PLANTS.get('PFA') || 0} time(s)`, ptx.onDisk === 0, '(3) RED (the tip: asked recorded BEFORE the hand-off): the refused hand-off closes the gate — the same content is never handed again', ptx);
}


report();
