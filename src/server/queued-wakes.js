'use strict';
/**
 * THE QUEUED WAKE (lane queued-is-not-woke, law 1 — 主开发's brief 2026-11-11, row B-580f; round 2 2026-11-12).
 *
 * A peer frame written to an rpc-queue wrapper (antigravity, codex) while its
 * conversation is IN A TURN is not a wake: the wrapper puts it in its queue and
 * answers `mode:'queued'`, and nothing reads it until that turn ends. On master
 * the hub said «woke» and stamped the group's read mark at the stdin write (the
 * 2026-11-11 incident: three wakes «woke + read + charged» sat six hours behind
 * a turn that never ended).
 *
 * ONE entry per such frame, from the write until a turn CARRIES it or it is
 * HANDED BACK:
 *   pending   — written; the wrapper has not answered yet
 *   queued    — the wrapper said 'queued'; bound to the queue item id(s) that
 *               appeared in its `queue_changed` after the write
 *   restashed — handed back (Stop / remove / the wrapper's exit, or BY THE HUB
 *               when the wrapper is gone): the words ride the conversation's
 *               stash (the next-turn road) and its next turn start carries them
 * CARRIED = the bound item LEFT the queue and a turn STARTED since the bind (an
 * item that could not be bound: the first turn start after the running turn
 * ended). A 'turn' answer is carried at once.
 *
 * THE MONEY — A RESERVATION (round 2, 主开发's ruling: «an owed charge is money
 * the gate has already promised»): the unit is TAKEN at the write — the ladder's
 * authorization becomes a guard stamp named by this entry's id (`reservation`),
 * counted by every authorize in the hour and the day exactly like a spent turn,
 * so queueing never takes a conversation past the owner's ceiling (a send past it
 * is refused at the send). The turn that carries the frame IS that unit (nothing
 * more is charged; a stamp for an id already stamped is no second unit — the
 * guard is idempotent by the id, so a crash between a carry and its persist never
 * charges twice). A hand-back RETURNS it (release({reservation})). An unreadable
 * record fails closed: the stamp stays, counted.
 *
 * A NOTICE OF VIBESPACE'S OWN THAT WAS TO GO INTO THE RUNNING TURN AND WAITS
 * AFTER ALL (B-6b6b; codex: a narrower mode was picked since, its steer was
 * refused) has its entry from that answer on (`into`): it may still go into a
 * turn that runs, so it is carried as soon as it has left the queue.
 *
 * A FRAME THAT STANDS IN ITS PROGRAM's OWN QUEUE (B-698b; codex) outlives its
 * wrapper: that queue is the thread's in the HOME its program ran under, and the
 * next process there runs it. So its entry waits on as well (`inThread`,
 * `goesOn`), and that process's first real list says which it was: still there,
 * or it ran. Another account is another home with a queue of its own, whose list
 * says nothing about this one (`sameQueue`): the words come back as what may be
 * a repeat. Its unit is counted as its process ends, and waits again with it
 * where a process lists it.
 *
 * Persisted (msg-queued.json, through the store writer — the frame's words with
 * it: a frame whose wrapper is gone is handed back BY THE HUB to the next-turn
 * road). After a restart the hub ASKS each live wrapper for its queue
 * (queue-resync) and settles each entry from the answer; a bound item already
 * gone from the queue the hub reads is carried.
 */
const crypto = require('crypto');
const path = require('path');

const FILE = 'msg-queued.json';
const STORE_NAME = 'msg-queued.write';
const PER_CONVERSATION_MAX = 50;   // a bound on a money record refuses at the send (by name) — it never forgets
const MAX_ENTRIES = 500;
const STATES = Object.freeze(['pending', 'queued', 'restashed']);
const REF = 'queued-wake:';   // the stash ref a hand-back carries: its drain names the frame
const RESTASHED_MAX_AGE_MS = 7 * 24 * 3600 * 1000;   // a handed-back entry whose words never drained leaves by age (round 3)
const REPEAT_HEAD = '(This may repeat an earlier message.)\n';   // round 3: a marked repeat beats a loss — never an unmarked second copy (round 4: short, true on every road)
const LIVE_MAX_AGE_MS = 7 * 24 * 3600 * 1000;   // round 4: a live entry kept at boot whose wrapper never attaches leaves by age too (its unit long aged out)
// B-0a33 (the owner's word via 主开发 2026-11-17 — the gate may count MORE or refuse, never loosen):
//  (2) a frame already waiting when a cap is lowered below it is TAKEN BACK OUT of its wrapper's queue (the wrapper's own
//      `remove`, the person's queue edit): the wrapper hands its words back, they ride the conversation's stash (held, said —
//      never dropped) and its unit is returned (known not run); the frames left run inside every cap;
//  (1) a frame the hub GAVE UP on (aged out, its process judged gone or replaced, its conversation archived) is remembered
//      (`gone`, 7 days, bounded): seen again in that process's queue ⇒ taken back out (it does not run); seen leaving it after
//      a turn started there ⇒ it ran — counted where it ran.
// B-0ec4 (the owner's word, 主开发 r15152): A FRAME ITS SENDER TAKES BACK (`taken` on its entry: {at, by, recs, asked | done, maybe}). The
//   mark is on disk BEFORE the wrapper is asked, and the wrapper's own answer decides — ONE winner, by order: its words handed back (or
//   its «removed») = taken back, and they never enter the stash; «gone» = its turn had started first. Its unit is ENDED AS COUNTED, never
//   returned: a wake, a take-back and a wake again is no free road past a cap.
const TAKE_WAIT_MS = 5 * 1000;   // the sender's answer waits this long for the wrapper's; past it: «asked, not known yet», settled when it comes
const PULL_RETRY_MS = 60 * 1000;   // a take-back nobody answered is asked again after this
const PULL_WHY = 'held — a spending cap is now lower than the messages waiting; it rides the conversation\'s next turn';
const UNREAD_RECHECK_MS = 60 * 1000;   // B-e3fe: an unreadable msg-queued.json is read again at most this often (the spend ledger's LEDGER_RECHECK_MS)
const PULL_WHY_LEDGER = 'held — the record of turns nobody typed cannot be read, so none may run; it rides the conversation\'s next turn';   // the readers' round: the RIGHT reason

const digestOf = (text) => crypto.createHash('sha256').update(String(text || '')).digest('hex').slice(0, 24);
/** WHICH NEIGHBOURS OF `texts`, two and more, PUT TOGETHER WITH ONE LINE END BETWEEN THEM, HAVE THAT DIGEST → [from, to), or null (row B-2f5a, 主开发 r19399): so Claude Code makes one prompt of the messages that waited in its inbox for a turn to end */
const runOf = (texts, digest) => { for (let i = 0; i < texts.length - 1; i++) { const h = crypto.createHash('sha256').update(texts[i]); for (let j = i + 1; j < texts.length; j++) if (h.update('\n' + texts[j]).copy().digest('hex').slice(0, 24) === digest) return [i, j + 1]; } return null; };
const idsOf = (items) => (Array.isArray(items) ? items.map((it) => (it && typeof it === 'object' ? it.id : it)).filter((x) => typeof x === 'string' && x) : []);
const live = (e) => e.state === 'pending' || e.state === 'queued';
/** "CLEAR CONTENT…" (B-6b6b) on what is kept of a frame: `cleared(frame)` → { text, fromName, over } | null. The digest of its words stays, and so does that of the sender's name (`wasFrom`): its wrapper lists it and hands
 *  it back under the old ones. `over`: the hand-over whose frame it was, by which that memory still knows it → whether it was one */
function clearFrame(frame, cleared) {
  let r = null;
  try { r = cleared(frame); } catch { r = null; }
  if (!r || typeof r !== 'object') return false;
  if (typeof r.text === 'string') { frame.text = r.text; if (r.over) frame.over = r.over; if (r.parts) frame.parts = r.parts; if (frame.card) frame.card.cardText = null; }
  if (typeof r.fromName === 'string' && r.fromName !== frame.fromName) { if (frame.fromName && !frame.wasFrom) frame.wasFrom = digestOf(frame.fromName); frame.fromName = r.fromName; }
  return true;
}

function create({ rename = null, dataDir, noteSpend = null, releaseSpend = null, reservationState = null, waitingReservations = null, waitingOverCap = null, pull = null, stashHas = null, takeStash = null, takeWaitMs = TAKE_WAIT_MS, log = () => { }, now = () => Date.now(), writer = null, readFile = null, rand = () => crypto.randomBytes(4).toString('hex') } = {}) {
  const file = path.join(dataDir, FILE);
  const storeWriter = () => writer || require('../store-writer.js').storeWriter();
  const boot = rand();   // ids never repeat across processes: a reservation is idempotent by its id
  let seq = 0;
  let entries = [];
  let gone = [];   // B-0a33 (1): frames the hub gave up on, still watched in their process's queue (see PULL_WHY's head)
  // cid -> { ids: Set|null, starts, ends, fresh, seq, idsSeq, idsFresh, idsBy, startSeq } — this process only. `seq` orders the
  // conversation's events: a queue listing is EVIDENCE only if it is fresh (the wrapper read it now) and newer than every turn start
  const mirror = new Map();
  const mirrorOf = (cid) => { let m = mirror.get(cid); if (!m) { m = { ids: null, starts: 0, ends: 0, fresh: false, seq: 0, idsSeq: 0, idsFresh: false, idsBy: null, startSeq: 0 }; mirror.set(cid, m); } return m; };
  const listeners = { carried: new Set(), back: new Set(), dropped: new Set(), taken: new Set(), unsure: new Set() };
  const droppedAtLoad = [];   // round 4: what left at boot is said to the first listener (the row reads «not delivered»)
  // a handed-back entry whose words still WAIT in the stash is not old: its row («waiting for the next turn») is true — it
  // leaves when they drain (read) or are evicted (said); by age only once the words are gone (round 4)
  const wordsWait = (e) => { try { return !!stashHas && stashHas(e.cid, REF + e.id) === true; } catch { return false; } };
  const isOld = (e, t) => (e.state === 'restashed' ? t - Number(e.backAt || e.at || 0) > RESTASHED_MAX_AGE_MS && !wordsWait(e) : t - Number(e.at || 0) > LIVE_MAX_AGE_MS);
  const emit = (kind, e, extra) => { for (const fn of listeners[kind]) { try { fn(e.cid, publicOf(e), extra || {}); } catch (err) { log('[queued] listener failed:', err.message); } } };
  const publicOf = (e) => ({ id: e.id, cid: e.cid, at: e.at, kind: e.kind, state: e.state, since: e.since, mark: e.mark || null, ...(e.marks ? { marks: e.marks.map((m) => ({ ...m })) } : {}), peerName: e.peerName || null, reserved: !!e.reserved, ...(e.taken ? { taken: { ...e.taken } } : {}) });

  // ── boot: what the previous process held ────────────────────────────────
  let unread = false;   // B-0a33 follow-up: the file was there and could not be read — the reconcile holds off (and B-e3fe: it is not written)
  let recheckAt = 0;   // B-e3fe: when the unread file was last read
  let unreadWhy = null;   // B-e3fe follow-up: { error, since } while it cannot be read — what the person's For-you item says
  const fileListeners = new Set();   // B-e3fe follow-up: told when the file stops being unread (it reads, it is gone, it is set aside)
  // the ONE reading of the file (the boot, and B-e3fe's re-read while it is unread) — throws when it is not there or not a record.
  // B-e3fe: JSON that holds no `entries` list (another build's shape, a stray value) is unread too, never an empty record
  const parseHeld = (text) => {
    const j = JSON.parse(text);
    if (!j || !Array.isArray(j.entries)) throw new Error('not a queued-wakes record (no entries list)');
    return {
      entries: j.entries.filter((e) => e && typeof e.cid === 'string' && typeof e.id === 'string' && STATES.includes(e.state))
        .map((e) => ({ ...e, bind: Array.isArray(e.bind) ? e.bind.filter((x) => typeof x === 'string') : [], startsAt: 0, endsAt: 0, rebooted: true, ...(e.taken ? { taken: { ...e.taken, listed: false } } : {}) })),   // `listed` (B-0ec4) is this process's own sight of it
      gone: (Array.isArray(j.gone) ? j.gone : []).filter((g) => g && typeof g.cid === 'string' && typeof g.id === 'string' && Array.isArray(g.bind) && typeof g.bind[0] === 'string' && now() - Number(g.at || 0) <= LIVE_MAX_AGE_MS).map((g) => ({ ...g, seenSeq: 0, pulledAt: 0 })).slice(-MAX_ENTRIES),   // a sequence is this process's
    };
  };
  const readHeld = () => parseHeld(typeof readFile === 'function' ? readFile(file) : require('fs').readFileSync(file, 'utf8'));
  // B-e3fe follow-up cure (round wz96dfzt3, small 1): the PERSON'S press reads the file OFF the loop
  const readHeldAsync = async () => parseHeld(typeof readFile === 'function' ? readFile(file) : await require('fs').promises.readFile(file, 'utf8'));
  const ren = typeof rename === 'function' ? rename : (a, b) => require('fs').promises.rename(a, b);   // a seam: a refused rename in a suite
  try {
    const held = readHeld();
    entries = held.entries.filter((e) => { const old = isOld(e, now()); if (old) droppedAtLoad.push(e); return !old; });   // by age (rounds 3–4) — said
    gone = held.gone;
  } catch (err) {
    // none (ENOENT), or UNREADABLE: the guard's stamps stand (counted) — never free. B-0a33 follow-up: the two are told apart —
    // an unreadable or unparsable file holds frames this process cannot see, so the reconcile holds off until it reads again
    if (!(err && err.code === 'ENOENT')) { unread = true; recheckAt = now(); unreadWhy = { error: String((err && (err.code || err.message)) || 'read failed').slice(0, 120), since: now() }; log('[queued] msg-queued.json could not be read — its waiting reservations stand (counted, never given up by this process), and it is not written over: ' + (err && err.message)); }
  }
  /** B-e3fe: AN UNREAD FILE IS NEVER WRITTEN OVER (the spend ledger's rule, B-3b0f). It holds frames this process cannot see —
   *  their words, their reservations — and the first write of what this process holds would make one failed read permanent.
   *  At a write it is read again (at most once a UNREAD_RECHECK_MS): it reads ⇒ what it holds joins this process's entries (by
   *  id, this process's own kept) and the writes resume; it is gone (the owner removed it) ⇒ the writes resume with this
   *  process's entries. → true while it still cannot be read */
  function stillUnread() {
    if (!unread) return false;
    const t = now();
    if (t >= recheckAt && t - recheckAt < UNREAD_RECHECK_MS) return true;   // a clock that stepped back reads it now, never waits longer
    recheckAt = t;
    let held = null;
    try { held = readHeld(); } catch (err) { if (!(err && err.code === 'ENOENT')) return true; }
    joinHeld(held);
    return false;
  }
  /** the file reads again (`held`) or is gone (null): what it holds joins this process's entries (by id, this process's own kept)
   *  and the writes resume — the bounded re-read's and the press's ONE ending */
  function joinHeld(held) {
    if (held) {
      const ids = new Set(entries.map((e) => e.id)), gids = new Set(gone.map((g) => g.id));
      entries = [...entries, ...held.entries.filter((e) => !ids.has(e.id))];   // the old ones leave at the next sweep (ageOut: counted, said)
      gone = [...held.gone.filter((g) => !gids.has(g.id)), ...gone].slice(-MAX_ENTRIES);
    }
    unread = false; fileSettled(held ? 'reads' : 'gone');
    takenAtLoad();   // B-0ec4: what the file held about a frame taken back is settled now, not at the next start
    log(held ? '[queued] msg-queued.json reads again — what it holds joins this process\'s entries; it is written again' : '[queued] msg-queued.json was removed — it is written again with this process\'s entries');
  }
  let saidUnwritten = false;
  /** B-e3fe follow-up (主开发's verdict 04:02Z: THE HOLD IS NOT SILENT): the file stopped being unread — its For-you item resolves */
  function fileSettled(how) { unreadWhy = null; for (const fn of fileListeners) { try { fn({ unread: false, how }); } catch (e) { log('[queued] a file listener failed:', e.message); } } }
  /** B-e3fe follow-up: THE PERSON'S «SET IT ASIDE» — the unread file is RENAMED aside (nothing is deleted; off the loop), then the
   *  record is written again from what this process holds. → { ok, state: 'pass' (set aside) | 'none' (it reads again or is gone —
   *  nothing to set aside), dest } | { ok: false, error } */
  async function setAside() {
    // THE CURE (round wz96dfzt3's MUST): a press that finds NO hold closes the item it was pressed from (an earlier run's) — the
    // listeners hear «none», nothing is read or moved
    if (!unread) { fileSettled('none'); return { ok: true, state: 'none' }; }
    // the press reads the file once more first, whatever the bound, OFF the loop (small 1): a file repaired a moment ago joins, never moves
    let held = null, readsNow = false;
    try { held = await readHeldAsync(); readsNow = true; } catch (err) { if (err && err.code === 'ENOENT') readsNow = true; }
    if (!unread) return { ok: true, state: 'none' };   // settled meanwhile — its own event closed the item
    if (readsNow) { joinHeld(held); persist(); return { ok: true, state: 'none' }; }
    recheckAt = now();
    const stamp = new Date(now()).toISOString().replace(/[:.]/g, '-');
    const dest = file + '.unreadable-' + stamp;
    let moved = false;
    try { await ren(file, dest); moved = true; }
    catch (err) {
      // small 2: the CODE only — the press's toast says the row's declared sentence first, the code after it
      if (!(err && err.code === 'ENOENT')) { log('[queued] setting msg-queued.json aside failed:', err && err.message); return { ok: false, code: String((err && err.code) || 'rename-failed').slice(0, 40) }; }
    }
    // small 3: another press (or the person's hand) moved or removed it first — THIS press moved nothing and says «nothing to set aside»
    if (!moved) { if (unread) joinHeld(null); return { ok: true, state: 'none' }; }
    if (unread) { unread = false; fileSettled('aside'); }   // the press whose rename DID move the file says so, whatever settled first
    log(`[queued] msg-queued.json set aside by the person as ${dest} — written again from this process's entries`);
    persist();
    return { ok: true, state: 'pass', dest: path.basename(dest) };
  }

  function persist() {
    if (stillUnread()) {   // B-e3fe: never written over while it cannot be read
      if (!saidUnwritten) { saidUnwritten = true; log('[queued] msg-queued.json is not written while it cannot be read — this process\'s entries are kept in memory until it reads again or is removed'); }
      return;
    }
    try {
      storeWriter().dirty(file, { name: STORE_NAME, debounceMs: 200, allowEmpty: true, produce: () => JSON.stringify({ v: 2, entries, ...(gone.length ? { gone } : {}) }) });
    } catch (e) { log('[queued] persist failed:', e.message); }
  }
  const remove = (e) => { entries = entries.filter((x) => x !== e); };
  /** BY AGE, IN A RUNNING HUB TOO (round 4, small): a live entry whose wrapper never came back, or a handed-back one whose words
   *  are gone from the stash, leaves after 7 days — at load, at every send's bound check, every turn start, every read, and hourly
   *  (the ladder's timer). Its unit aged out of every window days ago; the row says «not delivered» (the 'dropped' event). */
  function ageOut() {
    const t = now();
    reconcile();   // B-0a33 round 1: every sweep, the guard's waiting reservations against the live entries
    rejudge();   // B-0a33 (2): every sweep, the waiting frames against the caps as they are now
    const old = entries.filter((e) => isOld(e, t));
    if (!old.length) return 0;
    for (const e of old) remove(e);
    // B-0a33 (1): its unit is COUNTED where the hub stopped waiting (it may still run) — a waiting stamp past 7 days counts in
    // no window, so one the ledger already let go is taken again now (under its id); then ENDED there, so a run the record
    // sees later moves it to that run
    for (const e of old) {
      if (!live(e) || !e.reserved || e.ended) continue;   // (`ended`: counted already, as its process ended)
      // idempotent by its id while the stamp stands; the note's own prune lets a 7-day stamp go first — then it is taken again now
      try { if (noteSpend) noteSpend({ reason: e.reason || 'peer-message', identity: e.identity || null, hold: null, reservation: e.id }); } catch (err) { log('[queued] counting an aged-out frame failed:', err.message); }
      endUnit(e);
    }
    for (const e of old) if (live(e)) giveUp(e, 'aged out (7 days)', { stashed: takeAsked(e) });   // B-0a33 (1): its process may still hold it (after the removal: a take-back answered at once finds the record, never the entry)
    log(`[queued] ${old.length} held entr${old.length === 1 ? 'y' : 'ies'} aged out (7 days) — not delivered`);
    persist();
    for (const e of old) emit('dropped', e, { why: 'aged out' });
    return old.length;
  }

  /** B-0a33: THE HUB STOPS WAITING for this frame (its process gone or replaced, its conversation archived, its entry aged out)
   *  and cannot tell whether it ran: the unit stays counted — never returned — in the hour the hub stopped waiting, and no
   *  longer holds the hour of every later authorize (a frame that can no longer run there is no turn that may run now). */
  function endUnit(e) {
    if (!e.reserved || !noteSpend) return;
    try { noteSpend({ reason: e.reason || 'peer-message', identity: e.identity || null, hold: null, reservation: e.id, ended: true }); } catch (err) { log('[queued] settling the reservation failed:', err.message); }
  }
  /** B-0a33 round 1: A WAITING STAMP NOBODY HOLDS IS LET GO, AND SAID TRULY. The guard's waiting reservations are this ladder's
   *  frames; one that no live entry holds (the release's unknown hand-backs read at the update, a crash between a carry and
   *  the guard's write, msg-queued.json lost) can no longer run through this hub's books: it ends as «given up» NOW, once —
   *  counted where the hub stopped waiting, never returned, and no longer said to wait. At load and at each sweep — never in a
   *  process whose msg-queued.json could not be READ (unread ≠ empty: it may hold the very frames those stamps pay for). */
  function reconcile() {
    if (unread || typeof waitingReservations !== 'function' || !noteSpend) return 0;   // a ledger this process could not read is no proof a frame is gone
    let rids = [];
    try { rids = waitingReservations() || []; } catch { return 0; }
    if (!rids.length) return 0;
    const held = new Set(entries.filter((e) => live(e) && e.reserved).map((e) => String(e.id)));
    let n = 0;
    for (const rid of rids) {
      if (held.has(String(rid))) continue;
      try { noteSpend({ reason: 'peer-message', identity: null, hold: null, reservation: String(rid), ended: true }); n++; } catch (err) { log('[queued] settling an unheld reservation failed:', err.message); }
    }
    if (n) log(`[queued] ${n} waiting reservation(s) held by no queued entry — given up now (counted here, never returned)`);
    return n;
  }
  /** B-0a33 (1): THE HUB GIVES UP ON A FRAME it cannot account for — it is remembered, bound to its queue item in the process
   *  that held it: seen there again ⇒ taken back out; seen leaving after a turn started there ⇒ counted where it ran.
   *  `stashed` = its words already ride the stash (a marked repeat): a take-back then delivers nothing twice. */
  function giveUp(e, why, { stashed = false } = {}) {
    if (!e || !Array.isArray(e.bind) || !e.bind.length) return;   // no queue item known: nothing to watch (said in its own log line)
    const m = mirrorOf(e.cid);
    const listed = !!m.ids && m.ids.has(e.bind[0]) && (!e.holder || !m.idsBy || m.idsBy === e.holder);
    const g = { id: e.id, cid: e.cid, bind: [e.bind[0]], holder: (!e.inThread && e.holder) || null, reason: e.reason || null, identity: e.identity || null, at: now(), why: String(why || '').slice(0, 120), digest: e.digest, text: stashed ? null : e.text, fromName: e.fromName || null, kind: e.kind, over: e.over, stashed: !!stashed, seenSeq: listed ? m.idsSeq : 0, seenIn: listed ? queueOf(m) : null, pulledAt: 0,
      stoodIn: (e.unlisted && !(e.taken && e.taken.cut) && !(e.pulled && e.pulled.asked) && e.home) || null };   // B-698b: the home whose queue had it as its process ended (null where our own ask may have taken it out of there): watchGone
    delete e.unlisted;
    gone = [...gone.filter((x) => x.id !== e.id), g].slice(-MAX_ENTRIES);
    // its process's queue lists it right now: it still waits there — taken back out at once (it does not run)
    if (listed) { g.pulledAt = now(); g.askedOf = m.idsBy; if (pullSafely(e.cid, g.bind[0], g.holder) === true) log(`[queued] ${e.cid}: ${e.id}, given up (${g.why}), still waits in its agent's queue — asked back out, it does not run`); }
  }
  // → true (asked) | 'no-remove' (its process is here and serves no «remove» — an older agent) | false (not asked now)
  const pullSafely = (cid, item, holder) => { if (typeof pull !== 'function' || !item) return false; try { const r = pull(cid, item, holder || null); return r === true ? true : r === 'no-remove' ? 'no-remove' : false; } catch (err) { log('[queued] taking a frame back out failed:', err.message); return false; } };
  /** B-0a33 (1): the given-up frames of `cid` against what its process says now (a queue listing, a turn start). */
  function watchGone(cid) {
    if (!gone.length) return;
    const m = mirrorOf(cid);
    const t = now();
    let changed = false;
    for (const g of gone.slice()) {
      if (g.cid !== cid) continue;
      if (t - Number(g.at || 0) > LIVE_MAX_AGE_MS) { gone = gone.filter((x) => x !== g); changed = true; continue; }
      if (!m.ids || (g.holder && m.idsBy && m.idsBy !== g.holder)) continue;   // another process's queue never had it
      if (m.ids.has(g.bind[0])) {
        // STILL WAITING where the hub gave up on it: it does not run — taken back out (its words come back: noteHandedBack)
        if (g.seenSeq !== m.idsSeq) { g.seenSeq = m.idsSeq; g.seenIn = queueOf(m); g.stoodIn = null; changed = true; }
        if (!g.pulledAt || t - g.pulledAt >= PULL_RETRY_MS || g.askedOf !== m.idsBy) { g.pulledAt = t; g.askedOf = m.idsBy; changed = true;   // B-698b: …at once, where another process lists it now: the ask went to the one that ended
          if (pullSafely(cid, g.bind[0], g.holder) === true) log(`[queued] ${cid}: ${g.id}, given up (${g.why}), still waits in its agent's queue — asked back out, it does not run`); }
      } else if (g.stoodIn ? g.stoodIn === m.home && m.wasRead : g.seenSeq && g.seenIn === queueOf(m) && m.startSeq > g.seenSeq && m.idsSeq > m.startSeq) {   // (another account's queue is without it, and says nothing about it)
        // it LEFT that queue after a turn started there, or (B-698b) the first list that a later process of that home has read is without it, for what stands first begins as the thread is opened: it ran — counted where it ran (its unit's instant moves to the run)
        gone = gone.filter((x) => x !== g); changed = true;
        if (noteSpend) { try { noteSpend({ reason: g.reason || 'peer-message', identity: g.identity || null, hold: null, reservation: g.id, carried: true }); } catch (err) { log('[queued] counting a given-up frame failed:', err.message); } }
        log(`[queued] ${cid}: ${g.id}, given up (${g.why}), ran in its agent after all — counted where it ran`);
      }
    }
    if (changed) persist();
  }
  /** B-0a33 (2): A CAP LOWERED BELOW WHAT ALREADY WAITS. The guard names the waiting reservations no cap holds now (the newest
   *  first); each one bound to its wrapper's queue item is TAKEN BACK OUT (see PULL_WHY's head). One that cannot be (no item
   *  known yet, no wrapper here that serves `remove`) is asked again at the next sweep, and said once. → how many were asked */
  function rejudge({ fresh = false } = {}) {   // fresh: a settings write — every waiting frame over a cap is asked again
    const verdict = typeof waitingOverCap === 'function' ? waitingOverCap : typeof waitingReservations === 'function' ? () => { const r = waitingReservations(); return r && Array.isArray(r.overCap) ? r.overCap : []; } : null;   // the guard's answer carries it
    if (!verdict) return 0;
    let rids = [];
    try { rids = verdict() || []; } catch { return 0; }
    if (!rids.length) return 0;
    const all = rids.includes('*');   // the ledger could not be read (B-3b0f): no wait can be judged — every waiting frame is held
    const over = new Set(rids.map(String));
    const t = now();
    let n = 0, changed = false;
    for (const e of entries) {
      if (!live(e) || !e.reserved || takeAsked(e) || !(all || over.has(String(e.id)))) continue;   // one its sender takes back is asked out already (B-0ec4)
      // PACED (the readers' round): a frame is asked back ONCE for what it is now — its item in its process; again only when
      // that changes (its item binds, its process changes), when its process speaks again after it could not be asked, or on
      // a settings write (`fresh`) — never at every sweep (each ask reads its wrapper's sidecar on the main thread)
      const m = mirrorOf(e.cid);
      const base = `${e.bind[0] || ''}|${e.holder || ''}`;
      const seen = `${base}|${m.idsSeq}`;
      // (r2, the follow-up's read S2) AN ASK THAT DID NOT LAND (the line lost to a re-attach, a restart before the wrapper read
      // it): a listing NEWER than the ask that still holds its item, a pause after it, asks ONCE more — never at every sweep
      const again = !!(e.pulled && e.pulled.asked && !e.pulled.again && t - (Number(e.pulled.at) || 0) >= PULL_RETRY_MS && m.ids && e.bind[0] && m.ids.has(e.bind[0])
        && (e.pulled.boot !== boot || m.idsSeq > (Number(e.pulled.seq) || 0)));
      if (!fresh && !again && e.pulled && (e.pulled.asked ? e.pulled.sig === base : e.pulled.sig === seen)) continue;
      e.pulled = { at: t, asked: true, sig: base, why: all ? 'ledger' : 'cap', seq: m.idsSeq, boot, ...(again ? { again: true } : {}) }; changed = true;   // marked BEFORE the ask: the wrapper's answer may arrive inside it
      const asked = pullSafely(e.cid, e.bind[0] || null, e.holder);
      if (asked === true) { n++; continue; }
      e.pulled.asked = false; e.pulled.sig = seen;   // not asked: tried again when its item binds or its process speaks
      // SAID TO THE PERSON (the readers' round): its process is here and is too old to give a queued message back — it may run
      // past the cap: ONE For-you line per frame (the guard files it under the conversation it waits behind)
      if (asked === 'no-remove' && !e.unheldSaid && noteSpend) { e.unheldSaid = true; try { noteSpend({ reason: e.reason || 'peer-message', identity: e.identity || null, hold: null, reservation: e.id, unheld: all ? 'ledger' : 'cap', behind: e.waitKey ? { key: e.waitKey, name: e.peerName || '' } : null }); } catch (err) { log('[queued] saying a frame that cannot be held failed:', err.message); } }
      if (!e.pullSaid) { e.pullSaid = true; log(`[queued] ${e.cid}: ${e.id} waits ${all ? 'while the record of turns nobody typed cannot be read' : 'past a spending cap lowered below it'} and could not be asked back out now (${e.bind.length ? 'no agent here serves «remove» for it' : 'its queue item is not known yet'}) — asked again at the next sweep`); }
    }
    if (n) log(`[queued] ${n} waiting frame(s) asked back out of their agent's queue — ${all ? 'the record of turns nobody typed cannot be read' : 'a spending cap is now lower than what waits'}; they ride their conversation's next turn`);
    if (changed) persist();
    return n;
  }
  function returnUnit(e) {
    if (!e.reserved) return;
    e.reserved = false;
    if (!releaseSpend) return;
    try { releaseSpend({ reservation: e.id }); } catch (err) { log('[queued] returning the reservation failed:', err.message); }
  }
  /** B-698b: a process lists it again, so it may run at any moment once more: its unit leaves the hour its last process ended in and waits with it. Every limit holds it again, and a lowered one asks it out */
  function waitsAgain(e) {
    if (!e.ended) return;
    delete e.ended;
    if (!e.reserved || !noteSpend || !releaseSpend) return;
    try { releaseSpend({ reservation: e.id }); noteSpend({ reason: e.reason || 'peer-message', identity: e.identity || null, hold: null, reservation: e.id, behind: e.waitKey ? { key: e.waitKey, name: e.peerName || '' } : null }); } catch (err) { log(`[queued] a unit that waits again was not recorded (${(err && err.code) || 'an error'}) — its turn is counted as it runs`); }
  }
  // ── B-0ec4: A FRAME ITS SENDER TAKES BACK ────────────────────────────────
  const takeWaiters = new Map();   // entry id → [resolve] — the senders' calls that wait for what becomes of it
  const tellTake = (e, r) => { const w = takeWaiters.get(e.id); if (!w) return; takeWaiters.delete(e.id); for (const fn of w) fn(r); };
  const takeAsked = (e) => !!(e.taken && !e.taken.done);
  const askedBefore = (e) => takeAsked(e) && e.taken.boot !== boot;   // asked by the process before this one: its answer may have come while nobody listened
  let unheard = [];   // [{cid, digest}] — settled (or handed out as a repeat) with no hand-back seen (this process only)
  /** the ask did not hold (its turn started first, no «remove» here, not on disk): the entry goes on as if nobody had asked */
  const untake = (e, no) => { if (!takeAsked(e)) return; delete e.taken; persist(); tellTake(e, { no }); };
  /** its item asked back out of its agent's queue, the ask's own facts kept with it → pullSafely's answer */
  const askBack = (e) => { const m = mirrorOf(e.cid); if (takeAsked(e)) { e.taken.askedAt = now(); e.taken.seq = m.idsSeq; } return pullSafely(e.cid, e.bind[0], e.holder); };
  /** AN ASK THAT DID NOT LAND (its line lost to a re-attach): a listing newer than it that still holds the item, a pause after it ⇒ asked
   *  once more, at every such pause — a sender told «no answer yet» is not left there while the frame waits to run */
  function askAgain(e, m) {
    if (!takeAsked(e) || !live(e) || !e.bind[0] || !m.ids || !m.ids.has(e.bind[0]) || !(m.idsSeq > (Number(e.taken.seq) || 0)) || now() - (Number(e.taken.askedAt) || 0) < PULL_RETRY_MS) return;
    if (askBack(e) === 'no-remove') untake(e, 'no-remove');
  }
  /** IT IS TAKEN BACK: its words are in no queue and never enter the stash. `maybe` = the process that held it ended without a word about it,
   *  or an answer that carried them was never confirmed, so whether it was read is not known. Its unit is counted here, never returned. The entry stays (no words, no unit) until the group's own
   *  mark is on disk (takenLanded) — a stop in between says it again at the next start. */
  function settleTaken(e, { maybe = false, words = false } = {}) {
    if (!words && live(e)) unheard = [...unheard, { cid: e.cid, digest: e.digest }].slice(-MAX_ENTRIES);   // its words were not handed back yet: should they come after all, they are ours (never the stash's)
    if (live(e)) endUnit(e);
    e.reserved = false;
    e.state = 'restashed'; e.text = ''; e.backAt = now(); delete e.repeat;
    e.taken = { ...e.taken, done: true, ...(maybe ? { maybe: true } : {}) };
    persist();
    log(`[queued] ${e.cid}: ${e.id} was taken back by its sender${maybe ? ' — whether it was read first is not known' : ''} (its unit stays counted)`);
    emit('taken', e);
    tellTake(e, { done: true, ...(maybe ? { maybe: true } : {}) });
  }
  /** the handed-back half: its words wait in the stash. → true when settled */
  function takeFromStash(e) {
    const r = typeof takeStash === 'function' ? takeStash(e.cid, REF + e.id) : 'held';
    if (r === 'claimed') { untake(e, 'on-its-way'); return false; }
    if (r === 'held') { untake(e, 'not-now'); return false; }
    settleTaken(e, { maybe: e.repeat === true || r === 'maybe' });   // 'none': out already (a stop between this step and its mark)
    return true;
  }
  /**
   * THE SENDER ASKS ITS FRAME BACK. `mark` = {gid, upTo} names the frame (a group wake's own mark); `recs` = the records it holds, which
   * the groups engine has judged to be the sender's, all of them. → {done, maybe?} | {unknown} (asked; its answer settles it later) |
   * {no}: 'on-its-way' (not queued yet, or a hand-over holds its words), 'jump' (it stops the running turn by its own road), 'started' (its
   * turn began first), 'no-remove' (the agent that holds it cannot give a queued message back), 'not-known', 'not-now'
   */
  async function takeBack(cid, { gid, upTo } = {}, { by = null, at = now(), recs = [] } = {}) {
    const e = entries.find((x) => x.cid === cid && x.mark && x.mark.gid === gid && Number(x.mark.upTo) === Number(upTo));
    if (!e) return { no: 'not-known' };
    if (e.taken && e.taken.done) return { done: true, ...(e.taken.maybe ? { maybe: true } : {}) };
    let answer = null;
    const answered = new Promise((resolve) => { takeWaiters.set(e.id, [...(takeWaiters.get(e.id) || []), (r) => { answer = r; resolve(r); }]); });
    const no = (why) => { untake(e, why); return answer || { no: why }; };
    if (!takeAsked(e)) {
      const why = e.state === 'pending' ? 'on-its-way' : live(e) && e.jump ? 'jump' : live(e) && !e.bind.length ? 'not-known' : stillUnread() ? 'not-now' : null;
      if (why) { tellTake(e, { no: why }); return { no: why }; }
      e.taken = { at, by, recs, asked: true, boot };   // BEFORE the ask, and on disk before it: a restart in between must not stash its words
      persist();
      let kept = false;
      try { kept = (await storeWriter().durable(file)) === true; } catch { kept = false; }
      if (answer) return answer;   // settled while it was written: its turn started, or its words came back
      if (!kept) return no('not-now');
      if (e.state === 'restashed') { takeFromStash(e); return answer || { no: 'not-now' }; }
      const asked = askBack(e);
      if (answer) return answer;   // answered inside the ask
      if (asked !== true && e.unlisted && !e.holder) { e.taken.askedAt = 0; return { unknown: true }; }   // B-698b: no process has it now; the next one is asked at its first list (askAgain)
      if (asked !== true) return no(asked === 'no-remove' ? 'no-remove' : 'not-now');
    } else askAgain(e, mirrorOf(cid));   // asked already: its sender asks again
    if (answer) return answer;
    let timer = null;
    const late = new Promise((resolve) => { timer = setTimeout(() => resolve({ unknown: true }), takeWaitMs); });
    try { return await Promise.race([answered, late]); } finally { clearTimeout(timer); }
  }
  /** THE WRAPPER'S OWN ANSWER to a queue edit (`queue_op_result`) — it follows the words it hands back, so a frame still held here and
   *  «removed» left unrun with nothing handed back (a wrapper that restarted no longer knows whose it was); «gone» = its turn started. */
  function noteQueueOp(cid, { op = null, id = null, ok = false, reason = null } = {}) {
    if (op !== 'remove' || !id) return;
    const e = entries.find((x) => x.cid === cid && live(x) && takeAsked(x) && x.bind[0] === String(id));
    if (!e) return;
    if (ok === true) settleTaken(e);
    else if (reason === 'gone' && askedBefore(e) && !e.taken.listed) settleTaken(e, { maybe: true });   // gone, but nobody heard why
    else untake(e, reason === 'gone' ? 'started' : 'not-now');
  }
  /** the words of one settled, once more out of the stash: that list is a file of its own, and a kill may have kept its older copy.
   *  → false = not known now (the list cannot be read, or an answer holds them): the entry stays and says it again at the next start */
  const leftStash = (e) => { try { return typeof takeStash !== 'function' || !['held', 'claimed'].includes(takeStash(e.cid, REF + e.id)); } catch { return false; } };
  /** the group's own mark is on disk: nothing is owed about it any more */
  function takenLanded(id) { const e = entries.find((x) => x.id === id); if (e && e.taken && e.taken.done && leftStash(e)) { remove(e); persist(); } }
  /** AT THE START, once somebody hears it: one settled whose group mark had not landed is said again; one whose words were being taken out of
   *  the stash is taken out now */
  function takenAtLoad() {
    if (!listeners.taken.size) return;
    for (const e of entries.filter((x) => x.rebooted && x.taken)) {
      if (e.taken.done) { leftStash(e); emit('taken', e); }
      else if (e.state === 'restashed') takeFromStash(e);
    }
  }
  function carry(e, how) {
    if (takeAsked(e)) tellTake(e, { no: 'started' });   // B-0ec4: its turn won — it is read
    // the reservation is CONVERTED in the guard (round 3: marked, on disk at once — a later return of this id returns nothing)
    // hold: none — a carry converts the RESERVATION (its hold became the stamp at the write)
    // a STASH DRAIN rides somebody else's turn: it converts a stamp still there and never adds one; a LIVE carry (an unattended
    // turn ran it) whose stamp is gone (aged out, the file lost) is stamped now — counted in the window it runs in (round 4)
    if (noteSpend && (e.reserved || how !== 'stash')) { try { noteSpend({ reason: e.reason || 'peer-message', identity: e.identity || null, hold: null, reservation: e.id, carried: true, drain: how === 'stash' }); } catch (err) { log('[queued] the conversion mark failed (the unit stays counted):', err.message); } }
    e.reserved = false;
    remove(e); persist();   // the unit was taken at the write (the reservation) — a carry charges nothing more
    // r13973 J6 / r13983 N1 / r14000 P1: the card rides EVERY carry but the two roads that must not draw it — a stash drain (its road draws
    // the words' card itself: src/agent-routes.js drainStashUnderCap) and a carry the guard knew of after a hub restart (the sent record
    // draws it on a rebuild); a frame the wrapper ran at once («turn»), its own turn, or a mode this module does not know draws it here
    const draws = how !== 'stash' && how !== 'converted';
    emit('carried', e, { how, ...(e.card && draws ? { card: { fromName: e.fromName || null, text: e.card.cardText || e.text, recorded: e.text, kind: e.kind, ...(e.card.channel ? { channel: e.card.channel } : {}), ...(e.card.group ? { group: e.card.group } : {}) } } : {}) });
  }
  function handBack(e, reason) {
    returnUnit(e);
    if (e.mark || e.marks) { e.state = 'restashed'; e.startsAt = mirrorOf(e.cid).starts; e.backAt = now(); e.backWhy = String(reason || '').slice(0, 200); }
    else remove(e);
    persist();
    emit('back', e, { reason: reason || null, ...lostOf(e) });
  }
  /** r13989 road (ii): A TOLD JUMP THE HUB HANDS BACK SAYS ITS «DID NOT RUN» LINE — the receiver was told it runs now (the wrapper's answer:
   *  it stopped or ended the turn for it), and the wrapper ended with no word of its own (its own hand-back came through noteHandedBack:
   *  it said the line itself). ONE line a jump: the entry knows whose hand-back it is. r14000 P2: said on the KNOWN road alone (handBack:
   *  a fresh listing of its process said the frame still waited) — never on the unknown one (unknownBack: it may have run; its words
   *  ride again under the repeat head) */
  function lostOf(e) { return e.jump && e.jump.told && e.backBy !== 'wrapper' ? { lost: { level: e.jump.level, sender: e.jump.sender } } : {}; }

  /** KNOWN NOT RUN — THE ONE PREDICATE every exit that returns a unit reads (round 4, MUST 1): the frame's item is in a queue
   *  listing that is FRESH (the wrapper read it now — never a cached re-statement, never an old wrapper's unmarked list), stated
   *  by the process that holds the frame, and NEWER than every turn start the hub has seen for that conversation. Anything else
   *  is unknown: the unit stays, the words are marked. AN ITEM THAT WAITS WITH ITS WRAPPER (row B-b79a, `waits`) is in no queue but
   *  the wrapper's own, which says so in every list and takes the word back before that item's start goes out: any list of it is
   *  certain, whatever turn began behind it. */
  function knownNotRun(e) {
    const m = mirrorOf(e.cid), said = (id) => (m.meta && m.meta.get(id) || {}).waits, waits = (id) => said(id) === true;
    return e.bind.length > 0 && !!m.ids && ((m.idsFresh === true && m.idsSeq > m.startSeq) || e.bind.every(waits)) && (!e.holder || !m.idsBy || m.idsBy === e.holder) && e.bind.every((id) => m.ids.has(id) && said(id) !== false);   // `false`: listed, and its start (or its way into the turn) is out
  }
  /** before a marked copy: the guard may KNOW it ran (converted) — then it is simply carried, no second copy (round 4, small) */
  const ranPerGuard = (e) => { try { return !!reservationState && reservationState(e.id) === 'converted'; } catch { return false; } };
  /** THE HUB CANNOT TELL whether the frame ran (a restart with no queue seen and no process to ask): unknown counts as
   *  OWED — the reservation stays (it ages out of the windows), and the words ride the next turn ONCE, marked as a
   *  possible repeat. Carried (read) when that stash entry drains. */
  function unknownBack(e, reason, stash, { came = false } = {}) {   // `came`: its words are back from its wrapper, and stand in no queue
    if (ranPerGuard(e)) { carry(e, 'converted'); return; }
    // r18712 (a), as r18408 has it for a person's message: A JUMP OF WHICH NOBODY CAN SAY WHETHER IT RAN IS NEVER GIVEN AGAIN. Its unit stays counted, its words go nowhere, and its sender (`from`) is told by the ladder (onUnsure). An entry that names none (an older hub's) has nobody to tell: it rides again under the repeat head, as before (r18753)
    if (e.jump && e.jump.from) { if (takeAsked(e)) tellTake(e, { no: 'not-known' }); endUnit(e); e.reserved = false; remove(e); giveUp(e, reason, { stashed: true }); persist(); emit('dropped', e, { why: 'unsure', maybe: true }); emit('unsure', e, { from: e.jump.from }); return; }
    if (takeAsked(e)) { settleTaken(e, { maybe: true }); giveUp(e, reason, { stashed: true }); persist(); return; }   // B-0ec4: no repeat of words its sender took back; seen in that queue again ⇒ asked back out, nothing stashed
    endUnit(e);   // B-0a33: it may have run, it will not run there now — counted in this hour, no longer in every later one
    let stashed = false;
    try { if (typeof stash === 'function' && e.text) { stash(publicOf(e), { text: REPEAT_HEAD + e.text, frame: e.text, maybe: true, fromName: e.fromName, kind: e.kind, over: e.over, ref: REF + e.id }); stashed = true; } } catch (err) { log('[queued] the hand-back stash failed:', err.message); }
    if (stashed && !came && !e.bind.length && (e.keeps || mirrorOf(e.cid).keeps)) unheard = [...unheard, { cid: e.cid, digest: e.digest }].slice(-MAX_ENTRIES);   // B-698b: it may stand in its thread's queue all the same, unknown to us: its words, should they come out of there, wait already
    if (e.mark || e.marks) { e.state = 'restashed'; e.repeat = true; e.backAt = now(); e.backWhy = String(reason || '').slice(0, 200); }
    else { e.reserved = false; remove(e); }   // nothing to mark: the unit stays in the guard (counted), the words ride the stash
    giveUp(e, reason, { stashed });   // B-0a33 (1): «gone» may be wrong — watched in its process's queue (after the entry left the live set)
    persist();
    emit('back', e, { reason: reason || null, unknown: true });   // r14000 P2: no «did not run» line where the hub cannot tell
  }
  // ── the ladder's side ───────────────────────────────────────────────────
  /** Refused at the send, by name, before any frame is written: a money record is bounded, never forgotten. */
  function full(cid) {
    ageOut();
    const n = entries.filter((e) => e.cid === cid && live(e)).length;
    if (n >= PER_CONVERSATION_MAX) return `${n} messages already wait behind this conversation's running turn (the bound is ${PER_CONVERSATION_MAX}) — this one is not sent now`;
    if (entries.filter(live).length >= MAX_ENTRIES) return `${entries.length} messages already wait behind running turns on this hub (the bound is ${MAX_ENTRIES}) — this one is not sent now`;
    return null;
  }
  /** the queue of that wrapper as it was last heard: its ids; null: never heard */
  const idsNow = (cid) => { const m = mirrorOf(cid); return m.ids ? [...m.ids] : null; };
  /** A peer frame was just written to a wrapper whose conversation is in a turn. `charged` = the ladder's authorization
   *  ({reason, identity, hold, session}) — it becomes the RESERVATION here (its hold converted into a stamp named by this
   *  entry's id). `mark` = what a group wake must move when it is carried ({gid, upTo}) or null. */
  function noteWritten(cid, { charged = null, text = '', kind = 'peer', fromName = null, mark = null, marks = null, since = null, peerName = null, holder = null, waitKey = null, card = null, jump = null, into = false, idsAtWrite = undefined, digest = null, wasFrom = null, over = null, parts = null, home = null } = {}) {   // `home` (B-698b): the machine and the account its process really holds; null: not known. `into` and what follows it: a notice's (above): the queue as it stood when it was written, and the sentence of a clear since then
    const m = mirrorOf(cid);
    const e = {
      id: `qw-${boot}-${++seq}`, cid, at: now(), kind, text: String(text || ''), fromName: fromName || null, digest: digest || digestOf(text), state: 'pending', reserved: false,
      reason: charged && charged.reason ? charged.reason : null, identity: charged && charged.identity ? { key: charged.identity.key, name: charged.identity.name || charged.identity.key } : null,
      mark: mark && mark.gid ? { gid: mark.gid, upTo: Number(mark.upTo) } : null, ...(Array.isArray(marks) && marks.length ? { marks: marks.map((m) => ({ gid: String(m.gid), upTo: Number(m.upTo) })) } : {}) /* row B-8c64: of a frame of several, one for each group in it. Nobody takes such a frame back: it holds other words too */, since: Number.isFinite(since) ? since : null, peerName, holder: holder || null, ...(home ? { home } : {}), ...(m.keeps ? { keeps: true } : {}),   // `keeps` (B-698b): its program's queue outlives its process
      idsAtWrite: idsAtWrite !== undefined ? idsAtWrite : idsNow(cid), bind: [], startsAt: m.starts, endsAt: m.ends, ...(into ? { into: true } : {}), ...(wasFrom ? { wasFrom } : {}), ...(over ? { over } : {}), ...(parts ? { parts } : {}),
      waitKey: waitKey || null,   // (r2, S3) the conversation it waits behind — the old-agent line names it even while the ledger cannot be read
      // B-60a0 U3 follow (主开发 r13973 J6): a frame whose live card is drawn when a turn CARRIES it (Claude's chat-jump rung: its CLI echoes
      // nothing) — the card's own fields beside the words the entry already keeps; a frame handed back draws none here (its drain does)
      ...(card && typeof card === 'object' ? { card: { cardText: typeof card.cardText === 'string' && card.cardText ? card.cardText : null, channel: card.channel || null, group: card.group || null } } : {}),
      // r13989: a jump's level and sender (r18712: `from`: that conversation, told where nobody can say whether it ran) — the hub's own hand-back of a TOLD one says its line (lostOf)
      ...(jump && typeof jump === 'object' && typeof jump.level === 'string' ? { jump: { level: jump.level.slice(0, 12), sender: String(jump.sender || 'another session').slice(0, 200), told: false, ...(typeof jump.from === 'string' && jump.from ? { from: jump.from.slice(0, 80) } : {}) } } : {}),
    };
    if (charged && noteSpend) {
      try { noteSpend({ reason: charged.reason || 'peer-message', identity: charged.identity || null, hold: charged.hold || null, session: charged.session || null, reservation: e.id, behind: waitKey ? { key: waitKey, name: peerName || '' } : null }); e.reserved = true; }
      catch (err) { log('[queued] the reservation was not recorded (its authorization hold stands until it expires):', err.message); }
    }
    entries.push(e);
    persist();
    return publicOf(e);
  }
  /** The wrapper's verdict about the frame `id` (the ladder's FIFO settle found it). → 'carried' | 'queued' | 'back' | null */
  function answer(id, { ok = true, mode = null, did = null } = {}) {
    const e = entries.find((x) => x.id === id);
    if (!e || e.state !== 'pending') return null;
    if (e.jump && (did === 'stopped' || did === 'killed' || did === 'asked')) e.jump.told = true;   // r13989: the wrapper told the receiver it runs now («asked», r18712: over a link it tells so once that program has answered)
    if (ok === false) { e.backBy = 'wrapper'; handBack(e, 'the wrapper did not take it'); return 'back'; }
    if (mode === 'queued') {
      const m = mirrorOf(e.cid);
      e.state = 'queued'; e.startsAt = m.starts; e.endsAt = m.ends;
      bindNew(e.cid);
      persist();
      marksThread(e);
      return 'queued';
    }
    carry(e, mode || 'turn');   // 'turn' (or a mode this module does not know): a turn took it now — the reservation is its unit
    return 'carried';
  }
  /** The frames that the hub before this one wrote and that it heard no answer to, the oldest first (row B-5418): a wrapper answers in the order they were written */
  const unansweredBefore = (cid) => entries.filter((x) => x.rebooted && x.cid === cid && x.state === 'pending').map((x) => x.id);
  /** No answer within the settle window: the entry stays (reserved, waiting — law 2's bound speaks for it), unbound. */
  function unanswered(id) {
    const e = entries.find((x) => x.id === id);
    if (!e) return;
    if (e.state === 'pending') { e.state = 'queued'; e.unsaid = true; }
    persist();
  }

  // ── the wrapper's records (src/server/stdout/acp-events.js, codex-events.js) ──
  /** A RECORD'S STATE IS WHAT ITS ADDRESSEE DID WITH THAT FRAME (law 1; follow-up 2026-11-13): an entry binds only an item
   *  that CAN be its frame — the listing says a peer frame (its kind), from its sender (its `from`), where the listing states
   *  them — and the EARLIEST such in queue order (the wrapper queues in write order). Never «the newest unseen id»: a person's
   *  line or another peer's frame listed first is not this frame. Nothing that can be it ⇒ unbound (the turn-order fallback). */
  function bindNew(cid) {
    const m = mirrorOf(cid);
    if (!m.ids) return;
    const meta = m.meta || new Map();
    const canBe = (id, e) => { const it = meta.get(id); if (!it) return true; if (it.kind && it.kind !== 'peer') return false; return !(it.from && e.fromName && (e.wasFrom ? digestOf(it.from) !== e.wasFrom : it.from !== e.fromName)); };
    const taken = new Set(entries.filter((x) => x.cid === cid).flatMap((x) => x.bind));
    for (const e of entries) {
      if (e.cid !== cid || e.state !== 'queued' || e.bind.length) continue;
      const before = new Set(e.idsAtWrite || []);
      const fresh = [...m.ids].filter((id) => !before.has(id) && !taken.has(id) && canBe(id, e));
      if (!fresh.length) break;   // oldest first: a later entry never takes an earlier one's item
      e.bind = [fresh[0]];
      taken.add(e.bind[0]);
    }
  }
  /** B-698b: its item stands in its PROGRAM's own queue (`keeps`: codex; a row that states no `waits`): that queue is the thread's and goes on with it, in this process or the next one of the same home */
  const marksThread = (e) => { const m = mirrorOf(e.cid); if (!e.inThread && m.keeps && m.ids && e.bind.length && e.bind.every((id) => m.ids.has(id) && (m.meta.get(id) || {}).waits === undefined)) { e.inThread = true; persist(); } };
  /** …and as its process ends, or another one has it: nothing is handed back, or it would come twice, the second time uncounted. `next`: the process that has it now (none: null) */
  function goesOn(e, next = null) {
    if (!e.inThread) return false;
    e.holder = next; e.unlisted = true;   // `unlisted`: no list of that process has been read yet
    if (!next) { endUnit(e); e.ended = true; }   // nobody runs it now: it waits behind no turn, so it is counted in this hour and in no later one (waitsAgain)
    if (takeAsked(e)) { e.taken.askedAt = 0; e.taken.cut = true; }   // (its sender wants it back: that process is asked at its first list; `cut`: the one before was asked, and ended)
    persist();
    return true;
  }
  /** which queue a list is of: the home its process runs under, else that process */
  const queueOf = (m) => m.home || m.idsBy || null;
  /** …and is it the one this frame stands in? The same home's; where one of the two is not known, its own process's alone. A thread has a queue of its own in every home: that another account's is without it says nothing */
  const sameQueue = (e, m) => !e.inThread || (e.home && m.home ? e.home === m.home : !e.unlisted && (!e.rebooted || (!!e.holder && e.holder === m.idsBy)));
  /** THE CONVERSATION IS OPEN WHERE NOBODY LISTS THAT QUEUE (a terminal window): what its last process left there comes back as what may be a repeat → how many */
  function handOut(cid, stash, reason) {
    const mine = entries.filter((e) => e.cid === cid && live(e) && e.unlisted);   // (also where a take-back noted that window's own process as the one that has it)
    for (const e of mine) unknownBack(e, reason, stash);
    return mine.length;
  }
  function sweep(cid, stash = null) {
    const m = mirrorOf(cid);
    let carriedFallback = false;
    for (const e of entries.slice()) {
      if (e.cid !== cid) continue;
      if (e.state === 'restashed') continue;   // carried when the stash entry holding its words is drained (noteStashDrained)
      if (e.state !== 'queued') continue;
      marksThread(e);
      if (e.unlisted && !(m.fresh && m.wasRead)) continue;   // what its new process says before it has read that queue is no word about it
      if (e.bind.length) {
        const gone = !!m.ids && e.bind.every((id) => !m.ids.has(id)), ran = gone && !!e.unlisted, elsewhere = gone && !sameQueue(e, m);   // (`ran`: out of there while nobody of ours looked on: it began)
        if (elsewhere) { unknownBack(e, 'the conversation went on under another account — whether it ran is not known', stash); continue; }
        if (e.unlisted) { delete e.unlisted; if (!gone) { delete e.pulled; waitsAgain(e); } persist(); }   // (an ask to take it out went to the process that ended: a limit that is still under it asks this one, at once)
        // …unless its end cut off our own ask to take it out of there: then nobody knows which it was
        if (ran && takeAsked(e) && e.taken.cut) { settleTaken(e, { maybe: true }); continue; }
        if (ran && e.pulled && e.pulled.asked) { unknownBack(e, 'its process ended as it was asked back', stash); continue; }
        // B-0ec4: asked back before this process started. Still listed ⇒ asked once more (the ask may be lost). Gone, with neither its words
        // nor its turn seen here ⇒ which of the two came first is not known: its sender's take-back stands, marked so
        if (askedBefore(e) && !e.taken.listed) {
          if (!gone && m.ids && m.idsFresh) { const r = askBack(e); if (r === true && takeAsked(e)) e.taken.listed = true; else if (r === 'no-remove') untake(e, 'no-remove'); continue; }
          if (gone && m.fresh && !ranPerGuard(e)) { settleTaken(e, { maybe: true }); continue; }
        } else if (!gone) askAgain(e, m);
        if (gone && (m.starts > e.startsAt || e.into || ran || (e.rebooted && m.fresh))) carry(e, 'its-turn');   // (`into`: into the turn that runs; what does not run comes back by its words first)
      } else if (!carriedFallback && m.starts > e.startsAt && m.ends > e.endsAt) {
        carriedFallback = true;   // nothing bound: one queued frame per turn start after the running turn ended, oldest first
        carry(e, 'fifo');
      }
    }
  }
  function noteQueue(cid, items, holder = undefined, { fresh = false, read = false, keeps = false, home = null, stash = null } = {}) {
    const m = mirrorOf(cid);
    m.ids = new Set(idsOf(items)); m.fresh = true; m.idsSeq = ++m.seq; m.idsFresh = fresh === true; m.wasRead = fresh === true || read === true; m.keeps = keeps === true; m.home = home || null; m.idsBy = holder || null;
    // what each listed item IS, as the wrapper states it (agy / codex: kind 'peer' | 'user' | 'system', `from` = a peer's name) —
    // what bindNew matches a frame by (follow-up 2026-11-13: never «the newest», whatever it is)
    m.meta = new Map((Array.isArray(items) ? items : []).filter((it) => it && typeof it === 'object' && typeof it.id === 'string' && it.id).map((it) => [it.id, { kind: typeof it.kind === 'string' ? it.kind : null, from: typeof it.from === 'string' && it.from ? it.from : null, waits: it.waits }]));
    bindNew(cid); sweep(cid, stash); watchGone(cid);
    m.fresh = false;
    rejudge();   // B-0a33 (2): a frame bound just now may be one a lowered cap no longer holds
  }
  function noteTurnStarted(cid) { ageOut(); const m = mirrorOf(cid); m.starts++; m.startSeq = ++m.seq; sweep(cid); }
  function noteTurnEnded(cid) { mirrorOf(cid).ends++; }
  /** A mode-less `ok:false` answer with the words (Stop / remove / the wrapper's exit handed an EARLIER queued item
   *  back): matched by its text to the oldest entry still held for it. `first` (B-6b6b): this IS the frame's own answer (its
   *  mode «undelivered»), so it is one nobody has answered yet. → true when one was ours */
  function noteHandedBack(cid, text, reason = null, stash = null, maybe = false, first = false) {   // `maybe`: its wrapper cannot tell whether it ran (B-b79a: its program ended before it answered)
    const d = digestOf(text);
    const same = entries.filter((x) => x.cid === cid && x.digest === d && (first ? x.state === 'pending' || (x.unsaid && x.state === 'queued' && !x.bind.length) : live(x)));
    const e = same.find(takeAsked) || same[0];   // B-0ec4: two frames of the same words, one asked back — that one ends, the other still waits
    if (!e && first) return false;
    if (!e) {
      // B-0ec4: the words of a frame settled as taken back before they came — swallowed here, once
      const u = unheard.find((x) => x.cid === cid && x.digest === d);
      if (u) { unheard = unheard.filter((x) => x !== u); gone = gone.filter((x) => !(x.cid === cid && x.digest === d && x.stashed)); persist(); return true; }
      // B-0a33 (1): a frame the hub had given up on, taken back out of its process's queue — it did not run; its words ride the
      // stash now, unless a marked repeat of them already does (never twice, never dropped)
      const g = gone.find((x) => x.cid === cid && x.digest === d);
      if (!g) return false;
      gone = gone.filter((x) => x !== g);
      try { if (!g.stashed && typeof stash === 'function' && g.text) stash({ id: g.id, cid: g.cid, kind: g.kind }, { text: g.text, fromName: g.fromName, kind: g.kind, over: g.over, ref: REF + g.id }); } catch (err) { log('[queued] the hand-back stash failed:', err.message); }
      log(`[queued] ${cid}: ${g.id}, given up (${g.why}), came back out of its agent's queue unrun — ${g.stashed ? 'its marked copy already waits for the next turn' : 'its words wait for the next turn'}`);
      persist();
      return true;
    }
    if (maybe) delete e.unlisted;   // B-698b: a process that was taking it out of there had it, though it had not said its list yet: a next list without it is no word that it ran (giveUp)
    if (takeAsked(e)) { settleTaken(e, { words: true, maybe }); if (maybe && e.inThread) { giveUp(e, reason, { stashed: true }); persist(); } return true; }   // B-0ec4: ours, and no road stashes it; B-698b: it may stand in its thread's queue still, and is taken out of there
    if (maybe) { unknownBack(e, reason, stash, { came: !first }); return true; }
    // B-0a33 (2): a frame taken back for a lowered cap is HELD — said as the spending ceiling's in the stash, and kept there
    // past the stash's cap (bounded by PER_CONVERSATION_MAX): never dropped
    const capHeld = !!(e.pulled && e.pulled.asked);
    const ledgerHeld = capHeld && e.pulled.why === 'ledger';   // the readers' round: the RIGHT reason is said
    try { if (typeof stash === 'function' && e.text) stash(publicOf(e), { text: e.text, fromName: e.fromName, kind: e.kind, over: e.over, ref: REF + e.id, ...(capHeld ? { held: { kind: 'spend-cap', why: ledgerHeld ? 'ledger-unreadable' : 'cap-lowered', capHeld: true } } : {}) }); } catch (err) { log('[queued] the hand-back stash failed:', err.message); }
    e.backBy = 'wrapper';   // r13989: the wrapper's own hand-back — it said its line itself (its lost record follows its answer)
    handBack(e, capHeld ? (ledgerHeld ? PULL_WHY_LEDGER : PULL_WHY) : (reason || 'handed back'));   // B-0a33 (2): a take-back says why it was held (asked = marked before the ask)
    return true;
  }
  /** The stash HANDED a held-back frame's words to a turn (its `drained` event names the ref): that record is read now. */
  function noteStashDrained(cid, refs) {
    for (const r of refs || []) {
      if (typeof r !== 'string' || !r.startsWith(REF)) continue;
      const e = entries.find((x) => x.cid === cid && x.state === 'restashed' && x.id === r.slice(REF.length));
      if (e) carry(e, 'stash');
    }
  }
  /** THE PROCESS THAT HOLDS THE FRAME (round 2): a turn start or a queue from ANOTHER wrapper process (a resume, a new pid)
   *  — or from none — never carries a frame the old one held: the hub hands it back instead. `holder` null = no process;
   *  undefined = unknown (nothing is judged). → the entries handed back */
  function noteHolder(cid, holder, stash) {
    if (holder === undefined || holder === null) return [];   // round 3: «not attached yet» / a re-attach's null pty is not a fact about the process
    for (const e of entries) if (e.cid === cid && live(e) && e.unlisted && !e.holder) { e.holder = holder; persist(); }   // B-698b: the process that has it now
    const gone = entries.filter((e) => e.cid === cid && live(e) && e.holder && e.holder !== holder && !goesOn(e, holder));
    for (const e of gone) {
      if (knownNotRun(e) && takeAsked(e)) { settleTaken(e); continue; }   // B-0ec4: it never ran, and its words go nowhere
      if (knownNotRun(e)) {   // the OLD process's last fresh queue, newer than every turn start, held it
        try { if (typeof stash === 'function' && e.text) stash(publicOf(e), { text: e.text, fromName: e.fromName, kind: e.kind, over: e.over, ref: REF + e.id }); } catch (err) { log('[queued] the hand-back stash failed:', err.message); }
        handBack(e, 'its process was replaced (the new one never got it)');
      } else unknownBack(e, 'its process was replaced — whether it ran is not known', stash);
    }
    return gone.map(publicOf);
  }
  /** The stash EVICTED a held-back frame's words (its cap) — or the conversation was archived / deleted: the entry leaves
   *  (said), so it never fills the hub's bound or reloads at every boot. The unit: returned only if KNOWN not run. */
  function noteStashEvicted(cid, refs, why = 'its cap') {
    for (const r of refs || []) {
      if (typeof r !== 'string' || !r.startsWith(REF)) continue;
      const e = entries.find((x) => x.cid === cid && x.state === 'restashed' && x.id === r.slice(REF.length));
      if (e) { log(`[queued] ${cid}: the stash dropped the words of ${e.id} (${why}) — the entry leaves`); if (takeAsked(e)) tellTake(e, { no: 'not-known' }); remove(e); persist(); emit('dropped', e, { why: 'evicted' }); }
    }
  }
  /** "CLEAR CONTENT…" (B-6b6b): the words of a frame that waits, or that was given up on, stand in this file as well (clearFrame, above) → how many */
  function redact(cleared) {
    const n = [...entries, ...gone].filter((e) => clearFrame(e, cleared)).length;
    if (n) persist();
    return n;
  }
  function dropConversation(cid, why = 'archived') {
    const m = mirrorOf(cid);
    const mine = entries.filter((e) => e.cid === cid);
    for (const e of mine) {
      // its unit is returned only when KNOWN not run (the last queue its process published held it); else it stays counted
      const unrun = knownNotRun(e) && !e.inThread, watch = live(e) && !unrun;   // (B-698b: one in its thread's queue would run there, should that conversation go on after all: watched)
      if (live(e) && unrun) returnUnit(e);
      else if (live(e)) endUnit(e);   // B-0a33: unknown — counted, placed in this hour
      if (takeAsked(e)) tellTake(e, { no: 'not-known' });   // B-0ec4
      remove(e); emit('dropped', e, { why });
      if (watch) giveUp(e, `its conversation was ${why}`, { stashed: takeAsked(e) });   // B-0a33 (1): watched in its process's queue
    }
    if (mine.length) { log(`[queued] ${cid}: ${mine.length} held entr${mine.length === 1 ? 'y' : 'ies'} dropped — the conversation was ${why} (its units stay counted; they age out)`); persist(); }
    return mine.length;
  }
  /** THE WRAPPER IS GONE (its process ended — a crash, a kill, an exit while the hub was down): the hub holds the words,
   *  so the HUB hands each held frame back to the next-turn road (`stash(entry)` — delivered once, at the conversation's
   *  next turn) and returns its reservation. → the entries handed back */
  function handBackGone(cid, stash, reason = 'its process is gone') {
    const mine = entries.filter((e) => e.cid === cid && live(e) && !goesOn(e));
    for (const e of mine) {
      if (knownNotRun(e) && takeAsked(e)) { settleTaken(e); continue; }   // B-0ec4
      if (knownNotRun(e)) {
        try { if (typeof stash === 'function' && e.text) stash(publicOf(e), { text: e.text, fromName: e.fromName, kind: e.kind, over: e.over, ref: REF + e.id }); } catch (err) { log('[queued] the hand-back stash failed:', err.message); }
        handBack(e, reason);
      } else unknownBack(e, reason + ' — whether it ran is not known', stash);
    }
    for (const g of gone) if (g.cid === cid) g.pulledAt = 0;   // B-698b: what was asked of it is asked of the next one at once, also where nobody can tell the two apart by their process
    return mine.map(publicOf);
  }
  /** AT BOOT, for a held entry whose conversation has no attached process: `alive(pid)` true ⇒ kept (asked at its attach —
   *  absence is not a fact); dead ⇒ the guard's word decides (converted = it ran: carried, no second copy), else unknown. */
  function bootSettle(cid, { alive = () => undefined, converted = () => null, stash } = {}) {
    const out = [];
    for (const e of entries.filter((x) => x.cid === cid && live(x) && x.rebooted)) {
      const a = e.holder ? alive(e.holder) : undefined;
      if (a !== false) continue;   // alive, or cannot be told: kept, the unit counted
      if (converted(e.id) === 'converted') { carry(e, 'converted'); out.push('carried'); continue; }
      if (goesOn(e)) { out.push('waits on in its thread'); continue; }   // B-698b
      unknownBack(e, 'its process ended while VibeSpace was restarting', stash); out.push('unknown');
    }
    return out;
  }

  reconcile();   // B-0a33 round 1: at load — a ledger's waiting stamps no entry on disk holds end now
  return {
    noteWritten, idsNow, digestOf, clearFrame, redact, answer, unanswered, unansweredBefore, noteQueue, noteTurnStarted, noteTurnEnded, noteHandedBack, handBackGone, handOut, noteStashDrained, noteHolder, bootSettle, noteStashEvicted, dropConversation, full,
    onDropped: (fn) => { listeners.dropped.add(fn); for (const e of droppedAtLoad.splice(0)) { try { fn(e.cid, publicOf(e), { why: 'aged out' }); } catch (err) { log('[queued] listener failed:', err.message); } } return () => listeners.dropped.delete(fn); },
    knownNotRun: (id) => { const e = entries.find((x) => x.id === id); return !!e && knownNotRun(e); },
    takeBack, noteQueueOp, takenLanded, onTaken: (fn) => { listeners.taken.add(fn); takenAtLoad(); return () => listeners.taken.delete(fn); },   // B-0ec4
    onCarried: (fn) => { listeners.carried.add(fn); return () => listeners.carried.delete(fn); },
    onUnsure: (fn) => { listeners.unsure.add(fn); return () => listeners.unsure.delete(fn); },
    onHandedBack: (fn) => { listeners.back.add(fn); return () => listeners.back.delete(fn); },
    entriesFor: (cid) => { ageOut(); return entries.filter((e) => !cid || e.cid === cid).map(publicOf); },
    heldCids: () => { ageOut(); return [...new Set(entries.filter(live).map((e) => e.cid))]; },
    ageOut, reconcile, rejudge,
    // B-e3fe follow-up: the file's state (the For-you item's facts), its listeners and the person's door
    file, fileState: () => ({ unread, file: FILE, error: unreadWhy ? unreadWhy.error : null, since: unreadWhy ? unreadWhy.since : null }),
    onFileState: (fn) => { fileListeners.add(fn); return () => fileListeners.delete(fn); },
    setAside,
    goneFor: (cid) => gone.filter((g) => !cid || g.cid === cid).map((g) => ({ id: g.id, cid: g.cid, why: g.why, at: g.at, stashed: !!g.stashed })),   // B-0a33 (1)
    count: () => entries.length,
  };
}

module.exports = { create, digestOf, runOf, FILE, STORE_NAME, STATES, MAX_ENTRIES, PER_CONVERSATION_MAX, REF, REPEAT_HEAD, RESTASHED_MAX_AGE_MS, LIVE_MAX_AGE_MS, TAKE_WAIT_MS, PULL_RETRY_MS, PULL_WHY, UNREAD_RECHECK_MS, PULL_WHY_LEDGER };
