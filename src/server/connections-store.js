'use strict';
// THE CONNECTIONS STORE (row B-2565 «Connections», unit U1 — lane bl-tests-chrome, 主开发 r6781 / r6784): data/connections.json,
// ONE WRITER. A row is the person's DECLARATION (src/connection-model.js validates it) plus the runtime facts beside it (the last
// reading, the waiters) — never taken from a request. It holds NO SECRET (the tool's sign-in stays in the tool's own folder; the hub
// never reads, copies or seals it), so it is no vault entry and the vault's lock is not in its path.
//   · MEMORY IS AUTHORITATIVE; every change is handed to THE STORE WRITER (src/store-writer.js — temp, write, rename on its own
//     thread; nothing on the loop), and a person's act waits for its landing (`durable`): not on disk ⇒ said, kept, written again.
//   · THE STORE-READ LAW (src/store-read-hold.js): its one read at the start answers data / missing / torn / unreadable; HELD, every
//     act is refused by name (`store_unreadable`) and nothing is written over the file, which is read again off the loop.
//   · A LIVE MIRROR (`connections`, a server-owned SyncStore: no file of its own, no client write) carries every change to every
//     open page that keeps it.
//   · U2: THE LIVE SIGN-IN (the engine's — src/server/connection-engine.js): its phase, the approval link, the code and the tool's
//     last lines ride the mirror as each row's `signIn` part — IN MEMORY ONLY: never in the file, a journal line or the For-you store
//     (主开发 r6825 law (i)); the mirror reaches only pages with the owner's cookie (/ws and /api/sync are page doors). The engine's
//     reading enters through noteReading — a runtime door no route reaches (U1's ruling 4). The mirror's version is kept in the file
//     (`syncVersion`, as the grants store keeps its own): a page never sees it go back after a restart.
//   · U3 (主开发 r10733 law 5) — THE WAITERS: the conversations whose run met a sign-in not «signed in» and wait for its approval (U5
//     wakes them). They live in the row (U1's runtime fact `waiters`, bounded by LIMITS.waiters): ONE writer (noteWaiter /
//     noteArchived here), on the file through the store writer, the oldest leaving when it is full, and a conversation the person
//     archived leaving every list (the sidebar's archive list, handed in at each user-state write — server.js onUserStateWrite).
//   · ROW B-f271 — A WAITER GOES ON WITH ITS CONVERSATION: a resume may give that one another id, and the approval then woke nobody, or the earlier one, opened again as a conversation of its own. This
//     file is a KEEPER of the list of those changes (src/server/id-changes-store.js): it has the number of the last one it followed (`followed`), in the write that holds the move, and follows where the file
//     becomes the memory (`load`: the start, a lift) and at each change (the hook of an id change, `followIds`). Whoever took a name out of here and waits meanwhile (the engine) takes a `mark()` with it, and
//     asks `calledNow(id, mark)` before it uses the name: an order, never a time.
//   · r10800 / r10802 — THE HELD-BACK NAMES: the declared names whose value the door's hand-out held back (the value reads as a
//     secret), and why — NEVER the value. ONE writer (noteHeldBack), once a name, through the store writer; an edit of the
//     declaration clears it, and so does a hand-out whose values no longer read so. Served with the row (publicRow); no page draws it
//     until U4's dialog.
//   · A REMOVE drops the connection's grant rows FIRST, through the grants store's own writer, then the row (主开发 r6784 (5)): a
//     failure of the grants leaves the row standing and says so — never a row gone with its grants left.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');
const { SyncStore } = require('../sync-store.js');
const CM = require('../connection-model.js');

const SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.connections === undefined || Array.isArray(v.connections));
const DOOR = 'connection';
const WENT_MAX = 500;

/** The server-owned mirror: no file of its own (the store persists through the writer), refuses client writes. */
class ConnectionsSync extends SyncStore {
  constructor(wss) { super('connections', null, wss, { clientWrites: false }); }
  flush() { /* the store writer owns the file: nothing is pending here */ }
}

function create({ dataDir, wss = { clients: new Set() }, grants = null, writer = null, rand = () => crypto.randomBytes(6), log = console, now = () => Date.now(), idChanges = null } = {}) {
  if (!dataDir) throw new Error('connections-store: dataDir is required');
  const FILE = path.join(dataDir, 'connections.json');
  const lifted = [];          // r7123: who is told after the store's load at a lift (the engine's skipped start pass)
  const rows = new Map();     // id → the row (its declared fields + id + lastReading + waiters)
  const live = new Map();     // id → the engine's live sign-in part (U2): IN MEMORY ONLY, on the mirror, never in the file
  const mirror = (row) => ({ ...CM.publicRow(row), signIn: live.get(row.id) || null });
  let place = {};             // row B-f271: `followed`, the last change of a conversation's id these waiters follow (src/id-changes.js), written with them
  const went = []; let wentOff = 0;   // …and those followed in this life, in their order: [from, to] (the newest WENT_MAX; wentOff = how many left)
  const kept = [];            // rows on disk this release cannot read: kept as they are, written back, never served
  const sync = new ConnectionsSync(wss);
  const W = () => writer || require('../store-writer.js').storeWriter();
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'connections_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read the declared connections right now (${h.code}); it reads them again by itself every few minutes. Nothing is written over them, and a declaration, an edit or a removal waits until they read`,
    log: (s) => { try { log.warn('[connections] ' + s); } catch { } },
    onLift: (v) => { load(v); for (const f of lifted) { try { f(); } catch (e) { try { log.warn(`[connections] a lift's listener failed: ${e && e.message}`); } catch { } } } },   // r7123: the ONE hook — after the load at a lift
  });

  /** row B-f271: every waiter by the id its conversation has now → how many places changed (one that waits under both ids waits once) */
  function goesOn({ n, from, to }) {
    if (!went.some((w) => w[2] === n)) { went.push([from, to, n]); if (went.length > WENT_MAX) { went.shift(); wentOff++; } }   // (once: a file that appeared behind the start is followed from its own number, and may be behind what was followed)
    const on = (r) => { if (!Array.isArray(r.waiters) || !r.waiters.includes(from)) return 0; r.waiters = [...new Set(r.waiters.map((c) => (c === from ? to : c)))]; return 1; };
    let k = 0; for (const r of rows.values()) if (on(r)) { k++; sync.set(r.id, mirror(r)); }
    for (const r of kept) if (r && typeof r === 'object') k += on(r);   // a row this release cannot read goes back as it stands but for this: the number beside it says that it followed
    return k;
  }
  const ids = idChanges ? idChanges.keeper('the connections', () => { if (!(hold.held && hold.held())) followIds(); }, { loses: true }) : null;   // (an older version writes this file without the number)
  /** what it has not followed yet, saved with its number, also where no connection is declared: whoever waits in one declared later is of after the change */
  function followIds() { if (ids.follow(place, goesOn).save) land({ wait: false }); }
  /** One row from the file: its declared fields read again by the model; a row the model refuses is kept aside, never dropped. */
  function fromDisk(r) {
    if (!r || typeof r !== 'object' || !CM.ID_RE.test(String(r.id || ''))) return null;
    const v = CM.validateDeclaration(CM.declaredOf(r));
    if (!v.ok) return null;
    const lr = r.lastReading && typeof r.lastReading === 'object' ? r.lastReading : null;
    const lastReading = lr && (lr.signedIn === true || lr.signedIn === false || lr.signedIn === 'unknown')
      ? { signedIn: lr.signedIn, expiresAt: Number.isFinite(lr.expiresAt) ? lr.expiresAt : null, account: typeof lr.account === 'string' ? lr.account.slice(0, CM.LIMITS.account) : null, asOf: Number.isFinite(lr.asOf) ? lr.asOf : null }
      : null;
    const waiters = Array.isArray(r.waiters) ? r.waiters.filter((k) => typeof k === 'string' && k).slice(0, CM.LIMITS.waiters) : [];
    const heldBack = Array.isArray(r.heldBack) ? r.heldBack.filter((h) => h && typeof h === 'object' && v.row.env.includes(h.name) && !CM.declaredName(h.name) && CM.HELD_WHY.includes(h.why))
      .map((h) => ({ name: h.name, why: h.why, at: Number.isFinite(h.at) ? h.at : null })).slice(0, CM.LIMITS.env) : [];
    return { id: r.id, ...v.row, lastReading, waiters, heldBack, lastWake: CM.wakeOf(r.lastWake) };
  }
  function load(doc) {
    for (const id of rows.keys()) sync.delete(id);
    rows.clear(); kept.length = 0;
    for (const r of (doc && Array.isArray(doc.connections) ? doc.connections : [])) { const row = fromDisk(r); if (row) rows.set(row.id, row); else kept.push(r); }
    for (const row of rows.values()) sync.set(row.id, mirror(row));
    if (doc && Number(doc.syncVersion) > sync.version) sync.version = Number(doc.syncVersion);   // U1's round: the mirror's version kept across boots
    if (ids && !hold.held()) { place = { followed: doc ? doc.followed : undefined }; followIds(); }   // row B-f271: here the file has become the memory; nobody has read a waiter or written yet
    if (kept.length) { try { log.warn(`[connections] ${kept.length} row(s) of ${FILE} this release cannot read — kept as they are, never served`); } catch { } }
  }
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  const docOf = () => JSON.stringify({ v: 1, connections: [...rows.values(), ...kept], syncVersion: sync.version, ...place }, null, 1);
  load(readStore());

  /** Hand the store to its writer and wait for its landing: true when on disk; false when the write failed or passed its bound
   *  (the change stays in memory and owed: the writer writes it again).
   *  `wait: false` (主开发 r12624 / r12712): an act NOBODY waits on — the writer's road for it, the hand-over alone with `urgent` (the
   *  writer's next write, as durable() asks, without a waiter or durable()'s timer, src/store-writer.js) → true once handed. Every
   *  landing whose promise nothing reads takes it: noteWaiter, takeWaiter's put-back, noteWake, noteArchived, the held-back names,
   *  noteReading; the acts that answer from the landing (answer, the removal, takeWaiter's leaving) wait as before. */
  function land({ wait = true, press = false } = {}) {   // `press`: a page waits (src/store-writer.js)
    let number = null;   // the one in the bytes of this landing: a change that came while they were on their way is not on the disk with them (`memory`: the producer notes it, so nobody but the writer runs it)
    try {
      // the first landing after a «not there» start is exclusive (the hold's mark): a file that appeared meanwhile is never written over
      // U1's round: a file that APPEARED since this start read it «not there» (EEXIST at the exclusive landing) holds the store
      W().dirty(FILE, { name: 'connections.write', memory: true, mode: 0o600, makeDir: true, ...hold.firstLanding(), ...(wait ? {} : { urgent: true }), produce: () => { number = place.followed ?? null; return docOf(); }, onWritten: (ok, e) => { if (!ok && e && e.code === 'EEXIST') hold.appeared(); if (ok && ids) ids.landed(place, number); } });
      if (!wait) return Promise.resolve(true);
      return Promise.resolve(W().durable(FILE, { press })).then((ok) => ok !== false, () => false);
    } catch (e) { try { log.warn(`[connections] not handed to the store writer (${e && e.message}) — kept in memory`); } catch { } return Promise.resolve(false); }
  }
  const unread = () => (hold.held && hold.held() ? hold.words() : null);
  const heldRefusal = () => ({ ok: false, code: 'store_unreadable', error: unread() || 'the declared connections cannot be read right now; nothing was written' });
  const answer = (row) => land({ press: true }).then((landed) => (landed ? { ok: true, row: CM.publicRow(row) } : { ok: false, code: 'not_written', row: CM.publicRow(row), error: 'kept, but not yet on disk: VibeSpace writes it again by itself' }));
  // an id: 6 random bytes (an opaque name, never a key)
  const mintId = () => { for (let i = 0; i < 8; i++) { const id = CM.idOf(rand()); if (id && !rows.has(id)) return id; } return null; };

  const api = {
    list: () => ({ connections: [...rows.values()].map(CM.publicRow), ...(unread() ? { unread: unread() } : {}), ...(kept.length ? { unreadable: kept.length } : {}) }),
    get: (id) => { const r = rows.get(String(id)); return r ? { ...r, verbs: { ...r.verbs }, waiters: [...r.waiters], heldBack: r.heldBack.map((h) => ({ ...h })) } : null; },
    /** A new declaration → its row, with no reading and no waiter yet. */
    declare(input) {
      if (!hold.writable('a declaration')) return Promise.resolve(heldRefusal());
      if (rows.size >= CM.LIMITS.connections) return Promise.resolve({ ok: false, code: 'too_many', error: `at most ${CM.LIMITS.connections} connections` });
      const v = CM.validateDeclaration(input);
      if (!v.ok) return Promise.resolve(v);
      const id = mintId();
      if (!id) return Promise.resolve({ ok: false, code: 'not_written', error: 'no fresh id could be drawn; nothing was written' });
      const row = { id, ...v.row, lastReading: null, waiters: [], heldBack: [] };
      rows.set(id, row); sync.set(id, mirror(row));
      return answer(row);
    },
    /** An edit: the input's declared fields over the row's; the reading is kept only when nothing that produces it changed. */
    edit(id, input) {
      if (!hold.writable('an edit')) return Promise.resolve(heldRefusal());
      const was = rows.get(String(id));
      if (!was) return Promise.resolve({ ok: false, code: 'no_such_connection', error: 'no connection by that id' });
      const v = CM.validateDeclaration(input, { existing: was });
      if (!v.ok) return Promise.resolve(v);
      const row = { id: was.id, ...v.row, lastReading: CM.readingKept(was, v.row) ? was.lastReading : null, waiters: was.waiters, heldBack: [] };   // r10802: the declaration changed — what was held back goes
      rows.set(row.id, row); sync.set(row.id, mirror(row));
      return answer(row);
    },
    /** A removal: the grants FIRST (their own writer), then the row — a grants refusal leaves the row standing, said. (B-574d: the grants' write lands by itself, and the person's reply waits for both; an id is
     *  never drawn twice, mintId, so a grant that a stop leaves on disk names nothing) */
    remove(id) {
      if (!hold.writable('a removal')) return Promise.resolve(heldRefusal());
      const was = rows.get(String(id));
      if (!was) return Promise.resolve({ ok: false, code: 'no_such_connection', error: 'no connection by that id' });
      if (grants && typeof grants.remove === 'function') {
        let g; try { g = grants.remove(DOOR, was.id, 'user'); } catch (e) { g = { ok: false, code: 'not_written', error: e && e.message }; }
        if (!g || !g.ok) return Promise.resolve({ ok: false, code: 'grants_not_removed', error: `the connection stays: its grants could not be removed (${(g && g.code) || 'unknown'}${g && g.error ? ': ' + g.error : ''})` });
      }
      rows.delete(was.id); live.delete(was.id); sync.delete(was.id);
      return land({ press: true }).then((landed) => (landed ? { ok: true, removed: was.id } : { ok: false, code: 'not_written', removed: was.id, error: 'removed, but not yet on disk: VibeSpace writes it again by itself' }));
    },
    /** U3 law 5: a conversation joins a connection's waiters (once; the oldest leaves at the bound) — on the file through the
     *  writer; a store held unread writes nothing → true when it waits */
    noteWaiter(id, conversation) {
      const r = rows.get(String(id)), c = String(conversation || '');
      if (!r || !c || c.length > CM.LIMITS.word || !hold.writable('a waiting conversation')) return false;
      if (r.waiters.includes(c)) return true;
      r.waiters.push(c);
      while (r.waiters.length > CM.LIMITS.waiters) r.waiters.shift();
      sync.set(r.id, mirror(r)); land({ wait: false });
      return true;
    },
    /** U5 (r11266 (c), r11274 (g)): a waiter LEAVES BEFORE its wake is delivered, and its leaving is ON THE FILE first — so no
     *  later reading, nor this hub after a restart, delivers to it again for that waiting → { ok: true } once landed;
     *  { ok: false, why: 'not_waiting' } when it waits no more (another road took it); { ok: false, why: 'not_written' } where it
     *  cannot be written (the store held unread; the landing failed — then it waits again in memory, as the file still says).
     *  B-8ab4 F6 (主开发 r12569 / r12573): a landing that answers false at its BOUND may still be in flight with the document made
     *  WITHOUT the waiter — so the put-back is OWED again, handed once more by the road for an act nobody waits on (r12624:
     *  `land({ wait: false })`, the writer's next write, no durable() wait): the next write carries it back */
    takeWaiter(id, conversation) {
      const r = rows.get(String(id)), c = String(conversation || '');
      if (!r || !c || !r.waiters.includes(c)) return Promise.resolve({ ok: false, why: 'not_waiting' });
      if (!hold.writable('a woken conversation')) return Promise.resolve({ ok: false, why: 'not_written' });
      const at = r.waiters.indexOf(c), m = api.mark();
      r.waiters = r.waiters.filter((x) => x !== c);
      sync.set(r.id, mirror(r));
      return land().then((landed) => {
        if (landed) return { ok: true };
        const now0 = rows.get(r.id), is = api.calledNow(c, m);
        if (now0 && !now0.waiters.includes(is)) { now0.waiters.splice(Math.min(at, now0.waiters.length), 0, is); while (now0.waiters.length > CM.LIMITS.waiters) now0.waiters.shift(); sync.set(now0.id, mirror(now0)); land({ wait: false }); }
        return { ok: false, why: 'not_written' };
      });
    },
    /** row B-f271: the hook's ask at a change of a conversation's id (task-groups-wiring followIdChange); held: `held()` says so, and the lift follows */
    followIds() { if (ids && !hold.held()) followIds(); },
    held: () => hold.held(),
    /** …and for whoever holds a name taken from here over a wait: `mark()` with the name, `calledNow(id, mark)` before it is used → the id that conversation has by the changes since then */
    mark: () => wentOff + went.length,
    calledNow(id, mark = 0) { let c = String(id); for (const [from, to] of went.slice(Math.max(0, mark - wentOff))) if (c === from) c = to; return c; },
    /** U5 (r11266 (d)): THE LAST WAKE's RESULT stands on the row (counts and when — never a conversation's name) → true when kept */
    noteWake(id, res) {
      const r = rows.get(String(id));
      if (!r || !res || !hold.writable('a wake\'s result')) return false;
      r.lastWake = CM.wakeOf(res);
      sync.set(r.id, mirror(r)); land({ wait: false });
      return true;
    },
    /** U3 law 5: the sidebar's archive list (`<backend>:<conversation id>`, an older entry the bare id) — every archived
     *  conversation leaves every connection's waiters → how many left */
    noteArchived(list) {
      const gone = new Set((Array.isArray(list) ? list : []).map((k) => { const s = String(k); return s.includes(':') ? s.slice(s.indexOf(':') + 1) : s; }).filter(Boolean));
      if (!gone.size || !hold.writable('a waiting conversation')) return 0;
      let n = 0;
      for (const r of rows.values()) { const keep = r.waiters.filter((c) => !gone.has(c)); if (keep.length !== r.waiters.length) { n += r.waiters.length - keep.length; r.waiters = keep; sync.set(r.id, mirror(r)); } }
      if (n) land({ wait: false });
      return n;
    },
    /** r10800 / r10802 — THE HELD-BACK NAMES, the door's hand-out's ONE writer: which declared name's value was held back and why —
     *  NEVER the value; once a name (an entry standing with the same why is kept as it is, nothing written); [] = none held back now
     *  (the value no longer reads as a secret) → true when the row changed */
    noteHeldBack(id, list) {
      const r = rows.get(String(id));
      if (!r || !Array.isArray(list)) return false;
      const was = new Map(r.heldBack.map((h) => [h.name, h]));
      const next = list.filter((h) => h && r.env.includes(h.name) && CM.HELD_WHY.includes(h.why)).slice(0, CM.LIMITS.env)
        .map((h) => { const o = was.get(h.name); return o && o.why === h.why ? o : { name: h.name, why: h.why, at: now() }; });
      if (next.length === r.heldBack.length && next.every((h, k) => h === r.heldBack[k])) return false;
      if (!hold.writable('a held-back name')) return false;
      r.heldBack = next; sync.set(r.id, mirror(r)); land({ wait: false });
      return true;
    },
    health: () => ({ readable: !unread(), rows: rows.size, unreadable: kept.length }),
    /** r7075: whether the store reads now, and the ids of the rows on disk it keeps unread — about these it says nothing */
    readable: () => !unread(),
    onLifted: (fn) => { if (typeof fn === 'function') lifted.push(fn); },   // r7123: «an unread store says nothing — and when it reads, it is asked»
    keptIds: () => kept.map((r) => (r && typeof r === 'object' ? String(r.id || '') : '')).filter((id) => CM.ID_RE.test(id)),
    /** U2 — the ENGINE's runtime doors (no route reaches them): the reading it read, kept and written; the live sign-in it shows,
     *  mirrored only (never written) */
    noteReading(id, reading) {
      const r = rows.get(String(id));
      if (!r || !reading || !(reading.signedIn === true || reading.signedIn === false || reading.signedIn === 'unknown')) return false;
      r.lastReading = { signedIn: reading.signedIn, expiresAt: Number.isFinite(reading.expiresAt) ? reading.expiresAt : null, account: typeof reading.account === 'string' ? reading.account.slice(0, CM.LIMITS.account) : null, asOf: Number.isFinite(reading.asOf) ? reading.asOf : null };
      sync.set(r.id, mirror(r));
      if (hold.writable('a reading')) land({ wait: false });
      return true;
    },
    showLive(id, part) {
      const r = rows.get(String(id));
      if (!r) return false;
      if (part) live.set(r.id, part); else live.delete(r.id);
      sync.set(r.id, mirror(r));
      return true;
    },
    sync, file: FILE, door: DOOR,
  };
  return api;
}

module.exports = { create, DOOR, SHAPE };
