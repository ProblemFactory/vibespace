// JobManager — Background Work engine (ORCH tier; docs/design-background-work.md M1).
// Registry + supervisor for agent-registered services / long tasks / cron.
// Laws honored here: single-engine lock; adopt-first boot; identity =
// pid+starttime+bootId re-verified at every act; intent-before-spawn; kill by
// handle only; age-based GC that never touches live work; atomic store +
// broadcast on change; async sweeps only; §ban-safety guardrails live in the
// PURE model (vetSpec/schedule floors) and in the sanitized job env here.
'use strict';
const fs = require('fs');
const { readExact, readWhole } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const path = require('path');
const net = require('net');
const http = require('http');
const PI = require('./proc-identity.js'); // B-1cc6: a pid is never an identity
const HB = require('./heap-bound.js'); // INCIDENT H1 (主开发 r6948 (4)): the instance's limit by ONE rule — the hub's boot reads its heap bound by the same
const WRAPPER_HELD = new Set(['up', 'starting', 'awaiting-user']);   // B-c134 cure: a job state whose wrapper the engine holds (an «unverified» one is a previous boot's pid: never kept out)
const LOGS_SAY_AT_ONCE = 50;   // B-c330: a job-logs pass that removes this many run dirs or more is said at once (the steadier ones fold into a day's line)
const crypto = require('crypto');
const NAME_RULE_SAID = new Set(), NAME_BELT_SAID = { done: false };   // r366: the name rule's two journal lines, each said once (a name / the process)
const { withoutNoticeHead } = require('./notification-senders.js'); // lane notify-retry: a parked frame carries the ladder's head; the floor's digest is of the raw text
const textDigest = (t) => crypto.createHash('sha256').update(String(t)).digest('hex'); // a flood floor's memory of a text (verify r9)
const { spawn, execFile } = require('child_process');
const M = require('./job-model.js');
const { jobNames, jobRenamed, noticeNames, ownerIds } = require('./task-membership.js');   // PURE: which conversations a record names, and what it says once one of them has another id
const jobOver = (job) => M.hasEnded(job) || ((job.state === 'down' || job.state === 'failed') && job.desiredUp !== true);   // row B-333c: nothing of it runs or waits for its time
const HELD_WAIT_MS = 5 * 60e3;   // 主开发 r8170 (7): how long an automatic start waits for an unread mounts list before its fire is skipped (others wait on, said)
const { priorityArgv } = require('./spawn/line.js'); // PURE (B-460d): a job's wrapper starts with `nice -n 5` — the words of a start's priority
const DW = require('./delivery-wake.js');   // the manager design's piece 7: which deliveries owe an ENDED owner a wake (PURE)
const VJ = require('./vault-job.js'); // PURE (lane vault-job-road): a job's --vault values — the grammar, the verdict at every spawn, the fd plan, the frame
const JN = require('./job-notice.js'); // PURE (lane job-notice-dedupe): a published service's notice is a STATE CHANGE — the verdict over its down record
const { credentialEnvNames } = require('./harness-env.js'); // PURE: B-6be2 — the job door's credential strip, derived from the descriptors
const { withHandedMark } = require('./conversation-env.js'); // PURE: the computed mark a suite this job runs reads (B-ba47's follow-up)
const { list: harnessList } = require('./harnesses');
const { timedSync } = require('./timed-sync.js'); // PURE: the store-write clock (design 011 lane 1, store-timing)
const { applyClear, CLEARED_TEXT } = require('./record-clear.js'); // PURE: "Clear content…" (2026-09-28) — this engine holds the door (clearJobs)
const SPILL_KEEP = 262144, SPILL_TRIM_AT = 524288;   // 主开发 r9488 (B-574d unit 1, its second follow): the drained notices' history is ONE file — past 512 KB a trim keeps its newest 256 KB (the release's head-trim kept 256 KB at every write; the ring kept 256–512 KB in two files)
/** PURE (主开发 r9488 (B)): where a trim may cut the drained history — the first byte of a LINE at or after `from` (every line of the file
 *  is a record: a block's head «## drained …», a notification, or the blank line a block opens with), -1 when no line starts there.
 *  The release's head-trim cut at 256 KB counted back from the end wherever that fell — inside a line; a reader of the trimmed file
 *  gets whole records only */
function spillCut(buf, from) {
  if (!(from > 0)) return -1;
  const nl = buf.indexOf(0x0a, from - 1);
  return nl >= 0 && nl + 1 < buf.length ? nl + 1 : -1;
}
/** PURE: a spill's text with every line naming a cleared job (`gone`: a Set of ids) keeping its time and id, losing its words — a
 *  multi-line text's continuation lines (a spill written before verify r3) after a cleared entry go with it */
function spillRedact(text, gone) {
  const lineRe = /^- (\S+) (jb-[0-9a-f]+) .*$/;
  let dropping = false;
  return String(text).split('\n').map((l) => {
    const m = lineRe.exec(l);
    // over-clearing a neighbour's continuation is the safe side; keeping a cleared job's words is the leak
    if (!m) { if (dropping && l.trim() && !l.startsWith('## ')) return null; dropping = false; return l; }
    dropping = gone.has(m[2]);
    return dropping ? `- ${m[1]} ${m[2]} ${CLEARED_TEXT}` : l;
  }).filter((l) => l !== null).join('\n');
}
const SR = require('./store-read.js'); // B-f276: THE STORE READ — a read that failed is no answer (never set aside, never «empty»)
const LOCK_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);   // B-f276 (s1126): jobs.lock's shape ({pid, starttime, at})
const HOLD = require('./store-read-hold.js');   // B-f276 family unit 2 commit 3: the kept copies' question (copiesOf)
const NOTIFS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);   // job-notifications.json: {conversationId: [notice, …]}
const asideOf = (file) => file + '.corrupt-' + now();   // the ONE set-aside name (the load's and the read again's — test-store-write-census ⑧ counts it once)
const READ_AGAIN_MS = 10_000;   // cure r1: a read again past this is said slow; the next try is armed before it is awaited
// 主开发 r11096 R1 (lane bl-jobs): THE LOG READERS' BOUNDS ON A STALLED DISK — every asker answered within LOG_READ_BOUND_MS («not read
// within 5 s»); at most LOG_READS_OUT_MAX reads of ALL jobs' logs out at once (2: half the runtime's default pool of four threads, so a
// disk that never answers holds those two and never the pool the rest of the hub needs); at most LOG_LINE_MAX askers waiting in one
// job's line (past it: «not read» at once). Each a deps seam for a fast suite (logReadBoundMs, logReadsOutMax, logLineMax)
// r11226 S2: at most LOG_OWED_PER_SWEEP owed last lines asked a sweep — 4: two slots' worth twice over, so a first start after the
// update asks them a few at a time and none waits a whole bound behind the others
const LOG_READ_BOUND_MS = 5000, LOG_READS_OUT_MAX = 2, LOG_LINE_MAX = 8, LOG_OWED_PER_SWEEP = 4;
// row B-1ec1 slice A (主开发 r14077 (a) / r14113): A RUN's TWO RECORDS (its process record pid.json, its bound bound.json) ARE READ OFF THE
// LOOP on a line of THEIR OWN — never the log readers' (a person's log read never waits behind a start's housekeeping): at most
// REC_READS_OUT_MAX of ALL runs' record reads out at once (1: with the log line's 2, the runtime's pool of four keeps one thread for
// the rest of the hub on a data folder that hangs), each asker answered within REC_READ_BOUND_MS, at most REC_LINE_MAX waiting (past
// it: «not read» at once); a run's record is read ONCE (whole) and kept with the run in memory. Each a deps seam for a fast suite
const REC_READS_OUT_MAX = 1, REC_READ_BOUND_MS = 5000, REC_LINE_MAX = 64;
const REC_BOUND_LOOK_MS = 60000;   // 主开发 r14118 S3: past the start's own look (START_LOOK_MS), this much more — an ANSWERED absent bound record asked after both is FINAL for its run (job-wrapper.js writes it once, at most two gated rungs of 3 s after its stamp; a write that failed is never written again)
/** r11096 MUST A: the clear's two marks — a clear that lands between a read's ask and its landing moves this; a run the clear COVERS
 *  (started at or before it) keeps and serves nothing of its log */
const clearMarkOf = (job) => Math.max(Number(job && job.clearedAt) || 0, Number(job && job.reclearedAt) || 0);
// 主开发 r11226 (the must): «A CLEAR» IS THE LATEST CLEAR — a clear that finds no words left moves only `reclearedAt` (record-clear keeps
// the FIRST stamp), so the cover is judged by the LATEST mark; every reader, the pinned guard, the snapshot's withheld rule and R3's owed
// read ask this ONE function
const coveredByClear = (job, run) => { const m = clearMarkOf(job); return m > 0 && !((Number(run && run.startedAt) || 0) > m); };
/** r11096 R6: a window that starts INSIDE a character of several bytes starts at the next whole one (UTF-8 continuation bytes skipped) */
const wholeCharStart = (buf, got) => { let i = 0; while (i < got && i < 4 && (buf[i] & 0xC0) === 0x80) i++; return i; };
/** …and a cursor read that ends inside one holds its first bytes back for the next read (the cursor never stops mid-character) */
const wholeCharEnd = (buf, got) => { for (let k = 1; k <= Math.min(3, got); k++) { const b = buf[got - k]; if ((b & 0xC0) === 0x80) continue; if ((b & 0x80) === 0) return got; const need = (b & 0xE0) === 0xC0 ? 2 : (b & 0xF0) === 0xE0 ? 3 : (b & 0xF8) === 0xF0 ? 4 : 1; return k < need ? got - k : got; } return got; };
const STORE_SHAPE = (v) => Array.isArray(v) && v.every((j) => j != null);
const PARKED_NO_START = 'it ended out of memory and is parked — raise its bound (vibespace-job memory), then start it';   // B-cac2 r2: a park is never undone by an asked start   // jobs.json: a list of records (a null entry is torn)
// B-2204: a recovered skeleton is the person's alone — one the release wrote with view 'all' is read back owner-less, view 'session'
const skeletonAccess = (j) => { if (LS.isSkeleton(j)) { j.owner = {}; j.access = { view: 'session', control: 'session' }; } return j; };
const LS = require('./job-logs-sweep.js'); // lane job-logs-sweep: what a record no longer lists leaves data/job-logs after 14 days — every removal under job-logs off the main thread

// _-prefixed keys are runtime-only (raw tokens, cursors) — never persisted
const storeBytes = (obj) => JSON.stringify(obj, (k, v) => (k.startsWith('_') ? undefined : v), 1);
/** B-b14a: a promise bounded to `ms` — past it the answer is null (the read itself runs on; its answer is not used) */
const withinMs = (p, ms) => new Promise((resolve, reject) => { const t = setTimeout(() => resolve(null), ms); t.unref?.(); Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); }); });
/** The per-conversation notification cap (30): the oldest UNCLAIMED entries fall off; an entry stamped `ho` is being
 *  handed over and leaves by that hand-over's own drain (channel-jump verify r4 — the ladder's store has the same
 *  rule, conversation-deliver `capUnclaimed`). The store may exceed the cap by the claimed count while one is in flight. */
// THE FOR-YOU DEP, OFF THE OBJECT GRAPH (lane job-notify-user r6, accept-r5 unverified 2): the store's dep lives HERE — a
// module WeakMap keyed by the engine — never on the engine or on `this.d`: r5 kept it on `this._forYouDep` and made `this.d`
// an Object.create(deps), so `Object.getPrototypeOf(this.d).notifyUser` reached the raw dep with no journal line. The ONE
// set is the constructor's, the ONE get is _forYou's (test-architecture §93 THE DOOR CENSUS).
const FOR_YOU_DEPS = new WeakMap();
const PRESSED_AT = new WeakMap();   // row B-aaf5: who pressed a Start → when: it may be told of the refusal after its conversation's id has changed (_pressersNow)
/** the engine's view of its deps: every dep read LIVE off `deps` (a wiring or a suite sets one after the engine is built),
 *  the For-you dep answered by the stray door — and NO road back to `deps` (no prototype link, no own copy of notifyUser:
 *  a Proxy's target and handler are unreachable). A write lands on the view (a suite's stub shadows a dep, as before). */
function depsView(deps, own) {
  const mine = Object.assign(Object.create(null), own);
  return new Proxy(mine, {
    get: (t, k) => (k in t ? t[k] : k === 'notifyUser' ? undefined : deps[k]),
    has: (t, k) => k in t || (k !== 'notifyUser' && k in deps),
  });
}
/** the frame that called `fn` (V8 call sites) — `src/jobs.js:1345 _finalizeRun` — for the stray door's log line */
function callerOf(fn) {
  const keep = Error.prepareStackTrace, lim = Error.stackTraceLimit;
  try {
    Error.stackTraceLimit = 1; Error.prepareStackTrace = (_, cs) => cs;
    const o = {}; Error.captureStackTrace(o, fn);
    const c = Array.isArray(o.stack) ? o.stack[0] : null; if (!c) return 'a caller with no frame of its own';
    const f = String(c.getFileName() || ''), abs = f.startsWith('file://') ? require('url').fileURLToPath(f) : f;
    return `${abs ? path.relative(path.join(__dirname, '..'), abs) : '(no file)'}:${c.getLineNumber()}${c.getFunctionName() ? ' ' + c.getFunctionName() : ''}`;
  } catch { return 'a caller the engine cannot name'; } finally { Error.prepareStackTrace = keep; Error.stackTraceLimit = lim; }
}
const NOTIF_STASH_CAP = 30;
const FLOOR_DROP_WINDOW_MS = 60 * 60 * 1000;   // verify r4: a floor witness from the future is dropped once; a second within this window is re-based (the clock keeps going back)
/** B-dfb4 (the product decision, notify-retry verify r4): an eviction is SAID to the owner — a For-you notice (origin
 *  jobs) at most once per conversation per this window; every eviction is still journaled. */
const DROP_NOTICE_EVERY_MS = 60 * 60 * 1000;
function capUnclaimedNotifs(q) {
  // the cap counts the UNCLAIMED entries (when every slot is claimed, a newcomer is the only unclaimed one — a
  // cap over the whole store would evict exactly the entry that just arrived); the oldest unclaimed fall off
  // A MAY-HAVE-LANDED COPY GIVES WAY FIRST (notify-retry verify r3, reproduced on the ladder's twin: a possible repeat
  // handed over from the retry park evicted a certain miss) — the dropped entries are returned so the log names them
  let over = q.filter((e) => !(e && e.ho)).length - NOTIF_STASH_CAP;
  const dropped = [];
  if (over <= 0) return dropped;
  for (const pass of [(e) => !!(e.held && e.held.maybeDelivered) && !e.urgent, (e) => !e.urgent, () => true]) {   // row B-8c64: nothing urgent falls off while an ordinary one can
    for (let i = 0; i < q.length && over > 0;) {
      if (!q[i] || q[i].ho || !pass(q[i])) { i++; continue; }
      dropped.push(...q.splice(i, 1)); over--;
    }
  }
  return dropped;
}
function readStarttime(pid) { return PI.starttimeOf(pid) || 0; } // B-1cc6: the ONE reader is src/proc-identity.js
const LISTEN_READ_MS = 30_000; // lane artifacts-services: a running job's listening ports, re-read at most this often (the sweep's tick)
function bootId() { return PI.bootIdOf(); }
// jobs must never inherit ambient vendor credentials or server config
// (§ban-safety structural leg). B-6be2: the credential half is DERIVED — every
// harness descriptor's `creds.*EnvVar(s)` + the vendor CLIs' own login names
// (src/harness-env.js credentialEnvNames, the one list the agent door shares),
// never typed here; a job's own env/secrets (`extra`) are laid on after and win.
function jobEnv(extra = {}, base = process.env) {
  const env = { ...base };
  const credentials = new Set(credentialEnvNames(harnessList()));
  for (const k of Object.keys(env)) {
    if (/^(VIBESPACE_|npm_|CLAUDE_CODE_)/.test(k)) delete env[k];
    if (['PORT', 'HOST', 'NODE_ENV', 'NODE_OPTIONS'].includes(k) || credentials.has(k)) delete env[k];
  }
  return { ...env, ...extra };
}
/** THE RUN'S ENV (B-ba47's follow-up, 主开发 r979/r985): the owner's OWN words (`own`: the job's cmd.env, the heap it names) and
 *  the hub's additions (`handed`: its id, run, token, route, the vault plan's names, the bin PATH) over jobEnv's stripped base —
 *  marked VIBESPACE_HANDED with exactly what the hub added over the owner's words, so a suite the job runs drops those and keeps
 *  the owner's own. PURE over its inputs. */
function jobRunEnv({ own = {}, handed = {}, base = process.env } = {}) {
  return withHandedMark(jobEnv({ ...own, ...handed }, base), jobEnv(own, base), { familyToo: false });
}
// THE WRAPPER'S OWN ENV IS BUILT, NEVER INHERITED (lane job-spec-off-argv, 2026-10-20): the wrapper reads its spec file
// and hands spec.env to the job — nothing of the server's env is its to carry (measured: it runs on an EMPTY env; a bare
// argv[0] resolves through spec.env's PATH). An allowlist, not jobEnv's denylist. serviceEnv when it lands.
const WRAPPER_ENV_KEEP = Object.freeze(['PATH', 'HOME', 'LANG', 'TMPDIR']);
function wrapperEnv(jobId, base = process.env) {
  const env = {};
  for (const k of WRAPPER_ENV_KEEP) if (typeof base[k] === 'string' && base[k]) env[k] = base[k];
  env.VIBESPACE_JOB_ID = String(jobId);
  return env;
}
// THE WRAPPER'S PROTOCOL (lane job-wrapper-update-window, fb-7f7be1e24e): the server SAYS which one it speaks — an update
// writes the new data/bin/job-wrapper.js minutes before it restarts the server, and this process spawns whatever is on
// disk. Equal to the wrapper's own PROTO (test-jobs-engine §12 pins the pair): bump BOTH when the spec's road changes.
// A wrapper that does not speak it never starts the job and says so (exit.json reason update_window) — _finalizeRun.
// 3 (lane vault-job-road): a job's vault values ride the wrapper's fd 3 as ONE frame (src/vault-job.js) — the spec names them
const WRAPPER_PROTO = 3;
// B-91aa's remainder (主开发 r4525 / r4591) — A JOB'S START NO LONGER FORKS THE HUB'S MAIN PROCESS: the bounds, NAMED (law 1). The
// starter's answer (its pid at the spawn) within JOB_START_ANSWER_MS (+ the starter's own guards: under the CLI's 30 s write budget,
// so a person's press is answered); a run whose wrapper wrote no pid record within START_LOOK_MS of its start is a FAILED START (the
// release left it «up» with no process until the next restart); a wrapper that shows up after its start was failed is looked for
// LATE_LOOK_MS — and stopped by its own stamp
const JOB_START_ANSWER_MS = 15000;
// B-574d family (4) (主开发 r11620): a start's answer bound where the writer names no deadline (a suite's stand-in) — a pod's third of its grace
const START_BOUND_MS = 10000;
// B-8e39 (主开发 r11620 (3) / r11752): WHERE THIS MACHINE CANNOT SAY WHEN A PROCESS STARTED (no /proc, and the listing B-0bd4 U1
// recorded for that road answers nothing) a job's start is refused BY NAME, no run made — every run would read ended at its first tick
// and no stop could name its process. A person's words (M4: what is missing, what to do; never an internal name) — the panel words
// its code (no-identity) in the reader's language
const NO_IDENTITY_WORDS = 'not started: this machine does not tell VibeSpace when a program started, and without that VibeSpace could not stop this job safely — nothing was started. Run the job on a machine that tells it (any Linux machine does)';
const IDENTITY_WAIT_WORDS = 'waiting: VibeSpace is still checking that this machine tells it when a program started — the job starts once it has';
// B-8e39 (r11763 (2); ALSO CURED): A WAIT's SENTENCE BY WHAT IT WAITS FOR — the agent's (the snapshot's waitWords, a press's `after`).
// VJ.waitWords knows the vault's two alone: a job waiting for its storage (or for the identity) was told to unlock the vault
const STORAGE_WAIT_WORDS = 'the job waits for its folder\'s storage (a wait, never a failure) and starts by itself once the storage is back';
const waitWordsOf = (why) => (why === 'identity' ? IDENTITY_WAIT_WORDS : why === 'storage' ? STORAGE_WAIT_WORDS : VJ.waitWords(why));
// 主开发 r12779 F-B: where there is no process file system — the pass's ONE listing's bound; the margin a stamp must be older than its
// listing's ask by to be judged «gone» from it (C2: the wrapper's clock and the hub's are this machine's one wall clock — a step's margin);
// a probe that FAILED is asked again at most this often (t3: never kept for the engine's life)
const LISTING_MS = 3000, LISTING_AGE_MS = 2000, ID_RETRY_MS = 60000;
// r12854 R3: a pass's listing SETTLES by itself this long after its bound, whatever its child does (the child itself ends at the bound: SIGKILL)
const LISTING_SETTLE_MS = 500;
const monoNow = () => performance.now();   // r12854 R4: the hub's own monotonic clock (no wall-clock step turns an order read on it)
const WRAPPER_NO_IDENTITY_WORDS = 'this machine did not tell when its wrapper started, and without that VibeSpace could not stop this job safely — nothing was started';
const IDENTITY_RETRY_WORDS = 'waiting: VibeSpace could not yet check that this machine tells it when a program started (the check did not answer) — it checks again by itself about once a minute, and the job starts once it can';
const START_PART = Symbol('the start part of a reply');   // 主开发 r12779 s5: the keys of a reply's start part, recorded by its ONE maker (_startReply) on the part itself — never a second list
const boundWords = (ms) => (ms >= 1000 ? `${Math.round(ms / 1000)} s` : `${ms} ms`);   // a bound in a person's words (a suite's placed one is under a second)
const START_LOOK_MS = 60000;
const SPEC_REFUSED = new Set(['EEXIST', 'EFOLDER', 'EFOLDERMODE']);   // 主开发 r9665: a spec's write the store writer refuses FOR GOOD — the start refused by name
/** 主开发 r9665 (B-574d unit 2, line 5): A RUN's CLOCK IS ITS SPAWN — the moment its wrapper is asked to start (the starter's ask, a
 *  vault job's own spawn), stamped `run.spawnedAt`; never its stamp `startedAt` (the run's NAME: its folder, its mark). A child spawned at
 *  its spec's landing starts after that stamp — a landing's wait never comes off a task's time limit, never reads as a start that wrote
 *  nothing, never counts as a service's uptime. A run not spawned yet (its spec waiting for the disk) has no clock: null. A run an older
 *  release recorded (no spawnedAt) keeps its stamp */
const spawnOf = (run) => M.ranFromOf(run);   // 主开发 r10129 (R6): THE run's clock is the model's one rule (src/job-model.js ranFromOf)
const LATE_LOOK_MS = 10 * 60000;
const JOB_CPU_WEIGHT = 33;   // B-f494: a lowered job's scope CPUWeight — nice +5's share of nice 0's (335 / 1024 × systemd's default 100)
// how long after the wrapper changed on disk a mismatch is still the update's window (its restart is on the way: 45 s
// measured on the owner's hub; an install + build bounded at minutes) — past it, the install itself is broken: a fault
const UPDATE_WINDOW_MS = 15 * 60 * 1000;
const WAKE_GRANT_LAND_MS = 20_000;   // lane lg-store-writes: the wake grant door's wait for its landing (off the loop), the writer's own bound
/** THE ORDER of the grant's door (主开发's must of 2026-11-20 08:50Z, round wpmw57sta): acts on ONE job's grant are ONE AT A TIME — a
 *  second act on a job whose act still waits for its landing is refused BY NAME before anything is applied (never applied on top of
 *  an unlanded value, never «already as asked» from one), and so is any act while the jobs file's last landing has not come within
 *  its bound (the storage behind: the common stalled case never enters the window) */
const WAKE_GRANT_BUSY = 'a change of this grant is still waiting for the storage — this one was not made; ask again once that one answers';
const WAKE_GRANT_BEHIND = 'the storage has not taken the last change of the jobs yet — nothing was changed; ask again once it answers';
const WAKE_GRANT_NOT_LANDED = 'the storage did not take it in time — nothing was changed (it was put back; if the storage takes it late, the panel shows what holds); ask again once it answers';
const WAKE_GRANT_NOT_GIVEN_BACK = 'the storage did not take it in time (if it takes it late, the panel shows what holds)';   // a give-back's: what it found stands
const now = () => Date.now();
/** B-8228: a slot's time of day in the hub's own zone (the zone a cron schedule is read in) — «18:00» */
const clockOf = (ms) => { if (!Number.isFinite(ms)) return 'its time'; const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** B-f576 (主开发 r17004): A ONE-TIME SCHEDULE WHOSE TIME IS PAST HAS NO NEXT ONE (nextFire answers null for good): 'due' — its fire still waits for the
 *  tick (wanted up, its slot standing); 'over' — it never fires (again); null — no one-time schedule, or its time is to come */
const oneTimeOver = (job) => { const s = job.kind === 'cron' && job.schedule; if (!s || !s.at || M.nextFire(s, now()) !== null) return null; return job.desiredUp && job.nextFireAt != null ? 'due' : 'over'; };
/** B-8228: why a slot was skipped, as its catch-up says it */
const SKIP_WHY = Object.freeze({ alive: 'its previous run was still running', failed: 'its fire failed', budget: 'the memory budget refused its run', unread: 'its run\'s process record could not be read' });
/** B-8228 round r5814 (MUST 1): A PERSON IS TOLD OF A LOSS ONCE, NOT AT ITS EVERY RETURN — a schedule's skip is said once a DAY per
 *  cause (the rest counted on the job's own record, `skipSaid`; a delivered fire does not end it), or again once a person or an agent
 *  acts on the job (a Stop, a start again) */
const LOSS_SAY_MS = 24 * 3600e3;
/** B-8228 (the round's should): a skipped slot is folded into its regular one when that one is this near — a restart just before
 *  it gives ONE fire, never a catch-up and then the regular fire beside its run */
const CATCH_UP_NEAR_MS = 15 * 60e3;
/** 主开发 r17825: A REMINDER SAID LATER THAN THIS BEHIND ITS SLOT (its slot's landing refused for a while, or caught up at a start) says when it was due, in its own words */
const LATE_SAY_MS = 5 * 60e3;
/** a slot's time of day as clockOf says it, its date before it once that is another day */
const dueOf = (ms) => { const d = new Date(ms); return !Number.isFinite(ms) || d.toDateString() === new Date(now()).toDateString() ? clockOf(ms) : `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${clockOf(ms)}`; };
const rid = () => 'jb-' + crypto.randomBytes(4).toString('hex');
// triage archive (design §13): newest ARCHIVE_CAP records kept; the sweep runs at the first pass (row B-1ec1 slice A, 主开发 r14283:
// none at the boot) and every ARCHIVE_SWEEP_MS on the engine's existing 5 s tick
const ARCHIVE_CAP = 2000;
const LOGS_REST_FACTOR = 10; // lane job-logs-sweep r2: a pass rests ≥ 10× its own time (the storage's duty ≤ ~9 %)
const LOGS_RETRY_MS = 300_000; // lane job-logs-sweep: a failed pass inside an open catch-up is retried after 5 min (a held remover, a storage that did not answer)
const LOGS_OWED_MAX = 5000; // lane job-logs-sweep: whole-dir removals owed after a held / failed batch, kept in memory at most
const ARCHIVE_SWEEP_MS = 5 * 60 * 1000;
// B-360d (the owner's hub on 2.369.413: two loop holds of 1.2 and 1.4 s at the stamp read, from the collection pass — a synchronous
// open blocked on the data folder's mount): every file ask of the collection pass runs OFF the loop, ONE at a time, the whole pass
// bounded by this; what does not answer in it is UNKNOWN, and nothing is collected on an unknown
const GC_FILES_MS = 10000;
const GC_SAY_AGAIN_MS = 86400e3;   // B-360d r821 (3): a pass that cannot read says so again once a day (a long outage stays in the journal)
// A STOP'S GRACE and THE REAP'S BOUND (lane jobs-memory-bound, acceptance round 5): a stop's SIGTERM, then STOP_GRACE_MS before
// the kill step — the owner's stop, a timeout, an until-marker and a stop the sweep honors alike (the tick never cuts it short);
// a read of a scope's cgroup.procs answers within REAP_READ_MS or the run is judged without it (a busy threadpool never holds
// a judgment — the reap is retried by a later tick). Round 6: A REAP THAT DID NOT FINISH IS ALWAYS RETRIED — whoever started it
// (the boot, the sweep, a start), by every tick whatever its job's state, REAP_TRIES times; then said once and dropped
const STOP_GRACE_MS = 10_000;
const CLEAR_LATE_WALKS = 3;   // 主开发 r8475 (A): the late walks of a service's clear before its deadline (each after what it told to end has ended)
const URL_GRACE_MS = 2 * 60 * 1000, URL_CHECK_TRIES = 3, URL_CHECK_EVERY_MS = 30_000, URL_LOOK_MS = 5000, URL_RELOOK_MS = 15_000, URL_ROUNDS = 3; // B-74f5: a URL change is judged after a restart's grace (the hub's, the job's own, the vault unlock's re-publish) by looks at both addresses (≤ 3, 30 s apart, 5 s each); «the old one failed» needs two looks 15 s apart; a change not said is looked at again at the next publish read — ≤ 3 checks of one pair in a run (conclusive or not), then it leaves the record
const REAP_READ_MS = 2000;
const UNREAD_KILL_MS = 60000;
const STOP_INTENT_MS = 2000;   // 主开发 r9287 (B-574d unit 1 (d)): a stop's intent on disk before its SIGTERM — at most this long; then the signal goes all the same, said   // 主开发 r9134: an ENDED run's scope whose listing stays unread this long past its first unread pass is killed all the same
// 主开发 r12408 / r12417 / r12425 (THE STOP AT ITS INTENT's BOUND, a required follow on the train): where the intent misses its bound the
// group's signal goes all the same — and the wrapper, finding no intent on disk, told every member again (two tellings). At the bound,
// on the group branch, the engine first WRITES THE STOP's WORD in a MEMORY file system, then makes the group's signal, in one
// synchronous run: the wrapper's listener finds the word whatever thread takes the signal (no order between two signals is assumed).
// The place: a folder of this hub's own under /dev/shm, its kind PROVEN memory (statfs) before any write — the coordinator's named
// exception to «nothing synchronous on the loop» (a few bytes to memory, never a disk)
const STOP_WORD_ROOT = '/dev/shm';
const MEMORY_FS = new Set([0x01021994, 0x858458f6]);   // tmpfs, ramfs — the kernel's own magic numbers (statfs f_type)
const SPILL_REREAD_MS = 30000;   // 主开发 r9667 (2): a clear's read of a history that did not answer is tried again this often, until it answers
const SPILL_ANSWER_MS = 20000;   // 主开发 r9404 / r9488 (5): a clear's answer waits for its rewrite of the history at most this long, counted from the clear's own call (inside the CLI's 30 s) — the rewrite itself is never abandoned
const REAP_TRIES = 12;
// THE LADDER's last rung (round 7): a wrapper still there WEDGE_MS after its scope was killed is killed with its group
const WEDGE_MS = 3000;
const CLEAR_SHAPE_ASKS = 4;   // B-6eab: the shape asks one clear of a run's kept processes makes at most (each a child of the walk)
const KILL_ACT_MS = 3000;
const KILL_ACT_SETTLE_MS = 100;   // B-6eab (c): an act's shape asks end this much inside its bound — its judge and its signals after them, so the act is done before its bound (a press's answer waits to the bound)   // B-6eab (主开发 r11363 (c)): a kill act's ONE bound, counted from its start — the shapes it judges by are asked off the loop within it; a press is answered within it
const KILL_RECORD_MS = 500, KILL_LEFT_MAX = 256, KILL_LOOK_MS = 100;   // B-dc30: how long a kill's signal waits for its record's landing at most; how many processes that record names; how long all of a start's looks at such records take together (the hub's loop). (Why a kill that names no grace went: somebody forced it, M.forcedBy)
const SHAPE_AGAIN_MS = 100, SHAPE_AGAIN_MAX_MS = 500, SHAPE_ROOM_MS = 200;   // B-54fd (主开发 r16510): the pause before what an act could not judge is asked about again — doubled each time up to the larger one; no ask is begun with less than the last of the act's bound left (its child needs a start)
const SHAPE_TREES = 32, SHAPE_TREES_MS = 100;   // B-54fd: how many of what it left have what they started listed at each of those asks, and the time all of that takes at most or so (the hub's loop): past it «read only in part» is said
const SHAPES_KEPT = 4096;   // B-6eab: shapes kept by number and start (live only, never saved; the oldest go first)
const SHAPE_CUT_MS = 50;   // B-6eab's follow (主开发 r11626 K5): a shape ask's child is cut this much before its caller's bound — what it handed before the cut arrives inside it
// B-2c5c, round wwa7r2uc1 (THE MAIN DOOR): the words of a stop refused because the job's main process IS this hub
const REC_NAMES = new Set(['pid.json', 'bound.json', 'exit.json', 'stopping.json']);   // row B-1ec1 slice A: the run's records kept in memory; slice B (主开发 r14412): its exit and stopping records read on the same line
const recWhole = (name, v) => name === 'bound.json' || (name === 'pid.json' && Number(v && v.pid) > 1 && (Number(v.starttime) > 0 || !!(v && v.lstart)));   // slice B: an exit record is kept only by the gone rule (_recRead), a stopping record never
const recHeld = (k) => !!k && ((k.state === 'data' && !k.notWhole) || !!k.final);   // 主开发 r14210 M3: KEPT is a whole record (or S3's final absent); a stamp that parses is still answered as data
const REC_UNANSWERED = new Set(['not read yet', 'ETIMEDOUT', 'EWAITED', 'ELINE']);   // r14210 M2: NOT ANSWERED — not read yet, the read's bound, the wait's bound, the line full
const recWaits = (a) => !!a && a.state === 'unreadable' && !!a.waiting;
// row B-1ec1 slice B's second follow (主开发 r14484 (4)): a record's WAIT CODES worded as slice A's not-read lines word them — the bound's, the
// line's own wait, the line full; any other code as it is
const recWaitWords = (code) => (code === 'ETIMEDOUT' || code === 'not read yet' ? 'this machine\'s data folder has not answered' : code === 'EWAITED' ? 'it waited on a record read that has not returned' : code === 'ELINE' ? 'the records\' line was full' : String(code || 'unreadable'));
const skeletonOf = (id) => ({ id, kind: 'task', name: id, state: 'unverified', note: LS.RECOVERED_NOTE, owner: {}, access: { view: 'session', control: 'session' }, runs: [] });   // row B-1ec1 slice C: a torn store's skeleton built at the archive's whole answer (B-2204's shape, as the load builds it)
const REC_WAIT_DOUBT = 'its process record has not been read yet';   // r14222 e: _runDoubt's words for a record not answered — never a saved doubt   // an ANSWERED failure (torn bytes, an errno not absent) is no wait: the base's own road   // a stamp with a start (or its listing's start text)
const HUB_MAIN_WORDS = 'this job is the running VibeSpace: it is not stopped here';
/** 主开发 r15427 / r15478 (P2): THE WORDS OF A STOP STILL OWED — its soft signal was asked and did not go. One sentence for the row, the
 *  reply, the journal and the run's log: what is owed, why, how often it was tried, and what a person can do (both presses read the same
 *  list: where it never answers, neither can name the process — said, never promised) */
const TERM_OWED_WHY = { list: 'this machine\'s list of programs does not answer for it', unread: 'its process could not be read just now', record: 'its process record has not been read yet', refused: 'this machine refused the signal', nokill: 'this machine cannot kill the job\'s processes in one step (an older system), so VibeSpace kills them another way a few seconds after the first try' };
const TERM_OWED_CAUSE = { stop: 'the stop is owed', force: 'the forced stop is owed', limit: 'its time limit passed and could not be enforced', until: 'its until-marker was seen and the job could not be ended' };
// 主开发 r15508 (g): A SIGNAL THIS MACHINE REFUSES is asked at every pass for its first OWED_TRIES_FAST looks (a minute of passes), then once in
// OWED_REST_MS — each such try walks the job's process tree on the loop; a list or a stat that does not answer keeps the pass's own pace (one read).
// (f): a time limit still owed OWED_TELL_MS after its first try is told to the job's owner conversation, once
const OWED_TRIES_FAST = 12, OWED_REST_MS = 60000, OWED_TELL_MS = 3600000;
const termOwedWords = (o) => {
  const looks = `looked at ${o.tries} time${o.tries === 1 ? '' : 's'} so far`, again = o.cause === 'stop' || o.cause === 'force';
  return `${TERM_OWED_CAUSE[o.cause]}: no ${o.cause === 'force' ? 'kill' : 'stop'} signal has been sent — ${TERM_OWED_WHY[o.why]}. ${o.removed ? `VibeSpace goes on trying by itself (${looks}); the job's record is removed, so there is no row left to press`
    : `VibeSpace tries again by itself (${looks}); ${o.cause === 'force' ? 'force the stop again to try at once' : o.cause === 'stop' ? 'press Stop again to try at once, or force the stop' : 'press Stop, or force the stop, to try at once'}`}${o.why === 'list' ? ' (a forced stop reads that same list: where it never answers, the job is ended by hand on that machine)' : ''}${again ? '. A VibeSpace restart before then forgets this stop' : ''}`;
};
const HUB_UNREAD_RECORD_WORDS = 'VibeSpace could not tell whether this job holds the running VibeSpace (its process record has not been read yet): it is not stopped here';   // row B-1ec1 slice A
const HUB_UNREAD_WORDS = 'VibeSpace could not tell whether this job holds the running VibeSpace (this machine did not list its processes): it is not stopped here';   // 主开发 r13809: the main door where its read did not answer
// B-2c5c (主开发 01:57Z): the errnos of a scope list that no longer EXISTS — read as an EMPTY scope (data/bin/job-wrapper.js holds the same set)
const GONE_LIST = new Set(['ENOENT', 'ENOTDIR', 'ENODEV']);
const pause = (ms) => new Promise((res) => setTimeout(res, ms));
// B-6721: the held kinds a stash entry is OWED A WAKE for (wakeOwed): the conversation was NOT RUNNING, or the 30 s floor held it —
// never 'not-reachable' (an agent alive that did not take it: the retry park's bound already spent; its may-have-landed copies too)
const WAKE_OWED_KINDS = ['not-running', 'rate-floor', 'hub-stopping', 'machine-away'];   // B-2566's remainder: a paired machine that cannot be reached — handed over once it replies
const FOLLOW_WAKE_MS = 24 * 3600 * 1000;   // 主开发 r16360 (C2): a notice older than this as it follows its conversation to another id (_noticeMoves) is owed no wake by that
/** the typed held record for a stash entry, from the ladder's own answer */
function heldOf(r, reason) {
  const kind = M.heldKind(r, reason);
  const out = { kind };
  if (r && r.phase) out.phase = String(r.phase);                       // lane notify-retry: the attempt's facts ride the held record
  if (r && (r.busy === true || r.busy === false)) out.busy = r.busy;
  if (kind === 'machine-away' && r) { if (r.hostId) out.hostId = String(r.hostId).slice(0, 80); if (Number(r.since) > 0) out.since = Number(r.since); }   // B-2566: whose machine, silent since when
  if (kind === 'spend-cap' && r) {
    if (r.why) out.why = String(r.why);
    if (r.identity && (r.identity.name || r.identity.key)) out.identity = String(r.identity.name || r.identity.key);
    if (Number.isFinite(Number(r.cap))) out.cap = Number(r.cap);
    if (Number(r.retryAfter) > 0) out.retryAfter = Number(r.retryAfter);
    if (r.capUnset === true) out.capUnset = true;   // B-0a33 (3): an empty cap, said as itself (never «ceiling (0)»)
  }
  if (DW.sentUnanswered(r)) { out.maybeDelivered = true; out.unanswered = true; }   // the job's own FIRST post went and was never answered for: it may have been read (noteUnanswered's mark)
  return out;
}
// newest first: by the archive instant, then by the terminal instant — one
// sweep archives many records at ONE archivedAt, and the cap must still keep
// the newest of them deterministically
const archiveOrder = (a, b) => ((b.archivedAt || 0) - (a.archivedAt || 0)) || (M.terminalAt(b) - M.terminalAt(a)) || String(b.id).localeCompare(String(a.id));

// r3287: the words of a service's removal refused while the list of forwards cannot be read (the card says them in the reader's language)
const RM_PORTS_HELD = "not removed: the list of forwards could not be read, so this service's public address could not be taken down — stop it now; remove it once the list of forwards reads";
const RM_PORTS_HELD_STOPPED = "stopped, not removed: the list of forwards could not be read, so this service's public address could not be taken down yet — remove it once the list of forwards reads";   // r3327: a stopped (or archived) service

class JobManager {
  /** deps: { dataDir, broadcast(type,payload), notifyUser({words,fact,urgency,jobId,jobName,ownerCid})→{ok,why?}, log,
   *          deliverToConversation?(cid,text)→Promise<{ok,peerName?,reason?}>,   // 2.344.0 peer-message lane
   *          groupNotifyFor?(job)→true|false|null, notifyGlobal?()→bool }        // toggle resolution */
  constructor(deps) {
    // B-7ca1 (its read r2, S1): a hub started INSIDE a job inherited that job's run mark — it never hands it on (a daemon the hub
    // double-forks, re-parented outside the job's group, would read as that run's escapee and end with the job's stop).
    // B-2c5c (5): nor ANY name that job's spawn handed it — its id (VIBESPACE_JOB_ID: a vibespace-job with no id speaks as that
    // job), its bearer (VIBESPACE_JOB_TOKEN), its directory: every child the hub starts on its OWN env (the spawn-env census's
    // raw rows: a probe, a module's default when its caller hands none) took them. The builders (agentEnv / daemonEnv / serviceEnv / jobEnv / wrapperEnv)
    // drop every VIBESPACE_* outside their keep sets, so no conversation took them. The hub reads none of them (its own knobs are
    // VIBESPACE_JOBS_*, plural); each job it starts is handed its own at its spawn
    // r2271: the drop itself now runs at the hub's BOOT, in the one act that drops what a parent handed (src/server/throwaway-root.js
    // dropHandedAtBoot, called by src/server/runtime-boot.js before this engine or any child exists)
    // THE ONE FOR-YOU DOOR, at run time too (lane job-notify-user r4, accept-r3 unverified 0): the For-you store's dep is held
    // HERE and reached through _forYou alone; `this.d.notifyUser` is the STRAY door — a filing that skipped _forYou (a merge
    // that kept an older direct call) still reaches the store with its own shape, and the store's verdict is JOURNALED on
    // the job it names (r3: the wiring dropped its `text`, the store refused «i18n.text needs a key» into a swallowed catch —
    // 0 items, no line, poll silent). test-architecture §93 names every line that reaches the dep (THE DOOR CENSUS) in every
    // file that can hold it (src/, server.js, data/bin) and every scope — r5: this ONE line is the constructor's whole share
    // (r4 exempted the whole constructor: a closure made here over deps.notifyUser was a second door the census never saw).
    // r6: the dep is held OFF the object graph (FOR_YOU_DEPS) and `this.d` has no road back to `deps` (depsView)
    FOR_YOU_DEPS.set(this, typeof deps.notifyUser === 'function' ? deps.notifyUser : null);
    const stray = (a) => this._forYouStray(a, callerOf(stray));
    this.d = depsView(deps, { notifyUser: stray });
    this._labelMemo = new Map();   // name → its belted label (the belt reads the vault; a list snapshot asks for every name)
    this.file = path.join(deps.dataDir, 'jobs.json');
    this.notifsFile = path.join(deps.dataDir, 'job-notifications.json');
    this.logsDir = path.join(deps.dataDir, 'job-logs');
    // lane job-logs-sweep: THE CATCH-UP's record ({catchUp, last}) — read by the first pass's worker (never on this thread),
    // written through the store writer (paced); null = not read yet. _logsRm = THE remover (src/job-logs-sweep.js), made on use
    this.logsSweepFile = path.join(deps.dataDir, 'jobs-logs-sweep.json');
    this._logsState = null; this._logsRm = null; this._logsPassP = null; this._logsGapT = null; this._logsStopped = false;
    this._logsGone = new Map();   // id → the ✕'s removal in flight (deleted when it settles) — logsGone() answers the person after the disk
    // round 2 law 1: a records read that FAILED without leaving a set-aside file (an I/O error, a rename that failed) — the pass
    // removes nothing those records could name in THIS process; the worker re-reads the file at every pass (a read that then
    // succeeds keeps its records in the keep set by itself). The durable fact is the set-aside file (worker: setAside).
    this._logsUnread = { store: null, archive: null };
    // round 4 §1: a failed read with NOTHING set aside — {error, at} until the store's note is ON DISK: THE PASS HOLDS meanwhile (before
    // the owed removals and before the walk), for the life of this process if the note never lands; the remover's child writes it
    this._logsNoteOwed = { store: null, archive: null }; this._logsNoteP = null; this._logsUnnotedSaid = new Set();
    // B-f276: a store whose read FAILED (or whose torn bytes could not be set aside) — {code, why, at} while unread; nothing writes it
    this._unread = { store: null, archive: null }; this._unreadT = { store: null, archive: null }; this._unreadTries = { store: 0, archive: 0 }; this._unreadSaid = { store: false, archive: false }; this._unreadStopped = false;
    // cure r1 (主开发 00:40Z): one read again in flight a store, bounded; the note THIS process wrote and the items its hold filed — lifted when a read answers
    this._unreadP = { store: null, archive: null }; this._unreadSlow = { store: 0, archive: 0 }; this._unreadNoteAt = { store: null, archive: null }; this._unreadLiftedOwed = { store: null, archive: null }; this._unreadItems = { store: [], archive: [] };   // cure 2: _unreadLiftedOwed — a failure's note still being written when a read again ended it
    this._unreadMissingAt = { store: 0, archive: 0 }; this._unreadGoneOwed = { store: null, archive: null };   // cure 3: «missing» read once more; a gone failure's note
    this._logsSaidNow = new Set();   // set-aside files whose item was filed in this process, merged into the record's `heldSaid`
    this._logsHeldSaid = '';         // the journal's last HELD line (said once per process per set of files)
    this._logsOwed = new Set();   // ids whose whole-dir removal the storage did not do (held / failed) — re-sent before every pass; ≤ LOGS_OWED_MAX, a restart forgets them (the law's pass takes them 14 days after their newest file)
    this.lockFile = path.join(deps.dataDir, 'jobs.lock');
    // TRIAGE ARCHIVE (design §13): terminal one-shots leave jobs.json for
    // this append-only array (newest first, capped at ARCHIVE_CAP). Loaded
    // LAZILY — the boot sweep and the first read-through both go through
    // _loadArchive(); nothing else touches the file.
    this.archiveFile = path.join(deps.dataDir, 'jobs-archive.json');
    this.archive = null;          // null = not loaded yet
    // B-0248 step 3 (lane bl-loop-b, 主开发 r1478/r1506): the archive goes to THE STORE WRITER — `_archivePending` is the one handed and
    // not landed yet (the BUILDERS' base: the next sweep, a clear, a removal); `archive` is what LANDED (every reader's)
    this._archivePending = null; this._archiveSeq = 0; this._archiveLandedSeq = 0; this._archiveHandedIds = new Set(); this._archiveTakingOut = new Set(); this._archiveDisarmed = false; this._archiveOwedSaid = false;
    this._lastArchiveSweep = 0;   // the 5-min cadence rides the 5 s _sweep tick — no second timer
    this._sweepRun = null; this._sweepSkips = 0; // ONE JUDGE PER RUN END (round 5): a pass in flight is never entered twice
    this._reapLater = new Map();  // run → {job, tries}: a reap that did not finish (round 6: whoever started it) — retried by every tick
    this.jobs = new Map();
    this._grantActs = new Map();   // job id → { act, on }: the ONE act waiting on that job's grant for its landing (the door's order — one at a time; the judge reads a SET in it as not yet made)
    this._grantSaid = new WeakMap(); this._grantSeq = 0;   // job → which word on its grant was the last (a give-back asks whether anybody spoke of it since; this process's own memory)
    this.readOnly = false;
    this.ready = false;
    this.events = [];            // ring of {ts, jobId, name, what, verb, alarm?} for injection — read ADDRESSED (updatesFor)
    this.pendingNotifs = new Map(); // conversationId → [{jobId, jobName, text, ts, urgency}] — OFFLINE stash, drained at resume injection
    // the B-f276 remainder, store (5) cure (主开发 02:33Z (2)): notices the file gave while the job records were HELD (none to judge a clear
    // by) — they wait for the records' first whole read (never delivered with a cleared job's old words); in memory, never in the file
    this._unjudged = new WeakSet();
    // B-54b7 (主开发 r519, shape B): a stash copy this store TOOK from the delivery ladder (a fall, the judge's held line) → { go: the step
    // that lets the ladder's copy leave msg-retry.json (null until the ladder hands it), held: taken while job-notifications.json was held }.
    // A copy taken while held is invisible to every delivery door until its OWN step ran — at the lift's landing, never at the lift's start
    // (one deliverable copy at any instant); its leaving the stash first (the cap, a drop) runs the step at once
    this._unlanded = new Map();
    this.waiters = new Map();    // jobId → [{resolve, timer}] (poll --wait)
    this.ansWaiters = new Map(); // jobId → [{resolve, timer}]
    this._timers = [];
    this._dirty = false;
    // B-574d (lane lg-store-writes): AN ENGINE THAT HAS NOT READ ITS FILES WRITES NEITHER. The hub makes it at its start and reads them 1.5 s
    // after it listens (jobs-wiring initAfterListen; `readsLater`), and the delivery's own timers run before: a parked notice that fell, a
    // hand-over put back, saved EMPTY maps over every job record and every waiting notice. Until its first read both files are HELD by the
    // law a file that cannot be read already has (B-f276): nothing is written over them, a missing record is unknown, what arrives waits in
    // memory and joins the file's own at the read. A lock that cannot be read, or an init that failed, keeps that hold
    if (deps.readsLater) { const at = now(); this._unread.store = { code: 'ENOTREAD', why: 'not read yet', at, early: true }; this._notifsUnread = { code: 'ENOTREAD', why: 'not read yet', at, early: true }; }
    // THE RETRY PARK'S EVENTS (lane notify-retry, 2026-10-01): a notification the ladder parked (a transient miss on a
    // live pid) is this engine's to book — parked / attempt / delivered / fell — by the job id the park's meta names
    if (typeof deps.onRetry === 'function') { try { deps.onRetry((ev, cid, entry, extra) => this._onRetryEvent(ev, cid, entry, extra)); } catch (e) { deps.log && deps.log('[jobs] retry events unavailable:', e.message); } }
    this._dropNoticeAt = new Map(); // conversationId → when its last "dropped at the cap" For-you notice was filed (B-dfb4: ≤ 1 per hour)
    this._notifyRate = new Map(); // conversationId → {ts, h} — engine-side floor under the CLI's own throttles; `h` = the text's DIGEST (lane-redact verify r9: the TEXT — a job's name + words — sat here per conversation, pruned only past 500, out of every clear's reach)
    this._floorDrops = new Map(); // conversationId → {at, saidAt}: when its floor witness was last DROPPED for a backward clock (verify r4: the second drop within the hour re-bases instead, said once an hour)
  }

  // ── lifecycle ───────────────────────────────────────────────────────────
  /** 主开发 r3115 (2): A REMOVER NEVER REMOVES WHAT A KEPT COPY OF TORN BYTES STILL NAMES: does a kept copy of jobs.json's torn bytes still name job `id`? (from memory; unknown ⇒ yes) — the browser
   *  keeper's release (browser-job-principal jobRunningIn) and the vault-job row's prune (vault-job-door memberWith) ask it first. The
   *  copies are read at the FIRST ask (not at the start: the engine's start reads nothing more — until they are read, every id is named) */
  namedByCopy(id) { return this._copies().names(String(id)); }
  /** read the kept copies now (off the loop) — the vault-job door asks it when it files a card, so the person's press is judged by them */
  readCopies() { return this._copies().warm(); }   // (round wxzvih2as: read once if never read; round wjgchwl6a (4): a promise again, settled once the read in flight ends)
  _copies() { return this.__copies || (this.__copies = HOLD.copiesOf({ file: this.file, prefix: path.basename(asideOf(this.file)).replace(/\d+$/, ''), log: (m) => { try { this.d.log(m); } catch { } } })); }
  /** row B-1ec1 slice E (主开发 r15147, r15165): THE SUITES' FORM OF THE START, ONE CALL — the same act as the hub's, each file read where the act asks for it, on
   *  the caller's own turn: a scene reads the engine in its next statement. NOTHING UNDER src/ CALLS IT (test-jobs-start-reads: a census leg) */
  init({ lockRead = null } = {}) { this._startAct({ lockRead }); }   // lockRead: the lock hold's lift (B-f276 s1126) — its answer, never a second read on the loop
  /** row B-1ec1 slice E (主开发 r15147, r15165; a name of its own, r15208: `start(job)` starts a JOB, and of two methods of one name a class keeps the later):
   *  THE HUB's START READS NOTHING OF THE DATA FOLDER ON THE LOOP. What the act asks for is gathered here first, ONE
   *  FILE AT A TIME (one pool thread held at most; a read that does not answer is waited on, said once by its name, never asked a second time beside
   *  itself), then the ONE act runs over it (_startAct). THE ORDER IS THE ACT's: the lock first (_takeLockOff: read, handed, its landing awaited, read
   *  BACK), the records only after it (_gather). UNTIL THE ACT this engine stands in the hold of a start not read yet (`early`, B-574d): nothing is written
   *  over its files, what arrives waits and joins at the read, every door says so. Only Background Work waits for a folder that does not answer: the
   *  hub serves. An engine stopped meanwhile loads nothing. Both lifts of the lock start the engine by this door too. → Promise (never rejects) */
  async startEngine({ lockRead = null } = {}) {
    this._offLoop = true;   // no read of the archive on the loop from here on (_loadArchive)
    if (!this._unread.store) { const at = now(); this._unread.store = { code: 'ENOTREAD', why: 'not read yet', at, early: true }; this._notifsUnread = { code: 'ENOTREAD', why: 'not read yet', at, early: true }; }
    let got = null;
    try {
      this._identityAnswer();   // the probe starts with the boot, beside the reads
      const lock = await this._takeLockOff(lockRead);
      if (this._unreadStopped) return;
      if (lock === false) this.readOnly = true;   // a live engine of another process holds it: this one sets nothing aside
      got = { lock };
      if (typeof lock === 'boolean') await this._gather(got);
    } catch (e) { got = { failed: e }; }
    if (this._unreadStopped) {   // stopped while it read: the bytes it had set aside already are named, as a read again's are
      const bad = got.store && got.store.pre && got.store.pre.bad;
      if (bad) this.d.log(`[jobs] ${path.basename(this.file)}: its torn bytes were set aside as ${path.basename(bad)} and the engine stopped before loading them — the next start names that file`);
      this._ctlPre = null; return;
    }
    this._startAct({ got });
    // a page that asked while it read was told «not read yet»: told now (its archive, gathered above, says no first answer of its own)
    if (this.ready) try { this.d.broadcast('jobs-updated', { reread: 'store' }); } catch { }
    this._vaultOwedDo('the end of the start');
  }
  /** row B-1ec1 slice E (主开发 r15208): THE STOPS THE VAULT DOOR OWES — an entry gone, a user name turned back to a secret, while this engine had read no record
   *  to look its jobs up in — are done once the records ARE read: at the end of the engine's start (the hub's, and the one at a lift of its lock) and at a
   *  held jobs.json's read again. Read-only, still held, or ended: owed on */
  _vaultOwedDo(at) {
    if (!this.ready || this.readOnly || this._unreadStopped || this.heldReason()) return;
    const door = this._vaultJob || this.d.vaultJob || null;
    if (door && typeof door.afterLift === 'function') try { door.afterLift(); } catch (e) { this.d.log(`[jobs] the stops the vault door owed at ${at} failed:`, e && e.message); }   // r5074 (1): entries gone while held
  }
  /** row B-1ec1 slice E: WHAT THE ACT ASKS FOR, read off the loop in the act's own order → `got.store` { a, pre }, `got.notifs` (its answer); the live runs' records
   *  in _ctlPre (each run's END read after the proof that its wrapper is gone: _unreadPrefetch). THE ARCHIVE ONLY WHERE THE ACT READS IT: a torn jobs.json
   *  (its skeletons), notices that name a job jobs.json does not hold, notices that did not read — by its own first ask (_archiveAsk: one in flight, held
   *  past the line's bound); else it is asked after the act, as ever */
  async _gather(got) {
    const stopped = () => this._unreadStopped;
    const archive = async () => { if (this.archive) return; this._archiveAsk(); if (!this.archive && !this._unread.archive && this._archiveInBound) await this._archiveInBound; };
    const owed = await this._ownWritesLanded(); if (stopped()) return;
    const read = owed ? { error: Object.assign(new Error(`the last engine's write of jobs.json is still owed (${owed}) — read again once it lands`), { code: 'EOWED' }) } : await this._startRead(this.file);
    if (stopped()) return;
    const a = SR.storeAnswer(read, { valid: STORE_SHAPE }), torn = a.state === 'corrupt';
    if (torn) { await archive(); if (stopped()) return; }
    got.store = { a, pre: torn || a.state === 'data' ? await this._unreadPrefetch('store', a, this.file, { first: true }) : null };
    // a FAILED read of the archive beside a torn store: the skeletons are built and dropped at its read again (B-ef97), as init() builds them; one that only
    // did not ANSWER yet owes them to its answer (r14721 point 3)
    if (torn && this._unread.archive && !this._unread.archive.first) got.store.pre.archivedIds = [];
    if (stopped()) return;
    const n = SR.storeAnswer(await this._startRead(this.notifsFile), { valid: NOTIFS_SHAPE });
    if (stopped()) return;
    got.notifs = n;
    if (!this.readOnly && !this.archive) {
      const held = new Set(a.state === 'data' ? a.value.filter(Boolean).map((j) => j.id) : []);
      if (n.state === 'unreadable' || n.state === 'corrupt' || (n.state === 'data' && Object.values(n.value).some((l) => Array.isArray(l) && l.some((x) => x && x.jobId && !held.has(x.jobId))))) await archive();
      if (stopped()) return;
    }
    // LAST (r15208): torn bytes leave jobs.json only once every other answer is in hand, right before the load they serve — a start that waits on the notices, or
    // ends while it waits, leaves the live file where it is
    if (torn) await this._tornAside(this.file, got.store.pre, true);
  }
  /** one file of the start, read off the loop → { text } | { error }: waited on however long its folder takes, said ONCE by name past the bound of a read again */
  async _startRead(file) {
    const ms = (this.d.unreadRetry && Number(this.d.unreadRetry.readMs) > 0) ? Number(this.d.unreadRetry.readMs) : READ_AGAIN_MS;
    const t = setTimeout(() => this.d.log(`[jobs] ${path.basename(file)}: its first read did not answer in ${Math.round(ms / 1000)} s — the storage may hang; Background Work waits for it (one read, never doubled) and starts when it answers`), ms);
    t.unref?.();
    try { return { text: await fs.promises.readFile(file, 'utf-8') }; } catch (error) { return { error }; } finally { clearTimeout(t); }
  }
  /** what an engine made again in ONE process (a suite's restart) still owes of its two files lands before they are read, as _load waits for it — awaited here; a
   *  hub's boot owes nothing. → null, or why jobs.json is still owed */
  async _ownWritesLanded() {
    try {
      const W = this._writer(), owed = [this.file, this.notifsFile].filter((f) => W.pending(f)); if (!owed.length) return null;
      await W.whenDurable(owed, { timeoutMs: this._writerBound(W) });
      return W.pending(this.file) ? 'not landed' : null;
    } catch { return null; }
  }
  /** the writer's own bound of a synchronous wait (a third of the stop's grace), for a wait that is awaited */
  _writerBound(W) { return Number.isFinite(W.graceMs) && W.graceMs > 0 ? require('./store-pace.js').syncBoundMs(W.graceMs) : 30_000; }
  /** THE START's ONE ACT — on the hub over what startEngine() gathered (`got`: no file of the data folder is read on the loop), in a suite's init() with nothing gathered
   *  (each read made where it is asked for). One body, so the two roads cannot say two things */
  _startAct({ lockRead = null, got = null } = {}) {
    // row B-1ec1 slice C (主开发 r14702): THE BOOT's FIRST TURN (the ENGINE's: init runs 1.5 s after the hub listens) — before it the boot's own reads stay synchronous (r14412 (c)); after it
    // nothing of the data folder is read on the loop: the archive's first read is asked OFF the loop at that turn (_archiveAsk), and the
    // boot's door, reached late (a set-aside record's lift, a held stamp's lift), reads only what its lift awaited (_lateDoor)
    { const t = setImmediate(() => { this._turned = true; if (this.ready && !this.archive && !this._unreadStopped) this._archiveAsk(); }); t.unref?.(); }
    try {
      this._identityAnswer();   // B-8e39 (r11752 M1): the probe starts with the boot (on a procfs: answered at once, no exec)
      // B-574d's jobs slice, its last debt site (主开发 r10912): the job-logs folder is made OFF THE LOOP — nothing waits on it (a start
      // makes its own run folder, and says so to its person when it cannot); a folder that cannot be made is said once
      fs.promises.mkdir(this.logsDir, { recursive: true }).catch((e) => { try { this.d.log(`[jobs] the job-logs folder could not be made (${(e && e.code) || e}) — each start makes its own run folder and says so if it cannot`); } catch { } });
      if (got && got.failed) throw got.failed;   // row B-1ec1 slice E: what failed while it was gathered fails the start here, in its own words
      const lock = got ? got.lock : this._takeLock(lockRead);
      if (lock && lock.state === 'landing') { this._holdForLockLanding(lock); return; }   // 主开发 r9737 (d): its write past the bound — HELD read-only, loaded at its landing
      if (lock && typeof lock === 'object') { this._holdForLock(lock); return; }   // B-f276 (s1126): HELD — nothing loaded, nothing written
      if (!lock) {
        this.readOnly = true;
        this.d.log('[jobs] another engine holds the lock — READ-ONLY registry (no adopt/replay/cron)');
        this._load(got); this._loadNotifs(got); this.ready = true; return;
      }
      this._load(got);
      this._loadNotifs(got);
      this.announceOwedWakes();   // B-6721: what a stopped hub left owed a wake — the stash view arms each one's chain
      // B-8228 (lane bl-jobs): a slot a schedule SKIPPED while the last hub ran (its previous run alive, a failed fire, the memory
      // budget, an unread record) counts as MISSED for THIS start: owed one catch-up (the cron tick), unless its regular slot is due too
      this._catchUpOwed = new Set([...this.jobs.values()].filter((j) => j.kind === 'cron' && j.missedSlot).map((j) => j.id));
      // B-ef97: the recovered skeletons, on disk before anything else runs — not landed at the bound, _onDisk SAYS it once and the
      // jobs start as the release starts them (主开发 2026-11-19 09:18Z: a failing disk must not also stop a person's jobs)
      if (this._skeletonsOwed) { this._skeletonsOwed = false; this._save({ storeOnly: true }); if (got) this._skeletonsLanding(); else this._onDisk(this.file, 'the recovered skeletons'); }   // B-ef97: the recovered skeletons, on disk before anything else runs (slice E: at the hub's start handed first, their landing never waited for on the loop) — jobs.json ALONE (a notifications file that did not load is not written over here)
      this._bootAt = now(); // this server generation's start: a run begun before it was an older generation's (update window)
      this._adoptAndReplay();
      this._goneSaid = new Set(); this._keepOutOff = PI.keepOut('jobs', () => this._wrappersHeld());   // B-c134 cure (MUST A): no stop's walk enters another job's wrapper
      // boot sweep (triage §13 rule 5): housekeeping happens as soon as the store is trustworthy again — row B-1ec1 slice A (主开发
      // r14283): AT THE FIRST PASS, on its awaited read. The boot asks no sweep (it would judge on records not read yet; no record is
      // read on the boot for housekeeping). At a boot _lastArchiveSweep is nought, so the first pass's archive is due; at the late
      // adoption after an unread store the passes have stamped it, so the archive comes at the next cadence, as at the base
      const t1 = setInterval(() => this._sweep().catch((e) => this.d.log('[jobs] sweep failed:', e.message)), 5000);
      const t2 = setInterval(() => this._cronTick().catch((e) => this.d.log('[jobs] cron tick failed:', e.message)), 30_000);
      const t3 = setInterval(() => this._gc().catch((e) => this.d.log('[jobs] gc failed:', e.message)), 3600_000);
      const t4 = setInterval(() => { if (this._dirty) this._save({ paced: true }); }, 2000);   // lane lg-store-writes U4: the 2 s coalesce hands the bytes to the writer PACED
      // lane job-logs-sweep: ONE pass soon after the boot (a hub that restarts more often than hourly never reached its hourly gc)
      const t5 = setTimeout(() => this.sweepLogs({ why: 'boot' }).catch((e) => this.d.log('[jobs] job-logs pass failed:', e.message)), this._logsCfg().bootDelayMs);
      const t6 = setInterval(() => this._sampleUse().catch((e) => this.d.log('[jobs] memory sample failed:', e.message)), M.BUDGET.sampleMs);   // B-b14a: on an instance with a limit only
      for (const t of [t1, t2, t3, t4, t5, t6]) { t.unref?.(); this._timers.push(t); }
      this._cronTick().catch(() => { });
      this._wordBoot();   // 主开发 r12425 (2): the stop's words an ended hub left in this hub's own memory folder — swept, if the folder exists
      this.ready = true;
      this.forwardsReconcile('the jobs start');   // r3287: this engine has read and adopted — whichever list settles last runs the ONE pass
      this.followSoon();   // an id that changed while no engine ran
    } catch (e) {
      // engine failure must be LOUD but never block the server (§5 failure isolation)
      this.initError = e.message;
      this.d.log('[jobs] ENGINE INIT FAILED (subsystem down until next boot):', e.message);
      this._forYou(null, M.forYouCopy(null, 'engine-failed', { error: e.message }));
    } finally {
      this._flushAfterRead();
      if (got) this._ctlPre = null;   // the records gathered for this act are this act's alone
      // B-574d: the park's job notices wait for this (jobs-wiring) — said once this engine is PAST ITS FIRST READ, whatever that read answered.
      // A lock not read or not on disk yet has read nothing: its lift starts this engine again and says it then. A start that failed before
      // its read says nothing: those notices stay in the park's own file for the next start
      if (!(this._unread && this._unread.store && this._unread.store.early)) try { this.d.onInit?.(); } catch (e) { this.d.log('[jobs] the start\'s own step failed:', e && e.message); }
    }
  }
  shutdown() { for (const t of this._urlTimers || []) clearTimeout(t); this._urlTimers = new Set(); /* B-74f5 r3: the URL checks end with the engine */ this._archiveDisarmed = true; /* B-0248 step 3: an ended engine's archive steps do nothing (the next one reads the files) */ if (this._notifsUnread && this.pendingNotifs.size) this.d.log(`[jobs] job-notifications.json is still held at the engine's end — ${[...this.pendingNotifs.values()].reduce((k, l) => k + l.length, 0)} notice(s) that arrived meanwhile are NOT written (the file is kept as it is)`);   // its read r1 (M2): said
    for (const t of this._timers || []) clearInterval(t); this._timers = [];   // 主开发 r12979 (b): its six boot timers end with the engine — a shutdown that is not the process's end never sweeps a dead engine
    this._waitingStartsEnd();   // 主开发 r9737 (B-574d unit 2, line 7): a start still WAITING FOR THE DISK is taken back BEFORE the exit's flush
    for (const giveBack of this._owedClaims || []) giveBack();   // B-574d: an answer that still waits for its claim is not given any more, so what it held is owed its wake again: off the disk with the exit's last pass
    this._wordEnd();   // r12425: the memory folder of the stop's words, if empty
    if (this._lockHold) { this._lockHold.stop(); this._lockHold = null; } this._lockLanding = null; if (this._exitHolds) { for (const e of this._exitHolds.values()) e.hold.stop(); this._exitHolds.clear(); } if (this._stampHolds) { for (const e of this._stampHolds.values()) e.hold.stop(); this._stampHolds.clear(); }   // B-f276 (s1126): the holds end with the engine
    if (this._keepOutOff) { this._keepOutOff(); this._keepOutOff = null; } this._unreadStopped = true; for (const w of ['store', 'archive']) { if (this._unreadT[w]) clearTimeout(this._unreadT[w]); this._unreadT[w] = null; } if (this._notifsT) { clearTimeout(this._notifsT); this._notifsT = null; } this._logsNoteAtExit(); try { if (this._dirty) this._save({ paced: true }); } catch { } this._unlockAfterStore(); this._logsStop(); }
  /** r10524: a store this engine handed the writer in this life (jobs.json, its notifications) — the lock's removal waits only for these */
  _handedNote(file) { (this._handed || (this._handed = new Set())).add(file); }
  /** THE LOCK GOES AFTER THE STORE LANDS (lane lg-store-writes U4; 主开发 r9665, B-574d unit 2: on the writer's thread): the exit's store
   *  bytes are the writer's (its exit flush, after this) — the lock is removed by the writer (removeAfter) once jobs.json and its
   *  notifications hold them, never before (an engine taking the lock in between would read the older store). AT THE HUB'S EXIT a store
   *  that does not land keeps the lock — the next engine sees its pid dead and takes it (_takeLock's liveness). OUTSIDE an exit (an
   *  engine shut down in a process that lives on: a suite's) the landings are asked first and a failed one is said (_onDisk) */
  _unlockAfterStore() {
    if (this.readOnly) return;
    if (!this._lockOurs) return;   // B-574d: stopped before it took the lock, so the lock is another's (or a dead one's, taken at the next start); row B-1ec1 slice E: THE LOCK's OWN FACT — an engine stopped while its files are read off the loop took it already, and leaves none behind
    // 主开发 r9665 (B-574d unit 2, line 6): THE LOCK's REMOVAL ON THE WRITER's THREAD, AFTER jobs.json and its notifications LAND (feature
    // two: removeAfter) — at the hub's exit after the exit's last pass lands them, or not at all (the lock then stays: the next engine
    // sees its pid dead and takes it); never on the loop. A writer with no such door (a suite's stand-in) removes it off the loop
    let W = null, exiting = false; try { W = this._writer(); exiting = typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null; } catch { }
    if (W && !exiting && (W.pending(this.file) || W.pending(this.notifsFile))) { this._onDisk(this.file, 'the store at shutdown'); this._onDisk(this.notifsFile, 'the notifications at shutdown'); }   // a shutdown outside the hub's exit (a suite's engine): they land now, as the release landed them
    // r10513 §4 / r10524 (THE CONTRACT WITH THE WRITER): «after» names only the stores this engine HANDED the writer in this life — a
    // store that never changed owes nothing, and the writer refuses a name it keeps no store of (an unknown store never counts as landed)
    const after = [this.file, this.notifsFile].filter((f) => this._handed && this._handed.has(f));
    if (this._notesHanded) after.push(...this._notesHanded);   // row B-1ec1 slice D: a store's «could not be read» note too — an engine that takes the lock finds it
    if (W && typeof W.pending === 'function' && W.pending(this.lockFile)) after.push(this.lockFile);   // slice E: stopped while the lock's own write is on its way — removed after THAT landing, never before it (it would land over nothing and stay)
    if (W && typeof W.removeAfter === 'function') { W.removeAfter(this.lockFile, { after }).then((r) => { if (r && !r.removed && r.why !== 'absent') this.d.log(`[jobs] the engine lock stays (${r.why}) — the next start sees its pid dead and takes it`); }, () => { }); return; }
    fs.promises.unlink(this.lockFile).catch(() => { });
  }
  // 主开发 r9737 (B-574d unit 2): the U4/U5 cure 2's road (a start refused at the bound made again when the store lands) is GONE — a
  // start at the bound is no longer refused: it WAITS for the disk, told so, and its child is spawned once at the landing (_spawn)
  /** the process's store writer (src/store-writer.js) — or a suite's (deps.writer) */
  _writer() { return this.d.writer || require('./store-writer.js').storeWriter(); }
  /** a write that must be ON DISK before what follows (the run's intent before its child exists; the boot's recovered
   *  skeletons; a waiting notice's claim waits off the loop, whenClaimOnDisk): the main thread WAITS for that one file's write (a named wait —
   *  test-store-write-census WAITS — behind the writer's write in flight, if any, which lands first). → {ok, why}: a write
   *  that did not land inside the writer's bound, failed, or was DEFERRED to the exit's flush (a flush asked between the
   *  hub's beginExit and its exitFlush) is SAID — the caller decides: the run's intent refuses its child (_spawn) */
  _onDisk(file, what, deadline = null) {
    try {
      const r = this._writer().flushSync([file], deadline != null ? { deadline } : undefined);   // 主开发 r9737 (a): a start's record and spec share ONE deadline
      if (r && r.deferred) { const why = 'the hub is stopping — its exit flush writes it next'; this.d.log(`[jobs] ${what}: ${path.basename(file)} deferred to the exit's flush (${why})`); return { ok: false, why }; }
      const miss = r.left.find((x) => x.file === file);
      if (miss) { this.d.log(`[jobs] ${what}: ${path.basename(file)} not on disk yet (${miss.why}) — kept in memory, the store writer retries`); return { ok: false, why: miss.why }; }
      return { ok: true, why: null };
    } catch (e) { this.d.log(`[jobs] ${what}: ${e.message}`); return { ok: false, why: e.message }; }
  }
  /** THE STEP THAT CANNOT BE UNDONE RIDES THE LANDING (lane lg-store-writes, the moved2 cure 2 — src/store-writer.js afterLanding,
   *  the ONE helper): `step` runs once `file`'s state owed now is on disk, never before; a kill first leaves the old record and
   *  the step never ran. Nothing is rolled back; the route's reply waits its own bound (persisted). → the writer's promise */
  _ride(file, what, step, opts = {}) { return require('./store-writer.js').ride(this._writer(), file, step, { what, timeoutMs: null, ...opts }); }
  /** THE ANSWER OF A PERSON'S ACT WAITS FOR THE STORE (lane lg-store-writes U4): true once jobs.json and job-notifications.json
   *  hold every change made so far (false: a write failed, is still queued at the bound, or the exit left it — said by the
   *  writer); the loop never waits — only the route's answer. `answer(saved)` — the route's answer, on the writer's
   *  SYNCHRONOUS road (the U4/U5 cure): called inside the writer's own settle, so an answer still waiting when the hub stops
   *  goes out inside the exit's flush (server.js leaves in that same run — a promise's .then never ran there, the CLI saw a
   *  reset and repeated the act). The promise resolves with the same value (record-clear). */
  persisted(answer = null, { archiveSeq = 0, spillSeq = 0, press = false } = {}) {   // `press`: a person waits at a page (src/store-writer.js)
    if (this.readOnly) { if (answer) { try { answer(true); } catch { } } return Promise.resolve(true); }
    // bounded 20 s: under the CLI's 30 s call budget (src/cli-call.js) — a stalled mount answers «notOnDisk» in time, never «no
    // answer» (an agent that retried a create would make a second job)
    // B-0248 step 3: the archive too — ONLY for the call that names its own clear's archive write (`archiveSeq`, record-clear's), never
    // a create's or a stop's answer, never every door after one clear (its second read's should)
    // 主开发 r9404 / r9488: and the history's rewrite — ONLY for the call that names its own clear's (`spillSeq`, record-clear's): a clear
    // answers ok only once its rewrite landed, at most SPILL_ANSWER_MS from its own call (the rewrite itself never abandoned); at the exit's
    // flush with what is counted then
    const files = [this.file, this.notifsFile, ...(archiveSeq > this._archiveLandedSeq ? [this.archiveFile] : [])];
    const sp = spillSeq && this._spillBySeq ? this._spillBySeq.get(spillSeq) : null;
    try {
      const W = this._writer();
      if (!sp) return W.whenDurable(files, { timeoutMs: 20000, press }, answer);
      return new Promise((resolve) => {
        let fOk = null, sOk = sp.ok, said = false, t = null;
        const landedNow = () => sp.want !== null && sp.landed >= sp.want;   // counted at once: a whole the exit's own flush wrote is known inside that flush
        const end = () => { if (said || fOk === null || sOk === null) return; said = true; if (t) clearTimeout(t); const ok = fOk && sOk; resolve(ok); if (answer) { try { answer(ok); } catch { } } };
        if (sOk === null) {
          sp.p.then((ok) => { if (sOk === null) sOk = !!ok; end(); });
          // 主开发 r9488 (5): at most SPILL_ANSWER_MS from the CLEAR's OWN CALL — never from its turn behind an earlier rewrite; the rewrite goes on
          t = setTimeout(() => { if (sOk !== null) return; sOk = landedNow(); if (!sOk) this.d.log(`[jobs] a clear's rewrite of the drained history is not on disk in ${(this.d.spillAnswerMs ?? SPILL_ANSWER_MS) / 1000} s — it goes on (its whole the history's next write, a refused read read again) until the storage answers`); end(); }, Math.max(0, sp.at + (this.d.spillAnswerMs ?? SPILL_ANSWER_MS) - now()));
        }
        W.whenDurable(files, { timeoutMs: 20000, press }, (ok) => { fOk = !!ok; if (sOk === null && typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null) sOk = landedNow(); end(); });
      });
    } catch { if (answer) { try { answer(false); } catch { } } return Promise.resolve(false); }
  }
  /** a store write's outcome (the writer's onWritten): a failure said once until one lands; the exit's lock released once landed */
  _storeWritten(ok, e) {
    if (!ok && e && e.code === 'EDROPPED') return;   // r12667 R2 (a): a DROP is owed again (the writer says it) — never a failure line, never the failure's one saying spent
    if (!ok) { if (!this._storeOwedSaid) { this._storeOwedSaid = true; this.d.log(`[jobs] save failed: ${(e && (e.code || e.message)) || 'an error'} — kept in memory, the store writer retries`); } return; }
    this._intentHeld = null;   // the U4/U5 cure: a start refused for a held store may wait for its write again
    if (this._storeOwedSaid) { this._storeOwedSaid = false; this.d.log('[jobs] the store is on disk again'); }

  }

  /** → true (taken: this engine owns the store) · false (a live engine of another process holds it: read-only) · the read's answer when
   *  the lock could not be read or its bytes are torn — B-f276 (lane bl-proposals s1126), THE STORE READ: a read that FAILED is no «no
   *  engine» (the release fell through to the write and TOOK a lock a live engine may hold: two engines on one jobs.json) — init HOLDS */
  _takeLock(given = null, { off = false } = {}) {   // off (row B-1ec1 slice E): the lock handed and no more — its landing awaited off the loop (_takeLockOff, which hands every read in)
    let read = given;
    if (!read) { try { read = { text: fs.readFileSync(this.lockFile, 'utf-8') }; } catch (error) { read = { error }; } }
    const lockA = SR.storeAnswer(read, { valid: LOCK_SHAPE });
    if (lockA.state === 'unreadable' || lockA.state === 'corrupt') return lockA;
    if (lockA.state === 'data') { const cur = lockA.value; if (cur.pid && readStarttime(cur.pid) === cur.starttime && cur.starttime) return (this._lockOurs = cur.pid === process.pid); }   // live foreign engine; _lockOurs (slice E): the lock's own fact, what the engine's end reads
    // 主开发 r9665 / r9737 (d) (B-574d unit 2, line 6): THE LOCK ON THE STORE WRITER — its whole write handed (its temp and rename on the
    // writer's thread, never the loop's), ONE bounded wait for its landing (the writer's synchronous flush: the bound the engine waits for
    // its records): landed ⇒ taken, the boot goes on; past the bound ⇒ the engine HOLDS read-only, every door by name, and loads at the
    // lock's landing (_holdForLockLanding)
    const mine = { pid: process.pid, starttime: readStarttime(process.pid), at: now() };
    this._writer().dirty(this.lockFile, { name: 'jobs-lock.write', produce: () => storeBytes(mine), urgent: true, makeDir: true });   // r10912: the engine's first write makes its data folder on the writer's thread when it is missing (the init's synchronous mkdir of job-logs had made it as a side effect)
    this._lockOurs = true; this._lockMine = mine;   // handed: ours from here, by these very words (_takeLockOff reads them back)
    if (off) return { state: 'handed', mine };
    const on = this._lockOnDisk();
    return on.ok ? true : { state: 'landing', why: on.why, mine };
  }
  /** row B-1ec1 slice E (主开发 r15147 (3), r15165): THE LOCK TAKEN OFF THE LOOP — _takeLock's own verdict on a read made here; ours handed to the writer, its landing
   *  AWAITED (the bound the synchronous wait has; past it the engine holds, _holdForLockLanding), then READ BACK: another live engine's words in it ⇒ the lock is
   *  that one's and this engine is read-only. The time between the look and the landing is longer off the loop, so two hubs that start together get this
   *  look; it is no proof (one that looked before our landing and lands after our look is seen by neither, as before this). Gone when read back, or a dead
   *  engine's: written once more, ONCE, then held as a lock that did not read, in a sentence of its own (_holdForLock). → as _takeLock's; null: the
   *  engine stopped */
  async _takeLockOff(given = null) {
    for (let read = given, hands = 0; ; read = null) {
      if (!read) read = await this._startRead(this.lockFile);
      if (this._unreadStopped) return null;
      // r15208: THE VERY WORDS THIS ENGINE HANDED (its number, its moment) ARE OURS, asked before any start time: where there is no process file system a start time
      // reads as none — this engine took its own lock for a dead one's, wrote it a second time, and held for good
      const a = SR.storeAnswer(read, { valid: LOCK_SHAPE }), v = a.state === 'data' ? a.value : null, own = this._lockMine;
      if (v && own && v.pid === own.pid && v.at === own.at) return (this._lockOurs = true);
      if (hands === 2 && !(v && v.pid && v.starttime && readStarttime(v.pid) === v.starttime)) return { state: 'unreadable', code: 'not-kept', why: 'written twice and not there when read back', writable: false };
      const lock = this._takeLock(read, { off: true });
      if (lock === false && hands) this.d.log('[jobs] jobs.lock read back after its landing names another live VibeSpace — the two started together, and the lock is that one\'s');
      if (!lock || lock.state !== 'handed') return lock;
      hands++;
      const on = await this._lockLanded();
      if (this._unreadStopped) return null;
      if (!on.ok) return { state: 'landing', why: on.why, mine: lock.mine };
    }
  }
  /** the lock's landing AWAITED (slice E) → {ok, why}; not landed is said in _lockOnDisk's words */
  _lockLanded() { return this._onDiskAwaited(this.lockFile, 'the engine lock', ''); }
  /** a file's bytes as they are NOW, on disk, waited for off the loop, `timeoutMs` at most → {ok, failed}. `failed`: the refusal that keeps them off it, told AT the refused write (one that waits to be
   *  tried again reads «queued» at the bound: the refusal is what keeps it off the disk) */
  async _landsIn(file, timeoutMs) {
    const W = this._writer(), word = () => (typeof W.whyNotDurable === 'function' ? W.whyNotDurable(file) : null), was = word();
    if (await W.whenDurable([file], { timeoutMs })) return { ok: true, failed: null };
    return { ok: false, failed: [word(), was].find((x) => x && x.why === 'failed') || null };
  }
  /** `_onDisk`'s question AWAITED (row B-574d): the loop goes on meanwhile. Inside the bound of the synchronous wait, said in its words when it did not land → {ok, why}, never a throw */
  async _onDiskAwaited(file, what, after = ' — kept in memory, the store writer retries') {
    let why = null;
    try {
      const bound = this._writerBound(this._writer()), { ok, failed: n } = await this._landsIn(file, bound);
      if (ok) return { ok: true, why: null };
      why = n ? `the write failed (${n.code || 'an error'})` : `its write was still held by the storage at the bound (${(bound / 1000).toFixed(1)} s)`;
    } catch (e) { why = (e && (e.code || e.message)) || 'an error'; }
    this.d.log(`[jobs] ${what}: ${path.basename(file)} not on disk yet (${why})${after}`);
    return { ok: false, why };
  }
  /** the recovered skeletons' landing at the hub's start (slice E): handed first, never waited for on the loop; one that does not land inside the bound is said, as
   *  _onDisk says it, and the jobs start all the same */
  _skeletonsLanding() {
    try { const W = this._writer(); W.whenDurable([this.file], { timeoutMs: this._writerBound(W) }, (ok) => { if (!ok) this.d.log(`[jobs] the recovered skeletons: ${path.basename(this.file)} not on disk yet — kept in memory, the store writer retries`); }); } catch (e) { this.d.log(`[jobs] the recovered skeletons: ${(e && (e.code || e.message)) || 'an error'}`); }
  }
  /** the engine lock's ONE bounded wait — its own road beside the records' (_onDisk): the writer's synchronous flush of jobs.lock alone →
   *  {ok, why}; not landed is said (its words the writer's) */
  _lockOnDisk() {
    try {
      const r = this._writer().flushSync([this.lockFile]);
      const miss = r && r.deferred ? { why: 'the hub is stopping — its exit flush writes it next' } : ((r && r.left) || []).find((x) => x.file === this.lockFile);
      if (miss) { this.d.log(`[jobs] the engine lock: jobs.lock not on disk yet (${miss.why})`); return { ok: false, why: miss.why }; }
      return { ok: true, why: null };
    } catch (e) { this.d.log(`[jobs] the engine lock: ${e.message}`); return { ok: false, why: e.message }; }
  }
  /** 主开发 r9737 (d) (B-574d unit 2): THE LOCK's WRITE NOT ON DISK AT ITS BOUND — the hold's own road: read-only, NOTHING loaded,
   *  adopted, replayed or written, every door answering BY NAME (lockHeldWords); at the lock's landing (the writer retries it) the
   *  engine starts exactly as a boot starts it — its own lock read back as taken */
  _holdForLockLanding(l) {
    this.readOnly = true;
    const words = `Background Work's lock (jobs.lock in VibeSpace's data folder) is not on disk yet (${l.why || 'not answered'}) — this VibeSpace starts no job and changes no record until it lands; it lands by itself when the storage answers`;
    this._lockLanding = { words };
    this.d.log(`[jobs] ${words}`);
    this._ride(this.lockFile, 'the engine lock', () => setImmediate(() => {
      if (!this._lockLanding || this._unreadStopped) return;
      this._lockLanding = null;
      this.readOnly = false;
      this.d.log('[jobs] the engine lock is on disk — the records load now');
      this._liftStart(null, 'landing');   // row B-1ec1 slice E: by startEngine() — the lock read back off the loop, then the records
    }));
  }
  /** B-f276 (lane bl-proposals s1126): THE LOCK HELD — its read failed, or its bytes are torn. This engine neither takes it nor runs on a
   *  guess: NOTHING is loaded, adopted, replayed or written (read-only meanwhile: a save writes nothing), and every door answers the hold
   *  BY NAME (lockHeldWords). The lock is read again OFF the loop (src/store-read-hold.js: the law's ladder, one read in flight, the
   *  family's ceiling; torn bytes kept beside it first, then «absent»); at its LIFT the engine starts exactly as a boot starts it, with
   *  the lift's answer: taken, or read-only beside a live engine. A running job is a process of its own: it runs on meanwhile */
  _holdForLock(a) {
    this.readOnly = true;
    const h = this._lockHold = HOLD.create({ file: this.lockFile, valid: LOCK_SHAPE, code: 'jobs_lock_unread', aside: (m) => this.lockFile + '.corrupt-' + m,
      words: (x) => x && x.code === 'not-kept' ? 'Background Work\'s lock (jobs.lock in VibeSpace\'s data folder) was written twice and was not there when it was read back — something takes it away, so this VibeSpace starts no job and changes no record until the lock stays; it is looked at again by itself every few minutes'   // slice E: gone twice (_takeLockOff)
        : `Background Work's lock (jobs.lock in VibeSpace's data folder) could not be read (${x && x.code}) — another VibeSpace may hold it, so this one starts no job and changes no record until it reads; it is read again by itself every few minutes, and nothing is written over it`,
      log: (l) => this.d.log(`[jobs] ${l}`),
      onLift: (value) => {
        if (this._lockHold !== h) return;
        this._lockHold = null; h.stop();
        if (this._unreadStopped) return;   // the engine ended meanwhile
        this.readOnly = false;
        this._liftStart(value ? { text: JSON.stringify(value) } : { error: Object.assign(new Error('absent'), { code: 'ENOENT' }) }, 'lift');   // row B-1ec1 slice E: by startEngine() — the lift's answer is the lock's read, the records read off the loop
      } });
    h.start(a);
  }
  /** row B-1ec1 slice E: THE START AT A LIFT OF THE LOCK (its hold's, its landing's) — startEngine(), off the loop: the stops of entries gone while the lock was held
   *  are done at its end (r5074 (1), _vaultOwedDo); once it has ended, what waited for the records is said (r5680) */
  _liftStart(lockRead, at) {
    this.startEngine({ lockRead }).then(() => {
      if (this._unreadStopped) return;
      this._flushAfterRead();   // r5680: what waited for the records (the boot's line of a VibeSpace started inside a job)
    }, (e) => this.d.log(`[jobs] the start at the lock's ${at} threw (isolated): ${(e && (e.code || e.message)) || 'an error'}`));
  }
  /** 主开发 r10007 (R4): a door refused while this engine is read-only — BY NAME: the lock's hold (not read, or not on disk yet) with its
   *  cause, else a live engine of another process holds the lock */
  _roWords() { return this.lockHeldWords() || 'registry is read-only in this process'; }
  /** the lock's hold BY NAME — what a door answers while this engine waits for its lock (null: not held) */
  lockHeldWords() { return this._lockHold ? this._lockHold.words() : this._lockLanding ? this._lockLanding.words : null; }
  /** r5680: WHY this engine has no job records in memory now (its lock could not be read, or its records could not be read), or
   *  null once they are read. A caller that names a job by its id says this, never «a job this VibeSpace does not hold» */
  heldReason() { return this._lockHold ? 'its lock could not be read' : this._lockLanding ? 'its lock is not on disk yet' : this._unread && this._unread.store ? (this._unread.store.early ? (this.initError ? `jobs engine down: ${this.initError}` : 'its records are not read yet') : 'its records could not be read') : null; }
  /** r5680: `fn` once this engine's records are read: now when they are, else at the lift of what holds them (the lock's, the
   *  records'), once; never in an engine that ended. `notices`: and once the waiting notices' own file is read too (B-574d) */
  afterRead(fn, { notices = false } = {}) {
    if (typeof fn !== 'function') return false;
    if (!this.heldReason() && !(notices && this._notifsUnread)) { fn(); return true; }
    (this._afterRead || (this._afterRead = [])).push({ fn, notices }); return false;
  }
  _flushAfterRead() {
    if (this._unreadStopped || this.heldReason() || !this._afterRead || !this._afterRead.length) return;
    const due = this._afterRead.filter((w) => !(w.notices && this._notifsUnread));
    this._afterRead = this._afterRead.filter((w) => !due.includes(w));
    for (const w of due) { try { w.fn(); } catch (e) { this.d.log('[jobs] a word owed until the records read failed:', e && e.message); } }
  }
  _load(got = null) {   // got (row B-1ec1 slice E): the hub's start read it off the loop already (_gather) — its answer, no file touched here
    // B-f276: THE STORE READ (src/store-read.js) — data / missing / unreadable; only bytes that were READ and do not parse are corrupt.
    // The release set the LIVE jobs.json aside on ANY failed read (a storage hiccup: the records became skeletons, then gone)
    // lane lg-store-writes U4: A LOAD READS WHAT THIS PROCESS STILL OWES — an engine made again in the same process (a suite's
    // restart) lands the writes the last one handed the writer before it reads (a hub's boot owes nothing: no wait)
    // …and one that did NOT land (held past the bound, failed, deferred by the exit) is never read past: the store starts UNREAD
    // (B-f276's hold — never written over, read again off the loop), so the earlier engine's write cannot land later over a store
    // this one read older (the move's read, small 3)
    if (this._unread.store && this._unread.store.early) this._unread.store = null;   // B-574d: the first read — its own answer from here
    if (got) { this._loadAnswer(got.store.a, got.store.pre); return; }
    let owedStill = null;
    try { const W = this._writer(), owed = [this.file, this.notifsFile].filter((f) => W.pending(f)); if (owed.length) { const r = W.flushSync(owed); if (r.deferred) owedStill = 'the hub is exiting'; else { const m = (r.left || []).find((x) => x.file === this.file); if (m) owedStill = m.why || 'not landed'; } } } catch { }
    let read;
    if (owedStill) read = { error: Object.assign(new Error(`the last engine's write of jobs.json is still owed (${owedStill}) — read again once it lands`), { code: 'EOWED' }) };
    else { try { read = { text: timedSync('jobs.read', () => fs.readFileSync(this.file, 'utf-8')) }; } catch (error) { read = { error }; } }
    this._loadAnswer(SR.storeAnswer(read, { valid: STORE_SHAPE }));
  }
  /** the store's answer → memory (the boot's read and every read again of an unreadable store) */
  _loadAnswer(a, pre = null) {
    if (a.state === 'data') { for (const j of a.value) this.jobs.set(j.id, skeletonAccess(j)); return; }
    // lane job-logs-sweep r2 law 1 / r3 §1 / r4: ONLY «the file is not there» means «no records». Any other failure is a fact the
    // clean-up's child honours on every road and after every restart: the bytes set aside before this load returns (renamed, else
    // copied), else the store's NOTE — and until that note is on disk THIS PROCESS HOLDS the law's pass (`_logsHeldFile`)
    if (a.state === 'missing') return;
    if (a.state === 'unreadable') {   // B-f276: the read FAILED — the live file is kept as it is, written by nothing, read again
      this._unreadHold('store', a);
      this._logsHeldFile(this.file, a.error, 'store', false);   // the clean-up's hold: the store's note (round 4), never a set-aside
      return;
    }
    // corrupt: bytes that were read and do not parse — preserve them, reconcile skeletons from log dirs (§5)
    const e = a.error || Object.assign(new Error('the store is not a list of records'), { code: 'ENOTLIST' });   // lane job-logs-sweep r2: set aside like a torn file
    const bad = this._logsHeldFile(this.file, e, 'store', true, pre);
    this.d.log('[jobs] store corrupt → preserved at', bad || (this.readOnly ? '(nowhere — a read-only engine writes nothing)' : '(nowhere — its note holds the job-logs clean-up)'), '— rebuilding skeletons; error:', e.message);
    try {
      // B-ef97: an id the archive holds has its record there — a skeleton beside it would be a second, empty record of it
      // row B-1ec1 slice C (主开发 r14721 point 3): its archive ids not read (the late load's read failed and the archive is not read) —
      // NO skeleton is built now (never one beside an id the archive holds): they are owed to the archive's whole answer (_skeletonsOwedBuild)
      const idsUnknown = !(pre && Array.isArray(pre.archivedIds)) && (this.archiveUnknown() || !!this._unread.archive);
      const logIds = (pre && pre.logIds) || fs.readdirSync(this.logsDir);
      if (idsUnknown) this._skeletonsAfterArchive = { ids: logIds.filter((id) => String(id).startsWith('jb-')), bad: !!bad };
      const archived = new Set(idsUnknown ? [] : pre && Array.isArray(pre.archivedIds) ? pre.archivedIds : this._loadArchive().map((r) => r.id));   // cure r1: set aside or not (a held store's skeleton beside its archived copy); cure 3: read off the loop by a read again
      for (const id of idsUnknown ? [] : logIds) {   // cure r2: the read again lists it off the loop (row B-1ec1 slice C: owed while the archive's ids are not read)
        if (!id.startsWith('jb-') || archived.has(id)) continue;
        // B-2204: owner-less and view 'session' — the person sees it (isUser), no conversation does (was view 'all': every one)
        this.jobs.set(id, { id, kind: 'task', name: id, state: 'unverified', note: LS.RECOVERED_NOTE, owner: {}, access: { view: 'session', control: 'session' }, runs: [] });
      }
    } catch { }
    // B-ef97: the skeletons are WRITTEN BACK (were: memory only — the next boot loaded an empty store), once the torn bytes are
    // safe beside it (renamed or copied aside); with nothing set aside the live file is their only copy and is never written over.
    // init writes them right after the notifications load (a write HERE would flush an empty notifications map over its file)
    if (bad && this.jobs.size) this._skeletonsOwed = true;
    // r2: ONE item for the cause, the hold in it; r3 §6: it names the file that HOLDS the bytes (a name, never a path), never the live store
    if (bad) this._logsSay(path.basename(bad), 'store-corrupt', { file: path.basename(bad) });
    else if (!this.readOnly) this._unreadHold('store', SR.afterSetAside(a, null));   // B-f276: the torn bytes' only copy — nothing writes it
  }
  /** B-f276: a store whose read FAILED, or whose torn bytes could not be set aside, is NO ANSWER: nothing writes that file
   *  (`_save` keeps jobs.json, `_writeArchive` refuses), no job is created while the records are unread (`create`), said ONCE;
   *  read again off this thread on a backoff (30 s doubling to 5 min; deps.unreadRetry) until a read answers — then loaded */
  _unreadHold(which, a) {
    const base = path.basename(which === 'store' ? this.file : this.archiveFile);
    this._unread[which] = { code: a.code, why: a.why, at: (this._unread[which] && this._unread[which].at) || now() };
    const ms = SR.retryDelay(this._unreadTries[which] + 1, this._unreadCfg());
    if (!this._unreadSaid[which] && (this._unreadSaid[which] = true)) this.d.log(`[jobs] ${base} could not be read (${a.code}: ${a.why}) — kept as it is, never set aside: ${this.readOnly ? 'a read-only engine writes nothing anyway' : `nothing writes ${base}${which === 'store' ? ' and no job is created' : ''} until a read answers`}; read again in ${Math.round(ms / 1000)} s`);
    this._unreadRetrySoon(which);
  }
  _unreadCfg() {
    const o = (this.d && this.d.unreadRetry) || {}, num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);
    return { firstMs: num(o.firstMs, 30_000), maxMs: num(o.maxMs, 300_000) };
  }
  _unreadRetrySoon(which) {
    if (this._unreadT[which] || this._unreadStopped) return;
    const n = ++this._unreadTries[which];
    const t = setTimeout(() => { this._unreadT[which] = null; this._unreadRetry(which).catch((e) => { this.d.log(`[jobs] ${which} read again failed:`, e && e.message); this._unreadRetrySoon(which); }); }, SR.retryDelay(n, this._unreadCfg()));
    t.unref?.(); this._unreadT[which] = t;
  }
  /** cure r2: what the late load reads, read OFF the loop — each live record's control files (pid / exit / pressure / bound / stopping
   *  .json: what _adoptAndReplay asks), and for torn bytes the job-logs listing and their set-aside (renamed, else copied — the same rule as
   *  _logsHeldFile). → {bad?, logIds?}; the control files land in this._ctlPre (cleared once the load ran). `first` (row B-1ec1 slice E): the
   *  hub's start, which asked the archive itself (_gather).
   *  THE ORDER OF THE PROOF (slice E): a run's process record first, then the look at its wrapper, and ONLY when that one is gone the records of
   *  its end — an exit record read before its wrapper ended is no record of the end (the wrapper writes it once more inside its late wait), and
   *  a run that ended between the two reads was judged from it. A run whose wrapper may still run has no exit record in the map: should it end
   *  before the load, its late door reads it (_bootAdoptOne) */
  async _unreadPrefetch(which, a, file, { first = false } = {}) {
    const pre = {};
    if (a.state === 'corrupt') {
      if (which === 'store') { try { pre.logIds = await fs.promises.readdir(this.logsDir); } catch { pre.logIds = []; } }   // cure 2: a read-only engine lists off the loop too
      // cure 3: the archive's ids (the load drops a skeleton the archive holds) — read here, off the loop, when nothing loaded it yet (a
      // read-only engine never sweeps); a read that fails leaves the load its own road
      if (which === 'store' && !first && this.archive == null) { try { const v = JSON.parse(await fs.promises.readFile(this.archiveFile, 'utf-8')); pre.archivedIds = Array.isArray(v) ? v.map((r) => r && r.id).filter(Boolean) : null; } catch (e) { pre.archivedIds = e && e.code === 'ENOENT' ? [] : null; } }
      if (!(first && which === 'store')) await this._tornAside(file, pre, first);   // slice E: LAST, right before the load it serves (at the hub's start only once the notices answered: _gather)
    }
    if (which === 'store' && a.state === 'data' && !this.readOnly) {
      // cure 2: ONE FILE AT A TIME — the read it serves holds one pool thread a store (r2 fanned out with no bound)
      const m = new Map(), last = (j) => j.runs[j.runs.length - 1], dirOf = (j) => this._ctlDir(j, last(j).startedAt);
      const take = async (f) => { try { m.set(f, await fs.promises.readFile(f, 'utf-8')); } catch (e) { m.set(f, e && e.code === 'ENOENT' ? null : { error: e }); } };   // B-f276 (s1126): a failed read is no «absent»
      const tail = async (f) => {   // the run's last log line — what _finalizeRun keeps on the run (its last 16 KB)
        let fh = null;
        try { fh = await fs.promises.open(f, 'r'); const st = await fh.stat(), len = Math.min(st.size, 16384), buf = Buffer.alloc(len); if (len) await readWhole(fh, buf, 0, len, st.size - len); m.set(f + '#last', len ? M.lastLineOf(buf.toString('utf-8'), 200) : ''); }   /* r7700 / r7717: the whole tail or «not read» — the catch answers '' (read again at the next prefetch) */
        catch { m.set(f + '#last', ''); } finally { if (fh) await fh.close().catch(() => { }); }
      };
      const mayRun = (j) => this._mayStillRun(m.get(path.join(dirOf(j), 'pid.json')));
      const end = async (j) => { for (const n of ['exit.json', 'pressure.json', 'bound.json', 'stopping.json']) { if (this._unreadStopped) return; await take(path.join(dirOf(j), n)); } await tail(path.join(dirOf(j), 'current.log')); };
      const alive = [];
      for (const j of (a.value || [])) if (j && ['up', 'starting', 'awaiting-user'].includes(j.state) && Array.isArray(j.runs) && j.runs.length) {
        if (this._unreadStopped) break;
        // r15208: ONE BAD RECORD (a run that is no record, an id that is no name) NEVER FAILS THE LOAD of the others: nothing is asked for it, and the act judges it alone
        try { await take(path.join(dirOf(j), 'pid.json')); if (mayRun(j)) alive.push(j); else await end(j); }
        catch (e) { this.d.log(`[jobs] ${String(j.id).slice(0, 40)}: the records of its last run could not be asked for (${(e && e.message) || e}) — the other jobs load`); }
      }
      // those that ended while the others were read: looked at again, until a look finds every one of them where it was
      for (let j; !this._unreadStopped && (j = alive.find((x) => !mayRun(x)));) { alive.splice(alive.indexOf(j), 1); await end(j); }
      this._ctlPre = m;
    }
    return pre;
  }
  /** torn bytes set aside OFF THE LOOP — renamed, else copied (the rule of _logsHeldFile) → `pre.bad`: the copy's path, null when neither could be made. A
   *  read-only engine sets nothing aside; one that ended meanwhile leaves the live file where it is */
  async _tornAside(file, pre, first) {
    if (this.readOnly || this._unreadStopped) return;
    const bad = asideOf(file);
    try { await fs.promises.rename(file, bad); pre.bad = bad; } catch { try { await fs.promises.copyFile(file, bad, fs.constants.COPYFILE_EXCL); pre.bad = bad; } catch { pre.bad = null; } }
    if (pre.bad && file === this.file) { try { this._copies().invalidate(); } catch { } }   // round wxzvih2as (2): the copies' answer never older than the copy just made
    if (pre.bad) this.d.log(`[jobs] ${path.basename(file)}: torn bytes ${first ? 'at its first read' : 'when read again'} — set aside as ${path.basename(pre.bad)}, before its load`);   // cure 2: said where it is done
  }
  /** row B-1ec1 slice E: MAY THIS RUN's WRAPPER STILL RUN, by its process record as it was just read (its text, null for none, or its failure)? «No» — the one
   *  answer that lets its end be read — is a record that names a process which is gone, or no record at all; one that did not read, or is torn, is held
   *  at the load; where there is no process file system the listing judges it, later */
  _mayStillRun(text) {
    if (text == null) return false;
    const a = typeof text === 'string' ? SR.storeAnswer({ text }, { valid: (v) => !!v && typeof v === 'object' && !Array.isArray(v) }) : null;
    if (!a || a.state !== 'data') return true;
    return !!(a.value.lstart && this._listingRoad()) || this._verifyAlive(a.value);
  }
  /** cure r1: the words an agent and a person read while the records cannot be read — what is held, and the door (For you, the file) */
  unreadWords(what = 'the job records cannot be read right now', which = this._unread.store ? 'store' : 'archive') {
    const u = this._unread[which], base = path.basename(which === 'store' ? this.file : this.archiveFile);
    if (u && u.early && this.initError) return `Background Work: ${what} — jobs engine down: ${this.initError}. VibeSpace reads ${base} at its next start. No record is lost: nothing is written over it.`;   // its start failed before that read: nothing to wait for, as the doors that ask `ready` say it
    if (u && u.early) return `Background Work: ${what} — VibeSpace has just started and has not read ${base} yet; ask again in a moment. No record is lost: nothing is written over it.`;   // B-574d
    const code = which === 'archive' && (u || this.archiveUnknown()) ? this._archiveCode() : u ? u.code : 'unknown';   // row B-1ec1 slice C (r14702): the archive's own hold, «not read yet» as its words say it
    // 主开发 r14721 point 5: THE FIRST READ's HOLD has no For-you item and no timer of its own — its sentence without what is not true of it
    if (which === 'archive' && this.archiveUnknown()) return `Background Work: ${what} — ${base} in VibeSpace's data folder could not be read (${code}). No record is lost: nothing is written over it.`;
    return `Background Work: ${what} — ${base} in VibeSpace's data folder could not be read (${code}); VibeSpace reads it again every few minutes, and For you says what to check. No record is lost: nothing is written over it.`;
  }
  /** one read again of an unreadable store, off this thread (fs.promises) — an answer is loaded as the boot loads it. Cure r1: the
   *  read is BOUNDED (READ_AGAIN_MS) and the NEXT try is armed BEFORE it is awaited — a mount that hangs rather than fails never
   *  stops the tries; one read is in flight a store (a hung one is waited on, never doubled), a slow one counted and said once */
  async _unreadRetry(which) {
    if (!this._unread[which] || this._unreadStopped) return;
    const file = which === 'store' ? this.file : this.archiveFile, base = path.basename(file);
    this._unreadRetrySoon(which);   // the next try first: whatever this one does
    // cure 2 (主开发 09:20Z): ONE IN FLIGHT A STORE covers the read AND the prefetch it serves (r2's prefetch ran outside the slot: a
    // second try could start over it) — a slow one is said once and WAITED ON, never doubled, never dropped (what it did — a set-aside
    // of torn bytes — is loaded, never lost to a newer try)
    if (this._unreadP[which]) return;
    if (which === 'archive') { try { const W = this._writer(); if (typeof W.pending === 'function' && W.pending(this.archiveFile)) return; } catch { /* no writer */ } }   // B-0248 step 3: a write still owed is never read past — the next try
    const job = this._unreadP[which] = (async () => {
      const read = await fs.promises.readFile(file, 'utf-8').then((text) => ({ text }), (error) => ({ error }));
      const a = SR.storeAnswer(read, { valid: which === 'store' ? STORE_SHAPE : Array.isArray });
      if (a.state === 'unreadable' || this._unreadStopped || !this._unread[which]) return { a, pre: null };
      return { a, pre: await this._unreadPrefetch(which, a, file) };   // cure r2: what the late load reads, off the loop
    })();
    const free = () => { if (this._unreadP[which] === job) this._unreadP[which] = null; };
    job.then(free, free);
    const ms = (this.d.unreadRetry && Number(this.d.unreadRetry.readMs) > 0) ? Number(this.d.unreadRetry.readMs) : READ_AGAIN_MS;
    let timer = null;
    const first = await Promise.race([job, new Promise((r) => { timer = setTimeout(() => r(null), ms); timer.unref?.(); })]);
    clearTimeout(timer);
    if (!first && !this._unreadSlow[which]++) this.d.log(`[jobs] ${base}: a read again did not answer in ${Math.round(ms / 1000)} s — the storage may hang; it is waited on (never doubled) and tried again on the same pace (said once)`);
    const got = first || await job.catch(() => null);
    if (!got || this._unreadStopped || !this._unread[which]) {
      this._ctlPre = null;
      // cure 3: torn bytes set aside, then the engine stopped before their load — said here; the next start's clean-up pass names the
      // held file to the person (records-held), and its prefix holds the clean-up
      if (got && got.pre && got.pre.bad) this.d.log(`[jobs] ${base}: its torn bytes were set aside as ${path.basename(got.pre.bad)} and the engine stopped before loading them — the next start names that file`);
      return;
    }
    const { a, pre } = got;
    if (a.state === 'unreadable') { this._unread[which].code = a.code; this._unreadMissingAt[which] = 0; return; }   // the next try is armed already
    // cure 3 (主开发 11:10Z, as if a must): a store that answers «missing» RIGHT AFTER an unreadable answer is READ ONCE MORE before
    // anything is written at its path — a storage that says «no such file» for a moment about a file that exists must not have it
    // written over by the next save: the hold stands until a SECOND read again says missing too
    if (a.state === 'missing' && !this._unreadMissingAt[which]) { this._unreadMissingAt[which] = now(); this.d.log(`[jobs] ${base}: a read again answered «no such file» — read once more before anything is written there (the hold stands)`); return; }
    const tries = this._unreadTries[which], was = this._unread[which];
    this._unread[which] = null;   // the answer is loaded as the boot loads it: torn bytes that still cannot be set aside hold again
    try {
      if (which === 'archive') { this.archive = null; this._archiveAnswer(a, pre); }
      else {
        for (const [id, j] of this.jobs) if (LS.isSkeleton(j)) this.jobs.delete(id);   // the skeletons of an earlier answer: the new answer rebuilds its own, or has the records
        this._loadAnswer(a, pre);
        this._skeletonsOwed = false;
        if (!this._unread.store && !this.readOnly) { this._adoptAndReplay(); this._dirty = true; }   // the boot's adoption, late: the records are this process's now
      }
    } finally { this._ctlPre = null; }
    if (!this._unread[which]) {
      if (this._unreadT[which]) { clearTimeout(this._unreadT[which]); this._unreadT[which] = null; }
      // cure 2 (主开发 09:20Z, THE LAW): the hold is LIFTED — the note marked done, «nothing was lost», the clean-up resumed — ONLY on a
      // WHOLE read. A file that is GONE, or torn bytes, end the hold with THEIR own true sentence, and the clean-up stays held
      if (a.state === 'data') { try { this._judgeNotifs(); } catch (e) { this.d.log('[jobs] the waiting notices could not be judged again:', e && e.message); } }   // its read r4 (S1): the records read again judge the waiting notices
      // 主开发 05:36Z — THE STASH'S OWN LAW: every change of what a conversation's strip shows is said to it, once. The records read again
      // (a whole read) or ended (gone, torn): a notice that waited for them shows — the judge gives a cleared job's the clear's words; a gone
      // or torn end lets them go as they are, FOR GOOD (their marks leave: a later hold never hides them again — its read's S2) — and a held
      // line's verdict (owner, subscriber) may be known now (its read's S1): each conversation holding a notice of a job is told
      if (a.state !== 'data' && !this._recordsHeld()) for (const l of this.pendingNotifs.values()) for (const n of l || []) this._unjudged.delete(n);
      const told = [...this.pendingNotifs].filter(([, l]) => (l || []).some((n) => n && n.jobId)).map(([cid]) => cid);
      for (const cid of told) { try { this.d.onStash?.(cid); } catch { } }
      if (a.state === 'data') this._unreadLift(which, was).catch((e) => this.d.log(`[jobs] ${base}: its note could not be lifted:`, e && e.message));
      else this._unreadEnded(which, was, a, pre).catch((e) => this.d.log(`[jobs] ${base}: its end could not be said:`, e && e.message));
      this._unreadTries[which] = 0; this._unreadSaid[which] = false; this._unreadSlow[which] = 0; this._unreadMissingAt[which] = 0;
      this.d.log(`[jobs] ${base} read again after ${tries} tr${tries === 1 ? 'y' : 'ies'}: ${a.state === 'data' ? `${a.value.length} record(s)` : a.state === 'missing' ? 'the file is GONE — the records it held are not here; a new list starts, the job-logs clean-up stays held' : `torn bytes, set aside${pre && pre.bad ? ` as ${path.basename(pre.bad)}` : ''} — rebuilt from the job logs; the job-logs clean-up stays held`} — ${this.readOnly ? 'a read-only engine writes nothing' : 'writes resume'}`);
      try { this.d.broadcast('jobs-updated', { reread: which }); } catch { }
      if (!this._recordsHeld()) this.forwardsReconcile('the job records read again');   // r3287: the records' lift asks too
      else if (this.archiveUnknown()) this._fwdWaitsArchive = true;   // row B-1ec1 slice C (主开发 r14721 point 3): the archive not read — the pass runs at its first answer
      if (which === 'store') this._flushAfterRead();   // r5680: what waited for the records (the boot's line of a VibeSpace started inside a job)
      if (which === 'store') this._vaultOwedDo('the records\' read');   // row B-1ec1 slice E (r15208)
      this.followSoon();   // the records' ids may be older than their conversations'
    }
  }
  /** cure r1 — 主开发's ruling (00:40Z): a read again that ANSWERED and LOADED lifts what the failure filed. The records are in
   *  memory now and nothing wrote over the file (B-f276), so the clean-up's hold has no ground: the note THIS process wrote (its
   *  `at` is this failure's) is marked done — renamed `<store>.unread-done-<ms>`, a name no hold reads — and its For-you items are
   *  resolved; the clean-up resumes at its next pass. A note that STOOD before (another process's failure) is left: it is not ours */
  async _unreadLift(which, was = null) {
    const base = path.basename(which === 'store' ? this.file : this.archiveFile), name = base + LS.NOTE_SUFFIX, at = this._unreadNoteAt[which];
    if (which === 'archive') this._unreadSweepSaid = false;
    if (this._logsNoteOwed[which]) this._unreadLiftedOwed[which] = this._logsNoteOwed[which];   // cure 2: a note still being written — marked done when it lands
    this._logsUnread[which] = null; this._logsNoteOwed[which] = null; this._unreadNoteAt[which] = null;
    const lifted = await this._noteDone(which, at);
    const items = this._unreadItems[which].splice(0);
    for (const id of items) { try { this.d.resolveNotice && this.d.resolveNotice(id); } catch { } }
    // cure r2, the ruling: the person who was told hears ONE TRUE SENTENCE of what happened — never «may already have been written over»
    if (items.length && was) this._forYou(null, M.forYouCopy(null, 'records-read-again', { store: base, error: was.code, when: was.at, until: now() }));
    if (lifted || items.length) this.d.log(`[jobs] ${base} was read again: ${lifted ? `its note ${name} is marked done (renamed), ` : ''}${items.length ? `${items.length} For-you item(s) resolved, ` : ''}the job-logs clean-up resumes`);
    return lifted;
  }
  /** cure 2: THIS process's note of a failure (its `at`) renamed `<store>.unread-done-<ms>` — a name no hold reads → renamed? */
  async _noteDone(which, at) {
    if (at == null || this.readOnly) return false;
    const base = path.basename(which === 'store' ? this.file : this.archiveFile), f = path.join(this.d.dataDir, base + LS.NOTE_SUFFIX);
    try { const n = JSON.parse(await fs.promises.readFile(f, 'utf8')); if (n && Number(n.at) === Number(at)) { await fs.promises.rename(f, path.join(this.d.dataDir, `${base}.unread-done-${now()}`)); return true; } } catch { }
    return false;
  }
  /** cure 2 (主开发 09:20Z, THE LAW): a read again that answered but NOT WHOLE — the file GONE, or torn bytes — ends the hold (writes
   *  resume: a new list, or the list rebuilt from the job logs as at a start) with ITS OWN true sentence, and the job-logs clean-up
   *  STAYS held — never «nothing was lost», never a clean-up over jobs whose records are not here:
   *  - gone: the note STANDS (no log of the jobs it held is removed until a person moves it); the failure's items are resolved and
   *    ONE item says what is gone (`records-gone`);
   *  - torn: the bytes set aside hold the clean-up across a restart (their name's prefix) and `store-corrupt` names them (filed by the
   *    load, as at a boot); the failure's note is marked done, its items resolved. Set aside nowhere, the load held again (no end) */
  async _unreadEnded(which, was, a, pre) {
    const base = path.basename(which === 'store' ? this.file : this.archiveFile), name = base + LS.NOTE_SUFFIX, at = this._unreadNoteAt[which];
    if (which === 'archive') this._unreadSweepSaid = false;
    const items = this._unreadItems[which].splice(0);
    for (const id of items) { try { this.d.resolveNotice && this.d.resolveNotice(id); } catch { } }
    if (a.state === 'missing') {
      this._unreadNoteAt[which] = null;   // the note stands: it is a person's to move now, no read's to lift
      this._unreadGoneOwed[which] = this._logsNoteOwed[which] || null;   // cure 3: its note still being written lands with no second item
      if (!this._logsUnread[which]) this._logsUnread[which] = 'ENOENT';
      if (!this.readOnly) this._forYou(null, M.forYouCopy(null, 'records-gone', { store: base, note: name, error: was && was.code, when: was && was.at, until: now() }));
      this.d.log(`[jobs] ${base}: the file was GONE when read again — the records it held are not here; ${name} holds the job-logs clean-up until a person moves it`);
      return false;
    }
    if (this._logsNoteOwed[which]) this._unreadLiftedOwed[which] = this._logsNoteOwed[which];
    this._logsNoteOwed[which] = null; this._unreadNoteAt[which] = null;   // `_logsUnread` stays: the load set it (the set-aside's hold)
    const done = await this._noteDone(which, at);
    this.d.log(`[jobs] ${base}: read again, its bytes were torn — set aside as ${pre && pre.bad ? path.basename(pre.bad) : '(nowhere: a read-only engine)'}, which holds the job-logs clean-up${done ? `; the failure's note ${name} is marked done` : ''}`);
    return done;
  }
  /** lane job-logs-sweep r3 §1 / r4: a records read that failed (anything but ENOENT) is a FACT the clean-up holds:
   *  - bytes that can be read but do not parse: renamed aside (`<store>.corrupt-<ms>`), else COPIED aside — before this load returns,
   *    so before any write of that store → its name
   *  - bytes that cannot be read (an I/O error — never set aside since B-f276: `_loadAnswer` calls this with exists=false),
   *    or a rename + copy that both failed: THIS PROCESS HOLDS the law's pass at once (`_logsNoteOwed`, round 4 §1) and the remover's
   *    child writes the store's ONE note `<store>.corrupt-unread` = {store, error, at} (round 4 §2: O_EXCL, no listing — EEXIST = a
   *    note already stands, nothing new filed), asked at once and again before every pass until it is on disk → null
   *  Lifted ONLY by a person moving the file: after this hub's own write, a read that succeeds proves nothing. Main thread: the load's
   *  failure branch makes no call the release's did not (its read + its existsSync; a rename; a copy only for bytes that did not
   *  parse) — no listing, no note write here (round 4 §3). A READ-ONLY engine writes nothing (round 4 §3). */
  _logsHeldFile(file, e, what, exists, pre = null) {
    const parseErr = e instanceof SyntaxError || (e && e.code === 'ENOTLIST');
    const code = String((e && (e.code || (parseErr ? 'did not parse' : e.message))) || 'unreadable').slice(0, 60);
    // round 4 §3: a READ-ONLY engine (a second server against a live lock) writes NOTHING into the live engine's data dir — no
    // set-aside, no copy, no note, no item (a file it left would hold the live engine's clean-up); it says the failure here only
    if (this.readOnly) { this.d.log(`[jobs] ${what} could not be read (${code}) — a read-only engine: nothing is set aside, noted or filed from it (the live engine reads its own)`); return null; }
    // memory holds NONE of those records now: the child re-reads that file at every pass of this process (`_logsUnread`) — after a
    // person moved the held file, what the file still lists keeps its runs (B-f276: this hub writes nothing over an unread store)
    this._logsUnread[what] = (e && (e.code || (parseErr ? 'did not parse' : 'unreadable'))) || 'unreadable';
    if (exists && pre) { if (pre.bad) return pre.bad; }   // B-f276 cure r2: the set-aside was made off the loop (the read again) — its answer
    else if (exists) {
      const bad = asideOf(file);
      try { fs.renameSync(file, bad); return bad; } catch (re) { this.d.log(`[jobs] ${what} could not be set aside (${(re && re.code) || re})${parseErr ? ' — copying its bytes aside' : ''}`); }
      if (parseErr) { try { fs.copyFileSync(file, bad, fs.constants.COPYFILE_EXCL); return bad; } catch (ce) { this.d.log(`[jobs] ${what}'s bytes could not be copied aside either (${(ce && ce.code) || ce})`); } }
    }
    this._logsNoteOwed[what] = { error: code, at: now() };   // round 4 §1: THE HOLD, at once — before this load returns
    this._logsNoteSoon();
    return null;
  }
  /** round 4 §1 / row B-1ec1 slice D (主开发 r15137): at the hub's EXIT a note still owed (its child had not written it, or could not) is
   *  HANDED TO THE STORE WRITER — this thread makes no call to the data folder for it. The writer's thread makes it with ONE exclusive
   *  open of the note's own name (`ownOnly` on an append: O_EXCL, as the child's — a note that stands is never written over, and no temp
   *  is left beside the store: a name `<store>.corrupt-unread.tmp-…` would hold the clean-up as a person's file). Rank 0 and the smallest:
   *  the exit's last pass lands it BEFORE its own write of that store, and the engine's lock goes only after it (_unlockAfterStore).
   *  OUTSIDE an exit (a suite's engine) it is on disk before the store's save is handed, as before. Its words are said at the write's
   *  answer. What is left uncovered: a crash between the failed load and the child's note (the in-process hold's window) */
  _logsNoteAtExit() {
    if (this.readOnly) return;
    for (const w of ['store', 'archive']) {
      const o = this._logsNoteOwed[w]; if (!o) continue;
      const base = path.basename(w === 'store' ? this.file : this.archiveFile), name = base + LS.NOTE_SUFFIX, file = path.join(this.d.dataDir, name); let said = false;
      const answered = (ok, e) => {
        if (ok || (e && e.code === 'EEXIST')) {
          if (this._logsNoteOwed[w] === o) this._logsNoteOwed[w] = null;
          this.d.log(`[jobs] ${w} could not be read (${o.error}) — ${ok ? `its note ${name} was written at the exit; it holds` : `the note ${name} already stands and holds`} the job-logs clean-up until a person moves it`);
        } else if (!said && !(e && e.code === 'EDROPPED')) { said = true; this.d.log(`[jobs] ${w} could not be read (${o.error}) and its note could not be written at the exit either (${(e && e.code) || e}) — the next start cannot know those records were unread`); }
      };
      try {
        const W = this._writer();
        W.dirty(file, { name: 'jobs-unread-note.write', rank: 0, ownOnly: true, produce: () => ({ append: JSON.stringify({ store: base, error: o.error, at: o.at }) }), onWritten: answered });
        (this._notesHanded || (this._notesHanded = [])).push(file);
        if (!(typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null)) this._onDisk(file, 'the note of a store that could not be read');
      } catch (e) { answered(false, e); }
    }
  }
  /** round 4 §1: the store's NOTE, written by the remover's child (never this thread) — one attempt at a time, asked at the failed load
   *  and again before every pass (paused or not) while a note is owed. → Promise (never rejects) */
  _logsNoteSoon() {
    if (this.readOnly) return Promise.resolve();
    const p = (this._logsNoteP || Promise.resolve()).then(() => this._logsWriteNotes()).catch((e) => { try { this.d.log('[jobs] job-logs: the note could not be asked for:', e && e.message); } catch { } });
    this._logsNoteP = p; p.then(() => { if (this._logsNoteP === p) this._logsNoteP = null; });
    return p;
  }
  async _logsWriteNotes() {
    const owed = ['store', 'archive'].filter((w) => this._logsNoteOwed[w]);
    if (!owed.length || this._logsStopped) return;
    // each owed note: its side (store | archive), the failure it records, its store's file name and its own (names only)
    const todo = owed.map((side) => { const base = path.basename(side === 'store' ? this.file : this.archiveFile); return { side, o: this._logsNoteOwed[side], base, file: base + LS.NOTE_SUFFIX }; });
    const a = await this._logsRemover().note(this.d.dataDir, todo.map((t) => ({ name: t.file, body: { store: t.base, error: t.o.error, at: t.o.at } })));
    for (const t of todo) {
      const r = a && !a.error && a.notes ? a.notes[t.file] : null;
      if (this._logsNoteOwed[t.side] !== t.o) {   // a newer failure meanwhile: its own attempt answers for it
        // cure 2 (the reading's race): a read again ENDED this failure while its note was being written — the note that landed is that
        // failure's: marked done at once, never left on disk with nothing to lift it
        if (r === 'written' && this._unreadLiftedOwed[t.side] === t.o) { this._unreadLiftedOwed[t.side] = null; this._noteDone(t.side, t.o.at).then((d) => { if (d) this.d.log(`[jobs] ${t.side}: the note ${t.file} landed after its failure had ended — marked done`); }, () => { }); }
        continue;
      }
      if (r === 'written' || r === 'stood') {
        this._logsNoteOwed[t.side] = null;
        if (r === 'written' && this._unreadGoneOwed[t.side] === t.o) {   // cure 3: «gone» was said for this very failure — no «unread» item after it
          this._unreadGoneOwed[t.side] = null;
          this.d.log(`[jobs] ${t.side}: the note ${t.file} landed after «gone» was said for the same failure — it holds the job-logs clean-up; no second item`);
        } else if (r === 'written') {
          this.d.log(`[jobs] ${t.side} could not be read (${t.o.error}) — the note ${t.file} holds the job-logs clean-up until a person moves it`);
          // «said» keyed by the note AND its moment: a note a person moved and a later failure wrote again is told again
          const v = this._logsSay(`${t.file}@${t.o.at}`, 'records-unread', { store: t.base, note: t.file, error: t.o.error, when: t.o.at });
          if (this._unread[t.side]) { this._unreadNoteAt[t.side] = t.o.at; if (v && v.id) this._unreadItems[t.side].push(v.id); }   // cure r1: OURS — lifted when a read answers
        } else this.d.log(`[jobs] ${t.side} could not be read again (${t.o.error}) — the note ${t.file} still holds the job-logs clean-up (not a new failure: nothing filed)`);
        if (this._logsUnnotedSaid.has(t.side)) this.d.log(`[jobs] job-logs: the note ${t.file} is on disk now — it holds the clean-up, also across a restart`);
        continue;
      }
      if (a && a.error === 'stopped') continue;
      const why = String((a && a.error) || (r && r.error) || 'no answer').slice(0, 60);
      if (this._logsUnnotedSaid.has(t.side)) continue;   // said once per process; the note is asked for again before each pass
      this._logsUnnotedSaid.add(t.side);
      this.d.log(`[jobs] ${t.side} could not be read (${t.o.error}) and no note of it could be written (${why}) — the job-logs clean-up removes nothing in this process; the note is tried again before each pass`);
      const vu = this._forYou(null, M.forYouCopy(null, 'records-unread-unnoted', { store: t.base, error: t.o.error, when: t.o.at }));
      if (this._unread[t.side] && vu && vu.id) this._unreadItems[t.side].push(vu.id);
    }
  }

  /** an item for a held file, «said» only once the For-you store has WRITTEN it (round 3 §6: the order — a crash between costs a
   *  second telling at worst, never none) */
  _logsSay(name, kind, opts) {
    (this._logsTelling || (this._logsTelling = new Set())).add(name);   // filed in this process: the pass never files it again while «said» waits
    const v = this._forYou(null, M.forYouCopy(null, kind, opts));   // §93: the copy minted at the door's call, never handed in
    if (v && v.ok === false) return v;   // refused (said in the log): asked again by the next process
    const w = v && typeof v.written === 'function' ? v.written() : null;
    if (w && typeof w.then === 'function') w.then(() => this._logsMarkSaid(name), () => { }); else this._logsMarkSaid(name);
    return v;
  }
  /** THE STORE'S SAVE GOES THROUGH THE STORE WRITER (lane lg-store-writes, B-0248 U4): jobs.json and job-notifications.json were
   *  written whole (temp + rename) ON THE MAIN THREAD at every save — the 2 s dirty tick and each act — and on the production
   *  hub's data mount that was 41 s of main-loop holds in five hours (20 holds, 3.9 s the longest), the largest store write
   *  left. Now both files hand their bytes to the writer by name (made when the write is due — a burst is one write): a
   *  direct save (an act: create, stop, start, rm, an answer, a claim) is URGENT (rank 0 + durable() — the writer's next
   *  writes, and the act's route answers once persisted() resolves); the 2 s tick and the exit are PACED. What must be on disk
   *  before what follows waits for that one file (_onDisk: the run's intent before its child, the boot's skeletons). */
  _save({ storeOnly = false, paced = false } = {}) {
    // a READ-ONLY engine (second server against a live lock) must never flush
    // its stale in-memory copy over the live engine's store (2.344.1 review
    // catch: shutdown()'s dirty-flush had no guard, and drainNotifs marks
    // dirty even in read-only mode)
    if (this.readOnly) { this._dirty = false; return; }
    try {
      const W = this._writer();
      // B-f276: an UNREAD store is never written over (its records are on disk, not here) — the notifications are their own file
      if (!this._unread.store) {
        // an act is URGENT by the writer's own flag (the U4/U5 cure: no durable() asked here — its 60 s timer and promise
        // served no answer; the route that answers waits through persisted())
        W.dirty(this.file, { name: 'jobs.write', ...(paced ? {} : { rank: 0, urgent: true }), produce: () => this._recordsBytes(), onWritten: (ok, e) => this._storeWritten(ok, e) });
        this._handedNote(this.file);
      }
      if (storeOnly) return;
      if (!this._notifsUnread) {   // the B-f276 remainder: a held notifications file is never written over
        W.dirty(this.notifsFile, { name: 'jobs-notifs.write', ...(paced ? {} : { rank: 0, urgent: true }), produce: () => this._notifsBytes() });
        this._handedNote(this.notifsFile);
      }
      this._dirty = false;
    } catch (e) { this.d.log('[jobs] save failed:', e.message); }
  }
  /** remainder of B-f276 (bl-jobs, 2.369.411 — THE STORE-READ LAW over job-notifications.json, every job notice still waiting for
   *  its conversation): data → loaded · missing → none · torn bytes → copied aside, then none · a read that FAILED (EIO, EACCES, a
   *  timeout on network storage) → HELD: nothing is written over the file (the release's `catch { }` started an empty map the next
   *  save wrote over every waiting notice), what is filed meanwhile waits here and is delivered as ever, and the file is read again
   *  off the main loop; read, its notices join what waits here */
  _loadNotifs(got = null) {   // got (row B-1ec1 slice E): read off the loop by the hub's start
    if (got) { this._notifsAnswer(got.notifs); return; }
    let read; try { read = { text: fs.readFileSync(this.notifsFile, 'utf-8') }; } catch (error) { read = { error }; }
    this._notifsAnswer(SR.storeAnswer(read, { valid: NOTIFS_SHAPE }));
  }
  _notifsAnswer(a) {
    // torn bytes at boot are HELD, not copied here: the copy aside is a store write, and the boot's main thread takes no new one
    // (test-store-write-census: the debt only shrinks) — the read again, off the loop, copies them aside and lifts (a read-only
    // engine writes nothing: torn bytes are no notices there)
    if (a.state === 'corrupt') a = this.readOnly ? { state: 'missing' } : { ...SR.afterSetAside(a, null), code: a.code };   // its read r3 (N4) / r4 (N3): said by its cause (`did not parse` — its zh / ja words)
    if (a.state === 'unreadable' && this.readOnly) a = { state: 'missing' };   // its read r1 (N4): a read-only engine writes nothing — no hold, no timers
    if (a.state === 'unreadable') return this._notifsHold(a);
    // B-574d: the FIRST read of an engine that waited for it — what arrived before (a put-back, a copy taken from the park) joins the file's
    // own, once; its save is handed, and the steps that waited for the read ride that landing (a read-only engine lands nothing: they wait on)
    const early = !!(this._notifsUnread && this._notifsUnread.early), owes = early && (this.pendingNotifs.size > 0 || !!this._drainedWhileHeld);
    if (early) this._notifsUnread = null;
    this.releasedAtBoot = [];
    if (a.state === 'data') this._notifsFrom(a.value, { merge: early, boot: true });
    if (!early) return;
    this._drainedWhileHeld = null;
    if (owes) { this._judgeNotifs(); this._notifsUrgent(); this._dirty = true; }
    if (!this.readOnly) this._notifsWaitsRide();
  }
  _notifsFrom(obj, { merge = false, boot = !merge } = {}) {
      for (const [cid, list0] of Object.entries(obj)) {
        const list = Array.isArray(list0) ? list0.filter((n) => n && typeof n === 'object' && !Array.isArray(n)) : [];   // its read r1 (N2): a torn entry never breaks the merge
        if (!list.length) continue;
        // its read r2 (N1): a crafted field never throws here (a throw at boot ended the whole engine): a stamp is a string, a time a number
        for (const n of list) { if (n.rt != null && typeof n.rt !== 'string') delete n.rt; else if (n.rt) (this._parkOnDisk || (this._parkOnDisk = new Set())).add(n.rt); if (n.ho != null && typeof n.ho !== 'string') delete n.ho; if (n.ts != null && typeof n.ts !== 'number') n.ts = typeof n.ts === 'string' ? (Number(n.ts) || 0) : 0; }
        // its read r1 (M1): at a read again, an entry of a job CLEARED after it was filed takes the clear's words (as clearJobs and
        // _stashNotif hold them) — the clear ran while the file was held and could not rewrite it
        // its read r2 (M1): at EVERY read — the boot's too: a clear made while the file was held, then a restart, kept the old words (the
        // record's clearedAt is in jobs.json; an archived record is read from the archive at the boot, the one load the sweep does next)
        this._judgeNotifsIn(list, { boot });   // its read r2 (M1) / r4 (S1): ONE judge — the boot, the merge, a record's read again
        // a hand-over the previous process did not settle (verify r2, the ladder's stash has the same rule): the
        // entries wait again, by name in the log — the shutdown waits for a hand-over in flight, so a stamp here is a
        // process killed mid-post
        // a notice DRAINED while the file was held (its copy put back at the boot, already in the file) leaves the merge: never twice — FIRST, so the journal
        // never says «waits again» for a copy the merge then removes (the read's should)
        if (merge && this._drainedWhileHeld && this._drainedWhileHeld.size) { for (let i = list.length - 1; i >= 0; i--) if (this._drainedWhileHeld.has(`${cid}\u0000${list[i].jobId}\u0000${list[i].ts}`)) list.splice(i, 1); }
        // B-574d (主开发 r15056): …and what it told MAY HAVE BEEN DELIVERED (the frame may have landed before the kill): said on the notice, so
        // it owes no wake (wakeOwed) — never posted again by itself, a second billed turn; it rides the next prompt, told as a possible repeat
        const ids = new Set();
        for (const n of list) if (n && n.ho) { ids.add(n.ho); delete n.ho; if (n.held && typeof n.held === 'object') n.held.maybeDelivered = true; }
        if (ids.size) { this.releasedAtBoot.push({ cid, ids: [...ids], n: list.length }); const ho = [...ids].filter((x) => x !== 'carry'), both = ids.has('carry') && ho.length > 0; this.d.log(`[jobs] ${cid}: ${[ids.has('carry') ? 'an unconfirmed answer\'s claim (carry)' : '', ho.length ? `a hand-over (${ho.join(', ')})` : ''].filter(Boolean).join(' and ')} ${both ? 'were' : 'was'} in flight when the previous server stopped — ${both ? 'their' : 'its'} job results wait again`); }   // lane report-mark-on-ack: a carry claim is an unconfirmed answer's, named apart from a hand-over
        const mine = merge ? (this.pendingNotifs.get(cid) || []).filter((n) => !list.includes(n)) : [];
        // B-574d: a copy PUT BACK before the read whose first put-back had landed is in the file already — kept once (restoreNotifs' own rule:
        // the job and the instant), and the one kept is MEMORY's: a hand-over that claimed it meanwhile takes out what it delivered by object
        if (merge && this._putBack) for (let i = list.length - 1; i >= 0; i--) if (mine.some((n) => this._putBack.has(n) && n.jobId === list[i].jobId && n.ts === list[i].ts)) list.splice(i, 1);
        if (merge) { const onDisk = new Set(list.map((n) => n && n.rt).filter(Boolean)); for (let i = mine.length - 1; i >= 0; i--) if (mine[i] && mine[i].rt && onDisk.has(mine[i].rt)) mine.splice(i, 1); }   // B-54b7 (iv): memory's copy of a park entry the file already holds leaves the merge (its park step still runs at the lift)
        if (!list.length && !mine.length) continue;
        this.pendingNotifs.set(cid, mine.length ? [...list, ...mine].sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0)) : list);   // a read again: what waited here joins the file's (no cap — the file's are the oldest, as a restore's)
      }
      if (merge && this._drainedWhileHeld) this._drainedWhileHeld = null;   // the lift's merge took them out; the set ends with the hold
      if (this.releasedAtBoot.length && !this.readOnly) this._saveNotifs();
  }
  /** its read r2 (M2): a CLEARED job's notices may still wait in the HELD file — the clear reaches them at the read, by the record's
   *  clearedAt; a record removed meanwhile leaves nothing to judge them by (they came back with the old words): its removal waits */
  _notifsClearedWords(id) { return `${id}'s content was cleared, and notices of it may still wait in job-notifications.json, which cannot be read right now — remove it once that file reads (VibeSpace reads it again every few minutes)`; }
  /** its read r4 (S1): THE ONE JUDGE of waiting notices by their jobs' clears (clearedAt / reclearedAt against the notice's ts) — at
   *  the boot, at the merge, and when jobs.json or the archive reads again (a clear made while the notices were held, then a restart
   *  whose boot found the records held, kept the old words: nothing judged them again). `boot`: the archive may be read here (the
   *  boot's thread); mid-life only the archive in memory is asked. A rewrite marks the store dirty (written by the next tick). */
  _judgeNotifsIn(list, { boot = false } = {}) {
    // store (5) cure (2): while the job records or the archive are HELD a clear cannot be judged — the notices wait (marked), judged
    // at the records' read again (`_judgeNotifs`); a hold that ENDS without a whole read lets them go as they are (nothing to judge by)
    // 主开发 04:33Z (1): at the boot the ARCHIVE is loaded ONCE before the held check (a list naming a job jobs.json has not) — loaded
    // lazily by the first such notice, an archive whose hold began INSIDE this judge let that first list out with a cleared job's old words
    if (boot && !this.archive && !this.readOnly && list.some((n) => n && n.jobId && !this.jobs.has(n.jobId))) this._archiveAtBoot();
    if (this._recordsHeld()) { for (const n of list) if (n && n.jobId) this._unjudged.add(n); return; }
    for (const n of list) {
      if (!n || !n.jobId) continue;
      this._unjudged.delete(n);
      const j = this.jobs.get(n.jobId) || (this.archive || []).find((r) => r && r.id === n.jobId);   // the boot's ONE archive load is above (主开发 04:33Z (1))
      if (j && j.clearedAt && !(Number(n.ts) > Math.max(j.clearedAt, j.reclearedAt || 0)) && (n.text !== CLEARED_TEXT || n.jobName !== CLEARED_TEXT)) { n.jobName = CLEARED_TEXT; n.text = CLEARED_TEXT; this._dirty = true; }
    }
  }
  _judgeNotifs() { for (const list of this.pendingNotifs.values()) this._judgeNotifsIn(list || []); }
  /** store (5) cure: the job records (jobs.json) or the archive are held — a missing record is UNKNOWN, a clear unjudgeable */
  _recordsHeld() { return !!(this._unread && (this._unread.store || this._unread.archive)) || this.archiveUnknown(); }   // row B-1ec1 slice C: an archive not read yet is held too (r14702 (3): unknown keeps)
  /** a notice that waits for the records' first whole read (cure (2)) */
  _waitsForRecords(n) { return !!n && this._recordsHeld() && this._unjudged.has(n); }
  /** the boot's archive for the notices' judge (its read r3, N1): a throw is said, never the boot's end */
  _archiveAtBoot() { try { return this._loadArchive() || []; } catch (e) { this.d.log('[jobs] the archive could not be read for the notices\' judge:', e && e.message); return []; } }
  _notifsHold(a) {
    this._notifsUnread = { code: a.code, why: a.why, at: (this._notifsUnread && this._notifsUnread.at) || now() };
    // its read r3 (S1): the archive is in memory before any read again — a clear of an archived job made while held is judged at the
    // read (mid-life the read again never reads the archive on the loop); its own hold is its own (a throw here never ends the boot)
    if (!this.readOnly && !this.archive) { try { this._loadArchive(); } catch (e) { this.d.log('[jobs] the archive could not be read at the notices\' hold:', e && e.message); } }
    this.releasedAtBoot = this.releasedAtBoot || [];
    if (!this._notifsUnreadSaid) {
      this._notifsUnreadSaid = true; this.d.log(`[jobs] job-notifications.json could not be read (${a.code}: ${a.why}) — held: the notices waiting in it are kept, nothing is written over it, new ones wait here, and it is read again off the main loop`);
      // its read r1 (M2): said where the person looks — ONE For-you item, resolved once the file reads
      if (!this._notifsItem) { const v = this._forYou(null, M.forYouCopy(null, 'notifs-unread', { error: a.code, when: this._notifsUnread.at })); if (v && v.id) this._notifsItem = v.id; }
    }
    this._notifsRetrySoon();
  }
  /** the steps that waited for the file's read (_afterNotifsLift) ride the landing of the notices as they are NOW */
  _notifsWaitsRide() {
    const waits = this._notifsLiftWaits || []; this._notifsLiftWaits = [];
    for (const w of waits) { if (w.done) continue; this._ride(this.notifsFile, w.what, w.step).then((r) => { if (w.done) return; w.done = true; if (w.t) clearTimeout(w.t); w.resolve(r); }, (e) => { if (w.done) return; w.done = true; if (w.t) clearTimeout(w.t); w.resolve({ landed: false, why: (e && e.message) || String(e) }); }); }
  }
  /** job-notifications.json is held — its read failed, or this engine has not read it yet: a step that needs its landing waits for the read
   *  (a read-only engine writes nothing and holds nothing; one that is read-only only because its lock is not read yet still waits) */
  _notifsWait() { const u = this._notifsUnread; return !!u && (!this.readOnly || u.early === true); }
  _notifsRetrySoon() {
    if (this._notifsT || this._unreadStopped) return;
    const n = this._notifsTries = (this._notifsTries || 0) + 1;
    const t = this._notifsT = setTimeout(() => { this._notifsT = null; this._notifsRetry().catch((e) => { this.d.log('[jobs] job-notifications.json read again failed:', e && e.message); this._notifsRetrySoon(); }); }, SR.retryDelay(n, this._unreadCfg()));
    t.unref?.();
  }
  /** one read again, OFF this thread; ONE in flight; the next try armed FIRST; a «missing» right after an unreadable answer is
   *  read once more; torn bytes then copied aside off the loop (no place for them: the hold stands) */
  async _notifsRetry() {
    if (!this._notifsUnread) return;
    this._notifsRetrySoon();
    // its read r2 (N3) / r4 (N4): a For-you filing the store refused (full) is asked again at each try — a hanging read too
    if (!this._notifsItem) { const v = this._forYou(null, M.forYouCopy(null, 'notifs-unread', { error: this._notifsUnread.code })); if (v && v.id) this._notifsItem = v.id; }
    if (this._notifsP) return;
    const p = this._notifsP = fs.promises.readFile(this.notifsFile, 'utf-8').then((text) => ({ text }), (error) => ({ error }));
    // its read r2 (N5) / r3 (M1): a read that does not answer within the store's bound is SAID (once) and WAITED FOR — the one slot
    // stays held until it settles (a let-go read keeps its thread of the pool: a new read per try ran it dry), the tries stay armed
    const ms = (this.d.unreadRetry && Number(this.d.unreadRetry.readMs) > 0) ? Number(this.d.unreadRetry.readMs) : READ_AGAIN_MS;   // the store's bound
    const tm = setTimeout(() => { if (this._notifsP === p && !this._notifsSlowSaid) { this._notifsSlowSaid = true; this.d.log(`[jobs] job-notifications.json: a read again has not answered in ${ms / 1000} s — it is waited for (one read at a time); the tries stay armed`); } }, ms);
    tm.unref?.();
    const read = await p; clearTimeout(tm);
    if (!this._notifsUnread || this._unreadStopped) { if (this._notifsP === p) this._notifsP = null; return; }
    let a = SR.storeAnswer(read, { valid: NOTIFS_SHAPE });
    // its read r2 (N2): the one-in-flight slot is held over the copy aside too — a later try never copies the same torn bytes again
    const done = () => { if (this._notifsP === p) this._notifsP = null; };
    if (a.state === 'unreadable') { done(); this._notifsUnread.code = a.code; this._notifsMissingAt = 0; return; }
    if (a.state === 'missing' && !this._notifsMissingAt) { done(); this._notifsMissingAt = now(); return; }
    // its read r3 (S1) / r4 (N1, after the read's own answer): the notices are judged by their jobs' records (a clear made while held) — while jobs.json or the archive is
    // held itself, the read waits (the tries stay armed): never merged unjudged
    if (this._unread.store || this._unread.archive) { done(); if (!this._notifsJudgeSaid) { this._notifsJudgeSaid = true; this.d.log('[jobs] job-notifications.json reads again, but the job records that judge its notices are held — it waits for them'); } return; }
    if (a.state === 'corrupt') {
      const bad = asideOf(this.notifsFile); let to = null;
      if (!this.readOnly) { try { await fs.promises.copyFile(this.notifsFile, bad, fs.constants.COPYFILE_EXCL); to = path.basename(bad); } catch { } }
      done();
      if (this._unreadStopped || !this._notifsUnread) return;   // its read r1 (N3): the engine ended (or a newer try read) during the copy
      a = SR.afterSetAside(a, to);
      if (a.state === 'unreadable') { this._notifsUnread.code = a.code; return; }
    }
    done();
    const was = this._notifsUnread, waiting = [...this.pendingNotifs.values()].reduce((k, l) => k + l.length, 0);
    this._notifsUnread = null; this._notifsMissingAt = 0; this._notifsTries = 0; this._notifsUnreadSaid = false; this._notifsSaveSaid = false;
    if (this._notifsT) { clearTimeout(this._notifsT); this._notifsT = null; }
    if (a.state === 'data') this._notifsFrom(a.value, { merge: true });
    this._drainedWhileHeld = null;   // the set ends with the hold, whatever the read answered (a merge, a file GONE, torn bytes set aside)
    const now2 = [...this.pendingNotifs.values()].reduce((k, l) => k + l.length, 0);
    this.d.log(`[jobs] job-notifications.json read again (held since ${new Date(was.at).toISOString()}, ${was.code}): ${a.state === 'data' ? `${now2 - waiting} notice(s) read` : a.setAside ? `torn bytes, kept aside as ${a.setAside}` : 'the file is GONE'} — ${waiting} that waited here kept`);
    const L = this._saveNotifs(); this._dirty = true;
    // the census cure ((b), a word to a person follows): the held file's For-you item is resolved once the merged notices are ON DISK —
    // landed now, or at their landing (never «resolved» over a store the disk does not hold yet)
    const resolveHeld = () => { if (this._notifsItem) { const id = this._notifsItem; this._notifsItem = null; try { this.d.resolveNotice && this.d.resolveNotice(id); } catch { } } };   // its read r1 (M2): the item resolved
    if (L && L.ok) resolveHeld(); else this._ride(this.notifsFile, 'the held notices read again', resolveHeld);
    // must 2: the steps that waited for the lift (a hand-over's put-back while held) ride THIS save's landing — never before it
    this._notifsWaitsRide();
    this._flushAfterRead();   // B-574d: what waited for the notices' own read
    // its read r2 (S2): a read again that found the file GONE or TORN lost what waited in it — said where the person looks, never only in the journal
    if (a.state !== 'data') this._forYou(null, M.forYouCopy(null, 'notifs-lost', { file: a.setAside || path.basename(this.notifsFile) }));
    for (const cid of this.pendingNotifs.keys()) { try { this.d.onStash?.(cid); } catch { } }   // its read r1 (S1): each conversation's strip and its held count follow
    try { this.d.broadcast('jobs-updated', { notifs: true }); } catch { }
    this.followSoon();   // …and whose they are now
  }

  // ── TRIAGE ARCHIVE (2026-09-14, docs/design-background-work.md §13) ─────
  _loadArchive() {
    if (this.archive) return this.archive;
    // B-f276: THE STORE READ (src/store-read.js), as the store's — a failed read is kept and written by nothing (the release set
    // the live archive aside when its stat answered, else started it empty under a write of the next sweep's records over it)
    // B-0248 step 3: an archive write this PROCESS still owes (an engine's own, or the last engine's in this process) is never read
    // past — the archive is held UNREAD (_archiveOwedHold: none of a failed read's notes), read again off the loop at that write's landing
    let owedStill = null;
    // …never flushed here (r1908 (5): no synchronous write on the loop): the read again (_unreadRetry) waits for the landing itself
    try { const W = this._writer(); if (typeof W.pending === 'function' && W.pending(this.archiveFile)) owedStill = 'its write has not landed yet'; } catch { /* no writer: nothing owed */ }
    if (owedStill) return this._archiveOwedHold(owedStill);
    if (this._unread.archive && this._unread.archive.owed) return [];   // held until ITS read again lifts it (never a read on the loop past the hold)
    // row B-1ec1 slice C (主开发 r14702): AFTER THE BOOT's FIRST TURN THE ARCHIVE IS NEVER READ ON THE LOOP — its first read is asked off
    // it (one ask in flight for the engine: a held one is asked again here); until it answers a caller that cannot wait gets nothing of
    // it (`this.archive` stays null: NOT READ, never «an empty archive») and judges on «unknown» (_archiveUnknown) — never «no such job»
    if (this._offLoop) this._turned = true;   // slice E: at the hub's start no turn reads it on the loop — asked off it, «not read» from here
    if (this._turned) { this._archiveAsk(); return []; }
    let read;
    try { read = { text: fs.readFileSync(this.archiveFile, 'utf-8') }; } catch (error) { read = { error }; }
    this._archiveAnswer(SR.storeAnswer(read, { valid: Array.isArray }));
    return this.archive;
  }
  /** row B-1ec1 slice C (主开发 r14702): THE ARCHIVE NOT READ YET — after the boot's first turn and before its first read answered (out,
   *  or held: a read that did not answer inside the line's bound). Every road that would judge «not in the archive» asks this first:
   *  unknown keeps (a view, the owner lookup, the Ports' «is its job gone»), a writer refuses by name, the job-logs clean removes nothing */
  archiveUnknown() { return !this.archive && !!this._turned; }
  /** 主开发 r16091: THE ARCHIVE CANNOT BE ANSWERED FROM — not read yet, or HELD (after a read that failed `this.archive` is an empty list that
   *  stands for nothing; under an owed write it is null). A door asks this before it says «none», «no such job» or a count: «not known» is never «none» */
  archiveHeld() { return this.archiveUnknown() || !!(this._unread && this._unread.archive); }
  /** the hold's code as its words say it: «not read yet» (and the line's own codes) worded by recWaitWords, any other code as it is */
  _archiveCode() { const u = this._unread.archive, code = u ? u.code : 'not read yet'; if (u && u.owed) return 'its last write has not landed yet'; return REC_UNANSWERED.has(code) ? recWaitWords(code) : String(code || 'unknown'); }   // 主开发 r14731 (b): an owed write's hold worded, never the raw code to a person
  /** row B-1ec1 slice C (主开发 r14702 (1), (2)): THE ARCHIVE's FIRST READ, OFF THE LOOP — ONE ask in flight for the whole engine (a second
   *  asker joins it). Its answer takes TODAY's roads (_archiveAnswer): whole data is the archive; NO FILE is an empty archive at once,
   *  never held; torn bytes or a read that FAILED take their own road (their notes and items as today). Only a read that did not ANSWER
   *  inside the line's bound HOLDS (_archiveFirstHold: none of a failed read's notes or items); a held archive is asked again by its next
   *  asker (a road that can wait, the sweep's archive turn, a read-through) — never a timer of its own — and the answer, when it comes,
   *  lifts the hold. An archive write this process still owes is never read past (the owed hold). → Promise of the archive, or null (the
   *  engine stopped, an owed write holds it) */
  _archiveAsk() {
    if (this.archive) return Promise.resolve(this.archive);
    if (this._archiveAskP) return this._archiveAskP;
    if (this._unreadStopped || this._archiveDisarmed || (this._unread.archive && !this._unread.archive.first)) return Promise.resolve(this.archive || null);   // 主开发 r14721 point 6: a failed read's or an owed write's hold — its own read again lifts it; no read is started here
    { let owed = false; try { const W = this._writer(); owed = typeof W.pending === 'function' && W.pending(this.archiveFile); } catch { /* no writer: nothing owed */ } if (owed) { this._archiveOwedHold('its write has not landed yet'); return Promise.resolve(null); } }
    const bound = this.d.recReadBoundMs || REC_READ_BOUND_MS;
    let inBound = null; const bounded = new Promise((r) => { inBound = r; });
    const t = setTimeout(() => { if (this._archiveAskP === p && !this.archive && !this._unread.archive && !this._unreadStopped) this._archiveFirstHold(bound); inBound(); }, bound); t.unref?.();
    const p = this._archiveAskP = (this.d.archiveFs || fs.promises).readFile(this.archiveFile, 'utf-8').then((text) => ({ text }), (error) => ({ error })).then((read) => {   // d.archiveFs: a suite's stand-in file layer for the archive (its own seam: a records' stand-in never holds it)
      const a = SR.storeAnswer(read, { valid: Array.isArray });   // r14702 (1)
      return a.state === 'corrupt' && !this._unreadStopped && !this._archiveDisarmed ? this._unreadPrefetch('archive', a, this.archiveFile, { first: true }).then((pre) => ({ a, pre })) : { a, pre: null };   // slice E: torn bytes are set aside off the loop too, before their answer is taken
    }).then(({ a, pre }) => {
      clearTimeout(t); if (this._archiveAskP === p) { this._archiveAskP = null; this._archiveInBound = null; }
      inBound();
      if (this._unreadStopped || this._archiveDisarmed) return null;
      const held = this._unread.archive && this._unread.archive.first ? this._unread.archive : null;
      if (this.archive || (this._unread.archive && !held)) return this.archive;   // read by another road meanwhile, or another hold owns it (an owed write's)
      if (held) { this._unread.archive = null; this._unreadSweepSaid = false; }
      this._archiveAnswer(a, pre);   // r14702 (1): today's roads — data, no file (empty, never held), torn, failed
      this._archiveFirstLanded(held); this._followRead();
      return this.archive;
    });
    this._archiveInBound = bounded;
    return p;
  }
  /** r14702 (1): the first read did not ANSWER inside the line's bound — the archive is HELD, its own words (unreadWords), none of a failed
   *  read's notes or items (nothing failed), said once in the journal in the hold's own form; asked again by its next asker */
  _archiveFirstHold(bound) {
    const base = path.basename(this.archiveFile), code = 'not read yet', why = `its first read did not answer within ${Math.round(bound / 1000)} s`;
    this._unread.archive = { code, why, at: now(), first: true };
    this.d.log(`[jobs] ${base} could not be read (${recWaitWords(code)}: ${why}) — kept as it is, never set aside: nothing writes ${base} until a read answers`);
  }
  /** the first read ANSWERED (inside the bound, or at last after its hold): what waited for the records is judged now, as a lifted hold's
   *  read judges it — the waiting notices, each conversation holding one told, the forwards' pass a held archive refused, the panel */
  _archiveFirstLanded(held) {
    if (held) this.d.log(`[jobs] ${path.basename(this.archiveFile)} read again after 1 try: ${this._unread.archive ? `it could not be read (${this._unread.archive.code}) — held by its own road` : `${this.archive.length} record(s)`}`);
    try { this.d.broadcast('jobs-updated', { archived: [] }); } catch { }   // 主开发 r14721 point 4: the pages told at EVERY first answer (a panel that asked in the first moments never keeps «none»)
    if (this._recordsHeld()) return;
    // the notices that waited for the records (_unjudged is a WeakSet — no size: asked of the pending lists themselves; the kit's quiet read of
    // ⑮ (z4) at 67cc8e67b found the size test always false — nothing that waited was ever judged at the archive's answer)
    if (this._unjudged && [...this.pendingNotifs.values()].some((l) => (l || []).some((n) => n && this._unjudged.has(n)))) {
      try { this._judgeNotifs(); } catch (e) { this.d.log(`[jobs] the waiting notices could not be judged again at the archive's answer (${(e && e.code) || 'error'})`); }   // r14731 (d): its code alone
      for (const [cid, l] of this.pendingNotifs) if ((l || []).some((n) => n && n.jobId)) { try { this.d.onStash?.(cid); } catch { } }
    }
  }
  /** row B-1ec1 slice C (主开发 r14702): what a road that CAN WAIT awaits before it reads the archive — the first read's answer inside the
   *  line's bound; null when there is nothing to wait for (read, or before the boot's first turn). A HELD archive is asked again here and
   *  answered at once, held: one stall is waited for once, never at every asker */
  archiveRead() {
    if (this.archive || !this._turned) return null;
    this._archiveAsk();
    if (this._unread.archive) return null;
    return this._archiveInBound || null;
  }
  /** B-0248 step 3 (r1908 (5), its fresh read's should): an archive write this PROCESS still owes (a second engine in one process) holds
   *  the archive UNREAD — refused to every writer, «not reached» to a clear, none of its records in memory (the clean-up reads the file
   *  itself) — with NONE of a failed read's notes or items (nothing failed), and it is read again OFF the loop at THAT write's landing
   *  (never a flush on the loop, never the unread backoff). → [] while held */
  _archiveOwedHold(why) {
    if (this._unread.archive && this._unread.archive.owed) return [];
    const base = path.basename(this.archiveFile);
    const hold = this._unread.archive = { code: 'EOWED', why: `the last write of ${base} is still owed (${why})`, at: now(), owed: true };
    this.d.log(`[jobs] ${base}: a write this process still owes has not landed — held unread until it lands, then read again off the loop`);
    // r2255 (2): the read again looks at the writer once more BEFORE it loads — a write this process handed meanwhile (another engine's)
    // is waited for again at ITS landing, never loaded past
    const owedNow = () => { try { const W = this._writer(); return typeof W.pending === 'function' && W.pending(this.archiveFile); } catch { return false; } };
    const again = () => {
      if (this._unread.archive !== hold || this._archiveDisarmed) return;
      if (owedNow()) { this._ride(this.archiveFile, 'the owed archive read again', again); return; }
      fs.promises.readFile(this.archiveFile, 'utf-8').then((text) => ({ text }), (error) => ({ error })).then((read) => {
        if (this._unread.archive !== hold || this._archiveDisarmed) return;
        if (owedNow()) { this._ride(this.archiveFile, 'the owed archive read again', again); return; }   // handed while it read: read at THAT landing
        this._unread.archive = null; this.archive = null; this._unreadSweepSaid = false;   // (a later real hold says its sweep line again)
        const late = SR.storeAnswer(read, { valid: Array.isArray }); this._archiveAnswer(late);   // a read that FAILS now is a failed read: its own road
        try { this.d.broadcast('jobs-updated', { archived: [] }); } catch { }
        this.followSoon();
      });
    };
    this._ride(this.archiveFile, 'the owed archive read again', again);
    return [];
  }
  _archiveAnswer(a, pre = null) {
    if (a.state === 'data') {
      this.archive = a.value.filter((r) => r && typeof r === 'object' && r.id).map(skeletonAccess);
      // B-ef97: a skeleton built while the archive could not answer may stand for an id the archive holds — that id has its record
      // here, the skeleton goes (else a person's acknowledgement would one day archive it OVER the real record, replace-by-id)
      let dropped = 0;
      if (this.jobs.size) { const held = new Set(this.archive.map((r) => r.id)); for (const [id, j] of this.jobs) if (LS.isSkeleton(j) && held.has(id)) { this.jobs.delete(id); dropped++; } }
      if (dropped) { this._dirty = true; this.d.log(`[jobs] ${dropped} recovered skeleton(s) dropped: the archive holds their records`); }
    }
    else {
      // lane job-logs-sweep r3 §1 / r4: as the store's — the bytes set aside before this load returns (renamed, else copied), else the
      // archive's note, THIS PROCESS HOLDING until it is on disk; ENOENT alone is «no records». Round 4 §3: the failed load's
      // main-thread calls are its read (B-f276: no existsSync, no rename of bytes it could not read) and a set-aside of torn bytes
      if (a.state === 'unreadable') { this._unreadHold('archive', a); this._logsHeldFile(this.archiveFile, a.error, 'archive', false); }
      else if (a.state === 'corrupt') {
        const e = a.error || Object.assign(new Error('the archive is not a list of records'), { code: 'ENOTLIST' });   // lane job-logs-sweep r2: a non-list was read as [] with no bytes kept
        const bad = this._logsHeldFile(this.archiveFile, e, 'archive', true, pre);
        if (bad) {
          this.d.log('[jobs] archive corrupt → preserved at', bad, '—', e.message);
          // lane job-logs-sweep r2: the FIRST time the owner hears of it (the release said it in the console only) — the records first, the clean-up second
          this._logsSay(path.basename(bad), 'records-held', { file: path.basename(bad) });
        } else this._unreadHold('archive', SR.afterSetAside(a, null));   // B-f276: the torn bytes' only copy (主开发 r16110: a READ-ONLY engine holds too, in memory — it writes nothing, and its empty list stands for nothing)
      }
      this.archive = [];
    }
    this.archive.sort(archiveOrder);
    if (a.state === 'data' || a.state === 'missing') { this._skeletonsOwedBuild(); this._takeOutsOwed(); }   // row B-1ec1 slice C (主开发 r14721 point 3): what waited for the archive's whole answer
    else if (a.state === 'corrupt' && !this._unread.archive) this._owedAtTorn();   // 主开发 r14731 (a): torn bytes SET ASIDE — the owed paid or cleared, said which (not set aside: held, both kept owed)
    this._fwdAtAnswer();   // 主开发 r14731 (e): every road of an answer clears the forwards' wait
  }
  /** 主开发 r14731 (a): THE ARCHIVE ANSWERED TORN and its bytes were SET ASIDE (an empty archive now, its old records a person's to move):
   *  the owed skeletons are PAID (no record of the archive stands now, so none is beside one — as a boot over a torn archive builds
   *  them) and the owed take-outs are CLEARED (the stale copies are in the bytes set aside, no longer in the archive) — said once */
  _owedAtTorn() {
    const sk = this._skeletonsAfterArchive, n = sk ? sk.ids.length : 0, t = this._takeOutOwed ? this._takeOutOwed.size : 0;
    if (!sk && !t) return;
    this._skeletonsOwedBuild();
    if (this._takeOutOwed) this._takeOutOwed.clear();
    this.d.log(`[jobs] ${path.basename(this.archiveFile)} answered torn and its bytes were set aside: ${n} owed skeleton(s) built, ${t} owed take-out(s) dropped (their stale copies are in the bytes set aside)`);
  }
  /** 主开发 r14731 (e): a forwards' pass refused while the archive was not read runs at the archive's answer, on every road (the first ask,
   *  the owed hold's read, a failed read's read again); still held by another hold: the flag clears and that hold's lift asks it */
  _fwdAtAnswer() {
    if (!this._fwdWaitsArchive || this.archiveUnknown()) return;
    this._fwdWaitsArchive = false;
    if (!this._recordsHeld()) this.forwardsReconcile('the archive read');
  }
  /** 主开发 r14721 point 3: A TORN STORE's SKELETONS whose archive ids could not be read at the late load (the archive not read) are built
   *  at the archive's whole answer — never one beside an id the archive holds (the double record of an older row) */
  _skeletonsOwedBuild() {
    const sk = this._skeletonsAfterArchive; if (!sk || !this.archive) return;
    this._skeletonsAfterArchive = null;
    const held = new Set(this.archive.map((r) => r.id)); let n = 0;
    for (const id of sk.ids) { if (held.has(id) || this.jobs.has(id)) continue; this.jobs.set(id, skeletonOf(id)); n++; }
    if (n && sk.bad) this._dirty = true;   // written back as the load writes them: only once the torn bytes are safe beside it
  }
  /** 主开发 r14721 point 3: A LIVE JOB REMOVED WHILE THE ARCHIVE WAS NOT READ — its stale archived copy (a crash between an archive's landing
   *  and jobs.json's) is taken out at the archive's whole answer, hidden while it is taken out; never skipped for good */
  _takeOutsOwed() {
    const owed = this._takeOutOwed; if (!owed || !owed.size || !this.archive || this._unread.archive || this.readOnly) return;
    const ids = [...owed].filter((id) => !this.jobs.has(id) && !this._archiveHandedIds.has(id) && this.archive.some((r) => r && r.id === id));
    owed.clear(); for (const id of ids) owed.add(id);   // an id the archive does not hold (or live again) owes nothing
    if (!ids.length) return;
    for (const id of ids) this._archiveTakingOut.add(id);
    const w = this._writeArchive(this._archiveNext().filter((r) => !ids.includes(r.id)), { onLanded: () => { for (const id of ids) this._archiveTakingOut.delete(id); } });
    if (!w.ok) { for (const id of ids) this._archiveTakingOut.delete(id); return; }   // 主开发 r14731 (a): the write REFUSED — the take-outs stay OWED (paid at the archive's next whole answer), never skipped for good
    owed.clear();
  }
  /** THE archive write — THROUGH THE STORE WRITER (B-0248 step 3, lane bl-loop-b, 主开发 r1478/r1506): an act (jobs-archive.write,
   *  rank 0), its bytes made NOW, at the hand-off (frozen: never the live array). → at once {ok:false, error} for a refusal BY NAME
   *  (read-only, an UNREAD archive — nothing handed, `answer` never called), else {ok:true, handed:true}; `answer({ok, error?})` at
   *  the LANDING, on the writer's answer road (an answer still waiting at the hub's stop goes out inside its exit flush — the exit
   *  lands a handed archive whole: rank 0). Not landed (failed, or past the writer's bound) is LOUD (log + telemetry) and changes
   *  NOTHING in memory — every caller mutates the store only after ok (verifier 2026-09-16: the sweep used to release records
   *  FIRST, so one swallowed ENOSPC/EACCES/EROFS deleted them for good under a log line that said "archived"); the writer keeps it
   *  and writes it again, and what lands later is what every reader sees (`_archiveWritten`) */
  _writeArchive(next, { onLanded = null, answer = null, replyMs = null, ended = null } = {}) {
    if (this.readOnly) return { ok: false, error: 'read-only' };
    // B-f276: an UNREAD archive is never written over — its records are on disk, not in memory (every caller keeps its records)
    if (this._unread.archive || this.archiveUnknown()) return { ok: false, error: `${path.basename(this.archiveFile)} could not be read (${this._archiveCode()}) — it is not written over until a read answers` };   // row B-1ec1 slice C: an archive not read yet too — its builders started from nothing of it
    const arr = next || this._archiveNext();
    let bytes, W;
    try { bytes = storeBytes(arr); W = this._writer(); } catch (e) { return { ok: false, error: e.message }; }
    const seq = ++this._archiveSeq;
    this._archivePending = arr;
    W.dirty(this.archiveFile, { name: 'jobs-archive.write', rank: 0, urgent: true, produce: () => { this._archiveProduced = { arr, seq }; return bytes; }, onWritten: (ok, e) => this._archiveWritten(ok, e) });
    // THE STEP RIDES THE REAL LANDING (the writer's afterLanding — its read's MUST: a write the storage refuses is the writer's to
    // write again, one held past a bound is not a failed one): the records' release, a removal's end, run only once the archive that
    // holds it is on disk, however late; never at a bound. Only the REPLY (a door's) has a bound of its own
    const step = () => { if (this._archiveDisarmed) { if (ended) { try { ended(); } catch { } } return null; } this._archiveWritten(true); return onLanded ? onLanded() : null; };   // r1908: what an ENDED engine leaves undone is said (`ended`)
    const reply = (landed) => { if (!answer) return; try { answer(landed ? { ok: true } : { ok: false, notDurable: true, error: 'its write is not on disk yet (queued or refused by the storage) — it lands by itself' }); } catch (e) { this.d.log('[jobs] an archive answer failed:', (e && e.message) || e); } };
    this._ride(this.archiveFile, 'the archive', step, { timeoutMs: replyMs, answer: reply });
    return { ok: true, handed: true, seq };
  }
  /** what LANDED is the archive every reader sees (monotonic: an older answer never puts an older archive back) */
  _archiveLanded(arr, seq) {
    if (seq <= this._archiveLandedSeq) return;
    this._archiveLandedSeq = seq; this.archive = this._archiveAs(arr);
    if (this._archivePending === arr) this._archivePending = null;
  }
  /** …WITH THE NAMES OF NOW (row B-aaf5): whom a record names is read of the archive handed last. So a change of an id is there for every reader at once, as of a live record, and a write that was on its
   *  way then, and lands behind the change, does not bring the old name back. The rest of a record as it landed */
  _archiveAs(arr) {
    const out = this._archivePending; if (!out || out === arr) return arr;
    const by = new Map(out.map((r) => [r.id, r]));
    return arr.map((r) => { const p = by.get(r.id); return !p || (p.owner === r.owner && p.subscribers === r.subscribers) ? r : { ...r, owner: p.owner, ...(p.subscribers ? { subscribers: p.subscribers } : {}), ...(p.awayFail ? { awayFail: p.awayFail } : {}) }; });
  }
  /** the writer's own landing: the bytes that LANDED (the newest a coalesced write carried) are what every reader sees; a refusal is
   *  said ONCE until one lands (the writer writes it again: nothing left the store) */
  _archiveWritten(ok, err) {
    if (ok) { this._archiveOwedSaid = false; if (this._archiveProduced) this._archiveLanded(this._archiveProduced.arr, this._archiveProduced.seq); return; }
    if (err && err.code === 'EDROPPED') return;   // r12667 R2 (b): a DROP is owed again (the writer says it) — never counted an error, never «FAILED»
    if (this._archiveOwedSaid) return; this._archiveOwedSaid = true;
    {
      const e = { message: String((err && (err.code || err.message)) || 'an error') };
      this.d.log('[jobs] archive write FAILED (nothing left the store; the store writer writes it again):', e.message);
      try { this.d.getTelemetry?.()?.record?.({ kind: 'error', name: 'jobs-archive-write-failed', detail: e.message }); } catch { /* telemetry is optional */ }
    }
  }
  /** the archive a BUILDER reads: the one handed and not landed yet, else what landed */
  _archiveNext() { return this._archivePending || this._loadArchive(); }
  /** the hub's stop has begun (the writer's exit): a reply that waits on a later promise would never go out (the ✕ answers at once) */
  exiting() { try { const W = this._writer(); return typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null; } catch { return false; } }
  /** the settings-fed policy (jobs.archiveDoneAfterHours / jobs.archiveFailedAfterDays;
   *  an explicit 0 = never; nothing (no value, an empty text) and garbage fall back to the defaults 24 h / 7 d) */
  _archivePolicy() {
    let p = null;
    try { p = this.d.archivePolicy ? this.d.archivePolicy() : null; } catch { p = null; }
    // 主开发 r13029: A VALUE THAT IS NOTHING TAKES THE DEFAULT — null, undefined, an empty or a blank text (a cleared settings field) read as
    // Number() nought, which turned archiving OFF with no word; an explicit nought (the number or its text) stays off: a person's choice
    const num = (v, dflt) => (v == null || (typeof v === 'string' && !v.trim()) ? dflt : v === 0 || v === '0' ? 0 : Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : dflt);
    const doneAfterHours = num(p && p.doneAfterHours, 24);
    const failedAfterDays = num(p && p.failedAfterDays, 7);
    return { doneAfterHours, failedAfterDays, doneAfterMs: doneAfterHours * 3600e3, failedAfterMs: failedAfterDays * 86400e3 };
  }
  /** THE SWEEP (rule 5): moves every terminal one-shot the PURE verdict
   *  releases out of jobs.json into the archive. SYNCHRONOUS on purpose — the
   *  boot call and the tick call can never interleave, so there is no
   *  read-modify-write to lose. ONE archive write, ONE store flush and ONE
   *  broadcast per sweep, never per record — IN THAT ORDER: the store is
   *  flushed only after the archive copy is durable. `now` is injectable. */
  /** row B-1ec1 slice A (主开发 r14247, the root): THE ARCHIVE's RECORDS before its sweep — the last run's process record of each record
   *  the clock releases (archiveVerdict) is asked afresh and awaited (the promise form, the line's own bound) unless it is KEPT (a whole
   *  record), as a press's door asks (pressReady); null when there is none to ask. The pass awaits it when the archive is due; the sweep
   *  reads these answers and asks NOTHING more (its stamp check once asked every record it judged again: after a sweep that archived 200,
   *  200 reads more, the line full for the next road); a sweep whose records are not read yet KEEPS those records (unknown), never
   *  archives them; a chunk that met the read's bound or a full line ends the asks (the rest: the next pass) */
  archiveReady({ now: at = now() } = {}) {
    const pol = this._archivePolicy(), rows = [];
    for (const job of this.jobs.values()) {
      const v = M.archiveVerdict(job, { now: at, doneAfterMs: pol.doneAfterMs, failedAfterMs: pol.failedAfterMs, alive: false, cronParentActive: this._cronParentActive(job) });
      const run = v.archive && job.runs && job.runs[job.runs.length - 1], k = run && run._rec && run._rec['pid.json'];
      if (run && !recHeld(k)) rows.push([job, run]);
    }
    if (!rows.length) { this._recFresh = new WeakSet(); return null; }
    return this._recAskChunks(rows, 'archive');
  }
  /** row B-1ec1 slice A (主开发 r14284 A): the process records of a road that can wait ([job, run] rows) — ONE CHUNK A PASS, of at most
   *  HALF the line (a person's press always finds its place), from a start that MOVES ON at each pass (the rows in id order, after the
   *  last one asked: the back is reached); the rows that ANSWERED are this pass's (_recFresh: the road judges those and the kept, never
   *  an earlier answer — C). ONE journal line when a pre-read ended early (a record not answered within its bound, or a full line): the
   *  count asked and the count left, said again only after a pre-read that ended whole. → { asked, answered, left } */
  _recAskChunks(rows, road) {
    const half = Math.max(1, Math.floor((this.d.recLineMax || REC_LINE_MAX) / 2));
    const at = this._recChunkAt || (this._recChunkAt = new Map()), after = at.get(road);
    const byId = rows.slice().sort((x, y) => (x[0].id < y[0].id ? -1 : x[0].id > y[0].id ? 1 : 0));
    let from = after == null ? 0 : byId.findIndex(([j]) => j.id > after); if (from < 0) from = 0;
    const chunk = byId.slice(from, from + half); if (chunk.length < half && from > 0) chunk.push(...byId.slice(0, Math.min(from, half - chunk.length)));
    at.set(road, chunk[chunk.length - 1][0].id);
    const fresh = this._recFresh = new WeakSet();
    return Promise.all(chunk.map(([j, r]) => this._recWait(j, r, 'pid.json'))).then((ans) => {
      let answered = 0;
      ans.forEach((a, i) => { if (a && !recWaits(a)) { fresh.add(chunk[i][1]); answered++; } });
      const out = { asked: chunk.length, answered, left: rows.length - answered }, said = this._recEarlySaid || (this._recEarlySaid = new Set());
      if (answered < chunk.length && !said.has(road)) { said.add(road); this.d.log(`[jobs] the ${road} pre-read ended early: ${chunk.length} record(s) asked, ${out.left} left for the next pass (the data folder did not answer within its bound, or the records' line was full) — said once until one ends whole`); }
      else if (answered === chunk.length) said.delete(road);
      return out;
    });
  }
  archiveSweep({ now: at = now(), why = 'tick', answer = null, listing } = {}) {   // listing: the sweep pass's ONE (r12779 B1; none: unknown where there is no procfs)
    // r1908 (4): `answer` hears EVERY end — at the landing when records were handed, at once on each early return (nothing moved, all
    // handed already, a refusal)
    const early = (x) => { if (answer) { try { answer(x); } catch (e) { this.d.log('[jobs] a sweep answer failed:', (e && e.message) || e); } } return x; };
    if (this.readOnly) return early({ archived: [], skipped: 'read-only' });
    this._lastArchiveSweep = at;
    const pol = this._archivePolicy();
    const moved = [];
    for (const job of [...this.jobs.values()]) {
      let v = M.archiveVerdict(job, { now: at, doneAfterMs: pol.doneAfterMs, failedAfterMs: pol.failedAfterMs, alive: false, cronParentActive: this._cronParentActive(job) });
      if (!v.archive) continue;
      // the pid stamp is read only for a record the clock already released —
      // never a per-record /proc read for the whole store every tick
      { const sa = this._stampAnswer(job, 'awaited'); if (sa.state === 'unknown' || this._liveOf(sa.stamp, listing, job.runs && job.runs[job.runs.length - 1]) !== false) continue; }   // B-f276, the stamp unit (f): unknown ⇒ KEPT (r12779: an unjudged process too); row B-1ec1 slice A: what archiveReady answered
      const rec = JSON.parse(JSON.stringify(job, (k, val) => (k.startsWith('_') ? undefined : val))); // runtime-only keys never persist
      rec.archivedAt = at; rec.archivedWhy = v.why;
      { const lr = Array.isArray(rec.runs) ? rec.runs[rec.runs.length - 1] : null; if (lr && lr.endedAt && lr.lastLine == null && !lr.lastLineNot && !coveredByClear(rec, lr)) lr.lastLineNot = 'its last line was not read before the job was archived'; }   // 主开发 r11096 R3: a line never read is said, never an empty line for good
      moved.push(rec); // NOT released yet — the archive copy must be durable first
    }
    if (!moved.length) return early({ archived: [] });
    // THE ORDER IS THE INVARIANT (verifier 2026-09-16): the archive is written
    // BEFORE a single record leaves the store. The old order — delete, then
    // write behind a catch that only logged, then flush jobs.json — turned one
    // ENOSPC/EACCES/EROFS into 200 deleted records under "archived 200". A
    // store flush that fails AFTER a successful archive write brings the
    // record back at the next boot, so a re-archived id REPLACES its older
    // archive copy instead of duplicating it.
    const arch = this._archiveNext();   // B-0248 step 3: the BUILDERS' base — the archive handed and not landed yet, else what landed
    // B-ef97: a recovered skeleton never moves OVER the archived record of its id (replace-by-id below) — it leaves the store instead
    // (the archive's load drops such skeletons too; this holds for one loaded later — a store the release wrote, read again)
    const archIds = new Set(arch.map((r) => r.id));
    for (let i = moved.length - 1; i >= 0; i--) {
      const id = moved[i].id;
      if (LS.isSkeleton(moved[i]) && archIds.has(id)) { this.jobs.delete(id); this._dirty = true; moved.splice(i, 1); }
      else if (!this.jobs.has(id)) moved.splice(i, 1);
      else if (this._archiveHandedIds.has(id)) moved.splice(i, 1);   // B-0248 step 3: handed by a sweep whose archive has not landed — released at ITS landing, whatever the landed archive holds (never handed twice)
    }
    if (!moved.length) return early({ archived: [] });
    const movedIds = new Set(moved.map((m) => m.id));
    const next = [...moved, ...arch.filter((r) => !movedIds.has(r.id))];
    next.sort(archiveOrder);
    // the cap keeps the NEWEST; a record the cap drops is unreachable from
    // every surface once the archive that no longer names it is on disk, so
    // its log dir goes with it (it would leak for ever)
    const dropped = next.length > ARCHIVE_CAP ? next.splice(ARCHIVE_CAP) : [];
    // B-0248 step 3: THE RECORDS ARE RELEASED AT THE ARCHIVE's LANDING (r1478/r1506): until then a reader sees the archive that
    // LANDED and the store as it was — a record moving out is listed ONCE, as a live job; never twice, never in neither
    const handedSigs = new Map(moved.map((m) => [m.id, storeBytes(this.jobs.get(m.id))]));   // what each live record WAS at the hand-off (the store's own serializer)
    const w = this._writeArchive(next, { onLanded: () => this._sweepLanded({ moved, dropped, why, answer, handedSigs }), ended: () => early({ archived: [], ended: true }), answer: (r) => { if (!r.ok) early({ archived: [], notLanded: true, error: r.error }); } });   // its fresh read's should: the stop answers too
    if (!w.ok && (this._unread.archive || this.archiveUnknown())) {   // cure r2: an UNREAD archive refuses every sweep — said once a hold, never every tick (row B-1ec1 slice C: one not read yet too)
      if (!this._unreadSweepSaid) { this._unreadSweepSaid = true; this.d.log(`[jobs] archive sweep (${why}): ${moved.length} record(s) released but NOT archived — the store keeps them while ${path.basename(this.archiveFile)} cannot be read (said once until it reads)`); }
      return early({ archived: [], failed: 'archive-unread', kept: moved.length, error: w.error });
    }
    if (!w.ok) {
      this.d.log(`[jobs] archive sweep (${why}): ${moved.length} record(s) released but NOT archived — the store keeps them (${w.error})`);
      return early({ archived: [], failed: 'archive-write', kept: moved.length, error: w.error });
    }
    for (const m of moved) this._archiveHandedIds.add(m.id);
    return { archived: [], handed: moved.map((m) => m.id) };
  }
  /** the sweep's archive LANDED: only now do its records leave the store — each one still AS HANDED (its read's MUST: a record a person
   *  removed, ran again or changed in the window stays the store's — and its handed copy is taken out of the archive again by a
   *  follow-up write, so nothing they did is undone and no record is listed twice); then jobs.json's save, and the cap's dropped
   *  records' log folders only once THAT save landed too (r1506: a crash between leaves a folder, never a record without its logs) */
  _sweepLanded({ moved, dropped, why, answer, handedSigs }) {
    const tell = (x) => { if (answer) { try { answer(x); } catch (e) { this.d.log('[jobs] a sweep answer failed:', (e && e.message) || e); } } };
    for (const m of moved) this._archiveHandedIds.delete(m.id);
    const out = [], back = [];
    for (const m of moved) { const j = this.jobs.get(m.id); if (j && storeBytes(j) === handedSigs.get(m.id)) out.push(m); else back.push(m.id); }
    for (const m of out) { this.jobs.delete(m.id); this.waiters.delete(m.id); this.ansWaiters.delete(m.id); }
    this._vaultGone(out); // lane vault-job-approval: an archived one-shot runs no more — its approval leaves the row (it would hold one of the member's 64 places for ever); B-0248 step 3: at the archive's landing, for the records it released
    if (out.length) { this._dirty = true; this._save(); }   // a failed flush retries on the 2 s timer; a boot re-archive is idempotent (see above)
    if (dropped.length) { const ids = dropped.map((d) => d.id); this._ride(this.file, 'the archive cap\'s dropped records', () => this._logsWhole(ids)); }   // lane job-logs-sweep: off the main thread, after jobs.json landed
    if (back.length) {   // the copies of records that moved on, out again — hidden from every reader until that write lands, the pages told then
      const gone = new Set(back); for (const id of back) this._archiveTakingOut.add(id);
      this._writeArchive(this._archiveNext().filter((r) => !gone.has(r.id)), { onLanded: () => { for (const id of back) this._archiveTakingOut.delete(id); try { this.d.broadcast('jobs-updated', { archived: [] }); } catch { } } });
    }
    this.d.log(`[jobs] archived ${out.length} one-shot(s) (${why}; ${out.map((m) => m.archivedWhy).filter((x, i, a) => a.indexOf(x) === i).join(', ')})${dropped.length ? `, cap dropped ${dropped.length}` : ''}${back.length ? `, ${back.length} kept (changed since its hand-off)` : ''}`);
    try { this.d.broadcast('jobs-updated', { archived: out.map((m) => m.id) }); } catch { }
    return tell({ archived: out.map((m) => m.id), dropped: dropped.length });
  }
  /** the pass's judge of a run whose wrapper is gone (B-f276 / round 4-6), from its exit record's answer — the loop's, or (row B-1ec1
   *  slice B) the second phase's after the pass awaited the records owed */
  _judgeGone(job, run, stamp, exA) {
    if (!(exA && exA.value) && this._hubIsMain(job, run)) {
      if (!run._wrapperGoneSaid) { run._wrapperGoneSaid = true; const what = 'its wrapper is gone, but its main process is this VibeSpace hub, which runs — the run is not ended (nothing restarted beside it)'; this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what }); }
      return;
    }
    {
      const exit = (exA && exA.value) || { code: null, endedAt: now() };
      // round 4: a wrapper gone, its scope not — never an ended run still running (a service's KEPT processes excepted —
      // round 5, the ruling). Round 6: the run is judged from its exit record NOW and its reap goes on beside it (bounded; one
      // that does not finish enqueues itself — _reapScope); a restart waits for it (_startAfter)
      if (!(exit.scopeEmpty === true || (exit.left && exit.left.kept) || this._hubMainOf(run, exit))) this._reapScope(job, run).catch(() => { }); // measured empty: nothing to reap · B-2c5c unit 1: the hub's, never reaped
      if (exA && exA.road === 'boot') { this._bootJudgeLate(job, run, stamp, exA.value); return; }   // B-f276 (s1126): held at the boot — the boot's judge
      this._finalizeRun(job, run, exit, 'sweep');
      return;
    }
  }
  /** row B-1ec1 slice B (主开发 r14412 (b)): A GONE WRAPPER's END IS JUDGED ONLY ON AN EXIT RECORD ASKED AFTER ITS PROOF — not answered, or an
   *  answer asked before the proof (the wrapper may have rewritten it since: stopBy intent-late), is OWED; a hold's lifted answer (its own
   *  read, its road) is no owed one */
  _exitOwed(run, exA) { return !!exA && (exA.state === 'waiting' || ((exA.state === 'data' || exA.state === 'missing') && !exA.road && !recHeld(run._rec && run._rec['exit.json']))); }
  /** row B-1ec1 slice B: an update_window end of a run of this life needs the wrapper file's time — not answered yet: the end waits */
  _endWaitsWrapperAt(job, run, exA) {
    if (!(exA && exA.state === 'data' && exA.value && exA.value.reason === 'update_window') || job._stopRequested || (Number(run.startedAt) || 0) < (this._bootAt || 0)) return false;
    return !!this._wrapperAtAsk();
  }
  /** row B-1ec1 slice B follow (主开发 r14450 R8): A GONE RUN WHOSE END RECORD DOES NOT ANSWER SAYS SO, ONCE A RUN (a form of slice A's not-read
   *  lines) — its row stays up and nothing starts beside it; it is judged when the record reads */
  _exitUnreadOnce(job, run, k) {
    if (run._exitUnreadSaid) return;
    run._exitUnreadSaid = true;
    const code = (k && k.code) || 'not read yet';
    const what = `its wrapper is gone and its end record has not been read yet (${recWaitWords(code)}) — the run is judged when it reads; it is read again`;
    this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what });
  }
  /** a cron child whose parent still schedules fires is that cron's run ring */
  _cronParentActive(job) {
    if (!job.cronParent) return false;
    const p = this.jobs.get(job.cronParent);
    // B-c17d: a fired `--at` cron (state 'done', no fire to come) schedules nothing more — its child ages like any one-shot
    return !!p && p.desiredUp !== false && p.state !== 'missed' && p.state !== 'done';
  }
  /** the STRUCTURE every surface renders the held-notification count from
   *  (5b): per conversation, by typed reason — the client says the words */
  heldDigest() { return M.heldDigest(this.pendingNotifs); }
  // B-0248 step 3: a record still LIVE is listed once — as live (a copy that landed before its release, or one a follow-up takes out)
  archivedList() { const a = this._loadArchive(), out = (r) => this.jobs.has(r.id) || this._archiveTakingOut.has(r.id); return a.some(out) ? a.filter((r) => !out(r)) : a; }   // (and a copy a follow-up is taking out)
  archivedCount() { return this.archivedList().length; }   // of what is IN MEMORY: a door asks archiveHeld() before it says this number
  archivedById(id) { if (this.jobs.has(id) || this._archiveTakingOut.has(id)) return null; return this._loadArchive().find((r) => r.id === id) || null; }
  /** …with the owner it has NOW: names that follow a changed id are handed to the disk and land later (`followNames`), and what waits for that owner has moved already. A verdict on it goes by
   *  the copy handed, also where the disk refuses it: the writer keeps that one and writes it again. One that the copy handed lacks is gone, as it will be */
  _archivedNow(id) { const rec = this.archivedById(id), out = this._archivePending; return rec && out ? out.find((r) => r && r.id === id) || null : rec; }
  /** the SAME snapshot shape as a live record + archivedAt/archivedWhy/archived:true —
   *  an agent holding an old id must never see a different shape. */
  snapshotArchived(rec, opts) {
    return { ...this.snapshot(rec, opts), archived: true, archivedAt: rec.archivedAt || null, archivedWhy: rec.archivedWhy || null };
  }
  /**
   * "CLEAR CONTENT…" — THE door for Background Work records (2026-09-28). A job
   * is a family: clearing a cron parent clears the runs it spawned too (each
   * child is named `<parent name> run` and ran the same command). Each record —
   * in the registry AND in the archive — is asked `allow(job)` (the caller's
   * PURE clearVerdict) and cleared IN PLACE through src/record-clear.js
   * applyClear: the name becomes the ONE sentence; note, context brief,
   * progress, the notify action's text, every run's last log line, every
   * delivery's reason and the user's panel answers go. id, kind, state, owner,
   * access, times, runs, schedule and the COMMAND stay (the program is not a
   * record's words; ✕ removes it). THE DERIVED COPIES go with it: the viewers'
   * event ring (`announced: …` lines + the name), a conversation's held
   * notification stash, and the drained-notification spill files under
   * data/job-notifications-read/ (a line per notification, rewritten); a
   * snapshot of a cleared job serves no log tail (the run's log file itself is
   * the process's output, like a transcript — kept until the 14-day GC).
   * ORDER (the archive law, 2026-09-16): the ARCHIVE is written first through
   * `_writeArchive`; a failed write changes nothing anywhere and answers
   * {error}. Then the registry records, one `_save()`, ONE broadcast.
   * Returns {cleared: [ids], already: [ids], unknown: [ids], refused: [{id, code, why, status}]} | {error}.
   */
  clearJobs(ids, { by = 'owner', at = now(), allow = null } = {}) {
    if (this.readOnly) return { error: this._roWords() };
    const out = { cleared: [], already: [], unknown: [], refused: [] };
    if (this._unread.archive || this.archiveUnknown()) out.archiveUnread = this._unread.archive && this._unread.archive.owed ? `Background Work: archived records could not be reached, so their words were not cleared — a write of ${path.basename(this.archiveFile)} this process made has not landed yet; it is read again by itself the moment it lands, then clear them again` : this.unreadWords('archived records could not be reached, so their words were not cleared — clear them again once it reads', 'archive');   // cure r2; r2255 (2): an OWED write's hold says its own words (no For-you item, no read every few minutes)
    const want = new Set((Array.isArray(ids) ? ids : [ids]).map(String));
    const arch = this._archiveNext();   // B-0248 step 3: the builders' base (an archive handed, not landed yet, else what landed); its door answers through persisted()
    const family = (j) => want.has(j.id) || (j.cronParent && want.has(j.cronParent));
    const seen = new Set();
    // 1) decide every record first (nothing written yet)
    const liveHits = [...this.jobs.values()].filter(family);
    let clearLanded = false, clearMade = false;   // r1908 (1): the archive's landing and the end of this call, whichever comes last, tells
    const tellCleared = () => { if (out.cleared.length) { try { this.d.broadcast('jobs-updated', { cleared: out.cleared }); } catch { } } };
    const archHits = arch.filter(family);
    // the names every derived copy is FILED UNDER (the ladder's stash heads a job's message
    // 'Background Work · <name>') — read before the record loses them
    const namesBefore = new Set([...liveHits, ...archHits].flatMap((j) => (j.name ? [j.name, this.labelOf(j)] : [])));   // the ladder stash's label carries the BELTED name (lane job-notify-user r3) — an older entry the raw one
    const nameBefore = new Map([...liveHits, ...archHits].map((j) => [j.id, j.name]));
    for (const id of want) if (!this.jobs.has(id) && !arch.some((r) => r.id === id)) out.unknown.push(id);
    const verdictOf = (j) => { const v = allow ? allow(j) : { ok: true }; return v && v.ok ? null : (v || { code: 'not_yours' }); };
    const refusedIds = new Set();
    for (const j of [...liveHits, ...archHits]) {
      if (!want.has(j.id)) continue; // a child rides its parent's verdict
      const v = verdictOf(j);
      if (v) { refusedIds.add(j.id); out.refused.push({ id: j.id, code: v.code || 'not_yours', why: v.why || '', status: v.status || 403 }); }
    }
    const go = (j) => !refusedIds.has(j.id) && !(j.cronParent && refusedIds.has(j.cronParent) && !want.has(j.id));
    // 2) the archive — a COPY, written durably before anything else changes
    let archChanged = false;
    // A RECORD CLEARED AGAIN is stamped `reclearedAt` (lane-redact verify r4, reproduced): a job keeps running after its
    // first clear (a recurring digest announces more), so what it said BETWEEN two clears reads the sentence as its name
    // yet carries words the second clear takes everywhere it can reach — `clearedAt` keeps the FIRST stamp on an
    // `already` record, so the two judges of a late copy (judgeHeldEntry, _stashNotif's `stale`) read this stamp too
    const next = arch.map((r) => {
      if (!family(r) || !go(r)) return r;
      const c = JSON.parse(JSON.stringify(r));
      const again = !!r.clearedAt;
      const changed = applyClear(c, { kind: 'job', by, at }).changed;
      if (changed) seen.add(r.id);
      if (again) c.reclearedAt = at;
      if (changed || again) { archChanged = true; return c; }
      return r;
    });
    if (archChanged) {
      // r1908 (1): EVERY CLIENT SEES THE LANDING — an archived record's clear is told when the archive holding it lands (a page that
      // refetched at the hand-off read the landed archive, the old words, and heard nothing again); a live one's at once (memory is its)
      // ONE broadcast naming every cleared record (the clear's own law) — at the archive's landing when the clear touched an archived one
      const w = this._writeArchive(next, { onLanded: () => { clearLanded = true; if (clearMade) tellCleared(); } });
      if (!w.ok) return { error: 'archive write failed: ' + w.error };
      out.archiveSeq = w.seq;   // B-0248 step 3: its door (record-clear) waits for THIS archive write too — persisted({ archiveSeq })
    }
    // 3) the registry, in place (a live record keeps its runtime-only fields)
    let liveChanged = false;
    const askGone = [];   // lane lg-store-writes (the moved2 cure 2): an ask closed by the clear — its wait woken and its For-you item resolved RIDE jobs.json's landing
    for (const j of liveHits) {
      if (!go(j)) continue;
      if (j.clearedAt) { j.reclearedAt = at; liveChanged = true; }   // cleared before this call (see step 2)
      delete j._untilCarry;   // 主开发 r11096 MUST A: the until scan's carried line is the run's log text — nothing read before a clear is kept after it
      if (applyClear(j, { kind: 'job', by, at }).changed) {
        liveChanged = true; seen.add(j.id);
        // the ASK went with the words (verify r3): a job parked on a question the owner cleared is
        // no longer waiting on it — back to `up`, and the question's For-you item is resolved (the
        // cascade in src/server/record-clear.js then clears that item's words like every other)
        if (j.state === 'awaiting-user' && !(j.interaction && j.interaction.pending)) { j.state = 'up'; askGone.push(j); }   // its wait and For-you item ride the record's landing (below)
      }
    }
    for (const j of [...liveHits, ...archHits]) {
      if (!go(j) || out.cleared.includes(j.id) || out.already.includes(j.id)) continue;
      (seen.has(j.id) ? out.cleared : out.already).push(j.id);
    }
    if (!out.cleared.length && !out.already.length) return out;
    // 4) the derived copies: the event ring, the held stash, the spill files, the ladder's stash —
    // for an ALREADY-cleared job too (verify r3): an announce after the first clear puts new words in
    // the ring / the stash / a spill (never in the record), so a second clear of that job returns
    // `already` for the record and still takes those words
    const gone = new Set([...out.cleared, ...out.already]);
    for (const e of this.events) {
      if (!gone.has(e.jobId)) continue;
      e.name = CLEARED_TEXT;
      if (typeof e.what === 'string' && e.what.startsWith('announced:')) e.what = 'announced: ' + CLEARED_TEXT;
    }
    // a HELD notification of a cleared job loses ALL its words (verify r1): its `text` is
    // whatever `what` the delivery carried — an `announced:` output line, but also the
    // notify action's OWN text (`a.text || job.name`, one of the fields the clear
    // replaced) — and it is injected verbatim into the owner conversation's next turn
    // (renderNotifStash) and spilled to a file. Only the announced prefix was rewritten
    // before, so a `--notify` reminder's words survived the clear. Fail closed: the sentence.
    for (const q of this.pendingNotifs.values()) {
      for (const n of q) {
        if (!n || !gone.has(n.jobId)) continue;
        n.jobName = CLEARED_TEXT;
        n.text = CLEARED_TEXT;
      }
    }
    out.spillSeq = (this._rewriteSpills(gone) || {}).seq || 0;   // 主开发 r9404: its door (record-clear) waits for THIS rewrite too — persisted({ spillSeq }); a stand-in that answers nothing, nothing
    // the delivery ladder's own stash (data/msg-stash.json): a codex owner conversation's wrapper hands a
    // notification it could not queue back to the ladder, which stashes it WHOLE under the job's name
    // (verify r3) — every such entry filed under a cleared job's name loses its words
    // …never ANOTHER job's (lane-redact verify r9): names are not unique — an entry naming (by id, `… (jb-…): …`) only jobs
    // this clear did not take is a same-name job's undelivered notification, kept; one naming a cleared job or no job goes
    // …and AN ENTRY THAT CARRIES ITS JOB'S FACTS IS ASKED BY THEM (B-0ec4: a parked notice, an owed wake, a delivery that rides one — `meta` / `metas`): its label is
    // one of its jobs' (the one of that name, else any of them); another job of the same name keeps its own, and a label older than the job's name of today is found
    const LABEL = 'Background Work · ';
    const factsOf = (e) => [e.meta, ...(Array.isArray(e.metas) ? e.metas : [])].filter((m) => m && m.jobId);
    const filedUnder = (e) => { const of = factsOf(e), own = of.filter((m) => LABEL + m.jobName === e.fromName); return of.length ? e.fromName.startsWith(LABEL) && (own.length ? own : of).some((m) => gone.has(m.jobId)) : namesBefore.has(e.fromName.replace(/^Background Work · /, '')); };
    const otherJobsOnly = (e) => { const ids = !factsOf(e).length && typeof e.text === 'string' ? e.text.match(/\bjb-[0-9a-f]{8}\b/g) : null; return !!ids && ids.every((id) => !gone.has(id)); };
    try { if (this.d.redactStash) this.d.redactStash((e) => (e && typeof e.fromName === 'string' && filedUnder(e) && !otherJobsOnly(e) ? { text: CLEARED_TEXT, fromName: 'Background Work · ' + CLEARED_TEXT } : null), { jobIds: [...gone] }); } catch (e) { this.d.log('[jobs] ladder stash rewrite failed:', e.message); }
    // a PUBLISHED service's forward is labelled with the service's name (the Ports panel, data/port-forwards.json):
    // relabelled through the same door that labelled it (verify r3) — a running service cleared mid-flight keeps its forward.
    // Found BY ITS LABEL, never by the runtime-only `_pfId` (lane-redact verify r8, reproduced): the forward is persisted and
    // restored at boot while `_pfId` is set again only by the next publish (an adopted service's +8 s re-publish, a respawn,
    // the await inside _ensurePublish) — a clear in that window kept `service: <name>` on the Ports panel and on disk
    const svcLabels = new Set([...gone].map((id) => nameBefore.get(id)).filter((n) => n && n !== CLEARED_TEXT).flatMap((n) => ['service: ' + n, 'service: ' + this._agentWords(n), 'service: ' + this._nameWords(n)]));   // r4: a forward labelled since .361 carries the BELTED name — an older one the raw
    // …and never ANOTHER job's (lane-redact verify r9): names are not unique — a live service NOT cleared that bears the same
    // name and publishes that forward's port owns it (its Ports row read the sentence until its next publish); an orphan
    // forward with the cleared name (no live owner) still goes — fail closed
    const sameNameLive = (rec) => [...this.jobs.values()].some((o) => !gone.has(o.id) && o.kind === 'service' && o.publish && ('service: ' + o.name === rec.label || 'service: ' + this.labelOf(o) === rec.label) && (o.ports || []).map(Number).includes(Number(rec.remotePort)));
    if (svcLabels.size && this.d.getPorts) {
      try {
        const pf = this.d.getPorts();
        for (const rec of (pf && pf.list && pf.list()) || []) {
          if (!svcLabels.has(rec.label)) continue;
          if (sameNameLive(rec)) continue;
          Promise.resolve(pf.forward(rec.hostId, rec.remotePort, { label: 'service: ' + CLEARED_TEXT, targetHost: rec.targetHost || '' })).catch(() => { });
        }
      } catch { }
    }
    if (liveChanged) this._dirty = true;
    this._save();
    // THE STEP RIDES THE LANDING (no roll back): the cleared asks' waits and For-you items close once jobs.json holds the clear — by
    // themselves when the storage answers late (the route's reply says «not on disk yet»: record-clear's persisted); a kill first
    // leaves the old record, the question still asked
    if (askGone.length) this._ride(this.file, 'the cleared asks', () => { for (const j of askGone) { this._resolveAns(j); try { this.d.resolveJobAsk && this.d.resolveJobAsk(j.id); } catch { } } });
    // lane vault-job-approval: a cleared job's approval goes with its words — its next start asks again (ONE write), riding the
    // landing like the cleared asks (a kill first: the record comes back whole, its approval kept)
    const vaultCleared = [...liveHits, ...archHits].filter((j) => gone.has(j.id) && VJ.refsOf(j).length);
    if (vaultCleared.length) this._ride(this.file, 'the cleared approvals', () => this._vaultGone(vaultCleared));
    clearMade = true; if (!archChanged || clearLanded) tellCleared();   // r1908 (1): an archived record's clear is told at its archive's landing
    return out;
  }
  /**
   * "CLEAR CONTENT…" — THE LADDER'S JUDGE (lane-redact verify r4, 2026-09-28, reproduced): the delivery ladder asks this of
   * EVERY entry it stashes (`registerStashJudge`, src/server/jobs-wiring.js). The clear's own rewrite (`redactStash`
   * above) takes what is queued at that instant — but a notification the codex wrapper hands BACK later (a queued
   * message dropped by Stop / removed from the queue: `peer_message_result ok:false`, an unbounded window, past a
   * restart too) re-enters the queue WHOLE with the pre-clear words. A frame names its job by id (renderOwnerNotify:
   * `task "name" (jb-…): … poll jb-…`); a job cleared at any time whose frame does not already read the sentence — a
   * notification rendered AFTER the clear names the job BY the sentence (its name now) and is new output of a job
   * cleared once — is held as the sentence, its Background Work label too. Store-backed (`clearedAt` in the registry
   * and the archive), never a memory of past clears. null = not a cleared job's words.
   */
  judgeHeldEntry(e) {
    const facts = this._judgeFacts(e);
    if (facts !== undefined) return facts;   // B-0ec4 unit 2: it says itself whose words it holds and when they were said — the ids its text names are the other jobs it speaks of
    const text = e && typeof e.text === 'string' ? e.text : '';
    if (!text) return null;
    const ids = text.match(/\bjb-[0-9a-f]{8}\b/g);
    if (!ids) return null;
    // a frame that already reads the sentence was rendered after the job's clear (its name IS the sentence) — new output,
    // kept — unless the job was cleared AGAIN (verify r4, reproduced): a frame rendered BETWEEN two clears reads the
    // sentence too and carries the words the second clear took; the frame has no time, so that case fails closed
    const reads = text.includes(CLEARED_TEXT);
    let cleared = false, unknown = false;
    for (const id of new Set(ids)) {
      const j = this.jobs.get(id) || (this._archiveNext() || []).find((r) => r && r.id === id) || null;   // B-0248 step 3: a clear handed and not landed yet is a clear
      if (!j && (this.archiveUnknown() || this._unread.archive)) { unknown = true; continue; }   // row B-1ec1 slice C (主开发 r14731 must 1): an id neither live nor found while the archive is NOT READ (its first read out or held, a failed read's hold, an owed write's) — whether it was cleared cannot be told
      if (j && j.clearedAt && (!reads || j.reclearedAt)) { cleared = true; break; }
    }
    if (!cleared) return unknown ? { keep: true } : null;   // the ladder's own KEEP: the entry held, its text unchanged, judged again at every read — never the cleared sentence written over it
    const label = typeof e.fromName === 'string' && /^Background Work · /.test(e.fromName);
    return { text: CLEARED_TEXT, ...(label ? { fromName: 'Background Work · ' + CLEARED_TEXT } : {}) };
  }
  /** B-0ec4 unit 2 — …AND OF A DELIVERY THAT IS PARKED, BY THE FACTS IT CARRIES (`meta` / `metas`: the jobs it is for, by id): `jobIds` = the ones
   *  cleared since — their name, and what they said, go from it (conversation-deliver judgeParked) — and its text and its label, by clearJobs'
   *  own rule: its own job's (the one of that name, else any of them). What a job said AFTER its latest clear is new and stays, in the text and
   *  on the label too (no time written down counts as before it). `keep` = a job of it cannot be looked up now (the registry is not read yet, or it or the
   *  archive is held): asked again. null = no job of it was cleared; undefined = it carries no job's facts. */
  _judgeFacts(e) {
    const of = e ? [e.meta, ...(Array.isArray(e.metas) ? e.metas : [])].filter((m) => m && m.jobId) : [], LABEL = 'Background Work · ';
    if (!of.length) return undefined;
    if (!this.ready) return { keep: true };
    const recs = new Map(of.map((m) => [m.jobId, this.jobs.get(m.jobId) || (this._archiveNext() || []).find((r) => r && r.id === m.jobId) || null]));
    const keep = this._recordsHeld() && [...recs.values()].some((r) => !r);
    const markOf = (m) => clearMarkOf(recs.get(m.jobId)), before = (m) => markOf(m) > 0 && !(m.ev && Number(m.ev.at) > markOf(m));
    const jobIds = [...new Set(of.filter((m) => before(m) && (m.jobName !== CLEARED_TEXT || (m.ev && m.ev.what && m.ev.what !== CLEARED_TEXT))).map((m) => m.jobId))];
    const own = of.filter((m) => LABEL + m.jobName === e.fromName), its = own.length ? own : of;
    const label = typeof e.fromName === 'string' && e.fromName.startsWith(LABEL) && e.fromName !== LABEL + CLEARED_TEXT && its.some(before), text = typeof e.text === 'string' && !!e.text && its.some(before);
    return keep || jobIds.length || label || text ? { ...(keep ? { keep: true } : {}), ...(jobIds.length ? { jobIds } : {}), ...(text ? { text: CLEARED_TEXT } : {}), ...(label ? { fromName: 'Background Work · ' + CLEARED_TEXT } : {}) } : null;
  }
  /** 主开发 r9404 / r9488 (THE LAW of a clear's rewrite, in the ONE FILE): EVERY conversation's history the clear touches has its queue
   *  redacted AT ONCE — the folder's files AND the stores whose first block is still queued (no file yet) — and a CLEAR STEP queued on
   *  that conversation's ONE CHAIN (clears and trims alike: a rewrite's read and its landing are ONE step, so no other rewrite lands
   *  between them — law (A)). A CLEAR is never abandoned (law (4)): its whole stays the store's next write until it lands, the writer
   *  retrying it as every store's write; its read refused is read again (r9667 (2)). A TRIM never holds anything (r9667): one that cannot
   *  land is let go. Every store taken is PINNED at its take (its step counted then, r9667 (1)). → a promise of true when every
   *  conversation's rewrite landed (or had nothing to take), with its `seq` — the clear's door waits for it (persisted({ spillSeq })) at most SPILL_ANSWER_MS from the clear's own call (law (5)) */
  _rewriteSpills(gone) {
    const dir = path.join(this.d.dataDir, 'job-notifications-read'), busy = this._spillRewrites || (this._spillRewrites = new Set());
    const seq = this._spillSeq = (this._spillSeq || 0) + 1, touched = new Map(), stepped = new Set();
    const rec = { p: null, ok: null, at: now(), want: null, landed: 0 };   // `landed`, `want`: counted at once (a whole the exit's flush writes is known there)
    const take = (f) => { if (touched.has(f)) return; const st = this._spillStore(f); st.steps++; st.q = st.q.map((x) => spillRedact(x, gone)); touched.set(f, st); };   // r9667 (1): PINNED at the take — its step counted now, so it never leaves the map before its step runs
    for (const f of (this._spills ? [...this._spills.keys()] : [])) if (path.dirname(f) === dir) take(f);
    const p = this._spillList(dir).then((names) => names.filter((x) => x.endsWith('.md')), (e) => { if (e && e.code === 'ENOENT') return []; this._spillRelist(dir, gone, rec, (e && e.code) || e, touched); return null; })
      .then((names) => { for (const x of names || []) take(path.join(dir, x)); rec.want = names === null ? Infinity : touched.size; return Promise.all([...touched].map(([f, st]) => { stepped.add(f); return this._spillStep(f, st, 'clear', gone, rec, true); })).then((oks) => names !== null && oks.every(Boolean)); })
      .catch((e) => { this.d.log('[jobs] a clear\'s rewrite of the drained history failed —', (e && e.message) || e); for (const [f, st] of touched) if (!stepped.has(f)) { st.steps--; this._spillPrune(f, st); } return false; });
    rec.p = p;
    const bySeq = this._spillBySeq || (this._spillBySeq = new Map());
    bySeq.set(seq, rec);
    busy.add(p); p.then((ok) => { rec.ok = !!ok; busy.delete(p); for (const [k, r] of bySeq) if (bySeq.size > 32 && r.ok !== null) bySeq.delete(k); });
    p.seq = seq;
    return p;
  }
  /** a clear's rewrites of the drained notices' history still in flight — awaited by a reader of the files (a suite), as markWalksSettled */
  spillsSettled() { return Promise.all([...(this._spillRewrites || [])]).then(() => undefined); }
  /** ONE CHAIN a conversation (主开发 r9488 (A)): a clear or a trim is queued behind the step before it — its read, its whole, its landing */
  _spillStep(file, s, kind, gone = null, rec = null, pinned = false, reread = false) {
    if (!pinned) s.steps++;   // a clear's step was counted at its take (r9667 (1))
    const run = (s.rw || Promise.resolve()).then(() => (kind === 'clear' ? this._spillClear(file, s, gone, rec, reread) : this._spillTrim(file, s)));
    s.rw = run.then(() => { }, () => { });
    return run.catch((e) => { this.d.log(`[jobs] the drained history ${path.basename(file)}: its ${kind} failed —`, (e && e.message) || e); return false; })
      .finally(() => { s.steps--; this._spillPrune(file, s); });
  }
  /** 主开发 r9788 (2): ONE pending reread a FILE — every clear refused on it joins it (the union of its cleared ids, each clear's own
   *  count); the timer reads it once a period, an ended engine reads nothing; at its landing one line says it (r9788 (4)) */
  _spillReread(file, gone, rec) {
    const all = this._spillRereads || (this._spillRereads = new Map());
    const p = all.get(file), add = Array.isArray(rec) ? rec : rec ? [rec] : [];
    if (p) { for (const id of gone) p.gone.add(id); p.recs.push(...add); return; }
    const q = { gone: new Set(gone), recs: [...add] };
    all.set(file, q);
    const t = setTimeout(() => { all.delete(file); if (!this._unreadStopped) this._spillStep(file, this._spillStore(file), 'clear', q.gone, q.recs, false, true); }, this.d.spillRereadMs ?? SPILL_REREAD_MS);
    t.unref?.();
  }
  /** the drained histories' folder listed off the loop (a clear's ONE listing) */
  _spillList(dir) { return fs.promises.readdir(dir); }
  /** 主开发 r9788 (1): a clear whose FOLDER LISTING is refused for a cause other than ENOENT — LISTED AGAIN on the reread's own timer until it
   *  answers (said once a refusal, an ended engine lists nothing); the files it then names are taken and stepped with the same cleared ids
   *  and the same clear (rec) — so «written when the storage answers» holds on this road too */
  _spillRelist(dir, gone, rec, code, touched) {
    if (!this._spillListSaid) { this._spillListSaid = true; this.d.log(`[jobs] the drained histories' folder could not be listed for a clear (${code}) — listed again every ${(this.d.spillRereadMs ?? SPILL_REREAD_MS) / 1000} s until it answers (or clear the job again)`); }
    // 主开发 r9994: ONE pending listing a FOLDER — every clear refused on it joins it (its ids, its count, the stores it took); one timer, one
    // listing a period, each joined clear then takes the files it had not taken
    const all = this._spillRelists || (this._spillRelists = new Map());
    const p = all.get(dir), clear = { gone, rec, touched };
    if (p) { p.clears.push(clear); return; }
    const q = { clears: [clear] };
    all.set(dir, q);
    const t = setTimeout(() => {
      all.delete(dir);
      if (this._unreadStopped) return;
      this._spillList(dir).then((names) => {
        this._spillListSaid = false;
        const md = names.filter((x) => x.endsWith('.md')).map((x) => path.join(dir, x));
        let n = 0;
        for (const c of q.clears) {
          const files = md.filter((f) => !c.touched.has(f));   // the stores this clear took at its call are stepping already
          for (const f of files) c.touched.set(f, this._spillStore(f));
          if (c.rec) c.rec.want = c.touched.size;
          for (const f of files) { n++; this._spillStep(f, c.touched.get(f), 'clear', c.gone, c.rec); }
        }
        this.d.log(`[jobs] the drained histories' folder listed again — ${n} more file step${n === 1 ? '' : 's'} taken for ${q.clears.length} clear${q.clears.length === 1 ? '' : 's'}`);
      }, (e) => {
        if (e && e.code === 'ENOENT') { for (const c of q.clears) if (c.rec) c.rec.want = c.touched.size; return; }
        for (const c of q.clears) this._spillRelist(dir, c.gone, c.rec, (e && e.code) || e, c.touched);
      });
    }, this.d.spillRereadMs ?? SPILL_REREAD_MS);
    t.unref?.();
  }
  /** the drained history read off the loop (a clear's and a trim's ONE read) — {buf} or {e} */
  _spillRead(file) { return fs.promises.readFile(file).then((buf) => ({ buf }), (e) => ({ e })); }
  /** A CLEAR's STEP: its queue HELD (nothing appended while its whole is out — a plain whole of the file, which the exit's own flush can
   *  write), the append in flight landed first, the file read, the cleared job's words taken, its whole handed and waited for (never
   *  abandoned: a write that fails is the writer's to retry; a read that fails is read again by its own timer); the queue let go at its
   *  landing. AT THE EXIT with its read still out, no whole is composed: the exit's flush appends the queue (redacted at the call) and
   *  the file keeps the cleared job's old words — the clear's answer says not on disk */
  async _spillClear(file, s, gone, rec, reread = false) {
    const recs = Array.isArray(rec) ? rec : rec ? [rec] : [], landed = () => { for (const r of recs) r.landed++; if (reread) this.d.log(`[jobs] ${path.basename(file)} read again and cleared — the cleared job's words are gone from it`); };   // r9788 (2) (4)
    s.hold++;
    try {
      while (s.fly) await new Promise((r) => s.idle.push(r));
      s.q = s.q.map((x) => spillRedact(x, gone));
      const rd = await this._spillRead(file);
      if (rd.e) {
        if (rd.e.code === 'ENOENT') { landed(); return true; }
        // 主开发 r9667 (2): WHAT A PERSON IS TOLD IS TRUE — the read is TRULY tried again (every SPILL_REREAD_MS until it answers), so «it is
        // written when the storage can» holds; said once a file, with the other door (clearing the job again)
        const said = this._spillUnreadSaid || (this._spillUnreadSaid = new Set());
        if (!said.has(file)) { said.add(file); this.d.log(`[jobs] ${path.basename(file)} could not be read for a clear (${rd.e.code || rd.e}) — not rewritten yet: read again every ${(this.d.spillRereadMs ?? SPILL_REREAD_MS) / 1000} s until it answers (or clear the job again)`); }
        this._spillReread(file, gone, rec);
        return false;
      }
      if (this._spillUnreadSaid) this._spillUnreadSaid.delete(file);
      // r9667 (small): a FIRST LINE that is no whole record — the release's own head-trim cut by characters wherever it fell — may hold a
      // cleared job's words and names no job: a clear's rewrite drops it
      const read = rd.buf.toString('utf8'), nl = read.indexOf('\n');
      const text = nl > 0 && !/^(## drained |- \S+ jb-)/.test(read.slice(0, nl)) ? read.slice(nl) : read;
      const out = spillRedact(text, gone);
      if (out === read) { landed(); return true; }
      return await new Promise((resolve) => { s.whole = { bytes: out, done: (ok) => { if (ok) landed(); resolve(!!ok); } }; s.ask(); });
    } finally { s.hold--; if (!s.hold && s.q.length) s.ask(); }
  }
  /** A TRIM's STEP (主开发 r9488): the size by a stat; past SPILL_TRIM_AT the file read and its newest SPILL_KEEP bytes kept from a
   *  line's first byte (spillCut) through the store's own REWRITE door — on the writer's thread, every byte appended after this read kept
   *  by the door, in order. A trim the writer refuses or fails (on the main thread no rewrite runs) is LET GO in onWritten (r9667) */
  async _spillTrim(file, s) {
    s.trimQueued = false;
    if (this._spillNoTrim) return true;   // r9788 (3): no trim this process — nothing read for one
    const sz = await fs.promises.stat(file).then((x) => x.size, () => null);   // r9667 (small): the size by a stat — the file read only past the bound
    if (sz !== null && sz <= SPILL_TRIM_AT) { s.size = sz; return true; }
    const rd = await this._spillRead(file);
    if (rd.e) { if (!(rd.e.code === 'ENOENT')) this.d.log(`[jobs] ${path.basename(file)} could not be read for its trim (${rd.e.code || rd.e}) — not trimmed`); return true; }
    const size = rd.buf.length;
    if (size <= SPILL_TRIM_AT) { s.size = size; return true; }
    const cut = spillCut(rd.buf, size - SPILL_KEEP);
    if (cut < 0) {   // r9667 (small): no line starts in its reach — ONE LINE longer than the kept half: never cut inside it (a torn record), said once, looked at again after another 256 KB
      s.size = SPILL_KEEP;
      const long = this._spillLongSaid || (this._spillLongSaid = new Set());   // r9788 (5): said once a FILE (never again after a store's prune)
      if (!long.has(file)) { long.add(file); this.d.log(`[jobs] the drained history ${path.basename(file)} ends in one line longer than ${SPILL_KEEP / 1024} KB — not trimmed (a cut inside a line would leave a torn record); looked at again after another ${SPILL_KEEP / 1024} KB`); }
      return true;
    }
    return await new Promise((resolve) => { s.whole = { rewrite: { ranges: new Float64Array([cut, size]), size }, done: (ok) => resolve(!!ok) }; s.ask(); });
  }
  /** a trim asked once the store's size passes SPILL_TRIM_AT — or, its size not known yet, once to read it */
  _spillTrimCheck(file, s) {
    if (this._spillNoTrim) return;   // r9788 (3): no trim this process — nothing read for one
    if (s.trimQueued || (s.size !== null && s.size <= SPILL_TRIM_AT)) return;
    s.trimQueued = true;
    this._spillStep(file, s, 'trim');
  }
  /** a store with nothing queued, held, owed, stepping or in flight leaves the map (主开发 r9404: one entry a conversation for the hub's life) */
  _spillPrune(file, s) {
    if (s.hold || s.steps || s.q.length || s.whole || s.fly || !this._spills || this._spills.get(file) !== s) return;
    this._spills.delete(file);
    const sizes = this._spillSizes || (this._spillSizes = new Map());
    sizes.delete(file); if (s.size !== null) sizes.set(file, s.size);
    if (sizes.size > 512) sizes.delete(sizes.keys().next().value);
  }
  /** 主开发 r9287 (B-574d's jobs slice, unit 1 (g)): A RUN's ANSWERS MIRROR (job-logs/<run>/answers.jsonl, the wrapper's tail) — an APPEND
   *  STORE on the store writer, one a run: a person's panel answer QUEUES its line (no write on the turn of their typed words); one queue
   *  and one write in flight, so two answers land in the order they were given. The answer itself is the job's record (jobs.json, its
   *  own store): the panel shows it at once; the job's process sees it when its line lands. A failed write keeps its lines for the retry */
  _answersStore(file) {
    const all = this._answers || (this._answers = new Map());
    if (all.has(file)) return all.get(file);
    const s = { q: [], fly: null };
    const produce = () => { if (!s.q.length) return null; s.fly = { n: s.q.length }; return { append: s.q.map((x) => x.line).join('') }; };
    const onWritten = (ok, err) => {
      const f = s.fly; s.fly = null;
      if (f && ok) { for (const x of s.q.splice(0, f.n)) if (x.landed) { try { x.landed(); } catch (e) { this.d.log('[jobs] an answer\'s landing step failed:', (e && e.message) || e); } } }   // the record's change, line by line, in order
      else if (!ok && err && err.code === 'ENOENT') {   // 主开发 r9404: its run's folder is GONE (the job removed while a line waited) — no reader: dropped and said, never retried for the hub's life
        const lost = s.q.splice(0);
        for (const x of lost) if (x.dropped) { try { x.dropped(); } catch { } }
        all.delete(file);   // the writer's retry asks the producer again: nothing queued — nothing to write, settled
        this.d.log(`[jobs] ${lost.length} answer line${lost.length === 1 ? '' : 's'} not written — the run's folder is gone (${path.basename(path.dirname(file))}): its panel stays as it stood`);
        return;
      }
      if (s.q.length) s.ask(); else if (ok) all.delete(file);
    };
    s.ask = () => { try { this._writer().dirty(file, { name: 'jobs-answers.write', produce, onWritten, memory: true, urgent: true }); } catch (e) { this.d.log('[jobs] answers mirror failed:', (e && e.message) || e); } };
    s.queue = (line, landed = null, dropped = null) => { s.q.push({ line, landed, dropped }); s.ask(); };
    all.set(file, s);
    return s;
  }
  /** 主开发 r9287 (B-574d's jobs slice, unit 1 (f)) / r9488: THE DRAINED NOTICES' HISTORY — ONE FILE a conversation, ONE APPEND STORE
   *  on the store writer: a drain (inside the hook, on the turn of a person's typed prompt) only QUEUES its block — nothing on that turn
   *  reads, stats or writes the file. One write of the file at a time (the writer's own order): the blocks land in the order drained, a
   *  clear's whole and a trim each in its chain's turn. Its bound is a TRIM (past SPILL_TRIM_AT, the newest SPILL_KEEP kept); no `.1`,
   *  nothing renames a file onto it. A landing is credited to the write whose bytes it was (s.fly says which). `memory: true` — its
   *  producer keeps what is in flight; URGENT — the next write, never paced. AT THE HUB's EXIT (its flush writes on the main thread, where
   *  no rewrite runs): a pending trim is dropped (its file only larger; the next start's first landing asks it again); a clear's whole is
   *  written WITH the blocks queued behind it */
  _spillStore(file) {
    const all = this._spills || (this._spills = new Map());
    if (all.has(file)) return all.get(file);
    const sizes = this._spillSizes || (this._spillSizes = new Map());   // a pruned store's known size (at most 512 kept): its next drain reads nothing to learn it
    const s = { q: [], fly: null, hold: 0, whole: null, idle: [], rw: null, steps: 0, size: sizes.has(file) ? sizes.get(file) : null, trimQueued: false };
    const exiting = () => { try { const w = this._writer(); return typeof w.exitStartedAt === 'function' && w.exitStartedAt() != null; } catch { return false; } };
    const produce = () => {
      if (s.whole && s.whole.rewrite && exiting()) { const w = s.whole; s.whole = null; w.done(false); }
      if (s.whole && s.whole.rewrite) { s.fly = { whole: s.whole }; return { rewrite: s.whole.rewrite, then: '', as: 'jobs-spill.write' }; }
      if (s.whole) { const n = exiting() ? s.q.length : 0; s.fly = { whole: s.whole, n }; return s.whole.bytes + (n ? s.q.join('') : ''); }
      if ((s.hold && !exiting()) || !s.q.length) return null;
      const append = s.q.join('');
      s.fly = { n: s.q.length, bytes: Buffer.byteLength(append) };
      return { append };
    };
    const onWritten = (ok, err) => {
      const f = s.fly; s.fly = null;
      if (f && ok) {
        if (f.whole) { if (s.whole === f.whole) s.whole = null; s.size = null; if (f.whole.rewrite && this._spillTrimSaid) this._spillTrimSaid.delete(file); if (f.n) s.q.splice(0, f.n); f.whole.done(true); }
        else if (f.n) { s.q.splice(0, f.n); if (s.size !== null) s.size += f.bytes; }
      } else if (f && f.whole && f.whole.rewrite && err && err.code === 'EDROPPED' && err.posted) {
        // F1's tiny follow (主开发 r12716 (3)): a POSTED drop of a TRIM — its rewrite was handed to the thread and may have LANDED; made again,
        // its ranges (the cut .. the old size) would meet a file already trimmed and fail, said «could not be trimmed» of a trim that
        // happened. Let go, NOT KNOWN TRIMMED: the size is unknown (the next block's landing stats the file and trims only past the bound),
        // no line (the writer's drop line names it, once an episode)
        if (s.whole === f.whole) s.whole = null;
        s.size = null;
        f.whole.done(false);
      } else if (f && err && err.code === 'EDROPPED') {
        // r12667 R2: a DROP is owed again — s.whole (a trim, a clear) and the queued blocks STAY and are made again: never let go, no line, no mark
      } else if (f && f.whole && f.whole.rewrite && err && err.code === 'EREWRITEMAIN') {
        // 主开发 r9788 (3) (the browser keeper's ledger's pattern): the writer has no thread — a rewrite is never made on the main thread:
        // NO TRIM THIS PROCESS, said once; no later read of the file for a trim (the file grows past its bound until a restart)
        if (s.whole === f.whole) s.whole = null;
        if (!this._spillNoTrim) { this._spillNoTrim = true; this.d.log(`[jobs] the drained histories cannot be trimmed while the store writer has no thread (a rewrite is never made on the main thread; met at ${path.basename(file)}) — they grow past ${SPILL_TRIM_AT / 1024} KB until a restart; their blocks and clears go on`); }
        f.whole.done(false);
      } else if (f && f.whole && f.whole.rewrite) {
        // 主开发 r9667 (THE LAW): A TRIM NEVER HOLDS AN APPEND OR A CLEAR — the bound is a courtesy to the disk. Its rewrite refused or failed
        // (a writer fallen back to the main thread refuses every rewrite; the file gone under it) is LET GO, said once: the blocks and the
        // clears behind it go on, and the bound is tried again after another 256 KB
        if (s.whole === f.whole) s.whole = null;
        s.size = SPILL_TRIM_AT - SPILL_KEEP;
        const said = this._spillTrimSaid || (this._spillTrimSaid = new Set());   // once a file for the engine's life, until a trim of it lands
        if (!said.has(file)) { said.add(file); this.d.log(`[jobs] the drained history ${path.basename(file)} could not be trimmed (${(err && (err.code || err.message)) || 'its write failed'}) — its blocks and clears go on; its bound is tried again after another 256 KB`); }
        f.whole.done(false);
      }
      for (const r of s.idle.splice(0)) r();
      if (ok && f && f.n && !f.whole) this._spillTrimCheck(file, s);
      if (s.whole || (!s.hold && s.q.length)) s.ask();
      else this._spillPrune(file, s);
    };
    s.ask = () => { try { this._writer().dirty(file, { name: 'jobs-spill.write', produce, onWritten, memory: true, makeDir: true, urgent: true }); } catch (e) { this.d.log('[jobs] notif spill failed:', (e && e.message) || e); } };
    all.set(file, s);
    return s;
  }
  /** ✕ on an archived row: gone for good (record + its log dir). B-0248 step 3: the row stays until its removal LANDS — `answer(r)`
   *  (the routes') at the landing: {ok} then its log dir goes and the pages are told; {error, notDurable} past the writer's bound
   *  or refused (the row still there). → at once {error} for a refusal by name, else {ok, pending} (the answer comes) */
  rmArchived(id, answer = null) {
    if (this.readOnly) return { error: this._roWords() };
    if (this.jobs.has(id)) return { error: 'that job is live — not an archived row', code: 'live' };   // a stale archived copy of a live record is never the ✕'s
    const arch = this._archiveNext();
    const i = arch.findIndex((r) => r.id === id);
    if (i < 0) return (this._loadArchive() || []).some((r) => r.id === id) ? { error: 'its removal is not on disk yet — it finishes by itself', code: 'being-removed' } : { error: 'no such archived job' };
    if (this._notifsUnread && arch[i].clearedAt) return { error: this._notifsClearedWords(id), code: 'notifs-unread' };   // the B-f276 remainder (5), its read r2 (M2)
    // r3327: an ARCHIVED service's removal while port-forwards.json is held — refused by name as a live one's is (its row would name nobody)
    if (this._mayOwnForward(arch[i]) && this._portsHeld()) return { error: RM_PORTS_HELD_STOPPED, code: 'ports_unread', stopped: true };
    const tell = (r) => { if (answer) { try { answer(r); } catch (e) { this.d.log('[jobs] a removal answer failed:', (e && e.message) || e); } } };
    // the removal's end rides the REAL landing (its dir, the pages told); the reply is bounded at 15 s, under the CLI's write budget
    // r1917: logsGone() asked between the hand-off and the landing WAITS for the landing — never «gone» for a folder the remover was not
    // handed yet (the landing's step hands it, and its promise is what this one becomes)
    let atLanding = null; const handed = new Promise((r) => { atLanding = r; });
    this._logsGone.set(id, handed); handed.then(() => { if (this._logsGone.get(id) === handed) this._logsGone.delete(id); });
    const replyMs = Number(this.d.rmReplyMs) > 0 ? Number(this.d.rmReplyMs) : 15000;   // the deps knob = a fast suite's seam only
    const ended = () => { this.d.log(`[jobs] ${id}: its removal landed after the jobs engine ended — its log folder is left to the log clean-up's own pass (a folder no record names goes once it ages past the retention)`); atLanding({ pending: true }); this._logsGone.set(id, Promise.resolve({ pending: true })); };   // r1908 (the round's lens 1): said, and logsGone answers «still being deleted» whenever it is asked (r2001: never the map's default once settled)
    const w = this._writeArchive(arch.filter((r) => r.id !== id), { onLanded: () => atLanding(this._rmLanded(id)), replyMs, ended, answer: (r) => { if (!r.ok && this._logsGone.get(id) === handed) this._logsGone.set(id, Promise.resolve({ pending: true })); tell(r.ok ? { ok: true } : { error: 'archive write not on disk yet: ' + r.error, notDurable: true }); } });   // r1963: past the ✕'s bound a later logsGone() says «pending» at once (never a wait with a write that may never land); the landing replaces it
    if (!w.ok) { atLanding({ pending: true }); return { error: 'archive write failed: ' + w.error }; } // the row stays until its removal is durable
    return { ok: true, pending: true };
  }
  /** row B-333c (主开发 r19514): WHAT THE DOOR ASKS BEFORE ITS PRESS: the background work that these conversations started → { live: [{ id, name }] what runs, comes up again or waits for its time (a person ends it first), stopped: what a person could start again, over: how many are over } | null: a list of the records is not read */
  workOf(ids) {
    if (!this.ready || this._recordsHeld()) return null;
    const its = new Set(ids), mine = (j) => !!(j && j.owner && j.owner.conversation && its.has(j.owner.conversation.id)), live = [], over = [];
    for (const j of this.jobs.values()) if (mine(j)) (jobOver(j) ? over : live).push(j);
    const row = (j) => ({ id: j.id, name: String(j.name || j.id).slice(0, 120) });
    return { live: live.map(row), stopped: over.filter((j) => !M.hasEnded(j)).map(row), over: over.length + (this._archiveNext() || []).filter((r) => mine(r) && !this.jobs.has(r.id)).length };
  }
  /** …AND WHAT GOES WITH THEM: each record of theirs that is over, with its log, as by a person's own ✕; the notices that wait for them, and the history of those they read. A notice of their work that waits for ANOTHER conversation stays: it was said to that one.
   *  → { went, left: [codes] }; null: a list is not read, so nothing is taken away (its caller keeps the debt) */
  dropConversation(ids) {
    if (this.readOnly || !this.ready || this._recordsHeld() || this._notifsUnread) return null;
    const its = new Set(ids), mine = (j) => !!(j && j.owner && j.owner.conversation && its.has(j.owner.conversation.id)), left = []; let went = 0;
    for (const j of [...this.jobs.values()]) if (mine(j)) { const r = jobOver(j) ? this.rm(j, { byUser: true }) : { code: 'live' }; if (r && r.ok) went++; else left.push(String((r && r.code) || 'error')); }
    const arch = this._archiveNext() || [], gone = arch.filter((r) => mine(r) && !this.jobs.has(r.id)).map((r) => r.id);
    if (gone.length) {
      const its2 = new Set(gone), w = this._writeArchive(arch.filter((r) => !its2.has(r.id)), { onLanded: () => { try { this.d.broadcast('jobs-updated', { removed: true, archived: true, ids: gone }); } catch { } return this._logsWhole(gone); } });
      if (w.ok) went += gone.length; else left.push('archive');
    }
    let told = false;
    for (const cid of its) {
      if (this.pendingNotifs.delete(cid)) { told = true; went++; this._notifsChanged(cid, { drained: cid }); this.wakeSettled(cid); }
      const file = path.join(this.d.dataDir, 'job-notifications-read', String(cid).replace(/[^\w-]/g, '_') + '.md'), W = this._writer();
      if (this._spills) this._spills.delete(file); if (this._spillSizes) this._spillSizes.delete(file);
      W.forget(file); W.removeAfter(file).then((r) => { if (r && !r.removed && r.why !== 'absent') this.d.log(`[jobs] the read notices of a deleted conversation could not be removed (${r.why}): they go with age`); });
    }
    if (told) { this._dirty = true; this._saveNotifs(); this._machineAwaySettle(); }
    return { went, left };
  }
  /** the removal LANDED: its dir goes, the pages told */
  _rmLanded(id) {
    // lane job-logs-sweep: its dir goes off the main thread; the routes answer the person once it is gone (logsGone, bounded)
    const gone = this._logsWhole([id]).then((a) => (!a || a.error ? { pending: true } : (a.gone || []).includes(id) ? { gone: true } : { kept: (a.keptWhy || {})[id] || 'pending' }));   // round 2: the promise names what stays and why
    this._logsGone.set(id, gone); gone.then(() => { if (this._logsGone.get(id) === gone) this._logsGone.delete(id); });
    try { this.d.broadcast('jobs-updated', { id, removed: true, archived: true }); } catch { }
    return gone;   // r1917: what a logsGone() asked before the landing becomes
  }

  // ── owner auto-notify (2.344.0, B-0bf4 — the CLI's own cross-session
  // messaging inbox is the delivery channel; docs/design-background-work
  // §Owner notify). VibeSpace never fabricates user input: a live owner
  // conversation gets a PEER MESSAGE on its inbox socket (the CLI queues it
  // mid-turn / opens a turn when idle, gated by its own inbound controls); an
  // absent owner gets a durable STASH entry injected passively at the next
  // SessionStart/prompt hook. Toggles: job override > group tri-state >
  // global agents.jobNotify (default ON).
  _notifyOwner(job, ev) {
    try {
      if (ev && typeof ev === 'object' && !ev.at) ev.at = now(); // when the event was BORN (a stash after a clear judges by it)
      const cid = job.owner && job.owner.conversation && job.owner.conversation.id;
      // SUBSCRIBERS (2.345.0, owner request): sessions that explicitly opted
      // in to a visible job's events get the same message. A subscription is
      // its own explicit switch — group/global defaults and the owner's
      // --notify override govern the OWNER lane only; a subscriber leaves by
      // unsubscribing. View access was checked at subscribe time.
      // a cron CHILD inherits its parent's subscribers too — subscribing to
      // the visible cron record is the natural action, and the per-fire
      // events live on the child. Per-subscriber regex FILTERS (2.347.0)
      // match against the final notification text — a news watcher's
      // subscriber can ask for only /SpaceX/ lines; non-matching events are
      // simply not that subscriber's (no stash either).
      const parent = job.cronParent ? this.jobs.get(job.cronParent) : null;
      // PER RECIPIENT, PER FIELD (lane job-notify-user r3): the job's NAME is belted on every copy; the agent's own --text
      // (`agentWhat`) returns to its AUTHOR whole — the owner conversation wrote it, and the belt protects a person and
      // other agents, never the author from itself (r2 belted it: «Renew the auth token: run the refresh script» arrived
      // as «Renew the auth token: «redacted»») — while a SUBSCRIBER (another conversation) gets it belted, and the
      // context the owner attached too. A subscriber's --filter matches the belted words it receives — UNMARKED (lane
      // jobs-addressed-push L4: the copy it is handed says it is a subscription — «another conversation's job; you subscribed»,
      // «Context its owner attached», «Its words are addressed to its owner» — and a /conversation|owner/ filter must not start
      // taking every event because of those words: the filter reads the copy without them, the subscriber gets the copy with them).
      const name = this.labelOf(job);
      const notifText = M.renderOwnerNotify(job, ev, { name });
      const subEv = ev && ev.agentWhat ? { ...ev, what: this._agentWords(ev.what) } : ev;
      const ctx0 = !job.context ? '' : typeof job.context === 'string' ? job.context : (job.context.payload || '');
      const subCtx = ctx0 ? this._agentWords(ctx0) : '';
      const subPlain = M.renderOwnerNotify(job, subEv, { name, context: subCtx });
      const subText = M.renderOwnerNotify(job, subEv, { name, context: subCtx, subscriber: true });
      // r2/r3 (the acceptance's laws B + C — final): a subscriber is told IF AND ONLY IF, at the moment of the push, THE predicate
      // the pull uses (canView inside addressedTo) says it may view the job — judged by what the server knows of that conversation
      // NOW (`viewerOf`: a live record's groups; with no live record, the group store's membership of its key). Never the job's own
      // groups, never a proof kept from subscribe time. 'owner' ⇒ the OWNER's copy (the base's bytes); 'subscriber' ⇒ the marked
      // copy; '' with a live record ⇒ not told (no message, no wake, no stash — its poll answers 404 too); '' with NO live record
      // ⇒ the server cannot know (a folder's auto-join needs a cwd only a live record has): no wake is spent — the line waits in
      // the stash and the DRAIN judges view at the turn that would print it (peekNotifs). An engine wired with no view source
      // (`viewerOf` absent — a test's) delivers as before this lane; the product's wiring always has one (test-jobs-addressed §6).
      const seenSubs = new Set();
      for (const sub of ev && ev.ownerOnly ? [] : [...(job.subscribers || []), ...((parent && parent.subscribers) || [])]) {   // B-8228 (r5935): a notice naming several jobs is the owner's only
        if (!sub.conversationId || sub.conversationId === cid || seenSubs.has(sub.conversationId)) continue;
        seenSubs.add(sub.conversationId);
        // r6: THE PUSH READS THE ONE VERDICT (viewVerdict — the drain and the ladder's retry read the same function)
        const as = { conversationId: sub.conversationId, sessionId: sub.sessionId || null, sessionCreatedAt: sub.sessionCreatedAt, groups: new Set() };
        const verdict = this.viewVerdict(sub.conversationId, job, { fallback: as, parent });   // r7: the job IN HAND (a record that left the store is still judged — never a lookup's «owner»)
        if (!M.filterMatches(sub.filter, subPlain)) continue;
        if (verdict === 'refused' || verdict === 'gone') { this.d.log(`[jobs] ${job.id}: subscriber ${sub.conversationId} can no longer view it — not told (no message, no wake, no stash)`); continue; }
        if (verdict === 'groups-unread') {   // THE STORE HELD UNREAD (lane bl-windows): its own kind and words — the store, never «not running»
          this._stashNotif(sub.conversationId, job, subEv, 'held: the Task Groups store cannot be read — judged when it reads', { stampLast: false, held: { kind: 'groups-unread' }, mark: !M.ownerLineage(job, as) });
          this.d.log(`[jobs] ${job.id}: subscriber ${sub.conversationId} — the Task Groups store cannot be read, its view is unknown: held for the drain (no wake), judged when the store reads`);
          continue;
        }
        if (verdict === 'unknown') {
          this._stashNotif(sub.conversationId, job, subEv, 'held: no live record proves its view — judged at the turn that would print it', { stampLast: false, held: { kind: 'not-running' }, mark: !M.ownerLineage(job, as) });
          this.d.log(`[jobs] ${job.id}: subscriber ${sub.conversationId} has no live record and the group store does not show it a member — held for the drain (no wake)`);
          continue;
        }
        this._deliverTo(sub.conversationId, job, subEv, { subscriber: true, mark: verdict === 'subscriber', text: verdict === 'subscriber' ? subText : subPlain });
      }
      if (!cid) return; // user-created or lineage-less job — user lanes (inbox/panel) already cover it
      // THE OWNER'S OWN FILTER (lane job-notice-dedupe, fb-a001be4917): the owner conversation subscribed to its own job with a
      // --filter — that filter shapes its auto-notify too (the loop above skips the owner and this lane ignored it: the only
      // escape from a repeat was `notify off`, which silences a real failure as well). Journalled, never stashed.
      const own = [...(job.subscribers || []), ...((parent && parent.subscribers) || [])].find((s) => s.conversationId === cid && s.filter);
      if (own && !M.filterMatches(own.filter, notifText)) { this._notifyLogPush(job, { lane: 'filtered', ok: false, reason: 'your own subscription filter' }); return; }
      const eff = M.notifyEffective(this._notifyOverrideOf(job), this.d.groupNotifyFor ? this.d.groupNotifyFor(job) : null, this.d.notifyGlobal ? this.d.notifyGlobal() : true);
      if (!eff.on) { job.lastNotify = { ts: now(), lane: 'off', ok: false, source: eff.source }; this._notifyLogPush(job, { lane: 'off', ok: false, reason: 'auto-notify off (' + eff.source + ')' }); if (ev && Array.isArray(ev.tells)) ev.tells.push({ ok: false, off: true }); return; }
      this._deliverTo(cid, job, ev, { text: notifText });
    } catch (e) { this.d.log('[jobs] owner notify failed:', e.message); }
  }
  /** one delivery attempt to ONE conversation (owner or subscriber): flood
   *  floor → socket post → stash fallback. Subscriber deliveries never stamp
   *  the job's lastNotify (that field narrates the OWNER lane). */
  _deliverTo(cid, job, ev, { subscriber, mark = false, text: preText } = {}) {
    const text = preText || M.renderOwnerNotify(job, ev, { name: this.labelOf(job) });
    if (this._unreadStopped || this.exiting()) {   // THE HUB IS LEAVING (its stop has begun: from the signal on, and what rides the exit's own flush): a post begun now may end with the process — the words wait in the stash, which the exit's last pass writes, and an ended owner is owed its wake
      const item = this._stashNotif(cid, job, ev, 'the hub is stopping', { stampLast: !subscriber, held: { kind: 'hub-stopping' }, mark }); if (ev && ev.noWake === true) item.noWake = true;   // (a kind the next start hands over to an owner that runs: WAKE_OWED_KINDS)
      if (!this._ownerLive(cid)) this._oweWake(cid, job, ev, { subscriber });
      if (!subscriber) this._awayFailure(cid, job, ev, this._lastStashed(cid, job));   // B-2566: …and a FAILURE reaches a person by name, as behind the floor
      return;
    }
    // engine-side flood floor (the CLI also rate-limits + dedupes): ≥30s
    // between SOCKET posts per conversation, identical text 10min. A floored
    // DISTINCT event is STASHED, not dropped (2.344.1 review catch); only an
    // identical repeat is dropped outright.
    const rate = this._notifyRate.get(cid) || {};
    // a floor stamp ahead of now is the clock's, not the delivery's (notify-retry verify r3 — the park's own floor had
    // the same hole): a backward step would read every notification as "within the floor" (stashed) or "a duplicate
    // within 10 min" (dropped) for the length of the step; the witness is DROPPED (floor and duplicate window start
    // fresh — re-basing it to now would hold the very next notification 30 s for a post that never happened), said once
    // …ONCE AN HOUR (verify r4, reproduced on the park's twin: a clock that keeps stepping back — two time daemons fighting —
    // dropped the witness at every attempt and posted seven frames in the same millisecond, the floor gone entirely). A
    // second future witness within the hour of the last drop is RE-BASED to now (one floor held, said once per hour)
    if (rate.ts && rate.ts > now()) {
      const drop = this._floorDrops.get(cid) || null;
      if (drop && now() - drop.at < FLOOR_DROP_WINDOW_MS) {
        if (!(drop.saidAt && now() - drop.saidAt < FLOOR_DROP_WINDOW_MS)) { drop.saidAt = now(); this.d.log(`[jobs] ${cid}: the notify floor was stamped in the future again within the hour — the clock keeps going back; the witness is re-based to now (one floor held, not dropped) and this is said once an hour`); }
        rate.ts = now();   // the stored record itself (the `{}` fallback never reaches here: its ts is falsy) — `_stampNotifyFloor` stays the ONE writer of the map (record-clear census §I)
      } else {
        this.d.log(`[jobs] ${cid}: the notify floor was stamped ${Math.round((rate.ts - now()) / 60000)} min in the future — the clock went back; the witness is dropped (no floor, no duplicate window)`);
        this._floorDrops.set(cid, { at: now(), saidAt: 0 }); this._notifyRate.delete(cid); delete rate.ts; delete rate.h;
      }
    }
    const urgent = (ev && ev.urgent) || null, said = textDigest(`${urgent ? 'urgent ' : ''}${text}`);   // row B-8c64: said plainly and then as urgent is another act
    if (rate.h === said && rate.ts && now() - rate.ts < 600_000) {
      if (!subscriber) { job.lastNotify = { ts: now(), lane: 'suppressed', ok: false, reason: 'duplicate within 10min' }; this._notifyLogPush(job, { lane: 'suppressed', ok: false, reason: 'duplicate within 10min' }); }
      if (!subscriber && this._awayOpen(cid, job)) this._awayFailure(cid, job, ev);   // B-2566: the same failure again while its owner is away — COUNTED (the episode's item renews)
      return;
    }
    if (!urgent && !rate.free && rate.ts && now() - rate.ts < 30_000) {   // (an urgent one has the ladder's own floor, whose end sends it by itself; `free`: the last one was held by a full limit and posted nothing — what comes now waits beside it, for one packet)
      this._stashNotif(cid, job, ev, 'rate floor — queued for injection instead', { stampLast: !subscriber, held: { kind: 'rate-floor' }, mark });
      // place-8 (主开发 2026-11-20 03:44Z): the floor paces SOCKET posts — an ENDED conversation takes none (the stamp may be an attempt
      // that reached nothing), so a floored delivery to it still owes its wake; the words are stashed first, parkEndedWake refuses a live one
      // B-95fc (round w00h341sv): it asks the park's own «live» (liveForWake — a remote conversation its machine said ended is not live), else the reach
      const liveOf = (c) => this._ownerLive(c);   // B-2566 (主开发 r537): the ONE «is the owner live» of this file — the away failure asks it too
      if (!(liveOf && liveOf(cid))) this._oweWake(cid, job, ev, { subscriber });
      if (!subscriber) this._awayFailure(cid, job, ev, this._lastStashed(cid, job));   // B-2566: …and a FAILURE reaches a person by name (the ONE verdict inside)
      this._dirty = true;
      return;
    }
    this._stampNotifyFloor(cid, text, urgent);
    if (this._notifyRate.size > 500) { // prune: keep the map bounded
      const cut = now() - 600_000;
      for (const [k, v] of this._notifyRate) if (!v.ts || v.ts < cut) this._notifyRate.delete(k);
      if (this._notifyRate.size > 500) this._notifyRate.clear();
    }
    // kind:'notification' TYPES THE FRAME (2026-09-07, owner: 系统通知默认应该是
    // steering的): nobody is waiting for a reply here, so on a harness whose
    // notification lane is 'steer' (backend-caps notificationDelivery) this
    // joins the RUNNING turn instead of becoming its own billed turn after it.
    // The ENGINE does not decide the lane — the receiving wrapper does, because
    // only it knows whether a turn is running. The 30s floor + stash below stay
    // exactly as they were: a floored batch is drained as ONE injected block by
    // agent-routes (renderNotifStash), never re-delivered per entry.
    // THE RETRY PARK (lane notify-retry): a transient miss on a LIVE pid is parked by the ladder for this producer —
    // the meta is what this engine needs to book the outcome later (the job, the event, the raw text's digest for
    // the floor), with or without the job record still in the registry
    const retry = { producer: 'jobs', meta: { jobId: job.id, jobName: this.labelOf(job), ev: { what: (ev && ev.what) || job.state, at: (ev && ev.at) || now(), ...(ev && ev.wake ? { wake: ev.wake } : {}), ...(urgent ? { urgent } : {}), ...(!subscriber && ev && ev.wake === 'result' && ev.personTold !== true && job.state === 'failed' ? { away: M.awayFactsOf(job) } : {}) }, subscriber: !!subscriber, ...(mark ? { sub: true } : {}) } };   // the NAME belted (lane job-notify-user r3)
    const deliver = this.d.deliverToConversation
      ? this.d.deliverToConversation(cid, text, { fromName: 'Background Work · ' + this.labelOf(job), noWake: (ev && ev.noWake === true) || undefined, kind: 'notification', starter: { kind: job.kind === 'cron' ? 'timer' : 'job', id: job.id, name: this.labelOf(job) }, spendReason: 'job-notification', ...(urgent ? { urgent } : {}), retry })   // B-8228 (r5814 MUST 2): a notice of a lost fire NEVER starts a turn — it joins a running one, else the stash keeps it for the next
      : Promise.resolve({ ok: false, reason: 'no delivery lane wired' });
    const mine = this._notifyRate.get(cid); if (ev && Array.isArray(ev.tells) && !subscriber) ev.tells.push(deliver);
    Promise.resolve(deliver).then((r) => {
      // row B-8c64: THE STAMP IS SET AS IT GOES OUT. One that a full limit holds posted nothing and starts no turn of its own: what comes now is not floored behind it, it waits beside it (`free`)
      if (this._notifyRate.get(cid) === mine && mine && r && !r.ok && r.parked === true && r.waitsLift === true) mine.free = true;
      if (!subscriber) cid = this._ownerCalled(job.owner, cid);   // its id may have changed while this was out: stashed, woken and told of by the one it has now
      if (r && r.told && (r.ok || r.fell)) { /* row B-8c64: an urgent one — booked by the park's own word for it (_onRetryEvent) */ }
      else if (r && r.ok) {
        if (r.hostId) this._machineAwaySettle();   // B-2566's remainder: a delivery landed on a paired machine — it replies
        if (!subscriber) job.lastNotify = { ts: now(), lane: r.lane || 'message', ok: true, to: r.peerName || null };
        this._notifyLogPush(job, { lane: r.lane || 'message', ok: true, to: r.peerName || null, ...(subscriber ? { sub: true } : {}) });
      } else if (r && r.parked === true) {
        // parked, never stashed: the ladder retries it at the conversation's turn end and on its backoff; the
        // journal line is this engine's R2 measurement (phase / busy / late) and the panel's Delivery log reads it
        if (!subscriber) job.lastNotify = { ts: now(), lane: 'retry', ok: false, reason: r.reason || 'timeout', retryAt: r.retryAt || null };
        this._notifyLogPush(job, { lane: 'message', ok: false, parked: true, id: r.id || null, reason: r.reason || 'timeout', ...(r.waitsLift === true && r.why ? { heldWhy: String(r.why) } : {}), phase: r.phase || null, busy: r.busy === true || r.busy === false ? r.busy : null, ...(Number(r.late) > 0 ? { late: Number(r.late) } : {}), retryAt: r.retryAt || null, retries: 0, to: String(cid).slice(0, 8), ...(subscriber ? { sub: true } : {}) });
        this.d.log(`[jobs] notify → parked for retry for ${cid} (${r.reason || 'timeout'}; phase ${r.phase || '?'}; target mid-turn: ${r.busy === true ? 'yes' : r.busy === false ? 'no' : 'unknown'}${Number(r.late) > 0 ? `; our loop was ${Number(r.late)} ms late` : ''}; next attempt ${r.retryAt ? new Date(r.retryAt).toISOString() : '?'} or at the turn end)`);
      } else if (r && r.stashed === true) {
        // B-ef83 unit 2 (a) (主开发 r4606): its park entry fell AT ONCE by the park's own road, and this engine's fall handler already
        // took its words into the stash — journaled (the held reason's code for the panel's words, (c)), never stashed a second time
        this._notifyLogPush(job, { lane: 'message', ok: false, reason: r.reason || 'fell at once', fell: true, ...(subscriber ? { sub: true } : {}) });   // r4668: NO held reason — nothing asks it again; its words wait in the stash
      } else {
        this._stashNotif(cid, job, ev, (r && r.reason) || 'unreachable', { stampLast: !subscriber, held: heldOf(r, (r && r.reason) || 'unreachable'), mark, park: (r && r.urgentId) || null });   // `park` (row B-8c64): an urgent one that was never parked is watched by this id
        if (r && r.notRunning === true) this._oweWake(cid, job, ev, { subscriber });   // the manager design's piece 7: the words are stashed (durable) FIRST
        if (r && r.notRunning === true && r.unreachable !== true && !subscriber) this._awayFailure(cid, job, ev, this._lastStashed(cid, job));   // B-2566: …and a FAILURE reaches a person by name
        if (r && r.unreachable === true) this._machineAway(r.hostId);   // B-2566's remainder: ONE item a machine an outage, never one a job (主开发 r1149)
        this._save();   // the moved2 census (its jobs pass): a copy STASHED after its delivery failed is that notice's only copy — urgent, never the paced tick
      }
      this._dirty = true;
      try { this.d.broadcast('jobs-updated', { id: job.id }); } catch { }
    }).catch((e) => {
      this._stashNotif(cid, job, ev, e.message, { stampLast: !subscriber, held: { kind: 'not-reachable' }, mark }); // degrade path logs verbatim inside
      this._save();   // the moved2 census: the stashed copy is the notice's only one — urgent
    });
  }
  /** THE ONE WRITE of the per-conversation flood floor (record-clear census §I, verify r9 ⑥: a DIGEST of the last text,
   *  never the text) — the attempt stamps it, and a parked delivery that LANDS re-stamps it (lane notify-retry R5). */
  _stampNotifyFloor(cid, text, urgent = null) {
    this._notifyRate.set(cid, { ts: now(), h: textDigest(`${urgent ? 'urgent ' : ''}${text}`) });
  }
  /** THE RETRY PARK'S OUTCOMES (lane notify-retry): `attempt` updates the parked Delivery-log line in place (retries,
   *  the last attempt's phase / busy, the next instant — never one line per attempt, the log holds 12); `delivered`
   *  books the one wake (lane + retries + deliveredAt + parkedFor, `via` message | hand-over | prompt) and RE-STAMPS
   *  the 30 s floor — the floor counts the SUCCESSFUL delivery (R5); `fell` stashes it in THIS store with the park's
   *  reason typed (`not-running` / `not-reachable` / `spend-cap` + the attempts' facts) and answers true = taken. A
   *  job record that is gone (archived, removed) is still booked by the meta the park kept. */
  /** an owed wake's ANSWER, on ONE job's journal: the `wake` lane, carrying the conversation (a limit: until when) */
  _wakeAnswered(cid, jobId, extra = {}) {
    const wj = this.jobs.get(jobId) || null;
    if (!wj) return;
    const delivered = extra.outcome === 'delivered', resumed = delivered || (extra.outcome === 'running' && (extra.code === 'claimed' || extra.code === 'nothing_waiting'));   // resumed for it, and an answer of its own carries the words, or told them: never «was not resumed»
    const i18n = DW.journalWords(resumed ? 'resuming' : 'refused', { why: extra.why || extra.outcome || '' });
    this._notifyLogPush(wj, { lane: 'wake', ok: resumed, to: cid, outcome: extra.outcome || null, reason: resumed ? 'resumed its ended owner to deliver this' : `its owner is ended and was not resumed: ${extra.why || extra.outcome || 'unknown'}`, i18n: { key: i18n.key, params: i18n.params }, ...(extra.until ? { until: extra.until } : {}), ...(extra.sessionId ? { sessionId: extra.sessionId } : {}) });
    if (delivered) wj.lastNotify = { ts: now(), lane: 'wake', ok: true, to: cid };
    this._dirty = true;
    try { this.d.broadcast('jobs-updated', { id: wj.id }); } catch { }
  }
  _onRetryEvent(ev, cid, entry, extra = {}) {
    if (ev === 'wake' && extra && extra.code === 'unpaired') this._machineUnpaired(cid);   // B-2566's remainder (r1277 (6))
    else if (ev === 'wake' && extra && extra.outcome === 'running' && (extra.code === 'agent_older' || extra.code === 'no_link')) this._machineWordless(cid, extra.code);   // r1397 (1)
    else if (ev === 'wake' && extra && (extra.outcome === 'refused' || extra.outcome === 'failed')) this._machineReplied(cid);   // r1397 (3)
    // the manager design's piece 7: an owed wake's ANSWER reaches EVERY job it carries, whichever producer asked first (a
    // peer's wake and a job's result ride ONE wake; each delivery's own facts are in `metas`)
    if (ev === 'wake' && entry && Array.isArray(entry.metas)) { for (const id of new Set(entry.metas.filter((m) => m && m.jobId).map((m) => m.jobId))) this.afterRead(() => this._wakeAnswered(cid, id, extra)); return false; }   // B-574d: answered before this engine's first read (a peer's wake it rode), its line joins the job's log at that read
    if (!entry || entry.producer !== 'jobs' || !entry.meta || !entry.meta.jobId) return false;
    if (ev === 'wake-owed') return false;   // _oweWake already journaled the owed wake
    if (ev === 'wake') { this._wakeAnswered(cid, entry.meta.jobId, extra); return false; }   // an entry written before `metas`
    // B-54b7 (its re-read's should 3, 主开发 r739): an entry THIS engine saw parked can have no twin in a file the previous process left —
    // known by its own event, never by a clock; kept while it is parked, at most a bound of the newest (one pruned is only taken, never lost)
    if (ev === 'parked') { const P = this._parkedHere || (this._parkedHere = new Set()); P.add(entry.id); if (P.size > 2000) P.delete(P.values().next().value); }
    else if ((ev === 'delivered' || ev === 'fell' || ev === 'dropped') && this._parkedHere) this._parkedHere.delete(entry.id);
    if ((ev === 'delivered' || ev === 'fell') && this._retryVerdicts) this._retryVerdicts.delete(entry.id);   // r6: the memo ends with its entry
    const meta = entry.meta;
    const job = this.jobs.get(meta.jobId) || null;
    const subscriber = !!meta.subscriber;
    const retries = Math.max(0, (Number(extra.attempts) || entry.attempts.length || 1) - 1);
    if (ev === 'attempt') {
      if (!job) return false;
      const line = [...(job.notifyLog || [])].reverse().find((l) => l && l.parked && l.id === entry.id);
      const last = entry.attempts[entry.attempts.length - 1];
      if (line) { line.retries = retries; line.nextAt = extra.nextAt || null; if (last) { line.reason = last.reason; if (last.phase !== 'spend') delete line.heldWhy; line.phase = last.phase || null; line.busy = last.busy === true || last.busy === false ? last.busy : null; if (last.late) line.late = last.late; } this._dirty = true; }
      return false;
    }
    // B-ef83 unit 2 (r4696 should): a parked line HELD AGAIN at a later attempt (the park's waitLift says 'held') reads the held sentence again
    if (ev === 'held') {
      const line = job ? [...(job.notifyLog || [])].reverse().find((l) => l && l.parked && l.id === entry.id) : null;
      if (line && extra && extra.why) { line.heldWhy = String(extra.why); this._dirty = true; }
      return false;
    }
    if (ev === 'delivered') {
      const via = extra.via || 'message';
      const lane = extra.lane || (via === 'prompt' ? 'stash' : 'message');
      if (job) {
        { const pl = [...(job.notifyLog || [])].reverse().find((l) => l && l.parked && l.id === entry.id); if (pl) delete pl.heldWhy; }   // r4696 should: a delivered line's held code goes (its ✓ row follows)
        if (!subscriber && via === 'message') job.lastNotify = { ts: now(), lane, ok: true, to: extra.peerName || null, retries };
        this._notifyLogPush(job, { lane, ok: true, to: extra.peerName || null, retries, deliveredAt: extra.deliveredAt || now(), parkedFor: Number(extra.parkedFor) || 0, via, ...(subscriber ? { sub: true } : {}) });
        if (via === 'prompt' && Number(entry.firstAt) >= M.terminalAt(job)) this.markAck(job, 'notified', now(), { quiet: true });   // rode the next prompt: read like a drained stash entry
      }
      if (via === 'message') this._stampNotifyFloor(cid, withoutNoticeHead(entry.text), entry.urgent || null);   // R5: the floor counts the delivery that LANDED — the raw text's digest (the ladder's head stripped)
      this._dirty = true;
      try { this.d.broadcast('jobs-updated', { id: meta.jobId }); } catch { }
      return false;
    }
    if (ev === 'dropped') {   // r4/r5: the ladder dropped a subscriber's parked copy — the parked line closes, saying what happened
      const verdict = extra.deleted ? 'deleted' : this._retryVerdicts && this._retryVerdicts.get(entry.id);   // row B-333c: nothing is held or stashed for a conversation that a person deleted
      if (this._retryVerdicts) this._retryVerdicts.delete(entry.id);
      if (verdict === 'held-copy') {   // B-54b7 (iv): the copy is already on disk here — nothing to close, nothing stashed again
        // r16909: a kill between two landings — the notice with its words landed, the park's file with the wake it is owed did not. Where nothing was tried before its
        // conversation was found ended, that wake is owed here (one that stands already is joined, a conversation that runs is owed none: parkEndedWake's own answers; a copy that may have been read owes none, wakeOwed's rule)
        const kept = extra.first === true && job && meta.ev ? (this.pendingNotifs.get(cid) || []).find((n) => n && n.rt === entry.id) : null;
        if (kept && kept.held && kept.held.maybeDelivered !== true && WAKE_OWED_KINDS.includes(kept.held.kind)) this._oweWake(cid, job, meta.ev, { subscriber });
        return true;
      }
      if (verdict === 'held-file') {   // B-54b7 (主开发 r739): the previous process's entry while the file is held — TAKEN, never posted; its line waits with no next attempt
        if (job) { const line = [...(job.notifyLog || [])].reverse().find((l) => l && l.parked && l.id === entry.id); if (line) { line.retries = retries; line.nextAt = null; delete line.heldWhy; } this._dirty = true; }
        this._save(); return this._taken(this._parkCopyIn(cid, entry.id));
      }
      const why = extra.deleted ? 'its conversation was deleted — not delivered'
        : extra.threw ? 'the delivery check failed — not delivered (withheld)'
        : verdict === 'groups-unread' ? 'the Task Groups store cannot be read — held until it reads, judged then'
        : verdict === 'unknown' ? 'no live record proves its view — held for its next turn, judged there'
          : verdict === 'gone' ? 'nothing of the job remains — not delivered'
            : 'the subscriber can no longer view the job — not delivered';
      if (job) { const line = [...(job.notifyLog || [])].reverse().find((l) => l && l.parked && l.id === entry.id); if (line) { line.retries = retries; line.nextAt = null; line.dropped = true; line.reason = why; delete line.heldWhy; } this._dirty = true; }
      // the judge's HELD line (verdict unknown — retryOwed stashed it): the park's copy leaves its file only once the line it became
      // is on disk here (the moved2 cure 2's hunt (3) — the ladder rides this landing)
      // B-54b7 (ALSO CURED): a HELD VIEW's line (groups-unread) is a held line too — it answered a plain «taken» and the park's copy left
      // before the line was on disk; both ride the copy's own landing now
      if (verdict === 'unknown' || verdict === 'groups-unread') { this._save(); return this._taken(this._parkCopyIn(cid, entry.id)); }
      return true;
    }
    if (ev === 'fell') {
      if (job && !subscriber) cid = this._ownerCalled(job.owner, cid);   // parked under the id its conversation had then
      // verify r4 (T1 S4/S22, reproduced): `expired` was the one detail this listener dropped — the digest's tail
      // ("The hour of retries passed…", job-model NOTIF_TAIL_DETAIL) could never fire for a jobs notification, and the
      // parked Delivery-log line stayed one retry short of the attempts the stash line named (the last attempt's
      // failure IS the fall: no `attempt` event follows it) — the line is closed here with the attempts as counted
      const held = { kind: extra.kind || 'not-reachable', ...(extra.why ? { why: String(extra.why) } : {}), ...(extra.maybeDelivered === true ? { maybeDelivered: true, ...(extra.unanswered === true ? { unanswered: true } : {}) } : {}), ...(extra.evicted === true ? { evicted: true } : {}), ...(extra.expired === true ? { expired: true } : {}), ...(extra.identity ? { identity: String(extra.identity) } : {}), ...(Number.isFinite(Number(extra.cap)) && extra.cap != null ? { cap: Number(extra.cap) } : {}), ...(Number(extra.retryAfter) > 0 ? { retryAfter: Number(extra.retryAfter) } : {}), attempts: Number(extra.attempts) || entry.attempts.length, ...(extra.phase ? { phase: String(extra.phase) } : {}), ...(extra.busy === true || extra.busy === false ? { busy: extra.busy } : {}) };
      if (extra.first === true) { delete held.attempts; delete held.phase; }   // r16909: nobody tried it — the gate's own row is no attempt
      if (extra.first === true && extra.unreachable === true) Object.assign(held, heldOf({ notRunning: true, unreachable: true, hostId: extra.hostId, since: extra.since }, extra.reason));   // r16886: its machine cannot be reached — said as a first answer says it
      if (job) { const line = [...(job.notifyLog || [])].reverse().find((l) => l && l.parked && l.id === entry.id); if (line) { line.retries = retries; line.nextAt = null; delete line.heldWhy; } }
      if (this._parkOnDisk && this._parkOnDisk.has(entry.id)) return true;   // B-54b7 (iv): its copy is already on disk here — never stashed twice
      const target = job || { id: meta.jobId, name: meta.jobName || meta.jobId };   // the record is gone: the stash still names it
      this._stashNotif(cid, target, { what: (meta.ev && meta.ev.what) || meta.jobName, at: (meta.ev && meta.ev.at) || entry.firstAt, ...(meta.ev && meta.ev.urgent ? { urgent: meta.ev.urgent } : {}) }, extra.reason || held.kind, { stampLast: !subscriber && !!job, held, mark: !!meta.sub, park: entry.id });
      // r16886: the first try was held by the spend gate alone, and its conversation is found ENDED now: that is this delivery's first answer — its
      // words are stashed (above), then its owner is owed ONE wake, as where the ladder says «not running» at once (_deliverTo)
      if (job && extra.first === true && meta.ev) { this._oweWake(cid, job, meta.ev, { subscriber }); if (extra.unreachable === true) this._machineAway(extra.hostId); }
      if (job && !subscriber && meta.ev && meta.ev.away && held.kind === 'not-running') this._awayFailure(cid, job, { wake: 'result', away: meta.ev.away }, this._lastStashed(cid, job));   // B-2566: a failure parked for a live owner that ENDED before it landed — its OWN run's facts
      this._save();   // the fallen entry's ONE copy is now this store's: an act, urgent (the 2 s tick was the only save — the hunt (2))
      try { this.d.broadcast('jobs-updated', { id: meta.jobId }); } catch { }
      return this._taken(this._parkCopyIn(cid, entry.id));
    }
    return false;
  }
  /** A PARKED ENTRY THIS STORE TOOK (a fall, the judge's held line): the ladder (src/server/conversation-deliver.js) removes its
   *  park copy from msg-retry.json only once the notifications holding it are on disk — `ride(step)` (the moved2 cure 2).
   *  B-54b7 (主开发 r519, shape B — THE WAIT AT THE TAKE): while job-notifications.json is HELD the writer owes nothing for it, and a plain
   *  ride ran the step AT ONCE — the park's one durable copy left for a stash line in memory only, and a crash lost that notice. The step
   *  now rides the copy's OWN landing: the writer's, or — while held — the lift's save (ONE wait for every taken copy, never one each).
   *  While held the copy (`item`) is invisible to every delivery door until then (_waitsForLanding); its leaving the stash first lets the
   *  park's copy go. A file that reads needs no hiding: what tells or posts such a copy waits for its claim's landing first (landsFirst), and
   *  that landing lets the park's go. */
  _taken(item = null) { return { taken: true, ride: (step) => this._rideTaken(item, step) }; }
  _rideTaken(item, step) {
    const U = this._unlanded, rec = item && U ? U.get(item) : null;
    let ran = false;
    const go = () => { if (ran) return; ran = true; if (item && U && U.get(item) === rec) U.delete(item); step(); };
    if (item && !rec) { go(); return; }   // its copy already left the stash (the cap, a drop): the park's copy leaves now
    if (rec) rec.go = go;
    if (rec && rec.held) { this._takenLift(); return; }
    this._ride(this.notifsFile, 'a parked notification the jobs store took', go);
  }
  /** while held: ONE step on the lift's own save runs the steps of the copies taken WHILE HELD — they are all in that save (the merge keeps
   *  memory's); a take after the lift rides its own landing, never this one (its read's should 1); each step alone (one that throws stops
   *  none of the others); a held copy whose ladder handed no step is simply visible from here */
  _takenLift() {
    if (this._takenLiftArmed) return;
    this._takenLiftArmed = true;
    this._afterNotifsLift('the parked notifications the jobs store took', () => {
      this._takenLiftArmed = false;
      const told = new Set();
      for (const [item, rec] of [...(this._unlanded || [])]) {
        if (!rec.held) continue;
        told.add(rec.cid);
        if (!rec.go) { this._unlanded.delete(item); continue; }
        try { rec.go(); } catch (e) { this.d.log('[jobs] a parked notification\'s step at the read again failed:', e && e.message); }
      }
      // its re-read's should 1: the copies are offered from HERE (their landing) — each conversation's strip and its wake chain are told now
      // (the lift's own word went out before this landing, while they were still hidden)
      for (const c of told) { try { this.d.onStash?.(c); } catch { } }
      if (told.size) { try { this.d.broadcast('jobs-updated', { notifs: true }); } catch { } }
    });
  }
  /** the stash copy taken for park entry `id` (the newest — `_stashNotif` just pushed it) */
  _parkCopyIn(cid, id) { const U = this._unlanded, q = (U && this.pendingNotifs.get(cid)) || []; for (let i = q.length - 1; i >= 0; i--) if (q[i] && q[i].rt === id && U.has(q[i])) return q[i]; return null; }
  /** a taken copy left the stash before its landing (the cap, a drop): the park's copy leaves now — what it held is said by that road */
  _letParkGo(n) { const rec = n && this._unlanded ? this._unlanded.get(n) : null; if (!rec) return; this._unlanded.delete(n); if (rec.go) rec.go(); }
  /** B-54b7: a copy taken from the ladder WHILE job-notifications.json was held waits for its own step — no door delivers it before (its
   *  park copy is still on disk: delivered from memory, then a crash, the park's copy came back — twice); the hold's end is not its landing
   *  (its read's should 2: the lift's save may not land at once) */
  _waitsForLanding(n) { const rec = n && this._unlanded ? this._unlanded.get(n) : null; return !!rec && rec.held; }
  /** bounded per-job delivery journal (2.361.5, owner ask: "投递细节我好监控")
   *  — one entry per delivery ATTEMPT outcome, any lane. Rides the registry
   *  record; the panel renders it under the Auto-notify row. */
  _notifyLogPush(job, e) {
    job.notifyLog = [...(job.notifyLog || []), { ts: now(), ...e }].slice(-12);
    this._dirty = true;
  }
  /** THE MANAGER DESIGN'S PIECE 7 — an ENDED owner is owed ONE wake for its job's result / a schedule's reminder / a missed one-time
   *  run / a task a restart interrupted (src/delivery-wake.js owesWake: never a subscriber's copy). The
   *  words are already in this engine's stash; the park's rung puts the conversation on the hub's resume line, whose answer comes
   *  back as the park's `wake` event (_onRetryEvent → the journal's `wake` line). */
  _oweWake(cid, job, ev, { subscriber = false } = {}) {
    if (typeof this.d.parkEndedWake !== 'function') return null;
    const urgent = !subscriber && ev && ev.urgent ? ev.urgent : null, v = DW.owesWake({ producer: 'jobs', kind: subscriber ? 'subscriber' : (ev && ev.wake) || null, urgent: !!urgent });   // row B-8c64 (主开发 r19590): whatever is urgent resumes the job's own conversation, as an urgent turn
    if (!v.owe) return null;
    let r = null;
    const label = this.labelOf(job);   // the ONE accessor (test-architecture §93), named once
    const before = clearMarkOf(job) > 0 && !(Number(ev && ev.at) > clearMarkOf(job));   // B-0ec4 unit 2: what it said before its latest clear is no reason to write down (_stashNotif's own rule)
    try { r = this.d.parkEndedWake(cid, { producer: 'jobs', spendReason: v.reason, kind: 'notification', fromName: `Background Work · ${label}`, reason: before ? '' : (ev && ev.what) || job.state, ...(urgent ? { urgent } : {}), meta: { jobId: job.id, jobName: label, wake: ev.wake || 'urgent', ev: { at: Number(ev.at) || null } } }); }
    catch (e) { this.d.log(`[jobs] ${cid}: the owed wake could not be parked — ${e.message} (the words wait in the stash)`); return null; }
    if (r && r.parked) this._notifyLogPush(job, { lane: 'wake', ok: null, owed: true, to: cid, reason: r.merged ? 'its owner is ended — this rides the wake it is already owed' : 'its owner is ended — owed a wake: it goes to the resume line' });
    return r;
  }
  /** B-2566 (主开发 r327/r339 — a failed job whose owner conversation is ended or archived reached nobody but a groupmate's id-less count:
   *  its words waited in the owner's stash, drained only at a resume): A FAILURE OF A JOB WHOSE OWNER IS NOT RUNNING REACHES A PERSON BY
   *  NAME — the job, what failed (the engine's own words: exit + cause, never a line of the run's output) and the door to its log (the
   *  item names its job: For you's click lands on its row in Background Work). ONE item a job — a cron's identity is its SCHEDULE (each
   *  fire is a new child) — for the owner's WAITING EPISODE: the first failure files it, a later one RENEWS its count only while it is
   *  open (a person's close stands for the episode — never once a failure for a cron that fails every minute), and the owner receiving
   *  its notices ends the episode (_awaySettled). A failure the person was ALREADY told by name (a park's copy, a --notify-user end) is
   *  not said twice (`ev.personTold`). The person is For you's: the instance's owner; the item sits under the job's own owner
   *  conversation (its record) — a groupmate's agent still sees only the count (job-model othersFailedLine). → the door's verdict | null */
  _awayFailure(cid, job, ev, entry = null) {
    if (!cid || !job || !ev || ev.wake !== 'result' || ev.personTold === true) return null;
    const carried = ev.away && typeof ev.away === 'object' ? ev.away : null;   // a park's fall: the facts of ITS run (the schedule may have fired again)
    if (!carried && job.state !== 'failed') return null;
    if (typeof this.d.resolveAwayFailed !== 'function') return null;   // r537: filed only where its close is wired (the product's wiring) — never an item nobody closes
    if (typeof this.d.ownerUnreachable === 'function' && this.d.ownerUnreachable(cid)) return null;   // B-2566's remainder (r1149 bound 1): a machine that cannot be reached files no item a job — its machine's one item says what waits
    if (this._ownerLive(cid)) return null;   // round wem0s6k1d MUST 1 + 主开发 r537: THE ONE VERDICT, the park's own «live» (_ownerLive), at every road that files or renews
    const rec = (job.cronParent && this.jobs.get(job.cronParent)) || job;
    const run = (job.runs && job.runs[job.runs.length - 1]) || {}, f = carried || M.awayFactsOf(job);
    const ep = rec.awayFail && rec.awayFail.cid === cid ? rec.awayFail : null, at = now();
    rec.awayFail = ep ? { ...ep, count: (Number(ep.count) || 0) + 1, lastAt: at } : { cid, since: at, count: 1, lastAt: at };
    this._dirty = true;
    // a renewal only after a filing that LANDED (round 13: a first filing the store refused — full — leaves the next failure a FIRST one)
    const v = this._forYou(rec, M.forYouCopy(rec, 'away-failed', { exit: f.exit, cause: carried ? f.cause : (f.cause || run.cause || null), count: rec.awayFail.count, since: rec.awayFail.since, renew: !!ep && ep.filed !== false }));
    const filed = !(v && typeof v === 'object' && v.ok === false) || v.held === true;   // filed, renewed, or filed at the read
    rec.awayFail.filed = filed || (v && v.kept === true);
    // round MUST 2: the notice whose failure is said BY NAME is not also counted for the conversation's «notices are waiting»
    // (follow-up 1) …and a renewal a person's close KEPT closed: its failure was said by name and dismissed — never said again as «notices wait»
    if ((filed || (v && v.kept === true)) && entry) (this._namedAway || (this._namedAway = new WeakSet())).add(entry);
    return v;
  }
  /** B-2566 follow-up (3): a For-you filing that waited for the read LANDED (or not) — journalled on its job like any filing → the verdict */
  forYouAtRead(jobId, v, copy) { const job = jobId ? this.jobs.get(jobId) : null; return job ? this._forYouVerdict(job, v, String(copy || 'away-failed')) : null; }
  /** B-2566 + B-95fc (主开发 r537): THE ONE «is the owner live» of this file — the park's own, as the train has it (the wiring's
   *  liveForWake: a session here, or a machine that may carry it unless that machine said it ended there), else the reach (an engine
   *  wired without it). The floor's owed wake and the away failure ask it; a remote owner its machine said ended is not live for either */
  _ownerLive(cid) { const liveOf = this.d.liveForWake || this.d.peerReachable; return !!(liveOf && liveOf(cid)); }
  /** B-2566's remainder (主开发 r1147 / r1149): WHAT WAITS FOR A PAIRED MACHINE THAT CANNOT BE REACHED — ONE For-you item a machine
   *  an outage, never one a conversation, a job or a retry. Filed only once the machine has been silent M.MACHINE_AWAY_GRACE_MS
   *  and something owed failed to go out after that (a laptop shut for lunch says nothing); its count grows in place while it is
   *  open (a person's close stands for the outage — the wiring); it goes by itself when nothing waits for that machine any more */
  _machineAway(hid) {
    if (!hid || typeof this.d.noticeMachineAway !== 'function') return null;
    // THIS outage's start, the ladder's (r1277 (3)): the dial facts' disconnect — never an earlier outage's entry still waiting
    const a = typeof this.d.machineAwayOf === 'function' ? this.d.machineAwayOf(hid) : null;
    const w = this._machineAwayOwed(hid);
    if (!a || !w.n || now() - a.since < M.MACHINE_AWAY_GRACE_MS) return null;
    return this._fileMachineAway(hid, w, a.since, (this._machineWordlessOf && this._machineWordlessOf.get(hid)) || null);   // a machine that could not give its word keeps saying why (r1645's should)
  }
  /** the one filing of the machine's item: a PERSON's close stands for the outage (an item a person closed after this outage began is
   *  kept closed — the engine's own judgement, over the store's answer; the wiring files what it is handed) */
  _fileMachineAway(hid, w, since, wordless = null) {
    const closed = typeof this.d.machineAwayClosedAt === 'function' ? this.d.machineAwayClosedAt(hid) : 0;
    if (closed && Number(since) > 0 && Number(closed) >= Number(since)) return null;   // a person closed it this outage: kept closed — an UNKNOWN start (0, after a restart) never closes it (r1730 (4))
    // an UNKNOWN start (after a restart): this filing's own instant — a person's close of what it filed stands (r1861 (a): the refile is once a machine)
    (this._machineAwaySince || (this._machineAwaySince = new Map())).set(hid, Number(since) > 0 ? Number(since) : now());
    (this._machineAwaySaid || (this._machineAwaySaid = new Set())).add(hid);
    try { return this.d.noticeMachineAway({ hid, n: w.n, convs: w.convs, since, ...(w.sent ? { sent: w.sent } : {}), ...(wordless ? { wordless } : {}) }) || null; }
    catch (e) { this.d.log(`[jobs] ${hid}: the «results wait for a machine» For-you item was not filed — ${e && e.message}`); return null; }
  }
  /** B-2566's remainder (r1277 (6)): the conversation's machine is NO LONGER PAIRED (the park refused its held wake by name) — its
   *  notices waiting for the machine's reply say the truth now (kind machine-unpaired: never owed a wake; open the conversation to
   *  read them), and the machine's item goes */
  _machineUnpaired(cid) {
    let n = 0;
    for (const e of this.pendingNotifs.get(cid) || []) if (e && e.held && e.held.kind === 'machine-away') { e.held = { ...e.held, kind: 'machine-unpaired' }; n++; }
    if (!n) return 0;
    this._dirty = true;
    this._machineAwaySettle();
    try { this.d.broadcast('jobs-updated', { held: cid }); } catch { }
    return n;
  }
  /** r1397 (3): the machine GAVE its word (the conversation ended there) and the resume line then REFUSED (the guard at release,
   *  archived, the store unread): its notices no longer wait for the machine — they wait for the conversation (not-running: «the
   *  conversation was not running; delivered when it next resumes or with its next prompt»; its row says why it was not resumed), «notices wait» counts them
   *  again, and the machine's item is settled NOW (never at the next drain) */
  _machineReplied(cid) {
    let n = 0;
    for (const e of this.pendingNotifs.get(cid) || []) if (e && e.held && e.held.kind === 'machine-away') { e.held = { ...e.held, kind: 'not-running' }; n++; }
    if (!n) return 0;
    this._dirty = true;
    (this._stoppedThisRun || (this._stoppedThisRun = new Set())).add(cid);
    this._machineAwaySettle();
    try { this.sayWakeWaiting(cid); } catch { }
    try { this.d.broadcast('jobs-updated', { held: cid }); } catch { }
    return n;
  }
  /** r1397 (1): the machine could NOT give its word (an older agent; no device link) and the release's road ended the hold: the
   *  machine's item says WHY in words, in place, and goes once its results went out (never on the link's return alone) */
  _machineWordless(cid, code) {
    const q = (this.pendingNotifs.get(cid) || []).filter((e) => e && e.held && e.held.kind === 'machine-away' && e.held.hostId);
    const hids = new Set(q.map((e) => e.held.hostId));
    const filed = this._machineAwayFiled();   // r1861: an item an EARLIER run of the hub filed counts as filed — looked at BEFORE the road decides
    // r2022: the decision is written ON the notices it is about (the stash file: durable) — a restart after the release, or a held
    // tray through a second restart, reads it back at the look (_machineAwayFiled)
    let stamped = 0;
    for (const e of q) if (e.held.wordless !== code) { e.held = { ...e.held, wordless: code }; stamped++; }
    if (stamped) this._dirty = true;
    for (const hid of hids) {
      if (!filed.has(hid)) continue;   // r1730 (3): the mark belongs to a FILED item — an unfiled one would give a LATER ordinary outage the wordless words
      this._machineWordlessAt(hid, code);
    }
    return hids.size;
  }
  /** the wordless MARK of machine `hid` (its item goes only once its results went out) and its words, filed in place */
  _machineWordlessAt(hid, code) {
    (this._machineWordlessOf || (this._machineWordlessOf = new Map())).set(hid, code);
    const w = this._machineAwayOwed(hid);
    const since = Number(this._machineAwaySince && this._machineAwaySince.get(hid)) || Number(typeof this.d.machineAwayOf === 'function' && (this.d.machineAwayOf(hid) || {}).since) || 0;   // after a restart: the ladder's own start
    if (w.n) this._fileMachineAway(hid, w, since, code);
  }
  /** r2022: the decision a release WROTE on machine `hid`'s waiting notices (agent_older / no_link), else null */
  _machineWordlessWritten(hid) {
    let code = null;
    for (const q of this.pendingNotifs.values()) for (const e of q || []) {
      if (this._heldForMachine(e, hid) && (e.held.wordless === 'agent_older' || e.held.wordless === 'no_link')) code = e.held.wordless;
    }
    return code;
  }
  /** THE MACHINES WHOSE ITEM IS FILED (r1861): this run's filings and, once a run, the open items an EARLIER run of the hub filed (the
   *  store's own list, read once it could be READ: a held tray is looked at again) — the ONE look the settle and the wordless road take.
   *  r2022: at the look, an open item whose machine's waiting notices carry a release's decision gets its mark and its words back */
  _machineAwayFiled() {
    const said = this._machineAwaySaid || (this._machineAwaySaid = new Set());
    if (this._machineAwayLooked) return said;
    let open = null;
    try { open = typeof this.d.machineAwayOpen === 'function' ? this.d.machineAwayOpen() : []; } catch { open = null; }
    if (!Array.isArray(open)) return said;   // a held tray: looked at again next time
    this._machineAwayLooked = true;
    for (const hid of open) said.add(hid);
    for (const hid of open) {
      if (this._machineWordlessOf && this._machineWordlessOf.has(hid)) continue;
      try {
        const code = this._machineWordlessWritten(hid);
        // only while the ladder names no outage of it: a machine away NOW says «silent since», and its outage holds the item by itself
        if (code && !(typeof this.d.machineAwayOf === 'function' && this.d.machineAwayOf(hid))) this._machineWordlessAt(hid, code);
      } catch (e) { this.d.log(`[jobs] ${hid}: the «results wait for a machine» item's mark was not read back — ${e && e.message}`); }
    }
    return said;
  }
  /** a notice first held for machine `hid` that still waits. One whose frame was never answered for (`unanswered`) is owed no wake any more,
   *  yet it WAITS (主开发 r16352): the machine's item counts it, as the conversation's item does (wakeSettled) */
  _heldForMachine(e, hid) { return !!e && !!e.held && e.held.kind === 'machine-away' && e.held.hostId === hid && (!e.held.maybeDelivered || e.held.unanswered === true); }
  /** the notices that wait for the conversations of machine `hid` while it cannot be reached → {n, convs, sent}: `sent` = those of them whose
   *  frame was never answered for (they go out no more by themselves: the item says so) */
  _machineAwayOwed(hid) {
    let n = 0, sent = 0; const convs = new Set();
    for (const [cid, q] of this.pendingNotifs) for (const e of q || []) {
      if (!this._heldForMachine(e, hid)) continue;
      n++; convs.add(cid); if (e.held.unanswered === true) sent++;
    }
    return { n, convs: convs.size, sent };
  }
  /** a machine's item is over when nothing owed waits for it (handed over, drained), or when the machine has given its word for every
   *  conversation held for it (the ladder: no mark, no wake still held for it — r1277: never the link's word alone). Asked of every
   *  machine this run filed for, and of the items an earlier run left open — the store's list, once it could be READ (r1277 (4)) */
  _machineAwaySettle() {
    if (typeof this.d.resolveMachineAway !== 'function') return;
    const said = this._machineAwayFiled();
    for (const hid of [...said]) {
      // a machine that could not give its word (r1397 (1)): its item goes only once its results went out — never on the link's return
      const wordless = this._machineWordlessOf && this._machineWordlessOf.has(hid);
      const back = !wordless && typeof this.d.machineAwayOf === 'function' && !this.d.machineAwayOf(hid);
      if (!back && this._machineAwayOwed(hid).n) continue;
      said.delete(hid);
      if (this._machineWordlessOf) this._machineWordlessOf.delete(hid);
      try { this.d.resolveMachineAway(hid); } catch (e) { this.d.log(`[jobs] ${hid}: the «results wait for a machine» For-you item was not closed — ${e && e.message}`); }
    }
  }
  /** B-2566: the stash entry this engine just pushed for (cid, job) — the newest, or null */
  _lastStashed(cid, job) { const q = this.pendingNotifs.get(cid) || []; const e = q[q.length - 1]; return e && job && e.jobId === job.id ? e : null; }
  /** what the job's owner is called now, for what was begun under `cid` and ends only now; `cid` itself where it is none of the ids its record gives that owner */
  _ownerCalled(owner, cid) { const ids = ownerIds(owner); return ids.includes(cid) ? ids[0] : cid; }
  /** B-2566: is an away episode open for this job (a cron's: its schedule's) and this owner conversation? */
  _awayOpen(cid, job) {
    const rec = job && ((job.cronParent && this.jobs.get(job.cronParent)) || job);
    return !!(rec && rec.awayFail && rec.awayFail.cid === cid);
  }
  /** B-2566: the owner conversation RECEIVED its notices (the drain: a hand-over, a resume's turn, the person's prompt) — the away episode of
   *  every job they carried ends: its item is resolved (by the agent: delivered) and the next failure while it is away again files anew.
   *  A hand-over that began before the conversation's id changed ends under the id of then: what it carried for the owner is the owner's */
  _awaySettled(cid, drained) {
    const handed = new Set(), toOwner = new Set();
    for (const n of drained || []) { const job = n && this.jobs.get(n.jobId), rec = job && ((job.cronParent && this.jobs.get(job.cronParent)) || job); if (rec) { handed.add(rec.id); if (!n.sub) toOwner.add(rec.id); } }
    let n = 0;
    for (const rec of this.jobs.values()) {
      const ids = ownerIds(rec.owner); if (!rec.awayFail || !(rec.awayFail.cid === cid || (toOwner.has(rec.id) && ids.includes(cid)))) continue;
      delete rec.awayFail; this._dirty = true; n++;   // the owner runs again: the episode ends (round 6), whatever the drained queue holds
      if (!handed.has(rec.id)) continue;   // its notice fell off the stash (never handed to the agent): the item stays for the person
      try { this.d.resolveAwayFailed?.(rec.id, ids[0] || cid, ids.slice(1)); } catch (e) { this.d.log(`[jobs] ${rec.id}: the away-failure For-you item was not closed — ${e && e.message}`); }
    }
    return n;
  }
  /** STASH = held, and every held entry says WHY (5b ①): `held` is
   *  {kind: spend-cap|rate-floor|not-reachable|off, why?, identity?, cap?,
   *  retryAfter?} — the panel summary, the rail tooltip and the affected
   *  conversation's status-bar chip render it in the device's own words. */
  /** THE STASH MARKS ITS STORE URGENT AT THE STASH (the census cure's hunt, findings 1 and 2 — 主开发 19:44Z: ONE rule at ONE place, no
   *  caller remembers to): a notice stashed anywhere — a run's end riding its record's landing, a missed one-shot, the rate floor, a
   *  subscriber of unknown verdict — makes job-notifications.json the writer's NEXT write (rank 0, urgent), never a paced tick's: the
   *  stash is the notice's only copy, and the boot does not say it again. A held notifications file (bl-jobs' unread hold) is never
   *  written over. */
  _notifsUrgent() {
    if (this.readOnly || this._notifsUnread) return false;
    try { this._writer().dirty(this.notifsFile, { name: 'jobs-notifs.write', rank: 0, urgent: true, produce: () => this._notifsBytes() }); this._handedNote(this.notifsFile); return true; } catch (e) { this.d.log('[jobs] notifs save failed:', e.message); return false; }
  }
  _stashNotif(cid, job, ev, reason, { stampLast = true, held = null, mark = false, park = null } = {}) {
    if (require('./server/deleted-list.js').isGone(cid)) { this.d.log(`[jobs] notify → dropped: a person deleted the conversation it was for (${job && job.id})`); return; }   // row B-333c
    const q = this.pendingNotifs.get(cid) || [];
    // a delivery that was IN FLIGHT when the owner cleared the job stashes here afterwards with the words it
    // captured before the clear (verify r3): an event born before the clear is held as the sentence
    const stale = job.clearedAt && !((ev && ev.at) > Math.max(job.clearedAt, job.reclearedAt || 0));   // …born before the LATEST clear (verify r4: a second clear of an `already` record keeps the first clearedAt)
    q.push({ jobId: job.id, jobName: stale ? CLEARED_TEXT : this.labelOf(job), text: stale ? CLEARED_TEXT : ((ev && ev.what) || job.state), ts: now(), ...(Number(ev && ev.at) > 0 ? { at: Number(ev.at) } : {}), urgency: job.state === 'failed' ? 'normal' : 'low', held: held || heldOf(null, reason), ...(mark ? { sub: true } : {}), ...(park ? { rt: String(park) } : {}), ...(ev && ev.urgent && !stale ? { urgent: ev.urgent } : {}) });   // `at`: when the event itself came, the same in every copy of it (`ts`: when this one was stashed) · `sub`: a subscriber's held copy — its stash line says so (lane jobs-addressed-push L4; an older item reads unmarked)
    const item = q[q.length - 1];
    if (park) (this._unlanded || (this._unlanded = new Map())).set(item, { go: null, held: this._notifsWait(), cid });   // B-54b7: taken from the ladder — its park copy leaves at its landing (_rideTaken)
    const dropped = capUnclaimedNotifs(q); // per-conversation cap; a may-have-landed copy first, then the oldest UNCLAIMED (a claimed one is being handed over — verify r4)
    for (const d of dropped) this._letParkGo(d);   // B-54b7 (r519 (2)): an evicted copy's park entry leaves at the eviction (said by name below) — the park holds at most the cap a conversation, through a hold of any length
    for (const d of dropped) if (d && d.urgent && d.rt) this._urgentEnds('dropped', d.rt);
    const n = dropped.length, sent = dropped.filter((e) => e.held && e.held.maybeDelivered).length;   // those may have been read: only the others were never delivered
    if (n) this.d.log(`[jobs] ${cid}: ${n} oldest waiting notification(s) fell off the ${NOTIF_STASH_CAP}-entry cap (${dropped.map((e) => `${e.jobId} ${new Date(Number(e.ts) || 0).toISOString()}${e.held && e.held.maybeDelivered ? ' — a may-have-landed copy, gave way first' : ''}`).join('; ')}) — ${!sent ? 'never delivered' : sent < n ? 'the others never delivered' : 'not sent again'} (channel-jump verify r6: an eviction is said)`);
    if (n) this._sayDropped(cid, n, dropped);
    this.pendingNotifs.set(cid, q);
    if ((held || heldOf(null, reason) || {}).kind === 'not-running') (this._stoppedThisRun || (this._stoppedThisRun = new Set())).add(cid);   // B-6721: the EVENT For you is told of (the notice just stashed — never the queue's tail after the cap)
    this._notifsUrgent();   // THE STASH MARKS ITS STORE URGENT, here — at the stash, for every caller (the census cure's hunt, findings 1 and 2)
    this._stashes = (this._stashes || 0) + 1;   // a count the acts read (announce: was its copy only stashed?)
    if (stampLast) job.lastNotify = { ts: now(), lane: 'stash', ok: true, reason: reason || null };
    this._notifyLogPush(job, { lane: 'stash', ok: false, reason: reason || 'not reachable', to: String(cid).slice(0, 8) });
    this.d.log(`[jobs] notify → stashed for ${cid} (${reason || 'not reachable'})`);
    this._notifsChanged(cid);   // the conversation's `stash` session fact (the strip above its composer) follows — and the page's frame (r972)
    if (![job, this.jobs.get(job.cronParent)].some((j) => jobNames(j).some((x) => x.id === cid))) this.followSoon();   // stashed for an id its job names no more (the ladder's fall, a delivery out while the id changed)
    return item;
  }
  /** B-360d unit 3 follow (主开发 r972, the tree's law for a count the page keeps): THE ONE ENTRY POINT OF A CHANGE OF A
   *  CONVERSATION'S HELD NOTICES — every writer of pendingNotifs ends here (a census in test-jobs-held-seed holds it). The
   *  conversation's `stash` fact follows (onStash), and the page's kept digest gets its FRAME (every jobs-updated carries the
   *  digest: src/server/jobs-wiring.js; the page keeps the newest, src/lib/jobs-held.js). A drain says so in its own frame at once
   *  (`payload`); a stash or a put-back — often inside a step whose own frame already went (the notify step's, a hand-over's
   *  undelivered return) — is framed ONCE a turn, AFTER the step: a fan-out to many subscribers sends one frame, not one each. */
  _notifsChanged(cid, payload = null) {
    try { this.d.onStash?.(cid); } catch { }
    if (payload) { try { this.d.broadcast('jobs-updated', payload); } catch { } return; }
    (this._notifsFramed || (this._notifsFramed = new Set())).add(cid);
    if (this._notifsFrameT) return;
    this._notifsFrameT = setImmediate(() => {
      this._notifsFrameT = null;
      const cids = [...this._notifsFramed];
      this._notifsFramed.clear();
      try { this.d.broadcast('jobs-updated', { notifsOf: cids }); } catch { }
    });
    if (this._notifsFrameT.unref) this._notifsFrameT.unref();
  }
  /** THE EVICTION IS SAID TO THE OWNER (B-dfb4, 2026-10-01 decision): the journal line above was the only trace — the
   *  panel shows the 30 still waiting, never the ones that fell off. One For-you notice (origin jobs, kind notice) per
   *  conversation per DROP_NOTICE_EVERY_MS through the wiring's `noticeDropped`; an eviction inside the window is
   *  journaled only (the notice already standing says it). verify r1: the window survives a RESTART — this map is in
   *  memory, so the wiring answers `{recent, at}` from the For-you store's own filing time (a restart inside the hour
   *  reopened the notice the user had dismissed); a filing the store REFUSES (its 20-open cap) consumes no window (it
   *  left the conversation unsaid for the rest of the hour) — the next eviction tries again. */
  _sayDropped(cid, n, dropped) {
    if (typeof this.d.noticeDropped !== 'function') return false;
    const at = now();
    if (at - (this._dropNoticeAt.get(cid) || 0) < DROP_NOTICE_EVERY_MS) return false;
    const jobs = [...new Set(dropped.map((e) => (e && e.jobName) || (e && e.jobId) || 'job'))].slice(0, 5);
    try {
      const sent = dropped.filter((e) => e && e.held && e.held.maybeDelivered === true).length;   // may have reached the agent: the item never calls those «never delivered»
      const r = this.d.noticeDropped({ cid, n, cap: NOTIF_STASH_CAP, jobs, every: DROP_NOTICE_EVERY_MS, ...(sent ? { sent } : {}) });
      this._dropNoticeAt.set(cid, (r && r.recent && Number(r.at)) || at);
      return !(r && r.recent);
    } catch (e) { this.d.log(`[jobs] ${cid}: the dropped-notification notice was not filed — ${e && e.message}`); return false; }
  }
  /** explicit per-conversation subscription to a VISIBLE job's notifications
   *  (2.345.0). View access is the route's responsibility; dedupe by
   *  conversation lineage; cap 10 per job. */
  subscribe(job, caller, { filter } = {}) {
    if (this.readOnly) return { error: this._roWords() };
    if (!caller.conversationId) return { error: 'this session has no conversation id yet — send one message first, then subscribe' };
    const vf = M.validateFilter(filter);
    if (!vf.ok) return { error: vf.error };
    job.subscribers = job.subscribers || [];
    const existing = job.subscribers.find((s) => s.conversationId === caller.conversationId);
    if (existing) { // re-subscribe = update the filter in place (agents tune their own filters)
      const changed = (existing.filter || null) !== vf.filter;
      existing.filter = vf.filter;
      this._touch(job); this._save();
      return { ok: true, already: !changed, updated: changed, filter: vf.filter, count: job.subscribers.length, ownerLane: this._ownsJob(job, caller) };
    }
    if (job.subscribers.length >= 10) return { error: 'subscriber cap (10) reached for this job' };
    job.subscribers.push({ conversationId: caller.conversationId, sessionId: caller.sessionId || null, ...(caller.sessionCreatedAt ? { sessionCreatedAt: caller.sessionCreatedAt } : {}), ts: now(), filter: vf.filter });   // r3: ownerLineage compares the session's creation time, as isOwner does
    this._touch(job); this._save();
    return { ok: true, count: job.subscribers.length, filter: vf.filter, ownerLane: this._ownsJob(job, caller) };
  }
  /** the caller IS the owner conversation — its subscription's filter shapes the owner auto-notify too (lane job-notice-dedupe) */
  _ownsJob(job, caller) { return !!(caller && caller.conversationId && job.owner && job.owner.conversation && job.owner.conversation.id === caller.conversationId); }
  unsubscribe(job, caller) {
    if (this.readOnly) return { error: this._roWords() };
    const before = (job.subscribers || []).length;
    job.subscribers = (job.subscribers || []).filter((s) => s.conversationId !== caller.conversationId);
    this._touch(job); this._save();
    return { ok: true, removed: before - job.subscribers.length, count: job.subscribers.length };
  }
  /** the JOB PROCESS (or its owner) announces a noteworthy moment — the
   *  success/failure vocabulary decoupled from exit codes (2.346.0, owner
   *  point: a news-page watcher exits 0 every run; what matters is whether it
   *  FOUND something). Explicit call ⇒ event ring + owner/subscriber message,
   *  rate-floored like any other notification. */
  announce(job, text, { urgent = false } = {}) {   // `urgent` (row B-8c64): its sender's word — whoever may announce for this job may say it
    if (this.readOnly) return { error: this._roWords() };
    const t = String(text || '').trim().slice(0, 500);
    if (!t) return { error: 'text required: vibespace-job announce "what happened"' };
    this._touch(job, { what: `announced${urgent ? ' (urgent)' : ''}: ${t}`, verb: 'poll' });
    const n0 = this._stashes || 0, ask = urgent ? this._urgentBy(job) : null, tells = [];
    this._notifyOwner(job, { what: `announced: ${t}`, ...(ask && ask.by ? { urgent: ask.by } : {}), tells });
    if (ask && ask.by && typeof this.d.urgentShown === 'function') for (let i = 0; i < tells.length; i++) tells[i] = Promise.resolve(tells[i]).then((r) => (r && !r.ok ? { ...r, seen: this.d.urgentShown(r.id || r.urgentId || null) } : r));   // what its sender reads of it is what a person sees
    // lane lg-store-writes U4: a job's own frequent verb (a watch job announces in a loop) — paced, never urgent… UNLESS the owner's
    // copy was only STASHED (the rate floor): then the stash is the announce's one copy, an act — urgent, and the job's reply waits
    // for it (`landing`: the route answers through persisted(), not at once — the moved2 cure 2's hunt (1))
    const stashed = (this._stashes || 0) !== n0;
    this._save(stashed ? {} : { paced: true });
    return Object.defineProperty({ ok: true, ...(ask && !ask.by ? { urgentOff: ask.off } : {}), ...(stashed ? { landing: true } : {}) }, 'told', { value: tells });   // `told` (row B-8c64): what the ladder answered for the job's own conversation, for the route's words
  }
  /** ROW B-8c64: what became of an urgent notice that waited in this store, by the id the ladder gave it: 'waits' here still | 'told' (its conversation was given it) | 'dropped' (it fell off the full list, unread) | 'gone': neither. «It was heard» is said for
   *  'told' alone (src/server/urgent-watch.js) */
  _urgentEnds(what, id) { const m = this._urgentEnd || (this._urgentEnd = new Map()); m.delete(String(id)); m.set(String(id), what); if (m.size > 500) m.delete(m.keys().next().value); }
  urgentFate(id) { for (const q of this.pendingNotifs.values()) if (q.some((n) => n && n.rt === id)) return 'waits'; return (this._urgentEnd && this._urgentEnd.get(String(id))) || 'gone'; }
  /** row B-8c64: a job or a schedule that was made with --urgent: what it tells its conversation when it ends, or is due */
  _setUrgent(job) { const rec = (job.cronParent && this.jobs.get(job.cronParent)) || job, a = rec.urgent === true ? this._urgentBy(job) : null; return a && a.by ? { urgent: a.by } : {}; }
  /** ROW B-8c64: who calls it urgent — the conversation that owns the job, and the job it came from (a schedule's runs count for the schedule). `off`: a person took the word away, from all or from this conversation: it goes as an ordinary one, and its sender is told */
  _urgentBy(job, { said = true } = {}) {   // `said` false: nothing is called urgent yet, it is only asked whether it may be (a create)
    const rec = (job.cronParent && this.jobs.get(job.cronParent)) || job, cid = job.owner && job.owner.conversation && job.owner.conversation.id;
    const by = { cid: cid || null, from: `job:${rec.id}`, name: this.labelOf(rec) }, ask = said ? this.d.urgentAsk : this.d.urgentMay, v = typeof ask === 'function' ? ask(by) : { ok: true };
    return v && v.ok === false ? { off: v.why } : { by };
  }
  /** append the FULL drained notification history to a per-conversation file
   *  so a truncated injection can point the agent at the untruncated record.
   *  Appended through its ONE store (_spillStore), its bound a trim of the newest 256 KB past 512 KB (主开发 r9488); GC'd by age in _gc. */
  spillNotifs(cid, items) {
    try {
      const file = path.join(this.d.dataDir, 'job-notifications-read', String(cid).replace(/[^\w-]/g, '_') + '.md');
      // ONE LINE per notification (verify r3): a multi-line text (an announce with newlines) is folded onto its
      // line, so a later clear — which rewrites the spill LINE BY LINE — takes all of it
      const oneLine = (t) => String(t == null ? '' : t).replace(/\s*\r?\n\s*/g, ' ⏎ ');
      const block = `\n## drained ${new Date().toISOString()}\n` + items.map((n) => `- ${new Date(n.ts).toISOString()} ${n.jobId} ${oneLine(n.jobName)}${n.sub ? M.SUB_MARK : ''}: ${oneLine(n.text)}`).join('\n') + '\n';
      // 主开发 r9287 (B-574d unit 1 (f)) / r9488 (E): QUEUED, never written here — this runs inside the hook's drain, on the turn of a
      // person's typed prompt: nothing here reads, stats or writes the file; the store writer appends it (its trim keeps the newest). An
      // append never writes over what is there: a history that could not be read is never taken for none (B-f276's law, kept)
      const s = this._spillStore(file);
      s.q.push(block);
      if (!s.hold) s.ask();
      return file;
    } catch (e) { this.d.log('[jobs] notif spill failed:', e.message); return null; }
  }
  /** honest notify preview for the CREATE response + UI: will the owner
   *  conversation hear back, over which lane, decided by which layer. */
  /** A cron CHILD runs its parent's schedule, so the parent's `--notify on|off` (or a later `vibespace-job notify <cron>`)
   *  is the child's switch unless the child has its own (B-644d verify r1: `run … --at … --notify-ok --notify off`
   *  answered "auto-notify: OFF" while every fire messaged the conversation — the child, built from the spawn-task,
   *  never carried the override and fell through to the group / global default). */
  _notifyOverrideOf(job) {
    if (job.notify === 'on' || job.notify === 'off' || !job.cronParent) return job;
    const p = this.jobs.get(job.cronParent);
    return p && (p.notify === 'on' || p.notify === 'off') ? { notify: p.notify } : job;
  }
  notifyPreview(job) {
    if (!job) return null;
    const cid = job.owner && job.owner.conversation && job.owner.conversation.id;
    if (!cid) return { enabled: false, mode: 'off', reason: 'no conversation lineage recorded for this job (user-created, or the session id was not known yet at creation)' };
    const eff = M.notifyEffective(this._notifyOverrideOf(job), this.d.groupNotifyFor ? this.d.groupNotifyFor(job) : null, this.d.notifyGlobal ? this.d.notifyGlobal() : true);
    if (!eff.on) return { enabled: false, mode: 'off', source: eff.source, reason: `auto-notify is OFF at the ${eff.source} level` };
    const reachable = this.d.peerReachable ? this.d.peerReachable(cid) : false;
    return {
      enabled: true, source: eff.source,
      mode: reachable ? 'live-message' : 'resume-inject',
      detail: reachable
        ? 'your conversation will receive a message on completion/failure/park/ask (delivery subject to its own inbound settings)'
        : 'your conversation has no live inbox right now — notifications will be stashed and injected when it next resumes',
    };
  }
  /** The notifications waiting for a conversation (the SAME objects — `drainNotifs(cid, new Set(these))` takes them). */
  /** the conversations a job notice waits for (piece 7: the ended row's count reads these few) */
  notifCids() { return [...this.pendingNotifs.keys()].filter((cid) => (this.pendingNotifs.get(cid) || []).length > 0); }
  /** how many notices wait for a conversation — a COUNT, never judged (no view re-judge, no write: the row's fact reads it on a GET) */
  notifCount(cid) { return cid ? (this.pendingNotifs.get(cid) || []).length : 0; }
  peekNotifs(cid) {
    if (!cid) return [];
    this._judgeHeldView(cid);
    // BOTH LAWS (the restack onto 875a42411, 主开发 08:55Z): a notice the held job records cannot judge waits (store (5) cure (2)) — and
    // while the Task Groups store is held an undecided line stays queued (the release's cure) — and (B-54b7) while job-notifications.json is
    // held a copy taken from the ladder waits for its own landing
    const q = (this.pendingNotifs.get(cid) || []).filter((n) => !this._waitsForRecords(n) && !this._waitsForLanding(n));
    const v = typeof this.d.viewerOf === 'function' ? this.d.viewerOf(cid) : undefined;
    for (const n of q.filter((x) => this._nobodySays(x) && !x.ho && !this.addressedNow(cid, x.jobId, v && v.live ? v : null, { sub: x.sub === true }))) q.splice(q.indexOf(n), 1);   // row B-aaf5: whose it is nobody can say just now, and whoever has this id may not see its job: not theirs to read
    return v && v.held ? q.filter((n) => n && (n.ho || this.printableNow(cid, n.jobId, v, { sub: n.sub === true }))) : q;   // THE STORE HELD UNREAD: an undecided line stays queued
  }
  /** a notice of which nobody can say whose it is by now (followNames, row B-aaf5): it is not dropped for whoever has that id, for its job may have gone on already; it waits, and is not shown there */
  _nobodySays(n) { return !!n && !!this._openNotices && this._openNotices.has(n); }
  /** r3 (law C at the DRAIN): a held line is judged at the turn that would print it — every drain (the prompt's, the session
   *  start's, the user's hand-over) reads through peekNotifs. With a LIVE record of the conversation (the drain runs for one),
   *  an item of a job it can no longer view (THE predicate) is dropped, never printed; a claimed item (a hand-over in flight) and
   *  a removed job's item keep their road. */
  _judgeHeldView(cid) {
    const q = this.pendingNotifs.get(cid);
    if (!q || !q.length) return;
    const v = typeof this.d.viewerOf === 'function' ? this.d.viewerOf(cid) : null;
    const viewer = v && v.live ? v : null;   // r4/r5: a live record judges view; with none the verdict is 'unknown' (kept) — but a SUBSCRIBER's line of a job of which nothing remains is 'gone' (dropped)
    const gone = q.filter((n) => n && !n.ho && !this._nobodySays(n) && !this.addressedNow(cid, n.jobId, viewer, { sub: n.sub === true }));
    if (!gone.length) return;
    const keep = q.filter((n) => !gone.includes(n));
    if (keep.length) this.pendingNotifs.set(cid, keep); else this.pendingNotifs.delete(cid);
    for (const n of gone) this._letParkGo(n);   // B-54b7: a taken copy dropped here is not owed — its park copy is not either
    this._saveNotifs(); this._dirty = true;
    this.d.log(`[jobs] ${cid}: ${gone.length} held notification(s) of job(s) it can no longer view — dropped at the drain, never printed (${[...new Set(gone.map((n) => n.jobId))].join(', ')})`);
    this._notifsChanged(cid, { drained: cid });   // the ONE entry point: the drop's frame + (r972) the stash fact it never sent
    this.wakeSettled(cid);   // B-6721 (the round's should): the drop may leave nothing owed — For you's «notices wait» goes with it
  }
  /** r5 — THE VIEW VERDICT: the ONE answer the push, the drain and the ladder's retry share to «may this conversation be told of
   *  this job NOW», judged by what the server knows of it now (the wiring's `viewerOf`):
   *   'owner' / 'subscriber'   OWED, with the copy it is owed: view PROVEN — a live record that may view, membership by key with
   *             no live record, the owner lineage — or no view source wired at all (a test's engine: the one road that does not
   *             ask; `fallback` = the caller as the subscription knows it decides the role there)
   *   'refused' a LIVE record that may not view the job
   *   'unknown' no live record and nothing proves view — the line is HELD; the drain judges it at the turn that would print it
   *   'groups-unread' (lane bl-windows) the Task Groups store cannot be read and no role proves view without a group — HELD and
   *             never printed until a verdict after the lift decides it (the wiring's viewerOf answers a view marked `held`)
   *   'gone'    a SUBSCRIBER's marked copy of a job of which nothing remains (no live record, no archive record — the archive
   *             record proves view as the pull reads it); an unmarked copy (the owner's, a lineage creator's) of such a job is owed
   *  `viewer` given (the drain's): that caller, or null for «no live record». The PUSH (`_notifyOwner`), the DRAIN
   *  (`addressedNow` → `_judgeHeldView`, the parked drain) and the LADDER's retry (`retryOwed`) all read THIS function — none
   *  decides by anything else (test-jobs-addressed §7 r6 pins it). r7: `job` is the RECORD the caller holds (the push passes its
   *  object and its cron `parent` — no lookup can miss a job that left the store while its event was on the way) or an id (the
   *  drain and the retry hold only the stash / park entry's id: the store, else the archive). A job of which nothing remains is
   *  'gone' for a subscriber's copy and never 'owner' for one (`sub`); only an unmarked copy (the owner's) of it is owed. */
  viewVerdict(cid, job, { viewer = undefined, sub = false, fallback = null, parent = undefined } = {}) {
    const rec = job && typeof job === 'object' ? job : this.jobs.get(job) || this._archivedNow(job);
    // store (5) cure (1), 主开发 02:33Z: while the job records or the archive are HELD a missing record is UNKNOWN — a subscriber's notice
    // waits (the drain dropped it as «gone» and saved: lost for good), as the gc keeps a cleared record while held
    // THE MOVE ONTO CHECKPOINT 61 meets lane bl-windows' own verdict ('groups-unread', d7eb727a0): a held VIEW (the Task Groups store
    // unreadable) is said as itself here too — a subscriber's undecided line under BOTH holds stays queued (printableNow keeps it), never
    // printed as a plain «unknown»
    const viewOf = () => (viewer !== undefined ? viewer : typeof this.d.viewerOf === 'function' ? this.d.viewerOf(cid) : undefined);   // asked only where it decides
    if (!rec) return sub ? (this._recordsHeld() ? (viewOf()?.held ? 'groups-unread' : 'unknown') : 'gone') : 'owner';
    const v = viewOf();
    if (v === undefined) return fallback && M.ownerLineage(rec, fallback) ? 'owner' : 'subscriber';
    if (!v) return 'unknown';
    const role = M.addressedTo(rec, v, parent !== undefined ? parent : this._cronParentOf(rec));
    if (role) return role;
    return v.live ? 'refused' : v.held ? 'groups-unread' : 'unknown';   // lane bl-windows: a held view (the Task Groups store unreadable) no role proves — its OWN verdict
  }
  /** THE STORE HELD UNREAD (lane bl-windows): may the drain PRINT this line now — owed, or undecided with no record of the
   *  conversation (as before); while the Task Groups store is held (`viewer.held`, the wiring's viewerOf) an undecided line is
   *  KEPT, never printed: only a group could prove it, and the groups are unknown until the lift judges it */
  printableNow(cid, jobId, viewer = undefined, { sub = false } = {}) {
    const r = this.viewVerdict(cid, jobId, { viewer, sub });
    return r !== 'refused' && r !== 'gone' && r !== 'groups-unread';
  }
  /** an owed verdict (either role) */
  static owed(verdict) { return verdict === 'owner' || verdict === 'subscriber'; }
  /** r3–r5: owed now or still undecided (not refused, not gone) — the drain's per-item judge and the hook routes' parked drain */
  addressedNow(cid, jobId, viewer = undefined, { sub = false } = {}) {
    const r = this.viewVerdict(cid, jobId, { viewer, sub });
    return r !== 'refused' && r !== 'gone';
  }
  /** r4/r5 (THE LADDER'S OWN RETRY ASKS — THE SAME QUESTION AS THE PUSH, THE SAME ANSWER): the delivery ladder asks this before
   *  ANY road delivers a parked jobs copy — the turn end, the backoff timer, the prompt drain's view, the stash hand-over
   *  (src/server/conversation-deliver.js registerRetryJudge, wired in jobs-wiring). A subscriber's copy (`meta.subscriber`):
   *  owed ('owner' / 'subscriber') ⇒ delivered; 'refused' / 'gone' ⇒ the ladder drops it (no post, no wake, no stash); 'unknown' ⇒ no post and no
   *  wake: the copy becomes a HELD line here, and the drain judges it at the turn that would print it — exactly the push's road
   *  for that viewer. The marked copy is judged as a subscriber's, an owner-role copy (a lineage creator's) as the owner's — the
   *  same rule as its held line. The owner lane's copy is owed as before. A copy one of whose tries went and got no verdict is taken
   *  into this list WITH its mark (DW.readMark, B-574d): it may have been read, whoever takes it. */
  retryOwed(cid, entry) {
    const meta = (entry && entry.meta) || {};
    // B-54b7 (iv): a park entry whose copy job-notifications.json ALREADY holds (read at the boot or the merge: a kill between that landing
    // and the park's own rewrite left both on disk) is never delivered or stashed a second time — the park's copy leaves
    if (entry && this._parkOnDisk && this._parkOnDisk.has(entry.id)) { (this._retryVerdicts || (this._retryVerdicts = new Map())).set(entry.id, 'held-copy'); return false; }
    // B-54b7 (主开发 r739 — two crashes and a hold): while job-notifications.json is HELD, a plain park entry this engine did not park itself
    // (the previous process left it) may have its twin in that very file — a kill between the twin's landing and the park's own rewrite. It
    // is never POSTED while held: the store TAKES it (a hidden copy carrying its park id; the ladder's copy kept until the lift's landing) and
    // the read again keeps ONE (the twin by its id, else this copy). The owner's own copy too: it waits until the file reads (said in the kb).
    // An owed or ended wake (`held` on the entry: its words are the stash's) and a may-have-landed copy (the fall road takes it) are not this
    if (this._notifsWait() && entry && entry.id && !entry.held && !entry.maybeDelivered && !(this._parkedHere && this._parkedHere.has(entry.id))) {
      const target = this.jobs.get(meta.jobId) || this._archivedNow(meta.jobId) || { id: meta.jobId, name: meta.jobName || meta.jobId };
      const kind = meta.subscriber ? 'not-running' : 'not-reachable';
      this._stashNotif(cid, target, { what: (meta.ev && meta.ev.what) || meta.jobName, at: (meta.ev && meta.ev.at) || entry.firstAt, ...(meta.ev && meta.ev.urgent ? { urgent: meta.ev.urgent } : {}) }, kind, { stampLast: false, held: { kind, ...DW.readMark(entry) }, mark: !!meta.sub, park: entry.id });
      (this._retryVerdicts || (this._retryVerdicts = new Map())).set(entry.id, 'held-file');
      return false;
    }
    if (!meta.subscriber) return true;
    const verdict = this.viewVerdict(cid, meta.jobId, { sub: !!meta.sub });
    if (JobManager.owed(verdict)) return true;   // r6: an owed copy leaves no memo (the ladder delivers or fells it — the memo is for a drop's journal line)
    const heldView = verdict === 'groups-unread';   // THE STORE HELD UNREAD (lane bl-windows): the verdict names it
    (this._retryVerdicts || (this._retryVerdicts = new Map())).set(entry && entry.id, verdict);
    if (verdict === 'unknown' || heldView) {
      const target = this.jobs.get(meta.jobId) || this._archivedNow(meta.jobId) || { id: meta.jobId, name: meta.jobName || meta.jobId };
      this._stashNotif(cid, target, { what: (meta.ev && meta.ev.what) || meta.jobName, at: (meta.ev && meta.ev.at) || (entry && entry.firstAt) }, heldView ? 'held: the Task Groups store cannot be read — judged when it reads' : 'held: no live record proves its view — judged at the turn that would print it', { stampLast: false, held: { kind: heldView ? 'groups-unread' : 'not-running', ...DW.readMark(entry) }, mark: !!meta.sub, park: entry && entry.id });
      // 主开发 04:33Z (2c): never left to the next tick — the stash is its file's next write, and the ladder's parked copy stays in ITS file
      // until that landing (_rideTaken), so a crash between the two finds one of them; while job-notifications.json is HELD the write is
      // refused: the stash waits in memory and joins the file at the read (the merge)
      this._saveNotifs();
    }
    return false;
  }
  /** THE FRAME THAT CARRIED THESE WENT AND WAS NEVER ANSWERED FOR (its write timed out, or a paired machine's answer was lost): the agent
   *  may have read them. The mark is the entry's own `held` — `maybeDelivered` (owed no wake: `wakeOwed`) with its cause, `unanswered` —
   *  and it is on disk with the claim's release, which follows it at once and writes this file: no save of its own here. The page's
   *  sentence about what waits reads the mark (jobs-layout heldText), so the change is framed. */
  noteUnanswered(cid, entries) {
    const mine = (Array.isArray(entries) ? entries : []).filter((n) => n && typeof n === 'object');
    for (const n of mine) n.held = { ...(n.held || { kind: 'not-running' }), maybeDelivered: true, unanswered: true };
    for (const hid of new Set(mine.map((n) => (n.held.kind === 'machine-away' && n.held.hostId) || null))) if (hid && this._machineAwayFiled().has(hid)) this._machineAway(hid);   // its machine's item still counts them, and says now that they go out no more by themselves
    if (mine.length) this._notifsChanged(cid);
  }
  /** A CLAIM on entries a hand-over is about to deliver (channel-jump verify, 2026-09-27; the ladder's stash has the
   *  same door — conversation-deliver `claimStash`): a full drain leaves a claimed entry in place; the returned
   *  release gives it back. verify r2: the claim is the entry's own `ho` stamp (the hand-over's id), in the notifs
   *  file — a restart used to forget an in-memory claim while the entries stayed on disk. HANDED since B-574d: whoever
   *  must not go before the stamp is on disk waits for that off the loop (whenClaimOnDisk, claimOwed). */
  claimNotifs(cid, entries, id = null) {
    const mine = (Array.isArray(entries) ? entries : []).filter((n) => n && typeof n === 'object');
    const tag = id ? String(id) : 'ho';
    for (const n of mine) n.ho = tag;
    if (mine.length) this._saveNotifs();
    let released = false;
    return () => { if (released) return; released = true; let k = 0; for (const n of mine) if (n.ho === tag) { delete n.ho; this._gaveBack(n); k++; } if (k) { this._saveNotifs(); this.followSoon(); } };   // (its conversation may have another id since)
  }
  /** THE BYTES ARE MADE AT THE WRITE, AND REFUSED WHILE HELD (must 1's class, 主开发 2026-11-19 22:38Z — the hosts.js law): a write
   *  queued before a hold came back never lands over the held file; the writer keeps it owed, and once the file reads again it
   *  writes the state READ. jobs.json's and job-notifications.json's every producer goes through these two. */
  _recordsBytes() { if (this._unread && this._unread.store) throw Object.assign(new Error('jobs.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' }); return storeBytes([...this.jobs.values()]); }
  _notifsBytes() { if (this._notifsUnread) throw Object.assign(new Error('job-notifications.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' }); return storeBytes(Object.fromEntries(this.pendingNotifs)); }
  /** the notifs file alone, NEXT (a claim, a drain — a delivery's bookkeeping never waits for the 2 s save tick), and HANDED
   *  (B-574d, 主开发 r17823): the loop waits for none of it. What needs the disk waits for the landing itself, off the loop: a
   *  hand-over's post (whenClaimOnDisk), a prompt's answer (claimOwed), a hand-over's reply (whenNotifsLanded), the step of a
   *  put-back (afterNotifsLanded). Nothing else does: a kill before the landing makes the next start do the same again, or the
   *  record of delivery (src/server/stash-handover.js) takes out what was told.
   *  → {ok, why}: is it on disk already? (its readers: a drain's `landed`, the lift of a held file; both have their wait) */
  _saveNotifs() {
    if (this.readOnly && !this._notifsWait()) return { ok: true, why: null };
    if (this._notifsUnread && this._notifsUnread.early) return { ok: false, why: 'job-notifications.json is not read yet' };   // B-574d: the first read saves what waits
    if (this._notifsUnread) { if (!this._notifsSaveSaid) { this._notifsSaveSaid = true; this.d.log('[jobs] a job-notifications.json write was refused: the file could not be read, and nothing is written over it until it reads'); } return { ok: false, why: 'job-notifications.json is held unread' }; }   // the B-f276 remainder
    if (!this._notifsUrgent()) return { ok: false, why: 'the store writer did not take it' };
    return this._writer().pending(this.notifsFile) ? { ok: false, why: 'on its way to the disk' } : { ok: true, why: null };
  }
  /** B-574d (主开发 r17823): a claim of this file's notices on disk, waited for OFF the loop, at most `timeoutMs` → {landed, why}. While the file is HELD unread nothing is owed: what a claim can
   *  hold then is in memory alone (or put back from the record of delivery, which a start reads again), as the park's law has it */
  async whenClaimOnDisk({ timeoutMs = 3000 } = {}) {
    if (this.readOnly || this._notifsWait()) return { landed: true, why: null };
    const L = await this._landsIn(this.notifsFile, timeoutMs).catch((e) => ({ ok: false, failed: { code: e && e.code } }));   // a refused write is answered as it is refused, never at the bound
    return { landed: L.ok, why: L.failed ? L.failed.code || 'an error' : null };
  }
  /** B-574d (主开发 r17823): WHAT A PROMPT IS ABOUT TO TELL AND IS OWED A WAKE HAS ITS STAMP ON DISK FIRST. A start takes a stamped notice for one that may have been read and wakes nobody for it;
   *  without the stamp a kill right behind the answer tells it a second time, by a billed turn. → null: none waits here, the answer goes at once | a promise that never rejects, over at the landing
   *  or after `timeoutMs` (a person's prompt is held no longer for this) → {landed, tell}. `tell(fn)`: `fn` composes the answer in this same turn of the loop, with the words as they are by then,
   *  and claims what it tells; what it left out waits again, as itself. One that comes during the wait is claimed and waited for within the same bound; one that comes in its last instant is told unlanded.
   *  An engine that ends meanwhile gives the stamps back (shutdown): that answer is not given any more */
  claimOwed(cid, tag, { timeoutMs = 1000 } = {}) {
    if (this.readOnly || this._notifsWait()) return null;
    const mine = [], end = monoNow() + timeoutMs, held = this._owedClaims || (this._owedClaims = new Set());
    const take = () => { const more = this.landsFirst(cid); for (const n of more) n.ho = tag; if (more.length) { mine.push(...more); this._saveNotifs(); } return more.length > 0; };
    if (!take()) return null;
    const giveBack = () => { const back = mine.filter((n) => n.ho === tag); for (const n of back) delete n.ho; if (back.length) this._saveNotifs(); };
    held.add(giveBack);
    const tell = (fn) => {
      held.delete(giveBack);
      for (const n of mine) if (n.ho === tag) delete n.ho;
      try { return fn(); } finally { const left = mine.filter((n) => !n.ho); for (const n of left) this._gaveBack(n); this._saveNotifs(); if (left.length) this.followSoon(); }   // (its conversation may have another id since)
    };
    const lands = async () => { try { for (;;) { const { landed } = await this.whenClaimOnDisk({ timeoutMs: Math.max(0, end - monoNow()) }); if (!landed || monoNow() >= end || !take()) return { landed, tell }; } } catch (e) { this.d.log(`[jobs] ${cid}: the wait for a claim broke off (${(e && (e.code || e.name)) || 'an error'}) — the prompt goes on`); return { landed: false, tell }; } };
    return lands();
  }
  /** `step` once the notifications as they are NOW are on disk (lane lg-store-writes, the moved2 cure 2: a stash hand-over drops
   *  its kept copy of the originals only on their put-back's landing — _ride) */
  afterNotifsLanded(step) { if (this._notifsWait()) return this._afterNotifsLift('the notifications put back', step); return this._ride(this.notifsFile, 'the notifications put back', step); }
  /** the notifications as they are NOW on disk, waited for (bounded) → Promise<{landed}> (the census cure, finding 11: the hand-over) */
  whenNotifsLanded({ timeoutMs = 20000, what = 'a hand-over\'s drain' } = {}) { if (this._notifsWait()) return this._afterNotifsLift(what, () => true, { timeoutMs }); return this._ride(this.notifsFile, what, () => true, { timeoutMs }); }
  /** THE MOVED LINE'S MUST 2 (主开发 2026-11-19 22:38Z): while job-notifications.json is HELD its save writes nothing — the writer owes
   *  nothing for the file, and a ride would answer «landed» at once (a hand-over then dropped its kept copy of notices put back in
   *  memory only; a restart before the lift lost them for good). While held the step WAITS FOR THE LIFT: kept here, ridden on the
   *  lift's own save (_notifsRetry); a hold that never lifts keeps the copy; a bound (whenNotifsLanded) answers not landed.
   *  → a promise of the writer's answer ({landed, value}) */
  _afterNotifsLift(what, step, { timeoutMs = null } = {}) {
    return new Promise((resolve) => {
      const w = { what, step, resolve, done: false, t: null };
      (this._notifsLiftWaits || (this._notifsLiftWaits = [])).push(w);
      if (timeoutMs != null) { w.t = setTimeout(() => { if (w.done) return; w.done = true; resolve({ landed: false, why: 'job-notifications.json is held unread — it lands once the file reads again' }); }, timeoutMs); w.t.unref?.(); }
    });
  }
  // ── A CONVERSATION'S ID CHANGED (主开发 r16197, behind row B-34bd) ─────
  /** A conversation resumed as a copy goes on under another id (src/copied-from.js idAdopted). What this engine keeps by a conversation's id follows it: a job's owner (and
   *  the open episode of its failures), who subscribed to it, the same in the archive, and the notices that wait. `fn([{ id, at }])` → [{ id: what that one is called now, at: since
   *  when }], in that order, or null: not known now, and null at the place of one that cannot be said (src/server/groups-hold.js namesOver `jobOwners`: the Task Groups keep the changes; while
   *  they cannot be asked, the list of the changed ids is: row B-aaf5). Every ask is about everything that is here, so
   *  asking twice changes nothing, and what could not follow yet (a file held, a notice being handed over) follows at the next one. No queue of changes: a restart loses none */
  setNames(fn) { this._namesNow = typeof fn === 'function' ? fn : null; }
  /** an ask that got no answer, or could not reach all there is, waits for the next one: the wiring asks at each change of the Task Groups' list while this is so */
  namesOwed() { return !!this._namesNow && this._namesOwed !== false; }
  /** what the conversation that was called `id` at the time `at` is called now; null: not known now (the vault's door: whom a Deny of a few minutes ago was about) */
  nameNow(id, at = 0) { try { const now = this._namesNow && this._namesNow([{ id, at }]); return (Array.isArray(now) && now[0] && now[0].id) || null; } catch { return null; } }
  followSoon() {
    if (!this._namesNow || this._namesT) return;
    this._namesT = setImmediate(() => { this._namesT = null; if (!this._unreadStopped) this.followNames({ say: true }); }); this._namesT.unref?.();
  }
  /** …in this very turn: the archive has just been read, and whoever waited for that is answered right behind it (row B-aaf5: a turn later that answer went by the ids of before) */
  _followRead() { if (this._unreadStopped) return; try { this.followNames({ say: true }); } catch (e) { this.d.log(`[jobs] the archive was read, and what its conversations are called now could not be asked (${(e && e.code) || 'an error'})`); this.followSoon(); } }
  /** → { jobs, notices, unsaid? }: how many followed; `unsaid`: an id whose name of now cannot be said → how many jobs name it (they stay: owed); null: nothing could be asked now (owed) */
  followNames({ say = false, judge = say } = {}) {
    this._namesOwed = true;
    if (!this._namesNow || this.readOnly || !this.ready) return null;
    const ask = (list) => { let now = null; try { now = this._namesNow(list); } catch { now = null; } return Array.isArray(now) && now.length === list.length ? now : null; };
    const kept = this._unread.archive || this.archiveUnknown() ? null : this._archiveNext(), live = this._unread.store ? [] : [...this.jobs.values()], all = [...live, ...(kept || [])], names = all.map(jobNames), told = ask(names.flat());
    if (!told) return null;
    let at = 0, whole = !this._unread.store && !!kept; const news = all.map((job, i) => jobRenamed(job, told.slice(at, at += names[i].length))), unsaid = new Map(), out = { jobs: news.filter(Boolean).length, notices: 0 };
    if (!told.every(Boolean)) { let k = 0; for (const l of names) for (const id of new Set(l.filter(() => !told[k++]).map((x) => x.id))) unsaid.set(id, (unsaid.get(id) || 0) + 1); out.unsaid = unsaid; }
    const full = all.filter((job, i) => news[i] && news[i].owner && ownerIds(job.owner).some((id) => !ownerIds(news[i].owner).includes(id))).length;
    if (full) this.d.log(`[jobs] ${full} job record(s) keep only the first and the latest of the ids their conversation had: an approval or a value that stands under one between them is no longer found by its job, which asks again`);
    live.forEach((job, i) => { if (news[i]) Object.assign(job, news[i]); });
    if (news.slice(0, live.length).some(Boolean)) { this._dirty = true; this._save({ storeOnly: true }); }
    let next = kept; if (news.slice(live.length).some(Boolean)) { next = kept.map((r, i) => (news[live.length + i] ? { ...r, ...news[live.length + i] } : r)); if (!this._writeArchive(next).ok) whole = false; }
    if (next !== kept && this.archive) this.archive = this._archiveAs(this.archive);
    // the notices, once both lists of records are read: whose one is, its job says
    if (this._notifsUnread || !whole) whole = false;
    else {
      const past = new Map(next.map((r) => [r.id, r])), jobOf = (id) => this.jobs.get(id) || past.get(id) || null, waits = [];
      for (const [cid, q] of this.pendingNotifs) for (const n of q || []) if (n && !n.ho) { const job = jobOf(n.jobId); waits.push({ cid, n, ...noticeNames(cid, n, job, job && job.cronParent ? jobOf(job.cronParent) : null) }); }   // (one being handed over stays: its claim's end asks again)
      const calls = ask(waits.flatMap((w) => w.asks)), told = new Map(), open = new WeakSet(); let k = 0;
      if (!calls) whole = false;
      else for (const w of waits) { const to = w.whose(calls.slice(k, k += w.asks.length)); if (!to) { whole = false; open.add(w.n); continue; } if (to.id !== w.cid) { this._noticeMoves(w.n, w.cid, to.id, to.at); told.set(w.cid, (told.get(w.cid) || new Set()).add(to.id)); out.notices++; } }
      this._openNotices = open;
      if (told.size) { this._dirty = true; for (const [cid, went] of told) this.wakeSettled(cid, () => { for (const id of went) this._waitsOn(id); }); }   // For you's «notices wait» about the old id, where none waits there now
    }
    this._namesOwed = !whole || unsaid.size > 0;
    if (out.jobs || out.notices) {
      try { this.d.broadcast('jobs-updated', { followed: out.jobs }); } catch { }
      if (say) this.d.log(`[jobs] conversations that go on under another id: ${out.jobs} job record(s) and ${out.notices} waiting notice(s) follow them`);
      if (judge && out.jobs) this.vaultChanged('vault-approved');   // the grants moved without them: a job that waits for an approval may have it under the new id (the hook's own order needs none: the grants move after; its later move, at the Task Groups' lift, does)
    }
    return out;
  }
  /** one notice from the queue of `from` to that of `to`, by its time; no cap here: it is not a new one. Where the same event waits there (its owner's copy and a subscriber's
   *  that are one conversation's now: the same job, and the event's own time, `at`: each is stashed when its own delivery has failed; or two subscribers', which have the same
   *  words too: two events of one millisecond are two; or a copy put back at a start whose first put-back had moved: the same `ts`), one stays: the one that is there, but the
   *  owner's own over a subscriber's that nobody is handing over (it would read its own job's end as another conversation's), and what the one that goes was owed a wake for
   *  is owed it still. A notice that waited over a day is owed no wake by this (`noWake`): the first ask after an update finds those of weeks, and each would start a turn
   *  nobody typed; it rides the next prompt, or the frame of a newer one. One that a hand-over has just given back had its turn allowed before it moved: that one stands, for
   *  the copy that stays where it is the one that goes. Its store is marked here, for every caller */
  _noticeMoves(n, from, to, at = 0) {
    const left = (this.pendingNotifs.get(from) || []).filter((x) => x !== n), there = this.pendingNotifs.get(to) || [], twin = there.find((x) => x && x.jobId === n.jobId && (x.ts === n.ts || (!!n.at && x.at === n.at && (!x.sub === !!n.sub || (!!n.sub && x.text === n.text))))) || null, over = !!twin && !!twin.sub && !twin.ho && !n.sub;
    const old = now() - (Number(n.ts) || 0) > FOLLOW_WAKE_MS, goes = over ? twin : twin && n, stays = goes === n ? twin : n, owed = !!goes && (over || !old || !!this._cameBack?.has(n)) && this.wakeOwed(over ? to : from).includes(goes);
    if (goes) this._letParkGo(goes);
    if (stays === n) { if (Number(at) > 0) n.namedAt = Number(at); (this._wentOn || (this._wentOn = new WeakMap())).set(n, to); if (old && !this._cameBack?.has(n)) n.noWake = true; }
    if (owed && !(stays.held && stays.held.maybeDelivered)) { delete stays.noWake; stays.held = goes.held; }
    const q = twin && !over ? there : [...there.filter((x) => x !== twin), n].sort((a, b) => (Number(a && a.ts) || 0) - (Number(b && b.ts) || 0));
    if (left.length) this.pendingNotifs.set(from, left); else this.pendingNotifs.delete(from);
    this.pendingNotifs.set(to, q);
    const taken = this._unlanded.get(n); if (taken) taken.cid = to;
    if (this._stoppedThisRun && this._stoppedThisRun.has(from)) this._stoppedThisRun.add(to);
    this._notifsUrgent(); this._notifsChanged(from); this._notifsChanged(to);
  }
  /** a hand-over had this one, and nobody took it (_noticeMoves asks) */
  _gaveBack(n) { (this._cameBack || (this._cameBack = new WeakSet())).add(n); }
  /** Put drained notifications BACK as themselves (a hand-over's frame came back undelivered — verify r2). An entry already
   *  here — the same object, or the same job at the same instant (a boot putting back a kept copy whose first put-back landed:
   *  the moved2 cure 2) — is never added twice. */
  restoreNotifs(cid, items) {
    const mine = (Array.isArray(items) ? items : []).filter((n) => n && typeof n === 'object');
    if (!cid || !mine.length) return 0;
    const q = this.pendingNotifs.get(cid) || [];
    const had = new Set(q.map((n) => n && `${n.jobId}\u0000${n.ts}`));
    const putBack = this._putBack || (this._putBack = new WeakSet());   // (a copy PUT BACK — the only kind a held file can hold: the boot mark, exact — no clock)
    for (const n of mine) { delete n.ho; if (n.urgent && n.rt && this._urgentEnd) this._urgentEnd.delete(String(n.rt)); this._wentOn?.delete(n); this._gaveBack(n); putBack.add(n); if (!q.includes(n) && !had.has(`${n.jobId}\u0000${n.ts}`)) q.push(n); }
    q.sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0));
    // no cap on a restore (verify r4): the restored are the oldest — trimming here would evict exactly what came back
    this.pendingNotifs.set(cid, q);
    this._saveNotifs();
    this._notifsChanged(cid);   // r972: a hand-over that came back undelivered — the page's count follows (it sent no frame before)
    this.followSoon();   // …and its conversation may have another id since
    return mine.length;
  }
  /** drain + clear a conversation's stash (called by the injection routes at render time). `only` (a Set of entries
   *  `peekNotifs` returned) takes exactly those — the stash hand-over's delivered set — and keeps the rest. A full
   *  drain keeps every CLAIMED entry (`claimNotifs`: a hand-over in flight owns it). Every drain is the file's NEXT write
   *  (verify r2: a killed process re-delivered what its 2 s save tick had not yet written off); until it lands the claim
   *  stands on disk, and the record of a hand-over names what it told (takeTold). */
  drainNotifs(cid, only = null) {
    if (!cid) return [];
    // entries named one by one (a hand-over's confirm) that went on to their conversation's new id meanwhile are taken there: it has them, they are not told again
    const went = only instanceof Set && this._wentOn ? [...only].filter((n) => this._wentOn.has(n) && this._wentOn.get(n) !== cid) : [];
    if (went.length) {
      const parts = [[cid, [...only].filter((n) => !went.includes(n))], ...[...new Set(went.map((n) => this._wentOn.get(n)))].map((to) => [to, went.filter((n) => this._wentOn.get(n) === to)])].map(([id, list]) => this.drainNotifs(id, new Set(list))).filter((p) => p.length);
      return Object.defineProperty(parts.flat(), 'landed', { value: parts.every((p) => p.landed), enumerable: false });
    }
    let q = this.pendingNotifs.get(cid);
    if (!q || !q.length) return [];
    const byId = only instanceof Set;
    if (byId || q.some((n) => n && (n.ho || this._waitsForRecords(n) || this._waitsForLanding(n)))) {   // store (5) cure (2): a notice that waits for the records stays
      const mine = byId ? (n) => only.has(n) && !this._waitsForRecords(n) && !this._waitsForLanding(n) : (n) => !(n && n.ho) && !this._waitsForRecords(n) && !this._waitsForLanding(n);   // B-54b7: a taken copy waits for its landing
      const keep = q.filter((n) => !mine(n));
      q = q.filter(mine);
      if (!q.length) return [];
      if (keep.length) this.pendingNotifs.set(cid, keep); else this.pendingNotifs.delete(cid);
      for (const n of q) if (n && n.ho) delete n.ho;
    } else this.pendingNotifs.delete(cid);
    // NOTHING IS PUT BACK (the moved2 cure 2, its must 4): two of the drain's callers drain AFTER the text has gone out — the removal
    // stays, a write that does not land is the writer's to retry. The census cure (finding 11): the drained list CARRIES whether the
    // drain is on disk already (`landed`, not enumerable — never in a record) — a hand-over holds its reply behind it, off the loop
    const drained = this._saveNotifs();
    // must 2's reader, said as it is (主开发's cure read wis993v2b, its should 2): while the file is HELD the drain writes nothing, and
    // the hand-over records its delivery at once (a wait for the lift would stall its reply). What waits in memory is MOSTLY not in
    // the held file — but a hand-over copy put back at the boot may ALREADY be in it (the last process died after that landing and
    // before the stash dropped its copy): drained now, it would come back at the lift's merge and be handed over twice. So a drain
    // while held REMEMBERS what it took — by the notice's own identity: ITS CONVERSATION, its job and its instant (one job event is
    // stashed for its owner and for each subscriber in one pass, with one instant: without the conversation, a drain of the owner's
    // copy took a subscriber's copy out of the file's merge too — a silent loss) — and the lift's merge leaves those out
    Object.defineProperty(q, 'landed', { value: !!(drained && drained.ok) || !!this._notifsUnread, enumerable: false });
    if (this._notifsUnread) { const took = this._drainedWhileHeld || (this._drainedWhileHeld = new Set()), putBack = this._putBack; for (const n of q) if (n && putBack && putBack.has(n)) took.add(`${cid}\u0000${n.jobId}\u0000${n.ts}`); }   // BOUNDED BY CONSTRUCTION (the reads' shoulds): only a copy PUT BACK (restoreNotifs) can be in the held file — a notice stashed in this process meanwhile is never remembered; the mark is the put-back itself, never a clock (a clock stepped back cannot move it)   // the conversation IN the identity (主开发's read wf_3c7fc92a-819, its must): one job event is stashed for its owner and each subscriber with ONE instant
    this._dirty = true;
    // A stash DRAINED into a resume has been read (triage §13 rule 1a): the
    // conversation sees it on its next turn. A stash entry older than the
    // job's CURRENT terminal instant describes an earlier run and acks nothing.
    for (const n of q) {
      const job = n && this.jobs.get(n.jobId);
      if (n && n.urgent && n.rt) this._urgentEnds('told', n.rt);
      if (job && Number(n.ts) >= M.terminalAt(job)) this.markAck(job, 'notified', now(), { quiet: true });
    }
    this._notifsChanged(cid, { drained: cid });   // the ONE entry point: the drain's own frame + the stash fact
    this._awaySettled(cid, q);   // B-2566: the owner received them — an away failure's item is over
    this.wakeSettled(cid);   // B-6721: what was owed a wake left the stash (a hand-over, the person's prompt) — For you's line about it goes
    this._machineAwaySettle();   // B-2566's remainder: nothing waits for a machine any more — its item goes by itself
    return q;
  }
  /** B-574d: the notices a record of delivery names, by job and instant (`keys`) — out of the queue whatever holds their view now (the archive
   *  not read, a Task Group's): they were handed over already. Never one a hand-over holds now, never a copy taken from the park (it waits
   *  for its landing) → what left */
  takeTold(cid, keys) {
    const told = (this.pendingNotifs.get(cid) || []).filter((n) => n && !n.ho && !this._waitsForLanding(n) && keys.has(`${n.jobId}\u0000${n.ts}`));
    for (const n of told) this._unjudged.delete(n);
    return told.length ? this.drainNotifs(cid, new Set(told)) : [];
  }
  /** B-6721 (fb-708fa798a0: a one-shot fired while its conversation was not running — stashed at 08:30, the conversation was
   *  resumed at 09:18 and heard nothing until a prompt hours later): THE NOTICES OWED A WAKE — stashed because the
   *  conversation was NOT RUNNING, or held by the 30 s floor (B-2fa2, merged: a floored distinct event fires at its bound) —
   *  never one the spend ceiling, the owner's switch or a next-turn hold keeps, never an alive agent's refusal (the retry
   *  park's bound is spent: `not-reachable`), never a copy that may have landed, never one that waited over a day under an id its conversation has no more (`noWake`). The stash view (src/server/stash-handover.js)
   *  hands them over once the conversation is running and idle; while it is away For you says they wait. */
  wakeOwed(cid, { claimed = false } = {}) {   // `claimed`: the same notices, those an answer or a hand-over holds now
    if (!cid || !this.pendingNotifs.get(cid)) return [];
    // the queue read as it is (never peekNotifs: its held-view judge can stash, and this is asked from the stash hooks)
    return (this.pendingNotifs.get(cid) || []).filter((n) => n && !!n.ho === claimed && n.held && WAKE_OWED_KINDS.includes(n.held.kind) && !n.held.maybeDelivered && !n.noWake && !this._waitsForRecords(n) && !this._waitsForLanding(n));
  }
  /** B-574d (主开发 r17823): WHAT IS NEITHER TOLD NOR POSTED BEFORE ITS CLAIM IS ON DISK, for a kill right behind that makes the next start post it again BY ITSELF, billed: one owed a wake, and a copy taken
   *  from the park whose original still lies there (its landing lets that one go: _rideTaken). `claimed`: of those an answer or a hand-over holds now */
  landsFirst(cid, { claimed = false } = {}) {
    const owed = new Set(this.wakeOwed(cid, { claimed })), U = this._unlanded;
    return (this.pendingNotifs.get(cid) || []).filter((n) => n && (owed.has(n) || (!!U && U.has(n) && !!n.ho === claimed && !this._waitsForRecords(n) && !this._waitsForLanding(n))));
  }
  /** B-6721: For you was told for this conversation (now, or at For you's read — the wiring's deferred filing): its close asks the store */
  noteWakeSaid(cid) { if (cid) (this._wakeSaid || (this._wakeSaid = new Set())).add(cid); }
  /** B-6721: the conversation is away and a notice that could not reach it waits — said in For you ONCE A WAITING EPISODE (the
   *  wiring files one item per conversation and never reopens one filed since the oldest waiting notice came — a person's
   *  dismissal stands); a floored one is no such case (it goes in seconds). → the item id | null */
  sayWakeWaiting(cid, { unsaved = false } = {}) {   // `unsaved` (B-574d, 主开发 r17823): it RUNS, and for an hour the disk has not taken what must stand there before a post: said by that sentence, whatever was stashed when
    // A FOR-YOU ITEM MARKS AN EVENT, NOT A STATE FOUND AT BOOT (主开发's ruling, round wdtmcza5y — measured on the owner's hub: 3
    // conversations held a not-running notice, two of them a month old): only a conversation a notice was stashed for WHILE THIS
    // HUB RAN (stopped then) is said — the item then counts every notice waiting there; what a boot finds waits where it waits
    // today (the Background Work panel) and is still handed over when the conversation runs again
    if (!unsaved && (!this._stoppedThisRun || !this._stoppedThisRun.has(cid))) return null;
    const owed = this.wakeOwed(cid).filter((n) => unsaved || (n.held.kind !== 'rate-floor' && n.held.kind !== 'machine-away' && !(this._namedAway && this._namedAway.has(n))));   // B-2566 MUST 2: a failure said by name is ONE item; r1277 (2): its machine's item counts machine-away
    if (!owed.length || typeof this.d.noticeWakeWaiting !== 'function') return null;
    try {
      if (unsaved) this._diskSaid().set(cid, true);
      const id = this.d.noticeWakeWaiting({ cid, since: Math.min(...owed.map((n) => Number(n.ts) || now())), ...(unsaved ? { unsaved: true } : {}) }) || null;
      if (id) this.noteWakeSaid(cid);
      return id;
    } catch (e) { this.d.log(`[jobs] ${cid}: the «notices wait» For-you item was not filed — ${e && e.message}`); return null; }
  }
  /** B-574d (主开发 r17856): THE DISK TOOK A HAND-OVER'S CLAIMS: what For you says of a disk that refuses is over, whatever becomes of that post. The other item stays, for what waits still waits (wakeSettled).
   *  The store is asked where this run said it, else once a run for a conversation (an item that an earlier run filed) */
  _diskSaid() { return this._diskWord || (this._diskWord = new Map()); }   // cid → true: For you was told that the disk refuses; false: it took since
  diskTook(cid) {
    if (!cid || this._diskSaid().get(cid) === false || typeof this.d.resolveWakeUnsaved !== 'function') return;
    this._diskSaid().set(cid, false);
    try { this.d.resolveWakeUnsaved(cid); } catch (e) { this.d.log(`[jobs] ${cid}: the «could not save» For-you item was not closed — ${e && e.message}`); }
  }
  /** is a disk that refuses still the last word of this conversation's claims? (an item that waited for For you to be read asks it before it is filed, or closed) */
  diskRefuses(cid) { return this._diskSaid().get(cid) === true; }
  /** …the item of the old id was closed as its notices moved here (followNames), so what it said goes on about this one, whichever run of the hub filed it: one that is owed a wake is said by the
   *  road above at the next look; one that was sent once and never answered for is owed none, so nothing else says that it still waits */
  _waitsOn(cid) {
    (this._stoppedThisRun || (this._stoppedThisRun = new Set())).add(cid); this._notifsChanged(cid);
    const sent = (this.pendingNotifs.get(cid) || []).filter((n) => n && n.held && n.held.unanswered === true);
    if (!sent.length || typeof this.d.noticeWakeWaiting !== 'function') return;
    try { if (this.d.noticeWakeWaiting({ cid, since: Math.min(...sent.map((n) => Number(n.ts) || now())) })) this.noteWakeSaid(cid); } catch (e) { this.d.log(`[jobs] ${cid}: the «notices wait» For-you item was not filed again under the conversation's new id (${(e && e.code) || 'an error'})`); }
  }
  /** B-6721: nothing owed a wake is left — For you's «notices wait» for this conversation is over (done, by the agent). Asked of
   *  the store only for a conversation this run said it for, or once per conversation per run (an item an earlier run filed). `closed`: called once an item was closed (at For you's read, where it is held unread) */
  wakeSettled(cid, closed = null) {
    if (!cid || this.wakeOwed(cid).length) return;
    // A CLAIM IS NOT A SETTLE (the move check's should 7): an owed notice a resume (or a hand-over) has CLAIMED is still waiting —
    // its claim may come back; For you's «notices wait» stays until nothing is owed AND nothing owed is claimed
    if ((this.pendingNotifs.get(cid) || []).some((n) => n && n.ho && n.held && WAKE_OWED_KINDS.includes(n.held.kind) && !n.held.maybeDelivered)) return;
    if ((this.pendingNotifs.get(cid) || []).some((n) => n && n.held && n.held.unanswered === true)) return;   // owed no wake, yet it still WAITS (its frame was never answered for): the item goes when it leaves
    if (this._stoppedThisRun && !(this.pendingNotifs.get(cid) || []).length) this._stoppedThisRun.delete(cid);   // the queue EMPTY (a claimed entry may come back): the event is over (the set stays bounded)
    if (typeof this.d.resolveWakeWaiting !== 'function') return;
    const said = this._wakeSaid || (this._wakeSaid = new Set()), looked = this._wakeLooked || (this._wakeLooked = new Set());
    if (!said.has(cid) && looked.has(cid)) return;
    said.delete(cid); looked.add(cid);
    try { this.d.resolveWakeWaiting(cid, closed); } catch (e) { this.d.log(`[jobs] ${cid}: the «notices wait» For-you item was not closed — ${e && e.message}`); }
  }
  /** B-6721 (the read's must: the view is built at module load, the notices are read here, after listen — its own boot walk
   *  saw an empty store): each conversation OWED A WAKE is announced through the stash hook once the notices are read */
  announceOwedWakes() { let n = 0; for (const cid of [...this.pendingNotifs.keys()]) if (this.wakeOwed(cid).length) { n++; try { this.d.onStash?.(cid); } catch { } } return n; }
  /** B-6721 (its read: the engine's floor counts a delivery that LANDED — the park's R5): a hand-over that carried this engine's
   *  notices to the conversation stamps the 30 s floor and the duplicate window, as a post of its own would */
  noteHandedOver(cid, text) { if (cid && text) this._stampNotifyFloor(cid, String(text)); }
  /** ACKNOWLEDGE a terminal one-shot (triage §13): `by` ∈ notified |
   *  agent-read | user-opened. The FIRST acknowledgement wins (the instant the
   *  archive clock starts from); a record that is not a terminal one-shot is
   *  refused. Persists through the ordinary dirty/flush cycle and broadcasts
   *  like every other job change. Returns true when the record changed. */
  markAck(job, by, at = now(), { quiet = false } = {}) {
    if (!job || !M.isTerminalOneShot(job)) return false;
    if (!['notified', 'agent-read', 'user-opened'].includes(by)) return false;
    if (M.ackState(job, at).acked) return false;
    job.ack = { by, at };
    this._dirty = true;
    if (!quiet) { try { this.d.broadcast('jobs-updated', { id: job.id }); } catch { } }
    return true;
  }
  _touch(job, ev) {
    this._dirty = true;
    if (ev) this._event(job, ev.what, ev.verb, ev.alarm);
    try { this.d.broadcast('jobs-updated', { id: job.id }); } catch { }
    const ws = this.waiters.get(job.id);
    if (ws && (M.isTerminal(job) || job.state === 'awaiting-user' || job.kind === 'service')) {
      this.waiters.delete(job.id);
      for (const w of ws) { clearTimeout(w.timer); try { w.resolve(); } catch { } }
    }
  }
  _event(job, what, verb, alarm = false) {
    // The ring is read ADDRESSED (lane jobs-addressed-push, 2026-11-10 — the owner replaced his 2.348.0 call «viewers may see
    // announces passively»): updatesFor gives a conversation the lines of its OWN jobs and of jobs it subscribed to; another
    // conversation's job reaches it only as a count of `alarm` entries — stamped HERE by the producers that end a job in failure
    // (a failed end, a park, a refused run, a missed time, a boot out-of-memory end), never inferred from the job's state at event
    // time (a «memory bound set» on a parked job is no new failure; «cron fired: notify» rides a running cron).
    this.events.push({ ts: now(), jobId: job.id, name: this.labelOf(job), what, verb, ...(alarm ? { alarm: true } : {}) });   // r4: the NAME belted
    if (this.events.length > 400) this.events.splice(0, this.events.length - 400);
  }

  // ── identity / process helpers ──────────────────────────────────────────
  _ctlDir(job, runTs) { return path.join(this.logsDir, job.id, String(runTs)); }
  _readStamp(job) {
    const run = job.runs && job.runs[job.runs.length - 1];
    if (!run) return null;
    const a = this._ctlAnswer(job, run, 'pid.json');   // B-f276, the stamp unit: THROUGH THE STORE READ (the late read's pre-read too) — null for a read that failed or torn bytes, here (the askers that ACT on nothing); the roads that ACT ask _stampAnswer
    return a.state === 'data' ? a.value : null;
  }
  /** B-f276, THE STAMP UNIT (lane bl-proposals, 主开发 r5015): a run's PROCESS RECORD (pid.json) as the roads that ACT on it read it →
   *  { state: 'data', stamp } | { state: 'missing', stamp: null } | { state: 'unknown', code, held? } — a read that FAILED, or torn bytes, is
   *  UNKNOWN: «may still run», never «dead» (the release read it as «no stamp»: a boot judged a living run dead with no record, a cron fired
   *  beside its own child, a removal dropped a running job's record, the collapse and the archive took records of runs that may run). The
   *  BOOT (road 'boot') HOLDS it (src/store-read-hold.js, a hold a run: read again off the loop; its lift runs the boot's own adoption of the
   *  job once — _stampLift); a hold met first answers unknown with no read. No number from torn bytes is ever used (they have no value) */
  _stampAnswer(job, road = null) {
    const run = job && job.runs && job.runs[job.runs.length - 1];
    if (!run) return { state: 'missing', stamp: null };
    const f = path.join(this._ctlDir(job, run.startedAt), 'pid.json'), holds = this._stampHolds || (this._stampHolds = new Map());
    const h = holds.get(f);
    if (h) return { state: 'unknown', code: h.code, held: true };   // no read while held: the hold reads, off the loop
    const a = this._ctlAnswer(job, run, 'pid.json', { sync: road === 'boot', ask: road !== 'awaited' });   // row B-1ec1 slice A: the boot's door's read (the adoption's alone, at the boot before its first turn; slice C: its late lifts read the kept record, road 'late', and await the rest — _lateDoor); every other road the kept record ('awaited': a road that awaited its records — the archive's, the collapse's — reads those answers and asks nothing again)
    if (a.state === 'data') return { state: 'data', stamp: a.value };
    if (a.state === 'missing') return { state: 'missing', stamp: null };
    const code = a.state === 'corrupt' ? 'torn bytes' : String(a.code || 'unreadable');
    if (road !== 'boot' || this.readOnly) return { state: 'unknown', code };
    const entry = { code, hold: null };
    entry.hold = HOLD.create({ file: f, valid: (v) => !!v && typeof v === 'object' && !Array.isArray(v), code: 'stamp_record_unread', aside: (m) => f + '.corrupt-' + m,
      words: (x) => `the process record of ${job.id}'s run could not be read (${x && x.code}) — the run is judged once it reads; nothing is decided or signalled from it meanwhile`,
      log: (l) => this.d.log(`[jobs] ${job.id}: ${l}`),
      onLift: (value, facts) => { if (holds.get(f) !== entry) return; holds.delete(f); entry.hold.stop(); if (facts && facts.setAside) { this._stampTornLift(job, run, facts.setAside); return; } this._stampLift(job, run, value || null); } });   // r5291: a TORN lift is no «missing»
    holds.set(f, entry);
    entry.hold.start(a);
    this._touch(job, { what: `its process record could not be read at the start (${code}) — VibeSpace reads it again by itself; the run is judged once it reads, and nothing is started beside it, signalled from it or removed meanwhile (a Stop ends it on purpose)` });
    return { state: 'unknown', code, held: true };
  }
  /** the stamp unit (r5015 (b)): A PERSON'S STOP of a live run whose process record is unknown — the run ends by their word (the stop's
   *  own end: «interrupted», what it held released), its hold ends, and the doubt's stop (round 8: its scope from bound.json, the
   *  processes carrying its mark — never a number of the unread record) stops what can be named; a Start then goes on (one pressed
   *  while the forward runs is remembered, as during a stop's grace). r5238 law 6: the forward FIRST, the run's end recorded after it */
  _stopUnread(job, run, sa) {
    const code = sa.code;
    const what = `stopped by its owner while its process record could not be read (${code}) — nothing was signalled from that record; what carries the job's mark is stopped`;
    const stops = this._unreadStops || (this._unreadStops = new WeakSet());
    if (stops.has(run)) return { ok: true, hadProc: false, already: 'already stopping' };   // pressed again while its forward runs: nothing twice
    stops.add(run);
    this._dropStampHold(job, run);
    // r5238 LAW 6 — THE FORWARD FIRST: the doubt's stop (its scope, the processes carrying the job's mark) signals, THEN the run's end
    // is recorded, said and saved, once; a job removed meanwhile (rm --stop) or an ended engine records nothing more
    let done = false;
    const endIt = () => {
      if (done) return; done = true; stops.delete(run);
      if (this._unreadStopped || this.readOnly || this.jobs.get(job.id) !== job || run.endedAt) return;
      this._finalizeRun(job, run, { code: null, endedAt: now() }, 'stop');
      this._vaultAskOver(job);   // r5291's should: a stopped job's approval card is over, as on the ordinary Stop (after the forward)
      this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
      this._save();
    };
    this._stopDoubt(job, run, { afterForward: endIt }).then(endIt, (e) => { this.d.log(`[jobs] ${job.id}: the stop of what its run left failed:`, e && e.message); endIt(); });
    return { ok: true, hadProc: false, words: what };
  }
  /** 主开发 r15520 (e): WHAT DID NOT ANSWER for one process — the machine's list, or (on a process file system) that process's own entry */
  _unjudgedWhy() { return this._listingRoad() ? 'this machine\'s process list did not answer for it' : 'its entry in this machine\'s process table could not be read'; }
  /** the stamp unit (c): a cron's fire SKIPPED because its run's process record could not be read — said ONCE a run, with the way out */
  _fireSkipUnread(job, child, sa) {
    const run = child.runs && child.runs[child.runs.length - 1];
    this._slotMissed(job, job.nextFireAt, 'unread');   // B-8228: a slot skipped while the hub runs — owed the next start's catch-up
    if (!run || run._fireSkipSaid) return;
    run._fireSkipSaid = true;
    const what = sa.unjudged   // r12779 B1: its record read, its process not judged (_unjudgedWhy)
      ? `a fire skipped: its run ${child.id}'s process could not be judged (${this._unjudgedWhy()}) — it may still run; VibeSpace asks again by itself and the next fire tries again (a Stop of ${child.id} ends that run on purpose)`
      : `a fire skipped: its run ${child.id}'s process record could not be read (${sa.code}) — it may still run; VibeSpace reads it again by itself and the next fire tries again (a Stop of ${child.id} ends that run on purpose)`;
    this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
  }
  /** the stamp unit: a person's word ended the run (its Stop) — its process record's hold ends with it */
  _dropStampHold(job, run) { const f = run ? path.join(this._ctlDir(job, run.startedAt), 'pid.json') : null, e = f && this._stampHolds && this._stampHolds.get(f); if (e) { this._stampHolds.delete(f); e.hold.stop(); } }
  /** ONE READ, ONE VERDICT (主开发 r15508 must 2): true — that very process runs (pid, start and boot, and not a zombie) · false — it does not ·
   *  null — its one read did not answer (a full file table on Linux; a list that said nothing): NOT KNOWN, which a caller that only asks
   *  «is it alive» reads as no, and a judge of a run's end never does. A second read beside it once took «it reads now, and it runs» for
   *  «gone». A record with no start of its own stays «not alive», as before */
  _verifyAlive(stamp) {
    if (!stamp || !stamp.pid || stamp.bootId !== bootId()) return false;
    const v = PI.aliveIdentity(stamp, this._actRead(stamp));
    return v === null && (this._listingRoad() ? !!stamp.lstart : stamp.starttime != null && stamp.starttime !== '') ? null : v === true;
  }
  /** 主开发 r12779 F-B (M-B): DOES THIS MACHINE HAVE A PROCESS FILE SYSTEM? — read once for the engine's life. Where it has, nothing
   *  of the follow is in effect: no listing asked, no await added, no read handed (the same lines as before) */
  _listingRoad() { if (this._noProcfs === undefined) this._noProcfs = !PI.hasProc(); return this._noProcfs; }
  /** 主开发 r12779 B3: AN ACT's ONE READ — where there is no process file system and the stamp carries a start text, its process is read
   *  ONCE a loop turn (PI.readOnce: one bounded listing, `ps -A`, r13812 — its rows also answer the main door, r13809) and handed to every judge and signal of that turn (the turn's end forgets it):
   *  the read right before the signal, never two for one act. On a process file system: undefined (the judge's own reads, as before) */
  _actRead(stamp) {
    if (!stamp || !stamp.pid || !stamp.lstart || !this._listingRoad()) return undefined;
    const k = stamp.lform === 'p' ? 'own' : 'birth';   // 主开发 r13946 M3: ONE whole listing a loop turn (one a record form: its form picks the environment), answering every stamp of the turn
    if (!this._turnReads) { const m = this._turnReads = new Map(); setImmediate(() => { if (this._turnReads === m) this._turnReads = null; }); }
    if (!this._turnReads.has(k)) this._turnReads.set(k, PI.readOnce(stamp));
    return this._turnReads.get(k);
  }
  /** 主开发 r13809 (round 309's required follow): THE HUB's OWN CHAIN AT A STOP's ACT where there is no process file system — read ONCE a
   *  loop turn on the act's ONE read (r13812: _actRead's listing carries every process's parent and group — never a second listing), shared
   *  by that act's judge, its signal, its main door and its in-group test. On a process file system it is never asked (hubChain and
   *  pgidOf, as before). d.hubListing: a suite's stand-in, handed the act's rows and answering the rows the door reads */
  _hubChainAct(st, { press = false } = {}) {
    // 主开发 r13946 M2: THE RETRY IS PACED FOR THE WHOLE HUB — after a listing that did not answer at a door, every door answers «not read»
    // WITHOUT a read until the pace has passed (the identity retry's pace, ID_RETRY_MS): never one synchronous listing a tick a job.
    // 主开发 r13954 R3: (a) a door first uses THIS TURN's own listing when the memo holds rows; (b) a person's own press (the Stop, a forced
    // stop, a removal with its stop, a vault value's revoke) takes its one bounded read THROUGH the pace; (c) the timers' doors stay paced
    const unread = (why) => ({ read: false, reached: false, pgid: null, paced: why });
    const held = this._turnReads && this._turnReads.get(st.lform === 'p' ? 'own' : 'birth'), heldRows = held && held.rows;
    const pace = this.d.doorRetryMs || ID_RETRY_MS, key = `${Number(st.pid)} ${st.lstart || ''}`;
    if (!heldRows && !press && this._doorUnreadAt && now() - this._doorUnreadAt < pace) return unread('hub');
    // r13954 R4: a stamp that could not be judged on a GOOD listing is not read again each tick — its own mark, tried again at the pace
    const marked = this._doorUnjudged && this._doorUnjudged.get(key);
    if (!heldRows && !press && marked && now() - marked < pace) return unread('stamp');
    const a = this._actRead(st);   // r13812: THE act's one read, never a second listing (undefined: none asked — no start text, or a procfs)
    const rows = a && a.rows ? (typeof this.d.hubListing === 'function' ? this.d.hubListing(a.rows) : a.rows) : null;
    const c = PI.hubChainListed(process.pid, { rows, stop: Number(st.pid), stopStart: st.lstart });
    // r13954 R4: THE PACE STARTS ONLY WHEN A LISTING WAS ASKED AND GAVE NO ROWS (a stamp with no start text asks none: it silences no other door)
    if (a && !rows) this._doorUnreadAt = now();
    else if (rows) {
      this._doorUnreadAt = 0;
      const m = this._doorUnjudged || (this._doorUnjudged = new Map());
      if (!c.read) m.set(key, now()); else m.delete(key);
    }
    return c;
  }
  /** B-2c5c: IS THIS HUB IN THE JOB's PROCESS GROUP (a hub started inside it: the wrapper alone is signalled, never the group)? 主开发
   *  r13809: where there is no process file system, its group is read on the act's own listing; not read → in it (the safe branch) */
  _hubInGroup(st) {
    if (!st) return false;
    if (Number(this.d.hubParentPid) || !this._listingRoad()) return PI.pgidOf(process.pid) === Number(st.pid);
    const c = this._hubChainAct(st);
    return !c.read || c.pgid === Number(st.pid);
  }
  /** 主开发 r12779 B1 (C1): ONE LISTING A PASS where there is no process file system — PI.processListing, the shipped whole listing: the
   *  number, the state and the start of every process and nothing else (no command line, no environment), asked as a CHILD, bounded,
   *  awaited; an answer holds the hub's own row (the positive control) or is none. NEVER TWO AT ONCE: a pass that finds one out takes
   *  its answer, asks none. → { rows: Map | null (no answer), askedAt: the wall clock at the ask (C2: the picture's moment) } */
  _passListing() {
    if (this._listingOut) return this._listingOut;
    // r12858 (1): ONE LISTING, NEVER TWO AT ONCE — a child asked earlier that has not ENDED yet (its pass settled at its bound: a child the
    // system cannot end at once) holds every later pass: it asks NOTHING and reads unknown at once (no child, no wait); the pass after
    // that child's own end asks a fresh one
    if (this._listingChild) return Promise.resolve({ rows: null, askedAt: Date.now(), askedMono: monoNow(), stuck: true });
    const askedAt = Date.now(), askedMono = monoNow(), bound = this.d.listingMs || LISTING_MS;
    let settle = null;
    const p = this._listingOut = new Promise((res) => { settle = res; });
    const done = (L) => { if (this._listingOut === p) this._listingOut = null; settle(L); };
    // r12854 R3 (a): the child is ENDED at its bound by a signal it cannot ignore (SIGKILL), and this promise SETTLES by itself at the bound
    // plus LISTING_SETTLE_MS (unknown), whatever the child does: _listingOut never stays set
    const timer = setTimeout(() => { if (this._listingChild && !this._stuckSaid) { this._stuckSaid = true; this.d.log(`[jobs] listing_stuck: this machine's process listing did not end at its bound (${bound} ms) — no new listing is asked until it ends; the runs it would judge are kept (r12907 K3)`); } done({ rows: null, askedAt, askedMono, stuck: !!this._listingChild }); }, bound + LISTING_SETTLE_MS); timer.unref?.();
    this._listingChild = true;   // from the ask to the CHILD's own end (its promise's settle), whatever the pass did meanwhile
    PI.processListing({ timeoutMs: bound, control: process.pid, killSignal: 'SIGKILL' })
      .then((rows) => ({ rows: rows instanceof Map ? rows : null, askedAt, askedMono }), () => ({ rows: null, askedAt, askedMono }))
      .then((L) => { this._listingChild = false; this._stuckSaid = false; clearTimeout(timer); done(L); });
    return p;
  }
  /** 主开发 r12779 B1: A POLL ROAD's JUDGE of a run's stamp → true (that very process runs) | false (gone, another, a zombie) | null
   *  (UNKNOWN: KEPT — never finalized, never started again beside itself). On a process file system, or for a stamp with no start text,
   *  it IS _verifyAlive (no child, no await). Else from the pass's ONE listing `L` alone: no answer ⇒ null; and C2 — the listing is a
   *  picture of its ask's moment: a verdict other than «the same process» for a stamp NOT recorded before that moment (its wrapper's
   *  own clock at its stamp, `startedAt`, at least LISTING_AGE_MS older than the ask — a clock step's margin) ⇒ null for this pass */
  _liveOf(stamp, L, run = null) {
    if (!stamp || !stamp.lstart || !this._listingRoad()) { const v = this._verifyAlive(stamp); if (v === null && run) run._unknownWhy = 'stat'; return v === null ? null : !!v; }   // 主开发 r15427: a stat not read is UNKNOWN here too, never «gone» (r15508: by that one read)
    if (!stamp.pid || stamp.bootId !== bootId()) return false;
    // 主开发 r12979 / r12989 (F-G), THE LAW: EVERY JUDGE OF A RUN OF THIS LIFE HAS ITS MONOTONIC STAMP — set in the ONE place every judge
    // goes through (the sweep, the late look, the schedule's fire, the collector, the archive sweep). A stamp read for a run of this life
    // that has none (a failed start's: its answer lost, ask 'unknown' — only «started», «stamped» and the direct spawn set one) proves a
    // process stood at this moment: the mark is set THEN, this ask answers unknown («newer» against a picture asked before it), the next
    // ask, a margin later, judges. Never at a failed answer (that road reads no stamp here)
    if (run && run._waitsHere && !Number.isFinite(run._spawnMono)) run._spawnMono = monoNow();
    const unknown = (why) => { if (run) run._unknownWhy = why; return null; };   // r12854 R6: the once-a-run words say which
    if (!L || !L.rows) return unknown(L && L.stuck ? 'stuck' : 'silent');   // r12907 K3: no new look is asked while the last one has not ended
    const v = PI.judge(stamp, PI.fromListing(L.rows)).verdict;
    if (v === 'same') return true;
    if (v === 'unknown' || v === 'unknown-identity') return unknown('silent');
    const age = this.d.listingAgeMs ?? LISTING_AGE_MS;
    // r12854 R4: A RUN OF THIS LIFE (its start made by this hub: the runtime mark _waitsHere, set beside the start's mark and never written)
    // is ordered against the picture by the hub's own MONOTONIC clock — its spawn proven (the direct spawn returned, or the starter answered)
    // at least the margin before the ask; none proven yet ⇒ unknown. A run READ FROM DISK carries no runtime mark (the store drops every
    // underscore name: a run loaded or adopted at the boot) — its wrapper began before this hub's life — and keeps the stamp's wall clock
    if (run && run._waitsHere) return Number.isFinite(run._spawnMono) && Number.isFinite(L.askedMono) && run._spawnMono < L.askedMono - age ? false : unknown('newer');
    const at = Number(stamp.startedAt);
    return Number.isFinite(at) && at > 0 && at < L.askedAt - age ? false : unknown('newer');
  }
  /** r12854 R5 / r12907 K2: A PROVEN END — its exit code, a run never spawned that the boot did NOT leave unconfirmed (that one may still
   *  appear: one start, one child), or an end a listing judged */
  _endProven(run) { return !!run && !!run.endedAt && (run.exit != null || (!!run.notSpawned && !run.unconfirmed) || !!run._endProven); }
  /** r12854 R1: AN ACT's three answers — true (that very process runs) | false | null (its one read did not answer: «not known», never «not
   *  alive»). On a process file system, or a stamp with no start text, it IS _verifyAlive */
  _actLive(stamp) {
    if (!stamp || !stamp.pid || !stamp.lstart || !this._listingRoad()) { const v = this._verifyAlive(stamp); return v === null ? null : !!v; }   // 主开发 r15427: a stat not read is null here too
    if (stamp.bootId !== bootId()) return false;
    const v = PI.judge(stamp, this._actRead(stamp)).verdict;
    return v === 'same' ? true : v === 'unknown' || v === 'unknown-identity' ? null : false;
  }
  /** 主开发 r12779 t4: THE WRAPPER's OWN REFUSAL said on the run BY NAME (no start of its own to read): it started nothing */
  _wrapperRefused(job, run) {
    run.startFailed = WRAPPER_NO_IDENTITY_WORDS;
    this._touch(job, { what: `not started: ${WRAPPER_NO_IDENTITY_WORDS}` });
  }
  /** 主开发 r12779 B1: a run KEPT because its process could not be judged (no listing answered, or its stamp is newer than the listing)
   *  — said ONCE a run, plainly */
  _keptUnknown(job, run) {
    if (!run || run._unknownSaid) return;
    run._unknownSaid = true;
    // r12854 R6: the words true in each case — the boot's set-aside before any listing answered, a run newer than the last picture, a list that did not answer
    const what = run._unknownWhy === 'first' ? 'its process could not be judged yet: this start\'s first look at the machine\'s process list is still out — the run is kept as running, and nothing is ended or started beside it until that look answers'
      : run._unknownWhy === 'newer' ? 'its process could not be judged yet: it started after the last picture of this machine\'s process list — the run is kept as running, and the next picture judges it'
      : run._unknownWhy === 'stat' ? 'its process could not be judged just now: its entry in this machine\'s process table could not be read — the run is kept as running, and nothing is ended or started beside it until it reads (VibeSpace reads it again by itself every few seconds)'
      : run._unknownWhy === 'stuck' ? 'its process could not be judged: this machine\'s process list has not ended its last look — the run is kept as running, and no new look is asked until that one ends'
      : 'its process could not be judged just now: this machine\'s process list did not answer for it — the run is kept as running, and nothing is ended or started beside it until the list answers (VibeSpace asks it again by itself every few seconds)';
    this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
  }
  /** 主开发 r12779 B2: THE BOOT's ADOPTION WHERE THERE IS NO PROCESS FILE SYSTEM — a record whose stamp carries a start text is SET ASIDE
   *  by _bootAdoptOne (not adopted, not judged, not replayed; the sweep skips it; its job keeps its state); ONE listing for all of them
   *  is asked at the boot, off the loop (its answer comes after the first loop turn at the earliest); at an answer each goes through the
   *  boot's own door once (_bootAdoptOne, then _bootReplayOne — a held record's lift's door); no answer: they stay set aside, and the
   *  next sweep's listing lifts them. A person's act on one takes the act road (one bounded read, then its signal).
   *  主开发 r15508 must 1: WHERE THERE IS A PROCESS FILE SYSTEM a run is set aside too (its stat was not read at the door, at the boot or at a
   *  held record's lift) — there the door reads the stat itself, so EVERY PASS lifts it; no listing is asked and none is waited for */
  _liftSetAside(L) {
    if (!this._setAside || !this._setAside.size || this._unreadStopped || this.readOnly || (this._listingRoad() && !(L && L.rows))) return;
    this._looksTogether(() => {   // B-dc30: one allowance for the looks of all it lifts here
      for (const job of [...this._setAside]) {
        const run = job.runs && job.runs[job.runs.length - 1];
        if (run && run._lateLift) continue;   // row B-1ec1 slice C (主开发 r14702 (5)): its lift awaits its records — that lift judges it
        this._setAside.delete(job);
        if (this.jobs.get(job.id) !== job || !run || run.endedAt) continue;
        this._lateDoor(job, run, { listing: L, aside: true });   // the boot's door after the first turn: still not judged (C2) — set aside again, the next listing
      }
    });
  }
  /** row B-1ec1 slice C (主开发 r14702): THE BOOT's DOOR AFTER THE FIRST TURN — a set-aside record at a listing's answer (`aside`), a held
   *  process record at its lift (`stampA`). The door first says what it owes, changing nothing; its run's exit record and memory sample
   *  are then AWAITED on the records' own line (the promise form, the line's 5 s bound; a lift's asks behind every other ask, at most half
   *  the line), and the door judges on those answers — never a read on the loop. (4) A FACT READ BEFORE THE AWAIT IS READ AGAIN AFTER
   *  IT: the record still this lift's (still set aside, or still owed), its run still the job's live last run, the engine not stopping —
   *  else nothing is judged, finalized or saved. (5) ONE LIFT IN FLIGHT A RECORD (run._lateLift): a second lift returns, and the pass
   *  skips the run meanwhile (it is set aside, or owed). An exit record not answered within the bound: the record stays this lift's, said
   *  ONCE a run (slice B's sentence), asked again at a later pass. → 'awaits' | 'kept' | 'aside' | 'done' | 'gone' */
  /** (4) THE FACTS A LATE DOOR READS AGAIN, at its first look and after every await (主开发 r14721 point 7: one fact a line) */
  _lateStill(job, run) {
    return !this._unreadStopped   // (4) the engine not stopping
      && !this.readOnly   // (4) the engine not read-only
      && this.jobs.get(job.id) === job   // (4) the job not removed
      && !!run && !run.endedAt   // (4) the run not ended
      && job.runs[job.runs.length - 1] === run;   // (4) the run still the job's live last run
  }
  _lateDoor(job, run, { listing, stampA = null, aside = false, late = null } = {}) {
    if (!this._lateStill(job, run)) return 'gone';
    if (run._lateLift) return 'awaits';
    const keep = () => { if (aside) (this._setAside || (this._setAside = new Set())).add(job); else (this._lateDoors || (this._lateDoors = new Map())).set(run, { job, stampA }); return 'kept'; };
    let r;
    try { r = this._bootAdoptOne(job, { listing, stampA, late: late || {} }); }
    catch (e) { this.d.log(aside ? `[jobs] the adoption of ${job.id} at its listing failed:` : `[jobs] the late adoption of ${job.id} (its process record read at last) failed:`, e.message); return 'done'; }
    if (r && r.owed === 'stamp') return keep();   // its process record not answered: asked off the loop already (the kept road); a later pass
    if (r && r.owed === 'exit') { this._exitUnreadOnce(job, run, r.k); return keep(); }   // NOT READ IS NEVER «NO EXIT RECORD»: kept, said once a run
    if (r && r.owed === 'records') {
      const half = Math.max(1, Math.floor((this.d.recLineMax || REC_LINE_MAX) / 2));
      if (((this._recQ && this._recQ.length) || 0) + 2 > half) return keep();   // (6) a lift never takes the line past half: a later pass
      keep();   // the pass skips it while its lift waits
      // 主开发 r14721 must 2 (the law of slices A and B): THE LIFT JUDGES ONLY AN ANSWER ASKED AT OR AFTER ITS OWN PROOF — the listing's
      // picture (a set-aside record), else this look (the stamp's process judged gone just now). _recRead shares an ask already in flight
      // (a press's own read): a shared answer older than the proof is OWED — asked again in the lift's place, never judged
      const proofMono = Number(listing && listing.askedMono) > 0 ? Math.min(Number(listing.askedMono), monoNow()) : monoNow();   // 主开发 r14731 (e): on the hub's monotonic clock (a wall clock's step back never makes a lift ask again)
      const ask = (name) => this._recRead(job, run, name, { lift: true });
      const p = run._lateLift = Promise.all([ask('exit.json'), ask('pressure.json')]).then(([exit, pressure]) => {
        if (run._lateLift === p) delete run._lateLift;
        try {
          const mine = aside ? !!(this._setAside && this._setAside.has(job)) : !!(this._lateDoors && this._lateDoors.has(run));
          if (!this._lateStill(job, run) || !mine) return;   // (4): read again after the await
          if (aside) this._setAside.delete(job); else this._lateDoors.delete(run);
          const fresh = (a) => !!a && (recHeld(a) || Number(a.askedMono) >= proofMono);   // a KEPT record is the record (whole after its proof, or a final absent)
          if (!fresh(exit) || !fresh(pressure)) { this._lateDoor(job, run, { listing, stampA, aside }); return; }   // must 2: a shared answer from before the proof — asked again
          this._lateDoor(job, run, { listing, stampA, aside, late: { asked: true, exit, pressure } });
        } catch (e) { this.d.log(`[jobs] ${job.id}: the late door's judge failed (${(e && e.code) || 'error'})`); }   // 主开发 r14721 point 6 / r14731 (d): said by its code alone, never a message (an error's name is read as text by the censuses)
      }, (e) => { if (run._lateLift === p) delete run._lateLift; this.d.log(`[jobs] ${job.id}: the late door's record reads failed (${(e && e.code) || 'error'})`); });
      return 'awaits';
    }
    if (this._setAside && this._setAside.has(job)) return 'aside';   // still not judged (C2): the next listing
    try { this._bootReplayOne(job); }
    catch (e) { if (e && e.code === 'memory-budget' && job.kind === 'service' && job.state === 'down' && job.desiredUp) this._budgetLadder(job, e); else this.d.log(aside ? `[jobs] the replay of ${job.id} at its listing failed:` : `[jobs] the late replay of ${job.id} (its process record read at last) refused:`, e.message); }
    return 'done';
  }
  /** row B-1ec1 slice C: each pass lifts again what a late door still owes (a held stamp's lift whose records did not answer, or found the
   *  line past half) — one lift in flight a record; a set-aside record's lift is the listing's (_liftSetAside) */
  _lateDoorsAgain() {
    if (!this._lateDoors || !this._lateDoors.size || this._unreadStopped || this.readOnly) return;
    this._looksTogether(() => {
      for (const [run, { job, stampA, judge }] of [...this._lateDoors]) {
        if (run._lateLift) continue;
        this._lateDoors.delete(run);
        if (judge) { if (this._lateStill(job, run)) this._bootJudgeLate(job, run, judge.stamp, null); continue; }   // the late judge's own owed sample
        this._lateDoor(job, run, { stampA });
      }
    });
  }
  _killGroup(job, sig, word = null, { onDone = null } = {}) { // handle-kill with act-time re-verification (B-16d9 law); word: the stop's at its bound (r12417)
    const run0 = job.runs && job.runs[job.runs.length - 1];
    if (run0) delete run0._tryWhy;   // 主开发 r15508 (c): WHY THIS TRY DID NOT GO is kept from the try itself (its own read, or the machine's answer), never worked out by a later read
    const hm = this._hubIsMain(job, run0, { act: true });
    if (hm) { this._hubMainRefusal(job, run0, sig === 'SIGKILL' ? 'its kill' : 'the stop', hm === 'unread'); return false; }   // B-2c5c: THE MAIN DOOR (主开发 r13809: «not read» refused by name)
    const stamp = this._readStamp(job), live = this._verifyAlive(stamp);
    if (!live) { if (run0) run0._tryWhy = live === null ? 'unknown' : 'gone'; return false; }
    // B-2c5c: a hub started by hand inside the job may sit in the job's PROCESS GROUP — the group signal would reach this hub: the
    // wrapper alone hears it (its stop ends its group's rows — never the hub's) and, for a SIGKILL, the job's whole tree by identity
    let inGroup = this._hubInGroup(stamp);   // 主开发 r13809: read on the act's listing where there is no process file system
    if (inGroup && !this._hubGroupSaid) { this._hubGroupSaid = true; this.d.log(`[jobs] ${job.id}: this VibeSpace hub runs in the job's process group (started inside it) — the job is stopped process by process, never by its group`); }
    if (sig === 'SIGKILL') return this._killAct(job, run0, stamp, inGroup, onDone);   // B-6eab: THE ACT — its judge waits for shapes read off the loop
    if (word && sig === 'SIGTERM' && !inGroup) return this._groupWithWord(job, stamp, word);   // r12417 R4: the group branch, at the act
    // r12779 B3: the act's one read (the gate's above, this turn) handed to the signal
    const r = PI.signalIdentity(stamp, sig, { group: !inGroup, what: `job ${job.id}`, ...this._actRead(stamp) }); // the group, else its leader
    if (run0 && !r.ok) run0._tryWhy = r.why;
    return r.ok;
  }
  /** B-6eab (主开发 r11363): A SIGKILL OF A JOB IS AN ACT, never a read of a job process on the hub's loop. B-c134: a SIGKILL ends the
   *  wrapper before it can end its tree — the engine does, first: the tree read now (stat lines), the SHAPES its judge needs asked off
   *  the loop (_killTree), then its members by identity, then the GROUP's SIGKILL — the wrapper alone where a VibeSpace hub of this
   *  checkout (r9010 (e)) or a process whose shape was not read is in the group — the wrapper proven again at that instant. ONE bound
   *  from the act's start (KILL_ACT_MS); one act a run in flight (a pass meanwhile — the ladder's tick — starts none). → true: started or
   *  in flight; `onDone(result)` once, with what it did */
  _killAct(job, run, stamp, inGroup, onDone) {
    const cur = job._killAct;
    // the follow's K6 (主开发 r11626): a press while an act runs JOINS it — answered when it is done, with its own words
    if (cur && cur.run === run && !cur.done) { if (onDone) cur.joined.push(onDone); this._killWhose(job, run); return true; }
    const act = job._killAct = { run, at: now(), done: false, walkDone: false, left: null, asking: 0, markOut: false, r: null, waiters: [], joined: [], onDone };
    act.marked = (left) => this._actMarked(job, act, left);   // K4: what the run's mark walk could not judge — the row and the reply hear it
    act.p = new Promise((res, rej) => this._killNoted(job, run, stamp, (over) => {   // B-dc30: its record first
      act.over = over;
      try { res(this._killTree(job, stamp, { group: inGroup, at: act.at, run, act })); } catch (e) { rej(e); }   // K6: the act's OWN run (never re-read after an await)
    })).then((t) => {
      const leaderAlone = !!(inGroup || t.hubInGroup);   // never the group's signal over a hub, or over a process not judged (K3: nor one born during the judge)
      const live = this._verifyAlive(stamp), sent = live ? PI.signalIdentity(stamp, 'SIGKILL', { group: !leaderAlone, what: `job ${job.id}`, ...this._actRead(stamp) }) : { ok: false, why: live === null ? 'unknown' : 'gone' };   // r12779 B3: ONE read, right before the signal (the proof and the signal share it)
      if (run && !sent.ok) run._tryWhy = sent.why;   // r15508 (c)
      return { ...t, ok: !!sent.ok, leaderAlone };
    }).catch((e) => { if (!act.walkSent) act.walkDone = true; return { ok: false, error: (e && e.message) || String(e) }; }).then((r) => {   // r11921 (S5): no walk was started — none is waited for
      if (r && act.left) r = { ...r, ...act.left };   // the walk answered first (a suite's instant stand-in)
      act.r = r; act.done = true;
      if (r && r.ok) this._termWent(job, run, false); else if (job._stopForce) this._termOwe(job, run);   // 主开发 r15478: a forced stop whose kill did not go is owed by name too (the pass forces it again)
      this._actSay(act, false);
      this._killAnswered(job, run, r);
      if (r && r.ok && act.left && act.left.unjudged) this._actEndedRun(job, act);
      this._actWake(act);
      return r;
    });
    (this._markWalks || (this._markWalks = new Set())).add(act.p); act.p.finally(() => this._markWalks.delete(act.p));   // a suite's wait (markWalksSettled)
    return true;
  }
  /** the follow's K4/K6 (主开发 r11626): the act's words handed to its presses — its own first, then each joined press (its own words win:
   *  «its owner forced its stop»); `late`: again once the mark walk held back what it could not judge (the row says it, never «stopped») */
  _actSay(act, late) {
    if (act.onDone) { try { act.onDone(act.r, { late }); } catch { } }
    for (const f of act.joined) { try { f(act.r, { joined: true, late }); } catch { } }
  }
  /** a reply waiting on the act goes once the act is done AND its mark walk answered (K4) */
  _actWake(act) { if (act.done && act.walkDone) { for (const w of act.waiters.splice(0)) { try { w(); } catch { } } if (act.over) act.over(); } }
  /** the follow's K4: the run's mark walk answered — what it could not judge is counted on the act (`left`, with the tree's; none given: a walk
   *  that could not be acted on), said on the run's row (its words again while it runs; the ended run's own row amended) and in a reply still waiting */
  _actMarked(job, act, left = null) {
    if (act.walkDone) return;
    act.walkDone = true;
    if (left) this._actCount(job, act, left);
    this._actWake(act);
  }
  /** B-54fd (主开发 r16510 (4)): WHAT THE ACT LEFT, COUNTED ANEW by a later answer — its tree's once that was asked about again, then the whole
   *  act's with its mark walk's. The count is REPLACED, never added to, whether or not the wrapper's own signal went: until then the row and the
   *  reply say what the first pass left, as before; now they say what is left, more or fewer */
  _actCount(job, act, left) {
    const was = act.r;
    act.left = left;
    if (!act.done || !was || ['asking', 'unjudged', 'execd', 'under', 'later'].every((k) => (was[k] || 0) === (left[k] || 0))) return;   // not done: the act's own answer takes it
    act.r = { ...was, ...left };
    if (!was.ok) return;   // no word of this act stands on the row
    this._actSay(act, true);
    this._killAnswered(job, act.run, act.r);
    this._actEndedRun(job, act, was);
  }
  /** K4: the act's run already ENDED when its count came — its own row amended (never left «stopped by force» over what is left; B-54fd: nor
   *  «not stopped whole» once nothing is). `was`: the answer the row's words may have been made of — what it said left is taken out first */
  _actEndedRun(job, act, was = null) {
    this._leftSwap(job, act.run, was ? this._actLeft(was) : '', this._actLeft(act.r));
  }
  /** …the words of an ended run's row: what they said left (`old`, their end) out, what is left (`left`) in — a count that came, or a start's look (B-dc30) */
  _leftSwap(job, run, old, left, bare = 'stopped by force') {   // `bare`: its head where nothing is left
    if (!run || !run.endedAt) return;
    const w = run.forced || '', own = !!old && w.endsWith(old), head = own ? w.slice(0, -old.length) : w;
    if (!left && !own) return;
    run.forced = M.clip(`${head ? head.replace(/^(?:stopped by force|not stopped whole|ended)(?=:)/, left ? 'not stopped whole' : bare) : 'not stopped whole: its forced end'}${left}`, 400);
    this._touch(job); this._save();
  }
  /** B-54fd (4): a reply that goes before the act's last answer names what is still out — what its tree left, asked about again; its mark walk — and
   *  nothing that is not */
  _actPending(act) {
    const left = this._actLeft({ ...act.r, asking: 0 }).replace(/^; /, ''), out = [...(act.asking ? ['what it could not judge is asked about again'] : []), ...(act.markOut || !act.asking ? ['what carries its run\'s mark outside its group is still being judged'] : [])];
    return `${left ? `${left}; ` : ''}${out.join(', and ')} — it goes on`;
  }
  /** B-6eab: the words of a group's act — what the run's end says (`job._forced`): never «killed» for what it held back (主开发 r11363 (b)) */
  _actWords(r) { return `${this._actWhat(r)}${this._actLeft(r)}`; }
  _actWhat(r) { return r && r.leaderAlone ? 'its wrapper was killed (its process group held a process the group\'s signal may not reach)' : 'its process group was killed'; }
  _actLeft(r) {   // B-54fd (4): each by its own reason — `execd`: another program since its judge; `under`: itself read, one above it not; `later`: first seen since the last ask, as the log says it; `asking`: not the act's last word on them
    const u = (r && r.unjudged) || 0, x = Math.min(u, (r && r.execd) || 0), b = Math.min(u - x, (r && r.later) || 0), one = u === 1, its = one ? 'its' : 'their';
    if (!u) return '';
    const why = [...(x + b < u ? [`${its} shape ${r.under ? `or the shape of one above ${one ? 'it' : 'them'} was not read` : 'could not be read'}`] : []), ...(x ? [x === u ? `${its} program changed after ${one ? 'it was' : 'they were'} judged` : `the program of ${x} changed after it was judged`] : []), ...(b ? [`${b === u ? '' : `${b} `}first seen since the last ask`] : [])].join(', ');
    return `; ${u} process${one ? '' : 'es'} it could not judge ${one ? 'is' : 'are'} left running${r.asking ? ' for now' : ''} (${why}: never killed blind)${r.asking ? ' — asked about again' : ''}`;
  }
  /** B-dc30 (主开发 r16764, r16768): A KILL THAT WENT IS KNOWN TO THE NEXT START. What a forced end left is asked about again for some
   *  seconds, and who asked for it lives in this process alone: a hub that restarted meanwhile kept «left running for now» on an ended run's
   *  row for good, and told a task's owner «the machine restarted while it ran — start it again» over a stop a person had forced. So each kill
   *  keeps ONE RECORD on its run (`run.killRec`, in jobs.json): whose it is (`by`: force · stop · limit · until, with its reason `why`), this
   *  hub's life (`hub`) and the machine's boot, what went (`went`, `wentAt`, `what`), the words the row holds of what it left (`said`), and WHAT
   *  IT LEFT by number and start (`left`: until the act's first answer, what stood under the wrapper; numbers alone, never a name).
   *  THE RECORD BEFORE THE SIGNAL: asked of the store writer at the press, the signal waits for its landing at most KILL_RECORD_MS — past it, or
   *  refused, the kill goes all the same and the run's log says that a restart now may not know of it. A RECORD OF A KILL WHOSE SIGNAL THEN
   *  NEVER WENT IS HARMLESS: the start judges by what stands, by number, start and boot, never by the record's word alone.
   *  It goes with the act's last answer and the run's judged end, whichever is later; a kill that did not go keeps it (its next try asks nothing
   *  of the disk again). THE START THAT FINDS ONE looks ONCE — ending nothing — writes the run's words and its log's line, and takes it away; a
   *  run whose wrapper STANDS keeps it, looked at (`stood`), till its end: its end may be met by a later start still. */
  _killMine(run) { const k = run && run.killRec; return k && typeof k === 'object' && k.hub === this._bootAt ? k : null; }
  /** …one an earlier life left (null: none); one that is no record reads as an empty one: a kill was asked, and nothing of it is known */
  _killWas(run) { const k = run && run.killRec; return !k || this._killMine(run) ? null : typeof k === 'object' && !Array.isArray(k) ? k : {}; }
  /** …taken away: what a start said of a run that stood goes with it */
  _killDrop(run) { const k = this._killWas(run); if (k && k.stood) delete run.forced; delete run.killRec; }
  /** …why it went, in words: a forced stop's are made of who forced it (`whose`), also where an earlier release had written another's there */
  _killWhy(job, k) { return k.by === 'force' ? M.forcedBy(k.whose, job.owner) : typeof k.why === 'string' && k.why ? k.why : 'its kill was asked'; }
  /** whose kill it is — as the run's end would be judged: a person's forced press, joined to a kill in flight, makes it theirs (`whose`: which person's, or agent's), and no later rung of the ladder unmakes that */
  _killWhose(job, run) {
    const k = this._killMine(run); if (!k) return;
    const why = job._stopForce ? '' : run._killWhy || '', first = why ? k.first : null;
    const by = job._untilHit ? 'until' : !why ? 'force' : first ? first.by : job._stopRequested || !job._timedOut ? 'stop' : 'limit', whose = !why ? job._forcedBy || null : (first && first.whose) || null, w = !why || by === 'force' ? M.forcedBy(whose, job.owner) : first ? first.why : why;
    if (k.by !== by || k.why !== w) { k.by = by; k.why = w; if (whose) k.whose = whose; else delete k.whose; this._dirty = true; }
  }
  /** B-dc30's twin (主开发 r16818, r16820): A PLAIN STOP, a time limit's or a marker's, whose SIGTERM WENT is known to the next start too: whose it is
   *  (`run.softBy`: stop · limit · until, in jobs.json) from its signal to its run's end — its flags live in this process alone, and a hub that
   *  restarted inside the grace called that end «failed», or «the machine restarted — start it again». A person's stop stays one: no time limit
   *  that passes after it, in this life or a later one, takes its place */
  _softNoted(job, run) {
    const by = job._untilHit ? 'until' : job._stopRequested || !job._timedOut ? 'stop' : 'limit';
    if (run && !run.endedAt && run.softBy !== by && !(run.softBy === 'stop' && by === 'limit')) { run.softBy = by; this._save({ storeOnly: true }); }
  }
  /** …at its run's end, in a life that has no flag of it: that stop's where one of ours is on record here and the end record says that a stop
   *  ended it, or no end record was left. With no such mark, only where the wrapper HEARD the engine's signal (`stopBy`: engine · alone · alone-hub ·
   *  intent-late): an `intent` is one found beside a job that had ended by itself, its signal heard by nobody, a `signal` one of nobody known —
   *  and never over a task with a marker: its owner waits for that marker's result (a hub from before the mark left none). An end of its own
   *  stays its own. → its flag set as the hub that sent it had it, and what the owner hears of a stop (asked by a person, or by VibeSpace itself:
   *  a stored value taken back) | '' */
  _softJudged(job, run, exit) {
    const mark = run.softBy; delete run.softBy;
    if (job._stopRequested || job._untilHit || (job._timedOut && mark !== 'stop')) return '';
    if (!(exit.stop ? mark || (this._stopHeard(exit) && !job.untilOutput) : mark && exit.code == null && !exit.signal)) return '';
    const by = mark || (job.kind === 'task' && job.timeoutMs && spawnOf(run) > 0 && exit.endedAt - spawnOf(run) > job.timeoutMs ? 'limit' : '');   // its mark lost with the hub: past its time limit, the limit's
    if (by === 'limit') job._timedOut = true; else if (by === 'until') job._untilHit = true; else job._stopRequested = true;
    return job._stopRequested ? `stopped: ${by ? 'it was asked to stop' : 'VibeSpace had sent it a stop'} (VibeSpace restarted meanwhile)` : '';
  }
  /** …did its wrapper HEAR that stop from the engine? */
  _stopHeard(exit) { return !!exit.stop && ['engine', 'alone', 'alone-hub', 'intent-late'].includes(exit.stopBy); }
  /** …had its main ENDED BY ITSELF before that stop? `mainBy` «ended» says only that the wrapper handled its main's end before the stop: an ordinary stop
   *  signals the whole group, and the end of a main that DIED OF IT may be handled first — that end is the stop's. Its own only where the signal cannot
   *  have reached it: the engine signalled the wrapper ALONE (`alone`, `alone-hub`), whatever its end; or nobody heard a signal (`intent`), and it did not
   *  end by the very one a stop sends — the wrapper waits half a second for a signal on its way, and one held that long (no processor) misses it */
  _endedItself(exit) {
    if (exit.mainBy !== 'ended') return false;
    return ['alone', 'alone-hub'].includes(exit.stopBy) || (exit.stopBy === 'intent' && exit.signal !== exit.stop && exit.code !== 143);
  }
  /** …is it known here whose an end is that left no record — this life's stop first, then what is on record? (a machine that names no boot) */
  _stopKnown(job, run) { return !!(job._stopRequested || (run && (run.killRec || run.softBy))); }
  _killNoted(job, run, stamp, go) {
    const had = this._killMine(run);
    let over = () => { }, gone = false, waited = false, bound = null;
    const once = (cause = '') => {
      if (gone) return;
      gone = true; clearTimeout(bound);
      if (cause) { const what = `its kill's record ${cause} — it is signalled all the same; a VibeSpace that restarts before the kill is over may not know of it`; this.d.log(`[jobs] ${job.id}: ${what}`); this._runLogLine(this._runLogFile(job, run), `[jobs] stop: ${what}`); }
      if (waited) setImmediate(() => go(over)); else go(over);   // a landing answered inside the hub's exit (one synchronous run) sends nothing, never half a kill: the record is on disk, the next start says it
    };
    try {
      if (!run || run.endedAt) return once();
      const was = had ? null : this._killWas(run), first = was && was.stood && was.went === true && was.by !== 'limit' && was.by !== 'until' ? { by: was.by || 'stop', why: this._killWhy(job, was), ...(was.whose ? { whose: was.whose } : {}) } : (was && was.first) || null;
      if (!had) this._killDrop(run);   // an earlier life's, of a kill this run outlived: this one takes its place — a person's that WENT stays that person's (`first`), whoever kills after it
      const k = had || (run.killRec = { ...(first ? { first } : {}), at: now(), hub: this._bootAt, boot: bootId(), by: 'force', why: 'its stop was forced', went: false, what: '', said: '', left: [] });
      this._killWhose(job, run);
      if (stamp) { const t = PI.treeOf([Number(stamp.pid)], { since: Number(stamp.starttime) || 0 }); this._killLeft(run, [...t.filter((m) => m.pid !== Number(stamp.pid)), ...k.left.map(([pid, starttime, why]) => ({ pid, starttime, why }))]); if (t.cut) k.cut = true; }
      k._out = (k._out || 0) + 1;
      let done = false; over = () => { if (done) return; done = true; k._out--; this._killOver(run); };
      if (had) return once();   // tried before: its record is asked already
      if (this._unread && this._unread.store) return once('could not be kept: the jobs file has not been read yet');
      this._save({ storeOnly: true });
      const ms = this.d.killRecordMs ?? KILL_RECORD_MS, W = this._writer(), late = `did not reach the disk in ${ms / 1000} s`;
      if (!(ms > 0)) return once();   // a suite's seam: asked, never waited for
      bound = setTimeout(() => once(late), ms);   // THE BOUND IS THIS ROAD's OWN: no writer holds a stop
      W.durable(this.file, { timeoutMs: ms, answer: (ok) => {
        if (ok) return once();
        let n = null; try { n = W.whyNotDurable(this.file); } catch { n = null; }
        once(n && n.why === 'failed' ? `could not be written (${n.code || 'a write error'})` : late);
      } });
      waited = true;
    } catch (e) { once(`could not be kept (${(e && e.code) || 'error'})`); }
  }
  /** what a kill left, by number and start with why — its tree's, and (`mark`) what carries its run's mark; each answer takes the place of the one before */
  _killLeft(run, list, mark = false) {
    const k = this._killMine(run); if (!k) return;
    k[mark ? '_mark' : '_tree'] = list.map((m) => [Number(m.pid), Number(m.starttime), m.why || '']);
    k.left = [...new Map([...(k._tree || []), ...(k._mark || [])].map((e) => [`${e[0]}:${e[1]}`, e])).values()];
    if (k.left.length > KILL_LEFT_MAX) { k.left.length = KILL_LEFT_MAX; k.cut = true; }
  }
  /** its record written where it says another thing than its last write: a kill the pass tries again and again over a wrapper that cannot be ended
   *  writes nothing (each write is the whole jobs file) */
  _killKept(run) {
    const k = this._killMine(run), s = k && JSON.stringify([k.went, k.what, k.said, k.left, !!k.cut]);
    if (k && s !== k._kept) { k._kept = s; this._save({ storeOnly: true }); }
  }
  /** an answer of the kill (`r`: an act's; `what`: a scope's): on its record, saved at once */
  _killAnswered(job, run, r, what = '') {
    const k = this._killMine(run); if (!k) return;
    if (r && r.ok) { if (!k.went) k.wentAt = now(); k.went = true; k.what = what || k.what || this._actWhat(r); k.said = this._actLeft(r); }
    this._killKept(run);
  }
  /** its record goes: nothing of the kill is out, and its run's end is judged */
  _killOver(run) { const k = this._killMine(run); if (k && !k._out && run.endedAt) { delete run.killRec; this._save({ storeOnly: true }); } }
  /** a process a record names stands: number, start and boot, one stat line — not read is standing; one that ended and waits for its parent is not */
  _killHere(m, boot) { return PI.aliveIdentity({ pid: m.pid, starttime: m.starttime, bootId: boot }) !== false && PI.stateOf(m.pid) !== 'Z'; }
  /** THE START's ONE LOOK at what a record names, by this machine's own process table (_killHere, at most KILL_LEFT_MAX), then what those that stand
   *  started since (PI.childTreeOf, what no stop owns gathered once a look). ALL LOOKS OF ONE LOOP TOGETHER — a start's, a lift's — have KILL_LOOK_MS
   *  (`_looksMs`, what is left of it), one in a turn of its own as much. Another boot: all ended. What cannot be read — an entry, a process, the record — or was not looked at in that time (`late`) counts as
   *  left, never as ended. Nothing is signalled */
  _killLook(k) {
    const out = { here: [], bad: 0, unread: false, cut: !!k.cut }, mine = bootId(), till = monoNow() + (this._looksMs ?? KILL_LOOK_MS);
    if (k.boot && mine && k.boot !== mine) return { ...out, cut: false };
    if (!Array.isArray(k.left)) return { ...out, unread: true };
    out.bad = Math.max(0, k.left.length - KILL_LEFT_MAX);
    for (const e of k.left.slice(0, KILL_LEFT_MAX)) {
      const [pid, starttime, why] = Array.isArray(e) ? e : [];
      if (!(Number.isInteger(pid) && pid > 1 && Number(starttime) > 0)) { out.bad++; continue; }
      const late = monoNow() >= till;
      if (late || this._killHere({ pid, starttime }, k.boot)) out.here.push({ pid, starttime, why: String(why || ''), ...(late ? { late } : {}) });
    }
    const at = new Set(out.here.map((m) => m.pid)), roots = out.here.filter((m) => !m.late), exclude = roots.length ? PI.keptOut(roots.map((m) => m.pid)) : [];
    if (roots.length > SHAPE_TREES) out.cut = true;
    for (const r of roots.slice(0, SHAPE_TREES)) {   // each with what is left of the time
      const ms = till - monoNow(), t = ms > 0 ? PI.childTreeOf(r.pid, { maxMs: ms, exclude }) : { rows: [], cut: true };
      if (t.cut) out.cut = true;
      for (const [pid, starttime] of t.rows) if (!at.has(pid)) { at.add(pid); out.here.push({ pid, starttime, why: 'new' }); }
    }
    if (this._looksMs !== undefined) this._looksMs = Math.max(0, till - monoNow());
    return out;
  }
  /** …several runs met in ONE loop (a start's, a lift's): one allowance for all their looks */
  _looksTogether(each) { this._looksMs = KILL_LOOK_MS; try { each(); } finally { this._looksMs = undefined; } }
  /** …the row's words of what stands (`here`, those not looked at in time among them, and `bad`: entries not read); `''`: nothing */
  _killLeftWords(here, bad, went, when) {
    const n = here.length + bad, count = (w) => here.filter((m) => m.why === w).length, late = here.filter((m) => m.late).length;
    if (!n) return '';
    if (went && !bad && !late) return `${this._actLeft({ unjudged: n, execd: count('name'), under: count('under'), later: count('new') })} — ${when}`;
    const not = [...(bad ? [`${bad} of ${n} named by an entry that could not be read`] : []), ...(late ? [`${late} of ${n} not read in time`] : [])].join(', ');
    return `; ${n} process${n === 1 ? '' : 'es'} it had listed ${late === n ? 'may still run' : `still run${n === 1 ? 's' : ''}`}${not ? ` (${not})` : ''}`;
  }
  /** …what it found, in the words of the row (`left`: '' — nothing stands) and of the run's own log, which a kill the restart met never wrote;
   *  `again`: its end, of a run a start had met standing — its log has the line already; `reaps`: its scope is cleared after this look */
  _killFound(job, run, k, { stands = false, again = false, reaps = false } = {}) {
    const l = this._killLook(k), n = l.here.length + l.bad, went = k.went === true, fresh = l.here.filter((m) => m.why === 'new').length;
    const why = this._killWhy(job, k), what = !went ? 'VibeSpace restarted before its kill was known to have gone' : typeof k.what === 'string' && k.what ? k.what : 'its kill went';
    const left = l.unread ? '; what it left is not known (its record could not be read): it may still run' : this._killLeftWords(l.here, l.bad, went, again ? 'counted at its end' : 'seen when VibeSpace started again');
    const asked = Array.isArray(k.left) ? k.left.length : 0, scope = stands ? null : this._runScope(job, run);
    if (!again && (asked || l.unread || !went || stands)) {
      const late = l.here.filter((m) => m.late).length, seen = l.here.filter((m) => !m.late), names = seen.slice(0, 8).map((m) => `${PI.commOf(m.pid) || 'process'} ${m.pid}`).join(', ') + (seen.length > 8 ? ` and ${seen.length - 8} more` : '');
      const found = l.unread ? 'what it left is not known (its record could not be read): it may still run' : `it had named ${asked} process${asked === 1 ? '' : 'es'}: ${!n ? `none still ${asked === 1 ? 'runs' : 'run'}` : `${n} still run${n === 1 ? 's' : ''}${fresh ? ' (what they started since among them)' : ''}${names ? ` — ${names}` : ''}${l.bad ? ` (${l.bad} named by an entry that could not be read)` : ''}${late ? ` (${late} not read in the time a start gives this look: counted as left)` : ''}`}`;
      const line = `VibeSpace restarted before this kill was settled (${why})${went ? '' : ' — it is not known to have gone'} — ${stands ? 'at this start its wrapper still stands; ' : ''}${found}${l.cut ? ' — not all of it was looked at: more may be left' : ''}. This look ended nothing${reaps && scope && scope.dir ? ' (the scope of an ended run is cleared after it, as ever)' : ''}${l.here.length ? ': what is left can be ended by hand, by its number, if it is yours and no VibeSpace hub' : ''}`;
      this._runLogLine(this._runLogFile(job, run), `[jobs] stop: ${line}`);
      this.d.log(`[jobs] ${job.id}: a kill the last hub did not see the end of — ${stands ? 'its wrapper still stands; ' : ''}${l.unread ? 'its record could not be read' : `it had named ${asked}, standing now: ${n}`} (its run's own log says which); this look ended nothing`);
    }
    if (scope && l.here.length && left) run._killSeen = { left, here: l.here, bad: l.bad, went, boot: k.boot };   // memory alone: what the scope's clearing leaves of them is counted anew (_killReaped)
    return { here: l.here, left, n, unread: l.unread, words: `${left ? 'not stopped whole' : went ? 'stopped by force' : 'ended'}: ${why} — ${what}${left}` };
  }
  /** …its scope cleared since, or read empty (an ended run's reap is done): the row's count made anew */
  _killReaped(job, run) {
    const w = run && run._killSeen; if (!w) return;
    delete run._killSeen;
    const here = w.here.filter((m) => this._killHere(m, w.boot)).map(({ late, ...m }) => m);
    if (here.length !== w.here.length || w.here.some((m) => m.late)) this._leftSwap(job, run, w.left, this._killLeftWords(here, w.bad, w.went, 'seen when its scope was cleared'), w.went ? undefined : 'ended');
  }
  /** THE START, a run whose end was judged before the hub went: its row says what stands now, never «for now» */
  _killAtStart(job) {
    if (this.readOnly) return false;
    let any = false;
    for (const run of job.runs || []) {
      const k = run && run.endedAt ? this._killWas(run) : null;
      if (!k) continue;
      const f = this._killFound(job, run, k);
      if (run.forced) this._leftSwap(job, run, typeof k.said === 'string' ? k.said : '', f.left, k.went === true ? undefined : 'ended'); else if (f.left) run.forced = M.clip(f.words, 400);
      delete run.killRec; any = true;
    }
    return any;
  }
  /** …a run not judged yet, at its judge: whose end it was. THEIRS where the signal went, where nothing recorded another end, or where the end is a
   *  SIGKILL's or a stop's by its own record — else it ended by itself, or for want of memory: judged as it ended. A run that STOOD and whose kill
   *  is not known to have gone RAN ON, and its owner was told so: its end is its own (_bootNoExit says one thing more there), but for a kill's or a
   *  HEARD stop's by its own record, or one that left no record (a wrapper leaves none only where it was killed), where a person's stop was asked —
   *  that kill had gone after all, its answer lost with the hub. What a later life sent it goes first. → { by, words, tell } | null */
  _killJudged(job, run, exit) {
    const k = this._killWas(run);
    if (!k) return null;
    this._killDrop(run);
    const stood = k.stood === true, went = k.went === true, end = exit && (exit.code != null || exit.signal) ? exit : null;
    const starved = !!(exit && exit.memory && M.MEMORY_CAUSES.includes(exit.memory.cause)), byStop = !!end && !!end.stop && !this._endedItself(end) && (!stood || this._stopHeard(end));   // r16884: never a stop its main had ended before, nor, on a run that ran on, one nobody heard
    const ended = byStop || (!!end && !starved && (end.signal === 'SIGKILL' || end.code === 137));
    const persons = ['force', 'stop'].includes(k.by), later = job._stopRequested || (!persons && run.softBy === 'stop') || (!went && (!persons || job._timedOut || job._untilHit || ['limit', 'until'].includes(run.softBy)));
    if (stood && later) return null;
    if (!(went || !end || ended)) return null;
    const by = ['force', 'limit', 'until'].includes(k.by) ? k.by : 'stop', f = this._killFound(job, run, k, { again: stood, reaps: !(exit && (exit.scopeEmpty === true || (exit.left && exit.left.kept))) });
    const who = by === 'force' ? this._killWhy(job, k) : k.by !== 'stop' ? 'VibeSpace was ending it' : went ? 'it was asked to stop, and it was killed at the end of its grace' : 'it was asked to stop';
    return { by, words: f.words, tell: by === 'limit' || by === 'until' ? null : `${went ? 'stopped' : 'ended'}: ${who} (VibeSpace restarted meanwhile)${f.unread ? '; what it left may still run' : f.n ? `; ${f.n} process${f.n === 1 ? '' : 'es'} it started still run${f.n === 1 ? 's' : ''}: see its log` : ''}` };
  }
  /** …a start's word of a kill, on the row's own list */
  _killSays(job, what) {
    this._touch(job, { what });
  }
  /** …a run whose wrapper STANDS: the kill did not go, or has not ended it yet. Said once — on its row, in its log, to its owner — and never done
   *  again by a start: a person's press is. Its record stays till its end, whichever start meets it. A limit or a marker whose signal had not gone
   *  is this life's to judge again, as ever */
  _killStands(job, run) {
    const k = this._killWas(run);
    if (!k || this.readOnly || k.stood) return;
    const went = k.went === true, own = k.by !== 'limit' && k.by !== 'until';
    if (!went && !own) { delete run.killRec; this._save(); return; }
    delete run.softBy;   // it stood: a stop's signal noted from here on is a later one
    const f = this._killFound(job, run, k, { stands: true }), why = this._killWhy(job, k);
    const what = `not stopped whole: ${why} — ${went ? `its kill went, and its wrapper still stood when VibeSpace restarted${own ? ': stop it again if it stays' : ''}` : 'VibeSpace restarted before its kill was known to have gone, and it still runs: stop it again'}`;
    run.killRec = Object.assign(k, { stood: true, said: '' }, f.unread ? {} : { left: [...f.here.map((m) => [m.pid, m.starttime, m.why]), ...k.left.filter((e) => !(Array.isArray(e) && Number.isInteger(e[0]) && e[0] > 1 && Number(e[1]) > 0))] });
    run.forced = what;
    this._killSays(job, what);
    this._save();
    if (!went && job.kind === 'task') this._notifyOwner(job, { what: `NOT stopped: ${k.by === 'force' ? why : k.by === 'stop' ? 'it was asked to stop' : 'VibeSpace was ending it'}, but VibeSpace restarted before its kill was known to have gone — it still runs`, noWake: true });
  }
  /** B-c134 A STOP ENDS THE WHOLE TREE IT STARTED — where the wrapper cannot: a FORCE stop and the ladder's kill step SIGKILL it (its
   *  own stop step, which ends its tree through its one table, never runs). The tree under the wrapper read FIRST (PI.treeOf — the
   *  tree's own cost, procfs, bounded), each member SIGKILLed by identity (pid + start at the act), said in the log; then the caller's
   *  SIGKILL of the group / the scope, in the same tick. A SIGTERM is never sent here (the wrapper's stop step delivers a stop's). */
  _killTree(job, stamp, opts = {}) {   // B-6eab: the act's tree, waited for by a suite (markWalksSettled) like the walk it starts
    const p = this._killTreeAct(job, stamp, opts);
    (this._markWalks || (this._markWalks = new Set())).add(p); p.finally(() => this._markWalks.delete(p)).catch(() => { });
    return p;
  }
  async _killTreeAct(job, stamp, { group = false, at = now(), run = null, act = null } = {}) {
    const by = this._askBy(at);   // B-6eab (c): the act's ONE bound, counted from its start
    const run0 = run || (job.runs && job.runs[job.runs.length - 1]);   // the follow's K6 (主开发 r11626): the act's OWN run, read before any await
    const asked = { n: 0, from: monoNow(), end: 0 }, until = asked.from + Math.max(0, by - now()), room = () => until - monoNow();   // B-54fd: how often and for how long this act asked — its words are made of it — and what is left of that bound, on the monotonic clock (a stepped wall clock never lengthens it)
    const t = PI.treeOf([Number(stamp.pid)], { since: Number(stamp.starttime) || 0 }), listed = new Map(t.map((m) => [m.pid, m]));
    // B-25a2's round (主开发 r9010 (e)): THE SAME RULE AS THE WRAPPER's — a member is judged by THIS listing: a hub of this checkout by its
    // shape (started inside the job, standing) and every member LISTED under one are no stop's, never killed here (the fresh chain, the
    // engine's hub test, a second keep); a hub in the job's group makes the group's kill go member by member (the caller's word)
    // B-6eab (主开发 r11363): the SHAPE each member is judged by is read OFF the hub's loop (_askShapes: the walk's child), kept by number
    // and start — judged first with what is kept; what was not, asked within the act's bound and judged again. A member whose shape (or a
    // parent's) is still unread is HELD — never killed blind — and said; `sure` (unread as no hub) tells the held hub's from the unjudged
    // the follow's K4 (主开发 r11626): a listed process whose number is now ANOTHER process (its start differs) has ended — never held for
    // the stranger's unknown shape
    const startNow = new Map(), same = (q) => { if (!startNow.has(q.pid)) startNow.set(q.pid, PI.starttimeOf(q.pid)); return startNow.get(q.pid) === q.starttime; };
    const judge = (unknownAs) => {
      const isHubM = this._hubShapeRoot({ unknownAs }), hubT = this._hubTest(Number(stamp.pid), { unknownAs });
      const heldOf = (m) => { if (!same(m)) return false; for (let q = m, hop = 0; q && hop < 64 && same(q); q = listed.get(q.ppid), hop++) if (isHubM(q.pid)) return true; return hubT(m.pid); };
      return { held: new Set(t.filter(heldOf).map((m) => m.pid)), unknown: new Set([...(isHubM.unknown || []), ...(hubT.unknown || [])]) };
    };
    let safe = judge(true);
    if (safe.unknown.size) { await this._askShapes([...safe.unknown], by, asked); startNow.clear(); safe = judge(true); }
    asked.end = monoNow();
    if (act) act.askEnd = now();   // the follow (主开发 r11626): the act's own record of where its asks ended — what its bound is judged by
    const sure = judge(false), held = safe.held;
    // the follow's K3 (主开发 r11626, law 1: a group's signal only where every member is judged): the stat lines read AGAIN right before
    // the signals (the caller's group SIGKILL goes in this same turn) — a member born in the group during the ask was not judged: the
    // group's signal goes to the leader alone, and the run's mark walk below judges what it finds (the next pass)
    const judgedK = new Set(t.map((m) => `${m.pid}:${m.starttime}`)), commAt = new Map(t.map((m) => [`${m.pid}:${m.starttime}`, m.comm]));
    const fresh = PI.treeOf([Number(stamp.pid)], { since: Number(stamp.starttime) || 0 });
    const born = fresh.filter((m) => m.pid !== Number(stamp.pid) && !judgedK.has(`${m.pid}:${m.starttime}`));
    // 主开发 r11636: a member judged that then EXEC'd (its number and start kept — nothing above sees it) shows a NEW PROGRAM NAME in the
    // same read: not judged — held (never signalled), its kept shape dropped (asked again at the next pass), said
    const execd = fresh.filter((m) => { const k = `${m.pid}:${m.starttime}`; return judgedK.has(k) && !held.has(m.pid) && commAt.get(k) !== m.comm; });
    for (const m of execd) { held.add(m.pid); if (this._shapes) this._shapes.delete(`${m.pid}:${m.starttime}`); }
    // B-54fd (主开发 r16510): WHAT THIS PASS COULD NOT JUDGE IS ASKED ABOUT AGAIN, inside the act's one bound — never by holding this pass: what is
    // judged is signalled now, as before; each one left (unread, under one that is unread, or another program since its judge) is kept by number
    // and start, and `_askLeft` ends it once it is judged. No time for a further ask: left, said, as before
    const root = Number(stamp.pid), since = Number(stamp.starttime) || 0, gone = new Set(execd.map((m) => m.pid)), count = (l) => ({ asking: 0, unjudged: l.length, execd: l.filter((m) => m.why === 'name').length, under: l.filter((m) => m.why === 'under').length, later: l.filter((m) => m.why === 'new').length });
    const first = [...t.filter((m) => held.has(m.pid) && !sure.held.has(m.pid) && !gone.has(m.pid)).map((m) => ({ ...m, why: this._whyLeft(m, safe.unknown) })), ...execd.map((m) => ({ ...m, why: 'name' }))].filter((m) => m.pid !== root);
    this._killLeft(run0, first);   // B-dc30: saved in this turn, beside the signals (_killAnswered)
    const bornInGroup = born.filter((m) => m.pgid === Number(stamp.pid)).length;
    const secondCut = !!fresh.cut && !t.cut;   // r11921 (R3): a second listing cut by its bound where the first was whole — a member not judged
    const hubInGroup = t.some((m) => held.has(m.pid) && m.pgid === Number(stamp.pid)) || bornInGroup > 0 || secondCut;   // the caller's group SIGKILL goes to the leader alone
    const tree = (group || hubInGroup ? t : t.filter((m) => m.pgid !== Number(stamp.pid))).filter((m) => !held.has(m.pid));   // the group dies with the group's SIGKILL — B-2c5c: unless a held one is in it (then the group's members too, the held pruned)
    const killed = [], refused = [];
    let unjudged = 0;
    for (const m of tree) { const r = PI.signalIdentity(m, 'SIGKILL', { what: `job ${job.id}'s tree` }); if (r.ok) killed.push(m.comm); else if (r.why === 'not-ours') refused.push(m.comm); else if (r.why !== 'gone' && r.why !== 'stale' && r.why !== 'pid-recycled') unjudged++; }   // a recycled pid: that member had ended
    // B-7ca1 (the group rung — no scope: a container, a pod): what carries THIS RUN's mark outside its group and outside the tree read
    // now — a child that made its own group (setsid, the timeout program) and was re-parented before the stop — ends too, by identity (a
    // bounded scan, its cut said). Its read: the RUN's mark (an earlier run's leftover, and what it forks, carries the job's only); never
    // on a scope's rung (its scope ends its own; what left the scope is not this row's); never the wrapper (the caller's signal), a hub
    // started inside the job (B-2c5c) or what another stop keeps out (holders, other jobs' wrappers)
    const inTree = judgedK, sc = run0 ? this._runScope(job, run0) : null;
    const marks = !!(run0 && run0.startedAt) && !(sc && sc.dir), ko = marks ? new Set((PI.keptOut([]) || []).map((x) => Number(Array.isArray(x) ? x[0] : x))) : null;
    // B-54fd: the act's record (_kin), out of the two listings read above — made only where something is left or a mark is walked, and after the signals; what
    // this pass judged and ends is known by it. Then what it left is asked about again
    const kin = first.length || marks ? this._kin([root]) : null;
    if (kin) { kin.note(t); kin.note(fresh); for (const m of t) if (!held.has(m.pid)) kin.settle(`${m.pid}:${m.starttime}`, m.comm, same(m)); }
    const more = first.length && this._shapePause(0, room()) ? this._askLeft({ job, left: first, until, asked, kin, since, wrapper: root, act, deep: true }) : null;
    if (act && more) { act.asking = first.length; more.then((x) => { act.asking = 0; this._killLeft(run0, x.left); this._actCount(job, act, count(x.left)); }).catch((e) => this.d.log(`[jobs] ${job.id}: what its forced end left could not be counted anew (${(e && (e.code || e.name)) || 'error'})`)); }   // its tree's count, before the mark walk's answer
    // B-d8f4 (9), 主开发 r1745: the walk for what carries the run's mark runs OFF the hub's main thread (a child through the starter —
    // _walkMarked); what it finds ends when it answers. The press, the grace's timer and the tick that asked never wait on it: the
    // tree above is ended NOW, and nothing but this stop waits for the walk
    const n = killed.length;
    const finish = async (marked) => {   // the mark's kill and the stop's line: when the walk answers (none asked: at once, as before)
    const mscan = marked.scan || {}, ww = PI.walkWords(mscan);   // r4324: the walk's words from the ONE builder
    let escaped = 0;
    const leftE = [], byMark = new Set(), hubsM = new Set(), askedE = { n: 1, from: markAt, end: monoNow() }, keyOf = (m) => `${m.pid}:${m.starttime}`;   // B-54fd: the walk itself read its rows' shapes — the mark's first ask
    // B-6eab: judged by the shapes the walk itself read for its rows and their chains (kept as it answered) — off the loop
    const w0 = marks ? this._runWrapper(job, run0) : 0, hubs = this._hubTest(w0, { unknownAs: true }), hubsU = this._hubTest(w0, { unknownAs: false });
    // B-54fd: …and by who STOOD above each — at the walk (its rows' parents and the chains it read), at any listing of this act: the first pass's, and those
    // of the asking that runs beside this walk. One of them ended unread, or the row's own last reading is «not read» ⇒ held here as it is there, never judged
    // by the chain it was left with
    let known = null;
    if (marked.length) { kin.stop.add(w0); kin.heard(marked.shapes, marked.turn, marked.askedAt); kin.note([...marked, ...(marked.shapes || []).map((x) => ({ pid: x.pid, starttime: x.start, ppid: x.ppid || 0 }))]); known = kin.known(); }
    for (const id of marked) {
      if (id.pid === Number(stamp.pid) || inTree.has(`${id.pid}:${id.starttime}`) || (!(group || hubInGroup) && PI.pgidOf(id.pid) === Number(stamp.pid)) || ko.has(id.pid)) continue;   // r9097 (1): a hub in the group ⇒ no group signal goes — its members are this walk's (the hub's own spared by hubs)   // the group's own die with the group's SIGKILL — unless the hub is in it (never signalled: each one here)
      const up = hubs(id.pid), stood = kin.above(keyOf(id));
      if (up && hubsU(id.pid)) continue;   // a hub's (B-2c5c)
      if ([keyOf(id), ...stood].some(kin.hub)) { if (this._standing(id)) hubsM.add(keyOf(id)); continue; }   // read as one in this act, whatever a walk begun earlier had read
      if (up || kin.unread(keyOf(id)) || !stood.every(known)) { if (this._standing(id)) leftE.push({ pid: id.pid, starttime: id.starttime, bootId: id.bootId, comm: PI.commOf(id.pid), why: up ? this._whyLeft(id, hubs.unknown) : kin.unread(keyOf(id)) ? 'unread' : 'under' }); continue; }   // not judged: never killed blind   // the follow's K4: a held row whose number is now another process (its start moved, or none) has ENDED — gone, never «left running»
      const r = PI.signalIdentity(id, 'SIGKILL', { what: `job ${job.id}'s mark` }); if (r.ok) { escaped++; byMark.add(keyOf(id)); kin.settle(keyOf(id), PI.commOf(id.pid)); } else if (r.why === 'not-ours') refused.push(`pid ${id.pid}`); else if (r.why !== 'gone' && r.why !== 'stale' && r.why !== 'pid-recycled') unjudged++;
    }
    // B-54fd: the mark's own left are asked about again too (themselves alone: what carries the mark), beside the tree's; then the line, once — each
    // process counted once, whichever of the two met it
    if (act) act.markOut = leftE.length > 0;
    if (leftE.length) { this._killLeft(run0, leftE, true); this._killKept(run0); }   // B-dc30: the mark's own left are out too
    const none = { left: [], ended: [], refused: [], hubs: new Set(), odd: new Set(), cut: false };
    const [tr, mr] = more || (leftE.length && this._shapePause(0, room())) ? await Promise.all([more || { ...none, left: first }, leftE.length ? this._askLeft({ job, left: leftE, until, asked: askedE, kin, since, wrapper: w0 }) : none]) : [{ ...none, left: first }, { ...none, left: leftE }];
    const acted = new Set([tr, mr].flatMap((x) => [...x.ended, ...x.refused].map((e) => e.key)).concat([...byMark]));   // ended by the asking or by the walk, or refused to the asking: neither left nor spared
    const asHub = [...tr.left, ...mr.left].filter((m) => !acted.has(keyOf(m)) && this._standing(m) && [keyOf(m), ...kin.above(keyOf(m))].some(kin.hub)).map(keyOf);   // left by the asking, and read as a hub's since (the walk's answer came after it)
    const over = new Set([...acted, ...[tr, mr].flatMap((x) => [...x.hubs, ...x.odd]), ...hubsM, ...asHub]), still = (m) => !over.has(keyOf(m)) && !!this._standing(m), leftT = tr.left.filter(still).map((m) => (m.why === 'new' && mr.left.find((x) => keyOf(x) === keyOf(m))) || m), inT = new Set(leftT.map(keyOf)), leftM = mr.left.filter((m) => still(m) && !inT.has(keyOf(m)));   // what is said left stands now: the one answer may be seconds older than the other; one the tree's asking saw after its last ask, and the mark's walk or asking asked about, is said by what that one read
    const later = [...new Map([...tr.ended, ...mr.ended].filter((e) => !byMark.has(e.key)).map((e) => [e.key, e.comm])).values()], hubsL = new Set([...sure.held, ...[...tr.hubs, ...mr.hubs, ...hubsM, ...asHub].filter((k) => !acted.has(k)).map((k) => Number(k.split(':')[0]))]).size;
    refused.push(...new Map([...tr.refused, ...mr.refused].map((e) => [e.key, e.comm])).values()); unjudged += new Set([...tr.odd, ...mr.odd]).size;
    // B-c134 cure (MUST B): said where the person reads — the job's OWN log (a force stop's wrapper is dead: nobody else writes it),
    // a refused signal named, a cut walk said; and in the hub's log as before
    const es = (k) => (k === 1 ? '' : 'es'), what = [...(n ? [`${n} process${es(n)} it started outside its group (${[...new Set(killed)].join(', ') || '—'})`] : []), ...(escaped ? [`${escaped} process${es(escaped)} carrying its run's mark outside its group (re-parented)`] : [])], line = `its forced end${what.length ? ` killed ${what.join(' and ')}` : ''}`   // B-d8f4 (主开发 r902): nothing killed never opens with «killed 0»
      + (later.length ? `; then ended ${later.length} process${es(later.length)} it could judge only when asked again (${[...new Set(later)].filter(Boolean).join(', ') || '—'})` : '')   // B-54fd
      + (refused.length ? `; could not end ${refused.length} (${[...new Set(refused)].join(', ')}: not ours to signal)` : '') + (unjudged ? `; ${unjudged} could not be judged (its identity unreadable): not signalled` : '') + (t.cut || tr.cut || mr.cut ? ' — its tree was read only in part: what it started may be left' : '') + (mscan.cut ? ` — its mark's scan read ${mscan.scanned} of ${mscan.total} processes: what left its group may be left` : '') + (mscan.unread ? ` — its mark's scan could not list the processes (${mscan.unread}): what left its group may be left` : '')   // B-d8f4 (10, its read's S1: the errno, never a guess at the machine)
      + (ww.unread ? ` — its mark could not be read in ${ww.unread}: what carries its mark there may be left` : '')   // B-d8f4 (主开发 r2215): a still-unread member SAID here too, in the clear's words
      + (ww.stillEnding ? ` — ${ww.stillEnding}` : '')   // r4302: an ENDING process by its true word — never «could not be read», never silently
      + (hubsL ? `; left alone ${hubsL} process${es(hubsL)}: a VibeSpace hub started inside the job and what it runs` : '')   // r9010 (e)
      + (leftT.length ? this._leftWords(leftT, asked) : '') + (leftM.length ? this._leftWords(leftM, askedE, ' carrying its run\'s mark') : '') + (leftT.length || leftM.length ? ' — what is left can be ended by hand, by its number, if it is yours and no VibeSpace hub' : '')   // B-6eab (主开发 r11363 (b)), 主开发 r11636 · B-54fd (4): how many, by how many asks in how long, which, and each by its own reason
      + (marked.ended ? ` — ${require('./server/marked-walk.js').endedWords(marked.ended)}: what left its group may be left` : '');   // B-d8f4 (9): an ended walk SAID, the stop going on with what it found
    if (n || escaped || hubsL || later.length || leftT.length || leftM.length || refused.length || unjudged || t.cut || tr.cut || mr.cut || mscan.cut || mscan.unread || ww.ours > 0 || ww.ending > 0 || marked.ended) { this.d.log(`[jobs] ${job.id}: ${line}`); this._runLogLine(this._runLogFile(job, run0), `[jobs] stop: ${line}`); }
    this._killLeft(run0, leftT); this._killLeft(run0, leftM, true); this._killKept(run0);
    if (act) act.marked(count([...leftT, ...leftM]));   // the follow's K4: what it could not judge reaches the run's row and the reply, not the log alone
    return n + escaped + later.length;
    };
    if (act && (marks || more)) { act.walkSent = true; act.markOut = marks; }   // r11921 (S5): its mark walk exists from here
    const markAt = monoNow(), c1 = count(first);
    const done = marks ? this._walkMarked({ mark: `VIBESPACE_JOB_RUN=${job.id}:${run0.startedAt}`, since: Number(stamp.starttime) || 0, shapes: true, stop: process.pid }).then(finish) : Promise.resolve(finish([]));   // B-6eab: its rows' shapes read by the same walk
    if (act) done.then(() => { }, () => { }).then(() => act.marked());   // a walk that could not be acted on still ends the act's wait (said in the log)
    (this._markWalks || (this._markWalks = new Set())).add(done); done.finally(() => this._markWalks.delete(done)).catch((e) => { try { this.d.log(`[jobs] ${job.id}: its forced end's walk answered but could not be acted on (${(e && e.message) || e}) — what carries its run's mark may be left`); } catch { } });   // a suite's wait (markWalksSettled)
    return { n, hubInGroup, held: sure.held.size, unjudged: c1.unjudged, ...(more ? { asking: 1 } : {}), ...(bornInGroup ? { born: bornInGroup } : {}), ...(c1.execd ? { execd: c1.execd } : {}), ...(c1.under ? { under: c1.under } : {}) };   // the tree's act (the caller's group SIGKILL follows); the mark's when its walk answers
  }
  /** B-d8f4 (9), 主开发 r1745: what carries a job's mark — walked OFF the hub's main thread and off the shared file threadpool
   *  (src/server/marked-walk.js: ONE child through the starter running proc-identity's membersOf itself — the same laws: the cut said,
   *  newest first, a D-state process never read; ended at a deadline). Its rows (pids, start times and parents only — 主开发 r8131 (l)) are identities again here,
   *  this machine's boot id added; `.scan` and `.ended` ride the array as membersOf's `.scan` did. `this.d.markWalk` is a suite's seam */
  _walkMarked(opts, { seam: seamName = 'markWalk' } = {}) {   // B-6eab: a shape ask has its own seam (`d.shapeWalk`) — a suite holding the mark walk holds no shape read
    const seam = (this.d && this.d[seamName]) || {}, boot = PI.bootIdOf(), askedAt = now(), turn = (this._walkTurns = (this._walkTurns || 0) + 1);   // r11921 (S2): a shape's time is its ask's start; B-54fd: `turn`, the walks in the order they were started
    return require('./server/marked-walk.js').walkMarked({ ...opts, ...seam }).then((w) => { if (w.shapes) this._keepShapes(w.shapes, askedAt, turn); const rows = w.rows.map((r) => ({ pid: r.pid, starttime: r.starttime, bootId: boot, ...(r.ppid ? { ppid: r.ppid } : {}) })); rows.scan = w.scan; rows.ended = w.ended; rows.shapes = w.shapes || null; rows.turn = turn; rows.askedAt = askedAt; return rows; });   // B-6eab: the shapes it read, kept
  }
  /** a suite's wait: every forced end's mark walk answered and acted on */
  markWalksSettled() { const round = (k) => (k < 8 && this._markWalks && this._markWalks.size ? Promise.all([...this._markWalks]).then(() => round(k + 1)) : Promise.resolve()); return round(0); }   // B-6eab: an act's walk starts after the act's own ask — waited for too
  /** B-c134 cure: the latest run's own log file (the path alone) */
  _runLogFile(job, own = null) {   // `own` (B-54fd): an act's own run — a run started meanwhile never takes its line
    const run = own || (job.runs && job.runs[job.runs.length - 1]);
    return run ? run.log || path.join(this._ctlDir(job, run.startedAt), 'current.log') : null;
  }
  /** B-c134 cure: one line into a run's own log (off the loop, appended — the wrapper's lines and ours, in order); the words are the
   *  stop's own (counts, kernel process names), never a record's */
  _runLogLine(file, text) {
    if (!file) return;
    // r3888 (law 3 of r3735, for the engine's own lines): ONE ordered road a run's log — each append starts after the one before it has
    // landed (two separate appends could land out of order: a force stop's two sentences were read in the reverse order)
    const road = this._runLogRoad || (this._runLogRoad = new Map());
    const next = (road.get(file) || Promise.resolve()).then(() => fs.promises.appendFile(file, `\n${text}\n`)).catch(() => { });
    road.set(file, next);
    next.then(() => { if (road.get(file) === next) road.delete(file); });   // (a run's road ends with its last line: nothing kept)
  }
  /** B-c134 cure (MUST A): the wrappers this engine holds — each live job's, by the pid it spawned or adopted — kept out of every
   *  stop's walk but their own job's (a recycled pid only makes a stop end less) */
  _wrappersHeld() {
    const out = [];
    for (const j of this.jobs.values()) if (j && j.proc && Number(j.proc.pid) > 1 && WRAPPER_HELD.has(j.state)) out.push([Number(j.proc.pid), 0]);
    return out;
  }
  // A STOP ENDS THE JOB (lane jobs-memory-bound, acceptance round 4): on the cgroup rung the job's group is its SCOPE — every
  // process it started, in its process group or not, and whether or not its wrapper still lives (the base killed nothing once
  // the wrapper was gone: a job its holder left behind kept its ports and met the next start). The scope is named by its run's
  // own bound.json (the run's start time is in the unit's name — never another run's), and killed by the KERNEL's own
  // cgroup.kill, kernel 5.14+: every process of the cgroup at once, no pid read then signalled, and no process started here — this
  // file starts exactly one, the vetted job (test-job-model's ONE DOOR).
  /** the scope a run's job lives in — {unit, dir} — or null (another rung, or no proof yet) */
  _runScope(job, run) {
    // 主开发 r9287 (B-574d unit 1 (3)): NOT READ IS NEVER «NO SCOPE» — a bound record that could not be read (or is torn: a wrapper of
    // an older release, or a failed read) answers {unread} with no unit or folder: its callers defer (no «nothing to reap», no clear
    // judged on it); the roads that only kill take it for the group's, as a scope with no folder
    const ba = run ? this._ctlAnswer(job, run, 'bound.json') : null;
    if (ba && (ba.state === 'unreadable' || ba.state === 'corrupt')) return { unread: true, why: ba.state === 'corrupt' ? 'torn' : (ba.code || 'unreadable'), unit: '', dir: '', cg: '' };
    const b = ba && ba.state === 'data' ? ba.value : null;
    if (!b || b.by !== 'cgroup' || !/^[A-Za-z0-9_.@-]{1,200}\.scope$/.test(String(b.unit || ''))) return null;
    const cg = typeof b.cgroup === 'string' && /^\/[A-Za-z0-9_.@/-]+$/.test(b.cgroup) && !b.cgroup.includes('..') && b.cgroup.endsWith(`/${b.unit}`) ? b.cgroup : '';
    return { unit: b.unit, dir: cg ? path.join(this.d.cgroupRoot || '/sys/fs/cgroup', cg) : '', cg }; // cgroupRoot: a fast suite's fake tree only
  }
  /** SIGKILL to every process of a scope (its cgroup.kill, opened O_WRONLY — never created). Round 6: TWO OUTCOMES, TWO WORDS —
   *  'killed'; 'gone' (nothing there to kill: the scope is gone, or empty); 'nokill' (the scope still holds processes and has no
   *  cgroup.kill — a kernel before 5.14); 'refused' (another error); 'unread' (its read did not answer) — round 5 said «no
   *  cgroup.kill» for a scope that was merely gone */
  async _killScope(scope, out = {}, wrapper = 0, listed = undefined, { ended = false } = {}) {
    if (!scope || !scope.dir) return 'gone';
    const at = now();   // B-6eab (c): this kill's ONE bound counts from here
    // B-2c5c: a scope that holds THIS hub (started by hand inside the job) is never killed WHOLE — its cgroup.kill would end the hub
    // and everything it runs: the job's own processes are killed one by one instead ('hub'), the hub's left alone
    if (await this._hubInScope(scope)) { out.thisHub = true; return this._killAroundHub(scope, out, wrapper); }   // B-6eab's follow (主开发 r11673): this hub stands in the scope — a fact the drop words read
    // 主开发 r9097, THE TEST LIVES AT THE WRITER: before its cgroup.kill this function reads the scope's OWN listing — the caller's of the same
    // pass (the reap's: one read a pass), else its own — for a hub of this checkout by its SHAPE and what runs under one (each member's
    // parent read within the listing): one inside ⇒ the job's processes one by one around it ('hub'); a listing that cannot be read ⇒ no
    // kill written ('unread', said by the caller, retried) — no caller decides, no fact is carried from call to call
    const listing = listed !== undefined ? listed : await this._scopeProcs(scope), since = this._unreadMark(scope, listing);
    if (listing === null) {
      // 主开发 r9134, NOT READ IS NEVER YES FOR GOOD, AND NEVER NO AT ONCE: no kill at once — said, read again at every pass; an ENDED run's
      // scope still unread UNREAD_KILL_MS past its first unread pass is killed all the same, said with its own reason (whatever it held
      // ended, a hub the job started among it if there was one) — a person's stop is never left for ever because a list would not read
      const unreadMs = now() - since.get(scope.unit);
      if (!ended || unreadMs < (this.d.unreadKillMs ?? UNREAD_KILL_MS)) { out.code = `its list ${this._listWords(scope)}`; return 'unread'; }
      out.blindAfter = Math.round(unreadMs / 1000);
    } else {
      // B-6eab (主开发 r11363): the shapes its listing needs are asked OFF the loop first (within this kill's bound); a member still unread
      // ⇒ never the scope's kill whole: around it, one by one — the unread held (never killed blind), said, asked again at the next pass
      const held = await this._shapeHeldIn(listing, this._askBy(at));
      if (held) { if (held === 'hub') out.shaped = true; else out.unshaped = true; return this._killAroundHub(scope, out, wrapper, at); }
      // the follow's K3 (主开发 r11626, law 1): the scope read AGAIN right before its kill — a member born during the ask was not judged:
      // never the kill whole, around it one by one (each pass judges what it reads; the reap's next pass after it)
      const again = await this._scopeProcs(scope, Math.max(1, this._askBy(at) - now()));   // r11921 (S4): what is left of the act's bound
      if (again === null) { out.code = `its list ${this._listWords(scope)}`; return 'unread'; }
      const was = new Set(listing.map(Number)), born = again.filter((p) => !was.has(Number(p))).length;
      if (born) { out.born = born; return this._killAroundHub(scope, out, wrapper, at); }
    }
    const err = await fs.promises.writeFile(path.join(scope.dir, 'cgroup.kill'), '1', { flag: fs.constants.O_WRONLY }).then(() => null, (e) => e || {});
    if (!err) { since.delete(scope.unit); return 'killed'; }
    out.code = err.code || 'an error'; // round 7: a refused kill says its errno
    const pids = await this._scopeProcs(scope);
    return pids === null ? 'unread' : !pids.length ? 'gone' : err.code === 'ENOENT' ? 'nokill' : 'refused';
  }
  /** B-2c5c: a process of THIS hub — the hub itself or under it by the parent chain (a hub started by hand inside a job: the job's scope,
   *  group and mark hold the hub and what it runs) — never a stop's to end */
  _hubsOwn(pid, wrapper = 0) {
    const p = Number(pid), isRoot = arguments.length > 2 && typeof arguments[2] === 'function' ? arguments[2] : null;   // r9010 (e): _hubTest's shape root (_hubShapeRoot)
    if (p === process.pid) return true;
    // its read r1 (M1): the walk ends at THE JOB'S OWN wrapper — the hub spawned it, so past it every job process reads as the hub's.
    // Its read r2 (R1): only that one — once the hub runs INSIDE a job, every wrapper it spawns later sits in that job's scope; another
    // job's wrapper is the hub's (its chain reaches the hub first), never this job's. No wrapper known: every held one (r1's form)
    const stop = Number(wrapper) > 1 ? new Set([Number(wrapper)]) : new Set(this._wrappersHeld().map(([w]) => w));
    return PI.keptByChain(p, this._hubKeep || (this._hubKeep = new Map([[process.pid, 0]])), { stop, ...(isRoot ? { isRoot } : {}) });   // r9010 (e): `isRoot` — a hub of this checkout by its shape, started inside the job
  }
  /** B-2c5c r2: the wrapper pid a run's pid.json names (0 when none) — the stop of its hub test */
  _runWrapper(job, run) { const s = run ? this._ctlJson(job, run, 'pid.json') : null; return Number(s && s.pid) || 0; }
  /** B-2c5c, round wwa7r2uc1 (THE MAIN DOOR): this hub IS the run's main process — VibeSpace started AS the job (a restart run as a
   *  Background Work job: its command became this hub, its wrapper our parent). No stop of that job is the engine's to make: it would end
   *  the VibeSpace everyone uses. Proven, never guessed: our parent is the run's wrapper by its stamp (pid, start, boot — alive) */
  _hubIsMain(job, run, { act = false, press = false } = {}) {   // press (主开发 r13954 R3): a person's own press — its own read through the pace   // act: a door right before a signal (主开发 r13809) — the only callers that may read a listing
    if (!run || run.endedAt) return false;
    const latch = this._hubMainRuns || (this._hubMainRuns = new WeakSet());
    if (latch.has(run)) return true;   // its read (SHOULD 3): proven once, true for this process's life — a wrapper killed later moves our parent, not the fact
    if (run.hubMain && run.hubMainAt === this._bootAt) return true;   // B-2c5c unit 2: proven by THIS process (its boot) — the persisted fact, this generation's
    const st = this._readStamp(job);
    if (!st && act && !this._waitsForDisk(run) && recWaits(this._recKept(job, run, 'pid.json'))) return 'unread';   // a run that only waits for the disk has no process: passed, as the base passed it   // row B-1ec1 slice A (r14077 (d)): a record not read is never «not the hub» at a door
    if (!st || !(Number(st.pid) > 1) || st.bootId !== bootId()) return false;
    // its read (SHOULD 2): the hub IS the main, or runs UNDER it (a launcher: `./run.sh`, `npm start` — a stop of the launcher ends or
    // orphans this hub): this process's own parent chain reaches the run's wrapper by its identity (pid + start). A fast suite's stand-in
    // parent (`d.hubParentPid`) is the one hop it names, proven alive by the stamp
    const seam = Number(this.d.hubParentPid);
    let yes;
    if (seam) yes = seam === Number(st.pid) && this._verifyAlive(st);
    else if (this._listingRoad()) {   // 主开发 r13809 (round 309): NO PROCESS FILE SYSTEM — the hub's chain read on the act's own listing; a pass
      if (!act) return false;         // or the boot asks none (B1, B2): not proven, as before — none of them signals on it
      const c = this._hubChainAct(st, { press });
      if (!c.read) return 'unread';   // NEVER «not read» FOR «not the hub» (r11626 K2): the door refuses by name; never latched, never kept
      yes = c.reached;
    } else yes = PI.hubChain(process.pid, { stop: Number(st.pid), stopStart: Number(st.starttime) || -1 }).reached;   // r1263 (b): THE ONE RECOGNISER (the wrapper's too)
    if (yes) { latch.add(run); if (!run.hubMain || run.hubMainAt !== this._bootAt) { run.hubMain = true; run.hubMainAt = this._bootAt; this._dirty = true; } }   // B-2c5c unit 2: kept on the run (jobs.json) — a later hub reads it after this one is gone
    return yes;
  }
  /** r1263 (a): ONE FACT, ONE ACCESSOR — «this run's main is the hub, or leads to it» (a launcher on the hub's own parent chain), from
   *  whichever record exists: the wrapper's end record (exit.json `hubMain`, its latch) or the run's KEPT fact (`run.hubMain`, proven by
   *  a hub's boot — the one record left when the wrapper was killed). EVERY road that ends, reaps, judges or replays a run reads it here
   *  (test-job-hub-main's census: a reader of the exit record's fact alone is red by name) */
  _hubMainOf(run, exit) { return !!((exit && exit.hubMain === true) || (run && run.hubMain === true)); }
  /** r1263 MUST 1: a SERVICE whose run's main was the hub is never restarted by itself — not by its policy, not by a boot's replay: a
   *  restart would start a second hub beside the one that runs. Not wanted up any more; said on its journal AND its card
   *  (`hubMainDown`, cleared by the person's Start) */
  _hubMainDown(job, memWhat = null) {
    job.state = 'down'; job.desiredUp = false; job.hubMainDown = now(); this._teardownPublish(job);
    // r1610 should: a hub-main service that ended on MEMORY keeps the memory words (its two roads name the end the same way)
    this._touch(job, { what: `${memWhat ? memWhat + ' — ' : ''}its main process was the VibeSpace hub — not restarted by itself: a restart would start a second hub beside the one that runs (start it again by hand if you mean to)` });
  }
  /** r1610 should 1: a TASK whose main was the hub, met at the next hub's boot (its wrapper killed, no exit record), ended WITH that
   *  hub — never «the machine restarted»: its own sentence names the hub, and the owner is never invited to start it again (a start
   *  would run a second hub beside the one that runs) */
  _hubMainTaskEnd(job) {
    job.state = 'interrupted';
    const what = 'interrupted: it ended with the VibeSpace hub that was its main process — not to be started again: a start would run a second VibeSpace beside the one that runs';
    this._touch(job, { what }); this._notifyOwner(job, { what, wake: 'interrupted' });
  }
  /** B-2c5c (THE MAIN DOOR): the refusal by name — said once a run and a road in the run's own log and the hub's; the job is not said
   *  stopped or ended (no stop asked, no grace, no kill step) */
  _hubMainRefusal(job, run, what = 'the stop', unread = false) {   // unread (主开发 r13809): the act's listing did not answer — refused by name, nothing signalled
    // 主开发 r15165 (c): A STOP THAT IS OWED (at its landing, or asked again by its pass) says its own words — «it is not stopped here» never beside «asks again by itself»
    const quiet = unread && !!run && what !== 'a forced stop' && (!!run._atLanding || (!!run._termOwed && (what !== 'the stop' || !!job._stopRequested)));
    const recNo = unread && !(run && run._rec && run._rec['pid.json'] && run._rec['pid.json'].state === 'data');   // slice A: its record unread, not the listing
    const words = recNo ? HUB_UNREAD_RECORD_WORDS : unread ? HUB_UNREAD_WORDS : HUB_MAIN_WORDS, key = unread ? `${what} (${recNo ? 'record unread' : 'unread'})` : what;   // 主开发 r14210 should 5: one said-once key each
    const said = this._hubMainSaid || (this._hubMainSaid = new WeakMap()), roads = said.get(run) || new Set();
    if (run && !quiet && !roads.has(key)) { roads.add(key); said.set(run, roads); this.d.log(`[jobs] ${job.id}: ${what} refused — ${words}`); this._runLogLine(this._runLogFile(job), `[jobs] ${what}: refused — ${words}`); this._touch(job, { what: `${what} refused — ${words}` }); }   // its readers' should: said on the row too (a limit refused left the row silent)
    return { error: words, code: 'hub-is-main', ...(unread ? { unread: true } : {}) };   // the one code: every reader refuses alike (a removal, the panel, the batch stop)
  }
  /** B-2c5c (主开发's small 4): the hub test for ONE pass — memoised per pid, as the wrapper's keptTest is (a pass asks it of every
   *  process of a scope or of the job's mark: each walk read the same chain again) */
  // B-25a2's round (主开发 r9010 (e)): the wrapper's rule on the engine — a hub of THIS checkout by its SHAPE (one booting, one with another
  // data folder) started inside the job is a root of the chain too, read once a pass
  _hubTest(wrapper = 0, { unknownAs = true } = {}) { const memo = new Map(), isRoot = typeof this._hubShapeRoot === 'function' ? this._hubShapeRoot({ unknownAs }) : null; let anc = null; const f = (pid) => { const p = Number(pid); if (memo.has(p)) return memo.get(p); const m0 = isRoot ? isRoot.misses : 0; const v = this._hubsOwn(p, wrapper, isRoot) || (anc || (anc = this._hubAncestors())).has(p); if (!isRoot || isRoot.misses === m0) memo.set(p, v); return v; }; f.unknown = (isRoot && isRoot.unknown) || new Set(); return f; }   // B-6eab: `.unknown` — the pids whose shape it needed and had not; an answer that rested on one is not memoised
  /** 主开发 r9097: of a scope's OWN listing, is a member a hub of this checkout by its SHAPE, or listed under one (its parent read in the same
   *  pass, the chain walked WITHIN the listing — nothing outside the scope read)? The scope-kill writer's one test */
  // B-6eab (主开发 r11363): the shapes are the ones KEPT (read off the loop by the walk's child); what the listing needs and is not kept is
  // asked within `by` (the kill's bound) → 'hub' (one of this checkout by its shape, or listed under one) | 'unread' (a member whose shape —
  // or a listed parent's — could still not be read) | false
  async _shapeHeldIn(pids, by = this._askBy(now())) {
    const up = new Map(), own = new Set((pids || []).map(Number));
    for (const p of own) { const r = PI.statRest(p); if (r) up.set(p, Number(r[1])); }
    const test = () => { const isHub = this._hubShapeRoot({ unknownAs: false }), unknown = isHub.unknown || new Set(); for (const p of own) for (let q = p, hop = 0; own.has(q) && hop < 64; q = up.get(q), hop++) { if (isHub(q)) return { hit: true, unknown }; if (!up.has(q)) break; } return { hit: false, unknown }; };
    let r = test();
    if (!r.hit && r.unknown.size) { await this._askShapes([...r.unknown], by); r = test(); }
    return r.hit ? 'hub' : r.unknown.size ? 'unread' : false;
  }
  /** r9010 (e): a hub of THIS checkout by its SHAPE — a root of _hubsOwn's chain. B-6eab (主开发 r11363): NEVER READ ON THE HUB's LOOP
   *  (the command line's read takes that process's memory lock: one stuck on a hung mount held the hub) — answered from the shapes KEPT
   *  BY NUMBER AND START (_askShapes, the walk's child), the start by its stat line (the kernel's own record). A gone process is no hub;
   *  one whose shape is not kept is UNKNOWN: `unknownAs` (true: held — never killed blind), each one in `.unknown` for the caller to ask */
  _hubShapeRoot({ unknownAs = true } = {}) {
    const shaped = new Map(), unknown = new Set();
    const f = (q) => {   // what is KNOWN is memoised once a pass; an unknown answer never is (the shapes kept later are read at the next call)
      const k = Number(q);
      if (shaped.has(k)) return shaped.get(k);
      let v = false;
      if (k > 1 && k !== process.pid) {
        const st = PI.starttimeOf(k), s = st == null ? { v: 0 } : this._shapes ? this._shapes.get(`${k}:${st}`) : undefined;
        const zero = !!s && s.v === 0 && (st == null || (now() - s.at <= this._shapeZeroLife() && (s.comm === undefined || PI.commOf(k) === s.comm)));   // K2: a «not a hub» past its life is asked again; r11921 (S1): under another program name, «not read»
        if (s && s.v === 1) v = true; else if (!zero) { unknown.add(k); f.misses++; return !!unknownAs; }
      }
      shaped.set(k, v);
      return v;
    };
    f.unknown = unknown; f.misses = 0;
    return f;
  }
  /** B-6eab (c): the instant an act's shape asks must have answered by — its bound from `at`, less what its judge and signals take after */
  _askBy(at) { return at + Math.max(0, (this.d.killActMs ?? KILL_ACT_MS) - KILL_ACT_SETTLE_MS); }
  /** B-6eab: what a walk's child answered — 1 (a hub of this checkout by its shape) or 0, by number and start; -1 (not read) is not kept.
   *  The follow's K2 (主开发 r11626): an exec keeps a process's number and start, so «not a hub» is kept with its READ TIME and trusted for
   *  one act's bound from it (_shapeZeroLife) — then asked again; «a hub» is kept */
  _keepShapes(list, at = now(), turn = Infinity) {   // `turn` (B-54fd): the walk's own, in the order the walks were begun
    const m = this._shapes || (this._shapes = new Map());
    for (const x of list || []) { if (!x || (x.v !== 1 && x.v !== 0)) continue; const k = `${x.pid}:${x.start}`, was = m.get(k); if (was && was.v === 1 && x.v === 0 && turn < (was.turn || 0)) continue; const tn = was && was.v === 1 && x.v === 1 && was.turn > turn ? was.turn : turn; m.delete(k); m.set(k, { v: x.v, at, ...(typeof x.comm === 'string' ? { comm: x.comm } : {}), ...(x.z ? { z: true } : {}), ...(tn < Infinity ? { turn: tn } : {}) }); }   // r11921 (S1): with its program's name; B-54fd: `z`, a zombie — ended, nothing of it read; and a «no hub» of a walk begun BEFORE the one that read a kept hub never takes its place (a mark walk answers after asks begun since)
    while (m.size > SHAPES_KEPT) m.delete(m.keys().next().value);
  }
  /** the follow's K2: how long a kept «not a hub» is trusted — one act's bound from its read */
  _shapeZeroLife() { return this.d.killActMs ?? KILL_ACT_MS; }
  /** B-6eab (主开发 r11363): the shapes of `pids` and of every parent up their chains, asked OFF the hub's loop — walk children with no
   *  walk for a mark (--shapes-only), within what is left of the act's bound (`by`, counted from the act's start). The follow's M1
   *  (主开发 r11626): EVERY pid asked — in parts of the walk's FIRST_MAX, one after another, until all are asked or `by` passes (a member
   *  the bound cut off is not read in time; none is left unasked). K5: each child is cut SHAPE_CUT_MS before `by`, so what it read
   *  before a read that blocked comes back and is kept. One ask in flight a hub (a burst of acts never starts a crowd of children).
   *  → Promise<true: every part answered | false> */
  _askShapes(pids, by, tally = null) {   // `tally` (B-54fd): its `n` counts an ask whose child was handed to the starter; its `got` is handed what THIS ask answered (the shapes, its turn, its time)
    const want = [...new Set((pids || []).map(Number))].filter((p) => Number.isInteger(p) && p > 1 && p !== process.pid);
    if (!want.length) return Promise.resolve(true);
    const part = require('./server/marked-walk.js').FIRST_MAX;
    const one = (first) => { const ms = by - now(); if (ms <= SHAPE_CUT_MS) return Promise.resolve(false);   /* r11921 (S3): no child whose bound is spent */ return this._within(this._walkMarked({ shapesOnly: true, first, stop: process.pid, deadlineMs: Math.max(1, ms - SHAPE_CUT_MS) }, { seam: 'shapeWalk' }), ms).then((w) => { if (w && w.shapes && tally && tally.got) tally.got(w.shapes, w.turn, w.askedAt); return !!w && !w.ended && !!w.shapes; }, () => false); };   // bounded here too: never past `by`
    const go = async () => { let all = true; for (let i = 0; i < want.length; i += part) { if (by - now() <= SHAPE_CUT_MS) return false; if (tally && !i) tally.n++; if (!(await one(want.slice(i, i + part)))) all = false; } return all; };
    const prior = this._shapeAsk || Promise.resolve();   // (c): the wait for an ask before it counts inside THIS act's bound too — never past it
    const p = this._within(prior, Math.max(0, by - now())).then(go, go);
    this._shapeAsk = Promise.all([prior, p]).then(() => { }, () => { });
    return p;
  }
  /** B-54fd (主开发 r16510): the pause before the next ask about what an act could not judge — SHAPE_AGAIN_MS doubled a round, at most
   *  SHAPE_AGAIN_MAX_MS; 0 where the act's bound (`room` ms of it left) holds no further ask after it */
  _shapePause(round, room) { const ms = Math.min(SHAPE_AGAIN_MAX_MS, SHAPE_AGAIN_MS * 2 ** Math.min(round, 8)); return room > ms + SHAPE_ROOM_MS ? ms : 0; }
  /** B-54fd (4): why one is not judged — 'name': its shape was read, then it became another program (the kept name is not its name now); 'unread':
   *  its own shape was not read; 'under': its own was, one above it was not */
  _whyLeft(m, unknown) {
    const k = this._shapes && this._shapes.get(`${m.pid}:${m.starttime}`);
    if (k && k.v === 0 && k.comm !== undefined && PI.commOf(Number(m.pid)) !== k.comm) return 'name';
    return unknown && unknown.has(Number(m.pid)) ? 'unread' : 'under';
  }
  /** B-54fd: the stat line of a process that stands still as WHO IT WAS — its number, its start, no zombie (one has ended); else null */
  _standing(m) { const q = PI.statRest(Number(m.pid)); return q && q[0] !== 'Z' && Number(q[19]) === Number(m.starttime) ? q : null; }
  /** B-54fd: WHAT ONE ACT SAW: who stood above whom, and what each was read as. The act's OWN: the shapes the hub keeps (`_shapes`) serve every road at once
   *  and are only read here. (1) What stands above a process decides it too, and a parent may end at any time: what it started then hangs from another, and
   *  its chain of NOW tells nothing of the one that ended. So an act notes, at EVERY listing, each row's parent by number and start (`note`): the parent
   *  from the listing itself, else by its stat line, else (it ended, or its number is a younger process now) the one an earlier listing met under that
   *  number; on up to `stop` (the wrapper, this hub) or the machine's first. A parent NOTHING ever met is not noted: what it started is judged by its own
   *  shape and its chain of now, as an act always did. `above(key)`: every process any listing saw above it. (2) `heard`: what a walk answered, by the
   *  order the walks were STARTED (the mark's runs beside the asks): an earlier one never takes a later one's place, but a hub is a hub whenever it was
   *  read. A walk that did not answer tells nothing; an end is no reading, nor is a zombie (its name is its last). Until this act has read one itself, what
   *  the hub keeps of it counts, within its life. `settle`: one this act judged is known from then on under the name it was judged by — ended by it, it is
   *  dying and answers «not read»; `judged`: by the first pass, at its own moment (however long its signals took since). `known()`: a reader for one pass —
   *  is it KNOWN to be no hub: settled, or its last reading says so, of the program it is now (and no older than an act's bound) or, once it ended, of the
   *  last name seen of it. `unread`: its last reading is «not read». `hub`: read as one */
  _kin(stops) {
    const up = new Map(), met = new Map(), names = new Map(), namedAt = new Map(), read = new Map(), settled = new Map(), life = this._shapeZeroLife(), stop = new Set([...stops.map(Number), process.pid]), keyOf = (m) => `${Number(m.pid)}:${Number(m.starttime)}`;
    const ofKey = (k) => { const [pid, starttime] = k.split(':').map(Number); return { pid, starttime }; }, stands = (k) => !!this._standing(ofKey(k)), kept = (k) => (this._shapes && this._shapes.get(k)) || null;
    const named = (k, name, turn = this._walkTurns || 0) => { if (name != null) { names.set(k, name); namedAt.set(k, turn); } };   // the last name seen: by a look (it is newer than every walk answered by then), or by a walk begun since
    const meet = (m) => {
      const p = Number(m.pid), k = keyOf(m), s = read.has(k) ? null : kept(k);
      if (!met.has(p)) met.set(p, new Set());
      met.get(p).add(Number(m.starttime));
      if (s && (s.v === 1 || (s.v === 0 && !s.z && now() - s.at <= life))) read.set(k, { v: s.v, at: s.at, comm: s.comm, turn: 0 });
    };
    const note = (rows) => {
      const by = new Map(rows.map((m) => [Number(m.pid), m])), lines = new Map();
      for (const m of rows) { meet(m); named(keyOf(m), m.comm); }
      const line = (p) => { if (by.has(p)) return by.get(p); if (!lines.has(p)) { const q = PI.statRest(p); const l = q ? { pid: p, starttime: Number(q[19]), ppid: Number(q[1]) } : null; if (l) meet(l); lines.set(p, l); } return lines.get(p); };
      for (const m of rows) for (let c = m, hop = 0; c && hop < 64; hop++) {
        const p = Number(c.ppid) || 0, k = keyOf(c);
        if (p <= 1 || stop.has(p)) break;
        const q = line(p), old = (x) => x <= Number(c.starttime), at = q && old(Number(q.starttime)) ? Number(q.starttime) : Math.max(0, ...[...(met.get(p) || [])].filter(old));   // a parent is no younger than its child
        if (!at) break;
        if (!up.has(k)) up.set(k, new Set());
        up.get(k).add(`${p}:${at}`);
        c = q && at === Number(q.starttime) && !by.has(p) ? q : null;   // a row of the listing notes its own
      }
    };
    const heard = (shapes, turn = 0, at = now()) => {
      for (const x of shapes || []) {
        const k = `${x.pid}:${x.start}`, was = read.get(k);
        if (x.z || turn > (namedAt.get(k) ?? -1)) named(k, x.comm, x.z ? Infinity : turn);   // a zombie's is its last
        if (x.z) continue;   // it has ended: nothing of it was read
        if (was && (was.v === 1 || (was.turn > turn && x.v !== 1))) continue;
        read.set(k, { v: x.v, at, comm: x.comm, turn });
      }
    };
    const above = (key) => { const out = new Set(), next = [key]; while (next.length) for (const p of up.get(next.pop()) || []) if (p !== key && !out.has(p)) { out.add(p); next.push(p); } return [...out]; };
    const readAs = (r, name) => r.comm === undefined || name == null || name === r.comm;
    const isKnown = (k) => {
      const here = stands(k), name = here ? PI.commOf(ofKey(k).pid) : null, r = read.get(k), j = settled.get(k);
      named(k, name);   // it may end before it is met again
      if (j && readAs(j, names.get(k)) && !(r && r.comm !== undefined && !readAs(j, r.comm))) return true;   // a walk still out at the last look may have read it since, under another name
      return !!r && r.v === 0 && (!here || now() - r.at <= life) && readAs(r, names.get(k));
    };
    const known = () => { const memo = new Map(); return (k) => { if (!memo.has(k)) memo.set(k, isKnown(k)); return memo.get(k); }; };
    const settle = (k, name = null, judged = false) => { if (name == null) name = names.get(k); else named(k, name); const r = judged ? kept(k) : read.get(k); if (r && r.v === 0 && !r.z && readAs(r, name)) settled.set(k, { comm: name ?? undefined }); };
    return { stop, note, heard, settle, above, known, stands, read, unread: (k) => (read.get(k) || {}).v === -1, hub: (k) => { const r = read.get(k), s = kept(k); return (!!r && r.v === 1) || (!!s && s.v === 1); } };
  }
  /** B-54fd (主开发 r16510): WHAT AN ACT COULD NOT JUDGE IS ASKED ABOUT AGAIN, inside what is left of its one bound (`until`, on the monotonic
   *  clock). «Not read» lasts an instant — the window of an exec, an uninterruptible wait, a child the starter could not start — and comes with
   *  load: the act asked once and left such a process running with nearly its whole bound unspent. Each round: a pause; who is still WHO IT WAS
   *  (number and start — another start is another process: dropped, never taken in); those that ever stood above it (`kin`) — read since: no hub, or a
   *  hub (what is under it spared) — ended unread: what was under it is never judged by the chain it left, set apart; then those left and (`deep`)
   *  what they started since, listed, WHO STANDS ABOVE EACH NOTED (at each listing, before the ask: a parent may end at any time after it); their
   *  shapes read AFRESH (judged by what this ask answers, never by an older «not a hub»), listed again right before the signals: judged, nothing unknown above it, still the
   *  same program ⇒ ended BY IDENTITY, everything else stays left. One ask out at a time (_askShapes' own chain).
   *  NOTHING UNREAD IS EVER SIGNALLED. Never rejects. → { left, ended, refused, hubs, odd, cut } — keys `number:start` (`ended`, `refused` with a
   *  name, `odd`: an identity that could not be read at the signal); `left`, still there at the end, with `why`: 'unread' · 'under' (one above it
   *  unread) · 'name' (another program since) · 'new' (first seen since the last ask) */
  async _askLeft({ job, left, until, asked, kin, since = 0, wrapper = 0, act = null, deep = false }) {
    const r = { left, ended: [], refused: [], hubs: new Set(), odd: new Set(), cut: false }, apart = [], keyOf = (m) => `${m.pid}:${m.starttime}`, room = () => until - monoNow();
    const stat = (m) => this._standing(m), same = (m) => !!stat(m);
    try {
      for (let round = 0; r.left.length; round++) {
        const pause = this._shapePause(round, room());
        if (!pause) break;
        await new Promise((res) => setTimeout(res, pause));
        const roots = [], known0 = kin.known();
        for (const m of r.left) {
          if (!same(m)) continue;   // it ended (or its number is another process now): nothing of it is left
          const stood = kin.above(keyOf(m));
          if (stood.some(kin.hub)) r.hubs.add(keyOf(m));
          else if (stood.some((k) => !known0(k) && !kin.stands(k))) apart.push({ ...m, why: 'under' });
          else roots.push(m);
        }
        r.left = roots;
        if (!roots.length) break;
        const was = new Map(roots.map((m) => [keyOf(m), m]));
        const list = () => {   // each one left by its own stat line (a tree read never lists its roots), then what it started
          const out = new Map(), lines = new Map(), line = (p) => { if (!lines.has(p)) { const q = PI.statRest(p); lines.set(p, q ? { pid: p, starttime: Number(q[19]), ppid: Number(q[1]) } : null); } return lines.get(p); };
          for (const m of roots) { const q = stat(m); if (q) out.set(keyOf(m), { pid: Number(m.pid), starttime: Number(m.starttime), bootId: m.bootId, comm: PI.commOf(Number(m.pid)) || m.comm, ppid: Number(q[1]) }); }
          if (deep && out.size) {   // the topmost of them alone (a tree read of one lists what is under it), at most SHAPE_TREES, all in SHAPE_TREES_MS or so: this is the hub's loop
            const at = new Set([...out.values()].map((m) => m.pid)), tops = [...out.values()].filter((m) => { for (let q = line(m.ppid), hop = 0; q && q.pid > 1 && hop < 64; q = line(q.ppid), hop++) if (at.has(q.pid)) return false; return true; }).map((m) => m.pid);
            const l = PI.treeOf(tops.slice(0, SHAPE_TREES), { since, maxMs: Math.max(5, Math.ceil(SHAPE_TREES_MS / Math.min(tops.length || 1, SHAPE_TREES))) });
            if (l.cut || tops.length > SHAPE_TREES) r.cut = true;
            for (const m of l) if (!out.has(keyOf(m))) out.set(keyOf(m), m);
          }
          kin.note([...out.values()]);
          return out;
        };
        const rows = list();
        const mine = new Map();   // what THIS ask answers: each one left is judged by that, never by an older «not a hub»
        asked.got = (shapes, turn, at) => { kin.heard(shapes, turn, at); for (const x of shapes) mine.set(`${x.pid}:${x.start}`, x); };
        await this._within(this._askShapes([...rows.values()].map((m) => m.pid), now() + room(), asked), room());
        asked.end = monoNow(); if (act) act.askEnd = now();
        const hubs = this._hubTest(wrapper, { unknownAs: true }), sure = this._hubTest(wrapper, { unknownAs: false }), line = list(), known = kin.known(), next = [];
        for (const [k, m] of new Map([...was, ...rows, ...line])) {
          if (!same(m)) continue;
          const seen = rows.get(k), cur = line.get(k), x = mine.get(k), w = was.get(k) || { ...m, why: 'new' }, stood = kin.above(k);
          if (cur) w.comm = cur.comm;
          if (sure(m.pid) || [k, ...stood].some(kin.hub)) { r.hubs.add(k); continue; }
          if (seen && x && x.v === 0 && !x.z && !hubs(m.pid) && stood.every(known)) {
            if (cur && cur.comm !== seen.comm) { w.why = 'name'; next.push(w); continue; }   // 主开发 r11636: another program since its shape was read
            const g = PI.signalIdentity(cur || seen, 'SIGKILL', { what: `job ${job.id}'s process, asked again` });
            if (g.ok) { r.ended.push({ key: k, comm: w.comm }); kin.settle(k); } else if (g.why === 'not-ours') r.refused.push({ key: k, comm: w.comm || `pid ${m.pid}` }); else if (g.why !== 'gone' && g.why !== 'stale' && g.why !== 'pid-recycled') r.odd.add(k);
            continue;
          }
          if (seen) { const y = x && x.v === 0 ? this._whyLeft(m, hubs.unknown) : 'unread'; if (y !== 'unread' || w.why !== 'name') w.why = y; }   // one read each time under a new name is that to the end, whether its last ask was answered or not
          next.push(w);
        }
        r.left = next;
      }
    } catch (e) { this.d.log(`[jobs] ${job.id}: what its forced end could not judge was not asked about again (${(e && (e.code || e.name)) || 'error'})`); }
    const over = new Set([...r.ended.map((e) => e.key), ...r.refused.map((e) => e.key), ...r.hubs, ...r.odd]);
    r.left = [...r.left, ...apart].filter((m) => !over.has(keyOf(m)) && same(m));   // what is left is there still: one set apart, or met before the last pause, may have ended since
    return r;
  }
  /** B-54fd (4): THE WORDS OF WHAT AN ACT LEFT, TRUE IN EVERY CASE — how many, for how long and by how many asks, and which (at most eight by
   *  name and number), each by its own reason. The one before it named the act's bound, whether it was spent or not */
  _leftWords(left, asked, what = '') {
    const names = (l) => `${l.slice(0, 8).map((m) => `${m.comm || 'process'} ${m.pid}${m.why === 'under' ? ' (under one not read)' : m.why === 'new' ? ' (first seen since the last ask)' : ''}`).join(', ')}${l.length > 8 ? ` and ${l.length - 8} more` : ''}`;
    const un = left.filter((m) => m.why !== 'name'), nm = left.filter((m) => m.why === 'name'), ms = Math.max(0, asked.end - asked.from), head = (l) => `; ${l.length} process${l.length === 1 ? '' : 'es'}${what} not stopped: `, its = (l) => (l.length === 1 ? 'its' : 'their');
    return (un.length ? `${head(un)}${un.every((m) => m.why === 'unread') ? `${its(un)} shape could not be read` : `${un.length === 1 ? 'it' : 'they'} could not be judged`} in ${(ms / 1000).toFixed(ms < 100 ? 2 : 1)} s (${asked.n ? `${asked.n} ask${asked.n === 1 ? '' : 's'}` : 'no ask: its bound left no time for one'}; never killed blind) — left running: ${names(un)}` : '')
      + (nm.length ? `${head(nm)}${its(nm)} program changed after ${nm.length === 1 ? 'it was' : 'they were'} judged (never killed unjudged) — left running: ${names(nm)}` : '');
  }
  /** B-2c5c, its readers' should (round wwa7r2uc1): a process UP this hub's own parent chain — its launcher (`./run.sh`, `npm start`)
   *  and what started it — is the hub's too: a reap after a killed wrapper SIGKILLed the launcher one by one (the hub left with no
   *  supervisor). Read up from our parent ONCE a pass (a live ancestor's pid is that process now) */
  _hubAncestors() { const out = PI.hubChain(process.pid).pids; out.delete(process.pid); return out; }   // r1263 (b): the hub's own chain, THE ONE RECOGNISER (the wrapper's walks read the same)   // 主开发 02:46Z: read ONCE a pass (it is the main loop), checked by membership
  /** B-2c5c: does this hub live in `scope`? Its OWN cgroup (/proc/self/cgroup, read once a life — a process never changes its cgroup
   *  by itself; `d.hubCgroup` = a fast suite's) is the scope's or under it */
  async _hubInScope(scope) {
    if (!scope || !scope.cg) return false;
    if (this._hubCg === undefined) {
      if (typeof this.d.hubCgroup === 'string') this._hubCg = this.d.hubCgroup;
      else this._hubCg = await fs.promises.readFile('/proc/self/cgroup', 'utf8').then((t) => { const l = t.split('\n').find((x) => x.startsWith('0::')); return l ? l.slice(3).trim() : ''; }, () => '');
    }
    return !!this._hubCg && (this._hubCg === scope.cg || this._hubCg.startsWith(scope.cg + '/'));
  }
  /** B-2c5c: the job's processes of a scope that holds this hub, by force, one by one (identity re-read at the act) — never the hub's
   *  own subtree → 'hub'; `out.hub` = { killed, kept } */
  async _killAroundHub(scope, out = {}, wrapper = 0, at = now()) {
    const by = this._askBy(at);   // B-6eab: the shapes each pass needs, asked off the loop within the kill's bound
    // its read r1 (S3): never «done» unproven — a list unread is 'unread'; the scope is read again after the kill (a forking job), at
    // most three passes; what survives them is 'refused' (the reap retries it), never 'hub'
    let killed = 0, kept = 0, left = 0, unshaped = 0;
    out.hubReads = 0;   // 主开发 r11674: how many of this pass's reads answered — a pass that read nothing knows nothing of what it kept
    for (let pass = 0; pass < 3; pass++) {
      const pids = await this._scopeProcs(scope);
      if (pids === null) { out.hub = { killed, kept, unread: true, ...(unshaped ? { unshaped } : {}) }; out.code = `its list ${this._listWords(scope)}`; return pass ? 'refused' : 'unread'; }   // r11921 (R2): a pass that stopped reading keeps its count of members it could not judge
      out.hubReads++;
      { const h0 = this._hubTest(wrapper), u0 = () => h0.unknown || new Set(); for (const p of pids) h0(p); if (u0().size) await this._askShapes([...u0()], by); }   // B-6eab
      const hubs = this._hubTest(wrapper), sure = this._hubTest(wrapper, { unknownAs: false }), own = pids.filter((p) => !hubs(p));   // small 4: one memo a pass
      kept = pids.length - own.length; left = own.length; unshaped = pids.filter((p) => hubs(p) && !sure(p)).length;   // B-6eab: held, not judged
      if (!own.length || pass === 2) break;
      for (const p of own) { const id = PI.identityOf(p); if (id && PI.signalIdentity(id, 'SIGKILL', { what: `a process of job scope ${scope.unit}` }).ok) killed++; }
      await pause(50);
    }
    out.hub = { killed, kept, left, ...(unshaped ? { unshaped } : {}) };
    if (left) { out.code = `${left} of its process${left === 1 ? '' : 'es'} survived the kill around the hub`; return 'refused'; }
    // B-6eab (主开发 r11363 (b)): a member it could not judge (its shape unread) is never killed blind — the pass is refused, said, and the
    // reap asks again at its next pass (REAP_TRIES, then said once and dropped); never «done» while it may run
    if (unshaped) { out.unshapedLeft = unshaped; out.code = `${unshaped} of its process${unshaped === 1 ? '' : 'es'} could not be judged (${unshaped === 1 ? 'its' : 'their'} shape could not be read: never killed blind)`; return 'refused'; }
    return 'hub';
  }
  /** B-2c5c: the words of a scope killed around the hub */
  _hubScopeWords(out) {
    const h = (out && out.hub) || {}, k = h.killed || 0, b = (out && out.born) || 0;
    if (b) return `its scope gained ${b} process${b === 1 ? '' : 'es'} while its processes were judged — never killed whole: ${k} of its process${k === 1 ? '' : 'es'} killed one by one, each judged first`;   // the follow's K3
    if (out && out.unshaped) return `its scope held a process whose shape was not read at once — never killed whole: ${k} of its process${k === 1 ? '' : 'es'} killed one by one, each judged first`;
    return `its scope holds ${out && out.shaped ? 'a VibeSpace hub of this checkout' : 'this VibeSpace hub'} (started inside the job) — never killed whole: ${k} of its process${k === 1 ? '' : 'es'} killed one by one, the hub and what it runs left alone`;
  }
  /** THE STOP'S GRACE (round 5) — the wrapper's drain bound is the same number (a suite's seam shortens both: memorySample.stopMs) */
  _graceMs() { const s = Number(this.d.memorySample && this.d.memorySample.stopMs); return s > 0 ? Math.min(s, STOP_GRACE_MS) : STOP_GRACE_MS; }
  _graceWords() { return `it did not end on SIGTERM in ${this._graceMs() / 1000} s`; }
  /** when the engine's kill step comes: a second after the grace, a BACKSTOP on every rung — the wrapper kills its own scope
   *  (round 6: or its own process group, on a rung without a scope) at the grace and says so in the job's log (the card's last
   *  line); the engine's step is for a wrapper that cannot */
  _killStepMs() { return this._graceMs() + 1000; }
  /** a run still running — the job's LAST run, not ended */
  _runLive(job, run) { return !!run && !run.endedAt && !!job.runs && job.runs[job.runs.length - 1] === run; }
  /** A KILL TIMER BELONGS TO ITS RUN (round 6): the kill step of a stop / a timeout / an until-marker fires only while the run it
   *  was armed for still runs, and a new spawn disarms every timer of the previous run (_spawn) — the base's timer read the
   *  CURRENT run's stamp and killed a service started again inside the grace (cause error: a crash to its restart policy) */
  _armKillStep(job, run, scope) {
    const timers = job._killSteps || (job._killSteps = new Set());
    if (run && run._termPending) { run._stepOwed = { scope }; return null; }   // 主开发 r9287 (d): its SIGTERM rides its intent's landing — the step is armed AT the signal
    const t = setTimeout(() => { timers.delete(t); if (this._runLive(job, run)) this._escalate(job, scope, this._graceWords(), run); }, this._killStepMs(scope));
    t.unref?.(); timers.add(t);
    return t;
  }
  /** a promise's answer, or null once `ms` passed without it (the work itself goes on) */
  _within(p, ms) { let t; return Promise.race([p, new Promise((res) => { t = setTimeout(() => res(null), ms); })]).finally(() => clearTimeout(t)); }
  /** the pids in a scope (its cgroup.procs; [] once it is gone) — BOUNDED (round 5): null when the read did not answer within
   *  REAP_READ_MS (a busy threadpool) or the caller's budget `ms` (round 7: a reap's one deadline); one read in flight per
   *  scope — a retry waits on that read, never starts a second */
  _scopeProcs(scope, ms = this.d.reapReadMs ?? REAP_READ_MS) {
    const reads = this._procReads || (this._procReads = new Map());
    let p = reads.get(scope.dir);
    if (!p) {
      // B-2c5c (主开发 01:57Z): the errno decides, by name — a list that no longer EXISTS (ENOENT, ENOTDIR, ENODEV: the emptied scope
      // systemd removed) is EMPTY; one that exists and cannot be read is null (unread: retried, said) — every error read as «empty» before
      p = fs.promises.readFile(path.join(scope.dir, 'cgroup.procs'), 'utf8').then((t) => { if (this._listErr) this._listErr.delete(scope.dir); return t.split('\n').filter((l) => /^\d+$/.test(l)).map(Number); }, (e) => { if (e && GONE_LIST.has(e.code)) { if (this._listErr) this._listErr.delete(scope.dir); return []; } (this._listErr || (this._listErr = new Map())).set(scope.dir, (e && e.code) || ''); return null; });
      reads.set(scope.dir, p);
      p.then(() => { if (reads.get(scope.dir) === p) reads.delete(scope.dir); });
    }
    let settled = false; p.then(() => { settled = true; });
    return this._within(p, Math.max(0, ms)).then((r) => { if (r === null && !settled && this._listErr) this._listErr.delete(scope.dir); this._unreadMark(scope, r); return r; });   // 主开发 02:46Z: a time-out says a time-out, never an older read's errno; r9178 (3): every read of the list stamps its minute (the first unread) or clears it
  }
  /** THE KILL STEP of a stop / a timeout: the cgroup rung's scope — its wrapper, alive, writes the end once the scope is empty;
   *  a wrapper still there a step later (wedged) is killed with its group; any other rung: the group, as before. `why`
   *  (round 5) — the job did not end in its grace — rides the run's end as «stopped by force: <why> — its scope / its process
   *  group was killed» (a kill WE made, the engine's fact); a forced stop says none (the owner asked for it). `forRun` (round 6):
   *  the run the step was armed for — a step for a run that ended reaches nothing, and its words never land on the next.
   *  Round 7: called EVERY TICK while its run lives (the sweep's ladder) — the scope's kill is written ONCE (again only when a
   *  write did not land), and WEDGE_MS later its wrapper, still there, is killed with its group — said */
  _escalate(job, scope, why, forRun) {
    if (forRun && !this._runLive(job, forRun)) return false;
    const run = forRun || (job.runs && job.runs[job.runs.length - 1]);
    if (run) { delete run._tryWhy; run._killWhy = why || null; }   // r15508 (c); B-dc30: whose kill it is, for its record
    const hm = this._hubIsMain(job, run, { act: true });
    if (hm) { this._hubMainRefusal(job, run, 'its kill', hm === 'unread'); return false; }   // B-2c5c: THE MAIN DOOR — never its scope, never its wrapper
    if (why && run && run._termNone) run._killWhy = why = 'no stop signal could be sent to its wrapper';   // 主开发 r15427: «did not end on SIGTERM» only where one went
    const said = (what, unjudged = 0) => { if (why && run && !run.endedAt) job._forced = { run: run.startedAt, words: `${unjudged ? 'not stopped whole' : 'stopped by force'}: ${why} — ${what}` }; };   // B-6eab (b): never «stopped» while one it could not judge runs
    if (!scope || !scope.dir) return this._killGroup(job, 'SIGKILL', null, { onDone: (r) => { if (r && r.ok) said(this._actWords(r), r.unjudged); } });   // B-6eab: said when the act is done — what it did
    const k = job._scopeKilled && job._scopeKilled.unit === scope.unit ? job._scopeKilled : null;
    if (k && now() - k.at >= (this.d.wedgeMs ?? WEDGE_MS)) {
      const cur = this._runScope(job, run);
      // never a later run's wrapper; B-6eab: said when the act is done — what it did
      return cur && cur.unit === scope.unit ? this._killGroup(job, 'SIGKILL', null, { onDone: (r) => { if (r && r.ok) said(`${['refused', 'unread', 'nokill'].includes(k.r) ? 'its scope could not be killed whole: its wrapper was killed' : 'its scope was killed, then its wrapper'} (still there ${(this.d.wedgeMs ?? WEDGE_MS) / 1000} s later)${r.leaderAlone ? ' alone' : ' with its process group'}${this._actLeft(r)}`, r.unjudged); } }) : false;
    }
    if (k && !['refused', 'unread', 'nokill'].includes(k.r)) { this._killWhose(job, run); return true; } // its kill in flight or landed: the next rung waits its step (B-dc30: a person's press joined it)
    const rec = job._scopeKilled = { unit: scope.unit, at: k ? k.at : now() };
    const st = k ? null : this._readStamp(job);   // B-c134: what moved out of the scope dies with it (read first; B-6eab: judged by shapes read off the loop) — B-dc30: both after the kill's record
    const ko = {};
    // r9097: the writer reads its scope for a hub by its shape, every call. 主开发 r15427's find: this line's answer stood INSIDE that remark since
    // then — a kill refused or not read was never written again, and the end never said that its scope was killed
    // 主开发 r15508 (b): …and a FORCED stop whose scope's kill was refused or not read owes it by name until it goes (the pass asks again);
    // r15520 (c): so does one whose scope cannot be killed whole (no cgroup.kill: an older kernel), until the wedge step above
    rec.p = new Promise((res, rej) => this._killNoted(job, run, st, (over) => {
      try {
        if (!k) rec.at = now();   // the next rung's step is counted from the kill, not from its record's wait
        const tree = st && this._verifyAlive(st) ? this._killTree(job, st).catch((e) => this.d.log(`[jobs] ${job.id}: its kill of what left its scope could not be acted on (${(e && e.message) || e})`)) : null;
        const p = this._killScope(scope, ko, this._runWrapper(job, run));
        Promise.allSettled([tree, p]).then(over); p.then(res, rej);
      } catch (e) { rej(e); }
    })).then((r) => { rec.r = r; if (r === 'killed' || r === 'hub') this._termWent(job, run, false); else if (job._stopForce && (r === 'refused' || r === 'unread' || r === 'nokill')) this._termOwe(job, run, { why: r }); if (r === 'killed') said('its scope was killed'); else if (r === 'hub') said(this._hubScopeWords(ko)); if (r === 'killed' || r === 'hub') this._killAnswered(job, run, { ok: true }, r === 'hub' ? this._hubScopeWords(ko) : 'its scope was killed'); });   // B-2c5c
    return true;
  }
  /** 主开发 r15427 / r15478 (P2): A STOP'S CLOCK RUNS FROM A SIGNAL THAT WAS SENT. A soft signal asked and NOT sent (this machine's list of
   *  programs did not answer at the signal, its process could not be read, the machine refused it) leaves NO clock and NO hard step — the
   *  release stamped the time all the same, and the kill step a grace later ended a job that never heard a stop, under «it did not end on
   *  SIGTERM». It is OWED instead: a fact on the run (`_termOwed`, runtime only) that its row and every reply say by name for as long as it
   *  stands, with its tries counted; the journal and the run's log hear it ONCE a cause; the pass tries again (NO BOUND on its tries: the
   *  run lives and its stop was asked; where there is no process file system one listing a pass, and a door's own read at its pace), and
   *  the clock begins where the signal lands (_termWent). Never while a signal waits for its intent, never after one that went; PROVEN
   *  gone, or no record yet ⇒ nothing is owed (the pass judges that end, or honours the stop at its stamp). → true: owed */
  _termOwe(job, run, { why = null, cause = null, pass = false } = {}) {
    const kill = !!job._stopForce;   // 主开发 r15508 (b): a forced stop owes its KILL, whatever soft signal went before it
    if (!run || run.endedAt || (kill ? run._killSent : run._termSent) || run._termPending || !job.runs || job.runs[job.runs.length - 1] !== run) return false;
    if (job._killAct && job._killAct.run === run && !job._killAct.done) return false;   // a forced stop's kill still being judged: its own end says whether it went
    if (!why) {
      const t = run._tryWhy;   // (c): the try's own reason (src/proc-identity.js signalIdentity's words)
      if (t && t !== 'unknown' && t !== 'not-ours') return false;   // proven gone, or no record of it: nothing is owed
      if (t === 'not-ours') why = 'refused';
      else {
        const st = t ? null : this._readStamp(job), hm = t ? false : !st || this._actLive(st) === false ? true : this._hubIsMain(job, run, { act: true });   // no try in hand (a door refused before it): the hub's own job owes nothing, nor a process proven gone
        if (hm === true) return false;
        why = hm === 'unread' ? this._doorWhy(run) : this._listingRoad() ? 'list' : 'unread';
      }
    }
    const o = run._termOwed || (run._termOwed = { since: now(), tries: 0, said: new Set() });
    o.why = why; o.cause = cause || (kill ? 'force' : job._stopRequested ? 'stop' : job._timedOut ? 'limit' : job._untilHit ? 'until' : 'stop');
    const counted = !pass || o.pass !== this._passNo;   // a pass counts once, however many of its doors asked
    if (counted) o.tries++;
    if (pass) o.pass = this._passNo;
    o.at = now();   // (g): its last look
    if (!run._termSent) { delete job._termAt; delete run._stepOwed; delete job._timedOut; }   // no clock, no hard step; a limit not enforced has timed nothing out (its branch tries again). A soft signal that WENT keeps its own
    if (o.cause === 'until' && job._untilHit) run._untilTermOwed = true;   // the grace's end asked again by the pass
    if (this.jobs.get(job.id) !== job) { o.removed = true; (this._removedStops || (this._removedStops = new Map())).set(job, run); }   // removed with its stop: its signal still owed (_removedStopsAgain)
    if (!o.said.has(o.cause)) {
      o.said.add(o.cause);
      const what = termOwedWords(o);
      this.d.log(`[jobs] ${job.id}: ${what}`); this._runLogLine(this._runLogFile(job), `[jobs] stop: ${what}`); this._touch(job, { what });
    } else if (counted && (o.tries & (o.tries - 1)) === 0) this._touch(job);   // the count on an open panel moves at 2, 4, 8 …, once each: never a broadcast a pass, nor one more for a pass's second door
    if (o.cause === 'limit' && !o.told && now() - o.since >= (this.d.owedTellMs ?? OWED_TELL_MS)) {   // 主开发 r15508 (f): a job that runs on past its limit is no event on a row alone — its owner conversation hears it ONCE
      o.told = true;
      const what = `it still runs ${Math.max(1, Math.round((now() - o.since) / 60000))} minutes after its time limit: ${termOwedWords(o)}`;
      this._touch(job, { what, alarm: true }); this._notifyOwner(job, { what });
    }
    return true;
  }
  /** 主开发 r15508 (g): A SIGNAL THIS MACHINE REFUSED rests between its tries once OWED_TRIES_FAST went by (OWED_REST_MS): asked by the pass right
   *  before a try of its own, never by a person's press. → true: not at this pass — what the pass set for the try is put back */
  _owedRests(job, run) {
    const o = run && run._termOwed;
    if (!o || o.why !== 'refused' || o.tries < OWED_TRIES_FAST || now() - o.at >= (this.d.owedRestMs ?? OWED_REST_MS)) return false;
    if (!run._termSent) delete job._timedOut;
    if (o.cause === 'until' && job._untilHit) run._untilTermOwed = true;
    return true;
  }
  /** a stop's signal still owed: nothing went, and none waits for its intent */
  _termOwes(run) { return !!run && !!run._termOwed && !run._termPending; }
  /** …the signal WENT (`soft`: a SIGTERM — else a forced stop's kill): the fact is over, said once where it had been owed */
  _termWent(job, run, soft = true) {
    if (!run) return;
    run._termSent = true; if (soft) this._softNoted(job, run); else run._killSent = true; delete run._termNone;   // one that went: no soft signal of this run is owed again, and after a kill nothing is (r15508 (b))
    const o = run._termOwed; if (!o || (soft && o.cause === 'force')) return;   // a soft signal pays no forced stop's debt
    delete run._termOwed;
    const what = `${o.cause === 'limit' ? 'its time limit' : o.cause === 'until' ? 'its until-marker' : o.cause === 'force' ? 'the forced stop' : 'the stop'}, owed until now: the ${soft ? 'stop' : 'kill'} signal was sent (it was looked at ${o.tries} time${o.tries === 1 ? '' : 's'} before)`;
    this.d.log(`[jobs] ${job.id}: ${what}`); this._runLogLine(this._runLogFile(job), `[jobs] stop: ${what}`); this._touch(job, { what });
  }
  /** why a main door answered «not read»: the run's own process record, else this machine's list */
  _doorWhy(run) { return run && run._rec && run._rec['pid.json'] && run._rec['pid.json'].state === 'data' ? 'list' : 'record'; }
  /** a time limit's / an until-marker's soft step: its signal, then its clock and its hard step — unless the signal is owed */
  _termDue(job, run, pass = false) {
    this._termRun(job, run, null, pass);
    if (this._termOwes(run)) return;
    job._termAt = job._termAt || now(); this._armKillStep(job, run, this._runScope(job, run));
  }
  /** a job REMOVED WITH ITS STOP whose signal did not go (the list went silent between the press and the signal): no row is left to say it,
   *  so the pass goes on trying from here until the signal goes, or its process is proven gone */
  _removedStopsAgain(L) {
    for (const [job, run] of this._removedStops ? [...this._removedStops] : []) {
      const st = run._termOwed && !run.endedAt ? this._readStamp(job) : null, live = st ? this._liveOf(st, L, run) : false;
      if (live === false) this._removedStops.delete(job);
      else if (live === null) this._termOwe(job, run, { why: this._listingRoad() ? 'list' : 'unread', pass: true });
      else if (!run._termPending) {   // its stopping record read first, as at a press (never one a pass old)
        const go = () => { if (run._termOwed && !run._termPending && !run.endedAt && !this._unreadStopped && !this.readOnly) this._termDue(job, run, true); }, w = this.pressReady(job);
        if (w) w.then(go, go); else go();
      }
    }
  }
  /** a run's SIGTERM — a stop's, a timeout's, an until-marker's — and (round 7) the STOP'S INTENT before it, beside the run's
   *  pid.json: the engine signals the wrapper's GROUP, so the wrapper may handle its child's end before its own signal handler
   *  runs — the intent tells it a stop is in flight all the same (a service's leftovers are stopped with it, not kept) */
  _termRun(job, run, sa = null, pass = false) {   // pass: the sweep's own try (a pass counts once)   // sa: the Stop's own answer of the record (r5238 law 6: read once on that road)
    // B-2c5c, round wwa7r2uc1 (THE MAIN DOOR): the job's main IS this hub — no intent, no signal: refused by name (a stop asked before
    // its stamp existed is no longer asked: the job is not said stopping)
    const hm = this._hubIsMain(job, run, { act: true });
    if (hm) { if (hm === 'unread') this._termOwe(job, run, { why: this._doorWhy(run), pass: true }); this._hubMainRefusal(job, run, job._timedOut ? 'its time limit' : job._untilHit ? 'its until-marker' : 'the stop', hm === 'unread'); if (hm !== 'unread') delete job._stopRequested; return false; }   // 主开发 r13954 R2: «not read» keeps a stop accepted before its stamp — the next paced pass asks again (r15478: owed, its row says it)
    // 主开发 r12417 R8: ONE STOP IN FLIGHT A RUN — a second cause inside its window (a time limit, an until-marker; a second press is the
    // Stop's own «already stopping») JOINS the stop in flight: no second intent, no second signal; its kill step stands; said in its log
    if (run && !run.endedAt && run._stopIntent && (run._termPending || job._termAt) && this._runLive(job, run)) {
      if (!run._termOwed) this._runLogLine(this._runLogFile(job), `[jobs] stop: ${job._timedOut ? 'its time limit' : job._untilHit ? 'its until-marker' : 'a second stop'} joins the stop already in flight (${run._termPending ? 'its intent not yet on disk' : 'its signal already sent'}) — no second signal`);
      return true;
    }
    if (pass && this._owedRests(job, run)) return false;   // r15508 (g)
    if (run && !run.endedAt) {
      // round 10: A STOP GOES ONCE — a wrapper already delivering a stop step itself (its stopping.json: its own stop, an agent's
      // signal to it; or the drain of what its ended job left) is signalled ALONE, the intent saying so — it delivers the rest
      // through its one table (round 9 signalled the whole group again: a process mid-cleanup heard SIGTERM twice, code 143)
      // B-c134 A STOP ENDS THE WHOLE TREE IT STARTED: the tree under the wrapper is read FIRST (a child of its main is re-parented the
      // moment the main dies — and the group's signal reaches the main and the wrapper at once) and rides the intent; the wrapper's stop
      // step delivers it through its ONE table (one SIGTERM a process — the engine sends the tree none). Synchronous, as the release's
      // member walk: procfs, the tree's own cost, bounded — the stop's signal stays in this same tick
      // B-2c5c r1 (M3): a hub in the job's PROCESS GROUP — the engine signals the wrapper alone (_killGroup), so the intent says so
      // (`alone`, `hub`): the wrapper then signals the job's processes itself, once (else it took the group as having heard the stop)
      const st = sa && sa.state === 'data' ? sa.stamp : sa && sa.state === 'missing' ? null : this._readStamp(job), live = !!(st && this._verifyAlive(st)), hubInGroup = live && this._hubInGroup(st);
      // r9287 (3): «not stopping by itself» is never read from a record that could not be read (torn: a wrapper of an older release
      // writes it plainly) — the wrapper is then signalled ALONE (it delivers the stop to its job itself, once: never a second SIGTERM), said
      const sjA = this._ctlAnswer(job, run, 'stopping.json'), sjUnread = sjA.state === 'unreadable' || sjA.state === 'corrupt';
      // 主开发 r13200 (1): «during» (the wrapper's S3: a later stop, pressed during its OWN stop — its late intent never names the end) only
      // from a stop's own stopping record: the DRAIN's (what an ended task left) is no stop of its own, and a Stop pressed then IS the stop —
      // at a missed bound its late intent names the end late (r11118). Unreadable: whose it is unknown, `during` as before
      const ownStopping = sjA.state === 'data' && !(sjA.value && sjA.value.by === 'drain');
      const ctl = this._ctlDir(job, run.startedAt), alone = sjA.state === 'data' || sjUnread || hubInGroup;
      if (sjUnread) this._runLogLine(this._runLogFile(job), `[jobs] stop: its stopping record could not be read (${sjA.state === 'corrupt' ? 'torn' : sjA.code || 'unreadable'}) — its wrapper is signalled alone and stops its job itself`);
      const tree = live ? PI.treeOf([Number(st.pid)], { since: Number(st.starttime) || 0 }) : Object.assign([], { cut: false, keptOut: [] });
      const all = tree.filter((m) => m.pgid !== Number(st && st.pid)), rows = all.slice(0, 256).map((m) => [m.pid, m.starttime, m.pgid, m.comm, m.ppid || 0]);   // B-25a2 (r8908): each row's listed parent — the wrapper judges by it
      const treeCut = tree.cut || all.length > rows.length;   // cure: the intent's row cap is a cut too — said by the wrapper
      // cure (MUST A): the intent names what the wrapper's walk must not enter (the hub, the conversations' holders, the other jobs' wrappers)
      // 主开发 r11118 R1: NO CLOCK DECIDES WHO STOPPED — the intent names ITS RUN (the ctl folder's run id) and ITS WRAPPER (pid and start)
      // and carries an id of its own: the wrapper takes it once, by that identity, never by the age of a file
      const intent = { sig: 'SIGTERM', at: now(), id: `${run.startedAt}-${now()}-${(this._stopSeq = (this._stopSeq || 0) + 1)}`, run: String(run.startedAt), ...(st ? { wrapper: [Number(st.pid) || 0, Number(st.starttime) || 0] } : {}), sender: this._senderIdentity(), ...(alone ? { alone: true } : {}), ...(ownStopping || sjUnread ? { during: true } : {}), ...(hubInGroup ? { hub: true } : {}), ...(rows.length ? { tree: rows } : {}), ...(treeCut ? { treeCut: true } : {}), ...(tree.keptOut && tree.keptOut.length ? { keepOut: tree.keptOut.slice(0, 512) } : {}) };   // 主开发 r9287 (B-574d unit 1 (d)): handed below — the signal rides its landing
      // cure r2 (its own read F6): said only of a wrapper PROVEN gone — a stamp of this boot whose process is not there, no end record — once a run
      if (st && !live && st.bootId === bootId() && PI.aliveIdentity(st, this._actRead(st)) === false && this._ctlAnswer(job, run, 'exit.json').state === 'missing' && !(this._goneSaid || (this._goneSaid = new Set())).has(ctl)) { this._goneSaid.add(ctl); this._runLogLine(this._runLogFile(job), '[jobs] stop: its wrapper had already ended — what the job started could not be read, and may still be running'); }
      if (tree.pruned) this._runLogLine(this._runLogFile(job), `[jobs] stop: its tree walk left alone ${tree.pruned} process${tree.pruned === 1 ? '' : 'es'} it does not own (the hub's, another conversation's or another job's)`);
      // 主开发 r11165 (unit A): THE DELIVERY IS THE BASE's — the group at the intent's landing AND at its bound (the wrapper alone only where
      // it already stops itself, or the hub stands in its group): the kernel tells the job at the engine's signal, whatever the wrapper does
      // 主开发 r12417 R1 / R4: at the BOUND (the intent not landed) the group branch carries the stop's WORD — written at the act, inside
      // _killGroup, after its own judgements, immediately before the group's signal; never on the leader-alone road
      const send = (landed = true) => (alone ? this._signalWrapper(job, 'SIGTERM') : this._killGroup(job, 'SIGTERM', landed ? null : { run, intent }));
      if (!live) {   // nothing standing to hear it: the intent handed, the signal as before
        this._stopIntent(job, run, ctl, intent, null);
        const went = send();
        if (went) this._termWent(job, run); else if (!this._termOwe(job, run, { pass }) && run._tryWhy === 'gone' && !run._termSent) run._termNone = true;   // 主开发 r15427: not READ is owed; proven gone (or no record): a hard step on its scope says that none was sent (r15508 (d): there alone, never over a signal that went)
        return went;
      }
      this._stopIntent(job, run, ctl, intent, send);
      return true;   // the stop is in flight: its signal goes at the intent's landing (or its bound)
    }
    return this._killGroup(job, 'SIGTERM');
  }
  /** 主开发 r9287 (B-574d's jobs slice, unit 1 (d)): THE STOP's INTENT ON DISK BEFORE ITS SIGNAL — stop.json handed to the store writer
   *  (its own store, the ANSWER lane, urgent), never written on the stop's turn; `send` (its SIGTERM) RIDES ITS LANDING, on the writer's
   *  synchronous road (durable's answer: at a stop, inside the exit's flush). At STOP_INTENT_MS the signal goes ALL THE SAME and the
   *  run's log says so — a stop is never held on a disk. The stop's clock (_termAt) is stamped at the signal; the kill step and the
   *  ladder wait while it is pending (run._termPending). → the run's record of it: {landed, words, waiters, word (r13200: its group signalled with the stop's word)} */
  _stopIntent(job, run, ctl, intent, send) {
    const file = path.join(ctl, 'stop.json'), W = this._writer();
    const rec = run._stopIntent = { landed: null, words: '', waiters: [] };
    let handErr = null;
    // ITS `at` IS ITS WRITE's: the wrapper counts the stop's grace from the intent's own instant (its round 8) and the signal follows the
    // landing — stamped at the press, the landing's wait came off the job's grace (a job that ends on SIGTERM was killed at it)
    try { W.dirty(file, { name: 'jobs-stop.write', produce: () => JSON.stringify({ ...intent, at: now() }), rank: 0, urgent: true, answers: true }); } catch (e) { handErr = (e && e.message) || String(e); this.d.log(`[jobs] ${job.id}: its stop's intent could not be handed — ${handErr}`); }
    if (!send) return rec;
    run._termPending = true;
    const done = (ok) => {
      if (rec.landed !== null) return;
      rec.landed = !!ok;
      delete run._termPending;
      const runLog = run.log || path.join(this._ctlDir(job, run.startedAt), 'current.log');   // THIS run's log, never a later run's
      // r9404 (b): the words say what happened — the clock only when the bound ran out; a write refused at once, or never handed, says its cause
      let cause = '';
      if (!ok) { let why = null; try { why = handErr ? null : W.whyNotDurable(file); } catch { why = null; } cause = `its stop's intent ${handErr ? `could not be handed (${handErr})` : why && why.why === 'failed' ? `could not be written (${why.code || 'a write error'})` : `did not reach the disk in ${(this.d.stopIntentMs ?? STOP_INTENT_MS) / 1000} s`}`; }
      // 主开发 r13200 (2): AND THE ROAD's, said once its signal is made (the road is known only at the act): on the word's road (r12417: the
      // group signalled with the stop's word in memory) the wrapper takes the stop as the engine's, from the word; on every other road it
      // stops by its own walk; r13356 (2): where the run had ended, that nothing was signalled — said ONCE (the kill law's line not again)
      const say = (tail = null) => { if (!cause) return; rec.words = `${cause} — ${tail || (rec.word ? "its group was signalled with the stop's word in memory: the wrapper takes the stop as the engine's" : 'the wrapper stops by its own walk')}`; this._runLogLine(runLog, `[jobs] stop: ${rec.words}`); this.d.log(`[jobs] ${job.id} ${rec.words}`); };
      // r9404 (THE KILL LAW): the signal is BOUND TO ITS RUN — a run that ended while its intent waited (a restart's next run may be
      // stamped by now: the job's latest stamp is not this run's) gets nothing, said in its own log
      if (!this._runLive(job, run)) { say('its run had ended, nothing was signalled'); return this._stopNoRun(job, run, rec, runLog, !!cause); }
      let went = false;
      run._atLanding = true;   // r15165 (c): an owed stop says its own words, never the main door's beside them (_hubMainRefusal)
      try { went = send(!!ok); } catch (e) { this.d.log(`[jobs] ${job.id}: its stop's signal failed — ${(e && e.message) || e}`); } finally { delete run._atLanding; }
      say(went ? null : 'no signal was sent');
      // 主开发 r15427 (P2): A SIGNAL THAT DID NOT GO STARTS NO CLOCK and arms no hard step: owed by name, tried again by the pass
      if (!went && this._termOwe(job, run)) { for (const w of rec.waiters.splice(0)) { try { w(); } catch { } } return; }
      if (went) this._termWent(job, run);
      if (job._termAt) job._termAt = now();   // the stop's clock runs from its signal
      const owed = run._stepOwed; delete run._stepOwed;   // its kill step from the signal too: a second after the wrapper's grace, never inside it
      if (owed && this._runLive(job, run)) this._armKillStep(job, run, owed.scope);
      for (const w of rec.waiters.splice(0)) { try { w(); } catch { } }
    };
    if (handErr) { done(false); return rec; }   // r9404: never handed — durable() would find no store and answer «landed»
    try { W.durable(file, { timeoutMs: this.d.stopIntentMs ?? STOP_INTENT_MS, answer: done }); } catch { done(false); }
    return rec;
  }
  /** 主开发 r11256 (S2): THE INTENT NAMES ITS SENDER — this hub by its number AND its start (read once a life from its own line in the
   *  kernel's table); the wrapper takes an intent as the telling in hand only while that sender still stands. No table: a start of 0,
   *  which the wrapper reads as «cannot be read» (the safe side) */
  _senderIdentity() { if (this._sender) return this._sender; const st = Number(PI.starttimeOf(process.pid)) || 0, id = [process.pid, st]; if (st > 0) this._sender = id; return id; }   // r11345 (a): a FAILED read is never kept — read again at the next stop
  /** the SIGTERM (or `sig`) to a run's WRAPPER ALONE, its identity proven at the act (A5: never a kept record taken for proof) */
  _signalWrapper(job, sig) {
    const run = job.runs && job.runs[job.runs.length - 1], stamp = this._readStamp(job), live = this._verifyAlive(stamp);
    const r = live ? PI.signalIdentity(stamp, sig, { what: `job ${job.id}'s wrapper`, ...this._actRead(stamp) }) : { ok: false, why: live === null ? 'unknown' : 'gone' };   // r12779 B3: one read an act
    if (run) { if (r.ok) delete run._tryWhy; else run._tryWhy = r.why; }   // r15508 (c)
    return !!r.ok;
  }
  /** 主开发 r12417 R2 / r12425 (1): THE STOP's WORD's PLACE — a folder of THIS hub's own under a MEMORY file system, judged ONCE a hub
   *  life (its first spawn or its boot's sweep): the root's kind PROVEN memory by its own statfs before anything is made; the folder
   *  (vibespace-<uid>-<12 hex of this hub's data folder>: two hubs, two users never meet) judged by lstat — never through a link: a
   *  real folder, this user's, mode 0700 — made with 0700 when absent. Anything else (a link, another user's, wider, not memory, not
   *  Linux, unreadable) is REFUSED, said once: every stop then takes the group road as before (R6). → { dir } | { why } */
  _wordPlace(boot = false) {
    if (this._wordPlaceRes) return this._wordPlaceRes;
    const root = this.d.stopWordRoot === undefined ? STOP_WORD_ROOT : this.d.stopWordRoot, uid = typeof process.getuid === 'function' ? process.getuid() : -1;
    // r12574 A5: AT THE BOOT (`boot`) the same judge in the same order — the root's kind first — keeps and says nothing it refuses and makes nothing:
    // the first spawn that hands a place judges it again and says it
    const no = (why) => { if (boot) return null; this._wordPlaceRes = { why }; if (root) this.d.log(`[jobs] the stop's word has no memory place here (${why}) — a stop whose intent misses its bound signals the group as before, said in its run's log`); return this._wordPlaceRes; };
    if (!root) return no('no memory place asked for this hub');
    if (process.platform !== 'linux' || uid < 0) return no('not Linux');   // R9: the word is Linux's (the kernel's process table and its memory file system)
    let kind = 0;
    try { kind = Number(fs.statfsSync(root).type) >>> 0; } catch (e) { return no(`${root} could not be read (${(e && e.code) || e})`); }   // (one) the root's kind: memory, PROVEN before anything below
    if (!MEMORY_FS.has(kind)) return no(`${root} is not a memory file system`);
    const dir = path.join(root, `vibespace-${uid}-${crypto.createHash('sha256').update(path.resolve(this.d.dataDir)).digest('hex').slice(0, 12)}`);
    const judged = () => { const st = fs.lstatSync(dir); return st.isSymbolicLink() ? 'a link' : !st.isDirectory() ? 'not a folder' : st.uid !== uid ? 'another user\'s' : (st.mode & 0o777) !== 0o700 ? `of mode ${(st.mode & 0o777).toString(8)}, not 700` : ''; };   // lstat: the name's OWN facts, never a link's target
    let bad = '';
    try { bad = judged(); } catch (e) {
      if (!e || e.code !== 'ENOENT') return no(`its folder could not be read (${(e && e.code) || e})`);
      if (boot) return null;   // r12425 (2): a hub that never stopped a job at its bound makes nothing in the shared memory place at its start
      try { fs.mkdirSync(dir, { mode: 0o700 }); bad = judged(); } catch (e2) { return no(`its folder could not be made (${(e2 && e2.code) || e2})`); }   // made ONCE a hub life; a name made meanwhile by another (EEXIST) is refused
    }
    if (bad) return no(`its folder ${dir} is ${bad}`);
    this._wordPlaceRes = { dir };
    this._wordSweep(dir);   // r12425 (2): what an ended hub left there — off the loop
    return this._wordPlaceRes;
  }
  /** the run's two names in the place: its WORD (the engine's) and its STOPPING (the wrapper's own, r12417 R8) */
  _wordPaths(dir, jobId, runId) { const b = path.join(dir, `${jobId}-${runId}`); return { word: `${b}.word`, stopping: `${b}.stopping` }; }
  /** R6: the GROUP AS TODAY where the word cannot be used — said in plain words in the run's log, and COUNTED (a number a hub life) */
  _wordLimit(job, run, why) {
    const n = this._wordCount();
    this._runLogLine(run.log || path.join(this._ctlDir(job, run.startedAt), 'current.log'), `[jobs] stop: its stop's intent missed its bound and its wrapper cannot have the stop's word (${why}): its job's processes may hear the stop twice (${n} stop${n === 1 ? '' : 's'} at its bound without its word since this hub started)`);
  }
  /** r12574 A4: ONE count a hub life of the stops at their bound that went without their word — every limit above and a group's signal not made */
  _wordCount() { this._wordLimitN = (this._wordLimitN || 0) + 1; return this._wordLimitN; }
  /** 主开发 r12417 R1 / R3 / R4 / R8, r12425 (3): THE GROUP's SIGNAL AT THE BOUND, WITH ITS WORD — called from _killGroup on the group
   *  branch only, after its own judgements. THE SYNCHRONOUS CALLS HERE, each to MEMORY, none to the data disk, the first proving it:
   *  (1) the place's kind (statfs), (2) the ONE read of the wrapper's stopping, (3) the word's write, (4) its rename; (5) its taking
   *  back, only where the group's signal was not made. The word = the intent (its run, its id, its wrapper, its sender, the press's
   *  tree rows — never a new walk) with the signal's own time: the listener counts its grace from it */
  _groupWithWord(job, stamp, { run, intent }) {
    // 主开发 r15165 (b): the act's one read handed to each signal here too — never a second listing on the loop, and a refusal over it is «not read» (_termOwe)
    const what = `job ${job.id}`, read = this._actRead(stamp), tried = (r) => { if (!r.ok) run._tryWhy = r.why; return r.ok; }, group = () => tried(PI.signalIdentity(stamp, 'SIGTERM', { group: true, what, ...read }));   // R6: the group as today; tried (r15508 (c)): why it did not go
    const log = (l) => this._runLogLine(run.log || path.join(this._ctlDir(job, run.startedAt), 'current.log'), `[jobs] stop: ${l}`);
    const place = this._wordPlace(), hears = Array.isArray(stamp.hears) && stamp.hears.includes('stop-word');
    if (!place.dir) { this._wordLimit(job, run, place.why || 'no memory place here'); return group(); }   // r12630 (2): the place's judge's own reason
    if (!hears) { this._wordLimit(job, run, 'an older wrapper, or one handed no word place: it reads no word'); return group(); }
    const p = this._wordPaths(place.dir, job.id, run.startedAt);
    // r12574 M2: the claim is for the path the wrapper was HANDED — the word's road only where that path is this hub's own for this run (an
    // update's window starts a new wrapper under an older hub's spec; a place refused in one life and present in the next; a data folder
    // read as another string in two lives): anywhere else the group as before, said and counted
    if (stamp.stopWord !== p.word) { this._wordLimit(job, run, 'its wrapper was handed another word place, or none'); return group(); }
    let kind = 0; try { kind = Number(fs.statfsSync(place.dir).type) >>> 0; } catch { kind = 0; }   // (1) PROVEN memory before any call below
    if (!MEMORY_FS.has(kind)) { this._wordLimit(job, run, 'its place is no longer a memory file system'); return group(); }
    let sp = null;
    try { sp = JSON.parse(fs.readFileSync(p.stopping, 'utf8')); } catch (e) { if (!e || e.code !== 'ENOENT') { log(`its wrapper's own stopping could not be read in memory (${(e && e.code) || 'torn'}) — its group is signalled as before`); this._wordLimit(job, run, 'its wrapper\'s stopping unread'); return group(); } }   // (2)
    if (sp && Array.isArray(sp.wrapper) && Number(sp.wrapper[0]) === Number(stamp.pid) && (!Number(sp.wrapper[1]) || !Number(stamp.starttime) || Number(sp.wrapper[1]) === Number(stamp.starttime))) {
      log(`its wrapper is already stopping (${String(sp.by || 'its own stop').slice(0, 40)}) — the wrapper alone hears it and tells its processes once`);   // R8: its one table already tells them
      return tried(PI.signalIdentity(stamp, 'SIGTERM', { what: `${what}'s wrapper`, ...read }));
    }
    try { fs.writeFileSync(`${p.word}.tmp`, JSON.stringify({ ...intent, at: now(), word: 1 }), { mode: 0o600 }); fs.renameSync(`${p.word}.tmp`, p.word); }   // (3), (4)
    catch (e) { log(`its stop's word could not be written in memory (${(e && e.code) || e}) — its group is signalled as before`); this._wordLimit(job, run, 'its word unwritten'); return group(); }
    const r = PI.signalIdentity(stamp, 'SIGTERM', { group: true, groupOnly: true, what, ...read });   // R4: the group only — never a leader after a word
    if (r.ok && run._stopIntent) run._stopIntent.word = true;   // 主开发 r13200 (2): the bound's words say this road (said once the signal is made)
    if (!r.ok) { try { fs.unlinkSync(p.word); } catch { } log(`its group's signal was not made (${r.why}) — its word taken back (${((n) => `${n} stop${n === 1 ? '' : 's'} at its bound without its word since this hub started`)(this._wordCount())})`); }   // (5) R3; r12574 A4: counted
    return tried(r);
  }
  /** r12425 (2): at the boot, the place is judged (and its folder swept) ONLY where this hub's folder already exists — a hub that never
   *  stopped a job at its bound makes nothing in the shared memory place at its start */
  _wordBoot() { this._wordPlace(true); }   // r12574 A5: the root's kind PROVEN first (its statfs), then the folder's own facts — the one judge
  /** at the engine's end its memory folder goes only when EMPTY and NO RUN LIVES (r12574 A3: a live run's wrapper holds a path in it — its
   *  stopping is written there at its stop and the next life reads it; the folder gone, that write would fail until a next life made it) */
  _wordEnd() {
    const place = this._wordPlaceRes;
    if (!place || !place.dir) return;
    for (const job of this.jobs.values()) { const last = job.runs && job.runs[job.runs.length - 1]; if (last && !last.endedAt) return; }
    try { fs.rmdirSync(place.dir); } catch { }
  }
  /** the run's word and its wrapper's stopping go with the run (off the loop: memory, but never awaited) */
  _wordGone(job, run) {
    const place = this._wordPlaceRes;
    if (!place || !place.dir || !run) return;
    const p = this._wordPaths(place.dir, job.id, run.startedAt);
    for (const f of [p.word, `${p.word}.tmp`, p.stopping, `${p.stopping}.tmp`]) fs.promises.unlink(f).catch(() => { });
  }
  /** 主开发 r12425 (2): A WORD LEFT BY A HUB THAT ENDED between its write and its run's end — removed by the next start's sweep of its
   *  OWN folder, off the loop, never one of a run that still lives (this engine's record: the job's last run, not ended). Meanwhile a
   *  stale word does nothing: it names its stop and its sender, a hub that ended — no listener takes it (intentStands) */
  _wordSweep(dir) {
    fs.promises.readdir(dir).then((names) => Promise.all(names.map((n) => {
      const m = /^(.+)-(\d+)\.(word|stopping)(\.tmp)?$/.exec(n);
      if (!m) return null;
      const job = this.jobs.get(m[1]), last = job && job.runs && job.runs[job.runs.length - 1];
      if (last && String(last.startedAt) === m[2] && !last.endedAt) return null;   // its run still lives: never removed
      return fs.promises.unlink(path.join(dir, n)).catch(() => { });
    }))).catch(() => { });
  }
  /** 主开发 r9404 (THE KILL LAW): a stop whose run ended while its intent waited — nothing signalled (the job's latest stamp may be a
   *  restart's next run), said in THAT run's log; its owed kill step dropped, its replies answered */
  _stopNoRun(job, run, rec, runLog, said = false) {
    const w = `its run ended before its stop's intent landed — nothing signalled`;
    rec.noRun = w;   // 主开发 r9488: said in the Stop's reply too (intent.signalled: false), not only in the run's log
    if (!said) { this._runLogLine(runLog, `[jobs] stop: ${w}`); this.d.log(`[jobs] ${job.id}: ${w}`); }   // r13356 (2): the bound's words said it once
    delete run._stepOwed;
    for (const x of rec.waiters.splice(0)) { try { x(); } catch { } }
  }
  /** 主开发 r15478 (P2): the reply of a press whose signal is owed — never «stopping», never «already stopping»: what the row says */
  _termOwedReply(run) { const owed = this._termOwedRow(run); return { ok: true, hadProc: false, waits: 'signal', already: undefined, words: owed.words, owed, intent: { onDisk: !(run._stopIntent && run._stopIntent.landed === false), signalled: false, words: owed.words } }; }
  /** …and the standing fact as the row and the reply carry it (the page words it in the reader's language from its cause, reason and count) */
  _termOwedRow(run) { const o = run._termOwed; return { cause: o.cause, why: o.why, tries: o.tries, since: o.since, words: termOwedWords(o) }; }
  /** 主开发 r9287 (d): THE PERSON's STOP IS ATTENDED — its reply waits for the stop's intent at most the intent's bound (on the writer's
   *  synchronous road: a reply waiting at a stop goes out inside the exit's flush) and SAYS IT where the intent did not land */
  stopIntentAnswer(job, r, cb, { actSeen = false, scopeSeen = false } = {}) {
    const run = job && job.runs && job.runs[job.runs.length - 1], rec = run && run._stopIntent;
    // 主开发 r15508 (b): a FORCED stop of a job in a scope of its own: the reply waits for that kill's answer, inside the same bound (what did not go is owed, and said); r15520 (a): unanswered at the bound, it says that — never read as stopped
    const sk = !scopeSeen && r && !r.error && job && job._stopForce && this._runLive(job, run) ? job._scopeKilled : null;
    if (sk && sk.p && sk.r === undefined) { const on = () => { if (sk.r === undefined) r.kill = { pending: true, words: 'its kill is still being judged (its scope has not answered yet) — it goes on' }; this.stopIntentAnswer(job, r, cb, { actSeen, scopeSeen: true }); }; this._within(sk.p, this.d.killActMs ?? KILL_ACT_MS).then(on, on); return; }
    // B-6eab (主开发 r11363 (c)): a FORCED stop's reply waits for its kill act — at most until the act's bound (KILL_ACT_MS from the act's
    // start) — and says what it held back (a process it could not judge: never killed blind); past the bound it answers all the same
    const act = job && job._killAct;
    if (!actSeen && r && act && act.run === run && !(act.done && act.walkDone !== false)) {   // the follow's K4 (主开发 r11626): and its mark walk's answer
      let fired = false;
      const resume = () => { if (fired) return; fired = true; clearTimeout(tm); if (!act.done) r.kill = { pending: true, words: 'its kill is still being judged (the shapes of its processes are read off the hub\'s loop) — it goes on' }; else if (!act.walkDone) r.kill = { pending: true, ...(act.r && act.r.unjudged ? { held: act.r.unjudged } : {}), words: this._actPending(act) }; this.stopIntentAnswer(job, r, cb, { actSeen: true }); };
      const tm = setTimeout(resume, Math.max(0, act.at + (this.d.killActMs ?? KILL_ACT_MS) - now()));
      tm.unref?.();
      act.waiters.push(resume);
      return;
    }
    if (r && act && act.run === run && act.done && act.r && act.r.unjudged && !r.kill) r.kill = { held: act.r.unjudged, words: this._actLeft(act.r).replace(/^; /, '') };   // B-6eab (c): what the act held back
    const go = () => { if (r && !r.error && this._termOwes(run)) Object.assign(r, this._termOwedReply(run)); else if (r && rec && (rec.landed === false || rec.noRun)) r.intent = { onDisk: rec.landed !== false, ...(rec.noRun ? { signalled: false } : {}), words: [rec.landed === false ? rec.words : '', rec.noRun && rec.landed !== false ? rec.noRun : ''].filter(Boolean).join('; ') }; cb(); };   // r9488: every reply waiting on THIS stop gets its words (a new press dropped a settled record first: stop())
    if (!rec || rec.landed !== null || !run._termPending) return go();
    rec.waiters.push(go);
  }
  /** ITS WRAPPER IS PROVEN GONE (round 7) — a reap's precondition: the run's pid.json read and whole, and its process not there
   *  (another boot, its /proc row gone, its start time another, a zombie). An unreadable or malformed stamp or an unreadable
   *  /proc proves nothing: '' when proven, else why not ('alive', or the words of what could not be read) */
  _wrapperUnproven(stamp) {
    if (!stamp) return 'pid.json unreadable';
    if (!stamp.pid || !stamp.bootId || !Number.isFinite(Number(stamp.starttime))) return 'pid.json incomplete';
    // round 8: a start of 0 is none (the wrapper's own read of it failed) — proof only that NO process holds its pid now
    if (!(Number(stamp.starttime) > 0)) return stamp.bootId === bootId() && PI.stateOf(stamp.pid) && !PI.hasEnded(stamp.pid) ? 'pid.json incomplete' : '';
    if (stamp.bootId !== bootId()) return '';
    const a = PI.aliveIdentity(stamp);
    return a === false ? '' : a === true ? 'alive' : '/proc cannot read it';
  }
  /** a run whose wrapper is gone: what is still in its scope belongs to an ENDED run — killed, and said on the run. True once
   *  done (nothing there, or killed and read empty); false when it did not finish (round 5: the caller judges the run without
   *  it). Round 6 — ONE ROAD: a reap that did not finish ENQUEUES ITSELF (_reapLater) whoever started it — the boot (whose
   *  answer was dropped: a task's, a cron child's or a non-replayed service's old scope kept its processes for ever, unsaid), the
   *  sweep, a start (_clearBefore) — and every tick retries it, whatever its job's state. One reap per run in flight: a second
   *  caller awaits the first. */
  _reapScope(job, run) {
    const inflight = this._reaping || (this._reaping = new WeakMap());
    if (run && inflight.has(run)) return inflight.get(run);
    const p = this._reapOnce(job, run).then((done) => {
      if (run && done) { this._killReaped(job, run); this._reapLater.delete(run); (this._reaped || (this._reaped = new WeakSet())).add(run); if (run._scopeOwed) this._owedSettle(job, run); }
      else if (run && !this._reapLater.has(run)) this._reapLater.set(run, { job, tries: 0 });
      return done;
    });
    if (run) { inflight.set(run, p); p.then(() => inflight.delete(run), () => inflight.delete(run)); }
    return p;
  }
  async _reapOnce(job, run) {
    { const w = this._recAwait([[job, run, 'bound.json']]); if (w) await w; }   // row B-1ec1 slice A (主开发 r14247, the root): the reap CAN wait — its bound record answered before its scope is read (never «not read yet» for «could not be read»)
    const scope = this._runScope(job, run);
    if (scope && scope.unread) {   // r9287 (3): its bound record not read — never «nothing to reap»: said once, read again at the next pass
      const st = run._reap || (run._reap = {});
      st.last = { why: 'bound', code: scope.why };
      if (!st.boundSaid) { st.boundSaid = true; const what = `its bound record could not be read (${scope.why}) — its scope is not reaped yet; it is read again`; this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what }); }
      return false;
    }
    if (!scope || !scope.dir) return true;
    { const w = this._recAwait([[job, run, 'exit.json']]); if (w) await w; const ek = run._rec && run._rec['exit.json']; if (recWaits(ek)) { (run._reap || (run._reap = {})).last = { why: 'exit', code: ek.code }; return false; } }   // row B-1ec1 slice B: the reap CAN wait — its exit record answered first; not answered within its bound: the reap defers (the next tick asks again), never «no exit record»; its follow (主开发 r14450 R2): with its own cause (the exit record), uncounted
    // B-2c5c unit 1: its MAIN WAS THE HUB (the wrapper's record) — what its scope holds is the hub's (its conversations, its helpers): never
    // reaped, whatever road asked (said once)
    { const ex = this._readExit(job, run); if (this._hubMainOf(run, ex)) { if (!run._hubMainSaid) { run._hubMainSaid = true; this.d.log(`[jobs] ${job.id}: its main process was the VibeSpace hub — what is left in its scope is the hub's: not reaped`); } return true; } }
    const st = run._reap || (run._reap = {}); // this run's reap across its attempts (runtime only): the count it read, its kill
    // round 7: ONLY A WRAPPER PROVEN GONE — an unreadable stamp is no death (a LIVE service's scope was killed blind at a boot
    // that could not read its pid.json): deferred, said once with what could not be read; a wrapper alive after all reaps nothing
    const unproven0 = this._wrapperUnproven(this._ctlJson(job, run, 'pid.json')), unproven = unproven0 && unproven0 !== 'alive' && run._scopeOwed ? '' : unproven0;   // r9178: a one-shot road's hand-over carries its decision
    if (unproven === 'alive') { if (st.unprovenSaid) this._touch(job, { what: 'its wrapper is running after all (its pid.json read again) — nothing reaped' }); delete run._reap; return true; }
    if (unproven) {
      // round 8: its scope read EMPTY (or gone) — nothing of the run runs (the job IS its scope: a person's systemctl kill, or it
      // ended): nothing to reap, and no doubt left for its next start (_runDoubt)
      const pids = await this._scopeProcs(scope);
      if (pids && !pids.length) {
        run._scopeEmpty = true;
        if (st.unprovenSaid) this._touch(job, { what: `its scope is empty — nothing of its last run runs (its wrapper is still not proven gone: ${unproven})` });
        delete run._reap; return true;
      }
      st.last = { why: 'unproven' };
      if (!st.unprovenSaid) {
        st.unprovenSaid = true;
        const what = `cannot prove its wrapper is gone (${unproven}) — its scope is not reaped; if it is gone: systemctl --user kill --signal=KILL ${scope.unit}`;
        this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
      }
      return false;
    }
    // round 7: ONE DEADLINE from the attempt's start — the read, the kill and its confirmation share it (a retry pass waited
    // the read's bound, then the bound again on a kill still in flight: 4 s, not 2)
    const until = now() + (this.d.reapReadMs ?? REAP_READ_MS), left = () => until - now();
    const pids = await this._scopeProcs(scope, left());
    this._unreadMark(scope, pids);   // 主开发 r9134: this pass's own read is the scope's listing — stamped NOW, before the tick judges the pass
    if (pids && pids.length) st.n = Math.max(st.n || 0, pids.length);
    if (pids && !pids.length) { if (st.killed) return this._reapSaid(job, run, scope, 'killed', st.kill && st.kill.out); if (run._scopeOwed) run._owedHow = 'empty'; return true; } // our kill's effect, seen now (r9178: an owed scope read empty)
    // round 6: a read past its bound never leaves an ended run's processes running — the scope is the run's own (its unit names
    // the run's start) and what it holds is an ended run's: its cgroup.kill is written all the same (ONE write per run in flight
    // — a late answer still counts: what it killed is said by the attempt that sees the scope empty). Round 7: a write still in
    // flight from an earlier attempt is INSPECTED, never awaited again
    const fresh = !st.kill, k = st.kill || (st.kill = { out: {} });
    if (fresh) k.p = this._killScope(scope, k.out, this._runWrapper(job, run), pids, { ended: true }).then((r) => { k.r = r; if (r === 'killed') st.killed = true; else if (r !== 'nokill' && st.kill === k) delete st.kill; return r; });
    const r = k.r !== undefined ? k.r : fresh && left() > 0 ? await this._within(k.p, left()) : null;
    // B-6eab's follow (主开发 r11673, B-2c5c R5 and law 4): THE TRY's OWN COUNTS — what its pass around the hub KEPT (a hub for sure, what runs
    // under one, or a member not judged) and how many of those were not judged, and whether this hub stands in the scope — read at the try
    // that is dropped, never the reason the pass went around (its drop words: _reapDropWords0)
    // 主开发 r11674: a pass that READ NOTHING (its first read unanswered) knows nothing of what it kept — nought is not known: the try says what
    // its RUNG read (a hub by its shape: a hub for sure; a member not judged or a newcomer: not judged), never the scope's kill
    const hp = k.out && k.out.hub, readNone = !!(hp && hp.unread && !k.out.hubReads);
    const pass = k.out && (hp || k.out.thisHub) ? { kept: readNone ? 0 : Number((hp || {}).kept) || 0, unjudged: readNone ? 0 : Number((hp || {}).unshaped) || 0, ...(k.out.thisHub ? { thisHub: true } : {}),
      ...(readNone ? (k.out.shaped ? { rungHub: true } : k.out.unshaped || k.out.born ? { rungUnjudged: true } : {}) : {}) } : null;
    // 主开发 r11921 (M2, the law of r11673 / r11674 complete): the try's bound ran out with its KILL STILL JUDGING (the list answered; the
    // kill's shapes still asked off the loop) — said so, with what its rung had read by then: a hub by its shape, or this hub in the
    // scope, gives the hub's words; anything else «could not judge»; never the scope's kill, never «did not answer a read»
    if (r === null && k.r === undefined && pids !== null) { st.last = { why: 'judging', ...(pass || {}), ...(k.out.thisHub ? { thisHub: true } : {}), ...(k.out.shaped ? { rungHub: true } : {}) }; return false; }
    if (r === null || r === 'unread') { st.last = { why: 'unread', ...(pass || {}) }; return false; }
    if (r === 'refused') { st.last = { why: 'refused', code: k.out.code || 'an error', ...(k.out.unshapedLeft ? { unshaped: k.out.unshapedLeft } : {}), ...(pass || {}) }; return false; }   // B-6eab: one it could not judge
    if (r === 'gone') { if (run._scopeOwed) run._owedHow = 'empty'; return true; } // nothing there (it ended on its own meanwhile) — nothing killed, nothing said
    if (r === 'hub') { run._scopeEmpty = true; return this._reapSaid(job, run, scope, r, k.out); }   // B-2c5c: the job's processes killed; the hub stays — never «survived», never retried
    if (r === 'killed') {
      const e = await this._scopeEmpty(scope, Math.min(this.d.reapConfirmMs ?? 1000, Math.max(0, left())));
      if (typeof e === 'number') { st.last = { why: 'survived', n: e }; return false; } // still there: never «killed» unproven — retried
    }
    return this._reapSaid(job, run, scope, r, k.out);
  }
  /** 主开发 r9134: a scope's FIRST unread pass, stamped (its blind kill's bound runs from it); a list that reads clears it — one map
   *  for every road (the reap marks its own read at once: the tick judges the pass the moment it ends) */
  _unreadMark(scope, read) { const since = this._unreadSince || (this._unreadSince = new Map()); if (read !== null) since.delete(scope.unit); else if (!since.has(scope.unit)) since.set(scope.unit, now()); return since; }
  /** 主开发 r9178, THE TWO ONE-SHOT ROADS: the clear's force and the doubt's force (a person's stop of a run not proven gone) write a
   *  scope's kill ONCE; when that writer answers «unread» (or not at all) the run is HANDED to the reap's own passes — the tick reads
   *  the scope again at every pass, uncounted while its bound is ahead, and the bound (UNREAD_KILL_MS from the first unread read of
   *  the scope, by any road) is reached with no second press. `by` names whose decision the reap carries ('clear' | 'stop'): a run
   *  whose wrapper is not proven gone is reaped on it — never one whose wrapper reads alive */
  _handOver(job, run, by) {
    run._scopeOwed = { by, at: now() };
    if (this._reaped) this._reaped.delete(run);
    const e = this._reapLater.get(run);   // a reap already queued (a boot's, unproven): the hand-over is a fresh decision — its tries start again
    if (e) e.tries = 0; else if (!(this._reaping && this._reaping.has(run))) this._reapLater.set(run, { job, tries: 0 });
  }
  /** r9178: a hand-over's reap done — the clear's record settled by what the reap saw (killed, killed around a hub, read empty);
   *  anything else (no cgroup.kill, a wrapper alive after all) leaves it not proven, as the clear stamped it */
  _owedSettle(job, run) {
    const o = run._scopeOwed, how = run._owedHow, l = run.left; delete run._scopeOwed; delete run._owedHow;
    if (!o || o.by !== 'clear' || !l || !l.kept || l.cleared || l.gone || !['killed', 'hub', 'empty'].includes(how)) return;
    delete l.cut; l.cleared = now(); this._dirty = true;
    if (how === 'empty') { const what = 'what its last run left running has ended — its scope read empty'; this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what }); }
  }
  /** r9178: the reap's words for a person's stop it carries — its run was not proven gone, never «its wrapper was gone» */
  _owedWho(run, s) { return s && run && run._scopeOwed && run._scopeOwed.by === 'stop' ? s.replace(/^its wrapper was gone/, 'its owner stopped it (its run not proven gone)') : s; }
  /** r9178 (2): what a one-shot road says when its scope's kill was not written */
  _owedWhy(scope, kr) { return kr === 'unread' ? `its list ${this._listWords(scope)}: its scope is not killed now; it is read again` : `its kill did not answer in ${2 * (this.d.reapReadMs ?? REAP_READ_MS) / 1000} s: its scope is not proven killed now; it is read again`; }
  /** 主开发 r9134: the run's last reap pass read no list and its scope's blind kill is not due yet (UNREAD_KILL_MS from its first
   *  unread pass): the tick keeps it uncounted — REAP_TRIES passes of the tick (≈ 60 s) would drop it at about its bound */
  _unreadAhead(job, run) {
    const last = run && run._reap && run._reap.last, scope = last && last.why === 'unread' ? this._runScope(job, run) : null;
    const t = scope && this._unreadSince ? this._unreadSince.get(scope.unit) : undefined;
    return t !== undefined && now() - t < (this.d.unreadKillMs ?? UNREAD_KILL_MS);
  }
  /** row B-1ec1 slice B's second follow (主开发 r14450 R2 / r14484 (1)): A GATE ON ONE WORD — a reap whose last try waited for its run's exit record
   *  (not answered within its bound) is UNKNOWN, not a failed try: held uncounted (never dropped on «not read»: its scope was never read) */
  _exitAhead(run) { const last = run && run._reap && run._reap.last; return !!last && last.why === 'exit'; }
  /** a reap dropped after its tries (round 7: THREE CAUSES, THREE WORDS — the last attempt's): no read answered; its kill was
   *  refused (the errno); processes survived its kill (the count read) — or nothing more when it could not prove its wrapper
   *  gone (said at the first attempt) */
  _reapDropWords(run, scope, tries) { return this._owedWho(run, this._reapDropWords0(run, scope, tries)); }
  _reapDropWords0(run, scope, tries) {
    const last = (run._reap && run._reap.last) || { why: 'unread' }, n = (run._reap && run._reap.n) || 0, es = (k) => (k === 1 ? '' : 'es');
    // B-6eab's follow (主开发 r11673): THE LAST TRY's OWN COUNTS decide — never the scope's kill while its pass KEPT any member (a hub for sure
    // or one not judged); «holds a hub» only where one was judged a hub for sure (or this hub stands there); «could not judge» where the kept
    // were not judged alone; the systemctl advice only where the last pass kept nothing
    const keptN = Number(last.kept) || 0, unjudgedN = Math.min(keptN, Number(last.unjudged) || 0), sureHub = !!last.thisHub || !!last.rungHub || keptN - unjudgedN > 0;   // r11674: a pass that read nothing — what its rung read
    const hubCmd = `not reaped: its scope holds ${last.thisHub ? 'this VibeSpace hub' : 'a VibeSpace hub of this checkout'} — stop what is left of the job one by one (never systemctl kill its scope: that ends the hub)`;
    const judgeCmd = 'not reaped: stop what is left of the job one by one (never systemctl kill its scope: a process it could not judge may be a VibeSpace hub)';
    const cmd = sureHub ? hubCmd : unjudgedN > 0 || last.rungUnjudged ? judgeCmd : `not reaped: systemctl --user kill --signal=KILL ${scope ? scope.unit : '(its scope)'}`;
    if (last.why === 'unproven') return '';
    // r11921 (M2): its last try's kill was STILL JUDGING — the systemctl advice stands only where the last try's kill ENDED, its pass read the
    // scope and kept nothing; the read answered, so never «did not answer a read»
    if (last.why === 'judging') return `its wrapper was gone and its processes were still being judged when its last try ended (${tries} tries) — ${sureHub ? hubCmd : judgeCmd}`;
    if (last.why === 'bound') return `its wrapper was gone and its bound record could not be read (${last.code}) in ${tries} tries — not reaped: its scope is not known`;   // r9287 (3)
    if (last.why === 'exit') return `its wrapper was gone and its end record has not been read yet (${recWaitWords(last.code)}) in ${tries} tries — not reaped: its scope is read only after it`;   // row B-1ec1 slice B's second follow (主开发 r14484 (1)): its line for the word (a try that waits on it is held uncounted: _exitAhead)
    if (last.why === 'refused') return `its wrapper was gone and its scope ${n ? `still held ${n} process${es(n)}` : 'held processes'} — its kill was refused (${last.code}) in ${tries} tries — ${cmd}`;
    if (last.why === 'survived') return `its wrapper was gone and ${last.n} process${es(last.n)} survived its kill in ${tries} tries — ${cmd}`;
    return `its wrapper was gone and its scope ${this._listWords(scope, `${tries} tries`)} — ${cmd}`;
  }
  /** the reap's words, once, on the run and its journal — what it read (or that no read answered), and what was done */
  /** its fresh read (SHOULD 1): what a scope's list read answered when it gave no list — its errno when it was refused (EACCES, EIO …),
   *  else the bound it did not answer in */
  _listWords(scope, bound) { const has = !!(scope && this._listErr && this._listErr.has(scope.dir)), e = has ? this._listErr.get(scope.dir) : ''; return has ? `could not be read${e ? ` (${e})` : ''}` : `did not answer a read${bound ? ` in ${bound}` : ''}`; }
  _reapSaid(job, run, scope, r, out = null) {
    const n = run._reap && run._reap.n, bound = this.d.reapReadMs ?? REAP_READ_MS;
    const held = this._owedWho(run, n ? `its wrapper was gone and its scope still held ${n} process${n === 1 ? '' : 'es'}` : `its wrapper was gone and its scope ${this._listWords(scope, `${bound / 1000} s`)}`);
    if (run._scopeOwed) run._owedHow = r;
    const words = r === 'killed' && out && out.blindAfter ? `stopped by force: ${held} — its list could not be read for ${out.blindAfter} s: its scope was killed all the same (whatever was in it ended — a VibeSpace hub the job started among it, if there was one)` : r === 'killed' ? `stopped by force: ${held} — its scope was killed` : r === 'hub' ? `stopped by force: ${held} — ${this._hubScopeWords(out)}` : `${held} — not killed: this kernel has no cgroup.kill — systemctl --user kill --signal=KILL ${scope.unit}`;
    delete run._reap;
    run.forced = run.forced || words;
    this.d.log(`[jobs] ${job.id} ${words}`);
    this._touch(job, { what: words });
    return true;
  }
  /** a killed scope read EMPTY within `ms` (true) — still holding processes at the end (round 7: how many — the last read's
   *  count), no read answered (null); every read inside `ms` */
  async _scopeEmpty(scope, ms) {
    const until = now() + ms;
    let seen = null;
    for (;;) {
      const p = await this._scopeProcs(scope, Math.max(1, until - now()));
      if (p) { if (!p.length) return true; seen = p.length; }
      if (now() >= until) return seen;
      await pause(Math.min(50, Math.max(1, until - now())));
    }
  }
  /** WHAT A SERVICE KEPT (round 5, the ruling of 2026-10-27: a service's processes are its own while it runs) — what its last
   *  run left running is stopped when the service stops, parks, is removed, or before its next run starts: SIGTERM, the grace,
   *  then by force; said. The scope's processes on the cgroup rung, else the ones its wrapper named by identity (pid, start,
   *  boot — a rung without a scope). Once per run; a second caller awaits the first. */
  _clearKept(job, run) {
    const l = run && run.left;
    if (!l || !l.kept || l.cleared || l.gone) return Promise.resolve();
    const inflight = this._clearing || (this._clearing = new WeakMap());
    if (inflight.has(run)) return inflight.get(run);
    const p = this._clearKeptOnce(job, run, l).finally(() => inflight.delete(run));
    inflight.set(run, p);
    return p;
  }
  async _clearKeptOnce(job, run, l) {
    // 主开发 r14210 M4: THE CLEAR CAN WAIT — both records awaited (the promise form, the line's own bound); a cut below only for an ANSWERED
    // failure or the read's bound itself (ETIMEDOUT); a wait in the line or a full line defers and saves nothing (the next decision asks again)
    { const w = this._recAwait([[job, run, 'bound.json'], [job, run, 'pid.json']]); if (w) { const ans = await w; if (ans.some((a) => recWaits(a) && a.code !== 'ETIMEDOUT')) return; } }   // an answer already in hand awaits nothing (the clear's own order, as the base's)
    const grace = this._graceMs(), scope = this._runScope(job, run), ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk
    if (scope && scope.unread) { if (!l.cut) l.cut = { at: now(), why: `its bound record could not be read (${scope.why}) — what it left is not judged` }; this._dirty = true; return; }   // 主开发 r9287 (3): a bound record not read — never the group's road taken on it; held not proven, the next decision reads it again
    { const pa = this._recKept(job, run, 'pid.json'); if (pa.state === 'unreadable') { if (!l.cut) l.cut = { at: now(), why: `its process record could not be read (${pa.code}) — what it left is not judged` }; this._dirty = true; return; } }   // row B-1ec1 slice A (r14077 (d)): not read is never «nothing left»
    let until = now() + grace;   // 主开发 r8477 (2): the group road starts it again at its first soft signal (its first walk is awaited before it)
    const recorded = (l.pids || []).map(([pid, starttime]) => ({ pid, starttime, bootId: l.boot || '' }));
    const sent = new Map(); // pid → identity: every process its SIGTERM reached (a pid is never an identity — B-1cc6: read and proven by the one module)
    // B-e212's SECOND ROAD (主开发 r8131 (l)): what a process that HEARD this clear's SIGTERM starts is its own work in the grace — never
    // signalled before the deadline, where the kill meets it with the rest. Judged by the shipped twin's sparedOf over this clear's OWN
    // listing (PI.clearPoll: each new pid read ONCE, its parent from the same stat read) and the SIGTERMs of this clear that LANDED
    const landedK = new Set(), sparedK = new Set(), spared = new Map(), known = new Map(), seenK = new Set(), keyOf = (id) => `${id.pid}:${id.starttime}`;
    const alive = (id) => PI.aliveIdentity(id) === true;
    const heard = (k) => landedK.has(k) || sparedK.has(k);
    const term = (ids) => { const hubs = this._hubTest(ownW); for (const id of ids) if (id && !sent.has(id.pid) && !hubs(id.pid) && PI.aliveIdentity(id) === true && !sparedK.has(keyOf(id))) { sent.set(id.pid, id); const r = PI.signalIdentity(id, 'SIGTERM'); if (r && r.ok) landedK.add(keyOf(id)); } };   // B-2c5c: never the hub's
    // 主开发 r8458 MUST 1: a row is spared only when it FIRST APPEARS in a later listing under one that heard — never one an earlier
    // listing (the first is taken before any signal) already held: a child K had before the clear hears the soft signal with it.
    // (b) the hub's own test stands where the spare is used. A number reused inside one clear keeps the identity first read for it
    // (`known`, never read again): it hears no soft signal of ours, and the deadline's kill (the scope's, the group's) still meets it
    const spare = (ids, lst) => { const hubs = this._hubTest(ownW); for (const id of ids) if (lst.spare.has(id.pid) && !sent.has(id.pid) && !seenK.has(keyOf(id)) && !hubs(id.pid)) { sparedK.add(keyOf(id)); spared.set(id.pid, id); } };
    // the group road's walk: ITS rows are the listing (each row's start and parent read once, in the walk); a parent no row of it is no parent
    const walkPoll = (rows) => PI.clearPoll(rows.map((id) => id.pid), { known: new Map(rows.map((id) => [id.pid, { id, ppid: Number(id.ppid) || 0 }])), readStat: () => null, heard });
    let firstListed = false;   // the scope road's first listing (or the record, on the blind path) spares nothing
    // B-6eab (主开发 r11363): the shapes this clear judges by are read OFF the loop — asked for what is not kept (at most CLEAR_SHAPE_ASKS
    // asks a clear, each within KILL_ACT_MS of its own act); one still unread is HELD (never signalled blind) and counted
    let shapeAsks = 0;
    const shaped = async (pids) => {
      const h = this._hubTest(ownW); for (const p of pids || []) h(Number(p));
      const u = h.unknown || new Set();
      if (u.size && shapeAsks < CLEAR_SHAPE_ASKS) { shapeAsks++; await this._askShapes([...u], this._askBy(now())); }
    };
    const unshapedOf = (pids) => { const h = this._hubTest(ownW), su = this._hubTest(ownW, { unknownAs: false }); return (pids || []).map(Number).filter((p) => h(p) && !su(p)); };
    let unshapedN = 0;
    const poll = (ps) => { const lst = PI.clearPoll(ps, { known, readStat: (p) => PI.statRest(p), bootId: PI.bootIdOf(), heard }); if (firstListed) spare(lst.ids, lst); for (const id of lst.ids) seenK.add(keyOf(id)); firstListed = true; term(lst.ids); };   // one poll: what first appears under one that heard is spared, the rest hear SIGTERM
    let n = 0, force = false, blind = false, seen = null, owed = '';
    const sparedEnd = new Set();   // B-e212's second road: of the spared, what the deadline's kill met
    let notStopped = 0, notRead = 0;   // 主开发 r8777 / r8803 (b): of what the group road's hard end met, what still stood after its bounded wait, and what could not be read
    // an ended walk in its own words; 主开发 r8607 (4): what the second read of the record's own answered, said beside it
    const endedSaid = (s) => `${require('./server/marked-walk.js').endedWords(s.ended)}${s.again === 'read' ? '; its record\'s own processes read again' : s.again ? `; a second read of its record's own ${s.again === 'deadline' ? 'was ended at its bound too' : 'did not answer either'}` : ''}`;
    if (scope && scope.dir) {
      // round 6: a read past its bound is no reason to skip the grace — SIGTERM BLIND to what the run recorded (the wrapper names
      // a kept scope's processes too), the read retried through the grace, what it then lists SIGTERMed as it appears
      const ownOf = async (ps) => { if (!ps) return ps; await shaped(ps); const hubs = this._hubTest(ownW); unshapedN = unshapedOf(ps).length; return ps.filter((x) => !hubs(x)); };   // B-2c5c: what the hub runs inside the scope is not the run's (small 4: one memo a pass); B-6eab: nor one not judged
      let pids = await ownOf(await this._scopeProcs(scope));
      if (pids) poll(pids); else { blind = true; await shaped(recorded.map((id) => id.pid)); for (const id of recorded) seenK.add(keyOf(id)); term(recorded); }   // B-6eab: the record's shapes too
      n = Math.max(pids ? pids.length : 0, sent.size + spared.size);
      while ((pids === null || pids.length) && now() < until) {
        await pause(50);
        const p = await ownOf(await this._scopeProcs(scope));
        if (p) { poll(p); pids = p; n = Math.max(n, sent.size + spared.size); }
      }
      if (pids === null || pids.length) {
        for (const id of spared.values()) if (PI.aliveIdentity(id) === true) sparedEnd.add(keyOf(id));   // met by the deadline's kill
        force = true;
        const kr = await this._within(this._killScope(scope, {}, ownW, undefined, { ended: true }), 2 * (this.d.reapReadMs ?? REAP_READ_MS));   // r9178: twice the read's bound — an unread list answers «unread» itself
        if (kr === 'unread' || kr === null) owed = this._owedWhy(scope, kr); else await this._scopeEmpty(scope, 1000);   // r9178: no kill written — handed to the reap below
      }
      if (!n) n = pids === null ? l.n : 0;
    } else {
      // round 6: the GROUP AT CLEAR TIME, never only the recorded list — what a kept process forked since the record, the rows
      // past the record's bound and what left the group carrying the job's mark (a fresh /proc scan of src/proc-identity.js);
      // the group only while a recorded process of it lives (its id is then still that group's — never a recycled leader's)
      const st = this._ctlJson(job, run, 'pid.json');
      const scan = async () => {   // B-d8f4 (9): the walk OFF the loop (_walkMarked) — this clear awaits it, nothing else does
        if (!st || st.bootId !== PI.bootIdOf()) return [];
        const anchored = recorded.some((id) => PI.aliveIdentity(id) === true);
        // round 8: the job's own candidates first (what the record names, and their children), the bound on the rest
        const ask = (o) => this._walkMarked({ pgid: anchored ? st.pid : 0, since: Number(st.starttime) || 0, mark: `VIBESPACE_JOB_ID=${job.id}`, first: recorded.map((id) => id.pid), shapes: true, stop: process.pid, ...o });   // B-6eab: its rows' and its record's shapes, read by the walk
        let found = await ask({});
        // 主开发 r8607 (4): an ENDED walk read no row at all, not even the record's own children, so a child forked after the record
        // would outlive the Stop. The clear asks ONCE more, for the record's own candidates alone (its pids and their children: what
        // membersOf reads first), bounded and off the loop as the walk is, and signals what it finds by identity. That read is still a
        // cut (the rest unread), stamped, with the next start held as today; if it is ended too, both are said by name
        // (主开发 r8642 (B): on this road the FIRST walk and its second read come BEFORE any soft signal — the record's own children are read
        // while their parent stands, never after a SIGTERM that ended it)
        if (found.ended) { const again = await ask({ firstOnly: true }); again.endedFirst = found.ended; found = again; }
        if (found.scan) seen = { ...found.scan, cut: !!(found.scan.cut || (seen && seen.cut)), ...(seen && seen.ended ? { ended: seen.ended, ...(seen.again ? { again: seen.again } : {}) } : {}) }; // round 7: what it could not read, said; r8803 (a): an earlier walk's «ended» and «again» carried as its «cut» is (never «could not check 0 of N»)
        if (found.ended) seen = { scanned: 0, total: 0, ...(seen || {}), cut: true, ended: found.ended };   // B-d8f4 (9): an ended walk proves nothing — said as a cut
        if (found.endedFirst) seen = { ...seen, cut: true, ended: found.endedFirst, again: found.ended || 'read' };   // r8607 (4): the first read ended; what the second answered
        return found;
      };
      // 主开发 r8458 MUST 1: THE FIRST LISTING BEFORE ANY SIGNAL, as the wrapper's own table; then the soft signal to the recorded and the
      // found together. Nothing of this listing is ever spared
      { const all = await scan(); await shaped([...recorded, ...all].map((id) => id.pid)); const hubs0 = this._hubTest(ownW), found = all.filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }   // the grace runs from the first soft signal (r8477 (2))
      // round 10: the first walk's answer is known NOW — a cut one stamped at once (the start that asked answers its refusal in
      // its own tick, never «ok»), a finished one lifts an older stamp; the clear's end keeps it (said with what it then knew)
      if (seen && seen.cut && seen.ended) l.cut = { at: now(), why: `${endedSaid(seen)}${sent.size ? `; ${sent.size} found and stopped` : ''}` };   // B-d8f4 (9)
      else if (seen && seen.cut) l.cut = { at: now(), why: `could not check ${seen.total - seen.scanned} of ${seen.total} processes for what it left running${sent.size ? `; ${sent.size} found and stopped` : ''}` };
      else delete l.cut;
      let live = [...sent.values()];
      while (live.length && now() < until) { await pause(50); live = live.filter((id) => PI.aliveIdentity(id) === true); }
      // round 9: the second walk only after a grace something lived through — nothing signalled, nothing could fork since: the
      // first walk's answer stands (never two walks back to back on the event loop)
      const hubsL = this._hubTest(ownW);
      let rows = sent.size ? await scan() : [], walks = 0;
      // B-e212's second road and 主开发 r8475 (A), THE LATE WALKS — each once every process told to end has ended, or at the deadline.
      // A row first listed in one under a row that heard and STILL STANDS is spared: only at the deadline (a walk before it finds every
      // process that heard ended). Any other row first listed hears its FIRST soft signal when found and keeps the rest of the grace
      // (the drain's round-7 law: a cleanup whose parent is gone cannot be told from a stranger's child — the same limit on both roads),
      // then the next walk; a row first listed at the deadline meets the hard end with no soft signal before it. The hard end comes at
      // the deadline only, aimed from the listing taken there. A tree that keeps starting new processes is walked CLEAR_LATE_WALKS
      // times, then at the deadline (the table of test-jobs-memory §1c: a cleanup's own child met the hard end at once when the
      // listing after one late round was taken as the deadline's)
      for (;;) {
        const fresh = rows.filter((id) => !sent.has(id.pid) && !spared.has(id.pid) && !hubsL(id.pid));
        if (fresh.length) spare(fresh, walkPoll(rows));
        for (const id of rows) seenK.add(keyOf(id));
        const told = fresh.filter((id) => !spared.has(id.pid));
        if (!told.length) break;
        if (now() >= until) { for (const id of told) sent.set(id.pid, id); break; }
        term(told);
        let w = told.filter(alive);
        do { await pause(50); w = w.filter(alive); } while (w.length && now() < until);
        if (++walks >= CLEAR_LATE_WALKS) while (now() < until) await pause(50);
        rows = await scan();
        await shaped(rows.map((id) => id.pid));   // B-6eab: a late walk's new rows, judged by shapes read off the loop
      }
      unshapedN = unshapedOf([...recorded, ...rows].filter(alive).map((id) => id.pid)).length;   // B-6eab: kept, alive, not judged
      const standing = [...sent.values(), ...spared.values()].filter(alive);
      for (const id of standing) if (spared.has(id.pid)) sparedEnd.add(keyOf(id));   // the spared meet the hard end with the rest (r8458 MUST 2)
      n = sent.size + spared.size;
      if (standing.length) {
        force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL');
        // 主开发 r8777: the hard end AWAITS the end it sent — the scope road's form (its kill confirmed within reapConfirmMs, 1 s): alive
        // checks only, 50 ms apart; what still stands after it is «not stopped», never said stopped, and the record is not cleared
        // r8803 (b): a process whose identity could not be read is kept as «not read», never taken as stopped — ONE read of each per pass,
        // the last pass's verdicts the ones said (r7941: one act, one read)
        const t1 = now() + (this.d.reapConfirmMs ?? 1000), look = (xs) => xs.map((x) => ({ id: x.id, v: PI.aliveIdentity(x.id) })).filter((x) => x.v !== false);
        let still = look(standing.map((id) => ({ id })));
        while (still.length && now() < t1) { await pause(50); still = look(still); }
        notStopped = still.filter((x) => x.v === true).length; notRead = still.length - notStopped;
        for (const x of still) sparedEnd.delete(keyOf(x.id));   // r8803: «ended at the grace's close» counts only what ended
      }
    }
    // round 7: `cleared` only when something was stopped — what had already ended on its own is said so, never «stopped at».
    // Round 8: A CUT SCAN PROVES NOTHING — «none found» in part of /proc is no «none left»: neither `gone` nor `cleared`, the next
    // start held (_pending); what this walk stopped is counted on. What could not be read is said by its owner — «of other
    // users» only when there are any. Round 9: A CUT WALK IS AN ANSWER — «cannot prove», STAMPED on the record (`cut`: its time,
    // its reason) and asked no more inside that decision: the start that asked is refused at once by the doubt's door
    // (_runDoubt: said, ONE For-you notice) — round 8 walked /proc twice every 50 ms for the whole grace (38 walks at 10 s, the
    // hub's loop 91 % stalled). A later decision (a start, the person's stop, a boot) walks once more; a finished walk ends it
    run._clearSent = (run._clearSent || 0) + n; n = run._clearSent;
    // 主开发 r8803 (the round's MUST): the words count what ended and what stands APART — what still stands (or could not be read) is never
    // inside a «stopped» count
    const held = notStopped + notRead, stoppedN = n - held, s1 = (this.d.reapConfirmMs ?? 1000) / 1000;
    const heldParts = [notStopped ? `${notStopped} still standing ${s1} s after its SIGKILL` : '', notRead ? `${notRead} not read ${s1} s after its SIGKILL — not proven gone` : ''].filter(Boolean).join('; ');
    // B-6eab (主开发 r11363 (b)): a process it kept that it could not judge (its shape unread: never signalled blind) may still run — the
    // record is never «cleared» over it: stamped as a cut (the doubt's door says it at the next start; a later decision asks again)
    if (unshapedN) { l.cut = { at: now(), why: `${unshapedN} process${unshapedN === 1 ? '' : 'es'} it left could not be judged (${unshapedN === 1 ? 'its' : 'their'} shape could not be read: never signalled blind)${stoppedN ? `; ${stoppedN} found and stopped` : ''}${held ? `; not stopped: ${heldParts}` : ''}` }; this._dirty = true; if (owed) { l.cut.why += `; ${owed}`; this._handOver(job, run, 'clear'); } return; }   // the follow's K6 (主开发 r11626): a kill the force could not write is HANDED to the reap first (the owed branch below is never reached)
    if (seen && seen.cut) {
      const cutBase = seen.ended ? endedSaid(seen) : `could not check ${seen.total - seen.scanned} of ${seen.total} processes for what it left running`;   // the late walk's cut — an ENDED late walk in its own words (主开发 r2228 (1): never «could not check 0 of N»)
      if (!l.cut) l.cut = { at: now(), why: `${cutBase}${n ? `; ${n} found and stopped` : ''}` };
      if (held) l.cut.why = `${cutBase}${stoppedN ? `; ${stoppedN} found and stopped` : ''}; not stopped: ${heldParts}`;   // r8777 / r8803: what still stands, said with the cut — never counted stopped (an earlier stamp's count included)
      this._dirty = true;
      return;
    }
    delete l.cut;
    const ww = PI.walkWords(seen);   // r4324 (the round's MUST): the walk's words from the ONE builder — an ENDING process is said here too, never dropped silently
    const scanned = ww.othersUnread || ww.unread || ww.stillEnding ? ` (its mark searched in ${seen.scanned} processes${ww.othersUnread || ww.unread ? `; unreadable: ${[ww.othersUnread, ww.unread].filter(Boolean).join(', ')}` : ''}${ww.stillEnding ? `; ${ww.stillEnding}` : ''})` : '';
    this._dirty = true;
    if (owed) {   // 主开发 r9178: the force wrote no kill — never «stopped», never cleared: held not proven (the next start's door) and HANDED to the reap's passes, which reach the bound and settle it
      l.cut = { at: now(), why: owed };
      this._handOver(job, run, 'clear');
      const what = `what its last run left running (${n} process${n === 1 ? '' : 'es'}) was not stopped by force — ${owed}${scanned}`;
      this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
      return;
    }
    if (!n) {
      l.gone = now();
      const what = `what its last run left running had already ended — nothing stopped${scanned}`;
      this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
      return;
    }
    if (held) l.cut = { at: now(), why: `not stopped: ${heldParts}` };   // r8777: never cleared while something it met still stands (or is not proven gone) — the next start held, as for a cut
    else l.cleared = now();
    // B-e212's second road, (c) and r8477 (3): ONE number for the card and the journal line, the TRUE one — the run's count grows to what
    // this clear stopped (what it found beyond the record and what it spared are the run's too), so «never more than it left» holds uncut
    const spN = spared.size, spEndN = sparedEnd.size;
    if (Number.isInteger(n) && n > (Number(l.n) || 0)) l.n = n;
    if (spN) { l.spared = spN; if (spEndN) l.sparedEnded = spEndN; else delete l.sparedEnded; }
    const how = !force ? '' : blind && !sent.size ? ` — by force: its scope ${this._listWords(scope, `${grace / 1000} s`)}, so no SIGTERM could reach it` : blind ? ` — by force, ${grace / 1000} s after its SIGTERM (sent to what it recorded: its scope did not answer a read)` : ` — by force, ${grace / 1000} s after its SIGTERM`;
    const sparedWords = spN ? ` (${spN} left to finish within the grace${spEndN ? `; ${spEndN} ended at the grace's close` : ''})` : '';
    const what = !held ? `stopped what its last run left running (${n} process${n === 1 ? '' : 'es'})${how}${sparedWords}${scanned}`
      : stoppedN ? `stopped ${stoppedN} of the ${n} processes its last run left running${how}${sparedWords}; not stopped: ${heldParts}${scanned}`   // r8803: counted apart
      : `what its last run left running (${n} process${n === 1 ? '' : 'es'}) was not stopped${how}${sparedWords}: ${heldParts}${scanned}`;
    this.d.log(`[jobs] ${job.id} ${what}`);
    this._touch(job, { what });
  }
  /** NEVER A RUN BESIDE ITS PREDECESSOR (round 5): a service's next run — the boot replay, the restart policy, the owner's start
   *  (round 6: EVERY start of a service) — starts once what its last run left is gone: what it KEPT (stopped) and a scope its
   *  wrapper did not see empty (reaped) — awaited, bounded by the grace (past it the run starts anyway, said). With nothing
   *  pending (_pending: nothing kept, its scope measured empty in exit.json or already reaped) it starts at once, in the
   *  caller's own tick; with something pending it starts after at least one bounded read (async — on the cgroup rung a dead
   *  wrapper's scope is always read first) */
  _startAfter(job, trigger, should, opts = {}) {
    if (job._starting) return job._starting;
    const run = job.runs && job.runs[job.runs.length - 1];
    const go = () => { if (should() && this.jobs.get(job.id) === job && !this._besideLive(job, trigger) && !this._doubtBlocks(job, run, trigger)) this._spawn(job, trigger, opts); };
    if (!this._pending(job, run)) { go(); return Promise.resolve(); }
    // B-b14a: a DEFERRED start the budget refused (it waited for its last run's reap) is a service's failed start too — on its
    // ladder, exactly like the start that went at once (the restart policy's catch); a person's press is said on its events
    // round wh9e7xe8i + r931: the presses waiting on this start (one record: the state before the FIRST press since the last Stop,
    // and every presser) are UNDONE when the budget refuses it and each presser is told once; then an automatic start's refusal
    // counts on the service's ladder (over the restored supervision)
    const p = job._starting = this._clearBefore(job, run, trigger).then((clear) => {
      delete job._starting;
      if (!clear) { const pr = job._press; delete job._press; if (pr && pr.owed) this._tellNotStarted(job, run, pr.owed); return; }   // B-d8f4 (9): each presser answered «checked first» hears the refusal
      try { go(); delete job._press; } catch (e) {
        if (e && (e.code === 'memory-budget' || e.code === 'storage_down')) {   // 主开发 r8170 (3): a press refused for its storage is never silent
          const pr = this._undoRefusedPress(job);
          if (pr) this._tellRefused(job, e, pr.by);
          if (e.code === 'memory-budget' && job.kind === 'service' && trigger !== 'manual') this._budgetLadder(job, e);
          else if (!pr) this.d.log(`[jobs] ${trigger} start of ${job.id} refused:`, e.message);
        } else { delete job._press; this.d.log(`[jobs] ${trigger} start of ${job.id} refused:`, e.message); }
      }
    });
    return p;
  }
  /** round 7: its last run's wrapper STILL RUNS (a boot that could not read its pid.json judged that run ended) — never a run
   *  beside it: said once, nothing started (`stop` reaches it by its stamp) */
  _besideLive(job, trigger) {
    // r12854 R5: WHERE THERE IS NO PROCESS FILE SYSTEM a start nobody pressed (the boot's replay, the restart ladder, a lift) reads nothing
    // when its job's last run has a PROVEN end — its exit code, a run never spawned, or an end a listing judged; a person's press keeps its one read
    if (trigger !== 'manual' && this._listingRoad()) { const r0 = job.runs && job.runs[job.runs.length - 1]; if (!r0 || this._endProven(r0)) return false; }
    const stamp = this._readStamp(job);
    { const r0 = job.runs && job.runs[job.runs.length - 1], a = !stamp && r0 && !r0.endedAt ? this._recKept(job, r0, 'pid.json') : null;   // row B-1ec1 slice A (r14077 (d)): NOT READ MAY STILL RUN
      if (a && a.state === 'unreadable') { const what = recWaits(a) ? `its last run's process record has not been read yet${a.code === 'not read yet' ? '' : ` (${a.code})`} — not started beside it (${trigger}) until it reads` : `its last run's process record could not be read (${a.code}) — not started beside it (${trigger}): it may still run (a Stop ends that run on purpose)`; if (job._besideSaid !== 'unread') { job._besideSaid = 'unread'; this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what }); } return true; } }
    if (!this._verifyAlive(stamp)) return false;
    const what = `its last run's wrapper still runs (pid ${stamp.pid}) — not started beside it (${trigger}); stop it, then start it again`;
    if (job._besideSaid !== stamp.pid) { job._besideSaid = stamp.pid; this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what }); }
    return true;
  }
  /** round 8: UNKNOWN — the run's wrapper proven neither gone nor alive (its pid.json unreadable or incomplete, /proc cannot read
   *  it): '' or why. A run that wrote its end (exit.json), whose scope was read empty (nothing of it runs — the job IS its
   *  scope), or whose doubt a person's stop ended (`doubtOver`) is no doubt; a wrapper proven ALIVE is _besideLive's */
  _runDoubt(job, run) {
    if (!run || !run.endedAt || run.doubtOver) return '';
    const cut = this._cutOf(run); // round 9: what it KEPT, searched in only part of /proc — the stamped answer of the last walk
    if (cut) return cut;
    if (run._scopeEmpty) return '';
    if (this._readExit(job, run)) return '';
    { const pa = this._recKept(job, run, 'pid.json'); if (recWaits(pa)) return `${REC_WAIT_DOUBT}${pa.code === 'not read yet' ? '' : ` (${pa.code})`}`; }   // 主开发 r14210: never «unreadable» for «not read yet»
    const why = this._wrapperUnproven(this._ctlJson(job, run, 'pid.json'));
    return why === 'alive' ? '' : why;
  }
  /** round 8: UNKNOWN BLOCKS A SPAWN — the boot's replay, the restart policy, a person's start: never a run beside a run that
   *  may still run (r7's _besideLive read the same unreadable stamp and answered «not live»: two wrappers, two scopes). Said
   *  once per run, and ONE For-you notice per run (kept on the run: a later boot files none). A doubt ends only by a look that
   *  CAN read the stamp (a boot, a start), the run's scope read empty (the person's systemctl kill), or the person's stop */
  /** round 10: the stamped cut of what a run kept ('' when none, or a person's stop ended it) — ONE reader for the door and start */
  _cutOf(run) {
    const l = run && run.left;
    return l && l.kept && l.cut && !l.cleared && !l.gone && !run.doubtOver ? String(l.cut.why || 'a search of /proc was cut short') : '';
  }
  /** round 10: the doubt's door in words — the journal line, the For-you notice and a refused start's answer say the same */
  _ifGone(job, run) {
    const scope = this._runScope(job, run);
    return scope && scope.unit ? `systemctl --user kill --signal=KILL ${scope.unit} (or vibespace-job stop ${job.id})` : `vibespace-job stop ${job.id}`;   // r9404 (c): an unread bound record names no unit — the stop door alone
  }
  _doorWords(job, run, why) { return `cannot prove the previous run is gone (${why}) — not restarted; if it is gone: ${this._ifGone(job, run)}, then start it again; if it runs: it keeps running`; }
  /** 主开发 r14222 (e): a start's decision met a record NOT ANSWERED — said by name (once a run and a cause), no saved doubt and no
   *  For-you notice (a record never read is no doubt): the next decision asks again */
  _recWaitSaid(job, run, trigger, subject) {
    // 主开发 r14284 E: the tail by trigger — a parked service is not being started (it stays parked; a Start reads it first), a person's
    // press is asked again only by a press; every other start is the engine's own, asked again at its next start
    const what = trigger === 'parked' ? `not judged (parked): ${subject} not been read yet — it stays parked; a Start reads it first (nothing is decided from it meanwhile)`
      : trigger === 'manual' ? `not started (manual): ${subject} not been read yet — a Start pressed again reads it first (nothing is decided from it meanwhile)`
        : `not started (${trigger}): ${subject} not been read yet — asked again at the next start (nothing is decided from it meanwhile)`;
    if (run._recWaitSaid !== what) { run._recWaitSaid = what; this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what }); }
    return true;
  }
  _doubtBlocks(job, run, trigger) {
    const why = this._runDoubt(job, run);
    if (!why) return false;
    if (why.startsWith(REC_WAIT_DOUBT)) return this._recWaitSaid(job, run, trigger, 'its last run\'s process record has');   // r14222 e: no saved doubt for «not answered»
    const ifGone = this._ifGone(job, run), what = this._doorWords(job, run, why);
    if (run._doubtSaid !== why) { run._doubtSaid = why; this.d.log(`[jobs] ${job.id} ${what} (${trigger})`); this._touch(job, { what }); }
    if (!run.doubtNoticed) {
      run.doubtNoticed = now(); this._dirty = true;
      this._forYou(job, M.forYouCopy(job, 'doubt', { why, ifGone }));
    }
    return true;
  }
  /** round 8: A PERSON'S STOP ENDS A DOUBT — what of the previous run can be named is stopped: its scope (killed), the processes
   *  carrying the job's mark (its wrapper among them: it then drains its own group) — SIGTERM, the grace, then by force; the
   *  doubt is over only when the mark's scan finished (a cut one proves nothing), and said */
  async _stopDoubt(job, run, { afterForward = null } = {}) {   // afterForward: what the Stop's road owes, made AFTER its forward and its grace (r5238 law 6)
    const l = run.left;
    if (l && l.kept && l.cut && !l.cleared && !l.gone) { // round 9: what it kept — the stop's own clear walked /proc once just now
      if (afterForward) afterForward();   // nothing to signal here
      run.doubtOver = { by: 'stop', at: now() }; this._dirty = true;
      const what = `stopped by its owner — what its last run left was not proven gone (${l.cut.why}); it may start again`;
      this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
      return;
    }
    { const w = this._recAwait([[job, run, 'bound.json']]); if (w) await w; }   // 主开发 r14210 M4: its scope read awaits the bound record's answer when it has none (never «not read yet» for «no scope»)
    const scope = this._runScope(job, run);
    const ownW = this._runWrapper(job, run);   // B-2c5c r2: the run's own wrapper ends the hub test's walk
    const killed = scope && scope.dir ? await this._within(this._killScope(scope, {}, ownW, undefined, { ended: true }), 2 * (this.d.reapReadMs ?? REAP_READ_MS)) : null;   // r9178: twice the read's bound (its own list read answers first)
    const owedWhy = scope && scope.dir && (killed === 'unread' || killed === null) ? this._owedWhy(scope, killed) : '';   // r9178: no kill written — handed to the reap's passes
    if (owedWhy) this._handOver(job, run, 'stop');
    // B-6eab (主开发 r11363): the walk reads its rows' shapes itself (off the loop); one still unread is asked once more within the bound,
    // then HELD — never signalled blind — and said
    const at0 = now(), marked = await this._walkMarked({ mark: `VIBESPACE_JOB_ID=${job.id}`, shapes: true, stop: process.pid }), scan = marked.scan || {}, ww = PI.walkWords(scan);
    let hubs = this._hubTest(ownW); for (const id of marked) hubs(id.pid);
    if (hubs.unknown && hubs.unknown.size) { await this._askShapes([...hubs.unknown], this._askBy(at0)); hubs = this._hubTest(ownW); }
    const sure = this._hubTest(ownW, { unknownAs: false }), found = marked.filter((id) => !hubs(id.pid)), unshaped = marked.filter((id) => hubs(id.pid) && !sure(id.pid)).length;   // B-2c5c: a hub started inside the job carries its mark
    for (const id of found) PI.signalIdentity(id, 'SIGTERM');
    const until = now() + this._graceMs();
    let live = [...found];
    while (live.length && now() < until) { await pause(50); live = live.filter((id) => PI.aliveIdentity(id) === true); }
    for (const id of live) PI.signalIdentity(id, 'SIGKILL');
    const n = found.length, es = (k) => (k === 1 ? '' : 'es');
    const did = `${killed === 'killed' ? 'its scope killed, ' : owedWhy ? `${owedWhy}; ` : scope && scope.unread ? `its bound record could not be read (${scope.why}): its scope is not known, not killed; ` : ''}${n} process${es(n)} carrying its mark stopped${live.length ? ` (${live.length} by force)` : ''}${unshaped ? `; ${unshaped} not stopped: ${unshaped === 1 ? 'its' : 'their'} shape could not be read (never signalled blind) — left running` : ''}`;   // r9287 (3): a bound record not read is said; B-6eab (b)
    // round 9 (the ruling of choice 5): the person's word ends it — a cut scan is said, never a doubt with no way out (the
    // notice tells them «stop it, then start it again»)
    run.doubtOver = { by: 'stop', at: now() }; this._dirty = true;
    const what = `stopped by its owner — the previous run was not proven gone: ${did}${scan.cut ? `; could not check ${scan.total - scan.scanned} of ${scan.total} processes` : ''}${ww.unread ? `; its mark could not be read in ${ww.unread}` : ''}${ww.stillEnding ? `; ${ww.stillEnding}` : ''}${marked.ended ? `; ${require('./server/marked-walk.js').endedWords(marked.ended)}` : ''}; it may start again`;   // B-d8f4 (9): an ended walk said
    this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
    if (afterForward) afterForward();   // r5238 law 6: the forward made (its scope, its marked processes, their grace) — now the road's records
  }
  /** what a service's next start waits for (round 6): processes its last run KEPT and not yet stopped; a reap of its scope in
   *  flight or deferred; a scope its wrapper did not measure empty (no exit.json `scopeEmpty` — a wrapper that died); round 8:
   *  a run that may still run (_runDoubt) */
  _pending(job, run) {
    if (!run || !run.endedAt) return false;
    if (this._runDoubt(job, run)) return true;
    if (run.left && run.left.kept && !run.left.cleared && !run.left.gone) return true;
    if (!this._runScope(job, run)) return false; // no scope: nothing of it to reap (a pod's rung starts at once)
    if (this._reapLater.has(run) || (this._reaping && this._reaping.has(run))) return true;
    if (this._reaped && this._reaped.has(run)) return false;
    const exit = this._readExit(job, run);
    return !((exit && exit.scopeEmpty === true) || this._hubMainOf(run, exit));   // B-2c5c unit 1 + r1263: what a hub-main run left is the hub's — nothing to wait for
  }
  /** WOULD A STOP OR A REMOVAL OF IT END NOTHING AND CANCEL NOTHING? (主开发 r16807, the rule of lane bl-jobs; the agent's routes ask it) Nothing of it runs: no run; or its last one never had a process; or that one ended, with
   *  nothing pending over it (a doubt, what it kept, its scope) and its wrapper read as gone (not known is not gone; where a read is a listing, a proven end is asked nothing more, as at the removal). No run of its schedule waits, and no start
   *  of its own (`_starting`: a person's press waits for what the last run left, its state still the old one). And nothing starts it: it ended for good, was stopped (a service or a schedule wanted down), or is a service that failed (the boot and the restart policy start one that is «down» alone). A failed start leaves a
   *  service its public address, with nothing behind it: that goes with the removal */
  endsNothing(job) {
    const last = (j) => j.runs && j.runs[j.runs.length - 1], run = last(job), proven = this._endProven(run);
    const gone = !run || (proven && !!run.notSpawned) || (!!run.endedAt && !this._pending(job, run) && ((proven && this._listingRoad()) || this._verifyAlive(this._readStamp(job)) === false));
    if (!gone || job._starting || this._rerunOwed(job)) return false;
    if (job.kind === 'cron' && [...this.jobs.values()].some((k) => k.cronParent === job.id && (this._waitLive(k) || this._waitsForDisk(last(k))))) return false;
    return M.isTerminal(job) || (job.state === 'down' && !job.desiredUp) || (job.kind === 'service' && job.state === 'failed');
  }
  /** lane job-wrapper-update-window: a one-shot task an update's window interrupted NEVER RAN — the hub's next start runs it once; a cron child waits for its next fire (its schedule owns when it runs) */
  _rerunOwed(job) { return job.kind === 'task' && !job.cronParent && job.state === 'interrupted' && (job.runs || []).length > 0 && job.runs[job.runs.length - 1].cause === 'update_window'; }
  /** true: the start may go; false: it may not (round 8 — a run that may still run, what it kept not proven ended), said */
  async _clearBefore(job, run, trigger) {
    // round 9: ONE /proc WALK PER DECISION — what it kept is cleared ONCE, before the wait (round 8 cleared inside it: a cut walk
    // re-ran every 50 ms for the whole grace); the wait re-reads only kept facts — the reap, the doubt, the record's stamps. ONE
    // clock: the grace runs from the start asked, the clear's inside it
    const until = now() + this._graceMs();
    await this._clearKept(job, run).catch(() => { });
    { const w = this._recAwait([[job, run, 'pid.json'], [job, run, 'bound.json'], [job, run, 'exit.json']]); if (w) await w; }   // 主开发 r14210 / r14247 (row B-1ec1 slice B: its exit record too): the wait CAN wait — the last run's two records answered before its doubt and its scope are read (a start whose records are not answered is PENDING: _runDoubt, _runScope's unread form)
    for (;;) {
      const l = run.left, kept = !!(l && l.kept && !l.cleared && !l.gone && !(l.cut && run.doubtOver)); // a cut the person's stop ended: not held
      if (kept && l.cut) { this._doubtBlocks(job, run, trigger); return false; } // a cut walk's answer — refused at once, by the doubt's door
      const reaped = await this._reapScope(job, run); // round 6: a reap that does not finish here stays enqueued — a later tick reaps it
      if (!kept && reaped && !this._runDoubt(job, run)) return true;
      if (now() >= until) {
        if (this._doubtBlocks(job, run, trigger)) return false; // round 8: never «did not answer» for a scope that answered
        if (kept) { if (recWaits(run._rec && run._rec['bound.json']) || recWaits(run._rec && run._rec['pid.json'])) this._recWaitSaid(job, run, trigger, 'what its last run left is not judged yet: its records have'); return false; }   // 主开发 r14222 e: the deferral said by name
        const last = (run._reap && run._reap.last) || { why: 'unread' }; // round 8: the cause the last attempt met, worded
        // r11925 (W2): every word a try can write has its own words here (test-marked-walk's census) — a try whose kill was still judging is never «did not answer a read»
        const why = last.why === 'refused' ? `its scope's kill was refused (${last.code})` : last.why === 'survived' ? `${last.n} process${last.n === 1 ? '' : 'es'} survived its scope's kill` : last.why === 'bound' ? `its last run's bound record could not be read (${last.code})` : last.why === 'judging' ? `its last run's processes were still being judged when its reap's try ended` : last.why === 'unproven' ? `its last run's wrapper is not proven gone` : last.why === 'unread' ? `its last run's scope did not answer a read` : last.why === 'exit' ? `its last run's end record has not been read yet (${recWaitWords(last.code)})` : `its last run's scope was not reaped (${last.why})`;   // row B-1ec1 slice B's second follow (主开发 r14484 (1)): «exit» in words
        const what = `${why} in ${this._graceMs() / 1000} s — its next run starts anyway (the reap is retried)`;
        this.d.log(`[jobs] ${job.id} ${what}`); this._touch(job, { what });
        return true;
      }
      await pause(Math.min(50, Math.max(1, until - now()))); // never past its grace
    }
  }

  // ── spawn ───────────────────────────────────────────────────────────────
  // B-f8c7 (lane job-vendor-ban): THE ONE VET judges every RUN, not only the create — this is the one place a job's command
  // starts (a keep-up restart, a boot replay, a `start`, a cron fire's child built from action.task, a record persisted
  // before the census widened). A refused run never starts; the record — and a cron child's parent, else the timer re-fires
  // every tick — parks (failed, desiredUp off) and says why.
  _refuseRun(job, vet, trigger) {
    const parent = job.cronParent ? this.jobs.get(job.cronParent) : null;
    for (const j of parent ? [job, parent] : [job]) {
      j.state = 'failed'; j.desiredUp = false;
      if (j.kind === 'cron') j.nextFireAt = null;
      if (j.kind === 'service') this._teardownPublish(j);
      this._touch(j, { what: `refused to run (${trigger}): ${vet.error}`, alarm: true });
    }
    this.d.log(`[jobs] ${job.id} refused to run (${trigger}) — ${vet.code || 'vendor/credential pattern'}`);   // lane job-secrets-retire: a refusal with a name (envfrom_retired) journals it
    this._save();
    this._vaultAskOver(parent || job); // lane vault-job-approval: a job refused at its vet leaves no open approval card
  }
  // ── THE VAULT VALUES (lane vault-job-road, design-vault-service-secret L1a) ─────────────────────────────────────────────
  /** the door (src/server/vault-job-door.js), wired once the vault exists (the mounts wiring) — never before: a job that needs
   *  its values meanwhile WAITS for the vault, exactly as when it is locked */
  setVaultJob(door) {
    this._vaultJob = door || null;
    if (door && typeof door.bindJobs === 'function') door.bindJobs(this); // lane vault-job-approval: a Deny on its card refuses the job (vaultRefused)
    if (door && typeof door.onChange === 'function') door.onChange((why) => this.vaultChanged(why));
    this.vaultChanged('wired');
  }
  /** an unlock, an approval (a `vault-job` row changed), the door wired: every WAITING job is judged again — a start through
   *  _startAfter (never beside what its last run left); a job still unable to start waits on, said once */
  vaultChanged(why) {
    if (this.readOnly || !this.ready) return;
    const trigger = why === 'vault-approved' ? 'vault-approved' : 'vault-unlocked';
    for (const job of this.jobs.values()) {
      if (job.state !== 'waiting') continue;
      if (!this._waitLive(job)) { this._settleWait(job, 'its schedule was stopped or removed while it waited'); continue; }
      try { this._startAfter(job, trigger, () => this._waitLive(job)); } catch (e) { this.d.log(`[jobs] ${trigger} start of ${job.id} refused:`, e.message); }
    }
  }
  /** a waiting job may still start: the engine's, still waiting — and a scheduled run's cron still on (the review: a cron stopped
   *  or removed while its run waited never starts that run, whatever an unlock or an approval says later) */
  _waitLive(job) {
    if (job.state !== 'waiting' || this.jobs.get(job.id) !== job) return false;
    if (!job.cronParent) return true;
    const p = this.jobs.get(job.cronParent);
    return !!p && p.desiredUp !== false && p.state !== 'failed';
  }
  /** a wait that will never start: it ends, said once (a task's never ran — interrupted; a service's — down) */
  _settleWait(job, why) {
    if (job.state !== 'waiting') return;
    this._vaultAskOver(job); // lane vault-job-approval: a wait that ends without a start closes its cards
    job.state = job.kind === 'task' ? 'interrupted' : 'down'; delete job.waitFor;
    this._touch(job, { what: `not started: ${why}` });
    this._save();
  }
  /** THE GATE of one spawn → the verdict with its frame (go) | false (it waits — said) | throws (refused — said, parked) */
  _vaultGate(job, trigger) {
    const door = this._vaultJob || this.d.vaultJob || null;
    let v = door ? door.gate(job) : { wait: 'vault' };
    if (v.go) { const p = door.payload(v); if (p.ok) { p.frame.fill(0); this._vaultAskOver(job); return { ...v, door }; } v = p; } // every value opened and checked — the frame itself is built where it is handed (_spawn); lane vault-job-approval: a job that STARTS (by any road) leaves no open card
    if (v.wait) {
      // lane vault-job-approval (L1b): a wait for the person's approval files its CARD (ONE per job, naming its entries — the door's); a card
      // that cannot be filed (the caps, a Deny's ten minutes, the tray refused it) is a refusal by name — never a silent wait
      const a = v.wait === 'approval' && door && typeof door.ask === 'function' ? door.ask(job, v) : null;
      if (!(a && a.ok === false)) { this._waitFor(job, v.wait, door); return false; }
      v = a;
    }
    throw new Error(this._vaultRefuse(job, v, trigger));
  }
  /** a job (and a scheduled run's cron) refused its vault values — failed, said once with the door's words; its approval cards
   *  close (lane vault-job-approval) → the words */
  _vaultRefuse(job, v, trigger) {
    const words = `${v.words || v.code}${v.key ? ` (--vault ${v.key})` : ''}`;
    const parent = job.cronParent ? this.jobs.get(job.cronParent) : null;
    for (const j of parent ? [job, parent] : [job]) {
      j.state = 'failed'; j.desiredUp = false; delete j.waitFor;
      if (j.kind === 'cron') j.nextFireAt = null;
      if (j.kind === 'service') this._teardownPublish(j);
      this._touch(j, { what: `refused to run (${trigger}): ${words}`, alarm: true });
    }
    this.d.log(`[jobs] ${job.id} refused to run (${trigger}) — its vault values (${v.code})`);
    this._save();
    this._vaultAskOver(parent || job);
    return words;
  }
  /** lane vault-job-approval (L1b): the person DENIED a job's use of an entry on its card (or the card closed unanswered) — the
   *  waiting job is refused by name (a scheduled run's: its cron too — the approval is the cron's); a later start asks again.
   *  `v` = the door's refusal ({code, words, key}). → whether a waiting job was refused */
  vaultRefused(jobId, v, trigger = 'vault-denied') {   // `trigger`: 'vault-card-unfiled' when the card could not be filed as its file facts landed (the door)
    if (this.readOnly) return false;
    const job = this.jobs.get(String(jobId || ''));
    if (!job) return false;
    // whatever its wait reads NOW (the adversarial read: a locked boot re-judges an approval wait into a VAULT wait — the person's
    // Deny still refuses it); a schedule is refused whole — its waiting run, or the cron itself between two fires
    const v0 = v || { code: 'vault_denied' };
    if (job.kind === 'cron') {
      const run = [...this.jobs.values()].find((k) => k.cronParent === job.id && k.state === 'waiting') || null;
      if (run) { this._vaultRefuse(run, v0, trigger); return true; }
      if (job.state === 'failed' || job.desiredUp === false) return false;
      this._vaultRefuse(job, v0, trigger);
      return true;
    }
    if (job.state !== 'waiting') return false;
    this._vaultRefuse(job, v0, trigger);
    return true;
  }
  /** row B-1ec1 slice B follow (主开发 r14450 R3 a, r14455 form 2): THE TAKING-BACK GOES BY A PRESS's ROAD — the vault door awaits these records
   *  (each named job's live run and, for a schedule, each live child's: pressReady's four, inside the records' bound — never longer) before it
   *  calls vaultRevoked as it stands; null when none is owed (the door goes on at once, as before) */
  vaultReady(jobIds) {
    const ps = [];
    for (const id of [].concat(jobIds || [])) {
      const job = this.jobs.get(String(id || ''));
      if (!job) continue;
      const kids = job.kind === 'cron' ? [...this.jobs.values()].filter((k) => k.cronParent === job.id && ['up', 'starting', 'awaiting-user'].includes(k.state)) : [];
      for (const j of [job, ...kids]) { const p = this._runLive(j, j.runs && j.runs[j.runs.length - 1]) ? this.pressReady(j) : null; if (p) ps.push(p); }
    }
    return ps.length ? Promise.all(ps) : null;
  }
  /** lane vault-job-approval (decision ④ — REVOKE = STOP): the person took back a job's use of an entry (its ✕) — a job that is
   *  running, starting, scheduled, waiting or meant to be up is STOPPED at once (desiredUp false: no restart, no next fire) and
   *  its owner conversation is told ONCE (`words`, the door's). A lock never comes here (decision ③). → whether it stopped one */
  vaultRevoked(jobId, words) {
    if (this.readOnly) return false;
    const job = this.jobs.get(String(jobId || ''));
    if (!job || !this._vaultLive(job)) return false;
    // a SCHEDULE's approval is the cron's (D4): its run that is up holds the value too — stopped with it (the second adversarial
    // read: stop() of a cron settles only its WAITING runs)
    // row B-1ec1 slice A (主开发 r14118 S1): a stop that WAITS for its run's process record changes nothing of the job — no person presses this
    // one again, so its wait is OWED: kept while the record is not read and tried again at the next read (_stopWaitAnswered)
    const owe = (j, a) => { const r = a && a.waits === 'record' && j.runs && j.runs[j.runs.length - 1]; if (r && r._stopWaits) r._stopWaits.owed = String(words || 'its vault value was taken back'); return a; };
    // 主开发 r15165 (e): THE FACT FIRST, then whose act it was — a notice is cut at 200 characters, so «it still runs» behind the door's words was lost
    const still = (why) => `it still runs: ${why} — ${String(words || 'its vault value was taken back').replace(/^stopped: /, '')}`;
    const acts = [...(job.kind === 'cron' ? [...this.jobs.values()].filter((k) => k.cronParent === job.id && ['up', 'starting', 'awaiting-user'].includes(k.state)) : []), job].map((j) => [j, owe(j, this.stop(j))]);
    const unread = (a) => !!a && a.code === 'hub-is-main' && !!a.unread, of = (t) => (acts.find(([, a]) => t(a)) || [])[1];
    const s = of(unread) || of((a) => !!a && a.waits === 'record') || of((a) => !!a && a.waits === 'signal') || acts[acts.length - 1][1];   // r15165 (e): a schedule's live run that still runs speaks before the schedule's own stop
    if (s && s.code === 'hub-is-main' && s.unread) {   // 主开发 r13954 R5: NOT READ — the stop STAYS OWED (the sweep asks its door again at the paced pass, R2's road), a schedule's live run too; the owner told once
      for (const [j, a] of acts) if (unread(a)) { if (j.kind === 'service' || j.kind === 'cron') j.desiredUp = false; j._stopRequested = true; }
      const w = still('this machine did not list its processes; it is stopped when it does');
      this._touch(job, { what: w, alarm: true }); this._notifyOwner(job, { what: w }); this._save();
      return false;
    }
    // 主开发 r15427, r15165 (e): …and one whose signal did not go is OWED (the pass sends it), never said «stopped»: why, short (the notice's 200 characters)
    const owedStill = () => { const o = (this._vaultRuns(job).map(([, r]) => r).find((r) => this._termOwes(r)) || {})._termOwed; return still(`no stop signal has been sent (${TERM_OWED_WHY[o ? o.why : 'unread']}); VibeSpace tries again by itself (a restart before then forgets this stop: stop it by hand then)`); };
    if (s && s.waits === 'signal') { const w = owedStill(); this._touch(job, { what: w, alarm: true }); this._notifyOwner(job, { what: w }); this._save(); return false; }
    if (s && s.waits === 'record') {   // row B-1ec1 slice A: its stop waits for the run's process record — it still runs, never said «stopped»; the owner told once
      const w = still('its process record has not been read yet; it is stopped when it reads (a VibeSpace restart before then forgets this stop: stop it by hand then)');
      this._touch(job, { what: w, alarm: true }); this._notifyOwner(job, { what: w });
      return false;
    }
    if (s && s.code === 'hub-is-main') return false;   // B-2c5c: the hub running as this job is never stopped from inside — never said «stopped» (its approval is taken back all the same)
    // 主开发 r15165 (e): said once its signal's answer is known — at once, but where the signal rides its intent's landing over a listing (vaultStopWaits)
    const say = (waits) => { const w = waits ? owedStill() : String(words || 'stopped: its vault value was taken back'); this._touch(job, { what: w, alarm: true }); this._notifyOwner(job, { what: w }); this._save(); };
    const p = this.vaultStopWaits(job.id);
    if (p) p.then(say); else { say(false); const q = this.vaultStopWaits(job.id, { any: true }); if (q) q.then((waits) => { if (waits && !this._unreadStopped) say(true); }); }   // a process file system: said at once as ever, and put right where the signal did not go at its landing (主开发 r15578: waited for inside the intent's own bound; an engine that stopped meanwhile says nothing more)
    return true;
  }
  /** a job's last run, and a schedule's live runs' — [job, run] (the taking-back's three readers) */
  _vaultRuns(job) { return [job, ...(job.kind === 'cron' ? [...this.jobs.values()].filter((k) => k.cronParent === job.id) : [])].map((j) => [j, j.runs && j.runs[j.runs.length - 1]]).filter(([, r]) => !!r); }
  /** 主开发 r15165 (e): IS A STOP JUST ASKED FOR THIS JOB (a schedule: for its live runs) STILL OWED ITS SIGNAL (_termOwed)? The signal rides its
   *  intent's landing, so only there is it known (inside the intent's bound). null: nothing is waited for — a process file system (`any`: asked
   *  there too), or no signal in flight; else a promise of a boolean. Read by the owner's words above and by the vault door's «the job is stopped» */
  vaultStopWaits(jobId, { any = false } = {}) {
    const job = this.jobs.get(String(jobId || ''));
    if (!job || !(any || this._listingRoad())) return null;
    const live = this._vaultRuns(job).filter(([, r]) => !r.endedAt && ((r._stopIntent && r._termPending) || this._termOwes(r)));
    return live.length ? Promise.all(live.map(([j]) => new Promise((res) => { const r = {}; this.stopIntentAnswer(j, r, () => res(r.waits === 'signal')); }))).then((a) => a.some(Boolean)) : null;
  }
  /** 主开发 r15192 (2): DOES A JOB WHOSE VALUE WAS TAKEN BACK STILL RUN WITH NO SIGNAL MADE (a schedule: a live run of it)? Asked by the vault
   *  door once vaultRevoked, and the wait above, answered «not stopped»: the person's reply says it by name, never only «its next start asks» */
  vaultStillRuns(jobId) {
    const job = this.jobs.get(String(jobId || ''));
    return !!job && this._vaultRuns(job).some(([j, r]) => this._runLive(j, r) && !j._termAt && !r._termPending);
  }
  /** …the entry it names was DELETED: a waiting job is refused by name (entry_unknown — its card over); a live one is stopped
   *  and its owner told once */
  vaultEntryGone(jobId, words) {
    if (this.readOnly) return false;
    const job = this.jobs.get(String(jobId || ''));
    if (!job) return false;
    if (job.state === 'waiting') { this._vaultRefuse(job, { code: 'entry_unknown', words: VJ.WORDS.entry_unknown }, 'vault-entry-deleted'); return true; }
    return this.vaultRevoked(job.id, words);
  }
  /** lane vault-job-approval (L2): a job's vault values as its PERSON's card names them — [{name, ref, label}] (the door's) | [] */
  vaultUsesOf(job) {
    const door = this._vaultJob || this.d.vaultJob || null;
    if (!VJ.refsOf(job).length || !door || typeof door.usesOf !== 'function') return [];
    try { return door.usesOf(job); } catch { return []; }
  }
  /** is anything of this job running or meant to run (what a revoke stops) */
  _vaultLive(job) {
    if (['up', 'starting', 'waiting', 'scheduled', 'awaiting-user'].includes(job.state)) return true;
    return (job.kind === 'service' || job.kind === 'cron') && job.desiredUp !== false && job.state !== 'failed';
  }
  /** lane vault-job-approval: jobs removed, cleared or archived — their ids leave every `vault-job` row in ONE write (the door's
   *  jobGone); a job with no `--vault` costs nothing (`jobs` = records) */
  _vaultGone(jobs) {
    const door = this._vaultJob || this.d.vaultJob || null;
    if (!door || typeof door.jobGone !== 'function') return;
    const ids = (Array.isArray(jobs) ? jobs : [jobs]).filter((j) => j && VJ.refsOf(j).length).map((j) => String(j.id));
    if (!ids.length) return;
    try { door.jobGone(ids); } catch (e) { this.d.log(`[jobs] ${ids.join(', ')}: their vault approvals could not be removed:`, e.message); }
  }
  /** its approval cards are over (removed, stopped, refused): the door closes each `ask-over` — a later start asks again */
  _vaultAskOver(job) {
    const door = this._vaultJob || this.d.vaultJob || null;
    if (!door || typeof door.askOver !== 'function' || !VJ.refsOf(job).length) return;
    try { door.askOver(VJ.askJobIdOf(job)); } catch (e) { this.d.log(`[jobs] ${job.id}: its approval cards could not be closed:`, e.message); }
  }
  /** A WAIT, NEVER A COUNTED FAILURE (kb §18: «a lock is a wait»): no run, the supervisor's count untouched; a locked vault's
   *  ONE helper names the job (the lock's one For-you item — never a new one); the state line says it once */
  /** 主开发 r7317 (5): the start door of a job's run → null (go) | false (it WAITS — said once on its own row) | throws (a timer's fire:
   *  `storage-skip`, its fire skipped and said by _fireCron; a person's press: `storage_down`, refused at once with the door's sentence) */
  _storageGate(job, trigger, fire) {
    const cwd = job && job.cmd && job.cmd.cwd;
    if (!cwd) return null;
    const CW = require('./server/cwd-wait.js'), w = CW.askNow(String(cwd));
    if (!w) { delete job._heldSince; return null; }
    if (w.held) {
      // 主开发 r8170 (7): THE MOUNTS LIST NOT READ — «not read» is never «fine»: a person's press is refused by name (start it again once it
      // reads); an automatic start (a fire, a replay, a restart, a re-run) WAITS for the read — the list's read is the back signal
      // (src/mounts.js _lifted → storageBack) — bounded: still unread after HELD_WAIT_MS, a fire's run is settled «skipped» and said (the
      // next fire is judged afresh), any other start waits on, said once more
      if (trigger === 'manual') throw Object.assign(new Error(CW.doorWords(w, cwd, 'the job was not started')), { code: 'storage_down', why: w.why, held: true });
      const since = job._heldSince || (job._heldSince = now());
      const fireRun = !!(fire || job.cronParent);
      if (now() - since >= HELD_WAIT_MS) {
        if (fireRun) { const why = `${CW.doorWords(w, cwd, 'this fire was skipped after its bound; the next one is judged again')}`; delete job._heldSince; delete job._heldSaidAgain; if (job.state === 'waiting') { this._settleWait(job, why); const parent = job.cronParent && this.jobs.get(job.cronParent); if (parent) this._storageSkipSaid(parent, why); return false; } throw Object.assign(new Error(why), { code: 'storage-skip', why: w.why }); }
        if (!job._heldSaidAgain) { job._heldSaidAgain = true; this._touch(job, { what: `still waiting: ${CW.doorWords(w, cwd, 'the run waits')}` }); }
      }
      this._armHeldBound();
      this._waitFor(job, 'storage', null, CW.doorWords(w, cwd, 'the run waits'));
      return false;
    }
    delete job._heldSince; delete job._heldSaidAgain;
    if (fire) throw Object.assign(new Error(CW.doorWords(w, cwd, 'this fire was skipped; the next one is judged again')), { code: 'storage-skip', why: w.why });
    if (trigger === 'manual') throw Object.assign(new Error(CW.doorWords(w, cwd, 'the job was not started — start it again once it is back')), { code: 'storage_down', why: w.why, storage: { why: w.why, name: w.name || '' } });   // the page words it in the reader's language (src/lib/jobs-panel.js)
    this._waitFor(job, 'storage', null, CW.doorWords(w, cwd, w.why === 'vault_locked' ? 'the run waits and starts once the vault is unlocked' : 'the run waits and starts when it is back'));
    return false;
  }
  /** r8170 (7): ONE engine timer for the held list's bound (never a poll: it re-judges the waiting runs once, at the bound) */
  _armHeldBound() {
    if (this._heldBoundT) return;
    this._heldBoundT = setTimeout(() => { this._heldBoundT = null; this.storageBack('the storage list\'s bound'); }, HELD_WAIT_MS + 50);
    if (this._heldBoundT.unref) this._heldBoundT.unref();
  }
  /** 主开发 r7317 (5): THE STORAGE's BACK — its ONE signal (a parked storage back, a storage's first answer once mounted: the mounts'
   *  own hooks, src/server/mounts-plugins-wiring.js), never a poll: every run WAITING on a storage is judged again (one still refused
   *  waits on, said once — _waitFor's `again`); a storage that never comes back leaves it waiting, said */
  storageBack(why = 'storage-back') {
    if (this.readOnly || !this.ready) return;
    for (const job of this.jobs.values()) {
      if (job.state !== 'waiting' || job.waitFor !== 'storage') continue;
      if (!this._waitLive(job)) { this._settleWait(job, 'its schedule was stopped or removed while it waited'); continue; }
      try { this._startAfter(job, 'storage-back', () => this._waitLive(job)); } catch (e) { this.d.log(`[jobs] ${why} start of ${job.id} refused:`, e.message); }
    }
  }
  _waitFor(job, why, door, words = null) {
    const again = job.state === 'waiting' && job.waitFor === why;
    job.state = 'waiting'; job.waitFor = why; job.proc = null;
    if (why === 'vault' && door) { door.blocked(this.labelOf(job));   /* B-627b: the job's label — the door's line says «Background job “<label>” waits to start» */ if (!again && typeof door.waited === 'function') door.waited(job, why); }   // stage L3's F3: the wait's ONE audit line — at its start, never a sweep
    this._touch(job, again ? undefined : { what: words || this._waitWordsOf(why) });   // r7317 (5): a storage wait says the door's own sentence
    this._save();
  }
  /** the frame to the wrapper's fd 3 — written, ended, zeroed (on its write, an error or the close). ONE use line per value,
   *  written when the hand-over ENDED (round 2 — the acceptance: a line written as the frame was queued counted a use for a run
   *  the wrapper refused before it read, «used N×» with no program given the value): the wrapper's ACK (VJ.ACK, one byte back
   *  once it read the frame whole) ⇒ `ok`; the channel closed with none ⇒ `refused:<why>` from the run's exit record (the
   *  wrapper writes it before it exits — its exit is what closes the channel) */
  _handValues(child, job, vj, frame, run) {
    const s = child.stdio && child.stdio[3];
    const zero = () => frame.fill(0);
    let said = false;
    const note = (outcome) => { if (said) return; said = true; try { vj.door.noteUses(job, vj, `Background job ${this.labelOf(job)}`, outcome); } catch { } };
    if (!s) { zero(); note(VJ.refusedOutcome(null)); return; }
    s.on('data', (b) => { if (Buffer.isBuffer(b) && b.includes(VJ.ACK)) note('ok'); });
    s.on('error', zero); // a wrapper gone before it read: its exit.json says the run never started
    // row B-1ec1 slice B: the close CAN wait — its exit record awaited and asked again while not answered (ends with the engine), never
    // «not started» read from a record that did not answer
    const told = () => (said ? undefined : this._recWait(job, run, 'exit.json').then((a) => { if (said) return; if (recWaits(a)) { if (!this._unreadStopped) setTimeout(told, this.d.recReadBoundMs || REC_READ_BOUND_MS).unref(); return; } note(VJ.refusedOutcome(a && a.state === 'data' ? a.value : null)); }, () => { }));   // slice B's follow (主开发 r14450 R7): asked no more once its outcome is said (the wrapper's ACK, or the record's own)
    s.on('close', () => { zero(); told(); });
    s.end(frame, zero);
  }
  /** round 2 — A WAIT IS ANSWERED AS ONE: a start that ended `waiting` says what it waits for (the hub's words: the door that
   *  exists NOW), never «started» nor another start's reason */
  _waitAnswer(job) { return { ok: true, state: 'waiting', waitFor: job.waitFor || null, after: this._waitWordsOf(job.waitFor) }; }
  /** a wait's sentence by what it waits for — r12779 t3: a wait for a probe that FAILED says that it asks again by itself (true: the
   *  sweep's pass asks it), never «still checking» */
  _waitWordsOf(why) { return why === 'identity' && this._idFailedAt ? IDENTITY_RETRY_WORDS : waitWordsOf(why); }
  /** 主开发 r10129 (MUST A): THE ONE ANSWER OF A START — made from the job as it stands after the act, never by hand at a return of
   *  start, restart or create (test-jobs-triage's census reads the three: no answer built there): its last run WAITING FOR THE DISK
   *  (pending, its code and words — the person, the agent, the command and the panel read the code); a wait for its values or its
   *  storage (state waiting); a start remembered behind a stop (pending, the stop's words); a schedule resumed (its fires' vault wait);
   *  a start deferred behind its last run (`after`, and its values' wait if they would wait now); else started */
  _startReply(job, { stopWords = null, after = null } = {}) {
    const part = this._startReplyPart(job, stopWords, after);
    part[START_PART] = Object.keys(part);   // r12779 s5: what this part holds, carried with it (a spread or an assign copies it; JSON never)
    return part;
  }
  /** the start part itself (_startReply's one body) */
  _startReplyPart(job, stopWords, after) {
    const run = job.runs && job.runs[job.runs.length - 1];
    if (this._waitsForDisk(run)) return { ok: true, pending: true, code: 'waiting-disk', words: run._waitWords || 'waiting for the disk — it starts once, when the storage answers' };
    if (job.state === 'waiting') return this._waitAnswer(job);   // its values or its storage: the wait said as one (lane vault-job-road r2)
    if (stopWords) return { ok: true, pending: true, words: stopWords };
    if (job.kind === 'cron') { const vaultWait = this._cronVaultWait(job); return { ok: true, ...(vaultWait ? { vaultWait } : {}) }; }   // its fires would wait: said, never a bare «ok»
    const vw = after ? this._vaultWaitOf(job) : null;   // a start deferred behind its last run whose values would wait now: a wait, said as one
    if (vw) return { ok: true, state: 'waiting', waitFor: vw.waitFor, after: `${after} — and its vault values would wait now: ${vw.words}` };
    return after ? { ok: true, after } : { ok: true };
  }
  /** round 2: would this job's values WAIT if it started now (its vault locked, an approval this version cannot give)? ⇒
   *  { waitFor, words } | null — the gate's verdict read only (state, names, rows: nothing opened, nothing said) */
  _vaultWaitOf(job) {
    if (!VJ.refsOf(job).length) return null;
    const door = this._vaultJob || this.d.vaultJob || null;
    let v;
    try { v = door ? door.gate(job) : { wait: 'vault' }; } catch { return null; }
    return v && v.wait ? { waitFor: v.wait, words: VJ.waitWords(v.wait) } : null;
  }
  /** a SCHEDULED job's fires judged at its create / start — each would wait ⇒ said beside «scheduled» (a fire's wait is
   *  otherwise heard only when it fires) */
  _cronVaultWait(job) { return job.kind === 'cron' ? this._vaultWaitOf(job) : null; }
  _spawn(job, trigger, { caller = null, fire = false } = {}) {
    const vet = M.vetSpec(job);
    if (!vet.ok) { this._refuseRun(job, vet, trigger); throw new Error(vet.error); }
    // B-8e39 (r11752): A START THE HUB CAN PROVE — refused by name where no process start can be read here (no run made); the probe's
    // answer is the boot's, read once (M1): only a start made while it is still out waits on it (said; asked again at its answer)
    if (this._identityGate(job, trigger) === false) return;
    // 主开发 r7317 (5): THE START DOOR — a run whose folder's storage is down, parked, being connected or behind the locked vault never
    // starts (src/server/cwd-wait.js askNow: no probe on this synchronous road): a timer's fire is skipped and said, a person's press is
    // refused at once, any other start WAITS for the storage's back — BEFORE the budget, the vault and any count (a skipped fire of a job
    // that would start a billed turn counts nothing and asks nothing)
    if (this._storageGate(job, trigger, fire) === false) return;
    // B-b14a: THE BUDGET — a start whose bound does not fit beside what the running jobs MEASURABLY use is refused by name (no
    // measure ⇒ not judged: a boot replay, whose jobs were never measured, is never refused here)
    { const bv = this._budgetVerdict(job, M.memoryMbOf(job, this._memoryCtx({ hub: true })), caller, trigger); if (bv.refused) throw this._budgetRefusal(job, bv, trigger, caller); }
    // THE VAULT VALUES (lane vault-job-road): a job that declared --vault starts WITH its values or not at all — locked or
    // unapproved ⇒ it WAITS (no run, no counted failure; an unlock or an approval starts it — vaultChanged); an entry gone ⇒ refused
    const vj = VJ.refsOf(job).length ? this._vaultGate(job, trigger) : null;
    if (vj === false) return;
    { const prev = job.runs && job.runs[job.runs.length - 1]; if (this._waitsForDisk(prev)) this._waitedNotStarted(job, prev, 'a newer start replaced it while it waited for the disk'); }   // 主开发 r10007 (m2): never a run left with no end
    // r12858 (3): THE RUN's OWN FOLDER — its stamp is read only from there (_ctlAnswer: _ctlDir(job, run.startedAt)); two starts of one job in
    // one millisecond would share it, so a run's name is strictly after the last run's: a new run never reads the previous run's stamp
    const runTs = Math.max(now(), Number(((job.runs || [])[(job.runs || []).length - 1] || {}).startedAt || 0) + 1);
    const ctl = this._ctlDir(job, runTs);   // 主开发 r9665 (B-574d unit 2, line 1a): the run's folder is made by the store writer's thread with its spec — EXACTLY 0700 (feature one, dirMode), never on the loop
    const stateBefore = job.state;   // the U4/U5 cure: what a refused start (its run not on disk) gives back
    job.state = 'starting';
    delete job._startAfterStop;   // B-cac2 (its read r2): a start asked during a stop is the next run's — any new run ends the ask (never a later run's end)   [lane lg-store-writes, the moved2 cure 3: back where the checkpoint had it — BEFORE the not-on-disk check: a start ATTEMPT ends the ask, refused or not]
    job.runs = job.runs || [];
    // THE MEMORY BOUND (lane jobs-memory-bound): THE LADDER's answer for THIS run (src/job-model.js memoryMbOf) rides the spec;
    // the wrapper measures the rung that enforces it and says so (bound.json while it runs, exit.json `memory` at its end)
    const mem = M.memoryMbOf(job, this._memoryCtx()); // the record's, until the wrapper says the bound it proved (_adoptBound)
    const hub = M.memoryMbOf(job, this._memoryCtx({ hub: true })); // the spec's: the rlimit / none rungs live inside the hub's own cgroup
    this._jobToken(job);   // lane lg-store-writes U4 (the move's hunt, F): the call credential minted BEFORE the intent's save, so its hash rides the write the spawn waits for
    // r4767 (B-91aa's follow): THE «ASKED» MARK IS ON DISK BEFORE THE STARTER IS ASKED — set here, in the run the intent's own synchronous save
    // carries (every road: a press, a create, a supervised restart, an update's re-run, a schedule's child, a boot's replay)
    job.runs.push({ startedAt: runTs, trigger, ask: vj ? 'direct' : 'asked', log: path.join(ctl, 'current.log'), memoryMb: mem.mb, memoryAskedMb: mem.askedMb !== undefined ? mem.askedMb : mem.mb, ...(mem.cap ? { memoryCap: mem.cap } : {}) }); // round 3: both numbers (asked, effective), and the instance's cap when it lowered the bound
    this._save();
    // accept-fixes-jobs F6: the job's OWN directory (its cmd.cwd — never the server's cwd fallback) is exported as
    // VIBESPACE_JOB_CWD: vibespace-browser's write fence lets a job save a screenshot / download there
    const spec = {
      argv: job.cmd.argv, cwd: job.cmd.cwd || process.cwd(),
      // B-d73c: a job that NAMES its memory hands its Node a heap that follows it (75 %), beside its own NODE_OPTIONS — never over a
      // heap its own options name; a job that names none hands on no flag (today's behaviour exactly)
      // B-ba47's follow-up (主开发 r979/r985): the run's env carries VIBESPACE_HANDED — the names the hub added over the owner's
      // OWN words (its id, run, token, route, and the vault plan's names: they open something); a suite this job runs drops them
      env: jobRunEnv({ own: M.withNodeHeap(job.cmd.env, M.nodeHeapOf({ boundMb: hub.mb, source: hub.source, nodeOptions: (job.cmd.env || {}).NODE_OPTIONS })),
        handed: { ...(vj ? VJ.envOf(vj.plan) : {}), VIBESPACE_API: this.d.apiBase || `http://127.0.0.1:${process.env.PORT || 3456}`, VIBESPACE_JOB_ID: job.id, VIBESPACE_JOB_RUN: `${job.id}:${runTs}`, VIBESPACE_JOB_TOKEN: this._jobToken(job), ...(typeof job.cmd.cwd === 'string' && job.cmd.cwd[0] === '/' ? { VIBESPACE_JOB_CWD: job.cmd.cwd } : {}), PATH: path.join(this.d.dataDir, 'bin') + ':' + (process.env.PATH || '') } }),
      logCapBytes: 50 * 1024 * 1024, stdinOpen: !!job.stdinOpen,
      kind: job.kind === 'service' ? 'service' : 'task', // round 5 (the ruling): a service keeps what its run leaves running, a task's are stopped
      // round 4: the ASKED bound rides too — the cgroup rung caps it by what contains ITS scope, read once the scope exists
      memory: { mb: hub.mb, askedMb: hub.askedMb !== undefined ? hub.askedMb : hub.mb, cap: hub.cap || null, capRule: { minMb: M.MEMORY.minMb, hubShareMinMb: M.MEMORY.hubShareMinMb, hubShareRatio: M.MEMORY.hubShareRatio }, unit: `${this.d.memoryUnitPrefix || 'vibespace-job'}-${job.id}-${runTs}`, rungs: this.d.memoryRungs || M.MEMORY_RUNGS, ...(this.d.memorySample ? this.d.memorySample : {}) },
      ...(vj ? { vault: VJ.specOf(vj.plan) } : {}), // lane vault-job-road: the NAMES and their fds — the values ride the wrapper's fd 3, never this file
      // 主开发 r12417 R2 / R8: the run's two names in this hub's MEMORY place (judged once a hub life), handed — never guessed by the wrapper:
      // the stop's WORD it reads at its listener, and its own STOPPING it says there. No place: none handed (the group road, as before)
      ...((wp) => (wp.dir ? { stopWord: this._wordPaths(wp.dir, job.id, runTs) } : {}))(this._wordPlace()),
    };
    // A SECRET NEVER RIDES ARGV (lane job-spec-off-argv, 2026-10-20): the spec carries the job's secrets and its jbt_
    // token, and /proc/<pid>/cmdline is readable by every local user for the wrapper's whole life — so the spec rides a
    // file: 0600, O_EXCL (never written through a name already there), a fresh name per start; the wrapper reads it
    // ONCE and unlinks it. Nothing re-reads it: a job back after a restart is adopted by its stamp or re-spawned HERE.
    const specPath = path.join(ctl, `spec.${runTs}.json`);
    // B-460d: WHAT A JOB STARTS NEVER OUTRANKS THE HUB — the start's priority, read ONCE here, BEFORE the spec's file is opened (the
    // wiring's spawnPriority: the setting read at THIS start; a verdict that throws = not lowered, never a start lost or an fd left open)
    let pri = null; try { pri = typeof this.d.spawnPriority === 'function' ? this.d.spawnPriority() : null; } catch { pri = null; }
    // B-f494: a job started LOWERED also carries that step's share for its cgroup — the wrapper's systemd-run --scope is a cgroup
    // BESIDE the hub's service, where only cpu weights compete (nice +5 weighs 335 of nice 0's 1024 ⇒ 33 of 100)
    if (pri && pri.priority) spec.cpuWeight = JOB_CPU_WEIGHT;
    // 主开发 r9665 / r9737 (B-574d unit 2, line 4): THE SPEC ON THE STORE WRITER — ONE store a start (exclusive 0600 in its run folder
    // made EXACTLY 0700 by the writer's thread: feature one; on the answer lane), its bytes (the job's call token among them) handed
    // AFTER the run's record lands: a spec is never on disk before the record that names its run (the next boot judges every spec by it)
    let specBytes = JSON.stringify(spec);
    const run = job.runs[job.runs.length - 1];
    run._stateBefore = stateBefore;   // what a start taken back gives back (runtime-only)
    // B-574d FAMILY (4), THE JOBS DOOR (主开发 r11357 / r11620): A START WAITS ON NOTHING. Its record is handed with its run MARKED
    // (diskWait: the mark the next boot judges a kill by, r9737 (c)), its spec handed AT the record's landing, its child spawned ONCE at
    // the spec's landing (_spawnLanded → _spawnRun: run._spawned, _specLive) — r9737 (b)'s road, now the only one. What a press awaits is
    // THE RUN's ONE ANSWER (_runAnswer), settled once by whichever comes first: the starter's answer (the spawn came within the bound),
    // «waiting for the disk» AT the bound the loop waited until r11620 (the writer's flushDeadline, read HERE: R1, the bound kept), or
    // an ender's words (a Stop, a removal, the hub's stop, a newer start, a refusal). While the storage holds the write a start waited
    // behind, a start is told at once (no bound)
    const held = this._intentHeld ? (() => { const f = this._flying(); return f && f.file === this._intentHeld.file && f.writes === this._intentHeld.writes ? f : null; })() : null;
    let W0 = null; try { W0 = this._writer(); } catch { }
    // the writer's own synchronous bound, measured on ITS clock (a monotonic one — never the engine's Date.now): its deadline less its now
    const syncMs = W0 && typeof W0.flushDeadline === 'function' ? W0.flushDeadline() - W0.flushDeadline(0) : null;
    // the run-arming clears: a start taken back within its bound gives the record's own field back (the U4/U5 cure 2: the record as it was)
    if (Object.prototype.hasOwnProperty.call(job, 'ack')) run._ack = job.ack;
    delete job.ack; // a NEW run is a new claim on the user's attention (triage §13)
    delete job._stopRequested; delete job._termAt; delete job._stopForce; delete job._forcedBy; delete job._forced; // round 5: a stop said to an ENDED run never stops the next
    for (const t of job._killSteps || []) clearTimeout(t); // round 6: …nor does its kill timer — a new run disarms every timer of the last
    delete job._killSteps;
    run.diskWait = true; run._waitsHere = true;   // 主开发 r12779 A3: the mark of a start made in THIS life (runtime-only) — a mark read from disk is the boot's to judge
    run._specPath = specPath;   // the run's own spec, for its enders (runtime-only)
    this._runAnswer(job, run, this.d.startBoundMs != null ? this.d.startBoundMs : Number.isFinite(syncMs) && syncMs >= 0 ? syncMs : START_BOUND_MS);   // a suite's seam, else the writer's own bound
    // the oldest run's entry goes only when this one spawns (a start taken back never costs it)
    const go = () => { if (this._specLive(job, run) && job.runs.length > 20) job.runs.splice(0, job.runs.length - 20); this._spawnRun(job, run, { trigger, ctl, specPath, vj, pri }); };
    const landed = () => { if (!run.cancelled) this._spawnLanded(job, run, go, trigger); };
    if (held) this._atBound(job, run, `the storage still holds ${path.basename(held.file)}'s write (${Math.round((now() - this._intentHeld.at) / 1000)} s since a start waited behind it)`);
    this._ride(this.file, 'the run\'s intent', () => { run._recordLanded = true; if (run.cancelled || !this._specLive(job, run, true)) return; if (job.state !== 'starting') { this._landedNotStarting(job, run, specPath); return; } this._specStore(job, run, specPath, specBytes); specBytes = null; this._ride(specPath, 'its spec', landed); });
    this._save();
  }
  /** B-8e39 (主开发 r11752 M1): CAN THIS MACHINE SAY WHEN A PROCESS STARTED — answered at once on a procfs (no exec: the Linux road
   *  unchanged); else by ONE bounded child (PI.startReadable), started at the boot or by the first start that needs it, its answer kept
   *  for the engine's life; null while it is out */
  _identityAnswer() {
    if (this._idAnswer) return this._idAnswer;
    const now0 = PI.startReadableNow();
    if (now0) return (this._idAnswer = now0);
    // 主开发 r12779 t3: A FAILED PROBE IS NOT KEPT — asked again by a later press, a replay or the sweep's pass (while a job waits for it), at
    // most once in ID_RETRY_MS, one out at a time; only an ANSWERED «no» (the listing ran to its end, or there is none) is kept and refuses
    if (!this._idProbe && !(this._idFailedAt && now() - this._idFailedAt < (this.d.identityRetryMs || ID_RETRY_MS))) {
      this._idProbe = PI.startReadable({ probeMs: this.d.identityProbeMs }).then((a) => a, () => ({ ok: false, how: 'ps', why: 'it could not start' })).then((a) => {
        this._idProbe = null;   // r12779 t3: one probe out at a time (a new one starts only once this is cleared)
        if (!a.ok && !a.answered) {
          this._idFailedAt = now();
          if (!this._idFailSaid) { this._idFailSaid = true; this.d.log(`[jobs] the check that this machine tells when a program started did not answer (no /proc; ps -o lstart= of its own pid: ${a.why || 'nothing'}) — a start waits for it, asked again by itself at most once a minute (B-8e39, r12779 t3)`); }
          return;
        }
        this._idAnswer = a; this._idFailedAt = 0;
        if (!a.ok) this.d.log(`[jobs] this machine gives the hub no process start to read (no /proc; ps -o lstart= of its own pid: ${a.why || 'nothing'}) — every job's start is refused by name (B-8e39)`);
        this._identityRead();
      });
    }
    return null;
  }
  /** THE GATE of one start: null (it may start) | false (the probe is out: it WAITS, said) | throws (refused by name, no run made) */
  _identityGate(job, trigger) {
    const a = this._identityAnswer();
    if (a && a.ok) return null;
    if (!a) { this._waitFor(job, 'identity', null, this._waitWordsOf('identity')); return false; }
    this._refuseRun(job, { error: NO_IDENTITY_WORDS, code: 'no-identity' }, trigger);
    throw Object.assign(new Error(NO_IDENTITY_WORDS), { code: 'no-identity' });
  }
  /** the probe answered: every start that waited on it is asked again — through _startAfter, as the storage's back asks (refused there
   *  by name when the answer is no) */
  _identityRead() {
    if (this.readOnly || !this.ready) return;
    for (const job of this.jobs.values()) {
      if (job.state !== 'waiting' || job.waitFor !== 'identity') continue;
      if (!this._waitLive(job)) { this._settleWait(job, 'its schedule was stopped or removed while it waited'); continue; }
      try { this._startAfter(job, 'identity-read', () => this._waitLive(job)); } catch (e) { this.d.log(`[jobs] identity-read start of ${job.id} refused:`, e.message); }
    }
  }
  /** the store the writer has IN FLIGHT, by its FILE (test-record-clear-census follows a `.name` into a sentence) — the «same write» test */
  _flying() { try { const W = this._writer(); const x = (W && typeof W.stats === 'function' ? W.stats() : []).find((r) => r.inflight); return x ? { file: x.file, writes: x.writes } : null; } catch { return null; } }
  /** B-574d family (4) (主开发 r11620): A START's ONE ANSWER — what every press that finds the run waiting awaits (startAnswer); settled
   *  ONCE by whichever comes first: the starter's answer (_askStart), «waiting for the disk» at the bound (_atBound), an ender (_answerEnd) */
  _runAnswer(job, run, boundMs) {
    let settle = null;
    const p = new Promise((r) => { settle = r; });
    const a = run._answer = { p, at: now(), done: false, timer: null };
    a.settle = (v) => { if (a.done) return false; a.done = true; if (a.timer) { clearTimeout(a.timer); a.timer = null; } settle(v); return true; };
    a.timer = setTimeout(() => { a.timer = null; this._atBound(job, run); }, Math.max(0, boundMs));   // not unref'd: a press waits on it (cleared at the settle)
    job._startAnswerAt = now(); job._startAnswer = p;
    return a;
  }
  /** an ender's words for a start that waits: its press answered with them (nothing when it was answered already) */
  _answerEnd(run, v) { const a = run && run._answer; if (a && !a.done) a.settle(v); }
  /** 主开发 r12779 A3 (M-A): A START WAITING FOR THE DISK — the ONE test every reader of the mark asks: a start made in THIS life (its
   *  runtime flag), not spawned, not ended. A mark read from disk is never «waiting»: the boot judges it — its stamp alive, the run is
   *  ADOPTED and its mark goes (A1); no stamp, it is not confirmed started; its process record unread, it is HELD (a Stop is its way out) */
  _waitsForDisk(run) { return !!(run && run.diskWait && run._waitsHere && !run._spawned && !run.endedAt); }
  /** AT THE BOUND (主开发 r9737 (b), its words kept: R1): THE START IS TOLD THE TRUTH — «waiting for the disk» — its child spawned once at
   *  the landing; the writer's flight kept, so a start behind that same write is told at once */
  _atBound(job, run, heldWhy = null) {
    const a = run._answer;
    if (!a || a.done) return;
    // 主开发 r11679: THE BOUND ALWAYS SETTLES — by construction, whatever an ender forgot: a run spawned is answered by its starter; one that
    // ended, was cancelled or is no longer its job's start is answered «not started» in its own words; only a run still waiting is told the wait
    if (run._spawned) { a.settle(job._startAnswer && job._startAnswer !== a.p ? job._startAnswer : { ok: true }); return; }
    if (run.endedAt || run.cancelled || !this._specLive(job, run, true)) { a.settle({ error: `not started: ${run.startFailed || 'its start ended before its child was spawned'} — no process was started`, code: 'not-started' }); return; }
    if (!heldWhy) { const f = this._flying(); this._intentHeld = f ? { ...f, at: now() } : null; }
    // 主开发 r14809 (the round's must): these words reach the job's OWNER CONVERSATION (the events ring), the next start's answer
    // (_waitWords) and a press an agent can make — never a person's door alone: the writer's code, else its name (_boundWhy), never its message
    const onDisk = !!run._recordLanded, why = heldWhy || this._boundWhy(onDisk ? run._specPath : this.file, a.at);
    const words = run._waitWords = `waiting for the disk: ${onDisk ? 'its spec' : 'its run'} is not on disk yet (${why}) — it starts once, when the storage answers`;
    this._touch(job, { what: words });
    this.d.log(`[jobs] ${job.id}: ${words}`);
    a.settle({ ok: true, waiting: 'disk', words });
  }
  /** why a start's store is not on disk at its bound: the writer's refusal by its code, else its write held since the press */
  _boundWhy(file, since) {
    let w = null; try { const W = this._writer(); w = W && typeof W.whyNotDurable === 'function' ? W.whyNotDurable(file) : null; } catch { }
    if (w && w.why === 'failed') return `the write failed (${w.code || 'an error'})`;
    return `its write was still held by the storage at the bound (${((now() - since) / 1000).toFixed(1)} s)`;
  }
  /** A START REFUSED WITHIN ITS BOUND (r9665's law: a start told refused never runs by itself later) — the writer refused its spec for
   *  good, or the hub stopped: its run TAKEN BACK, the record as it was before (a person's start: failed), said, its press answered with
   *  the words (the not-on-disk code); a schedule's fire takes the schedule's refusal road (_fireRefused) */
  _takenBack(job, run, why) {
    const trigger = run.trigger, stateBefore = run._stateBefore;
    this._forgetSpec(run, run._specPath);
    delete run.diskWait;
    const i = (job.runs || []).indexOf(run); if (i >= 0) job.runs.splice(i, 1);
    job.state = trigger === 'manual' || !stateBefore || stateBefore === 'starting' ? 'failed' : stateBefore;
    if (Object.prototype.hasOwnProperty.call(run, '_ack')) job.ack = run._ack;
    delete job.proc;
    const parent = job.cronParent ? this.jobs.get(job.cronParent) : null;
    const door = parent ? (parent.schedule && parent.schedule.at ? 'a one-time schedule does not come back by itself: schedule it again (vibespace-job run … --at "+5m", or a new time) if it still matters' : 'its schedule runs it again at its next time')
      : 'start it again once the storage answers';
    const what = `not started (${trigger}): ${why} — no process was started; ${door}`;
    this._touch(job, { what, alarm: true });
    this._save();
    if (parent && trigger !== 'manual') this._fireRefused(parent, what);
    this._answerEnd(run, { error: what, code: 'not-on-disk' });
  }
  /** A FIRE REFUSED (its child's start taken back within its bound — the U4/U5 cure's road, reached through the child's answer since
   *  r11620): a one-shot is parked, said; a recurring schedule keeps its next slot (the tick moved it at the fire) */
  _fireRefused(job, what) {
    if (job.schedule && job.schedule.at) { job.state = 'failed'; job.desiredUp = false; job.nextFireAt = null; this._touch(job, { what: `its scheduled run was refused — ${what}`, alarm: true }); this._save(); return; }
    this._touch(job);
  }
  /** 主开发 r10007 (m1) / r10129 (R5): A SCHEDULE STOPPED OR REMOVED ends its children's starts that WAIT FOR THE DISK — ONE ender for
   *  both doors: each ended not started (its spec forgotten or removed), never a child spawned at a landing after the person's word */
  _endDiskWaits(cron, how) {
    for (const k of this.jobs.values()) {
      if (k.cronParent !== cron.id) continue;
      const kr = k.runs && k.runs[k.runs.length - 1];
      if (this._waitsForDisk(kr)) this._waitedNotStarted(k, kr, `its schedule was ${how} while it waited for the disk`);
    }
  }
  /** 主开发 r12779 s2: ONE TEST OF «LIVE», the bound's (not cancelled, not ended, its job's last run): a record that lands for a run its
   *  job has meanwhile moved out of «starting» (no producer does that today: kept so by construction) ENDS that run BY NAME here — never a
   *  silent return the bound would then read as «waiting» — the job's state left as its producer set it */
  _landedNotStarting(job, run, specPath) {
    const why = `its job left its start (now ${job.state}) before its run was on disk`;
    this._forgetSpec(run, specPath);
    delete run.diskWait; run.notSpawned = true; run.endedAt = now(); run.cause = 'not-started'; run.startFailed = why;
    this._touch(job, { what: `not started: ${why} — no process was started` });
    this._answerEnd(run, { error: `not started: ${why} — no process was started`, code: 'not-started' });
  }
  /** 主开发 r9737 (B-574d unit 2): a start that WAITED FOR THE DISK ends NOT STARTED — a Stop, the hub's stop, its job removed: the run
   *  ends (no process of it ever existed), its spec forgotten or removed, the job back to its state before the start, said */
  _waitedNotStarted(job, run, why) {
    this._forgetSpec(run, path.join(this._ctlDir(job, run.startedAt), `spec.${run.startedAt}.json`));
    delete run.diskWait; run.notSpawned = true; run.endedAt = now(); run.cause = 'not-started'; run.startFailed = why;   // r10129 (R6): no spawn, no clock (M.ranFromOf)
    job.state = run._stateBefore && run._stateBefore !== 'starting' ? run._stateBefore : job.kind === 'task' ? 'interrupted' : 'down';
    delete job.proc;
    this._touch(job, { what: `not started: ${why} — no process was started` });
    this._answerEnd(run, { error: `not started: ${why} — no process was started`, code: 'not-started' });   // r11620: a press still waiting hears it
  }
  /** 主开发 r9737 (B-574d unit 2, line 7 / (c)): AT THE ENGINE's END (the hub's stop: before the exit's flush) a start still WAITING FOR
   *  THE DISK is REFUSED — its run taken back from the record (the exit's flush writes the record without it), its spec forgotten (never
   *  written; removed on the writer's thread when it landed), said with its door. A hard kill instead leaves the record's mark (diskWait):
   *  the next boot judges that start by it — said not started, its spec removed (_bootJudge), never started twice */
  _waitingStartsEnd() {
    if (this.readOnly) return;
    for (const job of this.jobs.values()) {
      const run = (job.runs || [])[(job.runs || []).length - 1];
      if (!this._waitsForDisk(run)) continue;   // r12779 A3: an ADOPTED run (a mark read from disk) is a started run — the hub's stop keeps it
      if (run._answer && !run._answer.done) { this._takenBack(job, run, 'its run could not be recorded on disk first (the hub is stopping)'); continue; }   // r11620: within its bound — refused by name, as before the cure
      this._forgetSpec(run, path.join(this._ctlDir(job, run.startedAt), `spec.${run.startedAt}.json`));
      job.runs.pop();
      job.state = run._stateBefore && run._stateBefore !== 'starting' ? run._stateBefore : job.kind === 'task' ? 'failed' : 'down';
      delete job.proc;
      this._touch(job, { what: `not started (${run.trigger}): the hub stopped while its start waited for the disk — no process was started; start it again`, alarm: true });
    }
  }
  /** THE ONE SPAWN OF A RUN (主开发 r9737 (b)): now, when its record and its spec landed inside the one wait; else at the spec's durable
   *  answer — ONCE (run._spawned). A run taken back, stopped, ended or no longer its job's last is never spawned: its spec removed */
  _spawnRun(job, run, { trigger, ctl, specPath, vj, pri }) {
    if (run._spawned) return;
    // 主开发 r12818 c1: a run that is STILL its job's live last run, refused here only because its job left «starting», is ENDED BY NAME as
    // the record's landing ends it (_landedNotStarting) — the one test (_waitsForDisk) never stays true for good. No producer does it today
    if (!this._specLive(job, run) && this._specLive(job, run, true)) { this._landedNotStarting(job, run, specPath); return; }
    if (!this._specLive(job, run)) { this._removeSpec(specPath); this._answerEnd(run, { error: 'not started: it was no longer its job\'s start when its spec landed — no process was started', code: 'not-started' }); return; }
    run._spawned = true;
    const wrapper = path.join(this.d.dataDir, 'bin', 'job-wrapper.js');
    let child, frame = null;
    try {
      // lane vault-job-road: the values' frame is built LAST — nothing that can throw stands between it and its hand-off but the spawn
      if (vj) { const p = vj.door.payload(vj); if (!p.ok) throw new Error(p.words || 'the vault values could not be read'); frame = p.frame; }
      // B-460d: its wrapper is born at `nice -n 5` (the priority read above); the wrapper's systemd-run --scope runs in its own process,
      // so the job keeps the VALUE — and its scope takes spec.cpuWeight (B-f494). The wrapper's own words stay ONE array (suites cut
      // it as a whole: test-vault-job, test-jobs-engine).
      const argv = [...priorityArgv(pri && pri.priority), process.execPath, ...[wrapper, ctl, specPath, '--proto=' + WRAPPER_PROTO]];
      if (!vj) { this._askStart(job, argv, specPath, trigger); return; }   // B-91aa's remainder: THE STARTER starts it (below) — a VAULT job alone keeps this road (its values ride fd 3: r4591 (A))
      { const r0 = job.runs[job.runs.length - 1]; r0.spawnedAt = now(); delete r0.diskWait; }   // 主开发 r9665 (line 5): a vault job's clock starts at its own spawn
      child = spawn(argv[0], argv.slice(1), { detached: true, stdio: vj ? ['ignore', 'ignore', 'ignore', 'pipe'] : 'ignore', env: wrapperEnv(job.id) });
      run._spawnMono = monoNow();   // r12854 R4: its process exists from here (never written)
      // an exec that fails late (the nice program gone since the one look) is an 'error' event: never the hub's crash —
      // the run's wrapper never appears, and the engine's supervision judges a start that wrote no pid
      child.once('error', (e) => { try { this.d.log && this.d.log(`[jobs] ${job.id}: its wrapper did not start (${argv[0]}): ${e && e.message}`); } catch { } });
    } catch (e) { this._removeSpec(specPath); if (frame) frame.fill(0); throw e; } // a failed spawn leaves no spec behind (its removal on the writer's thread — feature two), nor a frame
    child.unref();
    if (vj) this._handValues(child, job, vj, frame, job.runs[job.runs.length - 1]);
    try { this._starter().noteDirect(); } catch { }   // B-91aa's remainder (r4591 (A)): a vault job's start on the hub's own road — COUNTED (the hourly line's vault-direct-starts)
    job.runs[job.runs.length - 1].ask = 'direct';   // …set at the run's push already (r4767); its run is THIS engine's start: the bounded look judges it too
    job.state = 'up';
    job.proc = { pid: child.pid };
    this._touch(job);
    if (job.kind === 'service' && job.publish && (job.ports || []).length) this._ensurePublish(job);
    this._answerEnd(run, { ok: true });   // r11620: a vault job's own spawn is its answer
  }
  /** B-91aa's remainder: THE STARTER the jobs engine asks (the hub's ONE — src/server/child-starter.js; a suite hands its own through
   *  its seam setChildStarter) */
  _starter() { return require('./server/child-starter').childStarter(); }
  /** B-91aa's remainder (主开发 r4525 / r4591): A JOB'S START NO LONGER FORKS THE HUB'S MAIN PROCESS. Its wrapper is a DETACHED start of
   *  THE STARTER (its own session; no log — the wrapper writes its own; its env the wrapper's builder, the job's mark admitted by
   *  name). The job stays 'starting' until the starter answers. THE KILL LAW: the record a stop signals by stays the wrapper's OWN
   *  stamp (pid.json: pid + its birth + the boot) — the answer's pid and birth are kept on the run FOR THE RECORD only (nothing signals
   *  them; r4683's reading). A start error, or no answer within its bound, is a FAILED START said — never a
   *  guess; a wrapper that shows up after it is stopped by its own stamp (_lateStarts). A person's press waits for this answer
   *  (startAnswer). */
  _askStart(job, argv, specPath, trigger) {
    const run = job.runs[job.runs.length - 1];
    run.ask = 'asked';   // set at the run's push already (r4767: on disk with the intent) — said again for the road's reader
    run.spawnedAt = now(); delete run.diskWait;   // 主开发 r9665 (line 5): the run's clock starts at its spawn (the starter's ask)
    let p;
    try { p = this._starter().run(argv[0], argv.slice(1), { detach: { job: true, quiet: true }, wholeEnv: true, env: wrapperEnv(job.id), timeoutMs: this.d.startAnswerMs || JOB_START_ANSWER_MS }); }
    catch (e) { p = Promise.resolve({ started: false, error: (e && e.message) || String(e) }); }
    job._startAnswerAt = now();
    job._startAnswer = Promise.resolve(p).then((r) => r, (e) => ({ started: false, error: (e && e.message) || String(e) })).then((r) => {
      try { return this._startAnswered(job, run, specPath, trigger, r); } catch (e) { this.d.log(`[jobs] ${job.id}: its start's answer could not be judged: ${(e && e.message) || e}`); return { error: `spawn failed: ${(e && e.message) || e}` }; }
    });
    this._answerEnd(run, job._startAnswer);   // r11620: spawned within its bound — the press hears the starter
  }
  /** the starter's answer for ONE run: its pid ⇒ 'up' (the cross-check kept); none — a start error, or no answer — ⇒ the run's OWN
   *  stamp decides first (a wrapper that started and wrote it is a start, whatever the pipe lost), else a FAILED START, said */
  _startAnswered(job, run, specPath, trigger, r) {
    const live = this.jobs.get(job.id) === job && job.runs && job.runs[job.runs.length - 1] === run;
    if (r && r.started && Number(r.pid) > 1) {
      run.ask = 'started'; run.startPid = Number(r.pid); run._spawnMono = monoNow();   /* r12854 R4: the starter answered: its process exists (never written) */ if (r.starttime != null && Number.isFinite(Number(r.starttime))) run.startStarttime = Number(r.starttime);
      if (!live) { run.startFailed = 'its job was removed while its start was answered'; this._lateLook(job, run); this._dirty = true; return { ok: true }; }   // a wrapper no record holds: stopped by its stamp
      job.proc = { pid: run.startPid }; if (job.state === 'starting') { job.state = 'up'; if (job.kind === 'service' && job.publish && (job.ports || []).length) this._ensurePublish(job); } this._touch(job);
      return { ok: true };
    }
    // 主开发 r14210 M1: THE THIRD ROAD CAN WAIT — the starter's answer lost, the run's own stamp decides: awaited (the promise form, the
    // line's own bound); an answered absent takes the failed start and the bounded look as before; a record NOT READ, or read and FAILED,
    // keeps the run UNKNOWN — never failed on it, nothing signalled
    if (r && r.unknown && /^no starter$/.test(String(r.why || ''))) return this._startStamped(job, run, specPath, trigger, r, { state: 'missing' });   // the request never sent: no wrapper exists, nothing to await
    return this._recWait(job, run, 'pid.json').then((a) => this._startStamped(job, run, specPath, trigger, r, a))
      .catch((e) => { this.d.log(`[jobs] ${job.id}: its start's answer could not be judged: ${(e && e.message) || e}`); return { error: `spawn failed: ${(e && e.message) || e}` }; });   // 主开发 r14219 / r14222 a: the base's try, on the awaited chain
  }
  /** the third road's verdict, on the record's ANSWER (r14210 M1) */
  _startStamped(job, run, specPath, trigger, r, a) {
    const live = this.jobs.get(job.id) === job && job.runs && job.runs[job.runs.length - 1] === run;   // read again after the wait
    const st = a && a.state === 'data' ? a.value : null;
    if (a && a.state === 'unreadable' && !(st)) { run.ask = 'unknown'; const what = `its start's answer was lost and its process record ${recWaits(a) ? 'has not been read yet' : 'could not be read'} (${a.code}) — its wrapper may have started: the run is kept unknown, judged once the record reads (${recWaits(a) ? 'a Stop waits for the record' : 'a Stop ends it on purpose'})`; if (live) { this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what }); } else { run.startFailed = 'its job was removed while its start was answered'; this._lateLook(job, run); } return { error: `its start is unknown: ${what}` }; }   // 主开发 r14222 N2: by branch; d: a removed job's wrapper held by the late look
    if (st && this._verifyAlive(st)) {   // the pipe lost its answer, the wrapper did not: the start happened — its own stamp says so
      run.ask = 'stamped'; run._stamped = true; run._spawnMono = monoNow();   // r12907 MUST: the THIRD road's monotonic stamp, at the moment its stamp is proven alive (errs only toward unknown, one margin)
      if (live) { job.proc = { pid: Number(st.pid) }; if (job.state === 'starting') job.state = 'up'; this._touch(job); }
      else { run.startFailed = 'its job was removed while its start was answered'; this._lateLook(job, run); }   // r4683's reading: a wrapper no record holds is stopped by its stamp
      return { ok: true };
    }
    // r4683 (a): THE WORDS TRUE IN BOTH CASES — no starter at all (it could not be started: the request was never sent) is no wait and
    // no start; a reply lost after its bound may hide a wrapper that DID start (stopped by its own stamp if it shows up)
    const noStarter = !!(r && r.unknown && /^no starter$/.test(String(r.why || '')));
    const why = !(r && r.unknown) ? `its wrapper could not be started (${(r && r.error) || 'no reason given'})`
      : noStarter ? 'the starter could not be started — its wrapper was not started'
        : `the starter gave no answer within ${boundWords(this.d.startAnswerMs || JOB_START_ANSWER_MS)}${r.why ? ` (${r.why})` : ''} — its wrapper may have started: if it shows up, it is stopped by its own stamp`;
    this._dropSpec(specPath);
    run.ask = r && r.unknown ? 'unknown' : 'failed';
    if (!noStarter) this._lateLook(job, run);   // nothing was asked of a starter that never started
    if (live && ['starting', 'up'].includes(job.state)) this._failedStart(job, run, trigger, why);
    return { error: `spawn failed: ${why}` };
  }
  /** A FAILED START — the starter's refusal or silence, or a wrapper that wrote no pid record within START_LOOK_MS (the bounded look):
   *  the run ENDED (no process of it is held), the record failed, said where the person looks (and to its owner when nobody pressed) */
  _failedStart(job, run, trigger, why) {
    run.endedAt = now(); run.code = null; run.cause = 'start_failed'; run.startFailed = why;
    job.state = 'failed'; job.proc = null;
    const what = `not started (${trigger}): ${why}`;
    this._touch(job, { what, alarm: true });
    if (trigger !== 'manual') this._notifyOwner(job, { what });
    this.d.log(`[jobs] ${job.id}: ${what}`);
    this._save();
  }
  /** a person's press waits for ITS start's answer (r4591 (2)): the promise of the start asked at or after `since` (null: none asked —
   *  a deferred start, a wait, a vault job's direct one) — answered in today's failed-start words, never a silent «starting» */
  startAnswer(job, since = 0) {
    // B-574d family (4) (主开发 r11620, interleaving (1)): a run whose start still waits within its bound — every press that finds it
    // (a second start, a restart) waits for ITS one answer: one run, one answer, never a second run
    const run = job && job.runs && job.runs[job.runs.length - 1];
    if (run && run._answer && !run._answer.done && this._waitsForDisk(run)) return run._answer.p;
    return job && job._startAnswer && (job._startAnswerAt || 0) >= since ? job._startAnswer : Promise.resolve(null);
  }
  /** B-574d family (4) (主开发 r11620, route change (i)): A PRESS's REPLY, its start part MADE AT ITS START's ANSWER by the ONE maker
   *  (_startReply) — a start now waits on nothing, so the part made at the press predates the landing. The routes call it once the
   *  answer came (a start was asked at or after the press); the reply's other fields (the job, its name) stay */
  startReplied(r, job) {
    if (!r || !job) return r;
    for (const k of r[START_PART] || []) delete r[k];   // r12779 s5: the press's start part, by the keys ITS maker recorded
    return Object.assign(r, this._startReply(job));
  }
  /** a run whose start FAILED is looked at for LATE_LOOK_MS: a wrapper of it that shows up (its own stamp in its own run folder, proven
   *  by its birth) is STOPPED by that stamp, said once — the kill law: only what the job started and holds */
  _lateLook(job, run) {
    if (!run || !run.startedAt) return;
    (this._lateStarts || (this._lateStarts = new Map())).set(this._ctlDir(job, run.startedAt), { job, run, until: now() + (this.d.lateLookMs || LATE_LOOK_MS) });
  }
  /** a start's spec removed — OFF the loop (no store's write): a wrapper that starts after this finds none and never runs the job; one that
   *  read it first is stopped by its own stamp (the late look). ONE removal site: a failed answer's, and a boot's over a start never answered */
  _dropSpec(specPath) { this._removeSpec(specPath); }
  /** 主开发 r9665 (B-574d unit 2, lines 4 and 7): A SPEC's REMOVAL — on the store writer's thread (feature two, removeAfter with no
   *  «after»: never on the loop); an ABSENT spec is no failure (the wrapper reads it once and removes it). A writer with no such door (a
   *  suite's stand-in) removes it off the loop */
  _removeSpec(specPath) {
    let W = null; try { W = this._writer(); } catch { }
    if (W && typeof W.removeAfter === 'function') { W.removeAfter(specPath).then((r) => { if (r && !r.removed && r.why !== 'absent') this.d.log(`[jobs] ${path.basename(specPath)} was not removed (${r.why}) — it holds a call token: it goes with its run's folder`); }, () => { }); return; }
    fs.promises.unlink(specPath).catch(() => { });
  }
  /** 主开发 r9665 (B-574d unit 2, line 4): A START's SPEC — ONE store of the writer: an EXCLUSIVE create 0600 in its run folder made
   *  EXACTLY 0700 by the writer's thread (feature one, dirMode), on the answer lane. Its bytes (the job's call token among them) are
   *  held only until they land, then dropped (the store forgotten off the writer's settle); a write the writer REFUSES for good — the
   *  name already there (EEXIST), a folder not its own (EFOLDER) or not settable to 0700 (EFOLDERMODE) — refuses a start that waits for
   *  it, by name: it never runs later */
  _specStore(job, run, specPath, bytes) {
    const W = this._writer(), st = { bytes };
    const produce = () => st.bytes;
    const onWritten = (ok, err) => {
      if (ok) { st.bytes = null; run._specLanded = true; setImmediate(() => { try { if (!W.pending || !W.pending(specPath)) W.forget(specPath); } catch { } }); return; }
      const code = err && err.code;
      if (SPEC_REFUSED.has(code) && run.diskWait && !run.cancelled && !run.endedAt) this._specRefusedLater(job, run, specPath, err);
    };
    W.dirty(specPath, { name: 'jobs-spec.write', produce, onWritten, mode: 0o600, dirMode: 0o700, exclusive: true, answers: true, urgent: true });
  }
  /** the one wait's spec not on disk: a refusal FOR GOOD → its words (refused by name); a write held or not reached yet → null (it waits) */
  _specRefusal(specPath, on) {
    let w = null; try { w = this._writer().whyNotDurable(specPath); } catch { }
    if (w && SPEC_REFUSED.has(w.code)) return `${w.code}: ${w.code === 'EEXIST' ? 'a file of its name was already there — not ours to write over' : w.code === 'EFOLDERMODE' ? (w.detail || 'its folder could not be set to mode 0700') : 'its folder is not the one its job holds'}`;
    return /EEXIST|EFOLDER/.test((on && on.why) || '') ? on.why : null;
  }
  /** a start that waited for the disk, its spec refused for good by the writer after the bound — the run ends a FAILED START, said; it
   *  never runs later (r9665's law) */
  _specRefusedLater(job, run, specPath, err) {
    if (run._answer && !run._answer.done) { this._takenBack(job, run, `its spec could not be written (${this._specRefusal(specPath, { why: (err && err.code) || '' }) || (err && (err.code || err.name)) || 'refused'})`); return; }   // r11620: within its bound — refused by name, its record as it was (U4/U5); r14809: these words reach the owner conversation and a press an agent can make — the code, else the name
    const live = this._specLive(job, run, true);   // 主开发 r10007 (R3): read BEFORE the cancel (a cancelled run is never live: the failed start went unsaid, its run never ended)
    run.cancelled = true; delete run.diskWait; run.notSpawned = true;   // r10129 (R6): it never ran — no clock
    try { this._writer().forget(specPath); } catch { }
    // 主开发 r14809 (point 7): these words become run.startFailed — the journal (_failedStart), the owner conversation, a press's answer and the
    // late-start line (its wrapper stopped by its stamp) read them: the code, else the name, never the error's message
    const why = err && err.code === 'EEXIST' ? 'a file of its name was already there — not ours to write over' : (err && (err.code || err.name)) || 'refused';
    if (live) this._failedStart(job, run, run.trigger || 'its start', `its spec could not be written (${why}) — it waited for the disk and is NOT started`);
  }
  /** a start that waited past the bound and is no longer wanted (a stop, the hub's stop, its job removed): its spec forgotten — never
   *  written, or removed on the writer's thread when it landed */
  _forgetSpec(run, specPath) {
    run.cancelled = true;
    if (run._specLanded) { this._removeSpec(specPath); return; }
    try { this._writer().forget(specPath); } catch { }
  }
  /** is this run still its job's start to make (not cancelled, not ended, its job's last run, the job still starting)? */
  _specLive(job, run, anyState = false) { return !run.cancelled && !run.endedAt && this.jobs.get(job.id) === job && (job.runs || [])[job.runs.length - 1] === run && (anyState || job.state === 'starting'); }
  /** the spec LANDED for a start that waited: its child spawned once — a spawn that throws at the landing is a failed start, said */
  _spawnLanded(job, run, go, trigger) {
    try { go(); this._save({ storeOnly: true }); }   // 主开发 r12779 A2: its spawn's stamp (spawnedAt, the mark gone) is the NEXT write, not the paced save — a hard kill finds the mark on disk for one write, not two seconds
    catch (e) {
      const why = `its start at the disk's landing failed (${(e && e.message) || e})`;
      if (!run.endedAt && this._specLive(job, run, true)) this._failedStart(job, run, trigger, why);
      this._answerEnd(run, { error: `not started (${trigger}): ${why}` });   // r11620: a press still waiting hears the failed start
    }
  }
  /** r4683 (c): the late look's read of a failed start's pid record — OFF the loop (it runs on the hub's tick for up to LATE_LOOK_MS a
   *  failed start; data/ may sit on a network mount) */
  async _lateStamp(l) { try { return JSON.parse(await fs.promises.readFile(path.join(this._ctlDir(l.job, l.run.startedAt), 'pid.json'), 'utf-8')); } catch { return null; } }
  /** the bounded look's fact: the run's pid record is ABSENT (ENOENT) — a read that fails any other way is no «never wrote» */
  _noPidFile(job, run) { const a = this._recKept(job, run, 'pid.json'); return a.state === 'missing' && a.askedAt >= spawnOf(run) + (this.d.startLookMs || START_LOOK_MS); }   // row B-1ec1 slice A (A4): only an ANSWERED absent asked after the bound — never «not read»
  async _lateSweep(L) {   // L: the sweep pass's ONE listing (r12779 B1)
    if (!this._lateStarts || !this._lateStarts.size) return;
    for (const [ctl, l] of [...this._lateStarts]) {
      const st = await this._lateStamp(l);
      if (!this._lateStarts.has(ctl)) continue;   // dropped while its read was out
      const lv = st ? this._liveOf(st, L, l.run) : false;
      if (lv === null) continue;   // r12779 B1: UNKNOWN — neither ended nor signalled; r12907 K1: the LOOK STAYS (one held entry a failed start) — the run it watches was ended or removed, so nothing else would ever stop that wrapper
      if (lv) {
        const hm = this._hubIsMain(l.job, l.run, { act: true });
        if (hm === 'unread') { this._hubMainRefusal(l.job, l.run, 'its late stop', true); continue; }   // 主开发 r13946 M1: the look STAYS while «not read» (its law: it stays while the answer is unknown)
        if (hm) { this._lateStarts.delete(ctl); continue; }   // B-2c5c's main door, as _killGroup's: never a signal to a run whose main is this hub (主开发 r13809: nor one it could not read)
        const hubInGroup = this._hubInGroup(st);
        const r = PI.signalIdentity(st, 'SIGTERM', { group: !hubInGroup, what: `job ${l.job.id}'s late wrapper`, ...this._actRead(st) });   // r12779 B3: the act's one read
        const what = `its wrapper started after its start was failed (${l.run.startFailed || 'its start was not confirmed'}) — stopped by its own stamp${r && r.ok ? '' : ` (the signal was refused: ${(r && r.why) || '?'})`}`;
        this.d.log(`[jobs] ${l.job.id}: ${what}`);
        try { this._touch(l.job, { what, alarm: true }); } catch { }
        this._lateStarts.delete(ctl);
      } else if (now() > l.until) this._lateStarts.delete(ctl);
    }
  }
  /** service⇄ports sync (2.343.0): a published service gets a forward + (when
   *  the frp plugin is configured) a public URL; teardown on stop/park. All
   *  best-effort — publish failure never breaks the service itself. */
  // THE JOURNAL NAMES A JOB BY ITS ID (lane-redact verify r8, reproduced in chrome): every console line rides the server's
  // in-memory ring (src/server/incident-wiring.js) into each incident captured later — an automatic freeze capture too —
  // so `publish unavailable for <name>` put a job's name in data/incidents/<id>/bundle.json after the job was cleared
  // lane job-publish-stable (the 2026-10-04 incident): the protocol probe never races the service start — the publish
  // waits (bounded, backoff) until the port answers; a port still silent publishes with the forward's LAST protocol and is
  // re-checked; a URL that changes or breaks is SAID to the owner conversation (one notice, the job notification path)
  async _ensurePublish(job) {
    const gen = job._pubGen = (job._pubGen || 0) + 1; // a later publish or a teardown supersedes this one
    try {
      const pf = this.d.getPorts && this.d.getPorts();
      if (!pf) return;
      // r3228 (round whu7689zw): THE ROW SAYS IT IS THIS JOB's (owner); a row the release's engine wrote is claimed by its own label
      // …and a row that says it is ANOTHER job's that no longer asks for it (removed, stopped) is this service's now — never a person's row
      const atPort = (() => { try { return ((pf.list && pf.list()) || []).find((r) => r.hostId === '__local__' && !r.targetHost && Number(r.remotePort) === Number(job.ports[0])); } catch { return null; } })();
      const prevOwner = atPort && atPort.ownerJob && atPort.ownerJob !== job.id ? this.jobs.get(atPort.ownerJob) : null;
      const reown = atPort && atPort.ownerJob && atPort.ownerJob !== job.id && !(prevOwner && prevOwner.kind === 'service' && prevOwner.publish && ['up', 'starting'].includes(prevOwner.state)) ? atPort.ownerJob : null;
      const rec = await pf.forward('__local__', job.ports[0], { owner: job.id, claim: this._claimLabels(job), reown, label: 'service: ' + this.labelOf(job) });   // r4: the Ports label is a person's — the NAME belted
      job._pfId = rec && rec.id; delete job.publishHeld; delete job.publishNotOwned; delete job.publishRefusal;
      job._publish = { state: 'publishing' }; this._touch(job);
      const waitMs = this.d.publishWaitMs ?? 60_000;
      const up = await this._portAnswers(job, job.ports[0], waitMs, gen);
      if (gen !== job._pubGen) return;
      if (!up) this.d.log(`[jobs] ${job.id} port ${job.ports[0]} silent after ${Math.round(waitMs / 1000)} s — publishing with the forward's last protocol, re-checking`);
      try {
        const r = await pf.publish(job._pfId);
        if (gen !== job._pubGen) return;
        job._publish = null;
        this._publishOutcome(job, { ok: true, url: r && r.publicUrl || null });
        if (!up || (r && (r.pending || r.proto === 'tcp'))) this._publishRecheck(job, gen, 30);
      } catch (e) {
        if (gen !== job._pubGen) return;
        job._publish = null;
        const o = this._publishOutcome(job, { ok: false, error: e });
        this.d.log(`[jobs] publish unavailable for ${job.id} — ${(e && e.message) || e} (${o.cause}, attempt ${o.attempts}${o.notice ? ', said to the owner' : ', not said again'})`);
      }
      this._touch(job);
    } catch (e) {
      // r3174: refused because port-forwards.json is held — SAID on the job (its card, the agent's status); the lift publishes it again
      if (e && e.code === 'ports_unread') { job._publish = { state: 'held' }; job.publishHeld = 'not published yet: the list of forwards could not be read; published by itself when it reads'; this._touch(job); return; }
      // r3228: the port's row is a person's (or another service's) — never taken: SAID on the job, the row untouched
      if (e && (e.code === 'forward_not_owned' || e.code === 'forward_owned')) { job._publish = { state: 'refused' }; job.publishNotOwned = e.message; job.publishRefusal = e.code === 'forward_owned' ? 'another-service' : 'by-hand'; this._touch(job); return; }
      this.d.log('[jobs] forward failed for', job.id, '—', e.message);
    }
  }
  /** r3228: the label the release's engine wrote on a row of this job («service: <its label>», the name through the ONE accessor —
   *  every publish since .361 relabelled its row so) — the one mark by which a row with no owner yet is claimed as this job's */
  _claimLabels(job) { return [...new Set(['service: ' + this.labelOf(job), ...(job && job.name ? ['service: ' + job.name] : [])])]; }   // r3287: the release's raw spelling too (an identity, never shown)
  /** r3228 (round whu7689zw) → r3287 (round wbbbpdgvd): THE FORWARDS' ONE RECONCILE — FOUR CALLERS ASK, ONE GATE DECIDES, whichever
   *  list settles last runs the ONE pass (serialised: an ask while a pass runs waits for it):
   *   callers — the Ports replay's end and the Ports lift (src/port-forward.js), this engine's init end and its records' lift;
   *   THE GATE — the Ports list reads and HAS REPLAYED once (pf.replayedOnce: each relay call of the replay bounded); this engine is
   *     READY, NOT read-only, and its records NOT held (store or archive). Anything else: nothing, the later caller runs it.
   *   1) every row that says it is a job's, judged again at ITS TURN (the row and its job read again; a job whose publish is in flight
   *      is skipped; a row whose replay the relay did not answer is left as it is): its service up or starting and asking ⇒ kept
   *      published, the job learns its id (a published row is never published again), its label its job's; a job the engine KNOWS
   *      that no longer asks (live or archived: stopped, parked, failed, not asking) ⇒ its address down (its name KEPT for its next
   *      start) and the row removed. A row whose job the engine cannot name — gone, or only a skeleton of a torn list — is KEPT
   *      (UNKNOWN KEEPS: removed is never inferred; the engine's own removal tears its row down when the list reads, and is refused
   *      while it is held — rm). Its end is the person's own door in the Ports panel (unforward: no owner refuses it).
   *   2) every service that asks, is up or starting, with no row ⇒ published, once.
   *  A row with no owner yet that the release's engine wrote is claimed first by its own label (both spellings: _claimLabels), or —
   *  its job cleared meanwhile — by the cleared job holding that port. A person's row is never touched. → what it did, or null */
  forwardsReconcile(why = 'the forwards') {
    const run = () => this._forwardsPass(why).catch((e) => { this.d.log(`[jobs] ${why}: the forwards reconcile failed — ${(e && e.message) || e}`); return null; });
    const p = this._fwdChain = (this._fwdChain || Promise.resolve()).then(run, run);
    return p;
  }
  async _forwardsPass(why) {
    if (!this.ready || this.readOnly) return null;   // r3287 (d): this engine not ready / read-only
    const pf = this.d.getPorts && this.d.getPorts();
    if (!pf || (typeof pf.heldWords === 'function' && pf.heldWords())) return null;   // held: nothing is known — the lift runs it
    for (const job of this.jobs.values()) { if (job.kind !== 'service') continue; delete job.publishHeld; if (job._publish && job._publish.state === 'held') job._publish = null; }   // r3327: the Ports list reads now: its held words go, whatever else waits
    if (this._recordsHeld()) { if (this.archiveUnknown()) this._fwdWaitsArchive = true; return null; }   // r3287 (a): its records held — their lift asks (row B-1ec1 slice C: the archive's first read, at its answer)
    if (typeof pf.replayedOnce !== 'function' || !pf.replayedOnce()) return null;     // r3287: the Ports list has not replayed yet — its replay's end asks; r3428 law 2: a store that cannot SAY it has replayed (a suite's stand-in) never gets a pass
    const boundMs = Number(pf.relayBoundMs) > 0 ? Number(pf.relayBoundMs) : 20000;
    const out = { why, claimed: [], kept: [], down: [], published: [], unknown: [], unanswered: [], inFlight: [] }, served = new Set();
    const wants = (job) => !!job && job.kind === 'service' && !!job.publish && ['up', 'starting'].includes(job.state) && (job.ports || []).length > 0;
    const services = [...this.jobs.values()].filter((j) => j.kind === 'service');
    for (const job of services) { delete job.publishHeld; if (job._publish && job._publish.state === 'held') job._publish = null; }   // the list reads now: nothing is held
    const listed = () => { try { return (pf.list && pf.list()) || []; } catch { return []; } };
    const rows = listed();
    // 0) a row the release's engine wrote (no owner yet, its own «service: …» label, this machine's port): claimed once
    for (const rec of rows) {
      if (rec.ownerJob || rec.forwardGone || rec.orphan || rec.hostId !== '__local__' || rec.targetHost || !/^service: /.test(String(rec.label || ''))) continue;   // r5334: never a removed row
      const onPort = services.filter((j) => Number((j.ports || [])[0]) === Number(rec.remotePort));
      const job = onPort.find((j) => this._claimLabels(j).includes(rec.label)) || (onPort.length === 1 && onPort[0].clearedAt ? onPort[0] : null);
      if (!job) continue;
      try { await pf.forward('__local__', rec.remotePort, { owner: job.id, claim: [rec.label], label: 'service: ' + this.labelOf(job) }); rec.ownerJob = job.id; out.claimed.push(rec.id); } catch (e) { this.d.log(`[jobs] ${why}: ${rec.id} not claimed — ${(e && e.message) || e}`); }
    }
    // 1) every row that says it is a job's — each judged again at its turn
    for (const rec0 of rows) {
      if (!rec0.ownerJob) continue;
      const rec = listed().find((r) => r.id === rec0.id);
      if (!rec || rec.ownerJob !== rec0.ownerJob) continue;   // gone or taken meanwhile (a start in the same window)
      if (rec.unpublishOwed) { (out.owed = out.owed || []).push(rec.id); continue; }   // B-73c4: its address's removal is owed — the Ports store retries it on its own pace, never this pass
      const live = this.jobs.get(rec.ownerJob);
      const job = live && !LS.isSkeleton(live) ? live : null;
      const archived = job ? null : (() => { try { return this.archivedById(rec.ownerJob); } catch { return null; } })();
      if (!job && !archived) { out.unknown.push(rec.id); continue; }   // UNKNOWN KEEPS — its address and its name
      // its replay's relay call did not answer: a row its job still asks for is left as it is (not published again over it); r3327: a row
      // of a job the engine KNOWS no longer asks is taken down all the same (its unpublish is bounded) — never left for the heal sweep
      if (rec.relayUnanswered && job && wants(job)) { out.unanswered.push(rec.id); served.add(rec.ownerJob); continue; }
      if (job && job._publish && job._publish.state === 'publishing') { out.inFlight.push(rec.id); continue; }   // a start in flight owns it now
      if (job && wants(job) && Number(job.ports[0]) === Number(rec.remotePort)) {
        job._pfId = rec.id; delete job.publishNotOwned; delete job.publishRefusal; served.add(job.id);
        if (rec.label !== 'service: ' + this.labelOf(job)) { try { await pf.forward('__local__', rec.remotePort, { owner: job.id, label: 'service: ' + this.labelOf(job) }); } catch { } }   // its row reads its job's name now (a clear meanwhile)
        if (rec.publicUrl) { if (job.publishedUrl !== rec.publicUrl) { job._publish = null; this._publishOutcome(job, { ok: true, url: rec.publicUrl }); this._touch(job); } out.kept.push(rec.id); }
        else { this._ensurePublish(job); out.published.push(job.id); }
        continue;
      }
      // a job it KNOWS that no longer asks (live or archived): the address down — its name KEPT for its next start — the row removed
      if (job) { job._pfId = null; job.publishedUrl = null; this._touch(job); }
      const p0 = Promise.resolve(pf.unpublish(rec.id, { keepName: true })).then(() => false, (e) => { this.d.log(`[jobs] ${why}: unpublish ${rec.id} — ${(e && e.message) || e}`); return false; });
      const late = await Promise.race([p0, new Promise((res) => { const t = setTimeout(() => res(true), boundMs); p0.then(() => clearTimeout(t)); })]);   // a bound that must fire: never unref'd (cleared when the relay answers)
      // r3660: a late take-down asks the pass again once it settles (that turn finds the known, stopped owner and takes the row down);
      // meanwhile the heal sweep never publishes it again (src/port-forward.js asks ownerAsks below)
      if (late) { out.unanswered.push(rec.id); this.d.log(`[jobs] ${why}: the relay did not answer the unpublish of ${rec.id} within ${Math.round(boundMs / 1000)} s — its row left as it is; the pass is asked again once it answers`); p0.then(() => this.forwardsReconcile('a late unpublish answered')); continue; }
      const now2 = this.jobs.get(rec.ownerJob);   // judged again after the await: a start meanwhile owns the row — never unforwarded under it
      if (now2 && (wants(now2) || (now2._publish && now2._publish.state === 'publishing'))) { out.inFlight.push(rec.id); continue; }
      try { await pf.unforward(rec.id, { keepName: true }); } catch (e) { this.d.log(`[jobs] ${why}: unforward ${rec.id} — ${(e && e.message) || e}`); }
      out.down.push(rec.id);
    }
    // 2) every service that asks, is up or starting, and has no row
    for (const job of services) {
      if (!wants(job) || served.has(job.id) || (job._publish && job._publish.state === 'publishing')) continue;
      this._ensurePublish(job); out.published.push(job.id);
    }
    if (out.claimed.length || out.down.length || out.published.length || out.unknown.length || out.unanswered.length) this.d.log(`[jobs] ${why}: the forwards reconciled — ${out.claimed.length} claimed, ${out.kept.length} kept, ${out.down.length} taken down, ${out.published.length} published, ${out.unknown.length} kept unknown, ${out.unanswered.length} left unanswered`);
    return out;
  }
  /** THE ONE PLACE A PUBLISH OUTCOME LANDS (lane job-notice-dedupe): the job's own attempt and the relay's success the Ports
   *  manager adopted (relayPublished). The down record (`publishDown`, persisted — the repeat came at every restart) follows
   *  src/job-notice.js's verdict; the owner conversation hears a STATE CHANGE only (a cause once, its recovery once). */
  _publishOutcome(job, next) {
    const kept = next && next.ok && JN.keepsWebUrl(job.lastPublicUrl, next.url); // B-74f5: a web address read as tcp:// is not said as the address it has now
    const v = JN.noticeVerdict({ prev: job.publishDown || null, next: kept ? { ...next, url: job.lastPublicUrl } : next, url: job.lastPublicUrl || null, at: now() });
    if (v.record) job.publishDown = v.record; else delete job.publishDown;
    // B-74f5 r3 (主开发 04:23Z, L1–L3): a «DOWN» is answered by its «back UP» AT ONCE, always; where the address moved the recovery
    // names both (`named`) and the change's later check only confirms it in the journal; a misread (`kept`) never moves the words
    const named = !!(v.notice && v.notice.kind === 'recovered' && !kept && next.ok && next.url && job.lastPublicUrl && next.url !== job.lastPublicUrl);
    if (next.ok) this._adoptJobUrl(job, next.url || null, { named });
    else job.publishedUrl = null;
    if (v.notice) this._notifyOwner(job, { what: v.notice.what });
    return { cause: v.record ? v.record.cause : null, attempts: v.record ? v.record.attempts : 0, notice: v.notice };
  }
  _isJobForward(job, rec) {
    if (!rec) return false;
    if (rec.ownerJob) return rec.ownerJob === job.id;   // r3228: the row says whose it is
    if (job._pfId) return job._pfId === rec.id && this._claimLabels(job).includes(rec.label);   // r5334: an ownerless row by its id is this job's only by the release's own mark — a person's forward on that port (a removed row revived) never
    return false;   // r3228: never found by a port alone (a row with no owner is a person's, or the release's until the reconcile claims it)
  }
  /** THE RELAY'S FACT (lane job-notice-dedupe, fb-666f37fd38 — the URL answered 200 while `poll` still said «NOT published —
   *  the vault is locked»): the Ports manager adopted a public URL for a forward (its heal sweep, a restore, a machine link,
   *  the Ports panel, the job's own publish) — the service on it follows in the same tick, never a stale snapshot. */
  relayPublished(rec, url) {
    if (!url) return 0;
    let n = 0;
    for (const job of this.jobs.values()) {
      if (job.kind !== 'service' || !job.publish || !['up', 'starting'].includes(job.state) || !this._isJobForward(job, rec)) continue;
      if (!job.publishDown && job.publishedUrl === url) continue;
      job._publish = null;
      this._publishOutcome(job, { ok: true, url });
      this._touch(job); n++;
    }
    return n;
  }
  /** The relay can publish again (the vault unlocked): every published service still DOWN re-publishes NOW — not at the next
   *  restart, not after the Ports manager's 5-minute heal backoff. → how many. */
  relayChanged(why) {
    let n = 0; this._relayAt = now(); // B-74f5: the relay's own restart opens a grace for URL-change checks too
    for (const job of this.jobs.values()) {
      if (job.kind !== 'service' || !job.publish || !job.publishDown || job.state !== 'up' || !(job.ports || []).length) continue;
      this._ensurePublish(job); n++;
    }
    if (n) this.d.log(`[jobs] ${why}: ${n} published service(s) still down re-publish now`);
    return n;
  }
  /** true once a loopback TCP connect to the job's port succeeds; false after budgetMs (or when superseded/stopped). */
  async _portAnswers(job, port, budgetMs, gen) {
    const net = require('net');
    const t0 = Date.now();
    for (let delay = 250; ; delay = Math.min(delay * 2, 4000)) {
      const ok = await new Promise((res) => {
        const s = net.connect({ host: '127.0.0.1', port: Number(port) });
        const fin = (v) => { try { s.destroy(); } catch { } res(v); };
        s.once('connect', () => fin(true)); s.once('error', () => fin(false)); s.setTimeout(1500, () => fin(false));
      });
      if (ok) return true;
      if (gen !== job._pubGen || job.state !== 'up' || Date.now() - t0 + delay > budgetMs) return false;
      await new Promise((r) => { const t = setTimeout(r, delay); t.unref?.(); });
    }
  }
  /** After a publish the probe could not settle (silent port) or settled as TCP: re-probe every 10 s (≤ tries) — once the
   *  port answers, a wrong mode is repaired under the SAME name (port-forward reprobe). */
  _publishRecheck(job, gen, tries) {
    const t = setTimeout(async () => {
      if (gen !== job._pubGen || job.state !== 'up' || !job._pfId) return;
      const pf = this.d.getPorts && this.d.getPorts();
      try { if (!this._isJobForward(job, ((pf && pf.list && pf.list()) || []).find((r) => r.id === job._pfId))) return; } catch { return; }   // r5334: never a re-probe of a row that is not this service's
      let r = null;
      try { r = pf && pf.reprobe ? await pf.reprobe(job._pfId) : null; } catch (e) { this.d.log('[jobs] re-probe failed for', job.id, '—', e.message); }
      if (gen !== job._pubGen) return;
      if (r && r.publicUrl && r.publicUrl !== job.publishedUrl) { this._adoptJobUrl(job, r.publicUrl); this._touch(job); }
      if (r && r.pending && tries > 1) this._publishRecheck(job, gen, tries - 1);
    }, this.d.publishRecheckMs ?? 10_000);
    t.unref?.();
  }
  /** The job's live URL + its last one (`lastPublicUrl` survives a stop). B-74f5: a URL different from the last one is SAID only once
   *  proven (`_checkUrlChange`); a web address read as tcp:// (the http probe misfired while the service or the relay came back)
   *  stays the web one until then. The pending pair is PERSISTED (`urlPending`) — a hub restart inside the grace checks the change it
   *  stored again; `named` = a recovery already named both addresses: the check then only confirms (r3: nothing is ever held). */
  _adoptJobUrl(job, url, { named = false } = {}) {
    const before = job.lastPublicUrl || null;
    if (!url) { job.publishedUrl = url; return; }
    const keep = JN.keepsWebUrl(before, url);
    job.publishedUrl = keep ? before : url;
    if (!keep) job.lastPublicUrl = url;
    const pend = job.urlPending || null;
    if (!before || before === url) {
      if (pend && pend.to === url && pend.from !== url) { if (!job._urlCheck && !this._urlGaveUp(job, pend.from, url)) this._checkUrlChange(job, pend.from, url, { named: !!pend.named, rounds: Number(pend.rounds) || 0 }); } // a hub restart inside the grace, a respawn, or a change not said looked at again
      else if (pend || job._urlCheck) { this._endUrlCheck(job); delete job.urlPending; } // the web address came back: its tcp read is forgotten
      return;
    }
    if (job._urlCheck && job._urlCheck.from === before && job._urlCheck.to === url) { if (named && !job._urlCheck.named) { job._urlCheck.named = true; if (job.urlPending) job.urlPending.named = true; } return; } // one check per change
    if (this._urlGaveUp(job, before, url)) return; // looked at URL_ROUNDS times in this run: dropped, the journal said why
    const same = pend && pend.from === before && pend.to === url;
    this._checkUrlChange(job, before, url, { named: named || !!(same && pend.named), rounds: same ? Number(pend.rounds) || 0 : 0 });
  }
  /** B-74f5 follow-up: a pair given up in THIS run (the mark ends with the teardown and with a new run — a later real move to that
   *  address is checked again). */
  _urlGaveUp(job, from, to) { const g = job._urlGaveUp; return !!(g && g.key === `${from} ${to}` && g.run === this._runStartOf(job)); }
  /** B-74f5 follow-up: a check superseded (a later pair, the web address back, a teardown) — its timer goes with it. */
  _endUrlCheck(job) { const c = job._urlCheck; job._urlCheck = null; if (c && c.t) { clearTimeout(c.t); if (this._urlTimers) this._urlTimers.delete(c.t); } }
  /** The start of the job's current run (ms) — a service's own restart opens the same grace a hub restart does (B-74f5 r2). */
  _runStartOf(job) { const r = (job.runs || [])[(job.runs || []).length - 1]; return (r && (spawnOf(r) || Number(r.startedAt))) || 0; }   // 主开发 r10007: the address check's grace from the spawn
  /** B-74f5: the looks at both addresses after the restart's grace — the hub's start, the job's own run start, or the vault unlock's
   *  re-publish (`relayChanged`), + URL_GRACE_MS; JN.urlChangeVerdict says whether the change is proven, JN.urlChangeWords whether
   *  it is said (a proven change the recovery already named is a journal line). A proven look is CONFIRMED by a second look at the
   *  old address URL_RELOOK_MS later. A later change, a teardown, the old address coming back, the job's end or the engine's stop
   *  ends the check, in silence. */
  _checkUrlChange(job, from, to, { named = false, rounds = 0, tries = URL_CHECK_TRIES, confirm = false } = {}) {
    if (job._urlCheck && job._urlCheck.t) this._endUrlCheck(job); // a later pair replaces the check — and its timer
    const tok = job._urlCheck = { from, to, named };
    job.urlPending = { from, to, rounds, ...(named ? { named: true } : {}) };
    const start = Math.max(this._bootAt || 0, this._relayAt || 0, this._runStartOf(job));
    const wait = confirm ? (this.d.urlRelookMs ?? URL_RELOOK_MS)
      : Math.max(0, start + (this.d.urlGraceMs ?? URL_GRACE_MS) - now()) + (tries < URL_CHECK_TRIES ? (this.d.urlCheckEveryMs ?? URL_CHECK_EVERY_MS) : 0);
    const timers = this._urlTimers || (this._urlTimers = new Set());
    const t = setTimeout(async () => {
      timers.delete(t);
      if (job._urlCheck !== tok || this.jobs.get(job.id) !== job) return;
      if (!['up', 'starting'].includes(job.state)) { // follow-up: a keep-up service between a crash and its respawn keeps its pending change (the respawn's publish read looks again); a job no longer wanted up says nothing
        job._urlCheck = null;
        if (job.desiredUp) { this.d.log(`[jobs] ${job.id}: a public URL check waits for the service to run again (its pending change is kept)`); return; }
        delete job.urlPending; this._touch(job); this.d.log(`[jobs] ${job.id}: a public URL check ended with the job`); return;
      }
      let toOk = false, fromOk = true;
      try { [toOk, fromOk] = await Promise.all([this._urlAnswers(to), this._urlAnswers(from)]); } catch { toOk = false; fromOk = true; } // a look that threw proves nothing
      if (job._urlCheck !== tok) return;
      const v = JN.urlChangeVerdict({ from, to, toAnswers: toOk, fromAnswers: fromOk });
      const next = { named: tok.named, rounds, tries };
      if (v.say && !confirm) { this._checkUrlChange(job, from, to, { ...next, confirm: true }); return; } // «the old one failed» is seen twice
      if (v.again && tries > 1) { this._checkUrlChange(job, from, to, { ...next, tries: tries - 1 }); return; }
      job._urlCheck = null;
      if (!v.say) { // follow-up: EVERY check that says nothing counts a round (the misread's later tcp reads started fresh looks for ever)
        if (rounds + 1 < URL_ROUNDS) { job.urlPending = { from, to, rounds: rounds + 1, ...(tok.named ? { named: true } : {}) }; this._touch(job); this.d.log(`[jobs] ${job.id}: a new public URL was not said — ${v.why} (looked at again at the next publish read)`); return; }
        delete job.urlPending; job._urlGaveUp = { key: `${from} ${to}`, run: this._runStartOf(job) }; this._touch(job); this.d.log(`[jobs] ${job.id}: a new public URL was not said — ${v.why} after ${URL_ROUNDS} rounds (dropped)`); return; // an exhausted pair leaves the record
      }
      delete job.urlPending;
      if (v.say && job.lastPublicUrl !== to) { job.lastPublicUrl = to; job.publishedUrl = to; } // a web address read as tcp://, now proven
      this._touch(job);
      const words = JN.urlChangeWords({ from, to, verdict: v, named: tok.named });
      if (!words) { this.d.log(`[jobs] ${job.id}: a new public URL was not said — confirmed: the recovery already named both addresses`); return; }
      this.d.log(`[jobs] ${job.id} public URL changed`);
      this._notifyOwner(job, { what: words });
    }, wait);
    tok.t = t; timers.add(t);
    t.unref?.();
  }
  /** B-74f5: does a public address answer? tcp:// = a TCP connect; http(s):// = one GET / answered below 500 and not the relay's own
   *  «not found» page (a 404 naming frp), its certificate not judged. URL_LOOK_MS each; any other error is a no. `d.urlAnswers`
   *  stands in for it (the suites). */
  async _urlAnswers(url) {
    if (typeof this.d.urlAnswers === 'function') return !!(await this.d.urlAnswers(url));
    let u = null; try { u = new URL(String(url)); } catch { return false; }
    const ms = this.d.urlLookMs ?? URL_LOOK_MS;
    if (u.protocol === 'tcp:') {
      return new Promise((res) => {
        const s = require('net').connect({ host: u.hostname, port: Number(u.port) });
        const fin = (ok) => { try { s.destroy(); } catch { } res(ok); };
        s.once('connect', () => fin(true)); s.once('error', () => fin(false)); s.setTimeout(ms, () => fin(false));
      });
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return new Promise((res) => {
      let done = false, q = null;
      const fin = (ok) => { if (done) return; done = true; clearTimeout(guard); try { q && q.destroy(); } catch { } res(ok); };
      const guard = setTimeout(() => fin(false), ms + 1000); guard.unref?.();
      try {
        q = require(u.protocol === 'https:' ? 'https' : 'http').get(u, { timeout: ms, rejectUnauthorized: false, headers: { 'user-agent': 'vibespace-url-check' } }, (r) => { // r2: a self-signed backend's certificate is an address that ANSWERED
          const st = Number(r.statusCode) || 0;
          if (st !== 404) { fin(st > 0 && st < 500); return; }
          let body = ''; r.on('data', (d) => { body += d.toString('latin1'); if (body.length > 4096) fin(!/\bfrp\b/i.test(body)); });
          r.on('end', () => fin(!/\bfrp\b/i.test(body))); r.on('error', () => fin(false));
        });
        q.on('timeout', () => fin(false)); q.on('error', () => fin(false));
      } catch { fin(false); }
    });
  }
  /** B-73c4: a row of this job whose public address is still up (its relay removal not confirmed: the Ports store keeps it, owed) */
  _stillUpOf(job) {   // the Ports list read at most once a second for every card (a snapshot of many jobs asks once)
    try {
      const now = Date.now();
      if (!this._stillUpMemo || now - this._stillUpMemo.at > 1000) { const pf = this.d.getPorts && this.d.getPorts(); this._stillUpMemo = { at: now, owners: new Set(pf && typeof pf.list === 'function' ? pf.list().map((r) => r.unpublishOwed ? (r.unpublishOwed.ownerSet ? r.unpublishOwed.ownerJob : r.ownerJob) : null).filter(Boolean) : []) }; }   // r5421: a revived row's old address is its OLD owner's (none: a person's)
      return this._stillUpMemo.owners.has(job.id);
    } catch { return false; }
  }
  /** forget = the public name goes too (never on a stop / park: the next start publishes the same name). */
  async _teardownPublish(job, { forget = false } = {}) {
    try {
      const pf = this.d.getPorts && this.d.getPorts();
      job._pubGen = (job._pubGen || 0) + 1; job._publish = null; this._endUrlCheck(job); delete job.urlPending; delete job._urlGaveUp; // B-74f5: a pending URL check (its timer, its give-up mark) ends with the publish
      delete job.publishDown; // the down episode ends with a deliberate stop / park / refusal (never at a restart: that is when it repeated)
      delete job.publishHeld; delete job.publishNotOwned; delete job.publishRefusal;
      if (!pf) return;
      // r3228 (round whu7689zw): ONLY the row that says it is this job's (its id, else its owner) — never one found by a port. While the
      // list is held nothing is known and nothing is owed: the reconcile after the lift takes down every row whose service is not wanted
      let id = job._pfId || null;
      try { const rows = (pf.list && pf.list()) || []; const rec = id ? rows.find((r) => r.id === id) : rows.find((r) => r.ownerJob === job.id); id = rec && (rec.ownerJob ? rec.ownerJob === job.id : this._claimLabels(job).includes(rec.label)) ? rec.id : null; } catch { }   // r5334: an ownerless row is this service's only by the release's own mark
      if (!id) return;
      let refused = false;
      try { await pf.unpublish(id, { keepName: !forget }); } catch (e) { if (e && e.code === 'ports_unread') refused = true; }
      try { await pf.unforward(id, { keepName: !forget }); } catch (e) { if (e && e.code === 'ports_unread') refused = true; }
      if (refused) return;   // held meanwhile: the reconcile after the lift ends it (from the facts: this service is not up)
      job._pfId = null; job.publishedUrl = null;
      this._touch(job);
    } catch { }
  }
  /** ONE agent-written FIELD (a job's NAME, a notify cron's --text, the context) bound for a person or another agent through
   *  THE ONE BELT (src/agent-output-belt.js) — a field on its own, never a sentence it sits in (lane job-notify-user r3);
   *  required lazily; never throws */
  _agentWords(s) {
    try { return require('./agent-output-belt.js').maskForSink(String(s == null ? '' : s), { dataDir: this.d.dataDir }); } catch { return String(s == null ? '' : s); }
  }
  /** A job's NAME through THE NAME RULE (lane job-notify-user r8 → r9, the rule fixed by the acceptance owner): the vault's live
   *  values, every shape wherever it sits, a word row's ONE token only when it is a value — a name keeps its words («password
   *  reset», «auth: fix login flow»). `typed`: the name AS TYPED (resolveName's mask — the run row runs, ONCE, before the slug);
   *  without it a STORED name, a slug (labelOf, a scheduled run's `<name> run`) — the run row never runs on a slug (r8 erased
   *  «GitHub CI on macOS 15 …» whole there, and labelOf every older record of that shape) */
  _nameWords(s, { typed = false } = {}) {
    // r253 (round wlc6blvqo): a name the rule could not judge is RECORDED (one journal line, by name); a belt that cannot even be
    // loaded answers the MARK, never the raw name (the law: when in doubt the rule hides)
    // r366: the failed rule is said ONCE A NAME (a bounded set of names in memory — the line never carries the name), the belt that
    // cannot load ONCE A PROCESS — never at every read
    const raw = String(s == null ? '' : s);
    const failed = () => { if (NAME_RULE_SAID.has(raw)) return; if (NAME_RULE_SAID.size >= 256) NAME_RULE_SAID.clear(); NAME_RULE_SAID.add(raw); try { this.d.log(`[jobs] the name rule could not judge a job's name — it was judged by the output belt and the run row instead`); } catch { } };
    try { return require('./agent-output-belt.js').maskForSink(raw, { dataDir: this.d.dataDir, byValue: true, typed, onFailed: failed }); } catch (e) {
      if (!NAME_BELT_SAID.done) { NAME_BELT_SAID.done = true; try { this.d.log(`[jobs] the name belt could not be loaded (${(e && e.message) || e}) — every job name is shown as «redacted» until VibeSpace restarts`); } catch { } }
      return '«redacted»';
    }
  }
  /** THE ONE ACCESSOR of a job's PERSON-FACING NAME (lane job-notify-user r5, accept-r4 confirmed 0 + refuted 0): the name
   *  belted on its own — every message-road copy (r3: the header, the chat card's label, the stash, the retry meta), and
   *  (r4) wherever a PERSON or ANOTHER conversation reads it: the snapshot a non-author reads (the Jobs panel's card title,
   *  the ask window's title and so the taskbar, another lineage's view), the events ring (the update lines), the injected digest's rows (digestFor, r6), the Ports
   *  label — and (r5) EVERY holder of a record outside this engine asks HERE (M.labelVia(jm): the Ports scan row, the
   *  Artifacts service row and its chat card, the browser's job label and its strip row, the vault's asker, feedback's
   *  session, the memory-pressure roots, the live view's tab); r4 belted the forward label and left its scan row one line
   *  away raw. The RECORD keeps the name resolveName BELTED (r7: the belt on the whole name as asked, then the slug and the
   *  cut — r6 cut first and a token the cut split was no shape; data/jobs.json, the archive, the author's echo); a record an
   *  older engine wrote keeps what it stored, whole to its author. r8: the name judged BY ITS VALUE (_nameWords) here and at the
   *  record — r7's output belt erased «reset» from «password reset»; a record r7 wrote keeps what it stored (nothing restores a word).
   *  r9: a STORED name (a slug) — THE NAME RULE without its run row (r8 ran it here and every older record of short words read `«redacted»`).
   *  test-architecture §93 THE NAME CENSUS names any reader of a record's name that skips this accessor.
   *  Memoised 30 s per name (the belt reads the vault; a list snapshot asks for every name). */
  labelOf(job) {
    const raw = String((job && (job.name || job.id)) || '');
    const memo = this._labelMemo || (this._labelMemo = new Map());   // (a manager built without the constructor — a suite's mutant — still names)
    const hit = memo.get(raw), t = now();
    if (hit && t - hit.at < 30e3) return hit.out;
    const out = this._nameWords(raw);
    if (memo.size >= 500) memo.clear();
    memo.set(raw, { out, at: t });
    return out;
  }
  /** THE ONE FOR-YOU COPY (lane job-notify-user r3): every copy this engine files for the user — a task's end, an ask, a
   *  park, a missed time, a notify fire — goes through here. The sentence is the product's template and the job's NAME
   *  and the agent's --text are its FIELDS (M.forYouCopy: the store belts each on its own, never the sentence); `fact` is
   *  which copy it is (the store resolves and re-files by it, never by the words). The store's verdict is journaled for
   *  EVERY copy — r2 journaled the notify fire only, and a refused end copy / ask / park / missed copy was dropped with no
   *  line and no poll line: `user-inbox ✗ — why`, never a ✓ for a copy that did not land; a dep that answers nothing is
   *  taken at its word. `copy` names which one (poll / show say it). */
  _forYou(job, c) {
    // r4: EVERY engine filing comes through here — a job's copies and the engine's own notices (`job` null: no journal, the
    // log says a refusal); a copy forYouCopy does not know is refused BY NAME (claim r3-2 minor 7: a TypeError into _finalizeRun)
    // r5: the ONE line that reaches the dep. r6: a copy is the engine's words + its fact, nothing else — a SHAPED copy (a
    // hand-built one handed through M.forYouCopy) is refused by name and said in the log with its caller, like a stray
    // r7 (accept-r6 unverified 2): a copy forYouCopy MINTED for THIS job (M.mintedFor) — a hand-built {words, fact}, however it
    // was handed in (`.call`, an alias), or a copy minted for another job is refused by name and said in the log with its caller.
    // r8 (accept-r7 confirmed 1): THIS job is its ID — the same record read twice is the same job; another id is refused.
    // r9 (accept-r8 unverified 2 + 6): the ID is a non-empty string (M.jobIdOf) — a job with no id gets no copy, refused by name
    // (r8 compared `undefined === undefined` and filed a hand-built copy handed with an id-less job)
    if (!c || !c.words || !c.fact) {
      if (c && c.refused && (c.copy === 'stray' || c.copy === 'shaped')) this.d.log(`[jobs] a For-you filing outside the one door (src/jobs.js _forYou) — caller ${callerOf(JobManager.prototype._forYou)}${job ? ' — job ' + job.id : ''}: ${c.refused}`);
      return this._forYouVerdict(job, { ok: false, why: (c && c.refused) || 'no such For-you copy' }, (c && c.copy) || 'unknown');
    }
    const minted = M.mintedFor(c), jobId = job ? M.jobIdOf(job) : null;
    if ((job && !jobId) || minted === undefined || minted !== jobId) {
      const why = job && !jobId ? 'a job with no id gets no For-you copy — refused' : minted === undefined ? 'a For-you copy is one forYouCopy minted — a hand-built copy is refused' : 'a For-you copy minted for another job is refused';
      this.d.log(`[jobs] a For-you filing outside the one door (src/jobs.js _forYou) — caller ${callerOf(JobManager.prototype._forYou)}${job ? ' — job ' + job.id : ''}: ${why}`);
      return this._forYouVerdict(job, { ok: false, why }, 'hand-built');
    }
    const words = { ...c.words, ...(c.words.params ? { params: { ...c.words.params } } : {}) };   // the store's own (the minted copy stays frozen)
    const forYouDep = FOR_YOU_DEPS.get(this) || null;
    let v;
    try { v = forYouDep ? forYouDep({ words, fact: c.fact, urgency: c.urgency, ...(job ? { jobId: job.id, jobName: job.name, ownerCid: job.owner?.conversation?.id || null } : {}), ...(c.renewOnly ? { renewOnly: true } : {}) }) : { ok: false, why: 'no For-you store is wired' }; } catch (e) { v = { ok: false, why: e.message }; }
    return this._forYouVerdict(job, v, c.fact.split(':')[0]);
  }
  /** THE STRAY DOOR (r4): `this.d.notifyUser(...)` called from anywhere but _forYou — said in the server log WITH ITS CALLER
   *  and journaled on the job it names (copy `stray`). r5: it files THROUGH _forYou. r6 (accept-r5 confirmed 1): it files the
   *  stray copy — the engine's OWN words + the fact `stray` — never the stray's shape (r5 carried any shape through the one
   *  door, so `M.forYouCopy(job, 'stray', { shape })` laundered a hand-built copy as a real one). */
  _forYouStray(a, caller = 'a caller the engine cannot name') {
    const job = a && a.jobId ? this.jobs.get(a.jobId) || null : null;
    this.d.log(`[jobs] a For-you filing outside the one door (src/jobs.js _forYou) — caller ${caller}${job ? ' — job ' + job.id : ''}: filed as the stray copy, its own words are not filed`);
    return this._forYou(job, M.forYouCopy(job, 'stray'));
  }
  /** a For-you copy's VERDICT: journaled on its job (`user-inbox ✓|✗ — why`, `copy` names which; a dep that answers nothing
   *  is taken at its word), and kept on the record as the LAST verdict per copy (`forYouLast` — r4, claim r3-1 (c): the
   *  12-line journal and the snapshot's 8 dropped a refusal after later lines while the ask stayed unfiled); a scheduled
   *  run's verdict is its CRON's too (r4, unverified 2: poll / show of the id the agent holds said nothing). */
  _forYouVerdict(job, v, copy) {
    if (v && typeof v === 'object' && v.kept === true) return v;   // B-2566: a renewal of an item a PERSON closed — kept closed by design (no line a failure)
    // B-2566 follow-up (3): a filing that WAITS for For you's read is no refusal — its line says it waits; the landing at the read is
    // journalled by the wiring's waiter (forYouAtRead)
    if (v && typeof v === 'object' && v.held === true && job) {
      this._notifyLogPush(job, { lane: 'user-inbox', ok: null, held: true, reason: String(v.why || 'For you could not be read just now — filed when it reads').slice(0, 200), copy });
      job.forYouLast = { ...(job.forYouLast || {}), [copy]: { ok: null, held: true, ts: now() } };
      return v;
    }
    const refused = !!(v && typeof v === 'object' && v.ok === false);
    const why = refused ? String(v.why || 'the For you store refused it').slice(0, 200) : null;
    if (!job) { if (refused) this.d.log(`[jobs] the For-you ${copy} notice was NOT filed — ${why}`); return v; }
    if (refused) this._notifyLogPush(job, { lane: 'user-inbox', ok: false, reason: why, copy });
    else this._notifyLogPush(job, { lane: 'user-inbox', ok: true, copy });
    const last = { ok: !refused, ...(refused ? { reason: why } : {}), ts: now() };
    job.forYouLast = { ...(job.forYouLast || {}), [copy]: last };
    const cron = job.cronParent ? this.jobs.get(job.cronParent) : null;
    if (cron) cron.forYouLast = { ...(cron.forYouLast || {}), [copy]: { ...last, run: job.id } };
    return v;
  }
  _jobToken(job) {
    if (!job._tokenRaw) { job._tokenRaw = 'jbt_' + crypto.randomBytes(16).toString('hex'); job.tokenHash = crypto.createHash('sha256').update(job._tokenRaw).digest('hex'); }
    return job._tokenRaw;
  }
  /** B-f276 family unit 2, the reader table (r3230): a job's token cannot be checked while jobs.json is HELD (its hashes live in the unread
   *  records) — every door that looks a jbt_ token up asks this when the lookup finds nothing: the hold's words by name (503), never
   *  «unknown job token» to a job that may be running. → { status, code, error } | null */
  tokenHeldAnswer(raw) {
    if ((this._lockHold || this._lockLanding) && raw && String(raw).startsWith('jbt_')) return { status: 503, code: 'jobs_lock_unread', error: `${this.lockHeldWords()} — a job's token cannot be checked meanwhile` };   // B-f276 (s1126, r4994): the lock held — never «unknown job token»
    if (!(this._unread && this._unread.store) || !raw || !String(raw).startsWith('jbt_')) return null;
    return { status: 503, code: 'records-unread', error: this.unreadWords('a job\'s token cannot be checked while the job records cannot be read') };
  }
  jobByToken(raw) {
    if (!raw || !raw.startsWith('jbt_')) return null;
    const h = crypto.createHash('sha256').update(raw).digest('hex');
    for (const j of this.jobs.values()) if (j.tokenHash === h) return j;
    return null;
  }

  // ── boot: adopt-first, then replay ──────────────────────────────────────
  _adoptAndReplay() {
    let looked = false;
    this._looksTogether(() => {   // B-dc30
      for (const job of this.jobs.values()) {
        try { if (this._killAtStart(job)) looked = true; } catch (e) { this.d.log(`[jobs] ${job.id}: what its last kill left could not be looked at (${(e && e.code) || 'error'})`); }   // B-dc30
        try { this._bootAdoptOne(job); } catch (e) { this.d.log(`[jobs] adopt failed for ${job.id}:`, e.message); }
      }
    });
    if (looked) this._save({ storeOnly: true });   // B-dc30: the words and the record's removal, in one write
    // one-shot collapse of pre-2.343.3 per-fire child records — row B-1ec1 slice A (主开发 r14283): at the FIRST PASS, on the answers
    // its read awaited (_collapseOld); nothing is read on the boot for it
    this._collapseOwed = true;
    for (const job of this.jobs.values()) {
      try { this._bootReplayOne(job); } catch (e) { this.d.log(`[jobs] replay failed for ${job.id}:`, e.message); }
    }
    // 主开发 r12779 B2: ONE listing for every record set aside above, asked now, off the loop; judged at its answer (_liftSetAside)
    if (this._setAside && this._setAside.size && this._listingRoad()) this._passListing().then((L) => this._liftSetAside(L));   // 主开发 r15508: on a process file system no listing is asked — the next pass's door reads the stat
  }
  /** the old per-fire children of the schedules (pre-2.343.3 records): every TERMINAL child but the newest of its cron, each with the
   *  survivor a poll of its id is named */
  _oldCronChildren() {
    const byParent = new Map(), out = [];
    for (const j of this.jobs.values()) if (j.cronParent) (byParent.get(j.cronParent) || byParent.set(j.cronParent, []).get(j.cronParent)).push(j);
    for (const [, kids] of byParent) {
      if (kids.length < 2) continue;
      kids.sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
      for (const old of kids.slice(1)) if (['done', 'interrupted', 'failed', 'missed'].includes(old.state)) out.push([old, kids[0].id]);
    }
    return out;
  }
  /** row B-1ec1 slice A (主开发 r14283 / r14284 D): THE COLLAPSE's RECORDS, at the passes it is owed — each old child's last run's process
   *  record asked afresh unless KEPT or already judged, one chunk a pass; null when there is none to ask */
  _collapseReady() {
    const judged = this._collapseJudged || (this._collapseJudged = new WeakSet());
    const rows = this._oldCronChildren().map(([old]) => [old, old.runs && old.runs[old.runs.length - 1]]).filter(([, run]) => run && !recHeld(run._rec && run._rec['pid.json']) && !judged.has(run));
    if (!rows.length) { this._recFresh = new WeakSet(); return null; }
    return this._recAskChunks(rows, 'collapse');
  }
  /** the one-shot collapse of pre-2.343.3 per-fire child records: keep the newest child per cron, drop older TERMINAL ones (stamp-verified
   *  not alive) — at the first pass on the answers _collapseReady awaited (主开发 r14283: never a read on the boot), and at the passes after
   *  it while a child's record is not answered yet (r14284 D: one chunk a pass; a record that answered, whatever it answered, is judged
   *  once). → true while it stays owed */
  _collapseOld() {
    const collapsed = [], judged = this._collapseJudged || (this._collapseJudged = new WeakSet());
    let owed = false;
    for (const [old, survivor] of this._oldCronChildren()) {
      const run = old.runs && old.runs[old.runs.length - 1];
      if (run && !recHeld(run._rec && run._rec['pid.json']) && !(this._recFresh && this._recFresh.has(run))) { if (!judged.has(run)) owed = true; continue; }   // 主开发 r14284 C, D: not answered in this pass — it stays, the collapse stays owed (a record that answered once is judged)
      if (run) judged.add(run);
      { const sa = this._stampAnswer(old, 'awaited'); if (sa.state === 'unknown' || this._liveOf(sa.stamp) !== false) continue; }   // B-f276, the stamp unit (e): unknown ⇒ KEPT (r12779: a process not judged at the boot too)
      this.jobs.delete(old.id); this._dirty = true;
      (this._collapsed = this._collapsed || new Map()).set(old.id, survivor); // poll of a stale id names the survivor
      collapsed.push(old.id);
    }
    if (collapsed.length) { this._logsWhole(collapsed); try { this.d.broadcast('jobs-updated', { collapsed }); } catch { } }   // lane job-logs-sweep: off the main thread (the remover's worker); an open page repaints without them
    return owed;   // 主开发 r14284 D: owed while a record is not answered
  }
  /** THE BOOT'S ADOPTION of ONE job — the boot's loop, and (B-f276, the stamp unit) a run whose process record was held at the boot, at
   *  its lift (_stampLift): the same door, once. `stampA` = the lift's answer (no second read) */
  _bootAdoptOne(job, { stampA = null, listing, late = null } = {}) {   // listing: the ONE listing a set-aside record is judged by (r12779 B2); late (row B-1ec1 slice C): the door AFTER the boot's first turn — what its lift awaited ({} before the await: the door says what it owes, changing nothing)
    if (!['up', 'starting', 'awaiting-user'].includes(job.state)) return;
    const sa = stampA || this._stampAnswer(job, late ? 'late' : 'boot');   // B-f276, the stamp unit: an UNKNOWN process record is HELD here — the boot judges nothing (its lift runs this again); late: the kept record, never a read on the loop
    if (sa.state === 'unknown') return late ? { owed: 'stamp' } : undefined;
    const stamp = sa.stamp;
    // 主开发 r12779 B2: where there is no process file system a stamp with a start text is judged by ONE listing alone — none in hand, or
    // a verdict it cannot give (C2), and the record is SET ASIDE: not adopted, not judged, not replayed (no child a record at the boot)
    const runB = job.runs && job.runs[job.runs.length - 1];
    const live = listing === undefined && stamp && stamp.lstart && this._listingRoad() ? ((runB && (runB._unknownWhy = 'first')), null) : this._liveOf(stamp, listing, runB);   // r12854 R6: «not judged YET» before the first listing
    if (live === null) { (this._setAside || (this._setAside = new Set())).add(job); this._keptUnknown(job, job.runs && job.runs[job.runs.length - 1]); return; }
    if (live) {
      this.d.log(`[jobs] adopted ${job.id} pid=${stamp.pid}`);
      // B-2c5c unit 2: IS THIS HUB THAT RUN'S MAIN? asked once here, while our parent chain still reaches its wrapper (a run started
      // after this boot can never be its main) — the answer is kept on the run (a wrapper killed later moves our parent, not the fact)
      { const run0 = job.runs && job.runs[job.runs.length - 1]; if (this._hubIsMain(job, run0)) this.d.log(`[jobs] ${job.id}: its main process is this VibeSpace hub (started as this job)`); }
      // 主开发 r12779 A1 (M-A): A RUN THE BOOT ADOPTS IS A STARTED RUN — its start's mark goes NOW, before this return, in memory and on disk
      // (the record handed to the writer), with the spawned-at fill the judge below makes for a stamped run: a Stop then signals it, the
      // hub's stop keeps it, a press is answered as for a running job (a hard kill in the spawn's one write left the mark on disk)
      { const run0 = job.runs && job.runs[job.runs.length - 1]; if (run0 && run0.diskWait) { delete run0.diskWait; if (run0.spawnedAt == null) run0.spawnedAt = Number(stamp.startedAt) || Number(run0.startedAt) || now(); this._save({ storeOnly: true }); } }
      this._killStands(job, runB);   // B-dc30
      // r3228: its publish is the forwards' ONE reconcile after the Ports list's own replay (src/port-forward.js restore → forwardsReconcile)
      return;
    }
    const run = job.runs && job.runs[job.runs.length - 1];
    // row B-1ec1 slice C (主开发 r14702): AFTER THE BOOT's FIRST TURN the door reads NOTHING on the loop — its lift awaits the run's exit
    // record and memory sample on the records' own line first (_lateDoor), and the door judges on those answers; one not answered within
    // the line's bound is OWED (NOT READ IS NEVER «NO EXIT RECORD»: that road would end the run as died with its environment and REPLAY it)
    if (late && !late.asked && run) return { owed: 'records' };
    // row B-1ec1 slice E: A RUN THAT ENDED AFTER ITS RECORDS WERE GATHERED — alive at that look, gone at this one: no exit record is in hand (_unreadPrefetch reads
    // one only after the proof), and none is read on the loop: its late door asks it now, after this proof, and judges it
    if (!late && run && this._ctlPre && !this._ctlPre.has(path.join(this._ctlDir(job, run.startedAt), 'exit.json'))) { this._lateDoor(job, run, { stampA: sa }); return; }
    const exA = stamp && run ? this._exitAnswer(job, run, 'boot', late ? late.exit : null) : null;   // B-f276 (s1126): a wrapper that stamped and is gone — its record HELD judges nothing
    if (exA && exA.state === 'held') return;
    if (late && run && (exA ? exA.state === 'waiting' : recWaits(late.exit))) return { owed: 'exit', k: late.exit };
    const exit = exA ? exA.value : late ? (late.exit && late.exit.state === 'data' ? late.exit.value : null) : this._readExit(job, run, { sync: true });   // slice B: the boot's door reads synchronously — before the first turn, at the boot alone (slice C: after it, what its lift awaited)
    // round 4: its wrapper is gone — what is left in its scope is an ended run's (a service's KEPT processes excepted —
    // round 5, the ruling: its replay stops them first); round 5: a service's replay AWAITS this reap (_startAfter); round
    // 6: a reap past its read's bound is never dropped — it enqueues itself and every tick retries it (_reapScope)
    // B-2c5c unit 1: a run whose MAIN WAS THE HUB (exit.json `hubMain`) left the hub's own conversations and helpers in its scope —
    // never reaped (never this job's)
    if (!((exit && (exit.scopeEmpty === true || (exit.left && exit.left.kept))) || this._hubMainOf(run, exit))) this._reapScope(job, run).catch(() => { });   // r1263: the kept fact too (a killed wrapper wrote no exit record)
    // r4683 (d): a start ASKED and never stamped (the hub ended between its ask and the answer) — its spec's removal is asked BEFORE the
    // run is judged (off the loop), and the run is looked at late: a wrapper that read the spec before the removal landed is stopped by
    // its own stamp; none starts from it after this boot's read
    if (run && run.diskWait && stamp) { delete run.diskWait; if (run.spawnedAt == null) run.spawnedAt = Number(stamp.startedAt) || Number(run.startedAt) || now(); }   // r9737 (c): STARTED ONCE — its own stamp; its clock from the stamp's own start (the hub died before it kept its spawn)
    // 主开发 r9737 (B-574d unit 2, (c)): a start that WAITED FOR THE DISK when the hub stopped (its record's mark) — judged by the facts on
    // disk: its own stamp means it started (adopted above, once); none ⇒ said NOT STARTED, its spec removed, never started twice
    if (run && (run.ask === 'asked' || run.diskWait) && !stamp && !this.readOnly) { this._dropSpec(path.join(this._ctlDir(job, run.startedAt), `spec.${run.startedAt}.json`)); if (run.diskWait) run.unconfirmed = true;   /* 主开发 r12818 c5: NOT CONFIRMED started — no door says «not started» for it (the panel's history row and the command show a dash) */ run.startFailed = run.diskWait ? 'the hub stopped while its start waited for the disk — no process record of it was found: it was not confirmed started' : 'the hub restarted before its start was answered';   /* r12779 s3: only what is known (its starter may have been asked in the spawn's one write) */ if (run.diskWait) run.notSpawned = true; delete run.diskWait; this._lateLook(job, run); }
    else if (run && run.ask === 'direct' && !stamp && !run.endedAt && !this.readOnly) this._dropSpec(path.join(this._ctlDir(job, run.startedAt), `spec.${run.startedAt}.json`));   // line 7: a vault start's spec beside a run with no stamp goes too (its token)
    if (exit) { this._finalizeRun(job, run, exit, 'boot'); return; }
    if (stamp && !stamp.bootId && !this._stopKnown(job, run)) { job.state = 'unverified'; this._touch(job, { what: 'unverified after restart — resolve in the panel' }); return; }   // B-dc30: a stop of this life, or one on record, says whose end it was, where the machine names no boot too
    // no live process, no exit record ⇒ died with the environment
    // THE BOOT'S JUDGE (lane jobs-memory-bound): under memory.oom.group the wrapper dies with its job, so no exit record
    // says what happened — the wrapper's last pressure sample and the instance's own OOM count do (src/job-model.js
    // bootEndCause: `oom` only when the SAME cgroup's oom_kill rose and this job held most of its anon memory; page cache
    // is never pressure). Every verdict — `oom` or env-restart — ends the run through the ONE road of the park law
    this._bootNoExit(job, run, this._bootEndOf(job, run, late ? late.pressure : undefined));   // slice C: a late door's memory sample is what its lift awaited
  }
  /** THE BOOT'S REPLAY of ONE job — the boot's loop above, and (B-f276 s1126, 主开发 r4994) a run the boot met with its exit record
   *  HELD, at its lift (_bootJudgeLate): what the start would have done for it, through the SAME door and the SAME conditions, read at
   *  that moment — so never twice (a job already up again, or parked, or a person's own start meanwhile, meets no condition) */
  _bootReplayOne(job) {
    const replays = () => job.kind === 'service' && job.desiredUp && job.state === 'down' && !(job.supervise && job.supervise.parkedAt);
    if (replays()) this._startAfter(job, 'boot', replays); // round 5: never beside what its last run left (its reap awaited)
    else if (job.state === 'waiting') { if (this._waitLive(job)) this._startAfter(job, 'boot', () => this._waitLive(job)); else this._settleWait(job, 'its schedule was stopped or removed while it waited'); } // lane vault-job-road: judged again (locked at every boot ⇒ it waits on)
    else if (this._rerunOwed(job)) this._spawn(job, 'update-rerun');
  }
  _readExit(job, run, o) { return this._ctlJson(job, run, 'exit.json', o); }
  /** THE ONE ROAD of the park law (lane jobs-memory-bound, acceptance round 2): every end of a run — the sweep's and the boot's
   *  adopt of an exit record (_finalizeRun), the boot's judge of a run that died with the instance (_bootNoExit), `oom` or
   *  env-restart alike — is counted HERE and nowhere else: a memory end counts, any other resets (OOM / restart / OOM is not
   *  two in a row) */
  _countEnd(job, cause) {
    const mp = M.onMemoryEnd(job.supervise, cause, now());
    job.supervise = mp.supervise;
    return mp;
  }
  /** the instance's memory cgroup NOW, as the boot's judge reads it: its identity (boot + inode — a new container's cgroup is
   *  another) and its own OOM count (memory.events) — the wrapper's sample carries the same at the job's start */
  _cgroupNow() {
    const seam = this.d.memorySample && typeof this.d.memorySample.sampleDir === 'string' ? this.d.memorySample.sampleDir : '';
    try {
      const dir = seam || path.join('/sys/fs/cgroup', (fs.readFileSync('/proc/self/cgroup', 'utf8').split('\n').find((l) => l.startsWith('0::')) || '0::/').slice(3));
      const t = fs.readFileSync(path.join(dir, 'memory.events'), 'utf8');
      const n = (k) => Number((new RegExp(`^${k} (\\d+)$`, 'm').exec(t) || [])[1] || 0);
      return { cgId: `${bootId()}:${fs.statSync(dir).ino}`, oomKill: n('oom_kill'), oomGroupKill: n('oom_group_kill') };
    } catch { return null; }
  }
  /** the boot's verdict on a run that left no exit record: its wrapper's last pressure sample and the instance's OOM count
   *  (src/job-model.js bootEndCause). 主开发 r9287 (B-574d unit 1 (3)): a sample that could not be read (or is torn) is NEVER «no
   *  pressure» — the run ended with the instance (a fact), and whether memory ended it is NOT KNOWN, said, never judged «not memory» */
  _bootEndOf(job, run, given) {   // given (row B-1ec1 slice C): the memory sample a late lift awaited on the records' line — no read here
    const kw = this._killWas(run), pa = run && !run.endedAt && !(kw && (kw.went === true || !kw.boot)) ? (given !== undefined ? given : this._ctlAnswer(job, run, 'pressure.json')) : null;   // B-dc30: a kill that went ended it — no sample is asked (nor where the machine names no boot)
    if (pa && (pa.state === 'unreadable' || pa.state === 'corrupt')) return { cause: 'env-restart', unknown: true, why: `its memory sample could not be read (${pa.state === 'corrupt' || pa.code === 'torn bytes' ? 'torn' : REC_UNANSWERED.has(pa.code) ? recWaitWords(pa.code) : pa.code || 'unreadable'}) — whether memory ended it is not known` };   // r9404: `unknown` — the park's count is neither counted nor reset
    const sample = pa && pa.state === 'data' ? pa.value : null;
    return M.bootEndCause(sample, sample ? this._cgroupNow() : null);
  }
  /** a run that died WITH the instance (THE BOOT'S JUDGE above): `oom` is named, counted, parked at the law's count; an
   *  env-restart is the base's interruption — and resets the count (the same road). The verdict's reasoning rides the run. */
  _bootNoExit(job, run, v) {
    const ends = !!(run && !run.endedAt);
    // B-dc30: A KILL OF OURS ENDED IT, never the machine's restart — a task by the ONE judge (its cause, its words, its owner's notice); a service is
    // down as ever, by its own name. An out-of-memory end this judge measured stays one where no signal is known to have gone
    // …and one that stood through a kill not known to have gone RAN ON: the machine's restart ended it, said so, and nobody is asked to start it again
    const kw = ends ? this._killWas(run) : null, ranOn = kw && kw.stood === true && kw.went !== true ? (kw.by === 'force' ? 'it had been stopped by force before that' : kw.by === 'stop' ? 'it had been stopped before that' : 'its kill had been asked before that') : '';
    // …and a stop of THIS life, pressed on a run the start had set aside (its process not read) before its lift: the one judge knows its flags and words
    const km = ends ? this._killMine(run) : null;
    if (ends && (km || job._stopRequested || (run.softBy && (!kw || ranOn) && job.kind === 'task')) && !(v.cause === 'oom' && !(km && km.went === true)) && !this._hubMainOf(run, null)) { this._finalizeRun(job, run, { code: null, endedAt: now() }, 'boot'); return; }
    if (kw && !ranOn && !(v.cause === 'oom' && kw.went !== true)) {
      if (job.kind === 'task') { this._finalizeRun(job, run, { code: null, endedAt: (kw.went === true && !kw.stood && Number(kw.wentAt)) || now() }, 'boot'); return; }
      const j = this._killJudged(job, run, null); v = { cause: 'interrupted' }; if (j) { run.forced = M.clip(j.words, 400); this._killSays(job, run.forced); }
    } else if (kw) this._killDrop(run);
    if (ends) {
      run.endedAt = (v.cause === 'oom' && v.at) || now(); run.exit = null; run.cause = v.cause;
      if (v.why) run.memoryJudge = { why: v.why, jobAnonMb: v.jobAnonMb, anonMb: v.anonMb, fileMb: v.fileMb, usedMb: v.usedMb, limitMb: v.limitMb, ...(v.oomKills !== undefined ? { oomKills: v.oomKills } : {}) };
      if (!run.memoryBound) { const b = this._ctlJson(job, run, 'bound.json'); if (b) this._adoptBound(run, b); }
      this._killOver(run); delete run.softBy;   // B-dc30: a kill of this life, its run ended by the memory or the hub's own: its record goes with it
    }
    // r1263 MUST 1: THE NEXT HUB'S BOOT reads the KEPT fact — a run whose main was the hub (its wrapper killed: no exit record) ended
    // with that hub; a SERVICE is not replayed (a second hub beside this one), nothing is counted toward a park
    if (this._hubMainOf(run, null)) { if (job.kind === 'service') this._hubMainDown(job, v.cause === 'oom' && ends ? M.memoryEndWhat(run) : null); else this._hubMainTaskEnd(job); return; }   // r1610: a TASK too, by its own words
    const mp = ends && !v.unknown ? this._countEnd(job, v.cause) : null;   // r9404: an end whose memory is not known leaves the park's count as it stood
    if (v.cause === 'oom' && ends) {
      const said = `${M.memoryEndWhat(run)} — it held ${M.memoryWords(v.jobAnonMb)} of the instance's ${M.memoryWords(v.anonMb)} of anon memory (limit ${M.memoryWords(v.limitMb)})`;
      this.d.log(`[jobs] ${job.id} died with the instance out of memory — judged at boot, counted ${mp.count} of ${M.MEMORY.parkAfter}`);
      if (mp.park) { this._parkForMemory(job, run); return; }
      if (job.kind === 'service') { job.state = 'down'; this._touch(job, { what: `down: ${said}`, alarm: true }); return; }
      job.state = 'failed';
      this._touch(job, { what: `failed: ${said}`, alarm: true });
      this._notifyOwner(job, { what: `failed: ${said}`, wake: 'result' });
      return;
    }
    if (job.kind === 'service') { job.state = 'down'; this._touch(job); }
    else { job.state = 'interrupted'; this._touch(job, { what: 'interrupted (env-restart: the host/pod restarted)' }); this._notifyOwner(job, ranOn ? { what: `interrupted (the machine restarted while it ran) — ${ranOn}, and it had run on: this notice is no reason to start it again`, noWake: true } : { what: 'interrupted (the machine restarted while it ran) — start it again if it still matters', wake: 'interrupted' }); }   // the manager design's piece 7: a task a restart interrupted is a RESULT to its owner (until now nobody was told)
  }
  /** a run's own record in its ctl dir — exit.json, and (lane jobs-memory-bound) bound.json / pressure.json the wrapper writes */
  _ctlJson(job, run, name, o) { const a = this._ctlAnswer(job, run, name, o); return a.state === 'data' ? a.value : null; }   // its askers save nothing from a null; the roads that SAVE a run's end ask _exitAnswer
  /** B-f276 (lane bl-proposals s1126): THE STORE READ of a run's own record → { state: 'data', value } | { state: 'missing' } |
   *  { state: 'unreadable' | 'corrupt', code } — only ENOENT is «absent» (the release answered null for a read that failed and for torn
   *  bytes alike: «no exit record», saved into the job's record) */
  _ctlAnswer(job, run, name, { sync = false, ask = true } = {}) {   // sync (row B-1ec1 slice A): the boot's door's own read — before the boot's first turn ALONE (slice C, 主开发 r14702: after it, a late lift awaits its records on the line and hands them in — _lateDoor); ask false: the last answer only, no read asked
    if (!run) return { state: 'missing' };
    const f = path.join(this._ctlDir(job, run.startedAt), name);
    const kept = REC_NAMES.has(name);   // slice A: a run's process record and its bound — read off the loop ONCE, kept with the run
    if (kept && !sync && !ask && !(this._ctlPre && this._ctlPre.has(f))) { const k = run._rec && run._rec[name]; return k && (recHeld(k) || (this._recFresh && this._recFresh.has(run))) ? k : { state: 'unreadable', code: 'not read yet', waiting: true }; }   // a road that awaited its records (the archive's, the collapse's): a KEPT record or what THIS pass's pre-read answered (主开发 r14284 C: not read is never absent — an earlier answer is not read) — no second ask
    if (kept && recHeld(run._rec && run._rec[name])) return run._rec[name];   // 主开发 r14210 should 2: a KEPT record answers first, whatever the caller (no read on the loop)
    if (kept && !sync && !(this._ctlPre && this._ctlPre.has(f))) return this._recKept(job, run, name);
    let read;
    if (this._ctlPre && this._ctlPre.has(f)) { const v = this._ctlPre.get(f); read = v == null ? { error: Object.assign(new Error('absent'), { code: 'ENOENT' }) } : typeof v === 'object' ? { error: v.error } : { text: v }; }   // B-f276 cure r2: read off the loop
    else { try { read = { text: fs.readFileSync(f, 'utf-8') }; } catch (error) { read = { error }; } }
    const ctlA = SR.storeAnswer(read, { valid: (v) => !!v && typeof v === 'object' && !Array.isArray(v) });
    if (kept && ctlA.state === 'data' && recWhole(name, ctlA.value)) (run._rec || (run._rec = {}))[name] = { state: 'data', value: ctlA.value };   // the boot's (or the late read's) WHOLE answer is kept too
    return ctlA;
  }
  /** row B-1ec1 slice A (主开发 r14077): A RUN's RECORD FROM MEMORY — its first WHOLE answer is kept with the run (`run._rec`, runtime only:
   *  never saved); until then ONE read of it is asked OFF the loop on the records' own line (_recAsk) and the LAST answer is given:
   *  { state: 'data', value } | { state: 'missing', askedAt } (an ANSWERED absent, its ask's time) | { state: 'unreadable', code } — «not read
   *  yet», a failed read, torn bytes, a record not whole (a stamp with no start): NOT READ IS NEVER ABSENT, NEVER NOUGHT (r14077 (d)). A
   *  kept record names its own run's process (pid and start): the judge still asks the process table for it — a kept record spares only
   *  the FILE read (r14077 (b)); a new run is a new object with nothing kept */
  _recKept(job, run, name) {
    const r = run._rec || (run._rec = {}), k = r[name];
    if (recHeld(k)) return k;   // kept: a WHOLE record, or (主开发 r14118 S3) a FINAL absent
    this._recRead(job, run, name);
    return k || { state: 'unreadable', code: 'not read yet', waiting: true };
  }
  /** 主开发 r14210 (round 336, THE ROOT): THE PROMISE FORM — a road that CAN wait awaits the record's next answer (a kept one at once)
   *  inside the line's own bound, then judges on data, an answered absent or an ANSWERED failure; never on «not read yet» */
  /** 主开发 r14247 (THE ROOT AGAIN): A PRESS's OWN DOOR CAN WAIT — the job's last run's two records awaited (the promise form, inside the
   *  line's own bound) before a press's synchronous verdict; null when both are kept (the door goes on at once, as before). Every door that
   *  serves a person's or an agent's press calls it (the page's and the agent command's stop, start, restart and rm); «not read yet» at a
   *  press then means the data folder did not answer within its bound. The synchronous verbs stay as they are for callers that cannot wait */
  pressReady(job) {
    const run = job && job.runs && job.runs[job.runs.length - 1];
    return run ? this._recAwait([[job, run, 'pid.json'], [job, run, 'bound.json'], [job, run, 'stopping.json'], [job, run, 'exit.json']], { fresh: true }) : null;   // slice B: its stopping and exit records too (a Stop reads them)
  }
  _recWait(job, run, name) {
    const k = run._rec && run._rec[name];
    return recHeld(k) ? Promise.resolve(k) : this._recRead(job, run, name);
  }
  /** a road's records to await ([job, run, name] rows): a record never answered, or whose last answer was no answer (its bound, a wait,
   *  a full line); `fresh` (a press: pressReady) — every record not KEPT, so a press reads an absent stamp anew. Null when none is owed:
   *  such a road awaits nothing (its timing as before; an earlier answer is read, the kept read asks again beside it) */
  _recAwait(rows, { fresh = false } = {}) {
    const owed = (k) => (fresh ? !recHeld(k) : !k || recWaits(k));
    const ps = rows.filter(([, run, name]) => run && owed(run._rec && run._rec[name])).map(([job, run, name]) => this._recWait(job, run, name));
    return ps.length ? Promise.all(ps) : null;
  }
  /** ONE read in flight a run and a name, on the records' line; its promise resolves with the answer it stores. NOT ANSWERED (its
   *  bound, a wait, a full line) is `waiting`; an ANSWERED failure (torn bytes, an errno that is not absent) is not; a stamp that parses
   *  is answered as data to its reader (r14210 M3: «whole» is a rule of what is KEPT) and kept only whole (the others are asked again) */
  _recRead(job, run, name, { lift = false } = {}) {   // lift (row B-1ec1 slice C): a late lift's ask — behind every other ask on the line
    const asks = run._recAsk || (run._recAsk = new Map());
    if (asks.has(name)) return asks.get(name);
    const r = run._rec || (run._rec = {});
    const f = path.join(this._ctlDir(job, run.startedAt), name), askedAt = now(), askedMono = monoNow();   // askedMono (row B-1ec1 slice C, 主开发 r14731 (e)): the ask's moment on the hub's monotonic clock — a lift's proof is ordered on it
    const afterProof = run._goneProven === true;   // 主开发 r15624: THE ASK's OWN NOTE, set in the turn it is made — did the pass's proof stand? A read out while the proof is made is one from BEFORE it, whatever a clock says (two wall times fell into one millisecond, or were set back)
    const p = this._recAsk(() => (this.d.recFs || fs.promises).readFile(f, 'utf-8').then((text) => ({ text }), (error) => ({ error })), { lift }).then((read) => {   // d.recFs: a suite's stand-in file layer (readFile)
      asks.delete(name);
      if (recHeld(r[name])) return r[name];   // kept meanwhile (the boot's read)
      const a = SR.storeAnswer(read, { valid: (v) => !!v && typeof v === 'object' && !Array.isArray(v) });
      const code = a.state === 'corrupt' ? 'torn bytes' : String(a.code || 'unreadable');
      // row B-1ec1 slice B (主开发 r14412 (b), line 3): AN EXIT RECORD IS KEPT ONLY ONCE WHOLE AND ITS WRAPPER PROVEN GONE — asked after the pass
      // judged the stamp's process gone (run._goneProven, the ask's own note): the wrapper rewrites it once inside its late wait (stopBy intent-late), so a read
      // before that proof is that read's answer and is asked again; a missing one asked after the proof is FINAL («no exit record»,
      // answered). A STOPPING RECORD IS NEVER KEPT (each stop of the wrapper writes its own): every press reads it afresh
      const gone = name === 'exit.json' && afterProof;
      r[name] = a.state === 'data' ? { state: 'data', value: a.value, askedAt, askedMono, ...((name === 'exit.json' ? gone : recWhole(name, a.value)) ? {} : { notWhole: true }) }
        : a.state === 'missing' ? { state: 'missing', askedAt, askedMono, ...(gone || (name === 'bound.json' && askedAt >= spawnOf(run) + (this.d.startLookMs || START_LOOK_MS) + (this.d.recBoundLookMs || REC_BOUND_LOOK_MS)) ? { final: true } : {}) }
          : { state: 'unreadable', code, askedAt, askedMono, ...(afterProof ? { afterProof } : {}), ...(REC_UNANSWERED.has(code) ? { waiting: true } : {}) };
      try { this._recAnswered(job, run, name, r[name]); } catch (e) { this.d.log(`[jobs] ${job.id}: the answer of its ${name} could not be taken: ${(e && e.message) || e}`); }   // 主开发 r14222 b: the stored answer still resolves every awaiter
      return r[name];
    });
    asks.set(name, p);
    return p;
  }
  /** row B-1ec1 slice A (r14077 (c)): a record's answer — a Stop that WAITED for this run's process record is taken now (主开发 r14118 S1,
   *  _stopWaitAnswered); a stop accepted earlier (its job's pending mark: a stop before the stamp existed) that met «not read» is said ONCE
   *  by name: the job could not be reached and nothing was signalled (asked again at the next pass) */
  _recAnswered(job, run, name, a) {
    if (name !== 'pid.json') return;
    const w = run._stopWaits;
    if (w) { delete run._stopWaits; return this._stopWaitAnswered(job, run, w, a); }
    if (a.state === 'data' || !job._stopRequested || run._recStopSaid || run.endedAt) return;
    run._recStopSaid = true;
    const what = `the stop could not reach the job: its process record ${a.state === 'missing' ? 'is not written yet' : `was not read (${a.code})`} — nothing was signalled; it is tried again when the record reads`;
    this.d.log(`[jobs] ${job.id}: ${what}`); this._runLogLine(this._runLogFile(job), `[jobs] stop: ${what}`); this._touch(job, { what });   // an event: it ends no job in failure
  }
  /** row B-1ec1 slice A (r14077 (a) / r14113): THE RECORDS' LINE — one queue for ALL runs' record reads, at most REC_READS_OUT_MAX out at
   *  once, each asker answered within REC_READ_BOUND_MS ({ error } ETIMEDOUT: «not read within 5 s»; EWAITED: it only waited), at most
   *  REC_LINE_MAX waiting (ELINE at once); a read that returns after its asker was answered is dropped; the verdict waits past this turn's
   *  I/O (the log line's r11226 S1: the bound measures the read, never the hub's own loop) */
  _recAsk(fn, { lift = false } = {}) {   // lift (row B-1ec1 slice C, 主开发 r14702 (6)): a person's press — every other ask — keeps its place AHEAD of every lift's
    const q = this._recQ || (this._recQ = []), most = this.d.recLineMax || REC_LINE_MAX, bound = this.d.recReadBoundMs || REC_READ_BOUND_MS;
    if (q.length >= most) return Promise.resolve({ error: Object.assign(new Error(`${q.length} record reads already wait`), { code: 'ELINE' }) });
    return new Promise((resolve) => {
      const a = { fn, done: false, out: false, lift };
      a.answer = (v) => { if (a.done) return; a.done = true; clearTimeout(a.timer); resolve(v); };
      a.timer = setTimeout(() => { const waited = !a.out; setImmediate(() => {
        if (a.done) return;
        const i = q.indexOf(a); if (i >= 0) q.splice(i, 1);
        a.answer({ error: Object.assign(new Error(waited ? 'it waited on a record read that has not returned' : 'the data folder did not answer'), { code: waited ? 'EWAITED' : 'ETIMEDOUT' }) });
      }); }, bound);
      if (typeof a.timer.unref === 'function') a.timer.unref();
      { const i = lift ? -1 : q.findIndex((x) => x.lift); if (i < 0) q.push(a); else q.splice(i, 0, a); }   // a lift's ask waits behind every other
      this._recPump();
    });
  }
  _recPump() {
    const q = this._recQ, most = this.d.recReadsOutMax || REC_READS_OUT_MAX;
    while (q && q.length && (this._recOut || 0) < most) {
      const a = q.shift(); if (a.done) continue;
      a.out = true; this._recOut = (this._recOut || 0) + 1;
      Promise.resolve().then(a.fn).then((v) => v, (error) => ({ error })).then((v) => { this._recOut--; a.answer(v); this._recPump(); });
    }
  }
  /** B-f276 (lane bl-proposals s1126): A GONE WRAPPER's RUN IS JUDGED FROM ITS EXIT RECORD — the two roads that SAVE that judgement (the
   *  boot's adoption, the sweep's) ask it here. A record whose read FAILED, or torn bytes, is HELD — never «no exit record» (the release
   *  judged the run ended with no code and saved it: the run's real end lost, a finished task run again): the run judges nothing, said
   *  once in the journal and on its row, and its file is read again OFF the loop (src/store-read-hold.js: the law's ladder, one read in
   *  flight, the family's ceiling; torn bytes kept beside it first, then «no record»). At the lift the sweep's next tick judges the run
   *  ONCE, with what was read, on the road that met the hold (a record held at the boot: the boot's own judge — _bootJudgeLate).
   *  → { state: 'data', value } | { state: 'missing', value: null } | { state: 'held' } (+ `road`, `setAside` once lifted) */
  _exitAnswer(job, run, road, given = null) {   // given (row B-1ec1 slice C): the answer a late lift awaited on the records' line — no read here
    if (!run) return { state: 'missing', value: null };
    const f = path.join(this._ctlDir(job, run.startedAt), 'exit.json'), holds = this._exitHolds || (this._exitHolds = new Map());
    const h = holds.get(f);
    if (h) { if (!h.lifted) return { state: 'held' }; holds.delete(f); h.hold.stop(); return h.lifted; }   // no read while held: the hold reads, off the loop
    const a = given || this._ctlAnswer(job, run, 'exit.json', { sync: road === 'boot' });   // slice B: the boot's door reads synchronously before the boot's first turn alone (slice C: after it, what its late lift awaited — `given`); every other road the kept or last answer
    if (recWaits(a)) return { state: 'waiting' };   // row B-1ec1 slice B (主开发 r14412 (b)): NOT READ IS NEVER «NO EXIT RECORD» — not answered: no hold, nothing judged (its road awaits it)
    if (a.state === 'data') return { state: 'data', value: a.value };
    if (a.state === 'missing') return { state: 'missing', value: null };
    if (road !== 'boot' && !a.afterProof) return { state: 'waiting' };   // row B-1ec1 slice B follow (主开发 r14450 R5): an ANSWERED FAILURE asked before its wrapper's proof (torn bytes inside the wrapper's own rewrite) is no answer the judge uses — owed and asked again after the proof, like any pre-proof answer; a hold starts only from one asked after it
    const entry = { lifted: null, hold: null };
    entry.hold = HOLD.create({ file: f, valid: (v) => !!v && typeof v === 'object' && !Array.isArray(v), code: 'exit_record_unread', aside: (m) => f + '.corrupt-' + m,
      words: (x) => `the exit record of ${job.id}'s run could not be read (${x && x.code}) — the run is judged once it reads; nothing is decided from it meanwhile`,
      log: (l) => this.d.log(`[jobs] ${job.id}: ${l}`),
      onLift: (value, facts) => { entry.lifted = { state: value ? 'data' : 'missing', value: value || null, road, setAside: (facts && facts.setAside) || null }; } });
    holds.set(f, entry);
    entry.hold.start(a);
    this._touch(job, { what: `its wrapper is gone and its exit record could not be read (${a.state === 'corrupt' ? 'torn bytes' : a.code}) — the run is judged once the record reads; nothing is decided from it meanwhile` });
    return { state: 'held' };
  }
  /** the stamp unit, r5291's REQUIRED FOLLOW: the boot's hold met TORN bytes — it set them aside (pid.json.corrupt-<ms>) and lifted with
   *  nothing, while the live file stays torn. That is no «missing»: the run MAY STILL RUN, so nothing is judged, ended, woken or
   *  replayed; every later asker reads the torn file as unknown, and the way out stays a person's Stop (or rm --orphan) — said once */
  _stampTornLift(job, run, copy) {
    if (this._unreadStopped || this.readOnly || this.jobs.get(job.id) !== job || run.endedAt || job.runs[job.runs.length - 1] !== run) return;
    // r5305's shoulds (lane bl-proposals): the time limit's road in ONE clause (it ends the run through the run's own scope — never from the
    // torn record; with no scope only a Stop ends it), and a LASTING mark on the run (`tornRecord`): the event ring scrolls, the row keeps
    // saying it while that run is live (its card's note; the snapshot carries it)
    const what = `its process record is torn (its bytes kept aside as ${path.basename(String(copy))}) — VibeSpace cannot tell whether that run still runs, so nothing is judged or signalled from it: Stop the job to end that run on purpose, or remove it with --orphan; a time limit still ends it through the run's own scope (with none, only a Stop does)`;
    run.tornRecord = { at: Date.now(), aside: path.basename(String(copy)) };
    this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what });   // the touch marks the store dirty: the mark is written with the jobs' next save
  }
  /** B-f276, the stamp unit (主开发 r5015 (a)): a run the BOOT met with its PROCESS RECORD held, at its LIFT — the boot's own adoption of
   *  it ONCE, then the boot's replay (the start's own door and conditions). NOTHING when the engine ended or owns no lock, the job is gone,
   *  or the run is no longer the job's live last run (a person's word ended it meanwhile: their Stop) */
  _stampLift(job, run, value) {
    if (this._unreadStopped || this.readOnly || this.jobs.get(job.id) !== job) return;
    if (run.endedAt || job.runs[job.runs.length - 1] !== run) return;
    this._lateDoor(job, run, { stampA: value ? { state: 'data', stamp: value } : { state: 'missing', stamp: null } });   // row B-1ec1 slice C: the boot's door after the first turn — its records awaited, never read on the loop
  }
  /** B-f276 (lane bl-proposals s1126): a run the BOOT met with its exit record held is judged at the lift by the boot's own judge (the
   *  boot's lines in _adoptAndReplay, after the record's read): its record's end, else a stamp of no boot unverified, else a wrapper that
   *  died with its environment (the boot's judge) — never the sweep's «ended, no code» */
  _bootJudgeLate(job, run, stamp, exit, pressure) {   // pressure (row B-1ec1 slice C): the memory sample awaited on the records' line
    // row B-1ec1 slice C (主开发 r14702): the boot's judge of an end with no record reads the run's memory sample — AWAITED on the records'
    // own line first (a lift's ask, behind every other; at most half the line, else a later pass), never read on the loop; after the await
    // the facts are read again (4); one lift in flight a record (5); not answered within the bound: «whether memory ended it is not known»
    if (!exit && !(stamp && !stamp.bootId) && pressure === undefined && run && !run.endedAt) {
      if (run._lateLift) return;
      const half = Math.max(1, Math.floor((this.d.recLineMax || REC_LINE_MAX) / 2));
      if (((this._recQ && this._recQ.length) || 0) + 1 > half) { (this._lateDoors || (this._lateDoors = new Map())).set(run, { job, judge: { stamp } }); return; }
      const proofMono = monoNow();   // must 2: the sample asked at or after this judge's own look, never a shared older answer (the monotonic clock)
      const p = run._lateLift = this._recRead(job, run, 'pressure.json', { lift: true }).then((pa) => {
        if (run._lateLift === p) delete run._lateLift;
        try {
          if (!this._lateStill(job, run)) return;   // (4): read again after the await
          // a shared answer from before its look: asked again — no KEPT clause here (as the lift's has): the memory sample is never kept
          if (!(pa && Number(pa.askedMono) >= proofMono)) { this._bootJudgeLate(job, run, stamp, exit); return; }
          this._bootJudgeLate(job, run, stamp, exit, pa);
        } catch (e) { this.d.log(`[jobs] ${job.id}: the late judge failed (${(e && e.code) || 'error'})`); }   // 主开发 r14721 point 6 / r14731 (d): its code alone
      }, (e) => { if (run._lateLift === p) delete run._lateLift; this.d.log(`[jobs] ${job.id}: the late judge's memory sample read failed (${(e && e.code) || 'error'})`); });
      return;
    }
    if (exit) this._finalizeRun(job, run, exit, 'boot');
    else if (stamp && !stamp.bootId && !this._stopKnown(job, run)) { job.state = 'unverified'; this._touch(job, { what: 'unverified after restart — resolve in the panel' }); }
    else this._bootNoExit(job, run, this._bootEndOf(job, run, stamp && !stamp.bootId ? null : pressure));   // B-dc30: no boot named, no sample was asked — nor is one read here, on the loop
    try { this._bootReplayOne(job); }   // r4994: and the boot's REPLAY of it, once (a wanted service up again, an update window's task run) — its words true
    catch (e) { if (e && e.code === 'memory-budget' && job.kind === 'service' && job.state === 'down' && job.desiredUp) this._budgetLadder(job, e); else this.d.log(`[jobs] the late replay of ${job.id} (its exit record read at last) refused:`, e.message); }   // r5017 (lens two): a refused replay said — never out of the sweep's pass
  }
  /** THE LADDER's inputs (lane jobs-memory-bound): the owner's setting `jobs.memoryMb` (undefined while never set) and the
   *  cluster's default (the chart's env) — read live, per run */
  _memoryCtx({ hub = false } = {}) {
    let ctx = {};
    try { ctx = (typeof this.d.memoryCtx === 'function' && this.d.memoryCtx()) || {}; } catch { }
    // THE LIMIT THAT CONTAINS THE JOB (round 4): the hub's own, where jobs live inside it (the rlimit / none rungs); where this
    // host's runs prove the cgroup rung, what contains a scope — the last proof's (_adoptBound)
    const lim = !hub && this._rungSeen && this._rungSeen.by === 'cgroup' ? this._rungSeen.contain : this._instanceLimit();
    return { ...ctx, instanceMb: lim.mb, instanceOf: lim.of };
  }
  /** THE INSTANCE'S OWN LIMIT (lane jobs-memory-bound, acceptance round 3 — the cap of THE LADDER): the tightest memory.max of
   *  the hub's cgroup and its ancestors, in MB (a pod: the container's; null = none — a host that caps nothing); the deps
   *  seam `memoryLimitDir` names one cgroup dir instead (a fake — the instance's own). Read at most once a minute: a pod's
   *  limit moves only with an in-place resize. Round 4: {mb, of} — which limit (M.limitHolder: the instance, the user slice,
   *  the hub's own unit …). */
  _instanceLimit() {
    // B-b14a: read ONCE on the loop (the first use: the cap and the budget need a figure at once); every refresh after that is
    // OFF the loop (_refreshLimit, bounded) — the cached figure answers in the meantime
    if (this._limitRead) { if (now() - this._limitRead.at >= 60e3) this._refreshLimit(); return this._limitRead; }
    let mb = null, of = null;
    try {
      const dirs = [];
      if (typeof this.d.memoryLimitDir === 'string') dirs.push(['/', this.d.memoryLimitDir]);
      else dirs.push(...HB.cgroupDirsOf(fs.readFileSync('/proc/self/cgroup', 'utf8')));   // the hub's cgroup and its ancestors (the one rule)
      const rows = [];
      for (const [cg, dir] of dirs) { try { rows.push([cg, fs.readFileSync(path.join(dir, 'memory.max'), 'utf8')]); } catch { continue; } }
      const t = HB.tightestLimitOf(rows);   // the tightest numeric memory.max, in MB («max» is none)
      if (t.mb !== null) { mb = t.mb; of = M.limitHolder(t.cg); }
    } catch { }
    this._limitRead = { at: now(), mb, of };
    return this._limitRead;
  }
  /** B-b14a: THE ONE LIMIT READER, OFF THE LOOP — the same dirs and the same rule as _instanceLimit, through fs.promises,
   *  bounded (M.BUDGET.readBoundMs); one read in flight; a read past its bound (or failing) keeps the last figure */
  _refreshLimit() {
    if (this._limitReading) return this._limitReading;
    const read = async () => {
      let mb = null, of = null;
      const dirs = [];
      if (typeof this.d.memoryLimitDir === 'string') dirs.push(['/', this.d.memoryLimitDir]);
      else dirs.push(...HB.cgroupDirsOf(await fs.promises.readFile('/proc/self/cgroup', 'utf8')));   // the same dirs (the one rule)
      const rows = [];
      for (const [cg, dir] of dirs) { try { rows.push([cg, await fs.promises.readFile(path.join(dir, 'memory.max'), 'utf8')]); } catch { continue; } }
      const t = HB.tightestLimitOf(rows);
      if (t.mb !== null) { mb = t.mb; of = M.limitHolder(t.cg); }
      return { at: now(), mb, of };
    };
    this._limitReading = withinMs(read(), M.BUDGET.readBoundMs).then((r) => { if (r) this._limitRead = r; }, () => { }).finally(() => { this._limitReading = null; });
    return this._limitReading;
  }
  /** B-b14a: a job HOLDS budget while it runs (its live run) */
  _holdsBudget(j) { const run = j && j.runs && j.runs[j.runs.length - 1]; return !!run && !run.endedAt && ['up', 'starting', 'awaiting-user'].includes(j.state); }
  /** B-b14a: THE MEASURE — the job's OWN processes (the wrapper's descendants; the wrapper is not the job), RssAnon summed, ALL off
   *  the loop — its pid.json too (round wh9e7xe8i: the stamp was read synchronously under data/): never the instance's whole
   *  counter. At most M.BUDGET.perJobPids processes. WHAT IT MISSES (the kb says it): a child forked by another thread of a process
   *  (only the main thread's children file is read), a process re-parented away (setsid + its parent gone, a double fork), and on
   *  a kernel without the children file every job reads 0 — each makes the budget more generous, never a wrong refusal */
  async _treeAnonMb(job) {
    const run = job.runs && job.runs[job.runs.length - 1];
    if (!run) return null;
    const rd = (f) => fs.promises.readFile(f, 'utf8').catch(() => '');
    let st = null;
    try { st = JSON.parse(await rd(path.join(this._ctlDir(job, run.startedAt), 'pid.json'))); } catch { st = null; }
    if (!st || !Number.isInteger(Number(st.pid)) || Number(st.pid) <= 0) return null;
    let sum = 0, n = 0;
    const walk = async (pid, self) => {
      if (n++ > M.BUDGET.perJobPids) return;
      if (!self) { const m = /^RssAnon:\s+(\d+) kB/m.exec(await rd(`/proc/${pid}/status`)); if (m) sum += Number(m[1]) * 1024; }
      for (const k of (await rd(`/proc/${pid}/task/${pid}/children`)).trim().split(/\s+/).filter(Boolean)) await walk(k, false);
    };
    await walk(Number(st.pid), true);
    return Math.round(sum / 1048576);
  }
  /** B-b14a: THE SAMPLER — on an instance WITH a limit, every M.BUDGET.sampleMs while a job runs: each running job's own measure
   *  (`d.measureJobUse(job)` — the seam a suite places — else _treeAnonMb), its ANSWER bounded per job; ONE tick in flight, and a
   *  job whose last walk still runs is not walked again (round wh9e7xe8i: the bound stops the answer, not the walk); nothing on a
   *  machine with no limit */
  async _sampleUse() {
    if (this._useTick || this.readOnly) return;
    const lim = this._instanceLimit();
    if (!lim || !lim.mb) return;
    const running = [...this.jobs.values()].filter((j) => this._holdsBudget(j) && !j._walking);
    if (!running.length) return;
    this._useTick = true;
    try {
      await Promise.all(running.map(async (j) => {
        let mb = null;
        const raw = (async () => (typeof this.d.measureJobUse === 'function' ? this.d.measureJobUse(j) : this._treeAnonMb(j)))();
        j._walking = true; raw.then(() => { j._walking = false; }, () => { j._walking = false; });
        try { mb = await withinMs(raw, M.BUDGET.readBoundMs); } catch { mb = null; }
        if (Number.isFinite(mb)) j._use = { mb: Math.round(mb), at: now() };
      }));
    } finally { this._useTick = false; }
  }
  /** 主开发 r10129 (MUST B): WHAT A JOB COUNTS IN THE BUDGET — read in ONE place (the verdict at a start, and the budget's status line):
   *  while its start WAITS FOR THE DISK, its ASK (from the ask: it lands with the others, r10007 (m3)); while its run LIVES, its
   *  measured use — a measure OF THAT RUN only (taken at or after its spawn: an earlier run's reading counts for nothing); nothing
   *  otherwise (no live run, or a live one not measured yet: «unmeasured») */
  _budgetUseOf(j, lim = this._instanceLimit()) {
    const run = j && j.runs && j.runs[j.runs.length - 1];
    if (!run || run.endedAt) return null;
    if (this._waitsForDisk(run)) {
      if (run._answer && !run._answer.done) return null;   // B-574d family (4): within its bound — as at the base, where it was spawned at once and not measured yet
      return { mb: M.budgetAskOf(M.memoryMbOf(j, this._memoryCtx({ hub: true })), M.budgetMbOf(lim && lim.mb)).mb, at: now(), waiting: true };
    }
    const u = j._use;
    return u && Number(u.at) >= (spawnOf(run) || 0) ? u : null;
  }
  /** B-b14a: THE VERDICT for a start of `job` asking `askedMb` — the OTHER running jobs' measures. Round wh9e7xe8i (MUST 1, THE
   *  PRIVACY LAW): a holder is `own` (named) only when the CALLER may VIEW it — never judged against the job's owner; no caller (a
   *  restart policy, a schedule, a boot, a replay) ⇒ nobody is named */
  _budgetVerdict(job, mem, caller = null, trigger = null) {
    const lim = this._instanceLimit();
    const ask = M.budgetAskOf(mem, M.budgetMbOf(lim && lim.mb));   // r924: a job that named no memory is judged at most at HALF the budget
    // 主开发 r10129 (MUST B): each holder counts what the ONE accessor says (_budgetUseOf: a waiting start its ask, a live run its own
    // measure). (s1) A BOOT REPLAY is never refused by a guess: the waiting asks beside it are left out of its verdict — a slow disk
    // refuses no replay a fast one would start (unmeasured ⇒ not judged, as the gate's own comment promises). The trigger «boot» also
    // names a schedule's CATCH-UP fire (a slot missed over 120 s: _cronTick) — it is left unjudged by those asks the same way
    const running = [...this.jobs.values()].filter((j) => j !== job && j.id !== job.id && this._holdsBudget(j)).map((j) => ({ id: j.id, name: this.labelOf(j), use: this._budgetUseOf(j, lim), own: caller ? M.canView(j, caller) : false }));
    if (trigger === 'boot') { for (let k = running.length - 1; k >= 0; k--) if (running[k].use && running[k].use.waiting) running.splice(k, 1); }
    const v = M.budgetVerdict({ limitMb: lim && lim.mb, running, askedMb: ask.mb, nowMs: now() });
    if (v.judged) Object.assign(v, { halved: ask.halved, boundMb: ask.boundMb, ...(ask.unbounded ? { unbounded: true } : {}) });   // the words say what it was judged with
    if (v.holders) { const own = new Map(running.map((r) => [r.id, r.own])); v.holders = v.holders.map((h) => ({ ...h, own: !!own.get(h.id) })); }
    return v;
  }
  /** B-b14a: a start the budget refused — said on the job (its event line), never a state the job did not have: a run that never
   *  started leaves the record as it was (a schedule's fresh run record: «missed»). Round wh9e7xe8i (MUST 1): the EVENT LINE names
   *  no holder (every subscriber of the job reads it) — the count and the sum; the CALLER's answer (the error) names what that
   *  caller may view; with no caller the error is the line's own words */
  _budgetRefusal(job, v, trigger, caller = null) {
    const id = job.cronParent || job.id;
    const line = M.budgetRefusalWords(v, { id, named: false });
    if (job.state === 'starting' && !(job.runs || []).length) job.state = 'missed';
    this._touch(job, { what: `${line} (${trigger})` });   // an event: the job did not END — its failures (a park, a skipped fire) raise the alarm
    this.d.log(`[jobs] ${job.id} not started (${trigger}): the instance's memory budget (${v.usedMb} + ${v.askedMb} > ${v.budgetMb} MB)`);
    this._save();
    return Object.assign(new Error(caller ? M.budgetRefusalWords(v, { id }) : line), { code: 'memory-budget', budget: v });
  }
  /** B-b14a: a SERVICE whose automatic restart the budget refused counts it as a failed start: the ladder's backoff tries again,
   *  its count parks it — the park's notice names the budget. Never throws (round wh9e7xe8i: it runs inside timers' catches) */
  _budgetLadder(job, e) {
    try {
      const dec = M.onServiceExit(job, { uptimeMs: 0, now: now() });
      job.supervise = { ...(dec.supervise || job.supervise) };
      if (dec.park) {
        job.state = 'failed'; this._teardownPublish(job);
        const what = `parked: not restarted ${M.SUPERVISE.failCap} times in a row — ${e.message}`;
        this._touch(job, { what, alarm: true });
        this._forYou(job, M.forYouCopy(job, 'parked-budget', { count: M.SUPERVISE.failCap, ...this._budgetCopyParams(e) }));   // the person's copy names the budget, never «crash-looped»
        this._notifyOwner(job, { what, wake: 'result', personTold: true });
      } else if (dec.restartInMs) {
        job.state = 'down'; this._touch(job, { what: `not restarted — tried again in ${Math.round(dec.restartInMs / 1000)} s` });
        const t = setTimeout(() => { try { this._startAfter(job, 'restart-policy', () => job.desiredUp && job.state === 'down'); } catch (e2) { if (e2 && e2.code === 'memory-budget') this._budgetLadder(job, e2); } }, dec.restartInMs);
        t.unref?.();
      }
      this._save();
    } catch (err) { try { this.d.log(`[jobs] ${job && job.id}: the budget's ladder failed:`, err && err.message); } catch { } }
  }
  /** B-b14a (r924): what a start of THIS job is judged with, for the doors — only when it is not its bound (a job that names no
   *  memory, its bound past half the budget): {askMb, askHalf} */
  _askFacts(job, b) {
    if (!job || job.kind === 'cron' || !b || !b.budgetMb) return {};
    const a = M.budgetAskOf(M.memoryMbOf(job, this._memoryCtx({ hub: true })), b.budgetMb);
    return a.halved ? { askMb: a.mb, askHalf: true } : {};
  }
  /** B-b14a: the PERSON's copy's fields (the For-you tray is the person's, who may view every job): the budget and its holders by
   *  name, each clipped */
  _budgetCopyParams(e) {
    const v = (e && e.budget) || {}, hs = v.holders || [];
    const holders = hs.slice(0, M.BUDGET.namedHolders).map((h) => `${String(h.name || h.id).slice(0, 40)} ${M.memoryWords(h.mb)}`).join(', ') + (hs.length > M.BUDGET.namedHolders ? ', …' : '');
    return { budget: M.memoryWords(v.budgetMb), holders };
  }
  /** B-b14a: THE PRESS RECORD UNDONE — the state before the first press since the last Stop (wanted-up, the supervision), saved;
   *  → the record ({was, by}) or null. ONE line restores (a red copy removes it) */
  _undoRefusedPress(job) {
    const p = job._press;
    if (!p) return null;
    delete job._press;
    job.desiredUp = p.was.desiredUp; job.supervise = p.was.supervise;
    if (p.was.hubMainDown) job.hubMainDown = p.was.hubMainDown;   // B-2c5c r1263: the card's «not restarted by itself» comes back with the refused press
    this._touch(job); this._save();
    return p;
  }
  /** who pressed a Start, each by the id its conversation has now (row B-aaf5): it may have another since the press, and is judged, and told, as who it is. By the time of its press, so the old id opened again by
   *  then is not taken for it. All in one ask, the job's owner with them, for who may be told goes by the owner the record names: where that one is not known just now, or the presser itself, as it pressed */
  _pressersNow(job, by) {
    const at = (c) => (c && !c.isUser && c.conversationId && PRESSED_AT.get(c)) || 0, list = by || [], own = jobNames({ owner: job.owner }), asks = list.filter(at).map((c) => ({ id: c.conversationId, at: at(c) }));
    let now = null; try { now = asks.length && this._namesNow ? this._namesNow([...own, ...asks]) : null; } catch { now = null; }
    const said = Array.isArray(now) && now.slice(0, own.length).every(Boolean); let k = own.length; return list.map((c) => { const to = at(c) && said ? now[k++] : null; return to && to.id && to.id !== c.conversationId ? { ...c, conversationId: to.id } : c; });
  }
  /** …and one more press, with its time, unless its presser is among them: a person, or one conversation by the id it has now (one that pressed before its id changed, and the old id opened again, are two: each is told) */
  _pressJoins(job, by, caller) {
    if (!caller) return; if (caller.conversationId) PRESSED_AT.set(caller, now());
    if (!by.includes(caller) && !this._pressersNow(job, by).some((c) => !!(c.isUser && caller.isUser) || !!(c.conversationId && c.conversationId === caller.conversationId))) by.push(caller);
  }
  /** B-d8f4 (9), 主开发 r1993: presses answered «checked and stopped first» (what its last run kept, walked off the hub's thread) whose
   *  walk then REFUSED the start (the doubt's door: a cut walk) — each AGENT presser told ONCE, by the job's name, on the road that tells
   *  a job's owner (as _tellRefused): the refusal the answer could not carry, one beat later. A PERSON is told by the doubt's door's own
   *  For-you notice (filed once a run) — no new producer of For-you items. Answers how many conversations were told */
  _tellNotStarted(job, run, owed) {
    const why = this._runDoubt(job, run), told = new Set();
    const what = `not started: ${why ? this._doorWords(job, run, why) : `what its last run left running was not proven stopped in ${this._graceMs() / 1000} s — start it again`}`;
    for (const c of this._pressersNow(job, owed)) {
      try {
        if (!c || c.isUser) continue;   // the person: the doubt's door's For-you notice
        const cid = c.conversationId;
        if (!cid || told.has(cid) || !M.canView(job, c)) continue;   // the presser must still VIEW the job
        told.add(cid);
        const owner = M.isOwner(job, c), ev = { what, wake: 'result', at: now() };
        this._deliverTo(cid, job, ev, { subscriber: !owner, text: M.renderOwnerNotify(job, ev, { name: this.labelOf(job), ...(owner ? {} : { context: '' }) }) });
      } catch (err) { this.d.log(`[jobs] ${job.id}: the refusal's word to its starter failed:`, err && err.message); }
    }
    return told.size;
  }
  /** B-b14a round wh9e7xe8i + r931: presses answered «it starts once its last run is stopped», refused by the budget LATER — each
   *  presser told ONCE where it looks: a PERSON in the For-you tray (the person views every job: the holders by name); an AGENT
   *  in its own conversation by the road that tells a job's owner (_deliverTo), naming NO holder (the count and the sum) — the
   *  answer it was given went untrue */
  _tellRefused(job, e, by) {
    const told = new Set(), storage = !!(e && e.code === 'storage_down');   // 主开发 r8170 (3): the storage's refusal told the same way
    for (const c of this._pressersNow(job, by)) {
      try {
        if (c && c.isUser) { if (!told.has('person')) { told.add('person'); this._forYou(job, M.forYouCopy(job, storage ? 'refused-storage' : 'refused-budget', storage ? { storage: (e.storage && e.storage.name) || '', why: e.held ? 'held' : (e.storage && e.storage.why) || e.why || 'mount_down' } : this._budgetCopyParams(e))); } continue; }
        const cid = c && c.conversationId;
        if (!cid || told.has(cid) || !M.canView(job, c)) continue;   // the presser must still VIEW the job (a control grant alone names nothing to it)
        told.add(cid);
        const owner = M.isOwner(job, c), ev = { what: storage ? `not started: ${e.message}` : M.budgetLaterWords(e && e.budget, { id: job.id }), wake: 'result', at: now() };
        this._deliverTo(cid, job, ev, { subscriber: !owner, text: M.renderOwnerNotify(job, ev, { name: this.labelOf(job), ...(owner ? {} : { context: '' }) }) });
      } catch (err) { this.d.log(`[jobs] ${job.id}: the refusal's notice failed:`, err && err.message); }
    }
  }
  /** B-b14a: THE BUDGET'S FACT for the doors (numbers only — a viewer may see none of the holders): worked out ONCE per second */
  _budgetFacts() {
    if (this._budgetMemo && now() - this._budgetMemo.at < 1000) return this._budgetMemo.v;
    const lim = this._instanceLimit(), budgetMb = M.budgetMbOf(lim && lim.mb);
    let v = null;
    if (budgetMb) {
      const running = [...this.jobs.values()].filter((j) => this._holdsBudget(j)), uses = running.map((j) => this._budgetUseOf(j, lim));   // 主开发 r10129 (MUST B): the ONE accessor — a waiting start shows its ask, never «unmeasured»
      const stale = uses.filter((u) => !(u && u.at > now() - M.BUDGET.ageMs));
      v = stale.length ? { budgetMb, running: running.length, unmeasured: stale.length } : { budgetMb, running: running.length, usedMb: uses.reduce((a, u) => a + u.mb, 0) };
    }
    this._budgetMemo = { at: now(), v };
    return v;
  }
  /** THE RUNG A RUN PROVED — bound.json while it runs, exit.json `memory` at its end: its record, and (round 4) the bound it
   *  ACTUALLY holds and the limit that capped it — the cgroup rung's cap is what contains its scope, known only once the scope
   *  exists; the proof also tells every next run's words what contains the jobs of this host */
  _adoptBound(run, b) {
    run.memoryBound = M.boundRecord(b);
    if (!b.confirmed) return;
    run.memoryMb = run.memoryBound.mb;
    if (run.memoryBound.cap) run.memoryCap = run.memoryBound.cap; else delete run.memoryCap;
    const c = b.by === 'cgroup' && b.contain && typeof b.contain === 'object' ? b.contain : null;
    const mb = c && Number.isFinite(c.limitMb) && c.limitMb > 0 ? Math.floor(c.limitMb) : null;
    this._rungSeen = b.by === 'cgroup' ? { by: 'cgroup', contain: { mb, of: mb ? M.limitHolder(c.cgroup) : null } } : { by: b.by };
  }
  /** THE PARK LAW's act (lane jobs-memory-bound): a job whose runs ended out of memory M.MEMORY.parkAfter times in a row is
   *  parked BY NAME and not run again until its owner acts (start — after raising its bound or fixing the job): a service
   *  is never restarted (neither its backoff nor the boot replay — supervise.parkedAt), a cron child parks its parent (its
   *  next fire would run it again). */
  _parkForMemory(job, run) {
    const parent = job.cronParent ? this.jobs.get(job.cronParent) : null;
    const what = `${M.memoryEndWhat(run)} — ${M.MEMORY_PARK_TEXT}`;
    for (const j of parent ? [job, parent] : [job]) {
      j.state = 'failed';
      if (j.kind === 'cron') { j.desiredUp = false; j.nextFireAt = null; }
      if (j !== job) j.supervise = { ...(j.supervise || {}), parkedAt: now(), parkedFor: 'memory' };
      if (j.kind === 'service') this._teardownPublish(j);
      this._touch(j, { what, alarm: true });
    }
    this.d.log(`[jobs] ${job.id} ${M.MEMORY_PARK_TEXT} (${run.cause}; bound ${M.memoryWords(run.memoryMb)}${run.memoryBound ? ' · ' + run.memoryBound.by : ''})`);
    this._forYou(job, M.forYouCopy(job, 'parked-memory'));
    this._notifyOwner(job, { what: `${what} (vibespace-job memory ${parent ? parent.id : job.id} <size>, then vibespace-job start ${parent ? parent.id : job.id})`, wake: 'result', personTold: true });   // B-2566: the park's copy said it by name
  }
  /** Was a run's protocol mismatch the update's WINDOW (lane job-wrapper-update-window)? Yes when an older server generation
   *  started it (this one is the restart), or the wrapper changed on disk after this server booted and not long ago (the
   *  restart is on its way). Otherwise the mismatch is this install's own — a fault. */
  _inUpdateWindow(run) {
    if ((Number(run.startedAt) || 0) < (this._bootAt || 0)) return true;
    const k = this._wrapperAt;   // row B-1ec1 slice B: the wrapper file's time, read OFF the loop (_wrapperAtAsk); the pass awaits it first
    const at = k && k.at > 0 ? k.at : 0;
    return at > (this._bootAt || 0) && now() - at < UPDATE_WINDOW_MS;
  }
  /** row B-1ec1 slice B (主开发 r14412): the wrapper file's time (data/bin/job-wrapper.js), asked on the records' line — answered (its time,
   *  or nought for a stat that failed: no update window). Slice B's follow (主开发 r14441 / r14450 R1): NEVER KEPT PAST WHAT CAN MOVE IT — an
   *  update rewrites the file while this hub runs (its time moves FORWARD). Its second follow (主开发 r14484 (2)): the short cache (a quarter of
   *  the window) serves only a time ALREADY PAST THE BOOT (it can only move forward); a time before the boot serves only the pass that asked
   *  it; an answered error serves no pass — the end is owed and the next pass asks again (an end with the update-window reason is itself the
   *  sign that a newer wrapper ran) — until errors have answered for a WHOLE QUARTER of the window (主开发 r14487: the file had its time to be
   *  put back by an update): then the pass that asked it judges its ends as the base judged a failed stat — no update window, the fault of the
   *  install, its existing words. → null when answered and served, or the ask's promise */
  _wrapperAtAsk() {
    const k = this._wrapperAt;
    if (k && ((k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;
    if (this._wrapperAtP) return this._wrapperAtP;
    const askedAt = now(), pass = this._passNo || 0, f = path.join(this.d.dataDir, 'bin', 'job-wrapper.js');
    const p = this._wrapperAtP = this._recAsk(() => (this.d.recFs || fs.promises).stat(f).then((s) => ({ at: Number(s.mtimeMs) || 0 }), (error) => ({ error }))).then((x) => {
      this._wrapperAtP = null;
      if (x && (x.code === 'ETIMEDOUT' || x.code === 'EWAITED' || x.code === 'ELINE' || (x.error && REC_UNANSWERED.has(String(x.error.code))))) return null;   // not answered: asked again by the next end
      const at = x && x.at > 0 ? x.at : 0;
      const was = this._wrapperAt; this._wrapperAt = { at, askedAt, pass, ...(at > 0 ? {} : { errSince: was && was.at === 0 && was.errSince ? was.errSince : askedAt }) };   // r14487: an unbroken run of errors keeps its first one's time
      return this._wrapperAt;
    });
    return p;
  }
  _finalizeRun(job, run, exit, why) {
    if (run.endedAt) return; // ONE JUDGE PER RUN END (round 5): a run is judged once — a second caller (an overlapping pass) returns
    run.endedAt = exit.endedAt || now();
    // lane jobs-browser (B-dbc1): the run is over — what it held as its conversation (its browser lease + window) is released
    try { this.d.onRunEnded?.(job, run); } catch { }
    this._wordGone(job, run);   // 主开发 r12417 R2: its stop's word and its wrapper's stopping go with it (memory, off the loop)
    const kj = this._killJudged(job, run, exit);   // B-dc30: a kill the last hub made or asked — what its flags would have said here
    const first = !kj && !job._stopRequested ? (this._killMine(run) || {}).first : null;   // its owner's kill went in an earlier life: its end, whatever this one sent after it — and its owner hears that end
    if (first) job._stopRequested = true;
    if (kj) { if (kj.by === 'limit') job._timedOut = true; else if (kj.by === 'until') job._untilHit = true; else job._stopRequested = true; job._forced = { run: run.startedAt, words: kj.words }; }
    const softEnd = this._softJudged(job, run, exit);   // …and a stop of an earlier life that needed no kill
    this._killOver(run);
    // B-cac2: a start asked while this run's stop ran (or a restart) is taken HERE — after the release above (a browser the run held is
    // let go first; test-jobs-browser pins that order), before every road out below
    const startAsked = !!job._startAfterStop; delete job._startAfterStop;
    run.exit = exit.code;
    // 主开发 r12779 t4 (row B-8e39): THE WRAPPER's OWN REFUSAL — this machine told it no start of its own (no /proc, its listing silent
    // three times): it started NOTHING. Said on the run BY NAME, never as an ordinary failed exit (a service's restarts of it stay on
    // its ladder, bounded — the kb)
    if (exit.refused === 'no_identity' && !job._stopRequested) this._wrapperRefused(job, run);
    const untilHit = job._untilHit;
    // AN UPDATE'S WINDOW IS NOT A FAILURE (lane job-wrapper-update-window, fb-7f7be1e24e): the wrapper on disk spoke another
    // protocol than the server that started the run, so the job never started (exit.json reason update_window) — said as
    // an interruption, no failure notice; a mismatch outside a window is the install's own fault, said as one
    const proto = exit.reason === 'update_window' && !job._stopRequested ? (this._inUpdateWindow(run) ? 'update_window' : 'wrapper-mismatch') : null;
    if (proto === 'update_window') run.exit = null; // no process of the job ever exited
    // THE NAMED END (lane jobs-memory-bound): the wrapper measured what ended the job (exit.json `memory`) — its own bound
    // (`oom-bound`: the scope's oom-kill, or an allocation RLIMIT_DATA refused) or an OOM from outside (`oom`) — and the rung
    // that held it. A stop the owner asked for stays a stop.
    const mem = exit.memory && typeof exit.memory === 'object' ? exit.memory : null;
    if (mem && mem.by) this._adoptBound(run, mem);
    // round 4: an end that had to kill its scope. Round 5 — ONE FLAG, ONE MEANING: `forced` is a kill WE made (the wrapper's,
    // in exit.json; else the engine's own kill step, its grace said) — never inferred from how the job died; `left` is what
    // the job left running (a task's: stopped; a service's: kept — the ruling)
    const forced = typeof exit.forced === 'string' && exit.forced ? M.clip(exit.forced, 200) : job._forced && job._forced.run === run.startedAt ? job._forced.words : '';
    const left = M.leftRecord(exit.left), fault = M.leftRecordFault(exit.left);
    if (fault) this.d.log(`[jobs] ${job.id} ${fault}`); // round 10c: short ≤ n — a record past it is a bug, said
    if (forced) run.forced = forced;
    if (left) run.left = left;
    const reach = M.reachRecord(exit.reach);   // B-1217 (主开发 r5932 (c)): what its stop could not look at — the run's own line and the journal, never an alarm
    if (reach) { run.reach = reach; this.d.log(`[jobs] ${job.id} ${M.reachWords(reach)}`); }
    const endWords = left ? M.leftWords(left) : forced;
    if (endWords) { this.d.log(`[jobs] ${job.id} ${endWords}`); if (job.kind === 'service') this._touch(job, { what: endWords }); } // a task says it in its end line below
    // round 6: THE EXIT RECORD'S OWN WORDS WIN — an out-of-memory end it names with no `stop` in it ended the run before the
    // owner's stop reached it (a stop pressed between exit.json and this judgment erased the OOM and its count)
    const memNamed = mem && M.MEMORY_CAUSES.includes(mem.cause) ? mem.cause : null;
    // 主开发 r16884 (S2) / r16938: A MAIN THAT HAD ENDED BY ITSELF before its stop (_endedItself: not every record that says «ended») ended so — no stop's
    // end and no time limit's, in this life or the next; a marker it had printed was met all the same
    const byItself = this._endedItself(exit), stopped = !!job._stopRequested && !byItself && !(memNamed && !exit.stop);
    const memCause = memNamed && !stopped ? memNamed : null;
    run.cause = proto || (untilHit ? 'ok(until-output)' : memCause
      || (stopped ? 'interrupted' : exit.code === 0 ? 'ok' : job._timedOut && !byItself ? 'timeout' : 'error'));
    if (memCause) this.d.log(`[jobs] ${job.id} ${M.memoryEndWhat(run)} (${mem.how || mem.cause}; ${why})`);
    delete job._stopRequested; delete job._timedOut; delete job._untilHit; delete job._scopeKilled; delete job._termAt; delete job._stopForce; delete job._forcedBy; delete job._forced;
    delete run._termOwed;   // 主开发 r15427: a run that ended owes no signal
    delete job._untilCarry;   // THE CARRY IS ITS RUN'S (round w3aprsv38's MUST, r3108): cleared at the run's judged end — every road that starts a run after (a cron's fire, a start by hand, the update window's re-run) reads its own lines only
    const windowEnd = run.cause === 'update_window';
    // THE PARK LAW (lane jobs-memory-bound): EVERY judged end counts — the sweep's, and the boot's (a run that ended while the
    // server was down is judged here at its boot exactly like a run judged live; the base never counted a boot's) — _countEnd
    const memPark = windowEnd ? null : this._countEnd(job, run.cause);
    // B-2c5c unit 2: A SERVICE WHOSE RUN'S MAIN WAS THE HUB is never restarted by itself — not by its policy, not by a boot's replay: a
    // restart would start a second hub beside the one that runs (it cannot bind its port and parks). Not wanted up any more, said; a
    // person's Start is theirs
    const hubMainEnd = job.kind === 'service' && this._hubMainOf(run, exit);
    if (hubMainEnd) {
      this._hubMainDown(job, memCause ? M.memoryEndWhat(run) : null);
    } else if (job.kind === 'service' && windowEnd) {
      job.state = 'down'; this._touch(job, { what: 'down (update_window: it started while VibeSpace was updating itself and never ran — the restarted server starts it again)' }); // never a crash of the supervisor's count: the boot replay starts a desiredUp service
    } else if (job.kind === 'service' && memPark && memPark.park) {
      this._parkForMemory(job, run);
    } else if (job.kind === 'service') {
      const dec = M.onServiceExit(job, { uptimeMs: run.endedAt - (spawnOf(run) || run.startedAt), now: now() });   // 主开发 r9665 (line 5): its uptime from its spawn
      job.supervise = { ...(dec.supervise || job.supervise), ...(job.supervise && job.supervise.oomEnds ? { oomEnds: job.supervise.oomEnds } : {}) };
      if (memCause && !dec.park) this._touch(job, { what: `${M.memoryEndWhat(run)} — ${M.MEMORY.parkAfter - memPark.count} more out-of-memory end parks it` });
      if (dec.park) {
        job.state = 'failed';
        this._teardownPublish(job);
        this._touch(job, { what: `parked after ${M.SUPERVISE.failCap} crashes (exit ${run.exit})`, alarm: true });
        this._forYou(job, M.forYouCopy(job, 'parked'));
        this._notifyOwner(job, { what: `parked after ${M.SUPERVISE.failCap} crashes (exit ${run.exit}) — start it again once fixed`, wake: 'result', personTold: true });   // B-2566: the park's copy said it
      } else if (dec.restartInMs) {
        job.state = 'down'; this._touch(job);
        const t = setTimeout(() => { try { this._startAfter(job, 'restart-policy', () => job.desiredUp && job.state === 'down'); } catch (e) { if (e && e.code === 'memory-budget') this._budgetLadder(job, e); } }, dec.restartInMs); // round 5: never beside what its last run left · B-b14a: a budget refusal counts on the ladder
        t.unref?.();
      } else { job.state = 'down'; this._touch(job); }
    } else {
      job.state = run.cause === 'interrupted' || windowEnd ? 'interrupted' : run.cause.startsWith('ok') ? 'done' : 'failed';
      // the LAST NON-EMPTY log line, computed ONCE here (triage §13 rule 4):
      // the one actionable fact a failed row can show without a detail fetch —
      // unless the clear COVERED this run (it started before the clear; verify
      // r3): its log is withheld from every snapshot, and its last line is that
      // log's own output (under a forced stop / OOM the process's last words —
      // the wrapper's exit marker only when the wrapper outlived the group)
      this._keepLastLine(job, run);   // 主开发 r11030 (1): read OFF the loop and kept when it lands — the end is never held for it (r11036: no read of one run holds another)
      if (memPark && memPark.park) { this._parkForMemory(job, run); this._startAskedAtStop(job, startAsked, PARKED_NO_START); return; } // lane jobs-memory-bound: the park says the end (once); B-cac2 r2: never undone by an asked start
      // quiet-success is the DEFAULT, not a law (2.346.0, owner decision): the
      // creating agent opts scheduled successes into events+notify with
      // --notify-ok (job.notifyOk, inherited by the cron child via the
      // embedded task spec)
      const routineCronOk = job.cronParent && job.state === 'done' && !job.notifyOk;
      const evText = windowEnd ? `interrupted (update_window: it started while VibeSpace was updating itself and never ran — ${job.cronParent ? 'its next fire runs it' : 'the restarted server runs it again'})`
        : run.cause === 'wrapper-mismatch' ? `failed: it never started — data/bin/job-wrapper.js speaks another protocol than this server (restart VibeSpace to finish its update)`
          : memCause ? `${job.state}: ${M.memoryEndWhat(run)} (${Math.round((run.endedAt - (spawnOf(run) || run.startedAt)) / 60000)}m)`
            : `${job.state} exit=${run.exit ?? '—'} ${run.cause} (${Math.round((run.endedAt - (spawnOf(run) || run.startedAt)) / 60000)}m)${endWords ? ` — ${byItself && !left ? 'what it left was ' : ''}${endWords}` : ''}`;   // …by itself: a force is said of what it left, never as a second cause of its end
      this._touch(job, routineCronOk ? null : { what: evText, alarm: job.state === 'failed' });
      // the moved2 census (its jobs pass — a gap the save sites did not show): the run's END is recorded, then its For-you item and the
      // owner's message RIDE that record's landing — a kill first re-judges the end at boot from exit.json and says it once, never twice
      this._save();
      const forYouEnd = M.notifyUserOf(job) && !windowEnd, tellOwner = !routineCronOk && job.state !== 'interrupted';
      this._ride(this.file, 'a run\'s end', () => {
        if (forYouEnd) this._forYou(job, M.forYouCopy(job, 'end', { cause: run.cause }));
        // owner auto-notify honors the same quiet-success law: routine scheduled
        // success never messages anyone; agent-stopped ('interrupted') skips too
        // — the owner just did it and a message would echo their own action.
        const late = (kj && kj.tell) || (first && `stopped: ${first.by === 'force' ? this._killWhy(job, first) : 'it was asked to stop'} before VibeSpace restarted, and it has ended now`) || softEnd;
        if (!tellOwner && late && job.state === 'interrupted') this._notifyOwner(job, { what: late, noWake: true });   // B-dc30: a start's word — the press's own answer was lost with the hub
        if (tellOwner) this._notifyOwner(job, { what: evText, wake: 'result', ...this._setUrgent(job), ...(forYouEnd ? { personTold: true } : {}) });   // B-2566: a --notify-user end was said by name
      });
    }
    // round 5 (the ruling): a service keeps what its run left only while it runs — stopped or parked, they are stopped too
    if (job.kind === 'service' && left && left.kept && (!job.desiredUp || job.state === 'failed')) this._clearKept(job, run).then(() => this._cutSaid(job, run)).catch(() => { });
    this._startAskedAtStop(job, startAsked, memPark && memPark.park ? PARKED_NO_START : null);   // B-cac2: done now that the run has ended — once (a memory park: said, not done)
  }
  /** B-cac2: THE START ASKED DURING A STOP, done when the run ended (runtime only — a hub restarted inside the stop's grace
   *  forgets it, and any new run or later stop ends it). Not done for a job removed meanwhile or after the engine's end; not
   *  done over a memory park (`refusal`); a start that cannot be done is SAID where the person and the owner look */
  _startAskedAtStop(job, asked, refusal = null) {
    if (!asked) return;
    const tellUndone = (why) => { const what = `the start asked during its stop was not done: ${why}`; this._touch(job, { what, alarm: true }); this._notifyOwner(job, { what }); this._save(); };   // B-ae8c: the job's own record and its owner's message (what a person reads), never the journal
    if (refusal) { tellUndone(refusal); return; }
    setImmediate(() => {
      if (this._unreadStopped || this.jobs.get(job.id) !== job) return;   // the engine ended, or the job was removed meanwhile
      let r; try { r = this.start(job); } catch (e) { r = { error: (e && e.message) || String(e) }; }
      this.d.log(`[jobs] ${job.id}: the start asked during its stop — ${r && r.error ? `refused: ${r.error}` : r && r.pending ? `not started yet: ${r.words}` : r && r.state === 'waiting' ? `waiting: ${r.after}` : 'started'}`);   // 主开发 r10129 (s2) / r10206: the hub's own line made from the reply's own words (a disk wait, a stop's, its values' or storage's)
      if (r && r.error) tellUndone(r.error);
    });
  }
  /** round 10: A CUT WALK OF THE PARK'S OR THE STOP'S OWN CLEAR IS SAID AT ONCE — never only when someone presses start (round 9
   *  stamped it silently; the base said it): a parked service by the doubt's door (its journal line, ONE For-you notice — a later
   *  start says nothing twice), a stopped one by the person's word (_stopDoubt: said, the hold ended) */
  _cutSaid(job, run) {
    if (!this._cutOf(run)) return;
    if (job.state === 'failed') { this._doubtBlocks(job, run, 'parked'); return; }
    return this._stopDoubt(job, run);
  }

  // ── sweeps ──────────────────────────────────────────────────────────────
  // ONE JUDGE PER RUN END (lane jobs-memory-bound, acceptance round 5): a pass may await (the reaps it retries) and the 5 s tick
  // has no say over it — a tick that finds a pass in flight SKIPS it (said once, past three skips) and answers with that pass;
  // round 4's overlapping passes judged ONE ended run once per tick of a busy threadpool (oomEnds 2: a service parked «out of
  // memory twice» after a single OOM, two park notices). Round 6: a pass's wall time is ONE bounded read — a run is judged
  // first and its reap goes on beside it, the deferred reaps are retried AT ONCE (round 5 awaited each scope in series: K
  // hung scopes held a pass 2K s and every job behind them)
  _sweep() {
    if (this._sweepRun) {
      if (++this._sweepSkips === 4) this.d.log(`[jobs] the sweep has run ${Math.round((now() - this._sweepAt) / 1000)} s — its ticks skip until it ends`);
      return this._sweepRun;
    }
    this._sweepAt = now(); this._sweepSkips = 0;
    const pass = this._sweepRun = this._sweepPass().finally(() => { if (this._sweepRun === pass) this._sweepRun = null; });
    return pass;
  }
  async _sweepPass() {
    if (this.readOnly) return;
    this._passNo = (this._passNo || 0) + 1;   // row B-1ec1 slice B follow (主开发 r14450 R1): the pass's own number — an answer it asked serves its own judges (_wrapperAtAsk)
    // 主开发 r14210 (round 336, THE ROOT): THE PASS CAN WAIT — every live run's process record it reads is asked and AWAITED first (the
    // promise form, the line's own bound), then the bound record of each run whose stamp answered; the pass judges on answers, never on
    // «not read yet» (one pass judges an end, as before). Only records not yet kept are awaited: a pass over kept records awaits nothing
    let met = false;   // r14222 (smaller); row B-1ec1 slice B follow (主开发 r14450 R6 b): a folder that met the read's bound is awaited no more this pass — its second phase neither
    { const live = [...this.jobs.values()].filter((j) => ['up', 'starting', 'awaiting-user'].includes(j.state) && !(this._setAside && this._setAside.has(j))).map((j) => [j, j.runs && j.runs[j.runs.length - 1]]).filter(([j, r]) => r && !r.endedAt && !(this._stampHolds && this._stampHolds.has(path.join(this._ctlDir(j, r.startedAt), 'pid.json'))) && !r._lateLift && !(this._lateDoors && this._lateDoors.has(r)));   // row B-1ec1 slice C: a run its late door judges is not this pass's
      const w1 = this._recAwait(live.map(([j, r]) => [j, r, 'pid.json'])), a1 = w1 ? await w1 : []; if (this.readOnly || this._unreadStopped) return;   // 主开发 r14222 c: a pass resumed after the engine stopped judges nothing
      met = a1.some((x) => x && (x.code === 'ETIMEDOUT' || x.code === 'EWAITED'));   // r14222 (smaller): a folder that met the read's bound is not awaited a second time this pass
      const w2 = met ? null : this._recAwait(live.filter(([, r]) => r._rec && r._rec['pid.json'] && r._rec['pid.json'].state === 'data').map(([j, r]) => [j, r, 'bound.json'])); if (w2) { await w2; if (this.readOnly || this._unreadStopped) return; }
      // row B-1ec1 slice B (主开发 r14412): the STOPPING record of each live run this pass may signal (a stop to honour, a time limit due,
      // an until-marker's owed end) asked afresh and awaited before its judges — never kept, so never «not read yet» at its signal. Slice B's
      // follow (主开发 r14450 R6 a): an until-marker only once it was hit and its signal is owed (its grace's own end reads them itself: R3 b)
      const signals = (j, r) => (j._stopRequested && !j._termAt) || (j.kind === 'task' && j.timeoutMs && !j._timedOut && spawnOf(r) > 0 && now() - spawnOf(r) > j.timeoutMs) || (!!j._untilHit && !!r._untilTermOwed);
      const w3 = met ? null : this._recAwait(live.filter(([j, r]) => signals(j, r)).map(([j, r]) => [j, r, 'stopping.json']), { fresh: true }); if (w3) { await w3; if (this.readOnly || this._unreadStopped) return; } }
    let goneOwed = null;   // row B-1ec1 slice B: the runs this pass found gone whose exit record is not answered after the proof (judged after the loop)
      if (this._collapseOwed) { try { const wc = this._collapseReady(); if (wc) { await wc; if (this.readOnly || this._unreadStopped) return; } this._collapseOwed = this._collapseOld(); } catch (e) { this._collapseOwed = false; this.d.log('[jobs] the collapse of old cron children failed (not tried again in this life):', (e && e.message) || e); } }   // 主开发 r14283: the collapse of old cron children, at the first pass on its awaited read; r14284 B, D: a throw is said and the pass goes on; owed while a record is not answered
      if (now() - (this._lastArchiveSweep || 0) >= ARCHIVE_SWEEP_MS || this._archiveLeft) { this._archiveAsked = true; { const w0 = this.archiveRead(); if (w0) { await w0; if (this.readOnly || this._unreadStopped) return; } }   // row B-1ec1 slice C (r14702 (2)): the sweep's own archive turn asks the archive (again, when held) and awaits it inside the line's bound
        try { const wa = this.archiveReady({ now: now() }); this._archiveLeft = false; if (wa) { const r = await wa; if (this.readOnly || this._unreadStopped) return; this._archiveLeft = !!(r && r.left); } } catch (e) { this._archiveLeft = false; this.d.log('[jobs] the archive\'s pre-read failed:', (e && e.message) || e); } }   // r14247: the archive's records answered before its sweep; 主开发 r14284 A, B: one chunk a pass — the archive stays due while records are left to ask; a throw is said, the pass goes on
    // 主开发 r12779 B1: WHERE THERE IS NO PROCESS FILE SYSTEM, ONE LISTING THIS PASS, asked as a child and awaited, FIRST — the archive
    // sweep, the late look and every run's judge below read it alone (no child a record); on a procfs nothing is asked, nothing awaited
    // (asked only when the pass has a process to judge: a run in a live state, a record set aside, a late look, the archive's turn)
    const archiveDue = now() - this._lastArchiveSweep >= ARCHIVE_SWEEP_MS || !!this._archiveAsked; this._archiveAsked = false;   // 主开发 r14284 A: a pass whose pre-read asked sweeps what it answered
    const L = this._listingRoad() && (archiveDue || (this._removedStops && this._removedStops.size) || (this._setAside && this._setAside.size) || (this._lateStarts && this._lateStarts.size) || [...this.jobs.values()].some((j) => ['up', 'starting', 'awaiting-user'].includes(j.state))) ? await this._passListing() : undefined;
    if (L) {
      if (this.readOnly || this._unreadStopped) return;
    }
    this._liftSetAside(L);   // B2: the boot's set-aside records, judged at an answer through the boot's own door (on a process file system: at every pass)
    this._lateDoorsAgain();   // row B-1ec1 slice C: what a late door still owes, lifted again (one lift in flight a record)
    try { this._removedStopsAgain(L); } catch (err) { this.d.log(`[jobs] the owed stops of removed jobs could not be tried (${(err && (err.code || err.name)) || 'an error'})`); }   // 主开发 r15427: a job removed with its stop whose signal did not go; r15508 (h): a throw there never ends the pass
    // t3 (C3): a probe that FAILED is asked again by this pass while a job waits for it (at most once a minute, one out at a time)
    if (this._listingRoad() && this._idFailedAt && !this._idProbe && now() - this._idFailedAt >= (this.d.identityRetryMs || ID_RETRY_MS) && [...this.jobs.values()].some((j) => j.state === 'waiting' && j.waitFor === 'identity')) this._identityAnswer();
    // the archive cadence rides THIS tick (rule 5: no second timer)
    if (archiveDue) {
      try { this.archiveSweep({ why: 'tick', listing: L }); } catch (e) { this.d.log('[jobs] archive sweep failed:', e.message); }
    }
    try { await this._lateSweep(L); } catch (e) { this.d.log('[jobs] the late-start look failed:', e.message); }   // B-91aa's remainder
    try { this._lastLinesOwed(); } catch (e) { this.d.log('[jobs] the owed last lines\' look failed:', e.message); }   // 主开发 r11096 R3: a last line never read is asked again (it never waits: the pass goes on)
    for (const job of this.jobs.values()) {
      if (!['up', 'starting', 'awaiting-user'].includes(job.state)) continue;
      if (this._setAside && this._setAside.has(job)) continue;   // r12779 B2: set aside at the boot — judged at a listing's answer alone
      const run = job.runs && job.runs[job.runs.length - 1];
      if (run && (run._lateLift || (this._lateDoors && this._lateDoors.has(run)))) continue;   // row B-1ec1 slice C (主开发 r14702 (5)): its late door judges it — never two judges of one run
      // the stamp unit (r5291's should): a run the boot HOLDS is judged at the hold's lift alone — the tick reads nothing of it on the
      // loop beside the hold's own off-loop read (it read the record at the base: a tick that won ended the run by its own road)
      if (run && !run.endedAt && this._stampHolds && this._stampHolds.has(path.join(this._ctlDir(job, run.startedAt), 'pid.json'))) continue;
      const stamp = this._readStamp(job);
      if (stamp && job.state === 'starting') { job.state = 'up'; this._touch(job); }
      if (stamp && run) run._stamped = true;   // B-91aa's remainder: its wrapper's stamp seen — the bounded look never judges this run again (a later unreadable read is no «never wrote»)
      // B-91aa's remainder — THE BOUNDED LOOK (r4591 (3)): a run whose wrapper wrote NO pid record within START_LOOK_MS of its start (an
      // exec that failed late, a wrapper that died before its first act) is a FAILED START, said — the release left it «up» with no
      // process until the next restart. A start still waiting for the starter's answer is that answer's (its own bound)
      if (!stamp && run && !run.endedAt && !run._stamped && run.ask && run.ask !== 'asked' && spawnOf(run) > 0 && now() - spawnOf(run) > (this.d.startLookMs || START_LOOK_MS) && this._noPidFile(job, run) && !this._hubIsMain(job, run)) {
        this._failedStart(job, run, run.trigger || 'its start', `its wrapper wrote no pid record within ${boundWords(this.d.startLookMs || START_LOOK_MS)} of its start — no process of it is held`);
        this._lateLook(job, run);
        continue;
      }
      if (stamp && run && !run.memoryBound) { const b = this._ctlJson(job, run, 'bound.json'); if (b) { this._adoptBound(run, b); this._touch(job); } } // lane jobs-memory-bound
      // a stop that raced the wrapper's first act (no pid stamp yet ⇒ nothing
      // to kill) is honored HERE once the stamp exists — without this, a stop
      // in a job's first few hundred ms silently no-opped (2.350.0 gate catch).
      // Round 5: honored AS the stop — its SIGTERM first, the kill step a grace later (a forced stop: at once); a stop whose
      // SIGTERM landed keeps its own clock — the tick killed a graceful job 0–5 s after the stop and the end said «in 10 s»
      if (stamp && job._stopRequested && this._liveOf(stamp, L, run) === true) {   // r12779 B1: unknown waits (the act road signals with its own read)
        const goes = job._stopForce && !this._owedRests(job, run);   // r15508 (g)
        if (goes) this._escalate(job, this._runScope(job, run), undefined, run); // round 4: on the cgroup rung, the scope
        else if (!job._stopForce && !job._termAt) { if (this._termRun(job, run, null, true) && !this._termOwes(run)) job._termAt = now(); } // its kill step: THE LADDER below (主开发 r15427: no clock for a signal owed)
      }
      // B-2c5c unit 2: a run whose MAIN IS THIS HUB (proven at this boot) whose wrapper was killed has NOT ended — its main is this
      // process, which runs: never judged ended, never restarted beside itself (said once)
      const live = stamp ? this._liveOf(stamp, L, run) : false;   // r12779 B1: from this pass's listing where there is no procfs (null: UNKNOWN)
      if (live === null) this._keptUnknown(job, run);   // KEPT: never finalized, never started again beside itself — said once a run
      if (live === null && run && run._unknownWhy !== 'newer' && (run._termOwed || (job._stopRequested && !job._termAt))) this._termOwe(job, run, { why: this._listingRoad() ? 'list' : 'unread', pass: true, ...(run._termOwed && !job._stopRequested ? { cause: run._termOwed.cause } : {}) });   // 主开发 r15478: a stop owed (or accepted before its stamp) met by one more silent look: counted, its row says it
      const gone = !!stamp && live === false;   // B-f276 (s1126): asked ONCE a tick (the release asked it twice, below)
      if (gone && run) run._goneProven = true;   // row B-1ec1 slice B: ITS WRAPPER PROVEN GONE — an exit record asked from here on is kept (_recRead); a mark, never a time (主开发 r15624)
      if (gone && L && L.rows && run) run._endProven = true;   // r12854 R5: an end a listing judged is PROVEN (the restart ladder reads nothing again)
      const exA = gone && run ? this._exitAnswer(job, run, 'sweep') : null;   // a gone wrapper's record — HELD judges nothing
      if (exA && exA.state === 'held') continue;
      if (gone && run && exA && (this._exitOwed(run, exA) || this._endWaitsWrapperAt(job, run, exA))) { (goneOwed || (goneOwed = [])).push([job, run, stamp]); continue; }   // row B-1ec1 slice B: its exit record not answered AFTER its wrapper's proof (or the wrapper file's time not answered) — judged after the loop, on that answer
      if (gone) { this._judgeGone(job, run, stamp, exA); continue; }
      if (stamp) this._listenRead(job, stamp); // lane artifacts-services: the port it serves (async, ≤ 1 read / job / 30 s)
      // timeout — its SIGTERM and its words once per run (round 6: the kill step bound to it)
      if (job.kind === 'task' && job.timeoutMs && run && !run.endedAt && !job._timedOut && !run._limitRefused && spawnOf(run) > 0 && now() - spawnOf(run) > job.timeoutMs) {   // 主开发 r9665 (line 5): from its SPAWN
        // B-2c5c: THE MAIN DOOR — no grace, no kill step; its readers' should: a REFUSED limit marks the RUN (asked once), never the
        // job's «timed out» (its end would read «timeout» for a limit that never acted)
        const hm = this._hubIsMain(job, run, { act: true });
        if (hm) { if (hm !== 'unread') run._limitRefused = true; else if (!job._stopRequested) this._termOwe(job, run, { why: this._doorWhy(run), cause: 'limit', pass: true }); this._hubMainRefusal(job, run, 'its time limit', hm === 'unread'); }   // 主开发 r13946 M1: «not read» never latches — the limit is tried again (paced, M2); r15478: and says so on the run, in its own word, for as long as it stands
        else { job._timedOut = true; this._termDue(job, run, true); }
      }
      // THE LADDER (round 7) — a run SIGTERMed by a stop, a timeout or an until-marker: EVERY TICK while THAT run lives, a kill
      // step after its SIGTERM, _escalate — its scope (once), then a wrapper still there WEDGE_MS later with its group. Round 6
      // armed the timeout's step ONCE: a wrapper wedged after its scope's kill was never killed and the task showed «up» for
      // ever past its own time limit (the stop survived only because its branch escalated every tick)
      if (stamp && job._termAt && !job._stopForce && !(run && run._termPending) && this._runLive(job, run)) {   // r9287 (d): never before its pending signal
        const scope = this._runScope(job, run);
        if (now() - job._termAt >= this._killStepMs(scope)) this._escalate(job, scope, this._graceWords(), run);
      }
      // untilOutput: incremental literal scan, bounded per tick
      if (job.kind === 'task' && job.untilOutput && run && !job._untilHit && !run._untilRefused) { if (run._untilOwed) this._untilHitDoor(job, run); else this._untilScan(job, run); }
      if (run && run._untilTermOwed && job._untilHit && this._runLive(job, run)) {   // r13954 (a should): the grace ENDED at an unread door — only its end is asked again, never a second «hit» nor a new grace
        const hm = this._hubIsMain(job, run, { act: true });
        if (hm === 'unread') { this._termOwe(job, run, { why: this._doorWhy(run), pass: true }); this._hubMainRefusal(job, run, 'its until-marker', true); }
        else { delete run._untilTermOwed; if (hm) this._hubMainRefusal(job, run, 'its until-marker'); else this._termDue(job, run, true); }
      }   // 主开发 r13946 M1: a marker seen at an unread door is tried again, never scanned for again   // B-2c5c: a refused marker stops the scan (its fresh read: 64 KB of the hub's own log a tick)
      // panel timeout
      const p = job.interaction && job.interaction.pending;
      if (p && p.timeoutS && now() - p.postedAt > p.timeoutS * 1000) {
        job.interaction.answers = job.interaction.answers || [];
        job.interaction.answers.push({ expired: true, version: p.version, ts: now() });
        job.interaction.pending = null;
        if (job.state === 'awaiting-user') job.state = 'up';
        this._resolveAns(job);
        try { this.d.resolveJobAsk && this.d.resolveJobAsk(job.id); } catch { } // expired ask is moot — clear its inbox entry too
        this._touch(job, { what: 'interaction panel expired unanswered', verb: 'answers' });
      }
    }
    // row B-1ec1 slice B (主开发 r14412): THE PASS CAN WAIT — the exit records owed (asked after each wrapper's proof, afresh) and the wrapper
    // file's time awaited, then each end judged on its answer; still not answered: judged by a later pass, never «no exit record»
    if (goneOwed) {
      const wx = met ? null : this._recAwait(goneOwed.map(([j, r]) => [j, r, 'exit.json']), { fresh: true }); if (wx) { const ax = await wx; met = ax.some((x) => x && (x.code === 'ETIMEDOUT' || x.code === 'EWAITED')); }   // slice B's follow (主开发 r14450 R6 b): once one bound was met this pass its later awaits are skipped (a later pass asks)
      const wt = !met && goneOwed.some(([j, r]) => { const a = this._exitAnswer(j, r, 'sweep'); return this._endWaitsWrapperAt(j, r, a); }) ? this._wrapperAtAsk() : null; if (wt) await wt;
      if (this.readOnly || this._unreadStopped) return;
      for (const [j, r, st] of goneOwed) {
        if (this.jobs.get(j.id) !== j || r.endedAt) continue;
        const exA = this._exitAnswer(j, r, 'sweep');
        if (recWaits(r._rec && r._rec['exit.json'])) this._exitUnreadOnce(j, r, r._rec['exit.json']);   // slice B's follow (主开发 r14450 R8): its end record did not answer — said once a run
        if (!exA || exA.state === 'held' || this._exitOwed(r, exA) || this._endWaitsWrapperAt(j, r, exA)) continue;
        this._judgeGone(j, r, st, exA);
      }
    }
    // the reaps that did not finish (round 6: the boot's, the sweep's, a start's): their runs were judged; what their scopes still
    // hold never runs on — retried at once (a pass waits ONE bounded read), REAP_TRIES times, then said once and dropped
    await Promise.allSettled([...this._reapLater].map(async ([r, e]) => {
      if (await this._reapScope(e.job, r)) return;
      if (this._unreadAhead(e.job, r)) return;   // 主开发 r9134: an unread list waits out its bound uncounted — never dropped before its blind kill had its tries
      if (this._exitAhead(r)) return;   // row B-1ec1 slice B follow (主开发 r14450 R2, r14484 (1)): a reap that waits for its exit record is UNKNOWN, not a failed try — uncounted, never dropped on «not read» (its scope was never read); the gate of one word
      const tries = this.d.reapTries || REAP_TRIES; // a suite's seam
      if (++e.tries < tries || this._reapLater.get(r) !== e) return;
      this._reapLater.delete(r);
      const what = this._reapDropWords(r, this._runScope(e.job, r), tries); // round 7: why it did not finish — the last attempt's
      delete r._scopeOwed; delete r._owedHow;   // r9178: a hand-over dropped — its record keeps what it said (not proven)
      if (what) { this.d.log(`[jobs] ${e.job.id} ${what}`); this._touch(e.job, { what }); }
    }));
    this._serviceDoor();
  }
  // ── SERVICES (lane artifacts-services): a job that LISTENS is a deliverable of its owner conversation ──
  /** The job's pid tree → the TCP ports it listens on (src/proc-listen.js: async, bounded, no exec), on THIS tick, at
   *  most once per job per LISTEN_READ_MS. `job.listen` = {port, firstAt, at} — persisted, so a stopped job's row
   *  still names its last address; the lowest port is the row's (a moved port patches it). */
  _listenRead(job, stamp) {
    if (job._listenBusy || now() - (job._listenAt || 0) < (this.d.listenReadMs ?? LISTEN_READ_MS)) return; // the deps knob = a fast suite's seam only
    job._listenBusy = true; job._listenAt = now();
    const PL = require('./proc-listen.js');
    PL.pidTree(stamp.pid).then((pids) => PL.listenPortsOf(pids)).then((ports) => {
      const port = ports[0] || 0;
      if (!port || (job.listen && job.listen.port === port)) return;
      const t = now();
      job.listen = { port, firstAt: (job.listen && job.listen.firstAt) || t, at: t };
      this._dirty = true;
      this._serviceDoor(); // the row is born / patched the moment the read lands, not a tick later
    }).catch(() => { }).finally(() => { job._listenBusy = false; });
  }
  /** The registry's door (src/server/artifact-registry.js noteService): a service row's facts moved — born, port
   *  moved, stopped, started again. No I/O: a signature per job, compared on the tick. */
  _serviceDoor() {
    if (typeof this.d.onService !== 'function') return;
    for (const job of this.jobs.values()) {
      if (!job.listen) continue;
      const sig = `${['up', 'starting', 'awaiting-user'].includes(job.state) ? 'r' : 's'}:${job.listen.port}`;
      if (job._svcSig === sig) continue;
      job._svcSig = sig;
      try { this.d.onService(job); } catch (e) { this.d.log('[jobs] service door failed:', e.message); }
    }
  }
  _untilScan(job, run) {
    // 主开发 r11030 (1): THE WAIT's UNTIL-CURSOR READ LEAVES THE LOOP — the tick asks, the read runs by the asynchronous calls through
    // the job's bounded line (_logAsk, r11096 R1: answered «not read» at its bound on a stalled disk, never a second read behind one
    // that has not returned) and its answer is judged when it lands; ONE read a run in flight (a tick that finds it asks nothing more)
    if (run._untilReading) return;
    run._untilReading = true;
    const logPath = path.join(this._ctlDir(job, run.startedAt), 'current.log');
    const from = job._untilCursor || 0, clear0 = clearMarkOf(job);
    this._logAsk(job, () => this._logWindow(logPath, { from, max: 65536 })).then((r) => {
      run._untilReading = false;
      // (d) the run ENDED, another run began, the marker was met or the engine ended while it read: the answer is that run's past —
      // nothing of it is judged (the run's end is the sweep's, said once with its last lines). r11096 MUST A: a CLEAR that landed while
      // it was out drops it — nothing read before a clear is kept after it (no cursor moved, no carry kept; the next tick reads again)
      if (this._unreadStopped || this.jobs.get(job.id) !== job || !this._runLive(job, run) || job._untilHit || run._untilRefused || (job._untilCursor || 0) !== from || clearMarkOf(job) !== clear0) return;
      // (b) NOT READ IS NEVER «no new lines»: a read that failed, changed twice or was not answered within its bound is SAID on the
      // job's journal, once a spell, and the next tick reads from the same cursor
      if (!r.ok) { if (!run._untilUnreadSaid) { run._untilUnreadSaid = true; this._touch(job, { what: `its until-marker scan: ${r.words} — read again at the next tick` }); } return; }
      run._untilUnreadSaid = false;
      if (r.rotated) { job._untilCursor = 0; job._untilCarry = ''; return; }   // a log shorter than the cursor: read from its head next tick
      this._untilSeen(job, run, r.buf, wholeCharEnd(r.buf, r.got), from);   // r11096 R6: never a cursor inside a character
    }, () => { run._untilReading = false; }).catch((e) => {   // r11096 R7: a throw inside the judgement is SAID, never left to the process
      run._untilReading = false;
      try { this.d.log(`[jobs] ${job.id}: its until-marker scan failed (${(e && e.message) || e}) — read again at the next tick`); } catch { }
    });
  }
  /** the until scan's judgement of one window read (r7308: the cursor moves by the bytes READ and only those are searched — a zero
   *  count moves nothing; the next tick reads them) */
  _untilSeen(job, run, buf, got, from) {
    try {
      if (!got) return;
      job._untilCursor = from + got;
      // literal substring on capped-length text (no agent regex on the main loop). THE UNTERMINATED LAST LINE IS CARRIED into the next
      // read (stage L3's settle round, 主开发 r2600 / round wtlm3ig4w): a marker a read boundary — a tick's byte budget, or the log
      // masker's settle holding a line's last characters back — cut in two fires when its line completes
      const lines = ((job._untilCarry || '') + buf.toString('utf-8', 0, got)).split('\n');
      job._untilCarry = lines[lines.length - 1].slice(-4096);
      if (lines.some((l) => l.slice(0, 4096).includes(job.untilOutput))) {
        run._untilOwed = true; this._untilHitDoor(job, run); return;   // 主开发 r13946 M1: the door, then the hit — or owed while «not read»
      }
    } catch { }
  }
  /** 主开发 r13946 M1: THE UNTIL-MARKER's DOOR, for a marker seen (run._untilOwed). The hub's own run: refused, the scan stops (latched).
   *  «Not read»: refused by name, the marker stays OWED and is tried again at the next pass (paced, M2) — never lost, never latched */
  _untilHitDoor(job, run) {
    try {
      {
        const hm = this._hubIsMain(job, run, { act: true });
        if (hm === 'unread') { this._termOwe(job, run, { why: this._doorWhy(run), cause: 'until', pass: true }); this._hubMainRefusal(job, run, 'its until-marker', true); return; }
        delete run._untilOwed;
        if (run._termOwed && run._termOwed.cause === 'until') { delete run._termOwed; this._touch(job); }   // its grace begins now: nothing is owed until that ends
        if (hm) { run._untilRefused = true; this._hubMainRefusal(job, run, 'its until-marker'); return; }   // B-2c5c: THE MAIN DOOR — never said «completing», never marked hit (its end would read «until-output»); the run marked: no scan again
        job._untilHit = true;
        this._event(job, 'until-marker hit — completing after grace');
        const grace = Number(process.env.VIBESPACE_JOBS_GRACE_MS) || 30_000; // env knob: tests shrink the until-grace
        const steps = job._killSteps || (job._killSteps = new Set()); // round 6: bound to ITS run — a new run disarms it (_spawn)
        const end = () => { if (!this._runLive(job, run) || this._unreadStopped || this.readOnly) return; const hm = this._hubIsMain(job, run, { act: true }); if (hm === 'unread') { run._untilTermOwed = true; this._termOwe(job, run, { why: this._doorWhy(run) }); this._hubMainRefusal(job, run, 'its until-marker', true); return; } if (hm) { this._hubMainRefusal(job, run, 'its until-marker'); return; } this._termDue(job, run); };   // 主开发 r13946 M1: «not read» leaves the completion owed (the next pass's door)
        const t = setTimeout(() => { steps.delete(t); if (!this._runLive(job, run)) return; const w = this.pressReady(job); if (w) w.then(end, end); else end(); }, grace);   // row B-1ec1 slice B follow (主开发 r14450 R3 b): its end goes by a press's road — the run's records answered first (inside their bound), never a stopping record one pass old (a drain begun since: its group would hear the signal twice)
        t.unref?.(); steps.add(t);
      }
    } catch { }
  }
  async _cronTick() {
    // ONE TICK AT A TIME: whatever a tick waits for (a run's record, a listing, a slot's landing) is awaited and never holds the loop (row B-574d), and a tick
    // that finds one waiting does nothing (the next comes in thirty seconds). Behind each wait the engine may have ended: nothing is fired then
    if (this.readOnly || this._tickWaits) return;
    const ended = () => this.readOnly || this._unreadStopped, wait = async (p) => { this._tickWaits = true; try { return await p; } finally { this._tickWaits = false; } };
    // the census cure ((b)): a fired slot not on disk HOLDS the next fires (a slot fired twice is money): this tick lands it first,
    // and fires nothing while the disk does not hold it (a kill would re-fire every slot fired over a store that never landed)
    const slotLanded = async () => { const L = await wait(this._onDiskAwaited(this.file, 'a held schedule\'s slot')); if (ended()) return false; if (!L.ok) { this._heldDue(L.why); return false; } this._cronHeld = null; return true; };   // B-8228: a due fire's wait is SAID
    if (this._cronHeld && !(await slotLanded())) return;
    let owedLanding = false;   // B-8228: a catch-up fired this tick, its slot not yet landed (one flush after the loop)
    // A REMINDER LEAVES BEHIND ITS SLOT: said before the slot it was fired for is on the disk, a kill in between says it twice (each a billed turn). `tells`: what this tick
    // has to say, handed to that landing by `ride` right after the save, and said there once, whenever that is. Where that landing does not come (主开发 r17825), its next time
    // is moved already and no later tick would name it: the wait that heard the no says that it waits (`notLanded`)
    const tells = [], waiting = new Set(), ride = () => { for (const t of tells.splice(0)) { waiting.add(t); this._ride(this.file, 'a reminder', () => { waiting.delete(t); t.say(); }); } };
    const notLanded = (why) => { this._cronHeld = why || 'not on disk'; this._heldDue(why, [...waiting].filter((t) => !t.gone())); };
    // r12779 B1: where there is no procfs, a tick that may fire asks ONE listing first (the fire's check of the previous run reads it)
    const mayFire = (j) => j.kind === 'cron' && j.desiredUp && j.nextFireAt != null && (now() >= j.nextFireAt || (j.missedSlot && this._catchUpOwed && this._catchUpOwed.has(j.id)));
    // 主开发 r14210 should 3: a fire's check of its previous run reads that run's process record — asked and AWAITED first (the promise form,
    // the line's own bound): «not read yet» never skips a fire; the guards are read again after the wait
    { const kids = [...this.jobs.values()].filter(mayFire).map((j) => [...this.jobs.values()].find((x) => x.cronParent === j.id)).filter((k) => k && ['up', 'starting', 'awaiting-user'].includes(k.state)).map((k) => [k, k.runs && k.runs[k.runs.length - 1], 'pid.json']).filter(([, r]) => r && !r.endedAt);
      const w = this._recAwait(kids);
      if (w) { await wait(w); if (ended() || (this._cronHeld && !(await slotLanded()))) return; } }
    let PL;   // (PL: the loop below has an L of its own, the slot's landing)
    if (this._listingRoad() && [...this.jobs.values()].some(mayFire)) {
      // r12854 R3 (b): after the listing the guards read before it are read AGAIN (the engine, the held slot); each slot's due state is read in the loop
      PL = await wait(this._passListing());
      if (ended() || (this._cronHeld && !(await slotLanded()))) return;
    }
    for (const job of this.jobs.values()) {
      if (job.kind !== 'cron' || !job.desiredUp) continue;
      const slot0 = job.nextFireAt;   // B-8228: the slot this tick is about (a throw after it moved still names this one)
      try {
        if (job.nextFireAt == null) {
          // B-f576: a one-time schedule whose time is past gets none. One that still reads «scheduled» (a start the release took) is MISSED, said on its row
          const over = !!oneTimeOver(job);
          if (over && job.state !== 'scheduled') continue;   // it fired: done
          if (over) { job.state = 'missed'; job.desiredUp = false; this._touch(job, { what: 'its one time has passed: it will not run — schedule it anew with a time to come if it still matters', alarm: true }); }
          else job.nextFireAt = M.nextFire(job.schedule, now());
          this._dirty = true; continue;
        }
        // B-8228: A SLOT SKIPPED WHILE THE LAST HUB RAN is caught up ONCE at this start (_catchUpSkipped); a fired catch-up's slot
        // lands with the start's ONE flush after the loop (the census cure (b): a slot fired twice is money; a spawn lands its own
        // intent first, with the slot's drop in the same file), and a regular slot due now or within minutes is this start's one fire
        if (job.missedSlot && this._catchUpOwed && this._catchUpOwed.delete(job.id)) {
          const c = this._catchUpSkipped(job, PL, tells);
          if (c === 'fired') owedLanding = true;
          if (c !== 'due') continue;
        }
        if (now() < job.nextFireAt) continue;
        const missedByMs = now() - job.nextFireAt;
        const isCatchUp = missedByMs > 120_000;
        if (isCatchUp && (job.catchUp || 'once') === 'none') {
          if (job.schedule.at) {
            // terminal: park the record so the next tick doesn't re-enter this
            // branch forever (2.344.1 review catch — nextFireAt stayed in the
            // past, so the owner notify re-fired every dedupe window)
            job.state = 'missed'; job.desiredUp = false; job.nextFireAt = null;
            this._touch(job, { what: 'missed its {at} time while the server was down', alarm: true });
            // the moved2 census (its jobs pass): the notices RIDE the parked record's landing — a kill first re-judges it, never says it twice
            this._save();
            this._ride(this.file, 'a missed one-shot parked', () => {
              this._forYou(job, M.forYouCopy(job, 'missed'));
              this._notifyOwner(job, { what: 'MISSED its scheduled {at} time (server was down) — reschedule if it still matters', wake: 'missed' });
            });
            continue;
          }
        }
        this._fireCron(job, isCatchUp ? 'boot' : 'cron', PL, tells);   // 主开发 r12818 c3: no fire throws «not on disk» since the jobs door (a start waits on nothing) — its dead catch went, as the wiring's 503 branch did (s4)
        job.nextFireAt = job.schedule.at ? null : M.nextFire(job.schedule, now(), undefined, job.nextFireAt); // lane int361: the slot it fired for — a fall-back's repeated time never fires twice
        if (job.schedule.at) { job.state = 'done'; }
        this._touch(job);
        // the moved2 census (its jobs pass): the slot it fired for is ON DISK before the next fire, never paced (its landing awaited, bounded):
        // the fire cannot ride (a spawn waits on its own intent). What is due is read anew for each job behind it: one stopped meanwhile is not fired
        this._save(); ride(); const L = await wait(this._onDiskAwaited(this.file, 'a schedule\'s next time'));
        if (ended()) return;
        if (!L.ok) { notLanded(L.why); return; }   // the census cure ((b)): the next fires wait for this slot
        owedLanding = false;   // B-8228: this landing carried the start's catch-ups too (one file)
      } catch (e) {
        this.d.log(`[jobs] cron fire failed for ${job.id}:`, e.message);
        try { this._cronNotDelivered(job, 'failed', `its fire due at ${clockOf(slot0)} failed — ${e.message} (the next tick tries it again; a VibeSpace restart before it is delivered catches it up once)`, { slotAt: slot0, catchUp: true, journal: false, alarm: true, belt: true }); } catch { }   // B-8228: its owner hears it too
      }
    }
    // B-8228 (the round's should): the start's catch-ups land by ONE write, never one each
    if (owedLanding || tells.length) { this._save(); ride(); const L = await wait(this._onDiskAwaited(this.file, 'the start\'s catch-ups')); if (!L.ok && !ended()) notLanded(L.why); }
  }
  /** B-8228 (lane bl-jobs, agent feedback fb-08aa56bc8c: a daily reminder lost on a running hub, no line at its minute, no catch-up
   *  at the next start): A DUE FIRE THAT IS NOT DELIVERED IS SAID — never silent. ONCE A DAY per job and cause (round r5814, MUST 1: a
   *  person is told of a loss once, not at its every return — a delivered fire does not end it; the rest are COUNTED on the job's own
   *  record, `skipSaid`, and the next notice names how many; a Stop or a start again of the job begins it anew): in the journal, as
   *  the job's event (`alarm` only for a fire that FAILED; a skip the job's own setting asks for — one run at a time — is a plain fact)
   *  and, `tell`, to its owner — a notice that NEVER STARTS A TURN (MUST 2: `noWake` — it joins a turn already running, else it waits in
   *  the stash and is read at the conversation's next turn; no ended conversation is resumed for it). `belt`: the words carry text the
   *  hub did not write (an error's), belted for a subscriber. `catchUp`: the slot counts as missed for the next start (_slotMissed) */
  _cronNotDelivered(job, cause, what, { slotAt = job.nextFireAt, catchUp = false, tell = true, alarm = false, journal = true, belt = false } = {}) {
    const marked = catchUp && this._slotMissed(job, slotAt, cause);
    const said = job.skipSaid || (job.skipSaid = {}), st = said[cause];
    if (st && Number.isFinite(st.at) && now() >= st.at && now() - st.at < LOSS_SAY_MS) {   // said within the day: counted, once a slot
      const counted = st.slot !== slotAt;
      if (counted) { st.n = (Number(st.n) || 1) + 1; st.slot = slotAt; }
      if (counted || marked) this._touch(job);   // r5935: the count is the record's (no write of its own: the next save carries it)
      return false;
    }
    const more = st && Number(st.n) > 1 ? ` — ${Number(st.n) - 1} more since its last notice ${this._hum(now() - st.at)} ago, counted on the job` : '';
    said[cause] = { at: now(), n: 1, slot: slotAt };
    const words = what + more;
    if (journal) this.d.log(`[jobs] ${job.id} ${words}`);
    if (alarm) this._touch(job, { what: words, alarm: true });   // a fire that FAILED: the alarm, as a missed time
    else this._touch(job, { what: words });   // a skip by the job's own setting, a fire that waits (held) or was folded: a plain fact
    if (tell) this._notifyOwner(job, { what: words, noWake: true, ...(belt ? { agentWhat: true } : {}) });
    return true;   // said (the caller may tell it itself: the held slot's one notice a conversation)
  }
  /** B-8228: A SLOT SKIPPED WHILE THE HUB RUNS counts as MISSED for the next start's catch-up (catchUp once; none: not kept; a
   *  one-time schedule's skip is said by its own road) — ONE slot kept, the last; a delivered fire drops it (it covers the stretch,
   *  as the release's catch-up of a down stretch is one fire). The catch-up's own fire never marks again (once a start). → changed */
  _slotMissed(job, at, cause) {
    if (job._catchingUp || (job.catchUp || 'once') === 'none' || (job.schedule && job.schedule.at) || !Number.isFinite(at)) return false;
    if (job.missedSlot && job.missedSlot.at === at && job.missedSlot.cause === cause) return false;
    job.missedSlot = { at, cause }; return true;
  }
  /** B-8228: a fire DELIVERED covers a skipped slot owed its catch-up (what its skips said stays: once a day, MUST 1) */
  _cronDelivered(job) { delete job.missedSlot; if (job._catchingUp) job._caughtUp = true; }
  /** 主开发 r7317 (5) / r8170 (7): A FIRE SKIPPED FOR ITS STORAGE, said on the CRON's own row — one alarm a stretch, the rest counted; it
   *  counts nothing, owes no catch-up (a fire refused at once, _fireCron; a fire's run that waited out the list's bound, _storageGate) */
  _storageSkipSaid(job, message) {
    if (!job._storageSkips) { job._storageSkips = 1; this._touch(job, { what: `fire skipped — ${message}`, alarm: true }); }
    else { job._storageSkips += 1; this._touch(job, { what: `fire skipped again (${job._storageSkips} in a row) — ${message}` }); }
    this._save();
  }
  /** B-8228: THE CATCH-UP OF A SKIPPED SLOT, once at a start → 'fired' (delivered: its slot lands with the start's one flush) | 'said'
   *  (not caught up, or not delivered — said by its own road) | 'due' (the regular slot is due now or within CATCH_UP_NEAR_MS: ITS
   *  fire is this start's one) */
  _catchUpSkipped(job, L, tells = null) {
    const ms = job.missedSlot; delete job.missedSlot;
    if (now() >= job.nextFireAt - CATCH_UP_NEAR_MS) { this._touch(job); return 'due'; }
    const why = SKIP_WHY[ms.cause] || ms.cause;
    if ((job.catchUp || 'once') === 'none') { this._touch(job, { what: `its fire skipped at ${clockOf(ms.at)} (${why}) is not caught up — its catch-up is none` }); return 'said'; }
    this._touch(job, { what: `catching up its fire skipped at ${clockOf(ms.at)} (${why}) — once, at this start` });
    job._catchingUp = ms;
    let fired = false;
    try { this._fireCron(job, 'boot', L, tells); fired = job._caughtUp === true; }
    catch (e) {
      this._cronNotDelivered(job, 'failed', `its catch-up of the fire skipped at ${clockOf(ms.at)} failed — ${e && e.message}`, { slotAt: ms.at, alarm: true, belt: true });   // 主开发 r12818 c3: the «not on disk» exception went (nothing throws it since the jobs door)
    } finally { delete job._catchingUp; delete job._caughtUp; }
    return fired ? 'fired' : 'said';
  }
  /** B-8228: THE HELD SLOT — a fired slot not on disk holds every schedule's next fire (the census cure (b)); each fire DUE meanwhile
   *  is said once a day: it waits, and fires once the record lands (the release's own catch-up, at the lift's tick). r5935: ONE notice
   *  a conversation for one hold — a hold with many due schedules of one owner would fill its stash past what its next turn carries
   *  inline (and the hand-over that carries the rest is a turn of its own): their journal lines and events are each job's, the owner's
   *  notice names them together BY ID, and goes to the owner only (a subscriber of one job reads that job's event, never the others).
   *  `tells` (主开发 r17825): not the fires that are due but the reminders that HAVE fired and wait for their slot's landing, the same way */
  _heldDue(why, tells = null) {
    const byOwner = new Map(), [one, then] = tells ? ['reminder', 'is said'] : ['fire', 'fires'];
    const due = tells ? tells.map((t) => [t.job, t.slot]) : [...this.jobs.values()].filter((job) => job.kind === 'cron' && job.desiredUp && job.nextFireAt != null && now() >= job.nextFireAt).map((job) => [job, job.nextFireAt]);
    for (const [job, slotAt] of due) {
      const what = `its ${one} due at ${dueOf(slotAt)} waits — the jobs record is not on disk yet (${why || 'not on disk'}); it ${then} once the record lands`;
      try { if (this._cronNotDelivered(job, 'held', what, { slotAt, tell: false })) { const cid = (job.owner && job.owner.conversation && job.owner.conversation.id) || ''; if (!byOwner.has(cid)) byOwner.set(cid, []); byOwner.get(cid).push({ job, what }); } } catch { }
    }
    for (const [, said] of byOwner) {
      try {
        if (said.length === 1) { this._notifyOwner(said[0].job, { what: said[0].what, noWake: true }); continue; }
        const names = said.slice(0, 8).map((x) => x.job.id).join(', ') + (said.length > 8 ? ` and ${said.length - 8} more` : '');   // by ID: a job's name in another job's notice would outlive that job's clear
        this._notifyOwner(said[0].job, { what: `the ${one}s of ${said.length} of your schedules due meanwhile wait — the jobs record is not on disk yet (${why || 'not on disk'}): ${names}; each ${then} once the record lands`, noWake: true, ownerOnly: true });
      } catch { }
    }
  }
  _fireCron(job, trigger, L, tells = null) {   // L: the tick's ONE listing (r12779 B1; none where there is no procfs: the previous run unknown) · `tells`: where a reminder waits for its slot's landing (_cronTick; none: said at once)
    const a = job.action || {};
    if (a.type === 'notify') {
      const key = (a.text || '').slice(0, 200);
      job._lastNotify = job._lastNotify || {};
      if (job._lastNotify.key === key && now() - job._lastNotify.ts < 6 * 3600e3) {   // dedupe window
        job._lastNotify.count = (job._lastNotify.count || 1) + 1;
        // B-8228: SAID once a stretch, in the journal and as its event — its owner already holds the same reminder (no second notice)
        this._cronNotDelivered(job, 'dedupe', `its fire due at ${clockOf((job._catchingUp || {}).at || job.nextFireAt)} was folded into the same reminder sent ${this._hum(now() - job._lastNotify.ts)} ago (a repeat within 6 h is not sent again)`, { tell: false });
        return;
      }
      job._lastNotify = { key, ts: now(), count: 1 };
      // USER-INBOX copy is OPT-IN (--notify-user; owner decision 2.363.1,
      // option A): a notify fire's text is usually the AGENT's own reminder
      // ("scan X, report if new") — unconditionally mirroring it to the
      // user's inbox spammed agent-facing instructions at the human
      // (inc-mt27t0bg follow-up report). The agent decides what the user
      // needs and relays via chat/vibespace-ask.
      // lane job-notify-user r3: the agent's --text is a FIELD — the For-you copy files it as the template's {text} (the store
      // belts it on its own), and the owner conversation that WROTE it gets it whole while a subscriber gets it belted
      // (_notifyOwner: `agentWhat`); `a.text` is read in place at each sink (test-record-clear-census follows the field)
      // THE 设备运维大师 gap (2.361.5): a notify action only reached the USER
      // inbox — the agent that scheduled its own reminder was never messaged
      // (an agent-created dated obligation woke nobody). Owner-conversation
      // delivery rides the same toggles/rate-floor/stash as every job event.
      // the --text is the author's WORDS (whole to it, belted for a subscriber); with none the body is the job's LABEL — the same
      // belted name the header and the card carry (r4, claim r3-2 minor 6: the raw name rode the body beside a masked header)
      const at = now(), slot = (job._catchingUp || {}).at || job.nextFireAt;
      const gone = () => this.jobs.get(job.id) !== job || clearMarkOf(job) >= at;   // removed or cleared while its slot was on its way: nothing of it is said any more
      const say = () => {
        if (gone()) return;
        const late = Number.isFinite(slot) && now() - slot > LATE_SAY_MS, due = late ? `(was due at ${dueOf(slot)}) ` : '';   // 主开发 r17825: before the words, which a notice may cut at their end
        if (M.notifyUserOf(job)) this._forYou(job, M.forYouCopy(job, 'fire', { text: a.text, urgency: a.urgency, when: late ? slot : null }));
        const urgent = this._setUrgent(job);
        this._notifyOwner(job, a.text ? { what: due + a.text, agentWhat: true, wake: 'reminder', at, ...urgent } : { what: due + this.labelOf(job), wake: 'reminder', at, ...urgent });
        this._event(job, 'cron fired: notify');   // as it is said, never before
      };
      if (tells) tells.push({ job, slot, gone, say }); else say();
      this._cronDelivered(job);   // B-8228
    } else if (a.type === 'spawn-task') {
      // ONE persistent child per cron (2.343.3, owner report: every fire used
      // to mint a fresh 14-day task record — a 10min cron flooded the panel
      // with ~100 cards/day and spammed the injection channel). Each fire is a
      // RUN in the same child's ring; routine success is SILENT (quiet-success
      // law) — only failures/awaiting-user surface as events.
      let child = [...this.jobs.values()].find((x) => x.cronParent === job.id);
      if (child && job.singleRun !== false && ['up', 'starting', 'awaiting-user'].includes(child.state)) {
        const sa = this._stampAnswer(child);   // B-f276, the stamp unit (c): an UNKNOWN record is «may still run» — never a second run beside it
        if (sa.state === 'unknown') { this._fireSkipUnread(job, child, sa); return; }
        const prevLive = this._liveOf(sa.stamp, L, child.runs && child.runs[child.runs.length - 1]);
        if (prevLive === null) { this._fireSkipUnread(job, child, { unjudged: true }); return; }   // r12779 B1: «may still run» — never a second run beside it
        if (prevLive) {   // maxConcurrent:1 — its previous run still alive: B-8228, the skip is SAID (the release's was silent)
          const c = job._catchingUp, at = c ? c.at : job.nextFireAt;
          const after = c ? 'the next fire tries again' : job.schedule && job.schedule.at ? 'a one-time schedule does not come back by itself: schedule it again if it still matters' : (job.catchUp || 'once') === 'none' ? 'the next fire tries again' : 'the next fire tries again; a VibeSpace restart before it catches this one up once';
          this._cronNotDelivered(job, 'alive', `its ${c ? 'catch-up of the fire skipped' : 'fire due'} at ${clockOf(at)} was not delivered — its previous run (${child.id}) is still running (one run at a time); ${after}`, { slotAt: at, catchUp: true });
          return;
        }
      }
      if (!child) {
        child = { ...a.task, id: rid(), kind: 'task', name: this._nameWords(`${job.name} run`), owner: job.owner, access: job.access, state: 'starting', runs: [], createdAt: now(), cronParent: job.id };   // r8: a NEW record is belted (a cron an older engine wrote keeps its raw name — its run's record does not); r9: the cron's name is a stored slug — no run row
        this.jobs.set(child.id, child);
      }
      // lane job-notify-user: the For-you copy is the PARENT's setting (`run --every/--cron/--at … --notify-user` sends it
      // top-level, like notify-cron) — handed to the child at every fire, so the run's end tells the user what `show` says
      child.notifyUser = M.notifyUserOf(job);
      // B-3992: the run's token reads what its CRON was given at create (the parent's grant, handed at every fire like notifyUser)
      if (M.mayReadOf(job)) child.mayRead = M.mayReadOf(job); else delete child.mayRead;
      delete child._untilCursor; delete child._untilHit; // fresh run, fresh scan
      try { this._spawn(child, trigger, { fire: true }); if (!(child.state === 'waiting' && child.waitFor === 'storage')) { delete job._budgetSkips; delete job._storageSkips; this._cronDelivered(job); } }   // B-8228: delivered — r8170 (7), its second read: a run that WAITS for an unread list is not (one alarm a stretch; its owed slot kept)
      catch (e) {
        if (e && e.code === 'storage-skip') {
          // 主开发 r7317 (5): THE FIRE IS SKIPPED AND SAID on the job's own row (one alarm a stretch, the rest counted) — never a For-you
          // item a fire (the storage's own item tells the person); it counts nothing, owes no catch-up: the next fire is judged afresh
          if (child && child.state === 'starting' && !(child.runs || []).length) this.jobs.delete(child.id);   // a run that never started leaves no record (the next fire makes its own)
          this._storageSkipSaid(job, e.message);
          return;
        }
        if (!(e && e.code === 'memory-budget')) throw e;
        // B-b14a: the next fire as scheduled (a one-time schedule has none: said). Round wh9e7xe8i: ONE alarm a STRETCH of skips —
        // the first; the rest are events with their count (a fire that starts ends the stretch)
        const once = job.schedule && job.schedule.at ? ' — a one-time schedule does not come back by itself: schedule it again if it still matters' : '';
        this._slotMissed(job, job.nextFireAt, 'budget');   // B-8228: a slot skipped while the hub runs — owed the next start's catch-up
        if (!job._budgetSkips) { job._budgetSkips = 1; this._touch(job, { what: `fire skipped — ${e.message}${once}`, alarm: true }); }
        else { job._budgetSkips += 1; this._touch(job, { what: `fire skipped again (${job._budgetSkips} in a row) — ${e.message}${once}` }); }
        this._save();
      }
    }
  }
  /** B-360d — ONE FILE ASK OF THE COLLECTION PASS, off the loop (`make` → an fs.promises call), waited on until `until` (an instant).
   *  A read that has not come back is NEVER started again beside itself (the file-thread outage class: one pool thread at most):
   *  while one is out — this pass's or an earlier pass's — the pass asks nothing more. → {v} (its answer) | {e} (its error: the
   *  pass reads ENOENT alone as an answer — «not there» — every other error is UNKNOWN, r821) | null — UNKNOWN: it did not answer
   *  in time, or one is still out */
  async _gcAsk(make, until) {
    if (this._gcOut) return null;
    const left = until - Date.now();
    if (!(left > 0)) return null;
    const p = Promise.resolve().then(make).then((v) => ({ v }), (e) => ({ e }));
    this._gcOut = p;
    let timer = null;
    const got = await Promise.race([p, new Promise((r) => { timer = setTimeout(() => r(null), left); timer.unref?.(); })]);
    clearTimeout(timer);
    if (got) { if (this._gcOut === p) this._gcOut = null; return got; }
    p.then(() => { if (this._gcOut === p) this._gcOut = null; });   // the slot frees when the read answers — never before
    return null;
  }
  async _gc({ now: at = now() } = {}) {
    if (this.readOnly) return;
    if (this._listingRoad() && this._gcWaits) return;   // r12854 R3 (b): one collection waits on a listing at most
    let L;
    if (this._listingRoad()) { this._gcWaits = true; try { L = await this._passListing(); } finally { this._gcWaits = false; } }   // r12779 B1: ONE listing this pass where there is no procfs
    if (L && (this.readOnly || this._unreadStopped)) return;
    const cutoff = at - 14 * 86400e3, whole = [], gone = [];
    // B-360d: NO SYNCHRONOUS FILE CALL OF THIS PASS ON THE LOOP — each ask is off it (_gcAsk: one at a time), the pass bounded by
    // GC_FILES_MS; an ask that does not answer in time is UNKNOWN, and nothing is collected on an unknown (never a guess)
    const until = Date.now() + (Number(this.d.gcFilesMs) > 0 ? Number(this.d.gcFilesMs) : GC_FILES_MS);
    let unknown = 0;
    // r821 (1): ONLY «NOT THERE» IS A REPLY — any other error of an ask (a stale handle, an input error, no access, a timeout) is UNKNOWN
    const answered = (got) => !!got && !(got.e && got.e.code !== 'ENOENT');
    // r821 (4): A PASS IN FLIGHT AT THE ENGINE'S STOP ENDS THERE — after each await a stopped engine returns (nothing removed, nothing
    // saved after the flush and the unlock)
    const stopped = () => this._logsStopped;
    // r821 (2): THE RECORDS FIRST, THEN THE SPILL FOLDER — and each walk STARTS AFTER THE LAST ONE IT REACHED (a head that eats the
    // budget, or a read still out, every hour starves nothing behind it: the next pass begins with the first one not asked)
    const reached = () => !this._gcOut && until > Date.now();
    const rotate = (list, keyOf, from) => { const i = from == null ? -1 : list.findIndex((x) => keyOf(x) === from); return i > 0 ? list.slice(i).concat(list.slice(0, i)) : list; };
    // THE STAMP DECIDES ONLY FOR A RECORD THIS PASS WOULD COLLECT (B-360d): those are found first, and only their stamps are read
    const collectable = (job) => {
      if (job.kind !== 'task' || !['done', 'interrupted'].includes(job.state)) return false;
      // B-c17d: a cron's child is its RUN RING while the parent still schedules fires (the archive sweep's own question) — a
      // cron that fires less often than every 14 days (monthly) lost its child, its run list and its journal between two fires
      if (this._cronParentActive(job)) return false;
      const run = job.runs && job.runs[job.runs.length - 1];
      if (!(run && run.endedAt && run.endedAt < cutoff)) return false;
      return !(this._notifsUnread && job.clearedAt);   // the B-f276 remainder (5), its read r3 (S2): its record judges the held notices
    };
    const cands = rotate([...this.jobs].filter(([, job]) => collectable(job)), ([id]) => id, this._gcFrom);
    this._gcFrom = null;
    for (let i = 0; i < cands.length; i++) {
      const [id, job] = cands[i];
      if (!reached()) { unknown += cands.length - i; this._gcFrom = id; break; }   // not asked: the next pass starts here
      if (this.jobs.get(id) !== job || !collectable(job)) continue;   // moved during an earlier ask of this pass
      const run = job.runs[job.runs.length - 1];
      const got = await this._gcAsk(() => fs.promises.readFile(path.join(this._ctlDir(job, run.startedAt), 'pid.json'), 'utf-8'), until);
      if (stopped()) return;
      if (!answered(got)) { unknown++; continue; }   // UNKNOWN: its stamp did not answer, or failed — nothing of it is collected this pass
      let stamp = null;
      if (typeof got.v === 'string') { try { stamp = JSON.parse(got.v); } catch { stamp = null; } }
      if (this._liveOf(stamp, L, run) !== false) continue; // NEVER gc live work, regardless of record state (r12779: nor work not judged)
      if (this.jobs.get(id) !== job || !collectable(job)) continue;   // the record moved while its stamp was read (a restart, a removal)
      this.jobs.delete(id); this._dirty = true;
      (this._removalOwed || (this._removalOwed = new Map())).set(id, job);   // the moved2 census: its logs kept until the removal lands
      whole.push(id); gone.push(id);
    }
    { // spill files: age-swept alongside the records they narrate (after them: the records' stamps are asked first)
      const dir = path.join(this.d.dataDir, 'job-notifications-read');
      const ls = reached() ? await this._gcAsk(() => fs.promises.readdir(dir), until) : null;
      if (stopped()) return;
      if (!answered(ls)) unknown++;
      else if (Array.isArray(ls.v)) {
        const names = rotate([...ls.v].sort(), (f) => f, this._gcSpillFrom);
        this._gcSpillFrom = null;
        for (let i = 0; i < names.length; i++) {
          const f = names[i];
          if (!reached()) { unknown++; this._gcSpillFrom = f; break; }   // not asked: the next pass starts here
          const fp = path.join(dir, f), st = await this._gcAsk(() => fs.promises.stat(fp), until);
          if (stopped()) return;
          if (!answered(st)) { unknown++; continue; }
          if (!(st.v && st.v.mtimeMs < cutoff)) continue;
          const rm = await this._gcAsk(() => fs.promises.unlink(fp), until);
          if (stopped()) return;
          if (!answered(rm)) unknown++;
        }
      }
    }
    if (unknown) {   // r821 (3): said, and said again once a day while it lasts (a dead mount stops the collection until its read comes back)
      const t = Date.now();
      if (!(t - (this._gcUnknownSaidAt || 0) < GC_SAY_AGAIN_MS)) { this._gcUnknownSaidAt = t; this.d.log(`[jobs] the collection pass: ${unknown} file read(s) did not answer in time or failed (the data folder's storage may hang) — nothing of theirs is collected; while a read is out no record is collected, until it comes back or the hub restarts (said again once a day)`); }
    } else this._gcUnknownSaidAt = 0;
    // ARCHIVED records keep their record (the cap bounds it) but their log
    // dirs follow the SAME 14-day retention as a live record's (triage §13)
    try {
      // B-f276 family unit 2, the reader table (r3230) — THE CLOCK's verdict only (r3408): while jobs.json is HELD its memory is empty because
      // UNREAD, so «never a stale copy of a live record» cannot be judged — the hourly leg takes no archived record's folder then. A person's
      // ✕ (and its owed re-send) still removes while held: the logs law's hold is the pass's (test-job-logs-sweep-heavy round 4)
      if (!(this._unread && this._unread.store)) for (const rec of this.archivedList()) {   // B-0248 step 3: never a stale copy of a LIVE record (its live logs are its own)
        if ((rec.runs == null || Array.isArray(rec.runs)) && M.terminalAt(rec) < cutoff) whole.push(rec.id);   // round 3 §3: a record whose runs cannot be read has no end to age by — kept
      }
    } catch { }
    // lane lg-store-writes (the moved2 cure 2 — THE STEP RIDES THE LANDING): the log folders of records removed above go only once
    // jobs.json holds the removal (a kill first brings the record back WITH its logs); the archive's own ages go now
    // lane job-logs-sweep: the two legs' verdicts stay theirs; their removals and THE LAW's pass run in the remover's worker
    const goneSet = new Set(gone), sweepLogs = (ids) => { if (ids.length) this._logsWhole(ids); };   // ONE site of the remover's whole-dir verdicts (test-job-logs-sweep counts them)
    sweepLogs(whole.filter((id) => !goneSet.has(id)));
    if (gone.length) { this._save(); this._ride(this.file, 'the gc\'s removals', () => { for (const id of gone) { if (this._removalOwed) this._removalOwed.delete(id); } sweepLogs(gone); }); }
    // an open catch-up keeps its own pace (its timer armed); a stalled one is picked up here. Round 3 §3: a pass that throws never
    // fails the gc (its other work is done above)
    if (!this._logsGapT) { try { await this.sweepLogs({ now: at, why: 'gc' }); } catch (e) { this.d.log('[jobs] job-logs pass (gc) threw:', e && e.message); } }
  }

  // ── data/job-logs: THE REMOVER (lane job-logs-sweep, 2026-11-12; src/job-logs-sweep.js states the law) ───────────────
  /** the pace — deps.logsSweep overrides each number (a suite's); the product's are the module's */
  _logsCfg() {
    const o = (this.d && this.d.logsSweep) || {};
    const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);
    return { max: num(o.max, LS.PASS_MAX), gapMs: num(o.gapMs, LS.GAP_MS), bootDelayMs: num(o.bootDelayMs, LS.BOOT_DELAY_MS), timeoutMs: num(o.timeoutMs, LS.BATCH_TIMEOUT_MS), retentionMs: num(o.retentionMs, LS.RETENTION_MS), restFactor: num(o.restFactor, LOGS_REST_FACTOR) };
  }
  _logsRemover() {
    const o = (this.d && this.d.logsSweep) || {};   // workerPath: a suite's slow-storage stand-in around the real worker
    // filterWhole: THE VERDICT IS TAKEN WHEN THE REMOVAL RUNS (round 2) — an id a live record names again by then keeps its dir
    if (!this._logsRm) this._logsRm = LS.createRemover({ logsDir: this.logsDir, log: (...a) => { try { this.d.log(...a); } catch { } }, timeoutMs: this._logsCfg().timeoutMs, workerPath: typeof o.workerPath === 'string' ? o.workerPath : undefined, filterWhole: (ids) => ids.filter((id) => !this.jobs.has(id)), procRoot: typeof o.procRoot === 'string' ? o.procRoot : null });
    return this._logsRm;
  }
  /** a WHOLE job dir — its caller's verdict (the gc's two legs, the archive cap, the ✕, the boot collapse) — removed in the
   *  remover's worker; a run whose wrapper lives stays (the sweep takes it once it ends). → Promise<{gone: [ids], …}> */
  _logsWhole(ids) {
    if (this.readOnly || this._logsStopped) return Promise.resolve({ error: this.readOnly ? 'read-only' : 'stopped', gone: [] });
    const list = [...new Set(ids)];
    return this._logsRemover().whole(list).then((a) => {
      const before = this._logsOwed.size;
      if (a && a.error && a.error !== 'stopped') {
        for (const id of list) { if (this._logsOwed.size < LOGS_OWED_MAX) this._logsOwed.add(id); else if (!this._logsOwedFullSaid) { this._logsOwedFullSaid = true; this.d.log(`[jobs] job-logs: more than ${LOGS_OWED_MAX} whole-dir removals are owed — the rest are not kept; the clean-up takes those dirs 14 days after their newest file`); } }
      }
      else if (a) for (const id of list) this._logsOwed.delete(id);   // gone, or a live run kept (the law's pass takes it once it ends and ages)
      if (this._logsOwed.size !== before || (a && !a.error && list.some((id) => (this._logsState && (this._logsState.owed || []).includes(id))))) this._logsKeepOwed();   // owed survives a restart: in the record, durably
      return a;
    });
  }
  /** THE LAW's pass (hourly from _gc, once after the boot, every gap while a catch-up is open): a run dir no record lists,
   *  past the retention by its newest entry, its wrapper proven gone ⇒ removed; at most `max` a pass. ONE pass at a time — a
   *  second ask shares the one in flight. `now` is injectable (like archiveSweep). */
  sweepLogs({ now: at = now(), why = 'tick' } = {}) {
    if (this.readOnly || this._logsStopped) return Promise.resolve({ skipped: this.readOnly ? 'read-only' : 'stopped' });
    // round 4 acceptance: an engine whose init FAILED (or has not finished) holds no trustworthy record set — its store may never
    // have been read, so «no record lists it» means nothing: the pass refuses (the product arms its timers only after a good init;
    // this makes a direct call refuse too). Before the pause: the paused road's owed re-send is the pass's as well
    if (!this.ready) return Promise.resolve({ skipped: this.initError ? 'init-failed' : 'not-ready' });
    // THE PAUSE (round 2 law 3): the setting jobs.logsSweep — off gates this pass (the boot's, the hourly one, the catch-up's);
    // never _logsWhole (the five removals a record or a person asks for). Said once per pause; the catch-up record waits as it is
    if (!this._logsOn()) { if (!this._logsPausedSaid) { this._logsPausedSaid = true; this.d.log('[jobs] job-logs clean-up paused by the setting jobs.logsSweep — nothing is removed by it (removing a job still removes its logs); it resumes where it stopped within the hour of being turned on'); } return this._logsOwedWhilePaused(); }
    this._logsPausedSaid = false;
    if (this._logsPassP) return this._logsPassP;
    const p = this._logsPass(at, why).finally(() => { if (this._logsPassP === p) this._logsPassP = null; });
    this._logsPassP = p;
    return p;
  }
  async _logsPass(at, why) {
    const cfg = this._logsCfg();
    // round 2: the record FIRST (read in the child, its shape validated) — what was owed before a restart is re-sent below, and a
    // catch-up of an odd shape steers nothing
    if (this._logsState === null) { this._logsEnsureMerged(); if (this._logsStateP) await this._logsStateP; }
    if (this._logsState === null) return this._logsRecordUnread();   // a MISSING record reads as none (adopted empty); a failed read waits
    // round 4 §1: «THIS PROCESS HOLDS» HOLDS — a failed records read whose note is not on disk: the note is asked for again, and while
    // it is still not written the pass answers HELD here, before the owed removals and before the walk (the ✕ and a record's own
    // verdicts go on: `_logsWhole` is theirs)
    if (this._logsNoteOwed.store || this._logsNoteOwed.archive) await this._logsNoteSoon();
    if (this._logsNoteOwed.store || this._logsNoteOwed.archive) return this._logsHeldUnnoted(cfg);
    if (this._logsOwed.size) await this._logsWhole([...this._logsOwed]);   // what the storage did not take last time, first
    // row B-1ec1 slice C (主开发 r14702 (3)): THE ARCHIVE NOT READ YET — the walk removes NOTHING (a job not found in an archive not read is
    // never «no such job, its logs may go»); the read is asked again here, and the walk goes at a pass after it answers
    if (this.archiveUnknown()) { this._archiveAsk(); if (this._logsState && this._logsState.catchUp) this._logsNext(Math.max(cfg.gapMs, LOGS_RETRY_MS)); return { heldBy: 'archive-unread', removed: 0, heldFiles: [] }; }
    // the runs the hub still holds work for: a scope reap that has not finished re-reads its run's pid.json every tick
    const held = [...this._reapLater].map(([run, v]) => (run && v && v.job ? `${v.job.id}/${run.startedAt}` : null)).filter(Boolean);
    // the archive from memory when it is loaded; otherwise the worker reads its file (never _loadArchive's synchronous read here)
    // the moved2 census (its jobs pass): a record whose REMOVAL is still owed to jobs.json (rm, the gc — their steps ride the landing)
    // keeps its run folders until that landing: a kill first brings the record back, and its logs with it
    const keep = LS.keepSetOf({ jobs: [...this.jobs.values(), ...(this._removalOwed ? this._removalOwed.values() : [])], archive: this.archive || [], held });
    for (const id of keep.unreadable) if (!(this._logsUnreadSaid || (this._logsUnreadSaid = new Set())).has(id)) { this._logsUnreadSaid.add(id); this.d.log(`[jobs] job-logs: the record ${id} lists its runs in a shape that cannot be read — every dir of it is kept`); }   // round 3 §3: said once, by id
    const loaded = this._logsState !== null, counting = loaded ? !this._logsState.catchUp : true;
    // B-323e: the COUNT FILES this engine has counted (their names in the record beside their counts) — forgotten first by this pass's
    // child, once the record naming them is ON DISK (a restart between never counts one twice: the boot's read skips a name it holds)
    const counted = [...((this._logsState && this._logsState.orphansCounted) || [])];
    const onDisk = counted.length ? await require('./store-writer.js').storeWriter().durable(this.logsSweepFile).catch(() => false) : true;   // the fresh read's find 5: a record NOT on disk forgets nothing
    const ans = await this._logsRemover().sweep({ keep, cutoff: at - cfg.retentionMs, max: cfg.max, count: loaded ? counting : 'auto', stateFile: loaded ? null : this.logsSweepFile, forget: onDisk === false ? [] : counted,   // `counting` walks on past B by NAME only (no stat, no /proc)
      archiveFile: this.archive && !this._logsUnread.archive ? null : this.archiveFile, storeFile: this._logsUnread.store ? this.file : null,
      setAside: { dir: this.d.dataDir, prefixes: [path.basename(this.file) + '.corrupt-', path.basename(this.archiveFile) + '.corrupt-'] }, orphanDir: this.d.dataDir },
      { timeoutMs: cfg.timeoutMs });   // round 2: the counting pass has the same timeout — past B it only reads directories
    if (ans && Array.isArray(ans.forgot) && this._logsState) this._logsState.orphansCounted = (this._logsState.orphansCounted || []).filter((n) => !ans.forgot.includes(n));
    if (ans && !ans.error && ans.heldBy) { this._logsHeld(ans, cfg); return ans; }   // a set-aside record store: nothing removed, said once
    if (!ans || ans.error) {
      const part = ans && ans.partial && Number.isFinite(ans.partial.removed) ? ans.partial : null;   // what a cut pass removed before it was ended
      if (ans && ans.error !== 'stopped' && !ans.held && (ans.error !== this._logsLastErr || part)) this.d.log(`[jobs] job-logs pass (${why}) failed: ${ans.error} — ${part ? `${part.removed} run dir(s) were removed before it was ended; ` : ans.partialUnknown ? `how many run dirs it removed before it was ended is not known (${ans.partialUnknown}); ` : 'nothing removed; '}the next pass asks again after its rest`);   // HELD is said once by the remover; the same failure once
      if (ans) this._logsLastErr = ans.error;
      const cuF = this._logsState && this._logsState.catchUp;   // a STOP's count went into the record at the stop (round 4 §3: `_logsStop`)
      if (cuF && part && ans.error !== 'stopped') { cuF.removed += part.removed; cuF.entries += part.entries || 0; cuF.jobDirs = (cuF.jobDirs || 0) + (part.jobDirs || 0); }
      // B-323e: a count file the hub READ — a cut's (its count above) or an answer's (an error before the walk: zero) — is counted HERE,
      // its name beside its count; one it could not read (a child held or unknown) is named as CUT for the next start's words (r1283 (5))
      const stF = this._logsState; let dirty = !!(cuF && part && ans.error !== 'stopped');
      if (stF && ans.countFile && !ans.partialUnknown) { const oc = stF.orphansCounted || (stF.orphansCounted = []); if (!oc.includes(ans.countFile)) { oc.push(ans.countFile); dirty = true; } }
      if (stF && ans.countLeft) { const cl = stF.cutLeft || (stF.cutLeft = []); if (!cl.includes(ans.countLeft)) { cl.push(ans.countLeft); if (cl.length > 50) cl.shift(); dirty = true; } }
      if (dirty) this._logsSave();
      if (cuF) this._logsNext(Math.max(cfg.gapMs, LOGS_RETRY_MS, cfg.restFactor * cfg.timeoutMs));   // a failed or cut pass RESTS (≥ 5 min, ≥ 10× its timeout); an open catch-up never stalls
      return ans;
    }
    this._logsLastErr = null;
    if (this._logsState === null) { this._logsAdopt(ans.state); this._logsMergeSaid(); }
    if (this._logsHeldSaid || (this._logsState.heldNow || []).length) {   // a hold lifted — in this process or before a restart: said where the journal is read
      this.d.log(`[jobs] job-logs clean-up resumes: no set-aside job record file is left in the data dir${(this._logsState.heldNow || []).length ? ` (held by ${this._logsState.heldNow.join(', ')})` : ''}`);
      this._logsHeldSaid = ''; this._logsState.heldNow = []; this._logsSave();
    }
    const st = this._logsState;
    if (ans.countFile && !st.orphansCounted.includes(ans.countFile)) st.orphansCounted.push(ans.countFile);   // B-323e (r1283 (2)): its count file counted HERE — its name in the SAME save as its count (the catch-up's opening one too)
    let opened = false;
    if (!st.catchUp && ans.more) { // more than one pass owes: THE CATCH-UP opens — said once, with its count
      // round 4 §3: it opens WITH its first pass in it — the record made durable before the start line already counts what that pass
      // removed (a kill right after the start line lost the first pass from the done line)
      st.catchUp = { startedAt: at, counted: ans.nameOld, removed: ans.removed, entries: ans.entries, jobDirs: ans.jobDirs || 0, passes: 1 }; opened = true;
      this._logsSave(); await require('./store-writer.js').storeWriter().durable(this.logsSweepFile).catch(() => { });   // round 2: on disk at the open — a restart resumes it, never a second start line
      this.d.log(LS.words.start({ counted: st.catchUp.counted, max: cfg.max, gapMs: cfg.gapMs }));   // round 3 §8: said AFTER the record is on disk (a kill between never says it twice)
    }
    // B-c330 (主开发's ruling B): a steady pass FOLDS into one line a day (the counts summed, kept in the record — a restart loses none);
    // a pass that removes LOGS_SAY_AT_ONCE or more speaks at once (the journal's stamp is its hour); a HOLD speaks at once (_logsHeld)
    const today = new Date(at).toISOString().slice(0, 10), sayNow = [];
    if (st.day && st.day.day !== today) { this.d.log(LS.words.day(st.day)); st.day = null; }
    const cu = st.catchUp;
    if (cu) { if (!opened) { cu.removed += ans.removed; cu.entries += ans.entries; cu.jobDirs = (cu.jobDirs || 0) + (ans.jobDirs || 0); cu.passes++; } }   // the opening pass is in the record already
    else if (ans.removed >= LOGS_SAY_AT_ONCE) sayNow.push(LS.words.pass(ans));   // B-323e (the fresh read's find 7): said once the record holding it is ON DISK — a kill between never says it twice
    else if (ans.removed) { const d = st.day || (st.day = { day: today, removed: 0, entries: 0, passes: 0 }); d.removed += ans.removed; d.entries += ans.entries || 0; d.passes++; }
    st.last = { at, why, removed: ans.removed, entries: ans.entries, more: !!ans.more, ms: ans.ms };
    if (cu && !ans.more) { sayNow.push(LS.words.done({ ...cu, kept: ans.keptOld || 0 })); st.catchUp = null; } // …and once when it is done, with its total (the last, complete pass's «kept»)
    this._logsSave();
    if (cu || sayNow.length) await require('./store-writer.js').storeWriter().durable(this.logsSweepFile).catch(() => { });   // round 2: a catch-up pass's count is on disk before the next — a hub killed between passes loses none (the batch in flight is its count file's)
    for (const l of sayNow) this.d.log(l);
    if (st.catchUp) this._logsNext(Math.max(cfg.gapMs, cfg.restFactor * (ans.ms || 0)));   // round 2: a slow pass earns a longer rest
    return ans;
  }
  /** round 3 §7: A PERSON'S REMOVAL IS NOT PAUSED — what a ✕ or a record's verdict owes is re-sent while the clean-up is paused (the
   *  record first, so what an earlier process owed is known); the pause is for the clean-up nobody asked for */
  async _logsOwedWhilePaused() {
    if (this._logsState === null) { this._logsEnsureMerged(); if (this._logsStateP) await this._logsStateP; }
    // round 4 §1: the note is asked for paused or not (the fact must reach the disk before a restart); while it is not, the owed
    // re-send waits too — as the pass's does
    if (this._logsNoteOwed.store || this._logsNoteOwed.archive) await this._logsNoteSoon();
    if (this._logsNoteOwed.store || this._logsNoteOwed.archive) return { skipped: 'paused', heldBy: 'unread-unnoted' };
    if (this._logsOwed.size) await this._logsWhole([...this._logsOwed]);
    return { skipped: 'paused' };
  }
  /** round 4 §1: HELD in this process — a records read failed and its note is not on disk (yet): said once per process and set of
   *  stores, an open catch-up rests and asks again; nothing is removed by the pass (no owed re-send, no walk) */
  _logsHeldUnnoted(cfg) {
    const names = ['store', 'archive'].filter((w) => this._logsNoteOwed[w]).map((w) => path.basename(w === 'store' ? this.file : this.archiveFile)), line = 'unnoted: ' + names.join(', ');
    if (this._logsHeldSaid !== line) { this._logsHeldSaid = line; this.d.log(`[jobs] job-logs clean-up HELD: ${names.join(', ')} could not be read and no note of it is on disk — nothing is removed in this process until the note is written (it is tried again before each pass)`); }
    if (this._logsState && this._logsState.catchUp) this._logsNext(Math.max(cfg.gapMs, LOGS_RETRY_MS));
    return { heldBy: 'unread-unnoted', removed: 0, heldFiles: [], unnoted: names };
  }
  /** round 4 §3: the catch-up's OWN record cannot be read — the pass waits (a fresh record would overwrite its open catch-up and what it
   *  owes): the journal names the cause and the file, once per cause; ONE For-you item says what waits and what to move */
  _logsRecordUnread() {
    const file = path.basename(this.logsSweepFile), code = this._logsStateErr ? this._logsStateErr.code : null;
    const e = `${(this._logsStateErr && this._logsStateErr.error) || 'the catch-up record could not be read'} — nothing removed; the clean-up waits until ${file} can be read or is moved away (a fresh record would overwrite what it owes)`;
    if (this._logsLastErr !== e) { this._logsLastErr = e; this.d.log(`[jobs] job-logs: ${e}`); }
    if (code && !this._logsRecordSaid) { this._logsRecordSaid = true; this._forYou(null, M.forYouCopy(null, 'sweep-record-unread', { file, error: code })); }
    return { error: e };
  }
  _logsOn() { try { return !(this.d && typeof this.d.logsSweepOn === 'function' && this.d.logsSweepOn() === false); } catch { return true; } }   // the setting jobs.logsSweep (jobs-wiring)
  _logsNext(ms) {
    if (this._logsGapT) clearTimeout(this._logsGapT);
    this._logsRestMs = ms;   // the rest armed (a suite reads it)
    if (this._logsStopped) return;
    this._logsGapT = setTimeout(() => { this._logsGapT = null; this.sweepLogs({ why: 'catch-up' }).catch((e) => this.d.log('[jobs] job-logs pass failed:', e.message)); }, ms);
    this._logsGapT.unref?.();
  }
  /** HELD by a set-aside record store (round 2 law 1): said ONCE in the journal per process and set of files, ONE For-you item
   *  per file the owner was never told of (its name kept in the record's `heldSaid`, written durably) — the torn store's own
   *  item and the torn archive's (filed at the set-aside) already say it; an open catch-up rests and asks again */
  _logsHeld(ans, cfg) {
    const files = ans.heldFiles || [], line = files.join(', ');
    if (this._logsHeldSaid !== line) { this._logsHeldSaid = line; this.d.log(`[jobs] job-logs clean-up HELD: ${line} in the data dir hold job records VibeSpace could not read — nothing is removed until they are moved or deleted`); }
    if (this._logsState === null) this._logsAdopt(ans.state);   // the record as read by this pass — what was said before the restart
    if ((this._logsState.heldNow || []).join() !== files.join()) { this._logsState.heldNow = files.slice(0, 20); this._logsSave(); }   // the hold in the record: «resumes» is said even after a restart
    const said = new Set([...this._logsState.heldSaid, ...this._logsSaidNow]);
    // round 3 §8: a name this hub gives a set-aside (`<store>.corrupt-<ms>`) is «records that could not be read»; any other name was a
    // person's — its item says only what is true of it. Names only, never the data folder's path (round 3 §6). Round 4 §2/§3: the NOTE
    // is its EXACT name `<store>.corrupt-unread` (a person's `…corrupt-unread-mine.txt` is a person's), «said» keyed by its moment
    const notes = ans.notes || {};
    for (const f of files) {
      const m = /^(jobs(?:-archive)?\.json)\.corrupt-unread$/.exec(f), nb = m ? notes[f] || {} : null;
      const key = m && Number.isFinite(nb.at) ? `${f}@${nb.at}` : f;
      if (said.has(key) || (this._logsTelling || (this._logsTelling = new Set())).has(key)) continue;
      this._logsTelling.add(key);   // filed in this process: never twice while its «said» waits for the For-you store's write
      this._logsSay(key, m ? 'records-unread' : /^jobs(?:-archive)?\.json\.corrupt-\d+$/.test(f) ? 'records-held' : 'set-aside-other', m ? { store: m[1], note: f, error: nb.error || 'see the note', when: Number.isFinite(nb.at) ? nb.at : null } : { file: f });
    }
    this._logsMergeSaid();
    if (this._logsState && this._logsState.catchUp) this._logsNext(Math.max(cfg.gapMs, LOGS_RETRY_MS));
  }
  /** the record as read (a missing, torn or odd shape adopts nothing it cannot use: a catch-up only with finite numbers) */
  _logsAdopt(r) {
    const fin = (v) => typeof v === 'number' && Number.isFinite(v);
    const cu = r && r.catchUp;
    this._logsState = { catchUp: cu && typeof cu === 'object' && ['startedAt', 'counted', 'removed', 'entries', 'passes'].every((k) => fin(cu[k])) ? { jobDirs: 0, ...cu } : null,
      last: r && r.last && typeof r.last === 'object' ? r.last : null, heldSaid: Array.isArray(r && r.heldSaid) ? r.heldSaid.filter((x) => typeof x === 'string').slice(-100) : [],
      owed: Array.isArray(r && r.owed) ? r.owed.filter((x) => typeof x === 'string' && LS.JOB_NAME.test(x)).slice(-LOGS_OWED_MAX) : [], heldNow: Array.isArray(r && r.heldNow) ? r.heldNow.filter((x) => typeof x === 'string').slice(0, 20) : [],
      orphansCounted: Array.isArray(r && r.orphansCounted) ? r.orphansCounted.filter((x) => typeof x === 'string').slice(-50) : [],
      cutLeft: Array.isArray(r && r.cutLeft) ? r.cutLeft.filter((x) => typeof x === 'string').slice(-50) : [],   // B-323e (r1283 (5)): count files a cut left unread
      day: r && r.day && typeof r.day === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(r.day.day)) && ['removed', 'entries', 'passes'].every((k) => fin(r.day[k])) ? { ...r.day } : null };   // B-c330: the day's folded counts
    for (const id of this._logsState.owed) this._logsOwed.add(id);   // what an earlier process owed survives its restart
  }
  /** a set-aside's item was filed: its file is «said» — on disk at once (durably), so a restart never files it twice */
  _logsMarkSaid(name) { this._logsSaidNow.add(name); this._logsEnsureMerged(); }
  _logsKeepOwed() { this._logsEnsureMerged(); }
  /** the record read (in the child) if it is not yet, then what this process holds is merged into it and written durably */
  _logsEnsureMerged() {
    if (this.readOnly) return;
    if (this._logsState) { this._logsMergeSaid(); return; }
    if (!this._logsStateP) this._logsStateP = this._logsRemover().state(this.logsSweepFile, this.d.dataDir).then((a) => {
      this._logsStateErr = a && a.error ? { error: a.error, code: a.code || 'unreadable' } : null;   // round 4 §3: the cause, said by the pass
      if (a && a.recordSetAside) this.d.log(`[jobs] job-logs: the catch-up record did not parse — set aside as ${a.recordSetAside}; a fresh one is started`);
      for (const n of (a && a.cutCounts) || []) this.d.log(`[jobs] job-logs: an orphaned remover's count file was cut while it was written (${n}) — its count is lost; forgotten`);
      for (const n of (a && a.cutBeside) || []) this.d.log(`[jobs] job-logs: the last write of a remover's count file was cut (${n}) — its count (${n.replace(/\.tmp$/, '')}) stands and may be short by one; the cut write forgotten`);   // r1283 (5)
      for (const n of (a && a.badCounts) || []) this.d.log(`[jobs] job-logs: ${n} does not hold a remover's count (not counted) — forgotten`);
      if (this._logsState === null && a && !a.error) { this._logsAdopt(a.state); return this._logsOrphans(a.orphans || []); }
      this._logsMergeSaid();
    }).catch(() => { }).finally(() => { this._logsStateP = null; });
  }
  /** what an orphaned remover removed before it stopped (its hub died mid-batch): counted ONCE into the open catch-up — its name
   *  kept in the record (durably) before its file is forgotten, so a restart between the two never counts it twice */
  async _logsOrphans(orphans) {
    const st = this._logsState; if (!st) return;
    st.orphansCounted = (st.orphansCounted || []).filter((n) => orphans.some((o) => o.name === n));   // a name whose file is gone is done
    let grew = false; const cutLeft = new Set(st.cutLeft || []);
    for (const o of orphans) {
      if (st.orphansCounted.includes(o.name)) continue;
      if (st.catchUp) { st.catchUp.removed += o.removed; st.catchUp.entries += o.entries; st.catchUp.jobDirs = (st.catchUp.jobDirs || 0) + o.jobDirs; }
      // r1283 (5): its OWN words — a pass that finished before its record was written (its file says done), a batch cut past its bound
      // whose child had not ended (named as cut in the record), else its hub ended; a count of zero is said by nobody
      const who = o.done ? 'a clean-up pass that finished before its record was written' : cutLeft.has(o.name) ? 'a clean-up batch cut past its bound (its child had not ended)' : 'a remover whose hub ended';
      if (o.removed > 0) this.d.log(`[jobs] job-logs: ${who} removed ${o.removed} run dir(s)${o.done ? '' : ' before it stopped'} — ${st.catchUp ? 'counted in the catch-up' : 'said here'}`);
      st.orphansCounted.push(o.name); grew = true;
    }
    if ((st.cutLeft || []).length) { st.cutLeft = []; grew = true; }   // every file left by a cut is counted above (or is gone)
    this._logsMergeSaid();
    if (grew) { this._logsSave(); await require('./store-writer.js').storeWriter().durable(this.logsSweepFile).catch(() => { }); }
    const done = orphans.map((o) => o.name).filter((n) => st.orphansCounted.includes(n));
    if (done.length) await this._logsRemover().forget(this.d.dataDir, done);
  }
  _logsMergeSaid() {
    const st = this._logsState; if (!st) return;
    let grew = false;
    for (const n of this._logsSaidNow) if (!st.heldSaid.includes(n)) { st.heldSaid.push(n); grew = true; }
    if (st.heldSaid.length > 100) st.heldSaid.splice(0, st.heldSaid.length - 100);
    const owed = [...this._logsOwed].slice(-LOGS_OWED_MAX);
    if (owed.join() !== (st.owed || []).join()) { st.owed = owed; grew = true; }
    if (grew) { this._logsSave(); require('./store-writer.js').storeWriter().durable(this.logsSweepFile).catch(() => { }); }   // «said» is an act: on disk now
  }
  /** the catch-up's record through THE STORE WRITER (its own thread, paced): a SIGKILL before its write costs at most one
   *  repeated start line (the next boot counts again what is left) */
  _logsSave() {
    if (this.readOnly || this._logsState === null) return;
    require('./store-writer.js').storeWriter().dirty(this.logsSweepFile, { name: 'jobs-logs-sweep.write', produce: () => JSON.stringify(this._logsState) });
  }
  _logsStop() {
    this._logsStopped = true;
    if (this._logsGapT) { clearTimeout(this._logsGapT); this._logsGapT = null; }
    // round 4 §3 (B-323e): a stop keeps the in-flight batch's count — in ITS COUNT FILE (rewritten after every removal; the starter holds
    // that child and ends it at the hub's exit): its name is not in this record, so the next engine counts it ONCE
    if (this._logsRm) this._logsRm.stop();
  }
  /** once no pass and no removal is queued or in flight (a suite's wait; the catch-up's NEXT pass is a timer, not waited) */
  async logsSettled() {
    for (let i = 0; i < 1000; i++) {
      if (this._logsPassP) { await this._logsPassP.catch(() => { }); continue; }
      if (this._logsRm && this._logsRm.busy()) { await this._logsRm.settled(); continue; }
      return;
    }
  }
  /** the ✕'s answer after the disk → {gone: true} · {kept: 'running' | 'unjudgeable' | 'named'} (a run of it still runs / could not
   *  be judged — the law's pass takes it later; a live record names the id again) · {pending: true} (past `ms`, or the storage held
   *  it: OWED in the record, durably — re-sent before every pass) */
  logsGone(id, ms = 10_000) {
    const p = this._logsGone.get(id);
    if (!p) return Promise.resolve(this._logsOwed && this._logsOwed.has(id) ? { pending: true } : { gone: true });   // r2001: a removal the storage held is OWED — «still being deleted» whenever it is asked, never the map's default
    return new Promise((resolve) => { const t = setTimeout(() => resolve({ pending: true }), ms); t.unref?.(); p.then((v) => { clearTimeout(t); resolve(v && typeof v === 'object' ? v : { pending: true }); }); });
  }

  // ── public API (callers pre-authorize via job-model predicates) ─────────
  create(spec, caller) {
    if (this.readOnly || !this.ready) return { error: this.lockHeldWords() || (this.initError ? `jobs engine down: ${this.initError}` : 'jobs engine not ready — retry shortly') };
    const vet = M.vetSpec(spec);
    if (!vet.ok) return { error: vet.error };
    // B-f276: while the records cannot be read nothing new is created (a record made now could not be written: it would end with this process)
    if (this._unread.store) return { error: this.unreadWords('no job is created until they are read'), code: 'records-unread' };
    if (spec && spec[DW.GRANT_FIELD] !== undefined) return { error: DW.GRANT_REFUSAL, code: 'wake_grant_person_only' };   // piece 7: never through a create (the person's own included: one door each)
    if (spec.kind === 'cron') {
      const v = M.validateSchedule(spec.schedule, { agentCreated: !caller.isUser });
      if (!v.ok) return { error: v.error };
      if (oneTimeOver({ kind: 'cron', schedule: spec.schedule })) return { error: 'not created: its one time has already passed — give a time to come (--at "+5m")', code: 'time-passed' };   // B-f576: it would never fire
    }
    if (spec.context && Buffer.byteLength(spec.context.payload || '', 'utf-8') > M.CONTEXT_PAYLOAD_CAP) return { error: `context payload exceeds ${M.CONTEXT_PAYLOAD_CAP} bytes — store the brief in a file and reference its path` };
    // THE MEMORY BOUND (lane jobs-memory-bound): the creator's own value (a scheduled task's rides its action's task — the
    // fire builds the child from it); absent = THE LADDER at each run. 0 (unbounded) is the user's alone.
    const task = spec.kind === 'cron' && spec.action && spec.action.type === 'spawn-task' && spec.action.task ? spec.action.task : null;
    const memRaw = task ? task.memoryMb : spec.memoryMb;
    let memMb = null;
    if (memRaw !== undefined && memRaw !== null && memRaw !== '') {
      const mv = M.memoryValueVerdict(memRaw, { byUser: !!caller.isUser });
      if (!mv.ok) return { error: mv.error };
      memMb = mv.mb;
    }
    if (task) { if (memMb === null) delete task.memoryMb; else task.memoryMb = memMb; }
    // THE VAULT VALUES (lane vault-job-road): `--vault NAME=vault://…` — the grammar and the entry's FAMILY judged here (PURE
    // src/vault-job.js); the record keeps the REFERENCES only; whether the value may be handed is judged again at EVERY spawn
    const vsrc = task ? (task.vault !== undefined ? task.vault : spec.vault) : spec.vault;
    if (spec.kind === 'cron' && !task && vsrc !== undefined && vsrc !== null && (!Array.isArray(vsrc) || vsrc.length)) return { error: 'a --vault value is for a job that runs a command — a notify cron runs none' };
    const vp = VJ.parseVault(vsrc, { env: ((task ? task.cmd : spec.cmd) || {}).env || null });
    if (!vp.ok) return { error: `refused: ${vp.words}${vp.at ? ` (the --vault value #${vp.at})` : ''}`, code: vp.code };
    for (const r of vp.refs) { const f = VJ.familyOf(r.ref, VJ.ownerOf({ owner: spec.owner })); if (!f.ok) return { error: `refused: ${f.words} (--vault ${r.name})`, code: f.code }; }
    if (task) { if (vp.refs.length) task.vault = vp.refs; else delete task.vault; }
    // B-3992: `--may-read <job>,<job>` / `--may-read siblings` — THE GRANT, written on the record now: resolved against the jobs the
    // new job's OWNER record owns (the same predicate every read judges by, M.jobMayRead), never another conversation's; a notify
    // cron runs no command and is refused. A scheduled job keeps it on the cron; each fire hands it to the run (below)
    const mr = M.mayReadVerdict(spec.mayRead, [...this.jobs.values()].filter((j) => M.isOwner(j, M.ownerAsCaller({ owner: spec.owner }))), { runsCommand: !(spec.kind === 'cron' && !task), owner: spec.owner || null });   // round item 6: no owner conversation ⇒ refused
    if (!mr.ok) return { error: mr.error, code: 'may-read' };
    const visNames = new Set(M.visibleJobs([...this.jobs.values()], caller).map((j) => j.name));
    const { name, renamed } = M.resolveName(spec.name, visNames, { mask: (t) => this._nameWords(t, { typed: true }) });   // r7: the belt on the WHOLE name, then the cut — r9: THE NAME RULE once, as typed
    const job = {
      id: rid(), kind: spec.kind || 'task', name, note: spec.note || '', ...(spec.urgent === true ? { urgent: true } : {}),   // row B-8c64
      cmd: spec.cmd, envFrom: spec.envFrom || [], restart: spec.restart || 'on-failure',
      health: spec.health || null, ports: spec.ports || [], publish: !!spec.publish,
      singleInstance: spec.singleInstance !== false, timeoutMs: spec.timeoutMs || null,
      untilOutput: spec.untilOutput || null, stdinOpen: !!spec.stdinOpen, notifyUser: M.notifyUserOf(spec), // lane job-notify-user: the one reader
      notify: spec.notify === 'on' || spec.notify === 'off' ? spec.notify : undefined, // owner auto-notify override; undefined = inherit group/global
      notifyOk: !!spec.notifyOk, // scheduled successes opt INTO events+notify (quiet-success is only the default)
      schedule: spec.schedule || null, catchUp: spec.catchUp || 'once', action: M.storedAction(spec.action),
      context: spec.context || null, interaction: { pending: null, answers: [] },
      owner: spec.owner, access: spec.access || { view: 'group', control: 'session' },
      desiredUp: true,
      state: spec.kind === 'cron' ? 'scheduled' : 'starting', proc: null, supervise: { consecutiveFails: 0, parkedAt: null },
      runs: [], createdAt: now(),
      ...(memMb !== null && !task ? { memoryMb: memMb } : {}),
      ...(vp.refs.length && !task ? { vault: vp.refs } : {}),
      ...(mr.grant ? { mayRead: mr.grant } : {}),   // B-3992: what this job's token may READ beside itself (read only)
    };
    if (job.kind !== 'cron') {   // B-b14a: past the budget ⇒ refused by name, NOTHING created (a schedule is judged at each fire)
      const bv = this._budgetVerdict(job, M.memoryMbOf(job, this._memoryCtx({ hub: true })), caller);   // named: what the CALLER may view
      if (bv.refused) { this.d.log(`[jobs] create of «${this.labelOf(job)}» refused: the instance's memory budget (${bv.usedMb} + ${bv.askedMb} > ${bv.budgetMb} MB)`); return { error: M.budgetRefusalWords(bv, { create: true }), code: 'memory-budget', budget: bv }; }
    }
    this.jobs.set(job.id, job);
    if (job.kind !== 'cron') {
      try { this._spawn(job, 'manual'); } catch (e) {
        if (e && e.code === 'storage_down') { this.jobs.delete(job.id); this.d.log(`[jobs] create of «${this.labelOf(job)}» refused: ${e.message}`); return { error: e.message, code: e.code, ...(e.storage ? { storage: e.storage } : {}), created: false }; }   // 主开发 r8170 (4): refused by name with its storage — nothing created
        if (e && e.code === 'no-identity') { this._touch(job); return { error: e.message, code: e.code, job: this.snapshot(job, { author: true }) }; }   // B-8e39: refused by name (its run never made), the job kept with its words
        job.state = 'failed'; this._touch(job); return { error: `spawn failed: ${e.message}`, job: this.snapshot(job, { author: true }) };
      }
    } else { job.nextFireAt = M.nextFire(job.schedule, now(), undefined, null); this._touch(job); } // a fresh schedule: no fire to remember (lane int361)
    this._save();
    const word = job.urgent === true ? this._urgentBy(job, { said: false }) : null;   // row B-8c64
    return { job: this.snapshot(job, { author: true }), renamed, ...(word && word.off ? { urgentOff: word.off } : {}), ...this._startReply(job) };   // 主开发 r10129 (MUST A): the start's answer made by the ONE function (a wait for the disk, its values or its storage; a schedule's fires' wait) — the creator IS the author (r4: the record's own name — r7: belted at create)
  }
  /** B-cac2: STOP, WAIT, START — ONE answer. A live run is stopped and the start is remembered (_finalizeRun does it when the stop
   *  ends); nothing running, or nothing the stop could reach, starts now */
  restart(job, { caller = null } = {}) {
    if (this.readOnly) return { error: this._roWords() };
    const run = job.runs && job.runs[job.runs.length - 1];
    // 主开发 r10007 (MUST ONE): a start WAITING FOR THE DISK has nothing to stop — the start this restart asks for is the one already on
    // its way: answered as start answers it («waiting for the disk», once), never «it starts again when the stop ends» over nothing
    if (this._waitsForDisk(run)) return this.start(job, { caller });
    if (!this._runLive(job, run)) return this.start(job, { caller });
    const s = this.stop(job);
    if (s && s.error) return s;
    if (s && s.waits === 'record' && run._stopWaits && run._stopWaits.owed) return Object.assign(s, { words: `its stop (${run._stopWaits.owed}) waits for its process record — it is stopped when it reads, not started again (a VibeSpace restart before then forgets it: stop it by hand then)` });   // 主开发 r14222 f: an OWED stop stays a stop
    if (s && s.waits === 'record') { if (run._stopWaits) Object.assign(run._stopWaits, { verb: 'restart', caller }); return Object.assign(this._startReply(job, { stopWords: s.words.replace('the stop waits', 'the restart waits').replace('then the stop is taken as pressed', 'then the restart is taken as pressed').replace('press Stop again', 'press restart again') }), { waits: 'record' }); }   // 主开发 r14118 S1: no remembered start on the job — the wait mark alone
    // a live run whose stop reached no process yet (no pid stamp; its wrapper gone, not judged yet) still ends: the sweep honours
    // the stop once the stamp exists, or judges the run — the start waits for that end too (never «already running»)
    job._startAfterStop = true;
    if (s && s.waits === 'signal') return this._startReply(job, { stopWords: `${s.words} — it starts again when the stop ends` });   // 主开发 r15478: never «stopping» over a signal that did not go
    return this._startReply(job, { stopWords: 'stopping — it starts again when the stop ends (a VibeSpace restart before then forgets it: start it again)' });   // 主开发 21:46Z (b): the runtime-only ask SAID where the person is told
  }
  /** row B-1ec1 slice A (r14077 (c)) / 主开发 r14118 S1: A STOP WHOSE RUN's PROCESS RECORD IS NOT READ — never silent, and it CHANGES NOTHING
   *  OF THE JOB: it keeps only its own wait mark on the run (`run._stopWaits`, runtime only: a `_` key is never saved — a VibeSpace restart
   *  forgets it, said in its words); no stop is asked, nothing is signalled, the job is not said stopping, no service is marked down, nothing
   *  is saved. It says at once that it waits and why (journal, run log, the row). At the record's answer (_stopWaitAnswered) the press is
   *  taken by its own road from its top — the main door first */
  _stopWaitsForRecord(job, run, force, pa, by = null) {
    { const was = run._stopWaits; run._stopWaits = { verb: 'stop', force: !!force, by, caller: null, at: now(), ...(was && was.owed ? { owed: was.owed } : {}) }; }   // r14210 should 1: a replacing press carries an OWED mark over   // the latest press wins: a Stop after a waiting restart is a Stop
    const words = `the stop waits: its process record has not been read yet (${pa.code === 'not read yet' ? 'this machine\'s data folder has not answered' : pa.code}) — nothing is signalled and nothing of the job changes until it reads; then the stop is taken as pressed (a VibeSpace restart before then forgets it: press Stop again)`;
    this.d.log(`[jobs] ${job.id}: ${words}`); this._runLogLine(this._runLogFile(job), `[jobs] stop: ${words}`); this._touch(job, { what: words });
    return { ok: true, waits: 'record', words };
  }
  /** 主开发 r14118 S1: THE RECORD A WAITING PRESS WAITED FOR HAS ANSWERED — read (whole, or an answered absent: the release's road for a
   *  press before the stamp exists) ⇒ the press is taken by its own road from its top: stop() (or restart()), whose main door refuses the
   *  hub's own job by name with nothing changed; any other job stops as an ordinary press. Not read (a failed read, torn bytes, a stamp
   *  not whole, its bound) while its run lives ⇒ said ONCE by name: the job could not be reached, nothing was signalled, nothing changed */
  _stopWaitAnswered(job, run, w, a) {
    if (this.jobs.get(job.id) !== job) return;   // removed meanwhile: nothing to take
    if (recWaits(a) && !run.endedAt) {   // 主开发 r14210 M2: NOT ANSWERED — an ANSWERED failure goes on to stop()'s top: the base's way out
      if (w.owed) { run._stopWaits = w; if (!w.said) { w.said = true; const what = `its stop (${w.owed}) waits: its process record was not read (${a.code}) — nothing was signalled; it is tried again at the next read`; this.d.log(`[jobs] ${job.id}: ${what}`); this._runLogLine(this._runLogFile(job), `[jobs] stop: ${what}`); this._touch(job, { what }); } return; }   // an OWED stop (a vault value taken back: no person presses it again) is kept, tried at the next read
      const what = `the ${w.verb} that waited could not reach the job: its process record was not read (${a.code}) — nothing was signalled and nothing of the job changed; press ${w.verb === 'restart' ? 'restart' : 'Stop'} again`;
      this.d.log(`[jobs] ${job.id}: ${what}`); this._runLogLine(this._runLogFile(job), `[jobs] ${w.verb}: ${what}`); this._touch(job, { what });   // an event: it ends no job in failure
      return;
    }
    const pr = this.pressReady(job);   // row B-1ec1 slice B: the press as its door makes it — its stopping and exit records answered first
    if (pr) { pr.then(() => this._stopWaitGo(job, run, w), () => this._stopWaitGo(job, run, w)); return; }
    this._stopWaitGo(job, run, w);
  }
  /** the waiting press taken, after its doors' wait. Row B-1ec1 slice B follow (主开发 r14450 R4): ONE PRESS, ONE RUN, AFTER THE AWAIT TOO — its
   *  run is looked at HERE, after the records' await: a restart that waited never restarts a run it did not wait for */
  _stopWaitGo(job, run, w) {
    if (this.jobs.get(job.id) !== job || this._unreadStopped || this.readOnly) return;
    { const last = job.runs && job.runs[job.runs.length - 1]; if (w.verb === 'restart' && last !== run && this._runLive(job, last)) { const what = 'the restart that waited for its process record: its run ended and another run stands — nothing more is started'; this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what }); return; } }   // 主开发 r14210 should 4
    const r = w.verb === 'restart' ? this.restart(job, { caller: w.caller }) : this.stop(job, { force: w.force, by: w.by });   // its own road from its top: the main door first
    if (r && r.error && r.code !== 'hub-is-main') { const what = `the ${w.verb} that waited for its process record: ${r.error}`; this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what }); }   // the main door says its own refusal
  }
  /** `by`: who asked for it, as src/server/who-acts.js keeps an author (its words alone go anywhere: M.forcedBy) */
  stop(job, { force, by = null } = {}) {
    if (this.readOnly) return { error: this._roWords() };
    { const r0 = job.runs && job.runs[job.runs.length - 1]; if (r0 && r0._stopIntent && r0._stopIntent.landed !== null) delete r0._stopIntent; }   // 主开发 r9488: a NEW press never carries an earlier stop's words (a stop still owed stands on the run: _termOwed)
    // B-2c5c, round wwa7r2uc1 (THE MAIN DOOR): the job's main process IS this hub — refused by name before anything changes (the job is
    // not said stopping, its service not marked down); the press and the agent's stop are answered with the words
    { const r0 = job.runs && job.runs[job.runs.length - 1];   // row B-1ec1 slice A (r14077 (c)): ITS PROCESS RECORD NOT READ YET — the Stop WAITS for it, said at once
      const hubKnown = !!r0 && this._hubIsMain(job, r0) === true;   // the hub's own run, proven before: the main door's, never a wait
      if (this._runLive(job, r0) && !hubKnown && !this._waitsForDisk(r0)) { const pa = this._recKept(job, r0, 'pid.json'); if (recWaits(pa)) return this._stopWaitsForRecord(job, r0, force, pa, by); } }   // 主开发 r14210 M2: only a record NOT ANSWERED waits — an ANSWERED failure goes on to the base's way out (_stopUnread)
    // 主开发 r15478: PRESSED AGAIN OVER A STOP STILL OWED while the list is silent: this press's own read is one more try, answered as the first
    // was (the stop was taken: never a refusal, never «already stopping»). A forced press at a silent list is refused by name below, as ever
    { const r0 = job.runs && job.runs[job.runs.length - 1]; if (!force && job._stopRequested && this._termOwes(r0) && this._runLive(job, r0) && this._hubIsMain(job, r0, { act: true, press: true }) === 'unread') { delete job._startAfterStop; this._termOwe(job, r0, { why: this._doorWhy(r0) }); return this._termOwedReply(r0); } }
    { const run0 = job.runs && job.runs[job.runs.length - 1]; const hm = this._runLive(job, run0) && this._hubIsMain(job, run0, { act: true, press: true }); if (hm) return this._hubMainRefusal(job, run0, force ? 'a forced stop' : 'the stop', hm === 'unread'); }   // 主开发 r13954 R3: a person's press takes its own read through the pace
    delete job._startAfterStop;   // B-cac2: a stop pressed after a remembered start (or a restart) means stopped — it starts no more
    delete job._press;   // B-b14a r931: a Stop ends the presses waiting on a start — the next press retakes the snapshot (its undo never restores over this Stop)
    if (job.kind === 'cron') delete job._budgetSkips;   // …and a schedule's stretch of skipped fires
    if (job.kind === 'cron') delete job.skipSaid;   // B-8228: an act on the job — its next skip is said again (not counted under the old notice)
    if (job.kind === 'service' || job.kind === 'cron') { job.desiredUp = false; }
    job._stopRequested = true;
    if (job.kind === 'service') this._teardownPublish(job);
    const run = job.runs && job.runs[job.runs.length - 1];
    // 主开发 r9737 (B-574d unit 2): a start WAITING FOR THE DISK has no process — its Stop ends it NOT STARTED, its spec forgotten
    // (never written, or removed when it landed): it never runs at the landing
    if (this._waitsForDisk(run)) { this._waitedNotStarted(job, run, 'stopped while it waited for the disk'); this._touch(job); this._save(); return { ok: true, hadProc: false }; }
    // B-f276, the stamp unit (主开发 r5015 (b)/(d)): its run NOT ended and its PROCESS RECORD UNKNOWN — a person's Stop is the WAY OUT:
    // the run is ended ON PURPOSE (nothing is signalled from that record), then the doubt's own stop (round 8) stops what can be named
    // r5238 LAW 6: this is the unit's ONE read of the record on a Stop's road — the signal below takes its answer (no second read before it)
    const sa = this._runLive(job, run) ? this._stampAnswer(job) : null;
    if (sa && sa.state === 'unknown') return this._stopUnread(job, run, sa);
    // round 10: A STOP STEP IS IDEMPOTENT — pressed again while its SIGTERM's grace runs, it delivers nothing and says so (round 9
    // and before signalled the whole group again on every press: a cleanup cut off by its second SIGTERM, code 143)
    if (!force && job._termAt && this._runLive(job, run)) {
      if (run._termSent) this._softNoted(job, run);   // B-dc30: a signal still to go notes it itself
      this._touch(job); this._save();
      return { ok: true, hadProc: true, already: `already stopping (${Math.max(0, Math.ceil((job._termAt + this._killStepMs() - now()) / 1000))} s left)` };
    }
    const scope = run && !run.endedAt ? this._runScope(job, run) : null; // round 4: the cgroup rung's group is its scope
    // B-6eab (主开发 r11363 (b)): a forced stop that held back a process it could not judge says so on the run's end — never «stopped»
    const forcedLeft = (r, o = {}) => { if (r && r.ok && (r.unjudged || o.joined || o.late) && run && !run.endedAt) job._forced = { run: run.startedAt, words: `${r.unjudged ? 'not stopped whole' : 'stopped by force'}: ${M.forcedBy(job._forcedBy, job.owner)} — ${this._actWords(r)}` }; };   // the follow's K6 (主开发 r11626): a press that JOINED a kill in flight (the ladder's) gets its own words; B-54fd: `late` — counted anew, so its words are made anew, none left too
    if (force && !job._stopForce) job._forcedBy = by || null;   // whose it is, for the kill's record and every word of its end: the first press's, till that run is over
    if (force && run) run._killWhy = null;   // B-dc30
    const hadProc = force && scope ? this._escalate(job, scope, undefined, run) : force ? this._killGroup(job, 'SIGKILL', null, { onDone: forcedLeft }) : this._termRun(job, run, sa); // round 7: its intent first
    if (force) { job._stopForce = true; if (hadProc && run) delete run._termOwed; else if (this._runLive(job, run)) this._termOwe(job, run); }   // 主开发 r15478: the way out taken: the soft signal is owed no more; a kill that could not be sent is owed by name
    const owes = this._termOwes(run);   // 主开发 r15427 (P2): a signal that did not go starts no clock and arms no hard step
    if (!force && hadProc && !owes) job._termAt = now(); // round 5: the stop's own clock (the sweep keeps it)
    // the kill step, a grace on — the scope's too when its wrapper is gone (the sweep reaps such a scope first); round 6: bound
    // to THIS run — it never reaches a run started again inside the grace
    if ((hadProc || scope) && !force && !owes && this._runLive(job, run)) this._armKillStep(job, run, scope);
    // round 5 (the ruling): a service whose last run ENDED keeping what it left — its stop stops them, said
    // round 8: the person's word ends a doubt — round 9: after its clear (ONE walk of /proc per decision: a doubt over what it
    // kept is ended by the walk just made, never a second)
    if (run && run.endedAt) this._clearKept(job, run).then(() => this._recWait(job, run, 'pid.json')).then(() => { if (this._runDoubt(job, run)) return this._stopDoubt(job, run); }).catch(() => { });   // 主开发 r14210 M4: the record answered before the doubt
    if (!hadProc && job.kind === 'cron') { job.state = 'down'; }
    if (job.state === 'waiting') { job.state = job.kind === 'task' ? 'interrupted' : 'down'; delete job.waitFor; } // lane vault-job-road: it never ran — it waits no more
    if (job.kind === 'cron') for (const k of this.jobs.values()) if (k.cronParent === job.id) this._settleWait(k, 'its schedule was stopped'); // …nor does its scheduled run
    if (job.kind === 'cron') this._endDiskWaits(job, 'stopped');   // 主开发 r10129 (R5): …nor a child's start that waits for the disk — the Stop never undone by a late landing
    this._vaultAskOver(job); // lane vault-job-approval: a stopped job's approval card is over — its next start asks again
    this._touch(job);
    this._save();
    return owes ? this._termOwedReply(run) : { ok: true, hadProc };
  }
  start(job, { caller = null } = {}) {
    if (this.readOnly) return { error: this._roWords() };
    // B-f576 (主开发 r17004): A ONE-TIME SCHEDULE WHOSE TIME IS PAST is refused by name BEFORE any write, its record left as it was — the release wrote
    // «scheduled» with no next time: it never fired, and nobody was told. One whose fire is due keeps its slot (the next tick's)
    const once = oneTimeOver(job);
    if (once) return once === 'due' ? this._startReply(job) : { error: `${job.id} is not scheduled again: its one time has passed, and a one-time schedule has no other — schedule it anew with a time to come (--at "+5m")`, code: 'time-passed' };
    // B-cac2 (fb-f4a0c70a84): a START while a STOP's grace runs is no «already running» (the service then ended down and a second
    // start was needed) — it is REMEMBERED and done when the stop ends (_finalizeRun), said with the grace left
    const run0 = job.runs && job.runs[job.runs.length - 1];
    if (run0 && run0._stopWaits && !run0._stopWaits.owed) { const what = `the ${run0._stopWaits.verb} that waited for its process record is dropped: a start was pressed after it`; delete run0._stopWaits; this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what }); }   // 主开发 r14118 S1: the latest press wins
    if (run0 && run0._termOwed && this._runLive(job, run0)) {   // 主开发 r15478: while its stop is OWED — remembered as during a stop's grace, its answer names what is owed (no grace runs)
      job._startAfterStop = true;
      this.d.log(`[jobs] ${job.id}: a start asked while its stop is owed — it starts when the stop ends`);
      return this._startReply(job, { stopWords: `${termOwedWords(run0._termOwed)} — it starts when that stop ends` });
    }
    if ((job._termAt || job._stopForce || (this._unreadStops && this._unreadStops.has(run0))) && this._runLive(job, run0)) {   // the stamp unit: a way-out Stop's forward too
      job._startAfterStop = true;
      this.d.log(`[jobs] ${job.id}: a start asked while its stop runs — it starts when the stop ends`);
      const left = job._termAt ? Math.max(0, Math.ceil((job._termAt + this._killStepMs() - now()) / 1000)) : null;   // a forced / not-yet-reached stop has no grace clock
      return this._startReply(job, { stopWords: (left != null ? `still stopping (${left} s left) — it starts when the stop ends` : 'still stopping — it starts when the stop ends') + ' (a VibeSpace restart before then forgets it: start it again)' });   // 主开发 21:46Z (b): said where the person is told
    }
    // B-b14a round wh9e7xe8i (MUST 2): A REFUSED START LEAVES THE RECORD EXACTLY AS IT WAS — the budget refuses after these writes,
    // so a refusal UNDOES them (a service left wanted-up would start unjudged at the next boot's replay, beside the set it did not fit).
    // r931: ONE press record a pending start — the state before the FIRST press since the last Stop (a press that JOINS a start in
    // flight never retakes it: its own snapshot would hold an earlier press's write) and every presser, each told once
    // r1033 (THE MUST): the record is made or joined only where the start GOES AHEAD — never before a return that answers
    // «already running», a vet's refusal or «stop it first» (a stale record would be undone, and its presser woken, by a later
    // automatic start's refusal); the snapshot is this press's state BEFORE its writes
    const before = { desiredUp: job.desiredUp, supervise: job.supervise, ...(job.hubMainDown ? { hubMainDown: job.hubMainDown } : {}) };   // B-2c5c r1263: the card's fact too
    const joinPress = () => { const pr = job._press || (job._press = { was: before, by: [] }); this._pressJoins(job, pr.by, caller); };
    delete job.hubMainDown;   // B-2c5c r1263: the person's Start — the card's «not restarted by itself» is over (a refused start puts it back: _undoRefusedPress)
    job.desiredUp = true;
    job.supervise = { consecutiveFails: 0, parkedAt: null };
    // lane jobs-memory-bound: the owner acted — a cron parked for its child's out-of-memory ends counts its child afresh
    for (const k of job.kind === 'cron' ? this.jobs.values() : []) if (k.cronParent === job.id) k.supervise = { consecutiveFails: 0, parkedAt: null };
    if (job.kind === 'cron') {
      const vet = M.vetSpec(job); // B-f8c7: a cron spawns only at its next fire — reviving one the vet refuses answers NOW
      if (!vet.ok) { this._refuseRun(job, vet, 'manual'); return { error: vet.error }; }
      delete job._budgetSkips;   // B-b14a: a schedule the owner started again begins a new stretch of skipped fires (its first raises the alarm)
      delete job.missedSlot; delete job.skipSaid; this._catchUpOwed?.delete(job.id);   // B-8228: …and owes no skipped slot (from now, no fire to remember); its next skip is said again
      job.state = 'scheduled'; job.nextFireAt = M.nextFire(job.schedule, now(), undefined, null); this._touch(job); this._save(); // lane int361: from now, no fire to remember
      return this._startReply(job); }   // round 2: its fires' wait said by the ONE answer (主开发 r10129 (MUST A))
    // a refusal names the job by ID (lane-redact verify r7): the panel toasts it and the device's toast history (the For-you
    // Notifications tab) keeps every toast — `<name> is already running` outlived the job's "Clear content…" there
    // 主开发 r9737 (b): a start WAITING FOR THE DISK is told so again — never «already running» (no process exists), never a second run
    if (this._waitsForDisk(run0)) return this._startReply(job);
    if (['up', 'starting'].includes(job.state)) {   // a live process is never re-judged into 'failed'
      // the stamp unit (r5291's should, word (b)): a live run whose process record is unknown — the refusal names the way out too.
      // r5305's should: this is ONE small synchronous read of pid.json on a person's refused Start of a live job (any live job, healthy too)
      // — once a press, never on a timer; the same file the 5 s tick reads on the loop for every live job
      const sa = this._runLive(job, run0) ? this._stampAnswer(job) : null;
      if (sa && sa.state === 'unknown') return { error: `${job.id} is already running — its process record could not be read (${sa.code}): Stop it to end that run on purpose (nothing is signalled from that record), then start it again` };
      return { error: `${job.id} is already running` };
    }
    // round 5: a service's run never starts beside what its last run left — round 6: EVERY start of a service goes through
    // _startAfter (it starts at once when nothing is pending; a deferred reap, a kept process, a scope never seen empty is awaited)
    if (job.kind === 'service') {
      const vet = M.vetSpec(job);
      if (!vet.ok) { this._refuseRun(job, vet, 'manual'); return { error: vet.error }; }
      if (this._besideLive(job, 'manual')) return { error: `${job.id}'s last run is still running — stop it first` }; // round 7
      const last = job.runs && job.runs[job.runs.length - 1]; // round 8: its doubt checked first, never beside it
      // 主开发 r2228 (2): a press while a CUT STAMP STANDS is refused in its own reply and NOT KEPT — the walk it asks runs once more
      // (r1993: a later decision walks once more; a finished walk lifts the stamp, so the NEXT press goes at once) but nothing
      // starts from this press: its reply «not restarted … then start it again» stays true (the walk is off the hub's thread now)
      const cut0 = this._cutOf(last);
      if (cut0) {
        job.desiredUp = before.desiredUp; job.supervise = before.supervise;
        this._clearKept(job, last).then(() => { if (this._cutOf(last)) this._doubtBlocks(job, last, 'manual'); }).catch(() => { });
        this._save();
        return { error: this._doorWords(job, last, cut0) };
      }
      // a press DEFERRED behind its last run's reap and refused later: undone, and every presser told (_startAfter's settle)
      joinPress();
      try { this._startAfter(job, 'manual', () => job.desiredUp && !['up', 'starting'].includes(job.state), { caller }); } catch (e) { if (e && (e.code === 'memory-budget' || e.code === 'storage_down')) this._undoRefusedPress(job); else delete job._press; return { error: e.message, ...(e && e.code ? { code: e.code } : {}), ...(e && e.budget ? { budget: e.budget } : {}), ...(e && e.storage ? { storage: e.storage } : {}) }; }   // 主开发 r8170 (3): the service's press carries its storage, undone   // B-b14a
      if (!job._starting) delete job._press;   // nothing pending: the press is settled (started, or refused above)
      this._save();
      if (['up', 'starting'].includes(job.state)) return this._startReply(job);   // 主开发 r10129 (MUST A): a service's start that waits for the disk is told so, never «started»
      if (job.state === 'waiting') return this._startReply(job); // lane vault-job-road r2: it waits for its values — nothing is «stopped first»
      // round 10: A START THAT WILL NOT HAPPEN IS ANSWERED BY ITS REFUSAL — the decision's one walk ran in this tick: a cut one is
      // the doubt's door, in the words its journal line and its For-you notice carry (round 9 answered «ok — it starts only once
      // it is», and nothing walked again: the service stayed down for good)
      const cut = this._cutOf(last), doubt = this._runDoubt(job, last);
      if (cut) return { error: this._doorWords(job, last, cut) };
      // B-d8f4 (9), 主开发 r1993: what its last run KEPT is walked OFF the hub's thread — this answer cannot hold the walk's verdict, so
      // it promises no start: checked first, started once proven, else not started — and THIS presser is told the refusal by name
      // when the walk answers (_tellNotStarted): a start that will not happen is still answered by its refusal, one beat later
      const lk = last && last.left, keptWalk = !doubt && !!(lk && lk.kept && !lk.cleared && !lk.gone);
      if (keptWalk && caller && job._press) this._pressJoins(job, job._press.owed || (job._press.owed = []), caller);
      const after = doubt ? `its previous run cannot be proven gone (${doubt}) — it starts if that is proven within ${this._graceMs() / 1000} s, else it is not started (its events say)` : keptWalk ? 'what its last run left running is checked and stopped first — it starts once that is proven, else it is not started and you are told why' : 'what its last run left running is stopped first';
      // lane vault-job-road r2 (the review): a start DEFERRED behind its last run whose values would wait now is a wait, said as
      // one — never «started» for a run the gate will park
      return this._startReply(job, { after });   // and its values' wait if they would wait now (the ONE answer)
    }
    joinPress();
    try { this._spawn(job, 'manual', { caller }); } catch (e) { if (e && (e.code === 'memory-budget' || e.code === 'storage_down')) this._undoRefusedPress(job); else delete job._press; return { error: e.message, ...(e && e.code ? { code: e.code } : {}), ...(e && e.budget ? { budget: e.budget } : {}), ...(e && e.storage ? { storage: e.storage } : {}) }; } // B-f8c7: the run-time vet's refusal is an answer · B-b14a: the budget's too
    delete job._press;
    this._save();
    return this._startReply(job); // lane vault-job-road r2 / 主开发 r10129 (MUST A): a wait — its values, its storage, the disk — is said as one
  }
  /** THE BOUND, CHANGED (lane jobs-memory-bound) — from the job's properties (the owner) or `vibespace-job memory` (its owner
   *  conversation): a per-job value, or null / 'inherit' = back to THE LADDER. It applies from the NEXT run (the running
   *  process keeps the bound it started under); a cron's lands on its task (and its child) — the fire runs that. */
  /** THE GRANT (the manager design's piece 7, 主开发 2026-11-17 05:02Z / 05:13Z): «may wake its conversation when that
   *  conversation was ended on purpose» — one field on the job or schedule row (DW.GRANT_FIELD), default no, said ONCE per job
   *  and it holds, with `wakeGrantBy {by, at, kind, name}` beside it (who set it — the window's wake line names it). THREE
   *  writers and no fourth: the PERSON (on the page — no bearer + the page verdict; in process the jobs wiring's setWakeGrant,
   *  which the proposal card's press will call once lane login-request-card's unit binds it), a MANAGER KEY holding the verb
   *  jobs.wakeGrant (the person's delegation), and nobody else: a plain agent token is refused BY NAME (GRANT_REFUSAL names the
   *  doors that exist today). A cron's RUN carries none — its schedule's is read.
   *  `by` = { kind: 'person' | 'key', by: the actor, name? } */
  /** THE ONE DOOR FOR A CHANGE OF A WAKE GRANT (lane lg-store-writes — 主开发's shape of 2026-11-20 08:17Z, after three rounds whose
   *  musts came from the cure itself): set or withdrawn, EVERY caller goes through it — the person's act route, the key's verb
   *  jobs.wakeGrant, the proposals' card, the END card's ticks (test-end-proposal's census finds any other caller of the apply red).
   *  `changes` = [{ job | id, grant }] is ONE ACT: the changes applied, the writer asked ONCE for the whole act, its landing awaited
   *  OFF THE LOOP on the writer's own bound (durable — never a synchronous wait on a queued write).
   *   LANDED ⇒ every row done.
   *   NOT LANDED ⇒ ONE TRUTH: exactly what this act changed is restored (each field only if it still holds this act's value), so
   *     memory, the wake's judge and the disk agree; every changed row answers `not_now` BY NAME — nothing was changed.
   *   INSIDE THE WAITING WINDOW the judge (wakeGrantOf) reads a SET as not yet made and a WITHDRAW as made: no wake is ever allowed
   *     on a grant that is then restored, and a grant being withdrawn wakes nothing (its words wait, as for any refused wake).
   *  A GIVE-BACK (row B-ce17: the END card's ticks over an end its machine refused) is a change too: `back` = { before, said }, of the row an
   *  earlier act answered: what stood before that act stands again, WHO SET IT too (a key's grant never becomes the person's), and only
   *  while nobody has spoken of that grant since: one who asked for what already held has chosen it too, and it stays (`moved`). Only this process's own
   *  code can name one (the routes and the verb build their changes from a grant alone).
   *  → { ok, code?, why?, rows: [{ id, ok, changed, code?, error?, [GRANT_FIELD], wakeGrantBy, before?, said?, moved? }] } (`before`: { on, by }, on a changed row, with `said`: which word on this grant it was) */
  async changeWakeGrants(changes, { by = null, timeoutMs = WAKE_GRANT_LAND_MS } = {}) {
    if (this.readOnly || !this.ready) { const error = this.lockHeldWords() || (this.initError ? `jobs engine down: ${this.initError}` : 'jobs engine not ready — retry shortly'); return { ok: false, code: 'not_ready', error, rows: [] }; }   // as its sibling writers
    if (!by || (by.kind !== 'person' && by.kind !== 'key')) return { ok: false, code: 'wake_grant_person_only', error: DW.GRANT_REFUSAL, rows: [] };
    const G = DW.GRANT_FIELD, rows = [], acted = [], act = {};   // `act`: this act's own token — the marks it sets are its own
    // THE STORAGE BEHIND (the round's should): the jobs file's last landing did not come within its bound (or its write failed) —
    // refused BEFORE anything is applied, so the common stalled case never enters the waiting window
    let behind = null;
    try { behind = (this._writer().whyNotDurable && this._writer().whyNotDurable(this.file)) || null; } catch { behind = null; }
    const refuse = (job, code, error, extra = null) => rows.push({ id: job.id, ok: false, changed: false, code, error, ...(extra || {}), [G]: job[G] === true, wakeGrantBy: job.wakeGrantBy || null });
    const refusedCode = () => { const r = rows.find((x) => !x.ok); return r ? { code: r.code, why: r.error, ...(r.behind ? { behind: true } : {}) } : {}; };
    const release = () => { for (const a of acted) { const m = this._grantActs.get(a.job.id); if (m && m.act === act) this._grantActs.delete(a.job.id); } };
    const restore = (j, was) => { if (was.on) { j[G] = true; j.wakeGrantBy = was.by; } else { delete j[G]; delete j.wakeGrantBy; } };
    // ONE TRUTH: exactly what this act applied goes back (ordered acts: nothing else moved it meanwhile)
    const putBack = (what) => {
      for (const a of acted) {
        const j = a.job;
        if ((j[G] === true) !== a.after.on || (j.wakeGrantBy || null) !== a.after.by) continue;
        restore(j, a.before); this._grantSaid.set(j, a.saidWas);
        this._touch(j, { what: `${what} — ${a.before.on ? 'it may wake' : 'it does not wake'} its conversation after that conversation is ended on purpose, unless the storage takes the change late (the next read shows what holds)` });
        try { this.d.broadcast('jobs-updated', { id: j.id }); } catch { }
      }
    };
    let landed = false;
    // the try opens BEFORE the loop that applies and marks (主开发 10:05Z): a throw on a later row of the act puts back what the act
    // applied and lets its marks go — never a mark left set until a restart
    try {
      for (const c of Array.isArray(changes) ? changes : []) {
        const job = c && (c.job || this.jobs.get(String(c.id || '')));
        if (!job) { rows.push({ id: c && (c.id || null), ok: false, changed: false, code: 'not_found', error: 'no such job' }); continue; }
        if (job.cronParent) { rows.push({ id: job.id, ok: false, changed: false, code: 'bad_args', error: `refused: ${job.id} is a run of the schedule ${job.cronParent} — the grant is the schedule's` }); continue; }
        // ONE AT A TIME (主开发's must, 08:50Z): an act still waiting on this job (another caller's, or this act's own earlier row) —
        // refused by name, nothing applied: never on top of its unlanded value, never «already as asked» from it
        if (this._grantActs.has(job.id)) { refuse(job, 'busy', WAKE_GRANT_BUSY); continue; }
        // THE STORAGE BEHIND — above the no-op (主开发 10:05Z): while the writer reports the file behind, the value in memory may be a
        // put-back that has not landed, so not even «already as asked» is said from it
        if (behind) { refuse(job, 'not_now', WAKE_GRANT_BEHIND, { behind: true }); continue; }
        const back = c.back || null, on = back ? !!back.before && back.before.on === true : c.grant === true;
        const saidWas = this._grantSaid.get(job) || 0;
        if (back && (!back.before || saidWas !== back.said)) { rows.push({ id: job.id, ok: true, changed: false, moved: true, [G]: job[G] === true, wakeGrantBy: job.wakeGrantBy || null }); continue; }   // somebody spoke of it since: theirs stands
        if (!back) this._grantSaid.set(job, ++this._grantSeq);   // a word that changes nothing counts too
        if ((job[G] === true) === on) { rows.push({ id: job.id, ok: true, changed: false, [G]: on, wakeGrantBy: job.wakeGrantBy || null }); continue; }   // (no act waits on it and the writer is not behind: the value is the last verdict's)
        const before = { on: job[G] === true, by: job.wakeGrantBy || null };
        if (back) { restore(job, back.before); this._touch(job, { what: `${on ? 'may wake' : 'does not wake'} its conversation after that conversation is ended on purpose, as before: the end this was changed for did not happen` }); }
        else this._applyWakeGrant(job, on, by);
        const after = { on, by: job.wakeGrantBy || null };
        this._grantActs.set(job.id, { act, on });   // THE MARK IS THIS ACT'S: the judge reads a SET in it as not yet made; only this act lets it go
        acted.push({ job, before, after, saidWas, back: !!back });
        rows.push({ id: job.id, ok: true, changed: true, [G]: on, wakeGrantBy: after.by, before, said: this._grantSaid.get(job) });
      }
      if (!acted.length) return { ok: rows.every((r) => r.ok), ...refusedCode(), rows };
      this._save();
      try { landed = !!(await this._writer().durable(this.file, { timeoutMs })); } catch { landed = false; }
      if (landed) { release(); for (const a of acted) { try { this.d.broadcast('jobs-updated', { id: a.job.id }); } catch { } } return { ok: rows.every((r) => r.ok), ...refusedCode(), rows }; }
      putBack('the wake grant change was not saved in time and was put back');
      this._save();
    } catch (e) {
      try { putBack(`the wake grant change failed (${(e && e.message) || e}) and was put back`); this._save(); } catch { /* the throw below says it */ }
      throw e;
    } finally { release(); }
    this.d.log(`[jobs] a wake grant change of ${acted.length} job(s) did not land in ${Math.round(timeoutMs / 1000)} s — put back; said not now`);
    const beforeOf = new Map(acted.map((a) => [a.job.id, a.before])), late = acted[0].back ? WAKE_GRANT_NOT_GIVEN_BACK : WAKE_GRANT_NOT_LANDED;   // an act is one or the other
    return { ok: false, code: 'not_now', why: late, rows: rows.map((r) => (beforeOf.has(r.id) ? { ...r, ok: false, changed: false, code: 'not_now', error: late, [G]: beforeOf.get(r.id).on, wakeGrantBy: beforeOf.get(r.id).by } : r)) };
  }
  /** the change in memory only — THE ONE DOOR above is its only caller (its write, its landing and its restore are the door's) */
  _applyWakeGrant(job, on, by) {
    if (on) { job[DW.GRANT_FIELD] = true; job.wakeGrantBy = { by: String(by.by || by.kind), at: now(), kind: by.kind, ...(by.name ? { name: String(by.name).slice(0, 80) } : {}) }; }
    else { delete job[DW.GRANT_FIELD]; delete job.wakeGrantBy; }
    const who = by.kind === 'person' ? 'the person' : `the key ${by.name ? '«' + String(by.name).slice(0, 80) + '»' : by.by}`;
    this._touch(job, { what: on ? `may now wake its conversation after that conversation is ended on purpose (set by ${who})` : `no longer wakes its conversation after that conversation is ended on purpose (cleared by ${who})` });
  }
  /** the doors' rows for these jobs (piece 7): the facts each row needs, the NAME through the ONE accessor (labelOf); a CLEARED
   *  job answers its id (the clear honoured at the read) */
  wakeRowsOf(jobs) { return DW.wakeChoiceRows((jobs || []).filter(Boolean).map((j) => ({ id: j.id, label: j.clearedAt ? j.id : this.labelOf(j), schedule: j.kind === 'cron' ? (j.schedule || true) : null, nextFireAt: j.nextFireAt || null, grant: j[DW.GRANT_FIELD] === true, grantBy: j.wakeGrantBy || null }))); }
  /** the grant a delivery's job carries — read AT THE LINE → {granted, by}. A cron's RUN carries none of its own: its grant is
   *  its SCHEDULE's, read there only (主开发 12:46Z MUST 4 — a run's own field was a fourth writer no door could clear) */
  wakeGrantOf(jobId) {
    const j = this.jobs.get(jobId) || null;
    if (!j && this._unread.store && this._unread.store.early) return { granted: false, by: null, notRead: true };   // B-574d: before this engine's first read — not known, never «no»
    const g = j && (j.cronParent ? this.jobs.get(j.cronParent) : j);
    const waiting = g && this._grantActs.get(g.id);
    return g && g[DW.GRANT_FIELD] === true && !(waiting && waiting.on) ? { granted: true, by: g.wakeGrantBy || null } : { granted: false, by: null };   // (a SET still waiting for its landing is not yet made — the door's window)
  }
  setMemory(job, raw, { byUser = false } = {}) {
    if (this.readOnly) return { error: this._roWords() };
    let mb = null;
    if (raw !== null && raw !== undefined && raw !== '' && raw !== 'inherit') {
      const v = M.memoryValueVerdict(raw, { byUser });
      if (!v.ok) return { error: v.error };
      mb = v.mb;
    }
    const task = job.kind === 'cron' && job.action && job.action.type === 'spawn-task' && job.action.task ? job.action.task : null;
    const targets = task ? [task, ...[...this.jobs.values()].filter((k) => k.cronParent === job.id)] : [job];
    const cur = targets[0].memoryMb === undefined || targets[0].memoryMb === null ? null : targets[0].memoryMb;
    const said = (e) => ({ memoryMb: e.mb, memoryAskedMb: e.askedMb !== undefined ? e.askedMb : e.mb, memorySource: e.source, memoryCap: e.cap || null });
    if (cur === mb) return { ok: true, unchanged: true, ...said(M.memoryMbOf(targets[0], this._memoryCtx())) }; // nothing changes, nothing is written
    for (const t of targets) { if (mb === null) delete t.memoryMb; else t.memoryMb = mb; }
    const eff = M.memoryMbOf(targets[0], this._memoryCtx());
    const capped = eff.cap ? ` — capped by ${M.capWords(eff.cap)} (asked ${eff.askedMb ? M.memoryWords(eff.askedMb) : 'unbounded'})` : '';
    this._touch(job, { what: `memory bound ${mb === null ? 'back to the default' : 'set'}: ${eff.mb ? M.memoryWords(eff.mb) : 'unbounded'}${capped} (${eff.source}; from its next run)` });
    this._save();
    return { ok: true, ...said(eff) };
  }
  /** r3327: a service that can own a Ports row — it asks to publish on a port, or holds one */
  _mayOwnForward(job) { return !!job && job.kind === 'service' && ((!!job.publish && (job.ports || []).length > 0) || !!job._pfId); }
  /** r3327: port-forwards.json held (its read failed) — a removal that would leave a row nobody owns waits */
  _portsHeld() { try { const pf = this.d.getPorts && this.d.getPorts(); return !!(pf && typeof pf.heldWords === 'function' && pf.heldWords()); } catch { return false; } }
  /** r3327: does this engine KNOW the job a row names? true (live or archived), false (it can say: no such job), null (it cannot say:
   *  not ready, read-only or its records held) — the Ports panel's «its background job is gone» */
  ownerKnown(id) {
    if (!this.ready || this.readOnly || this._recordsHeld()) return null;
    const live = this.jobs.get(id);
    if (live) return !LS.isSkeleton(live) ? true : null;
    if (!this.archive) return null;   // r3660: the archive not loaded yet — never read here (the Ports broadcast asks this per row)
    try { return this.archivedById(id) ? true : false; } catch { return null; }
  }
  /** r3660: does the job a row names still ask for that row's address (on that port)? false ONLY when this engine can say so: it KNOWS
   *  the job (live or archived) and the job no longer asks (stopped, archived, publish off, another port) with no start of its own in
   *  flight; null = it cannot say (unknown keeps). The Ports store's heal sweep never publishes again a row this answers false for */
  ownerAsks(id, port) {
    if (this.ownerKnown(id) !== true) return null;
    const job = this.jobs.get(id);
    if (!job) return false;   // archived: it asks for nothing
    if (job._publish && job._publish.state === 'publishing') return true;
    return job.kind === 'service' && !!job.publish && ['up', 'starting'].includes(job.state) && Number((job.ports || [])[0]) === Number(port);
  }
  /** 主开发 r15165 (a), r15478: A STOP STILL OWED REMOVES NOTHING — the job stays, so the pass goes on asking for it, and the refusal names the wait */
  _rmWaits(job, run) { return { error: `${job.id}: ${termOwedWords(run._termOwed)} — its record is kept: remove it once it is seen stopped, or remove it with --orphan (whatever it left runs on, tracked nowhere)`, code: 'not_judged', waits: 'signal' }; }
  /** `byUser`: the PERSON'S OWN removal (their page's route says so; an agent's says nothing). It closes every For-you item of the job; an agent's closes the job's question alone (row B-dffb) */
  rm(job, { stop, orphan, byUser = false } = {}) {
    if (this.readOnly) return { error: this._roWords() };
    // r3287 (round wbbbpdgvd, line ten): a SERVICE's removal while port-forwards.json is held is REFUSED by name — its public address could
    // not be taken down, and an unknown row is kept (never read as removed); the stop is not refused
    // r3327: only a service that can own a row (it asks to publish, or holds one); a remove-with-stop STOPS it and refuses only the removal
    if (this._mayOwnForward(job) && this._portsHeld()) {
      { const r0 = job.runs && job.runs[job.runs.length - 1]; if (stop && r0 && !r0.endedAt && recWaits(this._recKept(job, r0, 'pid.json'))) return { error: `${RM_PORTS_HELD} — and its process record has not been read yet, so its stop was not asked: ask again in a moment`, code: 'ports_unread', waits: 'record' }; }   // 主开发 r14210 should 6
      if (stop && this._verifyAlive(this._readStamp(job))) { const s = this.stop(job, { force: false }); if (s && s.error) return s; return { error: RM_PORTS_HELD_STOPPED, code: 'ports_unread', stopped: true, ...(s && s.waits === 'signal' ? { error: `${RM_PORTS_HELD} — ${s.words}`, stopped: undefined, waits: 'signal' } : {}) }; }   // r3660: «stopped» only when the stop happened (else its own words; 主开发 r15478: a signal that did not go stopped nothing)
      return ['up', 'starting'].includes(job.state) ? { error: RM_PORTS_HELD, code: 'ports_unread' } : { error: RM_PORTS_HELD_STOPPED, code: 'ports_unread', stopped: true };
    }
    if (this._notifsUnread && job && job.clearedAt) return { error: this._notifsClearedWords(job.id), code: 'notifs-unread' };   // the B-f276 remainder (5), its read r2 (M2)
    const sa = this._stampAnswer(job), lastRun = job.runs && job.runs[job.runs.length - 1], unknown = sa.state === 'unknown' && !!lastRun && !lastRun.endedAt && !this._waitsForDisk(lastRun);   // B-f276, the stamp unit (d)
    if (unknown && !orphan && !stop) return { error: `${job.id}'s last run's process record could not be read (${sa.code}) — it may still run, so its record is not removed; VibeSpace reads it again by itself. A person may stop it (vibespace-job stop ${job.id}: ends that run on purpose, nothing signalled from the record), then remove it; or remove it with --orphan (whatever it left runs on, tracked nowhere)` };
    if (unknown && stop) { const s = this.stop(job, { force: false }); if (s && s.code === 'hub-is-main') return s; if (s && s.waits === 'record') return { error: `${job.id}: a stop was asked, but its process record has not been read yet — nothing was signalled and its record is kept: it is not removed. Remove it once it is seen stopped, or remove it with --orphan (whatever it left runs on, tracked nowhere)`, code: 'record_unread', waits: 'record' }; }   // the way out first: that run ended on purpose (主开发 r14118 S1: a stop that WAITS removes nothing)
    if (unknown && orphan) this.d.log(`[jobs] ${job.id} ORPHANED by request — its process record unread, whatever its run left abandoned`);
    // r12854 R1: A REMOVAL NEVER READS «NOT KNOWN» AS «NOT ALIVE» — an act read that did not answer takes the unknown record's roads beside it
    // 主开发 r12979 (a): a last run PROVEN ended asks no act read where that read is a child (the listing road: one synchronous ps, up to its
    // 3 s bound, at a person's press, whose answer the removal would not use); on a procfs the read stays (no child, nothing changes there)
    const proven = this._endProven(lastRun), skipRead = !unknown && proven && this._listingRoad();
    const liveA = unknown || skipRead ? null : this._actLive(sa.stamp), unjudged = !unknown && liveA === null && !proven;   // r12907 K4: a run proven ended is removed as before, whatever the one read answers
    if (unjudged && !orphan && !stop) return { error: `${job.id}'s last run could not be judged just now (${this._unjudgedWhy()}) — it may still run, so its record is not removed; VibeSpace asks again by itself. A person may stop it (vibespace-job stop ${job.id}), then remove it; or remove it with --orphan (whatever it left runs on, tracked nowhere)` };
    if (unjudged && stop) {   // r12858 (2): THE STOP IS ASKED (its road, its intent kept) and THE REMOVAL REFUSED BY NAME — nothing may have been signalled
      const s = this.stop(job, { force: false }); if (s && s.code === 'hub-is-main') return s;
      const waits = s && s.waits ? s.waits : this._termOwes(lastRun) ? 'signal' : null;   // 主开发 r15192 (2): the stop that waits, named as its neighbours name it
      return { error: `${job.id}: a stop was asked; its process could not be judged just now, so nothing may have been signalled and its record is kept — remove it once it is seen stopped, or remove it with --orphan (whatever it left runs on, tracked nowhere)`, code: 'not_judged', ...(waits ? { waits } : s && s.ok && s.hadProc ? { stopped: true } : {}) };   // «stopped» only where the stop happened
    }
    if (unjudged && orphan) this.d.log(`[jobs] ${job.id} ORPHANED by request — its process not judged, whatever its run left abandoned`);
    const alive = liveA === true;
    if (alive && !stop && !orphan) return { error: `${job.id} is still running — vibespace-job rm ${job.id} --stop (kill then remove), or --orphan to abandon the live process (tracked nowhere after that)` };
    if (alive && stop) { const s = this.stop(job, { force: false }); if (s && s.code === 'hub-is-main') return s; }   // B-2c5c: never removed while it runs as this hub
    if (alive && stop && this._termOwes(lastRun)) return this._rmWaits(job, lastRun);   // 主开发 r15478: its signal did not go: a record is not dropped over a stop still owed
    if (alive && orphan) this.d.log(`[jobs] ${job.id} ORPHANED by request — live pid abandoned`);
    const addressKept = !!(alive && orphan && this._mayOwnForward(job));   // r3327: its forward and public address stay (its process runs on): said
    const last = job.runs && job.runs[job.runs.length - 1];
    if (job.kind === 'cron') for (const k of this.jobs.values()) if (k.cronParent === job.id) this._settleWait(k, 'its schedule was removed'); // lane vault-job-road: a removed cron's waiting run never starts
    if (job.kind === 'cron') this._endDiskWaits(job, 'removed');   // 主开发 r10007 (m1) / r10129 (R5): …nor a child's start that waits for the disk (a turn nobody keeps)
    if (this._waitsForDisk(last)) this._waitedNotStarted(job, last, 'removed while it waited for the disk');   // B-574d family (4) (r11620, interleaving (3)): its spec forgotten, its press answered
    this.jobs.delete(job.id); this._dirty = true; this._save();
    try { this.d.onRunEnded?.(job, null); } catch { }   // round wxzvih2as's MUST (1): A PERSON's REMOVAL BEATS THE COPIES: the person's removal releases the job's browser handle BY ID (a kept copy never keeps it)
    // B-0248 step 3: a stale archived copy of this live record (a crash between an archive's landing and jobs.json's) goes with it
    // …HIDDEN while it is taken out (r1908 (2): it showed as an archived row until that write landed — the job just removed)
    if (!this._archiveHandedIds.has(job.id) && (this.archiveUnknown() || !!this._unread.archive)) (this._takeOutOwed || (this._takeOutOwed = new Set())).add(job.id);   // row B-1ec1 slice C (主开发 r14721 point 3): the archive not read — its take-out OWED to the whole answer (_takeOutsOwed), never skipped for good
    else if (!this._archiveHandedIds.has(job.id) && !this._unread.archive && (this._archiveNext() || []).some((r) => r && r.id === job.id)) {
      this._archiveTakingOut.add(job.id);
      const w = this._writeArchive(this._archiveNext().filter((r) => r.id !== job.id), { onLanded: () => this._archiveTakingOut.delete(job.id) });
      if (!w.ok) this._archiveTakingOut.delete(job.id);
    } else if (!this._archiveHandedIds.has(job.id) && this._archivePending && (this.archive || []).some((r) => r && r.id === job.id)) {   // (a handed id is its sweep's: _sweepLanded hides it)   // its fresh read: the write in flight already lacks it, the landed archive still lists it
      this._archiveTakingOut.add(job.id);
      this._ride(this.archiveFile, 'the stale copy hidden', () => this._archiveTakingOut.delete(job.id));
    }
    (this._removalOwed || (this._removalOwed = new Map())).set(job.id, job);   // its logs stay in the sweep's keep set until the landing
    // lane lg-store-writes (the moved2 cure 2 — THE STEP RIDES THE LANDING, no roll back): what cannot be undone — its kept processes
    // ended, its For-you items resolved — runs once jobs.json holds the removal; a kill first brings the job back whole. The
    // route's reply waits its bound (persisted): not landed yet ⇒ said, and the rest follows by itself at the landing
    this._ride(this.file, 'the removal', () => {
      if (this._removalOwed && this._removalOwed.get(job.id) === job) this._removalOwed.delete(job.id);
      if (last && last.endedAt) this._clearKept(job, last).catch(() => { }); // round 5: a removed service keeps nothing running
      try { this.d.resolveJobAsk && this.d.resolveJobAsk(job.id, { onlyAsk: !byUser }); } catch { } // its question is moot with it; what it TOLD its person (an end, a park, a missed time, a reminder) waits for them, unless the removal is theirs
      // lane vault-job-approval: a removed job leaves no open approval card, and no approval — its id leaves every vault-job row (a
      // new job asks again), AFTER it left the registry so nothing re-judges it; both ride the landing (a kill first: the job back
      // whole, its card and its approval kept)
      this._vaultAskOver(job);
      this._vaultGone([job]);
    });
    try { this.d.broadcast('jobs-updated', { id: job.id, removed: true }); } catch { }
    return { ok: true, ...(addressKept ? { addressKept: true } : {}) };
  }
  progress(job, text) { job.progress = String(text).slice(0, 300); this._touch(job); return { ok: true }; }
  ask(job, panel) {
    const v = M.validatePanel(panel);
    if (!v.ok) return { error: v.error };
    // r6 D-F5: the panel's identity only grows (persisted `interaction.seq`) — never 1 again after an answer or an expiry
    job.interaction = job.interaction || { pending: null, answers: [] };
    const version = M.nextInteractionSeq(job.interaction);
    job.interaction.seq = version;
    job.interaction.pending = { panel, version, postedAt: now(), timeoutS: panel.timeoutS || 1800 };
    if (job.kind === 'task' && ['up', 'starting'].includes(job.state)) job.state = 'awaiting-user';
    this._touch(job, { what: 'needs your input — open its panel', verb: 'answers' });
    this._save();
    // the moved2 census (its jobs pass): THE STEP RIDES THE LANDING — the For-you item filed and the owner told only once jobs.json holds
    // the panel (a kill first leaves no item open for a panel the disk never held); a panel answered or withdrawn meanwhile files nothing
    this._ride(this.file, 'the panel asked', () => {
      const pend = job.interaction && job.interaction.pending;
      if (!pend || pend.version !== version) return;
      this._forYou(job, M.forYouCopy(job, 'ask'));
      this._notifyOwner(job, { what: 'posted an interaction panel and is awaiting an answer' });
      this._save();
    });
    return { ok: true, version };
  }
  /** B-8bd5: the job that FILED a panel may WITHDRAW it once its cause is gone (a monitor's alarm that cleared) — the panel closed,
   *  its For-you item resolved, a waiting `answers --wait` woken, said in its events; no panel open: answered, nothing changed */
  withdrawAsk(job, { self = false } = {}) {   // `self`: the job withdrew its own question (its jbt_) — it knows; nothing echoes on its stdin
    if (this.readOnly) return { error: this._roWords() };
    const p = job.interaction && job.interaction.pending;
    if (!p) return { ok: true, already: 'no panel of this job is open' };
    if (p._answering) return { ok: true, already: p._answering.withdrawn ? 'its withdraw is being saved — the panel closes when it lands' : 'its answer is being saved — the panel closes when it lands' };   // r9287 (g): the person's answer came first (r9404: or a withdraw — said by what is landing)
    // its adversarial read r1: the withdraw is a RECORD in the answers (as an expiry is) — a loop waiting on `answers --wait` learns
    // the panel is gone, whoever closed it
    const wrec = { withdrawn: true, version: p.version, ts: now() };
    // THE RELEASE'S ORDER (the census cure's hunt, finding 8 — 主开发 19:44Z: a file ANOTHER PROCESS reads is written first, the record
    // after): the stdin-open job's answers file (its wrapper tails it) gets the withdraw first. 主开发 r9287 (B-574d unit 1 (g)): through
    // the run's ONE answers queue on the store writer (an answer's line and a withdraw's land in the order they were made) — and the
    // record's change RIDES THE LINE's LANDING, as an answer's does. Its wait woken and the For-you item resolved ride jobs.json's landing
    const run = job.stdinOpen && !self && job.runs && job.runs[job.runs.length - 1];   // 主开发 21:46Z: a stdin-open job reads a withdraw BY ITS OWNER on its stdin — never an echo of its own
    const af = run ? path.join(this._ctlDir(job, run.startedAt), 'answers.jsonl') : null;
    const take = () => {
      job.interaction.answers = job.interaction.answers || [];
      job.interaction.answers.push(wrec);
      if (job.interaction.answers.length > 50) job.interaction.answers.splice(0, job.interaction.answers.length - 50);   // its read r2: the same cap as an answer's
      const closed = job.interaction.pending === p;
      if (closed) { job.interaction.pending = null; if (job.state === 'awaiting-user') job.state = 'up'; }
      this._touch(job, { what: `withdrew its panel #${p.version} (its cause is gone)`, verb: 'answers' });
      this._save();
      this._ride(this.file, 'the panel\'s withdraw', () => {
        this._resolveAns(job);
        if (closed) { try { this.d.resolveJobAsk && this.d.resolveJobAsk(job.id); } catch { } }   // r9404 (d): never a newer panel's item
      });
    };
    if (!af) { take(); return { ok: true, version: p.version }; }
    p._answering = wrec;
    this._answersStore(af).queue(JSON.stringify(wrec) + '\n', () => { delete p._answering; take(); }, () => { delete p._answering; take(); });   // r9404: a run folder gone — the withdraw stands (no process reads it)
    return { ok: true, version: p.version, landing: true };
  }
  answerPanel(job, answers) { // user-side (routes verify user auth)
    const p = job.interaction && job.interaction.pending;
    // r6 D-F5: the answer names its panel — missing or another panel's ⇒ refused by name, nothing recorded
    const vv = M.answerVersionVerdict(p, answers);
    if (!vv.ok) return { error: vv.error, code: vv.code, ...(p ? { version: p.version } : {}) };
    const v = M.validateAnswers(p.panel, answers);
    if (!v.ok) return { error: v.error };
    // 主开发 r9287 (B-574d unit 1 (g)): one answer a panel while its line is on its way — a second press is refused by name (the first is
    // being saved), never a second line the job would read for the same panel
    if (p._answering) return { error: p._answering.withdrawn ? 'the job withdrew this panel — it closes when that is saved' : 'its answer is being saved — the panel updates when it lands', code: 'answer-landing', version: p.version };   // r9404 (a): said by what is landing
    const rec = { ...answers, version: p.version, ts: now() }; // `version` = the panel's own (never the request's spelling)
    // THE RELEASE'S ORDER (the census cure's hunt, finding 7 — 主开发 19:44Z: a file ANOTHER PROCESS reads is written first, the record
    // after): the wrapper's answers file gets the answer BEFORE the record is changed — a kill between them leaves the answer with the
    // child and the panel open on disk (a harmless re-ask), never a closed panel whose child waits for ever. 主开发 r9287 (B-574d unit 1
    // (g)): the line is HANDED to the store writer (an append store a run, in order) — so the record's change RIDES THE LINE's LANDING:
    // until then the panel shows nothing new (the answer is not recorded yet); a run with no stdin open has no line, and its record
    // changes at once
    const run = job.stdinOpen && job.runs && job.runs[job.runs.length - 1];
    const af = run ? path.join(this._ctlDir(job, run.startedAt), 'answers.jsonl') : null;   // the file the job reads, named FIRST: the record follows its landing
    const take = () => {
      if (p) delete p._answering;
      job.interaction.answers = job.interaction.answers || [];
      job.interaction.answers.push(rec);
      if (job.interaction.answers.length > 50) job.interaction.answers.splice(0, job.interaction.answers.length - 50);
      const closed = job.interaction.pending === p;   // r9404 (d): the landing closes ONLY the panel it answered — a new panel posted meanwhile stays open
      if (closed) { job.interaction.pending = null; if (job.state === 'awaiting-user') job.state = 'up'; }
      this._touch(job, { what: 'the user answered its panel', verb: 'answers' });
      this._save();
      // lane lg-store-writes (the moved2 cure 2 — THE STEP RIDES THE LANDING, no roll back): the record in MEMORY holds the answer at
      // once (the act is taken: `vibespace-job answers` read through the hub shows it); the job's wait woken, the For-you item closed,
      // its owner told ride jobs.json's landing. The route's reply waits its bound (persisted): not landed yet ⇒ said, and they follow
      // by themselves at the landing (the moved2 cure 3: the words made true)
      this._ride(this.file, 'the panel\'s answer', () => {
        this._resolveAns(job);
        if (closed) { try { this.d.resolveJobAsk && this.d.resolveJobAsk(job.id); } catch { } } // clear the needs-your-input inbox entry (owner report: it lingered after submit) — r9404 (d): never a newer panel's
        this._notifyOwner(job, { what: 'the user answered its panel — vibespace-job answers ' + job.id });
        this._save();
      });
    };
    if (!af) { take(); return { ok: true }; }
    if (p) p._answering = rec;
    this._answersStore(af).queue(JSON.stringify(rec) + '\n', take, () => { if (p) delete p._answering; this._touch(job, { what: 'its panel\'s answer was not written — its run\'s folder is gone; the panel is still open', verb: 'answers' }); });   // r9404: a run folder gone — the answer not taken, the panel open; r9488: told on the row (the page)   // the wrapper's answers tail first — the record at its landing
    return { ok: true, landing: true };
  }
  _resolveAns(job) {
    const ws = this.ansWaiters.get(job.id);
    if (ws) { this.ansWaiters.delete(job.id); for (const w of ws) { clearTimeout(w.timer); try { w.resolve(); } catch { } } }
  }
  async waitFor(map, jobId, ms) {
    ms = Math.min(Math.max(ms || 0, 0), 600_000); // server clamp
    if (!ms) return;
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      timer.unref?.();
      const list = map.get(jobId) || [];
      if (list.length >= 8) { clearTimeout(timer); return resolve(); } // waiter cap per job
      list.push({ resolve, timer });
      map.set(jobId, list);
    });
  }
  /** THE HEAD of a job (row B-9a2a): what a list says of one it does not draw — its folded line's name, count, state and time, whether a person has
   *  seen it. The fields a snapshot has, by the same rules; none of its brief, its commands or its runs, which cost the most to tell. `head: true` says so */
  headOf(job) {
    const run = job.runs && job.runs[job.runs.length - 1];
    return { id: job.id, head: true, kind: job.kind, name: job.name ? this.labelOf(job) : job.name, state: job.state, desiredUp: job.desiredUp, createdAt: job.createdAt, clearedAt: job.clearedAt || null, reclearedAt: job.reclearedAt || null,
      run: run ? { startedAt: run.startedAt, endedAt: run.endedAt || null } : null, ack: M.ackState(job) };
  }
  snapshot(job, { tail = 0, author = false, logRead = null } = {}) {   // r11030 (1): `logRead` = logTailOf's answer, read off the loop before
    const run = job.runs && job.runs[job.runs.length - 1];
    const over = oneTimeOver(job) === 'over';   // B-f576: a one-time schedule that never fires (again) — no next time, and its row offers no Resume
    const out = {
      // the NAME: whole for its AUTHOR (the agent route's owner lineage, the create echo), belted for every other reader — the
      // Jobs panel's card title, the ask window's title, another lineage (r4, claim r3-1 FINDING 3; the record keeps it raw)
      id: job.id, kind: job.kind, name: author || !job.name ? job.name : this.labelOf(job), note: job.note, state: job.state, publishedUrl: job.publishedUrl || null, publishStillUp: this._stillUpOf(job),
      // lane job-notice-dedupe: the down record is the state while the service runs (a re-publish in flight does not hide it);
      // a stopped service has none (teardown ends the episode)
      publishState: job.publishDown && job.publish && !job.publishedUrl ? 'failed' : job._publish ? job._publish.state : job.publish && !job.publishedUrl && job.publishNotOwned ? 'refused' : null, publishRefusal: job.publishNotOwned ? (job.publishRefusal || 'by-hand') : null, publishError: job.publishHeld || job.publishNotOwned || (job.publishDown && job.publishDown.error) || null, lastPublicUrl: job.lastPublicUrl || null,
      publishCause: (job.publishDown && job.publishDown.cause) || null, publishWhy: JN.whyOf(job.publishDown), publishSince: (job.publishDown && job.publishDown.sinceAt) || null, publishAttempts: (job.publishDown && job.publishDown.attempts) || 0,
      desiredUp: job.desiredUp, progress: job.progress || null, ports: job.ports, publish: job.publish,
      schedule: job.schedule, nextFireAt: over ? null : job.nextFireAt || null, ...(over ? { timePassed: true } : {}), context: this._contextFor(job, author),
      owner: { createdBy: job.owner?.createdBy, groups: job.owner?.groupsSnapshot || [] },
      access: job.access, createdAt: job.createdAt, cronParent: job.cronParent || null,
      notify: job.notify || 'inherit', lastNotify: job.lastNotify || null, subscribersCount: (job.subscribers || []).length, [DW.GRANT_FIELD]: job[DW.GRANT_FIELD] === true, wakeGrantBy: job.wakeGrantBy || null,   // piece 7: the grant + who set it
      notifyLog: (job.notifyLog || []).slice(-8),
      forYouLast: job.forYouLast || null,   // r4: each For-you copy's LAST verdict (past the journal's window; a cron's carries its run's)
      // full creation parameters (2.347.0, owner ask: agents must be able to
      // re-inspect what they registered) — env VALUES stay out (names only)
      cmd: job.cmd ? { argv: job.cmd.argv, cwd: job.cmd.cwd || null, envKeys: Object.keys(job.cmd.env || {}) } : null,
      ...((b) => (b ? { memoryBudget: { ...b, ...this._askFacts(job, b) } } : {}))(this._budgetFacts()),   // B-b14a: the instance's budget for running jobs — numbers only ({budgetMb, running, usedMb} or {…, unmeasured}); NO field without a limit
      mayRead: M.mayReadOf(job),   // B-3992: the jobs this job's token may READ beside itself (null: only itself)
      vault: VJ.refsOf(job).map((r) => ({ name: r.name, ref: r.ref })), waitFor: job.state === 'waiting' ? job.waitFor || null : null, waitWords: job.state === 'waiting' ? this._waitWordsOf(job.waitFor) : null, // lane vault-job-road: REFERENCES only, never a value
      // a cron's action TYPE (an enum: 'notify' | 'spawn-task' | null) — the panel words what --notify-user does per kind
      // (lane job-notify-user r2: the snapshot carried no action, so a notify cron read «when each run ends»)
      actionType: (job.action && typeof job.action.type === 'string' && job.action.type) || null,
      // a notify cron's --text, bounded (lane job-notify-user r3: show / poll print the reminder — the snapshot kept none, so an
      // agent whose message was cut could not recover it): WHOLE for its AUTHOR (`author` — the agent route's owner lineage),
      // belted for everyone else (the panel's frames, another lineage's show — and a line piece there, M.agentJobView)
      actionText: job.action && job.action.type === 'notify' && typeof job.action.text === 'string' ? (author ? job.action.text : this._agentWords(job.action.text)).slice(0, 500) : null,
      // a cron PARENT's run carries its own timeout / until inside the embedded task (verdict r1 F5: show printed «—»)
      envFrom: job.envFrom || [], restart: job.restart || null, timeoutMs: job.timeoutMs || M.spawnTaskOf(job).timeoutMs || null,
      // B-644d: a cron PARENT's fires run its embedded spawn-task, whose notifyOk the child inherits — the parent's own
      // field is never read (`vibespace-job run --at … --notify-ok` showed notifyOk=false for fires that notify);
      // notifyUser is the one reader's answer (lane job-notify-user: `show` printed nothing about the For-you copy)
      untilOutput: job.untilOutput || M.spawnTaskOf(job).untilOutput || null, notifyUser: M.notifyUserOf(job), ...(job.urgent === true ? { urgent: true } : {}), notifyOk: !!job.notifyOk || !!(job.action && job.action.type === 'spawn-task' && job.action.task && job.action.task.notifyOk),
      catchUp: job.catchUp || null, singleInstance: job.singleInstance !== false,
      // lane jobs-memory-bound: THE LADDER's answer now (a cron's: its task's), the rung its latest run measured, the park's
      // reason and the out-of-memory ends counted toward it
      ...(() => { const m = M.memoryMbOf(job.kind === 'cron' && job.action && job.action.task ? job.action.task : job, this._memoryCtx()); const own = job.kind === 'cron' && job.action && job.action.task ? job.action.task : job; return { memoryMb: m.mb, memoryAskedMb: m.askedMb !== undefined ? m.askedMb : m.mb, memorySource: m.source, memoryCap: m.cap || null, nodeHeap: (() => { const mh = M.memoryMbOf(own, this._memoryCtx({ hub: true })); return M.nodeHeapOf({ boundMb: mh.mb, source: mh.source, nodeOptions: ((own.cmd || {}).env || {}).NODE_OPTIONS }); })() }; })(), // B-d73c: the heap its Node gets — worked out from the SAME context as the spawn's flag (round wrpdo2eev 4: one number) · round 4: the NEXT run's (a live run's own rides its memoryBound.cap)
      memoryBound: run && run.memoryBound ? { ...run.memoryBound, words: M.boundWords(run.memoryBound) } : null, oomEnds: (job.supervise && job.supervise.oomEnds) || 0, // round 5: the record's words (an unbounded scope is never «0 MB»)
      parkedFor: (job.supervise && job.supervise.parkedAt && job.supervise.parkedFor) || null,
      // r1263: what the card says of a hub-main job — a service not restarted by itself, and (4c) a hub that runs under this job's bound
      hubMainDown: !!job.hubMainDown, runsHub: !!(run && !run.endedAt && this._hubMainOf(run, null)),
      run: run ? { startedAt: run.startedAt, ...(run.spawnedAt ? { spawnedAt: run.spawnedAt } : {}), ...(this._waitsForDisk(run) ? { diskWait: true } : {}), ranFrom: spawnOf(run), ...(run.unconfirmed ? { unconfirmed: true } : {}),   /* r10129 (R6): the run's clock, the one rule — null: no spawn, no time */ endedAt: run.endedAt || null, exit: run.exit ?? null, cause: run.cause || null, trigger: run.trigger, lastLine: run.lastLine || '', ...(run.lastLineNot ? { lastLineNot: String(run.lastLineNot) } : {}), ...(run._termOwed && !run.endedAt ? { termOwed: this._termOwedRow(run) } : {}), ...(run.tornRecord && !run.endedAt ? { tornRecord: { at: run.tornRecord.at || null, aside: String(run.tornRecord.aside || '') } } : {}), ...(run.left ? { left: { n: run.left.n, kept: !!run.left.kept, force: !!run.left.force, cleared: run.left.cleared || 0, gone: run.left.gone || 0, escaped: run.left.escaped || 0, outside: run.left.outside || 0, short: run.left.short || 0 } } : {}), ...(run.reach ? { reach: { unseen: run.reach.unseen || 0, walkCut: !!run.reach.walkCut, lookCut: !!run.reach.lookCut } } : {}), ...(M.runEndWords(run) ? { endWords: M.runEndWords(run) } : {}) } : null, // round 5: what it left running / the kill we made
      runsCount: (job.runs || []).length,
      // triage (§13): the server computes the acknowledgement over the FULL
      // record (the journal above is truncated to 8) — clients read, never derive
      ack: M.ackState(job),
      pendingPanel: !!(job.interaction && job.interaction.pending),
      answers: (job.interaction && job.interaction.answers || []).slice(-5),
      // "Clear content…" (2026-09-28): the clear's stamp — every surface words the name from it
      clearedAt: job.clearedAt || null, clearedBy: job.clearedBy || null, reclearedAt: job.reclearedAt || null,   // (a later clear that found no new words in the record moves only this one)
    };
    // a CLEARED job serves no log tail for a run the clear covered: that run's log file is the process's
    // own output (kept like a transcript until the 14-day GC), but no surface shows the words the owner
    // cleared — and it SAYS it withheld them (`logWithheld`: "(no log)" read as "there is none", verify r2).
    // A run that STARTED after the clear is new output and is served (a cron cleared once keeps its logs).
    if (tail && run && coveredByClear(job, run)) { out.logTail = ''; out.logWithheld = true; }   // r11226: the latest clear, the one rule
    else if (tail && run) {
      // 主开发 r11030 (1): THE TAIL IS READ OFF THE LOOP BEFORE THE SNAPSHOT (logTailOf → `logRead`) — never here. NOT READ IS NEVER EMPTY:
      // a tail that could not be read (or was not read for this answer) says so in its own words, never '' (that reads «no output»)
      if (logRead && typeof logRead.text === 'string') out.logTail = logRead.text;
      else { out.logTail = null; out.logNotRead = (logRead && logRead.notRead) || 'the log was not read for this answer'; }
    }
    return out;
  }
  /** 主开发 r11030 (1): THE LOG's READS LEAVE THE LOOP. A person's data folder can stand on a network file system, where a stat, an
   *  open and a read on the loop are a hold the person feels: every read of a run's current.log (the until scan's cursor, the tail a
   *  show / poll / the panel serves, the last line kept at a run's end) goes by the runtime's asynchronous calls, bounded as before.
   *  ONE window of `logPath` → { ok: true, buf, got, pos, size, missing?, rotated? } | { ok: false, code, words }:
   *   · `from` (a cursor): the bytes from it, at most `max`; a short count is answered AS READ (the cursor moves by it, r7308) and a
   *     log shorter than the cursor answers `rotated`; else the log's LAST `max` bytes, whole or not read (r7717);
   *   · A LOG THAT SHRANK OR CHANGED ITS FILE between the size read and the read (a window that came short, a size that fell, another
   *     file under the name) is read again ONCE, then SAID — never taken for the window;
   *   · NOT READ IS NEVER EMPTY: a read that fails answers its own words (a log not there is the fact `missing`, never a failure).
   *  The file is closed on every road. `this.d.logFs` is a suite's stand-in file layer (open → a handle with stat / read / close;
   *  stat), else fs.promises */
  async _logWindow(logPath, { from = null, max }) {
    const LF = this.d.logFs || fs.promises;
    for (let pass = 0; ; pass++) {
      let fh = null, why = null;
      try {
        fh = await LF.open(logPath, 'r');
        const st = await fh.stat();
        if (from != null && st.size < from) return { ok: true, rotated: true, buf: Buffer.alloc(0), got: 0, pos: 0, size: st.size };
        const pos = from != null ? from : Math.max(0, st.size - max), len = Math.max(0, Math.min(st.size - pos, max));
        const buf = Buffer.alloc(len);
        const got = len ? await readExact(fh, buf, 0, len, pos) : 0;
        const after = await LF.stat(logPath).catch((e) => ({ gone: (e && e.code) || 'unreadable' }));
        if (after.gone) why = `its file went while it was read (${after.gone})`;
        else if (after.ino !== st.ino || (after.dev != null && st.dev != null && after.dev !== st.dev)) why = 'another file took its name while it was read';
        else if (after.size < st.size) why = `it shrank while it was read (${st.size} → ${after.size} bytes)`;
        else if (from == null && got < len) why = `${got} of ${len} bytes read`;
        if (!why) return { ok: true, buf, got, pos, size: st.size };
      } catch (e) {
        if (e && e.code === 'ENOENT') return { ok: true, missing: true, buf: Buffer.alloc(0), got: 0, pos: 0, size: 0 };
        return { ok: false, code: (e && e.code) || 'unreadable', words: `the log could not be read (${(e && e.code) || (e && e.message) || e})` };
      } finally { if (fh) await fh.close().catch(() => { }); }
      if (pass >= 1) return { ok: false, code: 'ECHANGED', words: `the log changed while it was read, twice (${why})` };
    }
  }
  /** 主开发 r11030 (1) (d) + r11096 R1: ONE JOB's LINE OF READS — one at a time, in the order asked (a waiter's answers keep their
   *  order), and BOUNDED on a stalled disk:
   *   (i) every asker is answered within its bound (LOG_READ_BOUND_MS): «the log was not read within 5 s» — said, never silence;
   *   (ii) a job never starts a read behind a read of it that has not returned (its line waits; its askers are answered at their bound);
   *   (iii) the readers of ALL jobs hold at most LOG_READS_OUT_MAX reads out at once (the rest wait their turn, each in its bound);
   *   (iv) one job's line holds at most LOG_LINE_MAX askers — past it an asker is told «not read» at once;
   *   (v) a read that returns after its asker was answered is DROPPED: the answer given stands, nothing of the late one is kept.
   *  (e) An asker that has LEFT (`left()`, asked when its turn comes) starts no read: { left: true }.
   *  → the read's own answer | { left: true } | { ok: false, code, words } */
  _logAsk(job, fn, { left = null, boundMs = null } = {}) {
    const lines = this._logLines || (this._logLines = new Map());
    const line = lines.get(job.id) || lines.set(job.id, { out: null, waiting: [] }).get(job.id);
    const most = this.d.logLineMax || LOG_LINE_MAX, bound = boundMs != null ? boundMs : (this.d.logReadBoundMs || LOG_READ_BOUND_MS);
    if (line.waiting.length >= most) return Promise.resolve({ ok: false, code: 'ELINE', words: `not read: ${line.waiting.length} reads of this job's log already wait for a read that has not returned` });
    return new Promise((resolve) => {
      const a = { fn, left, done: false };
      a.answer = (v) => { if (a.done) return; a.done = true; clearTimeout(a.timer); resolve(v); };
      // r11226 S1: THE BOUND MEASURES THE READ, NEVER THE HUB's OWN LOOP — the verdict waits past this turn's I/O (setImmediate: after the
      // poll phase), so a read that HAD answered while the loop was held is taken, however late the loop came to look
      // S2: the words tell the two apart — «the disk did not answer» only of a read that was OUT; an asker that only WAITED in our line
      // reads that the log's reads wait on a read that has not returned (`EWAITED`: nothing is kept on it)
      // r11345 SHOULD: WHETHER IT WAS STILL WAITING IS DECIDED AT THE INSTANT THE BOUND FIRES — the deferred verdict never meets an asker
      // that only waited and whose read went out in this very turn (the read ahead answered in it): it is a wait, never «the disk did not
      // answer» after a read of nought milliseconds (its late read's answer is dropped, (v))
      a.timer = setTimeout(() => { const waited = line.waiting.includes(a); setImmediate(() => {
        if (a.done) return;
        const i = line.waiting.indexOf(a);
        if (i >= 0) line.waiting.splice(i, 1);
        if (waited) { a.answer({ ok: false, code: 'EWAITED', words: `not read within ${Math.round(bound / 100) / 10} s: the log's reads wait on a read that has not returned` }); return; }
        this._logStall(job.id, true);
        a.answer({ ok: false, code: 'ETIMEDOUT', words: `the log was not read within ${Math.round(bound / 100) / 10} s (the disk did not answer)` });
      }); }, bound);
      if (typeof a.timer.unref === 'function') a.timer.unref();
      line.waiting.push(a);
      this._logPump(job.id);
    });
  }
  /** r11226 S5: THE STALL IS SAID ONCE FOR THE HUB — when every slot is held by a read past its bound, ONE line in the hub's journal for that
   *  spell (the job by its id, no path), and ONE when a slot comes back */
  _logStall(id, stalled) {
    const cap = this.d.logReadsOutMax || LOG_READS_OUT_MAX;
    if (stalled && !this._logStalled && (this._logOut || 0) >= cap) { this._logStalled = true; this.d.log(`[jobs] the jobs' log reads: all ${cap} reads are out and have not returned (the disk does not answer; ${id} among them) — other logs wait`); }
    else if (!stalled && this._logStalled) { this._logStalled = false; this.d.log(`[jobs] the jobs' log reads: a read returned (${id}) — the logs are read again`); }
  }
  /** the line's pump: starts the next asker of job `id` when the job has no read out and a slot of LOG_READS_OUT_MAX is free */
  _logPump(id) {
    const lines = this._logLines, line = lines && lines.get(id);
    if (!line) return;
    const most = this.d.logReadsOutMax || LOG_READS_OUT_MAX;
    while (!line.out && line.waiting.length) {
      if ((this._logOut || 0) >= most) { (this._logSlotWait || (this._logSlotWait = new Set())).add(id); return; }
      const a = line.waiting.shift();
      if (a.done) continue;
      let gone = false;
      try { gone = !!(a.left && a.left()); } catch { }
      if (gone) { a.answer({ left: true }); continue; }
      line.out = a; this._logOut = (this._logOut || 0) + 1;
      Promise.resolve().then(a.fn).then((v) => v, (e) => ({ ok: false, code: (e && e.code) || 'unreadable', words: `the log could not be read (${(e && (e.code || e.message)) || e})` })).then((v) => {
        this._logOut--; line.out = null;
        a.answer(v);   // (v) a no-op for an asker answered at its bound
        this._logStall(id, false);
        if (!line.waiting.length && lines.get(id) === line) lines.delete(id);
        // r11226 S3: A FREE SLOT GOES TO THE LONGEST-WAITING OTHER JOB first (the slot-wait set keeps its order), then this job again
        const w = this._logSlotWait;
        if (w && w.size) for (const j of [...w]) { if (j === id) continue; w.delete(j); this._logPump(j); }
        if (w) w.delete(id);
        this._logPump(id);
      });
    }
    if (!line.out && !line.waiting.length && lines.get(id) === line) lines.delete(id);
  }
  /** THE LOG TAIL a show / a poll / the panel serves (the last `tail` lines of the run's last 16 KiB), read OFF the loop before the
   *  snapshot is built (snapshot's `logRead`) → null (no tail asked, no run) | { withheld } | { left } | { text } | { notRead }.
   *  (e) NO READ STARTS FOR A WAITER THAT HAS LEFT (`left()`, asked again when its turn in the job's line comes);
   *  (d) a run that ENDED while its tail was read is read ONCE more, so the answer that says it ended carries its last lines;
   *  r11096 R4: THE ANSWER's TAIL IS THE ANSWER's RUN — a run another began while it was read (a service restarted inside the window)
   *  is read once, for the run the answer shows; moved again: said, never «running» with the tail of the run before;
   *  r11096 MUST A: NOTHING READ BEFORE A CLEAR IS SERVED AFTER IT — a clear that covers the run is withheld whether it landed before
   *  the ask, while the read was out, or after it landed (the snapshot's own rule at the answer's build) */
  /** r11226 S4: AN ARCHIVED JOB CLEARED WHILE ITS TAIL WAS OUT — the clear writes cleared COPIES, so the old record's mark never moves:
   *  after the read the record is LOOKED UP AGAIN and the answer is built from what stands now; a tail the clear now covers is withheld
   *  → { rec, logRead } */
  archivedAfterRead(rec, lt) {
    const now = (rec && this.archivedById(rec.id)) || rec;
    const run = now && Array.isArray(now.runs) ? now.runs[now.runs.length - 1] : null;
    return { rec: now, logRead: lt && !lt.withheld && !lt.left && run && coveredByClear(now, run) ? { withheld: true } : lt };
  }
  async logTailOf(job, { tail = 0, left = null } = {}) {
    const lastRun = () => (job && Array.isArray(job.runs) ? job.runs[job.runs.length - 1] : null);
    let run = lastRun();
    if (!tail || !run) return null;
    const clear0 = clearMarkOf(job);
    for (let again = 0; ; again++) {
      if (coveredByClear(job, run)) return { withheld: true };
      const endedBefore = !!run.endedAt, logPath = path.join(this._ctlDir(job, run.startedAt), 'current.log');
      const r = await this._logAsk(job, () => this._logWindow(logPath, { max: 16384 }), { left });
      if (r.left) return { left: true };
      if (clearMarkOf(job) !== clear0 && coveredByClear(job, run)) return { withheld: true };   // MUST A: cleared while it was out
      const now = lastRun(), moved = now !== run, ended = !endedBefore && !!run.endedAt;
      if (!moved && !ended) {
        if (!r.ok) return { notRead: r.words };
        const from = r.pos > 0 ? wholeCharStart(r.buf, r.got) : 0;   // R6: a window that starts inside a character starts at the next whole one
        return { text: r.buf.toString('utf-8', from, r.got).split('\n').slice(-tail).join('\n') };
      }
      if (again >= 1) return { notRead: moved ? 'the job\'s run changed while its log was read (a new run began) — ask again' : 'the run changed while its log was read — ask again' };
      if (moved) run = now;
    }
  }
  /** the last non-empty line of a run's log (≤200 cp), read OFF the loop (r11030 (1)) through the job's bounded line → { line } (''
   *  when the log is missing or empty) | { notRead: words }. Reads only the log's last 16 KiB; the start's late load reads it before
   *  (B-f276 cure r2: _ctlPre '#last') */
  async _lastLineRead(job, run) {
    const logPath = path.join(this._ctlDir(job, run.startedAt), 'current.log');
    if (this._ctlPre && this._ctlPre.has(logPath + '#last')) return { line: this._ctlPre.get(logPath + '#last') };
    const r = await this._logAsk(job, () => this._logWindow(logPath, { max: 16384 }));
    if (r.left) return { notRead: 'not read' };
    // r11345 MUST: A REFUSAL AT THE DOOR IS A WAIT (the job's line already holds its LOG_LINE_MAX askers: `ELINE`, no read started),
    // never a read that did not come back — nothing kept, the line owed again at a later sweep
    if (!r.ok) return { notRead: r.words, ...(r.code === 'EWAITED' || r.code === 'ELINE' ? { waited: true } : {}) };
    const from = r.pos > 0 ? wholeCharStart(r.buf, r.got) : 0;
    return { line: r.got > from ? M.lastLineOf(r.buf.toString('utf-8', from, r.got), 200) : '' };
  }
  /** a run's END keeps its last line: read OFF the loop and kept on the run when it lands (`_touch`: saved and broadcast) — the end is
   *  never held for it, and no read of one run holds another's judgement (主开发 r11036: the sweep asks and goes on). A run the clear
   *  covered keeps none. r11096 MUST A: A CLEAR THAT LANDS WHILE THE READ IS OUT DROPS ITS ANSWER — nothing read before a clear is kept
   *  after it (the person's privacy act is never undone by a read that lands late). r11096 R3: one ask a run in a process's life
   *  (`_lastAsked`); a run left with no line and no «not read» is asked again at the next sweep (_lastLinesOwed) */
  _keepLastLine(job, run) {
    // the clear's rule — r11226: the LATEST clear, by the one function
    if (coveredByClear(job, run)) { run.lastLine = null; delete run.lastLineNot; return; }
    run.lastLine = null; delete run.lastLineNot;
    run._lastAsked = true;
    const clear0 = clearMarkOf(job);
    this._lastLineRead(job, run).then((l) => {
      // a job ARCHIVED while it was read is the archive's: its copy already says «not read» (archiveSweep, r11096 R3) — never a write here
      if (this._unreadStopped || this.jobs.get(job.id) !== job || run.lastLine != null || run.lastLineNot) return;
      if (clearMarkOf(job) !== clear0 || coveredByClear(job, run)) return;   // MUST A: cleared while it was out — nothing kept
      if (l && l.waited) { delete run._lastAsked; return; }   // r11226 S2: «not read» is kept only for a read that was OUT — this one only waited: owed again
      if (typeof l.line === 'string') run.lastLine = l.line; else run.lastLineNot = l.notRead;
      this._touch(job);
    }).catch(() => { });
  }
  /** r11096 R3: A LAST LINE NEVER READ IS READ AGAIN OR SAID — the last run of a job that ENDED (failed, done, interrupted, missed) with
   *  no line and no «not read» (a hub stopped inside the read's window) is asked once more at the sweep, bounded as every read */
  _lastLinesOwed() {
    let asked = 0;   // r11226 S2: at most LOG_OWED_PER_SWEEP owed reads asked a sweep (a first start after the update holds many)
    for (const job of this.jobs.values()) {
      if (asked >= (this.d.logOwedPerSweep || LOG_OWED_PER_SWEEP)) return;
      if (!['failed', 'done', 'interrupted', 'missed'].includes(job.state)) continue;
      const run = Array.isArray(job.runs) ? job.runs[job.runs.length - 1] : null;
      if (!run || !run.endedAt || run._lastAsked || run.lastLine != null || run.lastLineNot || coveredByClear(job, run)) continue;
      asked++; this._keepLastLine(job, run);
    }
  }
  // injection surfaces (agent-routes): ADDRESSED, budgeted in the model. lane jobs-addressed-push (2026-11-10): the hook routes'
  // two calls into this engine — a job's digest row and its event lines reach a conversation only when M.addressedTo names it
  // (its owner lineage or a subscriber, inside what it may view); every other visible job is a COUNT with no id. View stays a
  // PULL right (the agent routes' list / show / poll). scripts/test-jobs-addressed.mjs reads these bodies.
  _cronParentOf(j) { return j && j.cronParent ? this.jobs.get(j.cronParent) || null : null; }
  digestFor(caller, existingBytes) {
    const vis = M.visibleJobs([...this.jobs.values()], caller).filter((j) => j.state !== 'done' || now() - ((j.runs || [])[j.runs?.length - 1]?.endedAt || 0) < 86400e3);
    const role = new Map(vis.map((j) => [j, M.addressedTo(j, caller, this._cronParentOf(j))]));
    const mine = vis.filter((j) => role.get(j)), others = vis.filter((j) => !role.get(j) && M.ownerConversationOf(j));   // r3: a lineage-less job is no «other conversation's»
    // r6 (accept-r5 confirmed 0): a RECORD never crosses into the renderer — each ROW is built here, its name the ONE accessor's
    // (labelOf belts the WHOLE name; the renderer cuts the label — the cut never precedes the mask). r5 spread the record
    // (`{ ...j, ageHint }`) and jobLine cut `j.name` to 24: another conversation's SessionStart context read a token's head raw
    const rows = mine.map((j) => ({ id: j.id, kind: j.kind, state: j.state, ageHint: this._ageHint(j), label: this.labelOf(j), ...(role.get(j) === 'subscriber' ? { sub: true } : {}) }));
    const plain = M.renderJobsDigest(rows), told = others.length ? M.renderJobsDigest(rows, { others: others.length, othersFailed: others.filter((j) => j.state === 'failed' || j.state === 'missed').length }) : plain;
    // r2 (law A): the others' line rides only WHOLE inside the room left — never an own row (else the base's own digest, folded as before)
    return told !== plain && M.fitDigest(existingBytes, told, { count: rows.length }) === told ? told : M.fitDigest(existingBytes, plain, { count: rows.length });
  }
  updatesFor(caller, sinceTs) {
    const role = new Map(), others = new Map();
    for (const j of M.visibleJobs([...this.jobs.values()], caller)) { const r = M.addressedTo(j, caller, this._cronParentOf(j)); if (r) role.set(j.id, r); else if (M.ownerConversationOf(j)) others.set(j.id, j); }   // r3: a job no conversation owns by id is no «other conversation's» (its creator may be the reader)
    const evs = this.events.filter((e) => e.ts > sinceTs && role.has(e.jobId)).map((e) => ({ id: e.jobId, name: e.name, what: e.what, verb: e.verb, ...(role.get(e.jobId) === 'subscriber' ? { sub: true } : {}) }));
    // the count: other conversations' jobs that FAILED since this turn's marker AND since this session began (a new session's
    // marker is 0 — the ring's 400 entries are not its news); a cron family counts once (a refused child parks its parent too)
    const floor = Math.max(Number(sinceTs) || 0, Number(caller && caller.sessionCreatedAt) || 0);
    const failed = new Set(this.events.filter((e) => e.alarm && e.ts > floor && others.has(e.jobId)).map((e) => others.get(e.jobId).cronParent || e.jobId));
    // r3 (law A on the route): `plain` = the own lines alone — the hook route falls back to it when the block with the count does
    // not fit the room left (the own lines never wait for the count)
    const text = M.renderJobsUpdate(evs, { othersFailed: failed.size });
    return { text, plain: failed.size ? M.renderJobsUpdate(evs) : text, lastTs: this.events.length ? this.events[this.events.length - 1].ts : sinceTs };
  }
  /** r2 (the acceptance's law D2): the job's --context as a reader gets it — whole for its AUTHOR (the owner lineage), and for
   *  every other reader through THE SAME mask as its --text (`_agentWords`: the vault's values + the secret shapes); the record
   *  keeps it raw. The base handed another conversation the brief with a token in it raw (the text beside it was masked). */
  _contextFor(job, author) {
    const c = job.context;
    if (!c) return null;
    if (author) return c;
    if (typeof c === 'string') return this._agentWords(c);
    return typeof c.payload === 'string' ? { ...c, payload: this._agentWords(c.payload) } : c;
  }
  _ageHint(j) {
    const run = j.runs && j.runs[j.runs.length - 1];
    if (j.kind === 'cron' && j.nextFireAt) return 'next~' + this._hum(j.nextFireAt - now());
    if (run && !run.endedAt) return this._hum(now() - (spawnOf(run) || run.startedAt));   // 主开发 r9665 (line 5): «up for» from its spawn
    if (run && run.endedAt) return this._hum(now() - run.endedAt) + ' ago';
    return '';
  }
  _hum(ms) { const m = Math.round(Math.abs(ms) / 60000); return m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd'; }
}

module.exports = { JobManager, ARCHIVE_CAP, ARCHIVE_SWEEP_MS, GC_FILES_MS, GC_SAY_AGAIN_MS, jobEnv, jobRunEnv, wrapperEnv, WRAPPER_ENV_KEEP, WRAPPER_PROTO, UPDATE_WINDOW_MS, spawnOf };   // spawnOf: PURE (主开发 r9665 line 5) — a run's clock, read by a suite's leg
