'use strict';
// THE CONVERSATIONS' RECORDS, ASKED AS ONE INDEX (B-54e3, the hub that stood still with its disk; 主开发 r15710). Four askers of the hub
// need one fact of EVERY record (data/session-meta/<sock>.json), and each listed the folder and read every file of it on the hub's loop: a
// fresh browser key (is it named?), a resume's own key, the Codex readings (which account is this thread's?), the groups' ended sweep
// (whose conversation is this?). A storage that stood for a minute held the whole hub at each. They ask HERE, and are answered from memory.
//
// THE RECORDS ARE THE DOOR's OWN (src/server/session-stdout.js: the one writer keeps each record's text, r15710's first unit). This module
// adds the one thing the door could not say: that it has seen EVERY record of the folder. ONE FILL after the start, off the loop: the
// folder's list, then the door's off-loop read of each record it does not hold yet. From there the door's own writes and deletes keep it equal.
//
// WHAT IT ANSWERS BEFORE THAT, and while a record cannot be read, is never «none»: `known` false with its reason, and `couldName(id)`: may
// a record not read yet, or one that did not read, be this id's? Each asker keeps its own rule for it, written where it asks. Two facts
// apart (主开发 r15944): NOT YET (a look is out: a door may wait or hand something that is not kept) and NEVER (a record does not read, and a
// door that went on not keeping would do so in every life of the hub). ONE REFUSAL IS NOT «NEVER» (主开发 r15980): the folder's list, or a
// record, that the storage refused is asked ONCE MORE, off the loop, before a door is told «never» — never on an old mark.
const fs = require('fs');
const path = require('path');
const SMV = require('./session-meta-verdict.js');

const READY_MS = 5000;      // how long a start of a conversation waits, in all; and how long any door waits for one flight, counted from its own start
const AGAIN_MS = 500;       // a second look begins this long after the refusal: right behind it, it would meet the same moment
const YOUNG_MS = 30000;     // how long a look that came back refused is the answer of whom it sent away: an agent told «in a moment» asks inside it
const FILL_AT_ONCE = 8;     // records read at once by the fill (the hub's pool of file reads has 32)
const doors = new Map();    // the folder → the index of the door that writes it

/** the facts of one record. `key` / `at` from the file's NAME (`cw-<seq>-<ms>` is the session `sess-<seq>-<ms>`, made at <ms>), so they
 *  survive any field going missing; `bindableId` = the conversation this record may answer a browser key for (browser-bindings' one rule) */
function rowOf(sock, m) {
  const cw = /^cw-(\d+-(\d+))$/.exec(sock);
  return Object.freeze({ sock, key: cw ? 'sess-' + cw[1] : null, at: cw ? Number(cw[2]) || null : null,
    claudeSessionId: m.claudeSessionId || null, backendSessionId: m.backendSessionId || null, conversationId: m.claudeSessionId || m.backendSessionId || null,
    backend: m.backend || 'claude', accountId: m.accountId || null, host: m.host || null, browserKey: require('./browser-bindings.js').keyOfRecord(m),
    bindableId: require('./browser-bindings.js').bindableIdOf(m), ...Object.fromEntries(NAMED_TOO.filter((f) => m[f]).map((f) => [f, m[f]])) });
}
/** …and where a record names a conversation beside its own (row B-2484: src/server/gone-entries.js awaitedOf reads them, each where the record has it): the one its start began, those the window left, whom it owes or gave something, and
 *  whom a window that is nobody may run */
const NAMED_TOO = Object.freeze(['begunId', 'letGoThreads', 'outOwed', 'outDone', 'ticksHere', 'nobody']);
const isRecord = (m) => !!m && typeof m === 'object' && !Array.isArray(m);
/** the oldest record first: where a conversation has several, an asker that keeps the last one keeps the NEWEST (the folder's own order was
 *  the disk's, any one of them) */
const byAge = (a, b) => (a.at || 0) - (b.at || 0);

/** THE FOLDER ITSELF, read here and now: a process that has no door on it (a suite's scratch folder, a drill). Never the hub: its door
 *  serves the folder from the moment session-stdout.js is made */
function readFolder(dir) {
  const rows = [], torn = [];
  let names = [], why = null, unread = false;
  try { names = fs.readdirSync(dir); }
  catch (e) { if (!e || e.code !== 'ENOENT') { why = `the listing failed (${(e && e.code) || 'unreadable'})`; unread = true; } }   // no such folder: a data folder with no conversation yet
  for (const n of names) {
    if (!n.endsWith('.json')) continue;
    let text;
    try { text = fs.readFileSync(path.join(dir, n), 'utf8'); }
    catch (e) { if (!e || e.code !== 'ENOENT') { why = why || `${n} could not be read (${(e && e.code) || 'unreadable'})`; unread = true; } continue; }   // gone between the list and its read: a conversation that ended
    let m = null; try { m = JSON.parse(text); } catch { m = null; }
    if (isRecord(m)) rows.push(rowOf(n.slice(0, -5), m)); else { torn.push(text); why = why || `${n} could not be read (did not parse)`; }
  }
  return { rows: rows.sort(byAge), known: !why, filling: false, why, couldName: (id) => unread || torn.some((t) => t.includes(String(id))) };
}

/**
 * THE DOOR's INDEX. `texts()` = [file, text] of every record the door holds (one owed to the disk first: it is the record), `has(sock)` = does
 * it hold this one, `readOff(sock)` = its off-loop read (it keeps what it read), `listed(names)` = told the folder's list once it is read
 */
function serve(dir, { texts, has, readOff, listed = () => { } }) {
  const D = path.resolve(dir);
  let memo = new Map();          // file → { text, row }: a record's facts are made once a text
  let filled = false, short = false, flight = null, refusedAt = -Infinity, why = 'they are still being read after the start';   // short: the last list was refused
  const leaving = new Map();     // file → text: a record the door let go for its caller's rename, until the folder says what is there
  const sent = new Map();        // conversation → { f: the flight a door that cannot wait was sent away for (`late`), old: it follows one that had grown old }; dropped once everything read

  function rows() {
    const next = new Map();
    const put = (fp, text) => {
      let e = memo.get(fp);
      if (!e || e.text !== text) { let m = null; try { m = JSON.parse(text); } catch { m = null; } e = { text, row: isRecord(m) ? rowOf(path.basename(fp, '.json'), m) : null }; }
      next.set(fp, e);
    };
    for (const [fp, text] of leaving) put(fp, text);
    for (const [fp, text] of texts()) put(fp, text);
    memo = next;
    return [...next.values()].map((e) => e.row).filter(Boolean).sort(byAge);
  }
  async function readAll(socks) {
    for (let i = 0; i < socks.length; i += FILL_AT_ONCE) {
      await Promise.all(socks.slice(i, i + FILL_AT_ONCE).map((s) => Promise.resolve(readOff(s)).catch(() => null)));   // one that does not read is held by the door as unread, and named below
      await new Promise((r) => setImmediate(r));
    }
  }
  /** THE FILL: the folder's list, then each record the door does not hold. A list the storage refused leaves it short */
  async function fill() {
    let names = [];
    try { names = (await fs.promises.readdir(D)).filter((n) => n.endsWith('.json')); }
    catch (e) { if (!e || e.code !== 'ENOENT') { why = `the listing failed (${(e && e.code) || 'unreadable'})`; return; } }
    await readAll(names.map((n) => n.slice(0, -5)).filter((s) => !has(s)));
    listed(names);
    filled = true;
  }
  /** the records the storage refused — not the damaged ones: their bytes were read, a second look says the same */
  const refused = () => SMV.rows().filter((r) => !r.torn).map((r) => r.file.slice(0, -5));
  /** ONE FLIGHT AT A TIME, off the loop: the fill until the folder has answered, after that one more look at the refused records → the
   *  flight. `never`, set at its end (`over`): what the storage had refused BEFORE it began was refused again */
  function go() {
    if (flight) return flight;
    const looking = filled, again = short, f = flight = { since: performance.now(), over: null, never: false, end: null }, rest = refusedAt + AGAIN_MS - f.since;
    f.end = (async () => {
      if ((looking || again) && rest > 0) await new Promise((r) => setTimeout(r, rest));
      if (looking) await readAll(refused());
      else { try { await fill(); } catch (e) { why = `the fill failed (${(e && (e.code || e.name)) || 'error'})`; } }
      short = !filled;
      const left = refused().length;
      f.never = looking ? left > 0 : again && short; f.over = performance.now();
      if (short || left) refusedAt = performance.now(); else sent.clear();
      flight = null;
    })();
    return f;
  }
  /** wait for this flight's end, until `end` or the flight's own bound (many starts pay it once) → did it end? THE CLOCK SAYS ONLY «waited
   *  long enough»: no door reads «ended» from it, so a timer a moment early or late never makes a «not yet» a «never» */
  function within(f, end) {
    const left = Math.min(end, f.since + READY_MS) - performance.now();
    if (left <= 0) return Promise.resolve(false);
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(false), left);
      f.end.then(() => { clearTimeout(t); resolve(true); });
    });
  }
  const door = {
    /** NOW, from memory: every record's facts, oldest first · `known`: is that every record? · `filling`: the records are still being read
     *  after the start (a row told now may have a newer one not read yet) · `why` it is not known · couldName(id) */
    read() {
      if (!filled) go();
      const out = rows(), u = SMV.rows();
      const said = !filled ? why : u.length ? `${u[0].file} could not be read (${u[0].code || 'did not parse'})` : null;
      // r15944: `couldName` answers for THESE rows, as they were read — who keeps the rows a moment keeps its doubt with them (asked of what
      // stands later, a record read meanwhile would be «not unread» and not in the rows: judged on the half that was read)
      const any = !filled || SMV.anyUnreadable(), torn = SMV.tornTexts();
      return { rows: out, known: !said, filling: !filled, why: said, couldName: (id) => any || torn.some((t) => t.includes(String(id))) };
    },
    /** is the fill still out? (begun if nobody did; no row made: a sweep that asks once a member) */
    filling() { if (!filled) go(); return !filled; },
    /** a start of a conversation (begun at `from`) waits here for the fill → { done, ended, why }. A list the storage refused is asked once
     *  more in what is left of the wait; `ended` with `done` false = refused at both looks: its answer, not a wait that ran out */
    async ready(from = performance.now()) {
      while (!filled) {
        const f = go();
        if (!(await within(f, from + READY_MS))) return { done: false, ended: false, why };
        if (f.never) return { done: false, ended: true, why };
      }
      return { done: true, ended: true, why: null };
    },
    /** …and, before it is told «never» of a record that does not read, one more look at the refused ones inside the same wait → { ended } */
    async look(from = performance.now()) {
      if (!filled || !refused().length) return { ended: true };
      return { ended: await within(go(), from + READY_MS) };
    },
    /** A DOOR THAT CANNOT WAIT asks for this conversation → { ended } no look is owed, or the one it was sent away for came back refused ·
     *  { waiting } a look is out inside its bound: ask again in a moment (sent away once a look, never for good) · neither: it stands.
     *  A LOOK GROWS OLD (主开发 r15995): asked again long after its refusal, one more is taken, and that one is the answer however late */
    late(id) {
      if (filled && !refused().length) return { ended: true, waiting: false };
      const was = sent.get(id), over = !!was && was.f.never;
      if (over && (was.old || performance.now() - was.f.over < YOUNG_MS)) { sent.delete(id); return { ended: true, waiting: false }; }
      const f = go(); sent.set(id, { f, old: over || (!!was && was.old) });
      return { ended: false, waiting: performance.now() - f.since < READY_MS };
    },
    /** the fill's end, however long it takes → was every record looked at? */
    whole: async () => { if (!filled) await go().end; return filled; },
    /** the door let this record go: its caller renames the file in this same turn. It is answered as it was until the folder, asked after
     *  that turn, says whether it is still there (then the door holds it again) */
    askAgain(sock, fp, text) {
      leaving.set(fp, text);
      setImmediate(() => { Promise.resolve(readOff(sock)).catch(() => null).then(() => { if (leaving.get(fp) === text) leaving.delete(fp); }); });
    },
    /** r15944: …and the door DELETED it while that read is still out (a disk that stands): gone now, not when the read comes back */
    gone(fp) { leaving.delete(fp); },
  };
  doors.set(D, door);
  return door;
}

/** THE ONE ASK: the index of the door that writes this folder, else (a process with no door on it) the folder read at each ask */
function recordsOf(dir) {
  const D = path.resolve(dir);
  return doors.get(D) || { read: () => readFolder(D), ready: async () => ({ done: true, ended: true, why: null }), look: async () => ({ ended: true }), late: () => ({ ended: true, waiting: false }), filling: () => false, whole: async () => true };
}

module.exports = { serve, recordsOf, READY_MS, FILL_AT_ONCE };
