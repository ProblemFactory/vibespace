#!/usr/bin/env node
// test-delivery-wake-line.mjs — the manager design's piece 7 (主开发 2026-11-17; narrowed 04:56Z / 05:02Z / 05:13Z): DELIVERIES
// RESUME THEIR ADDRESSEE, in process over the REAL parts — the ladder and its retry park (src/server/conversation-deliver.js:
// the `ended` rung), the hand-over (src/server/stash-handover.js claimForWake / handOverWake), the hub's ONE LINE
// (src/server/resume-line.js) and the start that runs on it (src/server/delivery-wake.js), the groups engine — over a stub inbox
// (a post = ONE input frame), a stub spend guard (its probe is recorded with `hold`), a stub resume road and kept records.
//   ① a RESTART-ended conversation: the guard asked as a PROBE (no hold) BEFORE the resume; ONE resume (by «VibeSpace, by
//      itself»); ONE input frame carrying the words and the design's last sentence; ONE ledger row; the line the window shows
//      — RED CONTROL: the spend ceiling exhausted ⇒ nothing resumes, nothing is posted or charged, the words keep waiting
//   ② the account at its limit ⇒ it waits and says until when; the guard is not asked, nothing resumes
//   ③ ended ON PURPOSE (a person's Terminate, an agent's end — alike): a delivery WITHOUT the grant waits — RED CONTROL: the
//      restart road applied to the same delivery resumes; WITH the grant it resumes, and the line names who allowed it (the
//      person, a manager key by name); no record at all waits even with the grant; archived never reaches the line
//   ④ THE STORM: 30 results for one conversation + 5 for five others ⇒ ONE owed wake each, at most TWO resumes at a time,
//      each conversation ONE frame
//   ⑤ A RESTART between the claim and the post delivers ONCE (the claim stamp released at boot; the park offers the wake again)
//   ⑥ the groups producer: a wake naming ONE stopped member is owed (a BARE hand-over: the group report rides the turn it
//      starts), the sender holds «owed»; a fan-out and a message without a wake only wait, said
//   (主开发 12:46Z, the cure round) ⑦ MONEY: an active goal / a timer mark / an unknown goal each WAIT — no probe, no resume, no
//      charge (RED CONTROL: the same delivery with no goal resumes) · ⑧ the kept record GOES on a resume: ended later by the
//      manager, an ungranted job waits · ⑨ ALREADY running: no hand-over, no «had been ended» into a live agent · ⑩ WHICH ACCOUNT:
//      the stated one is judged and handed to the reopen · ⑪ an unreadable limit waits · ⑫ a hand-over refused after the resume
//      leaves its line (⑫b a claim not on disk too, in its own words — RED CONTROL: the words dropped; ⑫c a person's turn that starts while the posting mark is waited for: no frame — RED CONTROL: not asked again; ⑫d the hub's stop in that wait: no frame, no charge, the next start hands it over — RED CONTROL: the stop not read) · ⑬ a wake that JOINS a key's resume looks again · ⑭ the REAL jobs engine into the park; a nested grant is
//      no grant · ⑮ the key's verb: reach first, with the owner's Task Groups
//   (place-8, 主开发 2026-11-20 03:35Z / 03:44Z) ㉑ the hand-over waits for THE RESUMED SESSION's inbox (a CLI answers once it started,
//      never at «created»), OFF the line; a miss gives the claim back and says it by name — RED CONTROLS: the wait removed (the
//      box's «no live inbox» after a reopen), the wait put back ON the line (a slow CLI holds another conversation's resume)
//      (主开发 04:07Z, NOT TAKEN → cured) ㉑ a start answering AFTER the line's bound still ends its claim (RED: the rest started only by
//      its asker); a delivery never reopens a kind that takes no message mid-session (RED: the row before); the belt after a reopen;
//      a pty exited with its socket alive is not «gone» (RED: the old rule); one registry read a tick shared by every wait
//      (主开发 04:50Z) …and the late start's own end is RECORDED — delivered, the ended row cleared (RED: the late end not written)
//   ㉒ the jobs engine's 30 s floor paces SOCKET posts: a floored delivery to an ENDED owner still owes its wake — RED CONTROL: the
//      owing line removed (the box's P and A at their second fire: «rate floor — queued for injection instead», never resumed)
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { RIG_DOOR_MS } from './lib/door-budget.mjs';
import { parkLanding, spellLanding, spellStats, spellWatch, unformedTail } from './lib/park-landing.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const { ok, counts } = checker();   // B-119d: THE ONE checker (scripts/lib/check.mjs) — a condition is a boolean, a name a string, else it throws
// 主开发 r11007 — THE SPLIT: the red copies of sections ㉖ to ㉘ (the stamp law at the resume line), and since r15417 those of ⑫c and ⑫d, run in the heavy twin
// scripts/test-delivery-wake-line-reds.mjs (DELIVERY_WAKE_LINE_REDS=1, this whole file), moved verbatim and guarded; the fast row keeps
// every green scene and every control that is not a mutant copy
const REDS = process.env.DELIVERY_WAKE_LINE_REDS === '1';
const twin = (what) => console.log(`  CONTROL (${what}): run by the heavy twin test-delivery-wake-line-reds (r11007)`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const SH = require(path.join(REPO, 'src/server/stash-handover.js'));
const RL = require(path.join(REPO, 'src/server/resume-line.js'));
const DWO = require(path.join(REPO, 'src/server/delivery-wake.js'));
const D = require(path.join(REPO, 'src/delivery-wake.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const AR = require(path.join(REPO, 'src/agent-routes.js'));
const JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const ROOT = scratchDir('dwl');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const T0 = 1_790_000_000_000;
const cidOf = (n) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
const RESTART = { stopReason: 'dead-socket-at-boot', stoppedAt: T0 - 60e3 };
// the stores chain's two roads (主开发 02:59Z): the wiring's gate both reopening roads pass, compiled from its source (its lines whole)
const WIRE_SRC = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8'), DELIVER_SRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
const MJ_DWL = mutantCopies('dwl-readopt', REPO);
const lineOfSrc = (src, head) => { const i = src.indexOf(head); if (i < 0) throw new Error('not found: ' + head); return src.slice(i, src.indexOf('\n', i)); };
const gateOf = (wire, deliver) => new Function('deliver', `let adoptedNow = null; ${lineOfSrc(wire, 'let remoteSettled = false;')}\n${lineOfSrc(wire, 'const REMOTE_READOPT_WORDS = ')}\n${lineOfSrc(wire, 'const resumeRoad = { reopen: null, kept: null, adopted:')}\n${lineOfSrc(wire, 'const reopenRoads = ')}\nreturn { resumeRoad, reopenRoads };`)(deliver);   // eslint-disable-line no-new-func
const PERSON = { stopReason: 'ended', stoppedAt: T0 - 60e3, endedBy: { kind: 'person', by: 'person' } };
const AGENT = { stopReason: 'ended', stoppedAt: T0 - 60e3, endedBy: { kind: 'agent', by: 'agent:c0', name: 'coordinator' } };
let seq = 0;

// 主开发 r11759 — THE RIG's OWN STAMP BUDGET (lane lg-store-writes): the product's three stamps before a post wait a bounded time for the
// park's landing (src/server/conversation-deliver.js: `stampLandMs`, three seconds off the loop since r15177 — untouched here). On a loaded
// test machine the real writer's write of the park crossed the bound (section ①, red on the .443 candidate at loads 44 and 62) and a scene that
// reads a stamp that LANDS read a put-back instead. Every rig without a writer of its own hands its deliverer the real writer through THIS
// seam: the wait a stamp asks (named by its `afterLanding`) is given RIG_STAMP_BUDGET_MS (at least what it asked); every other call is the
// real writer's, unchanged. The scenes read the road, never the disk's speed; a stamp that misses is PLACED (heldPark, sections ㉖ to ㉘).
// → {W, asked: each stamp's own bound}
const RIG_STAMP_BUDGET_MS = RIG_DOOR_MS;   // one number for the class (主开发 r15177, scripts/lib/door-budget.mjs); this seam keeps what each stamp ASKED
const PRODUCT_STAMP_MS = Number((/, stampLandMs = (\d+) \}\) \{/.exec(DELIVER_SRC) || [])[1]);
function stampBudgetWriter(onStamp = null) {
  const real = require(path.join(REPO, 'src/store-writer.js')).storeWriter(), asked = []; let stamp = false;
  const W = new Proxy(real, {
    get(t, k) {
      if (k === 'afterLanding') return (file, step, o) => { if (path.basename(String(file)) === 'msg-retry.json' && /stamp|posting mark/.test(String(o && o.what))) stamp = true; return t.afterLanding(file, step, o); };   // a stamp by its own words
      if (k === 'durable') return (file, o) => { if (!stamp) return t.durable(file, o); stamp = false; asked.push(o.timeoutMs); if (onStamp) onStamp(); return t.durable(file, { ...o, timeoutMs: Math.max(o.timeoutMs, RIG_STAMP_BUDGET_MS) }); };
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    },
  });
  return { W, asked };
}

/** the rig: the REAL ladder + park + hand-over + line + start; ONE manual clock for the park; `live` = the conversations running */
function rig(name, { onStamp = null, hosts = null, gateWire = null, deliverMod = DELIVER, dir = null, kept = {}, grants = {}, archived = new Set(), cap = null, limit = null, reopenHold = null, facts = {}, stated = {}, limitOf = null, refuseHandOver = false, already = new Set(), jobs = null, mod = DWO, postHook = null, backendOf = {}, rows = null, held = {}, cli = {}, tick = 0, clock = null, lineBound = null, shMod = SH, noMember = null, writer = null, t0 = null, landings = true } = {}) {
  const dataDir = dir || path.join(ROOT, name + '-' + (++seq));
  fs.mkdirSync(dataDir, { recursive: true });
  const c = { now: t0 || T0, timers: [] };   // r10993: `t0` = a process that starts later (a hub that was down)
  const retryClock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + Math.max(0, ms), fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
  const sessions = new Map(), live = new Set();
  const R = { c, dataDir, sessions, live, posts: [], notes: [], auths: [], probes: [], calls: [], reopens: [], lines: [], wakes: [], logs: [], inReopen: 0, maxInReopen: 0, payers: [], kept, grants, archived, inboxAsks: [], slept: [], sleepGate: null, sockets: new Set(), registryReads: 0 };
  R.marks = [];   // r10937: each mark the start's seam wrote at its reopen's answer, as the entry carries it then
  const log = (...a) => R.logs.push(a.join(' '));
  const own = writer ? null : stampBudgetWriter(onStamp);   // r11759: the rig's own stamp budget (a leg's own writer keeps its own)
  R.stampAsked = own ? own.asked : null;
  R.deliver = deliverMod.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log, renderBatch: AR.renderMsgStash, writer: writer || own.W,
    peerMsg: {
      findPeer: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null' } : null),
      postToPeer: async (peer, text) => { R.posts.push({ cid: peer.name, text }); if (postHook) return postHook(peer.name, text); return { ok: true, phase: 'written' }; },
      postChannelEvent: async () => ({ ok: false }),
    },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: (q) => { R.auths.push({ reason: q.reason, cid: q.cid }); if (refuseHandOver) return { ok: false, why: 'per-identity-hour', detail: 'the hour cap reached at the hand-over' }; return { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h' + R.auths.length } }; },
    noteSpend: (q) => { R.notes.push({ reason: q.reason, cid: q.cid }); }, releaseSpend: () => { },
  });
  R.deliver.onRetry?.((ev, cid, e, extra) => { if (ev === 'wake') R.wakes.push({ cid, ...extra }); });
  R.jm = typeof jobs === 'function' ? jobs(R) : null;
  R.view = shMod.create({ activeSessions: sessions, getDeliver: () => R.deliver, getJobs: () => R.jm, getGroups: () => R.ge || null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => c.now, dataDir });
  R.line = RL.createResumeLine({ start: (e) => (e.payload && typeof e.payload.run === 'function' ? e.payload.run(e) : { ok: false, why: 'no start' }), log: () => { }, ...(lineBound ? { startBoundMs: lineBound } : {}) });
  // the CLI registry's ids, ONE shared read a tick (`tick` null = the module's own tick; 0 = a read at every ask); `clock` = its time
  R.registryIds = (mod.sharedRegistryIds || DWO.sharedRegistryIds)({ read: () => { R.registryReads++; return new Set(live); }, ...(tick === null ? {} : { tickMs: tick }), clock: clock || (() => R.slept.reduce((a, b) => a + b, 0)) });
  R.reopenRoad = async (item, o) => {
    const cid = item.sessionKey.slice(item.sessionKey.indexOf(':') + 1);
    R.calls.push('reopen'); R.reopens.push({ cid, by: o && o.by, accountId: (o && o.accountId) || null });
    if (already.has(cid)) { live.add(cid); sessions.set('w-' + cid, { claudeSessionId: cid, backendSessionId: cid, name: 'running', mode: 'chat', backend: 'claude' }); return { ok: true, sessionId: 'w-' + cid, already: true }; }
    R.inReopen++; R.maxInReopen = Math.max(R.maxInReopen, R.inReopen);
    try { if (reopenHold) await reopenHold(cid); else await sleep(5); } finally { R.inReopen--; }
    if (!cli[cid]) live.add(cid);   // place-8: a CLI with a plan opens its inbox when its plan says (inboxOf below)
    sessions.set('w-' + cid, { claudeSessionId: cid, backendSessionId: cid, name: 'resumed', mode: 'chat', backend: backendOf[cid] || 'claude' });
    return { ok: true, sessionId: 'w-' + cid };
  };
  // the stores chain's two roads (主开发 02:59Z): the wiring's ONE gate both reopening roads pass, compiled from its source over this park
  if (gateWire) { R.gate = gateOf(gateWire, R.deliver); R.gate.resumeRoad.reopen = (item, o) => R.reopenRoad(item, o); }
  R.orch = mod.create({
    resumeLine: R.line, getStashHandover: () => R.view, now: () => c.now,
    seams: {
      keyOf: (cid) => ({ sessionKey: `${backendOf[cid] || 'claude'}:${cid}` }),
      // piece 4's reader's shape: the record's facts AND how it ended / who pays (the ORCH reads the kept record only through it)
      factsOf: async (key) => { const c = key.slice(key.indexOf(':') + 1); R.calls.push('kept'); const k = R.kept[c] || null; return { goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: (hosts && hosts[c]) || null, kept: !!k, stopReason: (k && k.stopReason) || null, stoppedAt: (k && k.stoppedAt) || null, endedBy: (k && k.endedBy) || null, accountId: (k && k.accountId) || null, ...(facts[c] || {}) }; },
      heldAccountOf: (key) => held[key.slice(key.indexOf(':') + 1)] || null,
      configAccountOf: (key) => stated[key.slice(key.indexOf(':') + 1)] || null,
      // no real wake drops a kept record since 主开发's 2026-11-19 03:25Z ruling: this seam only SEES ⑧'s RED (the drop put back)
      dropKept: async (key) => { const c = key.slice(key.indexOf(':') + 1); R.calls.push('dropKept'); const had = c in R.kept; delete R.kept[c]; return had; },
      isArchived: (key) => R.archived.has(key.slice(key.indexOf(':') + 1)),
      rowOf: (backend) => (rows && Object.hasOwn(rows, backend) ? rows[backend] : { headless: true, resumeContinues: 'goal' }),
      reopen: async (item, o) => (R.gate ? R.gate.reopenRoads(item, o) : R.reopenRoad(item, o)),
      noteResumed: (sid, line) => R.lines.push({ sid, line }),
      markPosting: (cid) => R.deliver.markEndedPosting(cid),
      markResumed: (cid, f) => { const done = R.deliver.markEndedResumed(cid, f); const e = R.deliver.endedEntries(cid).find((x) => x && x.resumedAs); if (done) R.marks.push(e ? { ...e.resumedAs } : null); return done; },   // r10937: the wiring's seam, as mounts-plugins-wiring hands it
      // place-8: THE RESUMED SESSION's inbox, through the wiring's own reader over this ladder; `cli[cid]` = when its CLI opens it
      // ({after: n} looks · {never} · {ends}: the session ends first) — none: open at «created» (the stub reopen adds it)
      inboxOf: Object.assign((cid, sid) => {
        const plan = cli[cid] || null; R.inboxAsks.push(cid);
        if (plan && plan.ends) sessions.delete(sid);
        if (plan && Number.isInteger(plan.after) && R.inboxAsks.filter((x) => x === cid).length > plan.after) live.add(cid);
        // {reattach: n}: its attach pty exited while its socket still answers (the re-attach window) for n looks, then its CLI is up
        if (plan && Number.isInteger(plan.reattach) && sessions.get(sid)) {
          const ss = sessions.get(sid);
          if (R.inboxAsks.filter((x) => x === cid).length <= plan.reattach) { ss.pty = null; ss.socketPath = 'sock-' + cid; R.sockets.add(ss.socketPath); }
          else { ss.pty = {}; live.add(cid); }
        }
        return (mod.inboxOfOver || DWO.inboxOfOver)({ deliver: () => R.deliver, activeSessions: sessions, isSocket: (q) => R.sockets.has(q), registryIds: R.registryIds })(cid, sid);
      }, { sessionGone: (sid) => { const rd = (mod.inboxOfOver || DWO.inboxOfOver)({ deliver: () => R.deliver, activeSessions: sessions, isSocket: (q) => R.sockets.has(q), registryIds: R.registryIds }); return typeof rd.sessionGone === 'function' ? rd.sessionGone(sid) : !sessions.get(sid); } }),   // r10993 T1: the wiring's reader, its session look with it
      noteLateWake: (cid, entry, a) => R.deliver.noteLateWake(cid, entry, a),   // the wiring's seam: a late start's own end, on the ladder's record
    },
    spendGuard: { authorize: (q) => { R.calls.push('probe'); R.payers.push(['budget', (q.session && q.session._accountId) || null]); R.probes.push({ reason: q.reason, hold: q.hold, identity: q.identity && q.identity.key }); return cap ? { ok: false, why: 'per-identity-hour', detail: cap } : { ok: true }; } },
    identityOf: (p) => { R.calls.push('identity'); R.payers.push(['identity', (p && p._accountId) || null]); return { key: 'slot-1', name: 'Personal' }; },
    ...(noMember ? { noMemberOf: () => { R.calls.push('no-member'); return { since: T0 - 60e3, by: 'mark', pool: noMember.pool }; } } : {}),   // B-87fd (3) (A): the engine's one fact, as server.js hands it
    quotaVerdictFor: (scope) => { R.calls.push('limit:' + scope); if (typeof limitOf === 'function') return limitOf(scope); return limit ? { usable: false, blockedUntil: limit } : { usable: true }; },
    usageCacheKeyFor: (payer) => (payer && payer._accountId) || 'k-1',
    jobGrantOf: (id) => R.grants[id] || { granted: false, by: null },
    sleep: (ms) => { R.slept.push(ms); return R.sleepGate || Promise.resolve(); },   // the wait's steps, counted (no wall clock); a gate holds them
    log,
  });
  R.deliver.registerEndedWake(Object.assign((cid, e) => R.orch.onEndedWake(cid, e), { caseOf: (cid) => R.orch.owedCaseOf(cid) }));   // (as the wiring has it: row B-bb2e)
  // 主开发 r10820 / r10825: THE SETTLE TAKES THE PARK's LANDING (record 3631's law, ONE text: scripts/lib/park-landing.mjs). A frame whose
  // stamp missed its own bound is NOT posted — put back; the writer's landing re-arms it at that same instant, and the clock's loop
  // below fires it. So after the posts in flight settle, WHILE the park's write is at the writer: its landing and the landing's own turns,
  // under the helper's named bound (PARK_LANDING_MS), which says what it saw. `landings: false` = the old settle
  const parkFile = path.join(dataDir, 'msg-retry.json'), spellOpen = spellWatch(R.logs);   // r10947: the landing waited ONLY while a stamp spell stands open
  // 主开发 r11072: a leg that HOLDS the park on purpose (heldPark, sections 26 to 28) judges the put-back road itself — while its hold
  // stands the helper reads the open spell as that scene (`placed`: never waited, never NOT FORMED); lifted, the spell is waited as ever
  R.settle = async () => { for (let i = 0; i < 4; i++) { await R.deliver.settleRetries(3000); if (landings) await spellLanding(R.deliver, parkFile, writer, spellOpen, { what: 'the settle', placed: writer && writer.placedHold }); await sleep(2); } };
  R.parkLanded = () => parkLanding(R.deliver, parkFile, writer);   // r11072: the park's write at the writer landed, under the helper's named bound (PARK_LANDING_MS), said at it
  R.advanceTo = async (to) => {
    for (;;) {
      c.timers.sort((x, y) => x.at - y.at);
      const t = c.timers[0];
      if (!t || t.at > to) break;
      c.timers.shift(); c.now = Math.max(c.now, t.at); t.fn(); await R.settle();
    }
    c.now = to; await R.settle();
  };
  R.at = (ms) => R.advanceTo(T0 + ms);
  /** a job result for an ended owner: the words stashed FIRST (durable), then the owed wake — the jobs producer's order */
  R.result = (cid, jobId, jobName, text) => {
    R.deliver.stashFor(cid, { source: 'agent', kind: 'notification', fromName: 'Background Work · ' + jobName, text });
    return R.deliver.parkEndedWake(cid, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · ' + jobName, reason: 'done', meta: { jobId, jobName, wake: 'result' } });
  };
  R.framesTo = (cid) => R.posts.filter((p) => p.cid === cid);
  return R;
}

/** r10846 — THE LANDING HELPER (lane lg-store-writes; lane bl-tests-a's legs ⑱ and ㉔ read the cured answer through it): a writer
 *  whose PARK writes the leg HOLDS at the writer (`hold()`: from the next write on) and LANDS (`land()`: the held bytes written, then the
 *  deliverer's own landing word, onWritten — it ends a stamp spell), every other store through the real writer. A posting mark misses
 *  its budget BY PLACEMENT, never by load, and nothing waits on the wall clock. → {W (the deliverer's `writer`), st, hold, land} */
function heldPark(parkFile) {
  const real = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
  const st = { holding: false, owed: null, held: 0, landed: 0, waiters: [], steps: [] };
  const land = () => {
    st.holding = false;
    const o = st.owed; st.owed = null;
    if (o) { let good = true; try { fs.writeFileSync(parkFile, o.produce(), { mode: 0o600 }); st.landed++; } catch (e) { good = false; if (o.onWritten) o.onWritten(false, e); } if (good && o.onWritten) o.onWritten(true); }
    for (const w of st.waiters.splice(0)) w(true);
    for (const f of st.steps.splice(0)) { try { f(); } catch { } }
    return !!o;
  };
  const W = {
    dirty(file, opts) { if (file !== parkFile) return real.dirty(file, opts); st.owed = opts; if (st.holding) { st.held++; return; } setImmediate(() => { if (!st.holding) land(); }); },
    pending(file) { return file === parkFile ? !!st.owed : real.pending(file); },
    placedHold: () => st.holding,   // 主开发 r11072: the leg's OWN hold, read by the rig's settle (the helper's `placed`): the spell it opens is the scene
    durable(file, o = {}) {
      if (file !== parkFile) return real.durable(file, o);
      if (!st.owed) return Promise.resolve(true);
      if (!st.holding) { land(); return Promise.resolve(true); }
      // HELD past every bound by placement: the answer a held write gives at its bound («not landed»), given at the next turn — a
      // wait on an unref'd timer here let the loop drain (gate 1 of r10846: «unsettled top-level await», rc 13, at the rig's settle)
      return new Promise((res) => setImmediate(() => res(false)));
    },
    flushSync(names, o) {
      const mine = (names || []).includes(parkFile), rest = (names || []).filter((f) => f !== parkFile), r = rest.length ? real.flushSync(rest, o) : { written: [], left: [], ms: 0 };
      if (mine && st.owed && !st.holding) land();
      return { ...r, left: [...((r && r.left) || []), ...(mine && st.owed ? [{ file: parkFile, name: 'msg-retry.write', why: 'held at the writer by the leg (a placed hold)' }] : [])] };
    },
    afterLanding(file, step, o) { if (file !== parkFile) return real.afterLanding(file, step, o); if (!st.owed) return Promise.resolve({ landed: true, value: step() }); return new Promise((res) => st.steps.push(() => res({ landed: true, value: step() }))); },
  };
  return { W, st, hold: () => { st.holding = true; }, land };
}

console.log('① a restart-ended conversation: the probe, then ONE resume, ONE frame, ONE ledger row, the seen line');
{
  const X = cidOf(1);
  const R = rig('restart', { kept: { [X]: RESTART } });
  const p = R.result(X, 'jb-n1', 'nightly report', 'nightly report finished: 3 files');
  ok(p.parked === true && R.deliver.endedEntries(X).length === 1, 'the words stashed, then the conversation is owed ONE wake (the park\'s ended rung)', p);
  await R.at(10);
  const iProbe = R.calls.indexOf('probe'), iReopen = R.calls.indexOf('reopen');
  ok(iProbe >= 0 && iReopen > iProbe && R.probes.length === 1 && R.probes[0].hold === false && R.probes[0].reason === 'job-notification',
    'the spend guard is asked as a PROBE (no hold) under the producer\'s own reason — BEFORE the resume', { calls: R.calls, probes: R.probes });
  ok(R.reopens.length === 1 && R.reopens[0].by === 'system:deliveries', 'ONE resume, by «VibeSpace, by itself» (never a person)', R.reopens);
  const fr = R.framesTo(X);
  ok(fr.length === 1 && fr[0].text.includes('nightly report finished') && fr[0].text.includes(D.FRAME_TAIL), 'ONE input frame: the words that waited, ending with the design\'s sentence', fr.map((f) => f.text.slice(-260)));
  ok(R.notes.length === 1 && R.notes[0].reason === 'job-notification', 'ONE ledger row, under the producer\'s reason (the hand-over\'s charge — the resume charges nothing)', R.notes);
  ok(R.deliver.stashCount(X) === 0 && R.deliver.endedEntries(X).length === 0 && R.wakes.some((w) => w.cid === X && w.outcome === 'delivered'), 'the stash drained, the owed wake ended, the producers told «delivered»', { stash: R.deliver.stashCount(X), wakes: R.wakes });
  const ln = R.lines[0] && R.lines[0].line;
  ok(!!ln && ln.key === 'Resumed {when} to deliver: {what}' && ln.params.what === 'nightly report' && ln.at >= T0 && ln.at <= R.c.now && ln.rule === 'restart' && !ln.by, 'rule 3: the resumed session carries the line its window shows — what resumed it and when', R.lines);
  ok(!!ln && JSON.stringify(ln.items) === JSON.stringify([{ kind: 'job', id: 'jb-n1', name: 'nightly report' }]), '…and what it is about by its id, for the sheet a press on it opens (row B-ae0a)', ln && ln.items);
  ok(Array.isArray(R.stampAsked) && R.stampAsked.length >= 1 && Number.isInteger(PRODUCT_STAMP_MS) && PRODUCT_STAMP_MS > 0 && R.stampAsked.every((b) => b === PRODUCT_STAMP_MS),
    'r11759 the rig\'s own stamp budget: the posting mark asked the product\'s own bound (stampLandMs, read from its source, untouched) and the rig\'s writer gave it RIG_STAMP_BUDGET_MS — the scene reads the road, never the disk\'s speed', { asked: R.stampAsked, product: PRODUCT_STAMP_MS });

  const Y = cidOf(2);
  const C = rig('cap', { kept: { [Y]: RESTART }, cap: 'the hour\'s 30 unattended turns on Personal are spent' });
  C.result(Y, 'jb-n2', 'nightly report', 'nightly report finished');
  await C.at(10);
  ok(C.probes.length === 1 && C.reopens.length === 0 && C.posts.length === 0 && C.notes.length === 0 && C.deliver.stashCount(Y) === 1,
    '① RED CONTROL: the spend ceiling exhausted ⇒ the probe refuses — nothing resumes, nothing is posted or charged, the words keep waiting', { probes: C.probes, reopens: C.reopens, posts: C.posts.length });
  ok(C.wakes.some((w) => w.cid === Y && w.outcome === 'refused' && w.code === 'spend' && /30 unattended/.test(w.why)), '…and the producers hear «refused», the guard\'s own words', C.wakes);
  const wy = C.view.waitingAll()[Y], wx = R.view.waitingAll()[X];
  ok(!!wy && wy.n === 1 && wy.code === 'spend' && wx === undefined, 'the ENDED row\'s fact: «1 notice is waiting — not resumed: the spend ceiling» (the refusal\'s code); a delivered one has none', { wy, wx });
}

console.log('② the account at its limit waits, and says until when');
{
  const X = cidOf(3), until = T0 + 3 * 3600e3;
  const R = rig('limit', { kept: { [X]: RESTART }, limit: until });
  R.result(X, 'jb-l', 'nightly report', 'done');
  await R.at(10);
  ok(R.probes.length === 0 && R.reopens.length === 0 && R.posts.length === 0, 'the guard is not asked, nothing resumes', { calls: R.calls });
  ok(R.wakes.some((w) => w.cid === X && w.outcome === 'refused' && w.code === 'limit' && w.until === until), 'the answer says the limit and UNTIL WHEN (the row reads it)', R.wakes);
  const w = R.view.waitingAll()[X];
  ok(!!w && w.n === 1 && w.code === 'limit' && w.until === until, '…the row\'s fact carries the limit and until when (the page words it in the viewer\'s zone)', w);
}

console.log('③ ended on purpose: only a delivery carrying the grant resumes it');
{
  const P = cidOf(4);
  const R = rig('person', { kept: { [P]: PERSON } });
  R.result(P, 'jb-sched', 'morning digest', 'the morning digest is ready');
  await R.at(10);
  ok(R.reopens.length === 0 && R.posts.length === 0 && R.probes.length === 0 && R.deliver.stashCount(P) === 1, 'a schedule WITHOUT the grant at a PERSON-ended conversation: nothing starts, nothing is asked of the guard, the words wait', { calls: R.calls });
  ok(R.wakes.some((w) => w.cid === P && w.code === 'ended_on_purpose' && /on purpose by a person/.test(w.why)), '…and the journal hears it was ended on purpose, and by whom', R.wakes);
  ok((R.view.waitingAll()[P] || {}).code === 'ended_on_purpose' && R.view.waitingAll()[P].n === 1, '…and its row says «1 notice is waiting — not resumed: ended on purpose»', R.view.waitingAll()[P]);
  const Rc = rig('person-control', { kept: { [P]: RESTART } });
  Rc.result(P, 'jb-sched', 'morning digest', 'the morning digest is ready');
  await Rc.at(10);
  ok(Rc.reopens.length === 1 && Rc.framesTo(P).length === 1, '③ RED CONTROL: the restart road applied to the same delivery resumes it — how it ended is what kept it waiting', { reopens: Rc.reopens });
  const G = rig('person-granted', { kept: { [P]: PERSON }, grants: { 'jb-sched': { granted: true, by: { kind: 'person', by: 'person', at: T0 - 9e5 } } } });
  G.result(P, 'jb-sched', 'morning digest', 'the morning digest is ready');
  await G.at(10);
  const gl = G.lines[0] && G.lines[0].line;
  ok(G.reopens.length === 1 && G.framesTo(P).length === 1 && G.notes.length === 1 && !!gl && /you allowed it/.test(gl.key) && !!gl.by && gl.by.kind === 'person' && gl.rule === 'granted' && gl.jobs[0] === 'jb-sched' && !!gl.allowed && gl.allowed.kind === 'person', 'the same schedule WITH the person\'s grant resumes it ONCE, and the window\'s line says the person allowed it', { reopens: G.reopens, lines: G.lines });
  const A = cidOf(5);
  const Ag = rig('agent', { kept: { [A]: AGENT } });
  Ag.result(A, 'jb-build', 'build', 'build failed');
  await Ag.at(10);
  const Ak = rig('agent-key', { kept: { [A]: AGENT }, grants: { 'jb-build': { granted: true, by: { kind: 'key', by: 'automation:ak-1', name: 'dispatch' } } } });
  Ak.result(A, 'jb-build', 'build', 'build failed');
  await Ak.at(10);
  const kl = Ak.lines[0] && Ak.lines[0].line;
  ok(Ag.reopens.length === 0 && Ag.wakes.some((w) => w.code === 'ended_on_purpose' && /coordinator/.test(w.why)) && Ak.reopens.length === 1 && !!kl && kl.params.by === 'dispatch' && !!kl.by && kl.by.kind === 'key',
    'an AGENT-ended conversation: its job WITHOUT the grant waits (the agent named); WITH a manager key\'s grant it resumes and the line names the key', { waits: Ag.wakes, line: kl });
  const U = cidOf(6);
  const Un = rig('unknown', { grants: { 'jb-u': { granted: true, by: { kind: 'person' } } } });
  Un.result(U, 'jb-u', 'sync', 'sync done');
  await Un.at(10);
  ok(Un.reopens.length === 0 && Un.wakes.some((w) => w.code === 'ended_unknown'), 'no record of how it ended ⇒ it waits even with the grant (unknown is not a restart)', Un.wakes);
  const Z = cidOf(7);
  const Ar = rig('archived', { kept: { [Z]: RESTART }, archived: new Set([Z]) });
  Ar.result(Z, 'jb-z', 'z', 'z done');
  await Ar.at(10);
  ok(Ar.reopens.length === 0 && Ar.calls.length === 0 && Ar.wakes.some((w) => w.code === 'archived'), 'an ARCHIVED conversation never reaches the line', { calls: Ar.calls, wakes: Ar.wakes });
}

console.log('④ the storm: 30 + 5 results, at most two resumes at a time');
{
  const S = cidOf(10), five = [11, 12, 13, 14, 15].map(cidOf);
  const kept = { [S]: RESTART }; for (const f of five) kept[f] = RESTART;
  const R = rig('storm', { kept, reopenHold: () => sleep(15) });
  const parks = [];
  for (let i = 0; i < 30; i++) parks.push(R.result(S, 'jb-s' + i, 'shard ' + i, `shard ${i} finished`));
  for (const f of five) parks.push(R.result(f, 'jb-' + f.slice(-2), 'job ' + f.slice(-2), 'done'));
  ok(parks.slice(1, 30).every((p) => p.merged === true) && R.deliver.endedEntries(S).length === 1 && R.deliver.endedEntries(S)[0].deliveries === 30, 'thirty results for ONE conversation ride ONE owed wake (deliveries: 30)', R.deliver.endedEntries(S).map((e) => e.deliveries));
  await R.at(10);
  await R.at(20);
  ok(R.reopens.length === 6 && R.maxInReopen <= 2 && R.maxInReopen >= 1, `six resumes in all, at most TWO at a time (the line's own bound; seen at once: ${R.maxInReopen})`, { reopens: R.reopens.length, max: R.maxInReopen });
  ok([S, ...five].every((x) => R.framesTo(x).length === 1) && R.notes.length === 6, 'each conversation ONE frame, ONE ledger row each (six in all)', { frames: [S, ...five].map((x) => R.framesTo(x).length), notes: R.notes.length });
}

console.log('⑤ a restart between the claim and the post delivers once');
{
  const X = cidOf(20);
  const dir = path.join(ROOT, 'restart-mid');
  let hung = false;
  const R1 = rig('mid1', { dir, kept: { [X]: RESTART }, reopenHold: () => { hung = true; return new Promise(() => { }); } });
  R1.result(X, 'jb-m', 'migration', 'the migration finished');
  R1.c.now = T0 + 10; for (const t of R1.c.timers.splice(0)) t.fn();
  for (let i = 0; i < 50 && !hung; i++) await sleep(5);
  ok(!!hung && R1.posts.length === 0, 'the first hub claimed the words and died inside the resume — nothing was posted', { hung, posts: R1.posts.length });
  const R2 = rig('mid2', { dir, kept: { [X]: RESTART } });
  await R2.at(20);
  const all = [...R1.posts, ...R2.posts].filter((p) => p.cid === X);
  ok(all.length === 1 && all[0].text.includes('the migration finished') && R2.deliver.stashCount(X) === 0, 'the next boot offers the wake again: ONE frame across both hubs, the words in it once, the stash drained', { frames: all.length, stash: R2.deliver.stashCount(X) });
}

console.log('⑥ the groups producer');
{
  const A = cidOf(30), B = cidOf(31), C = cidOf(32), Dd = cidOf(33);
  const R = rig('groups', { kept: { [B]: RESTART, [C]: PERSON } });
  R.live.add(A);
  const NAMES = { [A]: 'alpha', [B]: 'beta', [C]: 'gamma', [Dd]: 'delta' };
  const roster = Object.entries(NAMES).map(([cid, n]) => ({ cid, name: n, groups: ['tg1'], reachability: null }));
  const store = createChannelStore({ dir: path.join(R.dataDir, 'channels'), log: { info() { }, warn() { }, log() { } } });
  const eng = GE.create({ store, deliver: R.deliver, broadcast: () => { }, now: () => R.c.now, paceClock: () => R.c.now, roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  const one = await eng.sendToAgent({ from: A, to: 'beta', text: 'please pick up the review', wake: true });
  const held = (one.refused || []).find((x) => x.member === B);
  ok(!!one.ok && !!held && held.parked === true && held.reason === D.senderWords('owed', { ended: { is: 'restart' } }) && R.deliver.endedEntries(B).length === 1 && R.deliver.endedEntries(B)[0].producer === 'groups',
    'a wake naming ONE stopped member is OWED (producer groups, the pace\'s own reason) — the sender holds «owed», and the one case that holds: a restart ended it', { refused: one.refused, ended: R.deliver.endedEntries(B).map((e) => e.producer) });
  await R.at(10);
  const fb = R.framesTo(B);
  ok(R.reopens.some((r) => r.cid === B) && fb.length === 1 && /a message with a wake/.test(fb[0].text) && fb[0].text.includes(D.FRAME_TAIL) && !fb[0].text.includes('please pick up the review'),
    'restart-ended ⇒ resumed with a BARE hand-over: ONE frame that says who woke it — the message itself rides the turn\'s group report, never copied into the frame', fb.map((f) => f.text));
  const two = await eng.sendToAgent({ from: A, to: 'gamma', text: 'and you, the tests', wake: true });
  await R.at(20);
  ok(((two.refused || []).find((x) => x.member === C) || {}).reason === D.senderWords('owed', { ended: { is: 'on_purpose' } }), '…and its sender is told that one case, not the four (row B-bb2e)', two.refused);
  ok(!R.reopens.some((r) => r.cid === C) && R.wakes.some((w) => w.cid === C && w.code === 'ended_on_purpose'), 'a peer\'s wake never resumes a conversation ended ON PURPOSE (no grant is a peer\'s)', { two: two.refused, wakes: R.wakes.filter((w) => w.cid === C) });
  const g = await eng.create({ by: A, name: 'crew', members: ['beta', 'gamma', 'delta'], quiet: true });
  R.live.delete(B); R.sessions.delete('w-' + B);
  const fan = await eng.post({ group: g.group.id, from: A, text: 'everyone: standup notes are in', wake: true });
  const fanned = (fan.refused || []).filter((x) => /member\(s\) are ended/.test(x.reason));
  ok(fanned.length >= 2 && fanned.every((x) => !x.parked) && R.deliver.endedEntries(Dd).length === 0, 'a FAN-OUT wake only waits: no owed wake, and the sender is told «k member(s) are ended; this rides their next turn»', fan.refused);
  const quiet = await eng.sendToAgent({ from: A, to: 'delta', text: 'no rush', wake: false });
  ok(!!quiet.ok && R.deliver.endedEntries(Dd).length === 0, 'a message with NO wake only waits — nothing is owed', R.deliver.endedEntries(Dd));
}

console.log('⑥b B-2566\'s remainder (r1277 (7)): a wake to a member whose MACHINE cannot be reached tells its sender so — never «ended»');
{
  // the groups producer over the REAL park, its delivery answered as conversation-deliver answers a machine it cannot reach (no
  // handle, the list offline): the sender holds the wake (owed, not billed) with the machine's words — RED: the branch removed (a
  // copy of the groups engine) ⇒ the sender is told the conversation «was ended»
  const A = cidOf(40), Z = cidOf(41);
  const GSRC = fs.readFileSync(path.join(REPO, 'src/server/groups-engine.js'), 'utf8');
  const NOWORD = mutantCopies('dwl-unreachable-words', REPO).load('src/server/groups-engine.js', anchored(GSRC, "reason: DW.senderWords(r.unreachable ? 'unreachable' : 'owed'),", "reason: DW.senderWords('owed'),", 'unreachable-words-removed'), 'unreachable-words-removed');   // stale-pins: kept (the red copy's text: the words as they read before)
  const send = async (G, tag) => {
    const R = rig('groups-away-' + tag);
    R.live.add(A);
    const roster = [{ cid: A, name: 'alpha', groups: ['tg1'], reachability: null }, { cid: Z, name: 'zeta', groups: ['tg1'], reachability: null }];
    const store = createChannelStore({ dir: path.join(R.dataDir, 'channels'), log: { info() { }, warn() { }, log() { } } });
    const deliver = { ...R.deliver, deliverToConversation: async (cid, text, opts) => (cid === Z ? { ok: false, lane: 'remote-message', hostId: 'h-1', reason: 'the machine did not answer within 6000 ms', notRunning: true, unreachable: true, since: T0 - 3600e3 } : R.deliver.deliverToConversation(cid, text, opts)) };
    const eng = G.create({ store, deliver, broadcast: () => { }, now: () => R.c.now, paceClock: () => R.c.now, roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
    const one = await eng.sendToAgent({ from: A, to: 'zeta', text: 'the nightly numbers are in', wake: true });
    return { held: (one.refused || []).find((x) => x.member === Z) || null, owed: R.deliver.endedEntries(Z).length };
  };
  const g = await send(GE, 'g'), r = await send(NOWORD, 'r');
  ok(!!g.held && g.held.parked === true && g.held.owed === true && g.held.refused === 'ended' && g.held.reason === D.senderWords('unreachable') && /cannot be reached/.test(g.held.reason) && g.owed === 1,
    'a wake to a member whose machine cannot be reached: OWED (the park keeps it), and its sender is told the MACHINE cannot be reached — «kept and goes out when it replies»', g);
  ok(!!r.held && r.held.reason === D.senderWords('owed') && /was ended/.test(r.held.reason), '⑥b RED CONTROL: the branch removed (a copy of the groups engine) ⇒ the sender is told the conversation «was ended» — the leg above would be red', r);
}

console.log('⑥b2 row B-bb2e: the sender is told the one case that holds');
{
  const A = cidOf(42), Z = cidOf(43), GSRC = fs.readFileSync(path.join(REPO, 'src/server/groups-engine.js'), 'utf8');
  const told = async (G, tag, o) => {
    const R = rig('groups-case-' + tag, o); R.live.add(A); const roster = [A, Z].map((cid, i) => ({ cid, name: ['alpha', 'zeta'][i], groups: ['tg1'], reachability: null }));
    const store = createChannelStore({ dir: path.join(R.dataDir, 'channels'), log: { info() { }, warn() { }, log() { } } }), eng = G.create({ store, deliver: R.deliver, broadcast: () => { }, now: () => R.c.now, paceClock: () => R.c.now, roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
    const x = ((await eng.sendToAgent({ from: A, to: 'zeta', text: 'the nightly numbers are in', wake: true })).refused || []).find((y) => y.member === Z) || {}; return [x.parked === true && x.owed === true && x.refused === 'ended', x.reason, R.deliver.endedEntries(Z).length];
  };
  const word = (is, why) => D.senderWords('owed', { ended: { is, why } }), one = await told(GE, 'p', { kept: { [Z]: PERSON } }), two = await told(GE, 'a', { kept: { [Z]: RESTART }, archived: new Set([Z]) }), three = await told(GE, 'n', {});
  const red = await told(mutantCopies('dwl-case', REPO).load('src/server/groups-engine.js', anchored(GSRC, 'await deliver.endedCaseOf(m)', 'null', 'the-case-unasked'), 'the-case-unasked'), 'r', { kept: { [Z]: PERSON } });
  ok(one[1] === word('on_purpose') && two[1] === word('archived') && three[1] === word('waits', 'no record of how it ended was kept — it waits until it is resumed') && [one, two, three].every((x) => x[0] && x[2] === 1), 'ended on purpose, archived, or with no record of its end: each sender hears that one, and the wake is owed as ever', { one, two, three });
  ok(red[1] === D.senderWords('owed') && red[0], 'RED (it is not asked which holds): the sender reads all four and has to find out', red);
  // not known in time, or not at all: the four
  const asks = (seams) => DWO.create({ resumeLine: { submit() { throw new Error('nothing is started'); } }, caseWaitMs: 20, log() { }, seams: { keyOf: () => ({ sessionKey: 'claude:' + Z }), isArchived: () => false, factsOf: async () => ({ kept: true, stopReason: 'ended', stoppedAt: T0, endedBy: { kind: 'person' } }), ...seams } }).owedCaseOf(Z);
  const known = [await asks({}), await asks({ leftSince: () => 'cleared' }), await asks({ goesOnHere: () => true, namesNow: () => [] })], unknown = [await asks({ factsOf: () => new Promise((late) => { setTimeout(late, 400); }) }) /* (an answer that comes past the bound; the hub's own clock for it holds no process) */, await asks({ factsOf: async () => { throw new Error('gone'); } }), await asks({ isArchived: () => null }), await asks({ keyOf: () => ({ sessionKey: 'claude:' + Z, guessed: true }) }), await asks({ keyOf: () => null })];
  ok(JSON.stringify(known.map((x) => x && x.is)) === JSON.stringify(['on_purpose', 'cleared', 'moved']) && unknown.every((x) => x === null), 'a record that does not answer in time, a list that cannot be read, a program not known yet: nothing is said to hold, and nothing is started for the question', { known, unknown });
}

console.log('⑥c line 547\'s small (主开发 r2853): A WAKE NOBODY TYPED THAT HAS NOTHING NEW STARTS NO TURN');
{
  const SHSRC = fs.readFileSync(path.join(REPO, 'src/server/stash-handover.js'), 'utf8');
  const SH_EMPTY = mutantCopies('dwl-bare-empty', REPO).load('src/server/stash-handover.js', anchored(anchored(SHSRC, 'bare && groupsWaitingFor(cid) !== 0) prep = ', 'bare) prep = ', 'the empty claim as before'), 'if (prep.bare && groupsWaitingFor(here()) === 0) {', 'if (false) {', 'nor asked at the last door (B-0ec4)'), 'bare-empty');
  const Q = { info() { }, warn() { }, log() { } };
  const groupsOf = (R, A, B) => {
    const roster = [{ cid: A, name: 'alpha', groups: ['tg1'], reachability: null }, { cid: B, name: 'beta', groups: ['tg1'], reachability: null }];
    const store = createChannelStore({ dir: path.join(R.dataDir, 'channels'), log: Q });
    const eng = GE.create({ store, deliver: R.deliver, broadcast: () => { }, now: () => R.c.now, paceClock: () => R.c.now, roster: () => roster, groupSetting: () => 'none', log: Q });
    R.ge = eng;
    return { store, eng };
  };
  // (1) the wake owed to stopped B is parked; a TURN of B carries the report before the line runs it — nothing waits any more
  const nothingRun = async (shMod, tag) => {
    const A = cidOf(50), B = cidOf(51);
    const R = rig('bare-nothing-' + tag, { kept: { [B]: RESTART }, shMod });
    R.live.add(A);
    const { store, eng } = groupsOf(R, A, B);
    await eng.sendToAgent({ from: A, to: 'beta', text: 'please look at the review', wake: true });
    const parked = R.deliver.endedEntries(B).length;
    const rep = eng.reportsForTurn(B); await eng.commitReports(B, rep.marks);   // the report rode a turn: B has seen every word
    await R.at(10);
    try { store.close(); } catch { }
    return { parked, reopens: R.reopens.filter((r) => r.cid === B).length, frames: R.framesTo(B).length, refused: R.wakes.some((w) => w.cid === B && w.code === 'nothing_waiting') };
  };
  const nw = await nothingRun(SH, 'head');
  ok(nw.parked === 1 && nw.reopens === 0 && nw.frames === 0 && nw.refused, '⑥c a bare peer wake whose words a turn already carried: refused BY NAME (nothing_waiting) — no resume, no frame, no billed turn with nothing new', nw);
  const nwx = await nothingRun(SH_EMPTY, 'cut');
  ok(nwx.frames === 1 && nwx.reopens === 1, '⑥c RED CONTROL (the empty claim, as before): the conversation is resumed and a frame posted with nothing new in it — red', nwx);
  // (2) THE ROAD THE ROUND NAMED: the last run parked a wake for B (on disk); this start cannot read msg-retry.json (held); a new wake
  // RESUMES B while held and its turn carries every word; a RESTART while still held loses the record of that resume; the file then
  // reads and its older wake for B goes to the line — which finds nothing waiting: ONE resume in all
  const eio = (file) => { const real = fs.readFileSync; let n = 0; fs.readFileSync = function (p, ...a) { if (!n && path.resolve(String(p)) === file) { n++; throw Object.assign(new Error('EIO: stand-in'), { code: 'EIO' }); } return real.call(this, p, ...a); }; return () => { fs.readFileSync = real; }; };
  const restartRun = async (shMod, tag) => {
    const A = cidOf(52), B = cidOf(53);
    const R1 = rig('bare-restart1-' + tag, { kept: { [B]: RESTART }, shMod });
    R1.live.add(A);
    const g1 = groupsOf(R1, A, B);
    await g1.eng.sendToAgent({ from: A, to: 'beta', text: 'the first words', wake: true });   // parked, on disk — the hub stops before the line runs it
    R1.deliver.closeRetries(); try { g1.store.close(); } catch { }
    const file = path.resolve(path.join(R1.dataDir, 'msg-retry.json'));
    const onDisk = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8'))[B] || []).length : 0;
    let undo = eio(file);
    let R2; try { R2 = rig('bare-restart2-' + tag, { dir: R1.dataDir, kept: { [B]: RESTART }, shMod }); } finally { undo(); }
    R2.live.add(A);
    const g2 = groupsOf(R2, A, B);
    await g2.eng.sendToAgent({ from: A, to: 'beta', text: 'the second words', wake: true });
    await R2.at(10);   // resumed while held (a bare frame)
    const rep = g2.eng.reportsForTurn(B); await g2.eng.commitReports(B, rep.marks);   // its turn's report carried both
    const life2 = { held: !!R2.deliver.retryHeldState(), frames: R2.framesTo(B).length };
    R2.deliver.closeRetries(); try { g2.store.close(); } catch { }
    undo = eio(file);
    let R3; try { R3 = rig('bare-restart3-' + tag, { dir: R1.dataDir, kept: { [B]: RESTART }, shMod }); } finally { undo(); }
    R3.live.add(A);
    const g3 = groupsOf(R3, A, B);
    const held3 = !!R3.deliver.retryHeldState();
    R3.c.now = T0 + 31_000;
    await R3.deliver.noteTurnEnd({ claudeSessionId: A, backendSessionId: A, name: 'alpha', mode: 'chat', backend: 'claude' });   // a park road reads the file again
    for (let i = 0; i < 4; i++) { const p = R3.deliver._retryReading(); if (p) await p; await new Promise((z) => setImmediate(z)); }
    await R3.at(200_000);
    try { g3.store.close(); } catch { }
    return { onDisk, life2, held3, lifted: !R3.deliver.retryHeldState(), life3Frames: R3.framesTo(B).length, resumes: life2.frames + R3.framesTo(B).length };
  };
  const rs = await restartRun(SH, 'head');
  console.log(`    facts: ${JSON.stringify(rs)}`);
  ok(rs.onDisk === 1 && rs.life2.held && rs.life2.frames === 1 && rs.held3 && rs.lifted && rs.life3Frames === 0 && rs.resumes === 1, '⑥d delivered while held, a restart while still held, then the lift: the file\'s older wake finds nothing waiting — ONE resume in all', rs);
  const rsx = await restartRun(SH_EMPTY, 'cut');
  ok(rsx.resumes === 2, '⑥d RED CONTROL (the empty claim, as before): the file\'s older wake resumes B a SECOND time with nothing new — red', rsx);
}

console.log('⑦ money: a delivery keeps piece 4\'s refusals — a goal runs many turns, a wake authorises one');
{
  const cases = [['goal_active', { goal: 'active' }], ['timer_marked', { timerMark: true }], ['goal_unknown', { goal: 'unknown' }]];
  for (const [code, f] of cases) {
    const X = cidOf(40 + cases.findIndex((c) => c[0] === code));
    const R = rig('money-' + code, { kept: { [X]: RESTART }, facts: { [X]: f } });
    R.result(X, 'jb-g', 'nightly report', 'nightly report finished');
    await R.at(10);
    ok(R.probes.length === 0 && R.reopens.length === 0 && R.posts.length === 0 && R.notes.length === 0 && R.wakes.some((w) => w.cid === X && w.code === code) && (R.view.waitingAll()[X] || {}).code === code,
      `${code}: the words WAIT — no probe, no resume, 0 frames, 0 charges; the ended row says why`, { calls: R.calls, notes: R.notes.length, wakes: R.wakes });
  }
  const X = cidOf(43);
  const C = rig('money-control', { kept: { [X]: RESTART }, facts: { [X]: { goal: 'none' } } });
  C.result(X, 'jb-g', 'nightly report', 'nightly report finished');
  await C.at(10);
  ok(C.reopens.length === 1 && C.notes.length === 1, '⑦ RED CONTROL: the same delivery with NO goal resumes it — one resume, ONE charge (the goal is what kept it waiting)', { reopens: C.reopens.length, notes: C.notes.length });
}

console.log('⑧ the kept record is NOT dropped at the reopen (主开发 2026-11-19 03:25Z) — a later end on purpose is still never «a restart ended it»');
{
  const X = cidOf(50);
  const R = rig('kept-stays', { kept: { [X]: RESTART } });
  R.result(X, 'jb-hourly', 'hourly digest', 'digest one');
  await R.at(10);
  ok(R.reopens.length === 1 && !R.calls.includes('dropKept') && R.kept[X] === RESTART, 'resumed by a delivery ⇒ its kept restart record is NOT dropped at the reopen (a reopen that answered is registration: a hand-over turn that fails keeps its copy)', { calls: R.calls, kept: Object.keys(R.kept) });
  delete R.kept[X];   // the hand-over turn RAN: boot-restore consumeKeptOf takes the copy at its end (server.js noteTurnEnd; test-dead-socket-keeps-chat-meta holds it)
  R.live.delete(X); R.sessions.delete('w-' + X);   // the manager ends it — first with no record…
  R.result(X, 'jb-hourly', 'hourly digest', 'digest two');
  await R.at(20);
  R.kept[X] = AGENT;   // …and with its end record (piece 3's keepEnded)
  R.result(X, 'jb-hourly', 'hourly digest', 'digest three');
  await R.at(30);
  ok(R.reopens.length === 1 && R.wakes.filter((w) => w.cid === X && (w.code === 'ended_unknown' || w.code === 'ended_on_purpose')).length === 2,
    'ended by the manager, the UNGRANTED hourly job waits — with no record (unknown) and with its «ended» record alike', R.wakes.filter((w) => w.cid === X));
  // ended on purpose BEFORE the hand-over turn ended (the copy still kept): its own record outranks the restart's copy (boot-restore
  // endRank; test-end-obeys-verdict holds it) — the ungranted job waits, «a restart ended it» is never read
  const Z = cidOf(58);
  const E = rig('ended-before-turn-end', { kept: { [Z]: RESTART } });
  E.result(Z, 'jb-hourly', 'hourly digest', 'digest one');
  await E.at(10);
  E.live.delete(Z); E.sessions.delete('w-' + Z); E.kept[Z] = AGENT;
  E.result(Z, 'jb-hourly', 'hourly digest', 'digest two');
  await E.at(20);
  ok(E.reopens.length === 1 && E.wakes.some((w) => w.cid === Z && w.code === 'ended_on_purpose'), 'an end on purpose before the hand-over turn ended: its record stands over the restart copy — the UNGRANTED job WAITS (never resumed again as «a restart ended it»)', E.wakes.filter((w) => w.cid === Z));
  // ⑧ RED: the drop PUT BACK at the reopen (piece 7's MUST 2 as it was), on the line where the start ends at the reopen (line
  // numbers kept; place-8 moved the posting mark off the line, into handOverResumed, where the conversation key is not in scope)
  const DWSRC = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  const AT = "    // THE LINE'S PLACE ENDS AT THE REOPEN (place-8";
  if (DWSRC.split(AT).length !== 2) throw new Error('anchor missing: the start\'s end at the reopen');
  const MUTW = mutantCopies('wake-drop-put-back', REPO).load('src/server/delivery-wake.js', anchored(DWSRC, AT, "    try { if (typeof seams.dropKept === 'function') await seams.dropKept(key); } catch { } " + AT.trim(), 'drop-at-reopen'), 'drop-at-reopen');
  const Y = cidOf(57);
  const C = rig('drop-put-back', { kept: { [Y]: RESTART }, mod: MUTW });
  C.result(Y, 'jb-hourly', 'hourly digest', 'digest one');
  await C.at(10);
  ok(C.reopens.length === 1 && C.calls.includes('dropKept') && !(Y in C.kept), '⑧ RED CONTROL: the drop put back at the reopen — it ran (the plant took) and the kept copy is GONE at registration, before any turn ran', { calls: C.calls, kept: Object.keys(C.kept) });
}

console.log('⑨ a wake into a conversation that already runs');
{
  const X = cidOf(51);
  const R = rig('already', { kept: { [X]: RESTART }, already: new Set([X]) });
  R.result(X, 'jb-a', 'nightly report', 'nightly report finished');
  await R.at(10);
  ok(R.reopens.length === 1 && R.posts.length === 0 && R.notes.length === 0 && R.lines.length === 0 && !(R.view.waitingAll()[X] || {}).code && R.deliver.stashCount(X) === 1 && R.wakes.some((w) => w.cid === X && w.outcome === 'running'),
    'the reopen answers «already» ⇒ the claim goes back, NO hand-over («had been ended» never reaches a live agent), no charge, no resumed mark and no refusal note — the words ride its next turn', { posts: R.posts.length, lines: R.lines, stash: R.deliver.stashCount(X), wakes: R.wakes });
}

console.log('⑩ which account bills: the stated one is judged, and handed to the reopen');
{
  const X = cidOf(52), Y = cidOf(53), Z = cidOf(158), V = cidOf(159);
  const R = rig('account', { kept: { [X]: { ...RESTART, accountId: 'acct-A' }, [Y]: { ...RESTART, accountId: 'acct-A' }, [Z]: { ...RESTART, accountId: 'acct-A' }, [V]: { ...RESTART, accountId: 'acct-A' } }, stated: { [X]: 'acct-B', [Y]: 'acct-B', [Z]: 'subscription', [V]: 'acct-B' }, limitOf: (scope) => (scope === 'acct-B' && R.blockB ? { usable: false, blockedUntil: T0 + 7200e3 } : { usable: true }) });
  R.blockB = true;
  R.result(X, 'jb-x', 'x', 'x done');
  await R.at(10);
  ok(R.calls.includes('limit:acct-B') && !R.calls.includes('limit:acct-A') && R.reopens.length === 0 && R.wakes.some((w) => w.cid === X && w.code === 'limit'),
    'the conversation\'s STATED account (acct-B) is the one judged — at its limit it WAITS; the kept record\'s (acct-A) is never tried instead', { calls: R.calls, wakes: R.wakes });
  R.blockB = false;
  R.result(Y, 'jb-y', 'y', 'y done');
  await R.at(20);
  ok(R.reopens.length === 1 && R.reopens[0].accountId === 'acct-B', '…usable ⇒ the reopen is handed acct-B — the turn bills the account the gate judged, never another by this road', R.reopens);
  R.calls.length = R.payers.length = 0; R.result(Z, 'jb-z', 'z', 'z done');   // row B-8604: «this machine's login» picked for it
  await R.at(30);
  ok(R.calls.includes('limit:k-1') && !R.calls.includes('limit:subscription') && R.reopens.length === 2 && R.reopens[1].accountId === 'subscription', '…picked as «this machine\'s login»: that login\'s own limit is the one read (never one under the word itself, which nobody\'s reading fills), and the reopen is handed the pick', { calls: R.calls, reopens: R.reopens });
  ok(R.payers.length > 1 && ['identity', 'budget'].every((k) => R.payers.some((p) => p[0] === k)) && R.payers.every((p) => p[1] === null), '…and that login\'s own budget: who is asked for, and whom the guard counts it on, is this machine\'s login (no account named), never the word itself', R.payers);
  if (REDS) {
    const WORD = mutantCopies('wake-login-word', REPO).load('src/server/delivery-wake.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8'), "payer._accountId === 'subscription' ? { ...payer, _accountId: null, accountId: null } : payer;", 'payer;', 'the pick\'s word is the payer'), 'wake-login-word'), Q = rig('account-word', { mod: WORD, kept: { [Z]: { ...RESTART, accountId: 'acct-A' } }, stated: { [Z]: 'subscription' } });
    Q.result(Z, 'jb-z', 'z', 'z done'); await Q.at(10);
    ok(Q.calls.includes('limit:subscription') && !Q.calls.includes('limit:k-1') && Q.payers.length > 1 && Q.payers.every((p) => p[1] === 'subscription'), 'RED CONTROL (the pick\'s word taken for an account): the limit and the budget of an account named «subscription» are read, and nobody\'s reading fills those — red', { calls: Q.calls, payers: Q.payers });
  } else twin('b8604-login-word');
  // the account picked for it was REMOVED: the reopen's refusal ends the wake by its name (the create that gives it: test-stated-picks-whose ⑨)
  const REMOVED = 'The account this conversation resumes on was removed, so it can’t resume until you pick another.', posts = R.posts.length; R.reopenRoad = async () => { R.calls.push('reopen'); return { ok: false, why: REMOVED, i18n: { key: REMOVED } }; };
  R.result(V, 'jb-v', 'v', 'v done'); await R.at(40);
  const refused = R.wakes.filter((w) => w.cid === V && w.outcome === 'failed');
  ok(refused.length === 1 && refused[0].why === REMOVED && R.posts.length === posts && R.deliver.stashCount(V) === 1 && R.deliver.claimedCount(V) === 0, '…the account picked for it was removed since: the wake ends «failed» with that sentence, once; no turn is started, and the message waits in the conversation', { refused, posts: R.posts.length - posts, waits: R.deliver.stashCount(V) });
}

console.log('⑪b r3136 / r3285: a usage READING that cannot be told waits by name');
{
  const X = cidOf(131);
  const R = rig('reading', { kept: { [X]: RESTART }, limitOf: () => ({ usable: false, known: false, blockedUntil: 0, readingUnread: true, reason: 'its usage reading could not be read — unknown until it reads again' }) });
  R.result(X, 'jb-r', 'r', 'r done');
  await R.at(10);
  ok(R.probes.length === 0 && R.reopens.length === 0 && R.wakes.some((w) => w.cid === X && w.code === 'limit_unread' && /usage reading cannot be told/.test(w.why)), 'the verdict says its READING cannot be told ⇒ no probe, no resume — it waits BY NAME (limit_unread, the reading\'s words), never as an ordinary limit', R.wakes);
}

console.log('⑪ an unreadable limit waits, said');
{
  const X = cidOf(54);
  const R = rig('unread', { kept: { [X]: RESTART }, limitOf: () => { throw new Error('the reading store threw'); } });
  R.result(X, 'jb-u', 'u', 'u done');
  await R.at(10);
  ok(R.probes.length === 0 && R.reopens.length === 0 && R.wakes.some((w) => w.cid === X && w.code === 'limit_unread' && /could not be read/.test(w.why)), 'the limit could not be READ ⇒ no probe, no resume — it waits with its own words', R.wakes);
}

console.log('⑫ a hand-over refused AFTER the resume leaves its line');
{
  const X = cidOf(55);
  const R = rig('ho-refused', { kept: { [X]: RESTART }, refuseHandOver: true });
  R.result(X, 'jb-h', 'nightly report', 'done');
  await R.at(10);
  const ln = R.lines[0] && R.lines[0].line;
  ok(R.reopens.length === 1 && R.posts.length === 0 && !!ln && !!ln.refused && ln.refused.code === 'spend' && R.deliver.stashCount(X) === 1 && R.wakes.some((w) => w.cid === X && w.outcome === 'refused'),
    'the ceiling refuses the hand-over after the resume ⇒ the now-live window says why (code spend), the words wait for its next turn', { lines: R.lines, stash: R.deliver.stashCount(X) });
}
{
  // B-574d SET TWO (主开发 r15177): the resumed road's answer to a claim that is not on disk (stash-handover claimLanded, `claim_not_saved` — formed by its
  // own file held in test-delivery-short-waits W5; here that answer is PLACED, and what the wake makes of it is judged)
  const SAVED = '    if (parked && (jobsOn.landed || !waking.length)) return null;\n', SHS = fs.readFileSync(path.join(REPO, 'src/server/stash-handover.js'), 'utf8'), DWS = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  const REFUSAL = (/\n    (return \{ ok: false, code: 'claim_not_saved', id, error: '[^'\n]+' \};)\n/.exec(SHS) || [])[1] || '';
  const UNSAVED = mutantCopies('wake-claim-unsaved', REPO).load('src/server/stash-handover.js', anchored(SHS, SAVED, `    ${REFUSAL}\n`, 'claim-unsaved'), 'claim-unsaved');
  const run = async (tag, X, mod = DWO) => {
    const R = rig(tag, { kept: { [X]: RESTART }, shMod: UNSAVED, mod });
    R.result(X, 'jb-u', 'nightly report', 'done'); await R.at(10);
    const ln = R.lines[0] && R.lines[0].line, end = R.wakes.find((w) => w.cid === X && w.outcome === 'failed') || null;
    return { reopens: R.reopens.length, posts: R.posts.length, line: ln && ln.refused ? { code: ln.refused.code, why: ln.params.why } : null, end: end && { code: end.code, why: end.why }, stash: R.deliver.stashCount(X), claimed: R.deliver.claimedCount(X), charged: R.notes.length };
  };
  const words = 'the hand-over could not be saved to disk in time, so nothing was sent — the notices keep waiting';
  const g = await run('ho-unsaved', cidOf(150));
  ok(REFUSAL.includes(words) && g.reopens === 1 && g.posts === 0 && g.charged === 0 && !!g.line && g.line.code === 'handover_failed' && g.line.why === words && g.stash === 1 && g.claimed === 0,
    '⑫b a claim not on disk after the resume ⇒ nothing posted, nothing charged; the now-live window says it in the hand-over\'s own words; the words wait, unclaimed, for its next turn', g);
  const MUTE = mutantCopies('wake-unsaved-mute', REPO).load('src/server/delivery-wake.js', anchored(DWS, "const why = (ho && ho.error) || 'the hand-over did not land';", "const why = 'the hand-over did not land';", 'unsaved-mute'), 'unsaved-mute');
  const x = await run('ho-unsaved-mute', cidOf(151), MUTE);
  ok(x.reopens === 1 && x.posts === 0 && !!x.line && x.line.why === 'the hand-over did not land', `⑫b RED CONTROL (the hand-over's words dropped): the window says «${x.line && x.line.why}» — nobody reads that the disk did not take it`, x);
}
{
  // B-574d (主开发 r15177): the posting mark is waited for OFF the loop — a person's message may start a turn on the resumed conversation inside
  // that wait: the last door asks again once the mark landed, and the words ride that turn
  const run = async (tag, X, deliverMod = DELIVER) => {
    let R = null, asked = 0;
    R = rig(tag, { kept: { [X]: RESTART }, deliverMod, onStamp: () => { const s = R.sessions.get('w-' + X); if (s) { asked++; s._turnStateSeen = true; s._isStreaming = true; } } });
    R.result(X, 'jb-t', 'nightly report', 'done'); await R.at(10);
    return { asked, reopens: R.reopens.length, frames: R.framesTo(X).length, charged: R.notes.length, stash: R.deliver.stashCount(X), claimed: R.deliver.claimedCount(X), wakes: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome) };
  };
  const g = await run('ho-turn-in-mark', cidOf(152));
  ok(g.asked === 1 && g.reopens === 1 && g.frames === 0 && g.charged === 0 && g.stash === 1 && g.claimed === 0 && g.wakes.join() === 'running',
    '⑫c a person\'s turn starts while the posting mark is waited for ⇒ «running»: no frame into that turn, no charge, the words wait for it, unclaimed', g);
  if (REDS) {   // 主开发 r15417: the three red copies of ⑫c and ⑫d in the twin too (the file read 9075 ms QUIET before these scenes)
  const ONCE = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, "    if (retryClosed || another()) {", '    if (retryClosed) {', 'r15177-asked-once'), 'r15177-asked-once');
  const x = await run('ho-turn-in-mark-red', cidOf(153), ONCE);
  ok(x.asked === 1 && x.frames === 1 && x.charged === 1, `⑫c RED CONTROL (another hand asked once, before the wait): the frame goes into the person's running turn, charged (${x.frames})`, x);
  } else twin('r15177-asked-once');
}
{
  // B-574d (主开发 r15177 / r15230): THE HUB'S STOP begins while the posting mark is waited for — no frame leaves after it, nothing is charged, and the
  // next start hands the frame to the session this wake resumed (it lived through the stop): never a second reopen
  // `held`: the storage takes nothing from the mark on (heldPark): the stop's own write does not land either, and the mark misses its bound
  const run = async (tag, X, deliverMod = DELIVER, held = false) => {
    let R = null, asked = 0;
    const dir = held ? path.join(ROOT, `${tag}-held`) : null, HP = held ? heldPark(path.join(dir, 'msg-retry.json')) : null, stops = () => { asked++; if (HP) HP.hold(); R.deliver.closeRetries(); };
    R = rig(tag, { kept: { [X]: RESTART }, deliverMod, ...(HP ? { dir, writer: { ...HP.W, afterLanding: (file, step, o) => { if (/posting mark/.test(String(o && o.what))) stops(); return HP.W.afterLanding(file, step, o); } } } : { onStamp: stops }) });
    R.result(X, 'jb-c', 'nightly report', 'nightly report finished: 3 files'); await R.at(10);
    if (HP) HP.land();
    await R.deliver.whenRetryOnDisk({ timeoutMs: RIG_STAMP_BUDGET_MS }); await R.deliver.whenStashOnDisk({ timeoutMs: RIG_STAMP_BUDGET_MS });
    const e = R.deliver.endedEntries(X)[0] || null;
    const at = { asked, reopens: R.reopens.length, frames: R.framesTo(X).length, charged: R.notes.length, owed: R.deliver.endedEntries(X).length, mark: e && e.resumedAs ? { sessionId: e.resumedAs.sessionId, tries: e.resumedAs.tries } : null, claimed: R.deliver.claimedCount(X), lines: R.lines.length };
    return { R, at };
  };
  const X = cidOf(154), s = await run('ho-stop-in-mark', X);
  ok(s.at.asked === 1 && s.at.reopens === 1 && s.at.frames === 0 && s.at.charged === 0 && s.at.owed === 1 && s.at.claimed === 0 && !!s.at.mark && s.at.mark.sessionId === 'w-' + X && s.at.mark.tries === 0 && s.at.lines === 0,
    '⑫d the hub\'s stop begins while the posting mark is waited for: no frame, no charge; the wake stays owed, marked with the session it resumed, no miss counted; the window says nothing (nothing was refused)', s.at);
  const N = rig('ho-stop-next', { dir: s.R.dataDir, kept: { [X]: RESTART }, t0: s.R.c.now + 60e3 });
  N.live.add(X); N.sessions.set('w-' + X, { claudeSessionId: X, backendSessionId: X, name: 'resumed', mode: 'chat', backend: 'claude' });
  await N.advanceTo(N.c.now + 10 * 60e3);
  const n = { reopens: N.reopens.length, frames: N.framesTo(X).length, words: N.framesTo(X).some((f) => f.text.includes('nightly report finished')), charged: N.notes.length, owed: N.deliver.endedEntries(X).length };
  ok(n.reopens === 0 && n.frames === 1 && n.words && n.charged === 1 && n.owed === 0, '⑫d …the next start hands the frame over to it: one frame with the words, charged once, no second reopen', n);
  if (REDS) {
  const STOPS = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, "    if (retryClosed || another()) {", '    if (another()) {', 'r15177-stop-unread'), 'r15177-stop-unread');
  const x = await run('ho-stop-in-mark-red', cidOf(155), STOPS);
  ok(x.at.asked === 1 && x.at.frames === 1 && x.at.charged === 1, `⑫d RED CONTROL (the stop is not read again): a frame leaves after the stop began, charged (${x.at.frames})`, x.at);
  } else twin('r15177-stop-unread');
  // …and the mark MISSED its bound while the hub was stopping (主开发 r15417): the stop's own answer, never the disk's — no line in the window, no miss counted
  const m = await run('ho-stop-mark-missed', cidOf(156), DELIVER, true);
  ok(m.at.asked === 1 && m.at.reopens === 1 && m.at.frames === 0 && m.at.charged === 0 && m.at.owed === 1 && m.at.claimed === 0 && !!m.at.mark && m.at.mark.tries === 0 && m.at.lines === 0,
    '⑫d the mark misses its bound while the hub stops: no frame, the wake owed and marked — the window says nothing and no miss is counted', m.at);
  if (REDS) {
  const MISSED = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, '    if (!landed && !retryClosed) {', '    if (!landed) {', 'r15417-miss-first'), 'r15417-miss-first');
  const mx = await run('ho-stop-mark-missed-red', cidOf(157), MISSED, true);
  ok(mx.at.asked === 1 && mx.at.frames === 0 && mx.at.lines === 1 && !!mx.at.mark && mx.at.mark.tries === 1, `⑫d RED CONTROL (the miss read before the stop): the window gets the refusal line (${mx.at.lines}) and one miss is counted (${mx.at.mark && mx.at.mark.tries})`, mx.at);
  } else twin('r15417-miss-first');
}

console.log('⑬ a wake that joins a key\'s resume looks again');
{
  const X = cidOf(56);
  const R = rig('join', { kept: { [X]: RESTART } });
  let release; const hold = new Promise((r) => { release = r; });
  const key = R.line.submit({ target: `claude:${X}`, by: 'ak-1', payload: { run: async () => { await hold; R.live.add(X); R.sessions.set('w-' + X, { claudeSessionId: X, backendSessionId: X, name: 'by key', mode: 'chat', backend: 'claude' }); return { ok: true, sessionId: 'w-' + X }; } } });
  R.result(X, 'jb-j', 'nightly report', 'nightly report finished');
  const at = R.at(10);
  await sleep(30); release();
  await at; await key.result;
  await R.at(20);
  ok(R.reopens.length === 0 && R.posts.length === 0 && R.wakes.some((w) => w.cid === X && w.outcome === 'running') && R.deliver.stashCount(X) === 1,
    'the wake JOINED the key\'s resume: it waited for that answer, looked again, found it running — no second resume, no hand-over; the words ride its next turn', { wakes: R.wakes, reopens: R.reopens.length });
}

console.log('⑭ the REAL jobs engine into the park; a nested grant is no grant');
{
  const X = cidOf(60);
  const OWNX = { conversation: { id: X }, sessionId: 's-x', sessionCreatedAt: 1, groupsSnapshot: [] };
  const CALLER = { conversationId: X, sessionId: 's-x', sessionCreatedAt: 1, groups: new Set() };
  const R = rig('real-jobs', { kept: { [X]: RESTART }, jobs: (Rg) => {
    const jdir = path.join(Rg.dataDir, 'jobs'); fs.mkdirSync(jdir, { recursive: true });
    const jm = new JobManager({ dataDir: jdir, broadcast() { }, log() { }, notifyUser: () => ({ ok: true }), groupNotifyFor: () => null, notifyGlobal: () => true, peerReachable: (cid) => Rg.live.has(cid),
      deliverToConversation: (cid, text, opts) => Rg.deliver.deliverToConversation(cid, text, opts), onRetry: (fn) => Rg.deliver.onRetry(fn), parkEndedWake: (cid, o) => Rg.deliver.parkEndedWake(cid, o) });
    jm.init(); for (const t of jm._timers || []) clearInterval(t);
    return jm;
  } });
  const cr = R.jm.create({ kind: 'cron', name: 'standup-reminder', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: 'post the standup notes' }, owner: OWNX, access: { view: 'group', control: 'session' } }, CALLER);
  ok(!!cr.job, 'an agent registers a notify cron (the real engine)', cr.error);
  R.jm._fireCron(R.jm.jobs.get(cr.job.id), 'cron');
  for (let i = 0; i < 20 && !R.deliver.endedEntries(X).length; i++) await sleep(5);
  const owed = R.deliver.endedEntries(X)[0];
  ok(!!owed && owed.producer === 'jobs' && owed.metas[0].jobId === cr.job.id && R.jm.notifCount(X) === 1, 'its reminder for the ENDED owner: stashed in the engine\'s own store FIRST, then ONE owed wake on the park (producer jobs, the job named)', owed);
  await R.at(10);
  const fr = R.framesTo(X);
  ok(R.reopens.length === 1 && fr.length === 1 && fr[0].text.includes('post the standup notes') && R.jm.notifCount(X) === 0, 'restart-ended ⇒ resumed: ONE frame carrying the reminder, the engine\'s stash drained', fr.map((f) => f.text.slice(0, 200)));
  const nested = R.jm.create({ kind: 'cron', name: 'nightly-build', schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['sh', '-c', 'true'] }, wakesEndedOwner: true, wakeGrantBy: { by: 'agent', kind: 'person' } } }, owner: OWNX, access: { view: 'group', control: 'session' } }, CALLER);
  const stored = nested.job && R.jm.jobs.get(nested.job.id);
  const run = stored && { ...stored.action.task, id: 'jb-run-planted', kind: 'task', name: 'nightly-build run', owner: OWNX, cronParent: stored.id, wakesEndedOwner: true };
  if (run) R.jm.jobs.set(run.id, run);
  ok(!!stored && !('wakesEndedOwner' in stored.action.task) && !('wakeGrantBy' in stored.action.task) && R.jm.wakeGrantOf(stored.id).granted === false && R.jm.wakeGrantOf('jb-run-planted').granted === false,
    'a grant NESTED in a schedule\'s task registers as not granted: the stored task drops both fields, and a run that carries one is read through its schedule only', stored && stored.action);
}

console.log('⑮ the key\'s verb: reach first, with the owner conversation\'s Task Groups');
{
  const dir = path.join(ROOT, 'verb-jobs'); fs.mkdirSync(dir, { recursive: true });
  const jm = new JobManager({ dataDir: dir, broadcast() { }, log() { }, notifyUser: () => ({ ok: true }), groupNotifyFor: () => null, notifyGlobal: () => true, peerReachable: () => false, deliverToConversation: async () => ({ ok: false }) });
  jm.init(); for (const t of jm._timers || []) clearInterval(t);
  const O = cidOf(70);
  const own = { conversation: { id: O }, sessionId: 's-o', sessionCreatedAt: 1, groupsSnapshot: [] };
  const cron = jm.create({ kind: 'cron', name: 'weekly', schedule: { everyMs: 3600e3 * 24 }, action: { type: 'notify', text: 'w' }, owner: own, access: { view: 'group', control: 'session' } }, { conversationId: O, sessionId: 's-o', sessionCreatedAt: 1, groups: new Set() }).job;
  jm.jobs.set('jb-run-of-weekly', { id: 'jb-run-of-weekly', kind: 'task', name: 'weekly run', owner: own, cronParent: cron.id, state: 'done', runs: [] });
  const asked = [];
  const V = DWO.automationVerbs({ jobs: () => jm, groupsOf: (cid) => (cid === O ? ['T-ops'] : []), keyNameOf: () => 'dispatch' })['jobs.wakeGrant'];
  const no = (v) => ({ ok: false, code: 'not_granted', why: 'out of reach' });
  const a1 = await V({ job: cron.id, grant: true }, { caller: {}, keyId: 'ak-1', identity: 'automation:ak-1', reach: (q) => { asked.push(q); return no(q); } });
  const a2 = await V({ job: 'jb-run-of-weekly', grant: true }, { caller: {}, keyId: 'ak-1', identity: 'automation:ak-1', reach: no });
  ok(!a1.ok && a1.why === 'the key does not reach that job' && !a2.ok && a2.why === a1.why && !/schedule|person/.test(a2.why) && asked[0].conversationId === O && asked[0].groups.join() === 'T-ops' && jm.jobs.get(cron.id).wakesEndedOwner !== true,
    'out of reach ⇒ refused by name — the SAME words for a schedule and for a run (no more than an existence), the reach asked of the owner WITH its Task Groups, nothing written', { a1, a2, asked });
  const a3 = await V({ job: cron.id, grant: true }, { caller: {}, keyId: 'ak-1', identity: 'automation:ak-1', reach: () => ({ ok: true, by: 'grant' }) });
  ok(!!a3.ok && a3.grant === true && a3.by.kind === 'key' && a3.by.name === 'dispatch' && jm.wakeGrantOf(cron.id).granted === true, 'in reach ⇒ the key sets the grant; the row records the key by name', a3);
  // THE STORE HELD UNREAD (the hold's law, 主开发 2026-11-19 05:42Z): a key reaching «everything EXCEPT T-ops», the owner IS in T-ops,
  // the store held (its groups read []) — the reach hands the hold's fact, refused BY NAME, nothing written; RED: the fact dropped ⇒ set
  const GH = require(path.join(REPO, 'src/server/groups-hold.js')), AK = require(path.join(REPO, 'src/automation-keys.js'));
  const EXC = [{ door: 'automation-key-reach', resource: 'K-1', to: [{ kind: 'everyone' }], except: [{ kind: 'group', id: 'T-ops' }] }];
  const reachExc = (t) => AK.reachVerdict({ keyId: 'K-1', caller: cidOf(71), target: t, reach: 'instance', reachRows: EXC });
  const cron2 = jm.create({ kind: 'cron', name: 'daily', schedule: { everyMs: 3600e3 * 24 }, action: { type: 'notify', text: 'd' }, owner: own, access: { view: 'group', control: 'session' } }, { conversationId: O, sessionId: 's-o', sessionCreatedAt: 1, groups: new Set() }).job;
  const verbOf = (M) => M.automationVerbs({ jobs: () => jm, groupsOf: () => [], keyNameOf: () => 'dispatch' })['jobs.wakeGrant'];   // held: the owner's groups read []
  const DW_SRC = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  const AT_FACT = "reach({ conversationId: owner, webuiId: null, groups, inherited: inherited || [], ...(inherited === null || unread ? { groupsUnreadable: true } : {}), ...(lost ? { folderUnknown: lost } : {}), ...require('./groups-hold.js').fact() })";   // lane lg-group-parents (restack 415): + the owner's lineage
  const DWD = mutantCopies('wake-grant-held', REPO).load('src/server/delivery-wake.js', anchored(DW_SRC, AT_FACT, "reach({ conversationId: owner, webuiId: null, groups, inherited: inherited || [], ...(inherited === null || unread ? { groupsUnreadable: true } : {}), ...(lost ? { folderUnknown: lost } : {}) })", 'wake-grant-fact-dropped'), 'wake-grant-fact-dropped');
  // row B-5418: the job of a member of a team — whose it is is said here as at every other verb, and nothing else a reach says is
  const TEAMS = "(v.code === 'groups_unreadable' || v.code === 'team_member')", worker = (M, code) => verbOf(M)({ job: cron.id, grant: true }, { caller: {}, keyId: 'ak-1', identity: 'automation:ak-1', reach: () => ({ ok: false, code, why: 'it is of a team: no key does' }) });
  const tw = await worker(DWO, 'team_member'), tOther = await worker(DWO, 'excepted'), twRed = await worker(mutantCopies('wake-grant-team', REPO).load('src/server/delivery-wake.js', anchored(DW_SRC, TEAMS, "v.code === 'groups_unreadable'", 'wake-grant-team-unsaid'), 'wake-grant-team-unsaid'), 'team_member');
  ok(!tw.ok && tw.code === 'team_member' && /no key does/.test(tw.why) && tOther.why === 'the key does not reach that job' && twRed.why === tOther.why, 'the job of a team\'s member: a key is told whose it is; RED (left out): only that its key does not reach the job', { tw, tOther, twRed });
  const CTX = { caller: {}, keyId: 'K-1', identity: 'automation:K-1', reach: reachExc };
  GH.setHeld(() => true);
  let h1, h1Wrote, hRed;
  // (the verb is async: THE ONE DOOR lands off the loop — lane lg-store-writes)
  try { h1 = await verbOf(DWO)({ job: cron2.id, grant: true }, CTX); h1Wrote = jm.wakeGrantOf(cron2.id).granted === true; hRed = await verbOf(DWD)({ job: cron2.id, grant: true }, CTX); } finally { GH.setHeld(() => false); }   // the grant READ BACK before the red control writes the same store
  ok(!h1.ok && h1.code === 'groups_unreadable' && /Task Groups could not be read just now/.test(h1.why || '') && h1Wrote === false, 'the store HELD: a key reaching «everything except T-ops» is refused BY NAME for T-ops\' job (groups_unreadable, its words) — never judged «in no group» — and NOTHING written (the grant read back: still not granted)', { h1, h1Wrote });
  // WHAT ITS CONVERSATION IS CALLED NOW (r16113): the key's opened row follows an id change, so its reach is asked by the new name; and while that name is not known, nothing is judged
  { const cron3 = jm.create({ kind: 'cron', name: 'monthly', schedule: { everyMs: 3600e3 * 24 }, action: { type: 'notify', text: 'm' }, owner: own, access: { view: 'group', control: 'session' } }, { conversationId: O, sessionId: 's-o', sessionCreatedAt: 1, groups: new Set() }).job, NOW = cidOf(72);
    const opener = (t) => AK.reachVerdict({ keyId: 'ak-0000000000a1', caller: cidOf(71), target: t, reach: 'opened', opened: [{ keyId: 'ak-0000000000a1', webuiId: 's-o', conversationId: NOW, at: 1 }] }), ask = (M) => verbOf(M)({ job: cron3.id, grant: true }, { caller: {}, keyId: 'ak-0000000000a1', identity: 'automation:ak-0000000000a1', reach: opener });
    const OLD = mutantCopies('wake-grant-old-name', REPO).load('src/server/delivery-wake.js', anchored(DW_SRC, 'owner = H.ownerNow(top);', 'owner = top && top.owner && top.owner.conversation && top.owner.conversation.id;', 'wake-grant-old-name'), 'wake-grant-old-name');
    let red, unread, now; GH.setOwnerNow((cid) => (cid === O ? NOW : cid)); try { red = await ask(OLD); now = await ask(DWO); GH.setOwnerNow(() => null); GH.setHeld(() => true); unread = await ask(DWO); } finally { GH.setOwnerNow(null); GH.setHeld(() => false); }
    ok(now.ok === true && now.owner === NOW && red.code === 'not_granted' && unread.code === 'groups_unreadable' && /^which conversation this job belongs to is not known just now/.test(unread.why), 'a conversation the key opened got another id: its job is reached by the name it has now (RED: by the id the job was made under, not granted); while that name cannot be read, refused by name', { now, red, unread }); }
  ok(hRed.ok === true && jm.wakeGrantOf(cron2.id).granted === true, 'RED CONTROL: the fact dropped — the key «except T-ops» SETS the wake grant of T-ops\' job while the store is held (the harm the law exists for)', hRed);
}

console.log('⑯ an unknown goal: a harness whose resume continues nothing goes; an undeclared row waits');
{
  const A = cidOf(80), B = cidOf(81);
  const R = rig('unknown-rows', { kept: { [A]: RESTART, [B]: RESTART }, facts: { [A]: { goal: 'unknown' }, [B]: { goal: 'unknown' } }, backendOf: { [A]: 'claude', [B]: 'newcli' }, rows: { claude: { headless: true, resumeContinues: 'nothing' }, newcli: { headless: true } } });
  R.result(A, 'jb-a', 'a', 'a done'); R.result(B, 'jb-b', 'b', 'b done');
  await R.at(10);
  ok(R.reopens.some((r) => r.cid === A) && !R.reopens.some((r) => r.cid === B) && R.wakes.some((w) => w.cid === B && (w.code === 'harness_unread' || w.code === 'goal_unknown')),
    'an unknown goal on a harness whose resume continues NOTHING resumes; on a row that declares nothing it WAITS (piece 4\'s own code, harness_unread)', { reopens: R.reopens, wakes: R.wakes.filter((w) => w.cid === B) });
}

console.log('⑰ no account stated or kept: the account the create would pick is the one judged');
{
  const X = cidOf(82), Y = cidOf(83);
  const R = rig('held-account', { kept: { [X]: RESTART, [Y]: RESTART }, held: { [X]: { accountId: 'acct-H' }, [Y]: { refuse: 'no transcript of this conversation is kept by an account root here' } }, limitOf: (scope) => (scope === 'acct-H' ? { usable: false, blockedUntil: T0 + 3600e3 } : { usable: true }) });
  R.result(X, 'jb-x', 'x', 'x done'); R.result(Y, 'jb-y', 'y', 'y done');
  await R.at(10);
  ok(R.calls.includes('limit:acct-H') && R.reopens.length === 0 && R.wakes.some((w) => w.cid === X && w.code === 'limit') && R.wakes.some((w) => w.cid === Y && w.code === 'account_unknown'),
    'the record names no account and none is stated: the account whose index lists it (the create\'s own lookup) is judged — at its limit it WAITS, said; a harness that cannot name one refuses by name', { calls: R.calls, wakes: R.wakes });
}

console.log('⑱ a hard kill between the frame\'s post and the entry\'s end delivers once');
{
  const X = cidOf(84);
  const dir = path.join(ROOT, 'kill-mid-post');
  let posted = false;
  const R1 = rig('kill1', { dir, kept: { [X]: RESTART }, postHook: () => { posted = true; return new Promise(() => { }); } });
  R1.result(X, 'jb-k', 'nightly report', 'the nightly report is ready');
  R1.c.now = T0 + 10; for (const t of R1.c.timers.splice(0)) t.fn();
  for (let i = 0; i < 100 && !posted; i++) await sleep(5);
  const file = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => /retry/.test(f) && f.endsWith('.json')) || 'x'), 'utf8'));
  const marked = Object.values(file).flat().find((e) => e && e.held && e.held.why === 'ended');
  ok(!!posted && R1.posts.length === 1 && !!marked && Number(marked.posting) > 0, 'the frame was posted and the hub died before the entry ended — the entry carries its POSTING mark on disk', { posted, marked });
  const R2 = rig('kill2', { dir, kept: { [X]: RESTART } });
  await R2.at(20);
  ok(R2.reopens.length === 0 && R2.posts.length === 0 && R2.deliver.endedEntries(X).length === 0 && R2.logs.some((l) => /POSTING its hand-over when the previous server stopped/.test(l)),
    'the next boot SAYS «maybe delivered» and never offers it again — no second resume, no second frame (one billed turn for one delivery)', { reopens: R2.reopens.length, posts: R2.posts.length, logs: R2.logs.filter((l) => /POSTING/.test(l)) });
}

console.log('⑲ a graceful stop waits for a wake hand-over in flight');
{
  const X = cidOf(85);
  let release; const gate = new Promise((r) => { release = r; });
  const R = rig('graceful', { kept: { [X]: RESTART }, postHook: async () => { await gate; return { ok: true, phase: 'written' }; } });
  R.result(X, 'jb-g', 'nightly report', 'done');
  R.c.now = T0 + 10; for (const t of R.c.timers.splice(0)) t.fn();
  for (let i = 0; i < 100 && !R.posts.length; i++) await sleep(5);
  let settled = null;
  const st = R.view.settle(5000).then((n) => { settled = n; });
  await sleep(40);
  const before = settled;
  release();
  await st;
  ok(R.posts.length === 1 && before === null && settled === 1, 'the stash hand-over\'s settle (a graceful stop) waits for the wake\'s hand-over in flight — it answers only once that post ended', { before, settled });
}

console.log('⑳ a wake for a conversation on a paired machine, due before the re-adoption settled, STAYS OWED and runs once at the settle (the stores chain\'s two roads, 主开发 02:59Z)');
{
  // through the delivery wake's OWN seam: the park, the line, the wake's start and its reopen THROUGH the wiring's one gate (compiled
  // from its source), the boot held (the remote road shut). Refused only because the re-adoption has not settled: the wake is neither
  // ended nor retried on a timer — its row says it goes by itself — and it runs ONCE when the wiring says the re-adoption settled
  const KEEP = "        if (r && r.outcome === 'waits') { e.waitsReadopt = true;";
  ok(DELIVER_SRC.split(KEEP).length === 2 && WIRE_SRC.includes("reopen: (item, o) => (typeof resumeRoad.reopen === 'function' ? reopenRoads(item, o) :"),
    'control setup: the park\'s keep of a waiting wake is found once; the delivery wake\'s seam reopens THROUGH the two roads\' gate (a pin: the seam back to resumeRoad.reopen is red here)');
  const scene = async (deliverMod) => {
    const X = cidOf(90);
    const R = rig('readopt-wait', { kept: { [X]: RESTART }, hosts: { [X]: 'h-0001' }, gateWire: WIRE_SRC, deliverMod });
    R.result(X, 'jb-r', 'nightly report', 'done');
    await R.at(10);
    const out = { refusedReopens: R.reopens.length, owedAtRefusal: R.deliver.endedEntries(X).length, ended: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome).join() };
    const a = R.deliver.endedAnswerOf(X); out.row = a && a.outcome === 'waits' ? a.code : (a && a.outcome) || null;
    await R.at(60 * 60e3);   // an hour later: nothing retries it on a timer
    out.reopensAfterHour = R.reopens.length; out.owedAfterHour = R.deliver.endedEntries(X).length;
    R.gate.resumeRoad.adoptedRemote();   // the boot's re-adoption of the machines' left-running conversations settled
    await R.at(60 * 60e3 + 50);
    out.reopensAtSettle = R.reopens.length; out.framesAtSettle = R.framesTo(X).length; out.owedAtSettle = R.deliver.endedEntries(X).length;
    return out;
  };
  const w = await scene(DELIVER);
  ok(w.refusedReopens === 0 && w.owedAtRefusal === 1 && w.ended === '' && w.row === 'readopt-pending' && w.reopensAfterHour === 0 && w.owedAfterHour === 1 && w.reopensAtSettle === 1 && w.framesAtSettle === 1 && w.owedAtSettle === 0,
    'a remote wake due while the re-adoption has not settled: refused at the gate (no reopen), STILL OWED (not ended; its row: «they go by themselves once …»), not retried on a timer for an hour — and at the settle it runs ONCE: one resume, one frame, the wake ended', w);
  const wx = await scene(MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, KEEP, "        if (false) { e.waitsReadopt = true;", 'readopt-keep-cut'), 'readopt-keep-cut'));
  ok(wx.owedAtRefusal === 0 && wx.reopensAtSettle === 0, 'CONTROL (the park\'s keep cut, in a copy): the waiting wake is ENDED at the refusal — the settle wakes nobody, the addressee waits for some other delivery — RED', wx);
}

console.log('㉑ the hand-over waits for THE RESUMED SESSION\'s inbox, off the line (place-8)');
{
  const until = async (fn) => { for (let i = 0; i < 200; i++) { if (fn()) return true; await sleep(5); } return false; };
  const fire = (R, to) => { R.c.now = T0 + to; for (const t of R.c.timers.splice(0)) t.fn(); };
  // a CLI that opens its inbox only at the start's fourth look — its registry record is written once it STARTED, never at «created»
  const X = cidOf(90);
  const R = rig('inbox-late', { kept: { [X]: RESTART }, cli: { [X]: { after: 3 } } });
  R.result(X, 'jb-i1', 'nightly report', 'nightly report finished: the inbox opened late');
  await R.at(10);
  const fr = R.framesTo(X);
  ok(R.reopens.length === 1 && R.inboxAsks.length === 4 && R.slept.length === 3 && fr.length === 1 && fr[0].text.includes('the inbox opened late') && fr[0].text.includes(D.FRAME_TAIL) && R.notes.length === 1 && R.wakes.some((w) => w.cid === X && w.outcome === 'delivered'),
    'a CLI that opens its inbox a moment after «created»: the hand-over WAITS for it — then ONE frame, ONE ledger row, «delivered»', { asks: R.inboxAsks.length, slept: R.slept, frames: fr.length, wakes: R.wakes });
  // RED: the wait removed — the hand-over posts in the tick the reopen answered (the box's run at 921c0de17, hub log lines 185–188)
  const DWSRC = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  const NOWAIT = mutantCopies('wake-no-inbox-wait', REPO).load('src/server/delivery-wake.js', anchored(DWSRC, 'const inbox = await inboxOpened(cid, r.sessionId);', 'const inbox = { ok: true };', 'no-inbox-wait'), 'no-inbox-wait');
  const Y = cidOf(91);
  const C = rig('inbox-nowait', { kept: { [Y]: RESTART }, cli: { [Y]: { after: 3 } }, mod: NOWAIT });
  C.result(Y, 'jb-i2', 'nightly report', 'nightly report finished');
  await C.at(10);
  ok(C.reopens.length === 1 && C.posts.length === 0 && C.notes.length === 0 && C.wakes.some((w) => w.cid === Y && w.outcome === 'failed' && /no live inbox/.test(w.why)),
    '㉑ RED CONTROL: the wait removed — a reopen that SUCCEEDED is followed by «no live inbox» as the end, nothing delivered (the box\'s red, in process)', C.wakes);
  // the bound: the CLI never opens its inbox — the claim goes back, the words keep waiting, the end says it by name
  const Z = cidOf(92);
  const B = rig('inbox-never', { kept: { [Z]: RESTART }, cli: { [Z]: { never: true } } });
  B.result(Z, 'jb-i3', 'nightly report', 'nightly report finished: never opened');
  await B.at(10);
  const waited = B.slept.reduce((a, b) => a + b, 0), wz = B.wakes.find((w) => w.cid === Z) || {}, lz = (B.lines[B.lines.length - 1] || {}).line || {};
  ok(B.reopens.length === 1 && B.posts.length === 0 && B.notes.length === 0 && waited >= DWO.INBOX_WAIT_MS && waited < DWO.INBOX_WAIT_MS + 1000 && Math.max(...B.slept) === 1000,
    'a CLI that never opens its inbox: the start waits its bound (60 s of steps, each at most 1 s) — nothing posted, nothing charged', { waited, steps: B.slept.length });
  ok(wz.outcome === 'failed' && wz.code === 'inbox_not_open' && /resumed as w-/.test(wz.why) && /did not open its inbox within 60 s/.test(wz.why) && /sending anything starts it, or end and resume it/.test(wz.why) && !/no live inbox/.test(wz.why),
    '…the end says it BY NAME — resumed (which session), no inbox within the bound, the message waits for its next turn — never «no live inbox»', wz);
  ok(B.deliver.stashCount(Z) === 1 && B.deliver.claimedCount(Z) === 0 && !!lz.refused && lz.refused.code === 'inbox_not_open' && lz.params.seconds === 60 && lz.params.what === 'nightly report',
    '…the claim went back: the words wait in the stash, owed to its next turn; the window\'s line carries the code and the bound', { stash: B.deliver.stashCount(Z), claimed: B.deliver.claimedCount(Z), line: lz });
  // the resumed session ends before its inbox opens
  const W = cidOf(93);
  const G = rig('inbox-gone', { kept: { [W]: RESTART }, cli: { [W]: { ends: true } } });
  G.result(W, 'jb-i4', 'nightly report', 'nightly report finished: it ended');
  await G.at(10);
  const wg = G.wakes.find((w) => w.cid === W) || {};
  ok(G.posts.length === 0 && wg.code === 'inbox_gone' && /ended before its agent opened its inbox/.test(wg.why) && G.slept.length === 0 && G.deliver.stashCount(W) === 1 && G.deliver.claimedCount(W) === 0,
    'the resumed session ENDS before its inbox opens: said at once by name (no wait), the words keep waiting', { wg, slept: G.slept.length });
  // OFF THE LINE (主开发 03:44Z condition 1): three conversations wait for inboxes that do not open; a fourth still resumes and lands
  const run = async (mod, tag) => {
    const S = [cidOf(94), cidOf(95), cidOf(96)], F = cidOf(97);
    const H = rig('inbox-offline-' + tag, { kept: Object.fromEntries([...S, F].map((c) => [c, RESTART])), cli: Object.fromEntries(S.map((c) => [c, { never: true }])), mod });
    let open; H.sleepGate = new Promise((r) => { open = r; });
    for (const c of S) H.result(c, 'jb-s' + c.slice(-2), 'slow report', 'slow');
    fire(H, 10);
    // the starts reached their inbox waits: all three (off the line), or two holding both places of the line (the RED) — never mid-reopen
    const asked = () => S.filter((c) => H.inboxAsks.includes(c)).length;
    await until(() => asked() === 3 || (asked() === 2 && H.line.state().running === 2 && H.line.state().waiting === 1));
    H.result(F, 'jb-f', 'fast report', 'fast report finished');
    fire(H, 20);
    // settled either way, with no wait for what never comes: F's frame landed, or the line holds two running and two waiting
    await until(() => H.framesTo(F).length === 1 || (H.line.state().running === 2 && H.line.state().waiting >= 2));
    const landed = H.framesTo(F).length === 1;
    const seen = { reopens: H.reopens.map((x) => x.cid.slice(-2)), waiting: S.filter((c) => H.inboxAsks.includes(c)).length, landed, line: H.line.state() };
    H.sleepGate = null; open();
    return seen;
  };
  const off = await run(DWO, 'off');
  ok(off.waiting === 3 && !!off.landed && off.reopens.length === 4, 'three resumed conversations wait for their inboxes OFF the line — a fourth is resumed and its frame lands meanwhile (the line serves the next)', off);
  const ONLINE = mutantCopies('wake-wait-on-line', REPO).load('src/server/delivery-wake.js', anchored(DWSRC, "    return { ok: true, outcome: 'resumed', sessionId: r.sessionId, rest };", '    return await rest;', 'wait-on-line'), 'wait-on-line');
  const on = await run(ONLINE, 'on');
  ok(on.waiting === 2 && !on.landed && on.reopens.length === 2 && on.line.running === 2 && on.line.waiting === 2, '㉑ RED CONTROL: the wait put back ON the line — two waiting CLIs hold both places; the third and the fourth wait in line, not even resumed', on);
}

console.log('㉑b a claim taken is ALWAYS ended; a delivery reopens only a kind it can hand its words to (主开发 2026-11-20 04:07Z)');
{
  const DWSRC = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  const until = async (fn) => { for (let i = 0; i < 200; i++) { if (fn()) return true; await sleep(5); } return false; };
  // THE MUST: the reopen is held past a small line bound — the line answers «did not answer», the start answers late with its rest.
  // 主开发 r14963 (a red of another lane's gate under load, its scene not formed: the late rest's words had not landed inside the leg's
  // ten 5 ms looks, and the order stood on a 30 ms line bound against a 120 ms sleep): THE ORDER BY CONSTRUCTION, never a wall-clock
  // window — the reopen is held OPEN BY THE LEG's OWN HAND until the line's bound has ANSWERED (its start_bound wake, a fact), then released;
  // each copy then waits for ITS OWN facts (the reopen ended; the late rest's words landed where its copy hands them; on the cure, the late
  // end written) — bounded, a fact never a clock judged; a scene that did not form says NOT FORMED by name and is a red
  const fact = async (fn, ms = 5000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await sleep(5); } return true; };
  // (the line's bound timer and the retries' own bound are unref'd: while the leg's hand holds the reopen, a ref'd keep-alive holds the
  // process — the 120 ms sleep did it before; the hold is always released in finally, so a scene that did not form never hangs the suite)
  const late = async (mod, tag, { words = true, end = false } = {}) => {
    const X = cidOf(tag === 'cured' ? 100 : 101);
    let open = null; const held = new Promise((r) => { open = r; }); const keep = setInterval(() => { }, 1000);
    try {
      const R = rig('late-' + tag, { kept: { [X]: RESTART }, lineBound: 30, reopenHold: () => held, mod });
      R.result(X, 'jb-late', 'nightly report', 'nightly report finished: the start answered late');
      await R.at(10);
      const bounded = await fact(() => R.wakes.some((w) => w.cid === X && w.code === 'start_bound'));   // the line's bound ANSWERED while the reopen is held
      open();   // the leg's own hand releases the reopen: it answers AFTER the bound, by construction
      const ended = await fact(() => R.reopens.length === 1 && R.inReopen === 0);
      const landed = !words || await fact(() => R.framesTo(X).length > 0 && R.deliver.stashCount(X) === 0 && R.deliver.claimedCount(X) === 0 && R.view.inFlightCount() === 0);   // the late rest's words, and its END: a hand-over ends once its record is on disk (B-574d) — a red that never hands them asks no such fact
      const wrote = !end || await fact(() => R.wakes.filter((w) => w.cid === X).length > 1);   // the cure's own late end
      const again = R.view.claimForWake(X);
      if (again.ok) R.view.releaseWake(X, again);
      const ws = R.wakes.filter((w) => w.cid === X);
      return { formed: bounded && ended && landed && wrote, facts: { bounded, ended, landed, wrote }, wake: (ws[0] || {}).why || null, first: (ws[0] || {}).code || null, last: ws.length > 1 ? { outcome: ws[ws.length - 1].outcome, late: ws[ws.length - 1].late === true } : null, answer: R.deliver.endedAnswerOf(X), frames: R.framesTo(X).length, claimed: R.deliver.claimedCount(X), stash: R.deliver.stashCount(X), again: again.code || (again.ok ? 'claimed' : null) };
    } finally { open(); clearInterval(keep); }
  };
  const NOT_FORMED_21B = ' — NOT FORMED: its scene did not form (the line\'s bound unanswered while the reopen was held, the reopen never ended, or its own late words or end never came inside the bound): it judged nothing (主开发 r14963: a red by its name)';
  const judged21b = (x, law, words) => (x.formed ? ok(law(x), words, x) : ok(false, words + NOT_FORMED_21B, x));
  const cured = await late(DWO, 'cured', { end: true });
  judged21b(cured, (x) => /did not answer in/.test(x.wake || '') && x.first === 'start_bound' && x.frames === 1 && x.claimed === 0 && x.stash === 0 && x.again !== 'in_flight',
    'a start that answers AFTER the line\'s bound (its answer dropped there, told by the line\'s CODE start_bound): its rest still runs — the words handed over, no claim left, no hand-over «in flight» for good');
  judged21b(cured, (x) => !!x.last && x.last.outcome === 'delivered' && x.last.late === true && x.answer === null,
    '…and THE RECORD SAYS WHAT HAPPENED: the late rest writes its own end — the producers\' last «wake» (the jobs journal\'s line) says delivered; no «failed» answer is left on the row (主开发 04:50Z)');
  const NOREC = mutantCopies('wake-late-unrecorded', REPO).load('src/server/delivery-wake.js', anchored(DWSRC, '      if (late.has(entry)) { late.delete(entry);', '      if (false) { late.delete(entry);', 'late-unrecorded'), 'late-unrecorded');
  const norec = await late(NOREC, 'norec');
  judged21b(norec, (x) => x.frames === 1 && x.last === null && x.first === 'start_bound',
    '㉑b RED CONTROL: the late end not written — the words landed, yet the producers\' only «wake» still says «failed: the start did not answer» (the jobs journal\'s last line is wrong; the row clears itself when the words land)');
  const LAZY = mutantCopies('wake-rest-lazy', REPO).load('src/server/delivery-wake.js', anchored(DWSRC, '    const rest = handOverResumed(cid, entry,', '    const rest = () => handOverResumed(cid, entry,', 'rest-lazy'), 'rest-lazy');
  const red = await late(LAZY, 'red', { words: false });
  judged21b(red, (x) => x.frames === 0 && x.claimed === 1 && x.again === 'in_flight',
    '㉑b RED CONTROL: the rest started only by its asker (88fc70195\'s shape) — the late answer is dropped with its claim: the words stay CLAIMED, hidden from every drain, every later claim «in flight»');
  // REFUSE BEFORE THE RESUME: opencode's own row takes no message mid-session — a delivery never reopens it
  const RLP = require(path.join(REPO, 'src/resume-line.js')), CAPS = require(path.join(REPO, 'src/backend-caps.js'));
  const O = cidOf(102);
  const N = rig('no-mid-session', { kept: { [O]: RESTART }, backendOf: { [O]: 'opencode' }, rows: { opencode: RLP.harnessRowOf(CAPS.capsOf('opencode')) } });
  N.result(O, 'jb-o', 'nightly report', 'nightly report finished: opencode');
  await N.at(10);
  const wo = N.wakes.find((w) => w.cid === O) || {}, row = N.view.waitingAll()[O];
  ok(N.reopens.length === 0 && N.probes.length === 0 && N.posts.length === 0 && wo.outcome === 'refused' && wo.code === 'no_mid_session' && N.deliver.stashCount(O) === 1 && N.deliver.claimedCount(O) === 0 && !!row && row.code === 'no_mid_session',
    'a kind whose own row takes no message mid-session (opencode) is NEVER reopened by a delivery: nothing probed, resumed or posted; the words stay stashed, the ended row says why', { wo, row });
  const O2 = cidOf(103);
  const N2 = rig('no-mid-session-red', { kept: { [O2]: RESTART }, backendOf: { [O2]: 'opencode' }, rows: { opencode: { resumeContinues: 'nothing', headless: true } } });
  N2.result(O2, 'jb-o2', 'nightly report', 'nightly report finished');
  await N2.at(10);
  ok(N2.reopens.length === 1, '㉑b RED CONTROL: the row before this cure (no mid-session field) — the same delivery REOPENS it', N2.reopens);
  // …the belt, after a reopen (a row that did not say): its agent takes no message mid-session — said at once, no wait, claim back
  const O3 = cidOf(104);
  const N3 = rig('no-mid-session-belt', { kept: { [O3]: RESTART }, backendOf: { [O3]: 'opencode' }, rows: { opencode: { resumeContinues: 'nothing', headless: true } }, cli: { [O3]: { never: true } } });
  N3.result(O3, 'jb-o3', 'nightly report', 'nightly report finished: the belt');
  await N3.at(10);
  const w3 = N3.wakes.find((w) => w.cid === O3) || {}, l3 = (N3.lines[N3.lines.length - 1] || {}).line || {};
  ok(N3.reopens.length === 1 && N3.posts.length === 0 && N3.slept.length === 0 && w3.code === 'no_mid_session' && /takes no message mid-session/.test(w3.why) && N3.deliver.claimedCount(O3) === 0 && N3.deliver.stashCount(O3) === 1 && !!l3.refused && l3.refused.code === 'no_mid_session',
    'the belt after a reopen: its agent takes no message mid-session — said at once by name (no wait), the claim back, the window\'s line carries the code', { w3, slept: N3.slept.length });
  // A PTY EXITED WITH ITS SOCKET ALIVE (the re-attach window) is a CLI still starting — never «it ended again»
  const Q = cidOf(105);
  const A = rig('reattach', { kept: { [Q]: RESTART }, cli: { [Q]: { reattach: 2 } } });
  A.result(Q, 'jb-q', 'nightly report', 'nightly report finished: after the re-attach');
  await A.at(10);
  ok(A.framesTo(Q).length === 1 && A.wakes.some((w) => w.cid === Q && w.outcome === 'delivered') && A.slept.length === 2,
    'its attach pty exited while its socket still answers: NOT gone — waited, then its inbox opened and the words were handed over', { wakes: A.wakes, slept: A.slept });
  const OLDGONE = mutantCopies('wake-pty-gone', REPO).load('src/server/delivery-wake.js', anchored(DWSRC, 'const gone = !s || (s.pty === null && !isSocket(s.socketPath));', 'const gone = !s || s.pty === null;', 'pty-gone'), 'pty-gone');
  const Q2 = cidOf(106);
  const A2 = rig('reattach-red', { kept: { [Q2]: RESTART }, cli: { [Q2]: { reattach: 2 } }, mod: OLDGONE });
  A2.result(Q2, 'jb-q2', 'nightly report', 'nightly report finished');
  await A2.at(10);
  ok(A2.framesTo(Q2).length === 0 && A2.wakes.some((w) => w.cid === Q2 && w.code === 'inbox_gone'), '㉑b RED CONTROL: a pty that exited read as gone — «it ended again» said of a CLI still starting', A2.wakes);
  // ONE REGISTRY READ A TICK, shared: three waits inside one tick of the module's own read share it
  const run3 = async (tick) => {
    const S = [cidOf(107), cidOf(108), cidOf(109)];
    const H = rig('shared-read-' + tick, { kept: Object.fromEntries(S.map((c) => [c, RESTART])), cli: Object.fromEntries(S.map((c) => [c, { never: true }])), tick, clock: () => 0 });
    for (const c of S) H.result(c, 'jb-r' + c.slice(-2), 'slow report', 'slow');
    await H.at(10);
    return { asks: H.inboxAsks.length, reads: H.registryReads, ends: H.wakes.filter((w) => w.code === 'inbox_not_open').length };
  };
  const shared = await run3(null), each = await run3(0);
  ok(shared.ends === 3 && shared.asks > 150 && shared.reads === 1, 'three conversations waiting in one tick: ONE registry read for all their looks (the module\'s own tick)', shared);
  ok(each.ends === 3 && each.reads === each.asks, '…CONTROL: with no tick every look reads the registry (the count the shared read saves)', each);
}

console.log('㉒ a floored delivery to an ENDED owner still owes its wake (place-8: the box\'s P and A at their second fire)');
{
  const JSRC = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
  const OWE = '      if (!(liveOf && liveOf(cid))) this._oweWake(cid, job, ev, { subscriber });\n';
  const floorRig = (name, X, JM) => rig(name, { kept: { [X]: PERSON }, jobs: (Rg) => {
    const jdir = path.join(Rg.dataDir, 'jobs'); fs.mkdirSync(jdir, { recursive: true });
    const jm = new JM({ dataDir: jdir, broadcast() { }, log() { }, notifyUser: () => ({ ok: true }), groupNotifyFor: () => null, notifyGlobal: () => true, peerReachable: (cid) => Rg.live.has(cid),
      deliverToConversation: (cid, text, opts) => Rg.deliver.deliverToConversation(cid, text, opts), onRetry: (fn) => Rg.deliver.onRetry(fn), parkEndedWake: (cid, o) => Rg.deliver.parkEndedWake(cid, o) });
    jm.init(); for (const t of jm._timers || []) clearInterval(t);
    return jm;
  } });
  const twoFires = async (R, X) => {
    const OWNX = { conversation: { id: X }, sessionId: 's-x', sessionCreatedAt: 1, groupsSnapshot: [] };
    const CALLER = { conversationId: X, sessionId: 's-x', sessionCreatedAt: 1, groups: new Set() };
    const plain = R.jm.create({ kind: 'cron', name: 'plain-digest', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: 'the plain digest' }, owner: OWNX, access: { view: 'group', control: 'session' } }, CALLER).job;
    const granted = R.jm.create({ kind: 'cron', name: 'granted-digest', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: 'the granted digest' }, owner: OWNX, access: { view: 'group', control: 'session' } }, CALLER).job;
    R.grants[granted.id] = { granted: true, by: { kind: 'person', at: T0 } };   // the person's grant on the second one only
    R.jm._fireCron(R.jm.jobs.get(plain.id), 'cron');   // its attempt reaches nothing — and stamps the 30 s floor
    for (let i = 0; i < 20 && R.jm.notifCount(X) < 1; i++) await sleep(5);   // its words stashed (the attempt answered)
    await R.at(10);
    const first = R.wakes.filter((w) => w.cid === X).map((w) => w.code);
    R.jm._fireCron(R.jm.jobs.get(granted.id), 'cron');   // within the floor: stashed «rate floor — queued for injection instead»
    for (let i = 0; i < 20 && R.jm.notifCount(X) < 2; i++) await sleep(5);   // the floored stash is written (cured or not)
    const owed = R.deliver.endedEntries(X).length;
    await R.at(20);
    return { first, owed, reopens: R.reopens.length, frames: R.framesTo(X).map((f) => f.text) };
  };
  const X = cidOf(98);
  const cured = await twoFires(floorRig('floor-owes', X, JobManager), X);
  ok(cured.first.includes('ended_on_purpose') && cured.owed === 1 && cured.reopens === 1 && cured.frames.length === 1 && /the granted digest/.test(cured.frames[0]) && /the plain digest/.test(cured.frames[0]),
    'two fires within 30 s at a PERSON-ended owner: the ungranted one waits; the GRANTED one, floored, still owes the wake — ONE resume, ONE frame carrying both', cured);
  const { JobManager: JM0 } = mutantCopies('floor-owes-nothing', REPO).load('src/jobs.js', anchored(JSRC, OWE, '', 'floor-owes-nothing'), 'floor-owes-nothing');
  const Y = cidOf(99);
  const red = await twoFires(floorRig('floor-red', Y, JM0), Y);
  ok(red.first.includes('ended_on_purpose') && red.owed === 0 && red.reopens === 0 && red.frames.length === 0,
    '㉒ RED CONTROL: the owing line removed — the granted fire is floored into a stash nothing will ever carry: no wake owed, never resumed', red);
  // a LIVE conversation whose inbox does not answer (running here, its CLI not registered) inside the floor owes NOTHING: it runs
  const Lv = cidOf(110);
  const LR = floorRig('floor-live', Lv, JobManager);
  LR.sessions.set('w-' + Lv, { claudeSessionId: Lv, backendSessionId: Lv, name: 'running', mode: 'chat', backend: 'claude' });
  const lv = await twoFires(LR, Lv);
  ok(lv.owed === 0 && lv.reopens === 0 && lv.frames.length === 0 && LR.jm.notifCount(Lv) === 2 && LR.deliver.endedEntries(Lv).length === 0,
    'a LIVE conversation that does not answer, two fires inside the floor: NO wake owed (it runs — its next turn carries both), nothing resumed', { lv, notifs: LR.jm.notifCount(Lv) });
}

console.log('㉓ a wake WAITING for the settle is never dropped by the park\'s hour bound, and ends as «running» when its conversation runs again (主开发 04:25Z: «the park\'s 60-minute bound can drop a waiting wake»)');
{
  // ⑳'s road with the store held past the park's hour bound (RETRY_MAX_MS). The park is asked again for the conversation only by its
  // own TURN END (a person resumed it by hand — the person's roads never pass the gate):
  //  (a) it ran one turn and is gone again when the turn end lands: the waiting wake must stay owed (the bound must not drop it) and
  //      run ONCE at the settle;
  //  (b) it runs on: the waiting wake's answer is «running» (its next turn carries the words) — ended, never kept to the settle
  const BOUND = "!isOwed(x) && !x.waitsReadopt && clock.now() - Number(x.firstAt || 0) > RETRY_MAX_MS)) fellRetry(e, 'not-reachable', `the retry schedule's";
  const RUNS = "for (const e of [...ends, ...waiting]) { if (!kept(e)) endEnded(e, { outcome: 'running',";
  ok(DELIVER_SRC.split(BOUND).length === 2 && DELIVER_SRC.split(RUNS).length === 2, 'control setup: the hour bound\'s line (a waiting wake outside it) and the running end (a waiting wake in it) are found once each');
  const scene = async (deliverMod, runsOn) => {
    const X = cidOf(runsOn ? 92 : 91);
    const R = rig(runsOn ? 'readopt-runs' : 'readopt-bound', { kept: { [X]: RESTART }, hosts: { [X]: 'h-0001' }, gateWire: WIRE_SRC, deliverMod });
    R.result(X, 'jb-r', 'nightly report', 'done');
    await R.at(10);
    const sess = { claudeSessionId: X, backendSessionId: X, name: 'running', mode: 'chat', backend: 'claude' };
    await R.at(61 * 60e3);
    if (runsOn) { R.live.add(X); R.sessions.set('w-' + X, sess); }   // (b) a person resumed it and it runs on
    await R.deliver.noteTurnEnd(sess);   // its turn ended — the park is asked again for X, past the hour
    await R.at(61 * 60e3 + 10);
    const outs = () => R.wakes.filter((w) => w.cid === X).map((w) => w.outcome);
    const out = { atTurnEnd: outs().join() || 'none', owed: R.deliver.endedEntries(X).length };
    R.gate.resumeRoad.adoptedRemote();   // the store read: the re-adoption settled
    await R.at(61 * 60e3 + 60);
    out.reopens = R.reopens.length; out.frames = R.framesTo(X).length; out.owedAtSettle = R.deliver.endedEntries(X).length; out.after = outs().join() || 'none';
    return out;
  };
  const a = await scene(DELIVER, false), b = await scene(DELIVER, true);
  ok(a.atTurnEnd === 'none' && a.owed === 1 && a.reopens === 1 && a.frames === 1 && a.owedAtSettle === 0,
    '(a) the turn end lands past the hour with the conversation gone again: the waiting wake is NOT dropped (still owed, no answer) — at the settle ONE resume, ONE frame', a);
  ok(b.atTurnEnd === 'running' && b.owed === 0 && b.reopens === 0 && b.after === 'running',
    '(b) the conversation runs again: the waiting wake ends «running» at its turn end (its next turn carries the words) — nothing resumes it at the settle', b);
  const cutBound = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, BOUND, "!isOwed(x) && clock.now() - Number(x.firstAt || 0) > RETRY_MAX_MS)) fellRetry(e, 'not-reachable', `the retry schedule's", 'readopt-bound-cut'), 'readopt-bound-cut');   // stale-pins: kept (the control plants the release's text in a copy)
  const ax = await scene(cutBound, false);
  ok(ax.atTurnEnd === 'dropped' && ax.owed === 0 && ax.reopens === 0, 'CONTROL (the hour bound over every ended wake again, in a copy): (a)\'s waiting wake is DROPPED at the turn end — its producer told «dropped», nothing wakes the conversation at the settle — RED', ax);
  const cutRuns = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, RUNS, "for (const e of ends) { if (!kept(e)) endEnded(e, { outcome: 'running',", 'readopt-runs-cut'), 'readopt-runs-cut');   // stale-pins: kept (the control plants the release's text in a copy)
  const bx = await scene(cutRuns, true);
  ok(bx.atTurnEnd === 'none' && bx.owed === 1, 'CONTROL (the running end without the waiting wake, in a copy): (b)\'s wake stays owed while its conversation runs — kept to the settle for nothing — RED', bx);
}

console.log('㉔ B-f276 1a (lane bl-windows): an ended wake whose stash holds only KEPT entries WAITS — no resume, never «nothing is waiting» — and resumes ONCE at the lift');
{
  const DWO_SRC = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  const keptRun = async (deliverMod, mod, tag) => {
    const X = cidOf(41);
    const R = rig(`kept1a-${tag}`, { kept: { [X]: RESTART }, deliverMod, mod });
    let held = true;
    R.deliver.registerStashGate((cid, e) => (held && e && e.about && e.about.keys && e.about.keys[0] === 'held/c1' ? { keep: true } : null));
    R.deliver.stashFor(X, { source: 'channel', kind: 'notification', fromName: 'Ops', text: 'the kept receipt', about: { keys: ['held/c1'] } });
    R.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', reason: 'done', meta: { jobId: 'jb-k', jobName: 'nightly', wake: 'result' } });
    await R.at(3 * 3600e3);
    const row = R.view.waitingAll()[X] || null;
    const strip = R.view.summaryFor({ claudeSessionId: X, backendSessionId: X, name: 'kept', mode: 'chat', backend: 'claude' });   // B-f276 1b: the strip's fact over only kept entries
    const during = { reopens: R.reopens.length, probes: R.probes.length, owed: R.deliver.endedEntries(X).length, told: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome), row: row && { n: row.n, code: row.code }, strip: strip && { count: strip.count, kept: strip.kept, reachable: strip.reachable } };
    held = false;
    await R.at(3 * 3600e3 + 5 * 60e3);
    const after = { reopens: R.reopens.length, carried: R.framesTo(X).filter((f) => f.text.includes('the kept receipt')).length, owed: R.deliver.endedEntries(X).length, told: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome) };
    R.deliver.closeRetries();
    return { during, after };
  };
  const k0 = await keptRun(DELIVER, DWO, 'head');
  console.log(`    facts: ${JSON.stringify(k0)}`);
  ok(k0.during.reopens === 0 && k0.during.owed === 1 && k0.during.told.length === 0 && k0.during.probes === 1, 'B-f276 1a: three hours with every entry kept — no resume (asked of the guard ONCE, at the first look), the wake STAYS OWED, nobody told it ended', JSON.stringify(k0.during));
  ok(!!k0.during.row && k0.during.row.n === 1 && !k0.during.row.code, 'B-f276 1a: …the ended row says «1 notice is waiting for it» — never «not resumed: nothing is waiting»', JSON.stringify(k0.during.row));
  ok(!!k0.during.strip && k0.during.strip.kept === 1 && k0.during.strip.count === 0 && k0.during.strip.reachable === false, 'B-f276 1b: …and the strip\'s fact counts the KEPT entry (kept 1, no press) — never no strip over an entry that waits', JSON.stringify(k0.during.strip));
  ok(k0.after.reopens === 1 && k0.after.carried === 1 && k0.after.owed === 0 && k0.after.told.join() === 'delivered', 'B-f276 1a: …the lift: ONE resume, the kept receipt carried in its frame, the wake ended «delivered»', JSON.stringify(k0.after));
  const lineCut = MJ_DWL.load('src/server/delivery-wake.js', anchored(DWO_SRC, "if (!claim.ok && claim.code === 'nothing_waiting' && Number(claim.kept) > 0) return", 'if (false) return', 'the line never answers «held»'), 'line-held-cut');
  const kx = await keptRun(DELIVER, lineCut, 'line-cut');
  ok(kx.during.owed === 0 && kx.after.reopens === 0, 'B-f276 1a CONTROL (the line answers «nothing is waiting» over kept entries, as before): the wake is ENDED and nothing resumes it at the lift — red', JSON.stringify(kx));
  // the read's should 1: a producer HELD while the wake waits in the line — the start asks the door again just before its claim
  // A NEW DELIVERY while the wake waits on kept entries brings words of its own: the wait ends AT ONCE (liftHeld) — the new words carried
  const secondRun = async (deliverMod, tag) => {
    const X = cidOf(43);
    const R = rig(`kept1a-second-${tag}`, { kept: { [X]: RESTART }, deliverMod });
    // 主开发 r10929 / r10934: the leg SAYS ITS ROAD — the hand-over's own answer (outcome and code), read where the resume line calls it, beside
    // what the wake was told (the run 73bef3d58-20261209214158-both read «reopens 1, carried 0» with its posting mark LANDED: cause not known)
    const hos = [], realHo = R.view.handOverWake;
    R.view.handOverWake = async (...a) => { let ho = null; try { ho = await realHo.apply(R.view, a); return ho; } finally { hos.push({ ok: !!(ho && ho.ok), code: (ho && ho.code) || null, delivered: (ho && ho.delivered) || 0, why: ho && ho.why ? String(ho.why).slice(0, 160) : null }); } };
    R.deliver.registerStashGate((cid, e) => (e && e.about && e.about.keys && e.about.keys[0] === 'held/c1' ? { keep: true } : null));   // held for the whole scene
    R.deliver.stashFor(X, { source: 'channel', kind: 'notification', fromName: 'Ops', text: 'the kept receipt', about: { keys: ['held/c1'] } });
    R.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', reason: 'done', meta: { jobId: 'jb-k1', jobName: 'nightly', wake: 'result' } });
    await R.at(3600e3);
    const before = R.reopens.length;
    R.result(X, 'jb-k2', 'second', 'the second result: 2 files');
    await R.at(3600e3 + 2 * 60e3);
    const out = { before, reopens: R.reopens.length, carried: R.framesTo(X).filter((f) => f.text.includes('the second result')).length, keptCarried: R.framesTo(X).filter((f) => f.text.includes('the kept receipt')).length, wentBack: R.logs.filter((l) => /the clock went back/.test(l)).length,
      told: R.wakes.filter((w) => w.cid === X).map((w) => ({ outcome: w.outcome, code: w.code || null, why: w.why ? String(w.why).slice(0, 160) : null })), handOver: hos };   // r10934: the road, named
    R.deliver.closeRetries();
    return out;
  };
  const n0 = await secondRun(DELIVER, 'head');
  console.log(`    facts: a new delivery to a kept-only wait ${JSON.stringify(n0)}`);
  ok(n0.before === 0 && n0.reopens === 1 && n0.carried === 1 && n0.keptCarried === 0 && n0.wentBack === 0, 'B-f276 1a (the READY read\'s should): a NEW delivery while the wake waits on kept entries — resumed within two minutes, the new words carried, the kept receipt still kept, no «the clock went back»', JSON.stringify(n0));
  const n1 = await secondRun(MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, '      if (same.waitsHeld && same.waitsHeld.kept) { liftHeld(same); scheduleRetry(); }', '      if (false) { liftHeld(same); scheduleRetry(); }', 'a new delivery keeps the kept-only wait'), 'second-lift-cut'), 'cut');
  ok(n1.reopens === 0, 'B-f276 1a SECOND-DELIVERY CONTROL (a new delivery leaves the kept-only wait in place, in a copy): the new words wait for the kept ones — red', JSON.stringify(n1));
  const startRun = async (mod, tag) => {
    const X = cidOf(42);
    let held = false, flip = true;
    const R = rig(`held1a-start-${tag}`, { kept: { get [X]() { if (flip) { held = true; flip = false; } return RESTART; } }, mod });   // its file becomes held while the start reads the kept record (its one await)
    R.deliver.registerOwedWake('jobs-stand-in', { render: () => null, cancelled: () => { }, held: () => held });
    R.deliver.stashFor(X, { source: 'agent', kind: 'notification', fromName: 'Background Work · nightly', text: 'nightly finished: 3 files' });
    R.deliver.parkEndedWake(X, { producer: 'jobs-stand-in', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', reason: 'done', meta: { jobId: 'jb-s', jobName: 'nightly', wake: 'result' } });
    await R.at(2 * 3600e3);
    const during = { reopens: R.reopens.length, owed: R.deliver.endedEntries(X).length, marked: R.deliver.endedEntries(X).some((x) => !!x.waitsHeld), told: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome) };
    held = false;
    await R.at(2 * 3600e3 + 5 * 60e3);
    const after = { reopens: R.reopens.length, carried: R.framesTo(X).filter((f) => f.text.includes('nightly finished')).length, owed: R.deliver.endedEntries(X).length };
    R.deliver.closeRetries();
    return { during, after };
  };
  const s0 = await startRun(DWO, 'head');
  console.log(`    facts: held at the start ${JSON.stringify(s0)}`);
  ok(s0.during.reopens === 0 && s0.during.owed === 1 && !!s0.during.marked && s0.during.told.length === 0, 'B-f276 1a (the read\'s should 1): a producer held while the wake waits in the line — the start answers «held» before its claim: no resume, the wake owed and set aside', JSON.stringify(s0.during));
  ok(s0.after.reopens === 1 && s0.after.carried === 1 && s0.after.owed === 0, 'B-f276 1a: …the lift: ONE resume, the words carried', JSON.stringify(s0.after));
  const startCut = MJ_DWL.load('src/server/delivery-wake.js', anchored(DWO_SRC, "    if (heldNow) return { ok: false, outcome: 'held', code: 'held',", "    if (false) return { ok: false, outcome: 'held', code: 'held',", 'the start never asks again'), 'start-held-cut');
  const sx = await startRun(startCut, 'cut');
  ok(sx.during.reopens === 1, 'B-f276 1a START CONTROL (the start never asks again, in a copy): the conversation is resumed over the held file — a billed hand-over — red', JSON.stringify(sx.during));
  const parkCut = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, "if (r && r.outcome === 'held') {", "if (false) {", 'the park ends a held answer'), 'park-held-cut');
  const kp = await keptRun(parkCut, DWO, 'park-cut');
  ok(kp.after.reopens === 0 && kp.after.owed === 0, 'B-f276 1a CONTROL (the park ends a «held» answer like any other): nothing resumes it at the lift — red', JSON.stringify(kp));
}

console.log('㉕ B-87fd (3) (A) follow\'s cure (主开发 r6490): a wake refused «no member» — the stopped row names the pool and its door; «archived» and «ended on purpose» answer first');
{
  const WG = await import(pathToFileURL(path.join(REPO, 'src/lib/wake-grant-rows.js')).href);
  const MW = mutantCopies('dwl-no-member', REPO);
  let n = 0;
  const scene = async (name, { kept = RESTART, archiveInLine = false, rigOpts = {} } = {}) => {
    const X = cidOf(140 + (++n)), R = rig(name, { kept: { [X]: kept }, noMember: { pool: 'Team pool' }, ...rigOpts });
    R.result(X, 'jb-nm', 'nightly report', 'nightly report finished');
    if (archiveInLine) { let asks = 0; R.archived = { has: (c) => c === X && asks++ > 0 }; }   // archived WHILE its wake waits in line: the park's look (the first ask) finds it not archived, the line's own verdict (the next) does
    await R.at(10);
    return { R, X, w: R.view.waitingAll()[X] || null };
  };
  // THE MUST: the wake's end keeps the pool, the hand-over hands it to the page, the row's words say the place sentence
  const a = await scene('no-member');
  const words = a.w ? WG.waitingWords(a.w) : '';
  ok(a.R.reopens.length === 0 && a.R.probes.length === 0 && a.R.posts.length === 0 && a.R.notes.length === 0 && a.R.deliver.stashCount(a.X) === 1 && !!a.w && a.w.code === 'no-member' && a.w.pool === 'Team pool'
    && /has no account — place it in pool «Team pool»: Manage Agents → «Members & placement…»/.test(words) && !/the resume failed/.test(words),
    `r6490 MUST: a wake refused «no member» — no resume tried, the guard not asked, nothing charged, the words wait; the end keeps the pool and the stopped row says «${words}»`, { w: a.w, calls: a.R.calls, wakes: a.R.wakes });
  const KEY = 'it has no account — place it in pool «{pool}»: Manage Agents → «Members & placement…»';
  const wgText = fs.readFileSync(path.join(REPO, 'src/lib/wake-grant-rows.js'), 'utf8');
  // row B-5418: why the words for a member of a team wait: its key's number is full, its lead's mode is not known, no mode fits, its agent is allowed there no more, or it was seen on another machine
  const TEAMW = { running_full: /as many conversations of its key/, mode_not_known: /what its lead may do without asking is not known/, no_mode_fits: /no permission mode of its agent fits/, agent_off: /you do not allow its agent there any more/, team_here_only: /last seen on another machine/, settings_not_allowed: /settings that you have not allowed/, settings_unread: /the settings in its folder could not be read/, lead_in_terminal: /whose lead runs in a terminal/, not_ready: /cannot tell yet whether it is a member of a team/, set_by_person: /the permission mode that you picked for it by hand/ }, told = (P) => Object.entries(TEAMW).filter(([c, says]) => says.test(P.refusalWords(c)) && P.refusalWords(c) !== P.refusalWords('nobody-words-this')).map(([c]) => c).join();
  const tgW = told(WG), tgR = told(await import(pathToFileURL(MW.write('src/lib/wake-grant-rows.js', anchored(wgText, "code === 'no_mode_fits' ? t(", "code === 'nothing' ? t(", 'a cause without its words'), 'a-cause-without-words')).href));
  ok(tgW === Object.keys(TEAMW).join() && tgR === 'running_full,mode_not_known,agent_off,team_here_only,settings_not_allowed,settings_unread,lead_in_terminal,not_ready,set_by_person' && require('../src/team-opening.js').WAKE_CODES.every((c) => c in TEAMW && require('../src/delivery-wake.js').SAID_ALONE.has(c)), 'the row says why a member of a team was not woken, each cause in its own words, and there is one for each that a start is stopped by, said also where nothing waits under its name (a message of its team is in its group); RED (a cause without them): only that the resume failed', { tgW, tgR });
  const dictOf = (m) => m.default || m.ZH || m.JA || m.dict || m;
  const zh = dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)), ja = dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href));
  ok(wgText.includes(`code === 'no-member' ? t('${KEY}'`) && /\{pool\}/.test(zh[KEY] || '') && /\{pool\}/.test(ja[KEY] || '') && /成员与分配方式/.test(zh[KEY] || '') && /メンバーと割り当て/.test(ja[KEY] || ''),
    '…its zh and ja words: the key the row says has both, each naming the pool and the door', { zh: zh[KEY], ja: ja[KEY] });
  // RED 1, the tip's fall-through: the page with no row for the code says «the resume failed» — false, no pool, no door
  const WGred = await import(pathToFileURL(MW.write('src/lib/wake-grant-rows.js', anchored(wgText, "                      : code === 'no-member' ? t(", "                      : false ? t(", 'the page without the no-member row'))).href);
  const red1 = a.w ? WGred.waitingWords(a.w) : '';
  ok(/the resume failed/.test(red1) && !/Team pool/.test(red1), `r6490 RED: the tip's page (no row for the code) says «${red1}»`, red1);
  // RED 2: the end that drops the pool (the tip's ended answer) — the row cannot name it
  const cdText = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
  const CDred = MW.load('src/server/conversation-deliver.js', anchored(cdText, "...(r.pool ? { pool: String(r.pool).slice(0, 80) } : {}), ", '', 'the ended answer without its pool', { count: 2 }));
  const b = await scene('no-member-pool-dropped', { rigOpts: { deliverMod: CDred } });
  const red2 = b.w ? WG.waitingWords(b.w) : '';
  ok(!!b.w && b.w.code === 'no-member' && !b.w.pool && !/Team pool/.test(red2), `r6490 RED: the end that drops the pool leaves the row without it («${red2}»)`, b.w);
  // (b) THE WAKE's ORDER: the gate's own first two answers come first, as on the base
  const ar = await scene('no-member-archived', { archiveInLine: true }), ep = await scene('no-member-on-purpose', { kept: PERSON });
  ok(!!ar.w && ar.w.code === 'archived' && !!ep.w && ep.w.code === 'ended_on_purpose' && ar.R.reopens.length + ep.R.reopens.length === 0,
    `r6490 (b): with no account AND archived while its wake waits in line it reads «${ar.w && ar.w.code}»; with no account AND ended on purpose «${ep.w && ep.w.code}» — as on the base`, { ar: ar.w, ep: ep.w });
  const dwText = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  const DWred = MW.load('src/server/delivery-wake.js', anchored(dwText, '    if (nm && (verdict || { ok: true }).ok && (ended || D.endedRule(null)).ok) return {', '    if (nm) return {', 'the fact before the gate\'s first two answers'));   // stale-pins: kept (the red's own text: the follow's order)
  const arR = await scene('no-member-archived-red', { archiveInLine: true, rigOpts: { mod: DWred } }), epR = await scene('no-member-on-purpose-red', { kept: PERSON, rigOpts: { mod: DWred } });
  ok(!!arR.w && !!epR.w && arR.w.code === 'no-member' && epR.w.code === 'no-member', `r6490 (b) RED: the follow's order (the fact first) reads «${arR.w && arR.w.code}» / «${epR.w && epR.w.code}»`, { ar: arR.w, ep: epR.w });
  // B-87fd (3), the cost cure's follow (主开发 r6570 5.): THE RESUMED LINE's REFUSAL names its pool — the chat's own stopped line hands the
  // reply's facts to the row's words (r6505 (3)). RED: the call without its facts says «?» for the pool
  const ciText = fs.readFileSync(path.join(REPO, 'src/lib/resumed-line.js'), 'utf8');
  const callNow = /refusalWords\(line\.refused\.code, line\.refused\)/.test(ciText), callOld = /refusalWords\(line\.refused\.code\)\s*\}\)/.test(ciText);
  const refused = { code: 'no-member', pool: 'Team pool' };
  const wNow = WG.refusalWords(refused.code, refused), wOld = WG.refusalWords(refused.code);
  ok(callNow && !callOld && /place it in pool «Team pool»/.test(wNow), `r6570 5.: the resumed line hands its reply's facts to the words — «${wNow}»`, { callNow, callOld, wNow });
  ok(/«\?»/.test(wOld) && !/Team pool/.test(wOld), `r6570 5. RED: the call without its facts says «${wOld}»`, wOld);
}

console.log('㉖ r10846 THE STAMP LAW AT THE RESUME LINE (lane lg-store-writes): the conversation the wake ITSELF resumed is owed its words by that wake');
{
  // the scene, by a HELD WRITER at the posting mark (never by load): the reopen, the mark held past its budget («not-posted», the claim
  // back, the window's words), the put-back; then the park lands and the next attempt runs
  let n26 = 0;
  const PARK = (dir) => path.join(dir, 'msg-retry.json');
  const WAITS = /the message waits for its next turn \(sending anything starts it\)/;
  const putBack = async (name, { deliverMod = DELIVER } = {}) => {
    const X = cidOf(2600 + (++n26)), dir = path.join(ROOT, `${name}-${n26}`);
    fs.mkdirSync(dir, { recursive: true });
    const HP = heldPark(PARK(dir));
    const R = rig(name, { dir, kept: { [X]: RESTART }, writer: HP.W, deliverMod });
    R.result(X, 'jb-s', 'nightly report', 'nightly report finished: 3 files');
    for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));   // parked, and on disk (the writer serves)
    HP.hold();   // the storage holds the park's writes from here: the posting mark cannot land in its budget
    await R.at(10);
    const e = R.deliver.endedEntries(X)[0] || null, ln = R.lines.length ? R.lines[R.lines.length - 1].line : null;
    const at = { reopens: R.reopens.length, frames: R.framesTo(X).length, owed: R.deliver.endedEntries(X).length, mark: e && e.resumedAs ? { ...e.resumedAs } : null, stash: R.deliver.stashCount(X), said: !!ln && !!ln.refused && ln.refused.code === 'stamp-not-landed' && WAITS.test(ln.params.why), wakes: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome) };
    return { X, R, HP, dir, at };
  };
  const after = (R, X) => ({ reopens: R.reopens.length, frames: R.framesTo(X).length, words: R.framesTo(X).some((f) => f.text.includes('nightly report finished') && f.text.includes(D.FRAME_TAIL)), notes: R.notes.length, owed: R.deliver.endedEntries(X).length, stash: R.deliver.stashCount(X), wakes: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome), last: R.lines.length ? R.lines[R.lines.length - 1].line.key : null });
  const land = async (P, ms = 20) => { P.HP.land(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); await P.R.at(ms); return after(P.R, P.X); };

  // (a) THE SCENE: the next attempt hands the frame to the session the wake resumed — no second reopen, ONE frame, ONE charge
  const a = await putBack('r10846-a');
  ok(a.at.reopens === 1 && a.at.frames === 0 && a.at.owed === 1 && !!a.at.mark && a.at.mark.sessionId === 'w-' + a.X && a.at.mark.tries === 1 && a.at.stash === 1 && a.at.said && a.at.wakes.length === 0,
    '(a) the mark held past its budget: «not-posted» — no frame, the claim back (the words wait), the wake put back MARKED with the session its own reopen left live, the window says the inbox road\'s words', a.at);
  const a2 = await land(a);
  ok(a2.reopens === 1 && a2.frames === 1 && a2.words && a2.notes === 1 && a2.owed === 0 && a2.stash === 0 && a2.wakes.join() === 'delivered' && a2.last === 'Resumed {when} to deliver: {what}',
    '(a) …the park lands: the next attempt HANDS THE FRAME OVER to that session — no second reopen, ONE frame with the words, ONE ledger row, the producers told «delivered», the window\'s line «Resumed … to deliver»', a2);
  if (REDS) {
  const NOMARK = MJ_DWL.load('src/server/conversation-deliver.js', anchored(anchored(DELIVER_SRC, 'if (r.sessionId) markResumed(e, r, { miss: true }); ', '', 'r10846-no-mark'), '    markResumed(e, facts, { reopen: true });\n', '', 'r10846-no-mark-at-answer'), 'r10846-no-mark');
  const ax = await putBack('r10846-ax', { deliverMod: NOMARK }), ax2 = await land(ax);
  ok(ax.at.reopens === 1 && !ax.at.mark && ax2.reopens === 1 && ax2.frames === 0 && ax2.owed === 0 && ax2.stash === 1 && ax2.wakes.join() === 'running',
    '(a) RED (the tip before the cure, its mark never written): the next attempt ends the wake «running» — it carried nothing, the words wait in the strip, nothing starts that turn', { at: ax.at, after: ax2 });
  } else twin('r10846-no-mark');
  if (REDS) {
  const POSTS = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, "{ delete e.posting; return 'not-landed'; }", '{ }', 'r11759-post-without-mark'), 'r11759-post-without-mark');
  const ap = await putBack('r11759-ap', { deliverMod: POSTS });
  ok(ap.at.frames === 1 && !ap.at.said, '(a) RED (the posting mark\'s law broken — its stamp not landed, the post made all the same): a frame goes while the park is held — a post the disk does not know of', ap.at);
  await land(ap);
  } else twin('r11759-post-without-mark');

  // (b) THE RESTART BETWEEN: the mark is on disk with the park; a new process (the CLI survived) hands the frame over — no reopen there
  const restart = async (name, strip) => {
    const P = await putBack(name);
    P.HP.land(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));   // the park lands (the mark with it); the process ends here, hard
    await P.R.deliver.whenStashOnDisk({ timeoutMs: 3000 });
    const doc = JSON.parse(fs.readFileSync(PARK(P.dir), 'utf8')), onDisk = (doc[P.X] || []).some((x) => x && x.resumedAs && x.resumedAs.sessionId === 'w-' + P.X);
    if (strip) { for (const x of doc[P.X] || []) delete x.resumedAs; fs.writeFileSync(PARK(P.dir), JSON.stringify(doc), { mode: 0o600 }); }
    const R2 = rig(name + '-2', { dir: P.dir, kept: { [P.X]: RESTART } });
    R2.sessions.set('w-' + P.X, { claudeSessionId: P.X, backendSessionId: P.X, name: 'resumed', mode: 'chat', backend: 'claude' }); R2.live.add(P.X);
    await R2.at(10 * 60e3);
    return { onDisk, ...after(R2, P.X) };
  };
  const b = await restart('r10846-b', false);
  ok(b.onDisk && b.reopens === 0 && b.frames === 1 && b.words && b.notes === 1 && b.owed === 0 && b.stash === 0 && b.wakes.join() === 'delivered',
    '(b) a RESTART between the put-back and the next attempt: the mark was on disk with the park — the next process hands the frame to the session that survived (no reopen there), ONE frame, «delivered»', b);
  const bx = await restart('r10846-bx', true);
  ok(bx.reopens === 0 && bx.frames === 0 && bx.stash === 1 && bx.wakes.join() === 'running', '(b) CONTROL (the same file with its mark taken out): the next process ends the wake «running» and carries nothing — the disk mark is what carries it', bx);

  // (c) ANOTHER HAND BETWEEN (a person's message): «running», the words carried by THAT turn (its prompt hook drains them), no wake frame
  const c1 = await putBack('r10846-c1');
  const s1 = c1.R.sessions.get('w-' + c1.X); s1._isStreaming = true; c1.R.deliver.drainStash(c1.X);   // the person's turn runs, carrying the words
  const c1a = await land(c1);
  ok(c1a.reopens === 1 && c1a.frames === 0 && c1a.notes === 0 && c1a.stash === 0 && c1a.wakes.join() === 'running',
    '(c) a person\'s message started a turn on the resumed conversation (in flight at the attempt): «running» — the words rode that turn, the wake posts nothing and charges nothing', c1a);
  const c2 = await putBack('r10846-c2');
  const s2 = c2.R.sessions.get('w-' + c2.X); s2._isStreaming = true; c2.R.deliver.drainStash(c2.X); s2._isStreaming = false;
  await c2.R.deliver.noteTurnEnd(s2);   // that turn ENDED while the park was still held: the turn end's own attempt
  const c2a = { owed: c2.R.deliver.endedEntries(c2.X).length, frames: c2.R.framesTo(c2.X).length, stash: c2.R.deliver.stashCount(c2.X), wakes: c2.R.wakes.filter((w) => w.cid === c2.X).map((w) => w.outcome) };
  c2.HP.land(); await c2.R.at(20);
  ok(c2a.owed === 0 && c2a.frames === 0 && c2a.stash === 0 && c2a.wakes.join() === 'running' && c2.R.reopens.length === 1 && c2.R.framesTo(c2.X).length === 0,
    '(c) …and a turn that ENDED on it (the turn end\'s attempt): «running» at that end — no wake frame then or after the landing, one reopen in all', c2a);
  if (REDS) {
  const BLIND = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, "    if (why === 'turn-end') return 'a turn ended on it after its wake resumed it';\n", "    return null;\n", 'r10846-no-other-hand'), 'r10846-no-other-hand');
  const cx = await putBack('r10846-cx', { deliverMod: BLIND });
  const sx = cx.R.sessions.get('w-' + cx.X); sx._isStreaming = true; cx.R.deliver.drainStash(cx.X);
  const cx2 = await land(cx);
  ok(cx2.wakes.length === 1 && cx2.wakes[0] !== 'running', '(c) RED (the rung blind to another hand): the wake is not told «running» over a conversation a person\'s turn runs — it goes on to hand over and is answered otherwise', cx2);
  } else twin('r10846-no-other-hand');

  // (d) THE BOUND: every posting mark misses (the storage holds) — at the bound the wake ends with the window's true words, never «running»
  const bound = async (name, deliverMod = DELIVER) => {
    const P = await putBack(name, { deliverMod });
    await P.R.at(45 * 60e3);
    const w = P.R.wakes.filter((x) => x.cid === P.X), last = P.R.lines.length ? P.R.lines[P.R.lines.length - 1].line : null;
    const out = { reopens: P.R.reopens.length, frames: P.R.framesTo(P.X).length, owed: P.R.deliver.endedEntries(P.X).length, stash: P.R.deliver.stashCount(P.X), wakes: w.map((x) => `${x.outcome}:${x.code || ''}`), why: (w[0] && w[0].why) || null, window: !!last && !!last.refused && last.refused.code === 'stamp-not-landed' && WAITS.test(last.params.why) };
    P.HP.land(); try { P.R.deliver.closeRetries(); } catch { }
    return out;
  };
  const d = await bound('r10846-d');
  ok(d.reopens === 1 && d.frames === 0 && d.owed === 0 && d.stash === 1 && d.wakes.join() === 'failed:stamp-not-landed' && /posting mark did not land on disk in 30 tries over \d+ min/.test(d.why || '') && WAITS.test(d.why || '') && d.window,
    '(d) the bound (the park\'s 30 attempts from the wake\'s own resume): ended «failed» — the producers told what the window says (the message waits for its next turn; sending anything starts it), never «running»; one reopen in all', d);
  if (REDS) {
  const ENDLESS = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, 'const resumedSpent = (m, e) => (Number(m.tries) || 0) >= RETRY_MAX_ATTEMPTS ||', 'const resumedSpent = (m, e) => false ||', 'r10846-no-count-bound'), 'r10846-no-count-bound');
  const dx = await bound('r10846-dx', ENDLESS);
  ok(dx.owed === 1 && dx.wakes.length === 0 && dx.reopens === 1, '(d) RED (no COUNT bound — the time bound stands, past 45 min not reached): 45 min on, the wake is still owed and still trying — nobody is told anything', dx);
  } else twin('r10846-no-count-bound');
}

console.log('㉗ r10937 THE RESUME IS THE WAKE\'S FROM THE MOMENT THE REOPEN ANSWERS (lane lg-store-writes): a stop between the reopen and the frame');
{
  let n27 = 0;
  const WAKE = 'nightly report finished: 3 files';
  const DW27 = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  // 主开发 r11072: the park's landing through the ONE helper (its named bound, said at it — a 3 s wait of its own could read the park before
  // the mark landed, on a disk as slow as record 3631's), then the stash's own
  const settleOnDisk = async (R) => { await R.parkLanded(); await R.deliver.whenStashOnDisk({ timeoutMs: 3000 }); };
  // THE FIRST PROCESS STOPS INSIDE THE INBOX WAIT (the person's own update): the reopen answered, its CLI's inbox never opens in it
  const stopInWait = async (name, mod = DWO) => {
    const X = cidOf(2700 + (++n27)), dir = path.join(ROOT, `${name}-${n27}`);
    fs.mkdirSync(dir, { recursive: true });
    const R1 = rig(name + '-1', { dir, kept: { [X]: RESTART }, cli: { [X]: { after: 1e9 } }, mod });
    R1.result(X, 'jb-s', 'nightly report', WAKE);
    R1.sleepGate = new Promise(() => { });   // the inbox wait never ends in this process: it stops here
    R1.c.now = T0 + 10; for (const t of R1.c.timers.splice(0)) t.fn();
    for (let i = 0; i < 400 && !(R1.reopens.length && R1.inboxAsks.length); i++) await sleep(5);
    await settleOnDisk(R1);
    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'msg-retry.json'), 'utf8'));
    return { X, dir, R1, marked: (doc[X] || []).some((x) => x && x.inflight && x.resumedAs && x.resumedAs.sessionId === 'w-' + X) };
  };
  // THE NEXT PROCESS over the same folder: the session the wake reopened lived through the stop, or not; a person's turn in flight / ended
  const nextProcess = async (P, { lived = true, busy = false, ended = false, deliverMod = DELIVER, mod = DWO, alreadyLive = false, reach = false, t0 = null } = {}) => {
    const R2 = rig(`r10937-next-${++n27}`, { dir: P.dir, kept: { [P.X]: RESTART }, deliverMod, mod, ...(alreadyLive ? { already: new Set([P.X]) } : {}), ...(t0 ? { t0 } : {}) });
    if (reach) R2.live.add(P.X);   // r10993 T1: the conversation reachable by another road (a CLI outside the hub)
    if (lived) { R2.sessions.set('w-' + P.X, { claudeSessionId: P.X, backendSessionId: P.X, name: 'resumed', mode: 'chat', backend: 'claude', ...(busy ? { _isStreaming: true } : {}) }); R2.live.add(P.X); }
    if (ended) { const s = R2.sessions.get('w-' + P.X); s._isStreaming = true; R2.deliver.drainStash(P.X); s._isStreaming = false; await R2.deliver.noteTurnEnd(s); }   // that turn carried the words, then ended
    await R2.advanceTo(R2.c.now + 10 * 60e3);
    return { whys: R2.wakes.filter((w) => w.cid === P.X).map((w) => w.why || ''), first: P.R1.posts.length, reopens: R2.reopens.length, probes: R2.probes.length, frames: R2.framesTo(P.X).length, words: R2.framesTo(P.X).some((f) => f.text.includes(WAKE)), notes: R2.notes.length, owed: R2.deliver.endedEntries(P.X).length, stash: R2.deliver.stashCount(P.X), wakes: R2.wakes.filter((w) => w.cid === P.X).map((w) => w.outcome), marks: R2.marks.slice() };
  };

  // F2 (a): the session LIVED through the stop — one frame to it, no second reopen, one ledger row
  const a = await stopInWait('r10937-a');
  const a2 = await nextProcess(a);
  ok(a.marked && a2.first === 0 && a2.reopens === 0 && a2.frames === 1 && a2.words && a2.notes === 1 && a2.owed === 0 && a2.wakes.join() === 'delivered',
    'F2 (a) a stop inside the inbox wait: the mark written at the reopen\'s answer is on disk — the next process hands the frame to the session that lived on: no second reopen, ONE frame, ONE ledger row, «delivered»', { marked: a.marked, ...a2 });
  if (REDS) {
  const NOSEAM = MJ_DWL.load('src/server/delivery-wake.js', anchored(DW27, "    try { if (typeof seams.markResumed === 'function' && !late.has(entry)) seams.markResumed(", "    try { if (false) seams.markResumed(", 'r10937-no-mark-at-answer'), 'r10937-no-mark-at-answer');
  const ax = await stopInWait('r10937-ax', NOSEAM), ax2 = await nextProcess(ax);
  ok(!ax.marked && ax2.frames === 0 && ax2.stash === 1 && ax2.wakes.join() === 'running', 'F2 (a) RED (this tip, 15ff3e4c0: no mark at the reopen\'s answer): the next process ends the wake «running» and carries nothing', { marked: ax.marked, ...ax2 });
  } else twin('r10937-no-mark-at-answer');

  // F2 (b): the session did NOT live — the ordinary start again as the same wake: its spend probe, ONE reopen, the misses and the first resume CARRIED, one frame ever
  const goneScene = async (name, mod = DWO) => {
    const X = cidOf(2700 + (++n27)), dir = path.join(ROOT, `${name}-${n27}`);
    fs.mkdirSync(dir, { recursive: true });
    const HP = heldPark(path.join(dir, 'msg-retry.json'));
    const R1 = rig(name + '-1', { dir, kept: { [X]: RESTART }, writer: HP.W });
    R1.result(X, 'jb-s', 'nightly report', WAKE);
    for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));
    HP.hold(); await R1.at(10);   // «not-posted»: put back, ONE miss on the mark
    const m1 = { ...((R1.deliver.endedEntries(X)[0] || {}).resumedAs || {}) };
    HP.land(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));
    await settleOnDisk(R1);
    return { m1, ...(await nextProcess({ X, dir, R1 }, { lived: false, mod })) };
  };
  const b = await goneScene('r10937-b');
  ok(b.m1.tries === 1 && b.first === 0 && b.probes === 1 && b.reopens === 1 && b.frames === 1 && b.words && b.notes === 1 && b.wakes.join() === 'delivered' && b.marks.length === 1 && b.marks[0].tries === 1 && b.marks[0].at === b.m1.at,
    'F2 (b) the session did NOT live through the stop: the ordinary start again AS THE SAME WAKE — its spend probe asked, ONE reopen, the new mark carrying the first resume and its miss, ONE frame in all, «delivered»', b);
  if (REDS) {
  const GONE = MJ_DWL.load('src/server/delivery-wake.js', anchored(DW27, '    if (v && v.gone) { log(', '    if (false) { log(', 'r10937-gone-cut'), 'r10937-gone-cut');
  const bx = await goneScene('r10937-bx', GONE);
  ok(bx.reopens === 0 && bx.frames === 0 && bx.stash === 1 && bx.wakes.join() === 'failed', 'F2 (b) RED (this tip: the again road over a session gone): ended «failed», nothing carried, nothing reopened', bx);
  } else twin('r10937-gone-cut');

  // F3: ANOTHER HAND STILL WINS after the stop — a person's turn in flight, a person's turn ended, a turn started after the rung judged
  const c1 = await nextProcess(await stopInWait('r10937-c1'), { busy: true });
  ok(c1.reopens === 0 && c1.frames === 0 && c1.notes === 0 && c1.wakes.join() === 'running', 'F3 a person\'s turn in flight after the stop: «running» — no frame, no charge (the words wait for its turns)', c1);
  const c2 = await nextProcess(await stopInWait('r10937-c2'), { ended: true });
  ok(c2.reopens === 0 && c2.frames === 0 && c2.notes === 0 && c2.stash === 0 && c2.wakes.join() === 'running', 'F3 …a person\'s turn that ENDED after the stop (it carried the words): «running» at its end — no frame, no charge', c2);
  const P3 = await stopInWait('r10937-c3');
  const R3 = rig('r10937-c3-next', { dir: P3.dir, kept: { [P3.X]: RESTART }, cli: { [P3.X]: { after: 1 } } });
  const s3 = { claudeSessionId: P3.X, backendSessionId: P3.X, name: 'resumed', mode: 'chat', backend: 'claude' }; R3.sessions.set('w-' + P3.X, s3);
  let release = null; R3.sleepGate = new Promise((res) => { release = res; });
  R3.c.now = T0 + 60e3; for (const t of R3.c.timers.splice(0)) t.fn();
  for (let i = 0; i < 400 && R3.inboxAsks.filter((x) => x === P3.X).length < 1; i++) await sleep(5);
  s3._isStreaming = true;   // the person's message: a turn starts AFTER the rung judged, while the again road waits for the inbox
  R3.sleepGate = null; release();
  await R3.at(10 * 60e3);
  const c3 = { asks: R3.inboxAsks.filter((x) => x === P3.X).length, frames: R3.framesTo(P3.X).length, notes: R3.notes.length, reopens: R3.reopens.length, wakes: R3.wakes.filter((w) => w.cid === P3.X).map((w) => w.outcome) };
  ok(c3.asks >= 2 && c3.frames === 0 && c3.notes === 0 && c3.reopens === 0 && c3.wakes.join() === 'running', 'F3 …a turn that started AFTER the rung judged (the last door, the posting mark, asks the same reader): «running» — no frame, no charge', c3);
  if (REDS) {
  const BLIND27 = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, "    if (why === 'turn-end') return 'a turn ended on it after its wake resumed it';\n", "    return null;\n", 'r10937-no-other-hand'), 'r10937-no-other-hand');
  const cx = await nextProcess(await stopInWait('r10937-cx'), { busy: true, deliverMod: BLIND27 });
  ok(cx.frames === 1 && cx.notes === 1 && cx.wakes.join() !== 'running', 'F3 RED (the reader blind to another hand): a frame posted and charged into the person\'s running turn', cx);
  } else twin('r10937-no-other-hand');

  console.log('㉘ r10993 the round\'s small cures (lane lg-store-writes): the marked session itself, a true bound and a carried count, each mark its own entry');
  // T1: THE MARKED SESSION ITSELF — gone, though its conversation is reachable by another road (a person's CLI outside the hub)
  const t1 = await nextProcess(await stopInWait('r10993-t1'), { lived: false, reach: true, alreadyLive: true });
  ok(t1.reopens === 1 && t1.frames === 0 && t1.notes === 0 && t1.wakes.join() === 'running', 'T1 the marked session is gone, its conversation reachable by another road: the ordinary start — its reopen answers «already» — «running», no frame, no charge', t1);
  if (REDS) {
  const LOOKCONV = MJ_DWL.load('src/server/delivery-wake.js', anchored(DW27, "    const goneOf = seams.inboxOf && typeof seams.inboxOf.sessionGone === 'function' ? seams.inboxOf.sessionGone : null;\n", "    const goneOf = null;\n", 'r10993-conversation-look'), 'r10993-conversation-look');
  const t1x = await nextProcess(await stopInWait('r10993-t1x', LOOKCONV), { lived: false, reach: true, alreadyLive: true, mod: LOOKCONV });
  ok(t1x.frames === 1 && t1x.notes === 1 && t1x.reopens === 0, 'T1 RED (the look at the CONVERSATION\'s reach, the road before): a frame and a charge into the person\'s own turn outside the hub', t1x);
  } else twin('r10993-conversation-look');

  // T2 (a, b): a hub down for an hour — the bound is counted as the park counts its own: the session lived ⇒ delivered; gone ⇒ ONE reopen
  const HOUR = 61 * 60e3;
  const t2a = await nextProcess(await stopInWait('r10993-t2a'), { t0: T0 + HOUR });
  const t2b = await nextProcess(await stopInWait('r10993-t2b'), { lived: false, t0: T0 + HOUR });
  ok(t2a.reopens === 0 && t2a.frames === 1 && t2a.wakes.join() === 'delivered' && t2b.reopens === 1 && t2b.frames === 1 && t2b.wakes.join() === 'delivered',
    'T2 a hub that was down for an hour after the reopen answered (nought misses): the session lived ⇒ ONE frame, «delivered»; it did not ⇒ ONE reopen, ONE frame, «delivered»', { t2a, t2b });
  if (REDS) {
  const OLDBOUND = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, 'const markFrom = (m, e) => Math.max(Number(m.at) || 0, Number(m.from) || 0, parkBootAt, Number(e && e.boundFrom) || 0);', 'const markFrom = (m, e) => Number(m.at) || 0;', 'r10993-wall-bound'), 'r10993-wall-bound');
  const t2x = await nextProcess(await stopInWait('r10993-t2x'), { t0: T0 + HOUR, deliverMod: OLDBOUND });
  ok(t2x.frames === 0 && t2x.wakes.join() === 'failed', 'T2 RED (the bound on the wall clock of the first resume, the road before): a wake it could deliver ended «failed» after the hour the hub was down', t2x);
  } else twin('r10993-wall-bound');
  // T2 (c): A COUNT THAT IS CARRIED — reopened again and again across restarts (each resumed session gone), it ends at its count with true words
  const stopAgain = async (P) => {
    const R = rig(`r10993-again-${++n27}`, { dir: P.dir, kept: { [P.X]: RESTART }, cli: { [P.X]: { after: 1e9 } } });
    R.sleepGate = new Promise(() => { });
    R.c.now = T0 + 10; for (const t of R.c.timers.splice(0)) t.fn();
    for (let i = 0; i < 400 && !(R.reopens.length && R.inboxAsks.length); i++) await sleep(5);
    await settleOnDisk(R);
    return { ...P, R1: R };
  };
  let PC = await stopInWait('r10993-t2c');
  PC = await stopAgain(PC); PC = await stopAgain(PC);   // three reopens of the same wake, each session gone at the next start
  const dirX = PC.dir + '-red'; if (REDS) fs.cpSync(PC.dir, dirX, { recursive: true });   // the red copy's state (its run is the heavy twin's)
  const t2c = await nextProcess(PC, { lived: false });
  ok(t2c.reopens === 0 && t2c.frames === 0 && t2c.wakes.join() === 'failed' && /resumed 3 times by this wake/.test(t2c.whys[0] || ''),
    'T2 a wake reopened three times across restarts (each resumed session gone before its words) ends AT ITS COUNT — not reopened a fourth time, its words say what happened', t2c);
  if (REDS) {
  const NOCAP = MJ_DWL.load('src/server/delivery-wake.js', anchored(DW27, '    if (m0 && Number(m0.reopens) >= WAKE_REOPENS_MAX) return', '    if (false) return', 'r10993-no-reopen-count'), 'r10993-no-reopen-count');
  const t2cx = await nextProcess({ ...PC, dir: dirX }, { lived: false, mod: NOCAP });
  ok(t2cx.reopens === 1, 'T2 RED (no carried count): a FOURTH reopen of the same wake', t2cx);
  } else twin('r10993-no-reopen-count');

  // T3: THE TIME BOUND, its own leg — the host suspended for an hour inside one process, one miss before it
  const suspended = async (name, deliverMod = DELIVER) => {
    const X = cidOf(2700 + (++n27)), dir = path.join(ROOT, `${name}-${n27}`);
    fs.mkdirSync(dir, { recursive: true });
    const HP = heldPark(path.join(dir, 'msg-retry.json'));
    const R = rig(name, { dir, kept: { [X]: RESTART }, writer: HP.W, deliverMod });
    R.result(X, 'jb-s', 'nightly report', WAKE);
    for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));
    HP.hold(); await R.at(10);   // ONE miss: put back for 5 s
    R.c.now += HOUR;   // the host suspended: this process's clock steps an hour on, no attempt in between
    await R.advanceTo(R.c.now + 10e3);
    const w = R.wakes.filter((x) => x.cid === X);
    const out = { owed: R.deliver.endedEntries(X).length, wakes: w.map((x) => x.outcome), why: (w[0] && w[0].why) || null };
    HP.land(); try { R.deliver.closeRetries(); } catch { }
    return out;
  };
  const t3 = await suspended('r10993-t3');
  ok(t3.owed === 0 && t3.wakes.join() === 'failed' && /did not land on disk in 1 try over 6\d min/.test(t3.why || ''), 'T3 the TIME bound: an hour of this road with one miss — ended «failed», its words naming the one miss and the hour', t3);
  if (REDS) {
  const NOTIME = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, ' || clock.now() - markFrom(m, e) >= RETRY_MAX_MS;', ' || false;', 'r10993-no-time-bound'), 'r10993-no-time-bound');
  const t3x = await suspended('r10993-t3x', NOTIME);
  ok(t3x.owed === 1 && t3x.wakes.length === 0, 'T3 RED (no TIME bound): an hour on, still owed, nobody told', t3x);
  } else twin('r10993-no-time-bound');
  // T3: THE LAST DOOR's own red — a turn that started after the rung judged, the door's question alone removed
  const afterRung = async (tag, deliverMod = DELIVER) => {
    const P = await stopInWait('r10993-door-' + tag);
    const R = rig(`r10993-door-${tag}-next`, { dir: P.dir, kept: { [P.X]: RESTART }, cli: { [P.X]: { after: 1 } }, deliverMod });
    const s = { claudeSessionId: P.X, backendSessionId: P.X, name: 'resumed', mode: 'chat', backend: 'claude' }; R.sessions.set('w-' + P.X, s);
    let go = null; R.sleepGate = new Promise((res) => { go = res; });
    R.c.now = T0 + 60e3; for (const t of R.c.timers.splice(0)) t.fn();
    for (let i = 0; i < 400 && R.inboxAsks.filter((x) => x === P.X).length < 1; i++) await sleep(5);
    s._isStreaming = true; R.sleepGate = null; go();
    await R.at(10 * 60e3);
    return { frames: R.framesTo(P.X).length, notes: R.notes.length, wakes: R.wakes.filter((w) => w.cid === P.X).map((w) => w.outcome) };
  };
  if (REDS) {
  const DOORCUT = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, "    const another = () => !!(e.resumedAs && e.resumedAs.sessionId && otherHandOf(cid, e.resumedAs, null));\n", '    const another = () => false;\n', 'r10993-no-last-door'), 'r10993-no-last-door');
  const t3d = await afterRung('cut', DOORCUT);
  ok(t3d.frames === 1 && t3d.notes === 1, 'T3 RED (the LAST DOOR\'s question alone removed, the first rung whole): a frame posted and charged into the turn that started after the rung judged', t3d);
  } else twin('r10993-no-last-door');

  // T4: EACH MARK FINDS ITS OWN ENTRY — a late start (its entry ended at the line's bound) beside a NEWER wake of the conversation in flight
  // 主开发 r14966 (the same defect as ㉑b's, not red yet): THE ORDER BY CONSTRUCTION, never a wall-clock window — the first start's reopen is
  // held OPEN BY THE LEG's OWN HAND (not a 120 ms sleep against the line's 30 ms bound): the line's bound ANSWERS that wake first (its
  // start_bound wake, a fact), the NEWER wake goes to the line while the first start is still in flight (by construction: its reopen held),
  // then the leg releases the reopen and waits for the late start's own frame (a fact, bounded) — never 60 looks of 10 ms; a scene that did
  // not form says NOT FORMED by name and is a red
  const factT4 = async (fn, ms = 5000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await sleep(5); } return true; };
  const lateNewer = async (tag, { deliverMod = DELIVER, mod = DWO } = {}) => {
    const X = cidOf(2700 + (++n27));
    let open = null; const held = new Promise((r) => { open = r; }); const keep = setInterval(() => { }, 1000);   // a ref'd keep-alive while the hand holds the reopen (㉑b's note)
    try {
      const R = rig(`r10993-late-${tag}`, { kept: { [X]: RESTART }, lineBound: 30, reopenHold: () => held, deliverMod, mod });
      let submits = 0; const sub0 = R.line.submit.bind(R.line);
      R.line.submit = (e) => { if (e && String(e.target || '').endsWith(X)) submits++; return sub0(e); };   // the line's own door (delivery-wake hands each wake to it by this object)
      R.result(X, 'jb-l1', 'nightly report', 'the first result');
      await R.at(10);
      const bounded = await factT4(() => R.wakes.some((w) => w.cid === X && w.code === 'start_bound'));   // the line's bound answers first: the park ends that wake «failed»; its start goes on
      R.result(X, 'jb-l2', 'second', 'the second result');
      const at20 = R.at(20);   // the NEWER wake goes to the line …
      // … a fact: handed to the line while the first start's reopen is still held, AND ENDED there — the line answers it at once with the
      // late start's settled (bound) answer («again»; its wake ends «failed»): the order the leg reads (the newer wake never in flight at the
      // late answer). Released before that end, the leg would force the scene the readers named, which this leg says does not form
      const handed = await factT4(() => submits >= 2 && R.wakes.filter((w) => w.cid === X).length >= 2);
      open();   // the leg's own hand: the first start's reopen answers, late
      await at20;
      const landed = await factT4(() => R.framesTo(X).length > 0);   // the late start's own frame
      await R.settle();
      return { formed: bounded && handed && landed, facts: { bounded, handed, landed, submits }, marks: R.marks.length, frames: R.framesTo(X).length, wakes: R.wakes.filter((w) => w.cid === X).map((w) => w.outcome) };
    } finally { open(); clearInterval(keep); }
  };
  const NOT_FORMED_T4 = ' — NOT FORMED: its scene did not form (the line\'s bound unanswered while the first reopen was held, the newer wake never handed to the line and ended there before the release, or the late start\'s frame never came inside the bound): it judged nothing (主开发 r14966: a red by its name)';
  const judgedT4 = (x, law, words) => (x.formed ? ok(law(x), words, x) : ok(false, words + NOT_FORMED_T4, x));
  // THE SCENE THE READERS NAMED DOES NOT FORM: the line answers the newer wake at once with the late start's settled answer (joined: «again»,
  // the third ends it), and once the late reopen answered the conversation is live (the rung: «running») — never in flight at either mark
  const t4 = await lateNewer('cured');
  judgedT4(t4, (x) => x.marks === 0 && x.frames === 1, 'T4 a late start (its entry ended by the line\'s bound) and a NEWER wake of the conversation: the late start asks no mark, and the newer wake is never in flight when it answers — no mark on any entry, ONE frame (the late start\'s own)');
  if (REDS) {
  const LATEMARK = MJ_DWL.load('src/server/delivery-wake.js', anchored(DW27, "seams.markResumed === 'function' && !late.has(entry)) seams.markResumed(", "seams.markResumed === 'function') seams.markResumed(", 'r10993-late-marks'), 'r10993-late-marks');
  const ANYENTRY = MJ_DWL.load('src/server/conversation-deliver.js', anchored(DELIVER_SRC, '(!facts || !facts.id || x.id === facts.id)', 'true', 'r10993-first-in-flight'), 'r10993-first-in-flight');
  const t4x = await lateNewer('red', { deliverMod: ANYENTRY, mod: LATEMARK });
  judgedT4(t4x, (x) => x.marks === 0 && x.frames === 1, 'T4 …and on the road before («the first ended entry in flight», the late start asking both marks): no mark either — the newer wake is not in flight at the late answer; the id and the late skip stand as the belt');
  } else twin('r10993-late-marks + r10993-first-in-flight');
}

console.log(`\n  · the narrower landings (r10947): ${spellStats.waited} of ${spellStats.asked} asks found a stamp spell open and waited, ${spellStats.ms} ms in all; ${spellStats.held} met a hold the leg placed (r11072: the scene, not waited)`);
console.log(`\n${counts.pass} passed, ${counts.fail} failed${unformedTail()}`);   // r10947: a landing NOT FORMED is counted here
process.exit(counts.fail ? 1 : 0);
