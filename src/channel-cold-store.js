'use strict';
// B-f37d C1b (lane bl-scratch, 主开发 r6756 / r7257 / r7298): THE COLD ARCHIVE's STORE — an account's born-cold threads at rest in
// data/channels/<account>/cold/ (C1a's segments, src/channel-cold-format.js; their index, src/channel-cold-index.js), on the main
// thread. start() IS CALLED FOR A PERSON's ACT ALONE, by two roads: the engine's coldStartOwed, and a mailbox's link (channels-cold-doors.js
// orphanFor). Nothing is opened at require nor before start(); the reader thread (src/channel-cold-worker.js) is made at the first need after it.
// THE MAIN THREAD TOUCHES NO BYTE OF THE ARCHIVE (kb-design-lessons §19): no read, stat or list here and no synchronous disk call —
// the reader reads, the store writer (src/store-writer.js, its own thread) writes.
// THE LANDING (F2) — a kill between any two steps loses no thread and lands none twice (the index's dead rule counts a re-landed
// thread once): (1) the segment, ONE whole write, an EXCLUSIVE create (`exclusive: true`): a name that stands is a stray of an
// earlier kill — its number BURNED (listed, the file left and never read) and the next taken; (2) durable(segment); (3) the manifest
// names it (a whole write; an exclusive create while there is none); (4) durable(manifest); (5) only then the caller moves its cursor.
// THE ARRAYS, ONE WRITER A BYTE (r7298 (1)): after the reader posts a generation NO thread writes its H, A, O, K, T; F (the shadow
// bits) is written by THIS thread alone. The reader MAY read F while this thread writes it, so nothing the reader builds depends on
// F being current: THE SWAP SHADOWS AGAIN — in ONE turn, the new generation by one assignment (b), every print of the NEW segment
// that is hot (a), every print shadowed while the merge ran (d), then the tail's drop (b). Pages and counts never read the tail (c).
// There is no unshadow (e): a hot print leaves only with its whole account (forgetAccount, the purge's head).
// THE VERDICTS (F7), met by the read that needs them: TORN (a segment refused by name, missing or short — written into the manifest
// with its reason, its threads in no array or count, the file left, its number used); HELD (the manifest does not parse, has
// another shape or a newer version, or is another account's or owner's: no arrays, a landing refused `cold-held`, nothing deleted
// or rewritten); LOST (no manifest while the record's check says next = N > 0: a new one made, exclusive, at N — no old name is
// written over); LOST TAIL (the manifest's next below the record's check: «listing owed again», said); ADOPTABLE (the same owner,
// another link: not counted until the switch). A READ THAT FAILED (EIO, a deadline) IS NO ANSWER: nothing is marked; a keyed answer
// is 503 `archive-unreadable`, and the next need asks again.
// THE CURE OF ITS ROUND (lane hub-loop-stalls, 主开发 r8142): THE READER's BOUND IS PROGRESS — a keyed read is bound from its post (it
// starts at once), a walk (build, merge, scan, newest) from when it STARTS and again after every segment, never the wait in the
// reader's queue; A CALL BELONGS TO ITS THREAD — a thread's exit answers only its own calls; THE CEILING IS ONE RULE — the SUM of every
// account's arrays against the one ceiling the census row states, asked before each build and each merge, and past it nothing grows
// (a landing is refused by name); after every await the account's «gone» is read again; a segment is read at the manifest's size;
// no stuck state without a road out (a burn run goes on where it stopped; no manifest is MADE while the owner is not known).
const path = require('path');
const crypto = require('crypto');
const F = require('./channel-cold-format.js');
const X = require('./channel-cold-index.js');
const CB = require('./cache-bounds.js');

const COLD = 'cold', MANIFEST = 'manifest.json', MANIFEST_V = 1, MANIFEST_KIND = 'vs-cold-manifest';
const WORKER_FILE = path.join(__dirname, 'channel-cold-worker.js');
const segName = (n) => `seg-${String(n).padStart(6, '0')}.vsc`;
const sum = (b) => crypto.createHash('sha1').update(b).digest('hex');
const DEADLINE_MS = 30000;           // a reader STEP's bound (r8142 (2)): a keyed read whole, or ONE segment of a walk, from when that work STARTS —
                                     // never the wait in the reader's queue; past it 503, the thread ended through its handle, made again at the next need
const BOOT_MS = 30000;               // r8359 (2): a reader thread's own start — not a step: its calls' bounds start when it says it is up
const KEYED = new Set(['manifest', 'rows', 'forget', 'runPage', 'runKey']);   // the calls the reader starts AT ONCE (its own KEYED set, and the forget): bound from the post
const ENDED_MAX = 2;                 // row B-e5ba: readers ended at their deadline whose thread still stands at the disk; past it none is started
const READS_MAX = 4;                 // B-f37d C3 (主开发 r8393 (h)): an account's keyed cold reads in flight at once — the rest wait in memory
const SLICE = 5000;                  // C3 (r8393 must 1): hot prints set again a slice — then a turn (m4: a slice under 7 ms on the quiet machine)
const HEADS_MAX = 64, HEADS_MAX_BYTES = 64 * 1024;   // C4a (主开发 r8567 line 8): an account's kept heads — 64 rows or 64 KB, whichever first
const PARSE_SLICE = 400;             // C4a (主开发 r8567): a list page's lines parsed a turn (2 x PAGE_MAX) — a longer tie run in slices, a turn between
// C5 unit B (ii) (主开发 r9321 / r9406): THE TIE RUN's CAP — a run of one time longer than RUN_CAP is never listed as candidates; its
// ORDER (by key) is the READER's, kept there for at most RUN_KEEP runs and RUN_KEEP_BYTES (a run past that is ordered again for each
// page: a slower page, never a wrong or a cut one); the main thread asks it a page at a time and holds that page only
const RUN_CAP = 400, RUN_KEEP = 4, RUN_KEEP_BYTES = 32 * 1024 * 1024;
const TORN_CODES = { ENOENT: 'missing', ESHORT: 'size', ESIZE: 'size' };   // C4a (r8627): a read's code that says its segment is not what was built
const OWED_MERGE_MAX = 4;            // r8142 (4): landed segments waiting for their merge (each up to 2 048 rows on the heap, in the tail) — past it a landing waits by name
// the widest segment the format can build (an upper bound): a manifest naming a larger one has another shape — nothing is allocated for it
const SEG_BYTES_MAX = F.HEAD_BYTES + 8 + F.MAX_ROWS * (24 + F.MAX_ENTRY + 1 + F.MAX_LINE + 1);
const BURN_MAX = 16;                 // numbers burned IN A ROW by one landing before it stops, said (each a stray of an earlier kill)
const BURNED_KEEP = 64;              // r7298 (6): the manifest lists the newest 64 burned numbers — one a kill; an older one's file stays unread, as every unlisted name does
const ARRAYS_MAX_BYTES = 128 * 1024 * 1024;   // PROVISIONAL (r7298 (2)): 29 B a thread — ~51 MB at ten times, twice during a merge; THE SUM of every account's (r8142 (4))
const named = (code, message, status = 409) => Object.assign(new Error(message), { code, status });

/** the manifest's own judgement: null when it is one this build reads, else why it is HELD */
function heldWhy(r, acct) {
  if (r.unparsed) return 'its manifest does not parse';
  const m = r.json;
  if (!m || typeof m !== 'object' || Array.isArray(m) || m.kind !== MANIFEST_KIND || !Number.isSafeInteger(m.v)) return 'its manifest has another shape';
  if (m.v > MANIFEST_V) return `its manifest is of a newer version (${m.v})`;
  if (m.v !== MANIFEST_V) return 'its manifest has another shape';
  if (m.acct !== acct) return 'its manifest is another account\'s';
  if (!Number.isSafeInteger(m.next) || m.next < 0 || m.next > F.MAX_SEG + 1) return 'its manifest has another shape';
  if (!Array.isArray(m.segs) || !Array.isArray(m.burned) || !Array.isArray(m.torn)) return 'its manifest has another shape';
  let prev = -1;
  for (const s of m.segs) {
    if (!s || !Number.isSafeInteger(s.seg) || s.seg <= prev || s.seg >= m.next || !Number.isSafeInteger(s.rows) || s.rows < 1 || s.rows > F.MAX_ROWS || !Number.isSafeInteger(s.bytes) || s.bytes < F.HEAD_BYTES || s.bytes > SEG_BYTES_MAX) return 'its manifest has another shape';
    prev = s.seg;
  }
  if (!m.burned.every((n) => Number.isSafeInteger(n) && n >= 0 && n < m.next) || !m.torn.every((t) => t && Number.isSafeInteger(t.seg) && typeof t.reason === 'string')) return 'its manifest has another shape';
  if (!(m.owner === null || (typeof m.owner === 'string' && /^[0-9a-f]{16}$/.test(m.owner))) || !Number.isSafeInteger(m.linkedAt)) return 'its manifest has another shape';
  return null;
}

function createColdStore({ dir, writer = null, now = () => Date.now(), log = console, segOf = null, workerPath = WORKER_FILE, deadlineMs = DEADLINE_MS,
  arraysMaxBytes = ARRAYS_MAX_BYTES, holdMs = 0, sliceMs = 0, onStep = null } = {}) {
  if (!dir) throw new Error('channel-cold-store: dir is required');
  const W = () => (typeof writer === 'function' ? writer() : writer) || require('./store-writer.js').storeWriter();
  const folderOf = (acct) => path.join(dir, (segOf || ((a) => require('./channel-store.js').safeSeg(a)))(acct), COLD);
  const warn = (line) => { try { (log.warn || log.log || console.warn).call(log, line); } catch { } };
  /** C5 unit D (主开发 r9321): the hub's own words at an account's ready and at a merge — none where the store is never started (it
   *  readies nothing and merges nothing); never a count of a real hub in a committed file, only the hub's own journal */
  const note = (line) => { try { (log.info || log.log || console.log).call(log, line); } catch { } };
  const mbOf = (b) => (b / 1048576).toFixed(1);
  const said = new Set();
  const sayOnce = (key, line) => { if (said.has(key)) return; said.add(key); warn(line); };
  // a test's seam (the suite's kill legs and its shadow-during-a-merge leg): called at each marked step — nothing in the product hands it
  const step = (name, acct) => { if (typeof onStep === 'function') onStep(name, acct); };
  const accts = new Map();
  let started = false, stopped = false, worker = null, seq = 1;
  const calls = new Map();
  const turn = () => new Promise((z) => setImmediate(z));
  // C4a (主开发 r8567 line 6): who listens for a change of an account's live set under its lists (the doors: ONE whole push a wave)
  const listeners = new Set();
  const changed = (acct) => { for (const fn of listeners) { try { fn(acct); } catch { } } };
  function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  // ── THE READER: one thread, made at the first need after start(); ended through its own handle (never a pid) ──
  // row B-e5ba (主开发 r19344): A THREAD ENDED AT A DISK THAT IS AWAY LEAVES WHEN THAT DISK ANSWERS, not before. ENDED_MAX may stand there; the next need makes no third: it waits for one to
  // leave, as long as a step may take, and is refused by the name of any read that did not come
  let endedStand = 0; const room = new Set();
  const roomOrRefused = () => new Promise((resolve, reject) => {
    const go = () => { clearTimeout(t); room.delete(go); resolve(); }, t = setTimeout(() => { room.delete(go); reject(named('archive-unreadable', `${endedStand} ended readers of the cold archive still stand at its disk: none is started beside them`, 503)); }, deadlineMs);
    if (t.unref) t.unref(); room.add(go);
  });
  function ensureWorker() {
    if (worker || !started || stopped) return worker;
    const { Worker } = require('worker_threads');
    const w = new Worker(workerPath, { workerData: { holdMs, sliceMs } });   // sliceMs: a test's own slowness of each sorting slice's turn (C5 unit A1)
    require('./worker-memory.js').trackWorker('channel-cold-reader', w);   // the memory census (src/worker-memory.js)
    w.unref();   // a hub that stops while a merge runs never waits on this thread
    // r8359 (2): THE THREAD's OWN START IS NOT A STEP — its keyed calls are bound from its «up», the start itself by BOOT_MS
    w.coldUp = false;
    w.bootTimer = setTimeout(() => { if (!w.coldUp) endReader(w, `it did not start in ${Math.round(BOOT_MS / 1000)} s`); }, BOOT_MS);
    if (w.bootTimer.unref) w.bootTimer.unref();
    w.on('message', (msg) => {
      if (msg && msg.ev === 'memory') return;
      if (msg && msg.ev === 'up') { w.coldUp = true; clearTimeout(w.bootTimer); for (const c of calls.values()) if (c.w === w && KEYED.has(c.op)) c.arm(); return; }
      const c = msg && calls.get(msg.id);
      if (!c) return;
      if (msg.progress) { c.arm(); return; }   // r8142 (2): a walk STARTED or read one more segment — its bound starts again
      if (msg.step) { try { if (c.onStep) c.onStep(msg.step); } catch { } return; }
      calls.delete(msg.id); clearTimeout(c.timer);
      if (msg.error) c.reject(Object.assign(named('archive-unreadable', `the cold archive could not be read (${msg.code || 'error'})`, 503), { readerCode: msg.code || null })); else c.resolve(msg);   // C4b: the reader's own code kept (ENOFOLDER, EIO…)
    });
    w.on('error', (e) => warn(`[channels] the cold archive's reader failed: ${(e && e.message) || e}`));
    w.on('exit', () => {
      if (worker === w) worker = null;
      clearTimeout(w.bootTimer);
      // r8142 (3): A CALL BELONGS TO ITS THREAD — this thread's exit answers ITS calls only; a call posted to the thread made after it stands
      for (const [id, c] of calls) { if (c.w !== w) continue; calls.delete(id); clearTimeout(c.timer); c.reject(named('cold-reader-ended', `the cold archive's reader ended during a ${c.op} — nothing of it was answered`, 503)); }
    });
    worker = w;
    return w;
  }
  /** THIS thread ended through its own handle (never a pid); a thread already replaced is not the current one's business */
  function endReader(w, why) { if (!w || w.coldEnded) return; w.coldEnded = true; if (worker === w) worker = null; warn(`[channels] the cold archive's reader was ended (${why}) — the next need starts it again`); endedStand++; w.terminate().catch(() => { }).then(() => { endedStand--; for (const go of [...room]) go(); }); }
  function call(op, payload, how = {}) {
    if (!worker && started && !stopped && endedStand >= ENDED_MAX) return roomOrRefused().then(() => call(op, payload, how));
    const w = ensureWorker(), os = how.onStep || null;
    if (!w) return Promise.reject(named('cold-not-started', 'the cold archive is not started', 503));
    return new Promise((resolve, reject) => {
      const id = seq++;
      const c = { resolve, reject, op, onStep: os, w, timer: null };
      // r8142 (2) THE BOUND IS PROGRESS: (re)armed when the work starts and after each segment it reads — a walk waiting in the reader's
      // queue is not charged the wait, a slow archive that moves is never cut; a step past the bound ends THIS thread
      c.arm = () => {
        clearTimeout(c.timer);
        c.timer = setTimeout(() => { if (!calls.delete(id)) return; reject(named('archive-unreadable', `the cold archive's reader made no progress in a ${op} for ${Math.round(deadlineMs / 1000)} s`, 503)); endReader(w, `a ${op} with no progress in ${Math.round(deadlineMs / 1000)} s`); }, deadlineMs);
        if (c.timer.unref) c.timer.unref();
      };
      if (KEYED.has(op) && w.coldUp) c.arm();   // a keyed read and a forget start at once: bound from the post — or from the thread's «up» (r8359 (2))
      calls.set(id, c);
      w.postMessage({ id, op, ...payload });
    });
  }

  function stateOf(acct) {
    let A = accts.get(acct);
    if (!A) {
      A = { acct, folder: folderOf(acct), gen: null, tail: [], hot: new Set(), sinceMerge: null, verdict: null, listingOwed: false, manifest: null, want: null, onDisk: false,
        owner: null, linkedAt: 0, ready: null, readyDone: false, landing: Promise.resolve(), owedMerge: [], merging: null, owed: false, idOk: null, gone: false, full: false, building: 0, overCeiling: false, burnFrom: 0, read: 0, pending: 0,
        reading: 0, waiters: [], promoting: new Set(), bornOverCold: 0, kept: null, heads: null, headsFill: null, tornNow: new Map() };   // kept: C4a's counts of the live generation (rows, dead, shadowed, live)
      accts.set(acct, A);
    }
    return A;
  }
  const goneErr = () => named('cold-gone', 'the account is being removed — nothing of its archive is read or written', 410);
  const manFile = (A) => path.join(A.folder, MANIFEST);
  const fresh = (A, next) => ({ v: MANIFEST_V, kind: MANIFEST_KIND, acct: A.acct, owner: A.owner, linkedAt: A.linkedAt, next, segs: [], burned: [], torn: [] });
  /** the manifest's whole write — its bytes the store's WANTED manifest at the write (memory is authoritative); an exclusive create
   *  while none stands on disk → durable's answer */
  function writeManifest(A) {
    const Wr = W(), file = manFile(A);
    Wr.dirty(file, { name: 'channels-cold-manifest.write', produce: () => JSON.stringify(A.want) + '\n', exclusive: A.onDisk ? false : true, makeDir: true, urgent: true });
    return Wr.durable(file);
  }
  const listed = (A) => { const torn = new Set(A.manifest.torn.map((t) => t.seg)); return A.manifest.segs.filter((s) => !torn.has(s.seg)); };
  async function markTorn(A, torn) {
    if (!torn.length) return true;
    // r8142 (7): built from the QUEUED manifest when one is owed (it lists a landed segment the one on disk does not yet)
    const base = A.owed && A.want ? A.want : A.manifest;
    A.want = { ...base, torn: [...base.torn, ...torn.map((t) => ({ seg: t.seg, reason: t.reason, at: now() }))] };
    const ok = await writeManifest(A);
    if (ok) { A.manifest = A.want; A.owed = false; A.onDisk = true; changed(A.acct); } else { A.owed = true; sayOnce(`torn-owed:${A.acct}`, '[channels] a cold archive\'s torn segments could not be written into its manifest — they stay out of every count; the next start judges them again'); }
    return ok;
  }
  const answerOf = (A) => ({ verdict: A.verdict ? { ...A.verdict } : null, listingOwed: A.listingOwed, rows: A.gen ? A.gen.n : 0, torn: A.manifest ? A.manifest.torn.map((t) => ({ ...t })) : [], read: A.read });
  /** THE CEILING, ONE RULE (主开发 r8142 (4)): the SUM of every account's arrays — each live generation, the second one a merge holds
   *  until its swap, a generation a build is making — against the ONE ceiling the census row states. The build road and the merge
   *  road both ask it before they start; `extra` = the bytes that step would add. */
  function arraysBytes() { let b = 0; for (const A of accts.values()) { if (A.gone) continue; if (A.gen) b += X.bytesOf(A.gen); if (A.merging && A.gen) b += X.bytesFor(A.gen.n + A.merging.rows); b += A.building || 0; } return b; }
  const fits = (extra) => arraysBytes() + extra <= arraysMaxBytes;
  const ceilingMb = () => Math.round(arraysMaxBytes / 1048576);

  /** THE START OF AN ACCOUNT's ARCHIVE: its manifest read, judged, its generation built — a promise (a cold key waits for it at most
   *  the deadline, then 503). check: the record's check {next}; owner: the account's owner (16 hex) or null; linkedAt: its link's time. */
  function ready(acct, { check = null, owner = null, linkedAt = 0, takenFrom = null } = {}) {
    if (!started || stopped) return Promise.reject(named('cold-not-started', 'the cold archive is not started', 503));
    const A = stateOf(acct);
    if (A.gone) return Promise.reject(goneErr());
    // r8142 (7) / r8359 (1): AN ANSWER JUDGED WHILE THE OWNER WAS NOT KNOWN is read again once a need names the owner — whatever stands on
    // disk (a manifest naming its owner was HELD «not known», and that answer was kept until a restart); never while a landing, a merge
    // or an owed manifest write of the account is pending (the next need after it reads again)
    // C3 (主开发 r8393 must 2): and on ANOTHER owner or ANOTHER link than the one judged — the binding is judged again
    const other = owner != null && (A.owner === null || String(owner) !== A.owner || (Number(linkedAt) || 0) !== A.linkedAt);
    if (A.ready && A.readyDone && other && !A.pending && !A.merging && !A.owed) {
      A.tornNow = new Map();   // C4a (r8638): judged again from the manifest
      A.ready = null; A.readyDone = false; A.verdict = null; A.gen = null; A.manifest = null; A.want = null; A.onDisk = false; A.tail = []; A.owedMerge = []; A.full = false; A.listingOwed = false;
    }
    if (A.ready) return A.ready;
    A.owner = owner == null ? null : String(owner); A.linkedAt = Number(linkedAt) || 0; A.overCeiling = false;
    A.takenFrom = Number.isSafeInteger(takenFrom) ? takenFrom : null;   // B-5ab4 (主开发 r13975): the earlier link this record took its archive from
    const checkNext = check && Number.isSafeInteger(check.next) && check.next >= 0 ? check.next : 0;
    const p = (async () => {
      const r = await call('manifest', { dir: A.folder });
      if (A.gone || r.forgotten) throw goneErr();
      if (r.missing) {
        // B-f37d C4b (C4a's round): THE FOLDER ABSENT — a record that used segment numbers and a folder that is not there (a mount up late)
        // is no LOST archive: nothing is made, the read is no answer, and the next need asks again
        if (r.noFolder && checkNext > 0) throw named('archive-unreadable', 'the cold archive\'s folder is not there — nothing was made or marked; the next need asks again', 503);
        A.manifest = fresh(A, checkNext); A.want = A.manifest;
        if (checkNext > 0 && A.owner === null) {   // r8142 (7): no manifest is MADE while the owner is not known (it would be HELD for good once known)
          A.verdict = { kind: 'lost', why: `its manifest was missing while the record had used ${checkNext} segment numbers — no new one is made while the account's owner is not known` };
          sayOnce(`lost-owner:${acct}`, `[channels] a cold archive's manifest was missing (the record had used ${checkNext} segment numbers) and its owner is not known: no new one is made — nothing lands until the owner is known`);
        } else if (checkNext > 0) {   // LOST: a new manifest at the record's next, so no old name is ever written over
          const ok = await writeManifest(A);
          if (A.gone) throw goneErr();
          if (!ok) throw named('archive-unwritable', 'the cold archive\'s new manifest could not be written — nothing was marked', 503);
          A.onDisk = true;
          A.verdict = { kind: 'lost', why: `its manifest was missing while the record had used ${checkNext} segment numbers: a new one starts at ${checkNext}` };
          sayOnce(`lost:${acct}`, `[channels] a cold archive's manifest was missing (the record had used ${checkNext} segment numbers): a new one starts there — no old segment is read or written over`);
        }
        A.gen = X.empty(X.sharedAlloc); A.kept = { ...A.gen.kept0 }; A.readyDone = true;
        return answerOf(A);
      }
      const why = heldWhy(r, acct);
      if (why) { A.verdict = { kind: 'held', why }; A.gen = null; A.readyDone = true; sayOnce(`held:${acct}`, `[channels] a cold archive is HELD: ${why} — nothing of it is counted, landed, deleted or rewritten`); return answerOf(A); }
      let m = r.json;
      // B-5ab4 (主开发 r13975): THE TAKE-BACK's RE-BIND — a record that took this archive's id at its link (its owner proven the same at
      // that consent, src/server/channels-auth.js) names the EARLIER link it took it from: the manifest that still names that link and
      // that same known owner is bound to the new link ONCE (written through the writer before anything is served; a restart between
      // the record and this write re-runs this same step), and nothing else of it changes. Any other difference is judged below as before
      if (A.takenFrom !== null && m.linkedAt === A.takenFrom && m.linkedAt !== A.linkedAt && m.owner !== null && A.owner !== null && m.owner === A.owner) {
        A.want = { ...m, linkedAt: A.linkedAt }; A.onDisk = true;
        const ok = await writeManifest(A);
        if (A.gone) throw goneErr();
        if (!ok) throw named('archive-unwritable', 'the taken-back archive could not be bound to its new link — nothing was marked; the next need asks again', 503);
        note(`[channels] ${acct}: a cold archive is taken back (rebound)`);   // the account by its id and a code word only (r13975 (C))
        m = A.want;
      }
      if (m.linkedAt !== A.linkedAt || m.owner !== A.owner) {
        // ADOPTABLE only when the owner is KNOWN on both sides and equal (an unknown identity never equals); any other difference is HELD
        if (m.owner !== null && A.owner !== null && m.owner === A.owner) A.verdict = { kind: 'adoptable', why: 'the same owner linked it at another time: not counted until the switch' };
        else A.verdict = { kind: 'held', why: 'its manifest is another owner\'s, or its owner is not known' };
        A.manifest = m; A.onDisk = true; A.gen = null; A.readyDone = true;
        return answerOf(A);
      }
      A.manifest = m; A.want = m; A.onDisk = true;
      if (checkNext > m.next) { A.listingOwed = true; sayOnce(`tail:${acct}`, `[channels] a cold archive's manifest is behind its record (${m.next} < ${checkNext}): listing owed again`); }
      // r8142 (4) THE BUILD ROAD UNDER THE ONE CEILING: a generation that would carry the sum past it is not built — said by name, its
      // landings refused (cold-ceiling), and the next need asks again (no stuck state: the sum falls when another account leaves)
      const need = X.bytesFor(listed(A).reduce((n, s) => n + s.rows, 0));   // C5's follow (r9483): the live bitmap's bytes asked too
      if (!fits(need)) {
        A.overCeiling = true;
        sayOnce(`build-ceiling:${acct}`, `[channels] a cold archive was not built: its arrays would carry the sum past their ceiling (${ceilingMb()} MB) — nothing of it is counted or landed; the next need asks again`);
        throw named('archive-over-ceiling', `the cold archive's arrays would pass their ceiling (${ceilingMb()} MB): this account's archive is not read now`, 507);
      }
      A.building = need;
      try {
        const tb = now();
        const b = await call('build', { dir: A.folder, acct, owner: m.owner, segs: listed(A) });
        A.buildMs = now() - tb;
        if (A.gone || b.forgotten) throw goneErr();
        A.read = Number(b.read) || 0;   // the bytes the build read (r8142 (6): a segment not at its listed size is never read)
        await markTorn(A, b.torn);
        if (A.gone) throw goneErr();
        A.gen = b.gen; A.kept = null;   // C4a: counted once its shadows are set again (below)
      } finally { A.building = 0; }   // the build's reservation released only once its generation counts (the round's should: no window counted nowhere)
      // the first generation: every hot print the store holds, shadowed — IN SLICES (C3, r8393 must 1: a retried ready with a full set)
      // C4a (主开发 r8567): THE COUNTS KEPT — C5 unit C: the reader's counts of the generation, moved by each shadow's own answer (the
      // main thread never walks a generation); the hot set iterated, never spread (a print added meanwhile is shadowed too)
      A.kept = { ...A.gen.kept0 };
      let k = 0;
      const ts = now();
      for (const pr of A.hot) { const m = X.shadow(A.gen, pr); A.kept.live -= m; A.kept.shadowed += m; if (++k % SLICE === 0) { await turn(); if (A.gone) throw goneErr(); } }
      // C5 unit D: THE READY LINE — said at each ready that built an account's generation (its size and time, the shadow pass, the sum)
      note(`[channels] a cold archive is ready: ${acct} — ${A.gen.n} threads in ${A.gen.table.length} segments, ${A.read} bytes read, built in ${A.buildMs} ms; ${k} hot keys shadowed in ${now() - ts} ms; the arrays' sum ${mbOf(arraysBytes())} of ${ceilingMb()} MB`);
      A.readyDone = true;
      return answerOf(A);
    })();
    A.ready = p;
    p.catch(() => { if (A.ready === p && !A.readyDone) A.ready = null; });   // a read that failed is no answer: the next need asks again
    return p;
  }

  /** a HOT key (the hot index holds it): its print shadows every cold copy — F written here, by this thread alone; kept for the
   *  account's life (there is no unshadow, law (e)) → how many LIVE ords it shadowed now */
  function shadow(acct, convId, { pass = false } = {}) {
    const A = stateOf(acct);
    if (A.gone) return 0;
    const pr = F.printOf(acct, String(convId));
    A.hot.add(pr);
    if (A.sinceMerge) A.sinceMerge.add(pr);
    const n = A.gen ? X.shadow(A.gen, pr) : 0;
    if (n > 0 && A.kept) { A.kept.live -= n; A.kept.shadowed += n; }   // C4a: the kept counts moved by the shadow's own answer
    // C3 (r8393 must 1): a birth over a LIVE cold copy by any road but a promote (a missed door, an older release's line) — counted, said once
    if (n > 0 && !pass && !A.promoting.has(pr)) { A.bornOverCold++; sayOnce(`born-over:${acct}`, '[channels] a conversation was born over a copy in its account\'s cold archive by a road that did not read it (counted as bornOverCold)'); }
    return n;
  }
  /** C3: does the store hold this account's state (one Map lookup; never MAKES a state — the net asks it for every birth) */
  const holds = (acct) => { const A = accts.get(acct); return !!(A && !A.gone); };
  /** C3: a promote of this key is in flight (its birth passes the net as a promote's, not «born over cold») */
  function promoting(acct, convId, on) { const A = accts.get(acct); if (!A) return; const pr = F.printOf(acct, String(convId)); if (on) A.promoting.add(pr); else A.promoting.delete(pr); }
  /** C3: a key's cold copy from MEMORY alone (no read, no await) → {any: a copy of its print stands (shadowed or not, the tail
   *  included), live: one neither shadowed nor dead} | null while this account's archive is not read (no state or no arrays) */
  function probe(acct, convId) {
    const A = accts.get(acct);
    if (!A || A.gone || !A.gen || !A.readyDone) return null;
    const pr = F.printOf(acct, String(convId));
    let any = false, live = false;
    for (const t of A.tail) if (t.print === pr) { any = true; if (!A.hot.has(pr)) live = true; }
    for (const o of X.lookup(A.gen, pr)) { any = true; if (!(A.gen.F[o] & (X.SHADOWED | X.DEAD))) live = true; }
    return { any, live };
  }

  // ── THE LANDING ──
  /** land named, dated threads as ONE segment (1 to 2 048) → {landed: true, seg, burned}; the caller moves its cursor only after */
  function land(acct, threads) {
    if (!started || stopped) return Promise.reject(named('cold-not-started', 'the cold archive is not started', 503));
    const A = accts.get(acct);
    if (A && A.overCeiling) return Promise.reject(named('cold-ceiling', `the cold archive's arrays are at their ceiling (${ceilingMb()} MB): this account's archive is not read now — nothing landed`, 507));
    if (!A || !A.readyDone) return Promise.reject(named('cold-not-ready', 'this account\'s archive was not read yet — nothing landed', 503));
    if (A.gone) return Promise.reject(goneErr());
    A.pending++;   // r8359 (1): a landing pending — an owner-less answer is not read again under it
    const p = A.landing.then(() => landOne(A, threads));
    A.landing = p.catch(() => { });
    const done = () => { A.pending--; };
    p.then(done, done);
    return p;
  }
  async function landOne(A, threads) {
    if (A.gone) throw goneErr();
    if (A.verdict && (A.verdict.kind === 'held' || A.verdict.kind === 'adoptable')) throw named(A.verdict.kind === 'held' ? 'cold-held' : 'cold-adoptable', `nothing landed: ${A.verdict.why}`);
    // the head's room, decided ONCE at the account's first landing by the WIDEST head (r7266): never some segments landed, others refused
    if (A.idOk === null) A.idOk = F.acctFits(A.acct);
    if (!A.idOk) { sayOnce(`id:${A.acct}`, '[channels] an account\'s id is longer than a cold segment\'s head can carry at its widest (153 bytes as JSON writes it): nothing of it lands cold'); throw named('cold-account-id', 'this account\'s id is too long for the cold archive: nothing of it lands cold', 422); }
    // r8142 (7): NO MANIFEST IS MADE WHILE THE OWNER IS NOT KNOWN — one made with no owner would be HELD for good once the owner is known
    if (!A.onDisk && A.owner === null) throw named('cold-owner-unknown', 'this account\'s mailbox identity is not known: no archive is begun for it — nothing landed', 409);
    // r8142 (4): PAST THE CEILING NOTHING GROWS — while the owed merge cannot be built a landing is refused by name (the caller keeps its
    // cursor); a reader that keeps failing its merges holds at most OWED_MERGE_MAX landed segments on the heap, then a landing waits
    if (A.full) { mergeNext(A); if (A.full) throw named('cold-ceiling', `the cold archive's arrays are at their ceiling (${ceilingMb()} MB): nothing lands until they fit — the caller keeps its cursor`, 507); }
    if (A.owedMerge.length >= OWED_MERGE_MAX) { mergeNext(A); throw named('cold-merge-behind', `${A.owedMerge.length} landed segments wait for their merge: nothing lands until the reader merges them — the caller keeps its cursor`, 503); }
    const Wr = W();
    if (A.owed) { if (!(await Wr.durable(manFile(A)))) throw named('cold-manifest-owed', 'the cold archive\'s last manifest is not on disk yet — nothing landed', 503); A.manifest = A.want; A.owed = false; A.onDisk = true; }
    // r8142 (7): A BURN RUN GOES ON WHERE IT STOPPED — a landing that met BURN_MAX strays in a row leaves its place here, so the next one
    // walks on past them instead of meeting the same run for ever (no name is ever written over: each is still an exclusive create)
    let n = Math.max(A.manifest.next, A.burnFrom || 0), bytes = null;
    const burned = [];
    for (let k = 0; ; k++) {
      if (k >= BURN_MAX) { A.burnFrom = n; throw named('cold-burned-out', `${BURN_MAX} segment numbers in a row stood on disk already — nothing landed; the next landing goes on from ${n}`, 503); }
      if (n > F.MAX_SEG) throw named('cold-full', 'no segment number is left in this archive', 507);
      bytes = F.build(threads, { acct: A.acct, owner: A.owner, seg: n, landedAt: now(), sum });
      step('built', A.acct);
      const file = path.join(A.folder, segName(n));
      Wr.dirty(file, { name: 'channels-cold-segment.write', produce: () => bytes, exclusive: true, makeDir: true, urgent: true });
      const ok = await Wr.durable(file);
      const why = ok ? null : Wr.whyNotDurable(file);
      Wr.forget(file);   // the writer keeps nothing of a written segment (it is never written again)
      if (A.gone) throw goneErr();
      if (ok) { step('segment-durable', A.acct); break; }
      if (why && why.code === 'EEXIST') { burned.push(n); n++; continue; }   // a stray of an earlier kill: its number BURNED, the next taken
      throw named('cold-unwritten', `the segment could not be written (${(why && why.code) || 'failed'}) — nothing landed`, 503);
    }
    A.want = { ...A.manifest, next: n + 1, segs: [...A.manifest.segs, { seg: n, rows: threads.length, bytes: bytes.length }], burned: [...A.manifest.burned, ...burned].slice(-BURNED_KEEP) };
    const ok = await writeManifest(A);
    if (A.gone) throw goneErr();
    if (!ok) { A.owed = true; throw named('cold-manifest-unwritten', 'the segment landed but the manifest that names it is not on disk yet — the caller keeps its cursor', 503); }
    step('manifest-durable', A.acct);
    A.manifest = A.want; A.onDisk = true; A.burnFrom = 0;
    // THE TAIL: the landed rows — a keyed lookup reads them before the arrays; pages and counts never do (c)
    const parsed = F.parse(bytes, {}, { sum });
    for (const l of parsed.threads) A.tail.push({ print: F.printOf(A.acct, l.id), seg: n, line: l });
    A.owedMerge.push({ seg: n, rows: threads.length, bytes: bytes.length });
    mergeNext(A);
    return { landed: true, seg: n, burned };
  }

  // ── THE MERGE AND ITS SWAP ──
  function mergeNext(A) {
    if (A.merging || !A.owedMerge.length || A.gone || !A.gen) return;
    const s = A.owedMerge[0];
    // ENFORCED (r7298 (2)): a generation that would pass the ceiling is not built — the segment stays landed, absent from pages and counts
    // r8142 (4) THE ONE RULE: the SUM of every account's arrays with this merge's second generation, against the one ceiling
    if (!fits(X.bytesFor(A.gen.n + s.rows))) { A.full = true; sayOnce(`full:${A.acct}`, `[channels] a cold archive's arrays would carry the sum past their ceiling (${ceilingMb()} MB): its newest segment stays landed and unread by pages and counts, and nothing more lands until it fits`); return; }
    A.full = false;
    A.merging = s; A.sinceMerge = new Set();
    const gen0 = A.gen;
    const tm = now();
    call('merge', { dir: A.folder, acct: A.acct, owner: A.manifest.owner, seg: s, gen: gen0 }, { onStep: (st) => step(st, A.acct) }).then((r) => {
      A.merging = null;
      if (A.gone || r.forgotten) return;
      if (r.torn) {
        A.sinceMerge = null; A.owedMerge.shift(); A.tail = X.dropTail(A.tail, s.seg);
        // the torn mark is a manifest write: it waits its turn behind the account's landings (one manifest write at a time)
        const p = A.landing.then(() => markTorn(A, [r.torn]));
        A.landing = p.catch(() => { });
        A.landing.then(() => mergeNext(A));
        return;
      }
      swap(A, r.gen, s.seg);
      note(`[channels] a cold archive merged a landing: ${A.acct} — ${s.rows} threads in ${now() - tm} ms; its generation now ${A.gen.n} threads in ${A.gen.table.length} segments`);   // C5 unit D: THE MERGE LINE
      A.owedMerge.shift();
      changed(A.acct);   // C4a: the live set grew under the account's lists
      mergeNext(A);
    }, (e) => {
      A.merging = null; A.sinceMerge = null;   // the OLD generation stays in use; the segment is merged at the next need
      warn(`[channels] a cold archive's merge did not finish (${(e && e.code) || 'failed'}): the old generation stays in use`);
    });
  }
  /** THE SWAP, in ONE turn (r7258 (b), r7298 (1)): the new generation by one assignment; then its shadows set again — every print of
   *  the NEW segment that is hot (a) and every print shadowed while the merge ran (d); then the tail's drop */
  function swap(A, gen, seg) {
    A.gen = gen;
    // C5 unit C (主开发 r9321): the new generation's counts come WITH it from the reader — moved here by each shadow and dead mark's own
    // answer, never a walk of the generation on this thread (still this one turn)
    const kept = { ...gen.kept0 }, sh = (pr) => { const m = X.shadow(gen, pr); kept.live -= m; kept.shadowed += m; };
    for (const t of A.tail) if (t.seg === seg && A.hot.has(t.print)) sh(t.print);
    if (A.sinceMerge) for (const pr of A.sinceMerge) sh(pr);
    A.sinceMerge = null;
    A.tail = X.dropTail(A.tail, seg);
    for (const s of A.tornNow.keys()) moveDead(kept, deadSeg(gen, s));   // C4a (r8627): a segment a page found torn stays out of the new generation too
    A.kept = kept;
  }
  /** C4a (主开发 r8627): every ord of one segment DEAD in a generation (the main thread's own F; the merge derives DEAD again, so the
   *  swap sets it again from tornNow) */
  function deadSeg(gen, seg) { const d = { live: 0, shadowed: 0 }, g = gen && gen.table.find((x) => x.seg === seg); if (!g) return d; for (let o = g.first; o < g.first + g.rows; o++) { const w = X.dead(gen, o); if (w === 1) d.live++; else if (w === 2) d.shadowed++; } return d; }   // C5 unit B: each place leaves the live bitmap; unit C: how many of each
  /** C5 unit C: kept counts moved by a segment's dead marks (deadSeg's answer) — never a recount */
  const moveDead = (kept, d) => { if (!kept || !d) return; kept.live -= d.live; kept.shadowed -= d.shadowed; kept.dead += d.live + d.shadowed; };
  /** C4a (主开发 r8627): SEGMENTS A LIST PAGE FOUND TORN (its file missing or short, a line that does not prove) — marked as the build
   *  marks them: their threads out of every count and every page NOW (dead in this generation and every later one), the manifest says
   *  so (the next start's build skips them), the lists told. A read that FAILED (EIO, a deadline) marks nothing (C1b's law). */
  function tearAt(A, tears) {
    const fresh = [...tears].filter(([seg]) => !A.tornNow.has(seg) && !(A.manifest && A.manifest.torn.some((t) => t.seg === seg)));
    if (!fresh.length || !A.gen) return;
    for (const [seg, reason] of fresh) { A.tornNow.set(seg, reason); moveDead(A.kept, deadSeg(A.gen, seg)); }   // C5 unit C: the counts moved, never recounted
    sayOnce(`page-torn:${A.acct}`, `[channels] a cold archive's segment was found torn by a list page (${fresh.map(([s, r]) => `${s} ${r}`).join(', ')}): its threads are out of every count and page, and its manifest says so`);
    const p = A.landing.then(() => markTorn(A, fresh.map(([seg, reason]) => ({ seg, reason }))));
    A.landing = p.catch(() => { });
    changed(A.acct);
  }
  /** a merge running now has ended (its suite waits for it) → true once none runs; a merge that failed is tried again at the next
   *  landing, never here (a reader that keeps dying is never started in a loop) */
  async function settled(acct) {
    const A = accts.get(acct);
    for (let k = 0; A && !A.gone && A.merging && k < 400; k++) await new Promise((z) => setTimeout(z, 25));
    return !A || !A.merging;
  }

  // ── THE READS (never before ready; never the tail for pages and counts) ──
  async function readyOf(acct) {
    const A = accts.get(acct);
    if (!A || !A.ready) throw named('cold-not-ready', 'this account\'s archive was not read yet', 503);
    if (A.gone) throw goneErr();
    let t = null;
    const late = new Promise((_, no) => { t = setTimeout(() => no(named('archive-not-ready', `the cold archive was not read in ${Math.round(deadlineMs / 1000)} s`, 503)), deadlineMs); if (t.unref) t.unref(); });
    try { await Promise.race([A.ready, late]); } finally { clearTimeout(t); }
    if (A.gone) throw goneErr();   // r8142 (5): after every await the account's «gone» is read again
    return A;
  }
  const lineOf = (text) => { try { return JSON.parse(text); } catch { return null; } };
  /** C3 (r8393 (h)): at most READS_MAX keyed reads of one account in flight; the rest wait in memory (the caller's deadline bounds them) */
  async function slot(A) { while (A.reading >= READS_MAX) await new Promise((z) => A.waiters.push(z)); A.reading++; }
  function unslot(A) { A.reading--; const z = A.waiters.shift(); if (z) z(); }
  /** a key → its cold row (the eight facts), or null: the tail first, then the arrays; a shadowed copy is the hot index's.
   *  C3 (r8393 must 2): a caller that PROVED the key not hot (`notHot`) reads the key's ords whatever the shadow bit says — a stale
   *  shadow or a print shared with a hot key never hides a thread on disk — and the id read proves it (the highest segment wins) */
  async function lookup(acct, convId, { notHot = false } = {}) {
    const A = await readyOf(acct), id = String(convId);
    if (!A.gen) return null;
    const pr = F.printOf(acct, id);
    for (let i = A.tail.length - 1; i >= 0; i--) if (A.tail[i].print === pr && A.tail[i].line.id === id && (notHot || !A.hot.has(pr))) return F.coldRow(A.tail[i].line, { linkedAt: A.linkedAt });
    const gen = A.gen, ords = X.lookup(gen, pr).filter((o) => (notHot ? true : !(gen.F[o] & X.SHADOWED)));
    if (!ords.length) return null;
    await slot(A);
    let r;
    try { r = await call('rows', { dir: A.folder, reads: ords.map((o) => X.lineAt(gen, o)) }); } finally { unslot(A); }
    if (A.gone || r.forgotten) throw goneErr();
    let row = null;
    for (const text of r.lines) { const l = lineOf(text); if (l && l.id === id) row = F.coldRow(l, { linkedAt: A.linkedAt }); }   // the last read = the highest segment
    return row;
  }
  /** C3 (r8393 (h)): a BATCH of keys (a listing page, a feed's births) → Map(id → cold row) in ONE reader call, in the walks' line (a
   *  person's keyed read is never behind it); only keys the caller proved not hot; a key with no copy is absent from the map */
  async function lookupMany(acct, ids) {
    const A = await readyOf(acct), out = new Map();
    if (!A.gen) return out;
    const want = new Map(), reads = [];
    for (const raw of ids) {
      const id = String(raw), pr = F.printOf(acct, id);
      for (const t of A.tail) if (t.print === pr && t.line.id === id) out.set(id, F.coldRow(t.line, { linkedAt: A.linkedAt }));
      if (out.has(id)) continue;
      for (const o of X.lookup(A.gen, pr)) { want.set(reads.length, id); reads.push(X.lineAt(A.gen, o)); }
    }
    if (!reads.length) return out;
    const r = await call('batch', { dir: A.folder, reads });
    if (A.gone || r.forgotten) throw goneErr();
    r.lines.forEach((text, k) => { const l = lineOf(text), id = want.get(k); if (l && l.id === id) out.set(id, F.coldRow(l, { linkedAt: A.linkedAt })); });
    return out;
  }
  /** a page by lastAt after a cursor ({lastAt, key} | null): the arrays' live candidates, read in ONE batch, each proven by its print */
  async function page(acct, before = null, n = 50) {
    const A = await readyOf(acct);
    if (!A.gen) return { rows: [], verdict: A.verdict ? { ...A.verdict } : null };
    const gen = A.gen, ords = X.pageCandidates(gen, before, n);
    if (!ords.length) return { rows: [] };
    const r = await call('rows', { dir: A.folder, reads: ords.map((o) => X.lineAt(gen, o)) });
    if (A.gone || r.forgotten) throw goneErr();
    const rows = [];
    r.lines.forEach((text, k) => { const l = lineOf(text); if (l && F.printOf(acct, l.id) === gen.H[ords[k]]) rows.push({ key: `${acct}/${l.id}`, ...F.coldRow(l, { linkedAt: A.linkedAt }) }); });
    return { rows };
  }
  /** the counts F10 keeps — the arrays only (never the tail); C4a (主开发 r8567): KEPT, never a walk (counted once a generation, moved
   *  by each shadow's own answer) — a list's every turn and every broadcast ask them */
  function counts(acct) { const A = accts.get(acct); return A && A.gen && A.kept && !A.gone ? { ...A.kept } : null; }
  /** C4a (主开发 r8567): A PAGE's CANDIDATES FROM MEMORY — no await, no read: the live ords after a cursor ({lastAt, key} | null) with
   *  their times, and the generation they belong to (an ord means something only there) → {gen, ords: [{ord, lastAt}]}, or null while
   *  this account's archive is not read (no state, no arrays, a verdict that holds them, the ready not done) */
  function candidates(acct, before = null, n = 50) {
    const A = accts.get(acct);
    if (!A || A.gone || !A.gen || !A.readyDone || !A.kept) return null;
    const gen = A.gen;
    const ords = X.pageCandidates(gen, before, n, RUN_CAP);   // C5 unit B (ii): a run longer than RUN_CAP is never listed — `run` names it
    return { gen, ords: ords.map((o) => ({ ord: o, lastAt: gen.A[o] })), ...(ords.run ? { run: { at: ords.run.at } } : {}), stop: ords.stop ? { at: ords.stop.at, run: !!ords.stop.run } : null };   // r9483: `stop` — the first time not listed
  }
  /** C4a (主开发 r8567 line 8): THE KEPT HEADS — the account's newest live cold rows (the first live ords of T, ONE read by ord), at most
   *  HEADS_MAX or HEADS_MAX_BYTES, with the time below which they say nothing (floor). Their own state: a fill that fails leaves the
   *  account READ (never part of ready's verdict), said once. One fill at a time an account → {rows, floor, bytes} | null */
  function fillHeads(acct) {
    const A = accts.get(acct);
    if (!A || A.gone) return Promise.resolve(null);
    if (A.headsFill) return A.headsFill;
    const p = (async () => {
      const c = candidates(acct, null, HEADS_MAX);
      if (!c) return null;
      const r = await linesAt(acct, c.gen, c.ords.slice(0, HEADS_MAX).map((o) => o.ord));
      if (A.gone) return null;
      const rows = [];
      let bytes = 0;
      for (const x of r.rows.sort((a, b) => (b.lastAt - a.lastAt) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))) { const n = JSON.stringify(x).length; if (rows.length >= HEADS_MAX || bytes + n > HEADS_MAX_BYTES) break; rows.push(x); bytes += n; }
      // r8638: the floor's tie run kept WHOLE — when the count or the bytes cut a run of equal times, the cut run leaves (the floor rises)
      if (rows.length) { const f = rows[rows.length - 1].lastAt, all = c.ords.filter((o) => o.lastAt === f).length, kept = rows.filter((x) => x.lastAt === f).length; if (kept < all && kept < rows.length) { while (rows.length && rows[rows.length - 1].lastAt === f) bytes -= JSON.stringify(rows.pop()).length; } }
      A.heads = { rows, floor: rows.length ? rows[rows.length - 1].lastAt : null, bytes, at: now() };
      return A.heads;
    })().catch((e) => { sayOnce(`heads:${acct}`, `[channels] an account's newest older threads could not be read for the first screen (${(e && e.code) || 'failed'}) — its card pages them instead`); return null; })
      .finally(() => { if (A.headsFill === p) A.headsFill = null; });
    A.headsFill = p;
    return p;
  }
  /** B-f37d C4d (主开发 r9231 (5)): a key's PLACE in the account's generation, from memory → {seg, line, lastAt} | null — the agents'
   *  list hands a place (a segment and a line), never a withheld thread's id or time; a copy shadowed since (promoted) keeps its place */
  function placeOf(acct, convId, { torn = false } = {}) {
    const A = accts.get(acct);
    if (!A || A.gone || !A.gen || !A.readyDone) return null;
    const gen = A.gen, pr = F.printOf(acct, String(convId));
    for (const o of X.lookup(gen, pr)) {
      if (gen.F[o] & X.DEAD) continue;
      const g = gen.table.find((t) => o >= t.first && o < t.first + t.rows);
      if (g) return { seg: g.seg, line: o - g.first, lastAt: gen.A[o] };
    }
    if (!torn) return null;
    // C4d's follow (主开发 r9321 F4): a copy in a segment a page found TORN this process (dead in every page now) keeps its place for a
    // cursor, said torn — the agents' walk passes it (a binary search in K, as the index's lookup, the dead ords too)
    const { H, K, n } = gen;
    let lo = 0, hi = n;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (H[K[mid]] < pr) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < n && H[K[i]] === pr; i++) {
      const o = K[i], g = gen.table.find((t) => o >= t.first && o < t.first + t.rows);
      if (g && A.tornNow.has(g.seg)) return { seg: g.seg, line: o - g.first, lastAt: gen.A[o], torn: true };
    }
    return null;
  }
  /** C4d's follow (r9321 F2): was this segment found torn (this process's page or search, or the manifest's mark)? — from memory */
  function tornSeg(acct, seg) { const A = accts.get(acct); return !!(A && !A.gone && (A.tornNow.has(Number(seg)) || (A.manifest && A.manifest.torn.some((t) => t.seg === Number(seg))))); }
  /** C4d: a PLACE back to its line, from memory → {gen, ord, lastAt} | null (its segment no longer in the live generation: null — the
   *  caller says the place is gone, never guesses) */
  function atPlace(acct, seg, line) {
    const A = accts.get(acct);
    if (!A || A.gone || !A.gen || !A.readyDone) return null;
    const gen = A.gen, g = gen.table.find((t) => t.seg === Number(seg)), i = Number(line);
    if (!g || !(Number.isInteger(i) && i >= 0 && i < g.rows)) return null;
    return { gen, ord: g.first + i, lastAt: gen.A[g.first + i] };
  }
  /** C4a: the kept heads from memory (the caller tests each against the hot map: the hot row wins) — null when none are kept */
  const heads = (acct) => { const A = accts.get(acct); return A && !A.gone && A.heads ? A.heads.rows : null; };
  /** C4a: a page's LINES BY ORD, from the generation the candidates named — the keyed road (it starts at once, a person's read is never
   *  behind a walk) through the account's slot of READS_MAX; each line PROVED by its print and answered on its own: a line that cannot
   *  be read, or that does not prove, is left out and COUNTED (unread), never the whole page; parsed PARSE_SLICE a turn → {rows, unread} */
  async function linesAt(acct, gen, ords) {
    const A = accts.get(acct);
    if (!A || A.gone) throw goneErr();
    if (!ords.length) return { rows: [], unread: 0 };
    await slot(A);
    let r;
    try { r = await call('rows', { dir: A.folder, reads: ords.map((o) => X.lineAt(gen, o)), each: true }); } finally { unslot(A); }
    if (A.gone || r.forgotten) throw goneErr();
    const rows = [];
    let unread = 0;
    const tears = new Map();   // C4a (r8627): seg → reason, for the lines that say their segment is not what was built
    for (let k = 0; k < ords.length; k++) {
      const l = r.lines[k] == null ? null : lineOf(r.lines[k]);
      if (l && typeof l.id === 'string' && F.printOf(acct, l.id) === gen.H[ords[k]]) rows.push({ key: `${acct}/${l.id}`, ...F.coldRow(l, { linkedAt: A.linkedAt }) }); else {
        unread++;
        const code = r.codes ? r.codes[k] : null, why = code ? TORN_CODES[code] : r.lines[k] == null ? null : 'line';
        if (why) tears.set(X.lineAt(gen, ords[k]).seg, why);
      }
      if ((k + 1) % PARSE_SLICE === 0 && k + 1 < ords.length) { await turn(); if (A.gone) throw goneErr(); }
    }
    if (unread) sayOnce(`unread-lines:${acct}`, '[channels] lines of a cold archive could not be read for a list page: each left out and counted');
    if (tears.size) tearAt(A, tears);
    return { rows, unread };
  }
  /** C5 unit B (ii): ONE PAGE OF A LONG RUN of one time, in KEY order — the run's order kept on the READER (a keyed read: it starts at
   *  once), the page's `count` lines after `after` (a key: of this account, its place in the run; of another, before or after the whole
   *  block) read and handed here, each PROVED by its print and still live → {rows, unread, lastKey (the page's last key: the cut inside
   *  the run), more}. The main thread holds this page only */
  const stampOf = (() => { const m = new WeakMap(); let k = 0; return (gen) => { let v = m.get(gen); if (!v) { v = ++k; m.set(gen, v); } return v; }; })();
  let runKept = { runs: 0, bytes: 0 };   // the reader's kept run orders, as its last answer said (the census row)
  async function runPage(acct, gen, at, after, count) {
    const A = accts.get(acct);
    if (!A || A.gone) throw goneErr();
    await slot(A);
    let r;
    try { r = await call('runPage', { dir: A.folder, acct, gen, stamp: stampOf(gen), at: Number(at), after: after == null ? null : String(after), count: Math.max(1, Math.min(RUN_CAP, Number(count) || 1)), keep: RUN_KEEP, keepBytes: RUN_KEEP_BYTES }); } finally { unslot(A); }
    if (A.gone || r.forgotten) throw goneErr();
    if (r.kept) runKept = r.kept;
    const rows = [], tears = new Map();
    let unread = 0;
    // C5's follow (主开发 r9483 must 5): THE RUN's LINES THE READER COULD NOT READ come back counted (`bad`: on every page whose order was
    // built now — such an order is never kept, so the next page tries them again), each judged as a page's line: left out and COUNTED,
    // a segment that says it is not what was built marked TORN (out of every page and count from now) — never a silent short order
    const shown = r.bad && r.bad.length ? r.bad : [], all = shown.length ? r.items.concat(shown) : r.items;   // r9640 (1): at most a page of them handed
    for (let k = 0; k < all.length; k++) {
      const { ord, text, code } = all[k];
      if (gen.F[ord] & X.DEAD) continue;   // torn since its order was built: said and counted at its tear, out of every page now
      const l = text == null ? null : lineOf(text);
      if (l && typeof l.id === 'string' && F.printOf(acct, l.id) === gen.H[ord]) { if (!(gen.F[ord] & X.SHADOWED)) rows.push({ key: `${acct}/${l.id}`, ord, ...F.coldRow(l, { linkedAt: A.linkedAt }) }); } else {
        unread++;
        const why = code ? TORN_CODES[code] : text == null ? null : 'line';
        if (why) tears.set(X.lineAt(gen, ord).seg, why);
      }
      if ((k + 1) % PARSE_SLICE === 0 && k + 1 < all.length) { await turn(); if (A.gone) throw goneErr(); }
    }
    if (unread) sayOnce(`unread-run:${acct}`, '[channels] lines of a long run of one time could not be read for a list page: each left out and counted');
    if (tears.size) tearAt(A, tears);   // r9483 (should): as the rows road marks them
    unread += Math.max(0, (Number(r.badCount) || 0) - shown.length);   // r9640 (1): the rest the reader could not read, counted (never handed)
    return { rows, unread, lastKey: r.lastKey == null ? null : String(r.lastKey), more: !!r.more, badHanded: shown.length };
  }
  /** C5's follow (主开发 r9483 required 7): the KEY of an ord inside a long run, from the order the reader KEEPS for that generation (a
   *  place whose segment was found torn keeps its spot in the run that way) → `${acct}/${id}` | null (not kept: the caller says so) */
  async function runKeyOf(acct, gen, at, ord) {
    const A = accts.get(acct);
    if (!A || A.gone) throw goneErr();
    await slot(A);
    let r;
    try { r = await call('runKey', { dir: A.folder, stamp: stampOf(gen), at: Number(at), ord: Number(ord) }); } finally { unslot(A); }
    if (A.gone || r.forgotten) throw goneErr();
    return r && typeof r.runId === 'string' ? `${acct}/${r.runId}` : null;
  }
  /** C5's follow (r9483): is `at` a long run's time in the account's generation (more places than RUN_CAP) */
  /** C5's second follow (主开发 r9640 (2)): the PLACE of a long run's last line in T (a hop bound's cursor: the walk goes on from that run) */
  function runTailPlace(acct, at) {
    const A = accts.get(acct), g = A && !A.gone ? A.gen : null;
    if (!g) return null;
    // r9765 (a): the run's LAST LIVE line — a torn one would tell the agent «the place moved» at every restart; a run with no live line
    // left keeps its last place (the lookup passes a run that is gone whole: runGone)
    let p = X.lastLiveAt(g, Number(at));
    if (p < 0) { p = X.seekBelow(g, Number(at)) - 1; if (p < 0 || g.A[g.T[p]] !== Number(at)) return null; }
    const o = g.T[p], t = g.table.find((x) => o >= x.first && o < x.first + x.rows);
    return t ? { seg: t.seg, line: o - t.first, lastAt: g.A[o] } : null;
  }
  /** C5's second follow (r9640 (2)): no live place is left at a long run's time (every one dead or shadowed) — two climbs of the bitmap */
  function runGone(acct, at) { const A = accts.get(acct), g = A && !A.gone ? A.gen : null; return !!g && X.nextLive(g, X.seek(g, Number(at))) >= X.seekBelow(g, Number(at)); }
  function runAt(acct, at) { const A = accts.get(acct), g = A && !A.gone ? A.gen : null; return !!g && X.seekBelow(g, Number(at)) - X.seek(g, Number(at)) > RUN_CAP; }
  async function newest(acct) { const A = await readyOf(acct); if (!A.gen) return null; const r = await call('newest', { dir: A.folder, acct, owner: A.manifest.owner, segs: listed(A) }); if (A.gone || r.forgotten) throw goneErr(); return r.at; }
  async function scan(acct, query) {
    const A = await readyOf(acct);
    if (!A.gen) return [];
    const gen = A.gen, r = await call('scan', { dir: A.folder, acct, owner: A.manifest.owner, segs: listed(A), query: String(query || '') });
    if (A.gone || r.forgotten) throw goneErr();
    const out = [];
    for (const h of r.hits) { const g = gen.table.find((x) => x.seg === h.seg); if (g && !(gen.F[g.first + h.i] & (X.SHADOWED | X.DEAD))) out.push(g.first + h.i); }
    return out;
  }

  // ── B-f37d C4b (lane hub-loop-stalls, 主开发 r8892 / r8898): THE SEARCH OVER OLDER MAIL — the reader proposes, the list decides ──
  // A search reads an archive A SEGMENT AT A TIME, newest first by each segment's top time READ OFF THE ARRAYS in memory (no read to
  // order them), each segment ONE reader call in the walks' line: a build, a merge or a batch posted meanwhile goes ahead of the next
  // segment, and a keyed read never waits for one. The reader tests every line's names entry against the query's every letter-or-
  // digit run (the list's cheap half) and hands back the lines that pass; the CALLER judges them (the list's deciding half: the shown
  // name). THE EARLY STOP COUNTS JUDGED ROWS: the scan ends once `n` judged rows after the cursor — with the caller's own rows above
  // the same time (aboveOf: its hot matches) — stand above the top of every segment not read yet. A segment found torn is marked as the
  // build marks it, skipped and counted; a failed read of one segment skips that segment, counted — never the whole scan.
  const SEG_TIMES = new WeakMap();   // gen → [{seg, first, rows, maxAt, minAt}]: every ord's time, live or not (a bound on the live ones)
  function segTimes(gen) {
    if (gen.segT) return gen.segT;   // C5 unit C: the reader's, with the generation (the walk below only for a generation of before it)
    let t = SEG_TIMES.get(gen);
    if (t) return t;
    t = gen.table.map((g) => { let mx = -Infinity, mn = Infinity; for (let o = g.first; o < g.first + g.rows; o++) { const a = gen.A[o]; if (a > mx) mx = a; if (a < mn) mn = a; } return { seg: g.seg, first: g.first, rows: g.rows, maxAt: mx, minAt: mn }; });
    SEG_TIMES.set(gen, t);   // ONE walk a generation (its arrays never change after the post; F is not read here)
    return t;
  }
  /** a search's segments of ONE account after a cursor, from MEMORY (no read, no await) → {gen, segs: [{seg, top}], torn: n} — top: the
   *  newest time the segment can hold at or after the cursor; a segment holding none is not read; `torn`: the segments in that range a
   *  page or a search marked torn (r9038 (b): not read, COUNTED in every later search — never a smaller count the second time); null
   *  while the account's archive is not read */
  function scanPlan(acct, before = null) {
    const A = accts.get(acct);
    if (!A || A.gone || !A.gen || !A.readyDone || !A.kept) return null;
    const gen = A.gen, at = before ? Number(before.lastAt) : Infinity, segs = [];
    let torn = 0;
    for (const s of segTimes(gen)) { if (s.minAt > at) continue; if (A.tornNow.has(s.seg)) torn++; else segs.push({ seg: s.seg, top: Math.min(s.maxAt, at) }); }
    return { gen, segs, torn };
  }
  /** ONE segment of a search (the reader's scanSeg): its lines that pass the query's runs, as rows of THIS generation's LIVE ords, each
   *  proved by its print → {rows: [{key, ord, ...coldRow}], read} | {rows: [], torn: reason} (marked) | {rows: [], code} (not read: the
   *  reader's code — ENOFOLDER marks nothing) */
  async function scanSeg(acct, gen, seg, runs) {
    const A = accts.get(acct);
    if (!A || A.gone) throw goneErr();
    const g = gen.table.find((x) => x.seg === seg), s = A.manifest && A.manifest.segs.find((x) => x.seg === seg);
    if (!g || !s) return { rows: [], code: 'ENOSEG' };   // no longer listed (marked torn since the plan): skipped, counted
    let r;
    try { r = await call('scanSeg', { dir: A.folder, acct, owner: A.manifest.owner, seg: s, runs }); } catch (e) { if (A.gone) throw goneErr(); return { rows: [], code: (e && (e.readerCode || e.code)) || 'error' }; }
    if (A.gone || r.forgotten) throw goneErr();
    if (r.torn) { tearAt(A, new Map([[seg, r.torn.reason]])); return { rows: [], torn: r.torn.reason }; }
    const rows = [];
    for (const h of r.hits || []) {
      const ord = g.first + h.i, l = h.line;
      if (!(h.i >= 0 && h.i < g.rows) || (gen.F[ord] & (X.SHADOWED | X.DEAD))) continue;   // a hot key's copy and a dead one never answer
      if (!l || typeof l.id !== 'string' || F.printOf(acct, l.id) !== gen.H[ord]) continue;
      rows.push({ key: `${acct}/${l.id}`, ord, ...F.coldRow(l, { linkedAt: A.linkedAt }) });
    }
    return { rows, read: r.read || 0 };
  }
  /** THE STEPPED SCAN over one account or several (their segments in ONE order, by top) → {rows: [{acct, row}], scanned, unread
   *  (torn + not read), torn, of, state: 'done' (the page whole: n judged rows above every unread segment, or every segment read) |
   *  'over' (its bound, or superseded: segments unread), cut: the top of the first segment not read (-Infinity: none), ms}.
   *  judge(row, acct) → the list's verdict (synchronous; PARSE_SLICE a turn); aboveOf(cut) → how many of the caller's own rows after
   *  the cursor stand above that time; superseded() → stop between segments: a segment already in the reader's hands is read to its
   *  end (one segment, the reader's step bound) and its lines are DROPPED UNJUDGED — that segment counts as not read (the cut stays
   *  at its top) */
  async function scanSteps(which, query, { before = null, n = 50, judge = () => true, aboveOf = () => 0, superseded = () => false, boundMs = Infinity } = {}) {
    const list = Array.isArray(which) ? which : [which];
    const s = String(query == null ? '' : query).trim().toLowerCase(), runs = s.match(/[\p{L}\p{N}]+/gu) || [];
    const steps = [];
    let tornBefore = 0;   // r9038 (b): segments marked torn before this search, in its range — not read, counted
    for (const acct of list) { const p = scanPlan(acct, before); if (p) { for (const x of p.segs) steps.push({ acct, gen: p.gen, seg: x.seg, top: x.top }); tornBefore += p.torn; } }
    steps.sort((a, b) => (b.top - a.top) || (a.acct < b.acct ? -1 : a.acct > b.acct ? 1 : 0) || (b.seg - a.seg));
    const t0 = now(), found = [], seen = new Set(), gone = new Set();
    const bA = before ? Number(before.lastAt) : 0, bK = before ? String(before.key) : '';
    const after = (x) => !before || x.lastAt < bA || (x.lastAt === bA && x.key > bK);
    const cutFrom = (k) => { for (; k < steps.length; k++) if (!gone.has(steps[k].acct)) return steps[k].top; return -Infinity; };
    const above = (cut) => { let c = 0; for (const f of found) if (f.row.lastAt > cut) c++; return c + (Number(aboveOf(cut)) || 0); };
    let scanned = 0, unread = 0, torn = tornBefore, i = 0, state = 'done';
    for (; i < steps.length; i++) {
      const st = steps[i];
      if (gone.has(st.acct)) continue;
      if (above(st.top) >= n) break;   // the page stands whole above every segment not read
      if (superseded() || now() - t0 >= boundMs) { state = 'over'; break; }
      let r;
      try { r = await scanSeg(st.acct, st.gen, st.seg, runs); } catch (e) { if (e && e.code === 'cold-gone') { gone.add(st.acct); continue; } throw e; }
      if (superseded()) { state = 'over'; break; }   // r8898 (2): the segment in hand read to its end, its lines dropped unjudged
      if (r.torn) torn++; else if (r.code) { unread++; break; } else scanned++;   // r9038 MUST 2: a segment NOT READ (its code: EIO, a step's bound, a merge that moved it) ends the page at ITS top — every row below it waits for the next page, which plans that segment again; a torn one is marked and out of every later count's reach, so the scan goes on
      for (let k = 0; k < r.rows.length; k++) {
        const row = r.rows[k];
        if (after(row) && !seen.has(row.key) && judge(row, st.acct)) { seen.add(row.key); found.push({ acct: st.acct, row }); }
        if ((k + 1) % PARSE_SLICE === 0 && k + 1 < r.rows.length) await turn();
      }
    }
    return { rows: found, scanned, unread: unread + torn, torn, of: steps.length + tornBefore, state, cut: cutFrom(i), ms: now() - t0 };
  }

  // ── THE PURGE's HEAD (channel-store.js purgeOne, before its first removal) ──
  /** the account's arrays, tail and landing dropped; its landings refused; every cold file the writer holds forgotten; then the
   *  reader's own forget AWAITED (its queue drained, no descriptor open) → {forgotten, open} */
  const dropMemory = (A) => { A.gone = true; A.gen = null; A.tail = []; A.owedMerge = []; A.sinceMerge = null; A.hot = new Set(); A.want = null; for (const z of A.waiters.splice(0)) z(); };
  function forgetAccount(acct) {
    const A = accts.get(acct), folder = A ? A.folder : folderOf(acct);
    accts.delete(acct);
    if (A) dropMemory(A);
    try { const Wr = W(); for (const x of Wr.stats()) if (String((x && x.file) || '').startsWith(folder + path.sep)) Wr.forget(x.file); } catch { }
    if (!worker) return Promise.resolve({ forgotten: true, open: 0 });
    return call('forget', { dir: folder }).then((r) => ({ forgotten: true, open: r.open, closeFailed: r.closeFailed || 0 }), (e) => ({ forgotten: false, code: e.code }));
  }

  /** C3 (主开发 r8393 must 2): AN ACCOUNT's REMOVAL (every kind) reaches the store's MEMORY — its arrays, hot set, tail, owed merges and
   *  kept ready answer dropped, the reader drained for its folder; NOTHING on disk and NO writer forget (a keeping kind's manifest may
   *  be in flight: the purge's forgetAccount stays the purge's). A later ready of the same id judges the binding afresh. */
  function forgetMemory(acct) {
    const A = accts.get(acct), folder = A ? A.folder : folderOf(acct);
    accts.delete(acct);
    if (A) dropMemory(A);
    if (!worker) return Promise.resolve({ forgotten: true, open: 0, memory: true });   // the memory only: nothing of the disk was asked
    return call('forget', { dir: folder }).then((r) => ({ forgotten: true, open: r.open, memory: true, buildsInFlight: r.buildsInFlight || 0 }), (e) => ({ forgotten: false, code: e.code }));
  }
  /** C3: the births over a live cold copy by a road that did not read it, this process (THE NET's count) */
  const bornOverCold = (acct) => { const A = accts.get(acct); return A ? A.bornOverCold : 0; };

  function start() { if (!stopped) started = true; return api; }
  /** the reader ended through its own handle (a hub's stop: never a wait on the thread) */
  function stop() { stopped = true; const w = worker; worker = null; return w ? w.terminate().then(() => true, () => true) : Promise.resolve(true); }

  /** THE MEMORY CENSUS's ROW (r7298 (2)): shared buffers are outside the heap figure — the live generations and the one a merge holds
   *  until its swap. PROVISIONAL under the owner's memory budget (its numbers wait on the measuring run). Asked by the engine's coldCensus. */
  function cacheCensus() {
    let count = 0;
    for (const A of accts.values()) { if (A.gen && !A.gone) count += A.gen.n; }
    const bytes = arraysBytes();   // THE SUM the one rule judges (r8142 (4))
    return [CB.cacheRow('channel cold arrays', { bytes, count, unit: 'archived threads (29 bytes each; a merge holds a second generation until its swap)', ceiling: arraysMaxBytes, kind: 'arraybuffers',
      basis: 'shared typed arrays, outside the heap figure — THE SUM of every account\'s (each live generation, a merge\'s second one until its swap, a build\'s while it is made) against ONE ceiling, PROVISIONAL under the owner\'s memory budget: about 51 MB at ten times the measured archive, twice that during a merge',
      enforced: { by: ['src/channel-cold-store.js#mergeNext', 'src/channel-cold-store.js#ready'], when: 'before each merge and each build, against the sum: a merge past it is not built (its segment stays landed, absent from pages and counts, and the account\'s landings are refused cold-ceiling until it fits); a build past it is refused archive-over-ceiling and the next need asks again — said once each' } }),
      // C4a (主开发 r8567 line 8): THE KEPT HEADS — every account's newest older threads for the first screen, bounded an account
      (() => { let hb = 0, hn = 0, na = 0; for (const A of accts.values()) if (A.heads && !A.gone) { hb += A.heads.bytes; hn += A.heads.rows.length; na++; } return CB.cacheRow('channel cold heads', { bytes: hb, count: hn, unit: 'kept older threads (the first screen\'s heads)', ceiling: Math.max(1, na) * HEADS_MAX_BYTES, kind: 'heap',
        basis: `each account at most ${HEADS_MAX} rows or ${HEADS_MAX_BYTES / 1024} KB, whichever first — the newest live older threads, refilled at a change of the live set`, enforced: { by: ['src/channel-cold-store.js#fillHeads'], when: 'at each fill: rows past the count or the bytes are not kept' } }); })(),
      // C5 unit B (ii) (主开发 r9406): THE LONG RUNS' ORDERS — kept on the reader thread (never whole on the main thread), as its last answer said
      CB.cacheRow('channel cold run orders', { bytes: runKept.bytes, count: runKept.runs, unit: `long runs of one time (over ${RUN_CAP} threads), their order by key`, ceiling: RUN_KEEP_BYTES, kind: 'heap',
        basis: `on the reader thread: at most ${RUN_KEEP} runs or ${RUN_KEEP_BYTES / 1048576} MiB kept (each id's string, its slot and its ord), the oldest dropped first; a run past it, or one with lines that could not be read, is ordered again for each page (a slower page, never a wrong one); ONE build a run at a time, holding the run's ids and ONE segment's lines at once (at most ${SEG_BYTES_MAX} bytes) beside what is kept; the main thread holds one page of ${RUN_CAP} lines at most — the run's lines the reader could not read come back as a count and at most one page of them`,
        enforced: { by: ['src/channel-cold-worker.js#runPage'], when: 'at each run ordered: past the count or the bytes the oldest kept run is dropped; a run alone past the bytes is not kept' } }),
      // C5 unit D (主开发 r9321, ten lines' line 7): THE READER's SEGMENT — one walk at a time reads one segment whole and parses it
      (() => { let big = 0, segs = 0; for (const A of accts.values()) { if (A.gone || !A.manifest) continue; for (const s of listed(A)) { segs++; if (s.bytes > big) big = s.bytes; } } return CB.cacheRow('channel cold reader segment', { bytes: big, count: segs, unit: 'segments listed (one read whole at a time, on the reader thread)', ceiling: SEG_BYTES_MAX, kind: 'heap',
        basis: `the largest listed segment, read whole and parsed by one walk at a time on the reader thread (its parse about as much again); the format's maxima the worst case: ${SEG_BYTES_MAX} bytes (${F.MAX_ROWS} lines of up to ${F.MAX_LINE} bytes with their entries)`, enforced: { by: ['src/channel-cold-store.js#heldWhy'], when: 'at each manifest read: a listed segment past the format maximum makes the manifest another shape, held and never read' } }); })(),
      // THE TAIL — a landing's lines parsed on the main heap until their merge, at most OWED_MERGE_MAX segments an account
      (() => { let n = 0, b = 0, holding = 0; for (const A of accts.values()) { if (A.gone) continue; if (A.tail.length) holding++; n += A.tail.length; for (const s of A.owedMerge) b += Number(s.bytes) || 0; } return CB.cacheRow('channel cold tail', { bytes: b, count: n, unit: 'landed threads waiting for their merge (parsed lines on the main heap, about their bytes)', ceiling: Math.max(1, holding) * OWED_MERGE_MAX * SEG_BYTES_MAX, kind: 'heap',
        basis: `an account holds at most ${OWED_MERGE_MAX} landed segments owed a merge, their lines parsed (about their bytes, estimated): at the format's maxima ${OWED_MERGE_MAX * SEG_BYTES_MAX} bytes an account holding a tail, at C0's 160 B line ${OWED_MERGE_MAX * F.MAX_ROWS * 160}`, enforced: { by: ['src/channel-cold-store.js#land'], when: `at each landing: past ${OWED_MERGE_MAX} segments owed a merge the landing waits for one (cold-merge-behind)` } }); })()];
  }
  const verdictOf = (acct) => { const A = accts.get(acct); return A ? answerOf(A) : null; };
  /** 主开发 r13977 K3: the owner mark THIS archive's manifest names, as read (null: not known; undefined: not read in this process) */
  const ownerMarkOf = (acct) => { const A = accts.get(acct); return A && A.manifest ? A.manifest.owner : undefined; };
  /** 主开发 r14105 W2: THIS archive's rows by the take-back's own measure (its manifest's segments not torn, as archivesOf counts an
   *  orphan) — the newest manifest this process holds (a write owed counts), null when none is read */
  const rowsOf = (acct) => { const A = accts.get(acct); const m = A ? (A.want || A.manifest) : null; if (!m || !Array.isArray(m.segs)) return null; const torn = new Set((Array.isArray(m.torn) ? m.torn : []).map((t) => t.seg)); return m.segs.filter((x) => !torn.has(x.seg)).reduce((k, x) => k + (Number(x.rows) || 0), 0); };
  const stats = () => ({ started, stopped, reader: !!worker, endedStand, accounts: accts.size, calls: calls.size });
  /** the account's live generation, READ ONLY (its suite's look at the arrays: who writes them, their buffers) */
  const genOf = (acct) => { const A = accts.get(acct); return A ? A.gen : null; };

  /** B-5ab4 (主开发 r13975): THE ORPHAN ARCHIVES a new link of `kind` may take back — every cold folder under the store's folder whose
   *  manifest the store reads whole (heldWhy: none), names an account of THIS kind (the kind itself or `<kind>:…`) that no live record
   *  holds (`liveIds`), lives in that account's own folder, and names a KNOWN owner equal to `owner` (the mark of the identity the
   *  vendor stated at THIS consent). Read through the worker, off the loop; a store not started answers none. → [{acct, linkedAt,
   *  next, threads, bytes}], the one holding the MOST threads first (a tie: the newer link) — the rest stay held */
  async function orphansOf(kind, opts = {}) { return (await archivesOf(kind, opts)).orphans; }
  /** 主开发 r13977 (round 316): ONE LISTING, TWO ANSWERS — `orphans` as above (K6: an orphan holding no live thread is never offered),
   *  and `ids`: EVERY account id of this kind whose folder holds a manifest that parses, whatever its owner (K2: a plain mint never
   *  hands such an id to another mailbox). A store not started answers none of either */
  let listing = 0;
  /** a folder name back to the account id it was made from (safeSeg's two-digit escapes), or null — judged by the round trip below */
  const unSeg = (s) => { try { return String(s).replace(/%([0-9a-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))); } catch { return null; } };
  async function archivesOf(kind, { owner = null, liveIds = [] } = {}) {
    // 主开发 r14105 W1: «NOT READ» IS ITS OWN ANSWER, END TO END — a store stopped or not started, a rejected call, a listing that failed,
    // a manifest that stands and could not be read: `unread` (the link then mints a random id and says so; nothing is memoized from it)
    if (!started || stopped) return { orphans: [], ids: [], unread: true };
    const mark = owner != null && /^[0-9a-f]{16}$/.test(String(owner)) ? String(owner) : null;
    const live = new Set(liveIds);
    let r = null, rejected = false;
    listing++;
    try { r = await call('orphans', { dir }); } catch { rejected = true; } finally { listing--; }   // the worker lists and reads (the main thread touches no byte)
    if (rejected || !r || !Array.isArray(r.list) || r.failed) return { orphans: [], ids: [], unread: true, ...(r && r.failed ? { failed: String(r.failed) } : {}) };
    const out = [], ids = [];
    for (const e of r.list) {
      if (!e) continue;
      if (e.unparsed || !e.json || typeof e.json !== 'object') {
        // W5: a folder whose manifest does not parse still holds segments — its id joins the ids a plain mint skips (never offered)
        const back = unSeg(e.name);
        if (back && (back === kind || back.startsWith(`${kind}:`)) && folderOf(back) === path.join(dir, String(e.name), COLD)) ids.push(back);
        continue;
      }
      const acct = typeof e.json.acct === 'string' ? e.json.acct : '';
      if (!(acct === kind || acct.startsWith(`${kind}:`)) || folderOf(acct) !== path.join(dir, String(e.name), COLD)) continue;
      ids.push(acct);
      if (mark === null || live.has(acct) || heldWhy({ json: e.json }, acct)) continue;
      const m = e.json;
      if (m.owner === null || m.owner !== mark) continue;
      const torn = new Set(m.torn.map((t) => t.seg)), segs = m.segs.filter((x) => !torn.has(x.seg));
      const threads = segs.reduce((k, x) => k + x.rows, 0);
      if (!threads) continue;   // K6: never «… is shown again» over nothing
      out.push({ acct, linkedAt: m.linkedAt, next: m.next, threads, bytes: segs.reduce((k, x) => k + x.bytes, 0) });
    }
    return { orphans: out.sort((a, b) => (b.threads - a.threads) || (b.linkedAt - a.linkedAt)), ids, unread: false };
  }
  /** 主开发 r13977 K5: A READER STARTED FOR A LINK's LISTING ALONE ENDS AFTER IT when no account needs it (no account's state, no other
   *  listing in flight) — the store is left as before the link (not started; a later need starts it again). → whether it ended */
  function release() {
    if (accts.size || listing) return false;
    if (worker) endReader(worker, 'only a link\'s listing of earlier archives needed it');
    started = false;
    return true;
  }
  const api = { start, stop, ready, land, shadow, lookup, page, counts, newest, scan, settled, placeOf, atPlace, tornSeg, runKeyOf, runAt, runGone, runTailPlace, forgetAccount, verdictOf, cacheCensus, stats, genOf,
    holds, probe, promoting, lookupMany, forgetMemory, bornOverCold, orphansOf, archivesOf, release, ownerMarkOf, rowsOf,   // + C3's (the promote doors)
    candidates, linesAt, onChange, fillHeads, heads,   // + C4a's (the lists)
    runPage,   // + C5 unit B's (a long run's page, its order the reader's)
    scanPlan, scanSeg, scanSteps };   // + C4b's (the search)
  return api;
}

module.exports = { createColdStore, heldWhy, COLD, MANIFEST, MANIFEST_V, MANIFEST_KIND, BURN_MAX, BURNED_KEEP, ARRAYS_MAX_BYTES, DEADLINE_MS, segName };
