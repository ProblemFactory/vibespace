#!/usr/bin/env node
// test-jobs-triage — the Background Work TRIAGE layer over the REAL engine +
// the REAL user routes (docs/design-background-work.md §13, owner-approved
// 2026-09-14): a scratch dataDir seeded with the NEUTRALIZED fixture shaped
// after the measured instance (scripts/jobs-triage-fixture.mjs), the archive
// sweep driven with an INJECTED clock, the acknowledgement stamps, the archive
// read-through, the cap, a restart, the once-per-sweep broadcast, the user
// routes (/seen, ?archived=1, rm) and the CLI's `list --archived` against a
// tiny fake API. No spawns, no fixed ports/paths (scripts/scratch.mjs), every
// instant derived from one clock taken at start.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, freePorts, anchored } from './scratch.mjs';
import { spawn } from 'node:child_process';
import { makeFixture, SESSIONS, writeAliveStamp } from './jobs-triage-fixture.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs'; // r6 D-F5: the pre-fix panel identity as a negative control
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager, ARCHIVE_CAP, ARCHIVE_SWEEP_MS } = require(path.join(ROOT, 'src/jobs.js'));
const M = require(path.join(ROOT, 'src/job-model.js'));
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
const H = 3600e3, D = 86400e3;
const T0 = Date.now(); // the ONE clock; everything below is relative to it
const dirs = [];
const mkDir = (name) => { const d = scratch(name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); dirs.push(d); return d; };
const cleanup = () => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v)));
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
const readStore = (d) => { landedU4(); return JSON.parse(fs.readFileSync(path.join(d, 'jobs.json'), 'utf-8')); };
const readArchive = (d) => { try { return JSON.parse(fs.readFileSync(path.join(d, 'jobs-archive.json'), 'utf-8')); } catch { return null; } };

/** a route registry standing in for express: handlers are called with fake req/res */
function fakeApp() {
  const routes = new Map();
  const reg = (m) => (p, h) => routes.set(m + ' ' + p, h);
  const app = { get: reg('GET'), post: reg('POST'), patch: reg('PATCH'), delete: reg('DELETE'), use() { } };
  const call = (m, p, { params = {}, query = {}, body = {} } = {}) => new Promise((resolve) => {
    const h = routes.get(m + ' ' + p);
    if (!h) return resolve({ status: 404, body: { error: 'no route ' + m + ' ' + p } });
    const res = { _status: 200, status(c) { this._status = c; return this; }, json(o) { resolve({ status: this._status, body: o }); }, _parts: [], on() { return this; }, setHeader() { }, write(s) { this._parts.push(s); return true; }, end(s = '') { this.json(JSON.parse(this._parts.join('') + s)); } };   // (a list goes out in pieces where one slice does not do it: row B-9a2a)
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

// ── §1 the measured shape at boot: nothing archives, the counts are the incident's ──
console.log('§1 boot over the neutral fixture (200 done < 24h, 36 failed 1–5 d, mixed acknowledgement)');
const fx = makeFixture(T0);
const dir1 = mkDir('jobs-triage');
fs.writeFileSync(path.join(dir1, 'jobs.json'), JSON.stringify(fx.jobs.map(strip)));
fs.writeFileSync(path.join(dir1, 'job-notifications.json'), JSON.stringify(fx.notifs));
// the running / awaiting rows must be ADOPTED at boot (a task with no live
// stamp is finalized as env-restart ⇒ interrupted): stamp them with a real
// process this suite owns
const sleeper = spawn('sleep', ['3600'], { stdio: 'ignore' });
process.on('exit', () => { try { sleeper.kill('SIGKILL'); } catch { } });
for (const id of [fx.ids.running, fx.ids.awaiting]) writeAliveStamp(fs, path, dir1, fx.jobs.find((j) => j.id === id), sleeper.pid);
const bc1 = [];
const { jm, call } = boot(dir1, { broadcasts: bc1 });
ok(gateOf(jm.ready) && !jm.readOnly, 'the engine takes the lock over the fixture store');
ok(jm.jobs.size === fx.jobs.length, `every fixture record is live at boot (${jm.jobs.size} = ${fx.jobs.length}; the boot sweep archived nothing at the real clock)`);
ok(jm.jobs.get(fx.ids.running).state === 'up' && jm.jobs.get(fx.ids.awaiting).state === 'awaiting-user', 'the running and awaiting-user rows were ADOPTED (live stamp), not finalized');
const failedIds = fx.failedRows.map((r) => r.id);
const ackBy = (id) => M.ackState(jm.jobs.get(id) || jm.archivedById(id)).by;
const byKind = (k) => fx.failedRows.filter((r) => r.kind === k).map((r) => r.id);
ok(verdictOf(byKind('notified').every((id) => ackBy(id) === 'notified')), 'failed rows whose journal carries an ok:true message delivery are acknowledged (notified)');
ok(verdictOf(byKind('stash').every((id) => ackBy(id) === null)), 'failed rows whose ONLY journal entry is a stash are UNACKNOWLEDGED');
ok(gateOf(byKind('agent-read').every((id) => ackBy(id) === 'agent-read')) && verdictOf(byKind('user-opened').every((id) => ackBy(id) === 'user-opened')), 'the agent-read / user-opened stamps acknowledge');
ok(gateOf(byKind('stranger').every((id) => ackBy(id) === null)) && verdictOf(byKind('self').every((id) => ackBy(id) === null)), "a stranger session's read and a jbt_ self-read left no stamp ⇒ unacknowledged");
const unackedAtBoot = failedIds.filter((id) => ackBy(id) === null);
const ackedAtBoot = failedIds.filter((id) => ackBy(id) !== null);
ok(unackedAtBoot.length === byKind('stash').length + byKind('stranger').length + byKind('self').length, `the unacknowledged set is exactly stash+stranger+self (${unackedAtBoot.length} of ${failedIds.length})`);
const list0 = await call('GET', '/api/jobs');
ok(list0.status === 200 && list0.body.jobs.length === fx.jobs.length && list0.body.archivedCount === 0 && gateOf(list0.body.held) && list0.body.held.total === Object.values(fx.notifs).flat().length, `GET /api/jobs carries the live list + archivedCount 0 + the held digest (${list0.body.held && list0.body.held.total} held)`);
const snapFailed = list0.body.jobs.find((j) => j.id === byKind('stash')[0]);
ok(gateOf(snapFailed) && gateOf(snapFailed.ack) && snapFailed.ack.acked === false && gateOf(snapFailed.run) && gateOf(/failed to render/.test(snapFailed.run.lastLine)) && gateOf(snapFailed.ownerSession) && verdictOf(snapFailed.ownerSession.conversationId), 'a snapshot carries ack + run.lastLine + ownerSession (the fold key)');
const attention = list0.body.jobs.filter((j) => M.attentionOf(j) === 'unacked-failure' || M.attentionOf(j) === 'awaiting').length;
ok(attention === unackedAtBoot.length + 1, `attention = unacknowledged failures + awaiting-user = ${attention} (the badge no longer says 36!)`);

// ── §2 /seen stamps user-opened; markAck first wins; the drain stamps notified ──
console.log('§2 acknowledgement stamps');
const target = byKind('stranger')[0];
const seen = await call('POST', '/api/jobs/:id/:act', { params: { id: target, act: 'seen' } });
ok(seen.status === 200 && seen.body.changed === true && seen.body.ack.by === 'user-opened', 'POST /api/jobs/:id/seen stamps user-opened on an unacknowledged failure');
ok(verdictOf(bc1.some((m) => m.type === 'jobs-updated' && m.id === target)), '…and broadcasts jobs-updated for the record');
const seenAt = jm.jobs.get(target).ack.at;
const seen2 = await call('POST', '/api/jobs/:id/:act', { params: { id: target, act: 'seen' } });
ok(seen2.body.changed === false && jm.jobs.get(target).ack.at === seenAt, 'a second /seen changes nothing — the FIRST acknowledgement wins');
ok(!jm.markAck(jm.jobs.get(fx.ids.running), 'user-opened') && !jm.markAck(jm.jobs.get(fx.ids.service), 'user-opened'), 'a running task and a service refuse the stamp (not terminal one-shots)');
const seenRun = await call('POST', '/api/jobs/:id/:act', { params: { id: fx.ids.running, act: 'seen' } });
ok(seenRun.status === 200 && seenRun.body.changed === false, '/seen on a running job is a harmless no-op');
// 主开发 r15192 (2): A REMOVAL REFUSED OVER A STOP THAT WAITS names the wait to the page, as docs/kb-api.md says (the engine's answer stands in here: its own is
// test-job-no-procfs-door's); a refusal with no wait names none
{
  const rmOf = async (ans) => { jm.rm = () => ans; try { return await call('POST', '/api/jobs/:id/:act', { params: { id: fx.ids.running, act: 'rm' }, body: { stop: true } }); } finally { delete jm.rm; } };
  const w1 = await rmOf({ error: 'made-up: the stop waits', code: 'not_judged', waits: 'signal' }), w2 = await rmOf({ error: 'made-up: another refusal', code: 'not_judged' });
  ok(w1.status === 400 && w1.body.code === 'not_judged' && w1.body.waits === 'signal' && /the stop waits/.test(w1.body.error) && w2.status === 400 && !('waits' in w2.body), 'r15192 (2): POST /api/jobs/:id/rm refused over a stop that waits answers `waits` beside its code; another refusal carries none', JSON.stringify({ w1: w1.body, w2: w2.body }));
}
const stashCid = jm.jobs.get(byKind('stash')[0]).owner.conversation.id;
const drained = jm.drainNotifs(stashCid);
ok(drained.length >= 1 && verdictOf(byKind('stash').filter((id) => jm.jobs.get(id).owner.conversation.id === stashCid).every((id) => ackBy(id) === 'notified')), 'draining the stash into a resume stamps notified on the jobs it named');
{ // an entry OLDER than the job's terminal instant (an earlier run) acks nothing
  const j = jm.jobs.get(byKind('self')[0]);
  jm.pendingNotifs.set(j.owner.conversation.id, [{ jobId: j.id, jobName: j.name, text: 'old', ts: M.terminalAt(j) - 1 }]);
  jm.drainNotifs(j.owner.conversation.id);
  ok(ackBy(j.id) === null, 'a drained entry dated before the terminal instant acknowledges nothing');
}
{ // agent-read: the PURE predicate the route asks + the wiring pin
  const j = jm.jobs.get(byKind('self')[0]);
  const owner = { conversationId: j.owner.conversation.id, sessionId: 'sess-NEW', sessionCreatedAt: 9, groups: new Set(['T-1']) };
  const stranger = { conversationId: 'e2e00000-0000-4000-8000-00000000ffff', sessionId: 'sZ', sessionCreatedAt: 3, groups: new Set(['T-1']) };
  ok(gateOf(M.agentReadAcks(j, owner)) && !M.agentReadAcks(j, stranger) && !M.agentReadAcks(j, owner, { selfJob: true }), 'agentReadAcks: owner lineage yes, stranger no, jbt_ self no');
  const src = fs.readFileSync(path.join(ROOT, 'src/agent-routes.js'), 'utf-8');
  ok(verdictOf(/jobModel\.agentReadAcks\(job, a\.caller, \{ selfJob: !!a\.selfJob \}\)\) a\.jm\.markAck\(job, 'agent-read'\)/.test(src)), "WIRING PIN: GET /api/agent/jobs/:ref stamps 'agent-read' through agentReadAcks (never a second predicate)");
}

{ // a codex-owned failure notified on the ladder's 'rpc-queue' lane is acknowledged in the SERVED snapshot (verifier 2026-09-16: ACK_LANES lacked the codex lane ⇒ every codex-owned failure stayed red for ever and never archived)
  const j = strip(jm.jobs.get(byKind('stash')[0])); delete j.ack; // §2's drain stamped this row; the leg is about the JOURNAL rule
  j.id = 'jb-codexowned'; j.name = 'codex render'; j.notifyLog = [{ ts: M.terminalAt(j) + 500, lane: 'rpc-queue', ok: true, to: 'peer' }];
  jm.jobs.set(j.id, j);
  const l = await call('GET', '/api/jobs');
  const snap = l.body.jobs.find((x) => x.id === j.id);
  ok(gateOf(snap) && gateOf(snap.ack) && snap.ack.acked === true && snap.ack.by === 'notified' && M.attentionOf(snap) === 'acked-failure', "a failure delivered LIVE on the codex lane (rpc-queue, ok:true) is served acknowledged — never a red badge");
  jm.jobs.delete(j.id);
}

// ── §3 the sweep with an injected clock ──
console.log('§3 archival: who archives, who stays, one broadcast per sweep');
policy.doneAfterHours = 24; policy.failedAfterDays = 7;
bc1.length = 0;
const r25 = await sweepNow(jm, { now: T0 + 25 * H });
const doneIds = fx.jobs.filter((j) => j.kind === 'task' && j.state === 'done' && !j.cronParent).map((j) => j.id);
ok(r25.archived.length === doneIds.length && verdictOf(doneIds.every((id) => r25.archived.includes(id))), `+25 h: exactly the ${doneIds.length} done one-shots archive`);
ok(verdictOf(failedIds.every((id) => jm.jobs.has(id))), 'no failed row archives at +25 h (the failed clock is 7 d after the ACK)');
ok(verdictOf([fx.ids.running, fx.ids.awaiting, fx.ids.service, fx.ids.cron, fx.ids.cronChild].every((id) => jm.jobs.has(id))), 'running / awaiting-user / service / cron parent / active cron child all stay');
ok(bc1.filter((m) => m.type === 'jobs-updated' && Array.isArray(m.archived)).length === 1, 'the sweep broadcasts jobs-updated ONCE, not per record');
const store25 = readStore(dir1), arch25 = readArchive(dir1);
ok(!store25.some((j) => doneIds.includes(j.id)) && verdictOf(doneIds.every((id) => arch25.some((r) => r.id === id))), 'EXIT: the done rows are gone from jobs.json and present in jobs-archive.json');
ok(verdictOf(arch25.every((r) => r.archivedAt === T0 + 25 * H && r.archivedWhy === 'done' && r.runs && r.notifyLog)), 'an archived record keeps runs/notifyLog and gains archivedAt + archivedWhy');
ok((await sweepNow(jm, { now: T0 + 25 * H + 1 })).archived.length === 0, 'a second sweep at the same clock moves nothing (idempotent)');
// acked failures: 7 d after the ACK; unacked: never
const r8d = await sweepNow(jm, { now: T0 + 8 * D + H });
ok(verdictOf(ackedAtBoot.concat([target]).every((id) => r8d.archived.includes(id))), '+8 d: every ACKNOWLEDGED failure (notified / agent-read / user-opened, incl. the /seen one) archives with why=failed-acknowledged');
ok(verdictOf(r8d.archived.every((id) => jm.archivedById(id).archivedWhy === 'failed-acknowledged')), '…each carrying why=failed-acknowledged');
const stillUnacked = failedIds.filter((id) => jm.jobs.has(id));
ok(gateOf(stillUnacked.length) && verdictOf(stillUnacked.every((id) => ackBy(id) === null)), `the ${stillUnacked.length} unacknowledged failures stay`);
ok((await sweepNow(jm, { now: T0 + 400 * D })).archived.filter((id) => stillUnacked.includes(id)).length === 0 && verdictOf(stillUnacked.every((id) => jm.jobs.has(id))), 'an UNACKNOWLEDGED failure never archives — not at +400 d either');
// the cron child follows its schedule
ok(verdictOf(jm.jobs.has(fx.ids.cronChild)), 'the cron child stayed while its parent schedules fires (it IS the run ring)');
jm.jobs.get(fx.ids.cron).desiredUp = false;
ok(verdictOf((await sweepNow(jm, { now: T0 + 400 * D })).archived.includes(fx.ids.cronChild)), '…and archives once the schedule is stopped');
// 0 = never
policy.doneAfterHours = 0;
{
  const j = { ...strip(fx.jobs[0]), id: 'jb-zero0', name: 'export-zero' };
  jm.jobs.set(j.id, j);
  ok((await sweepNow(jm, { now: T0 + 400 * D })).archived.length === 0 && verdictOf(jm.jobs.has(j.id)), 'jobs.archiveDoneAfterHours = 0 archives no done record');
  policy.doneAfterHours = 24;
  ok(verdictOf((await sweepNow(jm, { now: T0 + 400 * D })).archived.includes(j.id)), '…and the default policy archives it');
}
// 主开发 r13029: A VALUE THAT IS NOTHING TAKES THE DEFAULT — the archive policy's reader (src/jobs.js _archivePolicy, read alone): null,
// undefined, an empty and a blank text (a cleared settings field) read as the defaults (24 h, 7 d); an explicit nought, the number or its
// text, stays off (a person's choice); a number reads as itself, garbage as the default. RED: the reader before it (each nothing read as
// nought: archiving off, with no word)
{
  const readerOf = (JMC) => (v) => JMC.prototype._archivePolicy.call({ d: { archivePolicy: () => ({ doneAfterHours: v, failedAfterDays: v }) } });
  const CASES = [[null, 24, 7], [undefined, 24, 7], ['', 24, 7], ['  ', 24, 7], [0, 0, 0], ['0', 0, 0], [12, 12, 12], ['12', 12, 12], ['x', 24, 7]];
  const missOf = (read) => CASES.filter(([v, h, d]) => { const p = read(v); return p.doneAfterHours !== h || p.failedAfterDays !== d; }).map(([v]) => (v === undefined ? 'undefined' : JSON.stringify(v)));
  const real = missOf(readerOf(JobManager));
  ok(verdictOf(real.length === 0), `r13029 A VALUE THAT IS NOTHING TAKES THE DEFAULT: the archive policy's reader reads null, undefined, an empty and a blank text as the defaults (24 h, 7 d); an explicit nought, the number or its text, stays off; a number reads as itself, garbage as the default (${CASES.length} cases)${real.length ? ' — missed: ' + real.join(', ') : ''}`);
  const MJN = mutantCopies('jobs-archive-nothing', ROOT);
  const NEW_NUM = "    const num = (v, dflt) => (v == null || (typeof v === 'string' && !v.trim()) ? dflt : v === 0 || v === '0' ? 0 : Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : dflt);";
  const OLD_NUM = "    const num = (v, dflt) => (v === 0 || v === '0' ? 0 : Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : dflt);   /* RED: the reader before r13029 */";
  const BEFORE = MJN.load('src/jobs.js', editAnchor(fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8'), NEW_NUM, OLD_NUM, 'src/jobs.js'), 'archive-nothing-red').JobManager;
  const red = missOf(readerOf(BEFORE));
  ok(verdictOf(red.includes('null') && red.includes('""')), `RED (the reader before it, in a copy): a null and an empty text read as nought — archiving off with no word — the law above bites (missed: ${red.join(', ')})`);
  for (const r of copiesCensus(MJN.files, MJN.dir, ROOT, { minCopies: 1, label: 'r13029 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  // …through the engine: a cleared field (an empty text) archives a done record by the default
  policy.doneAfterHours = '';
  const j = { ...strip(fx.jobs[0]), id: 'jb-empty0', name: 'export-empty' };
  jm.jobs.set(j.id, j);
  ok(verdictOf((await sweepNow(jm, { now: T0 + 400 * D })).archived.includes(j.id)), 'r13029 …through the engine: a cleared field (an empty text) archives a done record by the default (24 h)');
  policy.doneAfterHours = 24;
}
// live pid / open interaction never archive (the pure verdict, pinned through the engine)
ok(gateOf(jm.jobs.has(fx.ids.awaiting)) && (await sweepNow(jm, { now: T0 + 400 * D })).archived.length === 0, 'an awaiting-user job with an open panel is never archived');

// ── §4 read-through: a held id never 404s; the same shape ──
console.log('§4 read-through + routes');
const oldId = doneIds[0];
const g = await call('GET', '/api/jobs/:id', { params: { id: oldId }, query: { tail: 5 } });
ok(g.status === 200 && g.body.job.archived === true && g.body.job.id === oldId && g.body.job.archivedWhy === 'done' && 'run' in g.body.job && 'ack' in g.body.job, 'GET /api/jobs/:id of an ARCHIVED id answers 200 with archived:true and the live snapshot shape');
const live = list0.body.jobs.find((j) => j.id === oldId);
const shapeKeys = (o) => Object.keys(JSON.parse(JSON.stringify(o))).filter(   /* as they go out: a list told in pieces (row B-9a2a) has been through JSON, the one job here has not */
  (k) => !['archived', 'archivedAt', 'archivedWhy', 'envKeys', 'envFrom', 'ownerSession', 'access', 'runs', 'interaction', 'logTail'].includes(k)).sort().join(',');
ok(shapeKeys(g.body.job) === shapeKeys(live), 'the archived snapshot carries every key the live snapshot carries (plus the archive marks)');
const la = await call('GET', '/api/jobs', { query: { archived: '1' } });
ok(la.status === 200 && la.body.archived === true && la.body.jobs.length === jm.archivedCount() && verdictOf(la.body.jobs.every((j) => j.archived === true && j.archivedAt)), 'GET /api/jobs?archived=1 lists the archive (same shape + archivedAt)');
const l2 = await call('GET', '/api/jobs');
ok(l2.body.archivedCount === jm.archivedCount() && !l2.body.jobs.some((j) => j.id === oldId), 'the live list carries archivedCount and no archived row');
const bad = await call('POST', '/api/jobs/:id/:act', { params: { id: oldId, act: 'start' } });
ok(bad.status === 400 && verdictOf(/archived/.test(bad.body.error)), 'an action other than rm on an archived id is refused BY NAME (400, never a 404)');
const seenArc = await call('POST', '/api/jobs/:id/:act', { params: { id: oldId, act: 'seen' } });
ok(seenArc.status === 200 && seenArc.body.archived === true && seenArc.body.changed === false, '/seen on an archived id is a no-op that says so');
fs.mkdirSync(path.join(dir1, 'job-logs', oldId), { recursive: true }); fs.writeFileSync(path.join(dir1, 'job-logs', oldId, 'x'), '1');
const rm = await call('POST', '/api/jobs/:id/:act', { params: { id: oldId, act: 'rm' } });
ok(rm.status === 200 && !jm.archivedById(oldId) && !readArchive(dir1).some((r) => r.id === oldId) && !fs.existsSync(path.join(dir1, 'job-logs', oldId)), '✕ on an archived row deletes it for good (record + log dir) and persists');
ok(verdictOf(bc1.some((m) => m.type === 'jobs-updated' && m.id === oldId && m.removed === true && m.archived === true)), '…and broadcasts the removal');
ok((await call('GET', '/api/jobs/:id', { params: { id: oldId } })).status === 404, 'a deleted archived id is a real 404');

// ── §5 a restart re-reads the archive ──
console.log('§5 restart');
jm.shutdown();
fs.rmSync(path.join(dir1, 'jobs.lock'), { force: true });
const B = new JobManager({ dataDir: dir1, broadcast: () => { }, notifyUser: () => { }, log: () => { }, archivePolicy: () => policy });
B.init();
ok(B.archivedCount() === readArchive(dir1).length && gateOf(B.archivedById(doneIds[1])) && B.archivedById(doneIds[1]).archivedWhy === 'done', 'a fresh engine over the same dir reads the archive back');
ok(!B.jobs.has(doneIds[1]) && verdictOf(stillUnacked.every((id) => B.jobs.has(id) && M.ackState(B.jobs.get(id)).acked === false)), 'the live store still holds only the unarchived records; the unacked failures survive the restart unacknowledged');
ok(B.jobs.get(target) === undefined && gateOf(B.archivedById(target)) && gateOf(B.archivedById(target).ack) && B.archivedById(target).ack.by === 'user-opened', 'the /seen stamp travelled into the archive with its record');
B.shutdown();

// ── §6 the cap keeps the NEWEST 2000; dropped records lose their log dirs ──
console.log('§6 the archive cap');
{
  const dir2 = mkDir('jobs-triage-cap');
  const N = ARCHIVE_CAP + 100;
  const rows = [];
  for (let i = 0; i < N; i++) {
    const endedAt = T0 - 30 * H - i * 60e3; // i=0 newest … i=N-1 oldest, all past the 24 h clock
    rows.push({ id: `jb-cap${i.toString(16).padStart(4, '0')}`, kind: 'task', name: `cap-${i}`, state: 'done', desiredUp: true, owner: {}, access: { view: 'all', control: 'session' }, interaction: { pending: null, answers: [] }, runs: [{ startedAt: endedAt - 1e3, endedAt, exit: 0, cause: 'ok', trigger: 'manual', lastLine: 'ok' }], createdAt: endedAt - 2e3 });
  }
  // row B-1ec1 slice A (r14283): the archive runs at the FIRST PASS, and the same pass's owed-last-line look asks the last line of a
  // record that has none — one changed while its archive is in flight stays the store's and moves at the next sweep (the designed
  // road, B-0248 step 3). These records carry their last line, as §3's fixture does: the cap is judged on the whole store at once
  fs.writeFileSync(path.join(dir2, 'jobs.json'), JSON.stringify(rows));
  for (const r of rows.slice(-5)) { fs.mkdirSync(path.join(dir2, 'job-logs', r.id), { recursive: true }); fs.writeFileSync(path.join(dir2, 'job-logs', r.id, 'current.log'), 'x'); }
  fs.mkdirSync(path.join(dir2, 'job-logs', rows[0].id), { recursive: true }); fs.writeFileSync(path.join(dir2, 'job-logs', rows[0].id, 'current.log'), 'keep');
  const C = new JobManager({ dataDir: dir2, broadcast: () => { }, notifyUser: () => { }, log: () => { }, archivePolicy: () => policy, recLineMax: 8192, recReadBoundMs: 60e3 });   // row B-1ec1 slice A (主开发 r14284 A): the line and its bound sized for this scene's records in ONE pass (a pass asks one chunk of half the line; the chunk's own law: §6c)
  C.init(); // every row is ≥ 30 h old at the real clock
  // row B-1ec1 slice A (主开发 r14283): the boot archives nothing by itself — no record is read on the boot for housekeeping; THE FIRST PASS
  // archives, on its awaited read (here the pass itself, as its 5 s tick runs it)
  flushU4(); flushU4();
  ok(C.jobs.size === N && readArchive(dir2) === null, `r14283: the boot archives nothing by itself (${C.jobs.size} of ${N} live, no archive file)`);
  await C._sweep();
  flushU4(); flushU4();   // B-0248 step 3: the first pass's archive lands (the store writer), then jobs.json's save
  const arch = readArchive(dir2);
  ok(arch.length === ARCHIVE_CAP && C.jobs.size === 0, `${N} archived at once ⇒ the file holds exactly ARCHIVE_CAP=${ARCHIVE_CAP}`);
  const kept = new Set(arch.map((r) => r.id));
  ok(gateOf(rows.slice(0, ARCHIVE_CAP).every((r) => kept.has(r.id))) && verdictOf(rows.slice(ARCHIVE_CAP).every((r) => !kept.has(r.id))), 'the cap keeps the NEWEST records (by terminal instant) and drops the oldest');
  await C.logsSettled();   // lane job-logs-sweep: the cap's removal runs in the remover's worker (never on the main thread) — waited for here
  ok(gateOf(rows.slice(-5).every((r) => !fs.existsSync(path.join(dir2, 'job-logs', r.id)))) && verdictOf(fs.existsSync(path.join(dir2, 'job-logs', rows[0].id))), 'a cap-dropped record loses its log dir; a kept one keeps it');
  ok(arch[0].id === rows[0].id && arch[arch.length - 1].id === rows[ARCHIVE_CAP - 1].id, 'the archive is ordered newest first');
  C.shutdown();
}

// ── §6b the archive copy is DURABLE before a record leaves the store ──
// (verifier 2026-09-16: the sweep deleted every released record from
// this.jobs, THEN wrote the archive behind a catch that only logged, THEN
// flushed jobs.json — one swallowed ENOSPC/EACCES/EROFS deleted 200 records
// while the log said "archived 200". Here the atomic tmp path is obstructed
// by a DIRECTORY ⇒ EISDIR, the same throw class.)
console.log('§6b an archive write that fails releases nothing');
{
  const dir3 = mkDir('jobs-triage-archfail');
  const N = 200;
  const rows = [];
  for (let i = 0; i < N; i++) {
    const endedAt = T0 - 30 * H - i * 60e3; // every row past the 24 h clock
    rows.push({ id: `jb-af${i.toString(16).padStart(4, '0')}`, kind: 'task', name: `af-${i}`, state: 'done', desiredUp: true, owner: {}, access: { view: 'all', control: 'session' }, interaction: { pending: null, answers: [] }, runs: [{ startedAt: endedAt - 1e3, endedAt, exit: 0, cause: 'ok', trigger: 'manual' }], createdAt: endedAt - 2e3 });
  }
  fs.writeFileSync(path.join(dir3, 'jobs.json'), JSON.stringify(rows));
  const tmp = path.join(dir3, 'jobs-archive.json.tmp-' + process.pid);
  fs.mkdirSync(tmp); fs.mkdirSync(tmp + '-w'); // B-0248 step 3: both temp names (this thread's, the store writer thread's) are directories ⇒ the write fails EISDIR
  const logs = [], bcs = [];
  const E = new JobManager({ dataDir: dir3, broadcast: (t, p) => bcs.push({ t, p }), notifyUser: () => { }, log: (...a) => logs.push(a.join(' ')), archivePolicy: () => policy, recLineMax: 8192, recReadBoundMs: 60e3 });   // row B-1ec1 slice A (主开发 r14284 A): the line and its bound sized for this scene's records in ONE pass (a pass asks one chunk of half the line; the chunk's own law: §6c)
  E.init();
  // row B-1ec1 slice C (its gate's red): the archive's first answer has its own frame («archived: []», the pages told at every first
  // answer — r14721 point 4) — awaited FIRST, so the judgment below reads only the frames of the sweep itself: none archived at all
  await firstRead(E); const bcs0 = bcs.length;
  await sweepNow(E);   // row B-1ec1 slice A (主开发 r14283): the boot archives nothing by itself: the first pass's archive, as the pass makes it, hands the archive at the real clock — the storage refuses it: it must fail LOUDLY, releasing nothing (the writer tries it, refused — B-0248 step 3: the records leave only at a LANDING)
  const onDisk3 = () => JSON.parse(fs.readFileSync(path.join(dir3, 'jobs.json'), 'utf-8'));
  ok(E.jobs.size === N && onDisk3().length === N, `every record is still LIVE in memory and on disk (${E.jobs.size} / ${onDisk3().length} of ${N})`);
  ok(readArchive(dir3) === null, 'no archive file was written');
  ok(gateOf(logs.some((l) => /archive write FAILED/.test(l) && /EISDIR/.test(l))) && !logs.some((l) => /archived \d+ one-shot/.test(l)), 'the log says the write FAILED with the verbatim error and never claims "archived N"');
  ok(!bcs.slice(bcs0).some((b) => b.t === 'jobs-updated' && b.p && b.p.archived), 'no jobs-updated {archived} broadcast for a sweep that moved nothing');
  // CONTROL (the cheap wrong direction — a sweep that never moves anything):
  // with the obstruction gone the writer's write AGAIN lands and moves all N
  fs.rmdirSync(tmp); fs.rmdirSync(tmp + '-w');
  flushU4(); flushU4();
  ok(E.jobs.size === 0 && readStore(dir3).length === 0 && readArchive(dir3).length === N, `…and once the archive is writable, the store writer's write again lands and moves all ${N} (a retry, not a loss)`);
  E.shutdown();
  // a store flush that failed AFTER a successful archive write brings the record back at the next boot: the re-archive REPLACES its older copy, never duplicates it
  fs.writeFileSync(path.join(dir3, 'jobs.json'), JSON.stringify([rows[0]]));
  fs.rmSync(path.join(dir3, 'jobs.lock'), { force: true });
  const E2 = new JobManager({ dataDir: dir3, broadcast: () => { }, notifyUser: () => { }, log: () => { }, archivePolicy: () => policy });
  E2.init();
  await sweepNow(E2);   // row B-1ec1 slice A (主开发 r14283): the boot archives nothing by itself: the first pass's archive re-archives rows[0] at the real clock; it lands (the store writer), then jobs.json's save
  const arch = readArchive(dir3);
  ok(E2.jobs.size === 0 && arch.length === N && arch.filter((a) => a.id === rows[0].id).length === 1, `a record re-archived after a failed store flush replaces its archive copy (${arch.length} = ${N}, one copy of ${rows[0].id})`);
  E2.shutdown();
}

// ── §6c row B-1ec1 slice A (主开发 r14284 A, C, D): THE HOUSEKEEPING CHUNK ──
// A pass asks ONE chunk of the archive's (and the collapse's) records, at most HALF the line (a press always finds its place), from a
// start that MOVES ON (the back is reached while the front keeps answering a failure); the sweep judges only a KEPT record or one THIS
// pass asked and got answered (an earlier «missing» is not read: not read is never absent); ONE journal line when a pre-read ended early;
// the collapse stays owed while a record is not answered. Each law with its red (a copy)
console.log('§6c the housekeeping chunk (row B-1ec1 slice A, 主开发 r14284 A, C, D)');
{
  const ACC6 = { view: 'all', control: 'session' }, KIDS = ['jb-c6k1', 'jb-c6k2', 'jb-c6k3'];
  const chunkScene = async (JM, tag) => {
    const d = mkDir('jobs-triage-chunk-' + tag), N = 70, rows = [];
    for (let i = 0; i < N; i++) { const endedAt = T0 - 30 * H - i * 60e3; rows.push({ id: `jb-c6${i.toString(16).padStart(4, '0')}`, kind: 'task', name: `c6-${i}`, state: 'done', desiredUp: true, owner: {}, access: ACC6, interaction: { pending: null, answers: [] }, runs: [{ startedAt: endedAt - 1e3, endedAt, exit: 0, cause: 'ok', trigger: 'manual' }], createdAt: endedAt - 1e3 }); }
    // three children of one schedule, ended within hours (never the archive's): the newest stays, the two old ones collapse
    const kid = (n, ago) => ({ id: `jb-c6k${n}`, kind: 'task', name: `c6 kid ${n}`, state: 'done', desiredUp: true, cronParent: 'jb-c6cron', owner: {}, access: ACC6, interaction: { pending: null, answers: [] }, runs: [{ startedAt: T0 - ago - 1e3, endedAt: T0 - ago, exit: 0, cause: 'ok', trigger: 'cron' }], createdAt: T0 - ago - 1e3 });
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify([...rows, kid(1, 3 * H), kid(2, 2 * H), kid(3, H)]));
    const front = new Set(rows.slice(0, 32).map((r) => r.id));   // the front's records answer a FAILURE (EIO): judged (kept, unknown), asked again whenever a pass reaches them
    let slowOnce = true, letGo = null;   // the oldest child's first read answers when the scene says so, once its pass has met the bound and is judged: its collapse is owed to the next pass
    // the others have no file, nor has the archive: answered so without the disk (r18308), or the 300 ms this scene gives a read would be the machine's to keep
    const none = () => Promise.reject(Object.assign(new Error('ENOENT: no such file'), { code: 'ENOENT' }));
    const recFs = { readFile: (f) => {
      const id = path.basename(path.dirname(path.dirname(f)));
      if (front.has(id)) return Promise.reject(Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }));
      if (id === 'jb-c6k1' && slowOnce) { slowOnce = false; return new Promise((r) => { letGo = r; }).then(none); }
      return none();
    } };
    const logs = [], K = new JM({ dataDir: d, archiveFs: { readFile: none }, broadcast: () => { }, notifyUser: () => { }, log: (...a) => logs.push(a.join(' ')), archivePolicy: () => ({ doneAfterHours: 24, failedAfterDays: 7 }), recFs, recReadBoundMs: 300 });
    K.init();
    const out = { qAt: [], archived: [], backLive: [] };
    { const r = K.jobs.get(rows[N - 1].id).runs[0]; (r._rec || (r._rec = {}))['pid.json'] = { state: 'missing', askedAt: T0 - D }; }   // C: an EARLIER answer of a record at the back
    try {
      // THE COLLAPSE (D): its first pass, then the next one after the slow read returned
      const HOLD = setInterval(() => { }, 1000);   // that pass waits on its bound alone, a timer the engine does not hold the process by
      const c1 = await (K._collapseReady() || null); clearInterval(HOLD); out.c1 = { asked: c1 && c1.asked, owed: K._collapseOld(), left: KIDS.filter((id) => K.jobs.has(id)) };
      if (letGo) letGo(); for (let i = 0; i < 1000 && K._recOut; i++) await new Promise((r) => setImmediate(r));   // that read has returned, to nobody: no record read is out
      const c2 = await (K._collapseReady() || null); out.c2 = { asked: c2 && c2.asked, owed: K._collapseOld(), left: KIDS.filter((id) => K.jobs.has(id)) };
      // THE ARCHIVE (A, C): three passes as the pass makes them — its pre-read (one chunk), then its sweep
      for (let p = 0; p < 3; p++) {
        await firstRead(K); const pre = K.archiveReady(); out.qAt.push(((K._recQ && K._recQ.length) || 0) + (K._recOut || 0));
        if (pre) await pre;
        let got = null; const h = K.archiveSweep({ answer: (x) => { got = x; } }); flushU4(); flushU4();
        out.archived.push(((got || h).archived || []).length); out.backLive.push(K.jobs.has(rows[N - 1].id));
      }
      out.frontLive = [...front].every((id) => K.jobs.has(id)); out.restGone = rows.slice(32).every((r) => !K.jobs.has(r.id));
      out.early = logs.filter((l) => /pre-read ended early/.test(l));
    } finally { if (K._logsNoteP) await K._logsNoteP; K.shutdown(); }
    return out;
  };
  const real = await chunkScene(JobManager, 'real');
  ok(gateOf(real.qAt.length === 3) && verdictOf(real.qAt.every((n) => n >= 1 && n <= 32)), 'r14284 A: a pass asks ONE chunk of at most HALF the line (32 of 64) — a person\'s press always finds its place beside the housekeeping', real.qAt);
  ok(verdictOf(real.frontLive && real.restGone && real.archived.reduce((a, b) => a + b, 0) === 38), 'r14284 A: the start MOVES ON — while the front 32 keep answering a failure (kept, unknown), the next passes reach the back and archive all 38 others', real);
  ok(verdictOf(real.backLive[0] === true && real.backLive[1] === true && real.backLive[2] === false), 'r14284 C: a record whose EARLIER answer was «missing» is NOT archived by a pass that did not ask it (not read is never absent) — archived at the pass that asked it', real.backLive);
  ok(verdictOf(real.c1.owed === true && real.c1.left.length === 3 && real.c2.owed === false && real.c2.left.join() === 'jb-c6k3'), 'r14284 D: the collapse STAYS OWED while an old child\'s record is not answered (its pass judged none of the two: the chunk met its bound) — the next pass collapses both, the newest stays, nothing owed', { c1: real.c1, c2: real.c2 });
  ok(verdictOf(real.early.length === 1 && /the collapse pre-read ended early: 2 record\(s\) asked, 2 left for the next pass/.test(real.early[0])), 'r14284 A: ONE journal line when a pre-read ended early — the count asked and the count left, no job named; not again after one that ended whole', real.early);
  const MC6 = mutantCopies('jobs-chunk-b1ec1', ROOT), jsrc6 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
  const copy6 = (from, to, name) => MC6.load('src/jobs.js', editAnchor(jsrc6, from, to, 'src/jobs.js'), name).JobManager;
  // row B-1ec1 slice C: its two lift caps hold the same «half» line deeper in — the anchor takes the chunk's start map after it (found once)
  const rHalf = await chunkScene(copy6("    const half = Math.max(1, Math.floor((this.d.recLineMax || REC_LINE_MAX) / 2));\n    const at = this._recChunkAt || (this._recChunkAt = new Map()), after = at.get(road);\n", "    const half = this.d.recLineMax || REC_LINE_MAX;   /* RED: the whole line */\n    const at = this._recChunkAt || (this._recChunkAt = new Map()), after = at.get(road);\n", 'chunk-whole-line'), 'red-half');
  ok(verdictOf(rHalf.qAt[0] > 32), 'RED (a chunk of the whole line, a copy): its first pass holds every place of the line — the law above bites', rHalf.qAt);
  const rMove = await chunkScene(copy6("    at.set(road, chunk[chunk.length - 1][0].id);\n", "    /* RED: the start never moves */\n", 'chunk-fixed-start'), 'red-move');
  ok(verdictOf(!rMove.restGone), 'RED (a start that never moves, a copy): every pass asks the front again — the back is never archived', { archived: rMove.archived });
  const rOld = await chunkScene(copy6("{ const k = run._rec && run._rec[name]; return k && (recHeld(k) || (this._recFresh && this._recFresh.has(run))) ? k : { state: 'unreadable', code: 'not read yet', waiting: true }; }", "return (run._rec && run._rec[name]) || { state: 'unreadable', code: 'not read yet', waiting: true };   /* RED: the earlier answer as it is */", 'chunk-earlier-answer'), 'red-old');
  ok(verdictOf(rOld.backLive[0] === false), 'RED (the earlier answer judged as it is, a copy): the first pass archives a record it never asked, on a «missing» a day old', rOld.backLive);
  const rOnce = await chunkScene(copy6("    return owed;   // 主开发 r14284 D: owed while a record is not answered\n", "    return false;   /* RED: once a life */\n", 'collapse-once'), 'red-once');
  ok(verdictOf(rOnce.c1.owed === false), 'RED (the collapse once a life, a copy): a child whose record did not answer in its pass is never collapsed in this life', rOnce.c1);
  for (const r of copiesCensus(MC6.files, MC6.dir, ROOT, { minCopies: 4, label: 'r14284 §6c ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
}

// ── §7 the sweep cadence rides the existing tick ──
console.log('§7 cadence + pins');
{
  const src = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
  ok(gateOf(/now\(\) - this\._lastArchiveSweep >= ARCHIVE_SWEEP_MS/.test(src)) && !/setInterval\([^)]*archiveSweep/.test(src), 'the archive cadence is a clause of _sweep (5 s tick), never a second timer');
  ok(ARCHIVE_SWEEP_MS === 5 * 60 * 1000, 'ARCHIVE_SWEEP_MS = 5 min');
  ok(verdictOf(!/archiveSweep\(\{ why: 'boot' \}\)/.test(src) && /this\._lastArchiveSweep = 0;/.test(src)), 'row B-1ec1 slice A (主开发 r14283): the boot asks NO archive sweep (it would judge on records not read yet) — the first pass\'s archive is due at once, on its awaited read');
  const ar = fs.readFileSync(path.join(ROOT, 'src/agent-routes.js'), 'utf-8');
  ok(gateOf(/req\.query\.archived/.test(ar)) && verdictOf(/findVisibleIn\(a\.jm\.archivedList\(\), a\.caller, ref\)/.test(ar)), 'agent routes: ?archived=1 list + read-through of an archived ref (view-filtered by the SAME predicate)');
  const cli = fs.readFileSync(path.join(ROOT, 'data/bin/vibespace-job'), 'utf-8');
  ok(gateOf(/flags\.archived \? '\?archived=1'/.test(cli)) && verdictOf(/--archived/.test(cli)), 'the CLI sends ?archived=1 for list --archived');
  const schema = fs.readFileSync(path.join(ROOT, 'src/lib/settings-schema.js'), 'utf-8');
  ok(gateOf(/'jobs\.archiveDoneAfterHours': \{[\s\S]*?default: 24/.test(schema)) && gateOf(/'jobs\.archiveFailedAfterDays': \{[\s\S]*?default: 7/.test(schema)) && verdictOf(/t\('Background Work'\),\n  t\('Spending'\)/.test(schema)), 'the two archive settings exist with the owner defaults and their category is in SETTINGS_CATEGORIES');
}

// ── §8 the CLI's list --archived + poll of an archived id, against a fake API ──
console.log('§8 vibespace-job list --archived / poll <archived id>');
{
  const D2 = new JobManager({ dataDir: dir1, broadcast: () => { }, notifyUser: () => { }, log: () => { }, archivePolicy: () => policy });
  fs.rmSync(path.join(dir1, 'jobs.lock'), { force: true });
  D2.init();
  const rec = D2.archivedList()[0];
  const STOP_SAID = 'made up: 1 of its processes may still run', runWith = (id, endedAt) => { const j = D2.snapshotArchived(rec); return { ...j, id, run: { ...(j.run || {}), endedAt, endWords: STOP_SAID }, mine: true, mySubscription: null }; };
  const SERVED = { 'jb-dc30runs': runWith('jb-dc30runs', null), 'jb-dc30over': runWith('jb-dc30over', T0) };   // B-dc30: the same words over a run that still runs, and over one that ended
  const [port] = await freePorts(1);
  const srv = http.createServer(async (req, res) => {   // r11096 MUST B: async — the archived tail is read off the loop first, as the routes do
    const u = new URL(req.url, 'http://x');
    res.setHeader('Content-Type', 'application/json');
    if (u.pathname === '/api/agent/jobs' && u.searchParams.get('archived')) return res.end(JSON.stringify({ success: true, archived: true, jobs: D2.archivedList().slice(0, 3).map((r) => ({ ...D2.snapshotArchived(r), mine: true, mySubscription: null })) }));
    if (u.pathname === `/api/agent/jobs/${rec.id}`) return res.end(JSON.stringify({ success: true, job: { ...D2.snapshotArchived(rec, { tail: 5, logRead: await D2.logTailOf(rec, { tail: 5 }) }), mine: true, mySubscription: null } }));
    const served = SERVED[u.pathname.slice('/api/agent/jobs/'.length)];
    if (served) return res.end(JSON.stringify({ success: true, job: served }));
    res.statusCode = 404; res.end(JSON.stringify({ error: 'no' }));
  });
  await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  const env = { ...process.env, VIBESPACE_API: `http://127.0.0.1:${port}`, VIBESPACE_SESSION_TOKEN: 'vsst_fixture' };
  const cliPath = path.join(ROOT, 'data/bin/vibespace-job');
  // ASYNC on purpose: the fake API lives in THIS process — a spawnSync would
  // block the loop the child needs an answer from (a self-deadlock, measured)
  const run = (args) => new Promise((resolve) => execFile(process.execPath, [cliPath, ...args], { env, encoding: 'utf-8', timeout: 15000 }, (err, stdout, stderr) => resolve({ status: err ? (err.code ?? 1) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })));
  const out1 = await run(['list', '--archived']);
  ok(out1.status === 0 && gateOf(out1.stdout.includes(rec.id)) && verdictOf(/\(archived/.test(out1.stdout)), 'vibespace-job list --archived prints the archived rows marked (archived …)', out1.stdout + out1.stderr);
  const out2 = await run(['poll', rec.id]);
  ok(out2.status === 0 && gateOf(/\(archived .* — done/.test(out2.stdout)) && verdictOf(out2.stdout.includes(`${rec.id} ${rec.name}`)), 'vibespace-job poll <archived id> answers (state + the archived marker), never a not-found', out2.stdout + out2.stderr);
  const [pRuns, pOver, sRuns, sOver] = await Promise.all([run(['poll', 'jb-dc30runs']), run(['poll', 'jb-dc30over']), run(['show', 'jb-dc30runs']), run(['show', 'jb-dc30over'])]);
  ok(pRuns.stdout.includes(`\nits stop: ${STOP_SAID}`) && sRuns.stdout.includes(` — its stop: ${STOP_SAID}`), 'B-dc30: over a run that still runs, poll and show call those words its stop\'s, never its end\'s', pRuns.stdout + sRuns.stdout + pRuns.stderr + sRuns.stderr);
  ok(pOver.stdout.includes(`\nend: ${STOP_SAID}`) && sOver.stdout.includes(` — ${STOP_SAID}`) && !(pOver.stdout + sOver.stdout).includes('its stop:'), 'B-dc30 CONTROL: the same words over a run that ended are its end\'s', pOver.stdout + sOver.stdout + pOver.stderr + sOver.stderr);
  srv.close();
  D2.shutdown();
}

// ── §9 held notifications are TYPED and ride every broadcast (5b ①) ──
console.log('§9 typed held notifications + the held digest on the wire');
{
  const dir3 = mkDir('jobs-triage-held');
  const bc = [];
  const { jm: J, call: callH } = boot(dir3, { broadcasts: bc });
  const cid = 'e2e00000-0000-4000-8000-00000000b001';
  const job = { id: 'jb-held01', kind: 'task', name: 'watcher', state: 'failed', owner: { conversation: { backend: 'claude', id: cid } }, runs: [{ startedAt: T0 - 60e3, endedAt: T0, exit: 1, cause: 'error' }], notifyLog: [] };
  J.jobs.set(job.id, job);
  J.d.notifyGlobal = () => true;
  // the ladder REFUSES on the spend cap — the shape the incident produced
  J.d.deliverToConversation = async () => ({ ok: false, reason: 'spend budget: Member A has spent 12 unattended turns this hour (cap 12)', refused: 'spend', why: 'hour-cap', retryAfter: T0 + 3600e3, identity: { key: 'sub-A', name: 'Member A' }, cap: 12 });
  J._notifyOwner(job, { what: 'failed exit=1 error (1m)' });
  await new Promise((r) => setTimeout(r, 50));
  const q = J.pendingNotifs.get(cid) || [];
  ok(q.length === 1 && gateOf(q[0].held) && q[0].held.kind === 'spend-cap' && q[0].held.why === 'hour-cap' && q[0].held.identity === 'Member A' && q[0].held.cap === 12 && q[0].held.retryAfter === T0 + 3600e3, 'a spend-cap refusal stashes a TYPED entry: spend-cap / hour-cap / the slot / the ceiling', JSON.stringify(q[0] && q[0].held));
  const dg = J.heldDigest();
  ok(dg.total === 1 && gateOf(dg.byConversation[cid]) && dg.byConversation[cid].kinds['spend-cap'] === 1 && dg.byConversation[cid].reason.identity === 'Member A', 'heldDigest reports it per conversation with the typed reason');
  ok(verdictOf(bc.some((m) => m.type === 'jobs-updated' && m.held && m.held.byConversation && m.held.byConversation[cid])), 'the jobs-updated broadcast that followed CARRIES the held digest (one signal, one computation)');
  // the rate floor types rate-floor; an unreachable inbox types not-reachable
  J.d.deliverToConversation = async () => ({ ok: false, reason: 'no live inbox for this conversation on any reachable machine' });
  J._notifyOwner(job, { what: 'failed exit=1 error (2m)' }); // inside the 30 s floor ⇒ rate-floor
  await new Promise((r) => setTimeout(r, 20));
  ok(verdictOf((J.pendingNotifs.get(cid) || []).some((n) => n.held && n.held.kind === 'rate-floor')), 'a floored event is held as rate-floor');
  J._notifyRate.clear();
  J._notifyOwner(job, { what: 'failed exit=1 error (3m)' });
  await new Promise((r) => setTimeout(r, 50));
  ok(verdictOf((J.pendingNotifs.get(cid) || []).some((n) => n.held && n.held.kind === 'not-running')), 'a conversation with no live inbox is held as not-running (lane notify-retry: the old `not-reachable` printed "closed" for a running one)');
  const g3 = await callH('GET', '/api/jobs');
  ok(gateOf(g3.body.held) && g3.body.held.total === 3 && g3.body.held.byConversation[cid].count === 3, 'GET /api/jobs carries the same digest');
  // draining CLEARS the chip: the digest empties on the next broadcast
  bc.length = 0;
  J.drainNotifs(cid);
  ok(J.heldDigest().total === 0 && verdictOf(bc.some((m) => m.type === 'jobs-updated' && m.drained === cid && m.held && m.held.total === 0)), 'a drain empties the digest and broadcasts it empty (the chip clears)');
  // an OLD stash entry written by a build before typing reads as not-reachable
  ok(M.heldDigest({ c: [{ jobId: 'x', ts: 1 }] }).byConversation.c.reason.kind === 'not-reachable', 'a legacy stash entry with no `held` reads as not-reachable (never dropped)');
  // wiring pins: the chip + the ladder's typed refusal
  const csb = fs.readFileSync(path.join(ROOT, 'src/lib/chat-status-bar.js'), 'utf-8');
  const cv = fs.readFileSync(path.join(ROOT, 'src/lib/chat-view.js'), 'utf-8');
  const lad = fs.readFileSync(path.join(ROOT, 'src/server/conversation-deliver.js'), 'utf-8');
  ok(gateOf(/setJobsHeld\(text\)/.test(csb)) && gateOf(/chat-status-held/.test(csb)) && gateOf(/msg\.type === 'jobs-updated' && msg\.held/.test(cv)) && verdictOf(/heldText\(digest, \{ t, cid \}\)/.test(cv)), 'WIRING PIN: the status bar has the held chip and the live ChatView feeds it from jobs-updated.held for ITS conversation');
  ok(verdictOf(/refused: 'spend', why: v\.why, retryAfter: v\.retryAfter \|\| 0, identity: v\.identity \?/.test(lad)), "WIRING PIN: the ladder's spend refusal carries the identity + the ceiling the stash needs");
  J.shutdown();
}

// ── §10 r6 D-F5 ("what you approve is what runs"): a job's panel identity only grows — a stale click never answers the next panel ──
console.log('§10 r6 D-F5: monotonic panel identity, the answer names its panel, a restart keeps the count');
{
  const dir4 = mkDir('jobs-triage-panel');
  const bc4 = [];
  const { jm: J, call: callP } = boot(dir4, { broadcasts: bc4 });
  const mkJob = (id) => ({ id, kind: 'task', name: 'deploy-' + id.slice(-2), note: '', state: 'up', desiredUp: true, owner: {}, access: { view: 'all', control: 'session' }, interaction: { pending: null, answers: [] }, runs: [{ startedAt: T0 - 60e3, trigger: 'manual' }], createdAt: T0 - 60e3 });
  const panel = (title) => ({ title, blocks: [{ type: 'buttons', options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }] }], timeoutS: 1 });
  // the probe's sequence on the REAL engine: ask #1, let it EXPIRE (the engine's own sweep), ask #2, a stale click on #1
  const staleLeg = async (JM, job) => {
    JM.jobs.set(job.id, job);
    const a1 = JM.ask(job, panel('Run the unit tests?'));
    job.interaction.pending.postedAt = Date.now() - 5000; // past its 1 s timeout
    await JM._sweep();
    const expired = !job.interaction.pending && job.interaction.answers.some((x) => x.expired);
    const a2 = JM.ask(job, panel('Delete the production backup bucket?'));
    const stale = JM.answerPanel(job, { button: 'yes', version: a1.version });
    return { a1: a1.version, a2: a2.version, expired, stale, pendingTitle: job.interaction.pending && job.interaction.pending.panel.title, recorded: job.interaction.answers.filter((x) => !x.expired).map((x) => x.button + '@' + x.version) };
  };
  const job1 = mkJob('jb-panel0001');
  const r1 = await staleLeg(J, job1);
  ok(gateOf(r1.expired) && r1.a1 === 1 && r1.a2 === 2 && r1.stale.code === 'stale-panel' && gateOf(/panel #1/.test(r1.stale.error)) && gateOf(/panel #2/.test(r1.stale.error)) && r1.pendingTitle === 'Delete the production backup bucket?' && r1.recorded.length === 0, 'r6 D-F5: after panel #1 EXPIRED the next panel is #2 (never 1 again); a stale click on #1 is refused stale-panel BY NAME — nothing recorded, panel #2 still waits', JSON.stringify(r1));
  // the user route: named refusals with their codes
  const rNo = await callP('POST', '/api/jobs/:id/:act', { params: { id: job1.id, act: 'answer' }, body: { answers: { button: 'yes' } } });
  const rStale = await callP('POST', '/api/jobs/:id/:act', { params: { id: job1.id, act: 'answer' }, body: { answers: { button: 'yes', version: 1 } } });
  ok(rNo.status === 400 && rNo.body.code === 'version-required' && rStale.status === 409 && rStale.body.code === 'stale-panel' && rStale.body.version === 2 && verdictOf(job1.interaction.pending), 'r6 D-F5: POST …/answer with NO version ⇒ 400 version-required; with panel #1\'s ⇒ 409 stale-panel (+ the panel it waits on) — panel #2 still pending', JSON.stringify({ rNo: rNo.body, rStale: rStale.body }));
  const rOk = await callP('POST', '/api/jobs/:id/:act', { params: { id: job1.id, act: 'answer' }, body: { answers: { button: 'no', version: 2 } } });
  ok(rOk.status === 200 && !job1.interaction.pending && job1.interaction.answers.at(-1).button === 'no' && job1.interaction.answers.at(-1).version === 2, 'r6 D-F5: the answer naming panel #2 is recorded as #2\'s', JSON.stringify(rOk.body));
  const a3 = J.ask(job1, panel('Rotate the keys?'));
  ok(a3.version === 3 && job1.interaction.seq === 3, 'r6 D-F5: after an ANSWER the next panel is #3 (the identity only grows)');
  ok(bc4.length > 0 && M.nextInteractionSeq({ pending: null, answers: [{ version: 7 }, { expired: true, version: 4 }] }) === 8 && M.nextInteractionSeq({ seq: 9, pending: { version: 3 }, answers: [] }) === 10 && M.nextInteractionSeq(null) === 1, 'r6 D-F5 PURE nextInteractionSeq: the persisted seq, else the highest version still remembered (a record from before the seq), + 1');
  // a RESTART keeps the count (the seq rides the store)
  J._dirty = true; J.shutdown();
  const { jm: J2 } = boot(dir4);
  const j2 = J2.jobs.get(job1.id);
  const a4 = j2 ? J2.ask(j2, panel('After the restart')) : null;
  ok(gateOf(j2) && j2.interaction.seq >= 3 && gateOf(a4) && a4.version === 4, 'r6 D-F5: after a RESTART the next panel is #4 — the count survived in the store', JSON.stringify({ seq: j2 && j2.interaction.seq, a4 }));
  J2.shutdown();
  // CONTROL (scripts/mutant-copy.mjs): the pre-fix engine — version = pending + 1 (1 again after an expiry) and an answer
  // with a matching (or missing) version accepted ⇒ the stale click on #1 is recorded as the answer to #2
  const MJ = mutantCopies('jobs-panel-r6', ROOT);
  const jsrc = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
  const seqLines = "    const version = M.nextInteractionSeq(job.interaction);\n    job.interaction.seq = version;\n";
  const gateLines = "    const vv = M.answerVersionVerdict(p, answers);\n    if (!vv.ok) return { error: vv.error, code: vv.code, ...(p ? { version: p.version } : {}) };\n";
  ok(jsrc.split(seqLines).length === 2 && jsrc.split(gateLines).length === 2, 'r6 D-F5 control setup: the seq and the answer\'s verdict are each wired once');
  const JMod = MJ.load('src/jobs.js', editAnchor(editAnchor(jsrc, seqLines, "    const version = ((job.interaction && job.interaction.pending && job.interaction.pending.version) || 0) + 1; // MUTANT: pre-fix\n", "src/jobs.js"), gateLines, "    if (!p) return { error: 'no pending panel' };\n    if (answers.version && answers.version !== p.version) return { error: 'stale panel version — reopen the panel' }; // MUTANT: pre-fix\n", "src/jobs.js"), 'pre-fix');
  const dir5 = mkDir('jobs-triage-panel-mut');
  const JX = new JMod.JobManager({ dataDir: dir5, broadcast: () => { }, notifyUser: () => { }, log: () => { }, archivePolicy: () => policy });
  JX.init();
  const rx = await staleLeg(JX, mkJob('jb-panel0002'));
  const noVer = (() => { const j = mkJob('jb-panel0003'); JX.jobs.set(j.id, j); JX.ask(j, panel('x')); return JX.answerPanel(j, { button: 'yes' }); })();
  ok(rx.a1 === 1 && rx.a2 === 1 && rx.stale.ok === true && rx.recorded.join() === 'yes@1' && noVer.ok === true, 'r6 D-F5 CONTROL (the pre-fix engine, in a copy): panel #2 is "version 1" again, the stale click on #1 is RECORDED as the answer to "Delete the production backup bucket?", and a version-less answer is accepted — the monotonic seq + the named refusal are the rule', JSON.stringify({ rx, noVer }));
  JX.shutdown();
  for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'r6 D-F5 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  // WIRING PINS: the panel sends the version it rendered; the CLI prints the panel's number
  const jp = fs.readFileSync(path.join(ROOT, 'src/lib/jobs-panel.js'), 'utf-8'), cli = fs.readFileSync(path.join(ROOT, 'data/bin/vibespace-job'), 'utf-8');
  ok(gateOf(/const version = pending\.version;/.test(jp)) && gateOf(/answers: \{ \.\.\.values, button: o\.id, version \}/.test(jp)) && gateOf(/r2\.code === 'stale-panel'/.test(jp)) && verdictOf(/posted\.version/.test(cli)), 'WIRING PIN (r6 D-F5): the panel answers with the version it rendered (and re-reads on stale-panel); the CLI prints the panel\'s number');
}

console.log('§11 B-dfb4: notifications dropped at the 30-entry stash cap are SAID in For you (≤ 1 notice per conversation per hour)');
{
  const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
  const dir = mkDir('jobs-triage-drop');
  const todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0 });
  const logs = [];
  const { app } = fakeApp();
  const sessions = new Map([['w1', { claudeSessionId: 'conv-drop', name: 'house model', mode: 'chat' }]]);
  const W = wiring.create({
    app, dataDir: dir, broadcastAll: () => { }, userTodos: todos, log: (...a) => logs.push(a.join(' ')),
    serverSetting: () => undefined, taskGroups: null, activeSessions: sessions, deliver: { peerReachable: () => false, deliverToConversation: async () => ({ ok: false, reason: 'no lane' }) },
  });
  await W.initAfterListen();   // row B-1ec1 slice E: the hub's start reads off the loop — its promise
  const jm = W.jm;
  const job = (i) => ({ id: 'j-drop-' + (i % 3), name: ['nightly', 'scrape', 'build'][i % 3], state: 'done', notifyLog: [] });
  for (let i = 0; i < 30; i++) jm._stashNotif('conv-drop', job(i), { what: 'result ' + i }, 'not reachable');
  const items = () => todos.forSession(['claude:conv-drop']).filter((i) => i.origin === 'jobs');
  ok(items().length === 0, 'thirty waiting (the cap) ⇒ nothing dropped, nothing said');
  jm._stashNotif('conv-drop', job(30), { what: 'result 30' }, 'not reachable');
  jm._stashNotif('conv-drop', job(31), { what: 'result 31' }, 'not reachable');
  const it = items();
  ok(it.length === 1 && it[0].kind === 'notice' && it[0].origin === 'jobs' && it[0].sessionKey === 'claude:conv-drop' && gateOf(/were dropped — 30 were already waiting/.test(it[0].text)) && gateOf(/^1 dropped, never delivered \(from: nightly\)/.test(it[0].detail || '')) && it[0].sessionName === 'house model · Background Work',
    'the first eviction files ONE For-you notice (origin jobs, kind notice) under the owner conversation: how many, from which jobs, that the 30 still wait', it.map((i) => ({ text: i.text, detail: i.detail, kind: i.kind, sessionName: i.sessionName })));
  ok(gateOf(it[0].i18n) && gateOf(/\{cap\} were already waiting/.test(it[0].i18n.text.key)) && it[0].i18n.text.params.cap === 30, '…worded per device (i18n key + params)', it[0].i18n);
  ok(logs.filter((l) => /fell off the 30-entry cap/.test(l)).length === 2, 'every eviction is still journaled (two lines)', logs.filter((l) => /fell off/.test(l)));
  ok(items().length === 1 && todos.forSession(['claude:conv-drop']).length === 1, 'the second eviction inside the hour adds NO line (≤ 1 per conversation per hour)');
  jm._dropNoticeAt.set('conv-drop', Date.now() - 3600e3 - 1);   // an hour later
  todos.get(it[0].id).createdAt -= 3600e3 + 1;   // …for the store's filing time too (verify r1: the window survives a restart through it)
  todos.setStatus?.(it[0].id, 'done');
  jm._stashNotif('conv-drop', job(32), { what: 'result 32' }, 'not reachable');
  const after = todos.forSession(['claude:conv-drop']).filter((i) => i.origin === 'jobs' && i.status === 'open');
  ok(after.length === 1, 'an hour later the next eviction says it again (the notice is back in For you)', after);
  for (let i = 0; i < 31; i++) jm._stashNotif('conv-other', job(i), { what: 'x' + i }, 'not reachable');
  ok(todos.forSession(['claude:conv-other']).filter((i) => i.origin === 'jobs').length === 1, '…and the window is PER conversation (another conversation\'s first eviction is said at once)');
  // 主开发 r16352: one whose frame was never answered for gives way first — told, named in the journal, and never called «never delivered»
  for (let i = 0; i < 30; i++) jm._stashNotif('conv-sent', { id: 'j-sent-' + i, name: 'sent-' + i, state: 'done', notifyLog: [] }, { what: 'r' + i }, 'not reachable');
  jm.noteUnanswered('conv-sent', jm.peekNotifs('conv-sent').filter((n) => n.jobId === 'j-sent-7'));
  jm._stashNotif('conv-sent', job(33), { what: 'one more' }, 'not reachable');
  jm._sayDropped('conv-mixed', 2, [{ jobId: 'a', jobName: 'job a', held: { kind: 'not-running', maybeDelivered: true } }, { jobId: 'b', jobName: 'job b', held: { kind: 'not-running' } }]);
  const dropOf = (cid) => (todos.forSession(['claude:' + cid]).filter((i) => i.origin === 'jobs')[0] || {}).detail || '', fell = logs.filter((l) => l.includes('conv-sent: 1 oldest waiting')), left = jm.peekNotifs('conv-sent');
  ok(left.length === 30 && !left.some((n) => n.jobId === 'j-sent-7') && left.some((n) => n.jobId === 'j-sent-0') && fell.length === 1 && /\(j-sent-7 \S+ — a may-have-landed copy, gave way first\)/.test(fell[0]) && /^1 dropped that may have been delivered already \(from: sent-7\)/.test(dropOf('conv-sent')) && /^2 dropped, 1 of them may have been delivered already \(from: job a, job b\)/.test(dropOf('conv-mixed')),
    'thirty waiting, one of them sent and never answered for, and one more: THAT one falls (never the oldest), the journal names it, and the notice says that it may have been delivered', { fell, sent: dropOf('conv-sent'), mixed: dropOf('conv-mixed') });
  W.shutdown?.();
  todos.stop();

  // verify r1 — THE HOUR SURVIVES A RESTART: the engine's window is in memory; a restart inside the hour reopened the
  // notice the user had dismissed (said twice in ten minutes). The store's own filing time is the memory now.
  {
    const dir2 = mkDir('jobs-triage-drop-restart');
    const boot = () => { const t = new UserTodoManager({ dataDir: dir2, expirySweepMs: 0 }); const lg = []; const w = wiring.create({ app: fakeApp().app, dataDir: dir2, broadcastAll: () => { }, userTodos: t, log: (...a) => lg.push(a.join(' ')), serverSetting: () => undefined, taskGroups: null, activeSessions: sessions, deliver: { peerReachable: () => false, deliverToConversation: async () => ({ ok: false, reason: 'no lane' }) } }); w.jm.init(); return { t, w, lg }; };
    const mine = (t, key) => { const s = t.snapshot(); return [...s.open, ...s.resolved].filter((i) => i.sessionKey === key && i.origin === 'jobs'); };
    const r1 = boot();
    for (let i = 0; i < 31; i++) r1.w.jm._stashNotif('conv-drop', job(i), { what: 'r' + i }, 'not reachable');
    const n1 = mine(r1.t, 'claude:conv-drop');
    r1.t.setStatus(n1[0].id, 'dismissed');
    r1.w.shutdown?.(); r1.t.stop();
    const r2 = boot();   // the restart, minutes later
    r2.w.jm._stashNotif('conv-drop', job(40), { what: 'r40' }, 'not reachable');
    const n2 = mine(r2.t, 'claude:conv-drop');
    ok(n1.length === 1 && n2.length === 1 && n2[0].status === 'dismissed' && verdictOf(r2.lg.some((l) => /fell off the 30-entry cap/.test(l))),
      'verify r1: a RESTART inside the hour does not say it again — the dismissed notice stays dismissed (was: reopened), the eviction is journaled', n2.map((i) => i.status));
    // a filing the store REFUSES (its 20-open cap) consumes no window: once the user clears their asks, the next eviction is said
    for (let i = 0; i < 20; i++) r2.t.add('claude:conv-cap', { text: 'ask ' + i, origin: 'agent' });
    for (let i = 0; i < 31; i++) r2.w.jm._stashNotif('conv-cap', job(i), { what: 'c' + i }, 'not reachable');
    const refused = r2.lg.filter((l) => /conv-cap: the dropped-notification notice was not filed/.test(l)).length;
    for (const x of r2.t.forSession(['claude:conv-cap'])) r2.t.setStatus(x.id, 'done');
    r2.w.jm._stashNotif('conv-cap', job(50), { what: 'c50' }, 'not reachable');
    ok(refused === 1 && r2.t.forSession(['claude:conv-cap']).filter((i) => i.origin === 'jobs').length === 1,
      'verify r1: a filing refused at the store\'s 20-open cap (journaled) leaves the hour unspent — the next eviction is said (was: unsaid for the rest of the hour)', { refused });
    r2.w.shutdown?.(); r2.t.stop();
  }
}

// ── §12 B-ef97: a torn jobs.json's recovered skeletons are WRITTEN BACK — they survive the next restart ──
console.log('§12 B-ef97: the torn store\'s skeletons are on disk, and a restart keeps them');
{
  const LSm = require(path.join(ROOT, 'src/job-logs-sweep.js'));
  const seedTorn = (d) => {
    fs.writeFileSync(path.join(d, 'jobs.json'), '[{"id":"jb-5ke1e701","kind":"task","state":"done","runs":[{"startedAt":1');   // torn mid-record
    fs.writeFileSync(path.join(d, 'jobs-archive.json'), JSON.stringify([{ id: 'jb-5ke1e7a2', kind: 'task', name: 'archived one', state: 'done', owner: {}, access: { view: 'session', control: 'session' }, runs: [{ startedAt: T0 - 3 * D, endedAt: T0 - 3 * D + 1 }], archivedAt: T0 - 2 * D, archivedWhy: 'done' }]));
    for (const id of ['jb-5ke1e701', 'jb-5ke1e703', 'jb-5ke1e7a2']) fs.mkdirSync(path.join(d, 'job-logs', id, String(T0 - D)), { recursive: true });
    fs.writeFileSync(path.join(d, 'job-notifications.json'), TORN_NOTIFS);   // a notifications file that does not load either
  };
  const TORN_NOTIFS = '{"conv-5ke1e7":[{"jobId":"jb-5ke1e701","text":"x"';
  const skel = (jm) => [...jm.jobs.values()].filter((j) => LSm.isSkeleton(j)).map((j) => j.id).sort().join();
  const onDisk = (d) => { try { return JSON.parse(fs.readFileSync(path.join(d, 'jobs.json'), 'utf-8')).filter((j) => LSm.isSkeleton(j)).map((j) => j.id).sort().join(); } catch (e) { return 'unreadable: ' + e.code; } };
  const asideOf = (d) => fs.readdirSync(d).filter((n) => /^jobs\.json\.corrupt-\d+$/.test(n));
  const d12 = mkDir('jobs-triage-torn');
  seedTorn(d12);
  const { jm: A } = boot(d12);
  const at1 = onDisk(d12);
  ok(skel(A) === 'jb-5ke1e701,jb-5ke1e703' && asideOf(d12).length === 1 && verdictOf(fs.readFileSync(path.join(d12, asideOf(d12)[0]), 'utf-8').startsWith('[{"id":"jb-5ke1e701"')), 'B-ef97: a torn store is set aside (its bytes kept) and rebuilt as skeletons from the log dirs — never one for an id the archive holds', skel(A));
  ok(at1 === 'jb-5ke1e701,jb-5ke1e703', 'B-ef97: the skeletons are ON DISK when init returns (was: memory only)', at1);
  A.shutdown();
  ok(fs.readFileSync(path.join(d12, 'job-notifications.json'), 'utf-8') === TORN_NOTIFS, 'B-ef97: the write-back writes jobs.json ALONE — a notifications file that did not load is not written over by it (nor by the exit)');
  const { jm: B } = boot(d12);
  ok(skel(B) === 'jb-5ke1e701,jb-5ke1e703' && B.jobs.get('jb-5ke1e701').note === LSm.RECOVERED_NOTE, 'B-ef97: AFTER A RESTART the recovered skeletons are still listed (was: the store loaded empty, the jobs vanished)', skel(B));
  // B-2204: a skeleton is the person's alone — owner-less, view 'session': no conversation lists it, the person does
  const sk = B.jobs.get('jb-5ke1e701'), agent = { conversationId: 'conv-any', sessionId: 'sess-any', sessionCreatedAt: 1, groups: new Set(['g-any']) };
  ok(sk.access.view === 'session' && sk.access.control === 'session' && Object.keys(sk.owner).length === 0 && !M.canView(sk, agent) && gateOf(M.canView(sk, { isUser: true })) && !M.visibleJobs([...B.jobs.values()], agent).some((j) => LSm.isSkeleton(j)), 'B-2204: a recovered skeleton is owner-less with view \'session\' — no conversation can view it (was \'all\': every one), the person can', sk.access);
  B.shutdown();
  // B-2204: a skeleton the RELEASE wrote (view 'all' — its _save wrote memory whenever anything dirtied the store) is read back the person's alone
  const d12m = mkDir('jobs-triage-skel-migrate');
  const oldSkel = (id) => ({ id, kind: 'task', name: id, state: 'unverified', note: LSm.RECOVERED_NOTE, owner: {}, access: { view: 'all', control: 'session' }, runs: [] });
  fs.writeFileSync(path.join(d12m, 'jobs.json'), JSON.stringify([oldSkel('jb-5ke1e7m1')]));
  fs.writeFileSync(path.join(d12m, 'jobs-archive.json'), JSON.stringify([{ ...oldSkel('jb-5ke1e7m2'), archivedAt: T0 - D, archivedWhy: 'unverified-acknowledged' }]));
  const { jm: Mg } = boot(d12m);
  const mArch = Mg._loadArchive().find((r) => r.id === 'jb-5ke1e7m2');
  ok(Mg.jobs.get('jb-5ke1e7m1').access.view === 'session' && gateOf(mArch) && mArch.access.view === 'session' && !M.canView(Mg.jobs.get('jb-5ke1e7m1'), agent) && !M.canView(mArch, agent), 'B-2204: a skeleton the release wrote with view \'all\' (store and archive) is read back owner-less, view \'session\'');
  Mg.shutdown();
  // B-ef97: the ARCHIVE unread at the torn boot — a skeleton then stands for an archived id too; when the archive answers it goes
  const d12r = mkDir('jobs-triage-skel-archive-late'), AFr = path.join(d12r, 'jobs-archive.json');
  seedTorn(d12r);
  const archBytes = fs.readFileSync(AFr, 'utf-8');
  const rf12 = fs.readFileSync;
  fs.readFileSync = function (f, ...a) { if (String(f) === AFr) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rf12.call(this, f, ...a); };
  let R12; try { R12 = new JobManager({ dataDir: d12r, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, unreadRetry: { firstMs: 5, maxMs: 10 } }); R12.init(); } finally { fs.readFileSync = rf12; }
  const atBootR = skel(R12);
  const t12 = Date.now(); while (R12._unread.archive && Date.now() - t12 < 3000) await new Promise((r) => setTimeout(r, 10));
  ok(atBootR === 'jb-5ke1e701,jb-5ke1e703,jb-5ke1e7a2' && !R12._unread.archive && skel(R12) === 'jb-5ke1e701,jb-5ke1e703' && fs.readFileSync(AFr, 'utf-8') === archBytes, 'B-ef97: a skeleton built while the archive could not answer (one for an archived id) is DROPPED when the archive answers — the archived record stays', { atBootR, now: skel(R12) });
  if (R12._logsNoteP) await R12._logsNoteP;
  R12.shutdown();
  // B-ef97: …and a skeleton never moves OVER the archived record of its id (the sweep's replace-by-id), however it got into the store
  const d12s = mkDir('jobs-triage-skel-sweep');
  fs.writeFileSync(path.join(d12s, 'jobs-archive.json'), JSON.stringify([{ id: 'jb-5ke1e7s1', kind: 'task', name: 'the real one', state: 'done', owner: {}, access: { view: 'session', control: 'session' }, runs: [{ startedAt: T0 - 9 * D, endedAt: T0 - 9 * D + 1 }], archivedAt: T0 - 8 * D, archivedWhy: 'done' }]));
  const { jm: Sw } = boot(d12s);
  Sw.jobs.set('jb-5ke1e7s1', { ...oldSkel('jb-5ke1e7s1'), access: { view: 'session', control: 'session' }, ack: { by: 'user-opened', at: T0 - 10 * D } });
  const swr = await sweepNow(Sw, { now: T0 });
  const realOne = Sw._loadArchive().find((r) => r.id === 'jb-5ke1e7s1');
  ok(!swr.archived.length && gateOf(realOne) && realOne.name === 'the real one' && !Sw.jobs.has('jb-5ke1e7s1'), 'B-ef97: an acknowledged skeleton whose id the archive holds leaves the store — it never replaces the archived record', { swr, name: realOne && realOne.name });
  Sw.shutdown();
  // CONTROL (scripts/mutant-copy.mjs): the release's engine — the skeletons never marked for a write ⇒ the restart loads an empty store
  const MJ = mutantCopies('jobs-torn-ef97', ROOT);
  const jsrc = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
  const owedLine = '    if (bad && this.jobs.size) this._skeletonsOwed = true;\n';
  ok(jsrc.split(owedLine).length === 2, 'B-ef97 control setup: the write-back is marked on one line');
  const viewLine = "access: { view: 'session', control: 'session' }, runs: [] });\n";
  ok(jsrc.split(viewLine).length === 2, 'B-2204 control setup: the skeleton\'s access is written on one line');
  const accLine = "const skeletonAccess = (j) => { if (LS.isSkeleton(j)) { j.owner = {}; j.access = { view: 'session', control: 'session' }; } return j; };\n";
  const dropLine = "      if (this.jobs.size) { const held = new Set(this.archive.map((r) => r.id)); for (const [id, j] of this.jobs) if (LS.isSkeleton(j) && held.has(id)) { this.jobs.delete(id); dropped++; } }\n";
  const guardLine = "      if (LS.isSkeleton(moved[i]) && archIds.has(id)) { this.jobs.delete(id); this._dirty = true; moved.splice(i, 1); }\n      else if (!this.jobs.has(id)) moved.splice(i, 1);\n";
  ok(verdictOf([accLine, dropLine, guardLine].every((x) => jsrc.split(x).length === 2)), 'B-ef97 / B-2204 control setup: the read-back access, the archive\'s drop and the sweep\'s guard are each written once');
  const JMod = MJ.load('src/jobs.js', editAnchor(editAnchor(editAnchor(editAnchor(editAnchor(jsrc, owedLine, '    // MUTANT: the release — skeletons in memory only\n', "src/jobs.js"), viewLine, "access: { view: 'all', control: 'session' }, runs: [] }); // MUTANT: the release\n", "src/jobs.js"),
    accLine, 'const skeletonAccess = (j) => j; // MUTANT: no read-back\n', "src/jobs.js"), dropLine, '      // MUTANT: no drop\n', "src/jobs.js"), guardLine, '      if (!this.jobs.has(id)) moved.splice(i, 1); // MUTANT: no guard\n', "src/jobs.js"));
  const d12c = mkDir('jobs-triage-torn-mut');
  seedTorn(d12c);
  const mk = () => { const J = new JMod.JobManager({ dataDir: d12c, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy }); J.init(); return J; };
  const X1 = mk(); const x1 = skel(X1); const xv = X1.jobs.get('jb-5ke1e701'); const xSeen = !!xv && M.canView(xv, { conversationId: 'conv-any', sessionId: 'sess-any', sessionCreatedAt: 1, groups: new Set() }); X1.shutdown();
  const X2 = mk(); const x2 = skel(X2); X2.shutdown();
  ok(x1 === 'jb-5ke1e701,jb-5ke1e703' && x2 === '', 'B-ef97 CONTROL (the release, in a copy): the skeletons of boot 1 are GONE after a restart', { x1, x2 });
  ok(verdictOf(xSeen), 'B-2204 CONTROL (the release, in a copy): any conversation can view a recovered skeleton (view \'all\')');
  const dXm = mkDir('jobs-triage-skel-migrate-mut');
  fs.writeFileSync(path.join(dXm, 'jobs.json'), JSON.stringify([oldSkel('jb-5ke1e7m1')]));
  const XM = new JMod.JobManager({ dataDir: dXm, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy }); XM.init();
  ok(XM.jobs.get('jb-5ke1e7m1').access.view === 'all', 'B-2204 CONTROL (no read-back, in a copy): a skeleton the release wrote stays view \'all\'');
  XM.shutdown();
  const dXs = mkDir('jobs-triage-skel-sweep-mut');
  fs.writeFileSync(path.join(dXs, 'jobs-archive.json'), JSON.stringify([{ id: 'jb-5ke1e7s1', kind: 'task', name: 'the real one', state: 'done', owner: {}, access: { view: 'session', control: 'session' }, runs: [{ startedAt: T0 - 9 * D, endedAt: T0 - 9 * D + 1 }], archivedAt: T0 - 8 * D, archivedWhy: 'done' }]));
  const XS = new JMod.JobManager({ dataDir: dXs, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy }); XS.init();
  XS.jobs.set('jb-5ke1e7s1', { ...oldSkel('jb-5ke1e7s1'), ack: { by: 'user-opened', at: T0 - 10 * D } });
  await sweepNow(XS, { now: T0 });
  const xReal = XS._loadArchive().find((r) => r.id === 'jb-5ke1e7s1');
  ok(gateOf(xReal) && xReal.name === 'jb-5ke1e7s1', 'B-ef97 CONTROL (no guard, in a copy): the acknowledged skeleton is archived OVER the real record (its name is gone)', xReal && xReal.name);
  XS.shutdown();
  const dXr = mkDir('jobs-triage-skel-archive-late-mut'), AFx = path.join(dXr, 'jobs-archive.json');
  seedTorn(dXr);
  fs.readFileSync = function (f, ...a) { if (String(f) === AFx) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rf12.call(this, f, ...a); };
  let XR; try { XR = new JMod.JobManager({ dataDir: dXr, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, unreadRetry: { firstMs: 5, maxMs: 10 } }); XR.init(); } finally { fs.readFileSync = rf12; }
  const tx = Date.now(); while (XR._unread.archive && Date.now() - tx < 3000) await new Promise((r) => setTimeout(r, 10));
  ok(!XR._unread.archive && verdictOf(skel(XR).includes('jb-5ke1e7a2')), 'B-ef97 CONTROL (no drop, in a copy): the skeleton of the archived id stays after the archive answers', skel(XR));
  if (XR._logsNoteP) await XR._logsNoteP;
  XR.shutdown();
  for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-ef97 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
}

// ── §13 B-c17d: the 14-day gc never collects a cron's child while its parent still schedules fires ──
console.log('§13 B-c17d: a monthly cron keeps its child (its run ring) between two fires');
{
  const acc = { view: 'session', control: 'session' };
  const ended = T0 - 20 * D;   // past the gc's 14 days, before the next monthly fire
  const parent = (id, extra = {}) => ({ id, kind: 'cron', name: 'monthly ' + id.slice(-2), state: 'scheduled', desiredUp: true, schedule: { everyMs: 30 * D }, nextFireAt: T0 + 10 * D, owner: {}, access: acc, runs: [], createdAt: T0 - 50 * D, ...extra });
  const child = (id, cronParent) => ({ id, kind: 'task', name: 'monthly run', state: 'done', cronParent, owner: {}, access: acc, runs: [{ startedAt: ended, endedAt: ended + 1000, exit: 0 }], createdAt: T0 - 50 * D });
  const seed = (d) => fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify([
    parent('jb-c17d0p01'), child('jb-c17d0c01', 'jb-c17d0p01'),                          // a live monthly cron and its child
    parent('jb-c17d0p02', { desiredUp: false, state: 'down' }), child('jb-c17d0c02', 'jb-c17d0p02'),   // a cron turned off: its child ages as before
    { id: 'jb-c17d0t03', kind: 'task', name: 'one-shot', state: 'done', owner: {}, access: acc, runs: [{ startedAt: ended, endedAt: ended + 1000, exit: 0 }], createdAt: ended },   // a plain task: collected as before
    parent('jb-c17d0p04', { state: 'done', schedule: { at: T0 - 30 * D }, nextFireAt: null }), child('jb-c17d0c04', 'jb-c17d0p04'),   // an --at cron after its one fire (state 'done', desiredUp still true)
  ]));
  const keep = policy.doneAfterHours; policy.doneAfterHours = 0;   // «never archive»: the records reach the gc (an active cron's child always does — the archive keeps it)
  try {
    const d13 = mkDir('jobs-triage-cron-gc'); seed(d13);
    const { jm: G } = boot(d13);
    const atBoot = ['jb-c17d0c01', 'jb-c17d0c02', 'jb-c17d0t03'].every((id) => G.jobs.has(id));
    await G._gc({ now: T0 });
    ok(gateOf(atBoot) && gateOf(G.jobs.has('jb-c17d0c01')) && G.jobs.get('jb-c17d0c01').runs.length === 1, 'B-c17d: the gc KEEPS a monthly cron\'s child whose last run ended 20 days ago — its parent still schedules fires (was: deleted with its run list and journal)');
    ok(!G.jobs.has('jb-c17d0c02') && !G.jobs.has('jb-c17d0t03') && !G.jobs.has('jb-c17d0c04'), 'B-c17d: …and still collects a child whose cron is turned off, the child of a FIRED --at cron (it schedules nothing more) and a plain done task past 14 days');
    G.shutdown();
    // CONTROL (scripts/mutant-copy.mjs): the release's gc — leg (a) never asks the parent
    const MJ = mutantCopies('jobs-cron-gc-c17d', ROOT);
    const jsrc = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
    const guard = '      if (this._cronParentActive(job)) return false;\n';   // B-360d: the pass asks it in its `collectable` predicate
    ok(jsrc.split(guard).length === 2, 'B-c17d control setup: the gc asks the parent on one line');
    const JMod = MJ.load('src/jobs.js', editAnchor(jsrc, guard, '      // MUTANT: the release — the gc never asks the parent\n', "src/jobs.js"));
    const d13c = mkDir('jobs-triage-cron-gc-mut'); seed(d13c);
    const X = new JMod.JobManager({ dataDir: d13c, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy });
    X.init(); await X._gc({ now: T0 });
    ok(!X.jobs.has('jb-c17d0c01'), 'B-c17d CONTROL (the release, in a copy): the gc deletes the live monthly cron\'s child between two fires');
    X.shutdown();
    const atLine = "    return !!p && p.desiredUp !== false && p.state !== 'missed' && p.state !== 'done';\n";
    ok(jsrc.split(atLine).length === 2, 'B-c17d control setup: a fired --at cron is not active, on one line');
    const JAt = MJ.load('src/jobs.js', editAnchor(jsrc, atLine, "    return !!p && p.desiredUp !== false && p.state !== 'missed'; // MUTANT: a fired --at counts as active\n", "src/jobs.js"), 'at');
    const d13a = mkDir('jobs-triage-cron-gc-at-mut'); seed(d13a);
    const XA = new JAt.JobManager({ dataDir: d13a, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy });
    XA.init(); await XA._gc({ now: T0 });
    ok(verdictOf(XA.jobs.has('jb-c17d0c04')), 'B-c17d CONTROL (a fired --at counted active, in a copy): its child is kept FOR EVER — neither archived nor collected');
    XA.shutdown();
    for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 2, label: 'B-c17d ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  } finally { policy.doneAfterHours = keep; }
}

// ── §14 B-f276, a read that FAILED is no answer: test-jobs-unread-store (split 2026-12-22, 主开发 r15728) ──

console.log('§15 B-6c1a: a record whose runs is not a list never breaks the list');
{
  const recOf = (id, extra = {}) => ({ id, kind: 'task', name: 'odd ' + id.slice(-2), state: 'done', owner: {}, access: { view: 'session', control: 'session' }, runs: [], createdAt: T0 - D, ...extra });
  const scene = async (mod, name) => {
    const d = mkDir(name);
    const { W, jm, call: callR } = boot(d, { mod });
    jm.jobs.set('jb-6c1a0001', recOf('jb-6c1a0001', { runs: { a: 1 } }));
    jm.jobs.set('jb-6c1a0002', recOf('jb-6c1a0002', { runs: 5 }));
    jm.jobs.set('jb-6c1a0003', recOf('jb-6c1a0003', { runs: [null, { startedAt: T0 - D, endedAt: T0 - D + 1, exit: 0, killRec: { by: 'force', left: [[2 ** 22 + 7, 7, 'unread']] }, _kept: 'made up' }] }));
    jm.archive = [{ ...recOf('jb-6c1a0004', { runs: 'x' }), archivedAt: T0 - D, archivedWhy: 'done' }];
    let list = null, arch = null;
    try { list = await callR('GET', '/api/jobs', {}); } catch (e) { list = { threw: String(e && e.message) }; }
    try { arch = await callR('GET', '/api/jobs', { query: { archived: '1' } }); } catch (e) { arch = { threw: String(e && e.message) }; }
    const detail = {};   // the adversarial read r1: the row's DETAIL (GET /api/jobs/:id) — the panel reads its runs as a list of records
    for (const id of ['jb-6c1a0001', 'jb-6c1a0002', 'jb-6c1a0003', 'jb-6c1a0004']) { try { const r = await callR('GET', '/api/jobs/:id', { params: { id } }); detail[id] = r.status === 200 ? r.body.job.runs : { status: r.status }; } catch (e) { detail[id] = { threw: String(e && e.message) }; } }
    W.shutdown?.();
    return { list, arch, detail };
  };
  const real = await scene(wiring, 'jobs-triage-runs-shape');
  const rowsOf = (r) => (r && r.body && Array.isArray(r.body.jobs) ? r.body.jobs : []), runsBy = (r, id) => (rowsOf(r).find((j) => j.id === id) || {}).runs;
  ok(gateOf(real.list) && real.list.status === 200 && gateOf(['jb-6c1a0001', 'jb-6c1a0002'].every((id) => Array.isArray(runsBy(real.list, id)) && runsBy(real.list, id).length === 0)) && runsBy(real.list, 'jb-6c1a0003').length === 1
    && gateOf(real.arch) && real.arch.status === 200 && gateOf(Array.isArray(runsBy(real.arch, 'jb-6c1a0004'))) && runsBy(real.arch, 'jb-6c1a0004').length === 0,
    'B-6c1a: records whose runs is an object, a number, a string, or a list holding a null are LISTED (live and archived) — their runs read as none, never a list that fails', { live: rowsOf(real.list).map((j) => [j.id, j.runs]), arch: rowsOf(real.arch).map((j) => [j.id, j.runs]) });
  const recordsOnly = (v) => Array.isArray(v) && v.every((r) => r && typeof r === 'object');
  ok(gateOf(recordsOnly(real.detail['jb-6c1a0001'])) && real.detail['jb-6c1a0001'].length === 0 && gateOf(recordsOnly(real.detail['jb-6c1a0002'])) && gateOf(recordsOnly(real.detail['jb-6c1a0003'])) && real.detail['jb-6c1a0003'].length === 1 && verdictOf(recordsOnly(real.detail['jb-6c1a0004'])),
    'B-6c1a: the row\'s DETAIL (live and archived) serves its runs as a list of whole records — the panel\'s detail never meets an object, a number, a string or a null', real.detail);
  const bareOf = (v) => { const r = (Array.isArray(v) ? v : []).find((x) => x && x.exit === 0); return !!r && !('killRec' in r) && !Object.keys(r).some((k) => k.startsWith('_')); };
  ok(bareOf(real.detail['jb-6c1a0003']), 'B-dc30: the DETAIL leaves out the record a kill keeps for the next start, and what the engine keeps in memory alone', real.detail['jb-6c1a0003']);
  const WSRC = fs.readFileSync(path.join(ROOT, 'src/server/jobs-wiring.js'), 'utf8'), NEW_RUNS = "(Array.isArray(j.runs) ? j.runs : []).filter((r) => r && typeof r === 'object').map((r) => ({";
  // r11226 S4: the archived answer is built from the record as it stands after the read (`now`)
  const DETAIL = ['runs: runsWhole(now), vaultUses: vaultUsesOf(now) } });', 'runs: runsWhole(job), vaultUses: vaultUsesOf(job), ...urgentOf(job) } });'];   // B-a08e (r1665): + every snapshot's vaultUses
  ok(verdictOf(DETAIL.every((a) => WSRC.split(a).length === 2)), 'B-6c1a control setup: the anchors of the detail\'s control (its two runs reads) are in the source');
  ok(WSRC.split(NEW_RUNS).length === 2, 'B-6c1a control setup: the guarded runs read is in jobs-wiring once (the plant the control swaps)');
  const MJ6 = mutantCopies('jobs-runs-shape-6c1a', ROOT);
  const old = await scene(MJ6.load('src/server/jobs-wiring.js', editAnchor(editAnchor(editAnchor(WSRC, NEW_RUNS, '(j.runs || []).map((r) => ({', "src/server/jobs-wiring.js"), DETAIL[0], 'runs: rec.runs, vaultUses: vaultUsesOf(rec) } });', "src/server/jobs-wiring.js"), DETAIL[1], 'runs: job.runs, vaultUses: vaultUsesOf(job) } });', "src/server/jobs-wiring.js"), 'release'), 'jobs-triage-runs-shape-mut');   // stale-pins: kept — the control writes the release's runs read back into a copy
  ok(!(old.list && old.list.status === 200) || !(old.arch && old.arch.status === 200), 'B-6c1a CONTROL (the release\'s runs read, in a copy): the list FAILS on such a record', { list: old.list && (old.list.status || old.list.threw), arch: old.arch && (old.arch.status || old.arch.threw) });
  ok(!recordsOnly(old.detail['jb-6c1a0001']) && !recordsOnly(old.detail['jb-6c1a0003']), 'B-6c1a CONTROL (the release\'s detail, in the same copy): the detail serves the object as it is and the list with its null', old.detail);
  ok(!bareOf(old.detail['jb-6c1a0003']) && old.detail['jb-6c1a0003'].some((r) => r && r.killRec), 'B-dc30 CONTROL (the same copy, the list served as it is): the record goes out with it', old.detail['jb-6c1a0003']);
  for (const r of copiesCensus(MJ6.files, MJ6.dir, ROOT, { minCopies: 1, label: 'B-6c1a ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
}

console.log('§16 B-c330: the job-logs clean-up\'s steady passes fold into ONE journal line a day; a big pass speaks at once');
{
  const DAY1 = Date.UTC(2026, 10, 17, 10, 0, 0), DAY2 = Date.UTC(2026, 10, 18, 0, 5, 0);
  const scene = async (Mod, name) => {
    const d = mkDir(name), logs = [];
    const J = new Mod.JobManager({ dataDir: d, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), logsSweep: { bootDelayMs: 3600e3 }, archiveFs: { readFile: () => Promise.reject(Object.assign(new Error('ENOENT: no such file'), { code: 'ENOENT' })) } });   // (no archive: said so without the disk)
    J.init();
    await firstRead(J);   // 主开发 r18308: a pass that meets the archive not read yet removes nothing and folds nothing (its own law, row B-1ec1): the scene's five passes begin once it is read. Without this the first four came before that read was asked for, and the fifth, at a load, while it was out
    J._logsAdopt({});
    const answers = [3, 3, 3, 60, 2].map((n) => ({ removed: n, entries: n * 2, more: false, ms: 1, state: {} }));
    let k = 0; J._logsRemover = () => ({ sweep: async () => answers[k++] });
    const held = [], note = (a) => { if (a && (a.heldBy || a.skipped)) held.push(a.heldBy || a.skipped); };   // a pass that did not go, by its own word
    for (const at of [DAY1, DAY1 + 3600e3, DAY1 + 7200e3, DAY1 + 9000e3]) note(await J._logsPass(at, 'tick'));
    const day1 = logs.filter((l) => /job-logs: /.test(l));
    note(await J._logsPass(DAY2, 'tick'));
    const all = logs.filter((l) => /job-logs: /.test(l));
    const kept = JSON.parse(JSON.stringify(J._logsState)); J._logsAdopt(kept);   // the record across a restart
    const out = { day1, all, keptDay: J._logsState.day, held };
    J.shutdown(); return out;
  };
  const r = await scene({ JobManager }, 'jobs-triage-logs-fold');
  ok(r.day1.length === 1 && verdictOf(/job-logs: 60 run dir\(s\) past the 14-day retention that no record lists removed \(120 entries\)/.test(r.day1[0])), 'B-c330: three small steady passes say NOTHING yet; a pass that removes fifty or more speaks at once', r.day1);
  ok(r.all.length === 2 && verdictOf(/job-logs: on 2026-11-17 \(UTC\) 9 run dir\(s\) past the 14-day retention that no record lists were removed over 3 steady pass\(es\) \(18 entries\)/.test(r.all[1])), 'B-c330: the day\'s first pass after it says the day\'s ONE folded line — the counts summed', { all: r.all, held: r.held });
  ok(gateOf(r.keptDay) && r.keptDay.day === '2026-11-18' && r.keptDay.removed === 2 && r.keptDay.passes === 1, 'B-c330: the day\'s folded counts are in the clean-up\'s record — a restart loses none', r.keptDay);
  const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8'), FOLD = '    else if (ans.removed) { const d = st.day || (st.day = { day: today, removed: 0, entries: 0, passes: 0 }); d.removed += ans.removed; d.entries += ans.entries || 0; d.passes++; }';
  ok(JSRC.split(FOLD).length === 2, 'B-c330 control setup: the fold is one line in jobs.js (the plant the control swaps)');
  const MJ30 = mutantCopies('jobs-logs-fold-c330', ROOT);
  const rx = await scene(MJ30.load('src/jobs.js', editAnchor(JSRC, FOLD, '    else if (ans.removed) this.d.log(LS.words.pass(ans));   /* MUTANT: the release — a line every pass */', "src/jobs.js"), 'release'), 'jobs-triage-logs-fold-mut');
  ok(rx.day1.length === 4, 'B-c330 CONTROL (the release, in a copy): every steady pass says its own line (four in a morning)', rx.day1.length);
  for (const rr of copiesCensus(MJ30.files, MJ30.dir, ROOT, { minCopies: 1, label: 'B-c330 ' })) ok(verdictOf(rr.pass), rr.name + (rr.pass ? '' : ' — ' + rr.detail));
}

console.log('§17 B-8bd5: the job that filed a panel withdraws it once its cause is gone — its For-you item resolved');
{
  const PANEL8 = { title: 'Mirror', blocks: [{ type: 'md', text: 'the mirror is stale' }, { type: 'buttons', options: [{ id: 'ok', label: 'OK' }] }] };
  const scene = async (Mod, name) => {
    const d = mkDir(name), resolved = [];
    const J = new Mod.JobManager({ dataDir: d, broadcast() { }, notifyUser() { return { ok: true, id: 'it-8bd5' }; }, log: () => { }, resolveJobAsk: (id) => resolved.push(id), logsSweep: { bootDelayMs: 3600e3 } });
    J.init();
    const job = { id: 'jb-8bd50001', kind: 'task', name: 'mirror teller', state: 'up', owner: {}, access: { view: 'session', control: 'session' }, runs: [{ startedAt: T0 }], createdAt: T0, stdinOpen: true };
    J.jobs.set(job.id, job);
    const ctl = J._ctlDir(job, T0); fs.mkdirSync(ctl, { recursive: true });   // 主开发 21:46Z: a stdin-open job reads what its panel got on its stdin
    const posted = J.ask(job, PANEL8);
    // r3796 (B-7e49): the mirror's appends to this job's folder, counted in flight (each ended a turn after it settles) — what the
    // tail's wait ends on: a copy that never mirrors ends at once, not at a 500 ms clock
    const prA = fs.promises.appendFile, ap = { n: 0 }; fs.promises.appendFile = function (f, ...a) { const p = prA.call(this, f, ...a); if (String(f).startsWith(ctl)) { ap.n++; const done = () => setImmediate(() => { ap.n--; }); p.then(done, done); } return p; };
    const waiting = J.waitFor(J.ansWaiters, job.id, 60_000).then(() => 'woken');
    const asked = job.state;
    const w = J.withdrawAsk(job);
    landedU4();   // 主开发 r9287 (B-574d unit 1 (g)): the withdraw's LINE lands first (the run's answers queue on the store writer) — its record changes at that landing (finding 8's order)
    landedU4();   // …and the record's own landing: the wait, the For-you item ride it
    const woke = await Promise.race([waiting, new Promise((r) => setImmediate(() => r('still waiting')))]);
    const again = J.withdrawAsk(job);
    let tail = ''; for (let k = 0; k < 50 && !tail; k++) { const none = !ap.n; try { tail = fs.readFileSync(path.join(ctl, 'answers.jsonl'), 'utf8'); } catch { } if (tail || none) break; await new Promise((r) => setTimeout(r, 10)); }   // the mirror appends OFF the loop (a read made with no append in flight is the last one)
    fs.promises.appendFile = prA;
    const out = { posted: posted.version, asked, w, state: job.state, pending: job.interaction && job.interaction.pending, resolved, woke, again, recorded: ((job.interaction && job.interaction.answers) || []).filter((x) => x && x.withdrawn === true).map((x) => x.version), stdin: tail.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((x) => x && x.withdrawn === true).length };
    J.shutdown(); return out;
  };
  const r = await scene({ JobManager }, 'jobs-triage-withdraw');
  ok(r.asked === 'awaiting-user' && gateOf(r.w.ok) && r.w.version === r.posted && r.pending === null && r.state === 'up' && r.resolved.join() === 'jb-8bd50001' && r.woke === 'woken' && r.recorded.join() === String(r.posted), 'B-8bd5: a job WITHDRAWS its own panel — closed, its For-you item resolved, a waiting `answers --wait` woken (the answers record the withdraw, as an expiry), back to «up»', r);
  ok(gateOf(r.again.ok) && verdictOf(/no panel of this job is open/.test(r.again.already || '')), 'B-8bd5: withdrawn twice — answered, nothing changed');
  ok(r.stdin === 1, 'B-8bd5 (主开发 21:46Z): a stdin-open job reads the withdraw on its stdin (the wrapper\'s answers tail file), as it reads an answer', r.stdin);
  const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  // the deferred-save census: the withdraw's resolve RIDES its landing (inside the step); its stdin mirror is written FIRST, at the act's
  // time (the census cure, finding 8: a file another process reads, the release's order) — the controls cut each, plants asserted by anchored()
  const RES = "        this._resolveAns(job);\n        if (closed) { try { this.d.resolveJobAsk && this.d.resolveJobAsk(job.id); } catch { } }   // r9404 (d): never a newer panel's item\n      });";   // r9287: the step inside the record's change (take)
  const MJ8 = mutantCopies('jobs-withdraw-8bd5', ROOT);
  const rx = await scene(MJ8.load('src/jobs.js', anchored(JSRC, RES, "        this._resolveAns(job);\n        /* MUTANT: no resolve — the item stays */\n      });", 'the withdraw\'s resolve'), 'no-resolve'), 'jobs-triage-withdraw-mut');
  ok(rx.resolved.length === 0, 'B-8bd5 CONTROL (the withdraw without its resolve, in a copy): the For-you item STAYS open — what the row reported', rx.resolved);
  const MIR = "    this._answersStore(af).queue(JSON.stringify(wrec) + '\\n', () => { delete p._answering; take(); }, () => { delete p._answering; take(); });";   // r9287 (B-574d unit 1 (g)): the line handed to the run's answers queue, the record at its landing   // the census cure (finding 8): written FIRST, at the act's time (the release's order) — outside the riding step
  const rm = await scene(MJ8.load('src/jobs.js', anchored(JSRC, MIR, '    take();   /* MUTANT: no stdin mirror — the record at once */', 'the stdin mirror of a withdraw'), 'no-mirror'), 'jobs-triage-withdraw-mut2');
  ok(rm.stdin === 0, 'B-8bd5 CONTROL (no mirror, in a copy): the stdin-open job never sees the withdraw', rm.stdin);
  for (const rr of copiesCensus(MJ8.files, MJ8.dir, ROOT, { minCopies: 1, label: 'B-8bd5 ' })) ok(verdictOf(rr.pass), rr.name + (rr.pass ? '' : ' — ' + rr.detail));
  const ar = fs.readFileSync(path.join(ROOT, 'src/agent-routes.js'), 'utf8'), cli = fs.readFileSync(path.join(ROOT, 'data/bin/vibespace-job'), 'utf8');
  ok(gateOf(/const JOB_SELF_ACTS = Object\.freeze\(\['progress', 'ask', 'withdraw', 'announce'\]\);/.test(fs.readFileSync(path.join(ROOT, 'src/job-model.js'), 'utf8'))) && gateOf(/if \(a\.selfJob\) \{ const v = jobModel\.jobTokenVerdict\(a\.selfJob, job, act, ref, \{ write: true \}\);/.test(ar)) && !/const needsControl = \[[^\]]*'withdraw'[^\]]*\];/.test(ar) && gateOf(/if \(!a\.selfJob && act === 'withdraw' && !jobModel\.canEdit\(job, a\.caller\)\) return jobModel\.canView\(job, a\.caller\) \? res\.status\(403\)/.test(ar)) && gateOf(/else if \(act === 'withdraw'\) r = a\.jm\.withdrawAsk\(job, \{ self: !!a\.selfJob \}\);/.test(ar)) && gateOf(/case 'withdraw': \{/.test(cli)) && verdictOf(/vibespace-job withdraw \(its cause is gone\)/.test(cli)), 'WIRING: a job token withdraws its OWN panel; a conversation only as its owner — a control grant never withdraws (its route leg: test-jobs-addressed §0); the CLI has `withdraw` (in its usage)');
}

// ── §U4, the store's save through the store writer: test-jobs-store-writer (split 2026-12-22, 主开发 r15728) ──

console.log('§12 B-2566: a failure of a job whose owner conversation is not running reaches a PERSON by name — one item a job, renewed with its count');
{
  const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
  const JM_MODEL = require(path.join(ROOT, 'src/job-model.js'));
  // a leg that judges prints every fact it judges (the .414 gates' rule) — on a pass too
  const okP = (c, n, facts) => { ok(verdictOf(c), n, facts); if (c) console.log('    ' + (typeof facts === 'string' ? facts : JSON.stringify(facts))); };
  const settle = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 5)); } return !!fn(); };
  const AWAY = { ok: false, reason: 'no live inbox for this conversation on any reachable machine', notRunning: true };
  // the ladder's own verdicts, as conversation-deliver answers them on the train (B-95fc): `live` = a peer lane (reachable, takes messages);
  // `local` = a LOCAL conversation that runs but takes no message mid-turn (opencode / ACP / Codex in a terminal): no peer lane, its delivery
  // parks; `ended` = a reachable PAIRED owner whose machine said it ended there (the remote rung's notRunning + remoteEnded). The park's own
  // «live» (liveForWake) = a session here, or a reachable machine that has not said it ended — any other conversation is NOT RUNNING
  const rig = (name, wiringMod = wiring, dir0 = null) => {   // dir0: an earlier rig's folder (r1861: A RESTART — a new engine and a new For-you store on it)
    const clock = { skew: 0 };   // the For-you store's own clock, placed (r1277: the next-outage leg steps it, never the store's internals)
    const dir = dir0 || mkDir(name), todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, now: () => Date.now() + clock.skew }), logs = [], live = new Set(), local = new Set(), ended = new Set(), metas = [];
    // B-2566's remainder: `down` = a conversation on a paired machine (cid → its host id); `hostsDown` = a machine that cannot be reached
    // (host id → since when it is silent) — the ladder's verdict as conversation-deliver answers it (its connect missed, the list says offline)
    const down = new Map(), hostsDown = new Map();
    const away = (cid) => { const h = down.get(cid); return h && hostsDown.has(h) ? { hostId: h, since: hostsDown.get(h) } : null; };
    const W = wiringMod.create({ app: fakeApp().app, dataDir: dir, broadcastAll: () => { }, userTodos: todos, log: (...a) => logs.push(a.join(' ')), serverSetting: () => undefined, taskGroups: null, activeSessions: new Map(),
      deliver: {
        peerReachable: (cid) => live.has(cid),
        liveForWake: (cid) => !away(cid) && (local.has(cid) || (live.has(cid) && !ended.has(cid))),
        unreachableOf: (cid) => away(cid),
        machineAwayOf: (hid) => (hostsDown.has(hid) ? { since: hostsDown.get(hid), held: 1 } : null),   // the ladder's: away, or a held wake still owed its word
        machineNameOf: (hid) => (hid === 'h-b' ? 'laptop-b' : String(hid)),
        deliverToConversation: async (cid, text, opts) => { if (opts && opts.retry) metas.push({ cid, meta: opts.retry.meta }); const u = away(cid); if (u) return { ok: false, lane: 'remote-message', hostId: u.hostId, reason: 'the machine did not answer within 6000 ms', notRunning: true, unreachable: true, since: u.since }; if (down.has(cid)) return { ok: true, lane: 'remote-message', hostId: down.get(cid) }; return ended.has(cid) ? { ok: false, lane: 'remote-message', hostId: 'h-paired', reason: 'no live inbox for this conversation on that machine', notRunning: true, remoteEnded: true } : live.has(cid) ? { ok: true, lane: 'message' } : local.has(cid) ? { ok: false, parked: true, reason: 'busy', phase: 'mid-turn', busy: true } : AWAY; },
      } });
    W.jm.init();   // row B-1ec1 slice E: the suites' form of the start
    return { dir, W, jm: W.jm, todos, logs, live, local, ended, metas, down, hostsDown, clock, stop: () => { W.shutdown?.(); todos.stop(); } };
  };
  const owner = (cid) => ({ conversation: { backend: 'claude', id: cid }, sessionId: 's-' + cid, sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] });
  const task = (R, id, name, cid, extra = {}) => { const j = { id, kind: 'task', name, note: '', state: 'failed', desiredUp: false, owner: owner(cid), access: { view: 'group', control: 'session' }, runs: [{ startedAt: Date.now() - 60e3, endedAt: Date.now(), exit: 1, cause: 'error', lastLine: 'Error: frame 7 failed to render' }], notifyLog: [], ...extra }; R.jm.jobs.set(id, j); return j; };
  const schedule = (R, id, name, cid) => { const c = { id, kind: 'cron', name, state: 'scheduled', owner: owner(cid), access: { view: 'group', control: 'session' }, runs: [], notifyLog: [] }; R.jm.jobs.set(id, c); return c; };
  const failOf = (R, j, what = 'failed exit=1 error (1m)', extra = {}) => R.jm._notifyOwner(j, { what, wake: 'result', ...extra });
  const awayItems = (R, cid) => { const s = R.todos.snapshot(); return [...s.open, ...s.resolved].filter((i) => i.sessionKey === `claude:${cid}` && i.jobFact === 'away-failed'); };
  const waitItems = (R, cid) => { const s = R.todos.snapshot(); return [...s.open, ...s.resolved].filter((i) => i.itemKey === `jobs-wake-waiting:${cid}`); };
  const inboxLines = (j) => (j.notifyLog || []).filter((l) => l.lane === 'user-inbox' && l.copy === 'away-failed').length;
  const cidOf = (n) => `e2e00000-0000-4000-8000-${String(n).padStart(12, '0')}`;

  // ── THE MEASURE FIRST (主开发 r327; the round's MUST 3: on the shape production has) — jobs-triage-fixture.mjs, the owner's measured instance
  //    (248 task records, 36 failed one-shots over five days): the failures it journals as STASHED for an owner that was not running
  {
    const R = rig('away-measure'), NOW = Date.now(), D = 86400e3, fx = makeFixture(NOW);
    const away = fx.failedRows.filter((r) => r.kind === 'stash').map((r) => fx.jobs.find((x) => x.id === r.id));
    for (const j of away) { R.jm.jobs.set(j.id, { ...j, notifyLog: [] }); failOf(R, R.jm.jobs.get(j.id)); }
    await settle(() => SESSIONS.reduce((n, s) => n + awayItems(R, s.conversationId).length, 0) >= away.length);
    const all = SESSIONS.flatMap((s) => awayItems(R, s.conversationId));
    const perDay = {}; for (const j of away) { const d = Math.floor((NOW - j.runs[0].endedAt) / D); perDay[d] = (perDay[d] || 0) + 1; }
    const busiest = Math.max(...Object.values(perDay));
    okP(away.length === 6 && all.length === 6 && new Set(all.map((i) => i.jobId)).size === 6 && busiest === 2,
      'MEASURED: on the fixture\'s five days (36 failed, 6 of them stashed for an owner that was not running) it files 6 items — one a job, at most 2 a day',
      { failed: fx.failedRows.length, stashedForAnAwayOwner: away.length, itemsFiled: all.length, perDayByAge: perDay, busiestDay: busiest });
    // A SCHEDULE THAT FAILS EVERY MINUTE FOR A DAY, as the engine runs one: ONE persistent child a schedule (src/jobs.js, the cron fire
    // reuses `cronParent`'s child), the same words every time ⇒ after the first, every failure goes through the 10-minute duplicate branch
    const C = cidOf(0xc001), cron = schedule(R, 'jb-cron-min', 'sync-every-minute', C), child = task(R, 'jb-cron-min-run', 'sync-every-minute run', C, { cronParent: cron.id });
    failOf(R, child);
    await settle(() => !!cron.awayFail && awayItems(R, C).length === 1);   // the first failure's answer is back (a minute apart in life)
    for (let k = 1; k < 1440; k++) failOf(R, child);
    await settle(() => (cron.awayFail && cron.awayFail.count) === 1440);
    const ci = awayItems(R, C), dup = (child.notifyLog || []).filter((l) => l.lane === 'suppressed').length;
    okP(ci.length === 1 && ci[0].jobId === cron.id && cron.awayFail.count === 1440 && ci[0].i18n.text.params.count === '1440' && child.lastNotify && child.lastNotify.lane === 'suppressed',
      'MEASURED: ONE child failing every minute for a day (1440 failures, the same words — the duplicate window\'s branch after the first) ⇒ ONE item under the schedule, its count 1440 — never once a failure',
      { failures: 1440, items: ci.length, jobId: ci[0] && ci[0].jobId, count: cron.awayFail && cron.awayFail.count, itemCount: ci[0] && ci[0].i18n.text.params.count, lastLane: child.lastNotify && child.lastNotify.lane, journalKeepsLast: dup });
    R.stop();
  }

  // ── THE LEGS ──
  const A = cidOf(0xd001), B = cidOf(0xd002);
  const R = rig('away-legs');
  const j1 = task(R, 'jb-away-1', 'render-7', A);
  failOf(R, j1);
  await settle(() => awayItems(R, A).length === 1);
  let it = awayItems(R, A)[0];
  okP(!!it && it.origin === 'jobs' && it.jobId === j1.id && it.sessionKey === `claude:${A}` && it.status === 'open' && it.urgency === 'normal'
      && /^Background job render-7 failed while its conversation was not running — exit 1 \(error\); failures since .+: 1$/.test(it.text) && it.i18n.text.key === JM_MODEL.FOR_YOU_WORDS['away-failed']
      && JM_MODEL.RUN_CAUSES.includes(it.i18n.text.params.cause) && it.i18n.text.params.since && it.i18n.text.params.since.at === j1.awayFail.since && inboxLines(j1) === 1,
    'ONE failure while the owner is away ⇒ ONE For-you item BY NAME under the owner conversation: the job, what failed (its exit and a cause of the CLOSED set — never the run\'s output), since when, the count; its jobId is For you\'s door to the job\'s row and log',
    { text: it && it.text, jobId: it && it.jobId, sessionKey: it && it.sessionKey, cause: it && it.i18n.text.params.cause, causeSet: JM_MODEL.RUN_CAUSES, since: it && it.i18n.text.params.since, journal: inboxLines(j1) });
  // MUST 2 (ruled): one away failure ⇒ ONE item — the conversation's «notices are waiting» leaves out a notice said by name; other notices still file it
  const one = R.jm.sayWakeWaiting(A);
  okP(one === null && waitItems(R, A).length === 0 && awayItems(R, A).length === 1,
    'MUST 2: ONE away failure ⇒ exactly ONE item under the owner (the named one) — the per-conversation «Background Work notices are waiting» is not filed for it',
    { conversationItem: one, waitItems: waitItems(R, A).length, named: awayItems(R, A).length });
  R.jm._stashNotif(A, task(R, 'jb-away-ok', 'export', A, { state: 'done' }), { what: 'done exit=0 ok (1m)' }, 'no live inbox', { held: { kind: 'not-running' } });
  const other = R.jm.sayWakeWaiting(A);
  okP(!!other && waitItems(R, A).length === 1 && waitItems(R, A)[0].i18n.detail.length === 2 && /hands over what it has not sent yet /.test(waitItems(R, A)[0].i18n.detail[0].key) && /not sent again by itself: it goes with your next message/.test(waitItems(R, A)[0].i18n.detail[1].key), '…while ANOTHER notice (a success) waiting for the same away conversation still files it, as today; it says what becomes of one that was sent and got no answer', { conversationItem: other, waitItems: waitItems(R, A).length });
  failOf(R, j1);   // the SAME words within ten minutes: the duplicate the floor suppresses — still a failure, COUNTED
  failOf(R, j1, 'failed exit=2 error (1m)');   // other words inside the 30 s floor: stashed, counted
  await settle(() => j1.awayFail.count === 3 && /: 3$/.test((awayItems(R, A)[0] || {}).text || ''));
  it = awayItems(R, A)[0];
  okP(awayItems(R, A).length === 1 && j1.awayFail.count === 3 && /: 3$/.test(it.text) && it.status === 'open',
    'two more failures (one the window suppresses as a duplicate, one inside the 30 s floor) RENEW the one item — its count 3, never three items',
    { items: awayItems(R, A).length, count: j1.awayFail.count, text: it.text });
  // MUST 1: a conversation that RUNS but takes no message mid-turn (no peer lane) is LIVE — never «was not running», on any road
  {
    const L = cidOf(0xe001); R.local.add(L);
    const ja = task(R, 'jb-local-a', 'build-a', L), jb = task(R, 'jb-local-b', 'build-b', L);
    failOf(R, ja);   // the ladder parks it for retry (a live pid): the 30 s floor is stamped
    await settle(() => R.metas.some((m) => m.meta && m.meta.jobId === ja.id));
    failOf(R, jb);   // inside the floor: the floor's road
    const am = (R.metas.find((m) => m.meta && m.meta.jobId === ja.id) || {}).meta;
    okP(awayItems(R, L).length === 0 && !ja.awayFail && !jb.awayFail && (jb.notifyLog || []).some((l) => l.lane === 'stash'),
      'MUST 1: a LIVE local conversation with no peer lane — two failures within 30 s (the ladder parks the first, the floor stashes the second) ⇒ NO item: «not running» is the park\'s own verdict (liveForWake) on every road',
      { items: awayItems(R, L).length, firstParked: (ja.notifyLog || []).map((l) => l.lane), secondFloored: (jb.notifyLog || []).map((l) => l.lane) });
    // round item 10: the retry park carries the failure's OWN facts (its fall files THOSE)
    okP(!!am && am.ev && am.ev.away && am.ev.away.exit === 1 && am.ev.away.cause === 'error', 'the retry park\'s record carries the failure\'s own facts (exit 1, cause error) for its fall', am && am.ev);
    const E = cidOf(0xe002), je = task(R, 'jb-away-e', 'render-e', E);
    failOf(R, je);
    await settle(() => awayItems(R, E).length === 1);
    R.local.add(E);   // the owner runs again (resumed in a terminal: no peer lane)
    failOf(R, je); failOf(R, je, 'failed exit=4 error (1m)');   // the duplicate window's count, the floor's road
    okP(je.awayFail.count === 1 && /: 1$/.test(awayItems(R, E)[0].text),
      'MUST 1: once the owner RUNS again, a failure renews nothing — neither the duplicate window\'s count nor the floor (count stays 1)', { count: je.awayFail.count, text: awayItems(R, E)[0].text });
    R.local.delete(E);
    // the seam with B-95fc (主开发 r537): a PAIRED owner whose machine said it ended there is not live — for the park AND the named item
    const X = cidOf(0xe003), jx = task(R, 'jb-away-x', 'render-x', X);
    R.live.add(X); R.ended.add(X);
    failOf(R, jx);
    await settle(() => awayItems(R, X).length === 1);
    okP(awayItems(R, X).length === 1 && jx.awayFail && jx.awayFail.count === 1,
      'the seam (r537): a reachable PAIRED owner whose machine said the conversation ended there (remoteEnded) counts as NOT running — the named item is filed, as the park parks its wake', { items: awayItems(R, X).map((i) => i.text) });
    R.live.delete(X); R.ended.delete(X);
  }
  // a SCHEDULE's identity is the schedule: three runs of one cron ⇒ ONE item under the cron's id
  const cr = schedule(R, 'jb-away-cron', 'nightly-export', B);
  for (const k of [1, 2, 3]) failOf(R, task(R, 'jb-away-run-' + k, 'nightly-export run', B, { cronParent: cr.id }), `failed exit=${k} error (1m)`);
  await settle(() => (cr.awayFail && cr.awayFail.count) === 3);
  const bi = awayItems(R, B);
  okP(bi.length === 1 && bi[0].jobId === cr.id && cr.awayFail.count === 3 && /^Background job nightly-export failed/.test(bi[0].text),
    'three failed runs of ONE schedule ⇒ ONE item under the SCHEDULE, count 3', { items: bi.map((i) => ({ jobId: i.jobId, text: i.text })), count: cr.awayFail && cr.awayFail.count });
  // a PERSON closes it: the episode's later failures are counted, never reopen it, and journal nothing
  R.todos.setStatus(it.id, 'dismissed');
  const linesBefore = inboxLines(j1);
  failOf(R, j1, 'failed exit=3 error (1m)');
  await settle(() => j1.awayFail.count === 4);
  okP(j1.awayFail.count === 4 && R.todos.get(it.id).status === 'dismissed' && inboxLines(j1) === linesBefore && awayItems(R, A).length === 1,
    'a person CLOSED it: the next failure is counted (4) and the item STAYS closed — the dismissal stands for the episode, no journal line a failure',
    { count: j1.awayFail.count, status: R.todos.get(it.id).status, journalBefore: linesBefore, journalAfter: inboxLines(j1) });
  // the owner RECEIVES its notices (the drain) ⇒ the episode ends; the item closes because ITS notice was handed over
  const bItem = bi[0];
  R.jm.drainNotifs(B);
  okP(R.todos.get(bItem.id).status === 'done' && !cr.awayFail,
    'the owner conversation RECEIVED its notices (drained) ⇒ the episode ends: the item done (by the agent), the record\'s count gone', { status: R.todos.get(bItem.id).status, awayFail: cr.awayFail || null });
  failOf(R, task(R, 'jb-away-run-4', 'nightly-export run', B, { cronParent: cr.id }), 'failed exit=4 error (1m)');
  await settle(() => R.todos.get(bItem.id).status === 'open');
  okP(R.todos.get(bItem.id).status === 'open' && cr.awayFail.count === 1 && /: 1$/.test(R.todos.get(bItem.id).text),
    '…and away again, the next failure files it anew (open, count 1)', { status: R.todos.get(bItem.id).status, count: cr.awayFail.count });
  // round 6: a notice pushed out of the 30-entry stash was never handed to the agent — the drain ends the episode, the ITEM stays for the person
  {
    const K = cidOf(0xf001), jk = task(R, 'jb-away-k', 'render-k', K);
    failOf(R, jk);
    await settle(() => awayItems(R, K).length === 1);
    for (let k = 0; k < 30; k++) R.jm._stashNotif(K, task(R, 'jb-k-other-' + k, 'other-' + k, K, { state: 'done' }), { what: 'done ' + k }, 'no live inbox', { held: { kind: 'not-running' } });
    const stillThere = (R.jm.pendingNotifs.get(K) || []).some((n) => n.jobId === jk.id);
    R.jm.drainNotifs(K);
    okP(!stillThere && !jk.awayFail && awayItems(R, K)[0].status === 'open',
      'round 6: its notice FELL OFF the 30-entry stash (never handed to the agent) — the owner\'s drain ends the episode, the item STAYS open for the person', { inStashAtDrain: stillThere, awayFail: jk.awayFail || null, status: awayItems(R, K)[0].status });
  }
  // round 13: a stale closed item of an earlier episode + a first filing the store REFUSED (full) never silence the episode
  {
    const M2 = cidOf(0xf002), jm2 = task(R, 'jb-away-m', 'render-m', M2);
    failOf(R, jm2);
    await settle(() => awayItems(R, M2).length === 1);
    R.jm.drainNotifs(M2);   // the earlier episode's item: closed (done)
    const asks = []; for (let k = 0; k < 20; k++) asks.push(R.todos.add(`claude:${M2}`, { text: 'an ask ' + k, origin: 'agent' }).id);   // the owner's 20-open cap
    failOf(R, jm2, 'failed exit=5 error (1m)');
    await settle(() => !!jm2.awayFail);
    const refused = jm2.awayFail.filed === false && awayItems(R, M2)[0].status === 'done';
    for (const id of asks) R.todos.setStatus(id, 'done');
    failOf(R, jm2, 'failed exit=6 error (1m)');
    await settle(() => awayItems(R, M2)[0].status === 'open');
    okP(refused && awayItems(R, M2)[0].status === 'open' && jm2.awayFail.filed === true,
      'round 13: the episode\'s FIRST filing refused (For you full) beside a stale closed item — the next failure files it (open), never a renewal the stale item keeps closed', { refusedFirst: refused, status: awayItems(R, M2)[0].status, count: jm2.awayFail.count });
  }
  // what the person was ALREADY told by name is not said twice; a live owner, a success: nothing
  const jp = task(R, 'jb-away-park', 'db-sync', A), jl = task(R, 'jb-away-live', 'live-one', B), jd = task(R, 'jb-away-done', 'ok-one', A, { state: 'done' });
  failOf(R, jp, 'parked after 5 crashes (exit 1) — start it again once fixed', { personTold: true });
  R.live.add(B); failOf(R, jl); failOf(R, jd, 'done exit=0 ok (1m)');
  await settle(() => (jl.notifyLog || []).length > 0 && (jp.notifyLog || []).length > 0 && (jd.notifyLog || []).length > 0);
  okP(!jp.awayFail && !jl.awayFail && !jd.awayFail && !awayItems(R, A).some((i) => i.jobId === jp.id || i.jobId === jd.id) && !awayItems(R, B).some((i) => i.jobId === jl.id),
    'not said: a failure the person was already told by name (personTold), a failure its LIVE owner received, a success', { park: !!jp.awayFail, live: !!jl.awayFail, done: !!jd.awayFail });
  R.live.delete(B);
  // round 9: the three ends that already said it by name carry the stamp (a stamp removed would say it twice)
  {
    const SRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
    const stamps = {
      memoryPark: SRC.includes("then vibespace-job start ${parent ? parent.id : job.id})`, wake: 'result', personTold: true });"),
      crashPark: SRC.includes("— start it again once fixed`, wake: 'result', personTold: true });"),
      notifyUserEnd: SRC.includes("this._notifyOwner(job, { what: evText, wake: 'result', ...this._setUrgent(job), ...(forYouEnd ? { personTold: true } : {}) });"),
    };
    okP(Object.values(stamps).every(Boolean), 'round 9: the memory park, the crash-loop park and a --notify-user end each stamp «the person was told» on the owner\'s notice', stamps);
  }
  // round 12: a failure parked for a LIVE owner that ENDED before it landed (the park's fall, not-running) is said with ITS OWN run's facts
  const jf = task(R, 'jb-away-fell', 'late-one', B, { state: 'done' });   // the schedule fired again since: its current run is a success
  R.jm._onRetryEvent('fell', B, { id: 'rt-fell-1', producer: 'jobs', firstAt: Date.now(), attempts: [{ reason: 'timeout' }], meta: { jobId: jf.id, jobName: 'late-one', ev: { what: 'failed exit=7 timeout (9m)', at: Date.now(), away: { exit: 7, cause: 'timeout' } }, subscriber: false } }, { kind: 'not-running' });
  await settle(() => awayItems(R, B).some((i) => i.jobId === jf.id));
  const fi = awayItems(R, B).find((i) => i.jobId === jf.id);
  okP(!!fi && fi.status === 'open' && fi.i18n.text.params.exit === '7' && fi.i18n.text.params.cause === 'timeout',
    'round 12: a failure parked for a live owner that ENDED before it landed is said — with the PARK\'S facts (exit 7, timeout), never the run a later fire left', { text: fi && fi.text });
  // follow-up (4): a carried fall uses ONLY what it carried — a carried cause of none is «unknown», never the job's CURRENT run's cause
  const jf2 = task(R, 'jb-away-fell2', 'late-two', B, { state: 'done', runs: [{ startedAt: Date.now() - 60e3, endedAt: Date.now(), exit: 0, cause: 'ok' }] });
  R.jm._onRetryEvent('fell', B, { id: 'rt-fell-2', producer: 'jobs', firstAt: Date.now(), attempts: [{ reason: 'timeout' }], meta: { jobId: jf2.id, jobName: 'late-two', ev: { what: 'failed exit=7 (9m)', at: Date.now(), away: { exit: 7, cause: null } }, subscriber: false } }, { kind: 'not-running' });
  await settle(() => awayItems(R, B).some((i) => i.jobId === jf2.id));
  const fi2 = awayItems(R, B).find((i) => i.jobId === jf2.id);
  okP(!!fi2 && fi2.i18n.text.params.exit === '7' && fi2.i18n.text.params.cause === 'unknown',
    'follow-up (4): a park\'s fall that carried NO cause says «unknown» — never the next fire\'s «ok» beside the carried exit 7', { exit: fi2 && fi2.i18n.text.params.exit, cause: fi2 && fi2.i18n.text.params.cause, currentRun: jf2.runs[0].cause });
  // follow-up (1): after a person CLOSED the named item, the next away failure (the ladder's road, kept closed) is still the named one —
  // the conversation's «notices are waiting» is not filed for the failure the person just dismissed
  {
    const P = cidOf(0xf101), jq = task(R, 'jb-away-p', 'render-p', P);
    failOf(R, jq);
    await settle(() => awayItems(R, P).length === 1);
    R.todos.setStatus(awayItems(R, P)[0].id, 'dismissed');
    R.jm._notifyRate.delete(P);   // more than 30 s and 10 min after the post: the next failure takes the LADDER's road again
    failOf(R, jq, 'failed exit=8 error (1m)');
    await settle(() => jq.awayFail.count === 2 && (R.jm.pendingNotifs.get(P) || []).length === 2);
    const said = R.jm.sayWakeWaiting(P);
    okP(said === null && waitItems(R, P).length === 0 && awayItems(R, P)[0].status === 'dismissed' && jq.awayFail.count === 2,
      'follow-up (1): the person CLOSED the named item; the next away failure (kept closed) files NO «notices are waiting» for it — the dismissal stands for both items',
      { conversationItem: said, waitItems: waitItems(R, P).length, named: awayItems(R, P)[0].status, count: jq.awayFail.count });
  }
  R.stop();
  // round 5: For you HELD UNREAD — the first filing WAITS for the read, never lost
  {
    const H = rig('away-held'), C5 = cidOf(0xf005), jh = task(H, 'jb-away-held', 'render-h', C5);
    H.todos._holdUnread({ code: 'EIO', why: 'a test hold' });
    const waiters0 = H.todos._readWaiters.length;
    failOf(H, jh);
    await settle(() => (jh.notifyLog || []).some((l) => l.lane === 'user-inbox'));
    failOf(H, jh); failOf(H, jh, 'failed exit=3 error (1m)');   // the duplicate's count and a floored one, still held
    await settle(() => jh.awayFail.count === 3);
    const waitersAdded = H.todos._readWaiters.length - waiters0, heldLines = (jh.notifyLog || []).filter((l) => l.lane === 'user-inbox' && l.copy === 'away-failed');
    okP(waitersAdded === 1 && heldLines.length === 3 && heldLines.every((l) => l.ok === null && l.held === true) && jh.forYouLast['away-failed'].ok === null,
      'follow-up (2)(3): three away failures while For you is held ⇒ ONE waiter (a job and a copy, the latest words win), and each journalled as WAITING (never a refusal)',
      { waitersAdded, heldLines: heldLines.map((l) => ({ ok: l.ok, held: l.held })), forYouLast: jh.forYouLast['away-failed'] });
    const whileHeld = awayItems(H, C5).length;
    for (let k = 0; k < 4 && H.todos.isHeldUnread(); k++) await H.todos.readAgain();
    await settle(() => awayItems(H, C5).length === 1);
    const landed = (jh.notifyLog || []).filter((l) => l.lane === 'user-inbox' && l.copy === 'away-failed').pop();
    okP(whileHeld === 0 && !H.todos.isHeldUnread() && awayItems(H, C5).length === 1 && awayItems(H, C5)[0].status === 'open' && /: 3$/.test(awayItems(H, C5)[0].text) && landed && landed.ok === true,
      'round 5 + follow-up (3): nothing filed while held; ONE item filed AT THE READ with the latest count (3), and the Delivery log says it landed', { whileHeld, lifted: !H.todos.isHeldUnread(), after: awayItems(H, C5).map((i) => i.text), lastLine: landed && { ok: landed.ok, copy: landed.copy } });
    H.stop();
  }

  // ── RED CONTROLS: anchored copies of the ENGINE, loaded by the REAL wiring file (a fresh instance of it reading the copy's JobManager —
  //    the For-you store hands its filer key only to src/server/jobs-wiring.js itself, so a copy of the wiring could file nothing) ──
  const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const MC = mutantCopies('jobs-triage-2566', ROOT);
  const WIRING_PATH = path.join(ROOT, 'src/server/jobs-wiring.js'), JOBS_PATH = path.join(ROOT, 'src/jobs.js');
  const wiringWith = (jobsSrc, tag) => {
    const mut = MC.load('src/jobs.js', jobsSrc, tag), keepW = require.cache[WIRING_PATH], keepJ = require.cache[JOBS_PATH];
    try { delete require.cache[WIRING_PATH]; require.cache[JOBS_PATH] = { id: JOBS_PATH, filename: JOBS_PATH, loaded: true, exports: mut, children: [], paths: [] }; return require(WIRING_PATH); }
    finally { if (keepW) require.cache[WIRING_PATH] = keepW; else delete require.cache[WIRING_PATH]; if (keepJ) require.cache[JOBS_PATH] = keepJ; else delete require.cache[JOBS_PATH]; }
  };
  {
    const R1 = rig('away-red-hook', wiringWith(anchored(JSRC, "        if (r && r.notRunning === true && r.unreachable !== true && !subscriber) this._awayFailure(cid, job, ev, this._lastStashed(cid, job));   // B-2566: …and a FAILURE reaches a person by name\n", '', 'b2566-no-hook'), 'b2566-no-hook'));
    const x = task(R1, 'jb-red-1', 'render-7', A);
    failOf(R1, x);
    await settle(() => (x.notifyLog || []).some((l) => l.lane === 'stash'));
    const silent = awayItems(R1, A).length === 0;
    failOf(R1, x, 'failed exit=2 error (1m)');   // the floor's own hook is still in the copy: it CAN file (the control is not vacuous)
    await settle(() => awayItems(R1, A).length === 1);
    okP(silent && awayItems(R1, A).length === 1,
      'RED CONTROL: the ladder\'s hook removed (a copy of the engine) ⇒ the first failure is only STASHED, no person hears it (the first leg would be red); the floor\'s hook in the same copy files the second (the rig files)',
      { firstSilent: silent, afterSecond: awayItems(R1, A).length });
    R1.stop();
  }
  {
    const R2 = rig('away-red-verdict', wiringWith(anchored(JSRC, "    if (this._ownerLive(cid)) return null;   // round wem0s6k1d MUST 1 + 主开发 r537: THE ONE VERDICT, the park's own «live» (_ownerLive), at every road that files or renews\n", '', 'b2566-no-verdict'), 'b2566-no-verdict'));
    const L = cidOf(0xe101); R2.local.add(L);
    const ya = task(R2, 'jb-red-la', 'build-a', L), yb = task(R2, 'jb-red-lb', 'build-b', L);
    failOf(R2, ya);
    await settle(() => (ya.notifyLog || []).length > 0);
    failOf(R2, yb);
    await settle(() => awayItems(R2, L).length === 1);
    okP(awayItems(R2, L).length === 1, 'RED CONTROL: the one verdict removed (a copy of the engine) ⇒ the floor files «was not running» for a LIVE local conversation — the MUST 1 leg would be red', { items: awayItems(R2, L).map((i) => i.jobId) });
    const E2 = cidOf(0xe102), ye = task(R2, 'jb-red-e', 'render-e', E2);
    failOf(R2, ye);
    await settle(() => awayItems(R2, E2).length === 1);
    R2.local.add(E2); failOf(R2, ye);   // the owner runs again; the duplicate window's count
    okP(ye.awayFail.count === 2, '…and the same copy RENEWS through the duplicate window for an owner that runs again (count 2) — the «count stays 1» leg would be red', { count: ye.awayFail.count });
    R2.stop();
  }
  {
    const R3 = rig('away-red-cron', wiringWith(anchored(JSRC, '    const rec = (job.cronParent && this.jobs.get(job.cronParent)) || job;\n    const run = (job.runs', '    const rec = job;\n    const run = (job.runs', 'b2566-run-identity'), 'b2566-run-identity'));
    const c2 = schedule(R3, 'jb-red-cron', 'nightly-export', B);
    for (const k of [1, 2, 3]) failOf(R3, task(R3, 'jb-red-run-' + k, 'nightly-export run', B, { cronParent: c2.id }), `failed exit=${k} error (1m)`);
    await settle(() => awayItems(R3, B).length === 3);
    okP(awayItems(R3, B).length === 3, 'RED CONTROL: a run\'s own id as the identity (a copy of the engine) ⇒ THREE items for one schedule — the schedule leg would be red', { items: awayItems(R3, B).map((i) => i.jobId) });
    R3.stop();
  }
  {
    const R4 = rig('away-red-reopen', wiringWith(anchored(JSRC, 'renew: !!ep && ep.filed !== false }));', 'renew: false }));', 'b2566-reopens'), 'b2566-reopens'));
    const y = task(R4, 'jb-red-2', 'render-7', A);
    failOf(R4, y);
    await settle(() => awayItems(R4, A).length === 1);
    const yi = awayItems(R4, A)[0];
    if (yi) R4.todos.setStatus(yi.id, 'dismissed');
    failOf(R4, y, 'failed exit=3 error (1m)');
    await settle(() => !!yi && R4.todos.get(yi.id).status === 'open');
    okP(!!yi && R4.todos.get(yi.id).status === 'open', 'RED CONTROL: the renewal sent as a new filing (a copy of the engine) ⇒ the item a person CLOSED reopens at the next failure — the dismissal leg would be red', { filed: !!yi, status: yi && R4.todos.get(yi.id).status });
    R4.stop();
  }
  {
    const R5 = rig('away-red-twice', wiringWith(anchored(JSRC, ' && !(this._namedAway && this._namedAway.has(n))', '', 'b2566-said-twice'), 'b2566-said-twice'));
    const G = cidOf(0xe201), z = task(R5, 'jb-red-g', 'render-g', G);
    failOf(R5, z);
    await settle(() => awayItems(R5, G).length === 1);
    const cz = R5.jm.sayWakeWaiting(G);
    okP(!!cz && waitItems(R5, G).length === 1 && awayItems(R5, G).length === 1, 'RED CONTROL: the named notice counted for the conversation\'s item too (a copy of the engine) ⇒ TWO items for one away failure — the MUST 2 leg would be red', { conversationItem: !!cz, named: awayItems(R5, G).length });
    R5.stop();
  }
  {
    // a SECOND spelling of «is the owner live» (the reach alone, as the first shape had it) misses the paired owner its machine said ended
    const R8 = rig('away-red-reach', wiringWith(anchored(JSRC, '    if (this._ownerLive(cid)) return null;', '    if (this.d.peerReachable && this.d.peerReachable(cid)) return null;', 'b2566-reach-only'), 'b2566-reach-only'));
    const X2 = cidOf(0xe501), jx2 = task(R8, 'jb-red-x', 'render-x', X2);
    R8.live.add(X2); R8.ended.add(X2);
    failOf(R8, jx2);
    await settle(() => (jx2.notifyLog || []).some((l) => l.lane === 'stash'));
    okP(awayItems(R8, X2).length === 0 && (jx2.notifyLog || []).some((l) => l.lane === 'stash'),
      'RED CONTROL: the verdict spelt as the reach alone (a copy of the engine) ⇒ the paired owner its machine said ended is NOT said — the seam leg would be red', { items: awayItems(R8, X2).length, journal: (jx2.notifyLog || []).map((l) => l.lane) });
    R8.stop();
  }
  {
    const R7 = rig('away-red-kept', wiringWith(anchored(JSRC, '    if ((filed || (v && v.kept === true)) && entry) (this._namedAway', '    if (filed && entry) (this._namedAway', 'b2566-kept-unmarked'), 'b2566-kept-unmarked'));   // stale-pins: kept (the control writes the pre-follow-up line back)
    const P2 = cidOf(0xe401), w = task(R7, 'jb-red-p', 'render-p', P2);
    failOf(R7, w);
    await settle(() => awayItems(R7, P2).length === 1);
    R7.todos.setStatus(awayItems(R7, P2)[0].id, 'dismissed');
    R7.jm._notifyRate.delete(P2);
    failOf(R7, w, 'failed exit=8 error (1m)');
    await settle(() => (R7.jm.pendingNotifs.get(P2) || []).length === 2);
    const cw = R7.jm.sayWakeWaiting(P2);
    okP(!!cw && waitItems(R7, P2).length === 1, 'RED CONTROL: a kept renewal left unmarked (a copy of the engine) ⇒ «notices are waiting» is filed for the failure the person dismissed — the follow-up (1) leg would be red', { conversationItem: !!cw });
    R7.stop();
  }
  {
    const R6 = rig('away-red-drain', wiringWith(anchored(JSRC, "      try { this.d.resolveAwayFailed?.(rec.id, ids[0] || cid, ids.slice(1)); } catch (e) { this.d.log(`[jobs] ${rec.id}: the away-failure For-you item was not closed — ${e && e.message}`); }\n", '', 'b2566-drain-keeps'), 'b2566-drain-keeps'));
    const Q = cidOf(0xe301), q = task(R6, 'jb-red-q', 'render-q', Q);
    failOf(R6, q);
    await settle(() => awayItems(R6, Q).length === 1);
    R6.jm.drainNotifs(Q);
    okP(awayItems(R6, Q)[0].status === 'open' && !q.awayFail, 'RED CONTROL: the drain\'s close removed (a copy of the engine) ⇒ the item stays OPEN after the owner received its notice — the drain leg would be red', { status: awayItems(R6, Q)[0].status });
    R6.stop();
  }

  // ── B-2566's REMAINDER (主开发 r1147 / r1149): A PAIRED MACHINE THAT CANNOT BE REACHED. ONE For-you item a MACHINE an outage — never one
  //    a conversation, a job or a retry; only once it has been silent an hour (JM_MODEL.MACHINE_AWAY_GRACE_MS) AND something owed failed
  //    to go out after that; its count grows in place; a person's close stands for the outage; it goes by itself when the machine replies
  //    or nothing waits for it any more. The park's own «live» reads the same verdict (the rig's liveForWake) ──
  const machineItems = (R, hid = 'h-b') => { const s = R.todos.snapshot(); return [...s.open, ...s.resolved].filter((i) => i.itemKey === `jobs-machine-away:${hid}`); };
  const HOUR = 3600e3, owedAway = (R, c) => (R.jm.pendingNotifs.get(c) || []).filter((n) => n.held && n.held.kind === 'machine-away').length;
  const nudge = (R, c) => R.jm._notifyRate.delete(c);   // a minute apart in life: never the 30 s floor
  {
    // THE NUMBER (r1149 bound 2), a night replayed: laptop B silent for two hours; three of its conversations own jobs — an hourly schedule
    // failing every fire (its words differ by the hour: never the duplicate window), a nightly --notify-ok report, a build started at 21:30
    const R = rig('machine-night'), C1 = cidOf(0xf001), C2 = cidOf(0xf002), C3 = cidOf(0xf003), since = Date.now() - 2 * HOUR;
    for (const c of [C1, C2, C3]) R.down.set(c, 'h-b');
    R.hostsDown.set('h-b', since);
    R.clock.skew = -90 * 60e3;   // the store's clock: the item is filed 90 minutes ago — inside this outage (silent since two hours)
    const cron = schedule(R, 'jb-n-cron', 'sync-hourly', C1), child = task(R, 'jb-n-cron-run', 'sync-hourly run', C1, { cronParent: cron.id });
    const report = task(R, 'jb-n-report', 'nightly-report', C2, { state: 'done' }), build = task(R, 'jb-n-build', 'build', C3, { state: 'done' });
    for (let h = 0; h < 10; h++) { nudge(R, C1); failOf(R, child, `failed exit=1 error (1m) — fire ${h}`); }
    nudge(R, C2); failOf(R, report, 'done exit=0 (4m)');
    nudge(R, C3); failOf(R, build, 'done exit=0 (38m)');
    await settle(() => { const x = machineItems(R)[0]; return !!x && x.i18n.text.params.n === '12'; });
    const m = machineItems(R), perJob = [C1, C2, C3].flatMap((c) => awayItems(R, c)), waits = [C1, C2, C3].map((c) => R.jm.sayWakeWaiting(c)), owed = [C1, C2, C3].map((c) => owedAway(R, c));
    const p = m[0] && m[0].i18n.text.params;
    okP(m.length === 1 && m[0].status === 'open' && m[0].sessionKey === 'jobs' && m[0].hostId === 'h-b' && p.n === '12' && p.convs === '3' && p.machine === 'laptop-b' && p.since && p.since.at === since
        && perJob.length === 0 && waits.every((x) => x === null) && owed.join() === '10,1,1' && JM_MODEL.MACHINE_AWAY_GRACE_MS === HOUR,
      'THE NUMBER, a night replayed: laptop B silent two hours, 12 results for its 3 conversations (10 hourly failures, a report, a build) ⇒ ONE item for the machine — no item a job, none a conversation («notices wait» says nothing)',
      { items: m.length, text: m[0] && m[0].text, params: p, perJobItems: perJob.length, noticesWait: waits, owedByConversation: owed, graceMs: JM_MODEL.MACHINE_AWAY_GRACE_MS });
    const detail = m[0] && m[0].i18n.detail && m[0].i18n.detail[0];
    okP(!!detail && /open \{machine\}/.test(detail.key) && /nothing is lost or billed/.test(detail.key) && detail.params.machine === 'laptop-b' && !m[0].action,
      'its words say what waits, why, and what a person can do — open the machine; nothing to press (no action: a button cannot open a laptop)', { detail, action: m[0] && m[0].action || null });
    // the count grows IN PLACE
    const id0 = m[0].id;
    nudge(R, C3); failOf(R, build, 'done exit=0 (39m) — rebuilt');
    await settle(() => machineItems(R)[0].i18n.text.params.n === '13');
    const grown = machineItems(R);
    okP(grown.length === 1 && grown[0].id === id0 && grown[0].status === 'open' && grown[0].i18n.text.params.n === '13',
      'one more result ⇒ the SAME item, its count 13 (in place — never a second item)', { items: grown.length, sameId: grown[0].id === id0, n: grown[0].i18n.text.params.n });
    // a person's close stands for the outage
    R.todos.setStatus(id0, 'dismissed');
    nudge(R, C2); failOf(R, report, 'done exit=0 (5m) — again');
    await settle(() => owedAway(R, C2) === 2);
    const kept = machineItems(R);
    okP(kept.length === 1 && kept[0].status === 'dismissed',
      'a person\'s close stands for the outage: a later result does not reopen it', { status: kept[0].status, owedC2: owedAway(R, C2) });
    // a NEW outage (silent again after a reply, 70 minutes ago) files again — the item was filed in the outage before (90 minutes ago
    // by the store's placed clock), the new silence began after it
    R.clock.skew = 0;
    R.hostsDown.set('h-b', Date.now() - 70 * 60e3);
    nudge(R, C2); failOf(R, report, 'done exit=0 (6m) — the next night');
    await settle(() => machineItems(R)[0].status === 'open');
    okP(machineItems(R).length === 1 && machineItems(R)[0].status === 'open', '…and the NEXT outage (silent since a later instant) files it again — one item a machine an outage', { status: machineItems(R)[0].status });
    R.stop();
  }
  {
    // the grace: a laptop shut for ten minutes says nothing — RED CONTROL: the grace removed (a copy of the engine) ⇒ it files at once
    const R = rig('machine-grace'), G = cidOf(0xf101);
    R.down.set(G, 'h-b'); R.hostsDown.set('h-b', Date.now() - 10 * 60e3);
    const g = task(R, 'jb-g', 'render-g', G);
    failOf(R, g);
    await settle(() => owedAway(R, G) === 1);
    const quiet = machineItems(R).length;
    const RG = rig('machine-grace-red', wiringWith(anchored(JSRC, '    if (!a || !w.n || now() - a.since < M.MACHINE_AWAY_GRACE_MS) return null;', '    if (!a || !w.n) return null;', 'b2566r-no-grace'), 'b2566r-no-grace'));
    RG.down.set(G, 'h-b'); RG.hostsDown.set('h-b', Date.now() - 10 * 60e3);
    const gr = task(RG, 'jb-g', 'render-g', G);
    failOf(RG, gr);
    await settle(() => machineItems(RG).length === 1);
    okP(quiet === 0 && owedAway(R, G) === 1 && machineItems(RG).length === 1,
      'THE GRACE: silent ten minutes ⇒ the result is kept (owed, machine-away) and NO item; RED CONTROL: the grace removed ⇒ an item at once', { itemsInGrace: quiet, owed: owedAway(R, G), redCopyItems: machineItems(RG).length });
    R.stop(); RG.stop();
  }
  {
    // bound 1: no item a JOB for an unreachable owner — RED CONTROL: both guards removed (a copy of the engine) ⇒ the per-job item comes back
    const R = rig('machine-perjob-red', wiringWith(anchored(anchored(JSRC,
      "        if (r && r.notRunning === true && r.unreachable !== true && !subscriber) this._awayFailure(", "        if (r && r.notRunning === true && !subscriber) this._awayFailure(", 'b2566r-hook'),   // stale-pins: kept (the red copy's text: the hook as it read before the guard)
      "    if (typeof this.d.ownerUnreachable === 'function' && this.d.ownerUnreachable(cid)) return null;", '', 'b2566r-verdict'), 'b2566r-perjob'));
    const U = cidOf(0xf201); R.down.set(U, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
    const u = task(R, 'jb-u', 'render-u', U);
    failOf(R, u);
    await settle(() => awayItems(R, U).length === 1);
    okP(awayItems(R, U).length === 1, 'RED CONTROL: the two guards removed (a copy of the engine) ⇒ an unreachable owner gets an item a JOB again — the number leg would be red', { perJob: awayItems(R, U).map((i) => i.jobId) });
    R.stop();
  }
  {
    // it goes BY ITSELF — when nothing waits for the machine any more (the results went out), and when the machine replies
    const R = rig('machine-settle'), S1 = cidOf(0xf301), S2 = cidOf(0xf302), since = Date.now() - 2 * HOUR;
    R.down.set(S1, 'h-b'); R.down.set(S2, 'h-b'); R.hostsDown.set('h-b', since);
    const a = task(R, 'jb-s1', 'render-s1', S1);
    failOf(R, a);
    await settle(() => machineItems(R).length === 1);
    R.jm.drainNotifs(S1);
    const gone = machineItems(R)[0];
    okP(gone.status === 'done' && gone.resolvedBy === 'agent' && owedAway(R, S1) === 0, 'nothing waits for the machine any more (its results went out) ⇒ the item goes by itself (done, by the agent)', { status: gone.status, by: gone.resolvedBy });
    R.hostsDown.set('h-b', since + 60e3);
    const b = task(R, 'jb-s2', 'render-s2', S2);
    nudge(R, S2); failOf(R, b);
    await settle(() => machineItems(R)[0].status === 'open');
    R.hostsDown.delete('h-b');   // the machine replies — a delivery lands there (S1's next result)
    nudge(R, S1); failOf(R, a, 'failed exit=3 error (1m)');
    await settle(() => machineItems(R)[0].status === 'done');
    okP(machineItems(R)[0].status === 'done' && owedAway(R, S2) === 1,
      '…and when the machine REPLIES (a delivery lands on it) the item goes, even while one result still waits for a conversation there (its own road carries it)', { status: machineItems(R)[0].status, stillOwedS2: owedAway(R, S2) });
    R.stop();
  }
  {
    // r1277 (3): THIS outage's start — results left from an EARLIER outage never make a 20-minute close file at once
    const R = rig('machine-old-entries'), O = cidOf(0xf401);
    R.down.set(O, 'h-b'); R.hostsDown.set('h-b', Date.now() - 3 * HOUR);
    const o = task(R, 'jb-o', 'render-o', O);
    failOf(R, o);
    await settle(() => machineItems(R).length === 1);
    R.todos.setStatus(machineItems(R)[0].id, 'done', 'agent');   // that outage is over (the machine replied; this result still waits there)
    R.hostsDown.set('h-b', Date.now() - 20 * 60e3);   // a new close, twenty minutes ago
    nudge(R, O); failOf(R, o, 'failed exit=4 error (1m)');
    await settle(() => owedAway(R, O) === 2);
    okP(owedAway(R, O) === 2 && machineItems(R)[0].status === 'done',
      'r1277 (3): an earlier outage\'s result still waiting + a NEW 20-minute close ⇒ nothing filed (the grace is THIS outage\'s, the ladder\'s own start)', { owed: owedAway(R, O), item: machineItems(R)[0].status });
    R.stop();
  }
  {
    // r1277 (2): results owed to a machine away are NOT counted again in the conversation's «notices wait» item — RED: the filter removed
    const twice = async (wmod, tag) => {
      const R = rig('machine-twice-' + tag, wmod), D = cidOf(0xf501);
      R.down.set(D, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
      failOf(R, task(R, 'jb-d', 'render-d', D));
      await settle(() => owedAway(R, D) === 1);
      (R.jm._stoppedThisRun || (R.jm._stoppedThisRun = new Set())).add(D);   // an earlier «not running» stash of this run
      const said = R.jm.sayWakeWaiting(D), n = waitItems(R, D).length;
      R.stop();
      return { said: !!said, waitItems: n };
    };
    const g = await twice(wiring, 'g');
    const r = await twice(wiringWith(anchored(JSRC, "n.held.kind !== 'rate-floor' && n.held.kind !== 'machine-away' && ", "n.held.kind !== 'rate-floor' && ", 'b2566r-twice'), 'b2566r-twice'), 'r');
    okP(g.said === false && g.waitItems === 0 && r.waitItems === 1, 'r1277 (2): a conversation\'s «notices wait» does not count the results its MACHINE\'s item counts — RED: the filter removed ⇒ said twice', { green: g, red: r });
  }
  {
    // r1277 (7): a person's close stands for the outage — the guard is the ENGINE's (its one filing, _fileMachineAway): RED: it removed (a
    // copy of the engine) ⇒ a later result REOPENS the item the person closed (a copy of the wiring cannot file at all: For you hands
    // origin 'jobs''s key to its one filer, src/server/jobs-wiring.js, by its own frame)
    const R = rig('machine-close-red', wiringWith(anchored(JSRC, "    if (closed && Number(since) > 0 && Number(closed) >= Number(since)) return null;   // a person closed it this outage: kept closed — an UNKNOWN start (0, after a restart) never closes it (r1730 (4))\n", '', 'b2566r-close-guard'), 'b2566r-close-guard')), P = cidOf(0xf601);
    R.down.set(P, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
    const pj = task(R, 'jb-p', 'render-p', P);
    failOf(R, pj);
    await settle(() => machineItems(R).length === 1);
    R.todos.setStatus(machineItems(R)[0].id, 'dismissed');
    nudge(R, P); failOf(R, pj, 'failed exit=5 error (1m)');
    await settle(() => machineItems(R)[0].status === 'open');
    okP(machineItems(R)[0].status === 'open', 'r1277 (7) RED CONTROL: the person-close guard removed (a copy of the engine) ⇒ a later result REOPENS the item the person closed — the close leg would be red', { status: machineItems(R)[0].status });
    R.stop();
  }
  {
    // r1397 (3): the machine gave its word (it ended there) and the resume line then REFUSED: its notices wait for the CONVERSATION now
    // (not-running — never «delivered when it replies» after it replied), «notices wait» counts them again, and the machine's item goes NOW
    const R = rig('machine-refused-resume'), E = cidOf(0xf901);
    R.down.set(E, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
    const ej = task(R, 'jb-e', 'render-e', E);
    failOf(R, ej);
    await settle(() => machineItems(R).length === 1);
    R.hostsDown.delete('h-b');   // the machine replied: the conversation ended there; the resume line refused (archived)
    R.jm._onRetryEvent('wake', E, { producer: 'jobs', meta: { jobId: 'jb-e' } }, { outcome: 'refused', code: 'archived', why: 'it is archived' });
    const kinds = (R.jm.pendingNotifs.get(E) || []).map((n) => n.held && n.held.kind);
    okP(kinds.join() === 'not-running' && machineItems(R)[0].status === 'done' && waitItems(R, E).length === 1,
      'r1397 (3): a refused resume after the machine\'s word ⇒ its notices are «not running» (the conversation\'s words, true), the machine\'s item goes AT ONCE, «notices wait» says them', { kinds, machineItem: machineItems(R)[0].status, noticesWait: waitItems(R, E).length });
    R.stop();
  }
  {
    // r1397 (1): a machine that CANNOT give its word (an older agent): the release's road ended the hold — the machine's item says WHY in
    // place, and goes only once its results went out (never on the link's return alone)
    const R = rig('machine-wordless'), K = cidOf(0xfa01), K2 = cidOf(0xfa02);
    R.down.set(K, 'h-b'); R.down.set(K2, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
    const kj = task(R, 'jb-k', 'render-k', K);
    failOf(R, kj);
    await settle(() => machineItems(R).length === 1);
    R.hostsDown.delete('h-b');   // its link is back; its agent is older — the ladder released the hold (agent_older)
    R.jm._onRetryEvent('wake', K, { producer: 'jobs', meta: { jobId: 'jb-k' } }, { outcome: 'running', code: 'agent_older', why: 'its device agent is older: update it — the words wait for its next turn' });
    // COPIES of what the item says NOW (the store hands its own objects: read later, they are what the drain made them)
    const said0 = machineItems(R)[0], said = { status: said0.status, text: said0.i18n.text.key, detail: said0.i18n.detail[0].key, items: machineItems(R).length };
    nudge(R, K2); failOf(R, task(R, 'jb-k2', 'render-k2', K2));   // a delivery lands on the machine: the link's word alone
    await settle(() => (R.jm.jobs.get('jb-k2').notifyLog || []).length > 0);
    const afterLanding = machineItems(R)[0].status;
    R.jm.drainNotifs(K);
    okP(/its agent is older and cannot say whether they run/.test(said.text) && said.status === 'open' && said.items === 1 && /Update VibeSpace’s device agent/.test(said.detail) && afterLanding === 'open' && machineItems(R)[0].status === 'done',
      'r1397 (1): a machine that cannot give its word — its item says WHY in place (its agent is older; update it), stays while its results wait (a landing on the machine is the link\'s word alone), and goes when they went out', { said, afterLanding, final: machineItems(R)[0].status });
    R.stop();
  }
  {
    // 主开发 r16352: a notice first held for its machine whose frame was then never answered for STILL WAITS — the machine's item counts it,
    // says that it goes out no more by itself, stands at a settle, and goes when it leaves. RED: skipped as any may-have-landed copy
    const sentLeg = async (tag, wmod) => {
      const R = rig('machine-sent-' + tag, wmod), S = cidOf(0xfa11), at = () => { const i = machineItems(R)[0]; return { status: i.status, n: i.i18n.text.params.n, lines: i.i18n.detail.length, last: i.i18n.detail.slice(-1)[0].key }; };
      R.down.set(S, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
      failOf(R, task(R, 'jb-s', 'render-s', S)); await settle(() => machineItems(R).length === 1);
      const held = at(); R.jm.noteUnanswered(S, R.jm.peekNotifs(S)); const marked = at();
      R.jm._machineAwaySettle(); const settled = at(); R.jm.drainNotifs(S); const left = at(); R.stop();
      return { held, marked, settled, left };
    };
    const g = await sentLeg('green', wiring), r = await sentLeg('red', wiringWith(anchored(JSRC, ' && (!e.held.maybeDelivered || e.held.unanswered === true); }', ' && !e.held.maybeDelivered; }', 'r16352-machine-skips-the-sent'), 'r16352-machine-skips-the-sent'));
    okP(g.held.lines === 1 && g.marked.status === 'open' && g.marked.n === '1' && g.marked.lines === 2 && /not sent again by itself/.test(g.marked.last) && g.settled.status === 'open' && g.left.status === 'done',
      'r16352: a notice held for its machine, then sent and never answered for, is still counted by the machine\'s item, which says so and goes when it leaves', g);
    okP(r.settled.status === 'done', 'RED CONTROL: skipped there (a copy of the engine) ⇒ the machine\'s item goes while that notice still waits', r);
  }
  {
    // r1730 (3): the wordless MARK belongs to a FILED item — a machine whose item was never filed (inside its grace) keeps none, so a
    // LATER ordinary outage of it files the plain «silent since» words. RED: the mark set for an unfiled machine (a copy of the engine)
    // — the mark alone, never a filing: the engine before r1730 (3)
    const later = async (wmod, tag) => {
      const R = rig('machine-wordless-unfiled-' + tag, wmod), V = cidOf(0xfb01);
      R.down.set(V, 'h-b'); R.hostsDown.set('h-b', Date.now() - 10 * 60e3);   // inside the grace: nothing filed
      failOf(R, task(R, 'jb-w1', 'render-w1', V));
      await settle(() => owedAway(R, V) === 1);
      const before = machineItems(R).length;
      R.hostsDown.delete('h-b');
      R.jm._onRetryEvent('wake', V, { producer: 'jobs', meta: { jobId: 'jb-w1' } }, { outcome: 'running', code: 'agent_older', why: 'its device agent is older: update it — the words wait for its next turn' });
      R.jm.drainNotifs(V);   // its results went out
      R.hostsDown.set('h-b', Date.now() - 2 * HOUR);   // a LATER, ordinary outage (its agent updated since)
      nudge(R, V); failOf(R, task(R, 'jb-w2', 'render-w2', V));
      await settle(() => machineItems(R).length === 1);
      const it = machineItems(R)[0];
      const out = { before, text: it && it.i18n.text.key, marked: !!(R.jm._machineWordlessOf && R.jm._machineWordlessOf.has('h-b')) };
      R.stop(); return out;
    };
    const g = await later(wiring, 'g');
    const r = await later(wiringWith(anchored(JSRC, "      if (!filed.has(hid)) continue;   // r1730 (3): the mark belongs to a FILED item — an unfiled one would give a LATER ordinary outage the wordless words\n", '      if (!filed.has(hid)) { (this._machineWordlessOf || (this._machineWordlessOf = new Map())).set(hid, code); continue; }\n', 'b2566r-mark-unfiled'), 'b2566r-mark-unfiled'), 'r');
    okP(g.before === 0 && /it has been silent since/.test(g.text || '') && r.marked === true && /go out without its word/.test(r.text || ''),
      'r1730 (3): a wordless release of a machine with NO item filed leaves no mark — a later ordinary outage files the «silent since» words; RED: the mark set anyway (a copy) ⇒ the later outage says «without its word»', { green: g, red: r });
  }
  {
    // r1730 (4): after a RESTART an older agent's machine (its link online: the ladder names no outage start) still gets its wordless
    // words filed — an UNKNOWN start (0) never closes the item. RED: the zero let close it (a copy of the engine)
    const restart = (wmod, tag) => {
      const R = rig('machine-wordless-restart-' + tag, wmod);
      R.jm.d.machineAwayClosedAt = () => Date.now() - 3 * HOUR;   // the store answers: a person closed an older outage's item
      const v = R.jm._fileMachineAway('h-b', { n: 2, convs: 1 }, 0, 'agent_older');
      const it = machineItems(R)[0];
      const out = { filed: !!v, text: it && it.i18n.text.key };
      R.stop(); return out;
    };
    const g = restart(wiring, 'g');
    const r = restart(wiringWith(anchored(JSRC, "    if (closed && Number(since) > 0 && Number(closed) >= Number(since)) return null;", "    if (closed && Number(closed) >= Number(since)) return null;", 'b2566r-zero-closes'), 'b2566r-zero-closes'), 'r');   // stale-pins: kept (the red copy's text: the guard before r1730 (4))
    okP(g.filed && /go out without its word/.test(g.text || '') && r.filed === false && !r.text,
      'r1730 (4): an UNKNOWN outage start (0, after a restart) never closes the item — the wordless words are filed; RED: the zero closes it (a copy)', { green: g, red: r });
  }
  // r1861: THE RESTART SHAPE — the first engine files the machine's item and stops (its stores landed); a NEW engine and a new For-you
  // store open the SAME folder, nothing said in memory; the machine's held wakes still owe their word (the ladder's park is durable:
  // machineAwayOf answers from it) until the older agent's release ends them
  const rebooted = async (wmod, tag, cids) => {
    let R = rig('machine-reboot-' + tag);
    R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
    for (const c of cids) { R.down.set(c, 'h-b'); failOf(R, task(R, 'jb-rb-' + c.slice(-4), 'render-' + c.slice(-4), c)); }
    await settle(() => machineItems(R).length === 1 && cids.every((c) => owedAway(R, c) === 1));
    const first = machineItems(R)[0].i18n.text.key;
    R.jm._save(); R.stop(); landedU4();
    R = rig('machine-reboot-' + tag, wmod, R.dir);   // THE RESTART
    R.hostsDown.set('h-b', Date.now() - 2 * HOUR); for (const c of cids) R.down.set(c, 'h-b');
    return { R, first, boot: { owed: cids.map((c) => owedAway(R, c)), said: (R.jm._machineAwaySaid && R.jm._machineAwaySaid.size) || 0, looked: !!R.jm._machineAwayLooked, items: machineItems(R).length } };
  };
  const releaseOlder = (R, c) => { R.hostsDown.delete('h-b'); R.jm._onRetryEvent('wake', c, { producer: 'jobs', meta: { jobId: 'jb-rb-' + c.slice(-4) } }, { outcome: 'running', code: 'agent_older', why: 'its device agent is older: update it — the words wait for its next turn' }); };
  const itemNow = (R) => { const it = machineItems(R)[0]; return it ? { status: it.status, text: it.i18n.text.key } : null; };   // a COPY: the store hands its own objects
  const otherDrain = async (R, O) => { failOf(R, task(R, 'jb-o-' + O.slice(-4), 'render-o', O)); await settle(() => (R.jm.pendingNotifs.get(O) || []).length >= 1); return R.jm.drainNotifs(O).length; };   // an UNRELATED conversation's notices go out: the hub's settle runs
  const LOOK = "    const filed = this._machineAwayFiled();   // r1861: an item an EARLIER run of the hub filed counts as filed — looked at BEFORE the road decides\n";
  // r2022: the look READS BACK a release's decision written on the machine's waiting notices (the line below); STAMP writes it there
  const REBUILD = "        if (code && !(typeof this.d.machineAwayOf === 'function' && this.d.machineAwayOf(hid))) this._machineWordlessAt(hid, code);\n";
  const STAMP = "    for (const e of q) if (e.held.wordless !== code) { e.held = { ...e.held, wordless: code }; stamped++; }\n";
  const restartOf = (R, wmod) => { R.jm._save(); R.stop(); landedU4(); return rig('machine-reboot-again', wmod, R.dir); };   // a restart of a rig: its stores landed, a new engine and store on its folder
  {
    // r1861 THE MUST: after a RESTART the item an EARLIER run filed counts as FILED — the look at the stored open items comes BEFORE the
    // wordless road decides (one helper, the settle's too): the older agent's release ⇒ the item says its TRUE reason at once, STAYS
    // OPEN through an unrelated drain while its result waits, and goes once it went out. RED 1: the look removed (a copy) ⇒ «silent
    // since» stays at the release. RED 2: the look and the read-back removed (the follow as a8f736156 had it) ⇒ the drain CLOSES it
    const scene = async (wmod, tag) => {
      const K = cidOf(0xfc01), O = cidOf(0xfc02);
      const { R, first, boot } = await rebooted(wmod, 'must-' + tag, [K]);
      releaseOlder(R, K);
      const atRelease = itemNow(R), drained = await otherDrain(R, O), afterDrain = itemNow(R), owedThen = owedAway(R, K);
      R.jm.drainNotifs(K);
      const out = { first, boot, atRelease, drained, afterDrain, owedThen, final: itemNow(R) };
      R.stop(); return out;
    };
    const g = await scene(wiring, 'g');
    const r1 = await scene(wiringWith(anchored(JSRC, LOOK, "    const filed = this._machineAwaySaid || new Set();\n", 'b2566r-no-look'), 'b2566r-no-look'), 'r1');
    const r2 = await scene(wiringWith(anchored(anchored(JSRC, LOOK, "    const filed = this._machineAwaySaid || new Set();\n", 'b2566r-no-look-2'), REBUILD, '', 'b2566r-no-look-2'), 'b2566r-no-look-2'), 'r2');
    const WL = /go out without its word/, SIL = /it has been silent since/;
    okP(SIL.test(g.first) && g.boot.owed.join() === '1' && g.boot.said === 0 && !g.boot.looked && g.boot.items === 1
        && g.atRelease.status === 'open' && WL.test(g.atRelease.text) && g.drained >= 1 && g.afterDrain.status === 'open' && g.owedThen === 1 && g.final.status === 'done'
        && r1.atRelease.status === 'open' && SIL.test(r1.atRelease.text)
        && r2.drained >= 1 && r2.owedThen === 1 && r2.afterDrain.status === 'done' && SIL.test(r2.afterDrain.text),
      'r1861: AFTER A RESTART (a new engine and a new For-you store on the first one\'s folder, nothing said in memory) the older agent\'s release finds the item the first run filed: it says its TRUE reason at once, stays open through an unrelated drain while its result waits, and goes when it went out; RED 1: the look removed ⇒ «silent since» at the release; RED 2: the look and the read-back removed ⇒ the drain CLOSES it while its result waits',
      { green: g, red1: r1, red2: r2 });
  }
  {
    // r1861 + r2022: a release that came while For you could not be READ (a held tray: no look) writes its decision on the notices; the
    // first settle after the read reads it back, files the true reason and keeps the item while its result waits. RED: the read-back
    // removed (a copy) ⇒ that settle CLOSES it
    const scene = async (wmod, tag) => {
      const K = cidOf(0xfe01), O = cidOf(0xfe02);
      const { R } = await rebooted(wmod, 'held-' + tag, [K]);
      R.todos._holdUnread({ code: 'EIO', why: 'a test hold' });
      releaseOlder(R, K);
      const whileHeld = { looked: !!R.jm._machineAwayLooked, written: (R.jm.pendingNotifs.get(K) || []).map((n) => n.held && n.held.wordless).join() };
      for (let k = 0; k < 4 && R.todos.isHeldUnread(); k++) await R.todos.readAgain();
      const lifted = !R.todos.isHeldUnread(), drained = await otherDrain(R, O), afterDrain = itemNow(R), owedThen = owedAway(R, K);
      R.jm.drainNotifs(K);
      const out = { whileHeld, lifted, drained, afterDrain, owedThen, final: itemNow(R) };
      R.stop(); return out;
    };
    const g = await scene(wiring, 'g');
    const r = await scene(wiringWith(anchored(JSRC, REBUILD, '', 'b2566r-no-readback'), 'b2566r-no-readback'), 'r');
    okP(!g.whileHeld.looked && g.whileHeld.written === 'agent_older' && g.lifted && g.drained >= 1 && g.afterDrain.status === 'open' && /go out without its word/.test(g.afterDrain.text) && g.owedThen === 1 && g.final.status === 'done'
        && r.lifted && r.owedThen === 1 && r.afterDrain.status === 'done',
      'r1861 + r2022: an older agent\'s release while For you is HELD (no look possible) writes its decision on the notices — after the read the first settle reads it back, files the true reason and keeps the item while its result waits; RED: the read-back removed ⇒ that settle closes it while its result waits',
      { green: g, red: r });
  }
  {
    // r2022: the restart comes AFTER the release — the mark is read back from the notices it is about: the next run's first settle
    // (an unrelated drain) keeps the «update the agent» item while its result waits; it goes when it went out. RED: the read-back
    // removed (a copy) ⇒ that settle closes it while its result waits
    const scene = async (wmod, tag) => {
      const K = cidOf(0xfe11), O = cidOf(0xfe12);
      let R = rig('machine-after-release-' + tag, wmod);
      R.down.set(K, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
      failOf(R, task(R, 'jb-rb-' + K.slice(-4), 'render-k', K));
      await settle(() => machineItems(R).length === 1 && owedAway(R, K) === 1);
      releaseOlder(R, K);   // run 1: the older agent's release — the mark and its words
      const run1 = itemNow(R);
      R = restartOf(R, wmod);   // THE RESTART after the release: no release comes again (its wakes ended)
      R.down.set(K, 'h-b');   // the link is online; no wake is held for it
      const boot = { owed: owedAway(R, K), written: (R.jm.pendingNotifs.get(K) || []).map((n) => n.held && n.held.wordless).join(), marked: !!(R.jm._machineWordlessOf && R.jm._machineWordlessOf.size) };
      const drained = await otherDrain(R, O), afterDrain = itemNow(R), owedThen = owedAway(R, K);
      R.jm.drainNotifs(K);
      const out = { run1, boot, drained, afterDrain, owedThen, final: itemNow(R) };
      R.stop(); return out;
    };
    const g = await scene(wiring, 'g');
    const r = await scene(wiringWith(anchored(JSRC, REBUILD, '', 'b2566r-after-release'), 'b2566r-after-release'), 'r');
    const WL = /go out without its word/;
    okP(WL.test(g.run1.text) && g.boot.owed === 1 && g.boot.written === 'agent_older' && !g.boot.marked && g.drained >= 1 && g.afterDrain.status === 'open' && WL.test(g.afterDrain.text) && g.owedThen === 1 && g.final.status === 'done'
        && r.boot.written === 'agent_older' && r.owedThen === 1 && r.afterDrain.status === 'done',
      'r2022: a restart AFTER the older agent\'s release — the decision is on the notices it is about, so the next run\'s first settle keeps the «update the agent» item while its result waits, and it goes when it went out; RED: the read-back removed ⇒ that settle closes it while its result waits',
      { green: g, red: r });
  }
  {
    // r2022: a release while For you is HELD, then a SECOND restart before the tray reads — the decision survives on the notices; the
    // third run's first settle files the true reason and keeps the item. RED: the decision never written (a copy) ⇒ that settle closes it
    const scene = async (wmod, tag) => {
      const K = cidOf(0xfe21), O = cidOf(0xfe22);
      let { R } = await rebooted(wmod, 'held-twice-' + tag, [K]);
      R.todos._holdUnread({ code: 'EIO', why: 'a test hold' });
      releaseOlder(R, K);   // run 2: the release while the tray cannot be read — no look possible
      const run2 = { looked: !!R.jm._machineAwayLooked, text: itemNow(R) && itemNow(R).text };
      R = restartOf(R, wmod);   // THE SECOND RESTART, the tray still unread when it came
      R.down.set(K, 'h-b');
      const drained = await otherDrain(R, O), afterDrain = itemNow(R), owedThen = owedAway(R, K);
      R.jm.drainNotifs(K);
      const out = { run2, drained, afterDrain, owedThen, final: itemNow(R) };
      R.stop(); return out;
    };
    const g = await scene(wiring, 'g');
    const r = await scene(wiringWith(anchored(JSRC, STAMP, '', 'b2566r-not-written'), 'b2566r-not-written'), 'r');
    okP(!g.run2.looked && /it has been silent since/.test(g.run2.text || '') && g.drained >= 1 && g.afterDrain.status === 'open' && /go out without its word/.test(g.afterDrain.text) && g.owedThen === 1 && g.final.status === 'done'
        && r.owedThen === 1 && r.afterDrain.status === 'done',
      'r2022: a release under a HELD tray, then a second restart — the decision survives on the notices: the third run\'s first settle files the true reason and keeps the item while its result waits; RED: the decision never written ⇒ that settle closes it while its result waits',
      { green: g, red: r });
  }
  {
    // r1861 (a): after a restart the outage's start is not known, so a person's close of the item an earlier run filed is filed again
    // ONCE with the machine's reason (kb-features says so) — never once a conversation: the refile's own instant is kept, a close after
    // it stands for the next release. RED: the unknown start kept as 0 (a copy) ⇒ the next conversation's release files it AGAIN
    const scene = async (wmod, tag) => {
      const K = cidOf(0xfd01), K2 = cidOf(0xfd02), O = cidOf(0xfd03);
      const { R } = await rebooted(wmod, 'close-' + tag, [K, K2]);
      await otherDrain(R, O);   // a settle while the held wakes still owe their word: the item an earlier run filed is found open, kept
      const found = itemNow(R);
      R.todos.setStatus(machineItems(R)[0].id, 'dismissed');   // a PERSON closes it
      releaseOlder(R, K);
      const once = itemNow(R);
      R.todos.setStatus(machineItems(R)[0].id, 'dismissed');   // …and closes the refiled one
      releaseOlder(R, K2);
      const out = { found, once, again: itemNow(R), items: machineItems(R).length };
      R.stop(); return out;
    };
    const g = await scene(wiring, 'g');
    const r = await scene(wiringWith(anchored(JSRC, ".set(hid, Number(since) > 0 ? Number(since) : now());", '.set(hid, Number(since));', 'b2566r-start-zero'), 'b2566r-start-zero'), 'r');   // stale-pins: kept (the red copy's text: the start before r1861 (a))
    okP(g.found.status === 'open' && g.once.status === 'open' && /go out without its word/.test(g.once.text) && g.again.status === 'dismissed' && g.items === 1
        && r.once.status === 'open' && r.again.status === 'open',
      'r1861 (a): after a restart a person\'s close of the item found open is filed again ONCE (the start unknown; the machine\'s reason is new), and the close after that stands for the next conversation\'s release; RED: the unknown start kept as 0 ⇒ that release reopens it again',
      { green: g, red: r });
  }
  {
    // r1277 (7): the item goes BY ITSELF — RED: the drain's settle removed (a copy of the engine) ⇒ it stays open after the results went out
    const R = rig('machine-settle-red', wiringWith(anchored(JSRC, "    this._machineAwaySettle();   // B-2566's remainder: nothing waits for a machine any more — its item goes by itself\n", '', 'b2566r-no-settle'), 'b2566r-no-settle')), Q = cidOf(0xf701);
    R.down.set(Q, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
    failOf(R, task(R, 'jb-q', 'render-q', Q));
    await settle(() => machineItems(R).length === 1);
    R.jm.drainNotifs(Q);
    okP(machineItems(R)[0].status === 'open' && owedAway(R, Q) === 0, 'r1277 (7) RED CONTROL: the drain\'s settle removed (a copy of the engine) ⇒ the item stays OPEN after its results went out — the «goes by itself» leg would be red', { status: machineItems(R)[0].status });
    R.stop();
  }
  {
    // r1277 (6): A PAIRING REMOVED — the park refuses the held wake by name (code unpaired): the notices waiting for that machine say
    // the truth now (machine-unpaired: never «delivered when it replies»; open the conversation to read them) and the machine's item goes
    const R = rig('machine-unpaired'), V = cidOf(0xf801);
    R.down.set(V, 'h-b'); R.hostsDown.set('h-b', Date.now() - 2 * HOUR);
    failOf(R, task(R, 'jb-v', 'render-v', V));
    await settle(() => machineItems(R).length === 1);
    R.hostsDown.delete('h-b');   // the list no longer has it: nothing says «away» any more
    R.jm._onRetryEvent('wake', V, { producer: 'jobs', meta: { jobId: 'jb-v' } }, { outcome: 'refused', code: 'unpaired', why: 'its machine is no longer paired — open the conversation to read what waits for it' });
    const kinds = (R.jm.pendingNotifs.get(V) || []).map((n) => n.held && n.held.kind), digest = JM_MODEL.heldDigest(R.jm.pendingNotifs);
    okP(kinds.join() === 'machine-unpaired' && machineItems(R)[0].status === 'done' && JM_MODEL.HELD_KINDS.includes('machine-unpaired') && !!JM_MODEL.NOTIF_TAIL['machine-unpaired'],
      'r1277 (6): a pairing removed ⇒ its waiting results are «machine-unpaired» (their words: no longer paired — open the conversation to read them; never «when it replies») and the machine\'s item goes', { kinds, item: machineItems(R)[0].status, digest: digest.byConversation && digest.byConversation[V] });
    R.stop();
  }
}

// ── §B-0248 step 3, the archive through the store writer: test-jobs-archive-writer (split 2026-12-22, 主开发 r15728)

// ── B-574d's jobs slice, its LAST debt site (主开发 r10912): the engine's init makes the job-logs folder OFF THE LOOP — no synchronous mkdir
// at init; the folder stands after it (waited for as a fact, bounded); a FILE planted where the folder goes: the init does not throw, the
// engine is ready, and the failure is said once. RED: the release's synchronous mkdir at init, in a copy
{
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const SWl = require(path.join(ROOT, 'src/store-writer.js')), MJl = mutantCopies('jobs-init-logs', ROOT), JSl = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const initScene = async (Mod, tag, plant = false) => {
    const d = mkDir('jobs-init-logs-' + tag), said = [], logs = path.join(d, 'job-logs');
    fs.writeFileSync(path.join(d, 'jobs.json'), '[]');
    if (plant) fs.writeFileSync(logs, 'not a folder');
    const w = SWl.create({ log: { warn() { }, log() { }, error() { } }, graceMs: 5000 });
    const oMk = fs.mkdirSync; let syncMk = 0, J = null, threw = null;
    fs.mkdirSync = function (p, ...r) { if (path.resolve(String(p)) === path.resolve(logs)) syncMk++; return oMk.call(this, p, ...r); };
    try { J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: (...x) => said.push(x.join(' ')), archivePolicy: () => policy, writer: w, logsSweep: { bootDelayMs: 3600e3 } }); J.init(); }
    catch (e) { threw = e.message; } finally { fs.mkdirSync = oMk; }
    const isDir = () => { try { return fs.statSync(logs).isDirectory(); } catch { return false; } };
    const failSaid = () => said.filter((l) => /the job-logs folder could not be made/.test(l)).length;
    for (let i = 0; i < 400 && !(plant ? failSaid() > 0 : isDir()); i++) await nap(5);   // the fact, waited for (bound 2 s)
    const out = { syncMk, threw, ready: !!(J && J.ready), dir: isDir(), failSaid: failSaid() };
    try { J && J.shutdown(); } catch { } try { w.stop(); } catch { }
    return out;
  };
  const LI = await initScene({ JobManager }, 'cure');
  ok(LI.syncMk === 0 && LI.dir && LI.ready && !LI.threw, 'B-574d jobs slice, its last debt site (r10912): the engine\'s init makes the job-logs folder OFF THE LOOP — no synchronous mkdir at init; the folder stands after it', LI);
  const LP = await initScene({ JobManager }, 'planted', true);
  ok(LP.syncMk === 0 && LP.ready && !LP.threw && LP.failSaid === 1, 'a file planted where the job-logs folder goes: the init does not throw, the engine is ready, the failure said once (a start says its own)', LP);
  const LOGS_A = "      fs.promises.mkdir(this.logsDir, { recursive: true }).catch(";
  ok(JSl.split(LOGS_A).length === 2, 'control setup: the init\'s off-loop folder is found once');
  const LX = await initScene(MJl.load('src/jobs.js', anchored(JSl, LOGS_A, "      fs.mkdirSync(this.logsDir, { recursive: true }); /* MUTANT: the release's synchronous mkdir */ Promise.resolve().catch(", 'init-logs-sync'), 'init-logs-sync'), 'red');
  ok(LX.syncMk === 1, 'RED (the release\'s synchronous mkdir at init, in a copy): the init makes the folder on the loop (the law above bites)', LX);
  // the init's synchronous mkdir had also made the engine's DATA folder (job-logs under it, recursive): a data folder that does not exist
  // yet is now made by the lock's own write, on the writer's thread (makeDir) — a create asked AT ONCE after the init is not refused.
  // RED: no makeDir — the lock's first write meets no folder (the off-loop mkdir and the writer's retry land it only later)
  const freshScene = async (Mod, tag) => {
    const root = mkDir('jobs-init-fresh-' + tag), d = path.join(root, 'not-made-yet'), wl = [], w = SWl.create({ log: { warn: (s) => wl.push(String(s)), log() { }, error() { } }, graceMs: 5000 });
    let J = null, made = null;
    try {
      J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: w, logsSweep: { bootDelayMs: 3600e3 } }); J.init();
      // the fact waited for (bound 2 s): the lock's FIRST write answered — landed, or said not written by the writer — then a create at once
      for (let i = 0; i < 400 && !fs.existsSync(path.join(d, 'jobs.lock')) && !wl.some((s) => /jobs-lock\.write not written/.test(s)); i++) await nap(5);
      const r = J.create({ kind: 'task', name: 'made-up create', cmd: { argv: ['/bin/true'], cwd: root }, owner: {} }, { isUser: true });
      made = { lock: fs.existsSync(path.join(d, 'jobs.lock')), created: !!(r && r.job), error: r && r.error ? String(r.error).slice(0, 80) : null };
    } finally { try { J && J.shutdown(); } catch { } try { w.stop(); } catch { } }
    return made;
  };
  const FR = await freshScene({ JobManager }, 'cure');
  ok(FR.lock && FR.created, 'a data folder that does not exist yet: the lock\'s own write makes it on the writer\'s thread — a create asked at once after the init is taken, the lock on disk', FR);
  const LOCK_A = "    this._writer().dirty(this.lockFile, { name: 'jobs-lock.write', produce: () => storeBytes(mine), urgent: true, makeDir: true });";
  ok(JSl.split(LOCK_A).length === 2, 'control setup: the lock\'s write asking its folder is found once');
  const FX = await freshScene(MJl.load('src/jobs.js', anchored(JSl, LOCK_A, "    this._writer().dirty(this.lockFile, { name: 'jobs-lock.write', produce: () => storeBytes(mine), urgent: true }); /* MUTANT: no makeDir */", 'init-lock-nodir'), 'init-lock-nodir'), 'red');
  ok(!FX.created && /not on disk yet/.test(FX.error || ''), 'RED (the lock\'s write without makeDir, in a copy): the lock\'s first write meets no folder — the create asked at once is refused, «not on disk yet» (the law above bites)', FX);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
