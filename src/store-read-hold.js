'use strict';
// THE STORE-READ HOLD (B-f276 family unit 1, lane bl-jobs — 主开发 r2930): the store-read law (src/store-read.js) for a store that
// keeps its OWN state and its own save — mounts.json (src/mounts.js), mount-tokens.json (src/webdav.js), plugins.json
// (src/plugins.js). The release read ANY failure of their read as «nothing stored» and the next ordinary save wrote over the file.
// The caller reads at its start (its one sync read, as before), answers it through SR.storeAnswer in its own file, and hands it here:
//   data        → 'data': the caller loads the value
//   missing     → 'missing': the caller starts empty, as before
//   corrupt     → torn bytes: HELD while their copy is made OFF the loop — `aside(mark)` is the caller's dated name for it; a copy
//                 of THE SAME BYTES already beside the store (an earlier start met the same torn file) IS their copy and none is made
//                 (kept aside ONCE per content — compared byte for byte, never a digest written under data/); copied ⇒ lifted as
//                 EMPTY; no place for the copy ⇒ the hold stands (the live file is their only copy)
//   unreadable  → HELD: no value; the caller refuses every change by name (`refuse(what)`), its save writes nothing (`writable()`);
// HELD, the file is read again OFF the loop on store-read's ladder (30 s doubling to 5 min — one timer, never a storm), ONE read in
// flight, only the newest try lifts; a «missing» right after a failed read is read once more (a storage coming back answers ENOENT
// first). LIFTED: onLift(value | null, facts) — the caller loads the value (null: empty) and does what its start skipped. Nothing
// is written while held, so a START while held reads the same file again: the hold stands until a read answers.
// ROUND wom600meg (主开发 r3029 — additions only, the interface the stores use does not move):
//   ONE IN FLIGHT is the read AND its copy: a keep whose folder listing or stat hangs after a read answered holds the store's turn —
//     the next tick starts no second read (never two pool threads a store, never two copies of one content).
//   THE FAMILY'S CEILING on the hub's shared file pool: at most CEILING (4) of these reads in flight across EVERY store — a store over
//     it keeps its ladder armed and waits its turn (twenty stores on a data folder that hangs hold four threads, never twenty).
//     FOUR HUNG READS HOLD THEIR SLOTS UNTIL A RESTART (round w9jhivwdo (1)): every store of ONE storage hangs alike, so nothing is
//     lost; a store on a SECOND storage that answers would starve behind them — no such store exists today (all of them live in the
//     data folder): the lane that adds one gives it its own ceiling. PAST THE CEILING the order is whichever store's timer fires
//     first (round w9jhivwdo (2)) — no queue, no priority.
//   THE LIVE HOLDS AS A LIST: holds() — one read-only list of every hold alive ({ key, file, code, since, torn, copy, held }; a lift
//     from torn bytes stays listed with held false and its copy's name until the store stops: the person is told where the copy is)
//     and readAgainOf(key | row | base name) — a read again of one of them (the family's one notice reads them). A store is matched
//     by its FULL PATH inside (its row's opaque `key`); the rows hand out the BASE name only; a base name two held stores share in
//     two folders matches neither (round w9jhivwdo (3)). A hold's code is the error's own CODE or NAME, clamped — never its message,
//     which may hold a path (round w9jhivwdo (4)).
//   A TORN LIFT SAYS SO: onLift's facts carry setAside, and torn() answers { copy, since, at } for that run (the store's words).
//   A COPY OF SECRET BYTES (主开发 r3932, lane bl-chat-b — the vault's own law at the voice sign-in): a store whose torn bytes are
//     secret material names its copy's ROAD, `copy: { bytes(buf), opens(onDisk) }`: bytes() the bytes the copy is WRITTEN with (a
//     sealed store's: in a box under its own key from the copy's creation; null: no copy can be made now, the hold stands), opens() a
//     copy's bytes back for the once-per-content compare (null: it cannot be judged — not this one). No road: the bytes as they are.
//   A STORE OF ONE PLAIN VALUE (B-f276, r4721, lane lg-vault-stages — the telemetry instance id, a machine's link token): its read
//     again is judged by the store's own `parse` (JSON stays the default: no store on the helper moves) — the same answer its start
//     gave the caller's own SR.storeAnswer.
const fs = require('fs');
const path = require('path');
const SR = require('./store-read.js');
const SRD = require('./store-reads.js');   // B-574d (r5826): a store's first read noted — the hub's writer reads its folder then (PURE, no writer loaded here)
const NO_LINK = new Set(['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EXDEV']);   // a hard link the FILESYSTEM refuses (not a name there)
/** THE COPY WRITTEN WHOLE (主开发 r3144): under a PART name (hidden — `.<name>.part`, never a copy's prefix: no reader lists it),
 *  0600 from its first byte, synced, then put in place by an exclusive hard link only when whole (a filesystem with no links: an
 *  exclusive copy, removed if it fails part-way — it is ours). A write or a sync that fails removes the part and fails the keep:
 *  no short file is ever left at a copy's name. → { ok } | { error } */
async function writeWhole(to, buf, log = () => { }) {
  const part = path.join(path.dirname(to), '.' + path.basename(to) + '.part');
  let fh = null;
  try { fh = await fs.promises.open(part, 'wx', 0o600); await fh.writeFile(buf); await fh.sync(); }
  catch (e) {
    if (fh) { try { await fh.close(); } catch (e2) { log(`the part written for ${to} did not close after its write failed (${(e2 && e2.code) || e2})`); } }
    await fs.promises.unlink(part).catch(() => { }); return { error: e };
  }
  try { await fh.close(); } catch (e) { await fs.promises.unlink(part).catch(() => { }); return { error: e }; }   // a close that fails fails the keep (its bytes may not be whole)
  try { await fs.promises.link(part, to); }
  catch (e) {
    if (!e || !NO_LINK.has(e.code)) { await fs.promises.unlink(part).catch(() => { }); return { error: e }; }
    try { await fs.promises.copyFile(part, to, fs.constants.COPYFILE_EXCL); }
    catch (e2) { if (!e2 || e2.code !== 'EEXIST') await fs.promises.unlink(to).catch(() => { }); await fs.promises.unlink(part).catch(() => { }); return { error: e2 }; }
  }
  await fs.promises.unlink(part).catch(() => { });
  return { ok: true };
}
const COPY_LOOK = 20;   // the newest copies of torn bytes compared at a keep (more beside one store are a person's to clear)
const CEILING = 4;      // round wom600meg (2): the helper's reads in flight across ALL stores (the hub's file pool is shared)
const READ_MS = 60_000; // 2b (主开发 r3790): a read again that has not answered in this long is SAID (once a hold) and let go as the try's
                        // own — its answer is judged the moment it comes, and no second read starts while it hangs (one pool thread)
const SLOW = Symbol('a read past its bound');
let active = 0;         // …the reads (with their copies) in flight now, every store's
let keys = 0;           // the opaque keys the list hands out (a hold's full path stays inside)
/** a read's answer → the hold's code: the error's own CODE or NAME (a word), never its message (which may name a path) */
function codeOf(a) {
  const e = a && a.error, c = e ? (e.code || e.name) : (a && a.code);   // (an answer with no error object: its own code, clamped the same)
  if (typeof c === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(c)) return c;
  return a && a.state === 'corrupt' ? 'torn bytes' : 'unreadable';
}
const LIVE = new Set(); // every hold made and not stopped (holds() reads their facts)
// B-f276 unit B (主开发 r3032, lane bl-phone-ui): THE SET's CHANGE — a hold begun, lifted or stopped tells its listeners (the family's ONE
// notice: src/server/held-lists.js broadcasts the list); a listener's throw never reaches a store
const CHANGE = new Set();
const changed = () => { for (const fn of [...CHANGE]) { try { fn(); } catch { /* a listener's own */ } } };
function onHoldsChange(fn) { if (typeof fn !== 'function') return () => {}; CHANGE.add(fn); return () => CHANGE.delete(fn); }

/** the words of an APPEARED hold (r3691), the same for every store: what happened, that nothing was written over it, what comes next */
/** THE FIRST LANDING's MARK — ONE OWNER (主开发 r5778: MUST 2 and should 3; this helper's create() and src/task-groups.js both hold
 *  one). Its OWN facts, never the hold's code: «the writer holds an appeared mark of the file» is set when the writer met a file
 *  that appeared and cleared ONLY when {exclusive: false} is actually handed — a hold whose code changes meanwhile (a read again
 *  that answers ENOENT, EIO, a torn file) never strands the mark (the release then dropped every later change at the writer and
 *  answered acts «kept»). `missingRead()` a read answered «not there» (the next write an exclusive create); `appeared()` the writer
 *  (or landFirst) met the file; `lifted({missing})` the store took the file in, or found it gone again; `landed()` a write of its
 *  own landed by itself (landFirst's road); `options()` the next whole write's {exclusive} — once each */
function landingMark() {
  let firstOwed = false, marked = false, clearOwed = false, againOwed = false;
  return {
    get firstOwed() { return firstOwed || againOwed; },   // r5999 (e): a file found gone again owes the synchronous writers' exclusive landing too (landFirst)
    get marked() { return marked; },
    missingRead() { if (!marked) firstOwed = true; },
    appeared() { firstOwed = false; againOwed = false; marked = true; },   // r6116 (1): the again-owed create MET a file — spent; the lift that adopts it clears the mark (never a link again over its own adopted file)
    // r5999 (e): a marked store that finds the file GONE again still owes an EXCLUSIVE create (r5778's first must, in its own words: a
    // file that reappears between the lift and the write is never written over) — the writer's mark cleared with it ('again')
    lifted({ missing = false } = {}) { if (marked) { if (missing) againOwed = true; else clearOwed = true; firstOwed = false; } else if (missing) firstOwed = true; },
    landed() { firstOwed = false; clearOwed = false; againOwed = false; marked = false; },
    options() { if (firstOwed) { firstOwed = false; return { exclusive: true }; } if (againOwed) { againOwed = false; clearOwed = false; marked = false; return { exclusive: 'again' }; } if (clearOwed) { clearOwed = false; marked = false; return { exclusive: false }; } return {}; },
  };
}
const APPEARED_WORDS = (name) => `${name} was found after VibeSpace started and has not been read yet — nothing was written over it; VibeSpace reads it again by itself`;
function create({ file, parse = JSON.parse, valid = () => true, aside, words, code, log = () => { }, onLift = null, now = Date.now, readMs = READ_MS, copy = null } = {}) {   // readMs: a number, or a function asked at each read (a store's own knob); parse: B-f276 (r4721) a store of ONE plain value names its own (JSON the default)
  if (!file || typeof aside !== 'function' || typeof words !== 'function' || !code) throw new Error('store-read-hold: file, aside, words and code are required');
  if (copy && (typeof copy.bytes !== 'function' || typeof copy.opens !== 'function')) throw new Error('store-read-hold: a copy road is { bytes, opens }');
  const name = path.basename(file);
  SRD.note(file);   // B-574d: the store reads its file now — the folder it may write into later is the folder it reads now
  let held = null, tries = 0, timer = null, busy = false, missingAt = 0, stopped = false, saveSaid = false, tornLift = null, nextAt = 0, waitingSince = 0, waitSaid = false, unlikeSaid = false, keepFailSaid = false, emptySaid = false;   // r3986: said once a hold each (r4039 (b): the empty file's)   // waitingSince: a read past its bound (2b)   // nextAt: B-f276 unit B — the armed read again's due time (the family's notice says the next try)
  // THE FIRST LANDING (主开发 r3616 / r3691): a start that read «not there» owes its FIRST write as an exclusive create — a file that
  // appeared since (a network folder that answered «not there» once, a file put back during the boot) is never written over
  const mark = landingMark(); let secondFile = null;   // r5778 MUST 2: the mark's one owner
  const prefix = path.basename(aside(''));   // the copies' common head (`<file>.corrupt-`)
  const onErr = (e) => { log(`${file}: a read again failed: ${(e && e.message) || e}`); arm(); };
  function arm() {
    if (stopped || !held || timer) return;
    const ms = SR.retryDelay(++tries);
    nextAt = now() + ms;
    timer = setTimeout(() => { timer = null; again().catch(onErr); }, ms);
    timer.unref?.();
  }
  /** a copy on disk IS these bytes? — byte for byte (a store's copy road: its bytes opened back first) */
  const sameAs = (on, buf) => { const back = copy ? copy.opens(on) : on; return Buffer.isBuffer(back) && back.equals(buf); };
  /** the torn bytes' copy, OFF the loop. A copy of THESE bytes already beside the store (the same size, the same bytes — the newest
   *  COPY_LOOK copies are compared) IS their copy: nothing new is made. Else an exclusive create of the caller's dated name (0600 — a
   *  store may hold sealed secrets) → the copy's basename, or null (no place for it) */
  async function keep(buf) {
    const dir = path.dirname(file);
    let names = [];
    try { names = (await fs.promises.readdir(dir)).filter((n) => n.startsWith(prefix)).sort().slice(-COPY_LOOK); } catch { names = []; }
    for (const n of names.reverse()) {
      try { const p = path.join(dir, n); const st = await fs.promises.stat(p); if (st.isFile() && (copy || st.size === buf.length) && sameAs(await fs.promises.readFile(p), buf)) return n; } catch { /* not this one */ }
    }
    let bytes = buf;   // r3932: a store's copy road writes its own bytes (sealed from the copy's creation); none now ⇒ the hold stands
    if (copy) { try { bytes = copy.bytes(buf); } catch { bytes = null; } if (!Buffer.isBuffer(bytes)) return null; }
    for (let k = 0; k < 5; k++) {
      const to = aside(String(now()) + (k ? '-' + k : ''));
      const w = await writeWhole(to, bytes, log);   // r3144: whole under a part name, synced, put in place only when whole
      if (w.ok) { const c = COPIES.get(file + '\n' + prefix); if (c) c.invalidate(); return path.basename(to); }   // (a copy added: its store's copies' answer read again)
      if (!w.error || w.error.code !== 'EEXIST') { keepWhy = (w.error && (w.error.code || w.error.name)) || 'not written'; return null; }
    }
    keepWhy = 'no free name'; return null;
  }
  let keepWhy = null;   // r3986 (3): why the last copy could not be made (its error's code — never a path), for the journal's one line
  /** r3986 — THE LAW: «TORN» IS A VERDICT ABOUT THE FILE, NEVER ABOUT ONE READ. Before a hold lifts as torn, ONE more look at the file
   *  (off the loop): its size and its bytes. → the FILE's own bytes when both looks agree and the file's size states them (a size of zero
   *  that the file's own size also states, too); null when they disagree, the answer is shorter than the file, or the file did not answer:
   *  that is a FAILED READ — the store stays held and is read again on the ladder. Its cost: one stat and one read, at a torn answer only */
  async function fileConfirms(buf) {
    try {
      if (!Buffer.isBuffer(buf)) return null;
      const st = await fs.promises.stat(file);
      if (!st.isFile() || st.size !== buf.length) return null;
      const again2 = await fs.promises.readFile(file);
      return Buffer.isBuffer(again2) && again2.length === st.size && again2.equals(buf) ? again2 : null;
    } catch { return null; }
  }
  /** THE START: store-read's answer of the caller's one read → 'data' | 'missing' | 'held' */
  function start(a) {
    if (a && (a.state === 'data' || a.state === 'missing')) { if (a.state === 'missing') mark.missingRead(); return a.state; }
    const torn = !!a && a.state === 'corrupt';
    held = { code: torn ? 'torn bytes' : codeOf(a), why: (a && a.why) || null, since: now(), torn };
    log(torn ? `${file} did not parse (${held.why}) — held while its bytes are copied aside; then it starts empty`
      : `${file} could not be read (${held.code}) — held: nothing is written over it, changes to it are refused, and it is read again off the main loop`);
    if (torn) Promise.resolve().then(again).catch(onErr); else arm();   // torn: the copy at once (off the loop); failed: the ladder
    changed();   // B-f276 unit B: the family's notice hears the set change
    return 'held';
  }
  /** ONE read again, off the loop → true when the hold lifted. ONE in flight a store (the read AND its copy), at most CEILING across
   *  the family; a try that meets either waits for its next rung (armed first). 2b (r3790): a read past its bound (READ_MS) is SAID
   *  once and let go as the try's own (→ false): the hold's facts carry `waiting` (its since), no second read starts while it hangs,
   *  and its answer is judged the moment it comes (a dropped late answer kept slow storage held for ever) */
  async function again() {
    if (!held || stopped) return false;
    arm();   // the next try armed FIRST: a try that meets one in flight, the ceiling, or a read that fails never ends the tries
    if (busy || active >= CEILING) return false;
    busy = true; active++;
    const p = fs.promises.readFile(file).then((buf) => ({ text: buf.toString('utf8'), buf }), (error) => ({ error }));
    const ms = Number(typeof readMs === 'function' ? readMs() : readMs) || READ_MS;
    let tm = null;
    const first = await Promise.race([p, new Promise((r) => { tm = setTimeout(() => r(SLOW), ms); tm.unref?.(); })]);
    clearTimeout(tm);
    if (first !== SLOW) return judge(first);
    waitingSince = now();
    if (!waitSaid) { waitSaid = true; log(`${file}: a read again has not answered in ${ms / 1000} s — its answer is used the moment it comes; no second read starts meanwhile`); }
    changed();   // the notice hears it (the row's words may say the read waits)
    p.then((late) => judge(late)).catch(onErr);
    return false;
  }
  /** one read's answer (a try's, or a late one's) — lifts the hold, or keeps it; the read's turn ends here */
  async function judge(read) {
    let a;
    try {
      waitingSince = 0;
      if (!held || stopped) return false;
      a = SR.storeAnswer(read, { parse, valid });
      if (a.state === 'unreadable') { held.code = codeOf(a); missingAt = 0; held.emptyOnce = false; return false; }
      if (a.state === 'missing' && !missingAt) { missingAt = now(); held.emptyOnce = false; return false; }   // r4069: any judged read between two empty ones breaks their row
      if (a.state === 'corrupt') {
        // r4039 (a): the second look has the FIRST read's bound and words — past it the hold says a read waits (its slot stays this
        // read's until the file answers: one read in flight a store)
        const look = fileConfirms(read.buf), lookMs = Number(typeof readMs === 'function' ? readMs() : readMs) || READ_MS;
        let tmL = null;
        let fileBytes = await Promise.race([look, new Promise((r) => { tmL = setTimeout(() => r(SLOW), lookMs); tmL.unref?.(); })]);
        clearTimeout(tmL);
        if (fileBytes === SLOW) {
          waitingSince = now();
          if (!waitSaid) { waitSaid = true; log(`${file}: a read again has not answered in ${lookMs / 1000} s — its answer is used the moment it comes; no second read starts meanwhile`); }
          changed();
          fileBytes = await look;
          waitingSince = 0;
        }
        if (!held || stopped) return false;
        if (!fileBytes) {
          held.code = 'a read unlike the file';
          held.emptyOnce = false;   // r4069: a read unlike the file breaks the empty answers' row
          if (!unlikeSaid) { unlikeSaid = true; log(`${file}: a read answered bytes the file does not hold (its size or a second look disagrees) — it stays held and is read again; nothing is copied or written`); }
          return false;
        }
        // r4039 (b): an EMPTY file (its size says zero, both looks agree) lifts as torn only on TWO rungs in a row — a mount wrong about
        // everything for one moment must not empty a store; a file truly of size zero lifts a rung later. IN A ROW (r4069): every other
        // answer judged between them (unreadable, missing, a read unlike the file, a torn file of bytes) resets the mark
        if (fileBytes.length === 0 && !held.emptyOnce) {
          held.emptyOnce = true; held.code = 'empty, read once more';
          if (!emptySaid) { emptySaid = true; log(`${file}: the file is empty (its size says zero and two reads agree) — it stays held and is read once more before it starts empty`); }
          return false;
        }
        if (fileBytes.length) held.emptyOnce = false;   // r4069: a torn file of bytes breaks it too (its copy may fail: it stays held)
        held.torn = true;
        keepWhy = null;
        const kept = await keep(fileBytes);   // what is kept aside is THE FILE as it stands, never one read's answer
        if (!held || stopped) return false;
        a = SR.afterSetAside(a, kept);
        if (a.state === 'unreadable') {
          held.code = 'torn bytes, not copied';
          if (!keepFailSaid) { keepFailSaid = true; log(`${file}: its torn bytes could not be kept aside (${keepWhy || 'not written'}) — it stays held, nothing is written over it, and it is read again`); }   // r3986 (3): said by name
          return false;
        }
      }
    } finally { busy = false; active--; }
    const was = held; held = null; tries = 0; missingAt = 0; saveSaid = false; waitSaid = false; unlikeSaid = false; keepFailSaid = false; emptySaid = false;
    // the first landing after the lift: a file that APPEARED is the store's own once read (the writer's mark of it cleared at the next
    // write, exclusive false); a file gone again owes its first write as an exclusive create once more. A TORN file is not gone: its
    // bytes stand at its name still, their copy beside them, and the next write goes over them (as an exclusive create it was refused, at every try)
    mark.lifted({ missing: a.state === 'missing' && !a.setAside });   // r5778 MUST 2: by the mark's own fact, never by the hold's last code
    if (timer) { clearTimeout(timer); timer = null; }
    if (a.setAside) tornLift = { copy: a.setAside, since: was.since, at: now() };
    log(`${file} read again (held since ${new Date(was.since).toISOString()}, ${was.code}): ${a.state === 'data' ? 'its records are back' : a.setAside ? `torn bytes, kept aside as ${a.setAside} — it starts empty` : 'the file is gone — it starts empty'}`);
    try { onLift?.(a.state === 'data' ? a.value : null, { was, setAside: a.setAside || null }); } catch (e) { log(`${file}: its lift's hooks failed: ${(e && e.message) || e}`); }
    nextAt = 0; changed();   // B-f276 unit B: lifted — the notice hears it
    return true;
  }
  const facts = () => (held ? { file: name, code: held.code, since: held.since, ...(waitingSince ? { waiting: waitingSince } : {}) } : null);   // waiting: a read past its bound (2b)
  /** the refusal BY NAME (503, the caller's code) — `what` the change refused */
  const refusal = (what) => Object.assign(new Error(`${what}: ${held && held.code === 'appeared' ? APPEARED_WORDS(name) : words(facts())}`), { code, status: 503 });
  const key = 'h' + (++keys);
  const H = {
    start, again, refusal, held: facts,
    /** a lift from torn bytes in this run: { copy, since, at } (the copy's basename) — null when none */
    torn: () => (tornLift ? { ...tornLift } : null),
    /** a door's guard: throws the refusal while held */
    refuse(what) { if (held) throw refusal(what); },
    /** the words a person reads while held (null: not held) */
    words: () => (held ? (held.code === 'appeared' ? APPEARED_WORDS(name) : words(facts())) : null),
    /** the caller's save asks it: false while held — nothing is written over the file (said ONCE a hold in the journal) */
    writable(what = 'a write') { if (!held && !secondFile) return true; if (!saveSaid) { saveSaid = true; log(`${what} to ${file} was refused: ${secondFile ? `its first write left a second name of it (${secondFile}) that could not be removed — nothing more is written until a restart` : 'the file could not be read, and nothing is written over it until it reads'}`); } return false; },
    /** THE FIRST LANDING's options for the store writer's dirty() (r3616): {exclusive: true} ONCE after a «not there» start (the writer
     *  links its temp to the name: a file that appeared is refused, EEXIST, nothing written), {exclusive: false} once after the lift of
     *  an appeared hold (the writer's mark of it cleared), else {} */
    firstLanding() { if (held) return {}; return mark.options(); },
    /** the store writer (or landFirst) met a file that APPEARED since this start read it missing: HELD by the code «appeared» — its file
     *  is there and was never read, nothing is written over it, it is read again off the loop and the lift ADOPTS it (onLift) */
    appeared() {
      if (stopped || (held && held.code === 'appeared')) return;
      mark.appeared();
      held = { code: 'appeared', why: 'its file appeared after this start read it «not there»', since: now(), torn: false };
      log(`${file} appeared after this start read it «not there» — held: nothing is written over it, changes to it are refused, and it is read again off the main loop`);
      arm(); changed();
    },
    /** THE SYNCHRONOUS WRITERS' first landing (r3616 line 3): the temp written and synced by the caller, put in place by
     *  rename — the FIRST time after a «not there» start by a hard link instead (EEXIST: the file appeared — the temp removed, the
     *  store HELD «appeared», false). A filesystem that refuses links: ONE existence check, then the rename (THE WINDOW OF ONE CHECK:
     *  a file that appears between the two is written over). → true (landed) | false (held, nothing written) */
    landFirst(tmp, to = file) {
      if (!mark.firstOwed) { fs.renameSync(tmp, to); mark.landed(); return true; }
      try { fs.linkSync(tmp, to); }
      catch (e) {
        if (e && e.code === 'EEXIST') { try { fs.unlinkSync(tmp); } catch { } H.appeared(); return false; }
        if (!e || !NO_LINK.has(e.code)) throw e;
        if (fs.existsSync(to)) { try { fs.unlinkSync(tmp); } catch { } H.appeared(); return false; }   // the window of one check
        fs.renameSync(tmp, to); mark.landed(); return true;
      }
      mark.landed();
      // the temp is now a SECOND NAME of the store file: a later write that opens it would truncate the live file — removed, else set
      // aside, else nothing more is written in this life (said once)
      try { fs.unlinkSync(tmp); } catch { try { fs.renameSync(tmp, `${tmp}.linked-${now()}`); } catch { secondFile = path.basename(tmp); log(`${file}: the temp of its first write could not be removed — nothing more is written over it in this life`); } }
      return true;
    },
    stop() { const listed = !!held || !!tornLift; stopped = true; LIVE.delete(H); if (timer) { clearTimeout(timer); timer = null; } if (listed) changed(); },
    file,
    /** (the list's row — holds() below) */
    _key: key,
    _entry: () => (held ? { key, file: name, code: held.code, since: held.since, torn: !!held.torn, copy: null, held: true, next: nextAt || null }
      : tornLift ? { key, file: name, code: 'torn bytes', since: tornLift.since, torn: true, copy: tornLift.copy, held: false } : null),
  };
  LIVE.add(H);
  return H;
}

/** THE KEPT COPIES' QUESTION (主开发 r3115 (2) — the family's law: A REMOVER NEVER REMOVES WHAT A KEPT COPY OF TORN BYTES STILL
 *  NAMES). copiesOf({ file, prefix }) → { names(id), ready(), refresh() } for a store whose torn bytes are kept beside it under
 *  `prefix…` (the store's own set-aside name; a store not on this helper hands its own). `names(id)` answers from MEMORY — true when
 *  one of the newest COPY_LOOK copies holds the id as it is written in the file (a JSON string: `"<id>"`), false when none does;
 *  an id that cannot be judged (the copies not read yet, their folder or a copy did not answer) is NAMED (unknown keeps). The
 *  copies are read OFF THE LOOP — again when a copy is added here, and once a minute at most while asked (a copy a person cleared
 *  is seen then), ONE read in flight a store — so a remover's tick makes no read of its own. It holds across restarts with no mark
 *  to lose: a person ends it by pairing the thing again (its id then in the live list) or by clearing the copy. */
const COPIES = new Map();
const RELIST_MS = 60e3;
const COPY_MAX = 8 * 1024 * 1024;   // a copy bigger than this is not read whole — its store's every id is NAMED (unknown keeps)
// round wjgchwl6a (9): the scan's TURN — about 1 MiB of whole lines; the loop is given back between turns (measured alone on the test
// machine: a made-up jobs list of 4.97 MiB took 120–135 ms in ONE turn — at the 8 MiB bound that nears the 250 ms law)
const SCAN_TURN = 1024 * 1024;
/** a copy's text → its turns: pieces of about SCAN_TURN that end at a line's end (a JSON string never spans a line, so the scan's
 *  pairing holds across turns) — ONE turn for a small copy, or for a copy written on one long line. (A key's list that `omit` leaves
 *  out and that spans two turns stays in: unknown keeps — hosts' copies are kilobytes, one turn) */
function turnsOf(text) {
  const out = [];
  let at = 0;
  while (at < text.length) {
    let end = Math.min(text.length, at + SCAN_TURN);
    if (end < text.length) { const nl = text.indexOf('\n', end); end = nl < 0 ? text.length : nl + 1; }
    out.push(text.slice(at, end)); at = end;
  }
  return out.length ? out : [''];
}
/** the ids a copy holds — every JSON string in its bytes, read ONCE at the copy's read (round wxzvih2as: an ask is then a Set lookup,
 *  never a search of every copy's text on the loop) */
function idsOfText(text, omit = []) {
  // round wjgchwl6a (7): a key's own list of strings (hosts' removed list) is left out — a machine a person removed long ago is never
  // «named» again by a later tear's copy (a cut list, its closing bracket torn off, stays in: unknown keeps)
  let t = text;
  for (const k of omit) t = t.split(new RegExp('"' + k + '"\\s*:\\s*\\[[^\\]]*\\]')).join('""');
  // round wjgchwl6a (3): a string of ANY length is matched whole and only the short ones (≤ 240) are kept — a long one never shifts the
  // quotes' pairing for the rest of a one-line copy
  const out = new Set(), re = /"((?:[^"\\\n]|\\.)*)"/g;
  let m; while ((m = re.exec(t))) { const s = m[1]; if (s.length > 240) continue; try { out.add(JSON.parse('"' + s + '"')); } catch { out.add(s); } }
  return out;
}
/** copiesOf({ file, prefix, log, omit }): `log` (optional) hears ONE line when the copies cannot be read (said again only after a read
 *  that answered); `omit` = keys whose list of strings is no id (hosts: removedIds). A read that FAILS keeps every id NAMED; a read
 *  that HANGS keeps its turn for good (every later ask joins it) — every id then stays named, the safe side, said by the bound of
 *  the caller that awaits it (machine-mounts' restore races it against 20 s) */
function copiesOf({ file, prefix, log = null, omit = [] } = {}) {
  if (!file || !prefix) throw new Error('store-read-hold: copiesOf needs the file and its copies\' prefix');
  const keyOf = file + '\n' + prefix;
  if (COPIES.has(keyOf)) return COPIES.get(keyOf);
  const dir = path.dirname(file);
  let ids = null, failed = false, listedAt = 0, listed = null, inflight = null, againAfter = false, gen = 0, saidFail = false, cut = false;   // cut: more copies than the look reads (an older one is not read)
  const sayFail = (e) => {
    if (saidFail || typeof log !== 'function') return;
    saidFail = true;
    try { log(`[store-read-hold] the kept copies of ${file} could not be read (${(e && (e.code || e.message)) || e}) — every id stays named (kept) until they are read`); } catch { }
  };
  /** one read of the copies — the promise settles after the FOLLOW-UP read when one was asked meanwhile (an awaiting caller judges by
   *  the newest answer); round wjgchwl6a (1): a read that ends under an OLDER generation (an invalidation came meanwhile) sets nothing */
  function refresh() {
    if (inflight) { againAfter = true; return inflight; }   // a read asked while one is in flight (a copy made meanwhile): one more after it
    const g = gen;
    const one = (async () => {
      try {
        const every = (await fs.promises.readdir(dir)).filter((n) => n.startsWith(prefix)).sort(), all = every.slice(-COPY_LOOK);
        if (g !== gen) return;   // invalidated meanwhile: the follow-up reads
        listedAt = Date.now(); cut = every.length > all.length;
        if (ids && !failed && listed && listed.join('\n') === all.join('\n')) return;   // the same copies: the answer stands
        const set = new Set();
        for (const n of all) {
          const p = path.join(dir, n);
          if ((await fs.promises.stat(p)).size > COPY_MAX) throw new Error(`${n} is over the copies' bound`);   // unknown keeps
          const turns = turnsOf(await fs.promises.readFile(p, 'utf8'));
          for (let k = 0; k < turns.length; k++) { for (const x of idsOfText(turns[k], omit)) set.add(x); if (k + 1 < turns.length) await new Promise((r) => setImmediate(r)); }   // the loop is given back between turns
        }
        if (g !== gen) return;   // the generation check: an old read never puts its answer back over an invalidation
        ids = set; listed = all; failed = false; saidFail = false;
      } catch (e) { if (g !== gen) return; failed = true; listedAt = Date.now(); sayFail(e); }
    })();
    inflight = one.then(() => { inflight = null; if (againAfter) { againAfter = false; return refresh(); } return undefined; });
    return inflight;
  }
  const C = {
    /** true: a kept copy names `id` — or it cannot be judged (unknown keeps); false: no kept copy names it */
    names(id) {
      if (!inflight && Date.now() - listedAt >= RELIST_MS) refresh().catch(() => { });
      if (!ids || failed) return true;
      return ids.has(String(id));
    },
    /** the copies were read (false: every id is named) */
    ready: () => !!ids && !failed,
    /** part one's words follow (r3792): the copies were read AND none was left out of the look (false: an id no copy read names may
     *  still be named by an older copy — a caller that SAYS «no copy names it» says unknown instead) */
    whole: () => !!ids && !failed && !cut,
    refresh,
    /** round wxzvih2as's MUST: THE ANSWER IS NEVER OLDER THAN THE NEWEST COPY THIS PROCESS MADE — a store that makes its own copy of
     *  torn bytes calls this right after: every id is NAMED until the copies are read again (off the loop) */
    invalidate() { gen++; ids = null; listed = null; listedAt = 0; refresh().catch(() => { }); },
    /** read the copies if they were never read (one listing at most — a caller that asks often never re-lists by itself) → a promise
     *  that settles once the read in flight (if any) has ended */
    warm() { if (!ids && !inflight) refresh().catch(() => { }); return inflight ? inflight.catch(() => { }) : Promise.resolve(); },
  };
  COPIES.set(keyOf, C);
  return C;
}

/** THE LIVE HOLDS (round wom600meg (3)): every hold alive, and every lift from torn bytes of this run (held: false, its copy named) —
 *  a frozen list of frozen rows; nothing here acts */
function holds() { const out = []; for (const h of LIVE) { const e = h._entry(); if (e) out.push(Object.freeze(e)); } return Object.freeze(out); }
/** a read again of ONE held store — by its row (or the row's key), else by a base name that ONE held store alone carries (two stores
 *  of one base name in two folders match neither) → true when it lifted (false: not held, not found, ambiguous, or its turn not come) */
async function readAgainOf(which) {
  const key = which && typeof which === 'object' ? which.key : String(which || '');
  for (const h of LIVE) if (h._key === key) return h.held() ? h.again() : false;
  const named = [...LIVE].filter((h) => path.basename(h.file) === key && h.held());
  return named.length === 1 ? named[0].again() : false;
}

module.exports = { create, holds, readAgainOf, onHoldsChange, copiesOf, CEILING, APPEARED_WORDS, landingMark, _idsOfText: idsOfText, _turnsOf: turnsOf };   // _idsOfText, _turnsOf: a suite's measure of the scan
