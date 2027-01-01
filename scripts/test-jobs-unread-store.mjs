#!/usr/bin/env node
// test-jobs-unread-store — A READ THAT FAILED IS NO ANSWER (B-f276 and its cures), over the REAL jobs engine and the REAL user routes: an
// unreadable store or archive is kept as it is, never set aside, never written over, read again; what is refused while it is unread, and by
// what name; how the hold is lifted, and only on a whole read. Out of test-jobs-triage, word for word with its number §14 (lane bl-jobs,
// 2026-12-22, 主开发 r15728: that suite still read 12210 ms alone and quiet without the archive's scenes, run baa621109-20261222212354-box;
// the quick tier's bound is ten seconds). A scratch dataDir a scene, every instant derived from one clock taken at start, no fixed ports.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
const wiring = require(path.join(ROOT, 'src/server/jobs-wiring.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const D = 86400e3;
const T0 = Date.now(); // the ONE clock; everything below is relative to it
const dirs = [];
const mkDir = (name) => { const d = scratch(name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); dirs.push(d); return d; };
const cleanup = () => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
// THE LOOP IS HELD, as a hub's sockets hold it (in test-jobs-triage a sleeping child held it): the engine's own timers keep no process alive;
// the suite's own clock names the scene a hang stands in
setInterval(() => { }, 30e3); armWatchdog({ capMs: 120e3 });
// lane lg-store-writes (B-0248 U4): jobs.json is the STORE WRITER's — a read of the FILE first lands what the process's writer owes
const SWu4 = require(path.join(ROOT, 'src/store-writer.js'));
const landedU4 = () => { const r = SWu4.storeWriter().flushSync(); if (r.deferred || (r.left && r.left.length)) throw new Error(`the store writer left owed writes (a disk check after it would prove nothing): ${JSON.stringify(r.deferred ? 'deferred' : r.left).slice(0, 300)}`); };   // lane lg-store-writes U4 (the move's read): LOUD — a landing that did not happen never leaves a disk check vacuous in silence
// B-0248 step 3 (lane bl-loop-b): the archive rides the store writer — a sweep's records leave the store at its LANDING; the suite
// lands it at once (the process's writer, twice: the archive, then jobs.json's save its landing made) and reads the landing's answer
const flushU4 = () => { try { SWu4.storeWriter().flushSync(); } catch { /* a held store's own refusal */ } };
// row B-1ec1 slice C (its gate's red, r14702): the archive's FIRST read goes off the loop at the boot's first turn, and an archive not
// read yet refuses every sweep (src/jobs.js: «an UNREAD archive refuses every sweep») — the pass awaits archiveRead() before its archive
// step; the suite's sweep awaits the same answer (the boot's first turn, then that read's own promise: facts, never a time). EVERY scene
// that sweeps awaits it (主开发 r15636): five waited for the records only, and at a load of 44 a scene's sweep was refused whole, which
// its red copy read as «the cut handed set handed nothing twice»
const firstRead = async (eng) => { if (typeof eng.archiveRead !== 'function') return; for (let i = 0; i < 1000 && !eng._turned && eng.ready; i++) await new Promise((r) => setImmediate(r)); const w = eng.archiveRead(); if (w) await w; };
const sweepNow = async (eng, o = {}) => { await firstRead(eng); if (typeof eng.archiveReady === 'function') await eng.archiveReady({ now: o.now });   /* row B-1ec1 slice A (主开发 r14247): the archive's records read as the pass reads them */ let out = null; const h = eng.archiveSweep({ ...o, answer: (x) => { out = x; } }); flushU4(); flushU4(); return out || h; };

/** a route registry standing in for express: handlers are called with fake req/res */
function fakeApp() {
  const routes = new Map();
  const reg = (m) => (p, h) => routes.set(m + ' ' + p, h);
  const app = { get: reg('GET'), post: reg('POST'), patch: reg('PATCH'), delete: reg('DELETE'), use() { } };
  const call = (m, p, { params = {}, query = {}, body = {} } = {}) => new Promise((resolve) => {
    const h = routes.get(m + ' ' + p);
    if (!h) return resolve({ status: 404, body: { error: 'no route ' + m + ' ' + p } });
    const res = { _status: 200, status(c) { this._status = c; return this; }, json(o) { resolve({ status: this._status, body: o }); } };
    Promise.resolve().then(() => h({ params, query, body, headers: {} }, res)).catch((e) => resolve({ status: 500, body: { error: e.message } }));
  });
  return { app, call };
}
const policy = { doneAfterHours: 24, failedAfterDays: 7 };
function boot(dir, { broadcasts = [], mod = wiring } = {}) {   // mod: a wiring module (a control's copy)
  const { app, call } = fakeApp();
  const W = mod.create({
    app, dataDir: dir, broadcastAll: (m) => broadcasts.push(m), userTodos: { add() { }, resolveByJob() { return 0; } }, log: () => { },
    serverSetting: (k) => (k === 'jobs.archiveDoneAfterHours' ? policy.doneAfterHours : k === 'jobs.archiveFailedAfterDays' ? policy.failedAfterDays : undefined),
    taskGroups: null, activeSessions: null, deliver: { peerReachable: () => false, deliverToConversation: async () => ({ ok: false, reason: 'no lane' }) },
  });
  W.jm.init();   // row B-1ec1 slice E: the suites' form of the start (the hub's own reads off the loop: scripts/test-jobs-start-reads.mjs)
  W.jm.d.recLineMax = 8192; W.jm.d.recReadBoundMs = 60e3;   // row B-1ec1 slice A (主开发 r14284 A): the line and its bound sized for this scene's records in ONE pass (a pass asks one chunk of half the line; the chunk's own law: §6c)
  return { W, jm: W.jm, call, broadcasts };
}

// ── §14 B-f276: a read that FAILED is no answer — never set aside, never written over, read again ──
console.log('§14 B-f276: an unreadable store is kept as it is, written by nothing, and read again');
{
  const acc = { view: 'session', control: 'session' };
  const until = async (fn, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 10)); } return !!fn(); };
  const asides = (d, base) => fs.readdirSync(d).filter((n) => n.startsWith(base + '.corrupt-') && n !== base + '.corrupt-unread');
  const rec = (id, extra = {}) => ({ id, kind: 'task', name: 'kept ' + id.slice(-2), state: 'done', owner: {}, access: acc, runs: [{ startedAt: T0 - 3 * D, endedAt: T0 - 3 * D + 1000, exit: 0 }], createdAt: T0 - 3 * D, ...extra });
  let itemSeq = 0; const resolved = [], filed = [];
  const engine = (Mod, d, logs, extra = {}) => { const J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: (n) => { filed.push(n); return { ok: true, id: 'it-f276-' + (++itemSeq) }; }, resolveNotice: (id) => resolved.push(id), log: (...a) => logs.push(a.join(' ')), archivePolicy: () => policy, unreadRetry: { firstMs: 5, maxMs: 10 }, ...extra }); J.init(); return J; };
  // cure r1: a FAULT ROOT MEETS TOO — a folder where the file should be (EISDIR); mode 000 (EACCES) where it refuses (not root)
  const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;
  const plant = (F, body, how) => { if (how === 'mode') { fs.writeFileSync(F, body); fs.chmodSync(F, 0o000); } else { fs.mkdirSync(F); } };
  const unplant = (F, body, how) => { if (how === 'mode') fs.chmodSync(F, 0o644); else { fs.rmdirSync(F); fs.writeFileSync(F, body); } };
  const spec = { kind: 'task', name: 'new one', cmd: { argv: ['true'] } };
  // A. THE STORE: EACCES (a real mode: its stat answers, its read does not); under root, where mode 000 refuses nothing, a folder (EISDIR)
  const howA = asRoot ? 'folder' : 'mode', codeA = asRoot ? 'EISDIR' : 'EACCES';
  const dA = mkDir('jobs-triage-unread-store'), SF = path.join(dA, 'jobs.json');
  const body = JSON.stringify([rec('jb-f2760a01'), rec('jb-f2760a02', { kind: 'cron', state: 'scheduled', desiredUp: true, schedule: { everyMs: 30 * D }, nextFireAt: T0 + 10 * D, runs: [] })]);
  {
  plant(SF, body, howA);
  let readable = true; try { fs.readFileSync(SF); } catch (e) { readable = e.code !== codeA; }
  const lA = [];
  const A = engine({ JobManager }, dA, lA);
  const mt = fs.statSync(SF).mtimeMs;
  const made = A.create(spec, { isUser: true });
  A._dirty = true; A._save(); landedU4();   // U4: whatever the save handed the writer has landed — the mtime below sees a late write too
  ok(!readable && gateOf(A.ready) && gateOf(A._unread.store) && A._unread.store.code === codeA && A.jobs.size === 0 && asides(dA, 'jobs.json').length === 0 && fs.statSync(SF).mtimeMs === mt, 'B-f276: a store whose READ fails (EACCES, its stat answers) is kept as it is — NOT set aside (the release renamed the live file), and a save writes nothing over it', { unread: A._unread.store, asides: asides(dA, 'jobs.json') });
  ok(made.code === 'records-unread' && gateOf(new RegExp(`no job is created until they are read — jobs\\.json in VibeSpace's data folder could not be read \\(${codeA}\\).*For you says what to check`).test(made.error)) && !made.job, `B-f276: …and no job is created while the records are unread — the refusal NAMES ITS DOOR (the file, For you) [${codeA}]`, made);
  await until(() => A._unreadTries.store >= 3);   // three reads again, each failed
  if (A._logsNoteP) await A._logsNoteP;   // the clean-up's note, written by the remover's child
  const noteA = path.join(dA, 'jobs.json.corrupt-unread'), noteThere = fs.existsSync(noteA);
  ok(A._unreadTries.store >= 3 && A._logsUnread.store === codeA && lA.filter((l) => new RegExp(`jobs\\.json could not be read \\(${codeA}: the read failed\\) — kept as it is, never set aside`).test(l)).length === 1, 'B-f276: …the job-logs clean-up holds (its unread fact) and it is said ONCE — after three failed reads again too', { tries: A._unreadTries.store });
  unplant(SF, body, howA);   // the storage answers again
  const back = await until(() => !A._unread.store && A.jobs.has('jb-f2760a01') && A.jobs.has('jb-f2760a02'));
  const made2 = back ? A.create(spec, { isUser: true }) : null;
  ok(gateOf(back) && gateOf(made2) && gateOf(made2.job) && verdictOf(lA.some((l) => /jobs\.json read again after \d+ tr(y|ies): 2 record\(s\) — writes resume/.test(l))), 'B-f276: the store is READ AGAIN off the loop: its records are loaded, writes resume, a job can be created', { back, made2: made2 && (made2.error || 'ok') });
  // cure r1, the ruling: a read that ANSWERED and LOADED lifts what the failure filed — its note marked done, its item resolved
  const lifted = await until(() => !fs.existsSync(noteA) && fs.readdirSync(dA).some((n) => /^jobs\.json\.unread-done-\d+$/.test(n)));
  // r1679 (the load row — seen red at 717191cda-20261121224429-both, the box zone: both legs below, {"noteThere":true,"lifted":true,
  // "resolved":[]}): the note's RENAME is the lift's FIRST step (_unreadLift awaits _noteDone, then resolves the For-you items, files
  // the one true sentence and says its line) — on a loaded runner the legs read `told` and `resolved` between the rename and the rest.
  // They wait for the lift's OWN LAST WORD, its line, bounded (until's 3 s), and say so by name when it never came
  const liftEnded = await until(() => lA.some((l) => /jobs\.json was read again: its note jobs\.json\.corrupt-unread is marked done \(renamed\)/.test(l)));
  if (!liftEnded) console.log('    (the lift never said its line in 3 s — the two legs below read what stood then)');
  const told = filed.find((n) => n && n.fact === 'records-read-again');
  ok(!!told && told.urgency === 'low' && gateOf(/could not be read from \{when\} to \{until\} \(\{error\}\); VibeSpace read them again and nothing was lost/.test(told.words.key)) && gateOf(Number.isFinite(told.words.params.when.at)) && gateOf(Number.isFinite(told.words.params.until.at)) && told.words.params.until.at >= told.words.params.when.at && !/written over: keep the note/.test(told.words.key), 'B-f276 cure r2 (the ruling): the person who was told hears ONE TRUE SENTENCE — could not be read from … to …, read again, nothing lost (never «may already have been written over»)', told && told.words);
  ok(gateOf(noteThere) && gateOf(lifted) && A._logsUnread.store === null && resolved.length >= 1 && verdictOf(lA.some((l) => /jobs\.json was read again: its note jobs\.json\.corrupt-unread is marked done \(renamed\), 1 For-you item\(s\) resolved, the job-logs clean-up resumes/.test(l))), 'B-f276 cure (the ruling): the read again that loaded marks its note done (renamed — no hold reads it), resolves its For-you item, and the clean-up resumes', { noteThere, lifted, resolved });
  A.shutdown();
  ok(JSON.parse(fs.readFileSync(SF, 'utf-8')).map((j) => j.id).filter((id) => id.startsWith('jb-f2760a')).sort().join() === 'jb-f2760a01,jb-f2760a02', 'B-f276: …and the store on disk still holds every record it held (none written over)');
  }
  // A2. THE DOORS SAY WHY (cure r1): the panel's list, a job's page and a start answer «the records cannot be read», never nothing / «no such job»
  {
    const d = mkDir('jobs-triage-unread-routes'), F = path.join(d, 'jobs.json');
    plant(F, body, 'folder');
    const { jm: R, call: callR } = boot(d);
    const list = await callR('GET', '/api/jobs', {}), one = await callR('GET', '/api/jobs/:id', { params: { id: 'jb-f2760a01' } }), act = await callR('POST', '/api/jobs/:id/:act', { params: { id: 'jb-f2760a01', act: 'stop' } }), mk = await callR('POST', '/api/jobs', { body: spec });
    ok(list.status === 503 && list.body.code === 'records-unread' && list.body.why === 'EISDIR' && verdictOf(/For you says what to check/.test(list.body.error)), 'B-f276 cure: the panel\'s list answers WHY it is empty — the records cannot be read (its code), never an empty list', list);
    ok(one.status === 503 && act.status === 503 && one.body.code === 'records-unread' && !/no such job/.test(JSON.stringify([one.body, act.body])), 'B-f276 cure: a job\'s page and its stop answer «the records cannot be read», never «no such job» (that reads as a lost record)', { one, act });
    ok(mk.status === 400 && verdictOf(/no job is created until they are read/.test(mk.body.error)), 'B-f276 cure: the panel\'s ＋New is refused with its door', mk.body);
    R.shutdown();
    const ar = fs.readFileSync(path.join(ROOT, 'src/agent-routes.js'), 'utf8'), jp = fs.readFileSync(path.join(ROOT, 'src/lib/jobs-panel.js'), 'utf8');
    ok(gateOf(/if \(!jm\.ready\) \{ res\.status\(503\)[^\n]*\n  if \(jm\._unread && jm\._unread\.store\) \{ res\.status\(503\)\.json\(\{ error: jm\.unreadWords\(\), code: 'records-unread' \}\); return null; \}/.test(ar)) && (jp.match(/listErrorText\(r\)/g) || []).length === 3, 'B-f276 cure WIRING: every agent job verb (jobAuth: list, show, poll, stop, run) answers the same words; the panel\'s three lists (row B-1ec1 slice C: the archived list too) word the code in the person\'s language');
  }
  // A3. THE READER TABLE's older roads (r3230), while jobs.json is HELD: the wake-grant rows, a job's token, the logs remover's «a live
  // record names it» — each says the hold or keeps, never «none» / «unknown token» / gone
  {
    const d = mkDir('jobs-triage-unread-table'), F = path.join(d, 'jobs.json');
    plant(F, body, 'folder');
    const { jm: R, call: callR } = boot(d);
    const wg = await callR('GET', '/api/jobs-wake-grants', { query: { conversation: 'conv-made-x' } });
    ok(wg.status === 503 && wg.body.code === 'records-unread' && verdictOf(/a conversation's jobs cannot be listed while the job records cannot be read/.test(wg.body.error)), 'the reader table (r3230): a conversation\'s wake-grant rows (the Terminate confirm) while held answer the hold by name (503) — never «owns no job»', wg);
    const tk = R.tokenHeldAnswer('jbt_' + '0'.repeat(32));
    ok(!!tk && tk.status === 503 && tk.code === 'records-unread' && gateOf(/a job's token cannot be checked/.test(tk.error)) && R.tokenHeldAnswer('vsst_made') === null, 'the reader table: a job\'s token while held is answered by the hold\'s words (503) — never «unknown job token» to a job that may be running', tk);
    // the hourly clean-up's ARCHIVE leg (the clock's verdict, r3408): while held, «never a stale copy of a live record» cannot be judged —
    // an archived record past the 14 days keeps its folder; a person's ✕ still removes (the logs law, test-job-logs-sweep-heavy round 4)
    const DAY = 86400e3, old = Date.now() - 20 * DAY, arc = (id) => ({ id, kind: 'task', name: 'made-up', state: 'done', owner: {}, access: { view: 'all', control: 'session' }, runs: [{ startedAt: old, endedAt: old + 1000, exit: 0 }], archivedAt: old + 2000, archivedWhy: 'done' });
    R._writeArchive([arc('jb-f2760a0e')]);
    // B-0248 step 3's follow (line 383): an archive this process still OWES is held at its read (_archiveOwedHold, never flushed on
    // the loop), so the pass would see no archived record and the leg prove nothing — the record is ON DISK before the pass, as the
    // release's read made it by its flush
    await R._writer().durable(R.archiveFile);
    const LD = path.join(R.logsDir, 'jb-f2760a0e'); fs.mkdirSync(LD, { recursive: true }); fs.writeFileSync(path.join(LD, 'run-1.log'), 'made-up');
    await R._gc({ now: Date.now() });
    const keptAtGc = fs.existsSync(LD);
    // …and A PERSON's ✕ of an archived row still removes its logs WHILE HELD (r3408 / r3413: the hold is the clean-up pass's, never a
    // person's own removal) — RED CONTROL below: line 720's filter (every id kept while held), in a copy
    const rmWhileHeld = async (J, id) => { J._writeArchive([...(J._loadArchive() || []), arc(id)]); const dir = path.join(J.logsDir, id); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'run-1.log'), 'made-up');
      const r = J.rmArchived(id); const g = r && r.ok ? await Promise.race([J._logsGone.get(id) || Promise.resolve(null), new Promise((res) => setTimeout(() => res('no answer in 10 s'), 10e3))]) : null;
      return { r, g, gone: !fs.existsSync(dir) }; };
    const pr = await rmWhileHeld(R, 'jb-f2760a0d');
    R.shutdown();
    const MJP = mutantCopies('jobs-unread-person', ROOT), jsP = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
    const JP = MJP.load('src/jobs.js', editAnchor(jsP, 'filterWhole: (ids) => ids.filter((id) => !this.jobs.has(id))', 'filterWhole: (ids) => (this._unread && this._unread.store ? [] : ids.filter((id) => !this.jobs.has(id)))', 'src/jobs.js'), 'line-720-filter');
    const dP = mkDir('jobs-triage-unread-person-ctl'); plant(path.join(dP, 'jobs.json'), body, 'folder');
    const XP = engine(JP, dP, []); XP._unreadStopped = true;
    const px = XP._unread.store ? await rmWhileHeld(XP, 'jb-f2760a0d') : null;
    XP.shutdown();
    ok(!!pr.r && gateOf(pr.r.ok) && gateOf(pr.g) && pr.g.gone === true && gateOf(pr.gone) && !!px && gateOf(px.r.ok) && px.gone === false && gateOf(px.g) && px.g.kept === 'named', 'the reader table (r3413): while held a PERSON\'s ✕ of an archived row still removes its logs (the hold is the clean-up pass\'s) — RED CONTROL (in a copy, line 720\'s filter): the folder kept («named»)', { pr, px });
    for (const rr of copiesCensus(MJP.files, MJP.dir, ROOT, { minCopies: 1, label: 'reader-table person ' })) ok(verdictOf(rr.pass), rr.name + (rr.pass ? '' : ' — ' + rr.detail));
    // RED CONTROL: the archive leg's held guard cut (in a copy) — the same hourly pass takes the folder while held
    const MJT = mutantCopies('jobs-unread-table', ROOT), jsT = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
    const JT = MJT.load('src/jobs.js', editAnchor(jsT, '      if (!(this._unread && this._unread.store)) for (const rec of this.archivedList()) {', '      for (const rec of this.archivedList()) {', 'src/jobs.js'), 'gc-archive-unheld');
    const dT = mkDir('jobs-triage-unread-table-ctl'), FT = path.join(dT, 'jobs.json');
    plant(FT, body, 'folder');
    const XT = engine(JT, dT, []); XT._unreadStopped = true;
    XT._writeArchive([arc('jb-f2760a0e')]); await XT._writer().durable(XT.archiveFile);   // on disk before the pass (above)
    const LT = path.join(XT.logsDir, 'jb-f2760a0e'); fs.mkdirSync(LT, { recursive: true }); fs.writeFileSync(path.join(LT, 'run-1.log'), 'made-up');
    if (XT._unread.store) await XT._gc({ now: Date.now() });
    const goneCtl = !!XT._unread.store && await until(() => !fs.existsSync(LT), 3000);
    ok(gateOf(keptAtGc) && gateOf(fs.existsSync(LD)) && verdictOf(goneCtl), 'the reader table (r3408 placed): while held the hourly clean-up\'s ARCHIVE leg takes no archived record\'s folder — RED CONTROL (in a copy, the guard cut): the same pass takes it', { keptAtGc, kept: fs.existsSync(LD), goneCtl });
    XT.shutdown();
    for (const rr of copiesCensus(MJT.files, MJT.dir, ROOT, { minCopies: 1, label: 'reader-table ' })) ok(verdictOf(rr.pass), rr.name + (rr.pass ? '' : ' — ' + rr.detail));
    // THE TOKEN DOORS' CENSUS: every src file that looks a jbt_ token up is a row — its lookups and its held answers counted (a new
    // door, or a door without the hold's answer, is red until its row says it). jobAuth asks the hold before its lookup (A2's pin);
    // the vault's four lookups share ONE answer at its doors' gate. RED CONTROL: the census over a copy of the texts with one answer cut
    const TOKEN_DOORS = { 'src/agent-routes.js': [4, 3], 'src/routes/design.js': [1, 1], 'src/routes/feedback.js': [1, 1], 'src/routes/browser.js': [1, 1], 'src/routes/vault.js': [4, 1], 'src/server/exit-routes.js': [1, 1] /* B-36d1: the exit's door (exitCallerOr401) */, 'src/server/connection-door.js': [1, 1] /* row B-2565 U3: the connection door (callerOf) */, 'src/server/job-speaks.js': [1, 1] /* row B-5418: a job's `vibespace-team report user` */, 'src/server/who-acts.js': [1, 1] /* the book of decisions: it lets nobody in, and writes that the jobs could not be read */ };
    const walkSrc = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) walkSrc(f, out); else if (/\.(c|m)?js$/.test(e.name)) out.push(f); } return out; };
    const texts = new Map(walkSrc(path.join(ROOT, 'src')).map((f) => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]));
    const census = (T) => { const bad = []; for (const [rel, src] of T) { if (rel === 'src/jobs.js') continue; const n = src.split('jobByToken(').length - 1; if (!n) continue; const h = src.split('tokenHeldAnswer(').length - 1, row = TOKEN_DOORS[rel]; if (!row || row[0] !== n || row[1] !== h) bad.push(`${rel}: ${n} lookup(s), ${h} held answer(s)${row ? ` — its row says ${row[0]}, ${row[1]}` : ' — no row'}`); } for (const rel of Object.keys(TOKEN_DOORS)) if (!T.has(rel)) bad.push(`${rel}: a row with no file`); return bad; };
    const cb = census(texts);
    ok(cb.length === 0, 'THE TOKEN DOORS\' CENSUS (the reader table): every file that looks a job\'s token up answers the hold by name while jobs.json is held — its lookups and answers are its row', cb);
    const cut = new Map(texts); cut.set('src/routes/design.js', cut.get('src/routes/design.js').split('tokenHeldAnswer(').join('noAnswer('));
    ok(census(cut).length === 1, 'RED CONTROL — one door\'s held answer cut (in a copy of the texts): the census names it', census(cut));
    // the page's half (pins): the rows' loader keeps the hold (never «none owned»), the Terminate confirm and the proposal card SAY it,
    // in the person's three languages
    { const WG = fs.readFileSync(path.join(ROOT, 'src/lib/wake-grant-rows.js'), 'utf8'), UT = fs.readFileSync(path.join(ROOT, 'src/lib/user-todos-actions.js'), 'utf8');
      const W = 'This conversation’s jobs cannot be listed right now: Background Work cannot read its records. They keep the wake choices they have — change them in Background Work once its records read again.';
      const zh = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8');
      ok(gateOf(WG.includes("if (r && r.code === 'records-unread') return Object.assign([], { held: true });")) && gateOf(WG.includes("if (!rows.length) return rows.held ? { node: wakeGrantHeldNode(), save: async () => 0 } : null;")) && gateOf(UT.includes('if (!rows.length) { if (rows.held) place.replaceChildren(wakeGrantHeldNode()); return; }')) && gateOf(WG.includes(`t('${W}')`)) && gateOf(zh.includes(`"${W}":`)) && verdictOf(ja.includes(`"${W}":`)), 'the reader table (pins): the wake-grant rows\' loader keeps the hold; the Terminate confirm and the proposal card say it (zh, ja beside) — never an empty list read as «none owned»'); }
  }
  // B. THE ARCHIVE, EISDIR (a real mode): the first pass's sweep (主开发 r14283: none at the boot) would write over it — it keeps its records in the store instead
  const dB = mkDir('jobs-triage-unread-archive'), AF = path.join(dB, 'jobs-archive.json');
  fs.writeFileSync(path.join(dB, 'jobs.json'), JSON.stringify([rec('jb-f2760b01')]));
  fs.mkdirSync(AF);
  const lB = [];
  const Bj = engine({ JobManager }, dB, lB);
  await sweepNow(Bj);   // row B-1ec1 slice A (主开发 r14283): the boot archives nothing by itself: the first pass's archive, as the pass makes it
  ok(gateOf(Bj._unread.archive) && Bj._unread.archive.code === 'EISDIR' && gateOf(fs.statSync(AF).isDirectory()) && asides(dB, 'jobs-archive.json').length === 0 && gateOf(Bj.jobs.has('jb-f2760b01')) && verdictOf(lB.some((l) => /NOT archived — the store keeps them/.test(l))), 'B-f276: an archive whose read fails (EISDIR) is not set aside and not written over — the boot sweep\'s record stays in the store', { unread: Bj._unread.archive, asides: asides(dB, 'jobs-archive.json') });
  fs.rmdirSync(AF); fs.writeFileSync(AF, JSON.stringify([{ ...rec('jb-f2760b02'), archivedAt: T0 - D, archivedWhy: 'done' }]));
  const backB = await until(() => !Bj._unread.archive && Bj.archive && Bj.archive.some((r) => r.id === 'jb-f2760b02'));
  const sw = backB ? await sweepNow(Bj, { now: T0 }) : null;
  const onDiskB = (() => { try { return JSON.parse(fs.readFileSync(AF, 'utf-8')).map((r) => r.id).sort().join(); } catch (e) { return e.code; } })();
  ok(gateOf(backB) && gateOf(sw) && gateOf(sw.archived.includes('jb-f2760b01')) && onDiskB === 'jb-f2760b01,jb-f2760b02', 'B-f276: the archive is read again; the next sweep archives beside what it held (nothing lost)', { backB, onDiskB });
  if (Bj._logsNoteP) await Bj._logsNoteP;
  Bj.shutdown();
  // B2. THE ARCHIVE'S WRITE GUARD (an EIO stand-in on its read — a real file, so only the guard keeps the sweep's write off it)
  const guardScene = async (Mod, name) => {
    const d = mkDir(name), F = path.join(d, 'jobs-archive.json');
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify([rec('jb-f2760g01')]));
    fs.writeFileSync(F, JSON.stringify([{ ...rec('jb-f2760g02'), archivedAt: T0 - D, archivedWhy: 'done' }]));
    const before = fs.readFileSync(F, 'utf-8'), rfg = fs.readFileSync, rpf = fs.promises.readFile;
    fs.readFileSync = function (f, ...a) { if (String(f) === F) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rfg.call(this, f, ...a); };
    // row B-1ec1 slice C (its gate's red): the archive's first read goes off the loop through fs.promises.readFile (src/jobs.js _archiveAsk)
    // — the plant stands on that road too, for this one file
    fs.promises.readFile = function (f, ...a) { if (String(f) === F) return Promise.reject(Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' })); return rpf.call(this, f, ...a); };
    let J; try { J = engine(Mod, d, []); await sweepNow(J); } finally { fs.readFileSync = rfg; fs.promises.readFile = rpf; }   // row B-1ec1 slice A (主开发 r14283): the boot archives nothing by itself: the first pass's archive, as the pass makes it, inside the planted read — B-0248 step 3: its write (if any) lands before the file is read
    J._unreadStopped = true;
    return { J, kept: fs.readFileSync(F, 'utf-8') === before, inStore: J.jobs.has('jb-f2760g01') };
  };
  const g = await guardScene({ JobManager }, 'jobs-triage-unread-archive-guard');
  ok(gateOf(g.kept) && gateOf(g.inStore) && gateOf(g.J._unread.archive) && g.J._unread.archive.code === 'EIO', 'B-f276: the first pass\'s sweep (主开发 r14283: none at the boot) NEVER writes over an archive whose read failed (EIO) — its bytes are as they were, the due record stays in the store', g.J._unread.archive);
  if (g.J._logsNoteP) await g.J._logsNoteP;
  g.J.shutdown();
  // C. TORN BYTES THAT COULD NOT BE SET ASIDE (the rename AND the copy refused): the live file is their only copy — never written over
  const dC = mkDir('jobs-triage-torn-kept'), CF = path.join(dC, 'jobs.json'), torn = '[{"id":"jb-f2760c01","kind":"task","runs":[{"startedAt":1';
  fs.writeFileSync(CF, torn); fs.mkdirSync(path.join(dC, 'job-logs', 'jb-f2760c01'), { recursive: true });
  const rn = fs.renameSync, cp = fs.copyFileSync, lC = [];
  fs.renameSync = function (f, ...a) { if (String(f) === CF) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return rn.call(this, f, ...a); };
  fs.copyFileSync = function (f, ...a) { if (String(f) === CF) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return cp.call(this, f, ...a); };
  let C; try { C = engine({ JobManager }, dC, lC); } finally { fs.renameSync = rn; fs.copyFileSync = cp; }
  C._unreadStopped = true;   // the scene holds still (no read again while it is judged)
  C._dirty = true; C._save(); landedU4();   // lane lg-store-writes U4 (the move's meeting): the save is the store writer's — landed before the file is looked at, so «never writes over» is proved, not vacuous
  ok(gateOf(C._unread.store) && C._unread.store.code === 'not set aside' && fs.readFileSync(CF, 'utf-8') === torn && verdictOf(C.jobs.has('jb-f2760c01')), 'B-f276: torn bytes whose set-aside failed hold the store — a save never writes the skeletons over their only copy', C._unread.store);
  if (C._logsNoteP) await C._logsNoteP;
  C.shutdown();
  ok(fs.readFileSync(CF, 'utf-8') === torn, 'B-f276: …nor does the exit');
  // C2. A READ AGAIN DROPS THE EARLIER ANSWER'S SKELETONS (cure r1 — the readers' miss): the torn file replaced by records, read again
  const dropScene = async (Mod, name) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'); fs.writeFileSync(F, torn); fs.mkdirSync(path.join(d, 'job-logs', 'jb-f2760c01'), { recursive: true });
    fs.renameSync = function (f, ...a) { if (String(f) === F) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return rn.call(this, f, ...a); };
    fs.copyFileSync = function (f, ...a) { if (String(f) === F) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return cp.call(this, f, ...a); };
    let J; try { J = engine(Mod, d, [], { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } }); } finally { fs.renameSync = rn; fs.copyFileSync = cp; }
    const before = J.jobs.has('jb-f2760c01');
    fs.writeFileSync(F, JSON.stringify([rec('jb-f2760c09')]));   // a person put the records back
    await J._unreadRetry('store');
    const out = { before, skel: J.jobs.has('jb-f2760c01'), real: J.jobs.has('jb-f2760c09'), held: !!J._unread.store };
    if (J._logsNoteP) await J._logsNoteP; J.shutdown(); return out;
  };
  const dr = await dropScene({ JobManager }, 'jobs-triage-reread-drop');
  ok(gateOf(dr.before) && !dr.skel && gateOf(dr.real) && !dr.held, 'B-f276 cure: a read again that answers DROPS the skeletons of the earlier answer before it loads — the records stand alone', dr);
  // F. A JOB OF THE PREVIOUS GENERATION THAT ENDED WHILE THE STORE WAS UNREAD is finalized, and its end told, when the read answers
  const endScene = async (Mod, name) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'), RT = T0 - 3600e3;
    const fb = JSON.stringify([{ id: 'jb-f2760f01', kind: 'task', name: 'ended meanwhile', state: 'up', owner: { conversation: { id: 'conv-f2760' } }, access: acc, runs: [{ startedAt: RT, trigger: 'manual' }], createdAt: RT }]);
    const ctl = path.join(d, 'job-logs', 'jb-f2760f01', String(RT)); fs.mkdirSync(ctl, { recursive: true });
    fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: 4194301, starttime: 1, bootId: 'another-boot-of-this-machine', startedAt: RT }));
    fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ code: 0, endedAt: RT + 1000 }));
    plant(F, fb, 'folder');
    const ended = [];
    const J = engine(Mod, d, [], { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 }, onRunEnded: (j) => ended.push(j.id) });
    const atBoot = J.jobs.size;
    unplant(F, fb, 'folder');
    await J._unreadRetry('store');
    const j = J.jobs.get('jb-f2760f01');
    const out = { atBoot, state: j && j.state, ended: ended.join(), told: (J.events || []).some((e) => e.jobId === 'jb-f2760f01') };
    if (J._logsNoteP) await J._logsNoteP; J.shutdown(); return out;
  };
  const en = await endScene({ JobManager }, 'jobs-triage-reread-ended');
  ok(en.atBoot === 0 && en.state === 'done' && en.ended === 'jb-f2760f01' && verdictOf(en.told), 'B-f276 cure: a job that ENDED while the store was unread is finalized when the read answers (the boot\'s adoption, late) — its end is told', en);
  // H. A READ AGAIN THAT HANGS (cure r1, the brief's own law): said once, the tries go on, one read in flight; when it ends the next loads
  const hangScene = async (Mod, name, { waitBack = true } = {}) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'), hb = JSON.stringify([rec('jb-f2760h01')]);
    plant(F, hb, 'folder');
    const lh = [];
    const J = engine(Mod, d, lh, { unreadRetry: { firstMs: 5, maxMs: 10, readMs: 30 } });
    unplant(F, hb, 'folder');
    const prf = fs.promises.readFile; let reads = 0, release = null;
    fs.promises.readFile = function (f, ...a) { if (String(f) === F) { reads++; return new Promise((res, rej) => { release = () => rej(Object.assign(new Error('EIO'), { code: 'EIO' })); }); } return prf.call(this, f, ...a); };
    let triesAt = 0;
    // B-f3e8: waited for by the DECISIVE fact, never a 3 s bound a control spends whole: the slow read is said AND either the tries
    // went on (four) or they STOPPED for good — the read in flight, said, and no next try armed: nothing can arm one until the hung
    // read answers (the engine re-arms inside its timer's own callback, so a live engine never shows that state between turns)
    const stoppedForGood = () => !J._unreadT.store && reads === 1;
    try { await until(() => lh.some((l) => /a read again did not answer in 0 s/.test(l)) && (J._unreadTries.store >= 4 || stoppedForGood()), 3000); triesAt = J._unreadTries.store; }
    finally { fs.promises.readFile = prf; }
    const armed = !!J._unreadT.store, inFlight = reads;
    if (release) release();   // the hung read ends (an error): the next try reads the file
    const back = waitBack ? await until(() => !J._unread.store && J.jobs.has('jb-f2760h01'), 3000) : null;   // (the control judges only the tries: never waited)
    const out = { said: lh.filter((l) => /did not answer in/.test(l)).length, triesAt, armed, inFlight, back };
    if (J._logsNoteP) await J._logsNoteP; J.shutdown(); return out;
  };
  const hg = await hangScene({ JobManager }, 'jobs-triage-reread-hang');
  ok(hg.said === 1 && hg.triesAt >= 4 && gateOf(hg.armed) && hg.inFlight === 1 && verdictOf(hg.back), 'B-f276 cure: a read again that HANGS is said once, the next tries stay armed (never «held till a restart»), ONE read is in flight (never doubled), and once it ends the next try loads the store', hg);
  // CONTROLS (scripts/mutant-copy.mjs): the release's classification (a failed read of a file that is there = corrupt) and its
  // unguarded save, in a copy
  const MJ = mutantCopies('jobs-unread-f276', ROOT);
  const jsrc = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
  const readLine = 'this._loadAnswer(SR.storeAnswer(read, { valid: STORE_SHAPE }));';
  // row B-1ec1 slice C (its gate's red): the archive has TWO reads now — the boot's before its first turn (synchronous) and the first read
  // off the loop after it — each anchored by its own text, each classified as the release did
  const archLine = "try { read = { text: fs.readFileSync(this.archiveFile, 'utf-8') }; } catch (error) { read = { error }; }\n    this._archiveAnswer(SR.storeAnswer(read, { valid: Array.isArray }));";
  const archLine2 = 'const a = SR.storeAnswer(read, { valid: Array.isArray });   // r14702 (1)';   // row B-1ec1 slice E: its answer is taken after torn bytes were set aside, off the loop
  const saveLine = "      if (!this._unread.store) {\n";   // lane lg-store-writes U4: the store's write hold now guards its hand-off to the store writer (whole: the start's own hold begins alike, row B-1ec1 slice E)
  ok(verdictOf([readLine, archLine, archLine2, saveLine].every((x) => jsrc.split(x).length === 2)), 'B-f276 control setup: the store\'s read, the archive\'s two reads and the store\'s write hold are each one line');
  const release = (r, f) => `((r) => (r.state === 'unreadable' && fs.existsSync(${f}) ? { ...r, state: 'corrupt' } : r))(${r})`;   // MUTANT: the release
  // (the moved line's must 1: the release had no producer guard either — the bytes refused while held at the write, cut too)
  const JMod = MJ.load('src/jobs.js', anchored(editAnchor(editAnchor(editAnchor(editAnchor(jsrc,
    readLine, `this._loadAnswer(${release('SR.storeAnswer(read, { valid: STORE_SHAPE })', 'this.file')});`, "src/jobs.js"),
    archLine, `try { read = { text: fs.readFileSync(this.archiveFile, 'utf-8') }; } catch (error) { read = { error }; }\n    this._archiveAnswer(${release('SR.storeAnswer(read, { valid: Array.isArray })', 'this.archiveFile')});`, "src/jobs.js"),
    archLine2, `const a = ${release('SR.storeAnswer(read, { valid: Array.isArray })', 'this.archiveFile')};   // r14702 (1)`, "src/jobs.js"),
    saveLine, "      if (true) {\n", "src/jobs.js"), "  _recordsBytes() { if (this._unread && this._unread.store) throw", "  _recordsBytes() { if (false) throw", 'the release: no producer guard'));
  if (!asRoot) {
  const dX = mkDir('jobs-triage-unread-mut'), XF = path.join(dX, 'jobs.json');
  fs.writeFileSync(XF, body); fs.chmodSync(XF, 0o000);
  const X = engine(JMod, dX, []); X._unreadStopped = true;
  const xAside = asides(dX, 'jobs.json');
  if (X._logsNoteP) await X._logsNoteP;
  X.shutdown();
  ok(xAside.length === 1 && !fs.existsSync(XF) || (xAside.length === 1 && JSON.parse(fs.readFileSync(XF, 'utf-8')).length === 0), 'B-f276 CONTROL (the release\'s classification, in a copy): the EACCES store is SET ASIDE — the healthy records leave the live file', xAside);
  try { for (const n of xAside) fs.chmodSync(path.join(dX, n), 0o644); } catch { }
  }
  const dY = mkDir('jobs-triage-unread-mut-arch'), YF = path.join(dY, 'jobs-archive.json');
  fs.writeFileSync(path.join(dY, 'jobs.json'), JSON.stringify([rec('jb-f2760y01')])); fs.mkdirSync(YF);
  const Y = engine(JMod, dY, []);
  await sweepNow(Y);   // row B-1ec1 slice A (主开发 r14283): the boot archives nothing by itself: the first pass's archive, as the pass makes it
  Y._unreadStopped = true;
  const yAside = asides(dY, 'jobs-archive.json');
  if (Y._logsNoteP) await Y._logsNoteP;
  Y.shutdown();
  ok(yAside.length === 1, 'B-f276 CONTROL (the release, in a copy): the EISDIR archive is SET ASIDE by the first pass\'s sweep', yAside);
  const dZ = mkDir('jobs-triage-torn-mut'), ZF = path.join(dZ, 'jobs.json');
  fs.writeFileSync(ZF, torn); fs.mkdirSync(path.join(dZ, 'job-logs', 'jb-f2760c01'), { recursive: true });
  fs.renameSync = function (f, ...a) { if (String(f) === ZF) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return rn.call(this, f, ...a); };
  fs.copyFileSync = function (f, ...a) { if (String(f) === ZF) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return cp.call(this, f, ...a); };
  let Z; try { Z = engine(JMod, dZ, []); } finally { fs.renameSync = rn; fs.copyFileSync = cp; }
  Z._unreadStopped = true; Z._dirty = true; Z._save(); landedU4();   // U4: the save's bytes are the writer's — landed before the file is read
  const zNow = fs.readFileSync(ZF, 'utf-8');
  if (Z._logsNoteP) await Z._logsNoteP;
  Z.shutdown();
  ok(zNow !== torn, 'B-f276 CONTROL (the release\'s unguarded save, in a copy): the skeletons are written over the torn bytes\' only copy');
  const guardW = "    if (this._unread.archive || this.archiveUnknown()) return { ok: false, error: `${path.basename(this.archiveFile)} could not be read (${this._archiveCode()}) — it is not written over until a read answers` };   // row B-1ec1 slice C: an archive not read yet too — its builders started from nothing of it\n";   // row B-1ec1 slice C: the anchor restated
  ok(jsrc.split(guardW).length === 2, 'B-f276 control setup: the archive\'s write guard is one line');
  const JG = MJ.load('src/jobs.js', editAnchor(jsrc, guardW, '    // MUTANT: no write guard\n', "src/jobs.js"), 'guard');
  const gx = await guardScene(JG, 'jobs-triage-unread-archive-guard-mut');
  ok(!gx.kept && !gx.inStore, 'B-f276 CONTROL (no write guard, in a copy): the first pass\'s sweep WRITES OVER the unread archive — its record is gone from the file', { kept: gx.kept });
  if (gx.J._logsNoteP) await gx.J._logsNoteP;
  gx.J.shutdown();
  // cure r2 (主开发 02:23Z): THE LATE LOAD MAKES NO FILE CALL ON THE LOOP — every synchronous fs call on the data folder while the read
  // again loads its answer is counted (the async prefetch and set-aside are not): a data answer with a live record to adopt, and torn bytes
  const syncCalls = async (J, d, fn) => {
    const names = ['readFileSync', 'readdirSync', 'renameSync', 'copyFileSync', 'statSync', 'existsSync'], orig = {}, calls = [];
    // the LOAD's own calls: every read, listing and stat on the data folder, and a rename / copy OF a record store (its set-aside) —
    // never the store writer's tmp-then-rename of a file it writes (the notifications' save rides the 2 s write, not the load)
    const counted = (n, f) => String(f).startsWith(d) && (!/^(renameSync|copyFileSync)$/.test(n) || /^jobs(-archive)?\.json$/.test(path.basename(String(f))));
    for (const n of names) { orig[n] = fs[n]; fs[n] = function (f, ...a) { if (counted(n, f)) calls.push(n + ' ' + path.basename(String(f))); return orig[n].call(this, f, ...a); }; }
    try { await fn(); } finally { for (const n of names) fs[n] = orig[n]; }
    return calls;
  };
  const loopScene = async (Mod, name) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'), RT = T0 - 3600e3;
    const lb = JSON.stringify([{ id: 'jb-f2760n01', kind: 'task', name: 'ended meanwhile', state: 'up', owner: { conversation: { id: 'conv-n' } }, access: acc, runs: [{ startedAt: RT, trigger: 'manual' }], createdAt: RT }]);
    const ctl = path.join(d, 'job-logs', 'jb-f2760n01', String(RT)); fs.mkdirSync(ctl, { recursive: true });
    fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: 4194301, starttime: 1, bootId: 'another-boot-of-this-machine', startedAt: RT }));
    fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ code: 0, endedAt: RT + 1000 }));
    plant(F, lb, 'folder');
    const J = engine(Mod, d, [], { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    unplant(F, lb, 'folder');
    const dataCalls = await syncCalls(J, d, () => J._unreadRetry('store'));
    const done = J.jobs.get('jb-f2760n01') && J.jobs.get('jb-f2760n01').state;
    if (J._logsNoteP) await J._logsNoteP; J.shutdown();
    // torn bytes whose set-aside failed at the boot, read again once the rename works: set aside OFF the loop, listed off it
    const d2 = mkDir(name + '-torn'), F2 = path.join(d2, 'jobs.json'); fs.writeFileSync(F2, torn); fs.mkdirSync(path.join(d2, 'job-logs', 'jb-f2760c01'), { recursive: true });
    fs.renameSync = function (f, ...a) { if (String(f) === F2) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return rn.call(this, f, ...a); };
    fs.copyFileSync = function (f, ...a) { if (String(f) === F2) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return cp.call(this, f, ...a); };
    let J2; try { J2 = engine(Mod, d2, [], { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } }); } finally { fs.renameSync = rn; fs.copyFileSync = cp; }
    const tornCalls = await syncCalls(J2, d2, () => J2._unreadRetry('store'));
    const aside = fs.readdirSync(d2).some((n) => /^jobs\.json\.corrupt-\d+$/.test(n));
    if (J2._logsNoteP) await J2._logsNoteP; J2.shutdown();
    return { dataCalls, done, tornCalls, aside };
  };
  const ls = await loopScene({ JobManager }, 'jobs-triage-reread-loop');
  ok(ls.done === 'done' && ls.dataCalls.length === 0 && gateOf(ls.aside) && ls.tornCalls.length === 0, 'B-f276 cure r2: the late load makes NO synchronous file call on the data folder — a live record\'s control files and the torn bytes\' set-aside and listing are done off the loop, then loaded', ls);
  // cure r2: an UNREAD archive's refusal is said ONCE a hold (never every sweep), and a clear that cannot reach it SAYS so
  {
    const d = mkDir('jobs-triage-unread-archive-once'), AF2 = path.join(d, 'jobs-archive.json'), lo = [];
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify([rec('jb-f2760o01')]));
    fs.mkdirSync(AF2);
    const J = engine({ JobManager }, d, lo, { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    await sweepNow(J, { now: T0 }); await sweepNow(J, { now: T0 + 1 }); await sweepNow(J, { now: T0 + 2 });
    const cl = J.clearJobs(['jb-f2760o01'], { allow: () => true });
    ok(lo.filter((l) => /released but NOT archived/.test(l)).length === 1 && verdictOf(J.jobs.has('jb-f2760o01')), 'B-f276 cure r2: while the archive cannot be read its sweep\'s refusal is said ONCE a hold, not every sweep — the record stays in the store', lo.filter((l) => /NOT archived/.test(l)));
    ok(gateOf(cl) && verdictOf(/archived records could not be reached, so their words were not cleared — clear them again once it reads — jobs-archive\.json in VibeSpace's data folder could not be read \(EISDIR\)/.test(cl.archiveUnread || '')), 'B-f276 cure r2: a clear that cannot reach a held archive SAYS so in its answer', cl);
    if (J._logsNoteP) await J._logsNoteP; J.shutdown();
  }
  const dropL = "        for (const [id, j] of this.jobs) if (LS.isSkeleton(j)) this.jobs.delete(id);   // the skeletons of an earlier answer: the new answer rebuilds its own, or has the records\n";
  const adoptL = "        if (!this._unread.store && !this.readOnly) { this._adoptAndReplay(); this._dirty = true; }   // the boot's adoption, late: the records are this process's now\n";
  const armL = "    this._unreadRetrySoon(which);   // the next try first: whatever this one does\n";
  const liftL = "      if (a.state === 'data') this._unreadLift(which, was).catch((e) => this.d.log(`[jobs] ${base}: its note could not be lifted:`, e && e.message));\n      else this._unreadEnded(which, was, a, pre).catch((e) => this.d.log(`[jobs] ${base}: its end could not be said:`, e && e.message));\n";   // cure 2: the lift ONLY on a whole read
  ok(verdictOf([dropL, adoptL, armL, liftL].every((x) => jsrc.split(x).length === 2)), 'B-f276 cure control setup: the drop, the late adoption, the armed next try and the lift are each one line');
  const JC = MJ.load('src/jobs.js', editAnchor(editAnchor(editAnchor(editAnchor(jsrc, dropL, '        // MUTANT: no drop\n', "src/jobs.js"), adoptL, '        // MUTANT: no late adoption\n', "src/jobs.js"), armL, '    // MUTANT: the next try only after an answer\n', "src/jobs.js"), liftL, '      // MUTANT: no lift\n', "src/jobs.js"), 'cure');
  const drx = await dropScene(JC, 'jobs-triage-reread-drop-mut');
  ok(gateOf(drx.skel) && verdictOf(drx.real), 'B-f276 cure CONTROL (no drop, in a copy): the skeleton of the earlier answer stays beside the records', drx);
  const enx = await endScene(JC, 'jobs-triage-reread-ended-mut');
  ok(enx.state === 'up' && !enx.ended, 'B-f276 cure CONTROL (no late adoption, in a copy): the job that ended meanwhile stays «up» — never finalized, never told', enx);
  // 主开发 r12655 (lane bl-jobs): THE WAIT ON THE FACT, never on a time — the row read the note 50 ms after the read again, a wait that a
  // loaded machine outran three times (11-18 twice; 12-15 at load 47 to 56): the lift runs on its own road after the read again loads
  // (_unreadLift, not awaited by it). Now the read again's ANSWER is awaited, then the lift's OWN promise (the note's removal: its rename
  // to done), taken as the engine hands it; bounded by LIFT_BOUND_MS and NAMED on expiry — never a bare wait. ITS RED, formed: the same
  // scene with the note's removal HELD (the lift's _noteDone waits on the scene's word): the fixed 50 ms wait as it stood reads the note
  // still there — the hosted red — while the lift's own promise, the hold let go, reads it gone
  const LIFT_BOUND_MS = 10000;
  const liftScene = async (Mod, name, { hold = false } = {}) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'), lb = JSON.stringify([rec('jb-f2760l01')]), note = path.join(d, 'jobs.json.corrupt-unread');
    plant(F, lb, 'folder');
    const J = engine(Mod, d, [], { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    if (J._logsNoteP) await J._logsNoteP;
    const wrote = fs.existsSync(note);
    unplant(F, lb, 'folder');
    let liftP = null, release = () => { };
    const lift0 = J._unreadLift.bind(J); J._unreadLift = (...a) => (liftP = lift0(...a));   // the lift's own promise, as the read again starts it
    if (hold) { const held = new Promise((r) => { release = r; }), done0 = J._noteDone.bind(J); J._noteDone = async (...a) => { await held; return done0(...a); }; }   // the removal held on the scene's word
    await J._unreadRetry('store');   // the read again's answer (it loads, then starts the lift on its own road)
    let fixedLeft = null;
    if (hold) { await new Promise((r) => setTimeout(r, 50)); fixedLeft = fs.existsSync(note); release(); }   // THE RED: the row's fixed wait as it stood, over the held removal
    const settled = liftP ? await Promise.race([liftP.then(() => true, () => true), new Promise((r) => { const t = setTimeout(() => r(false), LIFT_BOUND_MS); t.unref?.(); })]) : null;
    const out = { wrote, lifted: !!liftP, settled, noteLeft: fs.existsSync(note), held: J._logsUnread.store, fixedLeft };
    J.shutdown(); return out;
  };
  const lf = await liftScene({ JobManager }, 'jobs-triage-reread-lift');
  const lfx = await liftScene(JC, 'jobs-triage-reread-lift-mut');
  const lfh = await liftScene({ JobManager }, 'jobs-triage-reread-lift-held', { hold: true });
  ok(gateOf(lf.wrote) && gateOf(lf.lifted) && lf.settled === true && !lf.noteLeft && !lf.held && gateOf(lfx.wrote) && !lfx.lifted && gateOf(lfx.noteLeft) && verdictOf(lfx.held), `B-f276 cure (the ruling) + CONTROL (no lift, in a copy): a folder fault writes the note; the read again that loads lifts it, the lift's own promise awaited (bounded ${LIFT_BOUND_MS / 1000} s${lf.settled === false ? ' — EXPIRED: the lift did not settle in its bound' : ''}) — without the lift it holds the clean-up for good`, { lf, lfx });
  ok(lfh.fixedLeft === true && gateOf(lfh.lifted) && lfh.settled === true && !lfh.noteLeft && !lfh.held, `r12655 RED, formed (the note's removal HELD): the row's fixed 50 ms wait as it stood read the note still there (${lfh.fixedLeft}) — the hosted red; the lift's own promise, the hold let go, reads it gone (${!lfh.noteLeft})${lfh.settled === false ? ' — EXPIRED: the lift did not settle in its bound' : ''}`, lfh);
  const preL = "      return { a, pre: await this._unreadPrefetch(which, a, file) };   // cure r2: what the late load reads, off the loop\n";   // cure 2: inside the one in-flight slot
  ok(jsrc.split(preL).length === 2, 'B-f276 cure r2 control setup: the late load\'s prefetch is one line');
  const JP = MJ.load('src/jobs.js', editAnchor(jsrc, preL, '      return { a, pre: null };   // MUTANT: the late load reads on the loop\n', "src/jobs.js"), 'prefetch');
  const lsx = await loopScene(JP, 'jobs-triage-reread-loop-mut');
  ok(lsx.dataCalls.length > 0 && lsx.tornCalls.length > 0, 'B-f276 cure r2 CONTROL (no prefetch, in a copy): the late load makes synchronous file calls on the data folder', { data: lsx.dataCalls.length, torn: lsx.tornCalls.length });
  const hgx = await hangScene(JC, 'jobs-triage-reread-hang-mut', { waitBack: false });
  ok(!hgx.armed || hgx.triesAt < 4, 'B-f276 cure CONTROL (the next try only after an answer, in a copy): a hung read STOPS the tries', hgx);
  // ── CURE 2 (主开发 09:20Z, THE LAW): the hold is LIFTED — «nothing was lost», the note marked done, the clean-up resumed — ONLY on a
  // WHOLE read. A file GONE, or torn bytes, end the hold with THEIR own true sentence, and the clean-up stays held
  const notWhole = async (Mod, name, after) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'), note = path.join(d, 'jobs.json.corrupt-unread'), b = JSON.stringify([rec('jb-f2760g01')]);
    fs.mkdirSync(path.join(d, 'job-logs', 'jb-f2760g01'), { recursive: true });   // a job's logs: the clean-up's matter
    plant(F, b, 'folder');
    const lg = [], f0 = filed.length, r0 = resolved.length;
    const J = engine(Mod, d, lg, { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    if (J._logsNoteP) await J._logsNoteP;
    const wrote = fs.existsSync(note);
    fs.rmdirSync(F); if (after === 'torn') fs.writeFileSync(F, '[{"id":"jb-f2760g01",');   // gone: nothing there at all
    await J._unreadRetry('store'); if (after === 'gone') await J._unreadRetry('store');   // cure 3: «missing» is read once more
    await new Promise((r) => setTimeout(r, 80));
    const mine = filed.slice(f0), fact = (k) => mine.find((n) => n && n.fact === k) || null;
    const out = { wrote, ended: !J._unread.store, noteLeft: fs.existsSync(note), done: fs.readdirSync(d).some((n) => /^jobs\.json\.unread-done-\d+$/.test(n)), held: J._logsUnread.store, readAgain: !!fact('records-read-again'), gone: fact('records-gone'), corrupt: fact('store-corrupt'), resolved: resolved.length - r0, asides: asides(d, 'jobs.json'), skel: J.jobs.has('jb-f2760g01'), said: lg.filter((l) => /read again after/.test(l)).join(' | ') };
    J.shutdown(); return out;
  };
  const LIFT_ANY = "      if (a.state === 'data') this._unreadLift(which, was)";
  ok(jsrc.split(LIFT_ANY).length === 2, 'B-f276 cure 2 control setup: the lift asks the answer\'s state on one line');
  const JL = MJ.load('src/jobs.js', editAnchor(jsrc, LIFT_ANY, "      if (true) this._unreadLift(which, was)", "src/jobs.js"), 'lift-any');   // MUTANT: r2 — the lift on ANY answer that clears the hold
  const gn = await notWhole({ JobManager }, 'jobs-triage-reread-gone', 'gone'), gnx = await notWhole(JL, 'jobs-triage-reread-gone-mut', 'gone');
  ok(gateOf(gn.wrote) && gateOf(gn.ended) && gateOf(gn.noteLeft) && !gn.done && gateOf(gn.held) && !gn.readAgain && gn.resolved >= 1 && gateOf(gn.gone) && gn.gone.urgency === 'high' && gateOf(/the file was gone — the jobs it listed are not in VibeSpace now/.test(gn.gone.words.key)) && gn.gone.words.params.note === 'jobs.json.corrupt-unread' && gateOf(Number.isFinite(gn.gone.words.params.when.at)) && gateOf(Number.isFinite(gn.gone.words.params.until.at)) && verdictOf(/the file is GONE/.test(gn.said)), 'cure 2: a read again that finds the file GONE ends the hold with ITS OWN sentence (what is gone, the note that keeps the logs) — the note STANDS, the clean-up stays held, never «nothing was lost»', gn);
  ok(gateOf(gnx.readAgain) && !gnx.noteLeft && !gnx.held, 'cure 2 CONTROL (r2: the lift on any answer, in a copy): «nothing was lost» is said of a GONE file, its note is marked done and the clean-up resumes over jobs whose records are not there', gnx);
  const tn = await notWhole({ JobManager }, 'jobs-triage-reread-torn', 'torn'), tnx = await notWhole(JL, 'jobs-triage-reread-torn-mut', 'torn');
  ok(gateOf(tn.ended) && tn.asides.length === 1 && gateOf(tn.skel) && gateOf(tn.corrupt) && tn.corrupt.words.params.file === tn.asides[0] && !tn.readAgain && gateOf(tn.held) && gateOf(tn.done) && tn.resolved >= 1 && verdictOf(/torn bytes, set aside as jobs\.json\.corrupt-\d+/.test(tn.said)), 'cure 2: a read again that finds TORN bytes ends the hold as a boot would — set aside (named in its item), rebuilt from the job logs; the set-aside holds the clean-up, the failure\'s note is done, never «nothing was lost»', tn);
  ok(gateOf(tnx.readAgain) && !tnx.held, 'cure 2 CONTROL (r2: the lift on any answer, in a copy): «nothing was lost» is said of TORN bytes and the clean-up resumes', tnx);
  // CURE 2: ONE IN FLIGHT A STORE covers the read AND its prefetch — a SLOW prefetch with a second try: one read, one file at a time, one load
  // r3760 (B-3dbd member, placed by a probe on the kit, run 7da095ac2-20261124185718-box): the counter took every read under ANY
  // job-logs folder of the process — the suite's other live engines' memory samplers (_sampleUse → _treeAnonMb → pid.json, on a
  // machine with a memory limit) landed in the window 2 runs in 25 (ctlReads 3); and the window closed at «5 tries», a count of timer
  // ticks: a store read slower than 4 ticks closed it before the prefetch's first read (ctlReads 0). Now the scene counts ITS OWN
  // folder's reads only (another engine's are said, never judged), and the window waits on its FACT: the prefetch's first control
  // read in flight, then three more tries that met the held slot, and the slow read said
  const prefScene = async (Mod, name, { storeHoldMs = 0, foreign = false } = {}) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'), b = JSON.stringify([rec('jb-f2760p01', { state: 'up', runs: [{ startedAt: T0 - 1000 }] })]);
    const OWN = path.join(d, 'job-logs') + path.sep, OTHER = path.join(mkDir(name + '-other'), 'job-logs', 'jb-f2760p99', '1', 'pid.json');
    plant(F, b, 'folder');
    const lp = [];
    const J = engine(Mod, d, lp, { unreadRetry: { firstMs: 5, maxMs: 10, readMs: 30 } });
    unplant(F, b, 'folder');
    const prf = fs.promises.readFile; let storeReads = 0, ctlReads = 0, others = 0, triesAtRead = null, release = null;
    const gate = new Promise((r) => { release = r; });
    fs.promises.readFile = function (f, ...a) {
      const p = String(f);
      if (p === F) { storeReads++; if (storeHoldMs) return new Promise((r) => setTimeout(r, storeHoldMs)).then(() => prf.call(this, f, ...a)); }   // PLACED: a slow store read
      if (p.startsWith(OWN)) { if (!ctlReads++) { triesAtRead = J._unreadTries.store; if (foreign) fs.promises.readFile(OTHER).catch(() => { }); } return gate.then(() => prf.call(this, f, ...a)); }   // PLACED: another engine's read inside the window
      if (p.includes(`${path.sep}job-logs${path.sep}`)) others++;   // another engine's (its sampler): said, never judged
      return prf.call(this, f, ...a);
    };
    let during = null;
    try {
      const inFlight = await until(() => ctlReads >= 1, 3000);
      const waited = inFlight && await until(() => J._unreadTries.store >= triesAtRead + 3 && lp.some((l) => /did not answer in/.test(l)), 3000);
      during = { storeReads, ctlReads, tries: J._unreadTries.store, triesHeld: triesAtRead == null ? 0 : J._unreadTries.store - triesAtRead, triesAtRead, held: !!J._unread.store, others, inFlight, waited };
      release(); await until(() => !J._unread.store, 3000);
    } finally { release(); fs.promises.readFile = prf; }
    const out = { during, back: !J._unread.store && J.jobs.has('jb-f2760p01'), storeReads, said: lp.filter((l) => /did not answer in/.test(l)).length, loads: lp.filter((l) => /read again after/.test(l)).length };
    if (J._logsNoteP) await J._logsNoteP; J.shutdown(); return out;
  };
  const SLOT_A = "      const a = SR.storeAnswer(read, { valid: which === 'store' ? STORE_SHAPE : Array.isArray });\n";
  ok(jsrc.split(SLOT_A).length === 2, 'B-f276 cure 2 control setup: the read again\'s answer is one line inside its slot');
  const JS2 = MJ.load('src/jobs.js', editAnchor(jsrc, SLOT_A, SLOT_A + "      if (this._unreadP[which]) this._unreadP[which] = null;   // MUTANT: r2 — the slot covers the read only\n", "src/jobs.js"), 'slot-read-only');
  const pf = await prefScene({ JobManager }, 'jobs-triage-reread-prefetch'), pfx = await prefScene(JS2, 'jobs-triage-reread-prefetch-mut');
  const slotHeld = (x) => !!x.during && x.during.waited && x.during.triesHeld >= 3 && x.during.storeReads === 1 && x.during.ctlReads === 1 && x.during.held && x.back && x.said === 1 && x.loads === 1;
  ok(verdictOf(slotHeld(pf)), 'cure 2: a SLOW prefetch holds the one slot — the tries go on (three more met it), ONE read of the store, ONE control file of its own in flight at a time, said once, ONE load once it answers', pf);
  // r3760, THE PLACED FORM (every run, no load): the store's read held 60 ms (the tries pass the old «5» before the prefetch reads)
  // and another engine's control read started INSIDE the window — the leg judges this engine's prefetch alone, on its fact
  const pfP = await prefScene({ JobManager }, 'jobs-triage-reread-prefetch-placed', { storeHoldMs: 60, foreign: true });
  ok(gateOf(slotHeld(pfP)) && pfP.during.triesAtRead >= 5 && pfP.during.others >= 1, `cure 2 PLACED: a store read held 60 ms (${pfP.during && pfP.during.triesAtRead} tries before the prefetch's first read) and another engine's control read in the window (${pfP.during && pfP.during.others}) — the slot is judged on its own prefetch, after its own read began`, pfP);
  ok(gateOf(pfx.during) && (pfx.during.storeReads > 1 || pfx.during.ctlReads > 1), 'cure 2 CONTROL (r2: the slot covers the read only, in a copy): a second try reads the store and starts its prefetch over the slow one', pfx);
  // ── CURE 3 (主开发 11:10Z, as if a must): a store that answers «missing» RIGHT AFTER an unreadable answer is read once more before
  // anything is written at its path — the storage that says «no such file» for a moment about a file that is there
  const onceScene = async (Mod, name) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'), b = JSON.stringify([rec('jb-f2760m01')]), lm = [];
    plant(F, b, 'folder');
    const J = engine(Mod, d, lm, { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    fs.rmdirSync(F);   // «no such file», for a moment
    await J._unreadRetry('store');
    const heldAfterOne = !!J._unread.store;
    J._dirty = true; J._save(); landedU4();   // the next save meanwhile — lane lg-store-writes U4 (the move's meeting): the save is the store writer's, landed before the path is looked at (else a write over it is invisible here: the control blind, the positive vacuous)
    const wroteOver = fs.existsSync(F);
    if (!wroteOver) fs.writeFileSync(F, b);   // the storage answers again: the file was there all along
    await J._unreadRetry('store');
    const out = { heldAfterOne, wroteOver, back: !J._unread.store && J.jobs.has('jb-f2760m01'), said: lm.some((l) => /a read again answered «no such file» — read once more before anything is written there/.test(l)) };
    if (J._logsNoteP) await J._logsNoteP; J.shutdown(); return out;
  };
  const ONCE_A = "    if (a.state === 'missing' && !this._unreadMissingAt[which]) {";
  ok(jsrc.split(ONCE_A).length === 2, 'B-f276 cure 3 control setup: «missing» read once more is one line');
  const JO = MJ.load('src/jobs.js', editAnchor(jsrc, ONCE_A, '    if (false /* MUTANT: cure 2 — «missing» believed at once */) {', "src/jobs.js"), 'missing-once');
  const on = await onceScene({ JobManager }, 'jobs-triage-reread-once'), onx = await onceScene(JO, 'jobs-triage-reread-once-mut');
  ok(gateOf(on.heldAfterOne) && !on.wroteOver && gateOf(on.back) && verdictOf(on.said), 'cure 3: a store that answers «missing» right after an unreadable answer is READ ONCE MORE — the hold stands, the next save writes nothing at its path, and the file that was there all along is read back whole', on);
  ok(!onx.heldAfterOne && gateOf(onx.wroteOver) && !onx.back, 'cure 3 CONTROL (cure 2: «missing» believed at once, in a copy): the hold ends and the next save WRITES OVER the path — the records that were there are lost', onx);
  // the U4 move's read (small 3): a LOAD that finds the last engine's write of jobs.json STILL OWED (the writer could not land it)
  // never reads past it — the store starts UNREAD (code EOWED: B-f276's hold, never written over, read again off the loop), so the
  // earlier engine's write cannot land later over a store this one read older. RED: a copy that reads anyway (its plant first)
  const owedScene = (Mod, name) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json'); fs.writeFileSync(F, JSON.stringify([rec('jb-f2760w01')]));
    const stuck = { pending: (f) => f === F, dirty() { }, durable: () => Promise.resolve(false), whenDurable: () => Promise.resolve(false), exitStartedAt: () => null, stats: () => [],
      flushSync: (files) => ({ written: [], left: (files || [F]).filter((f) => f === F).map((f) => ({ file: f, name: 'jobs.write', why: 'held by the storage at the bound (a stand-in)' })), ms: 0 }) };
    const J = engine(Mod, d, [], { writer: stuck, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    J._unreadStopped = true;
    const out = { held: !!J._unread.store, code: J._unread.store ? J._unread.store.code : null, read: J.jobs.has('jb-f2760w01') };
    try { J.shutdown(); } catch { }
    return out;
  };
  const OWED_A = "    if (owedStill) read = { error: Object.assign(new Error(`the last engine's write of jobs.json is still owed (${owedStill}) — read again once it lands`), { code: 'EOWED' }) };";
  const ow = owedScene({ JobManager }, 'jobs-triage-owed-load'), owx = owedScene(MJ.load('src/jobs.js', anchored(jsrc, OWED_A, '    if (false /* MUTANT: reads past a write still owed */) read = null;', 'still owed ⇒ never read past'), 'owed-read-anyway'), 'jobs-triage-owed-load-mut');
  ok(gateOf(ow.held) && ow.code === 'EOWED' && !ow.read, 'the U4 move (small 3): a load whose earlier write of jobs.json is still owed holds the store UNREAD (EOWED) — never a read past it', ow);
  ok(!owx.held && owx.code === null, 'CONTROL (a copy that reads past the owed write): the store is READ (not held) — the earlier engine\'s write could land over it later', owx);
  // ── THE MOVED2 CURE 2 (主开发's ruling): THE STEP THAT CANNOT BE UNDONE RIDES THE LANDING — no roll back anywhere. The act changes
  // memory and marks the store; what cannot be undone (the job hears its answer, a For-you item resolved, a kept process ended) runs
  // when, and only when, jobs.json has LANDED. A writer stand-in whose landing is HELD once armed (its afterLanding keeps the steps;
  // `land()` = the storage answers; never landing = a kill first): nothing irreversible before, everything once at the landing
  const PANEL = { title: 't', blocks: [{ type: 'input', id: 'code', pattern: '\\d{6}' }, { type: 'buttons', options: [{ id: 'submit', label: 'OK' }] }] };
  const lawScene = (Mod, name) => {
    const d = mkDir(name), asked = [], st = { armed: false, steps: [] };
    const W = { pending: () => st.armed, dirty() { }, durable: () => Promise.resolve(!st.armed), whenDurable: () => Promise.resolve(!st.armed), exitStartedAt: () => null, stats: () => [],
      flushSync: (names) => ({ written: [], left: st.armed ? (names || []).map((f) => ({ file: f, name: 'a store', why: 'held by the storage at the bound (a stand-in)' })) : [], ms: 0 }),
      afterLanding: (file, step) => { if (!st.armed) { const value = step(); return Promise.resolve({ landed: true, value }); } st.steps.push({ file, step }); return new Promise(() => { }); } };
    const J = engine(Mod, d, [], { writer: W, resolveJobAsk: (id) => asked.push(id), unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    J._unreadStopped = true;
    const job = rec('jb-f2760l01', { state: 'awaiting-user', interaction: { pending: { version: 1, panel: PANEL, at: Date.now() }, answers: [] } });
    J.jobs.set(job.id, job);
    J.pendingNotifs.set('cid-law', [{ jobId: job.id, ts: 1, text: 'its result' }]);
    st.armed = true;
    const land = () => { st.armed = false; const xs = st.steps; st.steps = []; for (const x of xs) x.step(); };
    return { J, job, asked, land, st };
  };
  const lawRun = (Mod, tag) => {
    const a = lawScene(Mod, 'jobs-triage-law-ans-' + tag); const ans = a.J.answerPanel(a.job, { version: 1, button: 'submit', code: '123456' });
    const outA = { ok: !!ans.ok, code: ans.code || null, pending: !!a.job.interaction.pending, state: a.job.state, askedBefore: a.asked.length };
    a.land(); outA.askedAfter = a.asked.length;
    const r = lawScene(Mod, 'jobs-triage-law-rm-' + tag); const rm = r.J.rm(r.job);
    const outR = { ok: !!rm.ok, code: rm.code || null, kept: r.J.jobs.has(r.job.id), askedBefore: r.asked.length };
    r.land(); outR.askedAfter = r.asked.length;
    const c = lawScene(Mod, 'jobs-triage-law-clear-' + tag); const cl = c.J.clearJobs([c.job.id], { allow: () => ({ ok: true }) });
    const outC = { cleared: (cl.cleared || []).length, notOnDisk: !!cl.notOnDisk, state: c.job.state, askedBefore: c.asked.length };
    const again = c.J.clearJobs([c.job.id], { allow: () => ({ ok: true }) });   // a second press before the landing changes nothing — the first one's step is the one owed
    c.land(); outC.askedAfter = c.asked.length; outC.again = (again.already || []).length;
    const n = lawScene(Mod, 'jobs-triage-law-drain-' + tag); const got = n.J.drainNotifs('cid-law');
    const outD = { got: got.length, back: (n.J.pendingNotifs.get('cid-law') || []).length };
    const k = lawScene(Mod, 'jobs-triage-law-kill-' + tag); k.J.answerPanel(k.job, { version: 1, button: 'submit', code: '123456' });   // never landed: a kill first
    const outK = { asked: k.asked.length, owed: k.st.steps.length };
    for (const x of [a, r, c, n, k]) { try { x.J.shutdown(); } catch { } }
    return { ans: outA, rm: outR, clear: outC, drain: outD, kill: outK };
  };
  const law = lawRun({ JobManager }, 'real');
  ok(gateOf(law.ans.ok) && !law.ans.pending && law.ans.state === 'up' && law.ans.askedBefore === 0 && law.ans.askedAfter === 1,
    'THE STEP RIDES THE LANDING: a panel\'s answer not landed yet is TAKEN (memory and its store, never rolled back) — the job hears it and its For-you item closes only AT the landing, once', law.ans);
  ok(gateOf(law.rm.ok) && !law.rm.kept && law.rm.askedBefore === 0 && law.rm.askedAfter === 1, '…a removal: the job is out of memory, its asks resolved only at the landing', law.rm);
  ok(law.clear.cleared === 1 && !law.clear.notOnDisk && law.clear.state === 'up' && law.clear.askedBefore === 0 && law.clear.askedAfter === 1,
    '…a clear (must 3): the asked job\'s For-you item is resolved AT the landing — by itself, never left open for good', law.clear);
  ok(law.drain.got === 1 && law.drain.back === 0, '…a drain (must 4): nothing is PUT BACK — the text went out, the removal stays and the writer retries', law.drain);
  ok(law.kill.asked === 0 && law.kill.owed === 1, '…and a landing that never comes (a kill first): the job never heard the answer — its step was still owed, never run', law.kill);
  const RIDE_A = "    this._ride(this.file, 'the panel\\'s answer', () => {";
  const JLAW = MJ.load('src/jobs.js', anchored(jsrc, RIDE_A, "    ((f, w, step) => step())(this.file, 'the panel\\'s answer', () => {   // MUTANT: the step runs at the act", 'the answer rides the landing'), 'law-ride-ignored');
  const lawx = lawRun(JLAW, 'mut');
  ok(lawx.ans.askedBefore === 1, 'CONTROL (a copy whose answer runs its step at the act): the job hears the answer and its For-you item closes while NOTHING is on disk — red', lawx.ans);
  // the moved2 cure 3: a red control for EACH leg — one copy per law (each plant asserted by anchored())
  const rideNow = (src, what) => anchored(src, `    this._ride(this.file, '${what}', () => {`, `    ((f, w, step) => step())(this.file, '${what}', () => {   // MUTANT: the step runs at the act`, `the ${what} rides the landing`);
  const lawRm = lawRun(MJ.load('src/jobs.js', rideNow(jsrc, 'the removal'), 'law-rm-now'), 'mut-rm');
  ok(lawRm.rm.askedBefore === 1, 'CONTROL (a copy whose removal runs its step at the act): its asks are resolved while NOTHING is on disk — red', lawRm.rm);
  const CLEAR_A = "    if (askGone.length) this._ride(this.file, 'the cleared asks', () => {";
  const lawCl = lawRun(MJ.load('src/jobs.js', anchored(jsrc, CLEAR_A, "    if (askGone.length) ((f, w, step) => step())(this.file, 'the cleared asks', () => { /* MUTANT: the step runs at the act */", 'the cleared asks ride the landing'), 'law-clear-now'), 'mut-clear');
  ok(lawCl.clear.askedBefore === 1, 'CONTROL (a copy whose clear runs its step at the act): the asked job\'s For-you item closes while NOTHING is on disk — red', lawCl.clear);
  const DRAIN_A = "    // drain is on disk already (`landed`, not enumerable — never in a record) — a hand-over holds its reply behind it, off the loop\n    const drained = this._saveNotifs();\n";
  const lawDr = lawRun(MJ.load('src/jobs.js', anchored(jsrc, DRAIN_A, DRAIN_A + "    if (this._writer().pending(this.notifsFile)) this.pendingNotifs.set(cid, [...(this.pendingNotifs.get(cid) || []), ...q]);   // MUTANT: the first cure's put-back\n", 'the drain puts nothing back'), 'law-drain-back'), 'mut-drain');
  ok(lawDr.drain.back === 1, 'CONTROL (a copy that puts a drain not on disk back — the first cure): the text that went out is queued again — red', lawDr.drain);
  // CURE 3: no «unread» item after «gone» was said for the same failure (its note, still being written, lands after)
  {
    const d = mkDir('jobs-triage-gone-owed'), F = path.join(d, 'jobs.json');
    plant(F, '[]', 'folder');
    const J = engine({ JobManager }, d, [], { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    if (J._logsNoteP) await J._logsNoteP;
    const f0 = filed.length;
    J._logsRemover = () => ({ note: async () => ({ notes: { 'jobs.json.corrupt-unread': 'written' } }) });
    const o1 = { error: 'EISDIR', at: T0 + 1 }; J._logsNoteOwed.store = o1; J._unreadGoneOwed.store = o1;
    await J._logsWriteNotes();
    const after1 = filed.slice(f0).filter((n) => n && n.fact === 'records-unread').length;
    const o2 = { error: 'EISDIR', at: T0 + 2 }; J._logsNoteOwed.store = o2; J._unreadGoneOwed.store = null;   // the release's state: nothing said «gone»
    await J._logsWriteNotes();
    const after2 = filed.slice(f0).filter((n) => n && n.fact === 'records-unread').length;
    ok(after1 === 0 && after2 === 1, 'cure 3: a note that lands after «gone» was said for the SAME failure files no «unread» item (it holds the clean-up, said in the journal); CONTROL: without the «gone» mark the note files its item', { after1, after2 });
    J.shutdown();
  }
  // CURE 3: a read-only engine's torn read again reads the archive's ids in the prefetch — no synchronous read on the loop
  const roScene = async (Mod, name) => {
    const d = mkDir(name), F = path.join(d, 'jobs.json');
    fs.writeFileSync(path.join(d, 'jobs-archive.json'), JSON.stringify([{ ...rec('jb-f2760r02'), archivedAt: T0 - D, archivedWhy: 'done' }]));
    for (const id of ['jb-f2760r01', 'jb-f2760r02']) fs.mkdirSync(path.join(d, 'job-logs', id), { recursive: true });
    const holder = spawn('sleep', ['60'], { stdio: 'ignore' }), PIx = require(path.join(ROOT, 'src/proc-identity.js'));
    await until(() => !!PIx.identityOf(holder.pid));
    fs.writeFileSync(path.join(d, 'jobs.lock'), JSON.stringify({ pid: holder.pid, starttime: PIx.identityOf(holder.pid).starttime, at: T0 }));   // another engine holds the lock
    plant(F, '[]', 'folder');
    const J = engine(Mod, d, [], { unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    const ro = J.readOnly;
    fs.rmdirSync(F); fs.writeFileSync(F, '[{"id":"jb-f2760r01",');   // torn bytes
    const rfs = fs.readFileSync; let sync = 0;
    fs.readFileSync = function (f, ...a) { if (String(f).startsWith(d)) sync++; return rfs.call(this, f, ...a); };
    try { await J._unreadRetry('store'); } finally { fs.readFileSync = rfs; }
    const out = { ro, sync, skel: J.jobs.has('jb-f2760r01'), archivedSkel: J.jobs.has('jb-f2760r02') };
    J.shutdown(); try { holder.kill('SIGKILL'); } catch { }
    return out;
  };
  const AR_A = "      if (which === 'store' && !first && this.archive == null) {";   // row B-1ec1 slice E: a start asked the archive itself
  // row B-1ec1 slice C (its gate's red): after the boot's first turn the archive is never read on the loop (asked off it) — cure 2's form
  // reads it there only with that guard cut too: the copy cuts both
  const AR_T = '    if (this._turned) { this._archiveAsk(); return []; }';
  // (its follow's gate: the copy still read nothing on the loop — the boot's first turn ASKS the archive off the loop, so it was loaded
  // before the read again; cure 2 had no first ask either: the copy cuts it too)
  const AR_F = 'if (this.ready && !this.archive && !this._unreadStopped) this._archiveAsk(); });';
  // (its third gate: still no read on the loop — slice C's load DEFERS the skeletons while the archive's ids are not read, so it never
  // asks the archive; cure 2 read them at the load: the copy cuts that deferral too, and cure 2's form is whole)
  const AR_D = '      const idsUnknown = !(pre && Array.isArray(pre.archivedIds)) && (this.archiveUnknown() || !!this._unread.archive);';
  ok([AR_A, AR_T, AR_F, AR_D].every((x) => jsrc.split(x).length === 2), 'B-f276 cure 3 control setup: the archive prefetch, the first turn\'s guard, the first turn\'s ask and the load\'s deferral are each one line');
  const JR = MJ.load('src/jobs.js', editAnchor(editAnchor(editAnchor(editAnchor(jsrc, AR_A, '      if (false /* MUTANT: cure 2 — the load reads the archive on the loop */) {', "src/jobs.js"), AR_T, '    /* MUTANT: cure 2 had no off-loop road — the archive read on the loop after the first turn too */', "src/jobs.js"), AR_F, '/* MUTANT: and no first ask */ });', "src/jobs.js"), AR_D, '      const idsUnknown = false;   /* MUTANT: cure 2 — no deferral: the load reads the archive\'s ids itself */', "src/jobs.js"), 'ro-archive');
  const ro = await roScene({ JobManager }, 'jobs-triage-reread-ro'), rox = await roScene(JR, 'jobs-triage-reread-ro-mut');
  ok(gateOf(ro.ro) && ro.sync === 0 && gateOf(ro.skel) && !ro.archivedSkel, 'cure 3: a READ-ONLY engine\'s torn read again makes no synchronous read on the loop — the archive\'s ids come with the prefetch (its skeletons skip the archived job)', ro);
  ok(gateOf(rox.ro) && rox.sync > 0, 'cure 3 CONTROL (cure 2, in a copy): the load reads jobs-archive.json synchronously on the loop', rox);
  for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 7, label: 'B-f276 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
