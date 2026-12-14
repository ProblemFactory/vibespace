'use strict';
// AGENT FEEDBACK — THE ORIGIN'S FORWARD (lane feedback-forward; the rules are src/feedback-forward-model.js). Every NEW
// report this instance files (feedback-store `onNew` — a repeat that only bumps a count is not new) goes to the outbox
// (data/feedback-outbox.json, written whole by the store writer — B-574d: the report queued is on disk before anything is sent) when the instance has a
// forward target (`target()` = the telemetry forward URL + token: settings first, then the VIBESPACE_TELEMETRY_FORWARD_*
// env the fleet pods carry). No target ⇒ nothing is queued and nothing is sent. The pump sends the due reports ONE at a
// time, oldest first, to the hub's POST /api/feedback/forward (bearer = the forward token; X-VibeSpace-Feedback-Origin =
// this instance's origin key); a failure ends the pass and holds the outbox 1 min, then 2, 4 … 1 h after consecutive
// failed passes (any answer from the hub resets it); a refusal of the report itself (400 / 413 / 422) drops it, counted.
// THE NO-DOOR PAUSE (lane feedback-forward-404 — the fleet's target is the cluster's telemetry COLLECTOR, which has no
// feedback door: every pod retried each report hourly for ever, never said): a door that answers «not here» (404 / 405 /
// 501, the forward door or the marks door) PAUSES the outbox for that target — persisted (`pause.pausedUntil`, the reason),
// asked again ONCE a day, or at once when the target URL or the version it answers (VERSION_HEADER, also off the telemetry
// forward's own answers: `noteAnswer`) changes; the reports stay queued (the bound drops the oldest, by id, said) and a
// target that gains the door catches up. Said ONCE per pause: the log line, and ONE low For-you notice only when a person
// set telemetry.forwardUrl on this instance (`personSet`; a cluster-env target is the fleet admin's — the line only);
// `forwardOf(id)` tells the filer's `vibespace-feedback list`. The filing agent never waits: `enqueue` writes the outbox and returns; the send
// runs on a timer. THE MARK-BACK is a PULL (the hub has no door into an origin): at boot + 1 min and every 6 h the origin
// asks GET /api/feedback/forward/marks?since=<cursor> with the same two credentials and applies each mark to its own
// record (`applyMarks` — the filing agent's `vibespace-feedback list` then says «handled in 2.369.NNN»). The outbox
// survives a restart: `start()` sends what a crash or a stop left. THE BACKFILL: the first time this instance has a target
// (at start or at its first new report), the OPEN reports already on file (`backlog()` — filed before this build, or
// before the target was set) are queued once, oldest first, inside the same bound. ORCH tier.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // 主开发 r3005 (the content stores): feedback-outbox.json under the store-read law
const OUTBOX_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const FF = require('../feedback-forward-model.js');

const HEADER = 'X-VibeSpace-Feedback-Origin';
const NOTICE_KEY = 'feedback-forward';   // lane feedback-forward-404: the For-you key of the no-door notice (one per target)
const DOOR_TAIL = '/api/feedback/forward';
/** the hub's name for an origin key (its sha256, 16 hex) — the key itself never leaves the origin's outbox file */
const keyIdOf = (key) => crypto.createHash('sha256').update(String(key)).digest('hex').slice(0, 16);
/** a failed request in a word: timeout / the socket's code / its message */
const failWord = (err) => (err && err.name === 'TimeoutError' ? 'timeout' : String((err && (err.code || err.message)) || 'unreachable'));

/** deps: dataDir; target() → {url, token}; instance() → {name, version}; applyMarks(marks) → {applied} (the store's);
 *  backlog() → the OPEN own reports (public rows) the first target forwards once;
 *  lane feedback-forward-404: personSet() → the target is THIS instance's setting (a person's), not the cluster's env;
 *  userTodos → the For-you store (or a getter of it) the no-door notice is filed in;
 *  fetch / now / setTimeout / clearTimeout / log injectable (the suite runs two instances in one process on a fake clock) */
function create({ dataDir, target = () => ({}), instance = () => ({}), applyMarks = () => ({ applied: 0 }), backlog = () => [], personSet = () => false, userTodos = null, fetch = globalThis.fetch, now = () => Date.now(), setTimeout: setT = setTimeout, clearTimeout: clearT = clearTimeout, log = () => { }, writer = null }) {
  const file = path.join(dataDir, 'feedback-outbox.json');
  // B-574d (主开发 r4725 / r4730, lane lg-group-parents): data/feedback-outbox.json through THE STORE WRITER (src/store-writer.js: queued,
  // off the loop, atomic, synced) — it is written at every send attempt that backs off, a cadence on the hub's loop; its own unsynced
  // temp + rename is gone and the bytes are made AT THE WRITE from memory. TWO WRITES ARE LANDED BEFORE WHAT FOLLOWS THEM: a report
  // QUEUED (enqueue — its filer's answer —, the backfill, the lift's owed ones — a crash after the answer never loses it from the
  // outbox) and a NEW ORIGIN KEY (no request names a key that is not on disk: a restart would mint another, and the maintainers' hub
  // would take the open reports again as another origin's). B-574d family (4), S-small (主开发 r12116): each landing is AWAITED
  // (land(): the writer's durable, today's bound — the synchronous flush's), never the loop's: the filer's answer rides it
  // (enqueue → onLanded), a request waits for the key's (keyLanded). A send's removal lands PACED: a crash before it sends
  // that report again at the next start, and the hub answers it as the record it already made (the same key, the same id: duplicate)
  const W = () => writer || require('../store-writer.js').storeWriter();
  const pendingLand = new Map();   // r12266 (2): a report whose filing waits for its landing → { landed, ears }
  let keyOwed = false;   // a minted origin key not yet on disk: nothing is sent or pulled until it lands
  let state = { v: 1, key: null, queue: [], sent: 0, dropped: 0, refused: 0, fails: 0, holdUntil: 0, marksSince: 0, marksAt: 0, backfilled: false, pause: null, targetVersion: null, lost: [], refusing: null, writtenAt: 0 };   // refusing: row B-5786's run of refusals in a row (`refused` is the count of reports the hub refused for good)
  const str = (v, n) => (typeof v === 'string' && v ? v.slice(0, n) : null);
  const pauseOf = (p) => (p && typeof p === 'object' && typeof p.door === 'string' && p.door
    ? { door: p.door, target: String(p.target || ''), by: p.by === 'person' ? 'person' : 'cluster', version: str(p.version, 40), status: Number(p.status) || 0, reason: p.reason === 'refused' ? 'refused' : 'no-door', since: Number(p.since) || 0, pausedUntil: Number(p.pausedUntil) || 0, probes: Number(p.probes) || 0, todoId: str(p.todoId, 80) }
    : null);
  // THE STORE-READ LAW (主开发 r3005, the content stores; src/store-read-hold.js). The release read ANY failure as «no outbox» and the
  // next report queued wrote over the file with a NEW origin key: the maintainers' hub never sent its marks back to the old key and
  // the open reports went again as duplicates. HELD: no key is minted, nothing is sent or pulled, nothing is written over the file;
  // a report filed meanwhile is queued at the lift; it is read again off the loop. Torn bytes are kept aside once per content, then
  // it starts empty (and mints a key at its next send, as a new instance does). NO REMOVER reads its silence: a queued report leaves
  // only by its send, the hub's refusal of it or the outbox's own bound.
  const fromRaw = (raw) => {
    return {
        ...state,
        key: FF.KEY_RE.test(String(raw.key || '')) ? raw.key : null,
        queue: Array.isArray(raw.queue) ? raw.queue.filter((x) => x && typeof x.id === 'string' && x.body && typeof x.body === 'object').slice(-FF.LIMITS.outboxMax) : [],
        sent: Number(raw.sent) || 0, dropped: Number(raw.dropped) || 0, refused: Number(raw.refused) || 0, fails: Number(raw.fails) || 0, holdUntil: Number(raw.holdUntil) || 0,
        marksSince: Number(raw.marksSince) || 0, marksAt: Number(raw.marksAt) || 0, backfilled: raw.backfilled === true,
        pause: pauseOf(raw.pause), targetVersion: str(raw.targetVersion, 40), lost: Array.isArray(raw.lost) ? raw.lost.filter((x) => typeof x === 'string').slice(-FF.LIMITS.outboxMax) : [],
        writtenAt: Number(raw.writtenAt) > 0 ? Number(raw.writtenAt) : 0,   // r12266 (1): the outbox's own clock at its last saved state (the line reports owed are derived after)
        refusing: raw.refusing && typeof raw.refusing === 'object' && (Number(raw.refusing.status) === 401 || Number(raw.refusing.status) === 403) ? { status: Number(raw.refusing.status), count: Math.max(1, Number(raw.refusing.count) || 1), since: Number(raw.refusing.since) || 0 } : null,
    };
  };
  const owed = [];   // reports filed while held — queued at the lift
  /** the outbox file's last write (0: none) — read only where the stored state names no time of its own (a file written before it did) */
  const outboxWrittenAt = () => { try { return fs.statSync(file).mtimeMs; } catch { return 0; } };
  /** THE LINE the reports owed are derived after: the stored state's own `writtenAt` (the outbox's clock — the reports' `at` is the same
   *  clock: a file's mtime is the file system's, and a clock that differs re-derived reports already sent), else the file's last write */
  const sinceOf = (raw) => (raw && Number(raw.writtenAt) > 0 ? Number(raw.writtenAt) : outboxWrittenAt());
  /** THE REPORTS OWED, derived again from the reports THEMSELVES: open, our own, never forwarded, filed after the outbox file's last write,
   *  neither queued nor dropped by the bound — at the lift (r3193) and at THE START (主开发 r12266 (1), a report is never lost: a filing
   *  whose landing missed its bound, then a kill before the next landing, leaves the report in the feedback file and not in the outbox,
   *  and the one backfill has run) */
  const derivedOwed = (since) => {
    let open1 = []; try { open1 = backlog() || []; } catch { open1 = []; }
    const queued = new Set(state.queue.map((x) => x.id)), lost = new Set(state.lost);
    return open1.filter((r) => r && r.id && r.status !== 'handled' && !r.origin && Number(r.at) > since && !queued.has(r.id) && !lost.has(r.id));
  };
  const hold = HOLD.create({
    file, valid: OUTBOX_SHAPE, code: 'outbox_unread', aside: (mark) => file + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its feedback outbox right now (${h.code}); it reads it again by itself every few minutes. Nothing is lost: nothing is written over it or sent until it reads`,
    log: (s) => log('[feedback] ' + s),
    onLift: (v) => {
      // r3193: the reports owed are derived again from the reports THEMSELVES (open, never forwarded, filed after the file's last write) — a
      // restart before the lift lost the in-memory ones; the in-memory ones are a subset. No target ⇒ nothing queued (as enqueue).
      const since = sinceOf(v);
      if (v) state = fromRaw(v);
      const derived = derivedOwed(since);
      const rows = [...new Map([...owed.splice(0), ...derived].map((r) => [r.id, r])).values()];
      if (doors()) for (const row of rows) if (!state.queue.some((x) => x.id === row.id)) push(row);
      if (state.queue.length) { key(); land(); }   // B-574d: the owed reports queued — their landing asked now (rank 0), off the loop
      schedule();
    },
  });
  { let read; try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: OUTBOX_SHAPE });
    if (hold.start(a0) === 'data') state = fromRaw(a0.value); }
  let timer = null, marksTimer = null, pumping = null, pulling = null, stopped = false;
  function save() {
    if (!hold.writable('the feedback outbox')) return false;
    state.writtenAt = now();   // r12266 (1): the line the reports owed are derived after — on the outbox's own clock, the reports' clock
    try { W().dirty(file, { name: 'feedback-outbox.write', mode: 0o600, produce: () => JSON.stringify(state) }); }   // store-timing's row (src/timed-sync.js)
    catch (e) { log('[feedback] data/feedback-outbox.json not written:', e.message); return false; }
    return true;
  }
  /** B-574d family (4), S-small (主开发 r12116): THE OUTBOX's STATE OWED NOW, LANDED — never on the loop: the writer's durable (its
   *  next write, rank 0), bounded as the synchronous flush it replaces was (the writer's synchronous bound, a third of the stop
   *  grace). `answer(ok)` ONCE, on the writer's synchronous road (inside the exit's flush at a stop): true at the landing; false
   *  at the bound, a failed write (kept owed: the writer writes it again — said) or the exit's last pass. A save not handed
   *  (held, the writer refused it) is no landing: false at once */
  function land(answer = null) {
    const told = (ok) => { if (answer) { try { answer(ok); } catch (e) { log('[feedback] an answer on the outbox\'s landing threw:', e.message); } } };
    if (!save()) { told(false); return; }
    const w = W();
    let heard = false;
    const said = (ok) => {
      if (heard) return; heard = true;   // once: the writer's answer road, else (a stand-in without it) its promise
      if (!ok) { let n = null; try { n = typeof w.whyNotDurable === 'function' ? w.whyNotDurable(file) : null; } catch { } log('[feedback] data/feedback-outbox.json not on disk yet:', (n && (n.code || n.why)) || 'not landed', '— the writer writes it again'); }
      told(!!ok);
    };
    const bound = Number.isFinite(w.graceMs) ? require('../store-pace.js').syncBoundMs(w.graceMs) : undefined;   // r12266 (3): ONE read of the writer's grace — its synchronous bound, as the writer derives it
    try { const p = w.durable(file, { timeoutMs: bound, answer: said }); if (p && typeof p.then === 'function') p.then(said, () => said(false)); }
    catch (e) { log('[feedback] data/feedback-outbox.json not written:', e.message); if (!heard) { heard = true; told(false); } }
  }
  /** a NEW origin key ON DISK before a request names it — awaited (land), never the loop's → whether it is */
  const keyLanded = () => new Promise((resolve) => { if (!keyOwed) { resolve(true); return; } land((ok) => { if (ok) keyOwed = false; resolve(!keyOwed); }); });
  const doors = () => {
    const t = target() || {};
    const token = String(t.token || '').trim();
    const d = FF.forwardDoors(t.url);
    return d && token ? { ...d, token } : null;
  };
  const key = () => {
    if (!state.key && hold.held()) return null;   // held: never a new origin key over an unread one
    if (!state.key) { state.key = 'fk_' + crypto.randomBytes(32).toString('base64url'); keyOwed = true; land((ok) => { if (ok) keyOwed = false; }); }   // B-574d: on disk before any request names it (keyLanded)
    return state.key;
  };
  const headers = (d) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${d.token}`, [HEADER]: key() });
  // ── THE NO-DOOR PAUSE (lane feedback-forward-404) ──
  const todosOf = () => (typeof userTodos === 'function' ? userTodos() : userTodos);
  const waitingWord = () => `${state.queue.length} record${state.queue.length === 1 ? '' : 's'} waiting`;
  /** THE JOURNAL NAMES THE TARGET BY ITS KIND, NEVER ITS ADDRESS (主开发 r12139, the journal row's law): the telemetry forward
   *  target and whose setting it is — the cluster's (its env) or a person's own (telemetry.forwardUrl here). The For-you words
   *  keep the address: they are for the person whose setting it is */
  const whoOf = (p) => `the telemetry forward target (${p && p.by === 'person' ? 'a person\'s own setting' : 'the cluster\'s'})`;
  /** the version a target answered — only a PRESENT header moves it (a door that names none says nothing new) */
  const noteVersion = (res) => {
    const v = res && res.headers && typeof res.headers.get === 'function' ? str(res.headers.get(FF.VERSION_HEADER), 40) : null;
    if (!v || v === state.targetVersion) return false;
    state.targetVersion = v;
    return true;
  };
  const holds = (d) => FF.pauseHolds(state.pause, { door: d.forward, version: state.targetVersion }, now());
  /** the door answered «not here» (reason no-door) or kept refusing this instance (reason refused, row B-5786): the pause starts —
   *  said ONCE — or, on a re-probe with the same answer's reason, goes on one more day (said nothing). The same door with ANOTHER
   *  reason is another pause: the old one's notice is closed and the new one is said in its own words */
  const pauseFor = (d, status, reason = 'no-door') => {
    if (state.pause && state.pause.door === d.forward && (state.pause.reason || 'no-door') !== reason) unpause('answered another way', { quiet: true });
    const again = !!state.pause && state.pause.door === d.forward;
    const p0 = again ? state.pause : null;
    state.pause = { door: d.forward, target: d.forward.slice(0, -DOOR_TAIL.length), by: personSet() ? 'person' : 'cluster', version: state.targetVersion, status, reason, since: p0 ? p0.since : now(), pausedUntil: now() + FF.LIMITS.reprobeMs, probes: p0 ? p0.probes + 1 : 0, todoId: p0 ? p0.todoId : null };
    state.fails = 0; state.holdUntil = 0;   // the target answered: the backoff is not this
    if (again) return;
    const w = FF.pauseWords({ target: state.pause.target, status, waiting: state.queue.length, reason, count: state.refusing ? state.refusing.count : 0, who: whoOf(state.pause) });
    log(w.log);
    if (!personSet()) return;   // a cluster-env target is the fleet admin's, not the user's: the log line only
    const todos = todosOf();
    if (!todos) return;
    try {
      const r = todos.add(NOTICE_KEY, { origin: 'server', kind: 'notice', urgency: 'low', by: 'agent', sessionName: 'Agent feedback', text: w.text, detail: w.detail, i18n: w.i18n });
      state.pause.todoId = (r && (r.id || (r.item && r.item.id))) || null;
    } catch (e) { log('[feedback] the For-you notice of the paused forward was not filed:', e.message); }
  };
  /** the pause ends — the target took a report / answered its marks door (`why`), or it is no longer the target (null) */
  const unpause = (why, { quiet = false } = {}) => {
    const p = state.pause;
    if (!p) return;
    state.pause = null;
    if (!quiet) log(why ? `feedback forward resumed: ${whoOf(p)} ${why} — ${waitingWord()}` : `feedback forward: the paused ${whoOf(p).replace(/^the /, '')} is no longer the target — its pause ends; ${waitingWord()}`);
    const todos = todosOf();
    if (p.todoId && todos) { try { const it = todos.get(p.todoId); if (it && it.status === 'open') todos.setStatus(p.todoId, 'done', 'feedback'); } catch { /* the store's own log */ } }
  };
  /** before a send or a pull: a pause for ANOTHER door (or none) ends; → the pause holds (no request) */
  const paused = (d) => {
    if (state.pause && (!d || state.pause.door !== d.forward)) { unpause(null); save(); }
    if (!d || !holds(d)) return false;
    return true;
  };
  /** the pause no longer holds (the day, the version): THIS request is the re-probe — claimed before it is sent */
  const claimProbe = () => {
    if (!state.pause) return false;
    state.pause.pausedUntil = now() + FF.LIMITS.reprobeMs;
    state.pause.version = state.targetVersion;
    save();
    return true;
  };
  const schedule = () => {
    if (stopped) return;
    if (timer) { clearT(timer); timer = null; }
    if (!state.queue.length) return;
    const d = doors();
    const at = Math.max(state.holdUntil, d && holds(d) ? state.pause.pausedUntil : 0);   // paused ⇒ the next day's re-probe
    timer = setT(() => { timer = null; api.pump(); }, Math.max(0, at - now()));
    if (timer && typeof timer.unref === 'function') timer.unref();
  };

  const api = {};
  const push = (row) => {
    const inst = instance() || {};
    const p = FF.outboxPush(state.queue, { id: row.id, body: FF.wireBody(row, { instance: inst.name, version: inst.version }), tries: 0, firstAt: now() });
    state.queue = p.queue;
    state.dropped += p.dropped;
    if (p.dropped) {   // lane feedback-forward-404: by id — the filer's `vibespace-feedback list` says it stayed here
      state.lost = [...state.lost.filter((x) => !p.gone.includes(x)), ...p.gone].slice(-FF.LIMITS.outboxMax);
      log(`[feedback] the forward outbox is full (${FF.LIMITS.outboxMax}): ${p.dropped} oldest unsent report(s) dropped — ${p.gone.join(', ')} stay on this instance only`);
    }
  };
  /** THE BACKFILL, once: the OPEN reports already on file, oldest first (the newest survive the bound) */
  const backfillOnce = () => {
    if (state.backfilled || !doors()) return 0;
    let open0 = null; try { open0 = backlog(); } catch { open0 = []; }
    if (open0 === null) return 0;   // r3193: the feedback list is HELD — «no open reports» is unread: the backfill waits (never marked done over nothing)
    let rows = [];
    try { rows = (backlog() || []).filter((r) => r && r.id && r.status !== 'handled' && !r.origin).sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0)); } catch (e) { log('[feedback] the backfill could not list the reports:', e.message); return 0; }
    for (const r of rows) push(r);
    state.backfilled = true;
    key();
    land();   // B-574d: the reports queued — their landing asked now (rank 0), off the loop; a filer's answer waits for it (enqueue)
    if (rows.length) log(`[feedback] ${rows.length} open report(s) filed before a forward target queued for the maintainer hub`);
    return rows.length;
  };
  /** a NEW report filed here → queued (never blocks the filer). → { queued, why?, onLanded? } — `onLanded(fn)`: fn() ONCE when the
   *  report queued is on disk (or the landing's bound / a failed write / the exit's last pass: the writer keeps it owed) — the
   *  filer's answer rides it (src/server/feedback-store.js report) */
  api.enqueue = (row) => {
    if (!row || !row.id) return { queued: false, why: 'no_report' };
    if (hold.held()) { if (!owed.some((x) => x.id === row.id)) owed.push(row); if (owed.length > FF.LIMITS.outboxMax) owed.splice(0, owed.length - FF.LIMITS.outboxMax); return { queued: false, why: 'outbox_unread', later: true }; }   // r3005: queued at the lift (bounded as the outbox is)
    if (!doors()) return { queued: false, why: 'no_target' };
    backfillOnce();
    push(row);
    key();
    // B-574d: a report queued is on disk before its filer is answered (a crash after the answer never loses it) — family (4),
    // S-small: the landing AWAITED, the filer's answer riding it (heard once, maybe before onLanded is asked: kept for it)
    const entry = { landed: false, ears: [] };
    pendingLand.set(row.id, entry);
    land(() => { entry.landed = true; if (pendingLand.get(row.id) === entry) pendingLand.delete(row.id); for (const ear of entry.ears.splice(0)) { try { ear(); } catch { } } });
    schedule();
    return { queued: true, onLanded: (ear) => { if (entry.landed) ear(); else entry.ears.push(ear); } };
  };
  /** r12266 (2): a REPEAT of a report whose filing still waits for its landing waits on THAT landing → { onLanded } | null (landed, or
   *  never queued here) — the feedback store asks it for a repeat (onRepeat) */
  api.whenLanded = (id) => { const e = pendingLand.get(id); return e && !e.landed ? { onLanded: (ear) => { if (e.landed) ear(); else e.ears.push(ear); } } : null; };
  /** list B1 (主开发 r12266; row B-5786 first step (3)): WHY a report waits, from what its item keeps — the tries, the last answer's word,
   *  since when — read beside «waiting» in the filer's `vibespace-feedback list`; null before a first try */
  api.forwardWhy = (id) => {
    if (hold.held()) return null;
    const it = state.queue.find((x) => x.id === id);
    return it && Number(it.tries) > 0 ? { tries: Number(it.tries), lastWhy: String(it.lastWhy || '').slice(0, 80), since: Number(it.firstAt) || null } : null;
  };
  /** send the queued reports, oldest first, one at a time; the first failure ends the pass and holds the outbox (the hub is
   *  likely down): 1 min, 2, 4 … 1 h after consecutive failed passes */
  api.pump = () => {
    if (hold.held()) return Promise.resolve({ held: true });   // r3005: nothing sent from an unread outbox
    if (pumping) return pumping;
    pumping = (async () => {
      const out = { sent: 0, dropped: 0, retry: 0, paused: 0 };
      try {
        for (;;) {
          const d = doors();
          if (paused(d) || !d || stopped || now() < state.holdUntil) break;   // paused: no request till the re-probe
          const item = state.queue.slice().sort((a, b) => (Number(a.firstAt) || 0) - (Number(b.firstAt) || 0))[0];
          if (!item) break;
          key();   // B-574d: a NEW origin key is on disk before any request names it — S-small: its landing AWAITED, then every check again
          if (keyOwed) { if (!(await keyLanded())) { log('[feedback] the origin key is not on disk yet — no report is sent until it is'); state.holdUntil = now() + FF.backoffMs(1); break; } continue; }
          const probe = claimProbe();
          let status = 0, why = '';
          try {
            const res = await fetch(d.forward, { method: 'POST', headers: headers(d), body: JSON.stringify(item.body), signal: AbortSignal.timeout(FF.LIMITS.sendTimeoutMs) });
            status = res.status;
            noteVersion(res);
            if (status >= 300) why = String(((await res.json().catch(() => ({}))) || {}).code || status);
          } catch (e) { why = failWord(e); }
          const v = FF.sendVerdict(status);
          const i = state.queue.indexOf(item);
          // row B-5786: a run of refusals in a row — any other answer ends it; the run that refusalVerdict judges PAUSES the outbox
          // as no-door does (said once, re-probed daily, the reports kept); until then a refusal is retried on the backoff
          state.refusing = v === 'refused' ? FF.refusalRun(state.refusing, status, now()) : null;
          const refusedPause = v === 'refused' && FF.refusalVerdict(state.refusing, now()) === 'pause';
          if (v === 'sent' || v === 'drop') {
            if (state.pause) unpause('took a report');   // the door is there: the queue catches up now
            if (i >= 0) state.queue.splice(i, 1);
            state.fails = 0; state.holdUntil = 0;   // the hub answered
            if (v === 'sent') { state.sent++; out.sent++; } else { state.refused++; out.dropped++; log(`[feedback] the hub refused report ${item.id} (${why}) — dropped`); }
            save();
            continue;
          }
          item.tries = (Number(item.tries) || 0) + 1;
          item.lastWhy = why;
          if (v === 'no-door') { pauseFor(d, status); out.paused++; save(); break; }
          if (refusedPause) { pauseFor(d, status, 'refused'); out.paused++; save(); break; }
          if (probe) { out.retry++; save(); break; }   // the re-probe got no answer: the pause stands, asked again in a day
          state.fails += 1;
          state.holdUntil = now() + FF.backoffMs(state.fails);
          out.retry++;
          save();
          log(`[feedback] report ${item.id} not forwarded (${why}) — ${state.queue.length} waiting, again in ${Math.round(FF.backoffMs(state.fails) / 60e3)} min`);
          break;
        }
      } catch (e) { log('[feedback] the forward pass stopped:', e.message); }
      return out;
    })().finally(() => { pumping = null; schedule(); });
    return pumping;
  };
  /** THE MARK-BACK: ask the hub for the marks on this origin's reports since the cursor; apply each to the own record */
  let marksRetry = null;
  const marksHeldRetry = () => { if (stopped || marksRetry) return; marksRetry = setT(() => { marksRetry = null; api.pullMarks().catch(() => { }); }, FF.LIMITS.marksBootMs * 5); if (marksRetry && typeof marksRetry.unref === 'function') marksRetry.unref(); };   // r3193: asked again while the feedback list is held
  api.pullMarks = () => {
    if (hold.held()) return Promise.resolve({ held: true });   // r3005: no pull under an unread key
    if (pulling) return pulling;
    pulling = (async () => {
      let d = doors();
      if (paused(d)) return { ok: false, why: 'paused', applied: 0 };   // lane feedback-forward-404: the same door family
      if (!d) return { ok: false, why: 'no_target', applied: 0 };
      // B-574d: a NEW origin key is on disk before any request names it — S-small (主开发 r12116): its landing AWAITED here too (the
      // pull named a key whose landing had failed), then the stop, the hold and the door read again
      key();
      if (keyOwed) {
        if (!(await keyLanded())) { log('[feedback] the origin key is not on disk yet — no mark is asked until it is'); return { ok: false, why: 'key_not_on_disk', applied: 0 }; }
        d = doors();
        if (hold.held()) return { held: true };   // r3005: held — as the pull's own first line answers it
        if (stopped || paused(d) || !d) return { ok: false, why: !d ? 'no_target' : paused(d) ? 'paused' : 'stopped', applied: 0 };
      }
      claimProbe();
      let applied = 0, pages = 0;
      try {
        for (; pages < FF.LIMITS.marksPages; pages++) {
          const res = await fetch(`${d.marks}?since=${encodeURIComponent(String(state.marksSince))}`, { headers: headers(d), signal: AbortSignal.timeout(FF.LIMITS.sendTimeoutMs) });
          noteVersion(res);
          if (res.status !== 200 && FF.sendVerdict(res.status) === 'no-door') { pauseFor(d, res.status); save(); return { ok: false, why: 'no-door', status: res.status, applied }; }
          // row B-5786: the marks door's refusals count in the same run as the forward door's (one target, one answer to this instance)
          if (res.status !== 200 && FF.sendVerdict(res.status) === 'refused') {
            state.refusing = FF.refusalRun(state.refusing, res.status, now());
            if (FF.refusalVerdict(state.refusing, now()) === 'pause') { pauseFor(d, res.status, 'refused'); save(); return { ok: false, why: 'refused', status: res.status, applied }; }
            save();
            return { ok: false, why: String(res.status), applied };
          }
          if (res.status !== 200) return { ok: false, why: String(res.status), applied };
          if (state.refusing) { state.refusing = null; save(); }   // the target answered this instance: the run of refusals ends
          if (state.pause) { unpause('answered its feedback door'); save(); schedule(); }
          const a = await res.json();
          const marks = Array.isArray(a && a.marks) ? a.marks.slice(0, FF.LIMITS.marksPage) : [];
          const am = applyMarks(marks) || {};
          // r3193 MUST (1): the FEEDBACK store held — the marks were refused: the cursor stays BEFORE them and the pull asks again
          // (a moved cursor lost them for good: a report marked handled stayed open, its filer never told)
          if (am.ok === false && am.code === 'feedback_unread') { marksHeldRetry(); return { ok: false, why: 'feedback_unread', applied }; }
          applied += am.applied || 0;
          const next = Number(a.next);
          if (Number.isFinite(next) && next > state.marksSince) state.marksSince = next;
          state.marksAt = now();
          save();
          if (!a.more || !marks.length) break;
        }
        return { ok: true, applied, pages: pages + 1 };
      } catch (e) { const word = failWord(e); return { ok: false, why: word, applied }; }
    })().finally(() => { pulling = null; });
    return pulling;
  };
  /** boot: send what the outbox holds (a crash / a stop left it), the first pull 1 min later, then every 6 h */
  api.start = () => {
    stopped = false;
    backfillOnce();
    // r12266 (1): A REPORT IS NEVER LOST — what the feedback file holds of our own open reports that the outbox lacks (filed after its last
    // write) is queued at the start; held, the lift derives the same (a backfill not yet run takes them all)
    if (state.backfilled && !hold.held() && doors()) {
      const rows = derivedOwed(sinceOf(state)).filter((r) => !state.queue.some((x) => x.id === r.id));
      for (const row of rows) push(row);
      if (rows.length) { log(`[feedback] ${rows.length} open report(s) filed after the outbox's last write were not in it — queued at the start: ${rows.map((r) => r.id).join(', ')}`); key(); land(); }
    }
    schedule();
    const every = (ms) => { if (stopped) return; marksTimer = setT(() => { api.pullMarks().catch(() => { }).finally(() => every(FF.LIMITS.marksEveryMs)); }, ms); if (marksTimer && typeof marksTimer.unref === 'function') marksTimer.unref(); };
    if (!marksTimer) every(FF.LIMITS.marksBootMs);
    return api;
  };
  Object.assign(api, { isHeldUnread: () => !!hold.held(), _hold: hold });   // r3005: the hold's state (the suite reaches the helper)
  api.stop = () => { hold.stop(); stopped = true; if (timer) clearT(timer); if (marksTimer) clearT(marksTimer); if (marksRetry) clearT(marksRetry); timer = marksTimer = marksRetry = null; };
  /** lane feedback-forward-404: an answer the TELEMETRY forward got (src/telemetry.js onForwardAnswer) — the same target's
   *  VERSION_HEADER. A paused outbox asks again at once when the version moved (a hub updated to a build with the door
   *  catches up the same hour); a collector that names no version changes nothing. → true when the version moved */
  api.noteAnswer = (url, res) => {
    const d = doors(), t = FF.forwardDoors(url);
    if (!d || !t || t.forward !== d.forward || !noteVersion(res)) return false;
    save();
    schedule();
    return true;
  };
  /** a report's forward state, for its filer's `vibespace-feedback list`: 'paused' (queued; the target has no feedback
   *  door) | 'waiting' (queued) | 'dropped' (the outbox was full — it stays on this instance) | null (sent / never queued) */
  api.forwardOf = (id) => {
    if (hold.held()) return owed.some((x) => x.id === id) ? 'waiting' : doors() ? 'unread' : null;   // r3193: the outbox is HELD — a report owed waits; any other's forward is not known (never silence as «sent»)
    if (state.queue.some((x) => x.id === id)) { const d = doors(); return state.pause && d && state.pause.door === d.forward ? (state.pause.reason === 'refused' ? 'refused' : 'paused') : 'waiting'; }   // row B-5786: refused says why
    return state.lost.includes(id) ? 'dropped' : null;
  };
  /** this instance's own origin id (the hub refuses a forward from itself — a hub whose target is itself) */
  api.keyId = () => (state.key ? keyIdOf(state.key) : null);
  /** the counters (⚙ Diagnostics / the suite) — never the key */
  api.facts = () => {
    const d = doors();
    const p = state.pause;
    return { target: !!d, queued: state.queue.length, sent: state.sent, dropped: state.dropped, refused: state.refused, fails: state.fails, marksSince: state.marksSince, marksAt: state.marksAt,
      paused: p ? { target: p.target, status: p.status, reason: p.reason || 'no-door', since: p.since, pausedUntil: p.pausedUntil, probes: p.probes, version: p.version, by: p.by || 'cluster' } : null, refusing: state.refusing ? { ...state.refusing } : null,
      nextAt: state.queue.length ? Math.max(now(), state.holdUntil, d && holds(d) ? p.pausedUntil : 0) : null };
  };
  api.file = file;
  return api;
}

module.exports = { create, keyIdOf, HEADER };
