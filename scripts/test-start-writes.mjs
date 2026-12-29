#!/usr/bin/env node
// test-start-writes — 主开发 r5898 / r5919 (lane lg-store-writes, the pace unit's first commit): A START DOES NOT WRITE WHAT IT ONLY READ.
// Each store keeps what it READ (its bytes, or «missing») as its last-on-disk; a write whose bytes are those writes nothing (the producer
// answers «equal to the disk»); a missing file stays missing until a real change; a stamp rides only a real change; a HELD read writes
// nothing, as before. 主开发 r6005: «EQUAL TO THE DISK» IS THE WRITER's FACT — a store tells it what its read gave (landedRead) and hands
// its content's key (keyOf); a landing records what ITS job carried; the producer keeps no memory. FAST, in-process: each store's REAL
// module over a scratch data folder and a RECORDING writer that models that contract; each red is the release's load planted back in a
// copy (what it read never told the writer), its plant witnessed.
//   PF port-forwards.json — the boot's replay of an empty list hands nothing (missing stays missing). RED: the release's load (no
//      «on disk» after a missing read) hands the empty list
//   BK browser-kept.json — the start's save of a list it read (and of a missing one) writes nothing; a real change (a kept key) writes.
//      RED: the release's producer (no comparison) writes the empty default
//   DS desktop-apps.json — the boot adoption's commit of a store it read writes nothing; a person's act on a record writes. RED: the
//      release's producer
//   LE login-expiry.json — a fresh install's first sweep writes ONCE (its since: content that dates the install, r5919 (d)); a later
//      start's sweep of the record it read writes nothing. RED: the release's producer (every sweep writes)
//   CM cli-model-catalog.json — a start that notes nothing new writes nothing (a missing ledger, a read one); a new binary's entry writes.
//      RED: the release's producer
//   KR browser-profiles.json (src/server/browser-keeper.js): its key is the registry's content WITH its host stamp (keys' order aside), and
//      its load tells the writer what it read (a missing file: the empty registry under this machine's name) — by text here; its behaviour in
//      KH and T
//   KH (主开发 r6305) the writer's name is a fact a later judgement reads: a file naming THIS machine — the start writes nothing; naming
//      ANOTHER machine — the start writes it, this machine its writer. RED: the candidate's key (its host stamp aside) writes nothing
//   T THE TABLE (r6005), every store above: changed (its write out), changed again, its producer called from outside, the older write
//      landed, the writer's next turn — the disk holds the last change. RED: the tip's single slot (a landing records what was handed last)
//   W THE WRITER (r6005): a real writer, a write held out on its thread — the same order, the disk holds the last change. RED: a copy whose
//      landing records the content's key NOW
//   C ONE CENSUS LINE (r6005): a store's producer is called by the store writer alone (its job, its synchronous flush, its owed() read);
//      a caller planted elsewhere is red by its file
// Run: node scripts/test-start-writes.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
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
const dirOf = (name) => { const d = scratchDir(`stw-${name}-${++dirN}`); DIRS.push(d); return d; };
const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, a, b, name) => asModule(rel, anchored(srcOf(rel), a, b, name));
const PLANTS = new Map();
globalThis.__swPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const tick = (n = 3) => new Promise((r) => { let i = 0; const go = () => (++i >= n ? r() : setImmediate(go)); setImmediate(go); });
// THE RECORDING WRITER — the store writer's contract, modelled (主开发 r6005, src/store-writer.js keyOf / landedRead): every hand-off kept;
// a store tells what its read gave (landedRead); a JOB is the producer's bytes and the key made with them in the same turn (keyOf); a job
// equal to what LANDED writes nothing; a landing records exactly the key ITS job carried. `slot: true` = the tip's single slot
// (bc603d1d9): a landing records the key of the content handed LAST — a call of the producer from OUTSIDE moves it. `would(file)` = the
// job the writer would make now, landed (no file written); `take` / `land` = a job made, then landed (its bytes written)
const recorder = ({ slot = false } = {}) => { const handed = [], landed = new Map(), out = { outside: 0 }; let lastKey;
  const W = { dirty: (f, o) => { handed.push({ f, o }); }, durable: async () => true, pending: () => false, flushSync: () => ({ written: [], left: [] }), owed: () => null, stats: () => [], whenDurable: async () => true,
    landedRead: (f, k) => { landed.set(f, k == null ? null : String(k)); } };
  const last = (file) => { for (let i = handed.length - 1; i >= 0; i--) if (handed[i].f === file) return handed[i]; return null; };
  const keyOf = (o, bytes) => { if (!o.keyOf) return undefined; const k = o.keyOf === true ? (typeof bytes === 'string' ? bytes : null) : o.keyOf(); return k == null ? null : String(k); };
  const take = (file) => { const h = last(file); if (!h) return { handed: false, bytes: null }; let bytes; try { bytes = h.o.produce(); } catch (e) { return { handed: true, bytes: `THREW ${e && e.code}` }; }
    if (bytes == null) return { handed: true, bytes: null }; const key = keyOf(h.o, bytes); lastKey = key; if (key != null && key === landed.get(file)) return { handed: true, bytes: null }; return { handed: true, bytes, key, h }; };
  const outside = (file) => { const h = last(file); if (!h) return; out.outside++; const b = h.o.produce(); if (slot && b != null) lastKey = keyOf(h.o, b); };   // a call of the producer from OUTSIDE the writer
  const land = (file, job, { disk = true } = {}) => { if (!job || job.bytes == null || !job.h) return; if (disk) fs.writeFileSync(file, job.bytes); landed.set(file, slot ? lastKey : job.key); if (job.h.o.onWritten) { try { job.h.o.onWritten(true, null); } catch { } } };
  const would = (file) => { const j = take(file); if (j.bytes != null && j.h) land(file, j, { disk: false }); return { handed: j.handed, bytes: j.bytes }; };
  return { W, handed, would, take, land, outside, out, landed }; };
const quiet = { log() { }, warn() { }, error() { }, info() { } };

console.log('PF port-forwards.json — the boot replay of an empty list');
{
  const scene = async (PF) => { const d = dirOf('pf'), F = path.join(d, 'port-forwards.json'), R = recorder(); const pf = new PF.PortForwardManager({ hosts: {}, dataDir: d, broadcast: () => { }, log: () => { }, storeWriter: R.W }); try { await pf.restore(); } catch { } await tick(); const w = R.would(F); try { pf.stop?.(); } catch { } return { w, onDisk: fs.existsSync(F) }; };
  const r = await scene(require(path.join(REPO, 'src/port-forward.js')));
  ok(!r.onDisk && (!r.w.handed || r.w.bytes === null), 'PF the boot\'s replay of a MISSING list of forwards writes nothing — the file stays missing (its readers: none outside the store)', r);
  const NEW = "    this._asked = this._hold.held() ? null : a.state === 'data' ? JSON.stringify(this._state, null, 2) : a.state === 'missing' ? JSON.stringify({ forwards: [] }, null, 2) : null;\n";
  PLANTS.clear(); const rx = await scene(copyOf('src/port-forward.js', NEW, "    this._asked = (globalThis.__swPlant && globalThis.__swPlant('PF'), a.state === 'data' && !this._hold.held() ? JSON.stringify(this._state, null, 2) : null);\n", 'the release load'));
  redIf((PLANTS.get('PF') || 0) > 0, `the copy's load ran ${PLANTS.get('PF') || 0} time(s)`, rx.w.handed && typeof rx.w.bytes === 'string' && /"forwards"/.test(rx.w.bytes), 'PF RED: the release\'s load (no «on disk» after a missing read) hands the empty list at the boot', rx);
}

console.log('BK browser-kept.json — the start\'s sweep of a list it only read');
// the start's sweep reaches its save only after its reconcile reads the profile registry and the bindings (src/server/browser-kept.js
// listNotes, bindingsOf): stand-ins that read, so the save IS reached — the leg's witness (at bc603d1d9 a keeper of null held the sweep
// before its save: the leg passed with nothing handed and its red was a named SKIP; r6005's red read it)
const READS = { keeper: { registeredDirs: () => [], held: () => false }, bindings: { state: () => 'ok', conversationsByKey: () => new Map() }, listFolders: async () => ({ ok: true, dirs: [], regs: [] }) };
{
  const scene = async (BK, seed) => { const d = dirOf('bk'), F = path.join(d, 'browser-kept.json'); if (seed != null) fs.writeFileSync(F, seed); const R = recorder();
    const ks = BK.create({ dataDir: d, writer: R.W, log: quiet, liveKeys: () => new Set(), ...READS }); try { ks.keys(); } catch { } try { await ks.boot(); } catch { } await tick(); const atStart = R.would(F);
    let changed = null; try { if (typeof ks.keep === 'function') { ks.keep('bk-test1', { profileDir: path.join(d, 'p1') }); await tick(); changed = R.would(F); } } catch (e) { changed = { err: e && e.message }; }
    try { ks.stop?.(); } catch { } return { atStart, changed, before: seed, after: fs.existsSync(F) ? fs.readFileSync(F, 'utf8') : null }; };
  const BK = require(path.join(REPO, 'src/server/browser-kept.js'));
  const m = await scene(BK, null);
  ok(m.after === null && m.atStart.handed && m.atStart.bytes === null, 'BK a MISSING list: the start\'s sweep reaches its save and writes nothing — it stays missing (browser-env reads missing as no kept key; the kept-notes migration as nothing to note)', m);
  const seedK = JSON.stringify(require(path.join(REPO, 'src/browser-kept.js')).normalizeKeptStore({ version: 1, entries: {} }), null, 2);   // the list as its store makes it (r6051 (4): the bytes it would write are those)
  const dataR = await scene(BK, seedK);
  ok(dataR.atStart.handed && dataR.atStart.bytes === null, 'BK a list READ: the start\'s sweep reaches its save, and the same list writes NOTHING (equal to the disk — never «the same bytes written»)', dataR);
  const NEW = "try { const w = W(); if (typeof w.landedRead === 'function') w.landedRead(file, k); } catch { } }";
  PLANTS.clear(); const rx = await scene(copyOf('src/server/browser-kept.js', NEW, "globalThis.__swPlant && globalThis.__swPlant('BK'); }", 'the release load (no read told the writer)'), null);
  redIf((PLANTS.get('BK') || 0) > 0, `the copy's load ran ${PLANTS.get('BK') || 0} time(s)`, rx.atStart.handed && typeof rx.atStart.bytes === 'string', 'BK RED: the release\'s load (what it read never told the writer) writes the empty default over a missing file at the start', rx);
}

console.log('DS desktop-apps.json — the boot adoption\'s commit');
{
  const DD = require(path.join(REPO, 'src/desktop-display.js'));
  const display0 = { ...DD, hostFacts: async () => ({ hostId: null, bins: {}, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }) };
  const noApps = { catalogRows: () => [], refreshCatalog: async () => { }, witnessRows: () => [] };
  const scene = async (DS, seed) => { const d = dirOf('ds'), F = path.join(d, 'desktop-apps.json'); if (seed != null) fs.writeFileSync(F, seed); const R = recorder();
    const ds = DS.install({ dataDir: d, env: () => ({ HOME: d, PATH: process.env.PATH }), display: display0, registryRows: [], log: quiet, now: Date.now, tickMs: 3600e3, apps: noApps, writer: R.W });
    try { await ds.adoptAll(); } catch { } await tick(); const atStart = R.would(F);
    let act = null; if (seed != null) { try { ds.keepAlive('da-1'); } catch { } act = R.would(F); }
    try { ds.shutdown(); } catch { } return { atStart, act, after: fs.existsSync(F) ? fs.readFileSync(F, 'utf8') : null }; };
  const DS = require(path.join(REPO, 'src/desktop-serve.js'));
  const m = await scene(DS, null);
  ok(m.after === null && m.atStart.handed && m.atStart.bytes === null, 'DS a MISSING record file: the boot adoption\'s commit writes nothing — it stays missing (the device agent reads its own file; the migrations read missing as nothing to do)', m);
  const seedD = JSON.stringify({ apps: { 'da-1': { id: 'da-1', state: 'stopped', appId: 'x', label: 'x', pids: {}, starts: {} } } }, null, 2);
  const r = await scene(DS, seedD);
  ok(r.atStart.handed && r.atStart.bytes === null && typeof r.act.bytes === 'string' && /"idleTimeoutMs": 0/.test(r.act.bytes), 'DS a store READ: the adoption\'s commit writes nothing; a person\'s act on a record (a keep-alive) writes', { atStart: r.atStart, act: r.act && typeof r.act.bytes });
  const NEW = "const readGave = (text) => { try { if (writer && typeof writer.landedRead === 'function') writer.landedRead(storeFile, text); } catch { /* a suite's writer */ } };";
  PLANTS.clear(); const rx = await scene(copyOf('src/desktop-serve.js', NEW, "const readGave = () => { globalThis.__swPlant && globalThis.__swPlant('DS'); };", 'the release load (no read told the writer)'), null);
  redIf((PLANTS.get('DS') || 0) > 0, `the copy's load ran ${PLANTS.get('DS') || 0} time(s)`, typeof rx.atStart.bytes === 'string', 'DS RED: the release\'s load (what it read never told the writer) writes the empty default at the boot adoption', rx);
}

console.log('LE login-expiry.json — a start\'s sweep');
{
  const accounts = { list: () => ({ accounts: [] }), decisionLoginStateOf: () => null };
  const todos = { add() { return null; }, setStatus() { }, forSession: () => [], get: () => null, filedEver: () => false };
  const scene = async (LEW, seed) => { const d = dirOf('le'), F = path.join(d, 'login-expiry.json'); if (seed != null) fs.writeFileSync(F, seed); const R = recorder();
    const w = LEW.create({ accounts, userTodos: todos, dataDir: d, now: () => 1795900000000, log: () => { }, writer: R.W }); try { w.sweep(); } catch { } await tick(); const atStart = R.would(F); try { w.stop?.(); } catch { } return { atStart }; };
  const LEW = require(path.join(REPO, 'src/server/login-expiry-watch.js'));
  const fresh = await scene(LEW, null);
  ok(fresh.atStart.handed && typeof fresh.atStart.bytes === 'string' && /"since": 1795900000000/.test(fresh.atStart.bytes), 'LE a fresh install\'s FIRST sweep writes once: its since dates the watch (r5919 (d): a since not persisted would let the next start stamp a later one and silence a death in the gap)', fresh);
  const seedL = JSON.stringify({ version: 1, since: 1795800000000, members: {}, seen: {} }, null, 2);
  const later = await scene(LEW, seedL);
  ok(later.atStart.handed && later.atStart.bytes === null, 'LE a later start\'s sweep of the record it READ (nothing changed) writes nothing', later);
  const NEW = "    try { const w = W(); if (typeof w.landedRead === 'function') w.landedRead(file, hold.held() || owed != null ? null : a.state === 'data' || a.state === 'missing' ? contentKey() : null); } catch { } }";
  PLANTS.clear(); const rx = await scene(copyOf('src/server/login-expiry-watch.js', NEW, "    globalThis.__swPlant && globalThis.__swPlant('LE'); }", 'the release load (no read told the writer)'), seedL);
  redIf((PLANTS.get('LE') || 0) > 0, `the copy's load ran ${PLANTS.get('LE') || 0} time(s)`, typeof rx.atStart.bytes === 'string', 'LE RED: the release\'s load (what it read never told the writer) writes the record it only read at every sweep', rx);
}

console.log('CM cli-model-catalog.json — a start that notes nothing new');
{
  const scene = async (CMC, seed) => { const d = dirOf('cm'), F = path.join(d, 'cli-model-catalog.json'); if (seed != null) fs.writeFileSync(F, seed); const R = recorder();
    CMC._reset(); CMC._writer(R.W); try { CMC._load(d); } catch { } try { CMC.apply(); } catch { } const atStart = R.would(F); CMC._reset(); return { atStart }; };
  const CMC = require(path.join(REPO, 'src/server/cli-model-catalog.js'));
  const m = await scene(CMC, null);
  ok(!m.atStart.handed || m.atStart.bytes === null, 'CM a MISSING ledger and nothing noted: the start writes nothing (r5919 (e))', m);
  CMC._reset(); CMC._writer(recorder().W); try { CMC._load(dirOf('cm0')); } catch { }
  const NEW = "    try { const w = writer(); if (typeof w.landedRead === 'function') w.landedRead(path.join(dataDir, LEDGER), st.hold.held() ? null : a.state === 'data' ? contentOf(ledgerOf(a.value)) : a.state === 'missing' ? contentOf(ledgerOf(null)) : null); } catch { }";
  PLANTS.clear(); const rx = await scene(copyOf('src/server/cli-model-catalog.js', NEW, "    globalThis.__swPlant && globalThis.__swPlant('CM');", 'the release load (no read told the writer)'), null);
  redIf((PLANTS.get('CM') || 0) > 0, `the copy's load ran ${PLANTS.get('CM') || 0} time(s)`, typeof rx.atStart.bytes === 'string', 'CM RED: the release\'s load (what it read never told the writer) writes the empty ledger at the start', rx);
}

console.log('KR browser-profiles.json — the keeper\'s key and its read (by text; its behaviour in the table below)');
{
  const K = srcOf('src/server/browser-keeper.js');
  ok(K.includes("return JSON.stringify(diskObj(), null, 2); }, keyOf: () => regKey(diskObj()),")
    && K.includes('const regKey = (o) => { try { return JSON.stringify(canonOf(o)); } catch { return null; } };   // keys\' order aside; the host stamp KEPT (r6305)')
    && K.includes("if (!heldReg && owedText == null) { try { if (read.text != null) k = regKey(JSON.parse(read.text)); else if (read.error && read.error.code === 'ENOENT') k = regKey({ ...diskObj(), humans: humansForDisk(), host: os.hostname() }); } catch { k = null; } } try { const w = writerOf(); if (typeof w.landedRead === 'function') w.landedRead(storeKey, k); } catch { } }"),
    'KR the registry hands its content\'s key (WITH its host stamp, keys\' order aside — 主开发 r6305) and tells the writer what its load read — a missing file the empty registry with no holder under this machine\'s name, a held read nothing');
}

// 主开发 r6305 / r6308 — THE WRITER's NAME IS A FACT A LATER JUDGEMENT READS. browser-profiles.json's `host` stamp names the machine that
// wrote it (the next pod's legacy witness: the keeper judges whose a kept folder is by it). The candidate of 2.369.426 put it aside in the
// registry's key, so a start on ANOTHER machine that changed nothing else was answered «equal to the disk» and the file kept naming the old
// pod (test-browser-share-model S58c: taken over where it must refuse). THE REAL KEEPER over the modelled writer, its seed the registry AS
// ITS STORE MAKES IT (the boot's own producer) with the host stamp each scene names.
console.log('KH browser-profiles.json — the writer\'s name (主开发 r6305): a start on another machine writes it, on this one nothing');
{
  const SWk = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
  const BINk = dirOf('kh-bin'); fs.writeFileSync(path.join(BINk, 'agent-browser'), '#!/bin/sh\nif [ "$1" = "--version" ]; then echo "agent-browser 0.38.1"; exit 0; fi\necho \'{"success":true,"data":{}}\'\nexit 0\n', { mode: 0o755 });
  const kenvK = { PATH: `${BINk}:/usr/bin:/bin`, HOME: BINk };
  const BFk = require(path.join(REPO, 'src/browser-facts.js'));
  const bootK = async (K, d, R) => {
    const F = path.join(d, 'browser-profiles.json');
    const keep = {}; for (const m of ['dirty', 'pending', 'flushSync', 'owed', 'landedRead', 'durable']) keep[m] = SWk[m];   // the keeper's writer is the hub's one: its file's calls go to the model
    SWk.dirty = (f, o) => (f === F ? R.W.dirty(f, o) : keep.dirty(f, o)); SWk.pending = (f) => (f === F ? false : keep.pending(f)); SWk.owed = (f) => (f === F ? null : keep.owed(f));
    SWk.landedRead = (f, k) => (f === F ? R.W.landedRead(f, k) : keep.landedRead(f, k)); SWk.durable = (f, o) => (f === F ? Promise.resolve(true) : keep.durable(f, o));
    const execFileImpl = (bin, args, opts, cb) => { const c = typeof opts === 'function' ? opts : cb; setImmediate(() => c(null, '{"success":true,"data":{}}', '')); return { on() { }, kill() { } }; };
    const k = K.create({ dataDir: d, homeDir: d, env: () => kenvK, runtime: BFk.createBrowserRuntime({ env: kenvK, execFileImpl }), liveKeys: () => new Set(), install: false, log: quiet, broadcast: () => { }, tickMs: 3600e3 });
    try { await k.boot(); } catch { }
    return { F, stop: () => { try { k.shutdown(); } catch { } for (const m of Object.keys(keep)) SWk[m] = keep[m]; } };
  };
  const KREAL = require(path.join(REPO, 'src/server/browser-keeper.js'));
  const seedOf = async (host) => {
    const d = dirOf('kh'), R = recorder(), b = await bootK(KREAL, d, R); let text = null;
    try { const h = R.handed.filter((x) => x.f === b.F).pop(); const o = h ? JSON.parse(h.o.produce()) : null; if (o) { o.host = host; text = JSON.stringify(o, null, 2); } } catch { text = null; } finally { b.stop(); }
    if (text != null) fs.writeFileSync(b.F, text);
    return { d, text };
  };
  const startOn = async (K, host) => {
    const s = await seedOf(host); const R = recorder(); const b = await bootK(K, s.d, R); let w = { handed: false, bytes: null };
    try { w = R.would(b.F); } finally { b.stop(); }
    let wrote = null; try { wrote = typeof w.bytes === 'string' ? JSON.parse(w.bytes).host : null; } catch { wrote = null; }
    return { seeded: s.text != null, handed: w.handed, written: typeof w.bytes === 'string', wrote };
  };
  const ME = os.hostname(), OTHER = `pod-old-${ME}`;
  const same = await startOn(KREAL, ME);
  ok(same.seeded && same.handed && !same.written, 'KH a file naming THIS machine: the start reaches its save and writes NOTHING (a start that only read)', same);
  const other = await startOn(KREAL, OTHER);
  ok(other.seeded && other.handed && other.written && other.wrote === ME, `KH a file naming ANOTHER machine: the start WRITES it, this machine its writer (${other.wrote === ME ? 'this machine' : other.wrote})`, other);
  const KASIDE = copyOf('src/server/browser-keeper.js', "const regKey = (o) => { try { return JSON.stringify(canonOf(o)); } catch { return null; } };", "const regKey = (o) => { try { return JSON.stringify(canonOf({ ...o, host: undefined })); } catch { return null; } };", 'the candidate key (its host stamp aside)');
  const red = await startOn(KASIDE, OTHER);
  ok(red.seeded && red.handed && !red.written, 'KH RED: the candidate\'s key (its host stamp aside) writes NOTHING over another machine\'s name — the file keeps naming the old pod', red);
}

// ── 主开发 r6005: A LANDING RECORDS WHAT THAT WRITE CARRIED — every store this commit paces, ONE table ───────────────────────────────
// Each store's REAL module over the modelled writer: changed (its write made, OUT), changed AGAIN, its producer called ONCE MORE FROM
// OUTSIDE (the order that moves a single slot: the extra call after the second change), then the older write lands and the writer's next
// turn runs — at the end the DISK holds the last change. RED: the same table over the tip's single slot (a landing records the content
// handed LAST), judged only where the outside call happened (its witness)
console.log('T the table (r6005): change, its write out, change again, its producer called from outside, the landing — the disk holds the last change');
{
  const SWs = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
  const BIN = dirOf('bin'); fs.writeFileSync(path.join(BIN, 'agent-browser'), '#!/bin/sh\nif [ "$1" = "--version" ]; then echo "agent-browser 0.38.1"; exit 0; fi\necho \'{"success":true,"data":{}}\'\nexit 0\n', { mode: 0o755 });
  const kenv = { PATH: `${BIN}:/usr/bin:/bin`, HOME: BIN };
  const json = (F) => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return null; } };
  const ROWS = {
    PF: async (R) => { const d = dirOf('t-pf'), F = path.join(d, 'port-forwards.json'); const PF = require(path.join(REPO, 'src/port-forward.js'));
      const pf = new PF.PortForwardManager({ hosts: {}, dataDir: d, broadcast: () => { }, log: () => { }, storeWriter: R.W });
      const add = (n) => { pf._state.forwards.push({ id: 'pf-t' + n, hostId: '__local__', remotePort: 47100 + n, label: 't' + n, error: null }); pf._persist(); };
      return { F, change1: () => add(1), change2: () => add(2), last: () => !!(json(F) && json(F).forwards.some((x) => x.id === 'pf-t2')), stop: () => { } }; },
    BK: async (R) => { const d = dirOf('t-bk'), F = path.join(d, 'browser-kept.json'); const BK = require(path.join(REPO, 'src/server/browser-kept.js'));
      const ks = BK.create({ dataDir: d, writer: R.W, log: quiet, liveKeys: () => new Set(), ...READS }); try { ks.keys(); } catch { }
      return { F, change1: () => ks.noteStart('bk-0000a1a1', { label: 't1' }), change2: () => ks.noteStart('bk-0000b2b2', { label: 't2' }), last: () => !!(json(F) && json(F).entries && json(F).entries['bk-0000b2b2']), stop: () => { try { ks.stop?.(); } catch { } } }; },
    DS: async (R) => { const d = dirOf('t-ds'), F = path.join(d, 'desktop-apps.json'); const rec = (id) => ({ id, state: 'stopped', appId: 'x', label: 'x', pids: {}, starts: {} });
      fs.writeFileSync(F, JSON.stringify({ apps: { 'da-1': rec('da-1'), 'da-2': rec('da-2') } }, null, 2)); const DS = require(path.join(REPO, 'src/desktop-serve.js')); const DD = require(path.join(REPO, 'src/desktop-display.js'));
      const display0 = { ...DD, hostFacts: async () => ({ hostId: null, bins: {}, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }) };
      const ds = DS.install({ dataDir: d, env: () => ({ HOME: d, PATH: process.env.PATH }), display: display0, registryRows: [], log: quiet, now: Date.now, tickMs: 3600e3, apps: { catalogRows: () => [], refreshCatalog: async () => { }, witnessRows: () => [] }, writer: R.W });
      return { F, change1: () => ds.keepAlive('da-1'), change2: () => ds.keepAlive('da-2'), last: () => !!(json(F) && json(F).apps['da-2'] && json(F).apps['da-2'].idleTimeoutMs === 0), stop: () => { try { ds.shutdown(); } catch { } } }; },
    LE: async (R) => { const d = dirOf('t-le'), F = path.join(d, 'login-expiry.json'), T0 = 1795900000000; let EXP = null; const LEW = require(path.join(REPO, 'src/server/login-expiry-watch.js'));
      const accounts = { list: () => ({ accounts: [{ id: 'acc-t1', type: 'subscription', name: 't1' }] }), decisionLoginStateOf: () => (EXP == null ? null : { refreshExpiresAt: EXP }) };
      const todos = { add() { return null; }, setStatus() { }, forSession: () => [], get: () => null, filedEver: () => false };
      const w = LEW.create({ accounts, userTodos: todos, dataDir: d, now: () => T0, log: () => { }, writer: R.W });
      return { F, change1: () => { EXP = T0 + 10 * 86400e3; w.sweep(); }, change2: () => { EXP = T0 + 20 * 86400e3; w.sweep(); }, last: () => !!(json(F) && json(F).seen && json(F).seen['acc-t1'] && json(F).seen['acc-t1'].exp === T0 + 20 * 86400e3), stop: () => { try { w.stop?.(); } catch { } } }; },
    CM: async (R) => { const d = dirOf('t-cm'), F = path.join(d, 'cli-model-catalog.json'); const CMC = require(path.join(REPO, 'src/server/cli-model-catalog.js'));
      CMC._reset(); CMC._writer(R.W); const led = CMC._load(d);
      return { F, change1: () => { led.reader = 'reader-t1'; CMC._saveNow(); }, change2: () => { led.reader = 'reader-t2'; CMC._saveNow(); }, last: () => !!(json(F) && json(F).reader === 'reader-t2'), stop: () => { CMC._writer(null); CMC._reset(); } }; },
    KR: async (R) => { const d = dirOf('t-kr'), F = path.join(d, 'browser-profiles.json'); const K = require(path.join(REPO, 'src/server/browser-keeper.js')), BF = require(path.join(REPO, 'src/browser-facts.js'));
      const keep = {}; for (const m of ['dirty', 'pending', 'flushSync', 'owed', 'landedRead', 'durable']) keep[m] = SWs[m];   // the keeper's writer is the hub's one: its file's calls go to the model
      SWs.dirty = (f, o) => (f === F ? R.W.dirty(f, o) : keep.dirty(f, o)); SWs.pending = (f) => (f === F ? false : keep.pending(f)); SWs.owed = (f) => (f === F ? null : keep.owed(f));
      SWs.landedRead = (f, k) => (f === F ? R.W.landedRead(f, k) : keep.landedRead(f, k)); SWs.durable = (f, o) => (f === F ? Promise.resolve(true) : keep.durable(f, o));
      const execFileImpl = (bin, args, opts, cb) => { const c = typeof opts === 'function' ? opts : cb; setImmediate(() => c(null, '{"success":true,"data":{}}', '')); return { on() { }, kill() { } }; };
      const k = K.create({ dataDir: d, homeDir: d, env: () => kenv, runtime: BF.createBrowserRuntime({ env: kenv, execFileImpl }), liveKeys: () => new Set(), install: false, log: quiet, broadcast: () => { }, tickMs: 3600e3 });
      try { await k.boot(); } catch { }
      return { F, change1: () => { k._reg().told = { ...(k._reg().told || {}), 't-1': 1 }; }, change2: () => { k._reg().told = { ...(k._reg().told || {}), 't-2': 2 }; }, last: () => !!(json(F) && json(F).told && json(F).told['t-2'] === 2),
        stop: () => { try { k.shutdown(); } catch { } for (const m of Object.keys(keep)) SWs[m] = keep[m]; } }; },
  };
  const run = async (name, slot) => {
    const R = recorder({ slot }); let t = null;
    try {
      t = await ROWS[name](R);
      await t.change1(); await tick(); const job1 = R.take(t.F);   // its write made: OUT, not landed
      await t.change2(); await tick(); R.outside(t.F);            // changed again, then its producer called once more from outside
      R.land(t.F, job1);                                           // the older write lands
      const job2 = R.take(t.F); R.land(t.F, job2);                 // the writer's next turn
      return { out: !!job1.bytes, next: !!job2.bytes, last: t.last(), outside: R.out.outside };
    } catch (e) { return { err: (e && e.message) || String(e) }; } finally { try { t && t.stop(); } catch { } }
  };
  for (const name of Object.keys(ROWS)) {
    const g = await run(name, false);
    ok(!g.err && g.out && g.next && g.last && g.outside === 1, `T ${name}: its write out, changed again, its producer called from outside, the older write landed — the writer's next turn writes, and the disk holds the LAST change`, g);
    const r = await run(name, true);
    redIf(!r.err && r.outside === 1 && r.out, `the outside call ran ${r.outside || 0} time(s), its first write ${r.out ? 'made' : 'not made'}`, !r.next && !r.last, `T ${name} RED (the tip's single slot: a landing records what was handed LAST): the next turn is answered «equal to the disk» and the last change is NOT on disk`, r);
  }
}

// ── 主开发 r6005: THE WRITER's OWN ROAD — a real writer, its write held OUT on its thread (the rename slowed), a second change, the
// producer called from outside, the landing: the next write lands the last change. RED: a copy whose landing records the content's
// key NOW (the single slot moved into the writer), not what its job carried
console.log('W the writer (r6005): a landing records what ITS job carried — a real writer, a write held out on its thread');
{
  const SLOWW = path.join(dirOf('slow'), 'slow-worker.cjs');
  fs.writeFileSync(SLOWW, `'use strict';
const { parentPort, workerData } = require('worker_threads');
const FS = require('fs');
const W = require(${JSON.stringify(path.join(REPO, 'src/store-writer-worker.js'))});
const S = workerData && workerData.sab ? new Int32Array(workerData.sab) : null;
const slow = Object.create(FS);
slow.renameSync = (a, b) => { if (/held\\.json$/.test(String(b))) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300); return FS.renameSync(a, b); };
W.serve(parentPort, S, slow);
`);
  const scene = async (SWm) => {
    const d = dirOf('w'), F = path.join(d, 'held.json'); const mem = { v: 0 };
    const w = SWm.create({ log: { warn() { } }, workerPath: SLOWW });
    const opts = { name: 'held.write', debounceMs: 0, produce: () => JSON.stringify(mem), keyOf: () => String(mem.v) };
    try {
      w.landedRead(F, '0');
      mem.v = 1; w.dirty(F, opts);
      let out = false; for (let i = 0; i < 300 && !out; i++) { await new Promise((r) => setTimeout(r, 5)); out = w.stats().some((x) => x.file === F && x.inflight); }
      mem.v = 2; w.dirty(F, opts); opts.produce();   // changed again, and its producer called from OUTSIDE
      for (let i = 0; i < 600; i++) { await new Promise((r) => setTimeout(r, 10)); const row = w.stats().find((x) => x.file === F); if (row && !row.inflight && !row.dirty && fs.existsSync(F) && JSON.parse(fs.readFileSync(F, 'utf8')).v === 2) break; if (row && !row.inflight && !row.dirty && i > 80) break; }
      return { out, disk: fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')).v : null, mem: mem.v };
    } finally { w.stop(); }
  };
  const SWm = require(path.join(REPO, 'src/store-writer.js'));
  const g = await scene(SWm);
  ok(g.out && g.disk === 2 && g.mem === 2, `W a real writer: its first write held out (${g.out}), the store changed again and its producer called from outside — the older write landed, then the next: the disk holds ${g.disk} (memory ${g.mem})`, g);
  const LAND = '    if (land !== undefined) s.landedKey = land;   // r6005: A LANDING RECORDS WHAT THAT WRITE CARRIED — never what was handed last';
  PLANTS.clear(); const SWx = copyOf('src/store-writer.js', LAND, "    if (land !== undefined) { globalThis.__swPlant && globalThis.__swPlant('W'); s.landedKey = keyNow(s, null); }   // RED: the content's key NOW (a single slot)", 'the single slot in the writer');
  const r = await scene(SWx);
  redIf((PLANTS.get('W') || 0) > 0 && r.out, `the copy's landing ran ${PLANTS.get('W') || 0} time(s), its write ${r.out ? 'held out' : 'not held out'}`, r.disk === 1 && r.mem === 2, `W RED (the single slot in the writer: a landing records the content's key NOW): the next turn is answered «equal to the disk» — the disk keeps ${r.disk}, memory ${r.mem}`, r);
}

// ── 主开发 r6005: ONE CENSUS LINE — nothing outside the store writer calls a store's producer; a new caller is red ──────────────────────
console.log('C the census (r6005): a store\'s producer is called by the store writer alone');
{
  const walk = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else if (/\.(c|m)?js$/.test(e.name)) out.push(p); } return out; };
  const files = walk(path.join(REPO, 'src')).map((f) => [path.relative(REPO, f), fs.readFileSync(f, 'utf8')]);
  const callers = (list) => { const m = {}; for (const [rel, t] of list) { const n = (t.match(/\.produce\(/g) || []).length; if (n) m[rel] = n; } return m; };
  const c = callers(files);
  ok(JSON.stringify(c) === JSON.stringify({ 'src/store-writer.js': 3 }), `C a store's producer is called by the store writer ALONE — its job (step), its synchronous flush, its owed() read (${Object.entries(c).map(([f, n]) => `${f} ${n}`).join(', ')})`, c);
  const planted = files.map(([rel, t]) => (rel === 'src/server/browser-keeper.js' ? [rel, t + '\nfunction zzPeek(o) { return o.produce(); }\n'] : [rel, t]));
  const cp = callers(planted);
  ok(cp['src/server/browser-keeper.js'] === 1 && JSON.stringify(cp) !== JSON.stringify(c), 'C CONTROL (planted in a copy\'s text): a caller of a producer outside the writer is red by its file', cp);
  // r6051 (1): THE DOOR — the writer's public owed() runs a store's producer: its callers, by file (a new caller is red by its file: its
  // author says whether that store's producer keeps memory); the stores whose producer keeps memory declare it, and the door never runs them
  const doorOf = (list) => { const m = {}; for (const [rel, t] of list) { if (rel === 'src/store-writer.js') continue; const n = (t.match(/\b[Ww]\.owed\(/g) || []).length; if (n) m[rel] = n; } return m; };
  // the train's form (主开发 r6171): src/server/channel-api-cards.js asks the door no more since 2.369.424 (48d8c2444, raw API cards,
  // r5729: its frozen cards are no longer read through the writer's owed bytes) — ten files, restated on the train (law 9); nine since r12547
  // F5's follow (主开发 r12750 s2): boot-restore asks the door no more — its kept copy's producer keeps memory (what its bytes in flight hold)
  const DOOR = { 'src/channels/webhook.js': 1, 'src/gmail-sync.js': 1, 'src/server/browser-keeper.js': 1, 'src/server/browser-kept.js': 1, 'src/server/cli-env.js': 1, 'src/server/device-upgrade-watch.js': 1, 'src/server/dial-health-watch.js': 1, 'src/server/login-expiry-watch.js': 1, 'src/server/session-stdout.js': 1 };
  const byFile = (o) => JSON.stringify(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  const dd = doorOf(files);
  ok(byFile(dd) === byFile(DOOR), `C the DOOR (r6051): the writer's owed() — which runs a store's producer — is asked by these files alone (${Object.keys(dd).length}), none of them for a store whose producer keeps memory`, dd);
  const MEM = files.flatMap(([rel, t]) => (t.match(/\bname: '[\w.-]+\.write',[^\n]*\bmemory: true\b/g) || []).map(() => rel)).sort();   // a store's own declaration (its writer row's name, then memory)
  ok(JSON.stringify(MEM) === JSON.stringify(['src/channel-store.js', 'src/jobs.js', 'src/jobs.js', 'src/server/automation-engine.js', 'src/server/boot-restore.js', 'src/server/connections-store.js', 'src/server/conversation-deliver.js', 'src/server/grants-store.js', 'src/server/spend-guard.js', 'src/server/vault-run-door.js', 'src/usage-history.js', 'src/user-todos.js']) && /if \(s\.memory\) \{/.test(files.find(([r]) => r === 'src/store-writer.js')[1]), 'C the twelve producers that keep memory (since row B-e5ba the lines of the poll times: what its bytes in flight hold —, the For-you list, the usage cursors, since B-574d U3b the list of messages waiting — the refs of what it made —, since 主开发 r9287 (B-574d unit 1) the jobs\' two append stores, the notices\' spill and a run\'s answers mirror — their queues —, since r12750 s2 the kept copy\'s queue: what its bytes in flight hold —, since r15568 the spend ledger: the slots its bytes in flight book —, since row B-f271 the connections: the number of the last id change in those bytes —, and since B-574d the grants: the rows, that number, the audit lines and the waiting names of the bytes in flight —, the automation keys: the list those bytes were made of —, and the vault\'s run list: what stands of the bytes in flight) declare it, and the door answers null for them', MEM);
  const dp = doorOf(files.map(([rel, t]) => (rel === 'src/user-todos.js' ? [rel, t + '\nfunction zzOwed(W, f) { return W.owed(f); }\n'] : [rel, t])));
  ok(dp['src/user-todos.js'] === 1 && byFile(dp) !== byFile(DOOR), 'C CONTROL (planted in a copy\'s text): a new caller of the door is red by its file', dp);
}


report();
