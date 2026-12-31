'use strict';
/**
 * THE USAGE-CACHE FOLDER'S ONE READER OFF THE LOOP (B-360d part 3 U3, 主开发 r1459).
 *
 * data/usage-cache holds one reading file per identity (the hub's write path and another process — the shipped statusline
 * — both write it). Three roads read the WHOLE folder: the identity groups (the 60-s anchor sweep, resolveIdentity after its
 * 30-s memo), the 30-s ingestion, and the ingestion at every GET /api/usage. Each was a readdir and a whole read of every file,
 * on the loop, on the data share. Now ONE reader per folder reads it with fs.promises and its REPLY is kept:
 *  - ONE CLOCK: the ingestion runs when a refresh brings its reply (`onReply`); usage-routes' 30-s pass (after the sign-in facts'
 *    confirmation, B-360d's accounts-list cure) asks `tick()` — a refresh, or the held state said when one has not replied; the request and
 *    the sweep each ask `fresh()` — a reply from a refresh that STARTED after the ask (bounded by `waitMs`), so a reading another
 *    process wrote reaches them no later than before.
 *  - every other reader (the groups through `via`) reads the kept reply: at most one refresh older than the folder.
 *  - THE HUB'S OWN WRITE replaces its entry at once (src/usage-cache-write.js atomicWrite → `noteWritten`), also during a read
 *    in flight (it stands over what that read saw).
 *  - A REFRESH THAT FAILS (the folder not replying, or answering an error) keeps the last reply and SAYS its age: `state()`
 *    answers { asOf, ageMs, held, since, error, unsaved } — a held read is never an empty one, and `unsaved` { count, since, code } | null says how many
 *    texts the disk refuses. A refresh that has not replied is never
 *    stacked: at most one is in flight.
 *  - ONE FILE WHOSE READ DOES NOT COME BACK HOLDS NO OTHER (B-54e3 c3a): four files are read at a time, each for CALL_MS at the most; past it the
 *    reply lands without it, its last text stands and grows older (`answer`'s age), and it is not asked again before that read returned.
 *  - THE BOOT: the folder's first fill, at the reader's making, is ONE synchronous pass (the boot already read the folder
 *    synchronously before its first turn: the ingestion at setupUsage) — so the boot's first answers have the readings.
 *  - WHAT THE HUB HOLDS (row B-574d U2a, 主开发 r16082 / r18249 / r18497): the texts of the reply ARE the account's readings, the files are their copy. A pass only FINDS:
 *    the text of another writer (the shipped statusline) enters by src/usage-other-writer.js, taken whole where it says all the hub holds, else only what it
 *    stated; the hub's words that such a text does not show are written again. A text the disk refused stays held (`owing`), every reader is
 *    handed it, and each pass that answers tries it again, one file a loop turn. A name leaves when TWO passes of the same folder do not find it; a folder that is
 *    gone, or another one mounted in its place (src/store-folder.js: the store writer's own rule), is a read that failed: nothing leaves, nothing is written there, the age runs.
 *  - A LANDING NEVER HOLDS THE HUB'S LOOP (row B-574d U2b, 主开发 r16082 / r18249): the hub hands its STORE WRITER (`writer`), and a text goes to it: the newest one
 *    when its turn comes, on the writer's thread. A write then stands on what is held and asks the disk nothing; what a status line had put there meanwhile is
 *    found by the thread right before its rename (store-writer.js `look`), entered as a pass would, and written with the next text. A text waits (`owing`) until its
 *    landing is heard. With no writer (a script, a suite) each write lands at once, on its own look at the file, as before.
 * `via` has run-reads' shape (readdir / readText) and serves only this folder's `.json` names: every reader of the folder
 * filters on that suffix (sidecars are read one by one by their own roads).
 */
const fs = require('fs');
const path = require('path');
const usageWrite = require('./usage-cache-write.js');
const AGE = require('./kept-age.js');
const RR = require('./run-reads.js');   // a write of ours that no wrapper of fs sees is told to whoever keeps answers (dropRun)
const OTHER = require('./usage-other-writer.js');
const SF = require('./store-folder.js');   // B-574d: the folder that is written is the folder that was read, by its device and the mount table
const { dataWords } = require('./journal-place.js');   // B-ae8c unit 5 (主开发 r12537): the journal's word for a place under the data folder

const EVERY_MS = 30000;
const WAIT_MS = 2000;
const CALL_MS = 5000;     // one file's read: past it the reply lands without it
const LATE_MS = 10000;    // a text handed to the writer this long ago and not on the disk is said as not saved yet, though nothing refused it (a storage that hangs)
const LATER = Symbol.for('vibespace.store-writer.later');   // src/store-writer.js: its bytes are not to be written now, and nobody is told they were
const SAVED_MS = 3000;    // a person's press waits this long for its reading's landing
const AT_ONCE = 4;        // files read at a time, and reads that may stay out: past that no other file is asked
const readers = new Map();   // the folder (resolved) → its one reader
// B-ae8c unit 6 (主开发 r12575 (b)) and its follow (r12711): THE NAMES THE JOURNAL MAY SAY — a reading file named in the house's own id
// shapes, letters, digits, hex and dashes only: an account's id (sub-/pool-/acct-/key- ids; a minted <prefix>-<hex>: cxs-, con-, an
// isolated home's idPrefix-, a machine's host-), a machine's reading (host-<its id>[-<the account's folder>], usage-routes), an org or
// acct kind by its uuid (journalWordOf prints that kind as itself; the kind's prefix is NEVER the email kind's, so no address of that
// kind fits, dotted or not) and the folder's own files (the harnesses' global keys __global__ / __global_<harness>__, __models__*,
// rates.json). Any other name is «a reading file» — a dial-paired machine's reading too (host-host-dial-<deviceId>: its device id can
// be a word the person typed at pairing, 主开发 r12373).
const ID_SHAPE = '(?:(?:sub|pool|acct|key)-[A-Za-z0-9]{4,40}|[a-z]{2,6}-[0-9a-f]{8,16})';
const FILE_WORD_RE = new RegExp(`^(?:${ID_SHAPE}|host-${ID_SHAPE}(?:-${ID_SHAPE})?|(?:(?!email_)[a-z][a-z0-9-]*_)?(?:org|acct)_[0-9A-Fa-f-]{8,64}|__global(?:_[a-z][a-z0-9]{0,20})?__|__models__[A-Za-z0-9-]{0,40}|rates)\\.json$`);

/** of two texts of one reading file, the LATER reading (its fetchedAt); a text that does not parse loses to one that does; a tie keeps `own` */
function laterOf(read, own) {
  if (typeof read !== 'string') return own;
  const at = (t) => { try { const v = JSON.parse(t); return v && typeof v.fetchedAt === 'number' ? v.fetchedAt : -Infinity; } catch { return -Infinity; } };
  return at(read) > at(own) ? read : own;
}
const enoent = (p) => Object.assign(new Error(`ENOENT: not in the usage folder's reply, '${p}'`), { code: 'ENOENT' });

function create(dir, { fsp = fs.promises, now = Date.now, everyMs = EVERY_MS, log = () => { }, fillSync = true, clocks = AGE.CLOCKS, callMs = CALL_MS, writer = null, lateMs = LATE_MS } = {}) {
  const W = writer && typeof writer.dirty === 'function' ? writer : null;   // B-574d U2b
  const DIR = path.resolve(dir);
  // B-ae8c unit 5 (主开发 r12537) / unit 6 (r12575): the JOURNAL says the folder by its place word («[the data store usage-cache]»), a
  // reading file only in an id's own shape (an email kind's file name holds the address, «@» as «_»), an error by its code, else its
  // class name (fixed by code) — never the whole path, never an error's message
  const PLACE = dataWords(DIR.replace(/\/+$/, '').split('/').pop() || 'usage-cache');
  const fileWord = (n) => (FILE_WORD_RE.test(String(n)) ? String(n) : 'a reading file');
  let reply = null;                     // the last GOOD reply: { at, seen: the same start on two clocks (src/kept-age.js), texts: Map(name → text),
                                        //   older: Map(name → the start of its own last read) for a file whose read did not come back since }
  const early = new Map();              // the hub's own writes while no reply has ever come: what the file holds, shown until the first one
  let inflight = null, startedAt = 0, own = null, behind = null;   // the refresh in flight, when it started, the hub's writes during it, the texts that landings during it went over
  const wentOver = (n, text) => { if (behind && typeof text === 'string') behind.set(n, (behind.get(n) || new Set()).add(text)); };
  let next = null;                      // the refresh asked after the one in flight (fresh): shared by every asker
  let failed = null, heldSince = null;  // the last refresh that failed; since when the folder has not given a reply
  let timer = null, said = false;
  const listeners = new Set();
  const skipped = new Map();   // r2120 (3): a reading file that cannot be read now → said once an episode (cleared when it reads again)
  const skip = (n, e) => { const code = (e && e.code) || 'error'; if (!skipped.has(n)) { skipped.set(n, code); log(`[usage-folder] ${PLACE} ${fileWord(n)}: cannot be read (${code}) — skipped; its readings are not in the reply until it reads again`); } };
  const readOk = (n) => { const was = skipped.delete(n), slow = late.delete(n); if (was || slow) log(`[usage-folder] ${PLACE} ${fileWord(n)}: reads again`); };
  // B-54e3 c3a (主开发 r16118): ONE FILE THAT DOES NOT COME BACK HOLDS NO OTHER. Its read is left past CALL_MS and stays out (a thread of the pool stands
  // in it): it is not asked again before that read returned, its last text stands, and only grows older. Said once an episode
  const out = new Map();       // name → its read while it is out: { left: past its bound }
  const late = new Set();      // the files said so
  const stay = (n) => { if (!late.has(n)) { late.add(n); log(`[usage-folder] ${PLACE} ${fileWord(n)}: its read does not come back — its last reading stands and grows older, the other files are read`); } };
  const NO_ANSWER = Object.freeze({ code: 'not-replying' });
  async function readName(n) {
    if (out.has(n) || [...out.values()].filter((x) => x.left).length >= AT_ONCE) return NO_ANSWER;
    const mine = { left: false }; let timer = null; out.set(n, mine);
    const call = Promise.resolve().then(() => fsp.readFile(path.join(DIR, n), 'utf8')).then((text) => ({ text }), (e) => (e && e.code === 'ENOENT' ? { gone: true } : { code: (e && e.code) || 'error' })).then((a) => { out.delete(n); return a; });
    const a = await Promise.race([call, new Promise((r) => { timer = setTimeout(() => { mine.left = true; r(NO_ANSWER); }, callMs); if (timer && timer.unref) timer.unref(); })]);
    clearTimeout(timer);
    return a;
  }
  // B-574d U2a — WHAT THE HUB HOLDS AND THE DISK HAS NOT, and what it needs to judge another writer's text
  const owing = new Map();     // name → { text, disk: the text last known in its file (null: never one), since, code: the disk's refusal (null: none, or not tried yet), out: the text in the writer's hands (U2b) }
  const told = new Map();      // name → { words: a lane → when the hub last took it back or lowered it, said: the last unsaid change it said }
  const missed = new Set();    // the names the last pass did not find
  const unreadable = new Map();   // name → the text held when its file stopped being readable: shown to nobody (its account is not known now), judged against when it reads again
  let folder = null;           // the folder this hub reads: { dev, id: its identity by the mount table (undefined: not asked yet) }
  const devOf = (st) => String(st.dev);
  const elsewhere = () => !!failed && failed.code === 'another-folder';   // by the last pass: what stands at the path is not the folder that was read
  const identity = () => Promise.all([fs.promises.readFile('/proc/self/mountinfo', 'utf8'), fs.promises.realpath(DIR)]).then(([table, real]) => SF.identityOf(table, real), () => null);
  /** a pass's own question: is it the folder that was read? A share mounted again has another device and is the same folder; a folder somebody made anew on
   *  the same disk is too (it is read, and what it does not have leaves by the rule of two passes) */
  async function sameFolder() {
    if (typeof fsp.stat !== 'function') return;
    const dev = devOf(await fsp.stat(DIR));
    if (folder && folder.dev === dev && folder.id !== undefined) return;
    const id = await identity();
    if (!folder || folder.dev === dev) { folder = { dev, id }; return; }
    if (!SF.sameFolder(folder.id || null, id).same) throw Object.assign(new Error('another folder stands there'), { code: 'another-folder' });
    folder.dev = dev;
  }
  const isReading = (n) => typeof n === 'string' && n.endsWith('.json') && !n.startsWith('__models__') && n !== 'rates.json';
  const parsed = (t) => { try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; } };
  const textOf = (n) => { const o = owing.get(n); if (o) return o.text; const t = reply ? reply.texts.get(n) : early.get(n); return typeof t === 'string' ? t : unreadable.has(n) ? unreadable.get(n) : null; };
  const hold = (n, text) => { if (!n.endsWith('.json')) return; unreadable.delete(n); if (reply) reply.texts.set(n, text); else early.set(n, text); };
  /** a repair replaced this file while the pass that is out was reading: whatever the hub writes or looks at there since stands over what that pass saw (r2249) */
  const standsOutright = (n) => { const was = own && own.get(n); return !!(was && was.replace); };
  /** the hub's own change of a reading, remembered: what it took back or lowered, and the change it said */
  function noteWords(n, text, was, replace = false) {
    if (!isReading(n) || was == null || was === text) return;
    const a = parsed(was), b = parsed(text); if (!a || !b) return;
    const t = told.get(n) || { words: new Map(), said: null };
    t.words = OTHER.wordsAfter(t.words, a, b, now(), { replace });
    if (a.windowChangeUnsaid && !b.windowChangeUnsaid) t.said = a.windowChangeUnsaid;
    told.set(n, t);
  }
  /** a text of the disk beside the held one → { text: the account's reading, owes: the disk does not say all of it } */
  function weigh(n, found) {
    const o = owing.get(n);
    if (o && (found === o.disk || found === o.out)) return { text: o.text, owes: found !== o.text };   // the text the disk had before ours, or an older one of ours that has just landed
    const held = textOf(n), h = held === null || found === held ? null : parsed(held);
    if (!h) return { text: found, owes: false };
    const t = parsed(found);
    if (!t) return { text: held, owes: true };   // torn bytes: kept aside at the landing, which puts ours in their place
    if (o && o.disk === null) return { text: JSON.stringify(OTHER.onBase(t, h, { ...(told.get(n) || {}), now: now() })), owes: true };   // nobody here had read this file when ours was made: it is the base, whole
    const r = OTHER.enter(h, t, { ...(told.get(n) || {}), waits: !!o, now: now() });
    return r.whole ? { text: found, owes: false } : { text: OTHER.same(r.obj, h) ? held : JSON.stringify(r.obj), owes: true };
  }
  /** a text of the disk, met by a pass or by the look of a write → the text held from now on */
  function meet(n, found) {
    if (!isReading(n)) return found;
    const o = owing.get(n), w = weigh(n, found);
    if (o && w.owes && found === o.disk) return w.text;   // …and its refusal stands as it was said
    owe(n, w.text, { disk: found, owes: w.owes });
    return w.text;
  }
  /** a text the disk does not have goes to it: kept as owed, and handed to the writer · `owes` false: the disk says all of it, unless an older text of ours is on its way over it */
  function owe(n, text, { disk, owes = true } = {}) {
    const o = owing.get(n), out = o && o.out != null ? o.out : null;
    if (!owes && out === null) { owing.delete(n); return; }
    owing.set(n, { text, disk, since: o ? o.since : now(), code: null, ...(out !== null ? { out } : {}) });
    if (owes) hand(n);
  }
  // ── B-574d U2b: THE LANDING, by the store writer ──
  const fileOf = (n) => path.join(DIR, n);
  const whole = (t) => (typeof t === 'string' && parsed(t) ? t : null);
  /** the text the hub last knew in the file: what its landing may go over without a word (null: none, or torn bytes, which are kept aside first) */
  const diskOf = (n) => { const o = owing.get(n); return whole(o ? o.disk : reply ? reply.texts.get(n) : null); };
  /** another text stands for this file from now on, and no call of this thread said so: a decision that runs asks it anew (a limit that is MET counts in its own step), and a round's read that is out asks this file again: at the landing alone, for until then the file shows the older text and `told` answers the held one for it */
  const another = (n, landing = true) => RR.dropRun([fileOf(n)], { read: landing });
  function hand(n) {
    if (!W) return; const at = fileOf(n); another(n, false);
    W.dirty(at, { name: 'usage-readings.write', debounceMs: 0, mode: usageWrite.modeOfSide(n), makeDir: folder === null, onWritten: (good, e) => landed(n, good, e),
      produce: (o) => { const w = owing.get(n); if (!w) return null; if (skipped.has(n) && !(o && o.sync && isReading(n))) return o && o.sync ? null : LATER; w.out = w.text; return w.text; },   // a file that cannot be read waits for a pass that can; a stop waits for none: it tries, and the thread's look goes over nothing it cannot read
      ...(isReading(n) ? { look: { was: () => diskOf(n), found: (f) => foundAt(n, f), aside: usageWrite.TORN_MARK } } : {}) });
  }
  /** what another writer had put in the file, met by the thread as ours went over it: entered as an event of that writer's, and what it taught goes with the next text */
  function foundAt(n, f) {
    const o = owing.get(n), h = parsed(textOf(n)), t = typeof f.text === 'string' ? parsed(f.text) : null;
    if (f.torn && f.fresh) log(`[usage-folder] ${PLACE} ${fileWord(n)}: did not parse — its bytes are kept aside beside the file, and what the hub holds is written in their place`);
    wentOver(n, f.text); if (!h || !t) return;
    const r = (o ? o.disk === null : firsts.has(n)) ? { obj: OTHER.onBase(t, h, { ...(told.get(n) || {}), now: now() }) } : OTHER.enter(h, t, { ...(told.get(n) || {}), waits: true, now: now() });
    const obj = r.whole ? t : r.obj; if (OTHER.same(obj, h)) return;   // whole: it says all that the hub holds, and more
    const text = r.whole ? f.text : JSON.stringify(obj), was = textOf(n);
    hold(n, text); if (own) own.set(n, { text, replace: true });
    if (o) o.text = text; else { owing.set(n, { text, disk: was, since: now(), code: null }); hand(n); }   // its landing was heard before it (a write waited for on the loop, by the cells): the disk has what was held
  }
  const firsts = new Set();   // the files whose last landing was over one nobody here had read
  const savedHooks = new Set();   // told of each landing (the hub's run record says which readings a stop left behind)
  /** the writer's word on a text of ours: it is on the disk, or it is not */
  function landed(n, good, e) {
    const o = owing.get(n); if (!o) return;
    const out = o.out; o.out = null;
    if (good) {
      if (out == null) return;
      if (o.code !== null) log(`[usage-folder] ${PLACE} ${fileWord(n)}: saved`);
      if (o.disk === null) firsts.add(n); else firsts.delete(n);
      another(n);   // what read the file before this landing read an older text of ours, and nothing says any more that it is one
      wentOver(n, o.disk);   // a pass that is out may have read it before this landing
      if (o.text === out) owing.delete(n); else { owing.set(n, { text: o.text, disk: out, since: now(), code: null }); hand(n); }
      for (const fn of savedHooks) { try { fn(n); } catch { } }
      return;
    }
    const code = String((e && (e.code || e.name)) || 'error');
    if (code === 'EDROPPED') return;   // the writer's thread was lost with it: owed again by the writer itself, and no word of the disk
    if (e && e.look === 'unread') { skip(n, { code }); const t = textOf(n); if (t !== null) unreadable.set(n, t); if (reply) reply.texts.delete(n); early.delete(n); return; }   // as a pass that cannot read it: its account is not known until one can, and nothing goes over the file
    if (o.code === null) log(`[usage-folder] ${PLACE} ${fileWord(n)}: not saved (${code}) — the hub goes by what it holds, and writes it when the storage can`);
    o.code = code;
    if (code === 'ENOENT') remake();
  }
  /** the folder is gone while the hub runs: made again where its parent is still the disk it was on, never where a share went away */
  let making = null;
  function remake() {
    if (making || folder === null) return;
    making = fs.promises.stat(path.dirname(DIR)).then((st) => (devOf(st) === folder.dev ? fs.promises.mkdir(DIR, { recursive: true }) : null)).catch(() => { }).finally(() => { making = null; });
  }
  /** what a write, and who asks the disk, is told of one file (usage-cache-write.js heldBy) */
  function holder(n) {
    return {
      writes: !!W,
      /** WHAT A WRITE STANDS ON where the landing is the writer's: what is held, never the disk → { state, text | code }, as a read of the file would say · null: no pass has ever answered, the file is asked */
      base() {
        if (!W || (!reply && !early.has(n))) return null;
        if (skipped.has(n)) return { state: 'unreadable', code: skipped.get(n) };
        const t = textOf(n);
        return t === null ? { state: 'missing' } : { state: parsed(t) ? 'data' : 'corrupt', text: t };
      },
      code: () => { const o = owing.get(n); return o ? o.code : null; },
      stand(state, text) {
        if (!isReading(n)) return null;
        if (state !== 'data') { const own0 = textOf(n); return parsed(own0) ? own0 : null; }
        const t = meet(n, text); hold(n, t); if (own) own.set(n, { text: t, replace: standsOutright(n) }); return t === text ? null : t;   // (a pass that is out read the file before this look)
      },
      /** what one who looks at the file goes by: what it says (null: it is not there) judged by what is held, and nothing is entered: a write or a pass does that · null: nothing is known of it */
      told(text) {
        if (!isReading(n)) return text;
        if (typeof text === 'string' && !elsewhere()) return weigh(n, text).text;
        return !skipped.has(n) && !unreadable.has(n) && parsed(textOf(n)) ? textOf(n) : null;
      },
      ahead: () => (owing.has(n) && !skipped.has(n) ? owing.get(n).text : null),   // a file that cannot be read: its account is not known now, whatever is held
      refused(text, code, { replace = false } = {}) {
        const o = owing.get(n), was = textOf(n);
        if (!o || o.code === null) log(`[usage-folder] ${PLACE} ${fileWord(n)}: not saved (${code}) — the hub goes by what it holds, and writes it at a later pass`);
        noteWords(n, text, was, replace); missed.delete(n);
        owing.delete(n); owing.set(n, { text, disk: o ? o.disk : was, since: o ? o.since : now(), code });
        hold(n, text); if (own) own.set(n, { text, replace: true });
        return true;
      },
      elsewhere,
      /** no folder was there at the start, or somebody took it off the disk its parent is still on; never where a share went away */
      mayMake: () => { if (folder === null) return true; try { return devOf(fs.statSync(path.dirname(DIR))) === folder.dev; } catch { return false; } },
      unlanded: () => [...owing].filter(([k, o]) => o.disk === null && isReading(k)).map(([k]) => k),
    };
  }
  /** the texts the disk has not, tried again after a pass that answered, one file a loop turn; the first one it refuses again ends the round, and goes last at the next */
  function landOwed() {
    const line = [...owing.keys()]; if (!line.length) return;
    if (W) { for (const n of line) if (owing.get(n).out == null) hand(n); return; }   // (the writer keeps its own pace behind a refusal)
    const step = () => { const n = line.shift(); if (owing.has(n) && !out.has(n)) {   // a file whose read has not come back is asked nothing on the loop: it waits for a pass that read it
      let ok = false; try { ok = usageWrite.landHeld(path.join(DIR, n)).ok; } catch (e) { log(`[usage-folder] ${PLACE} ${fileWord(n)}: its landing threw (${(e && e.code) || 'error'})`); }
      if (!ok) { const o = owing.get(n); if (o) { owing.delete(n); owing.set(n, o); } return; }
    } if (line.length) setImmediate(step); };
    setImmediate(step);
  }
  const jsonOnly = (names) => names.filter((n) => typeof n === 'string' && n.endsWith('.json'));

  function land({ texts, older }, at, seen) {
    reply = { at, seen, texts, older }; failed = null; heldSince = null; early.clear();
    if (said) { said = false; log(`[usage-folder] ${PLACE}: the folder answers again`); }
    endMarks(at);
    for (const fn of listeners) { try { fn(reply); } catch (e) { log(`[usage-folder] a reader of the reply threw: ${((e && (e.code || e.name)) || 'error')}`); } }
    return reply;
  }
  /** B-54e3 H2: AN ACCOUNT MARKED «its reading file could not be read» before this read began, whose file this read has whole: the mark
   *  ends, by the reading door's own rule over the reply — nobody else asks the file of an account in no pool. Never while a refused write
   *  waits for the file (its replay ends the mark); torn bytes, a file not in the reply, or one whose read did not come back, end nothing. */
  function endMarks(at) {
    for (const k of usageWrite.unreadKeys()) {
      const u = usageWrite.readingUnread(k), name = usageWrite.cacheFileName(k);
      if (u && !u.owed && u.at < at && reply.texts.has(name) && !reply.older.has(name)) usageWrite.readReading(path.join(DIR, name), k, { via });
    }
  }
  function sayHeld(why) {
    if (heldSince == null) heldSince = failed ? failed.at : startedAt;
    if (said) return;
    said = true;
    const age = reply ? `${Math.round((now() - reply.at) / 1000)} s old` : 'none yet';
    log(`[usage-folder] ${PLACE}: ${why} — the readings stand as last read (${age})`);
  }
  async function readOnce() {
    let all;
    const gone = (e) => !!e && e.code === 'ENOENT';
    try {
      await sameFolder();
      all = await fsp.readdir(DIR);
    } catch (e) { if (gone(e) && folder === null) return { texts: new Map(), older: new Map() }; throw gone(e) ? Object.assign(new Error('the folder is gone'), { code: 'folder-gone' }) : e; }   // no folder yet (a fresh install): no readings, truthfully — not a held read; one that WAS there and is not is a read that failed (U2a N3)
    const names = jsonOnly(all);
    for (const n of [...skipped.keys(), ...late]) if (!names.includes(n)) { skipped.delete(n); late.delete(n); }   // r2249: a skipped file that is GONE ends its episode, silently — back and still unreadable, it is said again
    const texts = new Map(names.map((n) => [n, null])), older = new Map(), line = [...names];   // in the folder's own order, whichever answers first
    const lane = async () => {
      while (line.length) {
        const n = line.shift(), a = await readName(n);
        // a file that cannot be read now (removed after the list, unreadable, a folder named .json) is SKIPPED, as the release skipped it
        // (r1976 (b)): it never holds the other identities' readings; only the folder's own listing failing holds the reply
        if (typeof a.text === 'string') { texts.set(n, a.text); readOk(n); continue; }
        const was = a === NO_ANSWER && reply && !skipped.has(n) ? reply.texts.get(n) : undefined;
        if (typeof was === 'string') { texts.set(n, was); older.set(n, reply.older.get(n) || reply.seen); stay(n); continue; }
        texts.delete(n); if (!a.gone) skip(n, a);
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, names.length) }, lane));
    return { texts, older };
  }
  /** a pass's texts, judged by what is held → the texts held from now on */
  function judge(texts, older, mine, past) {   // `past`: the texts that landings during this pass went over: what it read of them is no word any more
    for (const [n, found] of [...texts]) {
      missed.delete(n);
      if (older.has(n)) { texts.set(n, textOf(n)); continue; }   // nothing was read of it: what is held stands, a write of the hub during this pass in it
      if (past.get(n)?.has(found)) { texts.set(n, textOf(n)); continue; }
      const o = mine.get(n);   // the hub's own write during this read stands over what the read saw, unless that is a LATER reading (r1976 (g))
      texts.set(n, o && (o.replace || laterOf(found, o.text) === o.text) ? textOf(n) : meet(n, found));
    }
    for (const n of mine.keys()) if (n.endsWith('.json') && !texts.has(n) && textOf(n) !== null) texts.set(n, textOf(n));
    for (const n of new Set([...(reply ? reply.texts.keys() : []), ...owing.keys(), ...unreadable.keys()])) {
      if (texts.has(n) || !isReading(n)) { unreadable.delete(n); continue; }
      if (skipped.has(n)) { const t = textOf(n); if (t !== null) unreadable.set(n, t); continue; }
      const o = owing.get(n);
      if (o && o.disk === null) { texts.set(n, textOf(n)); continue; }   // never landed yet: it stands
      if (!missed.has(n)) { missed.add(n); texts.set(n, textOf(n)); if (reply) older.set(n, reply.older.get(n) || reply.seen); continue; }   // missing for the first time: it stands, and grows older
      missed.delete(n); owing.delete(n); told.delete(n); unreadable.delete(n);
    }
  }
  function refresh() {
    if (inflight) return inflight;
    const at = startedAt = now(), seen = AGE.stamp(clocks); own = new Map(); behind = new Map();
    const p = readOnce().then(({ texts, older }) => {
      const mine = own, past = behind; inflight = null; own = null; behind = null;
      judge(texts, older, mine, past);
      const r = land({ texts, older }, at, seen);
      landOwed();
      return r;
    }, (e) => {
      inflight = null; own = null;
      failed = { at: now(), code: (e && e.code) || 'error' };
      sayHeld(`a read failed (${failed.code})`);
      behind = null;
      return reply;
    });
    inflight = p;
    return p;
  }
  /** a reply from a refresh that STARTED after this ask; past `waitMs` the kept reply (its state says how old). */
  function fresh({ waitMs = WAIT_MS } = {}) {
    if (inflight && now() - startedAt >= everyMs) { sayHeld('a read has not replied'); return Promise.resolve(reply); }   // r1976 (f): no chain on a hung read
    const p = !inflight ? refresh() : (next || (next = inflight.then(() => { next = null; return refresh(); })));
    if (!(waitMs > 0)) return p;
    return new Promise((resolve) => {
      const t = setTimeout(() => { if (inflight && now() - startedAt >= waitMs) sayHeld('a read has not replied'); resolve(reply); }, waitMs);
      if (t && t.unref) t.unref();
      p.then((r) => { clearTimeout(t); resolve(r); });
    });
  }
  function tick() {
    if (inflight) { if (now() - startedAt >= everyMs) sayHeld('a read has not replied'); return; }
    refresh();
  }
  function start() { if (!timer) { timer = setInterval(tick, everyMs); if (timer && timer.unref) timer.unref(); } return api; }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function noteWritten(n, text, { replace = false, held = false } = {}) {
    if (typeof n !== 'string' || typeof text !== 'string') return;
    const o = owing.get(n);
    if (!held) {   // a text of ours is in the file now
      const waits = skipped.has(n) && o && o.out == null && isReading(n) ? parsed(o.text) : null, base = waits ? parsed(text) : null;
      readOk(n); unreadable.delete(n);
      if (base) {   // a person has set an unreadable file aside, and it starts again: what the hub had heard and could not write there is laid over that start
        const next = JSON.stringify(OTHER.onBase(base, waits, { ...(told.get(n) || {}), now: now() })); missed.delete(n); hold(n, next); if (own) own.set(n, { text: next, replace: true });
        owing.set(n, { text: next, disk: text, since: now(), code: null }); hand(n); return;
      }
    }
    if (W && (held || (o && o.out != null))) {   // B-574d U2b: a text that is on its way to the disk, or one put there by hand while an older one of ours was
      const disk = held ? (o ? o.disk : n.endsWith('.json') ? diskOf(n) : null) : text;
      noteWords(n, text, textOf(n), replace); missed.delete(n); hold(n, text);
      if (own) own.set(n, { text, replace: true });   // a pass that is out began before it: it judges nothing of this file
      const code = held && o ? o.code : null, since = held && o ? o.since : now();
      if (held && text === disk && !(o && o.out != null)) { owing.delete(n); another(n); return; }   // the file says it already
      owing.set(n, { text, disk, since, code, ...(o && o.out != null ? { out: o.out } : {}) }); hand(n);
      return;
    }
    if (o && o.code !== null) log(`[usage-folder] ${PLACE} ${fileWord(n)}: saved`);
    if (!n.endsWith('.json')) { owing.delete(n); return; }
    noteWords(n, text, textOf(n), replace); owing.delete(n); missed.delete(n);
    hold(n, text);
    if (own) own.set(n, { text, replace: !!replace || standsOutright(n) });   // r2120 (1): a repair's replace stands over a read in flight; a reading keeps the later one — r2249: once a replace is noted in this read, a later own write for that name stands OUTRIGHT (the file holds its text)
  }
  /** a text somebody read in the file between two passes (a look at one the last pass could not read): judged as a pass's own */
  function found(name, text) { const t = meet(name, text); hold(name, t); if (own) own.set(name, { text: t, replace: standsOutright(name) }); }
  function state() {
    const t = now();
    const hung = !!inflight && t - startedAt >= everyMs;
    const held = !!failed || hung;
    const no = [...unsaved().values()].sort((a, b) => a.since - b.since);
    return { asOf: reply ? reply.at : null, ageMs: reply ? t - reply.at : null, held, since: held ? (heldSince != null ? heldSince : startedAt) : null, error: failed ? failed.code : (hung ? 'not-replying' : null), unsaved: no.length ? { count: no.length, since: no[0].since, code: no[0].code } : null };
  }
  const via = {
    readdir(d) { if (path.resolve(d) !== DIR) throw enoent(d); return reply ? [...reply.texts.keys()] : []; },
    readText(file) {
      const f = path.resolve(file), n = path.basename(f);
      if (path.dirname(f) !== DIR || !reply || !reply.texts.has(n)) throw enoent(file);
      return reply.texts.get(n);
    },
  };
  /** ONE reading file as the kept reply has it, for what a surface SHOWS (B-54e3 U1b, usage-cache-write.js shownReading) — never the disk:
   *  { text } · { none: true } the folder answered and the file is not in it · { unread: code } the file could not be read, or the
   *  folder has not answered yet (the hub's own write is shown even then): never told as «no reading» */
  function kept(name) {
    if (!reply) return early.has(name) ? { text: early.get(name) } : { unread: failed ? failed.code : 'not-replying' };
    if (reply.texts.has(name)) return { text: reply.texts.get(name) };
    return skipped.has(name) ? { unread: skipped.get(name) } : { none: true };
  }
  /** ONE QUESTION OF A LOOK ON WHAT IS KNOWN (src/known-picture.js) about a reading file: { key, val | err, age } or { key, unknown, code, age }. The age is
   *  the reply's (a file whose read did not come back: that of its last one): a write of this hub changes the text and makes nothing younger (what another process wrote meanwhile is not in it). Before the
   *  folder's first reply nothing is known, the hub's own writes neither */
  function answer(kind, p) {
    const name = path.basename(p), key = name.replace(/\.json$/, '');
    if (!reply) return { key, unknown: failed ? 'unread' : 'never', code: failed ? failed.code : null, age: null };
    const age = AGE.ageOf(reply.older.get(name) || reply.seen, clocks);
    if (kind !== 'text' || path.dirname(p) !== DIR || !name.endsWith('.json')) return { key, unknown: 'not-kept', code: null, age };
    const k = kept(name);
    if (k.unread === NO_ANSWER.code) return { key, unknown: 'never', code: k.unread, age: null };   // never read yet, and its first read is out: not known, so a turn waits for it (主开发 r18187); what the file answered is what counts below
    if (k.unread) return { key, err: Object.assign(new Error('the folder answered and this file did not read'), { code: k.unread }), age };   // known, and by its code: its reader answers «unread» (usage-cache-write.js readReading), never «no reading»
    return k.none ? { key, err: enoent(name), age } : { key, val: k.text, age };
  }
  /** the reading files the folder's last reply NAMED, one it could not read among them (its text is not here; the file is): for who asks which
   *  accounts have a file at all */
  const names = () => (reply ? [...new Set([...reply.texts.keys(), ...skipped.keys()])] : []);
  /** the readings whose text the disk refused, or has not taken in LATE_MS, for who shows it: a name → { since, code } (an account's window file is no reading of its own) */
  const unsaved = () => new Map([...owing].filter(([n, o]) => isReading(n) && (o.code !== null || (W && now() - o.since >= lateMs))).map(([n, o]) => [n, { since: o.since, code: o.code || 'not-replying' }]));
  /** B-574d U2b: who told a person «read» waits for the reading's landing, `ms` at the most → null (it is on the disk) | the code it is not saved by */
  async function saved(n, { ms = SAVED_MS } = {}) {
    const said = () => { const o = owing.get(n); return o ? o.code || 'not-replying' : null; };
    if (!W || !owing.has(n)) { const u = unsaved().get(n); return u ? u.code : null; }
    return (await W.durable(fileOf(n), { timeoutMs: ms })) && !(owing.has(n) && owing.get(n).code !== null) ? null : said();
  }
  /** the names of the files whose newest text is not on the disk: what a stop says it left behind */
  const notLanded = () => [...owing.keys()];
  const api = { dir: DIR, lands: !!W, via, kept, answer, names, refresh, fresh, tick, start, stop, state, noteWritten, found, holder, unsaved, saved, notLanded, isReading, onSaved(fn) { savedHooks.add(fn); return () => savedHooks.delete(fn); }, onReply(fn) { if (typeof fn === 'function') listeners.add(fn); return () => listeners.delete(fn); }, reply: () => reply };
  if (fillSync) {
    // THE BOOT'S ONE SYNCHRONOUS PASS (the boot read this folder synchronously before: the ingestion at setupUsage)
    try {
      const texts = new Map(), at = now(), seen = AGE.stamp(clocks);
      folder = { dev: devOf(fs.statSync(DIR)), id: undefined };   // B-574d U2a N3: the folder this hub reads
      const all = fs.readdirSync(DIR);
      if (W) {   // B-574d U2b: an account's two window files are read here too, so no ask reads them on the loop later
        const side = new Map(); let every = true;
        for (const n of all) if (usageWrite.isWindowFile(n)) { try { side.set(n, fs.readFileSync(path.join(DIR, n), 'utf8')); } catch (e) { if (!e || e.code !== 'ENOENT') every = false; } }
        usageWrite.keepSidecars(DIR, side, { whole: every });
      }
      for (const n of jsonOnly(all)) { try { texts.set(n, fs.readFileSync(path.join(DIR, n), 'utf8')); } catch (e) { if (!e || e.code !== 'ENOENT') skip(n, e); } }   // r2120 (2): one unreadable file skipped at the boot too
      reply = { at, seen, texts, older: new Map() };
      const read = folder; identity().then((id) => { if (read.id === undefined) read.id = id; });   // which one it is, asked at once: a share mounted again before the first pass is the same folder
    } catch (e) { if (e && e.code === 'ENOENT') reply = { at: now(), seen: AGE.stamp(clocks), texts: new Map(), older: new Map() }; else { failed = { at: now(), code: (e && e.code) || 'error' }; sayHeld(`the first read failed (${failed.code})`); } }
  }
  return api;
}
/** B-574d U2b: the store writer that lands the readings of every folder asked for from now on (the hub's start, server.js: before the first one is) */
let landsBy = null;
function landBy(writer) { landsBy = writer; }
/** THE one reader of a folder (made at its first ask; `opts` apply then). */
function forDir(dir, opts) {
  const k = path.resolve(dir);
  let r = readers.get(k);
  if (!r) { r = create(k, { writer: landsBy, ...opts }); readers.set(k, r); }
  return r;
}
/** …the one this process has of that folder, or null: none is made */
const knownDir = (dir) => readers.get(path.resolve(String(dir))) || null;
/** the write path's notice (src/usage-cache-write.js): a file the hub wrote replaces its entry in its folder's reply */
function noteWrittenFile(file, text, opts) {
  const r = readers.get(path.dirname(path.resolve(String(file))));
  if (r) r.noteWritten(path.basename(String(file)), text, opts);
}
usageWrite.onWritten(noteWrittenFile);
usageWrite.heldBy((file) => { const r = readers.get(path.dirname(file)); return r ? r.holder(path.basename(file)) : null; });

module.exports = { create, forDir, knownDir, landBy, noteWrittenFile, laterOf, EVERY_MS, WAIT_MS };
