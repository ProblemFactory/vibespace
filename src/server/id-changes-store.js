'use strict';
// THE LIST OF THE IDS THAT CHANGED, ON DISK (row B-f2a0, 主开发 r17366): data/id-changes.json, one writer; the rules are src/id-changes.js (PURE), which says what the list is for. The one
// hook of an id change (src/server/task-groups-wiring.js followIdChange) puts each change here FIRST, then asks each keeper to follow; a keeper that was held then does it where its file
// becomes its memory, at the lift or at any later start.
//   · memory is what counts; the write is the store writer's (src/store-writer.js), nothing waits for it on the loop. A hub killed in that moment loses the change, as before this list;
//     mostly healed: where the session's record had not landed either, the program names the new id again after the start and the hook runs again
//   · its own file unreadable (src/store-read-hold.js): changes go on being numbered (by their time) and followed from memory, and join what the file holds once it reads. Until then no
//     keeper's number moves (it would pass what the file may still hold); at the read each is asked again, and follows that first. What a held keeper owes is lost only if the hub ends
//     before the list reads: the hook's line says so
//   · a file that was not there at the start and is met by the first write (a copy put back meanwhile): its older changes join the list, and are followed by nobody that has gone on by then; said
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const R = require('../id-changes.js');
const { redactSecrets } = require('../secret-shapes.js');

const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.changes);

const codeOf = (e) => String((e && (e.code || e.name)) || 'an error').slice(0, 40);
const mask = (id) => { try { return redactSecrets(String(id)).text; } catch { return '(an id)'; } };

function create({ dataDir, writer = null, log = (l) => console.warn(l), now = () => Date.now() } = {}) {
  if (!dataDir) throw new Error('id-changes-store: dataDir is required');
  const FILE = path.join(dataDir, 'id-changes.json'), EMPTY = R.listOf(null);
  const W = () => writer || require('../store-writer.js').storeWriter();
  let list = EMPTY, named = 0, waits = {}, met = false;   // `named`: the highest number a keeper's file has said; `waits`: where those stand whose file does not say it to stay (R.placesOf); `met`: a file appeared
  const keepers = [], late = [], mine = new WeakMap();   // `late`: who is told behind the keepers once the list reads after all; `mine`: the changes this hub heard itself → what each keeper moved for them
  const numbered = (k) => Number.isInteger(k.file) && !k.loses;   // (`file`: the number in its file; null: it has none; undefined: not read yet)
  /** a file that says its number itself: nobody has to be remembered for it any more, and where the file may lose it, by that very number → whether `m` is another one now */
  const byItsFile = (k, m) => { if (!(k.store in m) || !Number.isInteger(k.file) || (k.loses && m[k.store] === k.file)) return false; if (k.loses) m[k.store] = k.file; else delete m[k.store]; return true; };
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'id_changes_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its list of the conversations' changed ids right now (${h.code}); it reads it again by itself every few minutes. Nothing is written over it`,
    log: (s) => log('[id-change] ' + s),
    onLift: (v) => {
      const heard = list, was = R.listOf(v);
      list = R.joined(was, heard); waits = { ...waits, ...R.placesOf(v) }; for (const k of keepers) byItsFile(k, waits); if (heard.changes.length) land();   // (the file's word of who waits is the older one)
      if (met && was.changes.length) log(`[id-change] the list was not there when this hub started, and its file is by now: whoever has gone on since does not follow the ${was.changes.length} change(s) in it — list_appeared`);
      met = false;
      for (const k of keepers) try { k.again(); } catch (e) { log(`[id-change] ${k.store}: not asked again once the list was read (${(e && (e.code || e.name)) || 'an error'})`); }
      for (const fn of late) try { fn(); } catch (e) { log(`[id-change] who follows the stores was not asked again once the list was read (${(e && (e.code || e.name)) || 'an error'})`); }
    },
  });
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  { const doc = readStore(); list = R.listOf(doc); waits = R.placesOf(doc); }
  if (list.odd.length) log(`[id-change] ${list.odd.length} change(s) in id-changes.json are of a form this version does not know: kept as they are, followed by nobody`);
  // a keeper without a number stands here; the list not readable: at this start's own time, which every later change is behind
  const born = hold.held() ? now() : R.endOf(list);
  if (hold.held()) named = born;

  /** row B-aaf5: what conversations are called now by this list (R.calledBy), worked out once a list: every change makes another one. null: it could not be read, and may hold more */
  let names = null; const called = (asks) => { if (hold.held()) return null; if (!names || names.of !== list) names = { of: list, ask: R.calledBy(list) }; return names.ask(asks); };
  const docOf = () => JSON.stringify({ v: 1, changes: [...list.odd, ...list.changes], ...(list.gone ? { gone: list.gone } : {}), ...(Object.keys(waits).length ? { waits } : {}) }, null, 1);
  function land() {
    if (hold.held()) return false;
    try {
      W().dirty(FILE, { name: 'id-changes.write', mode: 0o600, makeDir: true, urgent: true, ...hold.firstLanding(), produce: docOf, onWritten: (ok, e) => { if (!ok && e && e.code === 'EEXIST') { met = true; hold.appeared(); } } });
      return true;
    } catch (e) { log(`[id-change] the list was not handed to the store writer (${(e && (e.code || e.name)) || 'an error'}): it stands in memory`); return false; }
  }

  return {
    /** A CHANGE, as the hook heard it and by its verdict alone: { from, to, program, at, forks, forkWaits } → it, with its number; null: it is none. Whose file has no
     *  number to stay (not read yet, read without one, or an older version drops it) is remembered with where it stood, in the same write: its own write may never land, and the next
     *  start would take the list's end for it. Who is remembered already stands there still */
    add(facts) {
      const r = R.withChange(list, facts, named); if (!r) return null;
      list = r.list; for (const k of keepers) if (!numbered(k) && !(k.store in waits)) waits[k.store] = Number.isInteger(k.file) ? k.file : born;
      mine.set(r.change, new Map()); land(); return r.change;
    },
    /** is it on its way to the disk? false: the list could not be read, and a held keeper's part is in this hub's memory alone */
    lasts: () => !hold.held(),
    /** `fn` once the list reads that could not be read, behind every keeper: for who goes by a keeper's word */
    whenRead(fn) { late.push(fn); },
    /** what that keeper's step answered for a change of this hub's own; { failed: code }: it threw; undefined: it has not followed it yet */
    went: (change, name) => { const m = mine.get(change); return m && m.get(name); },
    /** do the changes that stand here lead that program's conversation from the one id to the other? (One id may have gone on as two) */
    leads: (program, from, to) => list.changes.reduce((led, c) => (c.program === program && led.has(c.from) ? led.add(c.to) : led), new Set([from])).has(to),
    /** the ids that program's conversation was called by before, the latest first (row B-333c). One that a change led FROM may have gone on as two: it is an earlier id of both */
    earlier(program, id) { const its = new Set([id]); for (const c of list.changes.slice().reverse()) if (c.program === program && its.has(c.to)) its.add(c.from); its.delete(id); return [...its]; },
    /** the number of the last change there was when this hub started: what a keeper held at that start follows before anything of this hub's own */
    born: () => born,
    /** ONE WHO KEEPS SOMETHING BY A CONVERSATION'S ID. `follow(doc, step)`: every change it has not followed, in their order; `doc.followed` is its number, a field of the document that holds
     *  the moves; `step(change)` moves one there. Called where the file becomes the memory, before anything can be written, and by the hook. `upTo`: no further than that change (For you,
     *  whose own queue has steps between two of them). A step that throws is said and passed: one change never keeps a store from its readers.
     *  `again()`: the keeper's own way to follow once more and save (nothing where it is held itself), asked when the list has been read after all. `store`: its name in the journal, and in
     *  the list's file (`waits`): it is never another one.
     *  A step answers a count, or an answer whose `some` says that something moved.
     *  → { save: a write is owed, for the number alone too }. A number that stayed in memory alone would have what the earlier id, opened again, gets since follow
     *  the conversation that left: at the next start, also behind an OLDER VERSION in between, which keeps the number.
     *  `loses`: that version writes this file WITHOUT the number: its stand is remembered here at every change, until `landed(doc)`: the number the document has now, or `n`, is in the file by now. (While the list cannot be read no number moves, and this says nothing.)
     *  `owes(doc)`: what it has not followed yet, in their order. `all()`: every change that stands in the list, for what is carried in by the ids of before it; `short`: that is not all there were (a
     *  code). `mark()`: the last change there is now, for who asks now and comes to follow later. `called(asks)`: what conversations are called now by this list, for who cannot read what it keeps of it itself */
    keeper(store, again = () => { }, { loses = false } = {}) {
      let behindSaid = false;
      const me = { store, again, loses, file: undefined }, seen = new WeakSet(), passed = new WeakMap();   // `passed`: a document → what it followed while the list could not be read: those numbers wait in here
      const doneOf = (doc) => passed.get(doc) || passed.set(doc, new Set()).get(doc);
      const landed = (doc, n = doc.followed) => { if (R.numberOf(n) === null) return; me.file = n; if (hold.held() || !(store in waits)) return; if (doc.followed === n) delete waits[store]; else waits[store] = n; land(); };
      keepers.push(me);
      return { landed, all: () => ({ changes: list.changes.slice(), short: hold.held() ? 'id_changes_unread' : list.gone ? 'too_many_changes' : null }), called, mark: () => Math.max(born, R.endOf(list)), owes: (doc) => R.owedBy(list, doc.followed, { born, kept: waits[store] }).changes.filter((c) => !doneOf(doc).has(c.n)), follow(doc, step, { upTo = Infinity } = {}) {
        const had = R.numberOf(doc.followed); if (!seen.has(doc)) { seen.add(doc); me.file = had; if (byItsFile(me, waits)) land(); }   // (a document that is asked for the first time is what the file holds)
        const o = R.owedBy(list, had, { born, kept: waits[store], upTo }), done = doneOf(doc), came = []; let save = false;
        named = Math.max(named, o.from); if (!hold.held()) doc.followed = o.from;   // (held: the list may remember another one for it)
        if (o.behind && !behindSaid) { behindSaid = true; log(`[id-change] ${store}: some changes that it may not have followed are in the list no more — too_many_changes`); }
        for (const c of o.changes) {
          const due = done.has(c.n) ? null : R.onward(list, c, done);
          if (due) {
            let went, some = false; try { went = step(due); some = typeof went === 'number' ? went > 0 : !!went && went.some === true; } catch (e) { went = { failed: codeOf(e) }; log(`[id-change] ${mask(c.from)} → ${mask(c.to)}: ${store} did not follow it (${went.failed})`); }
            if (some) save = true;
            if (mine.has(c)) mine.get(c).set(store, went); else if (some) came.push(c);
          }
          if (hold.held()) done.add(c.n); else { doc.followed = c.n; done.delete(c.n); save = true; }
        }
        if (came.length) log(`[id-change] ${came.slice(0, 5).map((c) => `${mask(c.from)} → ${mask(c.to)}`).join(', ')}${came.length > 5 ? ` and ${came.length - 5} more` : ''}: ${store} follows now what changed before this start`);
        return { save };
      } };
    },
    stop() { hold.stop(); },
    _list: () => list, _born: () => born, _again: () => hold.again(),   // (a suite's)
  };
}

// THE INSTANCE'S LIST: installed once at the start (server.js, before the first keeper is built) and read by the wirings that are not handed it; null: none (a suite that builds one store alone)
let current = null;
function install(s) { current = s; return s; }
const installed = () => current;

module.exports = { create, install, installed };
