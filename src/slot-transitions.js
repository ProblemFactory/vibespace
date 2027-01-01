'use strict';
// THE SLOT-TRANSITION LEDGER (2026-09-07, readings-by-slot part 2).
//
// A pooled conversation's billing identity is a SYMLINK, and a symlink has no
// history: `poolCurrentFor()` can only ever answer "where does it point NOW".
// Every attribution question that arrives LATE — a reading whose fetchedAt is
// two minutes old, a ledger event baked by a scan that ran after the switch,
// a migration asked to clean up last week — therefore had no way to answer
// "which member was this conversation on AT THAT MOMENT", and the code filled
// the gap with the only durable identity it had: the org the CLI cached at
// SPAWN (OTel `organization.id`). That is the misattribution this ledger
// removes at the root: every re-point of a credential link appends a line, so
// the past is a lookup instead of an inference.
//
// Shape (append-only NDJSON, data/slot-transitions.jsonl):
//   {"sessionId":"sess-…","poolId":"pool-…","from":"sub-a","to":"sub-b",
//    "at":1788…, "why":"per-session-switch"}
//   sessionId null = the POOL DEFAULT link moved (it decides for every session
//   that has no link of its own).
//
// BOUNDED, archive-never-destroy: past MAX lines the oldest half is MOVED to
// data/archive/slot-transitions-<YYYYMMDD>.jsonl (appended, never deleted — the
// migration and any future re-attribution read it), live file keeps the tail.
const fs = require('fs');
const path = require('path');
const MR = require('./migration-reads.js'); // MG1 (r2929): strict only inside a migration's run (every other reader keeps its answer)
const KP = require('./known-picture.js');   // B-54e3 c3a: a look on what the hub knows reads no file
const FC = require('./fd-close.js');   // B-574d (r5072): the trim's synced replace — the tree's one door (this module is no device bundle input)
const _saidTrim = new Set();
/** the trim's own words, said ONCE a run each (a trim that fails is tried again at the next record: said once, never a line a record) */
const sayTrim = (line) => { if (_saidTrim.has(line)) return; _saidTrim.add(line); try { console.warn(`[slots] ${line}`); } catch { } };

const MAX_LINES = 20000;      // ≈2.4MB at ~120B/line; a busy pool writes a few hundred a day
const DEDUP_MS = 60000;       // an identical consecutive (session → to) inside a minute is one fact

// THE LEDGER FILE's ONE IN-PROCESS STATE (B-360d remainder, 主开发 r1231 / r2850). The hub writes the ledger through one instance
// (src/accounts.js) and reads it through another (src/server/usage-pool-engine.js), and the reader asked the file a synchronous
// stat at EVERY call to learn of the writer's appends — one stat a stream record on a pooled conversation: on a slow share a
// 200-record turn held the loop twelve seconds. Now every instance of ONE FILE (keyed by its resolved path: two spellings of one
// path are one file; another ledger, a suite's, has its own) shares ONE state: the rows read, kept exactly as a read of the file
// would give them. A write of the hub lands in them in the writer's own step, so the reader's NEXT read holds it with nothing
// between, and a read answers from memory — no stat, no read. The file is read only when no rows are kept: the first read, after
// a trim, or after the backstop found the file changed.
// THE LINE ITSELF IS QUEUED (B-574d, lane bl-accounts, 主开发 r15071 / r15081): each write was a mkdir and an append on the hub's
// loop, on the data share. Now the row is in the kept rows AT ONCE and its line goes to THE ONE APPENDER (src/device-audit.js journal):
// one queue of the file, in order, the store writer's thread appends it, synced.
//   - it is an ACT (the writer's next write, no pace), a KEPT line (the queue's bound never drops it) and rank 0 at the stop: a stop
//     writes it before anything that can be made again;
//   - a line whose write FAILED stays queued and is written again; the kept rows are true meanwhile, so nothing is filed by an older move;
//   - never twice: a write not answered is looked up in the file's end first (`unread: 'wait'`); at a stop, where nothing can wait, it is
//     written again: the same move twice is one fact to every reader;
//   - WHAT A HARD KILL CAN LOSE: the lines queued since the last landing (milliseconds, or as long as the storage does not answer). The
//     start's link check writes the link's row again where it differs from the record, stamped at the start.
// Three places know of queued lines: a whole read adds them, each once (all, _readAgain); the backstop's look judges nothing while one
// is queued; the trim runs only after a landing that left none.
// THE BACKSTOP is for a writer OUTSIDE the hub — none exists today (every writer in src/ is the hub's; a migration writes before
// any read). It never holds the loop and adds no timer: a read that finds its last look older than LOOK_EVERY_MS serves its rows
// NOW and starts ONE look OFF the loop (fs.promises.stat; at most one out a file — a look that never answers starts no second
// one); a look that finds the file's size not the one the kept rows were read at — or its mtime moved since the previous look —
// drops the rows for the next read. So an outside edit is seen within the bound plus one look (a same-size rewrite right after a
// write of the hub, before the next look has named the file's time, is the one shape it cannot tell), and a share that stops
// answering holds nothing.
// THE CLAIM, EXACTLY (round wuq1b1trm, 主开发 r2940): NO synchronous file ask on a record's READ road. The WRITE road reads the live
// file whole at its trim check only when its line count is not known or has passed the bound (B-0248 step 2 unit 5, _maybeTrim below). A whole read of the live file AND every
// shard happens at the first read, after a trim and after the backstop found the file changed (a write that failed with a part of it
// on disk is such a change). The
// kept rows hold every shard's rows for the life of the process, and the per-file map is never emptied (one ledger per hub; a
// suite's folders are a handful) — fine for a hub. A look that never returns keeps its file's look out for good: the backstop is
// OFF for that file from then on (said for whoever adds a writer outside the hub). The rows handed out are READ-ONLY: a frozen
// array of frozen rows, and a write replaces the array (copy on write), so an array a caller holds never changes under it and a
// caller's own sort, push or edit throws instead of changing what the next reader gets.
const LOOK_EVERY_MS = 10 * 1000;
// THE STORE-READ LAW (B-f276 gap row «slot-ledger-gap», 主开发 r4989 / r4993): a read of the live file, a shard or the archive folder
// that FAILS (anything but «not there») HOLDS the ledger — it is never «no move recorded». While held its three doors (all, slotAt,
// transitionsFor) refuse BY NAME (code LEDGER_HELD; every caller answers it by isLedgerHeld and fails CLOSED on the money roads), a
// record still APPENDS (append-only: nothing written over), the trim never runs, and the ledger reads itself again OFF the loop on
// the store hold's ladder (silent rungs, then 30 s doubling to 5 min; one read out) — never a synchronous read a call. Its one
// line, said once past the silent rungs, names the ledger and never an account. Inside a migration MG1's strict road is unchanged.
const LEDGER_HELD = 'ELEDGERHELD';
const SILENT_RUNGS_MS = [1000, 2000, 4000, 8000], LADDER_FIRST_MS = 30000, LADDER_MAX_MS = 300000;
const isLedgerHeld = (e) => !!(e && e.code === LEDGER_HELD);
const heldError = (h) => Object.assign(new Error(`the slot ledger (slot-transitions.jsonl) could not be read (${h.code}) — it is held: no move is read from it until it reads again`), { code: LEDGER_HELD, held: { ...h } });
const _files = new Map();     // resolved file path → { rows, bytes (null: not known, the next look names it), clean, seen, lookAt, lookOut, gen, q }
const _test = {};             // the suite's seam (test-slot-ledger-reads): a clock, the look's stat
const lookNow = () => (_test.now ? _test.now() : Date.now());
function fileState(file) {
  const k = path.resolve(file);
  let st = _files.get(k);
  if (!st) { st = { rows: null, bytes: -1, clean: true, seen: null, lookAt: 0, lookOut: false, gen: 0, lines: null, held: null, tries: 0, timer: null, readOut: false, q: queueOf(file) }; _files.set(k, st); }
  return st;
}
/** THE FILE's ONE QUEUE (above): src/device-audit.js journal */
function queueOf(file) {
  const W = () => require('./store-writer.js').storeWriter();
  /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
  function askSlots(o) { return W().dirty(file, { name: 'slot-transitions.write', rank: 0, ...o }); }
  return require('./device-audit.js').journal({ file, bound: Infinity, ask: askSlots, durable: () => W().durable(file), flush: () => { W().flushSync([file]); }, log: (m) => console.warn(m), unread: 'wait', atStop: 'again' });
}
/** the lines not known on disk yet, oldest first (none almost always) */
const owedLines = (st) => st.q.pending().join('').split('\n').filter(Boolean);
/** one line's row, as every read takes it: none for a line that is no row (torn, no target, no finite time) */
function rowIn(line, rows) { try { const r = JSON.parse(line); if (r && r.to && Number.isFinite(r.at)) rows.push(r); } catch { } }


/** slotAt's ANSWER from the rows it found (the conversation's own last row, the pool default's last row) — one shape for slotAt and
 *  latestAt (r6570 4.). `namedSize` = how many conversation names were asked */
function answerOf(own, dflt, namedSize) {
  const hit = own || dflt;
  if (!hit) return null;
  const named = { size: namedSize };
  return {
      // B-87fd (3) (A): an UNPLACED row answers NO member (id null) and since when — never the removed member its `to` keeps
      id: hit.unplaced ? null : hit.to, at: hit.at, scope: own ? 'session' : 'default', why: hit.why || null, ...(hit.unplaced ? { unplaced: true, since: hit.at } : {}),
      ...(!own && named.size ? { ownLinkUnknown: true } : {}),
  };
}
/** SEEN IS NOT MOVED (B-54e3 U1c, 主开发 r17234): a row the links' beat wrote for a move of another hand (`seen`; an older hub's check at its start: the word
 *  alone) carries the moment this hub SAW the link there; it moved some time before. Whoever asks which member a request went out on passes over such a row:
 *  the link answers, or this hub's own move after it. Whoever asks whether a move can be ruled out (whose refusal, is a wall taken back, whose five hours)
 *  counts it: there it is «not known» or «it stands», the careful answer */
const seenOnly = (row) => !!row && (row.seen === true || row.why === 'start-check');
/** r6642 (1): a kept failure's key — the conversation (or the pool's default) AND its pool, so a row landing in another pool never drops it */
const failKey = (sessionId, poolId) => `${sessionId || '__default__'}\u0000${poolId || ''}`;
/** the latest-row index's key (r6570 4.): a conversation's rows by its name and pool (a pool null: a row written before rows named one) */
const latestKey = (sessionId, poolId) => `${sessionId || ''}\u0000${poolId || ''}`;

class SlotTransitions {
  constructor({ dataDir, max = MAX_LINES } = {}) {
    this.dataDir = dataDir;
    this.file = path.join(dataDir, 'slot-transitions.jsonl');
    this.archiveDir = path.join(dataDir, 'archive');
    this.max = max;
    this._last = new Map();     // key → {to, at} (dedup, memory only)
    this._st = fileState(this.file);   // THE FILE's one in-process state, shared by every instance of this file
  }
  /** the rows kept for this file (null = the next read reads the file); assigning null drops them — a suite that edits the file
   *  behind the ledger's back says so this way. all() hands out THE ONE KEPT ARRAY, READ-ONLY: frozen, its rows frozen, replaced
   *  (never changed) by a write — a caller that wants its own order or its own rows copies them */
  get _cache() { return this._st.rows ? { rows: this._st.rows } : null; }
  set _cache(v) { if (v == null) { this._st.rows = null; this._st.lines = null; this._st.gen++; } }

  /** The dedup key is the LINK, not the session (2026-09-07 r3, reproduced).
   *  A session key (`sess-<seq>-<ms>`) is globally unique and a conversation
   *  belongs to exactly one pool, so a session row needs nothing more — but
   *  every POOL DEFAULT shared the single bucket `__default__`, and a member
   *  can belong to several pools (this instance's pool has `members:null` =
   *  every subscription). Two pools re-pointing their defaults to the SAME
   *  member inside DEDUP_MS therefore dropped the second row, and `slotAt`
   *  — which filters by poolId when reading — then answered that pool with
   *  its previous, now-wrong default: a confidently wrong answer out of a
   *  ledger whose whole contract is "unknown, never agreement". */
  _key(sessionId, poolId) { return sessionId || ('__default__:' + (poolId || '')); }

  /** Append one transition. Returns the written row, or null when it was a
   *  duplicate of the previous one for the same link inside DEDUP_MS.
   *  A SAME-TARGET re-point IS recorded (it is evidence that the link was
   *  confirmed on `to` at that instant — the 740 "re-point, same target"
   *  lines in the fire-loop journal were the only trace anyone had). */
  record({ sessionId = null, poolId = null, from = null, to = null, at = Date.now(), why = null, unplaced = false, seen = false } = {}) {
    if (!to) return null;
    const k = this._key(sessionId, poolId);
    const prev = this._last.get(k);
    // A REPEAT is the same target with no NEW `from` (r4, reproduced): a row
    // whose `from` is neither the previous row's `to` nor unknown says the link
    // was somewhere else in between — a re-point this ledger never saw — and
    // dropping it as "same target inside a minute" erased the only evidence of
    // that gap (the held-member rule reads the disagreement as unknown).
    // B-87fd (3) (A), 主开发 r6417 / r6434: an UNPLACED row (the conversation, or the pool's default, has NO member since `at`; its `to`
    // is the removed member, kept so an older reader reads today's record) is never folded into the row before it, nor one after it into it
    if (prev && prev.to === to && !unplaced && !prev.unplaced && at - prev.at < DEDUP_MS && (!from || from === prev.to)) return null;
    if (this.onMoved) setImmediate(() => { try { this.onMoved(); } catch (e) { console.warn(`[slot] who counts real money could not hear of a move (${(e && (e.code || e.name)) || 'an error'})`); } });   // (a conversation is billed elsewhere by now: src/server/team-pay.js. Nobody stands around this step: what is thrown in it would end the hub)
    const row = { sessionId: sessionId || null, poolId: poolId || null, from: from || null, to, at, ...(why ? { why: String(why).slice(0, 40) } : {}), ...(unplaced ? { unplaced: true } : {}), ...(seen ? { seen: true } : {}) };
    const st = this._st, line = JSON.stringify(row) + '\n';
    // a file whose last line was torn when it was read: this one starts on a line of its own, never glued onto it (the readers skip the empty line)
    try { st.q.append((st.clean ? '' : '\n') + line, { keep: true, act: true, landed: ({ first, n, bytes }) => { if (first) this._landed(n, bytes); } }); st.clean = true; }
    catch (e) { st.rows = null; st.gen++; this.lastWriteFail = { code: (e && e.code) || 'EWRITE', at }; { const F = this._failed || (this._failed = new Map()), fk = failKey(sessionId, poolId); if (!F.has(fk)) F.set(fk, { code: (e && e.code) || 'EWRITE', at, sessionId: sessionId || null, poolId: poolId || null }); } return null; }   // a line that could not be HANDED ON (none is known to: a write the storage refuses stays queued): the next read reads the file; its code kept for a caller that says it (B-87fd (3) (B), r6418 (b)), r6642 (1) by the name AND its pool, the FIRST failure kept (the record lags since then)
    this._last.set(k, { to, at, ...(unplaced ? { unplaced: true } : {}) });
    if (this._failed) this._failed.delete(failKey(sessionId, poolId));   // r6570 1., r6642 (1): a row of this name IN THIS POOL landed — its earlier failed write is behind it
    // THE WRITE LANDS IN THE KEPT ROWS in this step, exactly as a read would give them (the line parsed back; a row whose `at` is
    // not finite is one a read drops; the order is the read's stable sort by `at`).
    st.gen++; st.seen = null;
    if (st.rows) {
      const back = JSON.parse(line);
      if (back && back.to && Number.isFinite(back.at)) {
        const fb = Object.freeze(back), prevRows = st.rows;
        const next = st.rows.concat([fb]);   // copy on write: an array a caller holds never changes under it
        let sorted = false;
        if (next.length > 1 && next[next.length - 2].at > back.at) { next.sort((a, b) => a.at - b.at); sorted = true; }
        st.rows = Object.freeze(next);
        // r6570 4.: THE LATEST-ROW INDEX KEPT AS THE ROW LANDS (in order: one entry set; out of order: built again at the next ask)
        if (!sorted && st.latest && st.latestRows === prevRows) { st.latest.set(latestKey(fb.sessionId, fb.poolId), { r: fb, i: next.length - 1 }); st.latestRows = st.rows; }
      }
    }
    return row;
  }
  /** every row recorded before this call on disk (true), or its append failed and is owed (false): what a device's report waits for */
  whenWritten() { return this._st.q.whenWritten(); }
  /** `n` queued lines (`bytes` of them) are on disk now: the file's size and its line count move here, where the file did, and the trim is
   *  judged (it runs only when no line is queued). A look or a read again that was out meanwhile saw another file: `gen` drops it */
  _landed(n, bytes) {
    const st = this._st;
    st.gen++; st.seen = null;
    if (st.bytes != null) st.bytes = Math.max(0, st.bytes) + bytes;
    if (st.lines != null) st.lines += n;
    this._maybeTrim();
  }

  /** Every recorded transition, oldest first — the LIVE file plus every
   *  archived shard (the migration must not go blind at a rotation). */
  all() {
    const st = this._st;
    if (st.held) throw heldError(st.held);   // HELD: refused by name, never a synchronous read a call (its ladder reads it again off the loop)
    if (st.rows) { this._lookMaybe(); return st.rows; }   // from memory: no stat, no read (the backstop's look is off the loop)
    if (KP.running() && !KP.acting()) { this._readAgain(); KP.miss('moves', null, 'not-read'); }   // B-54e3 c3a: no rows kept, and a look asks: they are missing, and read off the loop for the next one. A decision that acts asks the file (B-f8f8), so no move is unknown to who paid
    const rows = [];
    let bytes = -1, clean = true, lines = null, failed = null;
    const owed = owedLines(st), queued = new Set(owed);   // a line not known on disk yet may stand there already: read ONCE, from the queue
    const eat = (fp, live = false) => {
      let buf; try { buf = fs.readFileSync(fp); } catch (e) { MR.absentOr(e, fp); if (!failed && e && e.code !== 'ENOENT') failed = { file: path.basename(fp), code: e.code || 'EREAD' }; return; }   // MG1: inside a migration an unread record = not run; outside, a failed read HOLDS (below)
      // the live file's size is its BYTES before decoding — the backstop compares it with the size on disk (a byte that is no
      // valid text, left by a hand, decodes to more bytes and would make them differ for ever)
      if (live) { bytes = buf.length; clean = !buf.length || buf[buf.length - 1] === 0x0a; }
      const txt = buf.toString('utf-8');
      if (live) lines = 0;
      for (const line of txt.split('\n')) {
        if (!line || (live && queued.has(line))) continue;
        if (live) lines++;
        rowIn(line, rows);
      }
    };
    try {
      for (const f of fs.readdirSync(this.archiveDir)) {
        if (/^slot-transitions-\d+\.jsonl$/.test(f)) eat(path.join(this.archiveDir, f));
      }
    } catch (e) { if (e && e.code === MR.CODE) throw e; MR.absentOr(e, this.archiveDir); if (!failed && e && e.code !== 'ENOENT') failed = { file: 'archive', code: e.code || 'EREAD' }; }
    eat(this.file, true);
    if (bytes < 0 && !failed) lines = 0;   // B-54e3: no file yet, so no line in it — left «not known», the landing of the first move read the file whole on the loop to count them
    if (failed) { this._hold(failed); throw heldError(st.held); }
    for (const line of owed) rowIn(line, rows);
    rows.sort((a, b) => a.at - b.at);
    for (const r of rows) Object.freeze(r);
    st.rows = Object.freeze(rows); st.bytes = owed.length ? null : bytes; st.clean = clean; st.lines = lines; st.seen = null; st.lookAt = lookNow(); st.gen++;
    return rows;
  }

  /** is the ledger HELD now (a read failed and has not read again) — asked without a read (the banner's road, r5109) */
  held() { return !!this._st.held; }
  /** HOLD the ledger (a read that failed): nothing of that read kept; the ladder armed */
  _hold(failed) {
    const st = this._st;
    st.rows = null; st.lines = null; st.gen++;
    if (!st.held) { st.held = { ...failed, since: lookNow() }; st.tries = 0; }
    this._armReadAgain();
  }
  _armReadAgain() {
    const st = this._st;
    if (!st.held || st.timer || st.readOut) return;
    const rungs = _test.rungs || SILENT_RUNGS_MS;
    const ms = st.tries < rungs.length ? rungs[st.tries] : Math.min(LADDER_MAX_MS, LADDER_FIRST_MS * 2 ** Math.min(6, st.tries - rungs.length));
    st.timer = setTimeout(() => { st.timer = null; this._readAgain(); }, ms);
    if (st.timer.unref) st.timer.unref();
  }
  /** ONE read again OFF the loop (fs.promises): the archive folder, every shard, the live file — whole, or held still. Asked by the hold's
   *  ladder, and by a look that found no rows kept (all): one that fails there HOLDS the ledger, as a read on the loop does */
  async _readAgain() {
    const st = this._st;
    if (st.readOut || (!st.held && st.rows)) return;
    st.readOut = true;
    const gen = st.gen;
    try {
      const texts = [];
      let names = [];
      try { names = await fs.promises.readdir(this.archiveDir); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
      for (const f of names) if (/^slot-transitions-\d+\.jsonl$/.test(f)) { try { texts.push([await fs.promises.readFile(path.join(this.archiveDir, f)), false]); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } }
      let live = null;
      try { live = await fs.promises.readFile(this.file); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
      if (st.gen !== gen) return;   // r5109: an append landed while this read was out — its rows are discarded, read again on the next rung
      const rows = [], owed = owedLines(st), queued = new Set(owed);   // the lines still queued, each once (as all())
      for (const [buf] of texts) for (const line of buf.toString('utf-8').split('\n')) if (line) rowIn(line, rows);
      let lines = 0;
      if (live) for (const line of live.toString('utf-8').split('\n')) { if (!line || queued.has(line)) continue; lines++; rowIn(line, rows); }
      for (const line of owed) rowIn(line, rows);
      rows.sort((a, b) => a.at - b.at);
      for (const r of rows) Object.freeze(r);
      const was = st.held;
      st.held = null; st.tries = 0;
      st.rows = Object.freeze(rows); st.bytes = owed.length ? null : live ? live.length : -1; st.clean = !live || !live.length || live[live.length - 1] === 0x0a; st.lines = live ? lines : 0; st.seen = null; st.lookAt = lookNow(); st.gen++;
      if (was && was.said) console.warn('[pool] the slot ledger (slot-transitions.jsonl) reads again — its moves are read from it again; what was filed nowhere while it was held stays nowhere');
    } catch (e) {
      if (!st.held && (st.rows || st.gen !== gen)) return;   // no hold, and somebody read the rows (or the hub wrote) meanwhile: this answer is old
      if (!st.held) this._hold({ file: path.basename(this.file), code: (e && e.code) || 'EREAD' });
      st.tries++;
      if (st.held) { st.held.code = (e && e.code) || st.held.code; const rungs = _test.rungs || SILENT_RUNGS_MS; if (!st.held.said && st.tries >= rungs.length) { st.held.said = true; console.warn(`[pool] the slot ledger (slot-transitions.jsonl) could not be read (${st.held.code}) — it is held: readings of pooled conversations are filed nowhere, rejections are marked on no account and no panel is asked until it reads again (${st.tries} reads tried)`); } }
    } finally { st.readOut = false; this._armReadAgain(); }
  }
  /** THE BACKSTOP's look (above): off the loop, at most one out a file, started by a read whose last look is older than the bound */
  _lookMaybe() {
    const st = this._st, t = lookNow();
    if (st.lookOut || t - st.lookAt < LOOK_EVERY_MS) return;
    st.lookOut = true; st.lookAt = t;
    const gen = st.gen;
    const said = (size, mtimeMs) => {
      if (st.gen !== gen || !st.rows || st.q.pending().length) return;   // the hub wrote (or the rows were dropped) while the look was out: its answer is old — and a line still queued may stand on disk already
      if ((st.bytes != null && size !== st.bytes) || (st.seen != null && mtimeMs !== st.seen)) { st.rows = null; st.lines = null; st.gen++; return; }   // changed outside the hub
      st.bytes = size; st.seen = mtimeMs;
    };
    Promise.resolve().then(() => (_test.stat ? _test.stat(this.file) : fs.promises.stat(this.file)))   // the census counts this reader site
      .then((s) => said(s.size, s.mtimeMs), (e) => { if (e && e.code === 'ENOENT') said(-1, null); })
      .finally(() => { st.lookOut = false; });
  }

  /** The member a conversation's link pointed at at time `at`: its own latest
   *  transition at or before that instant, else the POOL DEFAULT's latest one
   *  (a session with no link of its own bills through the default), else null
   *  — "we have no record", which callers must treat as unknown, NEVER as
   *  agreement.
   *
   *  `sessionId` may be a STRING or an ARRAY of keys that all name the same
   *  conversation (2026-09-07 r3): the ledger is keyed by the WEBUI session
   *  key while the attribution log is keyed by the CLAUDE conversation id, and
   *  one conversation can be carried by several webui sessions over its life
   *  (every resume/fork mints a new `sess-<seq>-<ms>`). The caller that owns
   *  the translation passes every candidate; the latest matching row wins,
   *  which is the session that was actually live at `at`.
   *
   *  `ownLinkUnknown` (2026-09-07 r3, reproduced): TRUE when a session was
   *  NAMED but only the pool default answered. The default is the right answer
   *  for a session that has no link of its own — and we cannot tell that apart
   *  from "it had one and we have no row for it" (every row before this
   *  release, and every row whose webui key we could not resolve). A caller
   *  that is about to REWRITE a stored fact must treat that as unknown; a
   *  caller that only wants the pool's current default (sessionId null) never
   *  sees the flag, because that is exactly the question the default answers. */
  slotAt(sessionId, at, { poolId = null } = {}) {
    const keys = Array.isArray(sessionId) ? sessionId.filter(Boolean) : (sessionId ? [sessionId] : []);
    const named = new Set(keys);
    let own = null, dflt = null;
    for (const r of this.all()) {
      if (r.at > at) break;
      if (poolId && r.poolId && r.poolId !== poolId) continue;
      if (r.sessionId && named.has(r.sessionId)) own = r;
      else if (!r.sessionId) dflt = r;
    }
    return answerOf(own, dflt, named.size);
  }

  /** B-87fd (3), the cost cure's follow (主开发 r6570 4.): slotAt's answer for NOW, from an index of the kept rows — the latest row of
   *  each conversation and of each pool's default (by its pool, and the rows written before rows named a pool), built once from the
   *  rows a read keeps and kept as each row lands (record), so a writer that asks it at every session-meta write walks no row. The
   *  SAME answer as slotAt(sessionId, Date.now(), { poolId }) (a leg holds it so). Asked with no pool, or when the row it would answer
   *  with is stamped later than now (a clock that stepped back), slotAt answers. Held: refused by name, as slotAt. */
  latestAt(sessionId, { poolId = null, now = Date.now() } = {}) {
    if (!poolId || Array.isArray(sessionId)) return this.slotAt(sessionId, now, { poolId });
    const rows = this.all(), st = this._st;
    if (!st.latest || st.latestRows !== rows) { const m = new Map(); rows.forEach((r, i) => m.set(latestKey(r.sessionId, r.poolId), { r, i })); st.latest = m; st.latestRows = rows; st.latestBuilds = (st.latestBuilds || 0) + 1; }
    const later = (a, b) => (a && b ? (b.i > a.i ? b : a) : a || b);   // the later in the kept order — slotAt's own «the last row wins»
    const own = sessionId ? later(st.latest.get(latestKey(sessionId, null)), st.latest.get(latestKey(sessionId, poolId))) : null;
    const dflt = later(st.latest.get(latestKey(null, null)), st.latest.get(latestKey(null, poolId)));
    if ((own && own.r.at > now) || (dflt && dflt.r.at > now)) return this.slotAt(sessionId, now, { poolId });
    return answerOf(own ? own.r : null, dflt ? dflt.r : null, sessionId ? 1 : 0);
  }
  /** r6570 1.: the write of this conversation's row (or, sessionId null, of the pool's default row) that FAILED and has no row of its
   *  key landed after it → { code, at } or null */
  failedFor(sessionId, poolId = null) { return (this._failed && this._failed.get(failKey(sessionId, poolId))) || null; }

  /** Every transition of one conversation (oldest first) — the migration walks
   *  these to place a reading between two re-points. */
  transitionsFor(sessionId) { return this.all().filter((r) => r.sessionId === sessionId); }

  /** B-0248 step 2 unit 5 (lane bl-loop-b, 主开发 r4147): the release read the live file WHOLE here at EVERY record (up to about 2.4 MB on
   *  the loop at each pool re-point: the page bl-loop-b/b0248-page.md). The live file's line count is now kept in the file's one state
   *  (every instance of the file shares it): learned at a whole read (all(), or here when not known), more by each batch that lands
   *  (_landed — B-574d, r15071: this check runs there, and never while a line is queued: a file replaced under a line on its way would
   *  lose it), and dropped wherever the kept rows are (a trim, a change seen outside the hub, a suite's drop). For the hub's own writes
   *  it is never below the file's count but by the torn half a failed append left behind, so their trim is never missed. A writer
   *  outside the hub is seen by the backstop's look (above), which drops it — while rows are kept (the look runs from a read that
   *  answers from memory); with none kept, the next whole read (all()) learns the file's count. So another writer's lines can make
   *  the trim late by those lines, never wrong: the cut judges the lines it read. The file is read whole only when
   *  the count is not known or has passed the bound, and the cut judges the lines it read, never the count */
  _maybeTrim() {
    const st = this._st;
    if (st.held || st.q.pending().length) return;   // held: nothing is moved between files until the ledger reads again · a line queued: its own landing asks again
    if (st.lines != null && st.lines <= this.max) return;
    let txt; try { txt = fs.readFileSync(this.file, 'utf-8'); } catch { st.lines = null; return; }
    const lines = txt.split('\n').filter(Boolean);
    st.lines = lines.length;
    if (lines.length <= this.max) return;
    const cut = Math.floor(lines.length / 2);
    try {
      fs.mkdirSync(this.archiveDir, { recursive: true });
      // APPEND, and one shard per UTC day: two trims inside the same
      // millisecond used to share a Date.now() filename and the second
      // OVERWROTE the first — an archive that silently loses what it was
      // created to preserve is worse than no archive.
      const out = path.join(this.archiveDir, `slot-transitions-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.jsonl`);
      // B-574d «usage-readings» (主开发 r5072, lane lg-group-parents): THE TRIM IS SYNCED ON BOTH SIDES, the archive first. The half it
      // cuts is appended to the day's shard and SYNCED there before the live file loses it (a power cut must never leave the live
      // file trimmed while the archive lacks the half it keeps); then the kept half replaces the live file through the tree's one door
      // (src/fd-close.js renameSynced: synced before its name). A failed write, sync or close on either side is a failed trim: nothing
      // is cut (the live file keeps every line; a half already appended is appended again by the next trim — a line twice in the
      // archive, never a line lost), said once. Synchronous by the rate rule (主开发 r4957): a save the code bounds to a rare event
      // (past MAX_LINES). Only a file system with no sync at all lands, said once.
      // 主开发 r5124: THE HALF STARTS WITH A LINE BREAK. An append that failed part-way (a short write on a full disk, a power cut
      // before the sync) leaves a torn tail with no line break; without one in front, the next trim's first row is glued to that
      // tail, the reader drops the glued line, and the replace cuts that row from the live file: in neither. The readers skip the
      // empty line. A trim that keeps failing AFTER its append landed appends the half again at each record past the bound: rows
      // twice in the archive, the same slot at every time (the reader sorts; the same rows give the same answer).
      const half = Buffer.from('\n' + lines.slice(0, cut).join('\n') + '\n');
      const fd = fs.openSync(out, 'a');
      let failed = null;
      try {
        for (let o = 0; o < half.length;) { const n = fs.writeSync(fd, half, o, half.length - o); if (!(n > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += n; }
        try { fs.fsyncSync(fd); } catch (e) { if (!FC.SYNC_UNSUPPORTED.has(e && e.code)) throw e; sayTrim(FC.syncUnsupportedWords('the slot ledger\'s archive', e.code)); }
      } catch (e) { failed = e; }
      try { fs.closeSync(fd); } catch (e) { if (!failed) failed = e; }   // a close that fails after the write: its bytes may not be there — a failed write
      if (failed) throw failed;
      FC.renameSynced(this.file + '.tmp', this.file, lines.slice(cut).join('\n') + '\n', { where: 'slot-transitions.jsonl', say: sayTrim });
    } catch (e) { sayTrim(`the slot ledger's trim did not happen (${(e && e.code) || (e && e.message) || e}) — the live file keeps every line; the next record tries again`); }
    st.lines = null;   // …and its count is learned again
    this._st.rows = null; this._st.gen++;   // a trim (whole or failed half-way) moved rows between files: the next read reads them
    st.q.changed();   // …and the queue forgets what it knew of the file's end
  }
}

module.exports = { SlotTransitions, MAX_LINES, DEDUP_MS, LOOK_EVERY_MS, LEDGER_HELD, isLedgerHeld, seenOnly, _ledgerTestSeam: (o) => { for (const k of Object.keys(_test)) delete _test[k]; Object.assign(_test, o || {}); } };
