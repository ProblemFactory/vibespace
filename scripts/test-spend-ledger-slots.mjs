#!/usr/bin/env node
// B-574d, THE SPEND LEDGER (主开发 r15564 / r15568): AFTER ANY LOSS THE LEDGER NEVER READS AS MORE ROOM THAN BEFORE. A turn nobody typed
// starts BEFORE the ledger's write of it — so a kill, a power loss or a full disk between the two used to give the next start that turn's
// room back in silence. The cut: the LANDED ledger holds slots BOOKED AHEAD (src/spend-authorizer.js LEDGER_SLOTS); a turn starts only
// inside them, else it is held by name ('ledger-unwritten') and asked again by the write's landing; a start that finds slots open
// counts them as spent. Every leg places its loss — a copy of the folder as a kill leaves it, a disk that keeps only what was synced,
// a disk that refuses, another hub's guard that takes the lock at a named call — in a scratch folder of made-up accounts; nothing is
// killed, nothing is mounted, no second process is started. Each has its RED: the same scene over a copy with that one line undone.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError('ok(!!()): the condition must be a boolean (write !!x), never ' + typeof c); if (typeof n !== 'string' || !n) throw new TypeError('ok(!!()): a name'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '\n      ' + String(e).slice(0, 900) : '')); } };
const J = (x) => JSON.stringify(x);
const text = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const GUARD = 'src/server/spend-guard.js', RULES = 'src/spend-authorizer.js', WRITER = 'src/store-writer.js', THREAD = 'src/store-writer-worker.js';
const SG = require(path.join(REPO, GUARD));
const SA = require(path.join(REPO, RULES));
const SW = require(path.join(REPO, WRITER));
const IDENTITY = require(path.join(REPO, 'src/proc-identity.js')).identityOf;
const MUT = mutantCopies('spend-ledger-slots', REPO);
/** the guard with ONE line undone; `other` = the same guard, unchanged, as ANOTHER hub process holds it (a module of its own) */
const redGuard = (tag, from, to) => MUT.load(GUARD, anchored(text(GUARD), from, to, tag), tag);
const other = MUT.load(GUARD, text(GUARD), 'another-hub', { same: true });
const redRules = (tag, from, to) => MUT.load(RULES, anchored(text(RULES), from, to, tag), tag);
/** the store writer over a copy of its write job with one line undone */
const redWriter = (tag, from, to) => MUT.load(WRITER, anchored(text(WRITER), "require('./store-writer-worker.js')", `require(${J(MUT.write(THREAD, anchored(text(THREAD), from, to, tag), tag))})`, tag), tag);
const SLOTS = SA.LEDGER_SLOTS;
const ROOT = scratchDir('spend-slots');
let dirs = 0;
const newDir = (tag) => { const d = path.join(ROOT, `${tag}-${++dirs}`); fs.mkdirSync(d, { recursive: true }); return d; };
const ID = { key: 'sub-a', name: 'A' }, ID_B = { key: 'sub-b', name: 'B' };
const LEDGER = 'spend-budget.json', LOCK = 'spend-budget.lock', MARK = 'spend-budget.born.json';
const HOUR = 3600_000, BEAT_MS = 30_000;
const quiet = { log() { }, warn() { }, error() { }, info() { } };
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ledgerOf = (dir) => readJson(path.join(dir, LEDGER)) || {};
const turn = () => new Promise((r) => setTimeout(r, 0));
/** a wait on the fact a leg judges; its bound is a named harness line, never a verdict */
async function until(pred, name, ms = 5000) { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) { ok(false, `HARNESS: ${name} — not come within ${ms} ms`); return false; } await new Promise((r) => setTimeout(r, 2)); } return true; }

/** a disk under the writer that can LOSE ITS POWER, refuse a write or let something happen at a call: a name survives by its folder's
 *  sync, a file's bytes by its own. `fault` = the code every write in the folder is refused with ('none' = an error that carries no
 *  code), `folderFault` = the code its folder's sync answers, `at(what, path)` = a leg's hook. No thread: the same write job, on this disk */
const disks = [];   // every disk of this run (the last leg asks what each was left as)
function disk(dir, { Writer = SW, pidOf = null } = {}) {
  const real = fs, P = Object.create(fs), fds = new Map(), synced = new Map();
  let names = new Map();
  const D = { fs: P, fault: null, folderFault: null, at: null, folderSyncs: 0 };
  // (another hub's writer names its temp by ITS pid; in one process two writers would share one name — both forms, `.tmp-<pid>` and `.tmp-<pid>-w`)
  const nm = (p) => (pidOf && typeof p === 'string' ? p.replace(`.tmp-${process.pid}`, `.tmp-${pidOf}`) : p);
  if (pidOf) for (const k of ['statSync', 'lstatSync', 'existsSync', 'unlinkSync', 'chmodSync', 'readFileSync']) P[k] = (p, ...a) => real[k](nm(p), ...a);
  const here = (p) => path.dirname(path.resolve(String(p))) === path.resolve(dir);
  const refuse = (p, call) => { if (D.fault && here(p)) throw Object.assign(new Error(`placed: ${call} '${p}'`), D.fault === 'none' ? {} : { code: D.fault }); };
  P.openSync = (p, f, m) => { if (String(f) !== 'r') refuse(p, 'open'); const fd = real.openSync(nm(p), f, m); fds.set(fd, String(nm(p))); return fd; };
  P.closeSync = (fd) => { const p = fds.get(fd); fds.delete(fd); const r = real.closeSync(fd); if (D.at && p) D.at('close', p); return r; };
  P.fsyncSync = (fd) => {
    const st = real.fstatSync(fd), p = fds.get(fd);
    if (st.isDirectory()) { if (D.folderFault) throw Object.assign(new Error('placed: fsync'), { code: D.folderFault }); D.folderSyncs++; names = new Map(real.readdirSync(dir).map((n) => [n, synced.get(String(real.statSync(path.join(dir, n)).ino)) || null])); } else synced.set(String(st.ino), real.readFileSync(p));
    return real.fsyncSync(fd);
  };
  P.renameSync = (a, b) => { refuse(b, 'rename'); if (D.at) D.at('rename', String(b)); return real.renameSync(nm(a), b); };
  D.writer = Writer.create({ log: quiet, fs: P, workerPath: 'no-thread-here' });
  /** the power goes: a folder holding what had been synced, and nothing else (the lock's process is gone too) */
  D.powerLoss = () => { const to = newDir('after-power'); for (const [n, b] of names) if (n !== LOCK && !n.includes('.tmp')) fs.writeFileSync(path.join(to, n), b || ''); return to; };
  disks.push(D);
  return D;
}
/** a scene that leaves its disk REFUSING is over, and its writer with it → `v`, the scene's answer. Left alone it tries again by the clock (after
 *  1 s, then doubling), and a write that fails ends every wait for a landing of the process (src/server/spend-guard.js, landingWaits): another
 *  scene's wait with it. A hub has one guard; this process has one a scene */
const over = (D, v) => { D.writer.stop(); D.over = true; return v; };
/** the disks left refusing under a writer that still tries (one that ran its exit tries no more) */
const litter = () => disks.filter((D) => (D.fault || D.folderFault) && !D.over && D.writer.exitStartedAt() == null).length;
/** the folder as a KILL leaves it, this instant (the killed process's lock names nobody) */
const killed = (dir) => { const to = newDir('after-kill'); for (const n of fs.readdirSync(dir)) if (n !== LOCK && !n.includes('.tmp')) fs.copyFileSync(path.join(dir, n), path.join(to, n)); return to; };
/** `asked`: a start books no turn ahead (§14), so every other scene begins in a hub that was asked once and whose write has landed */
function guard(dir, { Guard = SG, writer = disk(dir).writer, todos = null, logs = [], cap = 100, more = {}, asked = true } = {}) {
  const locks = [], timers = [];
  const g = Guard.create({ dataDir: dir, writer, serverSetting: (k) => (/^spend\.unattendedPer/.test(k) ? cap : undefined), getUserTodos: () => todos, log: (...a) => logs.push(a.join(' ')),
    lockSchedule: (fn, ms) => { const t = { fn, ms }; locks.push(t); return t; }, lockUnschedule: (t) => { const i = locks.indexOf(t); if (i >= 0) locks.splice(i, 1); },
    schedule: (fn, ms) => { const t = { fn, ms }; timers.push(t); return t; }, unschedule: (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); }, ...more });
  const now = asked && g.snapshot();
  if (now && !now.ledgerHeldBy && !now.ledgerUnreadable) { Guard.noteGateWait('ledger-unwritten'); g.flush(); }
  return Object.assign(Object.create(g), { dir, logs, locks, timers, Guard });
}
/** the lock's heartbeat, now (its 30 s timer's own function) */
const beat = (g) => { const i = g.locks.findIndex((t) => t.ms === BEAT_MS); if (i < 0) return false; const [t] = g.locks.splice(i, 1); t.fn(); return true; };
const ask = (g, o = {}) => g.authorize({ reason: 'auto-resume', identity: ID, ...o });
const spend = (g, o = {}) => { const v = ask(g, o); if (v.ok) g.note({ reason: 'auto-resume', identity: o.identity || ID, hold: v.hold }); return v; };
const countsOf = (g, key = ID.key, now = Date.now(), Rules = SA) => Rules.spendCounts(g.snapshot().budget, key, now);
const hourOf = (g, key) => countsOf(g, key).hour;
const START = /still open when the ledger was last written/;
/** what a START on this folder counts for an account's hour */
const start = (dir, o = {}) => { const logs = [], g = guard(dir, { logs, ...o }); return { hour: hourOf(g), other: hourOf(g, ID_B.key), said: logs.filter((l) => START.test(l)), logs, g }; };
/** THE STOP as server.js runs it: the guard's, then the writer's exit flush */
const stop = (g, W) => { g.stop(); W.beginExit(); W.exitFlush({ only: 'rank0' }); W.exitFlush({ debtMs: 0 }); };
/** For you, in memory: one open item a key, renewed in place */
function forYou() {
  const items = [];
  return { items, add: (key, it) => { const was = it.itemKey && items.find((i) => i.itemKey === it.itemKey && i.status === 'open'); if (was) { Object.assign(was, it); was.adds++; return was; } const n = { id: 'i' + items.length, key, status: 'open', adds: 1, ...it }; items.push(n); return n; },
    idsWhere: (f) => items.filter(f).map((i) => i.id), setStatus: (id, s) => { items.find((i) => i.id === id).status = s; }, snapshot: () => ({ open: items.filter((i) => i.status === 'open') }) };
}
const noSync = [', syncDir: true, keeper', ', keeper'];
/** another machine's hub names itself in the lock (live while it beats); and a lock left by a guard of this very process (nobody lives behind it) */
const foreign = (d) => fs.writeFileSync(path.join(d, LOCK), J({ pid: 1, host: 'another-machine.example.invalid', token: 'not-ours', at: Date.now() }));
const leftBehind = (d) => fs.writeFileSync(path.join(d, LOCK), J({ pid: process.pid, host: os.hostname(), ns: fs.readlinkSync('/proc/self/ns/pid'), token: 'left-behind', ident: IDENTITY(process.pid), at: Date.now() }));   // `ident`: without it nothing proves the process gone, and the lock is one that beats
/** a folder that REFUSES the lock while `act` runs, at the fs module itself (never chmod: root writes a mode-000 folder) */
const refuseLock = (d) => { const w = fs.writeFileSync; fs.writeFileSync = function (p, ...a) { if (String(p).startsWith(path.join(d, LOCK + '.'))) throw Object.assign(new Error('placed: write'), { code: 'EACCES' }); return w.call(this, p, ...a); }; return () => { fs.writeFileSync = w; }; };
const noLock = (d, act) => { const end = refuseLock(d); try { return act(); } finally { end(); } };
/** `act` run `ms` later by this process's clock */
const later = (ms, act) => { const clock = Date.now; Date.now = () => clock() + ms; try { return act(); } finally { Date.now = clock; } };
const heldNow = (g) => until(() => g.snapshot().ledgerHeldBy, 'the lock that names another is found');

console.log('§1 a kill between a turn\'s start and the ledger\'s write');
{
  const scene = (Guard) => {
    const d = newDir('kill'), g = guard(d, { Guard }), vs = [ask(g), ask(g), ask(g)];   // three turns start; the kill comes before any is noted
    const live = start(killed(d), { Guard });
    for (const v of vs) g.note({ reason: 'auto-resume', identity: ID, hold: v.hold });   // …noted, the write still on its debounce
    return { let: vs.filter((v) => v.ok).length, live: live.hour, noted: start(killed(d), { Guard }).hour };
  };
  const a = scene(SG);
  ok(!!(a.let === 3 && a.live >= 3), 'three turns let go and the process killed at once: the next start counts at least those three (never a fresh hour)', J(a));
  ok(!!(a.noted >= 3), 'the same three noted and the process killed inside the write\'s debounce: counted at the next start', J(a));
  const r = scene(redGuard('a start that counts no open slot', '    const n = left ? left.n + left.holds.length : 0;\n', '    const n = 0;\n'));
  ok(!!(r.let === 3 && r.live < 3 && r.noted < 3), 'RED CONTROL: a start that does not count the open slots hands those turns\' room back', J(r));
  /** two turns let go and written as open; one is given back (it never ran) — the ledger is owed again, and the next start counts one less */
  const given = (Guard) => { const d = newDir('given'), D = disk(d), g = guard(d, { Guard, writer: D.writer }), v = ask(g); ask(g); g.flush(); const listed = ledgerOf(d).open.holds.length, gave = g.release({ hold: v.hold }), owed = !!D.writer.pending(path.join(d, LEDGER)); D.writer.flushSync([path.join(d, LEDGER)]); return { listed, gave, owed, open: ledgerOf(d).open.holds.length, next: start(killed(d)).hour }; };
  const back = given(SG), rb = given(redGuard('a hold given back in memory alone', '  function listedGone() { if (landed.holds.length || (made && made.holds.length)) persist(); }', '  function listedGone() { }'));
  ok(!!(back.listed === 2 && back.gave && back.owed && back.open === 1 && back.next === 1 + SLOTS), 'a turn given back leaves the ledger on disk too: a kill long after does not count it', J(back));
  ok(!!(rb.gave && !rb.owed && rb.open === 2 && rb.next === 2 + SLOTS), 'RED CONTROL: a hold given back in memory alone is counted by a kill hours later', J(rb));
}

console.log('§2 a power loss: a rename whose folder was not synced is undone');
{
  const scene = (Guard) => { const d = newDir('power'), D = disk(d), g = guard(d, { Guard, writer: D.writer }); spend(g); spend(g); g.flush(); const v = ask(g); return { ok: v.ok, hour: start(D.powerLoss()).hour, folderSyncs: D.folderSyncs }; };
  const a = scene(SG);
  ok(!!(a.ok && a.hour >= 3 && a.folderSyncs >= 2), 'two turns written and one just let go, then the power goes: the next start counts at least three', J(a));
  const r = scene(redGuard('no folder sync', ...noSync));
  ok(!!(r.ok && r.hour === 0 && r.folderSyncs === 0), 'RED CONTROL: the folder\'s sync not asked ⇒ both renames are undone, and the next start reads a full hour', J(r));
  const sync = async (code) => { const d = newDir('sync-' + code), D = disk(d), g = guard(d, { writer: D.writer }); D.folderFault = code; let n = 0; for (let i = 0; i < 3 * SLOTS; i++) { if (ask(g).ok) n++; await turn(); } return over(D, { n, code: g.snapshot().ledgerSlots.code }); };
  const eio = await sync('EIO'), inval = await sync('EINVAL');
  ok(!!(eio.n === SLOTS && eio.code === 'EIO'), 'a folder whose sync FAILS (EIO): that landing is not believed — only the slots already booked start', J(eio));
  ok(!!(inval.n === 3 * SLOTS && inval.code === null), 'a storage that does no folder sync (EINVAL, some network mounts) is let be: turns go on', J(inval));
}

console.log('§3 a disk that refuses: only the booked slots start');
{
  const scene = (Guard) => { const d = newDir('full'), D = disk(d), logs = [], g = guard(d, { Guard, writer: D.writer, logs }); D.fault = 'ENOSPC'; const vs = []; for (let i = 0; i < SLOTS + 4; i++) vs.push(spend(g)); return over(D, { let: vs.filter((v) => v.ok).length, no: vs.find((v) => !v.ok) || {}, hour: start(killed(d)).hour }); };
  const a = scene(SG);
  ok(!!(a.let === SLOTS && a.hour >= a.let), `a full disk and ${SLOTS + 4} asks: ${SLOTS} start (the slots the landed ledger holds) and a kill then counts every one of them`, J(a));
  ok(!!(a.no.why === 'ledger-unwritten' && SA.isHeldWhy(a.no.why)), 'the ask past them is held BY NAME, in the family that is only for now', J(a.no.why));
  const r = scene(redGuard('the gate does not read the slots', '{ free: freeSlots(), code: writeCode }; };', '{ free: Infinity, code: writeCode }; };'));
  ok(!!(r.let === SLOTS + 4 && r.hour < r.let), 'RED CONTROL: a gate that does not read the landed slots starts more turns than a kill leaves counted', J(r));
  const d = newDir('press'), D = disk(d), g = guard(d, { writer: D.writer }); D.fault = 'ENOSPC'; for (let i = 0; i < SLOTS; i++) ask(g);
  ok(!!(ask(g).ok === false && g.authorize({ reason: 'pool-restart-press', identity: ID }).ok === true), 'a person\'s own press is answered before the slots are asked: never held for the record\'s write');
  over(D);
  const capped = guard(newDir('cap'), { cap: 2 }); spend(capped); spend(capped);
  ok(!!(ask(capped).why === 'hour-cap'), 'a cap keeps its own refusal: the slots are asked last');
  // a batch's room is given up after its minute: the next write books FEWER, is renamed, and is not believed (its folder's sync fails)
  const fewer = (Guard) => {
    const e = newDir('fewer'), E = disk(e), h = guard(e, { Guard, writer: E.writer });
    h.authorizeBatch({ reason: 'auto-resume', items: Array.from({ length: SLOTS + 4 }, (_, i) => ({ sessionId: 's' + i, identity: ID })) }); h.flush(); const wide = h.snapshot().ledgerSlots.free;
    E.folderFault = 'EIO'; later(61_000, () => h.flush());
    let n = 0; for (let i = 0; i < 3 * SLOTS; i++) if (spend(h).ok) n++;
    return over(E, { wide, let: n, hour: start(killed(e)).hour });
  };
  const w = fewer(SG), rw = fewer(redGuard('the last landing alone', 'Math.min(landed.issued + landed.n, atRisk) - issued', 'landed.issued + landed.n - issued'));
  ok(!!(w.wide === 2 * SLOTS + 4 && w.let === SLOTS && w.hour >= w.let), 'a write that books fewer slots than the last landing and may be on the disk all the same: only what IT books starts, and a kill counts every one', J(w));
  ok(!!(rw.let === rw.wide && rw.hour < rw.let), 'RED CONTROL: the last landing\'s room alone ⇒ more turns start than the file left by a kill holds', J(rw));
}

console.log('§4 the lock: a write on its way never lands over a new keeper\'s file');
{
  /** a hub's write is on its way; at `when` another hub takes the lock, counts what it finds and writes its own file */
  const scene = async (when, { Guard = SG, Writer = SW } = {}) => {
    const d = newDir('taken-' + when), D = disk(d, { Writer }), logs = [], g = guard(d, { Guard, writer: D.writer, logs });
    spend(g); spend(g); g.flush(); spend(g);   // two written, a third in the booked slots alone
    let b = null, byB = null;
    D.at = (what, p) => { if (b || what !== when || !path.basename(p).startsWith(LEDGER)) return; b = true; b = guard(d, { Guard: other, writer: disk(d, { pidOf: 'other' }).writer }); byB = ledgerOf(d).by; };
    g.flush(); D.at = null;
    const may = 3 + g.snapshot().ledgerSlots.free;             // its three turns, and those it may still start until it learns of the loss
    const over = ledgerOf(d).by !== byB;                       // whose file stands right after that write
    await heldNow(g);
    const next = ask(g);
    beat(b); await until(() => ledgerOf(d).by === byB, 'the new keeper\'s file stands');
    return { taken: !!byB, over, may, held: !!g.snapshot().ledgerHeldBy, next: next.why || 'let go', atLast: ledgerOf(d).by === byB, hour: hourOf(b), disk: start(killed(d)).hour };
  };
  const a = await scene('close');
  ok(!!(a.taken && !a.over && a.held && a.next === 'ledger-held-elsewhere'), 'the lock taken while the bytes were written: the rename is not done — the new keeper\'s file stands, the old hub starts no more turns', J(a));
  ok(!!(a.hour >= 3 && a.disk >= 3), 'the new keeper counts the old one\'s three turns (its open slots), and so does the start after a kill of it', J(a));
  const r = await scene('close', { Guard: redGuard('the keeper not named', ', syncDir: true, keeper: { ...keeperOf(), read: { by: diskBy, seq: diskSeq } } })', ', syncDir: true })') });
  ok(!!(r.taken && r.over), 'RED CONTROL: a write that does not name its keeper lands over the new keeper\'s file', J(r));
  const n = await scene('rename');
  ok(!!(n.taken && n.over && n.may <= n.hour && n.held && n.next === 'ledger-held-elsewhere'), 'the lock taken between the check and the rename (the storage\'s own hang): that landing is not believed — what the old hub may start before it learns of the loss is all among the turns the new keeper counted, then it starts none', J(n));
  ok(!!(n.atLast && n.disk >= n.hour), '…and the new keeper\'s next beat finds a file that is not its own and writes it again: both counts are on disk', J(n));
  const r2 = await scene('rename', { Writer: redWriter('no read after the rename', '  keeperCheck(fs, m);\n  return noSync || r.noSync;', '  return noSync || r.noSync;') });
  ok(!!(r2.taken && r2.over && r2.may > r2.hour), 'RED CONTROL: the lock not read after the rename ⇒ the old hub believes that landing and books slots anew: it may start a turn the new keeper never counted (its marker\'s own write finds the loss only later)', J(r2));
  const bB = redGuard('the beat does not look', '.then(writerOnDisk).then((who) => {', ".then(async () => 'mine').then((who) => {");
  { const d = newDir('late'), g = guard(d, { Guard: bB }), mine = ledgerOf(d).by; fs.writeFileSync(path.join(d, LEDGER), fs.readFileSync(path.join(d, LEDGER), 'utf8').replace(mine, 'f'.repeat(mine.length))); beat(g); await until(() => g.locks.some((t) => t.ms === BEAT_MS), 'the beat has looked'); await turn();
    ok(!!(ledgerOf(d).by !== mine), 'RED CONTROL: a beat that does not look at the file leaves the late landing in its place', J({ by: ledgerOf(d).by })); }
  // the marker beside it is its keeper's too: the lock lost while the MARKER is written
  const marks = (Guard = SG) => { const d = newDir('marker'), D = disk(d), g = guard(d, { Guard, writer: D.writer }), theirs = J({ born: 1, seq: 99, resets: 0, lastReset: null, noticeOwed: null }); let placed = false;
    spend(g); D.at = (what, p) => { if (placed || what !== 'close' || !path.basename(p).startsWith(MARK)) return; placed = true; foreign(d); fs.writeFileSync(path.join(d, MARK), theirs); };
    g.flush(); D.at = null; return { placed, stands: fs.readFileSync(path.join(d, MARK), 'utf8') === theirs }; };
  const m = marks(), rm = marks(redGuard('the marker names no keeper', 'urgent: true, onWritten: markerWritten, keeper: keeperOf() })', 'urgent: true, onWritten: markerWritten })'));
  ok(!!(m.placed && m.stands), 'the lock taken while the marker\'s bytes were written: the new keeper\'s marker stands', J(m));
  ok(!!(rm.placed && !rm.stands), 'RED CONTROL: a marker that names no keeper lands over the new keeper\'s', J(rm));
}

console.log('§5 a keeper that lost the lock and has it again: every count of both, no turn twice');
{
  /** a turn let go, the lock lost to another hub, the turn told only now; the other hub ends and this one has the lock again */
  const scene = async (what, Guard = SG) => {
    const d = newDir('back'), g = guard(d, { Guard });
    let v = null;
    if (what === 'hold') { v = ask(g); g.flush(); } else { g.note({ reason: 'peer-message', identity: ID, reservation: 'frame-1' }); g.flush(); }
    const B = disk(d, { pidOf: 'other' }), b = guard(d, { Guard: other, writer: B.writer });
    beat(g); await until(() => g.snapshot().ledgerHeldBy, 'the lost lock is found by the beat');
    if (v) g.note({ reason: 'auto-resume', identity: ID, hold: v.hold }); else g.note({ reason: 'peer-message', identity: ID, reservation: 'frame-1', carried: true });
    spend(b, { identity: ID_B }); spend(b);
    const theirs = hourOf(b); stop(b, B.writer);
    const back = g.lockAgain(), early = ask(g).why || 'let go'; g.flush();
    return { back, early, theirs, hour: hourOf(g), b: hourOf(g, ID_B.key), disk: hourOf({ snapshot: () => ({ budget: ledgerOf(d).budget }) }), frame: g.reservationState('frame-1') };
  };
  const h = await scene('hold');
  ok(!!(h.back && h.theirs === 1 + SLOTS + 1 && h.hour === h.theirs && h.disk === h.theirs), 'a turn let go before the loss and told after it: the new keeper counted it among the open slots; here it is not counted again — and what the other hub spent is kept', J(h));
  ok(!!(h.early === 'ledger-unwritten'), 'the lock is back and its first write has not landed: no turn starts on the slots of before the loss', J(h.early));
  const re = await scene('hold', redGuard('the old slots stand', '    booked = false; batchAhead = null; unwrittenOver();\n', '    batchAhead = null; unwrittenOver();\n'));
  ok(!!(re.early === 'let go'), 'RED CONTROL: the slots booked before the loss still given ⇒ a turn starts that no file on disk holds', J(re.early));
  const f = await scene('frame');
  ok(!!(f.back && f.hour === f.theirs && f.frame === 'converted'), 'a waiting message whose turn was in the file and is carried here: one turn, in both memories (the carry wins)', J(f));
  const r = await scene('hold', redGuard('a lost hold is stamped', '  function letGoBefore({ hold, reservation }, onLost) {\n', '  function letGoBefore({ hold, reservation }, onLost) {\n    if (onLost) return false;\n'));
  ok(!!(r.hour === r.theirs + 1), 'RED CONTROL: the turn stamped here as well ⇒ counted twice', J(r));
  const rules = MUT.write(RULES, anchored(text(RULES), '    return (l) => l.filter((t) => { const r = ridOf(t); if (!r) return true;', '    return (l) => l.filter((t) => { const r = null; if (!r) return true;', 'one reservation, two turns'), 'twice');
  const r2 = await scene('frame', redGuard('a merge that adds', "require('../spend-authorizer.js')", `require(${J(rules)})`));
  ok(!!(r2.hour === r2.theirs + 1), 'RED CONTROL: a merge that only adds counts the carried message twice', J(r2));

  // nobody wrote the file while the lock was away: the memory of before is the record, exactly
  const own = async (Guard = SG) => {
    const d = newDir('own'), g = guard(d, { Guard }); spend(g); spend(g); g.flush(); spend(g); const v = ask(g);
    foreign(d); beat(g); await heldNow(g);
    g.note({ reason: 'auto-resume', identity: ID, hold: v.hold }); const away = ask(g).why;
    fs.unlinkSync(path.join(d, LOCK)); g.lockAgain();
    return { away, hour: hourOf(g), other: hourOf(g, ID_B.key), open: countsOf(g).producers.hour[SA.LEFT_OPEN] || 0, next: ask(g).ok };
  };
  const o = await own(), ro = await own(redGuard('its own file read as another\'s', '    const own = lost && sameWrite(raw) ? lost : null;', '    const own = null;'));
  ok(!!(o.away === 'ledger-held-elsewhere' && o.hour === 4 && o.other === 0 && o.open === 0), 'the lock went and came back and nobody wrote: the four turns, exactly — no slot of its own is counted as open', J(o));
  ok(!!(ro.open > 0 && ro.other > 0), 'RED CONTROL: its own file read as another keeper\'s ⇒ its turns stand as open slots, on accounts they never billed', J(ro));

  // the lock lost AGAIN before the file read again: the memory of before the first loss is still the record
  const twice = async (Guard = SG) => {
    const d = newDir('twice'); let sick = false;
    const g = guard(d, { Guard, more: { readLedgerSync: (f) => { if (sick) throw Object.assign(new Error('placed: read'), { code: 'EIO' }); return fs.readFileSync(f, 'utf8'); } } });
    spend(g); spend(g); spend(g); g.flush();
    foreign(d); beat(g); await until(() => g.snapshot().ledgerHeldBy, 'the first loss is found by the beat');
    sick = true; fs.unlinkSync(path.join(d, LOCK)); g.lockAgain(); const between = ask(g).why;
    foreign(d); beat(g); await until(() => g.snapshot().ledgerHeldBy, 'the second loss is found by the beat');
    sick = false; fs.unlinkSync(path.join(d, LOCK)); g.lockAgain();
    return { between, hour: hourOf(g) };
  };
  const always = redGuard('set aside at every loss', '    if (!unreadable) {\n      lost = {', '    {\n      lost = {');
  const t = await twice(), rt = await twice(always);
  ok(!!(t.between === 'ledger-unreadable' && t.hour === 3), 'the lock came back over a file that did not read, and went again: when both are back the three turns stand', J(t));
  ok(!!(rt.hour === 0), 'RED CONTROL: a second loss that forgets the first ⇒ the three turns are gone and the account has its room back', J(rt));

  /** a ledger this start could not read, its one turn on disk; `inRead` = a leg's seam for the read off the loop */
  const sick = (Guard, more = {}) => { const from = newDir('kept'), W = disk(from), g0 = guard(from, { writer: W.writer }); spend(g0); stop(g0, W.writer); const at = killed(from); let bad = true;
    const g = guard(at, { Guard, more: { readLedgerSync: (f) => { if (bad && f.endsWith(LEDGER)) throw Object.assign(new Error('placed: read'), { code: 'EIO' }); return fs.readFileSync(f, 'utf8'); }, ...more } });
    return { g, at, lose: async () => { foreign(at); beat(g); await heldNow(g); }, back: () => { bad = false; fs.unlinkSync(path.join(at, LOCK)); g.lockAgain(); g.flush(); return hourOf(g); } }; };
  // what is noted while the ledger cannot be read was never beside the file: it joins whatever is read next
  const delta = async (Guard = SG) => { const S = sick(Guard), why = ask(S.g).why; S.g.note({ reason: 'peer-message', identity: ID }); await S.lose(); return { why, hour: S.back() }; };
  const dl = await delta(), rd = await delta(always);
  ok(!!(dl.why === 'ledger-unreadable' && dl.hour === 2), 'a turn that ran while the ledger could not be read, then the lock lost and back: its turn and the file\'s both stand', J(dl));
  ok(!!(rd.hour === 1), 'RED CONTROL: that memory set aside as if the file held it ⇒ the turn is gone', J(rd));
  // the lock lost while the unreadable ledger is being read again: that read is the takeover's to make
  const midRead = async (Guard = SG) => { let give = null, read = null; const S = sick(Guard, { readLedgerAsync: (f) => (f.endsWith(LEDGER) ? new Promise((r) => { give = () => r(fs.readFileSync(f, 'utf8')); }) : fs.promises.readFile(f, 'utf8')) });
    const done = S.g.recheckLedger().then((v) => { read = v; }); await until(() => give, 'the ledger is read again'); await S.lose(); give(); await turn(); await turn();
    const hour = S.back(); await done; return { read, hour }; };
  const mr = await midRead(), rr = await midRead(redGuard('a read of before the loss taken in', '    if (!unreadable || heldBy) return false;', '    if (!unreadable) return false;'));
  ok(!!(mr.read === false && mr.hour === 1), 'the ledger read again when the lock is already another\'s: nothing is taken in, and once the lock is back its one turn stands', J(mr));
  ok(!!(rr.hour === 2), 'RED CONTROL: that late read taken in ⇒ the file\'s turn is counted twice at the takeover', J(rr));
  // this process's write reached the disk and was not believed; the new keeper read it, its waiting message in it
  const unbelieved = async (Guard = SG) => {
    const d = newDir('unbelieved'), D = disk(d), g = guard(d, { Guard, writer: D.writer }), told = { reason: 'peer-message', identity: ID, reservation: 'frame-1' };
    D.folderFault = 'EIO'; g.note(told); g.flush(); D.folderFault = null;
    const B = disk(d, { pidOf: 'other' }), b = guard(d, { Guard: other, writer: B.writer }); beat(g); await heldNow(g); stop(b, B.writer); g.lockAgain(); g.flush();
    const was = g.reservationState('frame-1'), hour = hourOf(g); g.note({ ...told, carried: true });
    return { was, now: g.reservationState('frame-1'), hour, after: hourOf(g) };
  };
  const ub = await unbelieved(), ru = await unbelieved(redGuard('every reservation forgotten', 'if (!(was && A.reservationState(was, r))) gone.rids.add(r);', 'gone.rids.add(r);'));
  ok(!!(ub.was === 'reserved' && ub.now === 'converted' && ub.after === ub.hour), 'a waiting message the file holds is settled here when its turn runs: one turn', J(ub));
  ok(!!(ru.was === 'reserved' && ru.now === 'reserved'), 'RED CONTROL: remembered as another\'s ⇒ it stays a waiting message that never ends', J(ru));

  // the other hub kept the ledger while this one was SILENT, and ended before it looked: the beat meets no lock at all
  const silent = async (Guard = SG, olderBuild = false) => {
    const d = newDir('silent'), g = guard(d, { Guard }); spend(g); g.flush();
    const B = disk(d, { pidOf: 'other' }), b = guard(d, { Guard: other, writer: B.writer });
    spend(b); spend(b, { identity: ID_B }); const theirs = hourOf(b), theirsB = hourOf(b, ID_B.key); stop(b, B.writer); fs.unlinkSync(path.join(d, LOCK));
    if (olderBuild) fs.writeFileSync(path.join(d, LEDGER), fs.readFileSync(path.join(d, LEDGER), 'utf8').replace(/"by":"[0-9a-f]+",/, ''));   // (an older build names no writer)
    beat(g); await until(() => fs.existsSync(path.join(d, LOCK)), 'the lock is made again by the beat');
    g.flush(); const at = ledgerOf(d);
    return { theirs, theirsB, hour: hourOf(g), b: hourOf(g, ID_B.key), disk: hourOf({ snapshot: () => ({ budget: at.budget }) }), next: ask(g).ok };
  };
  const q = await silent(), rq = await silent(redGuard('a gone lock is a removed one', "lockLost(who === 'mine' || who === 'gone' ? null : { ended: true })", 'lockLost(null)'));
  /** …and it was silent for HOURS: the slots it had booked were counted by that hub then, and are out of the hour by now. Three turns are
   *  asked the moment it is back; the ones not let go are asked again after its first write · `awake` = its beats went on, nobody took it */
  const asleep = async (Guard = SG, awake = false) => {
    const d = newDir('asleep'), g = guard(d, { Guard }); spend(g); g.flush();
    if (!awake) { const B = disk(d, { pidOf: 'other' }), b = guard(d, { Guard: other, writer: B.writer }); spend(b); stop(b, B.writer); fs.unlinkSync(path.join(d, LOCK)); }
    const byB = ledgerOf(d).by, clock = Date.now; Date.now = () => clock() + 2 * HOUR;
    try {
      if (awake) { beat(g); await until(() => g.locks.some((t) => t.ms === BEAT_MS), 'the beat is over'); }
      let ran = 0; for (let i = 0; i < 3; i++) if (spend(g).ok) ran++;
      const atOnce = ran; g.flush();
      if (!awake) await until(() => { g.flush(); return ledgerOf(d).by !== byB; }, 'the file is read, and written again');
      while (ran < 3 && spend(g).ok) ran++;
      return { atOnce, ran, hour: hourOf(g) };
    } finally { Date.now = clock; }
  };
  const z = await asleep(), rz = await asleep(redGuard('slots with no age', 'booked && !closing && !heldBy && sure() ?', 'booked && !closing && !heldBy ?'));
  ok(!!(z.atOnce === 0 && z.ran === 3 && z.hour === 3), 'a hub that was silent for hours starts no turn before a write of its own said whose the ledger is: then three run, and the hour holds three', J(z));
  ok(!!(rz.atOnce === 3 && rz.hour < rz.ran), 'RED CONTROL: its old slots still good ⇒ three turns run at once and the hour, whose other keeper counted them hours ago, holds fewer', J(rz));
  /** the machine's clock put BACK by two hours: how old the booked slots are cannot be told any more */
  const putBack = (Guard = SG) => { const g = guard(newDir('clock-back'), { Guard }), clock = Date.now; spend(g); g.flush(); Date.now = () => clock() - 2 * HOUR; try { const atOnce = ask(g).why || 'let go'; g.flush(); return { atOnce, next: ask(g).why || 'let go' }; } finally { Date.now = clock; } };
  const pb = putBack(), rpb = putBack(redGuard('a clock put back proves the slots young', 'Math.abs(Date.now() - sureAt) < LOCK_STALE_MS', '(Date.now() - sureAt) < LOCK_STALE_MS'));
  ok(!!(pb.atOnce === 'ledger-unwritten' && pb.next === 'let go'), 'the clock put back by two hours: no turn starts on slots whose age cannot be told; the next write says it, and they start again', J(pb));
  ok(!!(rpb.atOnce === 'let go'), 'RED CONTROL: the distance read one way ⇒ after a clock put back the old slots stay good for hours, whoever kept the ledger meanwhile', J(rpb));
  const w = await asleep(SG, true), rw = await asleep(redGuard('a beat that proves nothing', 'askLock(() => touchLock().then(writerOnDisk)', 'askLock(() => writerOnDisk()'), true);
  ok(!!(w.atOnce === 3 && w.hour === 3), 'quiet for hours, its beats going on: the booked slots are good, no turn waits', J(w));
  ok(!!(rw.atOnce === 0), 'RED CONTROL: the beat not counted ⇒ every turn after a quiet minute waits for a write', J(rw));
  /** a storage that takes longer than that for ONE write (91 s placed on each rename of the ledger): a turn is held, its write lands late ·
   *  `none` = no lock · `untouched` = the lock reads and refuses its touch · `taken` = another hub makes a lock behind the write's own last look
   *  at it · `red` = no lift is to come: three writes show it */
  const slowDisk = async (Guard = SG, { none = false, untouched = false, taken = false, red = false } = {}) => {
    const d = newDir('slow-disk'), D = disk(d), touch = fs.promises.utimes; let writes = 0, take = false;
    const answered = (o) => ({ ...o, onWritten: (...a) => { if (take) { take = false; foreign(d); } return o.onWritten(...a); } });
    // (the marker, written behind the ledger, would meet that lock too and say so first: its answer is kept back, or no scene judges the look)
    const writer = taken ? { ...D.writer, dirty: (f, o) => D.writer.dirty(f, f.endsWith(LEDGER) ? answered(o) : { ...o, onWritten() { } }) } : D.writer;
    const g = none ? noLock(d, () => guard(d, { Guard, writer })) : guard(d, { Guard, writer }), unmade = !!g.snapshot().ledgerLockUnmade;
    spend(g); g.flush(); let lifts = 0, off = 2 * HOUR; const no = Guard.onGateFree(({ whys }) => { if (whys.includes('ledger-unwritten')) lifts++; }), clock = Date.now; Date.now = () => clock() + off;
    if (untouched) fs.promises.utimes = async (p, ...a) => { if (String(p) === path.join(d, LOCK)) throw Object.assign(new Error('placed: utimes'), { code: 'EPERM' }); return touch(p, ...a); };
    try {
      const held = ask(g).why || 'let go', was = lifts; D.at = (what, p) => { if (what === 'rename' && p.endsWith(LEDGER)) { writes++; off += SG.LOCK_STALE_MS + 1000; } };
      take = taken; g.flush(); const { by, seq } = ledgerOf(d);
      for (let i = 0; i < 4000 && lifts === was && !(red && writes >= 3) && !g.snapshot().ledgerHeldBy; i++) await new Promise((r) => setTimeout(r, 1));
      return { unmade, held, landed: !!by && seq > 0, writes, lifted: lifts - was, next: ask(g).why || 'let go' };
    } finally { D.at = null; Date.now = clock; fs.promises.utimes = touch; no(); await turn(); g.flush(); }
  };
  const again = () => redGuard('a late landing answered with a write', '    if (!sure()) lookAgain().then(sayLanded); else sayLanded();', '    sayLanded();');
  const sd = await slowDisk(), sn = await slowDisk(SG, { none: true }), su = await slowDisk(SG, { untouched: true }), rsd = await slowDisk(again(), { red: true });
  const lifted = (x) => x.held === 'ledger-unwritten' && x.landed && x.lifted === 1 && x.next === 'let go';
  ok(!!(lifted(sd) && !sd.unmade && lifted(sn) && sn.unmade), 'one write takes longer than the slots are good: at its landing the hub looks whose the ledger is, and the turn held for it is asked again (with a lock, and without)', J({ sd, sn }));
  ok(!!(rsd.held === 'ledger-unwritten' && rsd.landed && rsd.writes >= 3 && rsd.lifted === 0), 'RED CONTROL: that landing answered with another write ⇒ written over and over, the held turn never asked again', J(rsd));
  const rsu = await slowDisk(redGuard('the touch is the proof', 'askLock(() => { sureAt = t; touchLock().catch(() => { }); });', 'askLock(touchLock);'), { untouched: true, red: true });
  ok(!!(lifted(su) && !su.unmade), 'the same with a lock that can be read and not touched: it names this hub, that is enough', J(su));
  ok(!!(rsu.writes >= 3 && rsu.lifted === 0), 'RED CONTROL: only a touched lock believed ⇒ written over and over again', J(rsu));
  const st = await slowDisk(SG, { none: true, taken: true }), rst = await slowDisk(redGuard('no look for a lock', ' && (await noKeeperStands(un.stale))', ''), { none: true, taken: true });
  ok(!!(st.unmade && st.held === 'ledger-unwritten' && st.landed && st.lifted === 0 && st.next === 'ledger-held-elsewhere'), 'without a lock, and another hub made one as that write was answered: no turn is let go, this hub stands back', J(st));
  ok(!!(rst.unmade && rst.lifted === 1 && rst.next === 'let go'), 'RED CONTROL: that lock not asked for ⇒ turns start while the other hub keeps the ledger', J(rst));
  ok(!!(q.theirs === 2 + SLOTS && q.hour === q.theirs && q.b === q.theirsB && q.disk === q.theirs && q.next === true), 'another hub took the lock while this one was silent, spent and ended: its record is read again before a word is written — both counts stand, and turns go on', J(q));
  ok(!!(rq.hour < rq.theirs && rq.disk < rq.theirs), 'RED CONTROL: a lock that is gone read as one a person removed ⇒ what the other hub spent is written over', J(rq));
  const qo = await silent(SG, true), rqo = await silent(redGuard('only a named writer is another', "lockLost(who === 'mine' || who === 'gone' ? null", "lockLost(who !== 'other' ? null"), true);
  ok(!!(qo.theirs === 2 + SLOTS && qo.hour === qo.theirs && qo.disk === qo.theirs), 'the same with a file that names no writer (an older build\'s): read again before a word is written', J(qo));
  ok(!!(rqo.hour < rqo.theirs), 'RED CONTROL: a file whose writer cannot be told taken for its own ⇒ written over', J(rqo));

  // a write made under an EARLIER taking of the lock, held by the storage until this hub has the lock again
  const D = newDir('late-take'), asks = [], real = disk(D).writer, file = path.join(D, LEDGER);
  const g = guard(D, { writer: { ...real, dirty: (f, o) => { if (f === file) asks.push(o.keeper); return real.dirty(f, o); } } });
  spend(g); g.flush(); const first = asks[asks.length - 1];
  { const B = disk(D, { pidOf: 'other' }), b = guard(D, { Guard: other, writer: B.writer }); beat(g); await until(() => g.snapshot().ledgerHeldBy, 'the lock taken by the other hub'); spend(b); stop(b, B.writer); }
  g.lockAgain(); g.flush(); const now = asks[asks.length - 1], stands = fs.readFileSync(file, 'utf8');
  const lateJob = (Thread, keeper) => { let code = null; try { Thread.writeJob({ file, tmp: file + '.tmp-late', parts: ['{"late":true}'], keeper }); } catch (e) { code = e.code || String(e); } const over = fs.readFileSync(file, 'utf8') !== stands; fs.writeFileSync(file, stands); return { code, over }; };
  const T = require(path.join(REPO, THREAD)), RT = require(MUT.write(THREAD, anchored(text(THREAD), ' || (Number(h.take) || 0) !== m.keeper.take) throw', ') throw', 'any taking of it'), 'any-taking'));
  const old = lateJob(T, first), fresh = lateJob(T, now), ra = lateJob(RT, first);
  ok(!!(first.token === now.token && first.take < now.take && old.code === 'ENOTKEEPER' && !old.over && fresh.code === null && fresh.over), 'a write of before the loss that comes through once the lock is back is refused — what the other hub kept meanwhile stands; a write of this taking lands', J({ first: first.take, now: now.take, old, fresh }));
  ok(!!(ra.code === null && ra.over), 'RED CONTROL: the lock read by its process alone ⇒ the old write lands over it', J(ra));
  // a lock that cannot be READ says nothing: that write failed (tried again by the writer), never «another keeps it» (final)
  const sickLock = (Thread) => { const P = Object.create(fs); P.readFileSync = (f, ...a) => { if (String(f).endsWith(LOCK)) throw Object.assign(new Error('placed: read'), { code: 'EIO' }); return fs.readFileSync(f, ...a); }; let code = null; try { Thread.writeJob({ file, tmp: file + '.tmp-sick', parts: ['{"late":true}'], keeper: now }, P); } catch (e) { code = e.code || String(e); } return { code, stands: fs.readFileSync(file, 'utf8') === stands }; };
  const sl = sickLock(T), rs = sickLock(require(MUT.write(THREAD, anchored(text(THREAD), "if (e && e.code && e.code !== 'ENOENT') throw e; ", '', 'a sick lock is no lock'), 'sick-lock')));
  ok(!!(sl.code === 'EIO' && sl.stands), 'a lock that cannot be read: nothing is written, and the write is one that FAILED', J(sl));
  ok(!!(rs.code === 'ENOTKEEPER'), 'RED CONTROL: read as another\'s ⇒ final, never tried again', J(rs));
}

console.log('§5b a ledger kept WITHOUT its lock (the folder refuses one): never over the file of a hub that made one since');
{
  const THEIRS = J({ v: 1, seq: 99, by: 'f'.repeat(18), budget: { v: 1, identities: { [ID_B.key]: [{ at: Date.now(), reason: 'auto-resume' }] }, instance: [{ at: Date.now(), reason: 'auto-resume' }], notices: {}, attended: [] }, nudge: {}, open: { n: SLOTS, holds: [] } });
  const over = async (Guard = SG) => {
    const d = newDir('unmade'), g = noLock(d, () => guard(d, { Guard })), unmade = !!g.snapshot().ledgerLockUnmade, own = spend(g).ok; g.flush();
    const wrote = countsOf({ snapshot: () => ({ budget: ledgerOf(d).budget }) }).hour;
    foreign(d); fs.writeFileSync(path.join(d, LEDGER), THEIRS); spend(g); g.flush();
    const stands = fs.readFileSync(path.join(d, LEDGER), 'utf8') === THEIRS; if (stands) await heldNow(g);
    return { unmade, own, wrote, stands, next: ask(g).why || 'let go' };
  };
  const a = await over(), r = await over(redGuard('no lock, no keeper named', ': lockUnmade ? { lock: lockFile, token: myToken, take: 0, unmade: true, stale: lockUnmade.stale } : null);', ': null);'));
  ok(!!(a.unmade && a.own && a.wrote === 1 && a.stands && a.next === 'ledger-held-elsewhere'), 'no lock and nobody else: the ledger is written and turns go on; another hub makes the lock and writes: its file stands, and this one starts none', J(a));
  ok(!!(r.unmade && !r.stands), 'RED CONTROL: a write that names no keeper lands over it', J(r));
  /** a lock nobody lives behind stands, and the folder refuses to take it over */
  const left = (Writer = SW) => { const d = newDir('left'); leftBehind(d); const g = noLock(d, () => guard(d, { writer: disk(d, { Writer }).writer })); return { unmade: !!g.snapshot().ledgerLockUnmade, landed: !!ledgerOf(d).by, next: ask(g).why || 'let go' }; };
  const l = left(), rl = left(redWriter('a left lock is a keeper', "if (m.keeper.unmade && (!there || (h ? String(h.token || '') : 'torn') === m.keeper.stale)) {", 'if (m.keeper.unmade && !there) {'));
  ok(!!(l.unmade && l.landed && l.next === 'let go'), 'the lock a gone process left stands in a folder that refuses a new one: the ledger is written all the same, turns go on', J(l));
  ok(!!(rl.unmade && !rl.landed && rl.next === 'ledger-unwritten'), 'RED CONTROL: that lock read as a keeper\'s ⇒ nothing lands and no turn ever starts', J(rl));
  const remake = (g) => { const t = g.locks.find((x) => x.ms === SG.LOCK_UNMADE_RETRY_MS); t.fn(); g.flush(); };
  /** another hub made the lock, kept the ledger and ended between two asks of this one's */
  const between = (Guard = SG) => {
    const d = newDir('between'), g = noLock(d, () => guard(d, { Guard })); spend(g); g.flush();
    const B = disk(d, { pidOf: 'other' }), b = guard(d, { Guard: other, writer: B.writer }); spend(b); spend(b, { identity: ID_B }); const theirs = hourOf(b); stop(b, B.writer); fs.unlinkSync(path.join(d, LOCK));
    remake(g); return { theirs, hour: hourOf(g), disk: countsOf({ snapshot: () => ({ budget: ledgerOf(d).budget }) }).hour, next: ask(g).ok };
  };
  const b = between(), rb = between(redGuard('the lock made, the file not read', '      readAgain(now); return;', '      armBeat(); persist(true); return;'));
  ok(!!(b.theirs === 2 + SLOTS && b.hour === b.theirs && b.disk === b.theirs && b.next === true), 'the lock can be made at last, and another hub kept the ledger meanwhile: its record is read before a word is written', J(b));
  ok(!!(rb.hour < rb.theirs && rb.disk < rb.theirs), 'RED CONTROL: the lock made and the file not read ⇒ the other hub\'s turns are written over', J(rb));
  /** …and this one WRITES before it asks for the lock again: there is no lock to say so, only that hub's file. `kept` = the folder refuses
   *  this one a lock all along · `dead` = that hub was killed: its lock stands, nobody behind it · `end` = this one stops instead */
  const unread = async (Guard = SG, { kept = false, dead = false, end = false } = {}) => {
    const d = newDir('unread'), W = disk(d), g = noLock(d, () => guard(d, { Guard, writer: W.writer })); spend(g); g.flush();
    const B = disk(d, { pidOf: 'other' }), b = guard(d, { Guard: other, writer: B.writer }); spend(b); spend(b, { identity: ID_B }); const theirs = { a: hourOf(b), b: hourOf(b, ID_B.key) }; stop(b, B.writer); fs.unlinkSync(path.join(d, LOCK));
    if (dead) leftBehind(d);
    const file = fs.readFileSync(path.join(d, LEDGER), 'utf8'), on = kept || dead || end ? refuseLock(d) : () => { };
    const mine = spend(g).ok;   // let go before it knows: inside the slots its last write booked, which that hub's start counted
    if (end) { stop(g, W.writer); for (let i = 0; i < 3; i++) await turn(); on(); return { mine, stands: fs.readFileSync(path.join(d, LEDGER), 'utf8') === file }; }
    g.flush(); const stands = fs.readFileSync(path.join(d, LEDGER), 'utf8') === file;
    for (let i = 0; i < 20 && ledgerOf(d).by === JSON.parse(file).by; i++) { await turn(); g.flush(); }
    const r = { theirs, mine, stands, hour: hourOf(g), other: hourOf(g, ID_B.key), disk: countsOf({ snapshot: () => ({ budget: ledgerOf(d).budget }) }).hour, landed: ledgerOf(d).by !== JSON.parse(file).by, unmade: !!g.snapshot().ledgerLockUnmade, next: ask(g).why || 'let go' };
    on(); for (let i = 0; i < 5; i++) await turn(); return r;
  };
  const whole = (x, unmade) => x.mine && x.stands && x.landed && x.theirs.a === 2 + SLOTS && x.hour === x.theirs.a && x.disk === x.theirs.a && x.other === x.theirs.b && x.unmade === unmade && x.next === 'let go';
  const blind = () => redGuard('no word of what was last read', 'keeper: { ...keeperOf(), read: { by: diskBy, seq: diskSeq } } });', 'keeper: keeperOf() });');
  const u = await unread(), ru = await unread(blind());
  ok(!!whole(u, false), 'the same, and this one writes first: nothing lands over that hub\'s file, the lock is made at once and the file read — its turns and this one\'s each counted once', J(u));
  ok(!!(!ru.stands && ru.disk < ru.theirs.a), 'RED CONTROL: a write that does not say what this process last read lands over it', J(ru));
  const uk = await unread(SG, { kept: true }), rk1 = await unread(blind(), { kept: true });
  ok(!!whole(uk, true), 'and while the folder still refuses this one a lock: the file is read, and the ledger goes on without one', J(uk));
  ok(!!(!rk1.stands && rk1.disk < rk1.theirs.a), 'RED CONTROL: the same blind write, no lock to be had', J(rk1));
  const stays = () => redGuard('refused and not read', 'if (lockUnmade && !closing) readAgain(); }); return; }', 'if (lockUnmade && !closing) persist(true); }); return; }');
  const ud = await unread(SG, { dead: true }), rd = await unread(stays(), { dead: true });
  ok(!!whole(ud, true), 'and when that hub was killed and left its lock behind: refused by the lock first, then read', J(ud));
  ok(!!(rd.stands && !rd.landed && rd.hour < rd.theirs.a), 'RED CONTROL: a refused write that reads nothing is refused for ever', J(rd));
  const ue = await unread(SG, { end: true }), re = await unread(blind(), { end: true });
  ok(!!(ue.mine && ue.stands), 'a stop there leaves that hub\'s file as it is, byte for byte (what this one let go since is inside the slots it counted: judged above)', J(ue));
  ok(!!(re.mine && !re.stands), 'RED CONTROL: the blind stop writes over it', J(re));
  /** the folder refused every write until then: there is no file, and what is in memory is the record */
  const never = (Guard = SG, before = false) => { const d = newDir('never'), D = disk(d); if (before) { const E = disk(d), e = guard(d, { Guard: other, writer: E.writer }); spend(e); stop(e, E.writer); fs.unlinkSync(path.join(d, LOCK)); } D.fault = 'EACCES'; const g = noLock(d, () => guard(d, { Guard, writer: D.writer })); g.note({ reason: 'peer-message', identity: ID }); const none = !fs.existsSync(path.join(d, LEDGER)); D.fault = null; remake(g); return { none, hour: hourOf(g), next: ask(g).ok }; };
  const n = never(), rn = never(redGuard('no file read as no turn', '    if (ld.missing) { armBeat(); persist(true); return; }\n', ''));
  ok(!!(n.none && n.hour === 1 && n.next === true), 'a folder that refused every write until now: the turn counted in memory stands', J(n));
  ok(!!(rn.none && rn.hour === 0), 'RED CONTROL: the missing file taken as the record ⇒ that turn is gone', J(rn));
  /** …and the ledger an earlier run left is there: nobody wrote it since this process read it, so what is in memory is the record */
  const k = never(SG, true), rk = never(redGuard('the earlier run\'s file taken as another keeper\'s', ' || (at > 0 && (raw.by || null) === diskBy && at === diskSeq); };', '; };'), true);
  ok(!!(k.hour === 2 && k.next === true), 'the same folder with the ledger an earlier run left: its one turn and the one counted in memory both stand', J(k));
  ok(!!(rk.hour === 1), 'RED CONTROL: that file read as another keeper\'s newer record ⇒ the turn in memory is gone', J(rk));
}

console.log('§6 the stop: the exact count, no slot left open');
{
  const scene = (Guard, fault = null) => { const d = newDir('stop'), D = disk(d), logs = [], g = guard(d, { Guard, writer: D.writer, logs }); spend(g); spend(g); ask(g); D.fault = fault; stop(g, D.writer); const s = start(killed(d)); return { hour: s.hour, said: s.said.length, unclean: s.said.filter((l) => /no clean stop after it/.test(l)).length, open: ledgerOf(d).open || null, last: ask(g).why, words: logs.filter((l) => /the stop could not close the booked slots/.test(l)).length }; };
  const a = scene(SG);
  ok(!!(a.hour === 3 && a.open.n === 0 && a.open.holds.length === 1 && a.said === 1 && a.unclean === 0), 'two turns counted and one still running at a clean stop: the next start counts exactly three, and does not call the stop unclean', J(a));
  ok(!!(a.last === 'ledger-unwritten'), 'after the stop no turn nobody typed is let go', J(a.last));
  const r = scene(redGuard('the stop books slots', 'if (closing || !wanted || settingsHeld()) return 0;', 'if (!wanted || settingsHeld()) return 0;'));
  ok(!!(r.hour > 3), 'RED CONTROL: a stop that leaves its slots open costs the next start turns that never were', J(r));
  const f = scene(SG, 'ENOSPC');
  ok(!!(f.hour >= 3 && f.said === 1 && f.unclean === 1 && f.words === 1), 'a stop that cannot write leaves the slots open, says so, and the next start counts them', J(f));
  const S = text('server.js'), at = (s, from = 0) => S.indexOf(s, from);
  const down = at('\nfunction shutdown()'), crash = at('hubMemory.crash()');
  ok(!!(crash > 0 && at('deliver.releaseParkedHolds()', crash) > crash && at('deliver.releaseParkedHolds()', crash) < at('spendGuard.stop()', crash) && at('deliver.closeRetries()', down) > down && at('deliver.closeRetries()', down) < at('spendGuard.stop()', down)), 'server.js: what waits in the park gives its places back before that stop, on both roads');
  ok(!!(down > 0 && crash > 0 && at('spendGuard.stop()', crash) > crash && at('spendGuard.stop()', crash) < at('exitFlush', crash) && at('spendGuard.stop()', down) > down && at('spendGuard.stop()', down) < at('SW0.beginExit()', down)), 'server.js: the guard\'s stop stands before the writer\'s exit flush on both roads (a stop, and an error the hub still sees)');
}

console.log('§7 a start that finds open slots says it once, by a number, and they leave with their window');
{
  const d = newDir('says'); { const g = guard(d); spend(g); g.flush(); }
  const to = killed(d), a = start(to), n = SLOTS, c = countsOf(a.g), t = Date.now();
  ok(!!(a.said.length === 1 && a.said[0].startsWith(`[spend] ${n} turns nobody typed were still open`) && !a.said[0].includes(ROOT) && !/sub-a/.test(a.said[0])), 'one line, by the number alone (no account, no path)', J(a.said));
  ok(!!(c.hour === n + 1 && a.other === n && c.instanceDay === n + 1 && c.producers.hour[SA.LEFT_OPEN] === n), 'every account counts them (which one they billed is not known), this instance once, under a name of their own', J(c));
  const later = (ms, Rules) => countsOf(a.g, ID.key, t + ms, Rules);
  ok(!!(later(HOUR + 60_000).hour === 0 && later(HOUR + 60_000).day === n + 1 && later(24 * HOUR + 60_000).day === 0), 'an hour later they are out of the hour, a day later out of the day — as any turn', J({ h: later(HOUR + 60_000), d: later(24 * HOUR + 60_000).day }));
  const R = redRules('slots that never leave', 'leftIn = (ms) => left.filter((x) => x.at > now - ms)', 'leftIn = () => left');
  ok(!!(later(HOUR + 60_000, R).hour === n), 'RED CONTROL: slots counted with no window never leave the hour', J(later(HOUR + 60_000, R).hour));
  /** a day of crashes, pure: one row a start, 101 of them — past 100 the two oldest become one */
  const folded = (Rules) => { let s = Rules.emptyBudget(), sum = 0; for (let i = 0; i <= 100; i++) { sum += i + 1; s = Rules.countLeftOpen(s, { n: i + 1, holds: [] }, t - (101 - i) * 60_000); } return { sum, rows: s.leftOpen.length, day: Rules.spendCounts(s, ID.key, t).day, oldest: Math.round((t - s.leftOpen[0].at) / 60_000) }; };
  const fo = folded(SA), rf = folded(redRules('the oldest row dropped', 'l.unshift({ at: b.at, n: a.n + b.n });', 'l.unshift(b);')), re = folded(redRules('the fold at the earlier instant', 'l.unshift({ at: b.at, n: a.n + b.n });', 'l.unshift({ at: a.at, n: a.n + b.n });'));
  ok(!!(fo.rows === 100 && fo.day === fo.sum && fo.oldest === 100), 'a hundred and one starts that found slots open in one day: a hundred rows, the count the same, the two oldest one row at the LATER instant (it never leaves early)', J(fo));
  ok(!!(rf.day === rf.sum - 1 && re.oldest === 101), 'RED CONTROL: the oldest row dropped ⇒ the count falls; the earlier instant kept ⇒ that row leaves the day before its turns do', J({ rf, re }));
  const W = disk(to), g2 = guard(to, { writer: W.writer }); const kin = hourOf(g2); stop(g2, W.writer); const s2 = start(to);
  ok(!!(kin === n + 1 && s2.hour === n + 1 && s2.said.length === 0), 'a clean stop and a start after it: the same count, nothing said again', J({ kin, hour: s2.hour, said: s2.said }));
  const old = newDir('older-build'); fs.writeFileSync(path.join(old, LEDGER), J({ v: 1, seq: 3, budget: { v: 1, identities: { [ID.key]: [{ at: t, reason: 'auto-resume' }] }, instance: [{ at: t, reason: 'auto-resume' }], notices: {}, attended: [] }, nudge: {} }));
  const o = start(old);
  ok(!!(o.hour === 1 && o.said.length === 0 && SA.openSlotsOf({ open: { n: 'x', holds: [] } }).n === SLOTS && SA.openSlotsOf({}) === null), 'a ledger an older build wrote has no slots: nothing is counted, nothing said; a count that does not read is the whole booking, never none', J(o.logs));
}

console.log('§7b a turn a stop cut, told after the start by its producer (a reset credit that went out, a pool\'s move that landed), is ONE turn');
{
  const CREDIT = 'codex-reset-credit', tell = (g, hold, now) => g.note({ reason: CREDIT, identity: ID, hold, ...(now ? { now } : {}) });
  /** let go, written as open, killed; the next start counts it, then its producer tells it by the hold its record kept — twice */
  const scene = (Guard) => {
    const d = newDir('cut'), g = guard(d, { Guard }), v = ask(g); g.flush();
    const s = start(killed(d), { Guard }), at = [s.hour], own = ask(s.g); s.g.note({ reason: 'auto-resume', identity: ID, hold: own.hold }); at.push(hourOf(s.g));
    tell(s.g, v.hold); at.push(hourOf(s.g)); const by = countsOf(s.g).producers.hour; tell(s.g, v.hold); at.push(hourOf(s.g)); tell(s.g, null); at.push(hourOf(s.g));
    return { at, credit: by[CREDIT] || 0, open: by[SA.LEFT_OPEN] || 0 };
  };
  const B = 1 + SLOTS, a = scene(SG);
  ok(!!(J(a.at) === J([B, B + 1, B + 1, B + 1, B + 2]) && a.credit === 1 && a.open === SLOTS), 'counted once, at the start; told by its hold it only gets its producer\'s name, and told again nothing; a turn told with no hold is a turn of its own', J(a));
  const r = scene(redGuard('a hold of another process says nothing', ' hid: theirs,', ''));
  ok(!!(J(r.at) === J([B, B + 1, B + 2, B + 3, B + 4])), 'RED CONTROL: the hold\'s name not read ⇒ the turn the start counted is counted again when it is told', J(r));
  const u = scene(redGuard('a hold named by its number alone', 'const hold = `h${++holdSeq}-${myToken}`;', 'const hold = `h${++holdSeq}`;'));
  ok(!!(u.at[1] === B), 'RED CONTROL: holds named alike in every process ⇒ the next one\'s own first turn is taken for the cut one and is never counted', J(u));
  /** …told while the ledger cannot be read: the stamp carries the name, and the count of the open slots passes it when it reads again */
  const blind = async (Guard) => {
    const d = newDir('cut-blind'), g = guard(d, { Guard }), v = ask(g); g.flush(); const at = killed(d), logs = []; let bad = true;
    const n = guard(at, { Guard, logs, more: { readLedgerSync: (f) => { if (bad && f.endsWith(LEDGER)) throw Object.assign(new Error('placed: read'), { code: 'EIO' }); return fs.readFileSync(f, 'utf8'); } } });
    const why = ask(n).why; tell(n, v.hold); bad = false; const read = n.recheckLedger(); await until(() => !ask(n, { hold: false }).why || ask(n, { hold: false }).why !== 'ledger-unreadable', 'the ledger reads again'); n.flush(); await read;
    return { why, hour: hourOf(n), said: logs.filter((l) => START.test(l)).map((l) => l.replace(/^\[spend\] (\d+).*$/, '$1')) };
  };
  const b = await blind(SG), rb = await blind(redGuard('the open slots counted blind', 'holds: open.holds.filter((h) => !A.holdStamped(state, h.id))', 'holds: open.holds'));
  ok(!!(b.why === 'ledger-unreadable' && b.hour === B && J(b.said) === J([String(SLOTS)])), 'told while the ledger could not be read, which then reads again with that hold open: one turn, and the start\'s line says the others alone', J(b));
  ok(!!(rb.hour === B + 1), 'RED CONTROL: counted again with the open slots', J(rb));
  /** …told while another process keeps the ledger, whose start counted the hold: the two records joined hold it once, under its producer */
  const t = Date.now(), one = (reason) => ({ v: 1, identities: { [ID.key]: [{ at: t, reason, hid: 'h1-gone' }] }, instance: [{ at: t, reason, hid: 'h1-gone' }], notices: {}, attended: [] });
  const join = (Rules) => { const m = Rules.mergeBudget(one(SA.LEFT_OPEN), one(CREDIT)); return [m.identities[ID.key].map((x) => x.reason).join(), m.instance.map((x) => x.reason).join()]; };
  const m = join(SA), rm = join(redRules('a hold\'s name is no name', "t.hid ? `h|${t.hid}` : null", 'null'));
  ok(!!(J(m) === J([CREDIT, CREDIT])), 'told here while another process counted its hold as open: joined, one turn, by its producer\'s name', J(m));
  ok(!!(J(rm) === J([`${SA.LEFT_OPEN},${CREDIT}`, `${SA.LEFT_OPEN},${CREDIT}`])), 'RED CONTROL: joined by reservation names alone ⇒ two', J(rm));
}

console.log('§8 a person\'s own hand is no loss: the ledger removed, an older copy put back');
{
  const scene = async (Guard) => {
    const d = newDir('hand'), D = disk(d), g = guard(d, { Guard, writer: D.writer }); spend(g); spend(g); g.flush(); const kept = fs.readFileSync(path.join(d, LEDGER));
    // a loss is a turn NEWER than the copy's newest (countLost): the two turns behind the copy wait for the clock to read past that stamp, else a quick
    // machine lets them go in its very millisecond and the rule rightly sees none
    const newest = SA.countedOf(JSON.parse(kept).budget).newestAt; await until(() => Date.now() > newest, 'the clock reads past the copy\'s newest stamp');
    spend(g); spend(g); g.flush(); stop(g, D.writer); const at = killed(d); fs.writeFileSync(path.join(at, LEDGER), kept);
    const T = forYou(), s = start(at, { Guard, todos: T }); return { hour: s.hour, said: s.said.length, items: T.items.map((i) => i.text) };
  };
  const a = await scene(SG), r = await scene(redGuard('an older copy\'s slots counted', '    if (!o || (marker && (seqOf(raw) || 0) < marker.seq)) return null;', '    if (!o) return null;'));
  ok(!!(a.hour === 2 && a.said === 0 && a.items.length === 1 && /^An older copy/.test(a.items[0])), 'an older copy put back starts as its own notice says: its two turns, no slot counted', J(a));
  ok(!!(r.hour > 2), 'RED CONTROL: the older copy\'s slots counted as a loss', J(r));
  const d = newDir('removed'), g = guard(d); spend(g); g.flush(); const at = killed(d); fs.unlinkSync(path.join(at, LEDGER));
  const T = forYou(), s = start(at, { todos: T });
  ok(!!(s.hour === 0 && s.said.length === 0 && T.items.length === 1 && /was removed/.test(T.items[0].text)), 'a ledger removed by hand starts over, and For you says so, as before', J({ hour: s.hour, items: T.items.map((i) => i.text) }));
}

console.log('§9 the ask again is the write\'s landing — once, and never a timer of a producer');
{
  const scene = async (Guard) => {
    const d = newDir('lift'), D = disk(d), g = guard(d, { Guard, writer: D.writer }), lifts = [], off = Guard.onGateFree((e) => lifts.push(e.whys.join()));
    D.fault = 'EIO'; let let1 = 0; for (let i = 0; i < SLOTS + 5; i++) if (ask(g).ok) let1++;
    await turn(); await turn(); const timers = g.timers.map((t) => t.ms); for (const t of g.timers.splice(0)) t.fn(); await turn(); const early = lifts.length;   // (every timer the held asks armed, run now)
    D.fault = null; g.flush(); await turn(); const at = lifts.length; g.flush(); await turn(); off();
    return { let1, early, at, after: lifts.length, whys: lifts[0], timers, next: ask(g).ok };
  };
  const a = await scene(SG);
  ok(!!(a.let1 === SLOTS && a.early === 0 && a.at === 1 && a.after === 1 && a.whys === 'ledger-unwritten' && a.next), 'five held asks and a storage that heals: ONE lift, at the landing, by its name; the next landing says none; turns start again', J(a));
  const [look, count] = [...a.timers].sort((x, y) => x - y);   // the count's window began at the first line it swallowed: a millisecond may have gone since
  ok(!!(a.timers.length === 2 && look === SG.UNWRITTEN_LOOK_MS && count <= SG.REFUSE_LOG_MS && count > SG.REFUSE_LOG_MS - 1000 && a.early === 0), 'five held asks armed two timers in all — the one look for For you, the journal\'s count of swallowed lines — and neither, run, says a lift', J({ timers: a.timers, early: a.early }));
  const r = await scene(redGuard('a landing that says nothing', '    if (liftOwed.size) {', '    if (!liftOwed.size && !booked) {'));
  ok(!!(r.at === 0), 'RED CONTROL: a landing that does not say its lift leaves every held turn waiting', J(r));
}

console.log('§10 For you: one item an episode, renewed in place, closed by the landing; the journal names no path');
{
  const scene = async (Guard, fault = 'ENOSPC') => {
    const d = newDir('told'), D = disk(d), T = forYou(), logs = [], g = guard(d, { Guard, writer: D.writer, todos: T, logs }), t = Date.now();
    D.fault = fault; g.flush(); for (let i = 0; i < SLOTS; i++) ask(g);
    const before = T.items.length; for (let i = 0; i < 5; i++) ask(g);
    const first = T.items.map((i) => ({ adds: i.adds, key: i.itemKey, text: i.text, key18: J(i.i18n && i.i18n.text), detail: i.detail, status: i.status }));
    ask(g, { now: t + 6 * HOUR + 60_000 }); const renewed = T.items.map((i) => i.adds);
    D.fault = null; g.flush(); await turn(); const closed = T.items.map((i) => i.status);
    D.fault = fault; g.flush(); for (let i = 0; i < 2 * SLOTS; i++) ask(g);
    return over(D, { before, first, renewed, closed, second: T.items.length, logs });
  };
  const a = await scene(SG), one = a.first[0] || {};
  ok(!!(a.before === 0 && a.first.length === 1 && one.adds === 1 && one.key === 'spend-ledger-unwritten' && one.status === 'open' && /is not on disk yet/.test(one.text) && /is not saved to disk yet/.test(one.key18) && /ENOSPC/.test(one.detail)), 'a disk that refuses and five held asks: one item (none while nothing was held), with the code', J(a.first));
  ok(!!(J(a.renewed) === '[2]' && J(a.closed) === '["done"]' && a.second === 2), 'still refusing six hours later: the same item renewed; the landing closes it; the next episode files its own', J({ renewed: a.renewed, closed: a.closed, second: a.second }));
  const bad = (logs) => logs.filter((l) => l.includes(ROOT) || /placed:/.test(l));
  ok(!!(bad(a.logs).length === 0 && a.logs.some((l) => /persist failed: ENOSPC — tried again by itself/.test(l)) && a.logs.filter((l) => /persist failed/.test(l)).length === 2 && a.logs.some((l) => /persist written again/.test(l))), 'the journal: the failure once an episode by its code, its end once, and no line names a file\'s path or the error\'s own words', J(a.logs));
  const none = await scene(SG, 'none');
  ok(!!(bad(none.logs).length === 0 && none.logs.some((l) => /persist failed: Error — /.test(l))), 'an error with no code is said by its name, never by its words (they hold the path)', J(none.logs.filter((l) => /persist/.test(l))));
  const r = await scene(redGuard('an item a refused turn', ' || now - (Number(state.notices[UNWRITTEN_SIG]) || 0) <= REFUSE_INBOX_MS) return;', ') return;'));
  ok(!!((r.first[0] || {}).adds > 1), 'RED CONTROL: without the episode\'s stamp every held ask files again', J(r.first.map((x) => x.adds)));
  const r2 = await scene(redGuard('the journal says the error', "    const code = (err && err.code) || (err && err.name) || 'error';\n    if (code === 'EDROPPED') return;   // made again by the writer itself, said by it\n    if (code === 'ENOTKEEPER') { readLock(); return; }   // the lock names another", "    const code = (err && err.message) || 'error';\n    if (code === 'EDROPPED') return;   // made again by the writer itself, said by it\n    if (code === 'ENOTKEEPER') { readLock(); return; }   // the lock names another"), 'none');
  ok(!!(bad(r2.logs).length > 0), 'RED CONTROL: the error\'s own words in the journal name the file\'s path', J(bad(r2.logs).slice(0, 1)));
}

{
  /** a storage that HANGS: the write is out and nobody answers it — no failure to say */
  const hang = (Guard) => { const d = newDir('hang'), T = forYou(), real = disk(d).writer; let out = false; const g = guard(d, { Guard, writer: { ...real, dirty: (f, o) => (out ? undefined : real.dirty(f, o)) }, todos: T });
    out = true; for (let i = 0; i < SLOTS + 2; i++) ask(g); const before = T.items.length, look = g.timers.find((t) => t.ms === SG.UNWRITTEN_LOOK_MS); later(SG.UNWRITTEN_LOOK_MS, () => look.fn()); return { before, details: T.items.map((i) => i.detail) }; };
  const a = hang(SG), r = hang(redGuard('only a failure is told', '!(writeCode || now - a.at >= UNWRITTEN_LOOK_MS)', '!writeCode'));
  ok(!!(a.before === 0 && a.details.length === 1 && /the storage has not answered/.test(a.details[0])), 'a storage that hangs: nothing at first, and one item once a held turn has waited the look\'s length — it says that the storage has not answered', J(a));
  ok(!!(r.details.length === 0), 'RED CONTROL: told of a failure alone ⇒ a storage that hangs holds every turn in silence', J(r));
  /** a turn MARKED behind the landing that had lifted its refusal (an ended conversation's wake is asked inside the resume line), and the next write
   *  hangs: the one look is armed for it too — For you and whoever tells the senders hear of it */
  const marked = async (Guard) => { const d = newDir('marked-late'), T = forYou(), real = disk(d).writer, heard = []; let out = false; const g = guard(d, { Guard, writer: { ...real, dirty: (f, o) => (out ? undefined : real.dirty(f, o)) }, todos: T }), off = Guard.onLedgerStuck(() => heard.push(1));
    for (let i = 0; i < SLOTS + 1; i++) ask(g); g.flush(); await turn(); const over = !g.timers.some((t) => t.ms === SG.UNWRITTEN_LOOK_MS); out = true; Guard.noteGateWait('ledger-unwritten');
    const look = g.timers.find((t) => t.ms === SG.UNWRITTEN_LOOK_MS); if (look) later(SG.UNWRITTEN_LOOK_MS, () => look.fn()); await turn(); off(); return { over, armed: !!look, items: T.items.length, heard: heard.length }; };
  const m = await marked(SG), rm = await marked(redGuard('a mark that arms no look', "if (why === 'ledger-unwritten' && unwrittenLast) waitUnwritten(unwrittenLast, null, Date.now()); else persist(true);", 'persist(true);'));
  ok(!!(m.over && m.armed && m.items === 1 && m.heard === 1), 'a turn marked behind its lift, and the next write hangs: said as the first would have been — one item, and the senders\' word', J(m));
  ok(!!(rm.over && !rm.armed && rm.items === 0 && rm.heard === 0), 'RED CONTROL: a mark that arms no look ⇒ that turn waits in silence for as long as the storage hangs', J(rm));
  /** the start's own write is waited for before the loop's first turn: never without a bound */
  const bounds = (Guard) => { const d = newDir('bound'), real = disk(d).writer, waits = []; guard(d, { Guard, asked: false, writer: { ...real, flushSync: (f, o) => { waits.push({ ms: o && o.budgetMs, until: o && o.deadline }); return real.flushSync(f, o); } } }); return waits; };
  const b = bounds(SG), rb = bounds(redGuard('a start with no bound', 'flush(START_WRITE_MS);', 'flush();')), each = bounds(redGuard('a bound a file', ', ...(typeof writer.flushDeadline === \'function\' ? { deadline: writer.flushDeadline(bound) } : {}) };', ' };'));
  ok(!!(b.length === 2 && b.every((x) => x.ms > 0 && x.ms <= 2000)), 'the start waits for its ledger and its marker within a bound', J(b));
  ok(!!(rb.length === 2 && rb.every((x) => x.ms === undefined)), 'RED CONTROL: a start that names no bound', J(rb));
  ok(!!(Number.isFinite(b[0].until) && b[0].until === b[1].until), '…and the two files share ONE deadline: a storage that hangs holds the start once', J(b));
  ok(!!(each.length === 2 && each.every((x) => x.until === undefined)), 'RED CONTROL: no deadline named ⇒ the bound is one a file, and such a start is held twice as long', J(each));
}

console.log('§11 a burst and a batch');
{
  const burst = async (Guard) => { const g = guard(newDir('burst'), { Guard }); let no = 0; for (let i = 0; i < 10; i++) { for (let k = 0; k < SLOTS / 2; k++) if (!ask(g).ok) no++; await turn(); } return no; };
  const a = await burst(SG), r = await burst(redGuard('no early write', '    if (runsLow()) persist(true);\n    return hold;', '    return hold;'));
  ok(!!(a === 0), `${5 * SLOTS} turns, ${SLOTS / 2} a turn of the loop: none is held — half the slots used asks the next write at once`, J({ held: a }));
  ok(!!(r > 0), 'RED CONTROL: without that early ask an ordinary burst is held for the write\'s debounce', J({ held: r }));
  const batch = async (Guard) => { const g = guard(newDir('batch'), { Guard }), n = SLOTS + 4, items = Array.from({ length: n }, (_, i) => ({ sessionId: 's' + i, identity: ID })); const v1 = g.authorizeBatch({ reason: 'auto-resume', items }); g.flush(); await turn(); const v2 = g.authorizeBatch({ reason: 'auto-resume', items }); return { first: v1.why, held: v1.holds ? v1.holds.length : 0, then: v2.ok ? v2.holds.length : v2.why }; };
  const b = await batch(SG), rb = await batch(redGuard('a batch books nothing', '    if (n > 1) batchAhead = { n, until: now + BATCH_AHEAD_MS };\n', ''));
  ok(!!(b.first === 'ledger-unwritten' && b.held === 0 && b.then === SLOTS + 4), 'a gated batch larger than the slots is held whole, its size is booked by the next write, and it starts whole at that landing', J(b));
  ok(!!(rb.then === 'ledger-unwritten'), 'RED CONTROL: its size not booked ⇒ it is held for good', J(rb));
}

console.log('§12 the asks do no file work on the hub\'s loop; a guard made again in one process counts exactly');
{
  const CALLS = ['openSync', 'writeFileSync', 'writeSync', 'renameSync', 'fsyncSync', 'readFileSync', 'statSync', 'unlinkSync', 'linkSync'];
  const scene = (Guard) => { const g = guard(newDir('loop'), { Guard }); let n = 0; const was = {}; for (const k of CALLS) { was[k] = fs[k]; fs[k] = function (...a) { n++; return was[k].apply(this, a); }; } try { for (let i = 0; i < SLOTS + 2; i++) spend(g); } finally { Object.assign(fs, was); } return n; };
  const a = scene(SG), r = scene(redGuard('a write inside the ask', "    pending = A.reservePending(pending, { id: hold, key, name, at: now, c, loan, free });\n    if (free) return hold;\n    issued += 1;", "    pending = A.reservePending(pending, { id: hold, key, name, at: now, c, loan, free });\n    if (free) return hold;\n    issued += 1; flush();"));
  ok(!!(a === 0), 'ten asks, their notes and two refusals: no file call at all (the write is the writer\'s, later)', J({ calls: a }));
  ok(!!(r > 0), 'RED CONTROL: a write inside the ask is seen', J({ calls: r }));
  const d = newDir('again'), g = guard(d); spend(g); spend(g); g.flush(); spend(g);
  const s = start(d);
  ok(!!(s.hour === 3), 'the guard made again in this very process asks the one before what is open: three turns, no slot more', J({ hour: s.hour, said: s.said }));
}

console.log('§13 through the writer\'s own THREAD: the folder\'s sync and the keeper ride the job to it');
{
  /** `all`: the store asks the third option too (`flushed: false`, its appended lines not synced one by one), and appends a line between its two whole writes */
  const scene = async (Writer = SW, all = false) => {
    const d = newDir('thread'), seen = path.join(d, 'folder-syncs'), lock = path.join(d, LOCK), file = path.join(d, LEDGER);
    const watched = MUT.write(THREAD, anchored(text(THREAD), "const FS = require('fs');", `const FS = Object.assign(Object.create(require('fs')), { fsyncSync(fd) { const f = require('fs'); f.appendFileSync(${J(seen)}, f.fstatSync(fd).isDirectory() ? 's' : 'f'); return f.fsyncSync(fd); } });`, 'the syncs told'), 'watched' + dirs), told = (c) => { try { return fs.readFileSync(seen, 'utf8').split(c).length - 1; } catch { return 0; } };
    const W = Writer.create({ log: quiet, workerPath: watched }), keeper = { lock, token: 'mine', take: 1 };
    // its bound is a named answer, and keeps the loop up while the thread works (the writer's timers and its thread are unref'd: an empty loop ends the run with exit 13)
    const write = (bytes) => new Promise((done) => { const bound = setTimeout(() => done('no answer within 10 s'), 10_000); W.dirty(file, { name: 'spend-budget.write', produce: () => bytes, debounceMs: 0, urgent: true, memory: true, ...(all ? { flushed: false } : {}), syncDir: true, keeper, onWritten: (good, err) => { clearTimeout(bound); done(good ? 'written' : (err && err.code) || 'error'); } }); });
    fs.writeFileSync(lock, J({ token: 'mine', take: 1 })); const first = await write('{"n":1}'), syncs = told('s'), whole = told('f'), line = all ? await write({ append: '\n{"n":"a line"}' }) : null, lines = told('f') - whole;
    fs.writeFileSync(lock, J({ token: 'not-ours', take: 1 })); const second = await write('{"n":2}');
    return { first, syncs, whole, line, lines, second, stands: fs.readFileSync(file, 'utf8') };
  };
  const a = await scene(), r = await scene(MUT.load(WRITER, anchored(text(WRITER), 'rewrite: p.rewrite || null, ...p.asks, folder', 'rewrite: p.rewrite || null, folder', 'a job that asks nothing'), 'asks-nothing'));
  ok(!!(a.first === 'written' && a.syncs >= 1), 'the thread syncs the folder after its rename', J(a));
  ok(!!(a.second === 'ENOTKEEPER' && a.stands === '{"n":1}'), 'the thread reads the lock: a file kept by another is not written over', J(a));
  ok(!!(r.first === 'written' && r.syncs === 0 && r.second === 'written' && r.stands === '{"n":2}'), 'RED CONTROL: a job that carries neither ⇒ no sync, and the write lands over the keeper\'s file', J(r));
  // (主开发 r16751) ONE STORE THAT ASKS ALL THREE: no store does today (the channels' audit asks the first, the spend ledger the other two) — each keeps its own meaning
  const three = await scene(SW, true), rf = await scene(MUT.load(WRITER, anchored(text(WRITER), '    if (p.append && s.flushed === false) msg.flushed = false;\n', '', 'an append that forgets what its store asked'), 'asks-no-flushed'), true);
  ok(!!(three.first === 'written' && three.whole >= 1 && three.syncs >= 1 && three.line === 'written' && three.lines === 0 && three.second === 'ENOTKEEPER' && three.stands === '{"n":1}\n{"n":"a line"}'), 'one store that asks for its lines unsynced, its folder synced and its keeper read: its whole write is synced, and its folder; its line lands unsynced; a file kept by another is not written over', J(three));
  ok(!!(rf.line === 'written' && rf.lines >= 1 && rf.syncs >= 1 && rf.second === 'ENOTKEEPER'), 'RED CONTROL: the first of the three lost on its way to the thread ⇒ each line is synced, the other two hold', J(rf));
}

console.log('§14 a START books nothing (主开发 r16329): what stands booked when a hub ends is spent for the hour and the day, on every account and the instance');
{
  const free = (g) => g.snapshot().ledgerSlots.free, openOf = (d) => ledgerOf(d).open.n, STARTS = 5;
  /** a hub that ends at its start again and again, no turn asked: each start over the folder the one before left */
  const loop = (Guard) => { let d = newDir('loop'); for (let i = 0; i < STARTS; i++) { guard(d, { Guard, asked: false }); d = killed(d); } const s = start(d, { Guard, asked: false }), c = countsOf(s.g); return { hour: c.hour, day: c.day, other: s.other, instance: c.instanceDay, said: s.said.length }; };
  const a = loop(SG), r = loop(redGuard('a start that books', 'if (closing || !wanted || settingsHeld()) return 0;', 'if (closing || settingsHeld()) return 0;')), all = STARTS * SLOTS;
  ok(!!(J(a) === J({ hour: 0, day: 0, other: 0, instance: 0, said: 0 })), `a hub that ends at its start ${STARTS} times, no turn asked: the next start counts none and says nothing`, J(a));
  ok(!!(r.hour === all && r.day === all && r.other === all && r.instance === all), `RED CONTROL: booked at every start ⇒ ${all} spent for the hour and the day, on EVERY account and on the instance, and not one turn ran`, J(r));
  /** the first turn asked for books them, and waits for that landing */
  const first = async (Guard) => {
    const d = newDir('first'), g = guard(d, { Guard, asked: false }), lifts = [], off = Guard.onGateFree((e) => lifts.push(e.whys.join())), before = [free(g), openOf(d)], held = ask(g).why || 'let go', killedThen = start(killed(d), { asked: false }).hour;
    g.flush(); await turn(); off(); const next = ask(g).ok; return { before, held, killedThen, lifts, open: openOf(d), next, after: start(killed(d)).hour };
  };
  const f = await first(SG), rf = await first(redGuard('an ask that books nothing', '    if (A.isHeldWhy(v.why) && v.why !== \'payer-unknown\' && !A.isPictureWhy(v.why)) wanted = true;   // held by the lock', '    // held by the lock'));
  ok(!!(J(f.before) === '[0,0]' && f.held === 'ledger-unwritten' && f.killedThen === 0 && J(f.lifts) === '["ledger-unwritten"]' && f.open === SLOTS && f.next === true && f.after === SLOTS), 'the first turn asked for waits for ONE landing, which books them: it is let go then, and a kill behind it counts it', J(f));
  ok(!!(rf.open === 0 && rf.next === false), 'RED CONTROL: an ask that books none waits for ever', J(rf));
  /** never more booked than the smallest cap in force: a cap of two, of none, and one lowered while more stand booked */
  const capped = (Guard, cap) => { const d = newDir('capped'), g = guard(d, { Guard, cap }); return { open: openOf(d), free: free(g) }; };
  const cut = () => redGuard('booked past the caps', 'Math.min(A.LEDGER_SLOTS + batch, L.perIdentityHour, L.perIdentityDay, L.perInstanceDay)', 'A.LEDGER_SLOTS + batch');
  const two = capped(SG, 2), none = capped(SG, 0), r2 = capped(cut(), 2);
  ok(!!(two.open === 2 && two.free === 2 && none.open === 0), 'a cap of two books two, a cap of none books none', J({ two, none }));
  ok(!!(r2.open === SLOTS), 'RED CONTROL: the caps not read ⇒ a kill counts more than the whole cap', J(r2));
  const lowered = (Guard) => { const d = newDir('lowered'), D = disk(d); let cap = 100; const g = guard(d, { Guard, writer: D.writer, more: { serverSetting: (k) => (/^spend\.unattendedPer/.test(k) ? cap : undefined) } }), was = openOf(d); cap = 3; Guard.noteLimitsWritten({ cap: 100 }, { cap }); const owed = !!D.writer.pending(path.join(d, LEDGER)); D.writer.flushSync([path.join(d, LEDGER)]); return { was, owed, open: openOf(d), free: free(g) }; };
  const l = lowered(SG), rl = lowered(redGuard('a cap lowered in silence', '  if (lastGuard) lastGuard.limitsMoved();\n', ''));
  ok(!!(l.was === SLOTS && l.owed && l.open === 3 && l.free === 3), 'a cap lowered to three while eight stand booked: the ledger is written again within half a second, three booked', J(l));
  ok(!!(!rl.owed && rl.open === SLOTS), 'RED CONTROL: not told of the caps ⇒ eight stand booked until some later turn', J(rl));
  /** one batch of twelve over four accounts, three an hour each: more than any one account's cap, and lawful */
  const wide = (Guard) => { const d = newDir('wide'), g = guard(d, { Guard, more: { serverSetting: (k) => (k === 'spend.unattendedPerIdentityHour' ? 3 : /^spend\.unattendedPer/.test(k) ? 100 : undefined) } }), items = Array.from({ length: 12 }, (_, i) => ({ sessionId: 's' + i, identity: { key: 'sub-' + (i % 4), name: 'n' + (i % 4) } })), ask12 = () => g.authorizeBatch({ reason: 'auto-resume', items }), one = ask12().why; g.flush(); const v = ask12(); return { one, open: openOf(d), then: v.ok ? v.holds.length : v.why }; };
  const b = wide(SG), rb = wide(redGuard('a batch cut to one cap', 'return Math.max(batch, Math.min(', 'return Math.max(0, Math.min('));
  ok(!!(b.one === 'ledger-unwritten' && b.open === 12 && b.then === 12), 'a batch over several accounts books its own size where one account\'s cap is smaller, and starts whole at that landing', J(b));
  ok(!!(rb.open === 3 && rb.then === 'ledger-unwritten'), 'RED CONTROL: cut to one account\'s cap ⇒ that batch never starts', J(rb));
  /** the settings cannot be read: no cap is known, so nothing is booked for a turn asked meanwhile */
  const blind = (Guard) => { const d = newDir('blind'); let held = true; const g = guard(d, { Guard, asked: false, more: { serverSetting: (k) => (k === Symbol.for('vibespace.settings-held') ? (held ? { kind: 'unreadable', rung: 'said' } : undefined) : /^spend\.unattendedPer/.test(k) ? 100 : undefined) } }), why = ask(g).why; g.flush(); const meanwhile = openOf(d); held = false; Guard.noteLimitsWritten(null, { cap: 100 }); const lift = ask(g).why || 'let go'; g.flush(); return { why, meanwhile, lift, open: openOf(d), next: ask(g).ok }; };
  const s = blind(SG), rs = blind(redGuard('booked with no cap known', 'if (closing || !wanted || settingsHeld()) return 0;', 'if (closing || !wanted) return 0;'));
  ok(!!(s.why === 'settings-unread' && s.meanwhile === 0 && s.lift === 'ledger-unwritten' && s.open === SLOTS && s.next === true), 'the settings cannot be read: the turn is held and none is booked; read again, the next ask books them', J(s));
  ok(!!(rs.meanwhile === SLOTS), 'RED CONTROL: the settings\' hold not looked at ⇒ eight booked on the default caps', J(rs));
  /** the hub is told to stop: a wait for a landing ends at once and none begins — a turn let go is never lost by it */
  const told = async (Guard, meanwhile = null) => { const d = newDir('told-to-stop'), D = disk(d), g = guard(d, { Guard, writer: { ...D.writer, dirty() { } }, asked: false }); const said = [], w = Guard.whenLedgerLands(60_000).then((v) => said.push(v)); if (meanwhile) meanwhile(); await turn(); const waits = said.length, n = g.endLandingWaits(); await turn(); Guard.whenLedgerLands(60_000).then((v) => said.push(v)); await turn(); void w; return { waits, n, said }; };
  const e = await told(SG), re2 = await told(redGuard('a wait begun behind the stop', 'stuck: () => closing || ending || !!writeCode', 'stuck: () => closing || !!writeCode'));
  ok(!!(e.waits === 0 && e.n === 1 && J(e.said) === '[false,false]'), 'the hub told to stop: a wait for the landing ends at once, and one asked behind it answers at once', J(e));
  ok(!!(J(re2.said) === '[false]'), 'RED CONTROL: a wait begun behind the stop is still open when the hub writes its last', J(re2));
  /** what the scenes above leave behind: a writer that still tries a disk that refuses ends the waits of a later scene by the clock, at a busy machine
   *  in the very turn a leg judges. Here that try is placed */
  const left = litter(), dL = newDir('left-refusing'), P = disk(dL), h = guard(dL, { writer: P.writer }); P.fault = 'ENOSPC'; const seen = litter(), x = await told(SG, () => h.flush()); over(P);
  ok(!!(left === 0 && disks.some((D) => D.over)), 'no scene of this suite leaves a writer that goes on trying a disk that refuses', J({ left, over: disks.filter((D) => D.over).length }));
  ok(!!(seen === 1 && litter() === 0 && x.waits === 1 && x.n === 0), 'RED CONTROL: one left so, and its next try comes meanwhile ⇒ the wait of another scene is over before its hub is told to stop', J({ seen, x }));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
