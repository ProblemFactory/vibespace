'use strict';
// THE BOOK OF DECISIONS, ON DISK (src/trail.js says what a line is) — ORCH: the one writer of data/trail.jsonl, one append-only file, one book a data folder. No page and no door writes here: the store that changed does.
//   · THROUGH THE ONE APPENDER (src/device-audit.js journal), on the store writer's thread, every line kept while the storage does not answer: nothing here is a file call on the hub's loop. An append without an answer may stand
//     twice, so every reader takes each number once.
//   · A LINE TRAVELS INSIDE THE DECIDING STORE'S OWN FILE until the book has it (`riding`): one write holds the decision and its line, so a hub that is killed loses both or none. The store hands what its file held at a start back
//     (`back`), and the book is asked which of it it has.
//   · A STORE'S BEGINNING (`held`): what stands in its file is held against the last word of each key, off the loop (src/server/trail-worker.js). No beginning yet: one line says that it begins, and one of each row what stood already
//     (`old`), with the time and the word that the old record has. Later: a difference is a line of its own (`found`). A changed id is one line (`renamed`), so the rows that went along with it are no difference.
//   · WHO is asked of src/server/who-acts.js at the act; WHAT IT WAS DONE BY is said round the change (`saying`): { under, why, meant, ask, how }.
//   · IT EXPLAINS AND NEVER ADMITS, and it stops nobody: a line that cannot be made is counted and said (`health`), and the act goes on.
const path = require('path');
const { AsyncLocalStorage } = require('async_hooks');
const T = require('../trail.js');
const WHO = require('./who-acts.js');
const { journal } = require('../device-audit.js');

const FILE = 'trail.jsonl', OLD_FILES = Object.freeze(['grants-audit.jsonl.1', 'grants-audit.jsonl']);   // (the record of the grants before this one: read at the beginning, written by nobody any more)
const LARGE_BYTES = 96 * 1024 * 1024;   // (one append-only file, and no roll: from here on it is said that it is large, and no more, for nobody can put a part of it aside yet)
const READ_MS = 5000, HELD_MS = 120000, AGAIN_MS = 10000, AGAIN_MOST_MS = 300000;   // (a beginning that could not be read is asked for again: after seconds, then less and less often)
const ALS = new AsyncLocalStorage();

/** `fn`'s changes, with what is to be said beside them: { under: the keys of the rights it is done by, why: the giver's reason, meant: the keys it is about (every other set of that change `fell`), ask: the item in For you that it
 *  answers, how: a word of HOWS }. In a chain of its own, over as `fn` has settled */
function saying(what, fn) {
  const at = ALS.getStore(), c = { ...(at && !at.over ? at : {}), ...what, over: false }, end = () => { c.over = true; };
  let r; try { r = ALS.run(c, fn); } catch (e) { end(); throw e; }
  if (r && typeof r.then === 'function') r.then(end, end); else end();
  return r;
}
/** …the rights that whoever acts now leans on, for what is said of the act later (a mode, once its program says yes to it) */
const leans = () => { const s = ALS.getStore(); return s && !s.over && Array.isArray(s.under) ? s.under : []; };
/** WHO ACTS NOW AND WHAT IS SAID BESIDE IT, for an act whose turn comes later, in somebody else's chain (the line of resumes) → (fn) => its answer, done as theirs */
function carry() { const at = WHO.now(), s = ALS.getStore(), say = s && !s.over ? { ...s } : null; return (fn) => WHO.as(at.by, () => (say ? saying(say, fn) : fn()), at.via); }

let pool = null;
/** one thread for every question to the book: one at a time, each with a bound of its own from its turn on. One that waits behind a start's reading for longer than that is told «not ready» and ends nothing; nor is the file refused for a while after one that took too long */
function readers() { if (!pool) { const { SafeFs } = require('../safe-fs.js'); pool = new SafeFs({ workerPath: path.join(__dirname, 'trail-worker.js'), name: 'trail', poolSize: 1, timeouts: { default: READ_MS }, hungMs: 0, serial: { busy: { code: 'busy', message: 'the record of decisions is being read: ask again in a moment' } } }); } return pool; }

/** a book that keeps nothing: of a store that has no file */
const NONE = Object.freeze({ make: () => [], note: () => [], renamed: () => false, riding: () => ({ doc: () => [], went() { }, back() { } }), held: async () => ({ ok: false, code: 'no_book' }), ask: async () => ({ ok: false, code: 'no_book' }), health: () => ({ file: null, lines: 0, waiting: 0, lost: { total: 0, lastAt: null }, odd: 0, unknown: { n: 0, doors: {} }, strange: [], begun: {} }), report: async () => null, whenWritten: async () => true, pending: () => [], file: null });

function open(dataDir, { writer = null, log = (l) => console.warn(l), now = () => Date.now() } = {}) {
  const file = path.join(dataDir, FILE), W = () => writer || require('../store-writer.js').storeWriter();
  /** the hand-off to the store writer, under its timed-sync row's literal name */
  function askTrail(o) { return W().dirty(file, { name: 'trail.write', ...o }); }
  const jr = journal({ file, word: FILE, bound: Infinity, mode: 0o600, ask: askTrail, durable: () => W().durable(file), log });
  let last = 0, lines = 0, odd = 0, size = 0, tries = 0; const unknown = { n: 0, doors: {} }, strange = new Set(), begun = {}, called = new Map(), rides = [], waits = [];   // waits: when each line that is not on the disk yet was handed on, the oldest first
  /** a number: the time, made rising. `room`: so many of them are taken at once, for lines that are made off the loop */
  const mint = (at, room = 1) => { const n = Math.max(last + 1, Math.floor(Number(at)) || 1); last = n + room - 1; return n; };

  /** WHAT ONE ACT SAYS → its line (more than one where it is of more than SETS_MAX things), not written yet; [] where nothing moved, or where it could not be made (counted, said).
   *  `word`: what the writer calls whoever acts (WHO.byWord) · `by`: an author in hand, minted there */
  function make({ act, sets, at = now(), word = '', by = null, via = null, under = null, how = null, ask = null, why = null, of = null }) {
    if (!Array.isArray(sets) || !sets.length) return [];
    try {
      if (by && !WHO.minted(by)) throw Object.assign(new Error('an author that was not minted'), { code: 'EWHO' });
      if (!by && !WHO.wordKnown(String(word || '')) && strange.size < 20) strange.add(String(word).slice(0, 40));
      const s = ALS.getStore(), say = s && !s.over ? s : {}, is = by ? { by, via: via || WHO.door() } : WHO.byWord(word), meant = Array.isArray(say.meant) ? new Set(say.meant.map(T.safeKey)) : null;
      const out = T.linesOf({ at, act, by: is.by, via: via || is.via || null, sets: meant ? sets.map((x) => (x.k && !meant.has(T.safeKey(x.k)) ? { ...x, fell: true } : x)) : sets, under: under || say.under || [], how: how || say.how || null, ask: ask || say.ask || null, why: why || say.why || null, of }, () => mint(at));
      if (is.by.kind === 'unknown') { const door = is.via || is.by.said || act; unknown.n++; if (door in unknown.doors || Object.keys(unknown.doors).length < 100) unknown.doors[door] = (unknown.doors[door] || 0) + 1; }
      return out;
    } catch (e) { odd++; log(`[trail] a line of the act ${act} could not be made (${(e && (e.code || e.name)) || 'an error'})${e && e.said ? `: ${e.said}` : ''}`); return []; }
  }
  /** THE FIRST LINE OF A LIFE BEGINS WITH A LINE END: what stands at the file's end is not known then, and half a line that a power cut or a full disk left there would swallow it (a reader passes an empty line by) */
  let fresh = true; const hand = (text, id, { landed = null, ...o } = {}) => { waits.push(now()); jr.append(fresh ? `\n${text}` : text, { ...o, id: String(id), keep: true, landed: (x) => { waits.shift(); if (landed) landed(x); } }); fresh = false; };
  const append = (l, landed = null) => { lines++; hand(`${JSON.stringify(l)}\n`, l.n, { act: true, landed }); };
  /** …and straight into the book: an act whose store has no file of ours to carry it → its lines */
  function note(act) { const out = make(act); for (const l of out) append(l); return out; }

  /** ONE CONVERSATION HAS ANOTHER ID, or a window's name goes on with the conversation it turned out to be: one line a change, whoever hears of it first → was it said. (Said again only where that id has become another one since) */
  function renamed(from, to, { rule = 'id-change', how = null, at = now() } = {}) {
    const a = String(from || ''), b = String(to || ''); if (!a || !b || a === b || called.get(a) === b) return false;
    const out = note({ act: 'renamed', sets: [{ from: a, to: b }], by: WHO.hub(rule), how, at }); if (!out.length) return false;
    called.delete(a); called.delete(b); called.set(a, b); if (called.size > 2000) called.delete(called.keys().next().value); return true;
  }

  /** THE LINES OF ONE STORE THAT TRAVEL IN ITS FILE: `doc()` = what its file is to hold now · `went(lines)`: the file with them is on the disk, so the book gets them, and they leave `doc()` once it has them · `back(lines)`: what the
   *  file held at a start. They stand in it till the book has been asked (`held`). `owing()`: the lines of that store that are in no file yet, for a question that comes in that moment */
  function riding(store, owing = () => []) {
    const waits = new Map(), had = new Map();   // n → line: handed on, and not known to be in the book; and of these the ones that no hand-over of this life was
    const give = (l) => append(l, () => { waits.delete(l.n); });
    const r = {
      store, doc: () => [...waits.values()],
      went(list) { for (const l of list) { waits.set(l.n, l); give(l); } },
      back(raw) { for (const x of Array.isArray(raw) ? raw : []) { const l = T.readLine(JSON.stringify(x)); if (l) { waits.set(l.n, l); had.set(l.n, l); last = Math.max(last, l.n); } } },
      /** of what the file held: the book has these; the rest goes now */
      settled(has) { for (const [n, l] of had) { had.delete(n); if (has.includes(n)) waits.delete(n); else give(l); } },
      owed: () => [...had.values()],
    };
    rides.push(owing); return r;
  }

  /** A DECIDING FILE HAS BECOME THE MEMORY (a start, a hold that lifted, a copy put back): `look()` → { standing: [[key, to, at, word]] of all that stands, waiting: the lines made meanwhile that are in no file yet, ride, renames: the
   *  changes of an id that are known from elsewhere [{ from, to, at }] }. `act`: whose keys those are; `old`: the record of the grants before this one is asked too. The answer is written later and holds nobody up; what cannot be read now is asked again → { ok, begun, old, found } */
  async function held(store, look, { act = 'grant', heads = T.ACTS[act].keys, stays = [], old = act === 'grant' } = {}) {
    const { standing, waiting = [], ride = null, renames = [] } = look(), at = now(), room = standing.length + renames.length + 1100, n0 = mint(at, room), back = ride ? ride.owed() : [];
    const mine = [...jr.pending(), ...waiting.map((l) => JSON.stringify(l))];
    let r; try { r = await readers().call('held', { path: file, old: old ? OLD_FILES.map((f) => path.join(dataDir, f)) : [], store, act, heads, stays, standing, renames, back: back.map((l) => l.n), waiting: [...mine, ...back.map((l) => JSON.stringify(l))], n0, room, at }, { timeoutMs: HELD_MS }); }
    catch (e) { const code = (e && (e.code || e.name)) || 'an error'; if (!tries) log(`[trail] what stands in ${store} is not held against the book yet (${code}): asked again`); const t = setTimeout(() => { held(store, look, { act, heads, stays, old }).catch(() => { }); }, Math.min(AGAIN_MOST_MS, AGAIN_MS * 2 ** tries++)); if (t.unref) t.unref(); return { ok: false, code }; }
    last = Math.max(last, r.max); size = r.size; begun[store] = r.begun; tries = 0;
    if (ride) ride.settled(r.has);
    for (const [text, n, count] of r.lines) { lines += count; hand(text, n); }
    if (r.found) log(`[trail] ${r.found} thing(s) in ${store} stand otherwise than the last line of the book has it: written there as found`);
    return { ok: true, begun: r.begun, old: r.old, found: r.found };
  }

  /** ONE QUESTION, read off the loop, the lines on their way beside the file: `op` = 'walk' { key, below?, max? } | 'why' | 'since' (src/server/trail-worker.js whyOf, sinceOf) → { ok, … } | { ok: false, code: 'not_ready' } */
  async function ask(op, payload) {
    try { return { ok: true, ...(await readers().call(op, { ...payload, path: file, waiting: [...jr.pending(), ...rides.flatMap((f) => f()).map((l) => JSON.stringify(l))] })) }; } catch (e) { if (e && e.safeFsTimeout && !e.neverStarted) readsAgain(); return { ok: false, code: 'not_ready', why: String((e && (e.code || e.name)) || 'an error') }; }
  }
  /** A QUESTION THAT RAN OUT OF ITS TIME TOOK THE THREAD ALONG, and what that had read of the book. The next thread goes through it at once, with the time that a start has, so that the next question is not the one that pays for it again, and again runs out */
  let again = null; const readsAgain = () => { again = again || readers().call('why', { path: file }, { timeoutMs: HELD_MS }).catch(() => { }).then(() => { again = null; }); };

  /** what waits for the disk → { n, since, why }: how many lines, since when, and the storage's own word where a write came back with one */
  const waiting = () => { const n = waits.length; let no = null; try { no = n ? W().whyNotDurable(file) : null; } catch { /* no writer that can say it */ } return { n, ...(n ? { since: waits[0] } : {}), ...(no && no.why === 'failed' ? { why: String(no.code || 'an error') } : {}) }; };
  const health = () => ({ file, size, lines, waiting: jr.pending().length, lost: jr.lost(), odd, unknown: { n: unknown.n, doors: { ...unknown.doors } }, strange: [...strange], begun: { ...begun } });
  /** …AND FOR THE PERSON'S OWN REPORT (⚙ Diagnostics): how large the file is now, how many lines of this life name nobody and by which doors they came, what waits for the disk, what was lost → { size: bytes | null: not to be told just now, unknown: { n, doors }, waiting, lost, large }.
   *  (That a file takes nothing for a minute is said to the person by the store writer's own watch, for every store alike: src/store-writer.js notTaken) */
  async function report() { const s = await ask('size', {}), h = health(), bytes = s.ok ? s.size : null; return { size: bytes, unknown: h.unknown, waiting: waiting(), lost: h.lost.total, odd: h.odd, large: bytes !== null && bytes >= LARGE_BYTES }; }
  return { make, note, renamed, riding, held, ask, health, report, whenWritten: jr.whenWritten, pending: jr.pending, file };
}

/** THE BOOK OF A DATA FOLDER, one for whoever asks (its file has one appender). No folder: one that keeps nothing */
const BOOKS = new Map();
function of(dataDir, how = {}) { if (!dataDir) return NONE; const dir = path.resolve(dataDir); if (!BOOKS.has(dir)) BOOKS.set(dir, open(dir, how)); return BOOKS.get(dir); }

/** the hub's own one: where the store of its grants is (a suite that has none gets one that keeps nothing) */
const here = () => { const g = require('./grants-store.js').store(); return (g && g.trail) || NONE; };

module.exports = { of, here, saying, leans, carry, NONE, FILE, OLD_FILES };
