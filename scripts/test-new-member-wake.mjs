#!/usr/bin/env node
// A MEMBER BECAME USABLE AND NOBODY NOTICED (2026-09-08, from the production
// journal of this instance).
//
//   02:00:02 [notice] Pool "全部": no member can serve it — spent: 5h 0% …
//   02:18:33 [pool] per-session switch <pool>/<sid>: <old> → <new>
//                    (fam=fable, from 0%)                                  ×8
//   02:18:37 [auto-resume] <sid>: armed for 2026-09-08T10:20:00.000Z
//              (re-armed at fire: <new>: no usage data | Fish Max: 5h 0% …)
//   02:18:40 [auto-cli] quota refresh <new>: failed (drift 0pt)
//   02:22:10 [auto-resume] <opus sid>: pool switched to <new> —
//              continued automatically            ← a TURN ENDED. unrelated.
//   02:25:01 [auto-resume] <sid>: disarmed (user sent a prompt)
//   02:31:43 [auto-cli] quota refresh <new>: ok (drift 4pt)
//
// The owner added a subscription in the middle of a full-pool exhaustion. The
// pool moved eight fable conversations onto it while it had NO reading at all,
// auto-resume re-armed them for a reset EIGHT HOURS away, the auto-cli panel
// read failed (doubling its backoff — the next read was 13 minutes later), the
// owner clicked ⟳ by hand and that route wrote a reading and told the pool
// NOTHING, and the conversations were released only when he typed a prompt.
//
// THE POOL NEVER GOT TO DECIDE. It re-evaluates on turn ends and on streamed
// usage records, and a conversation that is ARMED produces neither. Two edges
// make a member's first usable reading exist — a login succeeding, and a human
// ⟳ — and neither re-drove anything.
//
// This suite drives the REAL engine + REAL AccountManager pool with real
// per-session symlinks + REAL auto-resume + the real rejection producer, and
// the real account-usage-routes factory for the login exits.
//
// THE NEGATIVE CONTROLS ARE THE POINT:
//   §1b  master reproduced — the credentials land, three ticks pass, the
//        conversation is still waiting for the far reset. Then ONE call to the
//        edge continues it.
//   §1c  each half of the wake switched off ON ITS OWN, through a real
//        production state (a pool with auto:false / an auto-resume that
//        publishes no fireNow), because a wake has two halves and the incident
//        was the second one.
//   §2   the edge refuses: no reading, a stale reading, a reading whose weekly
//        window is another member's, a member that is itself still spent.
//   §3   both floors, and the fingerprint gate on the polled routes.
//   §4   the loop breaker still holds against a member that keeps rejecting.
//   §8   (r2) the three real shapes in which the pool CANNOT move a
//        conversation onto the newcomer — a MANUAL pool, a REMOTE conversation
//        and a COLD one — where round 1 spent a turn on the member the
//        conversation was already stuck on and called it "recovered"; the
//        controls are PATCHED COPIES of the real engine, hit-count asserted.
//        (r3) §8c′ adds the fourth: a CODEX pool carrying `hot:true`, where
//        round 2's gate read the raw flag instead of the caps-gated verdict the
//        engine acts on, so the capability gate delivered the spend the
//        pool-level path had just refused.
//   §9   (r3) the panel refresher's own belt: a `claude -p /usage` that answers
//        after its account was removed writes no cache file and no window
//        sidecar — driven through the real setupUsage factory with a FAKE
//        `claude` on CLAUDE_CMD, so it costs nothing and still exercises the
//        real execFile → parse → write path.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this suite runs on a temp home of its own before any of its code
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already (the cold pool's restart else waits for that write, however slow the disk)
import { gitEnvFrom } from './git-env.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
// §8g reads master's copy of continueNoticeFor. This suite runs inside
// `npm run build`, i.e. inside a process git itself populates (GIT_DIR /
// GIT_INDEX_FILE / GIT_PREFIX) — see scripts/git-env.mjs for the incident.
const GIT_ENV = gitEnvFrom(process.env);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const arMod = require(path.join(REPO, 'src/server/auto-resume.js'));
const { create: createAR, CONTINUE_PROMPT, GRACE_MS, FIRE_MAX_IMMEDIATE, FIRE_QUARANTINE_MS, continueNoticeFor } = arMod;
// lane resume-words: the continue is CONTINUE_PROMPT's head + facts + the CLI's own sentence (continuePromptFor)
const IS_CONTINUE = (t) => typeof t === 'string' && !!CONTINUE_PROMPT && typeof CONTINUE_PROMPT.cli === 'string' && t.endsWith(' ' + CONTINUE_PROMPT.cli) && t.includes(' ' + CONTINUE_PROMPT.facts + ' ');
const engMod = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const readingLag = require(path.join(REPO, 'src/reading-lag.js'));
/** B-54e3 U1b: an account's window file laid (or taken away) by this suite's own hand is SAID to the cache module, as its one writer says
 *  it — the product keeps the text it last read or wrote; nobody else writes these files */
const USAGE_WRITE = require(path.join(REPO, 'src/usage-cache-write.js'));
const sideSaid = (f) => { try { USAGE_WRITE.readSidecar(f, { fresh: true }); } catch { } };
const laySide = (f, text) => { fs.writeFileSync(f, text); sideSaid(f); };
const { capsOf } = require(path.join(REPO, 'src/backend-caps.js')); // §8c′: hotness is a CAPABILITY verdict, not the user's checkbox

const cleanup = [];
process.on('exit', () => { for (const d of cleanup) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
// PATCHED COPIES LIVE OUTSIDE THE TREE (B-0220). Every negative control below
// loads a copy of a product module with one named edit. They used to be written
// as SIBLINGS of the real module (src/server/vs-wake-mut-*.js, src/vs-wake-*.js)
// so their relative requires resolved — and so every suite that SCANS src/
// while this one runs saw them as product code: test-auto-resume-loop's
// noteRecovered census counted the mutant engine's call sites (3 red in a
// 2026-09-22 integration, green alone). Now each copy is written into this
// process's scratch dir and its `require` is re-bound, on line 1 so every
// line number stays the original's, to a createRequire pointed at the REAL
// module's path: './x' and '../x' resolve to the very files (and the very
// require-cache entries) a sibling would have reached. The tree is never
// written; the census at the bottom of the suite measures that.
// ONE implementation since batch r1: scripts/mutant-copy.mjs (every suite's
// patched copies go through it; test-architecture §51 is the census).
const MUTW = mutantCopies('wake', REPO);
const MUT_DIR = MUTW.dir;
/** Load `src` as if it were the module at `origRel`, from a file in MUT_DIR.
 *  Returns the module; `mutantFiles` records every path written. */
const mutantFiles = MUTW.files;
function loadCopy(origRel, src, opts) { return MUTW.load(origRel, src, undefined, opts); }
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
// attemptFire returns TRUE the moment the async PRE-FIRE GATE is in flight —
// `fired` is a decision, the send lands one or more turns later (the gate runs
// maybePoolAutoSwitch and a caps-routed probe). Every assertion about
// DELIVERIES waits this out first; asserting straight after the wake measures
// the scheduler, not the product (measured: one of two sessions had landed).
const settle = () => tick(60);
// …and a leg that counts DELIVERIES waits for them by their count, never a clock (B-2e0b: the .385 master run's INCIDENT leg read
// {fired 2, sent 1} after settle()'s 60 ms at load 4.7 — the second send landed later). The guard only ends a wait that never comes.
const delivered = async (w, n) => { for (let k = 0; k < 400 && w.fired.length < n; k++) await tick(20); return w.fired.length; };
// r152 (主开发 2026-11-20 13:21Z: A WAIT IS FOR WHAT HAPPENED — the hosted run 44737828216 read fired=1 of 2 after settle()'s fixed
// 60 ms at load 3.3; the retry was green): the leg waits until EVERY continue the wake DECIDED (r.fired: the conversations it fired)
// has been delivered — each by its id, with its own bound (400 looks of 20 ms, a COUNT, never a clock compare) — PRINTS the time each
// took (green or red), and hands back what never landed; the caller then judges the count EXACTLY (a second round would add more —
// the floor's law). A wake that decided nothing has nothing to wait for: it answers at once. `from` = the count of deliveries
// BEFORE this wake (taken before its call): a conversation continued by an earlier wake is never counted again as this one's.
const landed = async (w, decided, label, from = 0) => {
  const want = [...new Set((decided || []).map(String))];
  const wakeT0 = Date.now(), tookMs = {};
  for (let k = 0; k < 400; k++) {
    for (const f of w.fired.slice(from)) if (want.includes(String(f.id)) && tookMs[f.id] === undefined) tookMs[f.id] = Date.now() - wakeT0;
    if (want.every((id) => tookMs[id] !== undefined)) break;
    await tick(20);
  }
  const missing = want.filter((id) => tookMs[id] === undefined);
  console.log(`  · ${label}: ${want.length} continue(s) decided${want.length ? ' — ' + want.map((id) => `${id} ${tookMs[id] === undefined ? 'NOT delivered' : 'delivered after ' + tookMs[id] + ' ms'}`).join(', ') : ''}${missing.length ? ` — ${missing.length} MISSING at the bound (400 looks of 20 ms)` : ''}`);
  return { missing, tookMs };
};
// THE TIMING UNIT (主开发 r12974 / r12990): THE SETTLE EVENT of this line — the engine's one queue drained (its own mark, _offerIdle:
// no entry, no walk, no offer in flight), no conversation's continue in flight (auto-resume's _arFiring: held from its gate to its
// delivery) and every continue whose record was out SETTLED (auto-resume's whenSettled, r11645: delivered, or its wait put back). A negative control («nothing continued», «exactly N, never a duplicate») is judged THERE, never after a fixed handful of
// ms (a stall past one judged before the delivery it was there to catch: a green that read nothing). One turn of the loop first, so
// what the call queued at once is in the queue; the guard (400 looks of 20 ms) only ends a wait that never comes
// 主开发 r13032 (3): a seam that never quieted is NEVER judged as if it had — its guard's end is a red BY NAME where it is called (`label`),
// so a negative control can never read green on a scene still in flight
const quiet = async (eng, convs, ar, label) => {
  const still = () => !(eng._offerIdle() && convs.every((c) => !c._arFiring));
  await new Promise((r) => setImmediate(r));
  for (let round = 0; round < 3; round++) {   // a settled record can hand a continue to the queue again: the three marks read together once more
    for (let k = 0; k < 400 && still(); k++) await tick(20);
    await ar.whenSettled();
    if (!still()) return true;
  }
  ok(`THE SEAM NEVER QUIETED (${label}): its guard ended with the scene still in flight — what follows is judged on nothing`, false, JSON.stringify({ offerIdle: eng._offerIdle(), inFlight: convs.filter((c) => c._arFiring).map((c) => c._webuiId) }));
  return false;
};

/** THE INCIDENT'S WORLD. Two exhausted members, a pool that holds both, two
 *  conversations parked and ARMED for a reset eight hours out — and a THIRD
 *  member the owner is in the middle of adding, which starts with no
 *  credentials and no reading at all.
 *
 *  `auto` / `withFireNow` are the §1c controls: both are real production
 *  states, not stubs of the code under test. `auto:false` (a MANUAL pool),
 *  `hot:false` (a COLD pool) and `host` (a REMOTE conversation) are §8's — the
 *  three real shapes in which the pool structurally CANNOT move a conversation
 *  onto the member that just became usable. */
function mkWorld({ auto = true, hot = true, host = null, withFireNow = true, newLoggedIn = true, parkOn = null, engineModule = engMod } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-wake-'));
  cleanup.push(root);
  const dataDir = path.join(root, 'data');
  const am = new AccountManager({ dataDir });
  if (!am.poolSupported()) return null;
  const login = (id, { expiresAt = Date.now() + 36e5, refreshToken = 'r' } = {}) =>
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'),
      JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken, expiresAt, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });

  const FISH = am.createSubscription({ name: 'Fish Max' }).id; login(FISH);
  const PANDY = am.createSubscription({ name: 'userP' }).id; login(PANDY);
  // The owner's new subscription. AT 02:18:33 IT WAS LOGGED IN AND UNREAD —
  // that is the incident's state, and it is the only state in which the pool
  // would move anybody onto it (`poolMembers` filters on the roster's
  // loggedIn). `newLoggedIn:false` is the EARLIER state, where the record
  // exists and the device-auth flow has not finished: §4 measures that the
  // auto-cli loop already skipped it there.
  const NEW = am.createSubscription({ name: 'UCI Max' }).id;
  if (newLoggedIn) login(NEW);
  const P = am.createPool({ name: '全部' }).id;
  am.setPoolTarget(P, FISH);
  am.updatePool(P, { hot });
  // 2026-09-28: the whole-pool manual switch is retired — updatePool IGNORES auto:false (a pool is automatic or by
  // its manual priority). A pool RECORD that predates the manual-priority migration can still carry auto:false, and
  // the engine still returns at the top of maybePoolAutoSwitchForPool for it — that is the "nothing can move the
  // link" shape §8 measures, so the record is written the way such a store holds it
  if (auto === false) { am.get(P).auto = false; am._save(); }

  const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  const nowS = Math.floor(Date.now() / 1000);
  const R5 = nowS + 8 * 3600;                 // the FAR reset the journal shows (10:20Z)
  const R7 = nowS + 3 * 86400;
  const cacheFile = (id) => path.join(cacheDir, id + '.json');
  const writeCache = (id, c) => fs.writeFileSync(cacheFile(id), JSON.stringify(c));
  const readCache = (id) => { try { return JSON.parse(fs.readFileSync(cacheFile(id), 'utf8')); } catch { return null; } };
  const spent = () => ({ fetchedAt: Date.now() - 60000, source: 'cli-usage', fiveHour: { utilization: 1, status: 'limited', resetsAt: R5 }, sevenDay: { utilization: 0.38, resetsAt: R7 } });
  writeCache(FISH, spent());
  writeCache(PANDY, spent());
  // NEW has NO cache file at all — "no usage data", exactly the arm reason

  const sessions = new Map();
  const notices = [], notes = [], fired = [], wsSent = [], heldGates = new Map(), arLines = [];   // arLines: auto-resume's own journal, printed where a leg finds no continue (row B-e6fc: the one time (e) was red, nothing said why)
  const ar = createAR({
    dataDir, activeSessions: sessions, serverSetting: () => true, log: (l) => { arLines.push(String(l)); },
    notify: (id, s2, text) => notes.push({ id, text }),
    sendToSession: (id, s2, text, carried) => { fired.push({ id, text, note: carried && carried.note || null }); return true; },   // 2.369.97: the cause rides the prompt (one card per continue)
    // B-2e0b's placement: a held id's PRE-FIRE GATE answers only once released — the real window between the edge's decision and the send
    beforeFire: (id, s2) => { const go = () => { try { return eng.beforeAutoResumeFire(id, s2); } catch { return true; } }; const h = heldGates.get(id); return h ? h.then(go) : go(); },
    fireIdentity: (id, s2) => { try { return eng.fireIdentityFor(s2); } catch { return null; } },
  });
  // §1c HALF ② OFF, as a real degrade: an auto-resume that publishes no
  // fireNow is what the engine sees from an older module — the edge must then
  // re-decide the pool and continue nobody.
  const arSeenByEngine = withFireNow ? ar : new Proxy(ar, { get: (t, p) => (p === 'fireNow' ? undefined : t[p]) });

  // THE READ RUNG, at the real seam. probeQuotaForKey dispatches on the
  // identity's harness and calls getQuotaProbe() for claude — i.e. exactly
  // where usage-routes' refreshViaCliPanel is wired in production. Here it
  // writes the cache the real panel would write, so no CLI is spawned and the
  // dispatcher, the key it resolves and the write are all real.
  const probes = [];
  let probeAnswer = null; // set by the test: what the panel "sees"
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  // `engineModule` is §8's negative-control seam: a PATCHED COPY of the real
  // engine, wired through this same harness so the two arms differ in exactly
  // the one named replacement.
  const eng = engineModule.create({
    app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
    wss: { clients: new Set([{ readyState: 1, send: (p2) => wsSent.push(p2) }]) }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => notices.push(t),
    serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null,
    recordUsageAttribution() { }, adapterRegistry: { get() { return null; } },
    // B-7e49 (主开发 r8156, lane bl-ci): THE OFFER's PACE, short in a suite — the engine's own seam (offerTiming, usage-pool-engine.js), as
    // test-account-reset-door hands it. The real 2500 ms waited out between two continues cost this suite about 19 s (seven legs since
    // B-9a24 U2b-1). No leg here judges the pace: they count deliveries. The pace's law is judged by test-account-reset-door-controls'
    // «wake-paced» (each gap at least the pace, each gate its own turn) and the real 2500 ms by test-account-reset-door's «offer-wiring»
    // (its shapePace pin). The gate's bound and the walk's floor stay the product's.
    offerTiming: { paceMs: 5, pollMs: 2 },
    getAutoResume: () => arSeenByEngine,     getQuotaProbe: () => async (key) => {
      probes.push(key);
      if (!probeAnswer) return false;
      writeCache(key, probeAnswer(key));
      return true;
    },
  });

  const mkSession = (sid, cid) => {
    const s = { backend: 'claude', mode: 'chat', host, _webuiId: sid, claudeSessionId: cid, _accountId: P, _autoResume: true, _servedModel: 'claude-fable-5', _servedModelAt: Date.now(), pty: { write() { } }, name: sid };
    sessions.set(sid, s);
    am.ensureSessionPoolLink(P, sid, parkOn || FISH);
    return s;
  };
  const A = mkSession('sess-5-1788764794647', 'cid-5');
  const B = mkSession('sess-6-1788764795107', 'cid-6');

  const w = {
    root, dataDir, am, eng, ar, sessions, A, B, P, FISH, PANDY, NEW, R5, R7,
    notices, notes, fired, wsSent, arLines, cacheDir, readCache, writeCache, spent, probes, login,
    coldRestarts: () => wsSent.filter((p2) => /"type":"pool-auto-switched"/.test(String(p2))).length,
    setProbeAnswer: (f) => { probeAnswer = f; },
    // B-2e0b's placement: this conversation's pre-fire gate answers only once released — the async gate resolving late, placed
    holdGate: (id) => { let open; heldGates.set(id, new Promise((r) => { open = r; })); return () => { heldGates.delete(id); open(); }; },
    linkOf: (sid) => am.poolCurrentFor(P, sid),
    healthy: () => ({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 0.04, resetsAt: R5 }, sevenDay: { utilization: 0.10, resetsAt: R7 } }),
    // the REAL rejection producer, exactly as test-auto-resume-loop drives it
    reject: (s) => {
      eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: R5 } });
      eng.noteTurnEnd(s);
    },
    // wind the wall-clock gates back rather than sleeping through them
    unthrottle: () => {
      eng._poolAutoLast.clear(); eng._poolSwitchAt.clear();
      eng._memberWakeAt.clear(); eng._loginReadAt.clear();
    },
    ticks: async (n) => { for (let i = 0; i < n; i++) { ar.tick(Date.now()); await tick(5); } },
  };
  return w;
}

const probeWorld = mkWorld();
if (!probeWorld) {
  console.log('  · SKIP (pooled accounts are unsupported on ' + process.platform + ')');
  console.log('\nALL PASS (0)');
  process.exit(0);
}

// ── §1 THE INCIDENT ────────────────────────────────────────────────────────
console.log('\n§1 the incident: a member becomes usable while two conversations wait');
{
  /** Reproduce the state at 02:18:37: every member spent, the newcomer with NO
   *  reading, the pool having parked both conversations on it (through the
   *  REAL per-session pass), both ARMED for the reset eight hours out. */
  async function park(w) {
    // the pool's own per-session pass moves them onto the unknown newcomer —
    // UNKNOWN_REMAINING_PCT (50) beats a spent member's 0
    w.eng.maybePoolAutoSwitchForPool(w.P);
    await tick(5);
    for (const s of [w.A, w.B]) w.ar.armIfEnabled(s._webuiId, s, w.R5 * 1000, `re-armed at fire: UCI Max: no usage data | Fish Max: 5h 0% < 10%`);
    w.unthrottle();
  }

  // (a) THE SHAPE ITSELF — the conversations are parked on the newcomer, so
  //     nothing can switch and a switch-driven nudge is unreachable
  {
    const w = mkWorld();
    await park(w);
    ok('the pool parked both conversations on the member that has NO reading (UNKNOWN beats a spent 0%)',
      w.linkOf(w.A._webuiId) === w.NEW && w.linkOf(w.B._webuiId) === w.NEW,
      `${w.linkOf(w.A._webuiId)} / ${w.linkOf(w.B._webuiId)}`);
    ok('…and both are ARMED for the far reset (the journal: "armed for …T10:20:00.000Z")',
      w.ar._armed.get(w.A._webuiId)?.resetsAt === w.R5 * 1000 && w.ar._armed.get(w.B._webuiId)?.resetsAt === w.R5 * 1000);
    ok('…the newcomer has no cache file at all — "no usage data", not 0%', w.readCache(w.NEW) === null);
    // the per-session pass runs again and CANNOT help: they are already there
    const before = w.fired.length;
    w.eng.maybePoolAutoSwitchForPool(w.P);
    await quiet(w.eng, [w.A, w.B], w.ar, 'the incident\'s own shape, the pool run again');   // the timing unit: judged at the delivery seam, never after 10 ms
    ok('NEGATIVE CONTROL (the incident\'s own shape): re-running the pool changes nothing and continues nobody — they are already on it, so the switch-driven nudge is structurally unreachable',
      w.fired.length === before && w.linkOf(w.A._webuiId) === w.NEW, `fired=${w.fired.length - before}`);
  }

  // (b) MASTER REPRODUCED: the credentials land, ticks pass, nothing happens.
  //     Then ONE call to the edge continues both.
  {
    const w = mkWorld();
    await park(w);
    w.login(w.NEW);                       // 02:24:42 — the device-auth login finishes
    w.setProbeAnswer(() => w.healthy());
    await w.ticks(3); await quiet(w.eng, [w.A, w.B], w.ar, 'master, three ticks');   // the timing unit: judged at the delivery seam
    ok('NEGATIVE CONTROL (master): credentials land and three auto-resume ticks pass — the conversations are STILL waiting for the reset eight hours away',
      w.fired.length === 0 && w.ar._armed.get(w.A._webuiId)?.resetsAt === w.R5 * 1000, `fired=${w.fired.length}`);
    ok('…and nothing has read the new member either (the auto-cli loop is in its backoff)', w.probes.length === 0 && w.readCache(w.NEW) === null);

    const r = await w.eng.onMemberLoginSuccess(w.NEW, 'login success');
    await delivered(w, (r.wake && r.wake.fired.length) || 0); await quiet(w.eng, [w.A, w.B], w.ar, 'the login edge, both continued');   // the timing unit: «exactly once each» judged at the delivery seam
    // Every read on this path goes through the ONE caps-routed dispatcher and
    // names this member. The FIRST is the login edge's own; the later ones are
    // the pre-fire gate re-verdicting the target before it spends, which is
    // that gate's whole job (§3 pins that the EDGE reads once per login edge).
    ok('the login edge reads the member through the EXISTING caps-routed rung (the claude cli-usage rung)',
      r.ok === true && w.probes[0] === w.NEW && verdictOf(w.probes.every((p) => p === w.NEW)), JSON.stringify({ ok: r.ok, probes: w.probes }));
    ok('…the reading is now on disk', (w.readCache(w.NEW) || {}).fiveHour?.utilization === 0.04);
    ok('…the wake ACTED and named the pool it re-decided', r.wake.acted === true && verdictOf(r.wake.pools.includes(w.P)), JSON.stringify(r.wake));
    ok('…and BOTH waiting conversations were continued, exactly once each',
      r.wake.fired.length === 2 && w.fired.length === 2 && new Set(w.fired.map((f) => f.id)).size === 2, JSON.stringify(w.fired.map((f) => f.id)));
    ok('…with the CLI\'s own continue prompt (a real send, not a notice)', verdictOf(w.fired.every((f) => IS_CONTINUE(f.text))));
    ok('…and they are no longer armed', !w.ar._armed.get(w.A._webuiId) || w.ar._armed.get(w.A._webuiId).fired === true);
    const card = [...w.fired.map((f) => f.note).filter(Boolean), ...w.notes.map((n) => n.text)].join(' | ');   // 2.369.97: a delivered continue carries its cause on the prompt; a separate notice survives only where no prompt reached the conversation
    ok('the card names WHAT UNBLOCKED IT — the account became usable — not a pool switch that never happened',
      gateOf(/UCI Max 已恢复可用/.test(card)) && !/账号池已切换到/.test(card), card.slice(0, 200));
  }

  // (c) EACH HALF IS LOAD-BEARING, FOR A DIFFERENT SHAPE
  {
    // HALF ② is the incident's own shape: the conversations are ALREADY on the
    // newcomer, so half ① re-decides and moves NOBODY. Switch half ② off (an
    // auto-resume that publishes no fireNow — a real degrade, that is what an
    // older module looks like from the engine) and the incident replays.
    const w = mkWorld({ withFireNow: false });
    await park(w);
    const linksBefore = [w.linkOf(w.A._webuiId), w.linkOf(w.B._webuiId)];
    w.setProbeAnswer(() => w.healthy());
    const r = await w.eng.onMemberLoginSuccess(w.NEW, 'login success');
    await quiet(w.eng, [w.A, w.B], w.ar, 'half two off');   // the timing unit: «nobody continued» judged at the delivery seam, never after settle()'s 60 ms
    ok('HALF ② OFF: the pool half still runs and the reading still lands…',
      r.wake.acted === true && gateOf(r.wake.pools.includes(w.P)) && (w.readCache(w.NEW) || {}).fiveHour?.utilization === 0.04);
    ok('…the pool re-decide moves NOBODY (they were already parked on the newcomer — the incident\'s own shape)',
      w.linkOf(w.A._webuiId) === linksBefore[0] && w.linkOf(w.B._webuiId) === linksBefore[1] && linksBefore[0] === w.NEW);
    ok('…so nobody is continued, and the wake SAYS why rather than claiming success',
      w.fired.length === 0 && r.wake.fired.length === 0 && r.wake.reason === 'no-auto-resume', JSON.stringify(r.wake));

    // HALF ① is load-bearing for the shape where NOBODY IS ARMED: two live
    // conversations sit on a spent member and have not hit the wall yet, so
    // nothing fires — and the pre-fire gate, which re-decides the pool itself,
    // never runs. Only half ① can move them.
    //
    // (This leg is mutation-driven. Its first spelling armed the conversations,
    // and then half ② did half ①'s work as a side effect of the spending gate
    // — removing half ① changed nothing and the assertion was decorative.)
    const w2 = mkWorld();
    ok('control setup: both conversations are LIVE on a SPENT member and nobody is armed',
      w2.linkOf(w2.A._webuiId) === w2.FISH && w2.ar.armedIds().length === 0);
    // …and the pool SWITCHED seconds ago, so its 10s gate after a switch is
    // SHUT (`_poolAutoLast`; B-37f9: the kicks' own gate is `_poolEvalAt`). A
    // member's first reading is not a kick; without `force` the wake would be
    // swallowed by it.
    w2.eng._poolAutoLast.set(w2.P, Date.now());
    w2.writeCache(w2.NEW, w2.healthy());
    const r2 = w2.eng.onMemberReadingFresh(w2.NEW, 'manual refresh');
    for (let k = 0; k < 400 && !(w2.linkOf(w2.A._webuiId) === w2.NEW && w2.linkOf(w2.B._webuiId) === w2.NEW); k++) await tick(20);   // r152: the re-decide's moves, waited for themselves (400 looks of 20 ms)
    ok('HALF ①: the pool re-decide moves both conversations off the spent member onto the newcomer — through a shut event-kick gate, and with no fire to do it for us',
      w2.linkOf(w2.A._webuiId) === w2.NEW && w2.linkOf(w2.B._webuiId) === w2.NEW, JSON.stringify(r2));
    ok('…and nothing was spent doing it: nobody was armed, so no continue was delivered',
      w2.fired.length === 0, `fired=${w2.fired.length}`);
  }

  // (d) THE HUMAN ⟳ TAKES THE SAME EDGE (defect B), with no login involved
  {
    const w = mkWorld();
    await park(w);
    w.login(w.NEW);
    w.writeCache(w.NEW, w.healthy());   // what /api/usage/refresh's rung just wrote
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    const L = await landed(w, r.fired, 'a manual refresh, two waiting');
    ok('a manual refresh that reveals a usable member re-drives the pool and continues both waiting conversations',
      r.acted === true && r.fired.length === 2 && !L.missing.length && w.fired.length === 2, JSON.stringify({ r, fired: w.fired.length, missing: L.missing }));
    // …and the edge itself reads NOTHING. Measured where the pre-fire gate
    // cannot run at all (nobody armed), because the gate's own probe is
    // synchronous inside attemptFire and would otherwise be counted as ours.
    const w2 = mkWorld();
    w2.writeCache(w2.NEW, w2.healthy());
    const r2 = w2.eng.onMemberReadingFresh(w2.NEW, 'manual refresh (cli-panel)');
    await settle();
    ok('…and the edge itself spawns NOTHING: the reading was already there, it only looks again',
      r2.acted === true && w2.probes.length === 0, JSON.stringify({ r2, probes: w2.probes }));
  }
}

// ── §2 THE EDGE REFUSES ────────────────────────────────────────────────────
console.log('\n§2 "no reading" is a refusal to act, never a verdict of 0%');
{
  const base = async () => {
    const w = mkWorld();
    w.eng.maybePoolAutoSwitchForPool(w.P); await tick(5);
    for (const s of [w.A, w.B]) w.ar.armIfEnabled(s._webuiId, s, w.R5 * 1000, 'usage limit');
    w.unthrottle();
    return w;
  };
  {
    const w = await base();
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh');
    ok('NO reading ⇒ refuse, named', r.acted === false && r.reason === 'no-reading' && w.fired.length === 0, JSON.stringify(r));
  }
  {
    const w = await base();
    w.writeCache(w.NEW, { ...w.healthy(), fetchedAt: Date.now() - 30 * 60e3 });
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh');
    ok('a STALE reading (30 min old) ⇒ refuse: a wake acts on a reading taken now, never on an old file',
      r.acted === false && r.reason === 'stale-reading' && w.fired.length === 0, JSON.stringify(r));
  }
  {
    // lane cli-self-measure (acceptance r1 law G3): a member HELD while the hub checked a new Claude Code comes back when the check
    // PASSES — its ELIGIBILITY changed, not its reading (the last one may be hours old). The edge is fired PLACEABLE: the freshness
    // gate is skipped, the same re-decision runs, and half ② still reads that reading before it continues anybody
    const w = await base();
    w.writeCache(w.NEW, { ...w.healthy(), fetchedAt: Date.now() - 5 * 3600e3 });
    const r = w.eng.onMemberReadingFresh(w.NEW, 'cli-measured', { placeable: true });
    ok('PLACEABLE (the hub\'s own check of a new Claude Code passed): a reading 5 h old still re-decides, and the 2 parked conversations continue',
      r.acted === true && r.fired.length === 2, JSON.stringify(r));
    const w2 = await base();
    w2.writeCache(w2.NEW, { ...w2.healthy(), fetchedAt: Date.now() - 5 * 3600e3 });
    const r2 = w2.eng.onMemberReadingFresh(w2.NEW, 'cli-measured');
    ok('RED CONTROL: the same edge WITHOUT placeable refuses on that 5 h reading (stale-reading) — the promise r1 made and did not keep',
      r2.acted === false && r2.reason === 'stale-reading' && w2.fired.length === 0, JSON.stringify(r2));
    const w3 = await base();
    w3.writeCache(w3.NEW, { ...w3.spent(), fetchedAt: Date.now() - 5 * 3600e3 });
    const r3 = w3.eng.onMemberReadingFresh(w3.NEW, 'cli-measured', { placeable: true });
    ok('…and PLACEABLE never continues a conversation onto a member whose last reading is SPENT (half ② reads it)',
      r3.fired.length === 0 && w3.fired.length === 0, JSON.stringify(r3));
  }
  {
    const w = await base();
    w.writeCache(w.NEW, { ...w.spent(), fetchedAt: Date.now() }); // fresh, and still spent
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh');
    ok('NEGATIVE CONTROL: a fresh reading of a member that is still SPENT re-decides the pool but continues nobody',
      r.acted === true && r.reason === 'member-not-usable' && r.fired.length === 0 && w.fired.length === 0, JSON.stringify(r));
  }
  // FOREIGN NUMBERS: compose with the landed window-fingerprint work
  // (inc-mts8a8mr-ulmm) — a reading whose weekly window belongs to ANOTHER
  // member was produced on that member's credentials, not this one's.
  {
    const w = await base();
    const foreignWeekly = w.R7 + 3 * 86400;  // a different weekly PHASE
    const sidecar = (id, weekly) => laySide(path.join(w.cacheDir, readingLag.windowSidecarName(id)), JSON.stringify({ sevenDay: weekly, fiveHour: w.R5, scoped: {}, at: Date.now(), source: 'on-demand' }));
    sidecar(w.NEW, w.R7);                    // the newcomer's OWN established window
    sidecar(w.PANDY, foreignWeekly);         // and somebody else's
    w.writeCache(w.NEW, { ...w.healthy(), sevenDay: { utilization: 0.1, resetsAt: foreignWeekly } });
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh');
    ok('a FOREIGN reading (its weekly window is another member\'s) ⇒ refuse, and say whose',
      r.acted === false && r.reason === 'foreign-reading' && verdictOf(/userP/.test(String(r.detail))), JSON.stringify(r));
    ok('…and the edge composes with the ONE predicate rather than copying it (src/reading-lag.js decideReadingTarget, rule ②)',
      verdictOf(/decideReadingTarget/.test(read('src/server/usage-pool-engine.js').split('function readingForeignForWake')[1].slice(0, 600))));
    ok('…READ-ONLY: refusing to wake never archives or moves the reading (guardReadingTarget is the write path, this is not)',
      JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.NEW + '.json'), 'utf8')).sevenDay.resetsAt === foreignWeekly);
    // …and the incident's own case still acts: a brand-new member has no
    // established window of its own, so there is nothing to contradict.
    const w2 = await base();
    laySide(path.join(w2.cacheDir, readingLag.windowSidecarName(w2.PANDY)), JSON.stringify({ sevenDay: w2.R7, fiveHour: w2.R5, scoped: {}, at: Date.now() }));
    w2.writeCache(w2.NEW, w2.healthy());
    const r2 = w2.eng.onMemberReadingFresh(w2.NEW, 'manual refresh');
    ok('…but a member with NO established window of its own has nothing to contradict — that is the incident\'s own case and it must still act',
      r2.acted === true && r2.fired.length === 2, JSON.stringify(r2));
  }
}

// ── §3 THE FLOORS ──────────────────────────────────────────────────────────
console.log('\n§3 idempotent, rate-floored, and never an unbounded side effect on a polled route');
{
  {
    const w = mkWorld();
    w.eng.maybePoolAutoSwitchForPool(w.P); await tick(5);
    for (const s of [w.A, w.B]) w.ar.armIfEnabled(s._webuiId, s, w.R5 * 1000, 'usage limit');
    w.unthrottle();
    w.writeCache(w.NEW, w.healthy());
    const now = Date.now();
    const r1 = w.eng.onMemberReadingFresh(w.NEW, 'refresh 1', { at: now });
    const r2 = w.eng.onMemberReadingFresh(w.NEW, 'refresh 2', { at: now + 100 });
    const L = await landed(w, r1.fired, 'two refreshes 100 ms apart');
    ok('two refreshes 100 ms apart are ONE wake (the second decides nothing)', r1.acted === true && r2.acted === false && r2.reason === 'wake-floor' && !(r2.fired || []).length, JSON.stringify({ r1: r1.fired, r2 }));
    ok('…and only one round of continues was delivered: the TWO the wake decided, each landed, never a third',
      r1.fired.length === 2 && !L.missing.length && w.fired.length === 2, `decided=${JSON.stringify(r1.fired)} delivered=${JSON.stringify(w.fired.map((f) => f.id))} missing=${JSON.stringify(L.missing)}`);
    ok('…the floor is stamped only when the wake ACTED (a declined wake must not eat the real one)',
      verdictOf(/THE FLOOR IS STAMPED ONLY WHEN WE ACT/.test(read('src/server/usage-pool-engine.js'))));
  }
  {
    const w = mkWorld();
    w.login(w.NEW); w.setProbeAnswer(() => w.healthy());
    await w.eng.onMemberLoginSuccess(w.NEW, 'login success');
    const n1 = w.probes.length;
    await w.eng.onMemberLoginSuccess(w.NEW, 'login success');
    ok('the login edge reads ONCE per login edge — a second call inside the floor spawns nothing',
      n1 === 1 && w.probes.length === 1, `probes=${w.probes.length}`);
  }
  {
    // ONE ATTEMPT CLOCK: the auto-cli loop must see the login edge's read as
    // one of its own attempts, or it spawns a second panel seconds later.
    const w = mkWorld();
    w.login(w.NEW); w.setProbeAnswer(() => w.healthy());
    const t0 = Date.now();
    await w.eng.onMemberLoginSuccess(w.NEW, 'login success');
    ok('…and the loop can see it: lastMemberReadAt names the instant of that read', w.eng.lastMemberReadAt(w.NEW) >= t0);
    ok('…which the auto-cli loop (src/server/auto-cli-loop.js since quota r2) folds into its own lastAttemptAt (quota r3: over every id of the identity)', gateOf(/lastAttemptAt: Math\.max\(\.\.\.mem\.map\(\(x\) => Math\.max\(attempts\.get\(x\) \|\| 0, d\.lastMemberReadAt\(x\) \|\| 0\)\)\)/.test(read('src/server/auto-cli-loop.js'))) && verdictOf(/createAutoCliLoop\(\{[^\n]*lastMemberReadAt,/.test(read('server.js'))));
  }
}

// ── §4 NOT READY IS NOT FAILED ─────────────────────────────────────────────
console.log('\n§4 not ready is not failed (the auto-cli readiness gate)');
{
  const w = mkWorld({ newLoggedIn: false });
  const claudeHarness = require(path.join(REPO, 'src/harnesses/claude.js'));
  ok('a member with NO credentials is not ready', w.eng.autoCliReady(w.NEW) === false);
  ok('…and the roster already agreed about THAT half (parseAuth: no file ⇒ loggedIn false) — measured, so the guard does not claim credit for it',
    claudeHarness.creds.parseAuth(w.am.subDir(w.NEW)).loggedIn === false);
  // the reachable hole: access AND refresh both expired. parseAuth says
  // loggedIn:true (an accessToken STRING exists), so the pre-fix loop spawned a
  // panel that could not possibly answer and doubled its backoff forever.
  fs.writeFileSync(path.join(w.am.subDir(w.NEW), '.credentials.json'), JSON.stringify({
    claudeAiOauth: { accessToken: 'stale', refreshToken: '', expiresAt: Date.now() - 86400e3, refreshTokenExpiresAt: Date.now() - 3600e3, subscriptionType: 'max' },
  }), { mode: 0o600 });
  ok('THE SATISFIABLE GAP: a doubly-expired credential file still reads loggedIn:true to parseAuth…',
    claudeHarness.creds.parseAuth(w.am.subDir(w.NEW)).loggedIn === true);
  ok('…and autoCliReady says NO, through the same credential-FILE reader the pool\'s slot validation uses',
    w.eng.autoCliReady(w.NEW) === false);
  w.login(w.NEW);
  ok('a live login is ready', w.eng.autoCliReady(w.NEW) === true);
  ok('an id that is not a claude subscription never blocks (null = no claim)', w.eng.autoCliReady('__global__') === true && w.eng.autoCliReady(w.P) === true);
  ok('the loop asks it before it spends a spawn (wiring pin)', gateOf(/\|\| !d\.autoCliReady\(a\.id\)\) continue;/.test(read('src/server/auto-cli-loop.js'))) && verdictOf(/createAutoCliLoop\(\{[^\n]*autoCliReady,/.test(read('server.js'))));
  ok('…and the FILE reader is the right one because the rung strips the long-lived token from the child env',
    verdictOf(/delete env\.CLAUDE_CODE_OAUTH_TOKEN;/.test(read('src/usage-routes.js'))));
}

// ── §5 THE LOOP BREAKER IS UNTOUCHED ───────────────────────────────────────
console.log('\n§5 the wake never spends by itself');
{
  const w = mkWorld();
  w.eng.maybePoolAutoSwitchForPool(w.P); await tick(5);
  w.unthrottle();
  w.writeCache(w.NEW, w.healthy());
  // the newcomer rejects this conversation: the 2026-09-07 quarantine
  w.ar.armIfEnabled(w.A._webuiId, w.A, w.R5 * 1000, 'usage limit');
  const r1 = w.eng.onMemberReadingFresh(w.NEW, 'refresh 1');
  const L1 = await landed(w, r1.fired, 'the first wake');
  ok('the first wake continues the conversation', r1.fired.length === 1 && !L1.missing.length && w.fired.length === 1, JSON.stringify({ r1: r1.fired, missing: L1.missing }));
  w.reject(w.A);                                     // the CLI answers with a limit
  w.ar.armIfEnabled(w.A._webuiId, w.A, w.R5 * 1000, 'usage limit');
  w.eng._memberWakeAt.clear();
  w.writeCache(w.NEW, w.healthy());                  // a reading keeps arriving
  const before2 = w.fired.length;
  const r2 = w.eng.onMemberReadingFresh(w.NEW, 'refresh 2');
  await landed(w, r2.fired, 'the wake after the rejection', before2);
  ok('SAME-IDENTITY QUARANTINE HOLDS: a member that just rejected this conversation is not fired at again, however many fresh readings arrive',
    r2.fired.length === 0 && w.fired.length === 1, JSON.stringify({ r2: r2.fired, fired: w.fired.length }));
  const chk = w.ar.canFire(w.A._webuiId, w.NEW, 'now', Date.now());
  ok('…and the breaker names the reason', chk.ok === false && chk.reason === 'same-identity', JSON.stringify(chk));

  // the hourly cap: a DIFFERENT identity each time, so only the cap can stop it
  const w2 = mkWorld();
  w2.eng.maybePoolAutoSwitchForPool(w2.P); await tick(5);
  w2.unthrottle();
  w2.writeCache(w2.NEW, w2.healthy());
  for (let i = 0; i < FIRE_MAX_IMMEDIATE + 3; i++) {
    w2.ar.armIfEnabled(w2.A._webuiId, w2.A, w2.R5 * 1000, 'usage limit');
    w2.eng._memberWakeAt.clear();
    // WIND THE CLOCK, DO NOT CLEAR THE RECORD. `noteFireOutcome(id,true)` is a
    // DELETE — it resets the 3/hour counter this leg exists to measure (the
    // 2026-09-07 r4 lesson). Only the two TIME gates are wound back, so `n`
    // and `windowStart` — the cap itself — are untouched.
    const rec = w2.ar._fires.get(w2.A._webuiId);
    if (rec) { rec.last = null; rec.lastFireAt = 0; }
    const beforeI = w2.fired.length;
    const ri = w2.eng.onMemberReadingFresh(w2.NEW, 'refresh ' + i);
    await landed(w2, ri.fired, 'the hourly cap, refresh ' + i, beforeI);
  }
  ok(`HOURLY CAP HOLDS: repeated wakes cannot exceed the ${FIRE_MAX_IMMEDIATE}/hour immediate budget (delivered ${w2.fired.length})`,
    w2.fired.length > 0 && w2.fired.length <= FIRE_MAX_IMMEDIATE, `delivered=${w2.fired.length}`);
  // The pin is about the ROUTE, not the argument list: a release must go through
  // attemptFire (breaker + pre-fire gate) rather than around it. 2026-09-08 gave
  // fireNow a 7th argument — the reading edge's ORIGIN, which is how the
  // single-shot rule knows which WALL a fire was spent on — so the pin names the
  // call and lets its trailing arguments grow, while still failing if the route
  // changes (a second delivery path, or `attemptFire` dropped from fireNow).
  ok('…and every release went through attemptFire, not around it (wiring pin)',
    verdictOf(/return attemptFire\(id, session, a, 'now', why, cause[^;]*\);/.test(read('src/server/auto-resume.js'))));
}

// ── §6 THE PRODUCERS ───────────────────────────────────────────────────────
console.log('\n§6 every producer of a fresh reading takes the SAME edge');
{
  const usageSrc = read('src/usage-routes.js');
  for (const rung of ['manual refresh (session)', 'manual refresh (cli-panel)', 'manual refresh (token)']) {
    ok(`/api/usage/refresh takes the edge on the ${rung.replace(/manual refresh \(|\)/g, '')} rung`, verdictOf(usageSrc.includes(`wakePool(key, '${rung}')`)));
  }
  ok('…and the HOST branch takes none of them (a remote machine\'s pool is not ours to decide for)',
    verdictOf(/LOCAL ONLY, DELIBERATELY/.test(usageSrc)));
  ok('…the edge reaches the routes as an injected dep, not a require (tier: usage-routes stays ORCH wiring)',
    gateOf(/probeUsageForAccountKey, onMemberReadingFresh, CLAUDE_CMD, cliCmds = null \}\) \{/.test(usageSrc)) && verdictOf(/onMemberReadingFresh, CLAUDE_CMD, cliCmds \}\);/.test(read('server.js'))));

  const srv = read('src/server/auto-cli-loop.js');
  ok('the auto-cli loop — the THIRD producer, whose successful read at 02:31:43 changed nothing — takes the same edge, and only on success',
    gateOf(/ok = !!\(await d\.usage\.refreshViaCliPanel\(key\)\)[\s\S]{0,3000}?if \(ok\) \{ try \{ d\.onMemberReadingFresh\(key, 'auto-cli refresh'\); \}/.test(srv))   /* r18193 (5): + the third outcome (an old answer) between them; B-360d: + the sign-in-unknown give-back between them (no failure, the attempt given back); B-574d (主开发 r4732 (5)): + the after-write awaited before the wake, its landing said once (1887 → 2590 chars) */ && verdictOf(/createAutoCliLoop\(\{[^\n]*usage, onMemberReadingFresh,/.test(read('server.js'))));
  ok('…and the edge is NOT buried inside refreshViaCliPanel, where the pre-fire spend gate also calls it (a gate that fires conversations as a side effect of asking a question is not a gate)',
    !/onMemberReadingFresh/.test(read('src/usage-routes.js').split('async function refreshViaCliPanel')[1].split('\n}\n')[0]));

  // THE FIVE LOGIN EXITS, through the REAL route factory.
  const routes = require(path.join(REPO, 'src/server/account-usage-routes.js'));
  const routesSrc0 = read('src/server/account-usage-routes.js');
  /** A patched copy of the ROUTES module, loaded through loadCopy (scratch
   *  dir, requires bound to the real module's path). Every replacement is
   *  counted and the count is asserted by the caller: an unpatched "control"
   *  is not a control. */
  function mutantRoutes(edits) {
    let src = routesSrc0, hits = 0;
    for (const [from, to] of edits) {
      if (!src.includes(from)) return { err: 'needle missing: ' + from.slice(0, 70) };
      src = src.split(from).join(to); hits++;
    }
    return { mod: loadCopy('src/server/account-usage-routes.js', src), hits };
  }
  function mkRoutes(opts = {}) {
    const w = mkWorld(opts);
    const routesModule = opts.routesModule || routes;
    const handlers = new Map();
    const app = {
      get: (p, h) => handlers.set('GET ' + p, h), post: (p, h) => handlers.set('POST ' + p, h),
      put: (p, h) => handlers.set('PUT ' + p, h), delete: (p, h) => handlers.set('DELETE ' + p, h),
      patch: (p, h) => handlers.set('PATCH ' + p, h), use: () => { }, locals: {},
    };
    const swept = [];
    routesModule.create({
      app, rootDir: w.root, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node',
      CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: w.sessions,
      auth: { enabled: false }, engine: opts.engineOf ? opts.engineOf(w.eng) : w.eng, serverSetting: () => undefined, // engineOf: §6b hands the routes EXACTLY what server.js hands them
      // `liveIds` is EXIT 4b's control: a running session on either side makes
      // `mergeSubscription` refuse with code 'merge-account-live', which is the
      // reachable exit where the fold does NOT happen and the fresh record is
      // still the one holding the login.
      recordUsageAttribution() { }, liveAccountIdSet: () => new Set(opts.liveIds || []),
      buildClaudeSubscriptionLoginCommand: () => 'true',
      getAccounts: () => w.am, getHosts: () => null, getMounts: () => null,
      getTelemetry: () => ({ ingestRemote: () => 0, centralSummary: () => ({}) }),
      getUsageHistory: () => null,
      getLoginExpiryWatch: () => ({ sweep: () => { swept.push(1); return { resolved: [] }; } }),
    });
    const call = async (key, params, body = {}) => {
      const h = handlers.get(key);
      if (!h) throw new Error('no handler for ' + key);
      let out = null;
      const res = { json: (o) => { out = o; return res; }, status: () => res };
      await h({ params, body, headers: {} }, res);
      // the wake is fire-and-forget BY DESIGN (a login must never wait on a
      // quota read) — awaiting the parked promise is what makes the negative
      // controls below non-vacuous
      await app.locals._lastLoginWake;
      await tick(5);
      return out;
    };
    return { w, app, call, swept, handlers };
  }

  ok('the routes module registers all three finalize routes', verdictOf((() => {
    const { handlers } = mkRoutes();
    return ['POST /api/accounts/:id/relogin-finalize', 'POST /api/accounts/subscription/:id/finalize', 'POST /api/accounts/codex-subscription/:id/finalize'].every((k) => handlers.has(k));
  })()));

  // exit 1: relogin-finalize 'same' — the ordinary in-place re-login
  {
    const { w, call } = mkRoutes();
    w.login(w.NEW); w.setProbeAnswer(() => w.healthy());
    await call('POST /api/accounts/:id/relogin-finalize', { id: w.NEW });
    ok('EXIT 1 relogin-finalize (in-place re-login) reads the member exactly once', w.probes.length === 1 && w.probes[0] === w.NEW, JSON.stringify(w.probes));
    // …and it is polled ~100×: the fingerprint gate is what keeps it bounded
    for (let i = 0; i < 25; i++) {
      // Wind the ENGINE's own 5-minute read floor back before each poll, so the
      // only thing that can still hold the line is the ROUTE's fingerprint
      // gate. Two belts get two controls, or the second one is decorative
      // (mutation-driven: deleting the fingerprint gate used to change nothing).
      w.eng._loginReadAt.clear();
      await call('POST /api/accounts/:id/relogin-finalize', { id: w.NEW });
    }
    ok('NEGATIVE CONTROL: 25 further polls of the same answer spawn NOTHING even with the engine floor wound back — the route gates on the answer\'s own credential fingerprint (a polled route may not carry an unbounded side effect)',
      w.probes.length === 1, `probes=${w.probes.length}`);
  }
  // exit 2: relogin-finalize 'pending' — nothing on disk yet, stay silent
  {
    const { w, call } = mkRoutes({ newLoggedIn: false });
    w.setProbeAnswer(() => w.healthy());   // (never reached)
    const r = await call('POST /api/accounts/:id/relogin-finalize', { id: w.NEW });
    ok('EXIT 2 NEGATIVE CONTROL: a finalize that captured nothing ("pending") reads nothing',
      r?.outcome === 'pending' && w.probes.length === 0, JSON.stringify({ r, probes: w.probes }));
  }
  // exit 3: Add-subscription finalize
  {
    const { w, call } = mkRoutes();
    w.login(w.NEW); w.setProbeAnswer(() => w.healthy());
    await call('POST /api/accounts/subscription/:id/finalize', { id: w.NEW });
    ok('EXIT 3 subscription finalize (the Add flow, the incident\'s own path) reads the member once', w.probes.length === 1 && w.probes[0] === w.NEW, JSON.stringify(w.probes));
    for (let i = 0; i < 25; i++) { w.eng._loginReadAt.clear(); await call('POST /api/accounts/subscription/:id/finalize', { id: w.NEW }); }
    ok('…and the Add flow is polled every 3 s for 5 minutes too: still one read (engine floor wound back, so this is the fingerprint gate alone)',
      w.probes.length === 1, `probes=${w.probes.length}`);
  }
  const oneSeat = (x) => { for (const id of [x.PANDY, x.NEW]) fs.writeFileSync(path.join(x.am.subDir(id), '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'owner@example.com', organizationUuid: 'org-of-the-owner' } })); };
  // exit 4: the auto-merge exit wakes the SURVIVOR, not the throwaway
  //
  // r3: this leg used to reach for an email SETTER this AccountManager does not
  // have and then SKIP, so the whole auto-merge exit went unmeasured — and what
  // it was not measuring is that the route woke `req.params.id` UNCONDITIONALLY
  // first, i.e. spawned a `claude -p /usage` panel for the record it was about
  // to DELETE. The route's dup lookup reads `x.email || (a name containing @)`,
  // so `rename` is all this needs; MEASURED before the fix: 2 panel spawns, one
  // of them for the throwaway, and `usage-cache/<deleted-id>.json` left behind
  // (nothing removes cache entries when an account goes away, and
  // establishedWindows() reads that directory with no roster filter).
  {
    // …and both folders name one organization, as a sign-in writes it: one address alone may be two accounts, and folds nothing (src/account-identity.js)
    const { w, call } = mkRoutes();
    // the survivor is an EXISTING record the pool holds, identified by the same
    // email; the throwaway is the fresh one the Add flow just logged into
    w.am.rename(w.PANDY, 'owner@example.com');
    fs.writeFileSync(path.join(w.am.subDir(w.NEW), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-new', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, email: 'owner@example.com', subscriptionType: 'max' } }), { mode: 0o600 }); oneSeat(w);
    w.setProbeAnswer(() => w.healthy());
    const r = await call('POST /api/accounts/subscription/:id/finalize', { id: w.NEW });
    ok('control setup: the Add flow really took the auto-merge exit (this leg is worthless if it did not)',
      r?.merged === true && !w.am.get(w.NEW), JSON.stringify({ merged: r?.merged, throwawayGone: !w.am.get(w.NEW) }));
    ok('EXIT 4 the auto-merge exit wakes the SURVIVOR — waking the throwaway would read a record about to stop existing and leave the one the pool holds unread',
      verdictOf(w.probes.includes(w.PANDY)), JSON.stringify(w.probes));
    ok('…and it wakes NOBODY ELSE: the throwaway is never probed, so no panel is spawned for a record that is about to be deleted',
      !w.probes.includes(w.NEW) && w.probes.length === 1, JSON.stringify(w.probes));
    ok('…and no usage-cache entry is left keyed to the deleted record (nothing ever removes those, and establishedWindows() reads them all)',
      w.readCache(w.NEW) === null, JSON.stringify(w.readCache(w.NEW)));
    ok('…and the survivor is named at the call site, not inferred', verdictOf(/wakeOnLoginSuccess\(dup\.id, merged, 'subscription login merge', merged\?\.id \|\| dup\.id\)/.test(read('src/server/account-usage-routes.js'))));
    // NEGATIVE CONTROL: the PRE-FIX route — the wake ungated, above the merge
    const mutR = mutantRoutes([
      ["    if (fin?.loggedIn && !dupOf) wakeOnLoginSuccess(req.params.id, fin, 'subscription login');",
        "    if (fin?.loggedIn) wakeOnLoginSuccess(req.params.id, fin, 'subscription login'); // PRE-FIX: ungated"],
      ["        if (fin?.loggedIn) wakeOnLoginSuccess(req.params.id, fin, 'subscription login');\n        if (me.code === 'merge-account-leaving')",
        "        if (me.code === 'merge-account-leaving')"],   // PRE-FIX: no catch-side wake
    ]);
    ok('control setup: the PRE-FIX routes copy applied both replacements', mutR.hits === 2, JSON.stringify(mutR));
    const { w: w2, call: call2 } = mkRoutes({ routesModule: mutR.mod });
    w2.am.rename(w2.PANDY, 'owner@example.com');
    fs.writeFileSync(path.join(w2.am.subDir(w2.NEW), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-new', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, email: 'owner@example.com', subscriptionType: 'max' } }), { mode: 0o600 }); oneSeat(w2);
    w2.setProbeAnswer(() => w2.healthy());
    const r2 = await call2('POST /api/accounts/subscription/:id/finalize', { id: w2.NEW });
    ok('NEGATIVE CONTROL (pre-fix): the same exit spawns TWO panels — one of them for the record it then deletes — and leaves a usage-cache entry keyed to a phantom',
      r2?.merged === true && !w2.am.get(w2.NEW) && w2.probes.length === 2 && gateOf(w2.probes.includes(w2.NEW)) && w2.readCache(w2.NEW) !== null,
      JSON.stringify({ probes: w2.probes, phantomCache: !!w2.readCache(w2.NEW) }));
  }
  // exit 4b: the fold did NOT happen, so this record still holds the login
  //
  // Gating the pre-merge wake on `dup` would otherwise DROP the edge on every
  // exit where the merge is refused — and 'merge-account-live' is a documented,
  // user-reachable one (a session using either account is running). The wake
  // therefore moves into the catch, above BOTH the rethrow and the blocked
  // answer, so the login edge is still taken exactly once, on whichever record
  // ends up holding the login.
  {
    const live = [];                       // filled once the world names its ids
    const { w, call } = mkRoutes({ liveIds: live });
    live.push(w.PANDY);                    // a running session on the SURVIVOR
    w.am.rename(w.PANDY, 'owner@example.com');
    fs.writeFileSync(path.join(w.am.subDir(w.NEW), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-new', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, email: 'owner@example.com', subscriptionType: 'max' } }), { mode: 0o600 }); oneSeat(w);
    w.setProbeAnswer(() => w.healthy());
    const r = await call('POST /api/accounts/subscription/:id/finalize', { id: w.NEW });
    ok('control setup: a running session really blocked the auto-fold (both records survive)',
      r?.merged === false && !!r?.mergeBlocked && !!w.am.get(w.NEW) && !!w.am.get(w.PANDY),
      JSON.stringify({ merged: r?.merged, blocked: !!r?.mergeBlocked, newAlive: !!w.am.get(w.NEW) }));
    ok('EXIT 4b the blocked-merge exit still takes the edge, on the record that KEPT the login — a deferred wake must not become a dropped one',
      w.probes.length === 1 && w.probes[0] === w.NEW, JSON.stringify(w.probes));
  }
  // exit 5: codex device-auth
  {
    const src = read('src/server/account-usage-routes.js');
    ok('EXIT 5 codex device-auth finalize takes the edge', verdictOf(/if \(fin\?\.loggedIn\) wakeOnLoginSuccess\(req\.params\.id, fin, 'codex device-auth'\);/.test(src)));
    ok('…and \'moved\' wakes the record the login was RELOCATED INTO', verdictOf(/r\?\.movedTo\?\.id \|\| r\?\.account\?\.id \|\| req\.params\.id/.test(src)));
    ok('…the gate is the EXISTING transition predicate (loginFingerprint off the answer the route already holds), never a second credential reader',
      verdictOf(/const fp = loginFingerprint\(r\);/.test(src.split('const wakeOnLoginSuccess')[1].slice(0, 800))));
    ok('…on its OWN latch, so disabling one of the two side effects cannot silently disable the other',
      verdictOf(/const lastWakeFingerprint = new Map\(\)/.test(src)));
  }

  // ── §6b THE LOGIN RE-CHECK, WIRED (2026-09-29, owner "好" = A) ──────────
  // Every leg above builds the routes over the WHOLE engine, which is exactly
  // how `onMemberLoginSuccess` stayed dead in production from 2026-09-08 to
  // 2026-09-29: the routes asked for it, server.js never passed it, and no
  // suite could tell. These legs hand the routes EXACTLY the names server.js's
  // `engine: {…}` literal passes (read off server.js), so un-wiring it again
  // reddens a behaviour here, not only test-pool-auto's census. Owner words:
  // 账号登录成功后，池会立刻重新决策一次并读一次用量.
  console.log('\n§6b the login re-check: one usage read + one pool re-decision, handed to the routes by server.js');
  {
    const stripC = (t) => t.split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    const routesEngineNames = (srv) => {
      const i = srv.indexOf("require('./src/server/account-usage-routes.js').create({");
      const s0 = srv.indexOf('{', srv.indexOf('engine: {', i));
      let d = 0, body = '';
      for (let j = s0; j < srv.length; j++) { if (srv[j] === '{') d++; else if (srv[j] === '}') { d--; if (!d) { body = srv.slice(s0 + 1, j); break; } } }
      return stripC(body).split(',').map((x) => x.trim()).filter((x) => /^[A-Za-z_$][\w$]*$/.test(x));
    };
    const names = routesEngineNames(read('server.js'));
    const prodEngine = (eng) => Object.fromEntries(names.map((n) => [n, eng[n]]));
    const masterEngine = (eng) => Object.fromEntries(names.filter((n) => n !== 'onMemberLoginSuccess').map((n) => [n, eng[n]]));
    ok(`the routes get server.js's own engine literal (${names.length} names) — onMemberLoginSuccess among them, every name a real engine function`,
      gateOf(names.includes('onMemberLoginSuccess')) && names.length >= 10 && verdictOf(names.every((n) => typeof probeWorld.eng[n] === 'function')), JSON.stringify(names));
    /** run `fn` with console.log captured (the journal lines the engine writes) */
    const journal = async (fn) => {
      const lines = [], orig = console.log;
      console.log = (...a) => { lines.push(a.map(String).join(' ')); };
      try { await fn(); } finally { console.log = orig; }
      return lines;
    };
    const WAKE_LINE = (h, l) => l.includes(`[pool] member wake ${h.w.NEW} (login)`);   // B-ae8c (r11972): the journal names the member by its row's id
    const relogin = async (h) => {
      let out = null, r = null;
      h.app.locals._lastLoginWake = undefined;
      const lines = await journal(async () => { out = await h.call('POST /api/accounts/:id/relogin-finalize', { id: h.w.NEW }); r = await h.app.locals._lastLoginWake; await settle(); });
      return { out, r, lines, wakes: lines.filter((l) => WAKE_LINE(h, l)) };
    };
    // A conversation PINNED to a member that cannot sign in: the pin is kept
    // (pin-login-dead) and the conversation runs on the automatic choice.
    const pinWorld = (engineOf, engineModule) => {
      const h = mkRoutes({ newLoggedIn: false, engineOf, engineModule });
      h.w.writeCache(h.w.FISH, h.w.healthy());   // its automatic home can serve
      h.pin = h.w.eng.setConversationPin(h.w.A._webuiId, h.w.NEW);
      h.w.unthrottle();
      return h;
    };
    {
      const h = pinWorld(prodEngine);
      const { w } = h;
      ok('setup: a conversation pinned to a member that cannot sign in keeps its pin and runs on the automatic choice',
        h.pin.ok === true && h.pin.placed === false && h.pin.reason === 'pin-login-dead' && w.linkOf(w.A._webuiId) === w.FISH, JSON.stringify(h.pin));
      w.login(w.NEW); w.setProbeAnswer(() => w.healthy());
      const L = await relogin(h);
      ok('a login SUCCESS ⇒ ONE usage read of that member, through the EXISTING rung (the stubbed cli-usage panel)',
        w.probes.length === 1 && w.probes[0] === w.NEW && L.r?.ok === true && L.r?.probe?.rung === 'cli-usage', JSON.stringify({ probes: w.probes, probe: L.r?.probe }));
      ok('…ONE `member wake <its row id> (login)` journal line, naming the ONE pool it re-decided',
        L.wakes.length === 1 && gateOf(/re-decided 1 pool\(s\)/.test(L.wakes[0])) && L.r?.wake?.acted === true && JSON.stringify(L.r.wake.pools) === JSON.stringify([w.P]), JSON.stringify({ wakes: L.wakes, wake: L.r?.wake }));
      ok('…and the pinned conversation RETURNS to its pin (the pin rules: its member settled, the conversation idle ⇒ pin-return at once)',
        w.linkOf(w.A._webuiId) === w.NEW && verdictOf(L.lines.some((l) => l.includes(`per-session switch ${w.P}/${w.A._webuiId}`) && /pin return \(pinned\)/.test(l))),
        L.lines.filter((l) => /per-session|pin/.test(l)).join(' | '));
      ok('…an unpinned conversation is left to the automatic rules (it stays on its healthy member — a pin moves only its own conversation)',
        w.linkOf(w.B._webuiId) === w.FISH, String(w.linkOf(w.B._webuiId)));
      ok('…and nobody was continued (nothing was waiting): a re-check is not a turn', w.fired.length === 0, JSON.stringify(w.fired));
      const L2 = await relogin(h);
      ok('a second IDENTICAL login answer inside 60 s ⇒ no second read, no second wake (the route\'s credential-fingerprint latch)',
        w.probes.length === 1 && L2.r === undefined && L2.wakes.length === 0 && !L2.lines.some((l) => /member wake/.test(l)), JSON.stringify({ probes: w.probes, r: L2.r, lines: L2.lines }));
      w.login(w.NEW, { expiresAt: Date.now() + 72e5 });   // a real second login writes fresh credentials ⇒ a new fingerprint
      const L3 = await relogin(h);
      ok('a second REAL login (fresh credentials) inside 60 s reaches the engine and the EXISTING per-member read floor holds it — no second read, no second re-decision',
        L3.r?.reason === 'login-read-floor' && w.probes.length === 1 && !L3.lines.some((l) => /member wake|per-session switch/.test(l)), JSON.stringify({ r: L3.r, probes: w.probes }));
    }
    {
      // NEGATIVE CONTROL: server.js's literal as master left it (the name not passed)
      const h = pinWorld(masterEngine);
      const { w } = h;
      w.login(w.NEW); w.setProbeAnswer(() => w.healthy());
      const L = await relogin(h);
      ok('NEGATIVE CONTROL (master\'s literal, onMemberLoginSuccess not passed): the same login reads nothing, re-decides nothing, and the pinned conversation stays away from its pin',
        h.pin.reason === 'pin-login-dead' && L.out?.outcome === 'same' && w.probes.length === 0 && !L.lines.some((l) => /member wake/.test(l)) && w.linkOf(w.A._webuiId) === w.FISH,
        JSON.stringify({ outcome: L.out?.outcome, probes: w.probes, link: w.linkOf(w.A._webuiId) }));
    }
    // THE READ DID NOT ANSWER: the pool is still re-decided ONCE.
    const engSrcL = read('src/server/usage-pool-engine.js');
    const mutE = (from, to) => { if (!engSrcL.includes(from)) return { err: 'needle missing: ' + from.slice(0, 70) }; return { mod: loadCopy('src/server/usage-pool-engine.js', engSrcL.split(from).join(to)), hits: engSrcL.split(from).length - 1 }; };
    const noReadingWorld = async (engineModule) => {
      const h = mkRoutes({ engineOf: prodEngine, engineModule });   // the incident's world: FISH + PANDY spent, NEW signed in and unread, A + B on FISH
      h.w.setProbeAnswer(null);                                     // the panel does not answer
      return { h, L: await relogin(h) };
    };
    {
      const { h: { w }, L } = await noReadingWorld();
      ok('the read did NOT answer ⇒ the pool is still re-decided ONCE, said as one `member wake <its row id> (login)` line',
        w.probes.length === 1 && L.r?.ok === false && L.r?.wake?.reason === 'no-reading' && L.r.wake.redecided === true && L.wakes.length === 1 && verdictOf(/re-decided 1 pool\(s\) without a reading \(no-reading\)/.test(L.wakes[0])),
        JSON.stringify({ probes: w.probes, wake: L.r?.wake, wakes: L.wakes }));
      ok('…the re-decision is real (the automatic rules moved both conversations off the spent member — an unread member is unknown, never 0 %) and nobody was continued',
        w.linkOf(w.A._webuiId) === w.NEW && w.linkOf(w.B._webuiId) === w.NEW && w.fired.length === 0 && L.r.wake.fired.length === 0,
        JSON.stringify({ A: w.linkOf(w.A._webuiId), B: w.linkOf(w.B._webuiId), fired: w.fired.length }));
    }
    {
      const m = mutE("  if (wake && !wake.acted && (wake.reason === 'no-reading' || wake.reason === 'stale-reading')) {", '  if (false) { // CONTROL: no re-decision without a reading');
      ok('control setup: the patched engine (no re-decision without a reading) applied its one replacement', m.hits === 1, JSON.stringify(m.err || m.hits));
      const { h: { w }, L } = await noReadingWorld(m.mod);
      ok('NEGATIVE CONTROL (no re-decision without a reading): the same login reads once and decides NOTHING — both conversations stay on the spent member, no journal line',
        w.probes.length === 1 && L.wakes.length === 0 && w.linkOf(w.A._webuiId) === w.FISH && w.linkOf(w.B._webuiId) === w.FISH,
        JSON.stringify({ probes: w.probes, wakes: L.wakes, A: w.linkOf(w.A._webuiId) }));
    }
    // A MEMBER OUTSIDE EVERY POOL, and A LOGIN THAT FAILS: nothing.
    {
      const h = mkRoutes({ engineOf: prodEngine });
      h.w.am.updatePool(h.w.P, { members: [h.w.FISH, h.w.PANDY] });
      h.w.setProbeAnswer(() => h.w.healthy());
      const L = await relogin(h);
      ok('a member OUTSIDE EVERY POOL signs in ⇒ nothing: no read, no re-decision, no journal line',
        L.out?.outcome === 'same' && L.r?.reason === 'not-in-pool' && h.w.probes.length === 0 && !L.lines.some((l) => /member wake|per-session switch/.test(l)),
        JSON.stringify({ outcome: L.out?.outcome, r: L.r, probes: h.w.probes }));
      const m = mutE("  if (!memberPoolsOf(memberId).length) return { ok: false, reason: 'not-in-pool', wake: null };\n", '');
      ok('control setup: the patched engine (no pool gate) applied its one replacement', m.hits === 1, JSON.stringify(m.err || m.hits));
      const h2 = mkRoutes({ engineOf: prodEngine, engineModule: m.mod });
      h2.w.am.updatePool(h2.w.P, { members: [h2.w.FISH, h2.w.PANDY] });
      h2.w.setProbeAnswer(() => h2.w.healthy());
      await relogin(h2);
      ok('NEGATIVE CONTROL (no pool gate): the same login spawns a usage read for a member no pool holds', h2.w.probes.length === 1, JSON.stringify(h2.w.probes));
    }
    {
      const h = mkRoutes({ newLoggedIn: false, engineOf: prodEngine });
      h.w.setProbeAnswer(() => h.w.healthy());
      const L = await relogin(h);
      ok('a login that FAILS (nothing captured: "pending") ⇒ nothing: no read, no re-decision, no journal line',
        L.out?.outcome === 'pending' && L.r === undefined && h.w.probes.length === 0 && !L.lines.some((l) => /member wake|per-session switch/.test(l)),
        JSON.stringify({ outcome: L.out?.outcome, probes: h.w.probes }));
    }
  }
}

// ── §8 THE CONTINUE MUST LAND ON THE MEMBER THAT BECAME USABLE ─────────────
// r2 (adversarial verifier). Half ② used to filter on POOL MEMBERSHIP and fire
// anyway, so in every shape where the pool structurally CANNOT move a
// conversation onto the newcomer the continue was billed to the member that
// conversation was already stuck on — and the card called THAT member
// "recovered". The pre-fire gate cannot catch it: `quotaVerdictFor` answers a
// POOLED scope with "any member usable", which is true and beside the point.
//
// The three shapes are real production states, and they are mkWorld's own
// controls (declared since round 1, never driven — which is exactly why they
// went unmeasured):
//   auto:false   a MANUAL pool (since 2026-09-28: a pre-migration record — updatePool ignores auto:false) — maybePoolAutoSwitchForPool returns at the top
//   host:'…'     a REMOTE conversation — the per-session pass skips it BY DESIGN
//   hot:false    a COLD pool — it RESTARTS the conversation through the client
//
// THE NEGATIVE CONTROLS ARE PATCHED COPIES OF THE PRODUCT MODULE (each
// replacement asserted to have HIT), because "0 continues delivered" is also
// what a leg that never ran prints.
console.log('\n§8 half ② fires only the conversations nothing could move (r2)');
{
  const engPath = path.join(REPO, 'src/server/usage-pool-engine.js');
  const engSrc0 = read('src/server/usage-pool-engine.js');
  // LEGACY LITTER: before B-0220 a run killed with SIGKILL left its in-tree
  // copies behind (src/server/vs-wake-mut-*, src/vs-wake-*). Nothing writes
  // there any more; this only removes what an old run stranded, and only for
  // a PID that is GONE (a live pre-fix run in the same worktree keeps its
  // modules — deleting one mid-require is worse than the litter).
  for (const dir of ['src/server', 'src']) {
    try {
      for (const f of fs.readdirSync(path.join(REPO, dir))) {
        const m = /^vs-wake-(?:mut|master-ar)-(\d+)[-.]/.exec(f);
        if (!m || Number(m[1]) === process.pid) continue;
        try { process.kill(Number(m[1]), 0); continue; } catch (e) { if (e.code === 'EPERM') continue; }
        try { fs.unlinkSync(path.join(REPO, dir, f)); } catch { }
      }
    } catch { }
  }
  /** A patched copy of the engine, loaded through loadCopy (scratch dir,
   *  requires bound to the real module's path). Every replacement is counted,
   *  and the count is asserted by the caller — an unpatched "control" is not a
   *  control. */
  function mutantEngine(edits) {
    let src = engSrc0, hits = 0;
    for (const [from, to] of edits) {
      if (!src.includes(from)) return { err: 'needle missing: ' + from.slice(0, 70) };
      src = src.split(from).join(to); hits++;
    }
    return { mod: loadCopy('src/server/usage-pool-engine.js', src), hits };
  }

  /** The world, ARMED through the REAL rejection producer, with the newcomer
   *  becoming usable. `engineModule` lets a leg drive a patched copy of the
   *  product through the SAME wiring. */
  async function walled(opts, engineModule = engMod) {
    const w = mkWorld({ ...opts, engineModule });
    w.reject(w.A);                       // the real producer: rate_limit_event + turn end
    await tick(20);
    w.unthrottle();
    w.writeCache(w.NEW, w.healthy());    // ⟳ / login: the newcomer can serve now
    return w;
  }
  const cardsOf = (w) => [...w.fired.map((f) => f.note).filter(Boolean), ...w.notes.map((n) => n.text)].join(' | ');   // 2.369.97: prompt-carried causes count as the card

  // (a) MANUAL pool — the link never moves, so a continue would bill the SPENT member
  {
    const w = await walled({ auto: false });
    const linkBefore = w.linkOf(w.A._webuiId);
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    await landed(w, r.fired, 'the manual pool');   // r152: a wake that decided nothing has nothing in flight — judged by its decision, never a sleep
    ok('MANUAL pool (auto:false): the wake continues NOBODY — half ① cannot move the link, so a continue would land on the spent member',
      r.acted === true && r.fired.length === 0 && w.fired.length === 0, JSON.stringify(r));
    ok('…and it SAYS which conversation it left alone and where a continue would have landed',
      r.skipped.length === 1 && r.skipped[0].id === w.A._webuiId && r.skipped[0].landsOn === linkBefore && r.skipped[0].why === 'lands-elsewhere', JSON.stringify(r.skipped));
    ok('…and no card claims a member recovered', !/已恢复可用/.test(cardsOf(w)), cardsOf(w));

    // NEGATIVE CONTROL: the pre-fix spelling (membership only), on a patched copy
    const mut = mutantEngine([
      ["      const before = landedBefore.has(id) ? landedBefore.get(id) : null;",
        "      const before = memberId; // PRE-FIX: membership was the only filter"],
      ["      let landsOn = null;\n      try { landsOn = fireIdentityFor(s)?.key || null; } catch { }",
        "      let landsOn = memberId; // PRE-FIX"],
      ["      const cold = !!(pa && pa.type === 'pooled' && !(pa.hot && capsOf(pa.backend).hotSwitch === 'verified'));",
        "      const cold = false; // PRE-FIX"],
      // (lane pool-silent-members acceptance r3) the pre-fire gate's LAST CHECK — the link's member on the reading at the
      // fire — now holds this very continue on its own (a belt below the wake's filter): the pre-fix copy takes it out too
      ["      const lv = pooled && !v.held && v.usable !== false ? linkHold(session, scope, model, v, at) : null;", "      const lv = null; // PRE-FIX"],
      // B-9a24 U2b-1: the wake's continue is judged by the gate's OFFERED branch (gateOnFiled, its own link hold) — the pre-fix world had none
      ["  const lv = pooled && !v.held ? linkHold(session, scope, model, v, now) : null;", "  const lv = null; // PRE-FIX"],
      // …and U2b's at-turn landing check (a queued wake dropped when it lands on another account): the pre-fix world had no landing filter
      ["on !== q.member ? 'it lands on another account now'", "false ? 'it lands on another account now'"],
    ]);
    ok('control setup: the PRE-FIX copy applied all six replacements', mut.hits === 6, JSON.stringify(mut));
    const w2 = await walled({ auto: false }, mut.mod);
    const r2 = w2.eng.onMemberReadingFresh(w2.NEW, 'manual refresh (cli-panel)');
    await landed(w2, r2.fired, 'the pre-fix copy');
    const spentCache = w2.readCache(w2.linkOf(w2.A._webuiId));
    ok('NEGATIVE CONTROL (pre-fix): the same world DOES spend a turn — on a member measured at 100% utilization — and the card names that member as recovered',
      r2.fired.length === 1 && w2.fired.length === 1 && spentCache?.fiveHour?.utilization === 1 && verdictOf(/Fish Max 已恢复可用/.test(cardsOf(w2))),
      JSON.stringify({ fired: w2.fired.length, util: spentCache?.fiveHour?.utilization, cards: cardsOf(w2) }));
  }

  // (b) REMOTE conversation — the per-session pass skips `s.host` BY DESIGN
  {
    const w = await walled({ host: 'aidev' });
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    await landed(w, r.fired, 'the remote conversation');   // r152: a wake that decided nothing has nothing in flight — judged by its decision, never a sleep
    ok('REMOTE conversation (s.host): same verdict — the per-session pass skips it by design, so the wake must not fire it either',
      r.acted === true && r.fired.length === 0 && w.fired.length === 0 && r.skipped[0]?.why === 'lands-elsewhere', JSON.stringify(r));
    ok('…and the pool half still ran (this is a refusal to SPEND, not a refusal to think)', verdictOf(r.pools.includes(w.P)), JSON.stringify(r.pools));
  }

  // (c) COLD pool — the pool RESTARTS such a conversation through the client
  {
    // until the setup stands, never a fixed 20 ms: the restart waits where the record of unattended turns is not on disk yet («ledger-unwritten»), and is asked once it is (red on a slow disk, 12-24: moved, not asked
    // yet; and 12-27 at load 77 in the copy below, which had no such wait: one continue decided, none delivered in 400 looks)
    const restartAsked = async (x) => { for (let k = 0; k < 400 && !(x.linkOf(x.A._webuiId) === x.NEW && x.coldRestarts() >= 1); k++) await tick(20); return x; };
    const w = await restartAsked(await walled({ hot: false }));
    ok('control setup: a COLD pool moved the conversation onto the newcomer and broadcast the client restart',
      w.linkOf(w.A._webuiId) === w.NEW && w.coldRestarts() >= 1, `onNew=${w.linkOf(w.A._webuiId) === w.NEW} restarts=${w.coldRestarts()}`);
    const restarts = w.coldRestarts();
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    await landed(w, r.fired, 'the cold pool');   // r152: a wake that decided nothing has nothing in flight — judged by its decision, never a sleep
    ok('COLD pool (hot:false): the wake continues NOBODY — a cold conversation is RESTARTED, and master guards its own fireNow with the same `if (a.hot)`',
      r.acted === true && r.fired.length === 0 && w.fired.length === 0 && verdictOf(/^cold pool/.test(r.skipped[0]?.why || '')), JSON.stringify(r));
    ok('…and it added no second restart broadcast either (it only declined to spend)', w.coldRestarts() === restarts, `${restarts} → ${w.coldRestarts()}`);

    // NEGATIVE CONTROL: ONLY the cold clause removed — one mechanism, one control
    const mut = mutantEngine([
      ["      const cold = !!(pa && pa.type === 'pooled' && !(pa.hot && capsOf(pa.backend).hotSwitch === 'verified'));", "      const cold = false; // MUTANT: no cold gate"],
      [" : cold ? 'its pool is cold now — its wait and its timed continue stand' : null;", " : null; // PRE-FIX: no cold test at the queue's turn (B-9a24 U2b-2)"],
    ]);
    ok('control setup: the no-cold-gate copy applied its replacements (the wake\'s and the queue\'s turn)', mut.hits === 2, JSON.stringify(mut));
    const w2 = await restartAsked(await walled({ hot: false }, mut.mod));
    const r2 = w2.eng.onMemberReadingFresh(w2.NEW, 'manual refresh (cli-panel)');
    await landed(w2, r2.fired, 'the no-cold-gate copy');
    ok('NEGATIVE CONTROL (no cold gate): the same world spends a continue into a CLI the pool just told the client to replace',
      r2.fired.length === 1 && w2.fired.length === 1, JSON.stringify({ fired: w2.fired.length }));
  }

  // (c′) A CODEX POOL — hot:true that the ENGINE ITSELF refuses to act on (r3).
  // `a.hot` is a WISH the user's checkbox persists; the pool-level path asks
  // `!!a.hot && capsOf(a.backend).hotSwitch === 'verified'` before its own
  // `if (hot)` spend, and `capsOf('codex').hotSwitch` is 'impossible' (the
  // 2026-08-24 experiment: CODEX_HOME is canonicalized at startup and the
  // tokens live in process memory), so a codex pool ALWAYS cold-restarts.
  // Half ② read the RAW flag, so the capability gate delivered exactly the
  // spend the pool-level path had just refused — (c)'s failure mode arriving
  // through a door round 2 did not check.
  //
  // REACHABILITY, not a hypothesis: manage-agents offered the "Hot switch (no
  // restart)" row inside a bare `if (a?.pooled && !selectedHost)` until
  // 2026-09-05, and PATCH /api/accounts/pool/:id still writes `hot` with no
  // caps gate — the flag is inert on every other path, so a user who set it
  // saw nothing happen and had no reason to unset it.
  {
    ok('the two backends really disagree about hotness (this leg is ABOUT the caps half, so it must not be vacuous)',
      capsOf('claude').hotSwitch === 'verified' && capsOf('codex').hotSwitch === 'impossible',
      `claude=${capsOf('claude').hotSwitch} codex=${capsOf('codex').hotSwitch}`);

    /** The incident's shape on a CODEX pool: armed by the REAL codex rejection
     *  producer, the pool default already moved onto a member with no reading,
     *  then that member's first reading arrives. The session ANSWERS the
     *  rpc-rate-limits probe with the wrapper's own error reply, so the 20 s
     *  waiter settles at once instead of racing the wake — measured: without
     *  it the wall probe re-arms mid-gate and the continue is dropped for an
     *  UNRELATED reason, i.e. a leg that would go green on the wrong fact. */
    // the timing unit (主开发 r12974 / r12990): `gateMs` holds each pre-fire gate's answer (a planted stall) — the red of the wake's wait;
    // (the setup's wait on its rung has no red of its own: with it cut, the order of the rung's 0 ms timer against the wake's own turns is
    // the loop's — the timing unit's gates read the raw-flag continue dropped at 40c5c1de7 and delivered at 865023ebd; the old 300 ms
    // held by that timer's order, as this wait holds by the rung's own mark)
    async function codexWalled(engineModule = engMod, { gateMs = 0 } = {}) {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-wake-cx-'));
      cleanup.push(root);
      const dataDir = path.join(root, 'data');
      const am = new AccountManager({ dataDir });
      const cxLogin = (id) => fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'),
        JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'tok-' + id } }), { mode: 0o600 });
      const OLD = am.createCodexSubscription({ name: 'ChatGPT Old' }).id; cxLogin(OLD);
      const NEW = am.createCodexSubscription({ name: 'ChatGPT New' }).id; cxLogin(NEW);
      const P = am.createPool({ name: 'codex pool', backend: 'codex' }).id;
      am.setPoolTarget(P, OLD);
      am.updatePool(P, { auto: true, hot: true });   // the state PATCH /pool/:id still accepts

      const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
      const nowS = Math.floor(Date.now() / 1000);
      const R5 = nowS + 8 * 3600, R7 = nowS + 3 * 86400;
      const writeCache = (id, c) => fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify(c));
      writeCache(OLD, { fetchedAt: Date.now() - 60000, source: 'codex-rate-limits', fiveHour: { utilization: 1, status: 'limited', resetsAt: R5 }, sevenDay: { utilization: 1, status: 'limited', resetsAt: R7 } });
      // NEW has no cache file at all — "no usage data", the incident's state

      const sessions = new Map();
      const notes = [], fired = [], wsSent = [];
      let eng;
      const ar = createAR({
        dataDir, activeSessions: sessions, serverSetting: () => true, log: () => { },
        notify: (id, s2, text) => notes.push({ id, text }),
        sendToSession: (id, s2, text, carried) => { fired.push({ id, text, note: carried && carried.note || null }); return true; },   // 2.369.97: the cause rides the prompt (one card per continue)
        beforeFire: (id, s2) => { let g; try { g = eng.beforeAutoResumeFire(id, s2); } catch { g = true; } return gateMs ? Promise.resolve(g).then((v) => tick(gateMs).then(() => v)) : g; },
        fireIdentity: (id, s2) => { try { return eng.fireIdentityFor(s2); } catch { return null; } },
      });
      const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
      eng = engineModule.create({
        app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
        wss: { clients: new Set([{ readyState: 1, send: (p2) => wsSent.push(p2) }]) }, WS_OPEN: 1, broadcastToSession() { },
        serverNotice() { }, serverSetting: () => undefined,
        getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null,
        recordUsageAttribution() { }, adapterRegistry: { get() { return null; } },
        getAutoResume: () => ar,         getQuotaProbe: () => async () => false,   // the CLAUDE rung; never routed to for a codex identity
        // 主开发 r13032: THE OFFER's PACE short here too, as mkWorld hands it (the engine's own seam) — no leg judges the pace; the
        // delivery seam above waits on the queue, and the product's 2500 ms between two offers cost each codex world its wait
        offerTiming: { paceMs: 5, pollMs: 2 },
      });
      const s = { backend: 'codex', mode: 'chat', _webuiId: 'sess-9-1788764799999', claudeSessionId: 'cid-9', backendSessionId: 'cid-9', _accountId: P, _autoResume: true, name: 'sess-9' };
      const probe = { asked: 0, answered: 0 };   // the wall probe's reads, as the session sees them: each asked, each answered (its reply recorded)
      const answer = () => { try { eng.recordCodexQuotaSignal(s, { type: 'rate_limits_updated', error: 'no app-server in this harness' }); } catch { } probe.answered++; };
      s.pty = { write(line) { if (/codex-read-limits/.test(String(line))) { probe.asked++; setImmediate(answer); } } };
      sessions.set(s._webuiId, s);
      eng.recordCodexQuotaSignal(s, { type: 'task_failed', codexErrorInfo: 'usage_limit_reached' });
      // the timing unit: the setup goes on once WHAT IT NEEDS HAPPENED — never a fixed 300 ms: the WALL PROBE's RUNG the rejection scheduled
      // HAS RUN (the conversation's own mark of its pending rung, _wallProbeTimer, is no longer that rung's: cleared when it runs, or the
      // next rung's), every probe read asked answered, the arm, the move onto the newcomer and its cold restart. The rung re-verdicts the
      // conversation: run AFTER the newcomer's reading is written below, it re-arms it («usable again») and the wake's queued continue,
      // asked for the old arm, is dropped — the timing unit's second gate read that (setup on its facts alone: decided 1, delivered 0)
      const pendingRung = s._wallProbeTimer || null;
      const setupDone = () => (!pendingRung || s._wallProbeTimer !== pendingRung) && probe.answered === probe.asked && !!ar._armed.get(s._webuiId) && am.poolCurrentFor(P, s._webuiId) === NEW && wsSent.some((p2) => /"type":"pool-auto-switched"/.test(String(p2)));
      for (let k = 0; k < 400 && !setupDone(); k++) await tick(20);
      eng._poolAutoLast.clear(); eng._poolSwitchAt.clear(); eng._memberWakeAt.clear(); eng._loginReadAt.clear();
      writeCache(NEW, { fetchedAt: Date.now(), source: 'codex-rate-limits', fiveHour: { utilization: 0.04, resetsAt: R5 }, sevenDay: { utilization: 0.10, resetsAt: R7 } });
      // the timing unit: a wake is read at THE DELIVERY SEAM — every continue it decided delivered (landed), the queue drained, no
      // continue in flight, every probe read the gate asked answered — never after a fixed 400 ms (a gate answering past it read 0)
      const wake = async (why) => {
        const from = fired.length, x = eng.onMemberReadingFresh(NEW, why);
        await landed({ fired }, x.fired, `codex: ${why}`, from); await quiet(eng, [s], ar, `codex: ${why}`);
        for (let k = 0; k < 400 && probe.answered !== probe.asked; k++) await tick(20);
        return x;
      };
      return {
        am, eng, ar, s, P, OLD, NEW, notes, fired, wake, probe, setupDone, rungPending: !!pendingRung,
        armed: () => !!ar._armed.get(s._webuiId),
        linkOf: () => am.poolCurrentFor(P, s._webuiId),
        coldRestarts: () => wsSent.filter((p2) => /"type":"pool-auto-switched"/.test(String(p2))).length,
        cards: () => [...fired.map((f) => f.note).filter(Boolean), ...notes.map((n) => n.text)].join(' | '),   // 2.369.97: prompt-carried causes count as the card
      };
    }

    const w = await codexWalled();
    ok('control setup (codex): the REAL codex rejection producer armed it, and the pool COLD-restarted it onto the newcomer',
      gateOf(w.armed()) && w.linkOf() === w.NEW && w.coldRestarts() >= 1 && w.probe.answered === w.probe.asked,
      `armed=${w.armed()} onNew=${w.linkOf() === w.NEW} restarts=${w.coldRestarts()} rung ${w.rungPending ? 'scheduled, run' : 'none scheduled'}; probe asked ${w.probe.asked}, answered ${w.probe.answered}`);
    const restarts = w.coldRestarts();
    const r = await w.wake('manual refresh (cli-panel)');
    ok('CODEX pool with hot:true: the wake continues NOBODY — hotness is the caps-gated verdict the engine acts on, never the raw flag',
      r.acted === true && r.fired.length === 0 && w.fired.length === 0 && verdictOf(/^cold pool/.test(r.skipped[0]?.why || '')), JSON.stringify(r));
    ok('…and it added no second restart broadcast either (it only declined to spend)', w.coldRestarts() === restarts, `${restarts} → ${w.coldRestarts()}`);
    ok('…and no card claims a member recovered', !/已恢复可用/.test(w.cards()), w.cards());

    // NEGATIVE CONTROL: ONLY the caps half removed — the raw-flag spelling
    const mutC = mutantEngine([
      ["      const cold = !!(pa && pa.type === 'pooled' && !(pa.hot && capsOf(pa.backend).hotSwitch === 'verified'));",
        "      const cold = !!(pa && pa.type === 'pooled' && !pa.hot); // PRE-FIX: the RAW flag"],
      [" : cold ? 'its pool is cold now — its wait and its timed continue stand' : null;", " : null; // PRE-FIX: no cold test at the queue's turn (B-9a24 U2b-2)"],
      ['u = (holder && !b.held && !b.unplaced && holderUnsaid(session)) || b.unknown || null;', 'u = b.unknown || null;'],   // …nor the spend gate's word for a program whose account nobody can say (主开发 r18003)
    ]);
    ok('control setup: the raw-flag copy applied its replacements (the wake\'s, the queue\'s turn and the spend gate\'s)', mutC.hits === 3, JSON.stringify(mutC));
    const w2 = await codexWalled(mutC.mod);
    const r2 = await w2.wake('manual refresh (cli-panel)');
    ok('NEGATIVE CONTROL (raw flag): the same world DELIVERS a continue into a codex CLI that cannot re-read credentials, while the pool was restarting that very conversation',
      r2.fired.length === 1 && w2.fired.length === 1 && w2.coldRestarts() >= 1 && verdictOf(/ChatGPT New 已恢复可用/.test(w2.cards())),
      JSON.stringify({ fired: w2.fired.length, restarts: w2.coldRestarts(), cards: w2.cards() }));
    // THE TIMING UNIT's reds (主开发 r12974 / r12990): each wait above against its old fixed form, a stall planted past it
    const w4 = await codexWalled(mutC.mod, { gateMs: 500 });
    const from4 = w4.fired.length, x4 = w4.eng.onMemberReadingFresh(w4.NEW, 'manual refresh (cli-panel)');
    await tick(400); const old4 = w4.fired.length - from4;   // the old form, read where it read
    await landed({ fired: w4.fired }, x4.fired, 'codex raw flag, its gate held 500 ms', from4); await quiet(w4.eng, [w4.s], w4.ar, 'codex raw flag, its gate held 500 ms');
    ok('RED (the wake\'s old 400 ms, the raw-flag copy\'s pre-fire gate answering 500 ms late): the old form read 0 delivered — its NEGATIVE CONTROL red, as 4f7e8241a — the delivery seam reads the one continue',
      x4.fired.length === 1 && old4 === 0 && w4.fired.length - from4 === 1, JSON.stringify({ decided: x4.fired.length, at400: old4, delivered: w4.fired.length - from4 }));
  }

  // (d) THE INCIDENT ITSELF still works — this gate must not close the door it opened
  {
    const w = mkWorld();
    w.eng.maybePoolAutoSwitchForPool(w.P); await tick(5);   // park both on the newcomer
    for (const s of [w.A, w.B]) w.ar.armIfEnabled(s._webuiId, s, w.R5 * 1000, 'UCI Max: no usage data | Fish Max: 5h 0% < 10%');
    w.unthrottle();
    w.writeCache(w.NEW, w.healthy());
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    await delivered(w, r.fired.length); await quiet(w.eng, [w.A, w.B], w.ar, 'the incident');   // the timing unit: the count judged at the delivery seam
    ok('THE INCIDENT: both conversations were ALREADY parked on the newcomer, so the continue lands on the member that became usable — both released',
      r.fired.length === 2 && w.fired.length === 2 && r.skipped.length === 0, JSON.stringify({ fired: r.fired.length, sent: w.fired.length, skipped: r.skipped }));
    ok('…and the card names the account that recovered', verdictOf(/UCI Max 已恢复可用/.test(cardsOf(w))), cardsOf(w));
  }
  // (d′) B-2e0b PLACED: the same incident with B's PRE-FIRE GATE answering LATE (held until the first delivery is seen) — the .385
  // runner's {fired 2, sent 1}. The leg waits for the deliveries by their count; the old leg's read (after settle()) is the control.
  {
    const w = mkWorld();
    w.eng.maybePoolAutoSwitchForPool(w.P); await tick(5);
    for (const s of [w.A, w.B]) w.ar.armIfEnabled(s._webuiId, s, w.R5 * 1000, 'UCI Max: no usage data | Fish Max: 5h 0% < 10%');
    w.unthrottle();
    w.writeCache(w.NEW, w.healthy());
    const release = w.holdGate(w.B._webuiId);
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    await settle(); const oldLeg = r.fired.length === 2 && w.fired.length === 2; // THE OLD LEG, read where it read: after settle()
    const atFirst = await delivered(w, 1);
    release();
    await delivered(w, r.fired.length); await quiet(w.eng, [w.A, w.B], w.ar, 'B-2e0b placed'); // …and the delivery seam: a duplicate continue would be in flight or queued there (the timing unit: never settle()'s 60 ms)
    ok('B-2e0b PLACED: one continue\'s pre-fire gate answers late — the incident leg waits for BOTH deliveries by their count and both are released, exactly once each',
      r.fired.length === 2 && w.fired.length === 2 && new Set(w.fired.map((f) => f.id)).size === 2 && w.fired[1].id === w.B._webuiId, JSON.stringify({ fired: r.fired.length, sent: w.fired.map((f) => f.id) }));
    ok('CONTROL: the OLD leg (its read after settle()\'s 60 ms) is RED under the same placement — {fired 2, sent 1}, the .385 runner\'s red — while the first delivery has landed; only the wait on the count passes', oldLeg === false && atFirst === 1, JSON.stringify({ oldLeg, atFirst }));
  }

  // (e) "THE WAKE MOVED IT" IS HALF ①'s SPEND, NOT HALF ②'s — the LOGIN shape:
  //     armed while the newcomer had no login at all (so it was not a candidate),
  //     then the login lands. Half ①'s per-session pass moves the link AND fires
  //     it itself; half ② must not offer a second continue for the same event.
  {
    const w = mkWorld({ newLoggedIn: false });
    w.reject(w.A); await tick(20);
    ok('control setup: the conversation is armed and STILL on the spent member (the newcomer had no login, so it was not a candidate)',
      !!w.ar._armed.get(w.A._webuiId) && w.linkOf(w.A._webuiId) === w.FISH, `link=${w.linkOf(w.A._webuiId)}`);
    w.unthrottle();
    w.login(w.NEW); w.writeCache(w.NEW, w.healthy());
    const r = w.eng.onMemberReadingFresh(w.NEW, 'login success');
    // r152: half ①'s move AND the continue it fires itself (not in r.fired), waited for themselves (400 looks of 20 ms), the time said
    const halfT0 = Date.now();
    let halfK = 0;
    for (; halfK < 400 && !(w.linkOf(w.A._webuiId) === w.NEW && w.fired.length >= 1); halfK++) await tick(20);
    console.log(`  · half ①'s own continue: link ${w.linkOf(w.A._webuiId) === w.NEW ? 'moved' : 'NOT moved'}, ${w.fired.length} delivered after ${Date.now() - halfT0} ms${halfK >= 400 ? ' — at the bound (400 looks of 20 ms)' : ''}`);
    await quiet(w.eng, [w.A, w.B], w.ar, 'half one\'s own continue');   // the timing unit: a second continue would be in flight or queued there
    if (w.fired.length !== 1) for (const l of w.arLines) console.log('  · ' + l.slice(0, 240));
    ok('half ① moved the link and fired it ITSELF, so half ② stands down and names why',
      w.linkOf(w.A._webuiId) === w.NEW && r.fired.length === 0 && r.skipped[0]?.why === 'the wake moved it', JSON.stringify(r));
    ok('…and EXACTLY ONE continue was delivered, worded as the pool switch it was',
      w.fired.length === 1 && verdictOf(/账号池已切换到 UCI Max/.test(cardsOf(w))), JSON.stringify({ fired: w.fired.length, cards: cardsOf(w) }));
    // HONEST BOUNDARY, measured: deleting this snapshot changes no outcome today
    // — auto-resume refuses the second fire on its own (§8f drives that). It
    // stays so half ②'s money-safety is not OWED to another module's private
    // in-flight flag, and the source has to SAY that it is redundant.
    ok('…and the source says so at the snapshot (a redundant guard must announce that it is redundant)',
      verdictOf(/MEASURED HONESTLY: deleting this snapshot changes no outcome TODAY/.test(engSrc0)));
  }

  // (f) THE INTERLOCK ITSELF — what actually prevents the second fire today,
  //     driven so (e)'s honesty is checkable rather than asserted.
  {
    const w = mkWorld();
    w.eng.maybePoolAutoSwitchForPool(w.P); await tick(5);
    w.ar.armIfEnabled(w.A._webuiId, w.A, w.R5 * 1000, 'usage limit');
    w.unthrottle(); w.writeCache(w.NEW, w.healthy());
    w.A._arFiring = true;                     // a pre-fire gate is in flight for this session
    const r = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    await landed(w, r.fired, 'the re-entrant fire');   // r152: a wake that decided nothing has nothing in flight — judged by its decision, never a sleep
    ok('INTERLOCK: auto-resume refuses a re-entrant fire while its own gate is in flight (attemptFire\'s _arFiring)',
      r.fired.length === 0 && w.fired.length === 0 && !!w.ar._armed.get(w.A._webuiId), JSON.stringify(r));
    w.A._arFiring = false;
    w.eng._memberWakeAt.clear();
    const r2 = w.eng.onMemberReadingFresh(w.NEW, 'manual refresh (cli-panel)');
    await landed(w, r2.fired, 'the wake with the gate clear');
    ok('…and with the gate clear the same wake DOES continue it (the interlock is a gate, not a wall)',
      r2.fired.length === 1 && w.fired.length === 1, JSON.stringify(r2));
  }

  // (g) THE CARD'S ORDERING — `cause` may only REFINE master's precedence.
  //     Round 1 hoisted the 'account usable again' arm ABOVE kind:'now' and so
  //     silently changed a PRE-EXISTING pair: the engine's near-arm (:1491)
  //     followed by a real pool switch firing with kind:'now' started reading
  //     as "the account recovered".
  {
    const C = (o) => continueNoticeFor(o).text;
    ok('a REAL pool switch on a near-armed session is still described as a switch (the pair round 1 changed)',
      C({ kind: 'now', armReason: 'account usable again', label: 'X' }) === '账号池已切换到 X，已自动继续这个任务。');
    ok('…and the engine really writes both halves of that pair (drift pin: the near-arm reason and a kind:\'now\' switch fire)',
      gateOf(/armIfEnabled\?\.\(id, session, Date\.now\(\) \+ 45000, 'account usable again'\)/.test(engSrc0))
      && gateOf(/if \(a\.hot( && ds\.reason !== 'not-a-member')?\) \{ try \{ if \(paceContinue\(sid, on, 'move', `账号池已切换到 \$\{memberWord\(poolId, on\)\}`, null, `账号池已切换到 \$\{journalWordOf\(on\)\}`\)\) offerNext\(\); \} catch \{ \} \}/.test(engSrc0))
      && verdictOf(/return \{ fired: !!ar\.fireNow\(q\.id, q\.why, \{ cause: q\.cause, requeue, \.\.\.\(q\.whyJournal \? \{ whyJournal: q\.whyJournal \} : \{\}\) \}\) \};/.test(engSrc0))); // 2026-09-28: a REMOVED member's eviction never fires the continue (it starts no turn); B-9a24 U2b-2: the switch's continue queued, then fired as kind 'now' with its words
    ok('the account that came back BY ITSELF (timed path) still reads as a recovery',
      C({ kind: 'timed', armReason: 'account usable again', label: 'X' }) === '账号 X 已恢复可用，已自动继续这个任务。');
    ok('the WAKE names the member that became usable', C({ kind: 'now', armReason: 'usage limit', label: 'X', cause: 'member-usable' }) === '账号 X 已恢复可用，已自动继续这个任务。');
    ok('…but `moved` still outranks `cause`: if the pre-fire gate re-pointed us, the continue lands on a member the wake never spoke about',
      C({ kind: 'now', armReason: 'usage limit', label: 'Y', moved: true, cause: 'member-usable' }) === '账号池已切换到 Y，已自动继续这个任务。');

    // BYTE-IDENTITY WITH MASTER for every pre-existing caller shape. Round 1's
    // commit claimed this and nothing measured it.
    let masterAr = null, gitErr = null;
    try {
      const src = execFileSync('git', ['-C', REPO, 'show', 'master:src/server/auto-resume.js'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: GIT_ENV });
      masterAr = loadCopy('src/server/auto-resume.js', src, { same: true }); // master's revision: identical to HEAD once master catches up (B-0d3e)
    } catch (e) { gitErr = e.message; }
    if (masterAr?.continueNoticeFor) {
      const SHAPES = [
        { kind: 'now', armReason: 'account usable again', label: 'X' },
        { kind: 'now', armReason: 'account usable again', label: 'X', moved: true },
        { kind: 'timed', armReason: 'account usable again', label: 'X' },
        { kind: 'now', armReason: 'Fish Max: 5h 0% < 10%', label: 'X' },
        { kind: 'timed', armReason: 'Fish Max: 5h 0% < 10%', label: 'X' },
        { kind: 'timed', armReason: 'switched to a usable account (X)', label: 'X' },
        { kind: 'now', armReason: 'switched to a usable account (X)', label: 'X' },
        { kind: 'timed', armReason: 'Fish Max: 5h 0%', label: 'X', moved: true },
      ];
      const diffs = SHAPES.filter((s) => JSON.stringify(continueNoticeFor(s)) !== JSON.stringify(masterAr.continueNoticeFor(s)));
      ok(`every pre-existing caller shape is byte-identical to master (cause defaults to null) — ${SHAPES.length} shapes`,
        diffs.length === 0, JSON.stringify(diffs));
      ok('…and the comparison is not vacuous: master\'s copy really answers these', masterAr.continueNoticeFor(SHAPES[0]).text.length > 0);
    } else {
      console.log('  · SKIP (git could not read master:src/server/auto-resume.js — ' + (gitErr || '?') + ')');   // r5051 (a): the gate's SKIP line, never a ✓
    }
  }
}

// ── §7 §ban-safety ─────────────────────────────────────────────────────────
console.log('\n§7 no new vendor surface');
{
  const engSrc = read('src/server/usage-pool-engine.js');
  const wake = engSrc.split('async function onMemberLoginSuccess')[1].split('\n}')[0];
  ok('the login half reads through the EXISTING caps-routed dispatcher and constructs nothing itself',
    gateOf(/probeQuotaForKey\(memberId\)/.test(wake)) && !/https|request\(|fetch\(/.test(wake));
  ok('…and the dispatcher is the one that routes claude → the cli panel and codex → its app-server twin (no claude spawn for a codex identity)',
    gateOf(/rung === 'cli-usage'/.test(engSrc)) && verdictOf(/if \(liveReadSource\(backend\)\) \{/.test(engSrc)));
  const w = mkWorld();
  // a codex member has no cli-usage rung: the edge must not spawn a claude panel
  let CX = null;
  try { CX = w.am.createCodexSubscription?.({ name: 'ChatGPT' })?.id || null; } catch { CX = null; }
  if (CX && (w.am.get(CX)?.backend || 'claude') === 'codex') {
    const r = await w.eng.onMemberLoginSuccess(CX, 'codex device-auth');
    ok('a codex member never reaches the claude cli-usage rung — the dispatcher routes it to its own (here: absent) app-server twin',
      w.probes.length === 0 && r.ok === false && r.probe?.rung !== 'cli-usage', JSON.stringify({ probes: w.probes, r: r.probe }));
  } else {
    ok('· SKIP (no codex subscription factory on this AccountManager)', true);
  }
}


// ── §9 THE PANEL MAY NOT WRITE FOR A RECORD THAT STOPPED EXISTING ──────────
// The BELT behind §6 EXIT 4 (r3). `refreshViaCliPanel` checks the roster ONCE,
// before a `claude -p /usage` child with a 60-second timeout, and an account
// CAN stop existing inside that window — the subscription auto-merge deletes
// the throwaway milliseconds after the login edge, and "remove this account" is
// an ordinary user action too. Nothing in accounts.js or the routes removes
// usage-cache entries when an account goes away, and `establishedWindows()`
// reads every `.json` in that directory with no roster filter, so a write here
// leaves a cache file AND a window sidecar keyed to an id that names nothing.
//
// Driven through the REAL setupUsage factory with a FAKE `claude` on
// CLAUDE_CMD (zero vendor cost, real execFile, real parse, real writes): the
// panel takes ~400 ms, the account is removed at ~120 ms, exactly as the merge
// exit does it.
console.log('\n§9 the /usage panel refresher answers for a record that no longer exists');
{
  const usageMod = require(path.join(REPO, 'src/usage-routes.js'));
  const usageSrc0 = read('src/usage-routes.js');
  /** A patched copy of src/usage-routes.js, loaded through loadCopy (scratch
   *  dir, requires bound to src/usage-routes.js's own path). */
  function mutantUsage(edits) {
    let src = usageSrc0, hits = 0;
    for (const [from, to] of edits) {
      if (!src.includes(from)) return { err: 'needle missing: ' + from.slice(0, 70) };
      src = src.split(from).join(to); hits++;
    }
    return { mod: loadCopy('src/usage-routes.js', src), hits };
  }
  // A panel WITH reset clauses: the window sidecar is stamped only when the
  // reading actually names a window, and both writes have to be in play for
  // the removal leg to prove both are refused.
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const at = (ms) => { const d = new Date(Date.now() + ms); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCHours() % 12 || 12}${d.getUTCHours() < 12 ? 'am' : 'pm'} (UTC)`; };
  const PANEL = `Current session: 4% used · resets ${at(3 * 3600e3)}\nCurrent week (all models): 10% used · resets ${at(3 * 86400e3)}\n`;

  function mkUsage({ usageModule = usageMod, app: appIn = null, held = false } = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-wake-panel-'));
    cleanup.push(root);
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    const id = am.createSubscription({ name: 'UCI Max' }).id;
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'),
      JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    // the fake CLI: prints a panel this build's own parser accepts. HELD (B-3dbd, 主开发 r3297): it marks that it RUNS, then
    // prints only once the scene releases it (a file; polled every 10 ms, 30 s at most) — the race's window placed by state, never a delay.
    // Not held, it prints at once (the timing unit's pace follow, 主开发 r13530): its old 0.40 s sleep was a race's window before
    // the hold, and no leg judges how long a panel takes (four panels in a row paid it)
    const bin = path.join(root, 'fake-claude'), startedMark = path.join(root, 'panel-started'), releaseMark = path.join(root, 'panel-release');
    const hold = held ? `: > '${startedMark}'\ni=0; while [ ! -e '${releaseMark}' ] && [ $i -lt 3000 ]; do sleep 0.01; i=$((i+1)); done\n` : '';
    fs.writeFileSync(bin, `#!/bin/sh\n${hold}cat <<'EOF'\n${PANEL}EOF\n`, { mode: 0o755 });
    const app = appIn || { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
    const u = usageModule.setupUsage({
      app, accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(),
      serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir,
      CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'),
      AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
      probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin,
      apiDerivedWindow: (k) => (k === id ? apiWinFor : null),
    });
    const files = () => fs.readdirSync(cacheDir).filter((f) => f.includes(id)).sort();
    const panelRunning = async () => { for (let i = 0; i < 6000 && !fs.existsSync(startedMark); i++) await tick(5); return fs.existsSync(startedMark); };   // bounded 30 s
    const releasePanel = () => fs.writeFileSync(releaseMark, 'go');
    return { root, am, id, cacheDir, u, files, panelRunning, releasePanel };
  }
  // Since B-855a c2 the `.window-` sidecar is stamped ONLY by a panel whose
  // identity was verified — the org the CLI reports, or the weekly PHASE
  // against the account's API-derived window. This fixture has neither (no
  // data/subs/<id>/.claude.json, no engine), so the panel would be written
  // unverified and NO sidecar would exist for the removal leg to refuse. Hand
  // setupUsage an API-derived window in the panel's own phase (derived from
  // the SAME text through the product's own parser) so the reading verifies
  // by api-phase and both writes are in play, exactly as on a live account.
  const apiWinFor = (() => {
    const readingLag = require(path.join(REPO, 'src/reading-lag.js'));
    const w = readingLag.windowOf(usageMod.parseCliUsageText(PANEL));
    return { sevenDay: w.sevenDay || null, scoped: w.scoped || {}, at: Date.now(), source: 'rate-limit-event' };
  })();

  // POSITIVE CONTROL FIRST: the guard is a refusal, not an off-switch
  {
    const w = mkUsage();
    const okd = await w.u.refreshViaCliPanel(w.id);
    ok('a panel for a LIVE account still lands (the belt refuses, it does not disable the refresher)',
      okd === true && w.files().length >= 1 && JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.id + '.json'), 'utf8')).fiveHour?.utilization === 0.04,
      JSON.stringify(w.files()));
    ok('…and it stamped the account\'s own window sidecar too (so the removal leg below can prove BOTH writes are refused)',
      verdictOf(w.files().some((f) => f.startsWith('.window-'))), JSON.stringify(w.files()));
  }

  // §9b THE ROUTE STOPS INSTEAD OF ESCALATING (r3 verifier, LOW): the belt's
  // `false` used to be indistinguishable from "the panel did not answer", so
  // /api/usage/refresh fell through to the token ladder — one real vendor
  // request on a SIBLING's token for a record that no longer exists, and on a
  // 200 the very phantom cache entry the belt refuses. The route now re-asks
  // the roster between the panel rung and the ladder. Driven through the
  // captured route handler (the harness app records what setupUsage mounts).
  {
    const capture = () => { const routes = {}; return { routes, app: { get(p, h) { routes['GET ' + p] = h; }, post(p, h) { routes['POST ' + p] = h; }, put() { }, delete() { }, use() { }, locals: {} } }; };
    const mkRes = () => { const r = { code: 200, body: null, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };
    const spyToken = (am) => { let n = 0; const orig = am.usageToken.bind(am); am.usageToken = (...a) => { n++; return orig(...a); }; return () => n; };
    // the timing unit (主开发 r12974 / r12990): the record is removed WHILE ITS PANEL RUNS by state — the held fake CLI marks that it runs
    // and prints once released (B-3dbd's seam) — never by a 120 ms sleep against its 0.40 s (a stall past 280 ms removed it after the
    // panel answered: the 404 red, the control green on the wrong fact)
    const removedWhileRunning = async (w0, call) => { const p0 = call(); const running = await w0.panelRunning(); w0.am.remove(w0.id); w0.releasePanel(); await p0; return running; };
    const c1 = capture(); const w = mkUsage({ app: c1.app, held: true });
    const handler = c1.routes['POST /api/usage/refresh'];
    ok('§9b the refresh route is mounted and captured', typeof handler === 'function');
    const asked = spyToken(w.am); const res = mkRes();
    const ran = await removedWhileRunning(w, () => handler({ body: { account: w.id } }, res));
    ok('§9b a record removed while its panel ran ⇒ the route answers 404, NEVER consults the token ladder (zero vendor requests) and writes no cache file',
      ran && res.code === 404 && asked() === 0 && w.files().length === 0, JSON.stringify({ ran, code: res.code, body: res.body, tokenAsked: asked(), files: w.files() }));
    {   // RED (the timing unit): the stall the old 120 ms could not see, placed by state — the record removed only AFTER its panel answered
      // (what a stall past the window did): the route answers as for a live record, the cache written — the leg's verdict red on that read
      const c3 = capture(), w3 = mkUsage({ app: c3.app, held: true }), res3 = mkRes();
      const p3 = c3.routes['POST /api/usage/refresh']({ body: { account: w3.id } }, res3); const ran3 = await w3.panelRunning(); w3.releasePanel(); await p3; w3.am.remove(w3.id);
      ok('§9b RED (the record removed after its panel answered — the old window under a stall): no 404, the reading written',
        ran3 && res3.code !== 404 && w3.files().length >= 1, JSON.stringify({ ran: ran3, code: res3.code, files: w3.files() }));
    }
    const mut = mutantUsage([[
      "  if (!isGlobal && !(accounts.list().accounts || []).some((x) => x.id === key)) return res.status(404).json({ error: 'that account was removed while its usage was being read', code: 'account-removed' });",
      "  // PRE-FIX: no roster re-check between the panel rung and the token ladder"]]);
    ok('control setup: the pre-fix route copy applied its replacement', mut.hits === 1, JSON.stringify(mut));
    const c2 = capture(); const w2 = mkUsage({ app: c2.app, usageModule: mut.mod, held: true });
    const asked2 = spyToken(w2.am); const res2 = mkRes();
    const ran2 = await removedWhileRunning(w2, () => c2.routes['POST /api/usage/refresh']({ body: { account: w2.id } }, res2));
    ok('§9b NEGATIVE CONTROL: the pre-fix route falls through to the token ladder for the removed record (usageToken consulted, no 404)',
      ran2 && asked2() >= 1 && res2.code !== 404, JSON.stringify({ ran: ran2, code: res2.code, body: res2.body, tokenAsked: asked2() }));
  }

  // §9c THE ANSWER IS THE WRITE (quota r3, the r3 verifier's low): a panel
  // whose typed cache write was REFUSED answered `true`, so the auto-cli loop
  // counted a success, reset its backoff and — the cache's fetchedAt never
  // advancing — re-spawned `claude -p /usage` every 5-min floor. The write is
  // refused here through the ONE write path (usage-cache-write), the route is
  // driven too: it says "not recorded" and never climbs the token ladder.
  {
    const uw = require(path.join(REPO, 'src/usage-cache-write.js'));
    const orig = uw.writeCacheObject;
    const refuse = () => { uw.writeCacheObject = () => ({ ok: false, why: 'refused by the test (a typed-set validation failure)' }); };
    try {
      refuse();
      const w = mkUsage();
      const okd = await w.u.refreshViaCliPanel(w.id);
      const pv = w.u.panelVerdictFor(w.id);
      ok('§9c a panel whose typed cache write is REFUSED answers false (the loop takes the failure backoff) and its verdict names the write',
        okd === false && gateOf(pv) && pv.code === 'write' && pv.outcome === 'write-refused', JSON.stringify({ okd, pv }));
      const routes = {}; const app = { get(p2, h) { routes['GET ' + p2] = h; }, post(p2, h) { routes['POST ' + p2] = h; }, put() { }, delete() { }, use() { }, locals: {} };
      const w3 = mkUsage({ app });
      let n = 0; const ut = w3.am.usageToken.bind(w3.am); w3.am.usageToken = (...a) => { n++; return ut(...a); };
      const res = { code: 200, body: null, status(c) { res.code = c; return res; }, json(b) { res.body = b; return res; } };
      await routes['POST /api/usage/refresh']({ body: { account: w3.id } }, res);
      ok('§9c …and the ⟳ route answers "not recorded" with the reason, never consulting the token ladder (the vendor already answered once)',
        gateOf(res.body) && gateOf(/^not recorded/.test(String(res.body.error || ''))) && n === 0, JSON.stringify({ body: res.body, tokenAsked: n }));
      const mut = mutantUsage([['  return wroteOk;\n}', '  return true;\n}']]);
      ok('control setup: the pre-fix refresher copy (answers true whatever the write did) applied its replacement', mut.hits === 1, JSON.stringify(mut));
      const w2 = mkUsage({ usageModule: mut.mod });
      const okd2 = await w2.u.refreshViaCliPanel(w2.id);
      ok('§9c NEGATIVE CONTROL (pre-fix copy): the same refused write answers true', okd2 === true, JSON.stringify({ okd2 }));
    } finally { uw.writeCacheObject = orig; }
  }

  // THE RACE: the record is removed while the panel is running
  {
    // B-3dbd (主开发 r3297): the removal lands WHILE THE PANEL RUNS, by its own mark — the release removed it after a fixed 120 ms, and on the
    // loaded pod the panel had not even spawned then, so the pre-fix copy (the roster asked at the spawn) refused at its spawn: «0 red»
    const w = mkUsage({ held: true });
    const p = w.u.refreshViaCliPanel(w.id);
    const running = await w.panelRunning();
    w.am.remove(w.id);
    w.releasePanel();
    const okd = await p;
    ok('the race\'s scene: the account was removed while its panel RAN (the panel\'s own mark, waited for)', running === true, JSON.stringify({ running }));
    ok('a panel that answers AFTER its account was removed writes NOTHING — no cache file, no window sidecar, and it says the reading was not recorded',
      okd === false && w.files().length === 0 && !w.am.get(w.id), JSON.stringify({ okd, files: w.files() }));

    // NEGATIVE CONTROL: the pre-fix refresher — roster asked only at the SPAWN
    const mut = mutantUsage([
      ["    if (isGlobal || (accounts.list().accounts || []).some((x) => x.id === key)) return false;",
        "    return false; // PRE-FIX: the roster is asked only before the spawn"],
    ]);
    ok('control setup: the pre-fix refresher copy applied its replacement', mut.hits === 1, JSON.stringify(mut));
    const w2 = mkUsage({ usageModule: mut.mod, held: true });
    const p2 = w2.u.refreshViaCliPanel(w2.id);
    const running2 = await w2.panelRunning();
    w2.am.remove(w2.id);
    w2.releasePanel();
    const okd2 = await p2;
    ok('control setup: the pre-fix copy\'s account was removed while its panel RAN (the panel\'s own mark)', running2 === true, JSON.stringify({ running2 }));
    ok('NEGATIVE CONTROL (pre-fix): the same race leaves a cache file AND a window sidecar keyed to an id the roster no longer knows',
      okd2 === true && !w2.am.get(w2.id) && gateOf(w2.files().some((f) => f.endsWith('.json'))) && verdictOf(w2.files().some((f) => f.startsWith('.window-'))),
      JSON.stringify({ okd2, files: w2.files() }));
  }
}

// ── §10 THE TREE IS NEVER WRITTEN (B-0220) ──────────────────────────────────
// Measured HERE, while every copy this run made still exists (the exit
// handlers remove them — a census taken after exit would pass on the pre-fix
// suite too). Two readings: git's own view of src/ (untracked AND ignored —
// the pre-fix copies were gitignored, so a plain `git status` never saw them),
// narrowed to what THIS process could have written (the family's copies carry
// the writer's pid; a concurrent suite's litter is not ours to judge); and the
// helper's own ledger, every path of which must sit outside the checkout.
console.log('\n§10 the patched copies never touch the tree');
{
  let porcelain = null, gitErr = null;
  try {
    porcelain = execFileSync('git', ['-C', REPO, 'status', '--porcelain', '--ignored', '--untracked-files=all', '--', 'src'],
      { encoding: 'utf8', env: GIT_ENV });
  } catch (e) { gitErr = e.message; }
  const ours = (porcelain || '').split('\n').filter((l) => l && (/vs-wake-/.test(l) || l.includes('-' + process.pid + '-') || l.includes('-' + process.pid + '.')));
  ok('git status (untracked + ignored) shows nothing under src/ that this run wrote', porcelain !== null && ours.length === 0, gitErr || ours.join(' ; '));
  ok(`…and the run really made copies to judge (${mutantFiles.length}), every one of them outside the checkout, in this process's scratch dir`,
    mutantFiles.length >= 5 && verdictOf(mutantFiles.every((f) => path.relative(REPO, f).startsWith('..' + path.sep) && f.startsWith(MUT_DIR + path.sep) && fs.existsSync(f))),
    JSON.stringify(mutantFiles));
}

// HOLD (B-0220): test-auto-resume-loop runs THIS suite as a child with
// VS_WAKE_HOLD=<path> and runs its own src/ census while the child waits here,
// every copy still on disk — the concurrency the 2026-09-22 integration hit by
// chance (3 red there, green alone), held open deterministically for a whole
// run. `<path>.ready` carries the copies' paths; `<path>.go` releases. A
// holder whose parent died, or that waited 5 min, lets go by itself.
if (process.env.VS_WAKE_HOLD) {
  fs.writeFileSync(process.env.VS_WAKE_HOLD + '.ready', JSON.stringify(mutantFiles));
  const parent = process.ppid, until = Date.now() + 300e3;
  const parentAlive = () => { try { process.kill(parent, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  while (!fs.existsSync(process.env.VS_WAKE_HOLD + '.go') && Date.now() < until && parentAlive()) await tick(50);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
