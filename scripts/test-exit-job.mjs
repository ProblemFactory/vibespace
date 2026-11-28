#!/usr/bin/env node
// test-exit-job — B-36d1 (主开发 r5857 / r5861; agent feedback fb-7b042b7e54): A BACKGROUND JOB MAY USE A MACHINE'S EXIT EXACTLY AS
// ITS CONVERSATION MAY. Before: the exit's door refused every job token by name («a job's owner lineage never inherits an exit»),
// so a poller had to be a live conversation's own loop. Now the door resolves a job's own bearer (jbt_) to the job and its OWNER
// conversation's LIVE session, and every verb asks the OWNER's verdict at every call — nothing is copied into the job. In-process:
// the REAL src/exit-proxy.js over fake hosts / a fake device / the REAL grants store and For-you store / a fake clock, the REAL
// src/server/exit-routes.js over a tiny express app, a jobs-engine stand-in (jobs.js's jobByToken: the token's sha256), and the
// REAL data/bin/vibespace-exit CLI against that app.
//   ① a granted conversation's job runs: the device act `by` is the job's (consent), the journal and the last run carry the job
//     beside the conversation's key (never its name), no chat card, the job's `runs` are its own, the Commands rows and the
//     notice name it live, the row's count (since the hub started)
//   ② `use`: the job's OWN SOCKS pair (never the conversation's), the dialog's holders say it with its conversation
//   ③ a grant taken away refuses the job's next call and drops its pair; ④ the job's end drops its pair (the connection check
//     at once, the re-judge on onJobEnd) and a call after it is refused by name; ⑤ the owner's end drops its jobs' pairs
//   ⑥ «ask me each time» refuses a job by name (no For-you item, no wait, a push reads no byte); the conversation still asks
//   ⑦ a group grant reaches a job through its owner's LIVE groups — and stops with them
//   ⑧ the words: every job refusal names no other conversation, group or key; the job facts the page reads
//   ⑨ the door: a job of a running owner lists / runs / reads its runs; refused by name — owner not running, a pending fork
//     carrying the owner's id never lent, a job not running, no owner, a job / an owner on a paired machine, an unknown token,
//     an engine not ready; the remote audit read still refuses a job; a door with no engine knows no job; the cookie views
//   ⑩ the REAL CLI with only VIBESPACE_JOB_TOKEN; its way-out lines; no token at all
//   ⑪ REDS (mutant copies, each turns its leg red): the door lending any live session (a job of an ungranted owner admitted),
//     the door without the pending-fork rule, the job's liveness cut, the pair keyed to the conversation, the journal without
//     the job, the ask refusal cut
// Run: node scripts/test-exit-job.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const E = require(path.join(REPO, 'src/exit-reach.js'));
const { ExitProxyManager } = require(path.join(REPO, 'src/exit-proxy.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
const ROUTES = path.join(REPO, 'src/server/exit-routes.js');

const { ok, report } = checker();   // THE one assertion helper (a condition that is not a boolean throws)
const eq = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n, { got: a, want: b });
const SCR = scratch('exitjob');
fs.mkdirSync(SCR, { recursive: true });
process.on('exit', () => { try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
const tick = () => new Promise((r) => setImmediate(r));
const settle = async (p) => { try { return { v: await p }; } catch (e) { return { e }; } };
const HOST = 'host-dial-Macbook';
const EPOCH = 4102444800000;   // a fixed future instant (the For-you store's expiry wants one) — no clock is read

// THE JOBS ENGINE STAND-IN: jobs.js's shape where the exit reads it — `jobs` (id → record), `ready`, jobByToken (the token's
// sha256 against the record's tokenHash, as jobs.js), labelOf (the name accessor M.labelVia asks), tokenHeldAnswer (no hold)
function jobsEngine() {
  const jobs = new Map(), tokens = {};
  const add = (id, { name = id, state = 'up', owner = {}, hostId } = {}) => {
    const token = `jbt_${id}_${crypto.createHash('sha256').update(id).digest('hex').slice(0, 24)}`;
    jobs.set(id, { id, kind: 'task', name, state, owner, ...(hostId ? { hostId } : {}), tokenHash: crypto.createHash('sha256').update(token).digest('hex') });
    tokens[id] = token;
  };
  const jm = {
    ready: true, jobs,
    jobByToken(raw) { if (!raw || !raw.startsWith('jbt_')) return null; const h = crypto.createHash('sha256').update(raw).digest('hex'); for (const j of jobs.values()) if (j.tokenHash === h) return j; return null; },
    labelOf: (j) => j.name, tokenHeldAnswer: () => null,
  };
  return { jm, add, tokens };
}
const own = (cid) => ({ conversation: { id: cid } });

function world({ Mgr = ExitProxyManager } = {}) {
  let clock = EPOCH;
  const timers = [];
  const T = { set: (fn, ms) => { const t = { at: clock + ms, fn, done: false }; timers.push(t); return t; }, clear: (t) => { if (t) t.done = true; } };
  const advance = (ms) => { clock += ms; for (const t of timers) if (!t.done && t.at <= clock) { t.done = true; t.fn(); } };
  const recs = [
    { id: HOST, name: 'Macbook', transport: 'dial', deviceId: 'Macbook', exit: { use: { mode: 'nobody' }, run: { mode: 'nobody', ask: false } } },
    { id: 'host-box', name: 'Build Box', transport: 'ssh', exit: { use: { mode: 'nobody' }, run: { mode: 'nobody', ask: false } } },
  ];
  const runs = [];
  const dm = {
    runCmd: async (cmd, args, opts) => { runs.push({ cmd, args, opts }); return { code: 0, stdout: 'pong\n', stderr: '', timedOut: false, signal: null }; },
    serveSocks: async (o) => { runs.push({ socks: true, opts: o }); return { port: 1080 }; }, tcpForward: async () => ({ write() {}, close() {} }), unserveSocks: async () => {},
  };
  const hosts = {
    list: () => recs.map((h) => (h.transport === 'dial' ? { ...h, online: true } : { ...h })),
    get: (id) => { const h = recs.find((x) => x.id === id); if (!h) throw new Error('host not found'); return h; },
    setExitAccess: (id, exit) => { const h = hosts.get(id); const was = h.exit || {}; const keep = {}; for (const k of ['lastRun', 'use', 'run']) if (was[k] !== undefined) keep[k] = was[k]; h.exit = { ...keep, ...exit }; },
    setLastRun: (id, rec) => { hosts.get(id).exit.lastRun = rec; },
    deviceBounded: async () => dm,
  };
  const dataDir = path.join(SCR, 'w' + crypto.randomBytes(3).toString('hex'));
  fs.mkdirSync(dataDir, { recursive: true });
  const todos = new UserTodoManager({ dataDir, expirySweepMs: 0, now: () => clock });
  const grants = GS.create({ dataDir, now: () => clock });
  const sessions = new Map([
    ['wa', { name: 'kit lane', backend: 'claude', claudeSessionId: 'A', cwd: '/w/a', agentToken: 'vsst_A' }],
    ['wb', { name: 'Bee', backend: 'claude', claudeSessionId: 'B', cwd: '/w/b', agentToken: 'vsst_B' }],
    ['wd', { name: 'fork of D', backend: 'claude', claudeSessionId: 'D', _forkRequested: true, _forkSourceId: 'D', cwd: '/w/d', agentToken: 'vsst_D' }],
    ['we', { name: 'on the box', backend: 'claude', claudeSessionId: 'E', host: 'host-box', cwd: '/w/e', agentToken: 'vsst_E' }],
  ]);
  const membership = { B: ['G'] };
  const J = jobsEngine();
  J.add('j1', { name: 'kit-poller', owner: own('A') });
  J.add('j2', { name: 'bee-job', owner: own('B') });
  J.add('j3', { name: 'orphan-poller', owner: own('C') });           // C runs nowhere
  J.add('j4', { name: 'fork-job', owner: own('D') });                 // only a PENDING FORK carries D
  J.add('j5', { name: 'old-run', state: 'done', owner: own('A') });
  J.add('j6', { name: 'nobodys', owner: {} });
  J.add('j7', { name: 'tied-job', owner: own('A'), hostId: 'host-box' });
  J.add('j8', { name: 'box-owner-job', owner: own('E') });
  J.add('j9', { name: '', owner: own('A') });                         // a job with no name
  const cards = [], bc = [];
  const mgr = new Mgr({ hosts, grants, log: () => {}, dataDir, userTodos: todos, sessionsMap: () => sessions, bcastAll: (m) => bc.push(m), now: () => clock, timers: T,
    emitCard: (s, c) => { cards.push({ s: s.name, ...c }); return true; }, jobs: () => J.jm,
    groupsOf: (s) => (membership[s.claudeSessionId] || []).map((id) => ({ id })) });
  const audit = () => { const out = [], ids = new Set(); let t = ''; try { t = fs.readFileSync(path.join(dataDir, 'exit-audit.jsonl'), 'utf8'); } catch { } for (const l of [...t.split('\n'), ...(mgr._jr ? mgr._jr.pending() : []).map((x) => x.replace(/\n$/, ''))]) { if (!l.trim()) continue; let j = null; try { j = JSON.parse(l); } catch { continue; } if (j && j.id) { if (ids.has(j.id)) continue; ids.add(j.id); } out.push(j); } return out; };
  const grant = async (body) => { const base = mgr.view(HOST).base; return mgr.setAccess(HOST, { ...body, base }); };
  return { mgr, grants, recs, hosts, runs, dm, todos, sessions, membership, cards, bc, J, audit, grant, advance, clock: () => clock };
}
const ONLY_A = { mode: 'only', who: [{ kind: 'session', id: 'claude:A' }] };
const NOBODY = { mode: 'nobody' };
const credOf = (url) => { const m = /^socks5h:\/\/([^:]+):([^@]+)@127\.0\.0\.1:(\d+)$/.exec(String(url || '')); return m ? { user: m[1], pass: m[2], port: Number(m[3]) } : null; };
const AS = (id) => ({ job: { id } });
const jobItems = (w) => w.todos.snapshot().open.filter((i) => i.action && i.action.type === 'exit-run-ask');

// ── the legs over a manager (the real one, or a red copy) → the facts each check reads ──
async function managerLegs(Mgr) {
  const w = world({ Mgr });
  const A = w.sessions.get('wa'), B = w.sessions.get('wb');
  const o = {};
  const r0 = await settle(w.mgr.run(A, 'wa', 'Macbook', 'id', { as: AS('j1') }));
  o.ungranted = { code: r0.e && r0.e.code, msg: r0.e && r0.e.message, runs: w.runs.length };
  await w.grant({ use: ONLY_A, run: ONLY_A });
  const cards0 = w.cards.length;
  const r1 = await settle(w.mgr.run(A, 'wa', 'Macbook', 'id', { as: AS('j1') }));
  const ran = w.runs.filter((x) => !x.socks);
  o.ran = { err: r1.e && r1.e.code, stdout: r1.v && r1.v.stdout, by: ran[0] && ran[0].opts.by, consent: ran[0] && ran[0].opts.consent, cards: w.cards.length - cards0 };
  const lines1 = w.audit().filter((l) => l.verb === 'run' && l.ok === true);
  o.journal = { n: lines1.length, job: lines1[0] && lines1[0].job, key: lines1[0] && lines1[0].sessionKey, named: lines1.some((l) => 'jobName' in l), refusedJob: w.audit().filter((l) => l.refusal === 'not_granted').map((l) => l.job) };
  const lr = w.recs[0].exit.lastRun;
  o.lastRun = { job: lr && lr.by && lr.by.job, key: lr && lr.by && lr.by.key, named: w.mgr.view(HOST).lastRun.by.jobName };
  const r2 = await settle(w.mgr.run(A, 'wa', 'Macbook', 'uname'));
  const ran2 = w.runs.filter((x) => !x.socks);
  o.own = { err: r2.e && r2.e.code, by: ran2[1] && ran2[1].opts.by, cards: w.cards.length - cards0 };
  o.runs = { job: w.mgr.runsFor(A, 'wa', { as: AS('j1') }).map((r) => [r.cmd, r.outcome]), conv: w.mgr.runsFor(A, 'wa').map((r) => [r.cmd, r.outcome]), list: w.mgr.runsOf(HOST).map((r) => [r.cmd, r.job || null, r.jobName || null]) };
  o.notice = w.bc.filter((m) => m.type === 'exit-audit' && m.line && m.line.job === 'j1' && m.line.ok === true).map((m) => m.line.jobName);
  o.count = { ...w.mgr.jobUsesOf(HOST), row: (w.mgr.publicExit(w.hosts.get(HOST)).jobUses || {}).n, start: w.clock() };
  // ② use
  const uj = await settle(w.mgr.use(A, 'wa', 'Macbook', AS('j1')));
  const ua = await settle(w.mgr.use(A, 'wa', 'Macbook'));
  const cj = credOf(uj.v && uj.v.url), ca = credOf(ua.v && ua.v.url);
  const uj2 = await settle(w.mgr.use(A, 'wa', 'Macbook', AS('j1')));
  o.use = { err: (uj.e || ua.e || {}).code || null, own: !!cj && !!ca && cj.user !== ca.user && cj.pass !== ca.pass, okJ: !!cj && w.mgr._credOk(HOST, cj.user, cj.pass), okA: !!ca && w.mgr._credOk(HOST, ca.user, ca.pass), same: credOf(uj2.v && uj2.v.url)?.user === (cj && cj.user),
    by: (w.runs.find((x) => x.socks) || {}).opts?.by || null, holders: w.mgr.view(HOST).usedBy.use, count: w.mgr.jobUsesOf(HOST).n };
  // ④ the job's end: the engine's onRunEnded → onJobEnd re-judges and drops the job's pair only …
  w.J.jm.jobs.get('j1').state = 'done';
  const je = w.mgr.onJobEnd('j1');
  o.ended = { stopped: je && je.stopped.map((s) => s.sessionId), users: [...(w.mgr._live.get(HOST)?.users || [])], okJ: w.mgr._credOk(HOST, cj.user, cj.pass), okA: w.mgr._credOk(HOST, ca.user, ca.pass) };
  // … and, before any re-judge, the connection check alone refuses an ended job's pair; a call after the end is refused by name
  w.J.jm.jobs.get('j1').state = 'up';
  const c3 = credOf((await settle(w.mgr.use(A, 'wa', 'Macbook', AS('j1')))).v?.url);
  w.J.jm.jobs.get('j1').state = 'done';
  o.ended.check = !!c3 && w.mgr._credOk(HOST, c3.user, c3.pass);
  const r3 = await settle(w.mgr.run(A, 'wa', 'Macbook', 'id', { as: AS('j1') }));
  o.ended.code = r3.e && r3.e.code; o.ended.msg = r3.e && r3.e.message;
  // ⑤ the owner's end — the job running again (its next run) holds a new pair; the conversation's end drops both
  w.J.jm.jobs.get('j1').state = 'up';
  const c5 = credOf((await settle(w.mgr.use(A, 'wa', 'Macbook', AS('j1')))).v?.url);
  const se = w.mgr.onSessionEnd(A, 'wa');
  if (se && se.done) await se.done;
  o.ownerEnd = { fresh: !!c5 && c5.user !== cj.user && (!c3 || c5.user !== c3.user), stopped: se && se.stopped.map((s) => s.sessionId).sort(), okJ: !!c5 && w.mgr._credOk(HOST, c5.user, c5.pass), hosts: se && se.hosts };
  // ③ a grant taken away
  const uj4 = await settle(w.mgr.use(A, 'wa', 'Macbook', AS('j1')));
  const c4 = credOf(uj4.v && uj4.v.url);
  const rv = await w.grant({ use: NOBODY, run: NOBODY });
  const r4 = await settle(w.mgr.run(A, 'wa', 'Macbook', 'id', { as: AS('j1') }));
  const u5 = await settle(w.mgr.use(A, 'wa', 'Macbook', AS('j1')));
  o.revoke = { stopped: (rv.stopped && Array.isArray(rv.stopped.use) ? rv.stopped.use : []).map(String),   // setAccess answers { use: [holders] }
                okJ: !!c4 && w.mgr._credOk(HOST, c4.user, c4.pass), run: r4.e && r4.e.code, use: u5.e && u5.e.code };
  // ⑥ ask me each time
  await w.grant({ use: NOBODY, run: { ...ONLY_A, ask: true } });
  const before = w.runs.length;
  const p6 = settle(w.mgr.run(A, 'wa', 'Macbook', 'id', { as: AS('j1') }));
  let seen = 0, asksSeen = 0;
  for (let i = 0; i < 6; i++) { await tick(); seen = Math.max(seen, jobItems(w).length); asksSeen = Math.max(asksSeen, w.mgr.listAsks().length); }   // counted looks, no clock
  o.ask = { items: seen, asks: asksSeen };
  for (const k of w.mgr.listAsks()) { try { w.mgr.answerAsk(k.askId, { answer: 'deny', by: 'user' }); } catch { } }   // a red copy's waiting ask is answered, never left pending
  const r6 = await p6;
  o.ask.code = r6.e && r6.e.code; o.ask.msg = r6.e && r6.e.message; o.ask.runs = w.runs.length - before;
  let read = 0;
  const src = new Readable({ read() { read++; this.push(null); } });
  const p7 = await settle(w.mgr.push(A, 'wa', 'Macbook', { remote: '/tmp/x.bin', local: '/w/a/x.bin', size: 3, source: src, as: AS('j1') }));
  o.ask.push = p7.e && p7.e.code; o.ask.read = read;
  const p8 = settle(w.mgr.run(A, 'wa', 'Macbook', 'id'));
  await tick(); await tick();
  o.ask.convItems = jobItems(w).length;
  for (const k of w.mgr.listAsks()) { try { w.mgr.answerAsk(k.askId, { answer: 'deny', by: 'user' }); } catch { } }
  o.ask.conv = (await p8).e?.code;
  // ⑦ a group grant through the owner's live groups
  await w.grant({ use: NOBODY, run: { mode: 'only', who: [{ kind: 'group', id: 'G' }], ask: false } });
  const g1 = await settle(w.mgr.run(B, 'wb', 'Macbook', 'id', { as: AS('j2') }));
  w.membership.B = [];
  w.mgr.rejudgeAll('task-groups');
  const g2 = await settle(w.mgr.run(B, 'wb', 'Macbook', 'id', { as: AS('j2') }));
  o.group = { first: g1.e ? g1.e.code : 'ran', after: g2.e && g2.e.code };
  // ⑧ the facts the page reads
  o.facts = { by: w.mgr.jobsBy(), j1: w.mgr.jobFactsOf('j1'), j9: w.mgr.jobNameOf('j9'), j3: w.mgr.jobFactsOf('j3') };
  for (const id of [HOST, 'host-box']) { try { await w.mgr.stop(id); } catch { } }
  return o;
}

console.log('①–⑧ the manager (real ExitProxyManager, fake hosts / device, the real grants and For-you stores, a fake clock)');
const M0 = await managerLegs(ExitProxyManager);
{
  const o = M0;
  ok(o.ungranted.code === 'not_granted' && o.ungranted.runs === 0 && /this job's conversation "kit lane"/.test(o.ungranted.msg || '') && /a background job may use exactly what its conversation may/.test(o.ungranted.msg || ''),
    '① nothing granted ⇒ the job is refused not_granted, said of ITS conversation (the one judged) — nothing ran', o.ungranted);
  ok(o.ran.err == null && o.ran.stdout === 'pong\n' && o.ran.by === 'job:j1' && o.ran.consent === true && o.ran.cards === 0,
    '① granted to the conversation ⇒ its job runs; the device act is the JOB\'s (by job:j1, consent — the lists judged it), no chat card', o.ran);
  ok(o.journal.n === 1 && o.journal.job === 'j1' && o.journal.key === 'claude:A' && !o.journal.named && o.journal.refusedJob.join() === 'j1',
    '① the journal: the run line and the refusal line carry job j1 beside the conversation\'s key — never the job\'s name', o.journal);
  ok(o.lastRun.job === 'j1' && o.lastRun.key === 'claude:A' && o.lastRun.named === 'kit-poller', '① the row\'s last run keeps the job (its name read live when served)', o.lastRun);
  ok(o.own.err == null && o.own.by === 'agent:claude:A' && o.own.cards === 1, '① the conversation\'s own run stays its own: by agent:claude:A, its card', o.own);
  ok(JSON.stringify(o.runs.job) === '[["id","ran"],["id","refused"]]' && JSON.stringify(o.runs.conv) === '[["uname","ran"],["id","ran"],["id","refused"]]' && o.runs.list.some((r) => r[0] === 'id' && r[1] === 'j1' && r[2] === 'kit-poller') && o.runs.list.some((r) => r[0] === 'uname' && r[1] === null),
    '① `runs` in the job lists its OWN runs; the conversation sees its job\'s run too; the Commands rows name the job live', o.runs);
  ok(o.notice.length === 1 && o.notice[0] === 'kit-poller', '① the exit-audit notice carries the job\'s name (read live — the journal keeps the id)', o.notice);
  ok(o.count.n === 1 && o.count.since === o.count.start && o.count.row === 1, '① the row\'s count: 1 use by background jobs since this hub started (a refused line counts nothing)', o.count);
  ok(!!(o.use.err == null && o.use.own && o.use.okJ && o.use.okA && o.use.same && o.use.by === 'job:j1'),
    '② use: the job holds its OWN SOCKS pair (never the conversation\'s), the same one on every use while it holds the grant; the forward\'s act is the job\'s', o.use);
  ok(o.use.holders.some((u) => u.sessionId === 'wa' && u.job === 'j1' && u.jobName === 'kit-poller') && o.use.holders.some((u) => u.sessionId === 'wa' && !u.job) && o.use.count === 3,
    '② the dialog\'s holders: the conversation, and its job said with it; the count is 3 (a run, two uses)', o.use);
  ok(JSON.stringify(o.ended.stopped) === '["job:j1"]' && !o.ended.users.includes('job:j1') && o.ended.users.includes('wa') && o.ended.okJ === false && o.ended.okA === true,
    '④ the job\'s run ended ⇒ onJobEnd\'s re-judge drops the job\'s pair only (the conversation\'s stands)', o.ended);
  ok(o.ended.check === false && o.ended.code === 'conversation_gone' && /the job that asked to run `id` on "Macbook", or its conversation, has ended — nothing ran/.test(o.ended.msg || ''),
    '④ before any re-judge the connection check refuses an ended job\'s pair at once; a call after the end is refused by name', o.ended);
  ok(o.ownerEnd.fresh && JSON.stringify(o.ownerEnd.stopped) === '["job:j1","wa"]' && o.ownerEnd.okJ === false && JSON.stringify(o.ownerEnd.hosts) === JSON.stringify([HOST]),
    '⑤ the job\'s next run holds a NEW pair; the conversation\'s end drops its own and its job\'s, and the forward closes', o.ownerEnd);
  ok(o.revoke.stopped.includes('job:j1') && o.revoke.okJ === false && o.revoke.run === 'not_granted' && o.revoke.use === 'not_granted',
    '③ the conversation\'s grant taken away ⇒ the job\'s pair dropped, its next run and use refused not_granted', o.revoke);
  ok(o.ask.items === 0 && o.ask.asks === 0 && o.ask.code === 'ask_needs_person' && o.ask.runs === 0 && /a background job cannot wait for an answer/.test(o.ask.msg || '') && /"Ask me each time" off/.test(o.ask.msg || ''),
    '⑥ «ask me each time» ⇒ the job is refused ask_needs_person at once: no For-you item, no wait, nothing ran; the words say where the user opens it', o.ask);
  ok(o.ask.push === 'ask_needs_person' && o.ask.read === 0 && o.ask.convItems === 1 && o.ask.conv === 'ask_denied', '⑥ a job\'s push is refused the same before a byte is read; the conversation itself still asks (one item; denied here)', o.ask);
  ok(o.group.first === 'ran' && o.group.after === 'not_granted', '⑦ a group grant reaches B\'s job through B\'s LIVE groups; B leaves the group ⇒ the job\'s next run refused', o.group);
  const byA = o.facts.by.find((x) => x.sessionId === 'wa');
  ok(!!byA && byA.n === 3 && !o.facts.by.some((x) => x.sessionId === 'wd') && o.facts.by.some((x) => x.sessionId === 'wb' && x.n === 1),
    '⑧ jobsBy: the running conversations with jobs not ended (A: 3 — its done one left out; a pending fork never named)', o.facts.by);
  ok(o.facts.j1.name === 'kit-poller' && o.facts.j1.of === 'kit lane' && o.facts.j9 === '' && o.facts.j3.name === 'orphan-poller' && o.facts.j3.of === '',
    '⑧ a job\'s facts read live: its name and its running conversation\'s; no name ⇒ \'\' (a person never reads an id)', o.facts);
}
{
  const POISON = /kit lane|Bee|claude:|SECRET/;
  const leaks = [];
  for (const code of E.JOB_REFUSALS) for (const side of ['job', 'owner']) {
    const s = E.refusalText(code, { machine: 'Macbook', where: 'Build Box', side, sessionName: 'SECRET', groupTitle: 'SECRET', key: 'claude:SECRET' });
    if (!s || POISON.test(s) || /\bj\d\b/.test(s)) leaks.push(`${code}/${side}: ${s}`);
  }
  ok(E.JOB_REFUSALS.length === 5 && E.JOB_REFUSALS.every((c) => E.REFUSALS.includes(c)) && !leaks.length, `⑧ the five job refusals are REFUSALS and their words carry no other conversation, group, key or job id (${E.JOB_REFUSALS.length * 2} sentences)`, leaks);
  eq([E.jobCallerVerdict({ running: false, ownerId: 'A', ownerLive: true }).code, E.jobCallerVerdict({ running: true }).code, E.jobCallerVerdict({ running: true, ownerId: 'A', jobHost: 'h' }).code, E.jobCallerVerdict({ running: true, ownerId: 'A' }).code, E.jobCallerVerdict({ running: true, ownerId: 'A', ownerLive: true, ownerHost: 'h' }).code, E.jobCallerVerdict({ running: true, ownerId: 'A', ownerLive: true }).ok],
    ['job_not_running', 'job_no_owner', 'job_elsewhere', 'owner_not_running', 'job_elsewhere', true], '⑧ E.jobCallerVerdict (PURE): not running · no owner · tied elsewhere · owner not running · owner elsewhere · ok');
  ok(/a Background Work job uses a machine only through vibespace-exit/.test(E.refusalText('session_token_required')), '⑧ session_token_required is restated (the remote audit read): a job uses a machine through vibespace-exit');
}

// ── ⑨ the door (the REAL exit-routes.js over a tiny express app) ──
async function doorLegs(routesPath, { getJobs = 'engine', label = '' } = {}) {
  const express = require(path.join(REPO, 'node_modules/express'));
  const app = express(); app.use(express.json());
  const w = world();
  await w.grant({ use: ONLY_A, run: ONLY_A });
  const acts = [{ at: EPOCH, hostId: HOST, by: 'job:j1', op: 'run-cmd', layer: 'act', ok: true }, { at: EPOCH, hostId: HOST, by: 'agent:claude:A', op: 'run-cmd', layer: 'act', ok: true }];
  const hostsR = { ...w.hosts, keyInfo: () => ({}), sweepJsonlCache: () => {}, deviceAudit: { tail: () => acts, lost: () => null } };
  require(routesPath).create({ app, rootDir: REPO, AGENT_BIN_DIR: path.join(REPO, 'data/bin'), activeSessions: w.sessions, auth: {}, wss: { clients: new Set() }, WS_OPEN: 1, bcastAll: () => {}, integrationEnabled: () => true, unpairDialDevice: () => {},
    hosts: hostsR, getExitProxy: () => w.mgr, getMounts: () => null, getPortForwards: () => null, getTasks: () => ({ list: () => [{ id: 'G', title: 'SECRET-GROUP' }] }),
    ...(getJobs === 'engine' ? { getJobs: () => w.J.jm } : {}) });
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, p, body, tok) => { const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
  return { w, base, call, close: async () => { srv.close(); for (const id of [HOST, 'host-box']) { try { await w.mgr.stop(id); } catch { } } } };
}
console.log('⑨ the door (real exit-routes.js, a jobs-engine stand-in)');
const D = await doorLegs(ROUTES);
const tok = D.w.J.tokens;
let cliBase = D.base;
{
  const l1 = await D.call('GET', '/api/agent/exit', null, tok.j1);
  ok(l1.status === 200 && Array.isArray(l1.j.exits) && l1.j.exits.length === 1 && l1.j.exits[0].grants.use === true && l1.j.exits[0].grants.run === true, '⑨ GET /api/agent/exit with the job\'s token ⇒ what its conversation may (network yes · commands yes)', l1);
  const r1 = await D.call('POST', '/api/agent/exit/run', { machine: 'Macbook', cmd: 'id' }, tok.j1);
  ok(r1.status === 200 && r1.j.stdout === 'pong\n' && D.w.runs.filter((x) => !x.socks).at(-1).opts.by === 'job:j1', '⑨ POST run with the job\'s token runs as the job (by job:j1)', r1);
  const rs = await D.call('GET', '/api/agent/exit/runs', null, tok.j1);
  ok(rs.status === 200 && rs.j.runs.length === 1 && rs.j.runs[0].cmd === 'id', '⑨ GET runs with the job\'s token ⇒ its own run', rs);
  const r2 = await D.call('POST', '/api/agent/exit/run', { machine: 'Macbook', cmd: 'id' }, tok.j2);
  ok(r2.status === 403 && r2.j.code === 'not_granted' && /this job's conversation "Bee"/.test(r2.j.error || ''), '⑨ a job of an ungranted conversation ⇒ 403 not_granted, said of its own conversation', r2);
  const want = { j3: 'owner_not_running', j4: 'owner_not_running', j5: 'job_not_running', j6: 'job_no_owner', j7: 'job_elsewhere', j8: 'job_elsewhere' };
  const got = {};
  for (const id of Object.keys(want)) { const r = await D.call('GET', '/api/agent/exit', null, tok[id]); got[id] = [r.status, r.j.code, r.j.error || '']; }
  ok(Object.keys(want).every((id) => got[id][0] === 409 && got[id][1] === want[id]), '⑨ refused by name, 409: owner not running (C) · a pending fork carrying the owner\'s id is never lent (D) · the job not running · no owner · the job tied to a paired machine · its conversation on one', got);
  ok(/it ended or was archived, or came back from a VibeSpace restart as history only/.test(got.j3[2]) && /the user resumes that conversation/.test(got.j3[2]) && /"Build Box"/.test(got.j7[2]) && /this job is tied to "Build Box"/.test(got.j7[2]) && /this job's conversation runs on "Build Box"/.test(got.j8[2]),
    '⑨ …each refusal says what a person does (resume the conversation; run it from the conversation) and names the machine', got);
  const un = await D.call('GET', '/api/agent/exit', null, 'jbt_nobody_' + 'z'.repeat(20));
  eq([un.status, un.j.code, un.j.error], [401, 'session_token_required', 'unknown job token'], '⑨ an unknown job token ⇒ 401');
  D.w.J.jm.ready = false;
  const nr = await D.call('GET', '/api/agent/exit', null, tok.j1);
  D.w.J.jm.ready = true;
  ok(nr.status === 503 && nr.j.code === 'unavailable', '⑨ the jobs engine not ready ⇒ 503 unavailable (never «no exits»)', nr);
  const au = await D.call('GET', '/api/agent/remote/audit', null, tok.j1);
  ok(au.status === 401 && au.j.code === 'session_token_required' && /a Background Work job uses a machine only through vibespace-exit/.test(au.j.error || ''), '⑨ the remote audit read still refuses a job (its words restated)', au);
  const va = await D.call('GET', `/api/hosts/${HOST}/exit-access`);
  ok(va.status === 200 && (va.j.jobsBy || []).some((x) => x.sessionId === 'wa' && x.n === 3) && va.j.jobUses.n === 1 && va.j.lastRun.by.job === 'j1' && va.j.lastRun.by.jobName === 'kit-poller', '⑨ the dialog\'s view: the conversations with jobs, the jobs\' count, the last run named live', va.j);
  const er = await D.call('GET', `/api/hosts/${HOST}/exit-runs`);
  ok(er.status === 200 && er.j.runs.some((r) => r.job === 'j1' && r.jobName === 'kit-poller' && r.name === 'kit lane'), '⑨ the Commands list: the job\'s row with its name and its conversation\'s', er.j.runs);
  const da = await D.call('GET', `/api/hosts/${HOST}/device-acts`);
  ok(da.status === 200 && !!da.j.jobs && !!da.j.jobs.j1 && da.j.jobs.j1.name === 'kit-poller' && da.j.jobs.j1.of === 'kit lane' && Object.keys(da.j.jobs).length === 1, '⑨ the Activity list: a job\'s acts named (its name, its conversation\'s) — read live', da.j.jobs);
  const routesText = fs.readFileSync(ROUTES, 'utf8');
  ok((routesText.match(/const e = exitCallerOr401\(req, res\); if \(!e\) return;/g) || []).length === 6 && /app\.get\('\/api\/agent\/remote\/audit', \(req, res\) => \{\n  const e = agentOr401\(req, res\);/.test(routesText),
    '⑨ the six exit verbs take the job caller; the remote audit read keeps the conversation-only door');
  const serverText = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(serverText.includes('try { exitProxy.onJobEnd(job.id); } catch { }') && (serverText.match(/getJobs: \(\) => \{ try \{ return jobsWiring\.getJobs\(\); \} catch \{ return null; \} \}/g) || []).length === 1 && serverText.includes('jobs: () => { try { return jobsWiring.getJobs(); } catch { return null; } },'),
    '⑨ server.js wires the engine into the door and the manager, and a job run\'s end into onJobEnd');
}
{
  const N = await doorLegs(ROUTES, { getJobs: null });
  const r = await N.call('GET', '/api/agent/exit', null, N.w.J.tokens.j1);
  eq([r.status, r.j.code, r.j.error], [401, 'session_token_required', 'unknown job token'], '⑨ a door built with no jobs engine knows no job ⇒ 401');
  await N.close();
}

// ── ⑩ the REAL CLI ──
console.log('⑩ the real data/bin/vibespace-exit, a job\'s env only');
const CLI = path.join(REPO, 'data/bin/vibespace-exit');
const cli = (args, env) => new Promise((resolve) => { execFile(process.execPath, [CLI, ...args], { env }, (err, stdout, stderr) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, stdout: String(stdout), stderr: String(stderr) })); });
const baseEnv = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: SCR, LANG: 'C.UTF-8' };   // named rows only — nothing of this process's env is carried whole
{
  const c1 = await cli(['list'], { ...baseEnv, VIBESPACE_API: cliBase, VIBESPACE_JOB_TOKEN: tok.j1 });
  ok(c1.code === 0 && /Macbook\s+network: yes · commands: yes/.test(c1.stdout), '⑩ vibespace-exit list with only VIBESPACE_JOB_TOKEN ⇒ what its conversation may', c1);
  const c2 = await cli(['list'], { ...baseEnv, VIBESPACE_API: cliBase, VIBESPACE_JOB_TOKEN: tok.j3 });
  ok(c2.code === 1 && /is not running/.test(c2.stderr) && /way out: the user resumes this job's conversation/.test(c2.stderr), '⑩ a refused job: the server\'s sentence and its way out', c2);
  const c3 = await cli(['list'], { ...baseEnv, VIBESPACE_API: cliBase });
  ok(c3.code === 2 && /not running inside a VibeSpace session or a Background Work job \(missing env\)/.test(c3.stderr), '⑩ no token at all ⇒ exit 2, said', c3);
}
await D.close();

// ── ⑪ REDS: each control's copy turns its leg red ──
console.log('⑪ red controls (mutant copies)');
{
  const M = mutantCopies('exitjob', REPO);
  // a copy whose legs THROW is no control: its facts are empty and its check below is red, the throw shown
  const threw = (e) => ({ threw: String((e && e.stack) || e).slice(0, 600), ended: {}, use: {}, journal: {}, count: {}, ask: {} });
  const routesSrc = fs.readFileSync(ROUTES, 'utf8');
  // (a) the door lends ANY live session — a job of an ungranted (or absent) owner admitted on another's grant
  const anyLent = anchored(routesSrc, "if (cid) for (const [tid, t] of activeSessions) if (addressableId(t) === cid) { s = t; id = tid; break; }", "for (const [tid, t] of activeSessions) if (addressableId(t)) { s = t; id = tid; break; }", 'any-lent');
  const Da = await doorLegs(M.write('src/server/exit-routes.js', anyLent, 'anylent'));
  const ra = await Da.call('POST', '/api/agent/exit/run', { machine: 'Macbook', cmd: 'id' }, Da.w.J.tokens.j3);
  ok(ra.status === 200, 'CONTROL (a): a door lending any live session runs the command of a job whose conversation is not running — the ⑨ owner leg goes red', ra);
  await Da.close();
  // (b) the door without the pending-fork rule — the fork carrying D's id is lent to D's job
  const noFork = anchored(routesSrc, 'if (addressableId(t) === cid) { s = t; id = tid; break; }', 'if ((t.claudeSessionId || t.backendSessionId) === cid) { s = t; id = tid; break; }', 'no-fork');
  const Db = await doorLegs(M.write('src/server/exit-routes.js', noFork, 'nofork'));
  const rb = await Db.call('GET', '/api/agent/exit', null, Db.w.J.tokens.j4);
  ok(!(rb.status === 409 && rb.j.code === 'owner_not_running'), 'CONTROL (b): without the pending-fork rule D\'s job is lent the fork — the ⑨ fork leg goes red', rb);
  await Db.close();
  const proxySrc = fs.readFileSync(path.join(REPO, 'src/exit-proxy.js'), 'utf8');
  // (c) the job's liveness cut
  const noLive = anchored(proxySrc, '  _jobLive(jobId) { try {', '  _jobLive(jobId) { return true; try {', 'no-live');   // the engine\'s «over» never heard
  const Oc = await managerLegs(M.load('src/exit-proxy.js', noLive, 'nolive').ExitProxyManager).catch(threw);
  ok(!Oc.threw && Oc.ended.check === true && Oc.ended.code !== 'conversation_gone', 'CONTROL (c): without the job\'s liveness its ended run\'s pair still connects — the ④ leg goes red', Oc.threw || Oc.ended);
  // (d) the pair keyed to the conversation
  const ownerPair = anchored(proxySrc, "  _holderOf(sessionId, as) { return as && as.job ? `job:${as.job.id}` : sessionId; }", '  _holderOf(sessionId, as) { return sessionId; }', 'owner-pair');
  const Od = await managerLegs(M.load('src/exit-proxy.js', ownerPair, 'ownerpair').ExitProxyManager).catch(threw);
  ok(!Od.threw && Od.use.own === false, 'CONTROL (d): the job\'s pair keyed to its conversation hands it the conversation\'s credentials — the ② leg goes red', Od.threw || Od.use);
  // (e) the journal without the job
  const noMark = anchored(proxySrc, "  _jobMark(as) { return as && as.job ? { job: String(as.job.id) } : {}; }", '  _jobMark(as) { return {}; }', 'no-mark');
  const Oe = await managerLegs(M.load('src/exit-proxy.js', noMark, 'nomark').ExitProxyManager).catch(threw);
  ok(!Oe.threw && Oe.journal.n === 1 && Oe.journal.job === undefined && Oe.count.n === 0, 'CONTROL (e): a journal without the job loses whose run it was (and the row\'s count) — the ① leg goes red', Oe.threw || { journal: Oe.journal, count: Oe.count });
  // (f) the ask refusal cut (the run's)
  const noAsk = anchored(proxySrc, "    if (j.access.run.ask && as) throw this._refused(session, sessionId, { as, code: 'ask_needs_person', grant: 'run', h, cmd });", '', 'no-ask');
  const Of = await managerLegs(M.load('src/exit-proxy.js', noAsk, 'noask').ExitProxyManager).catch(threw);
  ok(!Of.threw && Of.ask.items === 1 && Of.ask.code !== 'ask_needs_person', 'CONTROL (f): without the refusal the job files an ask a person must answer and waits on it — the ⑥ leg goes red', Of.threw || Of.ask);
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 6, label: 'mutant-copy (exitjob): ' })) ok(r.pass, r.name, r.detail);
}

report();
