#!/usr/bin/env node
// test-progress-archive's IMPORT SCENES, MOVED VERBATIM TO THE HEAVY TIER (主开发 r13943, lane lg-store-writes): the configuration
// import (Backup & migrate) and the task-file import over the Activity log's archive — refused whole while an archive append is held
// or failing, answered at the exit's start, the import doors' belts and turns (B-0248 step 3 (c), B-574d S-groups' import doors). They
// drive the REAL route module (src/routes/persistence.js, a fresh module each), start REAL http servers with express and the route,
// spawn five child hubs one after another (the crash road's end, by measure), and patch the process (setTimeout counted during a
// stand-in's beginExit; an uncaughtException listener) — a server and child processes, heavy by the tier rule, and never side by side.
// Measured by a never-lined probe (27d988b19, machine 2, alone): 7.7 of the fast file's 11.7 s. Everything below is
// test-progress-archive.mjs's own text, in its order, but this head and the section's one head line: its prelude (lines 9 to 63) and
// its holdWriter copied whole, the scenes (its lines 377 to 843), and its own end (the copies' census, the summary). The children:
// each a node child of this suite, its home the suite's own (scratch's re-home: never a real home), its port the one its own listen(0)
// was given (never a number picked), ended by the handle this suite holds (its own kill method: no process.kill, the kill law at
// nought). The fast file pins that this one holds the scenes (§T there).
// Run: node scripts/test-progress-archive-imports.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';   // a control's edit through the one door (B-0248 step 3 (c) follow)
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = fs.readFileSync(path.join(repo, 'src/task-groups.js'), 'utf8');
const RC = require(path.join(repo, 'src/record-clear.js'));
const MUT = mutantCopies('progress-archive', repo);
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + JSON.stringify(e).slice(0, 600) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-parch-'));
let seq = 0;
const freshDir = () => { const d = path.join(tmpRoot, String(++seq)); fs.mkdirSync(d, { recursive: true }); return d; };
const patched = (from, to, tag) => { if (!SRC.includes(from)) throw new Error(`control anchor gone: ${tag}`); return MUT.load('src/task-groups.js', editAnchor(SRC, from, to, "src/task-groups.js"), tag); };
const REAL = require(path.join(repo, 'src/task-groups.js'));
const mk = (M = REAL, dir = freshDir()) => { const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {} }); const t = tg.create({ title: 'arch' }); return { tg, id: t.id, dir }; };
const archDir = (w) => path.join(w.dir, 'task-groups-archive', w.id);
const archLines = (w) => { try { return fs.readdirSync(archDir(w)).sort().flatMap((f) => fs.readFileSync(path.join(archDir(w), f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))); } catch { return []; } };
/** n entries written straight into the live list (the store's own shape), then one addProgress = the real overflow path */
const seed = (w, n, t0 = Date.UTC(2026, 8, 30, 23, 0), step = 60e3) => {
  const t = w.tg._state.tasks[w.id];
  t.progress = Array.from({ length: n }, (_, i) => ({ id: 'P-' + (0x100000 + i).toString(16), at: t0 + i * step, note: `note ${i}`, ...(i % 7 === 0 ? { detail: `detail ${i}` } : {}), session: i % 2 ? 'claude:a' : 'claude:b' }));
};
// B-0248 step 3 (c): the appends go through the process's store writer (its thread) — a leg lands them (and the trim's save) before it reads
const SW = require(path.join(repo, 'src/store-writer.js')).storeWriter();
const land = () => { for (let i = 0; i < 4; i++) SW.flushSync(); };
const monthKey = (at) => new Date(at).toISOString().slice(0, 7);
/** a crash between the append and the trim: `p` written straight into its month file while it is still live */
const crashDup = (w, p) => { fs.mkdirSync(archDir(w), { recursive: true }); fs.appendFileSync(path.join(archDir(w), monthKey(p.at) + '.ndjson'), JSON.stringify(p) + '\n'); };
// the belts of a clear of an entry still owed, as anchors for the controls (each belt alone holds; all three cut is red)
// B-574d S-groups: the clear's settle is its AWAIT (the months it rewrites) and, at the landing, the guard of a month flying again
const SETTLE_LINE = "    const due = [...months].map((m) => path.join(this._archiveRoot, id, m + '.ndjson'));";
const SETTLE_GUARD = "    if (archivableId(id) && months.size) { const flying = [...months.keys()].filter((m) => { const q = this._archQ.get(path.join(this._archiveRoot, id, m + '.ndjson')); return !!(q && q.flying); }); if (flying.length) throw ARCHIVE_BUSY('its write has not landed'); }";
const BELT = {
  snap: [['      q.ids.add(p.id); this._archQ.set(file, q);', '      q.ids.add(p.id); (q.snap || (q.snap = new Map())).set(p.id, { ...p }); this._archQ.set(file, q);'], ["    const live = new Map(((t && t.progress) || []).filter((p) => p && p.id).map((p) => [p.id, p]));", '    const live = q.snap || new Map();']],
  settle: [[SETTLE_LINE, '    const due = [];'], [SETTLE_GUARD, '    void 0;']],
  late: [['      for (const x of fly) { const p = byId.get(x.id); if (p && p.clearedAt && p.clearedAt !== x.clearedAt) this._archiveClear(', '      for (const x of []) { const p = byId.get(x.id); if (p && p.clearedAt && p.clearedAt !== x.clearedAt) this._archiveClear(']],
};
const cuts = (pairs, tag) => MUT.load('src/task-groups.js', pairs.reduce((src, [a, b]) => { if (src.split(a).length !== 2) throw new Error('control anchor gone: ' + tag); return editAnchor(src, a, b, "src/task-groups.js"); }, SRC), tag);
const walk = (w, limit = 100) => { const all = []; let before = null, pages = 0, r; do { r = w.tg.readProgress(w.id, { before, limit }); all.push(...r.entries); if (r.entries.length) before = r.entries[r.entries.length - 1].at; pages++; } while (r.more && pages < 500); return { all, pages }; };

// A HOLDING writer (a stand-in) keeps one append in flight: its thread took the bytes, the landing is the scene's.
const holdWriter = () => {
  const st = { owed: new Map(), flying: null };
  const writeOut = (file, o, bytes) => { if (bytes && typeof bytes === 'object' && 'append' in bytes) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.appendFileSync(file, bytes.append); } else if (bytes != null) fs.writeFileSync(file, bytes); if (o.onWritten) o.onWritten(true); };
  const W = { st, dirty: (f, o) => st.owed.set(f, o), forget: (f) => { st.owed.delete(f); }, durable: () => Promise.resolve(true),
    pending: (f) => st.owed.has(f) || !!(st.flying && st.flying.file === f),
    take: (f) => { const o = st.owed.get(f); st.owed.delete(f); st.flying = { file: f, o, bytes: o.produce() }; },   // the writer's thread took the bytes
    landFlying: () => { const x = st.flying; if (!x) return; st.flying = null; writeOut(x.file, x.o, x.bytes); },
    landLost: () => { const x = st.flying; if (!x) return; st.flying = null; if (x.o.onWritten) x.o.onWritten(true); },   // it lands in a REPLACED file's old copy: its bytes reach no file the store reads
    flushSync: (files) => { if (st.otherHeld) return { written: [], left: (files || [...st.owed.keys()]).map((file) => ({ file, why: 'the writer thread was still held by the storage (another store, a stand-in)' })) };
      if (st.flying && st.failNext && (!files || files.includes(st.flying.file))) { const x = st.flying; st.flying = null; st.failNext = false; if (x.o.onWritten) x.o.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); return { written: [], left: [{ file: x.file, why: 'the write failed (EDQUOT; 1 attempt)' }] }; }
      if (st.flying && (!files || files.includes(st.flying.file))) { if (st.holdPast) return { written: [], left: [{ file: st.flying.file, why: 'its write was still held by the storage after 10.0 s (a stand-in)' }] }; W.landFlying(); } const left = []; for (const f of files || [...st.owed.keys()]) { const o = st.owed.get(f); if (!o) continue; st.owed.delete(f); const b = o.produce();
        if (st.failOwed && b != null && f.endsWith('.ndjson')) { if (o.onWritten) o.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); left.push({ file: f, why: 'the write failed (EDQUOT; 1 attempt)' }); continue; }   // r2292: the storage keeps failing
        writeOut(f, o, b); } return { written: [], left }; } };
  // B-574d S-groups: a removal or a clear WAITS for a flight (the store's own word of its end, onWritten) within the writer's bound — this
  // stand-in's grace makes that bound 100 ms; and a flight may FAIL (onWritten(false), as the writer's thread answers a failed append)
  W.graceMs = 300;
  // B-574d, S-groups' import doors (主开发 r13005): the writer's NEXT write of a file asked NOW (durable, rank 0) — this stand-in writes an
  // owed MONTH at once (failing as its flushSync does under failOwed) and answers on its road; anything else answers true, as before
  W.durable = (f, o = {}) => {
    const answer = (ok) => { if (o && typeof o.answer === 'function') { try { o.answer(ok); } catch { } } return Promise.resolve(ok); };
    if (st.slowLanding && f && !String(f).endsWith('.ndjson')) return new Promise((r) => { setTimeout(() => r(answer(true)), st.slowLanding); });   // the store's own file lands after a short wait
  if (st.holdLanding && f && !String(f).endsWith('.ndjson')) return new Promise((r) => { setTimeout(() => { st.notDurable = { file: f, why: 'queued' }; r(answer(false)); }, Number(o && o.timeoutMs) || 100); });   // the store's own file HELD: its landing runs to the bound
    if (!f || !String(f).endsWith('.ndjson') || !st.owed.has(f)) return answer(true);
    if (st.otherHeld) { st.notDurable = { file: f, why: 'queued' }; return answer(false); }
    if (st.failPending) { st.notDurable = { file: f, why: 'failed', code: 'EDQUOT' }; return new Promise(() => { }); }   // r13240 (6): failed, retried past the bound
    const ob = st.owed.get(f); st.owed.delete(f); const b = ob.produce();
    if (st.failOwed && b != null) { st.notDurable = { file: f, why: 'failed', code: 'EDQUOT' }; if (ob.onWritten) ob.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); return answer(false); }
    writeOut(f, ob, b); return answer(true);
  };
  W.whyNotDurable = (f) => (st.notDurable && st.notDurable.file === f ? { why: st.notDurable.why, ...(st.notDurable.code ? { code: st.notDurable.code } : {}) } : null);
  W.exitStartedAt = () => (st.exiting ? 1 : null);   // the hub's stop begun (the writer's exitFlush)
  W.failFlying = () => { const x = st.flying; if (!x) return; st.flying = null; if (x.o.onWritten) x.o.onWritten(false, Object.assign(new Error('a stand-in'), { code: 'EDQUOT' })); };
  // 主开发 r13320 (1): the writer's exit hook — listeners once, synchronously, at the first beginExit; a late one at once (as the writer's)
  W.onExitBegin = (fn) => { if (st.exiting) { try { fn(); } catch { } return () => { }; } (st.exitFns || (st.exitFns = [])).push(fn); return () => { }; };
  // r13320 (1)'s law, READ: a listener only ANSWERS — what it asks while it runs (a store write, a durable, a timer armed, a module's
  // first load) is recorded by name in st.listenerAsked
  W.beginExit = () => { st.exiting = true; const asked = st.listenerAsked = [], d0 = W.dirty, du0 = W.durable, t0 = globalThis.setTimeout, m0 = new Set(Object.keys(require.cache));
    W.dirty = (f, o) => { asked.push(`dirty ${path.basename(String(f))}`); return d0(f, o); }; W.durable = (f, o) => { asked.push(`durable ${path.basename(String(f))}`); return du0(f, o); };
    globalThis.setTimeout = (...a) => { asked.push('a timer'); return t0(...a); };
    try { for (const fn of (st.exitFns || []).splice(0)) { try { fn(); } catch { } } }
    finally { W.dirty = d0; W.durable = du0; globalThis.setTimeout = t0; for (const k of Object.keys(require.cache)) if (!m0.has(k)) asked.push(`a first load of ${path.basename(k)}`); } };
  return W;
};
console.log('⑦ the import doors over the archive (moved from test-progress-archive): a configuration import and a task-file import, refused whole while an append is held or failing, answered at the exit\'s start');

// r2104 THE MUST: THE CONFIGURATION IMPORT (Backup & migrate) is refused WHOLE before any section is applied — the ROUTE driven (src/routes/
// persistence.js on a fake app): a bundle with settings and Task Groups, imported while an Activity-log append is held past its bound
const PRS = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
const configImport = async (Pmod, tag, mode = 'held') => {
  const D = freshDir(); fs.writeFileSync(path.join(D, 'settings.json'), JSON.stringify({ language: 'en' }));
  const W = holdWriter(); const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir: D };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  Pmod.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => null, getMounts: () => [], getTasks: () => tg, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  const door = (p) => Pmod.router.stack.find((l) => l.route && l.route.path === p && l.route.methods.post).route.stack[0].handle;
  const call = (p, body) => new Promise((resolve) => { const out = { status: 200 }; const res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, get() { return undefined; }, json(o) { out.body = o; resolve(out); this.end(); }, send(o) { out.body = o; resolve(out); this.end(); }, end() { resolve(out); } };   // json/send end the answer, as express's do (an import's turn ends with it — B-574d)
    try { door(p)({ body, headers: { 'sec-fetch-site': 'same-origin' }, query: {}, params: {}, app: { locals: {} }, socket: {} }, res, () => resolve(out)); } catch (e) { out.status = 'threw'; out.code = e && e.code; resolve(out); } });
  const ex = await call('/api/config/export', { sections: ['settings', 'tasks'] });
  const file = ex.body; if (file && file.sections && file.sections.settings) file.sections.settings = { ...file.sections.settings, language: 'ja' };
  tg.addProgress(g.id, { note: 'one more' }); if (mode === 'failing') W.st.failOwed = true; else { W.take(path.join(archDir(w), '2026-09.ndjson')); W.st.holdPast = true; }   // an append held past its bound — or (r2292) an owed one whose write keeps failing
  let flushes = 0; const f0 = W.flushSync; W.flushSync = (...a) => { flushes++; return f0(...a); };   // B-574d: the import's waits are AWAITED — no synchronous flush meanwhile
  const im = await call('/api/config/import', { file, sections: ['settings', 'tasks'], includeSensitive: [] });
  W.flushSync = f0;
  land(); W.st.holdPast = false; W.st.failOwed = false; W.landFlying();
  const again = await call('/api/config/export', { sections: ['settings'] });
  return { exported: ex.status, hadSettings: !!(ex.body && ex.body.sections && ex.body.sections.settings), status: im.status, code: (im.body && im.body.code) || im.code || null, applied: (im.body && im.body.applied) || null, flushes, language: again.body && again.body.sections && again.body.sections.settings && again.body.sections.settings.language };
};
{ const r = await configImport(require(path.join(repo, 'src/routes/persistence.js')), 'real');
  check('THE MUST: a configuration import while an Activity-log append is held past its bound is refused WHOLE by name (409 EVSARCHIVEBUSY), and NO section is applied (the settings stay as they were) — its waits AWAITED, no synchronous flush (B-574d)', r.exported === 200 && gateOf(r.hadSettings) && r.status === 409 && r.code === 'EVSARCHIVEBUSY' && !r.applied && r.flushes === 0 && r.language === 'en', r); }
{ const BUSY = "      if (T && typeof T.importArchiveSettled === 'function') { T.importArchiveSettled(guard((err) => {";   // B-574d: the whole refusal is the AWAITED settle
  const r = await configImport(MUT.load('src/routes/persistence.js', anchored(PRS, BUSY, "      if (false) { T.importArchiveSettled(guard((err) => {", 'import-busy-cut'), 'import-busy-cut'), 'red');
  check('CONTROL (a copy of the route without the whole refusal): the settings are applied first and the Task Groups refused after them — the import is HALF applied (red; the tasks line\'s belt names what was applied)', r.language === 'ja' && r.code === 'EVSARCHIVEBUSY' && gateOf(Array.isArray(r.applied)) && r.applied.length > 0, r); }

{ const PR = path.join(repo, 'src/routes/persistence.js'); delete require.cache[require.resolve(PR)];   // a fresh module: its router is module-level — a second setup's routes would sit behind the first's
  const r = await configImport(require(PR), 'real-failing', 'failing');
  check('r2292: a configuration import while an OWED archive write keeps failing is refused WHOLE by name (503 EVSARCHIVEFAILING), and NO section is applied', r.status === 503 && r.code === 'EVSARCHIVEFAILING' && !r.applied && r.language === 'en', r); }
{ const BUSY = "      if (T && typeof T.importArchiveSettled === 'function') { T.importArchiveSettled(guard((err) => {";   // B-574d: the whole refusal is the AWAITED settle
  const BELT_LINE = "if (e && (e.code === 'EVSARCHIVEBUSY' || e.code === 'EVSARCHIVEFAILING')) return afterAllG(";   // r13240 (2): the belt's guarded answer
  const r = await configImport(MUT.load('src/routes/persistence.js', anchored(anchored(PRS, BUSY, "      if (false) { T.importArchiveSettled(guard((err) => {", 'import-busy-cut2'), BELT_LINE, 'if (false) return afterAllG(', 'import-busy-belt-cut'), 'import-busy-belt-cut'), 'red2');
  check('CONTROL (a copy without the whole refusal AND without the belt — the release): the refusal reaches no answer of its own (the throw\'s 500 — the release left the route unanswered; B-574d\'s guard answers it, and since r13240 (5) with what was applied), never the refusal\'s own 409, after the settings were applied — red', (r.status === 'threw' || r.status === 500) && r.code === 'EVSARCHIVEBUSY' && r.language === 'ja', r); }

// ── ⑥b B-574d, S-groups' IMPORT DOORS (主开发 r13001 / r13005) — the config route driven on a fake app, the archive's append ON ITS WAY
// (not held past its bound: the import's settle WAITS for its landing, off the loop). (A) THE HOLD ASKED AGAIN AT ITS USE: the Task Groups
// store becomes HELD UNREAD while the import waits — once the append lands, the import refuses by the store's own code and applies NOTHING;
// red: the route's answer taken before the wait (the settings applied over a held store). (B) ONE IMPORT AT A TIME: a second import waits
// behind the first — its settle is asked only after the first one's answer; red: no turn (both wait at once). (C) THE STOP INSIDE THE WAIT:
// the first import's flight fails while the hub stops — the one waiting is answered NOT LANDED (EVSIMPORTSTOPPED), nothing of it applied;
// red: a turn that ignores the stop (it imports during the exit)
const importRoad = async (Pmod, tag, scene, extra = {}) => {   // extra: more of the route's setup (r13240 (7): a prices stand-in)
  const D = freshDir(); fs.writeFileSync(path.join(D, 'settings.json'), JSON.stringify({ language: 'en' }));
  const W = holdWriter(); const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'arch' }); const w = { tg, id: g.id, dir: D };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  Pmod.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => null, getMounts: () => [], getTasks: () => tg, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { }, ...extra });
  const door = (p) => Pmod.router.stack.filter((l) => l.route && l.route.path === p && l.route.methods.post).pop().route.stack[0].handle;
  let order = 0;
  const call = (p, body, o = {}) => new Promise((resolve) => { const out = { status: 200, n: 0 }; let thrown = false; const res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, get() { return undefined }, json(x) { if (o.throwOnce && !thrown && !(x && x.code === 'import_failed')) { thrown = true; throw Object.assign(new Error('a stand-in throw in the answer'), { code: 'ESTANDIN' }); } out.n++; out.body = x; out.at = ++order; resolve(out); this.end(); }, send(x) { out.n++; out.body = x; resolve(out); this.end(); }, end() { resolve(out); } };   // json/send end the answer (an import's turn ends with it); r13320: answers counted, a throw once on demand
    try { door(p)({ body, headers: { 'sec-fetch-site': 'same-origin', ...(o.headers || {}) }, query: {}, params: {}, app: { locals: {} }, socket: {} }, res, () => resolve(out)); } catch (e) { out.status = 'threw'; out.code = e && e.code; resolve(out); } });
  const ex = await call('/api/config/export', { sections: ['settings', 'tasks'] });
  const fileOf = (language) => ({ ...ex.body, sections: { ...ex.body.sections, settings: { ...ex.body.sections.settings, language } } });
  tg.addProgress(g.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));   // an append ON ITS WAY: the import's settle waits for it
  const asks = []; const s0 = tg.importArchiveSettled.bind(tg); tg.importArchiveSettled = (a) => { asks.push(order); return s0(a); };   // when each import's settle is asked (by answers so far)
  const out = await scene({ tg, W, call, fileOf, asks, D, settled: () => new Promise((r) => setImmediate(r)) });
  await Pmod.router.settingsSettled('language');   // a change of the settings is in force once it is on the disk (row B-574d): what an import applied is read behind its landing, never in the step before it
  const again = await call('/api/config/export', { sections: ['settings'] });
  return { ...out, language: again.body && again.body.sections && again.body.sections.settings && again.body.sections.settings.language };
};
const PR6 = path.join(repo, 'src/routes/persistence.js');
const freshRoute = (mod) => { if (!mod) { delete require.cache[require.resolve(PR6)]; return require(PR6); } return mod; };
const heldMid = async ({ tg, W, call, fileOf }) => {
  const p = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  tg._unread = { file: 'task-groups.json', code: 'EIO' };   // the store becomes HELD UNREAD while the import waits for the append
  W.landFlying();   // the append lands: the settle answers, the import goes on to its hold read AGAIN
  const im = await p; delete tg._unread;
  return { status: im.status, code: (im.body && im.body.code) || im.code || null };
};
{ const r = await importRoad(freshRoute(), 'held-mid', heldMid);
  check('⑥b (A) the Task Groups store held UNREAD while the import waited for its archive: once the append lands the import refuses by the store\'s own code (503 TASK_GROUPS_UNREAD) and applies NOTHING (the settings stay)', r.status === 503 && r.code === 'TASK_GROUPS_UNREAD' && verdictOf(r.language === 'en'), r); }
{ const REASK = "      // r13005 (2): ASKED AGAIN AT THEIR USE — the store held, and the engine and spend rows judged against the settings as they are now\n      { const held = tasksHeld(); if (held) return res.status(503).json({ error: held, code: 'TASK_GROUPS_UNREAD' }); }\n";
  const r = await importRoad(MUT.load('src/routes/persistence.js', anchored(PRS, REASK, '', 'import-hold-not-reasked'), 'import-hold-not-reasked'), 'held-mid-red', heldMid);
  check('⑥b (A) RED (the answer taken before the wait): the settings are applied over a HELD store, the import stopped only at the Task Groups', verdictOf(r.language === 'ja'), r); }
const twoImports = async ({ W, call, fileOf, asks, settled }) => {
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings', 'tasks'], includeSensitive: [] });
  await settled(); const asksBefore = asks.length;
  W.landFlying();   // the first import's append lands
  const A = await a, B = await b;
  return { asksBefore, asks: asks.slice(), A: { status: A.status, at: A.at }, B: { status: B.status, at: B.at } };
};
{ const r = await importRoad(freshRoute(), 'two', twoImports);
  check('⑥b (B) ONE IMPORT AT A TIME: a second import waits behind the first — only the first one\'s settle is asked while its append flies; the second\'s after the first one\'s answer; both answered, applied whole one after the other (the second\'s settings stand)', r.asksBefore === 1 && r.A.status === 200 && r.B.status === 200 && r.A.at < r.B.at && r.asks[1] >= r.A.at && verdictOf(r.language === 'zh'), r); }
{ const r = await importRoad(MUT.load('src/routes/persistence.js', anchored(PRS, "    if (TG && typeof TG.importTurn === 'function') {", '    if (false) {', 'import-no-turn'), 'import-no-turn'), 'two-red', twoImports);
  check('⑥b (B) RED (no turn): the second import\'s settle is asked while the first one still waits — two imports act at once', verdictOf(r.asksBefore === 2), r); }
const stopMid = async ({ W, call, fileOf }) => {
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings', 'tasks'], includeSensitive: [] });
  W.st.exiting = true;   // the hub's stop begins
  W.failFlying();   // the first import's append is not written (its flight fails): its settle refuses — its answer ends its turn
  const A = await a, B = await b;
  W.st.exiting = false;
  return { A: { status: A.status, code: A.body && A.body.code }, B: { status: B.status, code: B.body && B.body.code } };
};
{ const r = await importRoad(freshRoute(), 'stop', stopMid);
  check('⑥b (C) THE STOP INSIDE THE WAIT: the first import refused (its append not written), and the one waiting behind it answered NOT LANDED (503 EVSIMPORTSTOPPED) — nothing of it applied (the settings stay)', r.A.status === 503 && r.A.code === 'EVSARCHIVEFAILING' && r.B.status === 503 && r.B.code === 'EVSIMPORTSTOPPED' && verdictOf(r.language === 'en'), r); }
{ const TG_SRC = fs.readFileSync(path.join(repo, 'src/task-groups.js'), 'utf8');
  const IGNORE = MUT.load('src/task-groups.js', anchored(TG_SRC, '      if (exiting()) { for (const job of q.waiting.splice(0)) { if (job.timer) { clearTimeout(job.timer); job.timer = null; } try { job.stopped(IMPORT_STOPPED()); } catch { } } return; }', '', 'import-turn-ignores-stop'), 'import-turn-ignores-stop');
  const r = await importRoad(freshRoute(), 'stop-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, IGNORE.TaskGroupManager.prototype); return stopMid(ctx); });
  check('⑥b (C) RED (a turn that ignores the stop): the waiting import acts during the exit — its settings applied', verdictOf(r.language === 'zh'), r); }

// ⑥b (D) A TURN ALWAYS ENDS (主开发 r13033 (1)): an import whose wait runs to its BOUND still ends its turn at its answer, and the import
// behind it then acts — (D1) the archive's settle at its bound (the append on its way never lands): 409; (D2) the groups' landing at its
// bound (the store's own file held): 503 not on disk; each time the second import (settings only) acts after it and lands. RED (a turn
// that never ends — its end call taken away): the second import stays waiting behind the first after its answer, judged by the turn's
// own state (busy, one waiting) — never by a clock
const turnScene = (which, { judgeStuck = false } = {}) => async ({ tg, W, call, fileOf }) => {
  if (which === 'landing') { W.landFlying(); W.st.holdLanding = true; }   // nothing owed to the archive; the groups' landing held to its bound
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings'], includeSensitive: [] });
  const A = await a; W.st.holdLanding = false;
  await new Promise((r) => setImmediate(r));
  const turn = { busy: !!(tg._imports && tg._imports.busy), waiting: tg._imports ? tg._imports.waiting.length : -1 };
  if (judgeStuck) return { A: { status: A.status, code: A.body && A.body.code, at: A.at }, turn };
  const B = await b;
  return { A: { status: A.status, code: A.body && A.body.code, notOnDisk: !!(A.body && A.body.notOnDisk), at: A.at }, B: { status: B.status, at: B.at }, turn };
};
{ const r = await importRoad(freshRoute(), 'turn-archive', turnScene('archive'));
  check('⑥b (D1) A TURN ALWAYS ENDS: the archive\'s settle runs to its bound (409 EVSARCHIVEBUSY) — its turn ends at that answer and the import behind it acts (200, its settings stand)', r.A.status === 409 && r.A.code === 'EVSARCHIVEBUSY' && r.B.status === 200 && r.B.at > r.A.at && verdictOf(r.language === 'zh'), r); }
{ const r = await importRoad(freshRoute(), 'turn-landing', turnScene('landing'));
  check('⑥b (D2) A TURN ALWAYS ENDS: the groups\' landing runs to its bound (503, not on disk) — its turn ends at that answer and the import behind it acts (200, its settings stand)', r.A.status === 503 && r.A.notOnDisk === true && r.B.status === 200 && r.B.at > r.A.at && verdictOf(r.language === 'zh'), r); }
{ const END = "if (!fired) { fired = true; try { done(); } catch { /* the turn's own end */ } }";
  const NOEND = MUT.load('src/routes/persistence.js', anchored(PRS, END, 'if (!fired) { fired = true; }', 'import-turn-never-ends'), 'import-turn-never-ends');
  const r = await importRoad(NOEND, 'turn-red', turnScene('archive', { judgeStuck: true }));
  check('⑥b (D) RED (a turn that never ends — its end call taken away): after the first import\'s answer the turn stays busy — the second import never acts (it waits behind it, or its own bound refuses it 409 EVSIMPORTBUSY, r13320 (4))', r.A.status === 409 && verdictOf(r.turn.busy === true), r); }

// ── ⑥c THE IMPORT DOORS' REQUIRED FOLLOW (主开发 r13240 / r13320): THE EXIT'S START ANSWERS EVERY IMPORT; A TURN ALWAYS ENDS; THE WAIT
// FOR A TURN IS BOUNDED; FAILING SAID AT THE BOUND. On importRoad's stand-in writer (its onExitBegin as the writer's: once, at beginExit)
const TGS6 = fs.readFileSync(path.join(repo, 'src/task-groups.js'), 'utf8');
const tgCopy = (from, to, tag) => MUT.load('src/task-groups.js', anchored(TGS6, from, to, tag), tag);
const NOHOOK = tgCopy("    if (W && typeof W.onExitBegin === 'function' && !(q.hookedOn || (q.hookedOn = new WeakSet())).has(W)) { q.hookedOn.add(W); W.onExitBegin(() => this._importsAtExit()); }   // r13333 (7): kept by writer\n", '', 'import-no-exit-hook');
const sleep6 = (ms) => new Promise((z) => setTimeout(z, ms));
const tick6 = () => new Promise((r) => setImmediate(r));
const gidOf = (tg) => Object.keys(tg._state.tasks)[0];
// (1a) a month that lands in the exit's pass; (1b) a holder on its own timer at the stop — each answered at the exit's start
const exitHold = (land) => async ({ W, call, fileOf }) => {
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  await tick6();
  W.beginExit();             // the exit's start: the holder (nothing applied yet) is answered at once
  if (land) W.landFlying();  // its month lands in the exit's pass — the settle answers a stopped turn: nothing applied
  const A = await a; await sleep6(150);   // past every bound of the stand-in: a second answer would show
  W.st.exiting = false;
  return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, n: A.n, asked: (W.st.listenerAsked || ['no exit']).join() };
};
{ const r = await importRoad(freshRoute(), 'exit-month', exitHold(true));
  check('⑥c (1a) THE EXIT\'S START answers the import holding the turn (nothing applied yet) 503 EVSIMPORTSTOPPED ONCE — its month landing in the exit\'s pass applies NOTHING (the settings stay); its listener only ANSWERED (no store write, no durable, no timer, no module\'s first load — r13320 (1))', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && !r.applied && r.n === 1 && r.language === 'en' && r.asked === '', r); }
{ const r = await importRoad(freshRoute(), 'exit-month-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOHOOK.TaskGroupManager.prototype); return exitHold(true)(ctx); });
  check('⑥c (1a) RED (no hook at the exit\'s start): the month landing in the exit\'s pass lets the import apply its sections during the exit', verdictOf(r.language === 'ja'), r); }
{ const r = await importRoad(freshRoute(), 'exit-timer', exitHold(false));
  check('⑥c (1b) a holder waiting on its own timer at the stop is answered at the exit\'s start (503 EVSIMPORTSTOPPED), never left to a timer no exit runs', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && r.n === 1, r); }
{ const r = await importRoad(freshRoute(), 'exit-timer-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOHOOK.TaskGroupManager.prototype); return exitHold(false)(ctx); });
  check('⑥c (1b) RED (no hook): the holder is answered only by its own bound\'s timer (409) — at a real exit no timer turn comes: no answer', verdictOf(r.code !== 'EVSIMPORTSTOPPED'), r); }
// r13320 (1)'s law READ (the import's listener only answers — (1a) above: nothing asked): the recorder's own control — a listener that
// writes a store, asks a durable and arms a timer is seen asking all three (else (1a)'s «nothing asked» would read nothing)
{ const W = holdWriter(); W.onExitBegin(() => { W.dirty('/nowhere/x.json', { produce: () => 'x' }); W.durable('/nowhere/y.json'); clearTimeout(setTimeout(() => { }, 1)); }); W.beginExit(); W.st.exiting = false;
  const asked = (W.st.listenerAsked || []).join();
  check('⑥c (r13320 (1)) THE LISTENER LAW\'s RECORDER, its control: a listener that asks a store write, a durable and a timer is seen asking each (so (1a)\'s «nothing asked» is a reading)', asked === 'dirty x.json,durable y.json,a timer', asked); }
// (1c) a holder that already APPLIED sections when the exit begins answers ONCE what it applied (主开发 r13320 (3))
{ const r = await importRoad(freshRoute(), 'exit-applied', async ({ W, call, fileOf }) => {
    W.landFlying(); W.st.holdLanding = true;   // nothing owed: the import applies at once, then waits for its groups' landing
    const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
    await tick6(); W.beginExit();
    const A = await a; await sleep6(250); W.st.exiting = false; W.st.holdLanding = false;
    return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, error: A.body && A.body.error, n: A.n, asked: (W.st.listenerAsked || ['no exit']).join() }; });
  check('⑥c (1c) a holder that had APPLIED sections when the exit began answers ONCE what it applied — 503 EVSIMPORTSTOPPED with applied and «VibeSpace was stopping before this import finished» (r13322 (a)); its landing\'s later answer says nothing', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && Array.isArray(r.applied) && r.applied.includes('settings') && /stopping before this import finished/.test(r.error || '') && r.n === 1, r); }
// (1d) r13320 (3): a holder whose only applied part is a SENSITIVE store (the mounts — the person's own import, its landing held) answers at
// the exit's start what it applied, never «nothing applied». RED: a copy whose sensitive stores are pushed to the list without marking
// the turn applied (the follow's first build: an import of the mounts alone was answered «nothing of it applied»)
{ const PP = ['four', 'words', 'joined'].join('-');   // the export's passphrase (built at the run)
  const mountsOf = () => { const m = { got: [], held: null }; m.api = { exportBundle: () => ({ mounts: [{ id: 'm-0001', name: 'a share' }] }), importBundle: (b) => { m.got.push(b); }, whenSaved: (_x, cb) => { m.held = cb; } }; return m; };
  const sensScene = async (Pmod, tag) => { const m = mountsOf();
    const r = await importRoad(Pmod, tag, async ({ W, call }) => {
      W.landFlying();   // nothing owed: the import goes on at once
      const ex = await call('/api/config/export', { sections: [], includeSensitive: ['mounts'], passphrase: PP });
      const a = call('/api/config/import', { file: ex.body, sections: [], includeSensitive: ['mounts'], passphrase: PP });
      for (let k = 0; k < 100 && !m.held; k++) await tick6();   // the mounts applied, their landing held
      W.beginExit();
      const A = await a; await sleep6(150); W.st.exiting = false;
      return { exported: !!(ex.body && ex.body.sensitive), status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, error: A.body && A.body.error, n: A.n, got: m.got.length };
    }, { getMounts: () => m.api });
    return r; };
  const r = await sensScene(freshRoute(), 'exit-sensitive');
  check('⑥c (1d) a holder whose only applied part is a SENSITIVE store (the mounts, their landing held) answers at the exit\'s start ONCE what it applied — 503 EVSIMPORTSTOPPED, applied [mounts], «VibeSpace was stopping before this import finished»', r.exported && r.got === 1 && r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && Array.isArray(r.applied) && r.applied.join() === 'mounts' && /stopping before this import finished/.test(r.error || '') && r.n === 1, r);
  const NODID = MUT.load('src/routes/persistence.js', anchored(PRS, "      const did = (what) => { applied.push(what); appliedHere.push(what); turn.applied = true; };", "      const did = (what) => { applied.push(what); };", 'import-sensitive-unmarked'), 'import-sensitive-unmarked');
  const x = await sensScene(NODID, 'exit-sensitive-red');
  check('⑥c (1d) RED (the sensitive stores not marked applied): the mounts applied, yet the exit\'s answer says nothing of them', x.got === 1 && verdictOf(!(Array.isArray(x.applied) && x.applied.includes('mounts'))), x); }
// (1e) r13322 (b): a holder that APPLIED something and was handed NO atExit is answered the part words through stopped (an empty list: it
// named none) — never «nothing of this import was applied». RED: the turn's end as first built (no atExit ⇒ the «nothing applied» words)
{ const noAtExit = (M) => { const W = holdWriter(), D = freshDir(); const tg = new M.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W });
    let got = null, n = 0; tg.importTurn((done, turn) => { turn.applied = true; /* it waits: its landing never comes */ }, (err) => { got = err; n++; });
    W.beginExit(); W.st.exiting = false;
    return { n, code: got && got.code, part: !!(got && got.part), words: got && got.message, applied: got && got.applied }; };
  const r = noAtExit(REAL);
  check('⑥c (1e) r13322 (b): a holder that applied something and was handed no atExit is answered ONCE the part words through stopped (EVSIMPORTSTOPPED, «before this import finished», an empty list) — never «nothing applied»', r.n === 1 && r.code === 'EVSIMPORTSTOPPED' && r.part && /before this import finished/.test(r.words || '') && Array.isArray(r.applied) && r.applied.length === 0, r);
  const OLDEND = tgCopy("    try { if (!h.turn.applied) h.stopped(IMPORT_STOPPED()); else if (typeof h.atExit === 'function') h.atExit(IMPORT_PART); else h.stopped(IMPORT_PART([])); } catch { }\n", "    try { if (h.turn.applied && typeof h.atExit === 'function') h.atExit(IMPORT_PART); else h.stopped(IMPORT_STOPPED()); } catch { }\n", 'import-part-no-atexit');
  const x = noAtExit(OLDEND);
  check('⑥c (1e) RED (the end as first built): the applied holder with no atExit is told «nothing of this import was applied»', verdictOf(/nothing of this import was applied/.test(x.words || '')), x); }
// (1f) r13333 (1): A STORE SET ASIDE IS SAID at the exit too — a DAMAGED bookmarks.json the person's import set aside first (kept whole
// under a dated name), then applied; the exit's start answers the holder: its part answer carries setAside (the page appends its
// existing sentence). RED: a copy whose exit answers drop it (the follow as first built: a store moved aside and nothing says so)
const PAGE6 = { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1' };   // the owner's page (the person verdict: the damaged door's own)
const asideScene = (Pmod, tag) => importRoad(Pmod, tag, async ({ W, call, fileOf, D }) => {
  W.landFlying(); W.st.holdLanding = true;   // nothing owed: the import applies at once, then waits for its stores' landing
  fs.writeFileSync(path.join(D, 'bookmarks.json'), 'not a list {');   // DAMAGED: the person's whole replace sets it aside first
  const file = fileOf('ja'); file.sections = { ...file.sections, bookmarks: [] };
  const a = call('/api/config/import', { file, sections: ['settings', 'tasks', 'bookmarks'], includeSensitive: [] }, { headers: PAGE6 });   // the groups' landing held: it waits there
  await tick6(); W.beginExit();
  const A = await a; await sleep6(250); W.st.exiting = false; W.st.holdLanding = false;
  return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, setAside: (A.body && A.body.setAside) || null, n: A.n,
    kept: fs.readdirSync(D).filter((x) => x.startsWith('bookmarks') && x !== 'bookmarks.json').length };
});
{ const r = await asideScene(freshRoute(), 'exit-aside');
  check('⑥c (1f) r13333 (1): a stop after the import SET A DAMAGED STORE ASIDE — the exit\'s part answer says it (setAside: bookmarks.json, kept whole under a dated name), once', r.status === 503 && r.code === 'EVSIMPORTSTOPPED' && Array.isArray(r.applied) && r.applied.includes('bookmarks') && Array.isArray(r.setAside) && r.setAside.some((x) => /bookmarks\.json/.test(x)) && r.kept >= 1 && r.n === 1, r);
  const PRSA = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
  const NOASIDE = MUT.load('src/routes/persistence.js', anchored(PRSA, "    const asideNow = () => { const a = asideOf.get(req) || []; return a.length ? { setAside: a.slice() } : {}; };", '    const asideNow = () => ({});', 'import-exit-no-aside'), 'import-exit-no-aside');
  const x = await asideScene(NOASIDE, 'exit-aside-red');
  check('⑥c (1f) RED (the exit\'s answers without setAside): the store was moved aside and the answer says nothing of it', x.kept >= 1 && verdictOf(x.setAside === null), x); }
// (4) r13333 (4), as asked by r13320 (1): with an import WAITING — the import doors' OWN listener on the REAL writer — the exit's first
// write is still the person's act (its rank-0 pass's first), and both imports were answered at the exit's start, before that pass
{ const SWM = require(path.join(repo, 'src/store-writer.js')), D = freshDir(), said = [];
  const Wr = SWM.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } } });
  try {
    const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: Wr }); Wr.flushSync();   // nothing of the scene's own setup owed
    const answers = [];
    tg.importTurn(() => { /* the holder waits: its landing never comes */ }, (err) => answers.push(`holder ${err && err.code}`));
    tg.importTurn(() => { answers.push('the second ran'); }, (err) => answers.push(`waiting ${err && err.code}`));
    const act = path.join(D, 'acts.json');
    Wr.dirty(act, { name: 'acts.write', produce: () => '{"act":1}', rank: 0, urgent: true, debounceMs: 0 });   // a person's act, owed at the stop
    Wr.beginExit();
    const atBegin = answers.slice();
    const r0 = Wr.exitFlush({ only: 'rank0' }); Wr.exitFlush({ debtMs: 0 });
    const r = { atBegin: atBegin.join(' · '), first: r0.written[0] || null, rank0: r0.written.join(','), onDisk: fs.existsSync(act) };
    check('⑥c (4) r13333 (4): with an import WAITING (the import doors\' own listener on the real writer), both imports answered at the exit\'s start (503 EVSIMPORTSTOPPED) and the exit\'s first write is still the person\'s act', r.atBegin === 'waiting EVSIMPORTSTOPPED · holder EVSIMPORTSTOPPED' && r.first === 'acts.write' && r.onDisk, r);
  } finally { try { Wr.stop(); } catch { } }
}
// (2) THE BELT: a throw inside a final answer callback (afterAll's, on the writer's road: the bookmarks' landing answered by a timer) is
// answered (500 by its words, with what was applied) and the turn ENDS — the next import acts. RED: that callback outside the guard
const beltScene = (absorb) => async ({ W, call, fileOf }) => {
  W.landFlying(); W.st.holdLanding = true;   // the bookmarks' landing answers from a timer: outside every synchronous run of the route
  const f = fileOf('ja'); f.sections.bookmarks = [];
  let swallowed = null; const onUE = (e) => { swallowed = e && e.code; };
  if (absorb) process.on('uncaughtException', onUE);
  const a = call('/api/config/import', { file: f, sections: ['settings', 'bookmarks'], includeSensitive: [] }, { throwOnce: true });
  await sleep6(200); W.st.holdLanding = false;
  const b = Promise.race([call('/api/config/import', { file: fileOf('zh'), sections: ['settings'], includeSensitive: [] }), sleep6(5000).then(() => ({ status: 'waiting' }))]);   // no leg waits this out: it acts, or its own bound refuses it
  const A = await Promise.race([a, sleep6(50).then(() => ({ status: 'unanswered' }))]), B = await b;
  if (absorb) process.removeListener('uncaughtException', onUE);
  return { A: { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied }, B: { status: B.status }, swallowed };
};
{ const r = await importRoad(freshRoute(), 'belt', beltScene(false));
  check('⑥c (2) A TURN ALWAYS ENDS — a throw inside afterAll\'s final answer (the writer\'s road) is answered 500 by its words with what was applied, and the import behind it acts (200)', r.A.status === 500 && r.A.code === 'ESTANDIN' && Array.isArray(r.A.applied) && r.A.applied.includes('settings') && r.B.status === 200, r); }
{ const PRS6 = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
  const UNGUARDED = MUT.load('src/routes/persistence.js', anchored(PRS6, '    const afterAllG = (holds, answer) => afterAll(holds, guardedAnswer(answer));\n', '    const afterAllG = (holds, answer) => afterAll(holds, (...a) => (turn.stopped ? undefined : answer(...a)));\n', 'import-belt-off'), 'import-belt-off');
  const r = await importRoad(UNGUARDED, 'belt-red', beltScene(true));
  check('⑥c (2) RED (the final answer outside the guard): the throw escapes on the writer\'s road, the first import is never answered and the turn stays open — the next import never acts (refused 409 EVSIMPORTBUSY at its bound, r13320 (4))', verdictOf(r.A.status === 'unanswered' && r.B.status !== 200), r); }
// (4) THE WAIT FOR A TURN IS BOUNDED (the writer's synchronous bound — the stand-in's 100 ms): a second import that waits past it is refused
// 409 EVSIMPORTBUSY, nothing of it applied. RED: no bound — it waits, then acts after the first
const busyScene = async ({ W, call, fileOf }) => {
  W.st.holdLanding = true; setTimeout(() => W.landFlying(), 80);   // the first holds ~180 ms: its month at 80 ms, then its groups' landing 100 ms
  const a = call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  const b = call('/api/config/import', { file: fileOf('zh'), sections: ['settings'], includeSensitive: [] });
  const B = await b, A = await a; await sleep6(150); W.st.holdLanding = false;
  return { A: { status: A.status }, B: { status: B.status, code: B.body && B.body.code } };
};
{ const r = await importRoad(freshRoute(), 'busy', busyScene);
  check('⑥c (4) THE WAIT FOR A TURN IS BOUNDED: the import that waited past the writer\'s bound is refused 409 EVSIMPORTBUSY, nothing of it applied (the first one\'s settings stand)', r.B.status === 409 && r.B.code === 'EVSIMPORTBUSY' && r.language === 'ja', r); }
{ const NOBOUND = tgCopy("      job.timer = setTimeout(() => { job.timer = null; const i = q.waiting.indexOf(job); if (i < 0) return; q.waiting.splice(i, 1); try { stopped(IMPORT_BUSY()); } catch { } }, bound);\n      job.timer.unref?.();\n", '', 'import-turn-unbounded');
  const r = await importRoad(freshRoute(), 'busy-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOBOUND.TaskGroupManager.prototype); return busyScene(ctx); });
  check('⑥c (4) RED (no bound): the second import waits past it and acts after the first — its settings applied', verdictOf(r.B.status === 200 && r.language === 'zh'), r); }
// (6) FAILING AT THE BOUND by the writer's own record: an owed month whose write FAILED and is retried past the bound (its durable never
// answers in the wait) — 503 EVSARCHIVEFAILING, never «still being written». RED: the bound says BUSY (409)
const failBound = async ({ tg, W, call, fileOf }) => {
  W.landFlying(); tg.addProgress(gidOf(tg), { note: 'owed again' }); W.st.failPending = true;
  const A = await call('/api/config/import', { file: fileOf('ja'), sections: ['settings', 'tasks'], includeSensitive: [] });
  W.st.failPending = false;
  return { status: A.status, code: A.body && A.body.code, error: A.body && A.body.error };
};
{ const r = await importRoad(freshRoute(), 'fail-bound', failBound);
  check('⑥c (6) AT THE BOUND a write the writer\'s own record calls FAILED is said FAILING (503 EVSARCHIVEFAILING), nothing applied', r.status === 503 && r.code === 'EVSARCHIVEFAILING' && r.language === 'en', r); }
{ const NOFAILWORD = tgCopy("      for (const f of still) { const q = this._archQ.get(f); let n = null; try { n = typeof W.whyNotDurable === 'function' ? W.whyNotDurable(f) : null; } catch { n = null; } if (q.failWhy || (n && n.why === 'failed')) { tell(ARCHIVE_FAILING(q.failWhy || String((n && n.code) || 'an error'))); return; } }\n", '', 'import-bound-no-fail-word');
  // importRoad's own wrapper of importArchiveSettled is bound to the REAL method — the copy's settle must be the one asked
  const r = await importRoad(freshRoute(), 'fail-bound-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOFAILWORD.TaskGroupManager.prototype); delete ctx.tg.importArchiveSettled; return failBound(ctx); });
  check('⑥c (6) RED (the bound reads no record): a failing storage said «still being written» (409 EVSARCHIVEBUSY)', verdictOf(r.code === 'EVSARCHIVEBUSY'), r); }

// ⑥c (7) THE PRICES' HOLD READ AGAIN after the groups' wait (r13005 (2)): a hold that appears while the groups land stops the import at
// the pricing section — 503 prices_unread naming what was applied, the prices never set. RED: the re-read taken away (the prices set)
const pricesUH = () => { const uh = { held: false, set: 0, pricesHeld: () => uh.held, pricesWords: () => 'the price list is held (a stand-in)', setPricing: () => { uh.set++; }, lastCatalogSkips: () => [] }; return uh; };
const pricesScene = (uh) => async ({ W, call, fileOf }) => {
  W.landFlying(); W.st.slowLanding = 40;   // the groups LAND after a short wait (never their bound)
  const f = fileOf('ja'); f.sections.pricing = { 'a-stand-in-model': { input: 1, output: 2 } };
  const a = call('/api/config/import', { file: f, sections: ['settings', 'tasks', 'pricing'], includeSensitive: [] });
  await tick6(); uh.held = true;   // the prices' hold appears while the groups land
  const A = await a; await sleep6(150); W.st.slowLanding = 0; uh.held = false;
  return { status: A.status, code: A.body && A.body.code, applied: A.body && A.body.applied, set: uh.set, error: A.body && A.body.error };
};
{ const uh = pricesUH(); const r = await importRoad(freshRoute(), 'prices-again', pricesScene(uh), { getUsageHistory: () => uh });
  check('⑥c (7) THE PRICES\' HOLD READ AGAIN after the groups\' wait: 503 prices_unread naming what was applied (settings, tasks), the prices never set', r.status === 503 && r.code === 'prices_unread' && Array.isArray(r.applied) && r.applied.includes('settings') && r.applied.includes('tasks') && r.set === 0, r); }
{ const PRS7 = fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8');
  const ONCE = MUT.load('src/routes/persistence.js', anchored(PRS7, "        if ([].concat(sections).includes('pricing') && file.sections.pricing !== undefined && getUsageHistory?.()?.pricesHeld?.()) return afterAllG(", "        if (false) return afterAllG(", 'import-prices-not-reread'), 'import-prices-not-reread');
  const uh = pricesUH(); const r = await importRoad(ONCE, 'prices-again-red', pricesScene(uh), { getUsageHistory: () => uh });
  check('⑥c (7) RED (the prices\' hold not read again): the prices set over a hold that appeared in the wait', verdictOf(r.set === 1), r); }
// ⑥c (7) THE ARCHIVE'S SETTLE ANSWERS ONCE, its timer cleared at that answer: the month lands before the bound, and the bound passing
// after it says nothing more. RED: the once-guards taken away (a second answer at the bound)
const settleOnce = async (M) => { const W = holdWriter(), dir = freshDir(); const tg = new M.TaskGroupManager({ dataDir: dir, onChange: () => {}, writer: W }); const g = tg.create({ title: 'once' }); const w = { tg, id: g.id, dir };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  tg.addProgress(g.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));
  const answers = []; tg.importArchiveSettled((err) => answers.push(err ? err.code : 'settled'));
  W.landFlying(); await sleep6(250);   // past the stand-in's bound (100 ms)
  return answers.join(','); };
{ const r = await settleOnce(REAL);
  check('⑥c (7) THE ARCHIVE\'S SETTLE ANSWERS ONCE: the month landed before the bound — «settled», and the bound passing after it says nothing more', r === 'settled', r); }
{ const TWICE2 = MUT.load('src/task-groups.js', anchored(anchored(TGS6, "    const tell = (err) => { if (said) return; said = true; if (timer) clearTimeout(timer);", "    const tell = (err) => { said = true;", 'settle-not-once-a'), "    timer = setTimeout(() => {   // THE BOUND: what still owes or flies is refused by name (the flush's words), a flight held from now (r2104 (a))\n      if (said) return;\n", "    timer = setTimeout(() => {\n", 'settle-not-once-b'), 'settle-not-once-2');
  const r = await settleOnce(TWICE2);
  check('⑥c (7) RED (the once-guards taken away): the settle answers again at its bound', verdictOf(r.split(',').length === 2), r); }

// ⑥c (7) THE ENGINE ROWS ASKED AGAIN after the archive's wait (r13005 (2)): an import by a bearer carries the engine row the settings hold
// (no change: it passes the first ask); a person changes that row while the import waits — at its use the import would change it back:
// 403, nothing applied. RED: the re-ask taken away (the row put back and the settings applied).
// The person takes LONGER than the stand-in's bound (100 ms; two exports and two settings writes did on a slow machine, and the import
// gave up by itself: 409), so this scene's import may wait as long as it needs (`grace`): the month's landing ends the wait, never the bound
// An import is the person's own press now, and a token is refused before any of this is read (src/server/own-press.js; scripts/test-own-press.mjs): what stands behind that question is shown on copies without it
const PRS8 = anchored(fs.readFileSync(path.join(repo, 'src/routes/persistence.js'), 'utf8'), "    if (!require('../server/own-press.js').ownPress(req, res, 'Importing a file of settings')) return;", '', 'import-press'), unasked = (name) => MUT.load('src/routes/persistence.js', PRS8, name);
const ENGINE_ROW = 'plugin.a-stand-in.engine.executablePath';
const engineScene = (grace = 90000) => async ({ W, call, fileOf }) => {
  W.graceMs = grace;
  const cur = (await call('/api/config/export', { sections: ['settings'] })).body.sections.settings;
  await call('/api/settings', { ...cur, [ENGINE_ROW]: '/opt/a' });   // the person's own write: the row as the import carries it
  const f = fileOf('ja'); f.sections.settings = { ...f.sections.settings, [ENGINE_ROW]: '/opt/a' };
  const a = call('/api/config/import', { file: f, sections: ['settings', 'tasks'], includeSensitive: [] }, { headers: { authorization: 'Bearer a-stand-in' } });
  await tick6();
  const now = (await call('/api/config/export', { sections: ['settings'] })).body.sections.settings;
  await call('/api/settings', { ...now, [ENGINE_ROW]: '/opt/b' });   // the person changes it while the import waits for its archive
  await sleep6(150);
  W.landFlying();
  const A = await a;
  const after = (await call('/api/config/export', { sections: ['settings'] })).body.sections.settings;
  return { status: A.status, row: after[ENGINE_ROW] };
};
{ const r = await importRoad(unasked('import-unasked'), 'engine-again', engineScene());
  check('⑥c (7) THE ENGINE ROWS ASKED AGAIN after the archive\'s wait: the bearer\'s import would put back the row a person changed meanwhile — 403, nothing applied (the row the person set stands, the settings stay)', r.status === 403 && r.row === '/opt/b' && r.language === 'en', r); }
{ const r = await importRoad(unasked('import-unasked-2'), 'engine-bound-red', engineScene(300));
  check('⑥c (7) RED (that import held to the stand-in\'s own bound): it gives up before the person is done — 409, and the rows are never asked again', r.row === '/opt/b' && r.language === 'en' && verdictOf(r.status === 409), r); }
{ const NOREASK = MUT.load('src/routes/persistence.js', anchored(PRS8, "      if (settingsAsked && refuseEngineRows(req, res, file.sections.settings)) return undefined;\n      if (settingsAsked && refuseSpendRows(req, res, file.sections.settings)) return undefined;\n", '', 'import-rows-not-reasked'), 'import-rows-not-reasked');
  const r = await importRoad(NOREASK, 'engine-again-red', engineScene());
  check('⑥c (7) RED (the rows not asked again): the import puts back the row the person changed, and its settings applied', verdictOf(r.row === '/opt/a' && r.language === 'ja'), r); }

// ⑥c (主开发 r13320 (2)) THE ANSWER AT THE EXIT'S START REACHES THE PAGE: the config route served by a REAL http server (express, the
// route's own router), a REAL client — the import waits on its archive; the exit begins (the stop's road, then the crash road): the client
// reads 503 and its code in the body. And THE CRASH ROAD's LIMIT BY MEASURE: a child process that answers and ends in the same synchronous
// run (process.exit right after res.end, as the crash road's exit) — does the body reach the client?
{ const http = require('http'), express = require('express');
  const wire = async (road, M = REAL) => {
    const D = freshDir(); fs.writeFileSync(path.join(D, 'settings.json'), JSON.stringify({ language: 'en' }));
    const W = holdWriter(); const tg = new M.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'wire' }); const w = { tg, id: g.id, dir: D };
    seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
    const Pm = freshRoute();
    Pm.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => null, getMounts: () => [], getTasks: () => tg, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
    const app = express(); app.use(express.json({ limit: '64mb' })); app.use(Pm.router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
    const post = (p, body) => new Promise((resolve) => { const b = Buffer.from(JSON.stringify(body)); const rq = http.request({ host: '127.0.0.1', port, path: p, method: 'POST', agent: false, headers: { 'content-type': 'application/json', 'content-length': b.length, 'sec-fetch-site': 'same-origin' } }, (rs) => { let s = ''; rs.setEncoding('utf8'); rs.on('data', (d) => { s += d; }); rs.on('end', () => { let j = null; try { j = JSON.parse(s); } catch { } resolve({ status: rs.statusCode, body: j }); }); }); rq.on('error', (e) => resolve({ status: 'error', code: e.code })); rq.end(b); });
    try {
      const ex = await post('/api/config/export', { sections: ['settings', 'tasks'] });
      const file = { ...ex.body, sections: { ...ex.body.sections, settings: { ...ex.body.sections.settings, language: 'ja' } } };
      tg.addProgress(g.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));   // the import's settle waits for it
      const a = post('/api/config/import', { file, sections: ['settings', 'tasks'], includeSensitive: [] });
      for (let k = 0; k < 200 && !(tg._imports && tg._imports.busy); k++) await sleep6(5);   // the import holds its turn on the server
      W.beginExit({ crash: road === 'crash' });
      const A = await Promise.race([a, sleep6(2000).then(() => ({ status: 'no answer' }))]);
      return { status: A.status, code: A.body && A.body.code };
    } finally { W.st.exiting = false; srv.close(); srv.closeAllConnections?.(); }
  };
  const stop = await wire('stop'), crash = await wire('crash');
  check('⑥c (r13320 (2)) THE ANSWER AT THE EXIT\'S START REACHES THE CLIENT: a real http client reads 503 EVSIMPORTSTOPPED in the body — on the stop\'s road and on the crash road', stop.status === 503 && stop.code === 'EVSIMPORTSTOPPED' && crash.status === 503 && crash.code === 'EVSIMPORTSTOPPED', { stop, crash });
  const red = await wire('stop', NOHOOK);
  check('⑥c (r13320 (2)) RED (no hook at the exit\'s start): the client reads no 503 EVSIMPORTSTOPPED — only what the bound\'s timer says, which no real exit runs', verdictOf(red.code !== 'EVSIMPORTSTOPPED'), red);
  // THE CRASH ROAD's END, by measure (r13320 (2)): a child hub of the crash road's shape — express answers a held import from inside
  // process.on('uncaughtException') (the hook's answer at beginExit({crash: true})), then process.exit in the SAME synchronous run, as
  // server.js's crash road does after its exitFlush. Five tries: does the 503 and its code reach the client whole?
  const CHILD = path.join(freshDir(), 'crash-road-answer.cjs');
  fs.writeFileSync(CHILD, [
    `const http = require('http'), express = require(${JSON.stringify(require.resolve('express'))});`,
    "const app = express(); app.use(express.json()); let held = null;",
    "app.post('/api/config/import', (req, res) => { held = res; setTimeout(() => { throw new Error('a crash of the hub (a stand-in)'); }, 30); });",
    "process.on('uncaughtException', () => { try { held.status(503).json({ error: 'VibeSpace was stopping — the import was not applied.', code: 'EVSIMPORTSTOPPED' }); } catch { } process.exit(1); });",
    "const s = http.createServer(app); s.listen(0, '127.0.0.1', () => { process.stdout.write(String(s.address().port) + '\\n'); });",
    ''].join('\n'));
  const { spawn } = require('child_process');
  const once = () => new Promise((resolve) => { let done = false; const end = (x) => { if (!done) { done = true; clearTimeout(tm); resolve(x); } };
    const ch = spawn(process.execPath, [CHILD], { stdio: ['ignore', 'pipe', 'ignore'] }); let out = '';
    const tm = setTimeout(() => { try { ch.kill('SIGKILL'); } catch { } end({ status: 'timeout' }); }, 5000);
    ch.stdout.on('data', (d) => { out += d; if (!/\n/.test(out) || done) return; const port = Number(out.trim()); const b = Buffer.from(JSON.stringify({ file: {} }));
      const rq = http.request({ host: '127.0.0.1', port, path: '/api/config/import', method: 'POST', agent: false, headers: { 'content-type': 'application/json', 'content-length': b.length } }, (rs) => { let s = ''; rs.setEncoding('utf8'); rs.on('data', (x) => { s += x; }); rs.on('end', () => { let j = null; try { j = JSON.parse(s); } catch { } end({ status: rs.statusCode, code: j && j.code }); }); rs.on('error', (e) => end({ status: rs.statusCode, cut: e.code || 'cut' })); });
      rq.on('error', (e) => end({ status: 'error', err: e.code })); rq.end(b); }); });
  const tries = []; for (let k = 0; k < 5; k++) tries.push(await once());
  const whole = tries.filter((x) => x.status === 503 && x.code === 'EVSIMPORTSTOPPED').length;
  console.log(`  · (r13320 (2)) THE CRASH ROAD's END by measure: the 503 answered inside the crash's handler, then process.exit in the same run — whole at the client ${whole} of 5 (${JSON.stringify(tries)})`);
  // 主开发 r13333 (5): ASSERTED — every reading was five of five (gate 3 at af40a41d7, box and UTC; a run of one at ff6477d10, box)
  check('⑥c (r13320 (2), r13333 (5)) THE CRASH ROAD\'s END: the 503 written inside the crash\'s handler, then process.exit in the same run, reaches the client WHOLE — five tries of five', tries.length === 5 && whole === 5, tries);
}

// ⑥c (3) THE TASK-FILE ROUTE'S TURN (POST /api/tasks/import, src/server/task-groups-wiring.js on a fake app, the stand-in writer): its turn
// ends at its answer (the next one acts); the archive's refusals by their codes (409 at the bound, 503 a failed write); the exit's start
// answers it (503 EVSIMPORTSTOPPED); a synchronous throw at the start of its run is ANSWERED (400) and the turn ends. Each with its red
const TGW_PATH = path.join(repo, 'src/server/task-groups-wiring.js'), TGW_SRC = fs.readFileSync(TGW_PATH, 'utf8');
const fileRoad = async (Wmod, tag, scene) => {
  const D = freshDir(); const W = holdWriter(); const tg = new REAL.TaskGroupManager({ dataDir: D, onChange: () => {}, writer: W }); const g = tg.create({ title: 'file' }); const w = { tg, id: g.id, dir: D };
  seed(w, 505); tg._state.tasks[g.id].progress = tg._keepLive(g.id, tg._state.tasks[g.id].progress); W.flushSync();
  const F = path.join(D, 'group.md'); await tg.exportToFile(g.id, F);
  const routes = {}; const app = { get: (pp, h) => { routes['GET ' + pp] = h; }, post: (pp, h) => { routes['POST ' + pp] = h; }, patch: (pp, h) => { routes['PATCH ' + pp] = h; }, delete: (pp, h) => { routes['DELETE ' + pp] = h; }, put() { }, use() { } };
  (Wmod || require(TGW_PATH)).mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: new Map(), sameToken: () => false, serverSetting: () => undefined, sessionStatusKey: () => '', spendGuard: null });
  const imp = () => new Promise((resolve) => { const out = { status: 200, n: 0 }; const res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, get() { return undefined; }, json(x) { out.n++; out.body = x; resolve(out); this.end(); }, end() { resolve(out); } };
    try { routes['POST /api/tasks/import']({ body: { path: F }, headers: {}, query: {}, params: {} }, res); } catch (e) { out.status = 'threw'; resolve(out); } });
  const later = (pr, ms) => Promise.race([pr, sleep6(ms).then(() => ({ status: 'unanswered' }))]);
  return scene({ tg, W, w, imp, later });
};
const fileTwo = async ({ imp, later }) => { const A = await later(imp(), 1000), B = await later(imp(), 1000); return { A: A.status, B: B.status }; };
{ const r = await fileRoad(null, 'file-two', fileTwo);
  check('⑥c (3) the task-file import\'s TURN ENDS at its answer: two imports one after the other, both answered (200, 200)', r.A === 200 && r.B === 200, r); }
{ const NOEND = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "if (!fired) { fired = true; try { done(); } catch { /* the turn's own end */ } } return r; };\n      // r13240 (3)", "if (!fired) { fired = true; } return r; };\n      // r13240 (3)", 'file-turn-no-end'), 'file-turn-no-end');
  const r = await fileRoad(NOEND, 'file-two-red', fileTwo);
  check('⑥c (3) RED (its turn never ended): the second task-file import never acts (it waits, or its bound refuses it 409 EVSIMPORTBUSY — r13320 (4))', verdictOf(r.B !== 200), r); }
const fileRefusals = async ({ tg, W, w, imp, later }) => {
  tg.addProgress(w.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));   // an append on its way, never landing: the bound
  const busy = await later(imp(), 1000); W.landFlying();
  tg.addProgress(w.id, { note: 'and one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));
  const p = imp(); await tick6(); W.failFlying();   // its write FAILS inside the wait
  const failing = await later(p, 1000);
  return { busy: [busy.status, busy.body && busy.body.code], failing: [failing.status, failing.body && failing.body.code] };
};
{ const r = await fileRoad(null, 'file-refusals', fileRefusals);
  check('⑥c (3) the task-file import refused BY ITS CODE — 409 EVSARCHIVEBUSY at the archive\'s bound, 503 EVSARCHIVEFAILING for a write that failed in the wait', r.busy[0] === 409 && r.busy[1] === 'EVSARCHIVEBUSY' && r.failing[0] === 503 && r.failing[1] === 'EVSARCHIVEFAILING', r); }
{ const FLAT = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "res.status(ar ? (e.code === 'EVSARCHIVEFAILING' ? 503 : 409) : 400)", 'res.status(400)', 'file-refuse-flat'), 'file-refuse-flat');
  const r = await fileRoad(FLAT, 'file-refusals-red', fileRefusals);
  check('⑥c (3) RED (one status for every refusal): the archive\'s refusals read 400, their meaning lost', verdictOf(r.busy[0] === 400 && r.failing[0] === 400), r); }
const fileStop = async ({ tg, W, w, imp, later }) => {
  tg.addProgress(w.id, { note: 'one more' }); W.take(path.join(archDir(w), '2026-09.ndjson'));
  const a = imp(), b = imp(); await tick6();
  W.beginExit();   // the exit's start: the holder (nothing applied) and the one waiting, both answered at once
  // both read AT ONCE, in a window far inside the stand-in's 100 ms bounds (two 50 ms reads one after the other let the archive's bound
  // end the holder's turn inside the second on a slow machine — the one waiting then answered by the turn's end, not the exit's start)
  const [A, B] = await Promise.all([later(a, 5), later(b, 5)]); W.st.exiting = false;
  return { A: [A.status, A.body && A.body.code], B: [B.status, B.body && B.body.code] };
};
{ const r = await fileRoad(null, 'file-stop', fileStop);
  check('⑥c (3) THE EXIT\'S START answers the task-file import holding the turn and the one waiting — 503 EVSIMPORTSTOPPED each, nothing applied', r.A[0] === 503 && r.A[1] === 'EVSIMPORTSTOPPED' && r.B[0] === 503 && r.B[1] === 'EVSIMPORTSTOPPED', r); }
{ const r = await fileRoad(null, 'file-stop-red', async (ctx) => { Object.setPrototypeOf(ctx.tg, NOHOOK.TaskGroupManager.prototype); return fileStop(ctx); });
  check('⑥c (3) RED (no hook): at the exit\'s start neither is answered', verdictOf(r.A[0] === 'unanswered' && r.B[0] === 'unanswered'), r); }
// r13333 (2): A TURN ALWAYS ENDS — a throw in go() OUTSIDE its inner try (the landing's ask itself throws, after the group was
// applied) is answered through the settle callback's guard: 500 by its words with what was applied, and the turn ends (the next import
// is answered). RED: the settle's callback as first built (its own catch swallows the throw: no answer, the turn open)
const fileThrowsLate = async ({ tg, imp, later }) => {
  const p0 = tg.persisted; let thrown = false;
  tg.persisted = function (...x) { if (!thrown) { thrown = true; throw Object.assign(new Error('a placed throw at the landing\'s ask'), { code: 'EPLACED' }); } return p0.apply(this, x); };
  const A = await later(imp(), 1000); tg.persisted = p0;
  const B = await later(imp(), 1000);
  return { A: [A.status, A.body && A.body.code], applied: A.body && A.body.applied, B: B.status };
};
{ const r = await fileRoad(null, 'file-throws-late', fileThrowsLate);
  check('⑥c (3) r13333 (2): a throw after the group was applied (the landing\'s ask) is ANSWERED — 500 EPLACED with what was applied — and the turn ends (the next import 200)', r.A[0] === 500 && r.A[1] === 'EPLACED' && Array.isArray(r.applied) && r.applied.length === 1 && r.B === 200, r); }
{ const NOGUARD = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "          try { if (turn.stopped) return undefined; if (err) return refuse(err); return go(); }\n          catch (e) {", "          { if (turn.stopped) return undefined; if (err) return refuse(err); return go(); }\n          if (false) { const e = null;", 'file-settle-no-guard'), 'file-settle-no-guard');
  const r = await fileRoad(NOGUARD, 'file-throws-late-red', fileThrowsLate);
  check('⑥c (3) RED (the settle\'s callback unguarded): the throw is swallowed — no answer, and the turn stays open (the next import is refused behind it, never 200)', verdictOf(r.A[0] === 'unanswered' && r.B !== 200), r); }
const fileThrow = async ({ tg, imp, later }) => {
  const s0 = tg.importArchiveSettled.bind(tg); let once = true;
  tg.importArchiveSettled = (a) => { if (once) { once = false; throw Object.assign(new Error('a stand-in throw at the start of the run'), { code: 'ESTANDIN' }); } return s0(a); };
  const A = await later(imp(), 300), B = await later(imp(), 1000);
  return { A: A.status, B: B.status };
};
{ const r = await fileRoad(null, 'file-throw', fileThrow);
  check('⑥c (3) a synchronous throw at the start of the task-file import\'s run is ANSWERED (400) and its turn ends — the next one acts (200)', r.A === 400 && r.B === 200, r); }
{ const NOCATCH = MUT.load('src/server/task-groups-wiring.js', anchored(TGW_SRC, "      } catch (e) { refuse(e); }\n      return undefined;\n    };", "      } finally { }\n      return undefined;\n    };", 'file-run-no-catch'), 'file-run-no-catch');
  const r = await fileRoad(NOCATCH, 'file-throw-red', fileThrow);
  check('⑥c (3) RED (the throw not answered): the request hangs — no answer for it', verdictOf(r.A === 'unanswered'), r); }
// BEFORE the loop turns — it held the loop's turn for the writer's bound.

for (const row of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 5, label: 'CONTROL: ' })) check(row.name, verdictOf(row.pass), row.detail);

fs.rmSync(tmpRoot, { recursive: true, force: true });
console.log(`${failed ? `FAILED (${failed})` : 'ALL PASS'} (${passed} passed)`);
process.exit(failed ? 1 : 0);
