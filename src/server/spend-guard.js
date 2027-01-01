'use strict';
// THE SPEND AUTHORIZER'S ORCH HALF (docs/design-account-hardening.md §4.4c,
// P9). The decision is PURE (src/spend-authorizer.js); this module is the only
// thing that reads the ledger off disk, names the identity, asks the usage
// cache about paid overage, writes the journal line, files the inbox item and
// persists the counters across a restart.
//
// TWO PHASE, exactly like the loop breaker's canFire/noteFired: `authorize()`
// answers, `note()` charges. An authorization that never becomes a turn (the
// session died between the gate and the write, the pty refused the frame) must
// not consume budget — and, symmetrically, a turn that DID happen must be
// charged even if the caller then fails to render a card.
//
// …AND THE TWO PHASES ARE NOT ONE INSTANT (r5, reproduced). Whatever a producer
// does in between is invisible to the ledger, so five deliveries dispatched in
// one synchronous pass all read the same pre-charge counts and all five are
// authorized against a cap of two. `authorize()` therefore HOLDS what it
// authorized (`v.hold`, an in-memory reservation that binds exactly like a
// charge) until `note()` converts it, `release()` gives it back, or it times
// out at A.RESERVE_TTL_MS. A hold is deliberately not a stamp: the ladder's
// stash rung — its normal fallback for an unreachable conversation — opens no
// turn, and a charge there would be a turn that never happened.
// A HOLD IS NOT RESTORED as a hold: a restart ends the in-flight deliveries it
// stands for. But its turn may have started, so the next start COUNTS it (below).
//
// AFTER ANY LOSS THE LEDGER NEVER READS AS MORE ROOM THAN BEFORE (B-574d, 主开发
// r15564 / r15568). A turn starts before the ledger's write of it lands, so the
// LANDED ledger holds what may start before the next write lands: A.LEDGER_SLOTS
// turns BOOKED AHEAD (`open.n`) and the holds let go when it was made
// (`open.holds`). A turn is let go only inside the booked slots — none left ⇒
// 'ledger-unwritten', held, asked again by the write's landing (never by a timer
// of a producer). A clean stop writes them closed; a start that finds them open
// (a kill, a power loss, a full disk, another keeper's end) counts every one as
// spent — for its hour AND its day, on EVERY account and on the instance. So a
// START BOOKS NOTHING: the first turn asked for books them and waits for that
// landing, and never more are booked than the smallest cap in force. The writes go through the store writer: off the loop,
// the folder synced after the rename, and never over another keeper's file.
//
// PERSISTENCE IS THE POINT. `data/spend-budget.json` survives a restart for the
// same reason the armed auto-resume waits do: a release restart that hands the
// automatic spenders a fresh hourly budget is not a ceiling, it is a
// scheduling detail. This instance restarts several times a day.
//
// NO NEW VENDOR SURFACE (§ban-safety): every input is a file we already hold —
// the usage cache the passive capture writes, the credential state reader the
// pool already asks, and our own ledger. scripts/test-vendor-whitelist.mjs
// must stay unchanged by this module.
const fs = require('fs');
const os = require('os');
const path = require('path');
const A = require('../spend-authorizer.js');
const P = require('../spend-packets.js');   // row B-8c64 (PURE): what waits for a full limit goes in packets, the quiet conversations first
const { journalWordOf } = require('../account-pool-auto.js');   // B-ae8c unit 2b (主开发 r12056): THE journal's word for an account (a row's id as itself; an email kind by its kind) — one spelling, PURE
/** B-ae8c unit 2b (主开发 r12056 (1)): the lock holder in the JOURNAL by its KIND — this machine or another machine — never the host name its
 *  lock file carries (a name somebody gave the computer); the lock file and every text a person reads keep it */
const hostKindOf = (h) => (h ? (String(h).slice(0, 120) === String(os.hostname()).slice(0, 120) ? 'this machine' : 'another machine') : null);
const UW = require('../usage-cache-write.js');   // r3136: the reading's own unknowns (the door's mark; after torn bytes, the facts not stated again)
const READING_ITEM = 'spend-reading-unread:';   // r3136: the For-you item a held reading's refusal files — ONE an account, closed when the reading lands
// B-ef83: a pid is never an identity — the lock's holder is proven by its start tick. Bound under names of their OWN: in this file
// «identityOf» is a BILLING resolver (the engine's answer, handed in), and the billing-slot census (B-87fd) reads names
const { identityOf: procIdentityOf, aliveIdentity: procAliveIdentity } = require('../proc-identity.js');
const { readExact } = require('../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const RR = require('../run-reads.js'), AGE = require('../kept-age.js'), { MOST_MS: KNOWN_MOST_MS } = require('../known-picture.js');   // B-54e3 c3a: does a look run; how old a yes is, on two clocks; how old a picture may be
const { namesNow } = require('./groups-hold.js');   // row B-8893: what a conversation is called now (the watch of a link that does not say who pays)

const REFUSE_LOG_MS = 5 * 60 * 1000;      // one journal line per (reason, identity, why)
const REFUSE_INBOX_MS = 6 * 60 * 60 * 1000; // one "For you" item per (identity, why)
const INBOX_KEY = 'accounts';
const LEDGER_RECHECK_MS = 60 * 1000;     // B-3b0f: an unreadable ledger is read again at most this often
const LEDGER_ITEM = 'spend-ledger-unreadable';   // B-3b0f: the notice's identity (one For-you item, across restarts)
/** a DECLARED human-visible string is a KEY (scripts/i18n-extract.mjs collects i18nKey(…) beside t(…)) — B-23c3's notice */
const i18nKey = (str) => str;
const RESET_ITEM = 'spend-ledger-reset';         // B-23c3: the record of turns nobody typed went (removed, or an older copy put back)
// B-ef83: ONE HUB PROCESS KEEPS THE LEDGER. Two hub processes on one data folder (a restart whose old process is still ending, a
// second server started by hand) each kept their own count from the same file — each allowed the caps in full, and each wrote its
// own count over the other's. The keeper holds data/spend-budget.lock ({pid, host, ident: src/proc-identity.js identityOf, at}); a
// process that meets a LIVE holder never writes the ledger and starts no unattended turn, by name ('ledger-held-elsewhere'), and
// asks again until the lock is its own — then reads the record the other kept. A holder is live while proc-identity proves its
// pid is still the process the lock recorded (a recycled pid, a reboot, a zombie: gone); a holder nothing can prove (another
// machine on a shared folder, no /proc and no ps) is live while its heartbeat — the lock's mtime, touched every LOCK_BEAT_MS — is fresh.
const LOCK_RETRY_MS = 5 * 1000;           // the holder is most often the previous hub, still ending: asked again this often
// THE BOUND OF ONE RETRY (round wfm9rn69h; the save itself stays a synchronous atomic write, 主开发 r1293): against a live holder ONE
// round of 5 synchronous calls on data/ — the temp's write, the link refused EEXIST, the temp's unlink, the lock's read and stat —
// and 1–2 /proc identity reads (this process's own at every try, the holder's when it lives in this pid space); at most 3 rounds
// (15 calls) while other takers contend; only while another process keeps the ledger
const LOCK_UNMADE_RETRY_MS = LEDGER_RECHECK_MS;   // a lock the folder refuses (EACCES / EROFS / ENOSPC …) and nobody holds: asked again this often
const LOCK_BEAT_MS = 30 * 1000;           // the keeper's heartbeat (async, unref'd)
const LOCK_STALE_MS = 3 * LOCK_BEAT_MS;   // a holder only its heartbeat can vouch for is gone past this silence
const HELD_ITEM = 'spend-ledger-held';    // the For-you item while another process keeps the ledger (resolved when it is this one's)
const UNLOCKED_ITEM = 'spend-ledger-unlocked';   // B-ef83 r1648 (d): the For-you item while the ledger is kept WITHOUT its lock (since boot), once an episode
const PICTURE_ITEM = 'spend-picture-old';   // B-54e3 c3a: the For-you item of «what the hub knows of who pays is too old» — ONE for the instance, filed when a turn has waited PICTURE_SAID_MS for it, closed when none waits
const PAYER_ITEM = 'spend-payer-unknown:';   // B-b189: the For-you item of «who pays cannot be told» — ONE a pool (or a conversation whose OWN link it is), closed at its lift
const SETTINGS_ITEM = 'spend-settings-unread';   // B-225b (round wyzvr7567's cure 3): the For-you item while the settings are held — resolved at their lift
const UNWRITTEN_ITEM = 'spend-ledger-unwritten';   // B-574d: the For-you item while the ledger's own write does not land — ONE an episode, closed at the landing
const UNWRITTEN_LOOK_MS = 10 * 1000;      // …filed when a write failed, or when a held turn has waited this long for a write still out
const START_WRITE_MS = 1500;              // the start's first write (before the loop's first turn): waited for at most this long, else it lands off the loop
const BATCH_AHEAD_MS = 60 * 1000;         // a gated batch larger than the free slots: its size is booked with the next writes for this long
const keepers = new Map();     // ledger file → { token, open() } of the guard of THIS process that kept it last: a guard made after it here asks it what is open, exactly
const heldLocks = new Map();   // lock file → the token of the guard that keeps it — removed at exit when it still holds that token (ONE listener)
let exitHooked = false;
function releaseAtExit(f, token) {
  heldLocks.set(f, token);
  if (exitHooked) return;
  exitHooked = true;
  process.on('exit', () => { for (const [x, tok] of heldLocks) { try { const h = JSON.parse(fs.readFileSync(x, 'utf-8')); if (h && h.token === tok) fs.unlinkSync(x); } catch { } } });
}
const WAIT_CAPS = Object.freeze({ 'hour-cap': 1, 'day-cap': 1, 'instance-cap': 1 });   // B-0a33 round 1: the caps waiting frames can hold             // the same inbox row login-expiry-watch files under
// WHAT A NOTICE IS ABOUT DECIDES WHEN IT DIES (2.369.152, "SPEND NOTICES LIVED
// FOREVER AS ACTIONS"): every inbox item this module files carries the end of
// the window it talks about as `expiresAt`, and the store resolves it
// 'expired' then. 13 warnings about hour/day windows that had closed 137–288 h
// earlier were still open on the owner's instance.
const NOTICE_TTL_MS = {
  hour: 60 * 60 * 1000,        // "… this hour (83%)" — the rolling hour it counts
  day: 24 * 60 * 60 * 1000,    // "… today (80%)" (per identity, and the instance's day)
  refusal: REFUSE_INBOX_MS,    // a refusal is re-filed at most every 6 h — its own cadence
};
/** @param about 'hour' | 'day' | 'instance' | 'refusal' */
function noticeExpiry(about, now = Date.now()) {
  const ttl = about === 'hour' ? NOTICE_TTL_MS.hour : about === 'refusal' ? NOTICE_TTL_MS.refusal : NOTICE_TTL_MS.day;
  return now + ttl;
}

/**
 * @param deps.dataDir            data/ root
 * @param deps.serverSetting      (key) => value  — the four D6 numbers + policies
 * @param deps.ceilingOf          (key) => value  — the numbers as this guard counts them: a stricter cap from the press, a looser one from its landing (src/routes/persistence.js); absent: serverSetting
 * @param deps.identityOf         (session) => {key,name}|null — the engine's OWN answer
 *        (fireIdentityFor = wallSlotFor's key): the credential slot a turn started
 *        right now would bill. NEVER a derivation of this module's own.
 * @param deps.readCacheFor       (key) => raw usage-cache object|null (overage)
 * @param deps.credentialStateOf  (key) => {usable:boolean, state:string}|null
 * @param deps.onPicture          (facts) => {value, missing}|null — B-54e3 c3a: run the facts of a turn nobody typed (and what its asker asks: `looked`) on what the hub knows
 *        (src/known-picture.js known); null (or no such dep) = they are asked as ever
 * @param deps.readPicture        (missing) => Promise — the keepers asked now, off the loop, for what a look missed
 * @param deps.getUserTodos       () => UserTodoManager — where a refusal reaches the
 *        user. LAZY: this module is constructed with the pool engine, and the
 *        inbox is created further down the boot (TDZ otherwise).
 * @param deps.log                console.log
 * @param deps.writer             the store writer (default: the hub's own)
 */
function create({ dataDir, serverSetting = () => undefined, ceilingOf = null, identityOf = null, listHeld = null, readCacheFor = null, readingItemOpen = null, credentialStateOf = null, poolWaitsNow = null, teamLine = null, teamShare = null, teamPaid = null, onHoldOf = null, holdStands = null, noMemberOf = null, payerUnknownOf = null, payerAnswers = null, onPicture = null, readPicture = null, runs = null, turnsNow = null, twinsOf = null, getUserTodos = () => null, log = () => { }, schedule = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; }, unschedule = (t) => clearTimeout(t) , readLedgerSync = null, readLedgerAsync = null, lockSchedule = null, lockUnschedule = null, writer: givenWriter = null } = {}) {
  const writer = givenWriter || require('../store-writer.js').storeWriter();   // B-574d: the ledger's one writer (a suite hands one over a disk of its own)
  // B-ef83: the LOCK's own timers (its heartbeat and its retry), apart from the guard's — a suite that counts the guard's timers
  // never meets them
  const lsched = typeof lockSchedule === 'function' ? lockSchedule : (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; };
  const lunsched = typeof lockUnschedule === 'function' ? lockUnschedule : (t) => clearTimeout(t);
  const file = path.join(dataDir, 'spend-budget.json');
  const markerFile = path.join(dataDir, 'spend-budget.born.json');   // B-23c3: the ledger's birth and its last write, beside it
  // B-ef83: THE LOCK FIRST — a process that does not keep the ledger never judges it, never writes it, starts no unattended turn
  const lockFile = path.join(dataDir, 'spend-budget.lock');
  let heldBy = null;          // {pid, host, since} while another live hub process keeps the ledger
  let lockOurs = false, lockTimer = null, beatTimer = null, staleTaken = null;
  // a lock this process CANNOT MAKE (the folder refuses it) while no live process holds one: {error, since} — this process keeps the
  // ledger WITHOUT it (no stricter than the release: every road the same, said by its code) and asks again every LOCK_UNMADE_RETRY_MS
  let lockUnmade = null, unmadeTimer = null;
  // r1648 (d): the episode's For-you item is filed ONCE; at boot it is OWED until the guard is built (fileInbox's state is not yet)
  let unlockedFiled = false, unlockedOwed = false, building = true, unlockedCloseOwed = false;
  let unlockedFailSaid = false;   // round w7yapjt1r: a failed filing of the episode's item is said in the journal ONCE an episode
  // THIS guard's lock: a token of its own (two guards of one process, or two containers whose hubs are both pid 1 with one hostname,
  // never take each other's lock for their own) and its pid space (a pid's identity proves a holder only inside the same one)
  const myToken = require('crypto').randomBytes(9).toString('hex');
  let myNs = null; try { myNs = fs.readlinkSync('/proc/self/ns/pid'); } catch { myNs = null; }
  // A HEARTBEAT IS JUDGED BY THIS PROCESS'S CLOCK: a lock is silent when its mtime has not CHANGED for LOCK_STALE_MS of this clock
  // (another machine's clock may be ahead or behind — an absolute mtime proves nothing across machines)
  let seen = null;   // {text, mtime, since}
  const silentFor = (text, mtime, now) => {
    if (!seen || seen.text !== text || seen.mtime !== mtime) { seen = { text, mtime, since: now }; return false; }
    return now - seen.since > LOCK_STALE_MS;
  };
  const holderLive = (h, text, mtime, now) => {
    const silent = silentFor(text, mtime, now);
    if (!h || typeof h !== 'object') return !silent;                 // content that does not read (a hand edit, an O_EXCL write in flight): live while it beats
    if (h.token && h.token === myToken) return false;                // this guard's own
    const pid = Number(h.pid);
    if (!Number.isInteger(pid) || pid <= 0) return !silent;
    // proc-identity proves a holder only in THIS pid space on THIS machine: the very process the lock recorded (true), gone /
    // recycled / a zombie (false), unprovable (null). Another machine or another pid space: only its heartbeat can say it lives
    const here = (!h.host || h.host === os.hostname()) && !!h.ns && !!myNs && h.ns === myNs;
    if (!here) return !silent;
    const alive = procAliveIdentity(h.ident && typeof h.ident === 'object' ? { ...h.ident, pid } : { pid });
    if (alive === null) return !silent;
    if (alive && pid === process.pid) return false;                  // this very process, another guard of it (its token differs): taken
    return alive;
  };
  // B-574d: EACH TAKING OF THE LOCK HAS ITS NUMBER, in the lock itself — a write made under an earlier taking, held by the storage while
  // another process kept the ledger and ended, never lands over what that one wrote because this guard has the lock AGAIN (keeperOf)
  let takes = 0, lockTake = 0;
  const takeLock = (now = Date.now()) => {
    const take = ++takes, took = () => { lockTake = take; return { took: true }; };
    const mine = JSON.stringify({ pid: process.pid, host: os.hostname(), ns: myNs, token: myToken, take, ident: procIdentityOf(process.pid), at: now });
    for (let i = 0; i < 3; i++) {
      const tmp = `${lockFile}.${process.pid}-${myToken}-${i}.tmp`;
      try {
        fs.writeFileSync(tmp, mine, { mode: 0o644 });   // readable by every user of the folder: another user's process can see it is held
        try { fs.linkSync(tmp, lockFile); return took(); }   // created WHOLE
        catch (le) {
          if (!le || le.code === 'EEXIST') throw le;
          // a folder with no hard links (EPERM / ENOTSUP / EXDEV): created exclusively and written — a reader meeting it half-written
          // judges it by its heartbeat, never as gone
          const fd = fs.openSync(lockFile, 'wx', 0o644);
          try { fs.writeSync(fd, mine); } finally { fs.closeSync(fd); }
          return took();
        } finally { try { fs.unlinkSync(tmp); } catch { } }
      } catch (e) {
        // a lock this process cannot MAKE (EACCES / EROFS / ENOSPC …) is not a free one: the lock that is there is read and judged
        // like any other (a live holder is named); only when none lives behind it is the error the answer
        const cannot = !e || e.code !== 'EEXIST' ? String((e && e.code) || 'lock failed') : null;
        let text = null, mt = 0;
        try { text = fs.readFileSync(lockFile, 'utf-8'); mt = fs.statSync(lockFile).mtimeMs; }
        catch (e2) { if (e2 && e2.code === 'ENOENT') { if (cannot) return { took: false, error: cannot }; continue; } return { took: false, holder: { unreadable: String(e2.code || 'unreadable'), ...(cannot ? { lockUnreadable: String(e2.code || 'unreadable') } : {}) } }; }   // there and not readable: HELD, never stale
        let h = null; try { h = JSON.parse(text); } catch { h = null; }
        if (holderLive(h, text, mt, now)) return { took: false, holder: h || { torn: true } };
        if (cannot) return { took: false, error: cannot, stale: h ? String(h.token || '') : 'torn' };   // a lock nobody lives behind, and this process cannot make one
        // STALE: set aside under a name of this guard's own and read back — the very lock judged is the one removed (a fresh lock
        // another process made meanwhile is put back; if a third took the place meanwhile, the put-back fails and that fresh
        // lock's own heartbeat finds it no longer names it), then taken over and said
        const aside = `${lockFile}.stale-${process.pid}-${myToken}-${i}`;
        try { fs.renameSync(lockFile, aside); } catch { continue; }
        let got = null; try { got = fs.readFileSync(aside, 'utf-8'); } catch { }
        if (got !== text) { try { fs.linkSync(aside, lockFile); } catch { } }
        try { fs.unlinkSync(aside); } catch { }
        if (got === text) { staleTaken = h || { torn: true }; seen = null; }
      }
    }
    return { took: false, holder: { contended: true } };   // three rounds lost to other takers: held, asked again
  };
  // B-ef83 r1648: `lockUnwritable` = NO holder, the lock cannot be written (its code) — held by the TRUE reason, healed by the retry
  const heldOf = (h, now) => ({ pid: Number(h && h.pid) || null, host: (h && h.host) ? String(h.host).slice(0, 120) : null, since: now, lockUnwritable: h && h.lockUnwritable ? String(h.lockUnwritable) : null, lockUnreadable: h && h.lockUnreadable ? String(h.lockUnreadable) : null });
  {
    const now0 = Date.now();
    const lk = takeLock(now0);
    if (lk.took) {
      lockOurs = true; releaseAtExit(lockFile, myToken);
      unlockedCloseOwed = true;   // r1801 (4): an earlier run's «kept without the lock» item closes (the store answers later in boot)
      if (staleTaken) log(`[spend] data/spend-budget.lock named a process that is gone (pid ${staleTaken.pid || '?'}${staleTaken.host ? ' on ' + hostKindOf(staleTaken.host) : ''}) — this process keeps the ledger now`);   // B-ae8c unit 2b: the holder by its kind
    } else if (lk.holder) {
      heldBy = heldOf(lk.holder, now0);
      log(heldBy.lockUnreadable ? `[spend] data/spend-budget.lock is there and cannot be read (${heldBy.lockUnreadable}), and the folder refuses a new one — it may be a live keeper's: this process never writes the ledger and starts no turn nobody typed until the lock reads or can be made (asked again every ${LOCK_RETRY_MS / 1000} s)`
        : `[spend] data/spend-budget.json is kept by another VibeSpace process on this data folder (pid ${heldBy.pid || '?'}${heldBy.host ? ' on ' + hostKindOf(heldBy.host) : ''}) — this one never writes it and starts no turn nobody typed until the lock is its own (asked again every ${LOCK_RETRY_MS / 1000} s)`);
    } else keepUnmade(lk.error, now0, lk.stale);
  }
  let state = A.emptyBudget();
  let nudge = {};   // sessionKey -> {at, n, everSeenStatus} (the Stop nudge's PERSISTED cooldown)
  // B-3b0f: THE LEDGER FAILS CLOSED ON ITS OWN RECORD. A file that is there and cannot be read (torn JSON, a directory, a
  // read error) used to start an EMPTY budget — the count restarted and unattended turns were authorized as if none had
  // been spent; and the next persist renamed that empty ledger OVER the file, so one restart made it permanent. Now ENOENT
  // (nothing spent yet) is told apart from UNREADABLE: unreadable ⇒ every unattended reason is refused by name
  // ('ledger-unreadable'), the file is never written over, and it is read again by ITSELF once a LEDGER_RECHECK_MS (the
  // readers' round: an unref'd timer — an idle hub un-sticks within a minute of the repair, a clock that steps back changes
  // nothing — and that re-read is ASYNC, never a synchronous read on the main loop of the file a sick mount just failed) —
  // it reads again ⇒ its stamps and the ones made meanwhile both count; it is gone (the owner removed it) ⇒ the count starts over
  let unreadable = null;     // {error, since} while the file is there and cannot be read
  let recheckTimer = null;
  const syncRead = typeof readLedgerSync === 'function' ? readLedgerSync : (f) => fs.readFileSync(f, 'utf-8');   // the seams: a suite's EACCES never depends on who runs it
  // (r2, the follow-up's read S4) the default re-read never opens what is not a regular file — a FIFO in the ledger's place would
  // hold the read (and a thread of the pool) for ever; it is unreadable, by name
  const asyncRead = typeof readLedgerAsync === 'function' ? readLedgerAsync
    : async (f) => { const st = await fs.promises.lstat(f); if (!st.isFile()) throw Object.assign(new Error('not a regular file'), { code: 'not a regular file' }); return fs.promises.readFile(f, 'utf-8'); };
  let readInFlight = false;   // (r2) ONE re-read at a time: a read a hung mount holds is never joined by another
  const readError = (e) => (e && e.code === 'ENOENT' ? { missing: true } : { error: String((e && e.code) || 'read failed') });
  // the boot's ONE read of the file (sync, as the release): its text, `missing` (ENOENT), or the error that kept it unread
  const readText = () => { try { return { text: syncRead(file) }; } catch (e) { return readError(e); } };
  const parseLedger = (t) => {
    if (t.text === undefined) return t;
    let raw; try { raw = JSON.parse(t.text); } catch { return { error: 'not JSON' }; }
    // a ledger is an object holding a `budget` object (what this guard writes) or, an older build's, the budget itself
    const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
    return obj(raw) && (obj(raw.budget) || (!('budget' in raw) && (obj(raw.identities) || Array.isArray(raw.instance)))) ? { raw } : { error: 'not a ledger object' };
  };
  const loaded = parseLedger(readText());
  if (loaded.error) {
    unreadable = { error: loaded.error, since: Date.now() };
    log(`[spend] data/spend-budget.json could not be read (${loaded.error}) — unattended turns are refused until it reads again or is removed; it is not written over`);
  }
  {
    const raw = loaded.raw;
    if (raw) {
      // PRUNE WIDE AT LOAD (r5, reproduced) — see A.LOAD_RETENTION. Retention is
      // a function of the caps (r2), but HERE THE CAPS ARE NOT KNOWABLE:
      // server.js builds this guard ~318 lines before `setupPersistence()`
      // assigns `persistenceRouter.readSettings`, so `serverSetting` answers
      // `undefined` for every key and `A.budgetLimits()` hands back the
      // DEFAULTS. With an owner day cap of 500 and 400 same-day stamps on disk,
      // that cut the ledger to 264 on EVERY BOOT and forgave 136 unattended
      // turns each time. Dropping a stamp is irreversible and forgives money;
      // keeping one costs bounded memory. The first `note()` re-prunes with the
      // live limits.
      state = A.pruneBudget(raw.budget || raw, Date.now(), A.LOAD_RETENTION);
      if (raw.nudge && typeof raw.nudge === 'object') nudge = raw.nudge;
    }
  }
  // B-ef83: a process that does not keep the ledger counts only what it notes MEANWHILE — the file is the keeper's; at the takeover it
  // is read again and these stamps merged beside it (never the file twice)
  if (heldBy) { state = A.emptyBudget(); nudge = {}; }
  // B-23c3: A FIRST START IS TOLD APART FROM A RECORD THAT WENT. ENOENT read as «nothing spent yet» made a first boot, an rm, a
  // cleanup script and a restore without the file look the same: the count of turns nobody typed went back to zero in silence. The
  // MARKER beside the ledger (data/spend-budget.born.json: {born, seq, resets, lastReset}) is written with every ledger write, and the
  // ledger carries the same `seq`. The ledger gone while the marker stands = REMOVED; a ledger whose seq is below the marker's = AN
  // OLDER COPY put back. The reset stays possible — removing the file is the stated door for an unreadable ledger (B-3b0f) — but it
  // is never silent: SAID (the journal and ONE For-you item) and COUNTED (the marker's `resets`, the snapshot's `ledgerResets`), and
  // the record is written at once so the next boot reads it whole. Neither file there = a first start, silent as before.
  const seqOf = (raw) => (raw && raw.seq !== undefined ? Math.max(0, Math.floor(Number(raw.seq)) || 0) : null);   // null = written before the marker
  let seq = loaded.raw ? seqOf(loaded.raw) || 0 : 0;
  let marker = null;            // {born, seq, resets, lastReset, noticeOwed} once a ledger was written on this data folder
  let markerUnreadable = null;  // the marker is there and cannot be read: HELD — never set aside, never read as empty and written over (the store-read law)
  let resetNotice = null;       // the For-you item a reset owes — kept in the marker too (noticeOwed) until the store takes it
  let noticeTimer = null, lastNoticeTry = 0;
  const iso = (ms) => (Number.isFinite(Number(ms)) && Math.abs(Number(ms)) < 8.64e15 ? new Date(Number(ms)).toISOString() : String(ms));
  const markerOf = (m) => ({ born: Number(m.born) || null, seq: Math.max(0, Math.floor(Number(m.seq)) || 0), resets: Math.max(0, Math.floor(Number(m.resets)) || 0), lastReset: m.lastReset || null, noticeOwed: m.noticeOwed || null,
    // B-ef83: `counted` null = the record counted no turn; ABSENT (undefined) = a marker with no count at all (written before this
    // field, or by hand) — it proves no loss
    counted: !('counted' in m) ? undefined : m.counted && Number(m.counted.newestAt) > 0 && Number(m.counted.until) > 0 ? { newestAt: Number(m.counted.newestAt), until: Number(m.counted.until) } : null });
  const readMarker = () => {
    let t; try { t = syncRead(markerFile); } catch (e) { return e && e.code === 'ENOENT' ? { missing: true } : { error: String((e && e.code) || 'read failed') }; }
    let m; try { m = JSON.parse(t); } catch { return { error: 'not JSON' }; }
    return m && typeof m === 'object' && !Array.isArray(m) ? { mark: m } : { error: 'not a marker object' };
  };
  // B-574d: through the store writer, off the loop — asked at the ledger's LANDING, so it never names a write that is not on disk
  let markerFailSaid = null, markerReading = false;
  const markerWritten = (good, err) => {
    if (good) { markerFailSaid = null; return; }
    const code = (err && (err.code || err.name)) || 'error';
    if (code === 'EDROPPED') return;   // made again by the writer itself, said by it
    if (code === 'ENOTKEEPER') { readLock(); return; }
    if (markerFailSaid !== code) { markerFailSaid = code; log('[spend] the ledger\'s marker could not be written: ' + code); }   // B-ae8c unit 5 (主开发 r12537): its code — Node's message names the data folder's file; once a code an episode (the writer tries again by itself)
  };
  function writeMarker() {
    if (heldBy || !marker) return;
    if (markerUnreadable) { readMarkerAgain(); return; }   // HELD (the store-read law): read again at each write; written only once it reads, its history adopted
    try { writer.dirty(markerFile, { name: 'spend-budget-born.write', produce: () => (marker ? JSON.stringify(marker) : null), rank: 0, urgent: true, onWritten: markerWritten, keeper: keeperOf() }); } catch (e) { markerWritten(false, e); }
  }
  const readMarkerAgain = () => {
    if (markerReading) return;
    markerReading = true;
    asyncRead(markerFile).then((t) => { let m = null; try { m = JSON.parse(t); } catch { return { error: 'not JSON' }; } return m && typeof m === 'object' && !Array.isArray(m) ? { mark: m } : { error: 'not a marker object' }; }, (e) => (e && e.code === 'ENOENT' ? { missing: true } : { error: String((e && e.code) || 'read failed') }))
      .then((again) => {
        markerReading = false;
        if (!markerUnreadable || heldBy) return;
        if (again.error) { markerUnreadable = again.error; return; }
        markerUnreadable = null;
        if (again.mark) marker = { ...marker, born: Number(again.mark.born) || marker.born, resets: Math.max(Number(marker.resets) || 0, Math.floor(Number(again.mark.resets)) || 0), lastReset: again.mark.lastReset || marker.lastReset };
        log('[spend] data/spend-budget.born.json reads again — its count of resets is kept and it is written again');
        writeMarker();
      });
  };
  const noticeOf = (kind, n) => {
    const text = kind === 'removed' ? i18nKey('The record of turns nobody typed was removed — the count started over') : i18nKey('An older copy of the record of turns nobody typed was put back');
    const detail = kind === 'removed'
      ? i18nKey('It is gone, so the hourly and daily limits count from zero again. If nobody here removed it, a cleanup or a restore did. Resets of this record so far: {n}.')
      : i18nKey('The turns nobody typed that were counted after that copy are not in it, so the hourly and daily limits count fewer than ran. Resets of this record so far: {n}.');
    return { text, detail: detail.replace('{n}', String(n)), i18n: { text: { key: text }, detail: [{ key: detail, params: { n } }] } };
  };
  // the notice is FILED when the store answers (at boot it does not: it is built later) — tried at each authorize (once a minute at
  // most), on a minute's timer, and kept in the marker (noticeOwed) so a restart before any of those files it at the next boot
  const fileResetNotice = (now = Date.now()) => {
    if (!resetNotice || heldBy) return;   // B-ef83: only the keeper of the ledger speaks for it
    lastNoticeTry = now;
    const r = resetNotice;
    // B-ef83: THE NOTICE HAS AN END, as every spend notice: it dies with what it is about — the instant the last turn it lost stops
    // counting in every window. A notice whose turns no longer count by the time the store can take it is not filed: it is untrue
    const until = Number(r.until) || 0;
    if (until && until <= now) {
      log('[spend] the reset of the record of turns nobody typed is no longer said — the turns it lost no longer count in any window');
      resetNotice = null;
      if (marker && marker.noticeOwed) { marker = { ...marker, noticeOwed: null }; writeMarker(); }
      return;
    }
    if (!fileInbox(r.text, r.detail, 'high', until || null, r.i18n, null, RESET_ITEM)) return;
    resetNotice = null;
    if (noticeTimer) { try { unschedule(noticeTimer); } catch { } noticeTimer = null; }
    // F7 (b) (主开发 r12547 / r12581): THE DEBT IS CLEARED ONLY WHEN THE ITEM LANDED — the store took it into memory; its list's own
    // write is paced. whenWritten() settles only once what memory holds is on disk (never false), so a kill before that leaves the
    // marker owing it and the next boot files it again (the same item: a filing with an itemKey is that key's one item, its id
    // derived from it). The debt cleared is THIS one, known by its own stamp (r12588: the reset's instant `at`, with its kind and
    // count) — never by the object, which a read of the marker from disk (markerOf) rebuilds equal; a newer reset owes its own.
    const owed = marker && marker.noticeOwed;
    const sameOwed = (x, y) => !!x && !!y && Number(x.at) === Number(y.at) && String(x.kind) === String(y.kind) && Number(x.n) === Number(y.n);
    const clearOwed = () => { if (owed && marker && sameOwed(marker.noticeOwed, owed)) { marker = { ...marker, noticeOwed: null }; writeMarker(); } };
    let todos = null; try { todos = getUserTodos(); } catch { todos = null; }
    if (owed && todos && typeof todos.whenWritten === 'function') { try { Promise.resolve(todos.whenWritten()).then(clearOwed, () => { }); } catch { } }
    else clearOwed();
  };
  const armNoticeRetry = () => {
    if (!resetNotice || noticeTimer) return;
    noticeTimer = schedule(() => { noticeTimer = null; fileResetNotice(); armNoticeRetry(); }, 60 * 1000);
  };
  function ledgerReset(kind, facts = {}, now = Date.now()) {
    const prev = marker || {};
    const until = Number(prev.counted && prev.counted.until) || null;   // B-ef83: the last lost turn stops counting then — the notice's end
    // B-ef83: what the record counts NOW (the loss taken: nothing, or the older copy's) — the record a crash before the ledger's
    // write leaves beside a missing ledger proves no second loss, so no second notice
    marker = { born: Number(prev.born) || now, seq: Math.max(seq, Number(prev.seq) || 0), resets: (Number(prev.resets) || 0) + 1, lastReset: { at: now, kind, ...facts }, noticeOwed: null, counted: A.countedOf(state, now) };
    seq = marker.seq;
    const n = marker.resets;
    log(kind === 'removed'
      ? `[spend] data/spend-budget.json was removed — the count starts over (this data folder has kept one since ${iso(marker.born)}); reset #${n} of this record, said in For you`
      : kind === 'unnumbered'
        ? `[spend] data/spend-budget.json carries no write number (a VibeSpace before the marker wrote it, or a copy from before it was put back) — the turns nobody typed counted after it may not be in it; reset #${n} of this record, said in For you`
        : `[spend] data/spend-budget.json is an OLDER copy (write ${facts.fileSeq} of ${facts.lastSeq}) — the turns nobody typed counted after it are not in it; reset #${n} of this record, said in For you`);
    resetNotice = { ...noticeOf(kind === 'removed' ? 'removed' : 'older', n), until };
    marker.noticeOwed = { kind: kind === 'removed' ? 'removed' : 'older', n, at: now, until };
    return marker;
  }
  // the record the ledger meets at load (and again when an unreadable ledger reads again): older, unnumbered, or as written
  // B-ef83 (主开发's law 2026-11-19 19:20Z: A RESET NOTICE ONLY FOR A REAL LOSS): a write number below the marker's, or none, is
  // not a loss by itself — an older build writes no number (a downgrade and back), a marker repaired by hand can name any. A loss
  // is a turn that still counts which the marker recorded and the ledger does not hold (A.countLost) — whatever the numbers say:
  // a ledger NEWER than its marker that lacks the marker's turns is a reset whose marker never landed (a crash between the boot's
  // two writes), said once now; anything else is said in the journal only, and the ledger is numbered on
  const judgeAgainstMarker = (raw, now, facts = {}) => {
    if (!raw || !marker) return false;
    const fileSeq = seqOf(raw);
    if (A.countLost(marker.counted, raw.budget || raw, now)) {
      if (fileSeq === null) ledgerReset('unnumbered', facts, now);
      else if (fileSeq < marker.seq) ledgerReset('older', { fileSeq, lastSeq: marker.seq, ...facts }, now);
      else ledgerReset('removed', { fileSeq, lastSeq: marker.seq, ...facts }, now);
      return true;
    }
    if (fileSeq !== null && fileSeq >= marker.seq) return false;
    const why = marker.counted === undefined ? 'its marker records no count to compare' : 'every turn nobody typed that still counts is in it';
    log(fileSeq === null
      ? `[spend] data/spend-budget.json carries no write number (an older VibeSpace wrote it, or a copy from before the marker) — ${why}: nothing is lost, it is numbered on`
      : `[spend] data/spend-budget.json is write ${fileSeq} of ${marker.seq} — ${why}: nothing is lost, it is numbered on`);
    seq = Math.max(seq, Number(marker.seq) || 0);
    return false;
  };
  // the ledger GONE: a loss only when the marker recorded a turn that still counts (a crash between the boot's two writes leaves the
  // marker's own record of the restarted count — nothing — beside a missing ledger)
  const judgeGone = (facts, now) => {
    if (marker && A.countLost(marker.counted, null, now)) { ledgerReset('removed', facts, now); return true; }
    const why = !marker ? (facts.markerError ? `its marker cannot be read (${facts.markerError})` : 'no marker stands beside it') : marker.counted === undefined ? 'its marker records no count to compare' : 'its marker records no turn nobody typed that still counts';
    log(`[spend] data/spend-budget.json was removed — the count starts over; ${why}: no turn that still counts is lost, so For you is not told`);
    if (marker) seq = Math.max(seq, Number(marker.seq) || 0);
    return false;
  };
  let diskBy = (loaded.raw && loaded.raw.by) || null, diskSeq = (loaded.raw && seqOf(loaded.raw)) || 0;   // B-574d: whose write the ledger on disk is, and which, as this process last read or landed it (writerOnDisk)
  {
    const mk = readMarker();   // read even while the ledger cannot be: its history must outlive B-3b0f's road
    if (mk.mark) marker = markerOf(mk.mark);
    if (mk.error) { markerUnreadable = mk.error; log(`[spend] data/spend-budget.born.json could not be read (${mk.error}) — it is held: not written until it reads again, never read as empty and written over`); }
    if (!heldBy) {   // B-ef83: judged by the keeper only — at the takeover when another keeps it now
      const left = loaded.raw ? openLeft(loaded.raw) : null;   // B-574d: read against the marker as it stands, before the judgment numbers it on
      judgeLoaded(loaded, mk, Date.now());
      countLeft(left, Date.now());
    }
  }
  /** B-574d: THE SLOTS A LEDGER WAS LEFT WITH OPEN → { n, holds } or null. A ledger BEHIND its marker is an older copy a person put back:
   *  its own items speak for it (a person's hand is no loss), its open slots say nothing. A guard of this very process that kept the file
   *  before is asked what is open, exactly */
  function openLeft(raw) {
    const o = A.openSlotsOf(raw);
    if (!o || (marker && (seqOf(raw) || 0) < marker.seq)) return null;
    const kin = keepers.get(file);
    return kin && kin.token === raw.by ? kin.open() : o;
  }
  /** …counted as spent from now, for their window; said ONCE, by a number alone. A hold whose turn was told here already (its producer
   *  finished it while this ledger could not be read) is that stamp */
  function countLeft(open, now) {
    const left = open && { ...open, holds: open.holds.filter((h) => !A.holdStamped(state, h.id)) };
    const n = left ? left.n + left.holds.length : 0;
    if (!n) return;
    state = A.countLeftOpen(state, left, now);
    log(`[spend] ${n} turn${n === 1 ? '' : 's'} nobody typed ${n === 1 ? 'was' : 'were'} still open when the ledger was last written${left.n > 0 ? ' (no clean stop after it)' : ''} — counted as spent, for this hour and this day`);
  }
  // the ledger as met (at boot, or at the takeover from another process) judged against its marker; an owed notice taken up
  function judgeLoaded(ld, mk, now) {
    if (ld.missing && mk.mark) judgeGone({}, now);
    else if (ld.missing && mk.error) judgeGone({ markerError: mk.error }, now);
    else if (ld.raw) judgeAgainstMarker(ld.raw, now);
    // a notice an earlier boot owed (the store never took it): owed still, with its end
    if (!resetNotice && marker && marker.noticeOwed && marker.noticeOwed.kind) resetNotice = { ...noticeOf(marker.noticeOwed.kind, Number(marker.noticeOwed.n) || marker.resets || 1), until: Number(marker.noticeOwed.until) || null };
  }
  /** nobody wrote the file since: it is this guard's own last write, or the very one it last read (a file with no number says nothing) */
  const sameWrite = (raw) => { const at = seqOf(raw) || 0; return (raw.by === myToken && at >= landed.seq) || (at > 0 && (raw.by || null) === diskBy && at === diskSeq); };
  /** B-574d: THE LEDGER READ AGAIN, taken in beside what this process noted meanwhile. Two cases, and each turn counted once (主开发
   *  r15568 (5)): NOBODY wrote since (the lock went and came back, or could be made at last) — the file is this guard's own last write, or
   *  the very one it last read, when no write of its own has landed yet: the memory of before the loss is the record, its holds live again;
   *  else ANOTHER keeper wrote it — its start counted this guard's open slots, so what was let go before the loss and is noted only now
   *  stamps nothing (`gone`), and the slots that keeper left open are counted here */
  function takeIn(raw, now) {
    const own = lost && sameWrite(raw) ? lost : null;
    const left = own ? null : openLeft(raw);
    const was = own ? own.state : A.pruneBudget(raw.budget || raw, now, A.LOAD_RETENTION);
    if (own) { pending = [...own.pending, ...pending]; for (const r of own.rids) fresh.add(r); lost = null; }
    letGoOf(was);
    diskBy = raw.by || null; diskSeq = seqOf(raw) || 0;
    state = A.mergeBudget(was, state);   // the file + the delta noted meanwhile: a stamp is never dropped (a frame both hold is one turn)
    nudge = { ...(own ? own.nudge : raw.nudge && typeof raw.nudge === 'object' ? raw.nudge : {}), ...nudge };
    countLeft(left, now);
  }
  /** what was let go before the lock was lost is counted by the keeper that took it: remembered by name, never stamped here again — but a
   *  reservation the file itself holds (`was`: this process's write reached the disk and was not believed) is a stamp like any other: it is
   *  settled here when its frame ran or was given up */
  function letGoOf(was = null) {
    if (!lost) return;
    for (const h of lost.holds) gone.holds.add(h);
    for (const r of lost.rids) if (!(was && A.reservationState(was, r))) gone.rids.add(r);
    for (const s of [gone.holds, gone.rids]) while (s.size > GONE_KEEP) s.delete(s.values().next().value);
    lost = null;
  }
  /** B-3b0f: read an unreadable ledger again — ASYNC (the readers' round). → true when it reads again or is gone (the
   *  refusal ends; B-574d: answered once the write that counts it landed, or was waited for LANDED_WAIT_MS), false while it still
   *  cannot be read. */
  async function recheckLedger(now = Date.now()) {
    if (!unreadable || readInFlight || heldBy) return false;   // B-ef83: only the keeper reads the record again
    let t;
    readInFlight = true;
    try { t = { text: await asyncRead(file) }; } catch (e) { t = readError(e); } finally { readInFlight = false; }
    if (!unreadable || heldBy) return false;   // another re-read settled it meanwhile, or the lock went: the takeover reads it
    const r = parseLedger(t);
    if (r.error) { unreadable.error = r.error; return false; }
    // stamps made meanwhile (an attended press, a carried frame) are KEPT beside the file's (takeIn)
    if (r.raw) {
      takeIn(r.raw, now);
      log('[spend] data/spend-budget.json reads again — unattended turns are counted and allowed again');
      if (!judgeAgainstMarker(r.raw, now, { afterUnreadable: true })) seq = Math.max(seq, seqOf(r.raw) || 0);   // B-23c3: a repair from an older copy is said too
    } else { letGoOf(); judgeGone({ afterUnreadable: true }, now); }   // B-23c3: the owner's door (B-3b0f) — said and counted when it lost a turn that counts
    fileResetNotice(); armNoticeRetry();
    unreadable = null;
    { // its notice is no longer true — B-44f3 (主开发 03:57Z, a should; the sibling of the held notice's close): For you held unread ⇒ closed at ITS read
      const closeLedger = () => { try { const ut = getUserTodos(); if (ut && typeof ut.idsWhere === 'function') for (const id of ut.idsWhere((i) => i && i.itemKey === LEDGER_ITEM && i.status === 'open')) ut.setStatus(id, 'done', 'agent'); } catch { } };
      let ut0 = null; try { ut0 = getUserTodos(); } catch { ut0 = null; }
      if (ut0 && typeof ut0.isHeldUnread === 'function' && ut0.isHeldUnread() && typeof ut0.whenRead === 'function') ut0.whenRead(closeLedger, "the spend ledger's unreadable notice"); else closeLedger();
    }
    if (recheckTimer) { try { unschedule(recheckTimer); } catch { } recheckTimer = null; }
    watchFiledPlaces();
    liftOwed.add('ledger-unreadable');   // B-ef83 unit 1: the ledger's own hold lifted — said by the landing of the write that counts it (B-574d)
    persist(true);
    await whenLanded(LANDED_WAIT_MS);
    return true;
  }
  /** the self-recheck: armed while the ledger cannot be read, one re-read per LEDGER_RECHECK_MS (unref'd), never two at once */
  function armRecheck() {
    if (!unreadable || recheckTimer) return;
    // (r2, S4) re-armed at every tick, never only when the read settled: a read that never settles (a hung mount) no longer
    // ends the self-recheck — the next tick finds it in flight and waits for it, and a read that settles is the repair's
    recheckTimer = schedule(() => { recheckTimer = null; recheckLedger().catch(() => false); if (unreadable) armRecheck(); }, LEDGER_RECHECK_MS);
  }
  const spoke = new Map();   // journal dedup: `${reason}|${key}|${why}` -> {at, more, line, timer} (`more` = refusals the window swallowed)
  // r2 (measured: five refusals in a minute ⇒ ONE line, and with no later refusal the other four were never journaled):
  // a window that SWALLOWED refusals is FLUSHED when it ends — one bounded timer per signature, armed at the first
  // swallowed refusal for the window's end, unref'd; a refusal after the end still carries the count on its own line
  const flushSpoke = (sig) => {
    const sp = spoke.get(sig);
    if (!sp) return;
    if (sp.timer) { try { unschedule(sp.timer); } catch { } sp.timer = null; }
    if (sp.more > 0) { log(`${sp.line} — (+${sp.more} more in the last 5 min)`); sp.more = 0; }
  };
  let chargesUnhinted = 0;   // charges that came without a name (see chargedOn)
  let lastUnhintedLog = 0;
  let pending = [];          // the live HOLDS (see the header) — in memory only
  let holdSeq = 0;
  let holdsExpired = 0;      // CENSUS: holds nobody converted or gave back
  let lastHoldLog = 0;
  // ── B-574d, THE BOOKED SLOTS (the head's law). `issued` numbers the turns nobody typed this process let go (a hold given, or a new stamp
  // that had no live hold: a turn seen after it ran). `landed` = what the last write that LANDED holds: every turn let go up to its
  // `issued`, and `n` more. A write that fails, or is refused, or is dropped takes nothing from it — but it may be ON the disk all the same
  // (renamed, its folder's sync failed; or renamed and not answered yet), and one that books FEWER (a batch's room given up after its minute)
  // is then what a kill leaves: `atRisk`, the least any write made since the last landing booked, bounds what is let go
  // Turns never give a number back (a hold released: its slot is free again at the next landing) — the count only errs toward less room
  let issued = 0, landed = { seq: 0, issued: 0, n: 0, holds: [] }, made = null, atRisk = Infinity;
  let booked = false;             // the file on disk is this guard's own landed write (false: before the first, and from a lost lock to the next)
  let closing = false;            // the stop: its write closes the slots, and none is given after it
  let ending = false;             // the stop has begun: nobody waits for a landing any more (endLandingWaits)
  let wanted = false;             // a turn nobody typed was asked for in this run: before the first, a write books nothing
  let batchAhead = null;          // { n, until }: a gated batch larger than the free slots, booked with the next writes
  let fresh = new Set();          // the reservations stamped since the last landing (their units are in memory and in the booked slots alone)
  let lost = null;                // from a lost lock to the takeover: { state, nudge, pending, holds, rids } as they stood at the loss
  const gone = { holds: new Set(), rids: new Set() };   // let go before a lost lock and counted by the keeper that took it: never stamped here
  const GONE_KEEP = 2000, LANDED_WAIT_MS = 2000;
  let writeCode = null;           // why the ledger's last write did not land (null: it landed, or none was tried)
  let persistFailSaid = null;     // F7 (a): the code of the persist failure said this episode (said once a code)
  const liftOwed = new Set();     // the holds whose lift the next landing says
  let landWaiters = [];
  // THE BOOKED SLOTS ARE GOOD WHILE NOBODY ELSE CAN HAVE TAKEN THE LEDGER: `sureAt` = the last write that landed (when
  // its bytes were made), the lock's last beat, or a look at whose the ledger is (lookAgain). A hub that was silent past LOCK_STALE_MS (a
  // machine asleep, a stopped container) may have lost it to a process that counted its open slots THEN — out of the hour by now: it starts
  // no turn before a write of its own says whose the ledger is. The wall clock (a sleep moves it, the process's own does not), either way:
  // one put back proves nothing
  let sureAt = -Infinity;
  const sure = () => Math.abs(Date.now() - sureAt) < LOCK_STALE_MS;
  const freeSlots = () => (booked && !closing && !heldBy && sure() ? Math.max(0, Math.min(landed.issued + landed.n, atRisk) - issued) : 0);
  /** HOW MANY THE NEXT WRITE BOOKS (主开发 r16329). What stands booked when a hub ends without its stop is counted as spent on every account
   *  and the instance, for the hour and the day — so a run in which nothing asked books nothing (a hub that ends at its start again and
   *  again counts none), nothing is booked while the settings cannot be read, and never more than the smallest cap in force; only a batch
   *  over several accounts that is itself larger books its own size (fewer could never let it go) */
  const booking = (now = Date.now()) => {
    if (closing || !wanted || settingsHeld()) return 0;
    const L = limits(), batch = batchAhead && batchAhead.until > now ? batchAhead.n : 0;
    return Math.max(batch, Math.min(A.LEDGER_SLOTS + batch, L.perIdentityHour, L.perIdentityDay, L.perInstanceDay));
  };
  /** half of the booked slots are used: the next write is asked at once, so an ordinary burst never meets the last one */
  const runsLow = () => { const n = Math.min(A.LEDGER_SLOTS, booking()); return n > 0 && freeSlots() * 2 <= n; };
  // kept without its lock (the folder refuses one): written while no lock is there, or the one nobody lives behind that it met — never while
  // a lock another process made since stands, and (the ledger: `read`) never over a write this process has not read: one that made the lock,
  // wrote and ended between two of its writes left only its file
  const keeperOf = () => (lockOurs ? { lock: lockFile, token: myToken, take: lockTake } : lockUnmade ? { lock: lockFile, token: myToken, take: 0, unmade: true, stale: lockUnmade.stale } : null);
  const produceLedger = () => {
    if (heldBy || unreadable) return null;   // never written while another keeps it, or while it cannot be read
    seq += 1;
    const now = Date.now(), ahead = booking(now);
    made = { seq, at: now, issued, n: ahead, holds: pending.filter((h) => !h.free).map((h) => ({ key: h.key, at: h.at, id: h.id })), rids: [...fresh], counted: A.countedOf(state) };
    atRisk = Math.min(atRisk, issued + ahead);
    return JSON.stringify({ v: 1, seq, by: myToken, budget: state, nudge, open: { n: made.n, holds: made.holds } });
  };
  function ledgerWritten(good, err) {
    const m = made; made = null;
    if (!good) return ledgerNotWritten(m, err);
    if (!m) return;   // the bytes of another guard of this process (a suite's): not this one's landing
    landed = { seq: m.seq, issued: m.issued, n: m.n, holds: m.holds }; atRisk = Infinity;
    for (const r of m.rids) fresh.delete(r);
    writeCode = null;
    if (heldBy) return;   // the lock went meanwhile: what this write holds is the new keeper's to count
    booked = true; if (!sure() || m.at > sureAt) sureAt = m.at;
    diskBy = myToken; diskSeq = m.seq;
    keepers.set(file, { token: myToken, open: () => ({ n: Math.max(0, issued - landed.issued), holds: landed.holds }) });
    if (persistFailSaid) { log('[spend] persist written again'); persistFailSaid = null; }
    marker = { born: (marker && marker.born) || Date.now(), seq: m.seq, resets: (marker && marker.resets) || 0, lastReset: (marker && marker.lastReset) || null, noticeOwed: (marker && marker.noticeOwed) || null, counted: m.counted };   // B-ef83: what this write counts
    writeMarker();   // B-23c3: after the ledger — a crash between leaves the ledger AHEAD of the marker, never behind
    // it landed long after its bytes were made (a storage that slow, a sleep in between, a clock moved): whose the ledger is NOW is looked at,
    // never answered with another write — a storage that slow would be written over and over and no held turn ever asked again
    if (!sure()) lookAgain().then(sayLanded); else sayLanded();
  }
  function sayLanded() {
    if (closing || heldBy) return;
    if (freeSlots() <= 0 && booking() > 0) { persist(true); return; }   // more were asked for or let go while it was written than it booked: the next write says the lift
    unwrittenOver();
    if (liftOwed.size) { const w = [...liftOwed]; liftOwed.clear(); noteGateFree(w); }   // the turns held for it are asked again NOW, by the landing alone
    const ws = landWaiters; landWaiters = []; for (const w of ws) w(true);
  }
  function ledgerNotWritten(m, err) {
    // F7 (a) (主开发 r12547 / r12581): A FAILED WRITE IS TRIED AGAIN BY ITSELF — the store writer's own pace (1 s, doubling to 60 s, off the
    // hub's loop: a storage that hangs holds no turn of it). Said once a code an episode: the code, else the error's own name, else «error»
    const code = (err && err.code) || (err && err.name) || 'error';
    if (code === 'EDROPPED') return;   // made again by the writer itself, said by it
    if (code === 'ENOTKEEPER') { readLock(); return; }   // the lock names another process: the lock's own road decides, at once
    if (!m && code !== 'EFOLDER') return;   // (EFOLDER refuses a write before its bytes are made) else the bytes of another guard of this process
    writeCode = code;
    if (persistFailSaid !== code) {
      persistFailSaid = code;
      log(closing ? `[spend] persist failed: ${code} — the stop could not close the booked slots; what is not written by the exit's last pass stays open, and the next start counts it as spent`
        : `[spend] persist failed: ${code} — tried again by itself, off the hub's loop (after 1 s, doubling to at most 60 s); ${freeSlots()} more turn${freeSlots() === 1 ? '' : 's'} nobody typed may start before it is written`);
    }
    fileUnwritten();
    for (const end of [...landingWaits]) end(false);   // (whenLedgerLands)
    noteLedgerStuck();
  }
  /** the ledger is owed to the disk. Plain: within half a second (as any spent turn). `now1`: the writer's next write — half the booked
   *  slots are used, or a turn waits for one. A storage that fails keeps the writer's own pace either way */
  function persist(now1 = false) {
    if (heldBy) {   // B-ef83: another process keeps the ledger — this one's count is not the record, and never written over it
      if (!heldBy.saidWrite) { heldBy.saidWrite = true; log(heldBy.lockUnwritable ? `[spend] data/spend-budget.json is not written by this process while its lock cannot be written (${heldBy.lockUnwritable})` : heldBy.lockUnreadable ? `[spend] data/spend-budget.json is not written by this process while its lock is there and cannot be read (${heldBy.lockUnreadable})` : '[spend] data/spend-budget.json is not written by this process while another keeps it'); }
      return;
    }
    if (unreadable) {   // B-3b0f: never written over while it cannot be read — the empty count must not become the record
      if (!unreadable.saidWrite) { unreadable.saidWrite = true; log('[spend] data/spend-budget.json is not written while it cannot be read'); }
      return;
    }
    // rank 0: what cannot be made again, first at the exit · memory: its producer numbers the write · its folder synced after the rename,
    // so a power loss cannot undo a landing · its keeper: never renamed over a file whose lock names another process
    try { writer.dirty(file, { name: 'spend-budget.write', produce: produceLedger, debounceMs: 500, rank: 0, memory: true, urgent: now1 === true, onWritten: ledgerWritten, syncDir: true, keeper: { ...keeperOf(), read: { by: diskBy, seq: diskSeq } } }); } catch (e) { ledgerNotWritten({}, e); }
  }
  /** wait (never on the loop) for a landing that gives what is wanted of it → true, or false at `ms` */
  function whenLanded(ms) {
    if (freeSlots() > 0) return Promise.resolve(true);
    return new Promise((resolve) => {
      const t = setTimeout(() => { landWaiters = landWaiters.filter((w) => w !== end); resolve(false); }, ms); if (t.unref) t.unref();
      const end = (v) => { clearTimeout(t); resolve(v); };
      landWaiters.push(end);
    });
  }
  /** a synchronous landing, bounded: the start (before the loop's first turn) and a suite's own */
  const flush = (budgetMs) => {
    persist(true);
    const bound = Number.isFinite(budgetMs) ? budgetMs : undefined;
    // ONE deadline for the two files: a storage that hangs holds the start once, never once a file
    const o = { waitedBy: 'the spend ledger', budgetMs: bound, ...(typeof writer.flushDeadline === 'function' ? { deadline: writer.flushDeadline(bound) } : {}) };
    try {
      writer.flushSync([file], o);
      writer.flushSync([markerFile], o);   // its marker is asked by the ledger's own landing, just above
    } catch (e) { log('[spend] the ledger could not be flushed: ' + ((e && (e.code || e.name)) || 'error')); }
  };
  /** THE STOP (server.js, just before the writer's exit flush — a clean stop and a crash the process still sees): the exact count, no
   *  slots booked, rank 0. What it cannot write stays open on disk: the next start counts it as spent */
  function stop() { if (closing) return; closing = true; persist(true); }
  /** THE STOP BEGINS (server.js shutdown, before what is in flight is waited for — 主开发 r16329): every wait for a landing ends now and none
   *  begins, so what each waiter holds in memory alone reaches its stash before the last flush → how many ended */
  function endLandingWaits() { ending = true; const n = landingWaits.size + pictureWaits.size; for (const end of [...landingWaits, ...pictureWaits]) end(false); return n; }
  /** ONE For-you item an episode (B-574d, r15568 (2)): filed once a held turn waits for a write that FAILED or has been out for
   *  UNWRITTEN_LOOK_MS — by the first refusal, the failure, or the one look — never one a refused turn; renewed in place under its one key
   *  after its own cadence, closed by the landing */
  const UNWRITTEN_SIG = 'inbox|*|ledger-unwritten';
  let unwrittenAsk = null, unwrittenLook = null, unwrittenClose = true;   // (true at the start: an earlier run's item is over at the first landing)
  let unwrittenLong = false;      // a held turn has waited UNWRITTEN_LOOK_MS for a write still out
  let unwrittenLast = null;       // the last refusal's verdict, for a turn marked behind the landing that had lifted it (waitsFor)
  function heldUnwritten({ v, sessionName, n, now }) {
    liftOwed.add('ledger-unwritten');
    if (n > 1) batchAhead = { n, until: now + BATCH_AHEAD_MS };
    unwrittenLast = v;
    waitUnwritten(v, sessionName, now);
  }
  /** a held turn waits for the write from now on: its failure, or the one look, is said to people */
  function waitUnwritten(v, sessionName, now) {
    if (!unwrittenAsk) unwrittenAsk = { at: now, v, sessionName };
    persist(true);
    fileUnwritten(now);
    if (!unwrittenLook && !writeCode) unwrittenLook = schedule(() => { unwrittenLook = null; fileUnwritten(); if (unwrittenAsk) { unwrittenLong = true; noteLedgerStuck(); } }, UNWRITTEN_LOOK_MS);
  }
  function fileUnwritten(now = Date.now()) {
    const a = unwrittenAsk;
    if (!a || closing || heldBy || !(writeCode || now - a.at >= UNWRITTEN_LOOK_MS) || now - (Number(state.notices[UNWRITTEN_SIG]) || 0) <= REFUSE_INBOX_MS) return;
    const filed = fileInbox(A.refusalText(a.v, { sessionName: a.sessionName }),
      `The ledger data/spend-budget.json is not written (${writeCode || 'the storage has not answered'}): a turn started now could be lost from the count at a crash, so none starts until it is on disk. VibeSpace tries the write again by itself, and starts what still waits as soon as it is written. Turns you type are not affected.`,
      'high', noticeExpiry('refusal', now), A.refusalI18n(a.v, { sessionName: a.sessionName }), null, UNWRITTEN_ITEM, { sig: UNWRITTEN_SIG, at: now });
    unwrittenClose = true;
    if (filed) state.notices[UNWRITTEN_SIG] = now;   // written with the count itself: nothing lands before it does
  }
  function unwrittenOver() {
    unwrittenAsk = null; unwrittenLong = false;
    if (unwrittenLook) { try { unschedule(unwrittenLook); } catch { } unwrittenLook = null; }
    owedInbox.delete(UNWRITTEN_SIG);
    if (state.notices[UNWRITTEN_SIG]) { delete state.notices[UNWRITTEN_SIG]; persist(); }
    if (unwrittenClose && closeItems(UNWRITTEN_ITEM, "the spend ledger's unwritten notice")) unwrittenClose = false;
  }

  const limits = () => A.budgetLimits(ceilingOf || serverSetting);
  // B-225b R11 (the persistence holds): data/settings.json HELD — the caps are not known (every row reads its default): NOT NOW, a
  // refusal that uses nothing up, judged against the real caps at the lift (persistence's settingsAgain → noteLimitsWritten)
  const SETTINGS_HELD = Symbol.for('vibespace.settings-held');
  const settingsHeld = () => { try { const h = serverSetting(SETTINGS_HELD); return h && typeof h === 'object' && typeof h.kind === 'string' ? h : null; } catch { return null; } };   // ONLY the hold's own fact (a reader that answers every key is no hold)
  // (cure 3) its notice waits out the hold's SILENT rungs like the page's strip (a read that answers on its next try is no news), and
  // the LIFT resolves it: settingsAgain says the limits moved (noteLimitsWritten) — the item closed, its stamp cleared (a later hold
  // is told again), a notice still owed to For you's read dropped
  const SETTINGS_SIG = 'inbox|*|settings-unread';
  const settingsSilent = () => { const h = settingsHeld(); return !h || h.rung !== 'said'; };
  let offSettingsLift = null;
  const closeSettingsItem = () => { try { const ut = getUserTodos(); if (ut && typeof ut.idsWhere === 'function') for (const id of ut.idsWhere((i) => i && i.itemKey === SETTINGS_ITEM && i.status === 'open')) ut.setStatus(id, 'done', 'agent'); } catch { } };
  const watchSettingsLift = () => {
    if (offSettingsLift) return;
    offSettingsLift = onLimitsWritten(() => {
      if (settingsHeld()) return;
      const off = offSettingsLift; offSettingsLift = null; if (off) off();
      noteGateFree(['settings-unread']);   // B-ef83 unit 1: the settings' hold lifted
      owedInbox.delete(SETTINGS_SIG);
      if (state.notices[SETTINGS_SIG]) { delete state.notices[SETTINGS_SIG]; persist(); }
      let ut0 = null; try { ut0 = getUserTodos(); } catch { ut0 = null; }
      if (ut0 && typeof ut0.isHeldUnread === 'function' && ut0.isHeldUnread() && typeof ut0.whenRead === 'function') ut0.whenRead(closeSettingsItem, "the held settings' spending notice"); else closeSettingsItem();
    });
  };
  // B-0a33 (2) × B-3b0f: while the ledger cannot be read no wait can be judged — '*' = every waiting frame is held
  let loweredAt = {};   // row B-8c64: when a person last lowered each limit, by its field: what was lent before is above that one no longer on purpose
  const overCapNow = (now) => (heldBy ? [] : unreadable || settingsHeld() ? ['*'] : A.waitingOverCap(state, limits(), now, { loweredAt }));   // (B-225b: the settings HELD — no cap is known either: every waiting frame is held, none judged on the defaults)   // B-ef83: a process that does not keep the ledger judges no waiting frame (the keeper counted them) — none pulled
  const overagePolicy = () => (serverSetting('spend.allowOverageTurns') === true ? 'allow' : 'refuse');
  const ledgerFact = () => { if (heldBy) return heldBy.lockUnwritable ? { lockUnwritable: true, error: heldBy.lockUnwritable } : heldBy.lockUnreadable ? { lockUnreadable: true, error: heldBy.lockUnreadable } : { held: true, pid: heldBy.pid, host: heldBy.host, hostKind: hostKindOf(heldBy.host) }; if (unreadable) return { unreadable: true, error: unreadable.error }; const sh = settingsHeld(); return sh ? { settingsUnread: true, kind: sh.kind || null, code: sh.code || null } : { free: freeSlots(), code: writeCode }; };   // B-3b0f / B-ef83, handed to every layer (the batch too) · B-574d: nothing else holds — the slots the landed ledger still gives

  /** Retire the holds whose producer never came back. THE COUNT IS A CENSUS,
   *  not garbage collection: a hold that timed out is a site that authorized a
   *  spend and never said whether it happened — the shape a grep over the call
   *  sites cannot see, and the same kind of production counter as
   *  `chargesUnhinted`. scripts/test-spend-paths.mjs §5d drives all five
   *  producers and asserts it stays 0. */
  // 主开发 r13238 (1), lane lg-providers — A HOLD OUTLIVES ITS ENTRY: a producer whose settle of a hold can come later than this
  // TTL (the delivery ladder's entry a Codex load holds) names the holds it still owes, and the sweep RENEWS what a keeper names
  // instead of expiring it. No clock of its own: the guard judges its holds only when it is asked, and a keeper names a hold only
  // while its entry lives (an entry whose session left the live map is never named)
  const holdKeepers = [];
  function keepHoldsWhile(fn) { if (typeof fn === 'function') holdKeepers.push(fn); }
  function keptHolds(now) { const ids = []; for (const k of holdKeepers) { try { for (const id of k(now) || []) if (id) ids.push(String(id)); } catch { } } return ids; }
  /** B-574d: a hold is over and no turn ran — while the ledger on disk still lists holds as open it is written again (its debounce), so a
   *  kill hours later does not count a turn that was given back */
  function listedGone() { if (landed.holds.length || (made && made.holds.length)) persist(); }
  function sweepHolds(now) {
    if (!pending.length) return;
    { const kept = keptHolds(now); if (kept.length) pending = A.renewPending(pending, kept, now); }
    const { live, expired } = A.expirePending(pending, now);
    if (!expired.length) return;
    pending = live; listedGone();
    holdsExpired += expired.length;
    if (now - lastHoldLog > REFUSE_LOG_MS) {
      lastHoldLog = now;
      log(`[spend] ${expired.length} authorization hold(s) expired with no charge and no release (${holdsExpired} so far) — a producer authorized a turn and never said what happened`);
    }
    try { global.__vsEvent?.('spend-hold-expired', String(expired.length)); } catch { }
  }

  /** THE ONE READER of `cache.overage` / `cache.spend` (design §1.4: both had
   *  zero consumers). Everything that asks "is real money being spent on this
   *  account right now" — the authorizer, the pool's voluntary-target rule and
   *  the two panels — resolves through this. */
  // r3136 (主开发 r3146): a fact the reading cannot tell — the file could not be read (the door's mark), or after torn bytes the
  // fact is not stated again — is UNKNOWN BY NAME (`unread`): the authorizer refuses an unattended turn on it, never «no overage»
  const untold = (cache, fact) => !!(cache && typeof cache === 'object' && (cache.held === 'unread' || UW.restartUnknowns(cache).includes(fact)));
  function overageFor(key) {
    if (!key || !readCacheFor) return null;
    let cache = null;
    try { cache = readCacheFor(key); } catch { cache = null; }
    if (untold(cache, 'overage')) return { ...A.overageState(null), unread: true };
    return A.overageState(cache);
  }

  /** THE ONE READER of `cache.spendControlReached` — the third field the §1.4
   *  row names. It rides the same cache read and the same PURE module as
   *  `overageFor`, so the row's CLOSED verdict is true of all three fields
   *  rather than of two (r4: `grep -rn spendControlReached src/` used to
   *  return only its writer). */
  function spendControlFor(key) {
    if (!key || !readCacheFor) return null;
    let cache = null;
    try { cache = readCacheFor(key); } catch { cache = null; }
    if (untold(cache, 'spendControl')) return { ...A.spendControlState(null), unread: true };
    return A.spendControlState(cache);
  }
  // r3136: the accounts a «reading unread» notice was filed for — each closed when its reading tells again (a write lands, or the
  // file reads again): checked at each of those moments, only while one stands (a sync read of that account's file each)
  const readingHeld = new Set();
  let offReadingLift = null;
  const closeReadingItem = (k) => { try { const ut = getUserTodos(); if (ut && typeof ut.idsWhere === 'function') for (const id of ut.idsWhere((i) => i && i.itemKey === READING_ITEM + k && i.status === 'open')) ut.setStatus(id, 'done', 'agent'); } catch { } };
  const checkReadingLift = () => {
    for (const k of [...readingHeld]) {
      const o = overageFor(k), sc = spendControlFor(k);
      if ((o && o.unread) || (sc && sc.unread)) continue;
      readingHeld.delete(k);
      const sig = `inbox|${k}|reading-unread`;
      if (state.notices[sig]) { delete state.notices[sig]; persist(); }
      closeReadingItem(k);
    }
    if (!readingHeld.size && offReadingLift) { const off = offReadingLift; offReadingLift = null; off(); }
  };
  // r3285 (7): a write lifts only ITS account — the held accounts' files are read again at writes of a held account, never of any
  const heldByFile = (file) => { const b = path.basename(String(file || '')); for (const k of readingHeld) if (UW.cacheFileName(k) === b) return k; return null; };
  const watchReadingLift = (k) => {
    if (!k) return;
    readingHeld.add(k);
    if (offReadingLift) return;
    const a = UW.onUnreadLifted((k0) => { if (readingHeld.has(String(k0))) checkReadingLift(); }), b = UW.onWritten((file) => { if (heldByFile(file)) checkReadingLift(); });
    offReadingLift = () => { try { a(); } catch { } try { b(); } catch { } };
  };

  function credentialFor(key) {
    if (!key || !credentialStateOf) return null;
    try {
      const st = credentialStateOf(key);
      if (!st) return null;                                   // no reader / not an account key ⇒ unknown (P6)
      return { serves: st.usable === false ? 'no' : 'yes', state: st.state || null };
    } catch { return null; }
  }

  /** Resolve WHO pays. `identityHint` lets a caller that already resolved the
   *  slot (auto-resume re-resolves it after its pre-fire gate) hand the same
   *  object in instead of asking twice and getting two answers.
   *
   *  AUTHORIZE MAY RESOLVE; CHARGE MAY NOT (r4, reproduced). This is the ONE
   *  resolution — `authorize()` is entitled to make it, and the verdict then
   *  CARRIES it (`v.identity`) precisely so the charge can name the same slot.
   *  A `note()` with no name used to ask the question a second time, against
   *  state our own handlers are free to have moved in between: the delivery
   *  ladder deferred its charge by up to 120 s and debited an account that was
   *  never asked, while the authorized one — debited nothing — never reached
   *  its ceiling. It asks nothing now (B-54e3 c3a: chargedOn, below).
   *  `chargesUnhinted` counts that shape in PRODUCTION;
   *  scripts/test-spend-paths.mjs §5c drives all four producers and asserts it
   *  stays 0, which is the census a grep over five call sites cannot be. */
  function identityFor(session, identityHint) {
    if (identityHint && identityHint.key) return { key: String(identityHint.key), name: String(identityHint.name || identityHint.key) };
    if (!identityOf || !session) return null;
    try {
      const r = identityOf(session);
      if (!r) return null;
      if (typeof r === 'string') return { key: r, name: r };
      return r.key ? { key: String(r.key), name: String(r.name || r.key) } : null;
    } catch { return null; }
  }

  // B-44f3 (主开发 05:00Z, 2): a refusal's NOTICE while For you is held unread is OWED — the refusal stands (the gate decided, nothing
  // here waits on For you), the person reads why at the read: filed ONCE then (the newest words of its key), its cadence stamp the
  // refusal's own instant. At the read the seam with the «messages waiting» item is judged again over the READ list (the shape-C
  // seam: one owner item per stuck turn — that item speaks), and a notice whose expiry passed meanwhile is not filed. In memory: a
  // restart while held forgets it — the next refusal (it refuses again) files it as before
  const owedInbox = new Map();   // the notice's key (inboxSig) → { args, at, waitKey }
  let owedInboxAtRead = false;
  const waitItemOpen = (key) => { try { const ut = getUserTodos(); const sn = ut && typeof ut.snapshot === 'function' ? ut.snapshot() : null; return !!sn && (sn.open || []).some((i) => i && i.sessionKey === key && String(i.itemKey || '').startsWith('messages-waiting:')); } catch { return false; } };
  function fileOwedInbox() {
    owedInboxAtRead = false;
    let stamped = false;
    const t = Date.now();
    for (const [sig, o] of [...owedInbox]) {
      owedInbox.delete(sig);
      if (Number(o.args[3]) > 0 && Number(o.args[3]) <= t) continue;   // its expiry passed while held: the window it named is over
      if (o.waitKey && waitItemOpen(o.waitKey)) { if (!(Number(state.notices['held|' + sig]) > o.at)) { state.notices['held|' + sig] = o.at; stamped = true; log(`[spend-guard] at For you's read: the spending notice at ${o.waitKey} is not filed — its «messages waiting» item stands and speaks for that turn`); } continue; }   // the waiting item speaks (the live path's seam, its line said)
      if (fileInbox(...o.args) && !(Number(state.notices[sig]) > o.at)) { state.notices[sig] = o.at; stamped = true; }
    }
    if (stamped) persist();
  }
  function fileInbox(text, detail, urgency, expiresAt, i18n = null, about = null, itemKey = null, owe = null) {
    let userTodos = null;
    try { userTodos = getUserTodos(); } catch { userTodos = null; }
    if (!userTodos) return false;
    if (owe && owe.sig && typeof userTodos.isHeldUnread === 'function' && userTodos.isHeldUnread() && typeof userTodos.whenRead === 'function') {
      owedInbox.set(owe.sig, { args: [text, detail, urgency, expiresAt, i18n, about, itemKey], at: owe.at, waitKey: about && about.key ? about.key : null });
      if (!owedInboxAtRead) { owedInboxAtRead = true; userTodos.whenRead(fileOwedInbox, "a spend refusal's notice"); }
      return false;
    }
    // kind 'notice' (2.369.118): a spend ceiling is FOR THE USER'S INFORMATION —
    // it sits in the popup's own Notices section and never in the red badge
    // …and it dies with the window it is about (`expiresAt`, see NOTICE_TTL_MS)
    // `i18n` (lane owner-press-attended): the refusal as STRUCTURE — the client says the next free slot in the viewer's
    // zone from its epoch (A.refusalI18n), never a time string this hub rendered
    // B-0a33 round 1: `about` = the conversation waiting frames wait behind — the notice is filed under ITS key, so it opens it
    try { userTodos.add(about && about.key ? about.key : INBOX_KEY, { ...(i18n ? { i18n } : {}), ...(itemKey ? { itemKey } : {}), origin: 'spend', text: String(text).slice(0, 300), detail, urgency, by: 'agent', sessionName: 'Spending', kind: 'notice', expiresAt }); return true; }
    catch (e) {
      // the episode's item is asked again each minute while its add keeps throwing (a full list): its first failure is said, the rest
      // are the same episode (round w7yapjt1r) — every other notice says each failure, as before
      // B-ae8c unit 6 (主开发 r12575 (c)): the journal says the For-you store's failure by its code, else its class name — never its message
      // (and so do the two close lines, closeItemsNow and closeItems)
      if (itemKey !== UNLOCKED_ITEM || !unlockedFailSaid) log('[spend] could not file the inbox item: ' + ((e && (e.code || e.name)) || 'error'));
      if (itemKey === UNLOCKED_ITEM) unlockedFailSaid = true;
      return false;
    }
  }

  /** THE GATE. Every producer of a turn nobody typed calls this BEFORE it
   *  spends, and nothing else may decide. Returns the PURE verdict; the side
   *  effects of a refusal (journal + telemetry + inbox) happen here, once. */
  /** r3060 / r3088 / r3197: THE ACCOUNTS LIST UNREAD — the engine's fact (`listHeld`), asked; a throw is held (fail closed) */
  function heldNow() { if (typeof listHeld !== 'function') return null; try { return listHeld() || null; } catch { return { code: 'held-unknown' }; } }
  function heldFact() { const lh = heldNow(); return lh ? { accountsHeld: { code: lh.code || 'unread', at: Number(lh.at) || null } } : {}; }
  /** an identity-unknown refusal while the list is unread NAMES its cause (the engine named no identity: never a pool's own id as a
   *  fresh name whose counts start at zero); no counter of any real identity is touched */
  function heldWords(v) {
    if (!v || v.ok || v.why !== 'identity-unknown') return v;
    const f = heldFact();
    if (f.accountsHeld) { v.accountsHeld = f.accountsHeld; v.detail = 'the accounts list could not be read, so the account this turn would bill cannot be named — no turn nobody typed is spent until it reads'; delete v.detailJournal; }   // (its words name nobody: the journal reads them as they are)
    return v;
  }
  /** B-87fd item (1), THE POOL's OWN SETTING (主开发 r5525 (2), r5570 N1): the gate's fact, A FACT OF NOW computed by the engine at each ask
   *  (the pool reads «never», the conversation's member of this moment bills, it is not there by a person's pin) — never a mark: no gate
   *  reads the stop the card shows. A fact that cannot be computed is no fact. → boolean */
  /** B-87fd (3) (A), 主开发 r6434 (c): the engine's fact that this conversation has NO member → { pool } or null (a fact it cannot compute is none) */
  function noMemberFact(s) {
    try {
      const nm = typeof noMemberOf === 'function' && s ? (noMemberOf(s) || null) : null;
      // B-ae8c unit 2b (主开发 r12056 (2)): the pool BY ITS ID in the journal — the pooled row the conversation is on (the engine's fact reads
      // the same row, session._accountId); not enumerable: nothing the fact hands on, stores or returns moves. r12373 (3): said through
      // journalWordOf — the journal's ONE spelling of an account row
      if (nm && nm.poolId == null && s && s._accountId) { try { Object.defineProperty(nm, 'poolId', { value: journalWordOf(s._accountId) }); } catch { } }
      return nm;
    } catch { return null; }
  }
  /** B-b189 (主开发 r16615 / r16625): WHO PAYS CANNOT BE TOLD — the engine's fact: the conversation's pool link could not be read, or names
   *  nobody with no removal's mark. A fact that throws is «not known» too: this one closes (the no-member fact's error is no fact, for the
   *  road behind it then asked for an identity; here the road behind it IS the identity). `place` = whose link it is — the conversation's own,
   *  else the pool's: one notice, one journal line and one lift each. `places` = what lifts it: a conversation that FOLLOWS the default is
   *  lifted by the default's link, or by a link of its own that somebody gave it meanwhile (r16772 (C1): the pick its words name).
   *  `reason`, `byHand`: a person's press is not held by what a running program holds unsaid (主开发 r18003): it goes as ever.
   *  → { cause, code, own, poolId, pool, place, places, sid, follower, journalPool } or null */
  function payerUnknownFact(s, reason = null, byHand = false) {
    if (typeof payerUnknownOf !== 'function' || !s) return null;
    let u = null; try { u = payerUnknownOf(s, { holder: !pressed(reason, byHand) }) || null; } catch (e) { u = { cause: 'unread', code: (e && e.code) || null, own: false, poolId: s._accountId || null, pool: 'the pool' }; }
    if (!u) return null;
    const poolId = String(u.poolId || '?'), wid = s._webuiId ? String(s._webuiId) : null, sid = u.own ? wid : null, follower = sid ? null : wid;
    const place = sid ? `${poolId}/${sid}` : poolId;
    return { ...u, poolId, sid, follower, place, places: follower ? [poolId, `${poolId}/${follower}`] : [place], journalPool: journalWordOf(poolId) };
  }
  // …AND ITS LIFT: while a refusal of a place stands, its link is asked every PAYER_LOOK_MS off the loop (deps.payerAnswers), the places one
  // after another, at most PAYER_READS_OUT reads out at once (each holds a thread of the process's pool while its disk hangs). A read that does
  // not return within PAYER_READ_MS is left and its late answer is not used; its place is not asked again before it returns. It counts as out for
  // PAYER_LEFT_MS more, then the next place is asked beside it (r16772 (C5): two that hang for good never end the looks at the others) — up to
  // PAYER_OUT_MAX never-returned ones in all, a quarter of the process's 32 threads: past that none is asked until one returns.
  // The place answers: its notice is closed and may be filed anew, and what is owed to it is asked again, ONCE (noteGateFree with its place).
  // A conversation that follows a pool's default is watched beside it (`of`: the pool): a link of ITS OWN that reads lifts it alone, and the
  // pool's notice closes when nobody waits for its link any more. Nothing stands: no timer
  // …and one whose conversation runs no more, look after look (PAYER_GONE_LOOKS: five minutes, in which a restart brings it back), is waited for no
  // longer: what it was owed is asked that once and ends by its own word, and the pool's notice stands for it no more (r16942)
  const PAYER_LOOK_MS = 30 * 1000, PAYER_READ_MS = 5000, PAYER_READS_OUT = 2, PAYER_LEFT_MS = 5 * 60 * 1000, PAYER_OUT_MAX = 8, PAYER_GONE_LOOKS = 10;
  const payerHeld = new Map();   // place → { poolId, sid, cid, cidAt: the conversation of an own link and when it was called so, of, out, who: the conversations that follow it and wait, more: something else waits for it too, cause: of the last refusal }
  let payerTimer = null, payerOut = 0, payerNotBack = 0;
  const payerFreed = new Map();   // place → when its lift was said (payerWaitedFor); one older than five minutes goes at the next lift
  const payerSig = (place) => `inbox|${place}|payer-unknown`;
  /** what a conversation is called now that was called `cid` at `at` (row B-8893: a resume may give it another id). `behind`: dated behind every
   *  change of that id the list knows, whatever the clock did since. A list that does not say: the id as it was, `at` */
  const namedAs = (cid, at, behind = false) => { let x = null; try { x = (namesNow([{ id: cid, at, ...(behind ? { behind: true } : {}) }]) || [])[0]; } catch { x = null; } return x && x.id ? x : { id: cid, at }; };
  const holdPlace = (place, poolId, sid, of, cid = null) => { const p = payerHeld.get(place) || { poolId, sid, of, out: false, who: new Set(), more: false }; if (!of) p.of = null; if (cid) { p.cid = cid; p.cidAt = namedAs(cid, Date.now(), true).at; } payerHeld.set(place, p); return p; };   // refused for its own link: its own from here on
  function watchPayerLift(u) {
    if (typeof payerAnswers !== 'function') return;
    const p = holdPlace(u.place, u.poolId, u.sid || null, null, u.sid ? u.cid : null); if (u.cause) p.cause = u.cause;
    if (u.sid) waitsNoMore(u.poolId, u.place);   // refused for its OWN link now: it follows the pool's default no more
    if (u.follower) { const own = `${u.poolId}/${u.follower}`; p.who.add(own); if (!payerHeld.has(own)) holdPlace(own, u.poolId, u.follower, u.place, u.cid); } else p.more = true;
    armPayerLook();
  }
  function armPayerLook() { if (!payerTimer && payerHeld.size) payerTimer = schedule(() => { payerTimer = null; lookAtPayers(); }, PAYER_LOOK_MS); }
  function lookAtPayers() {
    const queue = [...payerHeld].filter(([, p]) => !p.out).sort(([, a], [, b]) => (a.of ? 1 : 0) - (b.of ? 1 : 0));   // the refused links first, then the own links of those that follow a default
    const lane = async () => {
      while (queue.length && payerOut < PAYER_READS_OUT && payerNotBack < PAYER_OUT_MAX) {
        const [place, p] = queue.shift();
        if (p.out || payerHeld.get(place) !== p) continue;
        p.out = true; payerOut++; payerNotBack++;
        let late = null, left = null, counts = true;
        const ends = () => { if (counts) { counts = false; payerOut--; } };   // it stops counting once: at its return, or PAYER_LEFT_MS after it was left
        const ask = Promise.resolve().then(() => payerAnswers(p.poolId, p.sid, { own: !!p.of, cid: p.cid ? namedAs(p.cid, p.cidAt).id : null, cause: p.cause || null })).catch(() => false).then((x) => { p.out = false; payerNotBack--; ends(); try { unschedule(left); } catch { } p.gone = x === 'gone' ? (p.gone || 0) + 1 : 0; return x === true || (p.gone >= PAYER_GONE_LOOKS ? 'gone' : false); });
        const ok = await Promise.race([ask, new Promise((r) => { late = schedule(() => { left = schedule(ends, PAYER_LEFT_MS); r(false); }, PAYER_READ_MS); })]);
        try { unschedule(late); } catch { }
        if (ok && payerHeld.get(place) === p) payerLifted(place, ok === 'gone');
      }
    };
    for (let i = payerOut; i < PAYER_READS_OUT; i++) lane().catch(() => { });
    armPayerLook();
  }
  function payerLifted(place, gone = false) {
    const p = payerHeld.get(place);
    endPlace(place);
    if (p && p.sid) waitsNoMore(p.poolId, place);
    for (const [k, q] of [...payerHeld]) if (q.of === place) payerHeld.delete(k);   // the pool's own link reads: its followers with it
    if (!payerHeld.size && payerTimer) { try { unschedule(payerTimer); } catch { } payerTimer = null; }   // the last one: no look left armed
    const what = place.split('/').map((x) => journalWordOf(x)).join('/');
    log(gone ? `[spend] a conversation that waited for its pool's link runs no more (${what}) — nothing is looked at for it any longer; what it was owed is asked once, and ends there`
      : `[spend] who pays can be told again (${what}) — what waited for it is asked again, once`);
    const at = Date.now();
    for (const [k, t] of payerFreed) if (at - t > PAYER_LEFT_MS) payerFreed.delete(k);
    payerFreed.set(place, at);
    noteGateFree(['payer-unknown'], at, [place]);
  }
  /** a producer's mark, set some loop turns after its refusal, waits for these places (noteGateWait): one that was lifted meanwhile is said again, for this mark */
  function payerWaitedFor(places) { const gone = [].concat(places || []).filter((p) => payerFreed.has(p) && !payerHeld.has(p)); if (gone.length) noteGateFree(['payer-unknown'], Date.now(), gone); }
  /** a conversation that followed the pool's default has an answer, or a refusal, of its own: nobody left who waits for the default ⇒ its place ends */
  function waitsNoMore(pool, own) { const q = payerHeld.get(pool); if (q && q.who.delete(own) && !q.who.size && !q.more) endPlace(pool); }
  /** a place is waited for no more: its look ends, its notice is closed and may be filed anew */
  function endPlace(place) {
    payerHeld.delete(place);
    const sig = payerSig(place);
    owedInbox.delete(sig);
    if (state.notices[sig]) { delete state.notices[sig]; persist(); }
    closeItems(PAYER_ITEM + place);
  }
  /** a notice the process before this one filed: its lift is this process's to find — whatever its age (its mark goes at the lift, or with
   *  the record's day), and wherever this process first has the record: at its start, where it takes the lock another process held, where the record
   *  reads again (r16772 (C6)) */
  function watchFiledPlaces() {
    for (const sig of Object.keys(state.notices || {})) {
      const m = /^inbox\|(.+)\|payer-unknown$/.exec(sig);
      if (m && !payerHeld.has(m[1])) { const [poolId, sid = null] = m[1].split('/'); watchPayerLift({ place: m[1], poolId, sid }); }
    }
  }
  watchFiledPlaces();
  // B-54e3 c3a (主开发 r16118): THE FACTS OF ONE TURN — whom it bills, whether that account may, whether it would bill beyond its plan — in the one
  // order they were always asked in. For a turn nobody typed they are ONE LOOK on what the hub knows (deps.onPicture: src/known-picture.js): no disk, no
  // effect, each answer at most 120 s old. What such a look did not know is no answer: the turn is refused by that name ('picture-old') and the
  // keepers read again. NOT looked: a person's press and an undeclared reason (as ever), and a question that NO keeper keeps — it would wait for a landing
  // that cannot come: the facts are asked as ever then, and the journal says so once
  function factsOf({ reason, session, identityHint, owed, byHand, place, inLine, waitsAs = reason }) {
    // B-b189: asked before the identity (an earlier one handed in is not passed under a link that cannot be told now) — but for the pool's
    // restart, judged under the member it HANDS, as below
    const pu = (reason === 'pool-restart' || reason === 'pool-restart-press') && identityHint && identityHint.key ? null : payerUnknownFact(session, reason, byHand);
    if (pu) pu.waits = A.payerWaits(waitsAs, owed, pu.cause);   // …and what becomes of it (r16772 (C4)): `owed` = its sender parks it for the lift
    const identity = pu ? null : identityFor(session, identityHint), key = identity && identity.key;
    return { pu, identity, key, overage: overageFor(key), credential: credentialFor(key), spendControl: spendControlFor(key),
      noMember: (reason === 'pool-restart' || reason === 'pool-restart-press') && identityHint && identityHint.key ? null : noMemberFact(session),   // B-ca30 (r13566): the pressed restart is the same restart — the same exception. B-87fd (3) (A): refused by name before any identity is asked — EXCEPT the pool's restart, judged under the member it HANDS: the landing member of that moment (r6716 / r6721: the move's target, else the conversation's live link; its resume is carried there). Nothing lands ⇒ the restart is never asked here: it waits by name before the guard (r6742)
      poolWaits: waitsAsked(reason) && poolWaitsOf(session, identity),   // B-87fd (1), the pool's own setting (r5584 P2): of the member named above, after its reading and sign-in were read — no other file
      next: inLine || goesInLine(reason) ? nextFact(key, place) : null,   // M4: what this turn waits for behind the last yes on that account (the rest of a person's press too, proven or not: one after another, 主开发 r18788)
    };
  }
  const UNKEPT = new Set(['no-keeper', 'not-kept']);
  const unkeptSaid = new Set();
  /** → { f: the facts, lacks: what of them is not known (null: all of it is) }. A link the disk REFUSED keeps its own word: who pays cannot be told
   *  ('payer-unknown', with that code and that lift) */
  function lookAt(facts) {
    const r = onPicture(facts); if (!r) return null;
    const none = r.missing.find((m) => UNKEPT.has(m.why));
    if (none) { const k = `${none.what} ${none.why}`; if (!unkeptSaid.has(k)) { unkeptSaid.add(k); log(`[spend] a look before a turn nobody typed asked for what nobody keeps (${k}): asked of the disk as before`); } return null; }
    const refused = r.value && r.value.pu ? r.missing.find((m) => m.what === 'link' && m.why === 'unread' && m.code) : null;
    if (refused) return { f: { ...r.value, pu: { ...r.value.pu, cause: 'unread', code: refused.code } }, lacks: null };
    return { f: r.value, lacks: r.missing.length ? r.missing : null };
  }
  /** …AND FOR WHO ASKS BEFORE THE GUARD DOES (主开发 r16118 M2): an asker names the account it is about to bill one line ahead of authorize. Its question is
   *  the same kind of look → { value, missing: what of it is not known (null: all of it is), again: the question }. Its ANSWER is handed to authorize as
   *  `identity` ({ key, name, missing, again }): with nothing missing it is that name; else the guard's own look asks `again` too, so the turn is refused by
   *  what EITHER missed and its lift waits for both. Where nobody looks (an engine built alone, a question no keeper keeps) it is asked of the disk, as ever */
  function looked(ask) {
    const r = typeof onPicture === 'function' ? lookAt(ask) : null;
    return r ? { value: r.f, missing: r.lacks, again: ask } : { value: ask(), missing: null, again: null };
  }
  /** A PERSON PRESSED: the reason's own row says so (`attended`), or the place where they did hands `byHand` — for a reason that a clock uses too (a restart,
   *  a stored credit). `owed` never says it: it is the word for what becomes of a refused turn, and an agent's draft sent by policy says «press» there too
   *  (sent anew), pressed by nobody (主开发 r18187) */
  const pressed = (reason, byHand) => byHand === true || !!(reason && Object.prototype.hasOwnProperty.call(A.SPEND_REASONS, reason) && A.SPEND_REASONS[reason].attended === true);
  const looksFor = (reason, byHand) => typeof onPicture === 'function' && waitsAsked(reason) && !pressed(reason, byHand);
  // M4 (主开发 r16118 (A)): ONE AT A TIME ON ONE ACCOUNT, by construction. A yes stands on a picture up to 120 s old, so two yeses on ONE picture would let every waiting
  // conversation of an account that has just turned to paid usage out at once. So after a yes the next one on that account needs (1) its reading and its sign-in read
  // AFTER that yes (the read began after it; the hub's own write of a reading is no read), and (2) that turn's first word: its limits stated by its harness, or its end
  // (turnSpoke), or that it never became a turn (release) — FIRST_WORD_MS at the most. What waits here waits quietly ('picture-next': no item, no word to a sender) and
  // in line: the lifted one has PICTURE_LOOK_MS to ask before the next one is let go.
  // NOT HELD BY IT: a person's press (the rest of a press of many stands in it, `inLine`); the same conversation while its own turn is out (its next message joins that turn, or waits behind it); what names no account of
  // this hub (NO_ACCOUNT); the press of a stored reset credit, which starts no turn, costs none and is passed over where it would have to wait (goesInLine: no yes of its either). A probe (`hold: false`) is judged by it and is no yes. In memory alone: a start reads every account anew before its first yes, and which
  // turns went is on disk before they go (B-574d: `issued`), so a kill forgets the word of one turn an account and the count of none
  const FIRST_WORD_MS = 60 * 1000;
  // B-574d U2b (N4, 主开发 r16135 / r16139 / r18262): AN ACCOUNT NOBODY HAS PROVEN SINCE A KILL OF THE HUB (src/readings-proof.js: its newest reading may be lost, and «paid
  // overage in use» with it). The same line, one turn at a time, but what lifts it is less: the turn's END lets ONE more go, alone again, and so do ten minutes; a report
  // that is silent on overage lifts nothing. The word that STATES overage, from any turn of this hub, takes the account off the list and lets the others go at the line's own pace
  const PROVE_MS = 10 * 60 * 1000;
  const unproven = new Map(), provenHooks = new Set(), unprovenWaits = new Set(), takenHooks = new Set();   // account → why: 'ended' (its newest reading may be lost) · 'record' (this start's record has not landed: src/server/readings-mark.js) · `unprovenWaits`: those of them a turn has waited for
  /** the rows of the account's own sign-in (the machine's login and the same one in a pool are one payer): their turns stand in one line */
  const lineOf = (key) => { let l = null; try { l = typeof twinsOf === 'function' ? twinsOf(key) : null; } catch { l = null; } return Array.isArray(l) && l.includes(key) ? l : [key]; };
  /** the account not proven yet that `key` stands in one line with, itself first · null: it is held by none */
  const heldAs = (key) => (!key || !unproven.size ? null : unproven.has(key) ? key : lineOf(key).find((k) => unproven.has(k)) || null);
  const wordMs = (key) => (heldAs(key) ? PROVE_MS : FIRST_WORD_MS);
  /** …AND WHO RUNS THERE WITHOUT A YES OF THIS HUB'S: a turn that this start found running, one that a person typed, one that a pool moved there, the next of a
   *  conversation's own queue. Whoever waits for them does so ten minutes at the most, by ITS OWN wait (`waitedIn`): their turns may overlap for hours.
   *  Whom each of them bills is a look of its own: one that the hub cannot tell counts as there, and is read; the facts of the turn that asks are not short of it.
   *  → [{ names, lacks: what is not known of it }] */
  function running(key) {
    let all = []; try { all = typeof turnsNow === 'function' ? turnsNow() : []; } catch { all = []; }
    const line = new Set(lineOf(key)), there = [];
    for (const s of all) {
      const names = namesOf(s); if (!names.size) continue;
      const r = RR.onPicture() ? onPicture(() => identityFor(s, null), { apart: true }) : { value: identityFor(s, null), missing: [] };
      if (r.missing.length || (r.value && line.has(r.value.key))) there.push({ names, lacks: r.missing.filter((m) => !UNKEPT.has(m.why)) });
    }
    return there;
  }
  /** → null: nobody but `mine` · { lacks } */
  function runsThere(key, mine, all = running(key)) { const others = all.filter((x) => !x.names.has(mine)); return others.length ? { lacks: others.flatMap((x) => x.lacks) } : null; }
  /** since when whoever asks from `place` stands in such a line: by its wait that stands, or by the one whose lift was said within the minute (that is why it asks).
   *  One that nobody kept, or that nobody asked for after its lift, is over: the next turn from there waits its own ten minutes */
  const standsFrom = (place) => { const w = pictureHeld.get(place), f = w ? null : pictureFreed.get(place); return (w ? w.from : f && Date.now() - f.at <= FIRST_WORD_MS ? f.from : null) || null; };
  const waitedIn = (place) => { const from = standsFrom(place); return from ? AGE.ageOf(from) : 0; };
  /** …it has its yes: its next wait is a new one */
  const waitedOut = (place) => { for (const m of [pictureHeld, pictureFreed]) { const w = m.get(place); if (w) w.from = null; } };
  /** the start's list (src/server/readings-mark.js): none of them is proven, and `why` · → how many are held */
  function prove(keys, why = 'ended') { for (const k of keys || []) if (k && !NO_ACCOUNT.test(k) && (why === 'ended' || !unproven.has(String(k)))) unproven.set(String(k), why); return unproven.size; }
  /** THE WORD THAT STATES OVERAGE, by the accounts its reading was booked to (never by the link as it stands then) */
  function overageStated(keys) {
    let any = false; for (const k of [].concat(keys || [])) if (unproven.delete(String(k))) any = true;
    if (!any) return false;
    lookSoon(); tellProven();
    return true;
  }
  const tellProven = () => { for (const k of unprovenWaits) if (!unproven.has(k)) unprovenWaits.delete(k); for (const fn of provenHooks) { try { fn(); } catch { } } };
  /** N9 (主开发 r18262): A PERSON'S PRESS OF MANY passes the ceilings and the named holds, not this line: on an account nobody has proven the first of them goes and the
   *  others wait their turn. `items` = [{ identity, session, sessionId }] in the press's order → those that wait (a turn is out there, or one of them goes before) */
  function laterOf(items) {
    const first = new Set(), there = new Map();   // the account → who runs there, asked once a call
    const out = (key, it) => { const mine = namesOf(it.session || null, it.sessionId); if (!there.has(key)) there.set(key, running(key));
      return lineOf(key).some((k) => (lastYes.get(k) || []).some((y) => isOut(y, key) && !(y.turn && ofOne(y, mine)))) || !!runsThere(key, String((it.session && it.session._webuiId) || it.sessionId || ''), there.get(key)); };
    return items.filter((it) => { const k = heldAs(it.identity.key); if (!k) return false; if (lineOf(k).some((x) => first.has(x)) || out(k, it)) return true; first.add(k); return false; });
  }
  /** …asked for one conversation of a press that wakes many (a connection's approval, 主开发 r18702): would it have to wait there now */
  const linesUp = (session) => { if (!unproven.size || !session) return false; const identity = identityFor(session, null); return !!(identity && identity.key) && laterOf([{ identity, session }]).length > 0; };
  /** THE PERSON'S WORD for that whole line («Let them go on now», 主开发 r18702): the account goes at the common pace from here on, though nobody knows of it what its program has not said → was it held */
  const letGoOn = (key) => overageStated(lineOf(String(key)));
  const goesInLine = (reason) => waitsAsked(reason) && reason !== 'codex-reset-credit' && reason !== 'conversation-name';   // (a name is asked for behind a turn that went well there: it proves no account, and nothing waits behind it)
  const NO_ACCOUNT = /^(?:automation:|team:|host:|__unattributed__$|__no-identity__$)/;   // the key an automation is billed under, the team a member is opened for (row B-5418), the buckets of a conversation another machine runs
  const lastYes = new Map();    // account → [{ mark: when, on two clocks (src/kept-age.js), hold, who: its conversation's names, turn: false = this yes starts none, spoke, brief: a minute is all it counts, minted: a press's, whose turn is not sent yet }], the newest last: a conversation may have two out (its next message, a retry), and one of them given back says nothing for the other
  const isOut = (y, key) => !y.spoke && AGE.ageOf(y.mark) < (y.brief ? FIRST_WORD_MS : wordMs(key));   // the turn of that yes has not said its word yet, and its time is not over
  const ofOne = (y, names) => [...y.who].some((n) => names.has(n));
  const READ_AFTER_MS = 2;      // a read counts as begun after a yes when it began this much after it: the wall clock's own step is one
  const goesNext = new Map();   // account → { who: the place whose wait was lifted, mark }
  const whoseWait = (place) => String(place || '').split('/')[0];
  const namesOf = (session, ...ids) => new Set([session && session._webuiId, session && session.claudeSessionId, session && session.backendSessionId, ...ids].filter(Boolean).map(String));
  /** → null: nothing before it to wait for · { lacks }: it waits, and `lacks` of the account are older than the last yes (none: that turn has not said its word) */
  function nextFact(key, place) {
    if (!key || NO_ACCOUNT.test(key) || !RR.onPicture()) return null;   // no look runs: asked of the disk, as ever
    const first = goesNext.get(key), as = heldAs(key), held = !!as, mine = whoseWait(place).slice(5), own = lastYes.get(key) || [], y = own[own.length - 1], ys = held ? lineOf(key).flatMap((k) => lastYes.get(k) || []) : own, out = ys.filter((x) => isOut(x, key));
    if (first && first.who !== whoseWait(place) && AGE.ageOf(first.mark) < PICTURE_LOOK_MS) return { lacks: [], unproven: held, why: unproven.get(as) };
    const there = held && !out.length && waitedIn(place) < PROVE_MS ? runsThere(key, mine) : null; if (there) return { lacks: there.lacks, unproven: true, why: unproven.get(as) };
    if (!y && !out.length) return null;
    if (out.length) return out.every((x) => x.turn && x.who.has(mine)) ? null : { lacks: [], unproven: held, why: unproven.get(as) };
    const r = onPicture(() => { overageFor(key); credentialFor(key); }, { mostMs: AGE.ageOf(y.mark) - READ_AFTER_MS }), lacks = r ? r.missing.filter((m) => !UNKEPT.has(m.why)) : [];
    return lacks.length ? { lacks, unproven: held, why: unproven.get(as) } : null;
  }
  const mintedOf = (key, names) => (lastYes.get(key) || []).find((y) => y.minted && !y.spoke && ofOne(y, names)) || null;
  function saidYes({ key, hold, reason, names, minted = false }) {
    goesNext.delete(key);
    for (const [k, ys] of lastYes) { const young = ys.filter((y) => AGE.ageOf(y.mark) <= Math.max(KNOWN_MOST_MS, heldAs(k) ? PROVE_MS : 0)); if (young.length) lastYes.set(k, young); else lastYes.delete(k); }   // every picture that still counts is younger than those that go
    if (!NO_ACCOUNT.test(key)) lastYes.set(key, [...(lastYes.get(key) || []), { mark: AGE.stamp(), hold, who: names, turn: A.SPEND_REASONS[reason].turn !== false, spoke: false, brief: minted, minted }]);
  }
  /** the yes of a turn a person's press started or will start: it is out from here, not from its delivery, for its record is on its way to the disk first. Given back, it was none (yesOver); asked twice,
   *  one; sent by nobody, gone in a minute → its hold */
  function pressYes({ key, reason, names }) {
    const had = mintedOf(key, names); if (had) { had.mark = AGE.stamp(); return had.hold; }
    const hold = `p${++holdSeq}-${myToken}`; saidYes({ key, hold, reason, names, minted: true }); return hold;
  }
  /** a lifted conversation has asked, and goes not on that account now: the next one is let go */
  function hasAsked(place) { let any = false; for (const [k, f] of goesNext) if (f.who === whoseWait(place)) { goesNext.delete(k); any = true; } if (any) lookSoon(); }
  /** a yes whose turn never came (given back), or that starts none (a restart: done when counted) has no word to wait for */
  function yesOver(hold, givenBack) { for (const y of [...lastYes.values()].flat()) if (hold && y.hold === hold && !y.spoke && (givenBack || !y.turn)) { y.spoke = true; lookSoon(); } }
  /** THE FIRST WORD of a turn: its harness stated its limits (`ended: false`), or it ended — told by whoever reads that off the harness's own row (usage-pool-engine.js). Limits
   *  alone say nothing for an account that waits to be proven */
  function turnSpoke(session, { ended = true } = {}) {
    const names = namesOf(session); if (ended && unproven.size) lookSoon();   // …a turn no yes of this hub let go may have been waited for (runsThere)
    for (const [k, ys] of lastYes) {
      const held = !!heldAs(k), its = ys.filter((y) => !y.spoke && (ended || !held) && ofOne(y, names)); if (!its.length) continue;
      lookSoon();
      if (!held) { for (const y of its) y.spoke = true; continue; }
      its[0].spoke = true; for (const y of its.slice(1)) Object.assign(y, { brief: true, mark: AGE.stamp() });   // one end is one turn: the next of that conversation's queue has its own. It begins within the minute and is seen running then (runsThere), or it went along with this one
    }
  }
  /** MAY A TURN STILL GO ON A YES GIVEN BEFORE (a parked message tried again, with the hold of its first try)? Only while it is the newest on its account, its turn has said
   *  nothing and a first word's time is not over (nobody else was let go meanwhile), and the hub knows that this account is the one it would bill now. Else its holder gives it back and asks anew.
   *  Its turn begins with this try, so its minute begins anew: who waits behind it waits for the turn that goes, not for the one that did not.
   *  `fresh`: the yes of this very try, asked once more behind a wait for the disk — of it the account alone is asked; one that stands in no line here has none to compare,
   *  nor has a conversation this hub runs no session of (its inbox answers still: its yes says who pays), nor a question nobody keeps (its yes was asked of the disk) */
  function yesStands({ hold, session = null, fresh = false } = {}) {
    if (typeof onPicture !== 'function') return true;   // nobody looks here: a hold is good for its own time, as ever
    if (fresh && !session) return true;
    for (const [key, ys] of lastYes) {
      const y = fresh ? ys.find((x) => x.hold === hold) : ys[ys.length - 1]; if (!y || y.hold !== hold) continue;
      if (!fresh && !isOut(y, key)) return false;
      const r = lookAt(() => ({ pu: payerUnknownFact(session), key: (identityFor(session, null) || {}).key || null }));
      const stands = r ? !r.lacks && !r.f.pu && r.f.key === key : fresh;
      if (stands && !y.spoke) y.mark = AGE.stamp();
      return stands;
    }
    return fresh;
  }
  let looksSoon = false;
  /** …behind what the same run of the loop still writes (a reading, a limit) */
  function lookSoon() { if (looksSoon || !pictureHeld.size || closing) return; looksSoon = true; queueMicrotask(() => { looksSoon = false; if (pictureHeld.size && !closing) lookAtPictures(false); }); }
  // …AND ITS LIFT: while a conversation's turn waits, the SAME look is run again every PICTURE_LOOK_MS (memory alone) and at each landing its refusal
  // asked for; it finds all it needs ⇒ what waits for that conversation is asked again, ONCE: two keepers that land apart are one lift, at the
  // second. The keepers are asked again at each look that still misses. Its notice is filed only when a turn has waited PICTURE_SAID_MS (after a start the
  // first landings are a second away), and closed when none waits. Nothing waits: no timer.
  // WHOSE WAIT IT IS IS SAID BY WHOEVER WAITS (noteGateWait): a turn that somebody keeps for its lift (`kept`), or waits for in its own call (`waits`: whenItLifts, until it gives
  // up). A refusal that nobody keeps (a nudge that is dropped, a jump, a delivery whose words went to the stash) holds no place in the line, and is looked for no more after two looks
  const PICTURE_LOOK_MS = 5000, PICTURE_SAID_MS = 60 * 1000, PICTURE_FREED_MS = 5 * 60 * 1000;
  const pictureHeld = new Map();    // place → { place, facts, lacks, old: what it needs is not known (false: it waits for the turn before it), v, sessionName, since: when it became so, told: it waits long, and that was said, from: since when it stands in the line of an account not proven yet (waitedIn), kept / waits: somebody keeps it, how many wait for it in their own call, over: its conversation ran and ended since }; in the order they came
  const pictureFreed = new Map();   // place → { at: when its lift was said (pictureWaitedFor), from: as its wait had it (null: nobody kept it) }
  let pictureTimer = null;
  const pictureSig = 'inbox|*|picture-old';
  /** whose wait it is: the conversation's, under the account it names (handed in: a restart's), by a word that says nobody's name */
  const picturePlace = ({ session, cid, identityHint, reason }) => `look:${(session && session._webuiId) || cid || reason}${identityHint ? '/' + require('crypto').createHash('sha1').update(String(identityHint.key || ` ${reason}`)).digest('hex').slice(0, 12) : ''}`;   // …one that could not be named yet by what asks: a restart and a continue of one conversation wait each for its own
  const pictureToRead = new Map(); let pictureReads = false;   // what is missed while an ask of the keepers is out rides the next one: one look at its landing, however many turns wait
  function askKeepers(lacks) {
    if (typeof readPicture !== 'function' || closing) return;
    for (const m of lacks) pictureToRead.set(`${m.what} ${m.key}`, m);
    if (pictureReads || !pictureToRead.size) return;
    pictureReads = true; let late = null;
    const asked = Promise.resolve().then(() => { const all = [...pictureToRead.values()]; pictureToRead.clear(); return readPicture(all); }).catch(() => null);
    Promise.race([asked, new Promise((r) => { late = schedule(r, PICTURE_LOOK_MS); })]).then(() => { try { unschedule(late); } catch { } pictureReads = false; if (pictureHeld.size) lookAtPictures(false); if (!pictureHeld.size) pictureToRead.clear(); askKeepers([]); });
  }
  function watchPicture(place, held) {
    const was = pictureHeld.get(place), from = standsFrom(place) || (held.unproven ? AGE.stamp() : null), ran = !!held.session && typeof runs === 'function' && runs(held.session);
    pictureHeld.set(place, { kept: !!was && was.kept, waits: was ? was.waits : 0, looks: 0, over: () => ran && !runs(held.session), ...held, place, since: was && was.old === held.old ? was.since : held.since, told: !!was && was.told, from });
    askKeepers(held.lacks);
    armPictureLook();
  }
  function armPictureLook() { if (!pictureTimer && pictureHeld.size && !closing) pictureTimer = schedule(() => { pictureTimer = null; lookAtPictures(true); armPictureLook(); }, PICTURE_LOOK_MS); }
  /** what a look still waits for: what is not known, or the turn before it on its account; null: nothing */
  const waitsOn = (r) => (!r ? null : r.lacks ? { lacks: r.lacks, old: true } : r.f && r.f.next ? { lacks: r.f.next.lacks, old: false, unproven: r.f.next.unproven ? heldAs(r.f.key) : null } : null);
  const oldWaits = () => [...pictureHeld.values()].some((p) => p.old);
  function lookAtPictures(beat) {
    const now = Date.now(), still = [], newly = []; let named = false;
    for (const [place, p] of [...pictureHeld]) {
      if (p.over()) { pictureLifted(place, now); continue; }   // its conversation ended: whoever keeps the turn asks by the road of an ended one, or drops it
      if (beat && !p.kept && !p.waits && ++p.looks > 1) { pictureHeld.delete(place); pictureFreed.set(place, { at: now, from: null }); continue; }   // nobody keeps it (one who says so later is told at once: pictureWaitedFor)
      let r = null; try { r = lookAt(p.facts); } catch { r = null; }   // it cannot be looked at any more: asked again by its own road
      const w = waitsOn(r); if (!w) { pictureLifted(place, now, r && r.f ? r.f.key : null); continue; }
      newly.push(...w.lacks.filter((m) => !p.lacks.some((x) => x.what === m.what && x.key === m.key)));   // a reading is asked for once its sign-in is known, an account once the turn before it has answered: at once, not five seconds on
      if (p.old !== w.old) { p.old = w.old; p.since = now; }
      if (w.unproven) { p.from = p.from || AGE.stamp(); if (!unprovenWaits.has(w.unproven)) { unprovenWaits.add(w.unproven); named = true; } }   // …one that was refused for a fact not known waits by the line from here on: it is named too
      p.lacks = w.lacks; still.push(p);
    }
    if (named) tellProven();
    if (!oldWaits()) endPictureNotice();
    if (!beat && newly.length) askKeepers(newly);
    if (!beat || !still.length) return;
    askKeepers(still.flatMap((p) => p.lacks));
    const long = still.filter((p) => p.old && now - p.since >= PICTURE_SAID_MS), untold = long.filter((p) => !p.told);
    if (long.length) sayPicture(long[0], now);
    if (untold.length) { for (const p of untold) p.told = true; noteLedgerStuck('picture-old', untold.map((p) => p.place)); }   // whoever told its people nothing of a wait of seconds tells them now
  }
  function pictureLifted(place, now, key = null) {
    const p = pictureHeld.get(place); pictureHeld.delete(place);
    if (key && p && (p.kept || p.waits > 0) && pictureHeld.size) goesNext.set(key, { who: whoseWait(place), mark: AGE.stamp() });   // whoever waits for the same account is let go behind it
    if (p && p.old && now - p.since >= PICTURE_SAID_MS) log(`[spend] what the hub knows of who pays is read again after ${Math.round((now - p.since) / 1000)} s — what waited for it is asked again, once`);
    for (const [k, f] of pictureFreed) if (now - f.at > PICTURE_FREED_MS) pictureFreed.delete(k);
    pictureFreed.set(place, { at: now, from: p ? p.from : null });
    if (!pictureHeld.size) {
      if (pictureTimer) { try { unschedule(pictureTimer); } catch { } pictureTimer = null; }
    }
    if (!oldWaits()) endPictureNotice();
    noteGateFree(A.PICTURE_WHYS, now, [place]);
  }
  /** a producer's mark, set some loop turns after its refusal: its lift may have been said meanwhile — said again, for this mark */
  function pictureWaitedFor(places, inCall) { for (const p of [].concat(places || [])) { const e = pictureHeld.get(p); if (e && inCall) e.waits++; else if (e) e.kept = true; } const gone = [].concat(places || []).filter((p) => pictureFreed.has(p) && !pictureHeld.has(p)); if (gone.length) noteGateFree(A.PICTURE_WHYS, Date.now(), gone); }
  function sayPicture(p, now) {
    if (now - (Number(state.notices[pictureSig]) || 0) <= REFUSE_INBOX_MS) return;
    const v = { ...p.v, why: 'picture-old', detail: A.pictureOldDetail(p.lacks, p.v.payerWaits) };   // …said of what it waits for now: it may have begun behind another turn
    if (fileInbox(A.refusalText(v, { sessionName: p.sessionName }), `Reason: ${v.reason}\nRefusal: ${v.why}\n${v.detail}. Nothing was counted. VibeSpace reads them again every few seconds, and what is kept for it is asked again once it has. If this stays, the disk that holds the data folder does not answer.\n\n`,
      'normal', noticeExpiry('refusal', now), A.refusalI18n(v, { sessionName: p.sessionName }), null, PICTURE_ITEM, { sig: pictureSig, at: now })) { state.notices[pictureSig] = now; persist(); }
  }
  function endPictureNotice() { owedInbox.delete(pictureSig); if (!state.notices[pictureSig]) return; delete state.notices[pictureSig]; persist(); closeItems(PICTURE_ITEM); }
  if (state.notices && state.notices[pictureSig]) schedule(() => { if (!oldWaits()) endPictureNotice(); }, PICTURE_SAID_MS);   // the process before this one filed it, and nothing waits here
  function poolWaitsOf(s, identity) { try { return typeof poolWaitsNow === 'function' && !!s && poolWaitsNow(s, identity || null) === true; } catch { return false; } }
  /** ON HOLD in its team (src/server/member-holds.js, the one keeper; a suite hands its own): of the conversation that is named, or of the session's → { id, until, how, … } | null. Asked for a turn nobody typed alone, and never where a person pressed (`byHand`: for a reason that a clock has too). `onHoldPlace`: whose lift such a refusal
   *  waits for, the hold's own name, which stays where the conversation's id changes */
  function onHoldFact(reason, session, cid, byHand = false) { if (!waitsAsked(reason) || pressed(reason, byHand) || !(session || cid)) return null; try { return (onHoldOf || require('./member-holds.js').heldNow)(session || null, cid || null) || null; } catch (e) { log(`[spend] whether a conversation is on hold could not be asked (${(e && (e.code || e.name)) || 'an error'}): taken as not held`); return null; } }
  const onHoldPlace = (h) => `hold:${h.id}`;
  /** WHAT A LAYER OF ITS TEAM SAYS OF ALL IN IT: as many at work as were set (src/server/team-at-once.js), its share of the day (src/server/team-day.js), each with its one keeper; a suite hands its own. `heldNow` → { place, … } | null: asked as a hold is, of a turn nobody typed alone */
  const atOnce = () => (teamLine ? teamLine() : require('./team-at-once.js').current()), dayShare = () => (teamShare ? teamShare() : teamLine ? null : require('./team-day.js').current()), payRight = () => (teamPaid ? teamPaid() : teamLine ? null : teamPayNow());   // (…and what it may spend on an account billed by use: src/server/team-pay.js, asked with the account that would be billed)
  function teamFact(keeper, what, reason, session, cid, byHand = false, acct = null) { const L = session || cid ? keeper() : null; if (!L || !waitsAsked(reason) || pressed(reason, byHand)) return null; try { return L.heldNow(session || null, cid || null, acct) || null; } catch (e) { log(`[spend] ${what} could not be asked (${(e && (e.code || e.name)) || 'an error'}): taken as room`); return null; } }
  /** …BUT OF REAL MONEY AN ERROR IS NO ROOM (主开发 r20152): what is billed by use, and what nobody can say that of, waits as what is not counted yet, and its keeper lets it go once it can be asked again (src/server/team-pay.js notAsked); a subscription goes as ever */
  function payFact(reason, session, cid, byHand = false, acct = null) { const L = session || cid ? payRight() : null; if (!L || !waitsAsked(reason) || pressed(reason, byHand)) return null; try { return L.heldNow(session || null, cid || null, acct) || null; } catch (e) { let held = { place: `pay:${cid || ''}`, is: 'unknown', most: null, all: false, gone: false }; try { held = L.notAsked(session || null, cid || null, acct); } catch { } log(`[spend] what it may spend by use could not be asked (${(e && (e.code || e.name)) || 'an error'}): ${held ? 'taken as not counted yet, and it waits' : 'it is not billed by use, and goes'}`); return held; } }
  /** r5584 P2: the fact is ASKED only where the verdict can read it — a declared turn nobody typed; never at a person's press (answered
   *  before it), never for a reason the verdict refuses unread */
  const waitsAsked = (reason) => !!(reason && Object.prototype.hasOwnProperty.call(A.SPEND_REASONS, reason) && A.SPEND_REASONS[reason].attended !== true);
  function authorize({ reason, session = null, sessionId = null, sessionName = null, cid = null, identity: identityHint = null, hold: takeHold = true, owed = false, byHand = false, inLine: later = false, packs = false, heldSince = null, now = Date.now() } = {}) {   // `packs` (row B-8c64): whoever asks keeps the words and asks again at the lift of a full limit (or by its own clock: P.asksByClock); `heldSince`: since when such a limit holds the words it asks for; `inLine` (N9): one of a press of many that is asked for later on, under the press's own reason: no ceiling and no named hold, its account's line alone
    const inLine = later === true && pressed(reason, false);   // …for a reason that a person's press selects, and no other
    if (resetNotice && now - lastNoticeTry > 60 * 1000) fileResetNotice(now);   // B-23c3: a reset's notice the store could not take at boot (tried once a minute at most)
    sweepHolds(now);
    const asker = identityHint && typeof identityHint.again === 'function' ? identityHint : null, unsaid = asker && asker.missing ? asker : null;   // M2: what its asker missed (looked, above) is missing here
    const whose = picturePlace({ session, cid, identityHint, reason });
    const waitsAs = inLine && reason === 'bulk-resume' ? 'auto-resume' : reason;   // what becomes of it when it is refused: the rest of «Resume all» is kept and asked again by the clock, as a timed continue is, never «do it again»
    const facts = (named = unsaid ? unsaid.again() : identityHint) => factsOf({ reason, session, identityHint: named, owed, byHand, place: whose, inLine, waitsAs });
    const { f, lacks } = (((inLine && typeof onPicture === 'function') || looksFor(reason, byHand)) && (lookAt(facts) || (unsaid && { f: null, lacks: unsaid.missing }))) || { f: facts(), lacks: null }, pu = lacks ? null : f.pu;
    const identity = lacks && lacks.some((m) => m.what === 'link') ? null : f && f.identity;   // B-54e3 c3a: under a link that is not known the account named is a guess
    const onHold = onHoldFact(reason, session, cid, byHand), teamPay = onHold ? null : payFact(reason, session, cid, byHand, identity && identity.key), teamDay = onHold || teamPay ? null : teamFact(dayShare, 'how much a team used today', reason, session, cid, byHand), teamBusy = onHold || teamPay || teamDay ? null : teamFact(atOnce, 'how many of a team are at work', reason, session, cid, byHand);
    const key = identity && identity.key;
    const inPacket = packs && !!cid && !!key && (P.standsInLine(reason) || A.isUrgent(reason));   // row B-8c64: whoever asks keeps the words, and this kind waits for a full limit (an urgent one for a limit of 0 alone). Any other is refused by it as ever: a lift that no row stands for would be said at once, again and again
    const v = A.authorizeUnattendedSpend({
      ...(lacks ? { pictureOld: { lacks, waits: A.payerWaits(waitsAs, owed) } } : { payerUnknown: pu, overage: f.overage, credential: f.credential, spendControl: f.spendControl, noMember: f.noMember, poolWaits: f.poolWaits, pictureNext: f.next ? { waits: A.payerWaits(waitsAs, owed), unproven: f.next.unproven === true, cause: f.next.why || null } : null }),
      reason, identity, state, limits: limits(), overagePolicy: overagePolicy(), onHold, teamBusy, teamDay, teamPay,
      pending, ledger: ledgerFact(), inLine, now,
      packet: inPacket ? () => packetOf(String(cid), key, now, heldSince) : null,   // row B-8c64
      journalWord: journalWordOf,   // B-ae8c unit 2b (r12056): the detail's journal twin says the account by its row's word
    });
    // r3060 / r3088: THE ACCOUNTS LIST UNREAD — the engine names NO identity (never a pool's own id as a fresh name whose counts
    // start at zero), so the authorizer refuses; the refusal NAMES its cause, and no counter of any real identity is touched
    heldWords(v);
    // AN "ALLOWED" ANSWER HOLDS ITS SLOT (r5). The caller carries `hold` back
    // to `note()` (it became a turn) or to `release()` (it did not); an answer
    // nobody carries back expires at A.RESERVE_TTL_MS and is counted.
    // A PROBE MUST NOT HOLD (r5, reproduced). `hold: false` asks whether this
    // spend WOULD be allowed without taking a slot for it. auto-resume asks the
    // ceiling TWICE per fire — once before its pre-fire gate, so a spent budget
    // stops us before we pay for the gate's quota probe, and once after, on the
    // identity the continue actually lands on. Measured with the real module at
    // cap 1/hour: with the first call reserving, the second refused its own
    // request and NOTHING ever fired. The charging call is the one that holds.
    // AN ATTENDED VERDICT HOLDS NOTHING (lane owner-press-attended): a person's press is never a slot of the ceiling —
    // `note()` turns it into the attended tally, never a stamp
    if (v.ok && v.attended) {
      if (!inLine || !takeHold) return v;
      const hold = key ? pressYes({ key, reason, names: namesOf(session, cid, sessionId) }) : null;
      waitedOut(whose); hasAsked(whose);
      return hold ? { ...v, hold } : v;
    }
    if (v.ok && key && takeHold) {
      if (cid && !v.urgent && (P.goesInPackets(reason) || !keptForCap(String(cid)))) leavesLine(String(cid));   // row B-8c64: its packet goes (a continue carries no words: what waits there keeps its place)
      const hold = letGo(identity, now, { c: P.printOf(convOf(session, cid)), loan: v.loan === true, free: v.urgent === true }); if (looksFor(reason, byHand) && goesInLine(reason)) saidYes({ key, hold, reason, names: namesOf(session, cid, sessionId) });
      waitedOut(whose); hasAsked(whose); if (session || cid) atOnce()?.went(session, cid, hold);
      return { ...v, hold };
    }
    if (v.ok) { if (inPacket) heardOf(String(cid), now); return v; }   // (asked whether it would go: its place stands till it does)
    if (v.why === 'team-busy' || v.why === 'team-day' || v.why === 'team-pay') { hasAsked(whose); const at = (teamPay || teamDay || teamBusy).place; if (teamPay || teamDay) atOnce()?.leaves(session, cid, v.why); for (const [k, x] of [['place', at], ['places', [at]]]) Object.defineProperty(v, k, { value: x, configurable: true }); return sayRefusal({ reason, session, sessionId, sessionName, cid, identity, key, v, now, inbox: false }); }   // (the team's own page says who waits)
    if (A.isHoldWhy(v.why)) { hasAsked(whose); const place = onHoldPlace(onHold); Object.defineProperty(v, 'place', { value: place, configurable: true }); Object.defineProperty(v, 'places', { value: [place], configurable: true }); return sayRefusal({ reason, session, sessionId, sessionName, cid, identity, key, v, now, inbox: false }); }   // (its card is the hold's own: no notice beside it)
    if (session || cid) atOnce()?.leaves(session, cid, v.why);   // (something else holds it now: its room in its team may be the next one's)
    hasAsked(whose);
    if (A.isHeldWhy(v.why) && v.why !== 'payer-unknown' && !A.isPictureWhy(v.why)) wanted = true;   // held by the lock or the read: the write that lifts it books for it
    if (v.why === 'ledger-unwritten') heldUnwritten({ v, sessionName: nameSaid(session, sessionName), n: 1, now });   // B-574d: asked again by the next landing, never by a timer
    if (v.why === 'payer-unknown') payerOn(v, pu);
    if (v.why === 'overage-unproven') { const k = heldAs(key); if (k && !unprovenWaits.has(k)) { unprovenWaits.add(k); tellProven(); } }
    if (inPacket && A.isCapWhy(v.why)) waitsForCap(String(cid), key, v, now, { since: heldSince, clock: P.asksByClock(reason) }); else if (cid) heardOf(String(cid), now);
    if (A.isPictureWhy(v.why)) { const w = { lacks: lacks || f.next.lacks, old: !!lacks, unproven: !lacks && f.next.unproven === true }; payerOn(v, { place: whose, lacks: w.lacks }); watchPicture(whose, { facts: asker ? () => facts(asker.again()) : () => facts(), session, ...w, v, sessionName: nameSaid(session, sessionName), since: now }); }
    return sayRefusal({ reason, session, sessionId, sessionName, cid, identity, key, v, now });
  }
  /** the place rides the verdict for the guard's own roads and the park's (not enumerable: it is said nowhere and sent nowhere) */
  function payerOn(v, u) { try { Object.defineProperty(v, 'place', { value: u.place, configurable: true }); Object.defineProperty(v, 'places', { value: u.places || [u.place], configurable: true }); Object.defineProperty(v, 'payer', { value: u, configurable: true }); } catch { } return v; }

  /** ONE TURN LET GO: its hold, and its number against the booked slots (runsLow: the next write asked) → the hold's id: this process's own
   *  (a producer may keep it in its record and tell the turn by it after a restart — `h1` of the next process is another turn) */
  function letGo({ key, name }, now, { c = null, loan = false, free = false } = {}) {   // row B-8c64: whose turn it is · a packet on a place that is lent · an urgent one, which takes no slot
    const hold = `h${++holdSeq}-${myToken}`;
    pending = A.reservePending(pending, { id: hold, key, name, at: now, c, loan, free });
    if (free) return hold;
    issued += 1;
    if (runsLow()) persist(true);
    return hold;
  }
  const convOf = (session, cid) => cid || (session && (session.backendSessionId || session.claudeSessionId)) || null;

  // ROW B-8c64 — WHO WAITS FOR A FULL LIMIT, one row a conversation in the ledger itself (state.line), so a hub that starts anew goes on with the same five minutes.
  // src/spend-packets.js says who goes now and about when the others do; here its answer is asked at every ask that a limit judges, and at the instant the plan names: then
  // the places of those that go are said (noteGateFree, `cap:<conversation>`), and whoever keeps their words asks as at every other lift. A yes ends the row
  const LINE_GONE_MS = 60 * 1000, LINE_HELD_MS = 10 * 60 * 1000;   // a lift nobody asks for: its words went another way · one that asked and is held for another reason keeps its row so long
  const capPlace = (cid) => `cap:${cid}`, lineSaid = new Map();   // cid → until when its row waits to be asked for
  let lineTimer = null;
  const lineOff = () => closing || heldBy || unreadable || !!settingsHeld();
  /** the rows, each under the id its conversation has now (row B-8893): `was` = the ones it had, whose keepers wait under those places */
  function lineRows() {
    let moved = false;
    const rows = A.lineRowsOf(state).map((r) => { const id = namedAs(r.cid, r.since).id; if (id === r.cid) return r; moved = true; return { ...r, cid: id, was: [...(r.was || []), r.cid].slice(-3) }; });
    if (moved) { const one = new Map(); for (const r of rows) { const w = one.get(r.cid); one.set(r.cid, w ? { ...w, since: Math.min(w.since, r.since), was: [...new Set([...(w.was || []), ...(r.was || [])])] } : r); } setLine([...one.values()]); return [...one.values()]; }
    return rows;
  }
  function setLine(rows) { const { line, ...rest } = state; state = rows.length ? { ...rest, line: rows } : rest; if (line || rows.length) persist(); }
  const planLine = (rows, now) => P.planOf({ state, waiting: rows.map((r) => ({ ...r, conv: P.printOf(r.cid) })), limits: limits(), pending, now });
  /** its row, or the one it would have: whoever keeps the words says since when a full limit holds them (a yes that came to nothing had ended the row) */
  const rowOf = (mine, now, since) => mine || { since: Math.min(Number(since) || now, now) };
  function packetOf(cid, key, now, since = null) { const rows = lineRows(), mine = rows.find((r) => r.cid === cid); return planLine([...rows.filter((r) => r !== mine), { ...rowOf(mine, now, since), cid, key }], now).find((r) => r.cid === cid); }
  function waitsForCap(cid, key, v, now, { since = null, clock = false } = {}) {
    Object.defineProperty(v, 'places', { value: [capPlace(cid)], configurable: true });
    if (!v.packet) return;   // a limit of 0: no clock, a person changes it
    const rows = lineRows(), mine = rows.find((r) => r.cid === cid); lineSaid.delete(cid);
    if (!mine || mine.key !== key || (clock && !mine.clock)) setLine([...rows.filter((r) => r !== mine), { ...rowOf(mine, now, since), cid, key, ...(clock ? { clock: true } : {}) }]);
    armLine();
  }
  function leavesLine(cid) { lineSaid.delete(cid); const rows = lineRows(); if (rows.some((r) => r.cid === cid)) { setLine(rows.filter((r) => r.cid !== cid)); armLine(); } }
  /** it asked, and another reason than a full limit holds it: its row stays for that */
  function heardOf(cid, now) { if (lineSaid.has(cid)) lineSaid.set(cid, now + LINE_HELD_MS); }
  function lookAtLine() {
    if (lineOff()) return;
    const now = Date.now(), over = [...lineSaid].filter(([, until]) => now >= until).map(([c]) => c), gone = over.filter((c) => !keptForCap(c));
    for (const c of over) if (gone.includes(c)) lineSaid.delete(c); else lineSaid.set(c, now + LINE_GONE_MS);   // (a turn runs there, and what waits asks at its end)
    if (gone.length) setLine(lineRows().filter((r) => !gone.includes(r.cid)));
    const go = planLine(lineRows(), now).filter((r) => r.go && !lineSaid.has(r.cid));
    for (const r of go) lineSaid.set(r.cid, now + (r.clock ? LINE_HELD_MS : LINE_GONE_MS));   // (one that asks by its own clock has that long: a tick of half a minute, a pass of the pool)
    if (go.length) noteGateFree(A.CAP_WHYS, now, go.flatMap((r) => [r.cid, ...(r.was || [])].map(capPlace)));
    armLine();
  }
  function armLine() {
    if (lineTimer) { try { unschedule(lineTimer); } catch { } lineTimer = null; }
    if (lineOff()) return;
    const rows = lineRows(); if (!rows.length) return;
    const now = Date.now(), ats = [...planLine(rows, now).filter((r) => !lineSaid.has(r.cid)).map((r) => (r.go ? now : r.at)), ...lineSaid.values()].filter((x) => Number(x) > 0);
    if (ats.length) lineTimer = schedule(() => { lineTimer = null; lookAtLine(); }, Math.max(20, Math.min(...ats) - now));
  }
  /** a keeper's mark, set some loop turns after its refusal: its lift may have been said meanwhile, or its row is gone — said again, for this mark (a limit of 0 has no lift of its own) */
  function capWaitedFor(why, places) {
    const L = limits(); if (closing || !L.perIdentityHour || !L.perIdentityDay || !L.perInstanceDay) return;
    const rows = lineRows(), again = [].concat(places || []).filter((p) => { const r = rows.find((x) => [x.cid, ...(x.was || [])].some((c) => capPlace(c) === p)); return !r || lineSaid.has(r.cid); });
    if (again.length) noteGateFree([why], Date.now(), again);
  }
  /** what waited there went another way (a prompt took it): its row ends, unless another keeper has something for it */
  function capWaitOver(cid) { if (!keptForCap(cid)) leavesLine(cid); }
  /** how each limit stands now, for its row in the settings: an account's hour and day (the one used most) and the whole instance's day → { [its field]: { used, cap, owed: how many of them are taken from the next window, waiting, every: ms between two turns of one that waits, on the average, next: when the first of them goes } } */
  function limitsNow(now = Date.now()) {
    const L = limits(), rows = planLine(lineRows(), now), keys = [...new Set([...Object.keys(state.identities || {}), ...rows.map((r) => r.key)])], out = {};
    for (const w of P.WINDOWS) {
      const all = w.scope === 'instance', top = (all ? [null] : keys).map((key) => ({ key, win: P.windowOf(w, { state, key, limits: L, pending, now }) })).sort((a, b) => b.win.used - a.win.used)[0];
      const used = top ? top.win.used : 0, cap = Number(L[w.field]) || 0, full = new Map();   // (what waits, waits on its own account: not always the one that used most)
      const isFull = (key) => { if (!full.has(key)) full.set(key, all ? used >= cap : P.windowOf(w, { state, key, limits: L, pending, now }).free <= 0); return full.get(key); }, wait = top && cap > 0 ? rows.filter((r) => isFull(r.key)) : [], ats = wait.map((r) => (r.go ? now : r.at)).filter(Boolean), most = all ? wait.length : Math.max(0, ...[...new Set(wait.map((r) => r.key))].map((k) => wait.filter((r) => r.key === k).length));
      out[w.field] = { used, cap, owed: top ? P.owedOf(top.win) : 0, waiting: wait.length, every: P.paceOf({ cap, waiting: most, ms: w.ms }), next: ats.length ? Math.min(...ats) : null };
    }
    return out;
  }
  /** when what waits for this conversation goes → { at, borrows, place, of } | null */
  function packetAt(cid, now = Date.now()) {
    if (!cid || !A.lineRowsOf(state).length) return null;
    const r = planLine(lineRows(), now).find((x) => x.cid === cid || (x.was || []).includes(cid));
    return !r ? null : r.go ? { at: now, borrows: true } : { at: r.at, borrows: r.borrows, ...(r.borrows ? {} : { place: r.place, of: r.of }) };
  }
  const nameSaid = (session, sessionName) => sessionName || (session && typeof session.name === 'string' && session.name) || null;

  /** A refusal's side effects, ONCE: the journal line (deduped), the telemetry event and the "For you" notice (one per
   *  identity per why per 6 h). Shared by the single gate and the batch gate so a batch refusal reads like any other. */
  function sayRefusal({ reason, session = null, sessionId = null, sessionName = null, cid = null, identity = null, key = null, v, now = Date.now(), inbox = !(A.SPEND_REASONS[reason] && A.SPEND_REASONS[reason].quiet) }) {
    const place = v.why === 'payer-unknown' ? v.place || null : null;   // B-b189: a refusal with no identity, said by whose link it is
    const old = A.isPictureWhy(v.why);   // B-54e3 c3a: its notice is its watch's (sayPicture): a wait of a second is said to nobody
    const sig = `${reason}|${((old || A.isHoldWhy(v.why)) && v.place) || key || place || '?'}|${v.why}`;
    const last = spoke.get(sig) || { at: 0, more: 0 };
    // r2: THE NOTICE NAMES THE CONVERSATION — the delivery ladder passes the session, not its name (its refusals said
    // «in» nothing); the name the session carries is the conversation the owner reads
    const convName = nameSaid(session, sessionName);
    // B-0a33 round 1: what the waiting reservations wait behind (the refusal names them; the notice opens the first)
    const behind = v.why in WAIT_CAPS ? A.waitingBehind(state, key, now) : [];
    const text = A.refusalText(v, { sessionName: convName, behind });
    // THE LINE NAMES THE CONVERSATION and SAYS WHAT IT COLLAPSED (lane owner-press-attended: userW's five refused presses
    // showed as three lines «for a session» — the ladder passes the cid, the 5-min dedupe hid two with no word)
    if (now - last.at > REFUSE_LOG_MS) {
      if (last.timer) { try { unschedule(last.timer); } catch { } }
      if (spoke.size >= 400) { for (const k of [...spoke.keys()]) flushSpoke(k); spoke.clear(); }
      const who = sessionId || (cid ? `conversation ${cid}` : 'a session');
      const more = last.more > 0 ? ` (+${last.more} more in the 5 min after the previous line)` : '';
      const line = `[spend] refused ${reason} for ${who} on ${identity ? journalWordOf(identity.key) : 'an unknown identity'} — ${v.why}`;   // B-ae8c unit 2b (r12056): the account by its row's word
      spoke.set(sig, { at: now, more: 0, line, timer: null });
      log(`${line}: ${v.detailJournal || v.detail}${more}`);   // the detail's journal twin (the person's notice keeps its words)
    } else {
      last.more++;
      if (!last.timer && spoke.get(sig) === last) last.timer = schedule(() => { const sp = spoke.get(sig); if (sp) sp.timer = null; flushSpoke(sig); }, Math.max(1, last.at + REFUSE_LOG_MS - now));
    }
    try { global.__vsEvent?.('spend-refused', `${reason}:${v.why}`); } catch { }
    // NO SILENT FAILURES: a refused automatic turn is a promise the product
    // stops keeping, so the user is told once per (identity, why) per 6h. The
    // inbox is the surface, because the conversation it would have spent on is
    // by definition one nobody is watching.
    // B-0a33 round 1: when WAITING frames hold the cap, the notice is keyed by the PLACE they wait (account, cap, conversation) and filed
    // under the conversation they wait behind so it opens it. Follow-up (主开发 08:35Z): while the wait still refuses, exactly
    // ONE notice of it is open — filed again at the first refusal after the previous one expired (its expiry IS
    // REFUSE_INBOX_MS), never two at once; a person's dismissal stands until that mark. Else as before, per 6 h
    const promisedHere = v.counts ? Number(v.why === 'hour-cap' ? v.counts.promisedHour : v.why === 'day-cap' ? v.counts.promisedDay : v.why === 'instance-cap' ? v.counts.promisedInstanceDay : 0) || 0 : 0;
    const wait = promisedHere > 0 && behind.length ? behind[0] : null;
    // THE KEY IS THE PLACE (follow-up 2): the account, the cap, the conversation the frames wait behind — never the oldest frame
    // (a queue that drains one frame a turn would mint a new key, and a new notice, at every carry)
    const inboxSig = wait ? `inbox|${key || '?'}|${v.why}|at|${wait.key || '?'}` : v.why === 'ledger-unreadable' || v.why === 'ledger-held-elsewhere' || v.why === 'ledger-lock-unwritable' || v.why === 'ledger-lock-unreadable' || v.why === 'settings-unread' ? `inbox|*|${v.why}` : place ? payerSig(place) : `inbox|${key || '?'}|${v.why}`;   // B-3b0f: ONE notice for the instance, not one per account
    const lastInbox = Number(state.notices[inboxSig]) || 0;
    // THE SEAM WITH LAWS 2 + 3 (shape C — 主开发 2026-11-13 15:30Z): while a «messages waiting» For-you item stands for the
    // conversation these frames wait behind (src/server/wait-watch.js, the same key `<backend>:<cid>`), IT speaks: the spending
    // notice for that conversation is not filed — one owner item per stuck turn; filed as before once that item is gone.
    // Its journal line keeps the notice's cadence under its OWN stamp (主开发 17:45Z): one line per REFUSE_INBOX_MS while the item
    // stands — never one per refusal — and never the notice's stamp, so the notice is filed at once when the item goes
    const waitItemStands = !!(wait && wait.key) && waitItemOpen(wait.key);   // the ONE predicate (B-44f3: the owed notice judges the seam with it again at For you's read)
    const heldSig = 'held|' + inboxSig;
    if (waitItemStands && now - lastInbox > REFUSE_INBOX_MS && now - (Number(state.notices[heldSig]) || 0) > REFUSE_INBOX_MS) { state.notices[heldSig] = now; persist(); log(`[spend-guard] ${v.why}: the spending notice at ${wait.key} is not filed — its «messages waiting» item stands and speaks for that turn`); }
    if (v.why === 'settings-unread') watchSettingsLift();   // (cure 3: armed at the first refusal — the lift resolves what this hold said)
    if (place && v.payer) watchPayerLift(v.payer);   // B-b189: armed at the first refusal — the lift closes what this hold said and asks again what waits
    if (v.why === 'reading-unread') watchReadingLift(key);   // r3136: ONE notice an account per hold, closed when its reading tells again
    // r3200: an account whose reading FILE cannot be read has its own For-you item with the person's way out (Set it aside —
    // src/server/usage-reading-for-you.js): IT speaks, one item an account; this notice is filed for the hold after torn bytes only
    // r3285 (1): ONLY while that item is truly OPEN (asked of the producer, which files it when it is not) — else this notice is filed
    const fileItemSpeaks = v.why === 'reading-unread' && !!key && typeof readingItemOpen === 'function' && readingItemOpen(key, UW.readingUnread(key) ? 'unread' : 'restart') === true;
    if (inbox && !old && v.why !== 'ledger-unwritten' /* its one item an episode: fileUnwritten */ && now - lastInbox > REFUSE_INBOX_MS && !waitItemStands && !fileItemSpeaks && !(v.why === 'settings-unread' && settingsSilent())) {   // inbox:false = a batch, answered in the person's own dialog (U2 cure); the held settings' notice only past the silent rungs (cure 3)
      const filed = fileInbox(text,
        `Reason: ${reason}\nIdentity: ${identity ? identity.name : 'unknown'}\nRefusal: ${v.why}\n`
        + (v.why === 'settings-unread' ? 'The settings data/settings.json could not be read: the spending limits are not known, so none run until it reads again. Nothing was used up; every waiting turn is judged again against your limits the moment it reads.\n\n'   // B-225b
          : v.why === 'reading-unread' ? "This account's usage reading cannot be told: its file started again after damaged bytes and has not yet said whether paid overage (or, for Codex, its spend control) is in use. Turns nobody typed on it wait until a reading says so; your own messages are not held. Nothing was used up.\n\n"   // r3136
          : v.why === 'ledger-unreadable' ? `The ledger data/spend-budget.json could not be read (${unreadable ? unreadable.error : '?'}): no count can be said, so none run until it reads again or is removed.\n\n`   // B-3b0f
          : v.why === 'ledger-lock-unwritable' ? `VibeSpace cannot write data/spend-budget.lock (${heldBy && heldBy.lockUnwritable ? heldBy.lockUnwritable : '?'}: the folder refuses it), and no other process keeps the ledger: it starts no turn nobody typed until it can. It asks again every ${LOCK_RETRY_MS / 1000} s, by itself; your own typed turns are not affected.\n\n`   // B-ef83 r1648 (b)/(c)
          : v.why === 'ledger-lock-unreadable' ? `data/spend-budget.lock is there and VibeSpace cannot read it (${heldBy && heldBy.lockUnreadable ? heldBy.lockUnreadable : '?'}), and the folder refuses a new one: it may be a live keeper's, so this process starts no turn nobody typed until the lock reads or can be made. It asks again every ${LOCK_RETRY_MS / 1000} s, by itself; your own typed turns are not affected.\n\n`   // r1801 (1)
          : v.why === 'ledger-held-elsewhere' ? `Another VibeSpace process on this data folder keeps the ledger data/spend-budget.json (pid ${heldBy ? heldBy.pid : '?'}${heldBy && heldBy.host ? ' on ' + heldBy.host : ''}): this one counts none, so none run until that process ends (or data/spend-budget.lock is removed, if none runs).\n\n`   // B-ef83
          : v.why === 'no-member' ? `This conversation has no account: its account was removed and no account of its provider in pool «${String(v.pool || 'the pool')}» can take it, so VibeSpace sends no turn nobody typed to it. Place it: pick an account for it in Manage Agents → «Members & placement…», or answer its For-you card. Nothing was counted.\n\n`
          : v.why === 'payer-unknown' ? `${v.payerCause === 'none' ? `Pool «${String(v.pool || 'the pool')}» names no account for this conversation, and no account was removed from under it: VibeSpace cannot tell who would pay for a turn of it, so it starts none that nobody typed. This one: ${A.PAYER_NONE_WORDS[v.payerWaits] || A.PAYER_NONE_WORDS.lift}.` : v.payerCause === 'held' ? `VibeSpace cannot tell which account of pool «${String(v.pool || 'the pool')}» the program of this conversation runs on, and it keeps that account until it ends: nobody can say who would pay for a turn of it, so it starts none that nobody typed. This one: ${A.PAYER_HELD_WORDS[v.payerWaits] || A.PAYER_HELD_WORDS.lift}.` : v.payerCause === 'moves' ? `The record of the moves of pool «${String(v.pool || 'the pool')}», which names the account the program of this conversation started on, could not be read: VibeSpace cannot tell who would pay for a turn of it, so it starts none that nobody typed. It looks again by itself. This one: ${A.PICTURE_WAIT_WORDS[v.payerWaits] || A.PICTURE_WAIT_WORDS.lift}.` : `The link by which pool «${String(v.pool || 'the pool')}» says which account pays could not be read (${String((v.payer && v.payer.code) || 'error')}): VibeSpace cannot tell who would pay for a turn of this conversation, so it starts none that nobody typed. It looks again by itself, and what is kept for it is asked again once the link reads. This one: ${A.PAYER_WAIT_WORDS[v.payerWaits] || A.PAYER_WAIT_WORDS.lift}.`} Nothing was counted. ${v.payerCause === 'held' || v.payerCause === 'moves' ? `${v.payerCause === 'held' ? 'The way on: restart' : 'To go on sooner, restart'} the conversation (end it, then resume it), and VibeSpace notes the account it starts on` : `${v.payerCause === 'none' ? 'The way on: pick an account for the pool itself, or' : 'To go on sooner, pick'} an account of the pool for the conversation on its account chip (if the page says the pick moves it at its next restart, end it and resume it)`}; your own messages are never held.\n\n`   // B-b189
          : v.why === 'pool-waits' ? "This conversation's pool waits by its own setting rather than bill: the account it is on bills, and it is not there by a person's pin. This is the pool's own setting, not a limit — change «When no account with quota left can take the work» in Manage Agents → «Members & placement…», or send it a message of your own: your own turns are never held.\n\n"   // r5584 (s2): its own door
          : `${v.packet ? 'Nothing is lost: what waits for a conversation goes to it together in one turn, after five minutes where it has used little of the limit, else when a place comes free.\n' : ''}Unattended turns used: ${v.counts.hour}/${v.limits.perIdentityHour} this hour, ${v.counts.day}/${v.limits.perIdentityDay} today `
          + `(instance ${v.counts.instanceDay}/${v.limits.perInstanceDay}).\n\n`)
        + (wait ? `${promisedHere} of them are messages waiting behind running turns — in ${behind.slice(0, 3).map((b) => `«${b.name || '?'}»`).join(', ')}${behind.length > 3 ? ` and ${behind.length - 3} more` : ''}. They run when that turn ends, or when you stop it there.\n\n` : '')
        + (v.why === 'pool-waits' || v.why === 'no-member' || v.why === 'payer-unknown' ? '' : 'These ceilings bound every turn VibeSpace starts without you — the auto-continue after a usage limit, the Stop bookkeeping nudge, '
        + `Background Work notifications and messages from other sessions. ${A.spendRowOf(v) ? `Adjust this one in Settings → Spending — vibespace://settings/${A.spendRowOf(v)} — or act on the account named above.` : 'Adjust them in Settings → Spending, or act on the account named above.'}`),   // lane setting-doors pick 1: the row, as its link (r5584 (s2): never under the pool's own refusal)
        v.why === 'overage-in-use' || v.why === 'ledger-unreadable' || v.why === 'ledger-held-elsewhere' || v.why === 'ledger-lock-unwritable' || v.why === 'ledger-lock-unreadable' || v.why === 'settings-unread' ? 'high' : 'normal', noticeExpiry('refusal', now), A.refusalI18n(v, { sessionName: convName, behind }), wait && wait.key ? { key: wait.key } : null, v.why === 'ledger-unreadable' ? LEDGER_ITEM : v.why === 'ledger-held-elsewhere' || v.why === 'ledger-lock-unwritable' || v.why === 'ledger-lock-unreadable' ? HELD_ITEM : v.why === 'settings-unread' ? SETTINGS_ITEM : v.why === 'reading-unread' ? READING_ITEM + (key || '?') : place ? PAYER_ITEM + place : null, { sig: inboxSig, at: now });   // B-3b0f: ONE item across restarts, resolved when the file reads again
      if (filed) { state.notices[inboxSig] = now; persist(); }
    }
    return v;
  }

  /** THE GATE FOR A BATCH (lane auto-resume-bulk): ONE owner action that opens N billed turns — the resume of every
   *  conversation a wall stopped — is ONE authorization. `items` = [{session, sessionId, sessionName, identity}] where
   *  `identity` is the slot each turn would bill as the caller resolved it (the engine's fireIdentityFor, as every
   *  auto-resume). The PURE batch decision checks every slot's share and the instance's total against charges AND live
   *  holds; a refusal refuses the WHOLE batch (named: its bucket, its slot) and reserves nothing. An ALLOWED batch holds
   *  one slot per item — each converted by `note()` when its turn is delivered or given back by `release()` when not,
   *  exactly like a single authorization. FAIL CLOSED: an item whose slot cannot be named refuses the batch. */
  function authorizeBatch({ reason, items = [], now = Date.now() } = {}) {
    sweepHolds(now);
    const list = Array.isArray(items) ? items.filter(Boolean) : [];
    // …and one of them that is on hold in its team refuses a batch nobody pressed, as anything else does that holds one of its slots
    const askTeam = (it, keeper) => teamFact(keeper, 'what its team says', reason, it.session || null, it.cid || null, false, it.identity ? it.identity.key : null), stops = list.map((it) => { const h = onHoldFact(reason, it.session || null, it.cid || null), p = h ? null : payFact(reason, it.session || null, it.cid || null, false, it.identity ? it.identity.key : null), d = h || p ? null : askTeam(it, dayShare), b = h || p || d ? null : askTeam(it, atOnce); return h ? { it, is: { onHold: h }, place: onHoldPlace(h) } : p ? { it, is: { teamPay: p }, place: p.place } : d ? { it, is: { teamDay: d }, place: d.place } : b ? { it, is: { teamBusy: b }, place: b.place } : null; }).find(Boolean);
    if (stops) { const v = A.authorizeUnattendedSpend({ reason, state, limits: limits(), ...stops.is, now }); Object.defineProperty(v, 'places', { value: [stops.place], configurable: true }); return sayRefusal({ reason, sessionId: stops.it.sessionId, sessionName: stops.it.sessionName, v: { ...v, n: list.length, groups: [v] }, now, inbox: false }); }
    // B-87fd (3) (A) follow (主开发 r6464 2.): THE FACT FOR EVERY ITEM, before the named and unnamed split — an item that arrives with an
    // earlier identity (a bulk resume's re-ask falls back to its press-time identity) is never passed under a member its conversation has lost
    const resolved = list.map((it) => { const nm = noMemberFact(it.session || null), pu = nm ? null : payerUnknownFact(it.session || null, reason); return { ...it, nm, pu: pu && { ...pu, waits: A.payerWaits(reason, false, pu.cause) }, identity: nm || pu ? null : identityFor(it.session || null, it.identity || null) }; });   // B-b189: who pays cannot be told — the same rule
    const unnamed = resolved.find((it) => !(it.identity && it.identity.key));
    // A CONVERSATION WITH NO BILLING SLOT never refuses the whole PRESS (the cure's should): an attended batch skips it by
    // name and goes on with the named ones; a gated batch (the twin) still fails closed whole
    const pressBatch = !!(A.SPEND_REASONS[reason] && A.SPEND_REASONS[reason].attended === true);
    const named = resolved.filter((it) => it.identity && it.identity.key);
    if (!list.length || (unnamed && (!pressBatch || !named.length))) {
      const nmU = unnamed ? unnamed.nm || null : null;   // B-87fd (3) (A): a conversation with no member is refused by its own name
      const puU = unnamed && !nmU ? unnamed.pu || null : null;   // B-b189: and one whose payer cannot be told
      // B-ae8c unit 2b (主开发 r12056): ONE template said twice — the person's words (the pool's name, the conversation's name) and the
      // journal's twin (the pool's id; the conversation is the line's own `who`, its id)
      const said = (pool, conv) => (nmU ? `this conversation has no account: place it — pick an account for it in pool "${pool}"` : puU ? A.payerUnknownDetail(puU, pool) : `the credential slot ${conv} would bill could not be resolved`);
      // r12373 (4): the twin only where it differs — the authorizer's own rule
      const dP = list.length ? said(nmU || puU ? String((nmU || puU).pool || 'the pool').slice(0, 80) : null, (unnamed && unnamed.sessionName) || 'one conversation') : 'the batch names no turn to authorize';
      const dJ = list.length ? said(nmU ? String(nmU.poolId || 'the pool') : puU ? puU.journalPool : null, 'one conversation') : dP;
      const v = { ok: false, why: list.length ? (nmU ? 'no-member' : puU ? 'payer-unknown' : 'identity-unknown') : 'empty-batch', detail: dP, ...(nmU ? { pool: String(nmU.pool || '').slice(0, 80) } : puU ? { pool: String(puU.pool || '').slice(0, 80), payerCause: A.payerCauseOf(puU), payerWaits: puU.waits } : {}), ...(dJ !== dP ? { detailJournal: dJ } : {}), retryAfter: 0, identity: null, reason, n: list.length, groups: [], counts: { hour: 0, day: 0, instanceDay: 0 }, limits: limits() };
      if (puU) payerOn(v, puU);
      heldWords(v);   // 主开发 r3197: an unnamed slot while the accounts list is unread says so, as the single turn's refusal does
      if (list.length) sayRefusal({ reason, sessionId: unnamed && unnamed.sessionId, sessionName: unnamed && unnamed.sessionName, identity: null, key: null, v, now, inbox: false });
      return v;
    }
    // r5570 N3: THE BATCH HANDS THE FACT PER CONVERSATION — a slot holding one its pool waits for is refused on a gated batch (a person's
    // press is answered before it, as ever: never asked there, r5584 P2); asked per slot after that slot's reading and sign-in were read
    const waitsOfKey = (k) => waitsAsked(reason) && named.some((it) => it.identity.key === k && poolWaitsOf(it.session || null, it.identity));
    const byKey = new Map();
    for (const it of named) {
      const g = byKey.get(it.identity.key) || { identity: it.identity, n: 0 };
      g.n++; byKey.set(it.identity.key, g);
    }
    const v = A.authorizeUnattendedBatch({
      reason, groups: [...byKey.values()], state, limits: limits(), overagePolicy: overagePolicy(), pending, now, ledger: ledgerFact(), journalWord: journalWordOf,
      ofKey: (k) => ({ overage: overageFor(k), credential: credentialFor(k), spendControl: spendControlFor(k), poolWaits: waitsOfKey(k) }),
    });
    if (!v.ok) {
      const g0 = (v.groups && v.groups[0]) || v;
      if (A.isHeldWhy(v.why)) wanted = true;
      if (v.why === 'ledger-unwritten') heldUnwritten({ v: { ...g0, ...v, counts: g0.counts, limits: g0.limits || limits(), identity: g0.identity || null }, sessionName: null, n: named.length, now });   // B-574d: the whole batch waits for one landing that books its size
      // a re-ask of ONE continue (the batch's loop, before each deliver) names ITS conversation in the journal, never «a batch of
      // 1» (U2 cure's should)
      const one = list.length === 1 ? list[0] : null;
      return sayRefusal({ reason, sessionId: one ? one.sessionId || 'a batch of 1' : `a batch of ${list.length}`, sessionName: one ? one.sessionName || null : null, identity: g0.identity || null, key: g0.identity && g0.identity.key, v: { ...g0, ...v, counts: g0.counts || { hour: 0, day: 0, instanceDay: 0 }, limits: g0.limits || limits(), identity: g0.identity || null }, now, inbox: false });
    }
    // AN ATTENDED BATCH HOLDS NOTHING (the owner's ruling 2026-11-18 — the bulk press is the person's own act): one row per
    // item, no hold — `note()` turns each delivered continue into the attended tally, never a stamp
    // …and an account it refused (form two — 主开发 16:20Z) hands back its items as SKIPPED rows, by name: the rest go on
    if (v.attended) {
      const off = new Map((v.refusedSlots || []).filter((r) => r && r.identity && r.identity.key).map((r) => [String(r.identity.key), r]));
      for (const r of off.values()) log(`[spend] bulk-resume: ${r.n} on ${journalWordOf(r.identity.key)} left stopped — ${r.why}: ${r.detailJournal || r.detail || ''}`);   // B-ae8c unit 2b (r12056): by the row's word, the detail's journal twin
      const goes = named.filter((it) => !off.has(it.identity.key)), later = laterOf(goes), one = goes.length === 1 && !later.length && heldAs(goes[0].identity.key) ? goes[0] : null;
      const hold = one ? pressYes({ key: one.identity.key, reason, names: namesOf(one.session || null, one.sessionId) }) : null;
      return { ...v, later: later.map((it) => ({ sessionId: it.sessionId || null, identity: it.identity })), holds: goes.map((it) => ({ sessionId: it.sessionId || null, identity: it.identity, hold: it === one ? hold : null })),
        skipped: [...named.filter((it) => off.has(it.identity.key)).map((it) => ({ sessionId: it.sessionId || null, identity: it.identity, why: off.get(it.identity.key).why })),
          ...resolved.filter((it) => !(it.identity && it.identity.key)).map((it) => ({ sessionId: it.sessionId || null, identity: null, why: it.nm ? 'no-member' : it.pu ? 'payer-unknown' : 'identity-unknown', ...(it.nm || it.pu ? { pool: String((it.nm || it.pu).pool || '').slice(0, 80) } : {}), ...(it.pu ? { payerCause: A.payerCauseOf(it.pu) } : {}) }))] };
    }
    const holds = named.map((it) => ({ sessionId: it.sessionId || null, identity: it.identity, hold: letGo(it.identity, now) }));
    return { ...v, holds };
  }

  /** THE RECORD OF A PRESS (the cure, 主开发 20:16Z): one row in the attended tally — when, how many, the batch id. */
  function notePress({ reason, press, n = 0, now = Date.now() } = {}) { state = A.notePressRow(state, { at: now, reason, press, n }); persist(); return true; }
  /** …its end (主开发 21:04Z (b)): how many it delivered. And the presses of the day, for the owner's spending view (a). */
  function notePressEnd({ press, delivered = 0, more = 0, now = Date.now() } = {}) { state = A.notePressEnd(state, { at: now, press, delivered, more }); persist(); return true; }
  function pressesToday(now = Date.now()) { return unreadable ? null : A.pressesOf(state, { now }); }   // the record unreadable ⇒ null (never «no presses»)

  /** A QUIET LOOK at what a batch's authorization WOULD answer, per account (the bulk dialog's plan, BEFORE the press — 主开发
   *  16:20Z: «… 10 on account B are left stopped: B is billing paid overage» is said before as well as after): nothing held,
   *  nothing journalled, nothing filed, nothing granted. `refusedSlots` = [{identity, why, detail, n}]. */
  function previewBatch({ reason, items = [], now = Date.now() } = {}) {
    const resolved = (Array.isArray(items) ? items.filter(Boolean) : []).map((it) => ({ ...it, identity: identityFor(it.session || null, it.identity || null) })).filter((it) => it.identity && it.identity.key);
    if (!resolved.length) return { refusedSlots: [], ...heldFact() };   // 主开发 r3197: the preview says the list could not be read (its unnamed conversations stay stopped)
    const byKey = new Map();
    for (const it of resolved) { const g = byKey.get(it.identity.key) || { identity: it.identity, n: 0 }; g.n++; byKey.set(it.identity.key, g); }
    const lf = ledgerFact();
    const v = A.authorizeUnattendedBatch({ reason, groups: [...byKey.values()], state, limits: limits(), overagePolicy: overagePolicy(), pending, now, ledger: lf && Number.isFinite(lf.free) ? null : lf,   // B-574d: a LOOK books nothing — its size is booked when it is asked
      ofKey: (k) => ({ overage: overageFor(k), credential: credentialFor(k), spendControl: spendControlFor(k) }) });
    const refusedSlots = Array.isArray(v.refusedSlots) ? v.refusedSlots : v.ok ? [] : [{ identity: v.identity || null, why: v.why, detail: v.detail, n: resolved.length }];
    // THE OVERAGE SENTENCE IS TRUE ON EVERY INSTANCE (the cure, 主开发 20:16Z): where the instance allows turns in paid overage,
    // the accounts the press would BILL as overage — named for the dialog's cost box
    const overageAllowed = overagePolicy() === 'allow';
    const off = new Set(refusedSlots.map((r) => r && r.identity && r.identity.key).filter(Boolean));
    const overageBilled = overageAllowed ? [...byKey.values()].filter((g) => !off.has(g.identity.key)).filter((g) => { const o = overageFor(g.identity.key); return !!o && o.inUse === 'yes'; }).map((g) => ({ identity: g.identity, n: g.n })) : [];
    const inLine = new Map(), goes = resolved.filter((x) => !off.has(x.identity.key)); for (const it of goes.length > 1 ? laterOf(goes) : []) { const g = inLine.get(it.identity.key) || { identity: it.identity, n: 0, why: unproven.get(heldAs(it.identity.key)) || 'ended' }; g.n++; inLine.set(it.identity.key, g); }   // N9: said before the press, and why
    return { refusedSlots, overageAllowed, overageBilled, inLine: [...inLine.values()], ...heldFact() };
  }

  /** Renew the batch's holds it has not reached yet (spend-authorizer renewPending) — see authorizeBatch. */
  function renewHolds(holds, now = Date.now()) { pending = A.renewPending(pending, holds, now); return true; }

  /** WHO A CHARGE IS BOOKED ON (B-54e3 c3a, 主开发 r16118 M2): the identity its authorization resolved, handed back with the charge. One that comes without
   *  a name takes the payer written on its hold; with no hold either it is «not attributed», which the hub's own ceiling counts. NEVER a link asked at the
   *  charge: whom a conversation would bill by then is not whom it was let go on */
  function chargedOn({ session, identityHint, hold, reservation }) {
    if (identityHint && identityHint.key) return identityFor(null, identityHint);
    const h = hold ? [...pending, ...((lost && lost.pending) || [])].find((x) => x.id === hold) : null;
    return h ? { key: h.key, name: h.name || h.key } : session || hold || reservation ? A.NOT_ATTRIBUTED : null;
  }
  /** Charge a spend that actually happened. The identity is the one
   *  `authorize()` resolved and put on its verdict — see chargedOn; `hold` is
   *  the reservation that verdict opened, converted here into the stamp. */
  function note({ reason = null, identity: identityHint = null, session = null, hold = null, reservation = null, carried = false, drain = false, ended = false, behind = null, press = null, unheld = null, by = null, now = Date.now() } = {}) {   // by: who called it urgent (row B-8c64)   // carried: a queued frame's reservation CONVERTED (round 3) — marked; durable like any spend (the guard's debounce, round 4)   // drain: a stash drain never stamps   // reservation: a queued frame's id (lane queued-is-not-woke) — its unit taken once, returnable by release
    // B-0a33 (2), the readers' round: queued-wakes could not hold this waiting frame (its agent serves no «remove») — no stamp
    // changes; the person is told ONCE per frame, under the conversation it waits behind
    if (unheld && reservation) { fileUnheld(String(reservation), unheld, now, behind); return null; }
    const identity = chargedOn({ session, identityHint, hold, reservation });   // before anything drops the hold
    sweepHolds(now);
    if (letGoBefore({ hold, reservation }, (s) => { s.state = A.noteUnattendedSpend(s.state, { identity, at: now, limits: limits(), reason, rid: reservation, carried: !!carried, drain: !!drain, ended: !!ended, behind, press, print: P.printOf(convOf(session, null)), by }).state; })) return null;   // B-574d: another keeper counted it
    yesOver(hold, false);
    atOnce()?.noted(hold);
    const let1 = hold ? pending.find((h) => h.id === hold) : null, live = !!let1, whose = { print: (let1 && let1.c) || P.printOf(convOf(session, null)), loan: !!let1 && let1.loan === true, by };   // row B-8c64
    // convert, never double-count: the stamp below IS this hold's outcome
    if (hold) pending = A.releasePending(pending, hold);
    if (!(identityHint && identityHint.key) && session) {
      // The charge came without its name. It is booked all the same (chargedOn) —
      // a dropped charge is the money-unsafe direction — but NEVER silently:
      // a producer that lost the verdict's identity is a fault of its own.
      chargesUnhinted++;
      if (now - lastUnhintedLog > REFUSE_LOG_MS) {
        lastUnhintedLog = now;
        log(`[spend] charge for ${reason || 'an unattended turn'} arrived with no identity — booked on ${identity === A.NOT_ATTRIBUTED ? 'no account' : 'the account its hold names'} (${chargesUnhinted} so far)`);
      }
      try { global.__vsEvent?.('spend-charge-unhinted', String(reason || 'unknown')); } catch { }
    }
    // the stamp carries its producer (5b ②) so a later reader can say who spent the slot
    // ended (B-0a33): queued-wakes stopped waiting for the frame and cannot tell whether it ran — the unit stays, placed in this hour
    // B-574d: a hold ANOTHER process gave — a turn a stop cut, told by the name it was let go under: the stamp the start made of that hold
    // is this turn (settled), or this one carries the name and the count of the open slots passes it (countLeft)
    const theirs = hold && !String(hold).endsWith(`-${myToken}`) ? String(hold) : null;
    if (identity && session && A.isAttended(reason) && A.SPEND_REASONS[reason].turn !== false) {   // N9: a turn a person pressed is the one before the next in that line
      const names = namesOf(session), had = mintedOf(identity.key, names);
      if (had) Object.assign(had, { minted: false, brief: false, mark: AGE.stamp() });
      else if (heldAs(identity.key) && !(hold && (lastYes.get(identity.key) || []).some((y) => y.hold === hold))) saidYes({ key: identity.key, hold: null, reason, names });
    }
    const r = A.noteUnattendedSpend(state, { identity, at: now, limits: limits(), reason, rid: reservation, hid: theirs, carried: !!carried, drain: !!drain, ended: !!ended, behind, press, ...whose });
    state = r.state;
    const bare = r.stamped && !live && freeSlots() <= 0;   // …and no booked slot covers it (a turn told only now): its write is not put off
    if (r.stamped && !live) issued += 1;   // B-574d: a turn told only now (no live hold let it go) takes a booked slot of its own
    if (r.stamped && reservation) fresh.add(String(reservation));
    persist(bare || runsLow());   // round 4: a reservation and a conversion are as durable as any spent turn — the guard's own debounce, never a write inside the send call or the carry callback
    if (r.warn && !heldBy) {   // B-ef83: never a warning from a count that is not the record
      const text = A.noticeText(r.warn);
      log(`[spend] ${A.noticeText(r.warn, { journalWord: journalWordOf })}`);   // B-ae8c unit 2b (r12056): the SAME builder's journal twin — the For-you item keeps `text`
      try { global.__vsEvent?.('spend-budget-notice', `${r.warn.scope}:${r.warn.pct}`); } catch { }
      fileInbox(text, `Reason of the latest turn: ${reason || 'unattended'}\nScope: ${r.warn.scope}\nUsed: ${r.warn.used} of ${r.warn.limit}\n\nThe limit, to raise or lower it: vibespace://settings/${A.warnRowOf(r.warn)}`, 'normal', noticeExpiry(r.warn.scope, now));   // lane setting-doors pick 1: the warning names its row
    }
    return r.warn;
  }

  /** B-574d (r15568 (5)): is this the outcome of a turn let go BEFORE the ledger's lock was lost? → true: the keeper that took the lock
   *  counted it among the slots it found open, so nothing is stamped here. While the lock is not back, `onLost` tells it to the memory of
   *  before the loss — the record again if nobody wrote the file meanwhile (takeIn) */
  function letGoBefore({ hold, reservation }, onLost) {
    const rid = reservation ? String(reservation) : null;
    for (const s of [lost, gone]) {
      if (!s || !((hold && s.holds.has(hold)) || (rid && s.rids.has(rid)))) continue;
      if (hold) s.holds.delete(hold);
      if (rid) s.rids.add(rid);   // the frame this turn waits in: its carry is the same turn
      if (s === lost) { if (hold) lost.pending = A.releasePending(lost.pending, hold); onLost(lost); }
      return true;
    }
    return false;
  }

  function fileUnheld(rid, why, now, behind = null) {
    const sig = `unheld|${rid}`;
    if (Number(state.notices[sig]) > 0) return;
    let wb = null;
    for (const list of Object.values(state.identities || {})) for (const t of list || []) if (t && t.rid === rid && t.wb) wb = t.wb;
    // (r2, S3) the stamp is not there while the ledger cannot be read — the caller names the conversation it waits behind
    if (!wb && behind && behind.key) wb = { key: String(behind.key).slice(0, 200), name: String(behind.name || '').slice(0, 120) };
    const i18n = A.unheldI18n(why, { conversation: wb && wb.name ? wb.name : '' });
    const text = (wb && wb.name ? `A message waiting behind «${wb.name}» could not be held` : 'A waiting message could not be held') + `: its agent is too old to give a queued message back, so it may run ${why === 'ledger' ? 'while the record of turns nobody typed cannot be read' : 'past the limit for turns nobody typed'}.`;
    const filed = fileInbox(text, `Reservation: ${rid}\nRestart that conversation so it runs on this VibeSpace’s agent — then a waiting message can be held.`, 'normal', noticeExpiry('refusal', now), i18n, wb && wb.key ? { key: wb.key } : null, `spend-unheld:${rid}`);   // (r2) its own item per frame — never merged by its words
    if (filed) { state.notices[sig] = now; persist(); }
    log(`[spend] a waiting frame (${rid}) could not be held — its agent serves no remove; ${filed ? 'said in For you' : 'For you not reachable'}`);
  }

  /** GIVE BACK an authorization that did not become a turn — the ladder's
   *  stash rung, a send that failed, a steer the wrapper confirmed was folded
   *  into a turn already running. Idempotent, and a `hold` this guard never
   *  issued is a no-op: releasing is the money-SAFE half of the pair, so it
   *  must never be able to throw its way into a producer's error path.
   *  @returns true when a live hold was actually given back */
  function release({ hold = null, reservation = null, now = Date.now() } = {}) {
    sweepHolds(now);
    yesOver(hold, true);
    atOnce()?.back(hold);
    // A RESERVATION RETURNED (lane queued-is-not-woke): the queued frame it was taken for was handed back before a turn
    // carried it — its stamp leaves the windows (an id this guard never stamped returns nothing: still money-safe)
    if (letGoBefore({ hold, reservation }, (s) => { if (reservation) s.state = A.returnReservation(s.state, { rid: reservation, now }).state; })) return false;   // B-574d: counted by the keeper that took the lock — nothing of it is given back here
    if (reservation) { const r = A.returnReservation(state, { rid: reservation, now }); if (!r.returned) return false; state = r.state; persist(); return true; }   // the largest caps' retention (round 4); a converted id returns nothing
    if (!hold) return false;
    const before = pending.length;
    pending = A.releasePending(pending, hold);
    const gave = pending.length !== before;
    if (gave) listedGone();
    return gave;
  }

  // ── The Stop nudge's PERSISTED cooldown (D8) ───────────────────────────────
  // `s._lastStopNudge` was in-memory only, so every release restart handed the
  // largest measured automatic spender a fresh cooldown. It now lives here (and
  // the session field is a mirror, registered in src/session-schema.js with
  // this file as its home). `n` counts nudges this session answered with NO
  // status record — the exit condition a session that never reports needs.
  function nudgeRec(sessionKey) { return (sessionKey && nudge[sessionKey]) || null; }
  function noteNudge(sessionKey, { at = Date.now(), sawStatus = false } = {}) {
    if (!sessionKey) return;
    const prev = nudge[sessionKey] || { at: 0, n: 0, everSeenStatus: false };
    nudge[sessionKey] = {
      at,
      n: sawStatus ? 0 : (prev.n || 0) + 1,
      everSeenStatus: prev.everSeenStatus || !!sawStatus,
    };
    // bounded: a long-lived instance must not grow one row per dead session
    const keys = Object.keys(nudge);
    if (keys.length > 400) {
      const cut = at - 7 * 24 * 3600 * 1000;
      for (const k of keys) if ((nudge[k]?.at || 0) < cut) delete nudge[k];
    }
    persist();
  }

  const lockText = () => fs.promises.readFile(lockFile, 'utf-8');
  const touchLock = () => { const t = Date.now(), at = new Date(t); return fs.promises.utimes(lockFile, at, at).then(() => { sureAt = t; }); };
  /** sure again without a write: the lock still names this process (its touch follows, and may fail: the read is the proof), or — kept without
   *  one — the ledger on disk is still its own AND no lock another process made stands (it may have counted the slots, its own write still out) */
  async function lookAgain() {
    const t = Date.now(), un = lockUnmade;
    try {
      if (lockOurs) await askLock(() => { sureAt = t; touchLock().catch(() => { }); });
      else if (un && (await writerOnDisk()) === 'mine' && (await noKeeperStands(un.stale))) sureAt = t;
    } catch { }
  }
  /** no lock there, or the very one nobody lives behind that this process met (the writer's keeperCheck asks the same) */
  const noKeeperStands = (stale) => lockText().then((s) => { let h = null; try { h = JSON.parse(s); } catch { h = null; } return (h ? String(h.token || '') : 'torn') === stale; }, (e) => !!e && e.code === 'ENOENT');
  // B-ef83: the keeper's heartbeat (async, unref'd) — it also finds a lock that no longer names this process (taken by another
  // after a long stall, or removed by hand) and acts on it
  function armBeat() {
    if (!lockOurs || beatTimer) return;
    beatTimer = lsched(() => {
      beatTimer = null;
      askLock(() => touchLock().then(writerOnDisk).then((who) => {
        // B-574d (r15568 (5)): the one narrow window of the keeper check — another process's rename that hung in the storage and landed over
        // this one's file after it lost the lock — is found here: the ledger is written again (what it holds is in memory)
        if (who === 'other' && lockOurs && booked && !closing) { log('[spend] data/spend-budget.json does not hold this process\'s last write (another process\'s write landed late) — written again'); persist(true); }
      })).finally(() => { if (unlockedCloseOwed && closeItemsNow(UNLOCKED_ITEM)) unlockedCloseOwed = false; if (unwrittenClose && booked && !writeCode && !unwrittenAsk && closeItemsNow(UNWRITTEN_ITEM)) unwrittenClose = false; if (lockOurs) armBeat(); });   // r1801 (4): the owed close rides the beat (no new timer)
    }, LOCK_BEAT_MS);
  }
  /** the lock read again, off the loop: this process's ⇒ `mine`, another's or gone ⇒ lockLost. The beat's, and at once when a write of
   *  the ledger met a lock that does not name this process (ENOTKEEPER) — that write is asked again if the lock is still, or again, ours */
  function askLock(mine) {
    return lockText().then((t) => {
      if (!lockOurs) return;
      let h = null; try { h = JSON.parse(t); } catch { h = null; }
      return !h ? lockGone() : h.token !== myToken ? lockLost(h) : mine();
    }).catch((e) => { if (lockOurs && e && e.code === 'ENOENT') return lockGone(); });
  }
  /** no lock there: a person removed it — or another process took it while this one was silent (a machine asleep, a stopped container),
   *  kept the ledger and has ENDED since: then the file holds that one's write, and it is read again, never written over from memory. Only
   *  a file known to be this process's own last write, or gone, leaves the memory as the record: one that cannot be told is read again too
   *  (and refused by name while it does not read) */
  const lockGone = () => writerOnDisk().then((who) => { if (lockOurs) lockLost(who === 'mine' || who === 'gone' ? null : { ended: true }); });
  let lockAsked = false;
  function readLock() {
    // kept without its lock (keepUnmade), a write met one that names another process: the ask for it decides at once, not at its minute
    // — and still none can be made: the file holds a write this process has not read (keeperCheck's `read`), so it is read before a word is
    // written. At the stop nothing more is written: what was let go stands in the slots of the last landed write, which that process counted
    if (lockUnmade && !lockOurs && !heldBy) { setImmediate(() => { lockRemake(); if (lockUnmade && !closing) readAgain(); }); return; }
    if (lockAsked || !lockOurs) return;
    lockAsked = true;
    askLock(() => { }).finally(() => { lockAsked = false; if (lockOurs) { writeMarker(); persist(true); } });
  }
  /** WHOSE WRITE IS THE LEDGER ON DISK — its first bytes alone, off the loop: 'mine' (this process wrote it, or it is the very write this
   *  process last read: `diskBy` / `diskSeq`), 'other' (another process's), 'unnamed' (no writer named: an older build's, a person's, or
   *  cut short), 'gone' (removed), 'unknown' (it cannot be read now) */
  async function writerOnDisk() {
    try {
      if (!(await fs.promises.lstat(file)).isFile()) return 'unknown';
      const fh = await fs.promises.open(file, 'r');
      try {
        const b = Buffer.alloc(120), n = await readExact(fh, b, 0, 120, 0), m = /^\{"v":1,"seq":(\d+),(?:"by":"([0-9a-f]+)")?/.exec(b.toString('latin1', 0, n)), by = (m && m[2]) || null;
        if (m && ((by && by === myToken) || (by === diskBy && Number(m[1]) === diskSeq))) return 'mine';
        return by ? 'other' : 'unnamed';
      } finally { await fh.close(); }
    } catch (e) { return e && e.code === 'ENOENT' ? 'gone' : 'unknown'; }
  }
  /** B-574d: THE MEMORY OF BEFORE A LOSS, kept aside for the one case where nobody writes the file until the lock is back (takeIn): every
   *  turn let go before is inside the slots the last landed write booked, and another keeper's start counts those. While the ledger cannot
   *  be READ, what is in memory was never beside the file, and no landing booked it: it stays what it is, the delta that joins whatever is
   *  read next */
  function setAside() {
    if (!unreadable) {
      lost = { state, nudge, pending, holds: new Set(pending.map((x) => x.id)), rids: fresh };
      state = A.emptyBudget(); nudge = {}; pending = []; fresh = new Set();
    }
    booked = false; batchAhead = null; unwrittenOver();
  }
  function lockLost(h) {
    lockOurs = false;
    if (!h) {   // removed (or unreadable) while this process keeps the ledger: taken again — its record is still the record, never read again
      const lk = takeLock();
      if (lk.took) { lockOurs = true; log('[spend] data/spend-budget.lock was removed — this process, which keeps the ledger, made it again'); return; }
      // nobody holds it and it cannot be written (r1648 (b)): the release's direction — this process stops writing and starts no turn
      // nobody typed — by the TRUE reason (never «another process»), healed by the held retry the moment the folder writes again
      h = lk.holder || { lockUnwritable: lk.error };
    }
    heldBy = heldOf(h, Date.now());
    // the record is the other's now: what this process notes from here on is its own delta. Lost AGAIN before the file read again (it was
    // unreadable at the takeover): the memory of before the FIRST loss is still what stands aside, and what was noted since stays a delta
    setAside();
    if (h.ended) { lockAgain(); armLockRetry(); return; }   // (lockGone) taken again now and the record read again — said by that road
    log(heldBy.lockUnwritable ? `[spend] data/spend-budget.lock was removed and cannot be written again (${heldBy.lockUnwritable}: the folder refuses it) — this process stops writing the ledger and starts no turn nobody typed until it can (asked again every ${LOCK_RETRY_MS / 1000} s)`
      : `[spend] data/spend-budget.lock names another VibeSpace process now (pid ${heldBy.pid || '?'}) — this one stops writing the ledger and starts no turn nobody typed until the lock is its own`);
    armLockRetry();
  }
  // B-ef83 (round wfm9rn69h; r1648 (a)): AT BOOT a lock that cannot be made while nobody holds one: the ledger is kept WITHOUT it (the
  // release's road), said once per cause by its code, SHOWN to the owner (one For-you item an episode + the usage meter's note),
  // asked again every LOCK_UNMADE_RETRY_MS; made ⇒ the heartbeat, the item closed; another process made it meanwhile ⇒ held
  function keepUnmade(error, now = Date.now(), stale = null) {   // `stale`: the lock that is there and nobody lives behind (keeperOf)
    const same = !!lockUnmade && lockUnmade.error === error;
    lockUnmade = { error, since: same ? lockUnmade.since : now, stale };
    if (!same) log(`[spend] data/spend-budget.lock could not be made (${error}: the folder refuses it) and no other process holds it — this process keeps the ledger without it, and asks again every ${LOCK_UNMADE_RETRY_MS / 1000} s`);
    if ((!same || unlockedOwed) && !unlockedFiled) { if (building) unlockedOwed = true; else unlockedOwed = !fileUnlocked(error); }   // ONCE an episode; owed until the store answers (r1801's must: the 60 s ask files it)
    armUnmadeRetry();
  }
  /** THE EPISODE's ITEM, filed → true when FILED or OWED to For you's read, false when it FAILED. r2047 (1)'s three outcomes:
   *  'filed' (a real add), 'owed' (to For you's read: fileInbox's own owed road files it there), 'failed' (no store yet, or the add
   *  threw — a full list; said in the journal once an episode): only the first two set the filed mark; a failed one is asked again
   *  at the next 60 s ask */
  function fileUnlocked(error) {
    let ut = null; try { ut = getUserTodos(); } catch { ut = null; }
    if (!ut || typeof ut.add !== 'function') return false;   // the store comes later in boot: the 60 s ask files it then
    const owedToRead = !!ut && typeof ut.isHeldUnread === 'function' && ut.isHeldUnread() && typeof ut.whenRead === 'function';
    const words = i18nKey('VibeSpace counts turns nobody typed without the lock of their record — the data folder refuses it ({code}). A second VibeSpace process on this folder would count its own; VibeSpace asks again every minute.');
    const filed = fileInbox(words.replace('{code}', error), `data/spend-budget.lock could not be made (${error}) and no other process holds it: this process keeps the ledger data/spend-budget.json without the lock. It asks again every ${LOCK_UNMADE_RETRY_MS / 1000} s; this notice closes when the lock is made.`,
      'normal', null, { text: { key: words, params: { code: error } } }, null, UNLOCKED_ITEM, { sig: 'unlocked|' + error, at: Date.now() });
    if (!filed && !owedToRead) return false;   // the add threw: NOT filed — asked again at the next 60 s ask
    unlockedFiled = true;   // filed — or owed to the store's read (fileInbox's own owed road files it there)
    return true;
  }
  // r1801 (4)'s OWED close (a boot that made the lock at once): only when the store answers and is READ — never a wait registered at
  // the read for an item that may not be there (the beat asks again); → true when closed (or nothing to close)
  function closeItemsNow(itemKey) {
    let ut = null; try { ut = getUserTodos(); } catch { ut = null; }
    if (!ut || (typeof ut.isHeldUnread === 'function' && ut.isHeldUnread())) return false;
    // a status write that THROWS closed nothing: said, and → false — the owed close stays, the next beat or retry asks again
    // (round w7yapjt1r: it answered true, the owed mark cleared and an untrue item stayed open for good)
    try { if (typeof ut.idsWhere === 'function') for (const id of ut.idsWhere((i) => i && i.itemKey === itemKey && i.status === 'open')) ut.setStatus(id, 'done', 'agent'); }
    catch (e) { log(`[spend] could not close the inbox item ${itemKey}: ${((e && (e.code || e.name)) || 'error')} — asked again at the next beat`); return false; }
    return true;
  }
  // the episode's notice closes when its state ends — and, For you held unread, at its read (its list reads empty until then)
  function closeItems(itemKey, what = "the spend ledger's unlocked notice") {
    const close = () => { try { const ut = getUserTodos(); if (ut && typeof ut.idsWhere === 'function') for (const id of ut.idsWhere((i) => i && i.itemKey === itemKey && i.status === 'open')) ut.setStatus(id, 'done', 'agent'); } catch (e) { log(`[spend] could not close the inbox item ${itemKey}: ${((e && (e.code || e.name)) || 'error')}`); } };
    let ut0 = null; try { ut0 = getUserTodos(); } catch { ut0 = null; }
    if (!ut0) return false;   // no store yet: the close stays owed
    if (ut0 && typeof ut0.isHeldUnread === 'function' && ut0.isHeldUnread() && typeof ut0.whenRead === 'function') ut0.whenRead(close, what); else close();
    return true;
  }
  function armUnmadeRetry() {
    if (!lockUnmade || unmadeTimer) return;
    unmadeTimer = lsched(() => { unmadeTimer = null; lockRemake(); if (lockUnmade) armUnmadeRetry(); }, LOCK_UNMADE_RETRY_MS);
  }
  function lockRemake(now = Date.now()) {
    if (!lockUnmade || lockOurs || heldBy) return;
    staleTaken = null;
    const lk = takeLock(now);
    if (lk.took) {
      const was = lockUnmade; lockUnmade = null; lockOurs = true; releaseAtExit(lockFile, myToken);
      log(`[spend] data/spend-budget.lock is made now (it could not be since ${new Date(was.since).toISOString()}: ${was.error}) — this process keeps the ledger under it`);
      unlockedFiled = false; unlockedOwed = false; unlockedFailSaid = false; if (!closeItems(UNLOCKED_ITEM)) unlockedCloseOwed = true;   // the episode is over: its notice is no longer true
      readAgain(now); return;
    }
    if (lk.holder) { lockUnmade = null; unlockedFiled = false; unlockedOwed = false; unlockedFailSaid = false; if (!closeItems(UNLOCKED_ITEM)) unlockedCloseOwed = true; lockLost(lk.holder); return; }   // another process made it meanwhile: the record is that one's
    keepUnmade(lk.error, now, lk.stale);
  }
  /** B-574d: another process may have made the lock, kept the ledger and ended while this one had none: the record is what the file says
   *  (no file: no write of this process ever landed, or a person removed it — the memory stands, as before) */
  function readAgain(now = Date.now()) {
    const wasUnreadable = !!unreadable, ld = parseLedger(readText());
    if (ld.missing) { armBeat(); persist(true); return; }
    if (ld.raw && !sameWrite(ld.raw)) log('[spend] data/spend-budget.json holds a write of another process, made while this one had no lock on it — read again: its turns are counted, and this one\'s go on beside them');
    setAside(); readUp(now, wasUnreadable, ld);
  }
  function armLockRetry() {
    if (!heldBy || lockTimer) return;
    lockTimer = lsched(() => { lockTimer = null; lockAgain(); if (unlockedCloseOwed && closeItemsNow(UNLOCKED_ITEM)) unlockedCloseOwed = false; if (heldBy) armLockRetry(); }, LOCK_RETRY_MS);   // r2047 (2): a lock lost before the store answered — the held retry closes the earlier item
  }
  /** B-ef83: ask for the lock again; taken ⇒ the record the other process kept IS the record: read again (beside the stamps made
   *  here meanwhile), judged against its marker, written. → true when this process keeps the ledger now */
  function lockAgain(now = Date.now()) {
    if (lockOurs) return true;
    if (lockUnmade && !heldBy) { lockRemake(now); return !heldBy; }   // it keeps the ledger already, without the lock — unless the remake met a holder
    staleTaken = null;
    const lk = takeLock(now);
    if (!lk.took && lk.holder) { heldBy = { ...heldOf(lk.holder, now), since: heldBy ? heldBy.since : now, saidWrite: heldBy ? heldBy.saidWrite : false }; return false; }
    // r1648 (c): the holder is gone and the lock cannot be written (the folder refuses it): STILL HELD (the release's direction), by
    // the TRUE reason — never in the gone holder's name — and asked again; the moment the folder writes, the lock is taken below
    if (!lk.took) {
      const sameCause = !!heldBy && heldBy.lockUnwritable === lk.error;
      heldBy = { ...heldOf({ lockUnwritable: lk.error }, now), since: heldBy ? heldBy.since : now, saidWrite: heldBy ? heldBy.saidWrite : false };
      if (!sameCause) log(`[spend] the process that kept data/spend-budget.json is gone, and data/spend-budget.lock cannot be written (${lk.error}: the folder refuses it) — this one starts no turn nobody typed until it can (asked again every ${LOCK_RETRY_MS / 1000} s)`);
      return false;
    }
    const was = heldBy;
    const wasUnreadable = !!unreadable;   // B-ef83 unit 1: the lift below names the ledger's own hold too when this read ends it
    heldBy = null; lockOurs = true; releaseAtExit(lockFile, myToken);
    unlockedCloseOwed = true;   // r2047 (2): a boot that started HELD takes the lock — an earlier run's «kept without the lock» item is no longer true
    if (lockTimer) { try { lunsched(lockTimer); } catch { } lockTimer = null; }
    log(`[spend] this process keeps data/spend-budget.json now${was && was.lockUnwritable ? ` (its lock could be written again: it could not since ${new Date(was.since).toISOString()}, ${was.lockUnwritable})` : was ? ` (the process that kept it, pid ${was.pid || '?'}, ended)` : ''}${staleTaken ? ` — its lock named a process that is gone (pid ${staleTaken.pid || '?'})` : ''}: the record is read again, and turns nobody typed are counted and allowed`);
    readUp(now, wasUnreadable);
    for (const fn of takenHooks) { try { fn(); } catch { } }
    return true;
  }
  /** the lock is this process's (again): the record on disk is read, what this memory holds joined to it (takeIn), judged and written — the
   *  heartbeat armed, the holds' lift said by that write's landing */
  function readUp(now, wasUnreadable, ld = parseLedger(readText())) {
    const mk = readMarker();   // B-574d: before the ledger is taken in — an older copy a person put back is told by it (openLeft)
    markerUnreadable = null;
    if (mk.mark) marker = markerOf(mk.mark);
    if (mk.error) markerUnreadable = mk.error;
    if (ld.error) { unreadable = { error: ld.error, since: now }; log(`[spend] data/spend-budget.json could not be read (${ld.error}) — unattended turns are refused until it reads again or is removed; it is not written over`); armRecheck(); }
    else if (ld.raw) {
      if (unreadable) { unreadable = null; if (recheckTimer) { try { unschedule(recheckTimer); } catch { } recheckTimer = null; } }   // it reads now
      takeIn(ld.raw, now);   // the file + the delta noted meanwhile, each turn once
      seq = Math.max(seq, seqOf(ld.raw) || 0);
    } else letGoOf();
    judgeLoaded(ld, mk, now);
    { // B-44f3 (the meeting on the stores tip): For you held unread — its list reads empty, so the held notice's close waits for its read
      const closeHeld = () => { try { const ut = getUserTodos(); if (ut && typeof ut.idsWhere === 'function') for (const id of ut.idsWhere((i) => i && i.itemKey === HELD_ITEM && i.status === 'open')) ut.setStatus(id, 'done', 'agent'); } catch { } };
      let ut0 = null; try { ut0 = getUserTodos(); } catch { ut0 = null; }
      if (ut0 && typeof ut0.isHeldUnread === 'function' && ut0.isHeldUnread() && typeof ut0.whenRead === 'function') ut0.whenRead(closeHeld, "the spend ledger's held notice"); else closeHeld();
    }   // its notice is no longer true
    armBeat();
    // B-ef83 unit 1: the lock's holds lifted — B-574d: said by the LANDING of this keeper's first write (no turn starts before it: it books
    // the slots), or at once while the ledger cannot be read (an owed turn is then refused held again: owed to ITS lift)
    const lifts = ['ledger-held-elsewhere', 'ledger-lock-unwritable', 'ledger-lock-unreadable', ...(wasUnreadable && !unreadable ? ['ledger-unreadable'] : [])];
    if (unreadable) noteGateFree(lifts, now); else { for (const w of lifts) liftOwed.add(w); persist(true); }
    fileResetNotice(); armNoticeRetry();
    watchFiledPlaces(); armLine();
  }
  if (heldBy) armLockRetry(); else armBeat();
  armLine();   // row B-8c64: who waited when the hub ended goes on with the same five minutes
  building = false; if (unlockedOwed && lockUnmade && !unlockedFiled) unlockedOwed = !fileUnlocked(lockUnmade.error);   // r1648 (d): the boot's episode, said now — or by the 60 s ask once the store answers
  if (unlockedCloseOwed && closeItemsNow(UNLOCKED_ITEM)) unlockedCloseOwed = false;   // r1801 (4): never a wait at For you's read
  armRecheck();   // B-3b0f, the readers' round: an unreadable ledger re-reads itself (async, unref'd, once a minute)
  // B-574d: THE START'S WRITE — what was found open is counted on disk at once and closed there, nothing booked (`booking`), a reset's record
  // with it (B-23c3: the next boot reads it whole); waited for within START_WRITE_MS: this runs before the loop's first turn. Longer ⇒ it
  // lands off the loop, and what is asked meanwhile is held
  if (!heldBy && !unreadable) flush(START_WRITE_MS);
  fileResetNotice(); armNoticeRetry();
  lastGuard = {
    // (noteGateWait) the settings' hold says its own lift; the others are said by a landing — this keeper's next one, or the takeover's
    waitsFor: (why, places, inCall = false) => {
      if (why === 'payer-unknown') { if (!closing) payerWaitedFor(places); return; }   // no landing lifts this one
      if (A.isPictureWhy(why)) { if (!closing) pictureWaitedFor(places, inCall); return; }   // …nor these
      if (A.isCapWhy(why)) { capWaitedFor(why, places); return; }   // row B-8c64
      if (why === 'team-busy' || why === 'team-day' || why === 'team-pay') { if (!closing) { const L = why === 'team-pay' ? payRight() : why === 'team-day' ? dayShare() : atOnce(); if (L) L.waits(places); else noteGateFree([why], Date.now(), places); } return; }   // it stands in its team's line now, and is called there
      // no write of the ledger lifts a hold, and none may ask again for it: its keeper says its end. A mark that was set as it ended, or behind it, is told now
      if (A.isHoldWhy(why)) { if (!closing) { const over = [].concat(places || []).filter((p) => { try { return !(holdStands || require('./member-holds.js').stands)(String(p).replace(/^hold:/, '')); } catch { return false; } }); if (over.length) noteGateFree([why], Date.now(), over); } return; }
      if (closing || (why === 'settings-unread' && settingsHeld())) return;
      wanted = true; liftOwed.add(why);
      if (heldBy || unreadable) return;
      if (why === 'ledger-unwritten' && unwrittenLast) waitUnwritten(unwrittenLast, null, Date.now()); else persist(true);   // a turn marked behind its landing waits for the NEXT write: one that hangs is said as the first would have been
    },
    waitedOut: (places) => { for (const p of [].concat(places || [])) { const e = pictureHeld.get(p); if (e && e.waits > 0) e.waits--; } },
    packetAt, capOver: capWaitOver,
    limitsLowered: (prev, next) => { for (const w of prev && next ? P.WINDOWS : []) if (Number(next[w.field]) < Number(prev[w.field])) loweredAt = { ...loweredAt, [w.field]: Date.now() }; },   // row B-8c64
    limitsMoved: () => { if (freeSlots() > booking()) persist(); noteGateFree(A.CAP_WHYS); armLine(); },   // row B-8c64: what waits for a full limit is judged by the new one   // a cap lowered below what stands booked: the next write books no more than it
    stuck: () => closing || ending || !!writeCode,
    long: () => !!writeCode || unwrittenLong,
    pictureLong: (places) => [].concat(places || []).some((p) => pictureHeld.has(p) && pictureHeld.get(p).told),
    ends: () => closing || ending,
    room: () => { const f = ledgerFact(); return !Number.isFinite(f.free) || f.free > 0; },
  };
  return {
    // r1648 (d): the ledger's lock state for the usage meter's note — 'unlocked' (kept without it since boot) | 'refused' (turns nobody
    // typed held: the lock cannot be written) | null
    ledgerNotice: () => (heldBy && heldBy.lockUnwritable ? { state: 'refused', error: heldBy.lockUnwritable, since: heldBy.since } : heldBy && heldBy.lockUnreadable ? { state: 'unreadable', error: heldBy.lockUnreadable, since: heldBy.since } : lockUnmade ? { state: 'unlocked', error: lockUnmade.error, since: lockUnmade.since } : null),
    looked, authorize, authorizeBatch, previewBatch, notePress, notePressEnd, pressesToday, renewHolds, keepHoldsWhile, note, release, turnSpoke, yesStands, prove, overageStated, linesUp, letGoOn, unproven: ({ waited = false } = {}) => [...(waited ? unprovenWaits : unproven.keys())], unprovenWhy: (key) => unproven.get(String(key)) || null, onProven(fn) { provenHooks.add(fn); return () => provenHooks.delete(fn); }, keepsLedger: () => !heldBy, onTaken(fn) { takenHooks.add(fn); return () => takenHooks.delete(fn); }, recheckLedger, lockAgain, overageFor, spendControlFor, nudgeRec, noteNudge, flush, stop, endLandingWaits,
    // row B-8c64: when what waits for a full limit goes · one more notice its sender calls urgent, and what a conversation and its jobs called so today
    urgentOff: (cid) => Object.entries(state.urgentOff || {}).some(([c, at]) => c === cid || namedAs(c, Number(at)).id === cid),
    setUrgentOff: (cid, off) => { const { urgentOff = {}, ...rest } = state, o = Object.fromEntries(Object.entries(urgentOff).filter(([c, at]) => c !== cid && namedAs(c, Number(at)).id !== cid)); if (off) o[cid] = Date.now(); state = Object.keys(o).length ? { ...rest, urgentOff: o } : rest; persist(true); },
    packetAt, limitsNow, urgentSaid: (by, now = Date.now()) => { state = A.tallyUrgent(state, { at: now, by }); persist(); return A.urgentCounts(state, (by && by.cid) || null, now); }, urgentToday: (cid = null, now = Date.now()) => A.urgentCounts(state, cid, now),
    reservationState: (rid) => A.reservationState(state, rid),   // lane queued-is-not-woke round 3: 'converted' | 'reserved' | null
    // B-0a33 round 1: queued-wakes ends the ones no live entry holds. B-0a33 (2): the answer also carries `overCap` (read
    // lazily) — the waiting reservations no cap holds now: server.js wires this ONE function into the ladder, so the
    // re-judge rides it (no new wiring line in server.js)
    waitingReservations: () => { const rids = A.waitingRids(state); Object.defineProperty(rids, 'overCap', { get: () => overCapNow(Date.now()) }); return rids; },
    waitingOverCap: (now = Date.now()) => overCapNow(now),   // B-0a33 (2): the waiting frames a lowered cap no longer holds
    limits, overagePolicy,
    snapshot: () => ({
      budget: A.pruneBudget(state, Date.now(), A.LOAD_RETENTION), nudge: { ...nudge },   // round 4: every prune keeps what the largest caps could count
      chargesUnhinted, holdsOpen: A.expirePending(pending, Date.now()).live.length, holdsExpired,
      ledgerUnreadable: unreadable ? { error: unreadable.error, since: unreadable.since } : null,   // B-3b0f
      ledgerResets: marker ? marker.resets : 0, ledgerLastReset: marker ? marker.lastReset : null, ledgerSeq: seq,   // B-23c3
      ledgerHeldBy: heldBy ? { pid: heldBy.pid, host: heldBy.host, since: heldBy.since, cause: heldBy.lockUnwritable ? 'lock-unwritable' : heldBy.lockUnreadable ? 'lock-unreadable' : 'another-process' } : null,   // B-ef83 (r1801 (5): which state a hold is)
      ledgerLockUnmade: lockUnmade ? { error: lockUnmade.error, since: lockUnmade.since } : null,   // B-ef83 smalls: kept WITHOUT the lock (the folder refuses it)
      ledgerLockUnwritable: heldBy && heldBy.lockUnwritable ? { error: heldBy.lockUnwritable, since: heldBy.since } : null,   // r1648 (b)/(c): held, no holder
      ledgerSlots: { free: freeSlots(), code: writeCode },   // B-574d: the turns nobody typed that may start before the next write lands, and why the last one did not
      // lane owner-press-attended: the presses the ceiling neither refused nor counted, by reason (the last 24 h)
      attended: A.producerCounts(A.pruneBudget(state, Date.now(), A.LOAD_RETENTION).attended),
      urgent: A.urgentCounts(state), line: planLine(lineRows(), Date.now()).map(({ cid, key, since, go, at, borrows, place }) => ({ cid, key, since, at: go ? Date.now() : at, borrows: go || borrows, ...(place ? { place } : {}) })),   // row B-8c64
    }),
    _file: file,
  };
}

// B-0a33 (2): THE SETTINGS WRITE SAYS THE CAPS MOVED — src/routes/persistence.js tellGuard calls noteLimitsWritten(prev,
// next) (what this guard counted before and counts now: a stricter cap from its press, a looser one from its landing); the delivery ladder listens and re-judges the frames already waiting at
// once, before the running turn can end and let its wrapper run them past a cap just lowered. One registry for the process.
const limitsListeners = new Set();
function onLimitsWritten(fn) { limitsListeners.add(fn); return () => limitsListeners.delete(fn); }
// B-ef83 unit 1 (主开发 r4320 / r4323): THE GATE IS FREE AGAIN — one registry for the process (as onLimitsWritten: no wiring in
// server.js). A turn refused ONLY because the gate could not judge (A.HELD_WHYS) is owed to the lift of the hold that refused it;
// each hold says its OWN lift here, ONCE per held→free transition — the lock taken (its three whys), the ledger read again, the
// settings read at their lift. Never a timer of a producer's: the retries that end a hold are the guard's own (the lock's 5 s,
// the ledger's 60 s, the settings' write). → fn({ whys: [...], at, places? })
const gateFreeListeners = new Set();
function onGateFree(fn) { gateFreeListeners.add(fn); return () => gateFreeListeners.delete(fn); }
function noteGateFree(whys, at = Date.now(), places = null) {   // `places` (B-b189): the lift is these places' alone — a wake owed to another one stays owed
  const w = [...new Set((whys || []).filter((x) => A.isHeldWhy(x) || A.isCapWhy(x)))];
  if (!w.length) return;
  // r4410 (g): the listeners' bodies run AFTER the guard's own call returns (lockAgain, recheckLedger, the settings' lift): no ask
  // re-enters the guard from inside its lift — closed by construction
  const fns = [...gateFreeListeners];
  queueMicrotask(() => { for (const fn of fns) { if (!gateFreeListeners.has(fn)) continue; try { fn({ whys: w, at, ...(places ? { places } : {}) }); } catch { } } });   // one taken off meanwhile hears nothing
}
/** B-574d: A PRODUCER WAITS FOR THIS LIFT, said to the guard — for a mark set some loop turns after its refusal (a wake refused inside the
 *  resume line): the landing that lifted it may have passed meanwhile, so the next one says it (again). A hold that stands says its own */
let lastGuard = null;   // the process's guard (the last one made): { waitsFor(why, places), limitsMoved(), stuck(), long(), room(), ends() }
function noteGateWait(why, places = null, { inCall = false } = {}) { if (lastGuard && (A.isHeldWhy(why) || A.isCapWhy(why))) lastGuard.waitsFor(why, places, inCall); }   // `places` (B-b189): whose lift it waits for; `inCall`: waited for in its own call, which may give up (whenItLifts)
/** row B-8c64: nothing waits there for a full limit any more · `fn(cid)` → does this keeper have something that does? */
const packetAt = (cid) => (lastGuard && cid ? lastGuard.packetAt(String(cid)) : null);   // when what waits there for a full limit goes
function noteCapWaitOver(cid) { if (lastGuard && cid) lastGuard.capOver(String(cid)); }
const capKeepers = new Set(), keptForCap = (cid) => [...capKeepers].some((fn) => { try { return fn(cid) === true; } catch { return true; } });
function keepsCapWait(fn) { capKeepers.add(fn); return () => capKeepers.delete(fn); }
const ledgerWriteFails = () => !!(lastGuard && lastGuard.stuck());   // the ledger's last write failed and none has landed since: what waits for it may wait long
const pictureWaitsLong = (places) => !!(lastGuard && lastGuard.pictureLong(places));   // B-54e3 c3a: …or what the hub knows of who pays has not been read again for a minute (`places`: whose wait)
const ledgerWaitsLong = () => !!(lastGuard && lastGuard.long());     // …or a held turn has waited UNWRITTEN_LOOK_MS for a write still out: said to people, as the For-you item is
// …AND THE MOMENT IT BECOMES SO, said ONCE a failure or a look, for whoever told its people nothing while a landing was a matter of
// milliseconds (the ladder: the senders of a kept wake). As a lift: after the guard's own call returned
const stuckListeners = new Set();
function onLedgerStuck(fn) { stuckListeners.add(fn); return () => stuckListeners.delete(fn); }
function noteLedgerStuck(why = 'ledger-unwritten', places = null) { const fns = [...stuckListeners]; if (fns.length) queueMicrotask(() => { for (const fn of fns) { if (!stuckListeners.has(fn)) continue; try { fn({ why, places }); } catch { } } }); }   // `why`: of which hold (B-54e3 c3a: 'picture-old', `places` = whose wait)
const LEDGER_WAIT_MS = 10 * 1000;   // the longest a producer that keeps no list of its own waits for a landing
const NEXT_WAIT_MS = 75 * 1000;     // …and for the turn before it on its account (B-54e3 c3a, M4): that one's first word at its latest (FIRST_WORD_MS), and the account read behind it
const landingWaits = new Set();     // the waits below, ended at once by a write that failed (its next try may be a minute away)
const pictureWaits = new Set();     // …and those of `whenItLifts` for what the hub knows: ended by the stop alone
/** B-574d: ONE wait for the landing that lifts 'ledger-unwritten', for a producer that keeps no list of its own (a delivery that hands its
 *  message to the stash, an open an automation asked for): the ask again is the landing's, never a timer's → true when it landed, false
 *  at `ms`, or at once while the ledger's last write FAILED (the producer then answers as for every hold) */
function whenLedgerLands(ms = LEDGER_WAIT_MS) {
  if (!(ms > 0) || ledgerWriteFails()) return Promise.resolve(false);
  return new Promise((resolve) => {
    let off = null, t = null;
    const end = (v) => { if (off) off(); landingWaits.delete(end); clearTimeout(t); resolve(v); };
    off = onGateFree((e) => { if (e.whys.includes('ledger-unwritten')) end(true); });
    landingWaits.add(end);
    t = setTimeout(() => end(false), ms); if (t.unref) t.unref();
    noteGateWait('ledger-unwritten');
  });
}
/** …and the ask itself, for a producer with nothing to judge again between two asks: `ask()` → the authorizer's verdict, asked once a
 *  landing while the ledger's own write is all that holds it → the last verdict */
async function askAtLandings(ask, ms = LEDGER_WAIT_MS) {
  const by = Date.now() + ms;
  let v = ask();
  while (v && v.ok === false && await whenItLifts(v, by - Date.now())) v = ask();
  return v;
}
/** B-54e3 c3a: ONE wait for the lift of a verdict whose hold is over in moments — the ledger's own write, or what the hub knows of who pays read
 *  again ('picture-old', 'picture-next': this conversation's own place) → true when it lifted; false at `ms`, and at once for every other verdict */
function whenItLifts(v, ms = LEDGER_WAIT_MS) {
  const why = v && v.ok === false ? v.why : null, places = (v && v.places) || null;
  if (why === 'ledger-unwritten') return whenLedgerLands(ms);
  if (!A.isPictureWhy(why) || !(ms > 0) || hubEnds()) return Promise.resolve(false);
  return new Promise((resolve) => {
    let off = null, t = null;
    const end = (x) => { if (off) off(); pictureWaits.delete(end); clearTimeout(t); if (!x && lastGuard) lastGuard.waitedOut(places); resolve(x); };
    off = onGateFree((e) => { if (e.whys.includes(why) && A.liftCovers(e.places, places)) end(true); });
    pictureWaits.add(end);
    t = setTimeout(() => end(false), ms); if (t.unref) t.unref();
    noteGateWait(why, places, { inCall: true });
  });
}
/** …and for a producer that takes its wake off a list ON DISK before it delivers (主开发 r16329): it waits HERE first, the wake still on that
 *  list — a hub that ends in the wait loses nothing — and its delivery then waits for no landing (`atLanding: false`) → true: a turn may be
 *  let go now, or another refusal than this one is the ledger's; false at `ms`, or while the write fails */
const whenLedgerHasRoom = (ms = LEDGER_WAIT_MS) => (!lastGuard || lastGuard.room() ? Promise.resolve(true) : whenLedgerLands(ms));
const hubEnds = () => !!(lastGuard && lastGuard.ends());   // the stop has begun (endLandingWaits, stop)
function noteLimitsWritten(prev, next) {
  // (r2, the follow-up's read S1) only a write that MOVED the limits re-judges the waiting frames: every settings write (an
  // autosave of any row) used to ask every waiting frame back out again — each ask a sidecar read on the main thread
  try { if (prev && next && JSON.stringify(prev) === JSON.stringify(next)) return; } catch { }
  if (lastGuard) lastGuard.limitsLowered(prev, next);
  for (const fn of [...limitsListeners]) { try { fn(prev || null, next || null); } catch { } }
  if (lastGuard) lastGuard.limitsMoved();
}

/** THE KEEPER OF WHAT A TEAM MAY SPEND BY USE (src/server/team-pay.js). It stands above this file, so it is not loaded from here: it says that it is there as it is installed. Asked by the gate, and told of a new price → it, or null */
let payKeeper = null;
function teamPayKept(one) { payKeeper = one || null; }
function teamPayNow() { return payKeeper; }
module.exports = { create, teamPayKept, teamPayNow, packetAt, noteCapWaitOver, keepsCapWait, onLimitsWritten, noteLimitsWritten, onGateFree, noteGateFree, noteGateWait, ledgerWriteFails, ledgerWaitsLong, pictureWaitsLong, onLedgerStuck, whenLedgerLands, whenLedgerHasRoom, whenItLifts, NEXT_WAIT_MS, hubEnds, askAtLandings, LEDGER_WAIT_MS, UNWRITTEN_ITEM, UNWRITTEN_LOOK_MS, REFUSE_LOG_MS, REFUSE_INBOX_MS, INBOX_KEY, NOTICE_TTL_MS, LEDGER_RECHECK_MS, noticeExpiry, LOCK_RETRY_MS, LOCK_UNMADE_RETRY_MS, LOCK_BEAT_MS, LOCK_STALE_MS, HELD_ITEM, SETTINGS_ITEM, PAYER_ITEM, PICTURE_ITEM };
