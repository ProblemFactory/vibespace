'use strict';
/**
 * THE GRANTS STORE — ORCH (lane grants-unify, 2026-10-23; the model is PURE src/grant-model.js). ONE file holds every
 * grant the owner gives agents — data/grants.json `{v, rows:[{door, resource, to, except, at, by}], syncVersion, followed, carried}` —
 * and ONE writer changes it (`set` / `remove`). Every door (browser profiles, automation keys, channels, machines'
 * exits, desktop windows, Task Group visibility) READS its rows here (`rowsFor`) and judges them with the model's
 * `admits`; none keeps a who-list of its own any more (their old fields stay on disk for one release, unread — the
 * migration `2026-10-grants-unify` carried them over).
 *
 *  · CARRIED IN ONCE (主开发 r20215): that step is recorded as done in another file, behind its work, and a hub that dies in between runs it again over the old lists, which stand there still. So what was carried is written
 *    here too, in the very write that holds the rows (`carried`: true, or the rows' keys while a list of them could not be): a row that a person took away since is not carried again. Gone with this file, as its rows are.
 *  · OFF THE LOOP (B-574d, 主开发 r17398 / r17625): the file is written by the store writer (src/store-writer.js: its thread, a temp and a
 *    rename, mode 0600, every byte or nothing). Memory holds a change AT ONCE, every door judges by it, and `set` answers `ok` for that;
 *    WHETHER IT IS ON THE DISK is asked behind it: `answerAfterLanding` (below) holds the reply of every request that changed a grant
 *    until its write has landed, a caller whose next step must not go before it asks `answering`, and `onLanded` hears each landing.
 *  · WHAT DID NOT REACH THE DISK: at a write that failed, and at the bound of whoever waits, THE NARROWER OF BEFORE AND AFTER stands in
 *    memory and stays owed (GM.narrower: what was given goes back, what was taken away stays taken): nobody keeps a right by a write
 *    that is on no disk. The reply then is «not saved», and which half stands. A change of a conversation's id, and what waits to be left
 *    out, are nobody's giving: they stay in memory, and owed.
 *  · LIVE: every change is mirrored into the server-owned `grants` StateSync store (key = door + NUL + resource, value
 *    = the public row) so every open client redraws at once (the multi-client law); a client's state-set into it is
 *    refused (`clientWrites:false`); its version persists here so a client never sees a rollback.
 *  · SAID IN THE BOOK OF DECISIONS (src/trail.js, src/server/trail.js): one act is one line, made here at the act (`land`): who (minted, src/server/who-acts.js, never the word a door hands on), what of which row, with the settings
 *    before and after, and by which right. It rides in this very file (`trail`) in the write that holds the decision, until the book has it: a hub that is killed loses both or none. A changed id is no line of these rows: `renamed` says it.
 *    (The record before it, data/grants-audit.jsonl, is written by this release no more: each start's beginning reads it, for an older release that ran in between writes there.)
 *  · «除了» LEAVES BY NAME ONLY (lane held-except-doors, 2026-10-31): a write keeps every exception the stored row holds
 *    unless it NAMES it (`removeExcept` — principal keys or entries: what the page SAID it takes away, «X will no longer be
 *    excluded»); one left out unnamed is refused `except_unnamed` (GM.exceptUnnamed — the sentence GM.EXCEPT_UNNAMED_WORDS),
 *    nothing written — never a dialog's silent drop, never a door's. Every writer inherits it: a door's code that takes an
 *    exception away (a row whose resource is gone, a config import that replaces it, a member the owner picked itself)
 *    names it; `remove` (the resource is gone) names the whole row by its call.
 *  · SO DOES A PLACE IN A TEAM (row B-5418, GM.placesCarried): whoever leads it, and a share between two members. A write that names none of those the row holds keeps them, `removePlaces` (principal keys) takes one away,
 *    and a list that is emptied keeps them too; `removePlaces: true`: the thing itself is gone, and its row goes whole (as `remove` says by its call). Every Save inherits it: a page that draws them beside its list, and a door that maps a row into its own words.
 *  · A PAGE'S SAVE IS OVER THE ROW IT READ (row B-708a, PURE src/grant-save.js): a door that hands on what a page sent says `base`, the stamp that page was given with the row (`stampOf`);
 *    null: the page says none, and such a save may only take away. Judged against the row as it stands, in the same turn as the write. A writer of the hub's own says no `base` at all.
 *  · FAIL CLOSED: an unreadable grants.json (not missing — unparsable / unreadable) makes every `rowsFor` answer ONE
 *    row the model refuses BY NAME (`unknown_shape`) — never «nothing is granted, so nothing changes» silently and
 *    never «everyone»; every write is refused `store_unreadable` (a file we could not read is never overwritten).
 *  · THE READ API (stable — the permissions window and New Session's right column build on it):
 *      rowsFor(door, resource)       → [row]   — the rows of ONE resource (0 or 1 today; a list so a door may grow)
 *      rowsOfDoor(door)              → [row]   — every row of a door (a door that judges across resources: channels)
 *      rowsForPrincipal(facts)       → [{door, resource, ok, via, code, entry}] — every row that ADMITS the principal
 *                                      or EXCEPTS it («what may conversation X reach»; `facts` = admits' facts)
 *      whoMayUse(door, resource)     → {to, except} — «who may use resource Y» (the public row's two lists)
 *      heldRows(door, resource, wider?, parts?, nearer?) → [row] — FOR A JUDGE: the same as it holds today, where the row names a place in a team
 *    `onChange(fn)` → fn({door, resource, row, was, by}) at each change of a row in memory (a door's live re-judge hook), what a failed
 *    write takes back among them (`why: 'not-landed'`).
 */
const fs = require('fs');
const path = require('path');
const GM = require('../grant-model.js');
const SAID = require('../trail-grants.js');   // what the book of decisions says of a row
const HELD = require('../grant-held.js');   // PURE (row B-5418): who that is today, where a row names a place in a team
const GS = require('../grant-save.js');   // PURE (row B-708a): a row saved over what its page read
const { WORDS: OVER_WORDS } = require('../list-stamp.js');
const { AsyncLocalStorage } = require('async_hooks');
const { redactSecrets, secretName, REDACTED } = require('../secret-shapes.js');   // lane held-except-doors r6: a repaired row's raw `except` is named masked
const { SyncStore } = require('../sync-store.js');
const TRAIL = require('./trail.js'), WHO = require('./who-acts.js');   // the book of decisions, and who acts now

const STORE_REFUSALS = Object.freeze(['not_written', 'store_unreadable', 'except_unnamed', 'only_unnamed', 'store_owed', 'not_landed']);   // r12339: + store_owed (its own boot step still owed)   // lane lg-group-parents: + only_unnamed (a marked «仅本组» entry written silent on the flag)

/** B-574d: THE CHANGES OF ONE REQUEST, or of one step that asks (`answering`): each change of a grant made in its async chain is noted here, till it is `over` */
const ACTS = new AsyncLocalStorage();

/** The server-owned mirror: no file of its own (the store persists), refuses client writes, flushes its owner. */
class GrantsSync extends SyncStore {
  constructor(wss, owner) { super('grants', null, wss, { clientWrites: false }); this.owner = owner; }
  flush() { this.owner.flush(); }
}

const keyOf = (door, resource) => GM.rowKey(door, resource);
// lane lg-group-parents: a «仅本组» entry is its own word here (`group:X (only)`)
const keysOf = (list) => (Array.isArray(list) ? list.map((e) => { const k = GM.principalKey(e); return k && e && e.only === true ? `${k} (only)` : k; }).filter(Boolean) : []);

function create({ dataDir, wss = { clients: new Set() }, now = () => Date.now(), log = () => { }, memory = false, idChanges = null, writer = null, trail = null } = {}) {   // trail: the book, where it is not the one of `dataDir` (a suite's)
  if (!dataDir && !memory) throw new Error('grants-store: dataDir is required (or memory: true — a store that keeps nothing on disk)');
  const file = memory ? null : path.join(dataDir, 'grants.json');
  const book = memory ? TRAIL.NONE : trail || TRAIL.of(dataDir, { writer, log, now }), ride = book.riding('grants', () => [...(flying ? flying.lines : []), ...owedLines].map((l) => l.line));
  let standingLinksOf = null;   // row B-98ea lane A (主开发 r7041): the link engine's getter of the standing link ids (none: closed)
  const rows = new Map();          // door\0resource → the normalized row
  const bad = [];                  // rows on disk this release cannot read (kept, reported, never matched)
  const laidFor = new Map();       // conversation that leaveOutAlong was asked for → Map(row key → the lists it was taken off there since): a person's later word (takenOff)
  const waits = new Map();         // row B-0848: conversation → { to, from: [names], by, at }: what `from` is left out of could not be written for it yet (leaveOutAlong), kept over a start of the hub (`outWaits`)
  let waitsDue = false;            // …and one of them changed and is not in the file yet (saveWaits)
  const place = {};                // row B-f2a0: `followed`, the last change of a conversation's id these rows follow (src/id-changes.js), written with them
  let carriedIn = null;            // r20215: what the lists from before this store gave already: true (all of it) or the keys of those rows, written with them
  let syncVersion = 0, unreadable = null, absent = false;   // `absent`: there was no file at the read of this life, and none of ours has landed since
  const W = () => writer || require('../store-writer.js').storeWriter();
  if (file && W().pending(file)) W().flushSync([file], { waitedBy: 'grants.json, a store made again in this process' });   // (never in a hub: it makes this store once)
  if (file) try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.rows)) throw new Error('not a grants document');
    syncVersion = Number(raw.syncVersion) || 0;
    if (raw.followed !== undefined) place.followed = raw.followed;
    carriedIn = raw.carried === true ? true : Array.isArray(raw.carried) ? new Set(raw.carried.filter((k) => typeof k === 'string')) : null;
    ride.back(raw.trail);   // the lines of the last life that its file does not know to be in the book: asked in `trailBegins`
    for (const r of raw.rows) {
      const n = GM.normRow(r);
      if (n.ok) rows.set(keyOf(n.row.door, n.row.resource), GM.asSaved(n.row));
      else if (r && typeof r === 'object' && GM.DOORS.includes(r.door) && typeof r.resource === 'string') rows.set(keyOf(r.door, r.resource), r);   // judged as it is: admits refuses it by name
      else bad.push(r);
    }
    for (const w of Array.isArray(raw.outWaits) ? raw.outWaits : []) if (w && typeof w.to === 'string' && Array.isArray(w.from)) waits.set(w.to, { to: w.to, from: w.from.filter((f) => typeof f === 'string'), by: String(w.by || 'window-went-on'), at: Number(w.at) || 0, code: typeof w.code === 'string' ? w.code : null, ...(typeof w.here === 'string' && w.here ? { here: w.here } : {}), ...(typeof w.on === 'string' && w.on ? { on: w.on } : {}), ...(w.window === true ? { window: true } : {}), ...(typeof w.instead === 'string' && w.instead ? { instead: w.instead } : {}) });
  } catch (e) {
    if (e && e.code === 'ENOENT') absent = true;
    else { unreadable = `${path.basename(file)} could not be read (${e && e.code ? e.code : 'unparsable'}: ${e && e.message})`; log(`[grants] ${unreadable} — every grant is refused by name until it is repaired`); }
  }
  const api = {};
  const sync = new GrantsSync(wss, api);
  sync.version = syncVersion;
  for (const [k, r] of rows) sync.data[k] = GM.publicRow(r);
  const listeners = new Set();

  const docOf = (version, lines) => ({ v: 1, rows: [...rows.values(), ...bad], ...(waits.size ? { outWaits: [...waits.values()] } : {}), syncVersion: version, ...place, ...(carriedIn ? { carried: carriedIn === true || [...carriedIn] } : {}), ...(lines.length ? { trail: lines } : {}) });
  const copy = (r) => JSON.parse(JSON.stringify(r));
  const UNREADABLE_ROW = (door, resource) => ({ door, resource, to: null, unreadable: true });
  // r12339 (主开发 r12339 (2), lane hub-loop-stalls): THE STORE's OWN BOOT STEP OWED — data/grants.json missing while its lists wait to be
  // carried again from the channels (grantsStoreBoot, run at the channels index's landing). Until it settles every read answers ONE row
  // the model refuses BY NAME with these words, and every write is refused `store_owed`: it never admits, and never refuses from a store
  // it has not finished making (an empty map read as «nothing is granted»).
  let owed = null; const forMade = [];   // (who waits for that step: whenMade)
  const OWED_ROW = (door, resource) => ({ door, resource, to: null, owed });
  const owedRefusal = () => ({ ok: false, code: 'store_owed', error: `${owed} — nothing was written` });
  api.owe = (why) => { owed = String(why || 'data/grants.json waits for its boot step'); };
  api.settle = () => { owed = null; if (ids) followAndSay(); if (waitsDue) hand(); for (const fn of forMade.splice(0)) setImmediate(fn); };   // row B-f2a0: an id may have changed meanwhile; what that step carries in follows for itself (seed)
  api.owedNow = () => owed;
  /** `fn()` once that boot step is over (in the turn behind it: the step fills the store in the one it settles in) → is one owed? */
  api.whenMade = (fn) => { if (owed) forMade.push(fn); return !!owed; };

  /** The rows of ONE resource. */
  api.rowsFor = (door, resource) => {
    if (owed) return [OWED_ROW(door, String(resource))];
    if (unreadable) return [UNREADABLE_ROW(door, String(resource))];
    const r = rows.get(keyOf(door, String(resource)));
    return r ? [copy(r)] : [];
  };
  /** Every row of a door. */
  api.rowsOfDoor = (door) => {
    if (owed) return [OWED_ROW(door, '*')];
    if (unreadable) return [UNREADABLE_ROW(door, '*')];
    const out = [];
    for (const r of rows.values()) if (r.door === door) out.push(copy(r));
    return out;
  };
  /** THE SAME TWO, AS THEY HOLD TODAY (row B-5418, 主开发 r18278 (4)): where a row names a place in a team, whoever that is now stands in it by name (src/grant-held.js). FOR THE JUDGES ALONE: whoever changes a list, and a page that shows
   *  one, reads it as stored, above, and a row that was worked out is refused by the write (`worked_out`). `wider`: the resources this one is part of, the nearest first, by which whoever shares it may have it too; `nearer`: those of a part of it that is asked about, whose lists may leave out whom a share is for. While the Task Groups are not read the stored row is answered: it lets nobody in by such a place, and the judge says «not known now» */
  let places = null; const today = (rs, wider, meet, parts = [], nearer = [], wordless = false) => { if (!places || !rs.some((r) => Array.isArray(r.to) && r.to.some(GM.ofTeam))) return rs; let teams; try { teams = wordless ? HELD.wordless(places({ away: true })) : places(); } catch { return rs; } return rs.flatMap((r) => HELD.heldRows(r, teams, { wider, nearer, meet, parts })); };
  api.heldRows = (door, resource, wider = [], parts = [], nearer = [], { over = null, wordless = false } = {}) => {   // FOR WHOEVER CLEARS A LIST, no judge (src/server/team-gives.js): `over`: (resource) => its row as it stood before a change ([] for none), null for one that did not change: how it held then · `wordless`: without the words of a team that keep something from one of it (grant-held.js)
    // WHAT IS ASKED ABOUT GOES ALONG TO EACH WIDER ROW: a member the lead keeps from this one chat gets it by no share of the account, and passes it on by none. So does one whom the person's own list of that chat leaves out. Each row of the chain is worked out once an asking
    const read = (r) => (over && over(r)) || api.rowsFor(door, r), chain = [...nearer, resource, ...wider], all = [...chain, ...parts], done = new Map(), of = (i) => { if (!done.has(i)) done.set(i, today(read(chain[i]), () => chain.slice(i + 1).flatMap((_w, j) => of(i + 1 + j)), undefined, all, () => chain.slice(0, i).flatMap(read), wordless)); return done.get(i); };
    return of(nearer.length);
  };
  /** the things (GM.thingOf) that whoever leads a team keeps from one of it: what a judge that asks by a wider thing's row (the chats of an account) must name. Unread: none, for then no place in a team lets anybody in */
  api.keptInTeams = () => { if (!places) return new Set(); try { return places().kept(); } catch { return new Set(); } };
  /** …OF ROWS THE JUDGE HAS IN HAND: a door that marks its entries (the vault's) holds the stored row against the marks first, and asks this of what is left. `meet`: how two settings of that door meet along a share */
  api.heldFrom = (rs, { meet, wider = [], parts = [], nearer = [], wordless = false } = {}) => today(rs, wider, meet, parts, nearer, wordless);
  /** …the reader of the teams (src/server/team-facts.js placesOver), handed once at the hub's start. None: a place in a team lets nobody in */
  api.setTeams = (fn) => { places = typeof fn === 'function' ? fn : null; };
  /** Every row that admits or excepts this principal — `facts` as `admits` takes them. */
  api.rowsForPrincipal = (facts = {}) => {
    if (owed) return [{ door: null, resource: null, ok: false, code: 'unknown_shape', why: owed, owed: true }];   // r12339: never an empty list from a store not made yet
    const out = [];
    for (const r of rows.values()) {
      const v = GM.admits(today([r]), facts);
      if (v.ok) out.push({ door: r.door, resource: r.resource, ok: true, via: v.via, entry: v.entry });
      else if (v.code === 'excepted' || v.code === 'groups_unreadable' || v.code === 'unknown_shape') out.push({ door: r.door, resource: r.resource, ok: false, code: v.code, ...(v.entry ? { entry: v.entry } : {}) });
    }
    return out;
  };
  /** «Who may use resource Y»: the row's two lists (empty when there is no row). */
  api.whoMayUse = (door, resource) => {
    const [r] = api.rowsFor(door, resource);
    if (!r) return { to: [], except: [] };
    const p = GM.publicRow(r);
    return p.unknown ? { unknown: true, why: p.why, to: [], except: [] } : { to: p.to, except: p.except };
  };
  api.health = () => ({ readable: !unreadable && !owed, why: owed || unreadable, owed: !!owed, rows: rows.size, bad: bad.length, memory: !file });
  /** row B-98ea lane A (主开发 r7041): the getter of the link ids that stand (the link engine's), handed once at the hub's start */
  api.setStandingLinks = (fn) => { standingLinksOf = typeof fn === 'function' ? fn : null; };

  // ── the way to the disk (B-574d, 主开发 r17398 / r17625) ───────────────────────────────────────────────────────────────────
  // WHAT IS NOT ON THE DISK AS MEMORY HAS IT: row key → { was: the row the DISK has (null: none), seq: its last change, note: what its marker keeps beside it }
  const open = new Map();
  // ONE SNAPSHOT for whoever writes this file (a change of a row, of an id, of what waits to be left out): the bytes with the open rows in them, the number of the ids they follow, the lines of the book and the
  // waiting names that go with them. Landed, all of it is told; failed, all of it is owed again, in front of what came since
  let seq = 0, landedSeq = 0, flying = null, wanted = false;   // `wanted`: an empty document too (ensureFile)
  let movesSaid = 0, movesOwed = 0;  // rows gone by a new id that are owed, as the journal has said it (once, not at each try), and how many there are
  const doubt = new Map(), aside = new Map();   // rows of the writes whose thread was lost with them, every one of them (key → [row]), till the next one lands; and the rows that differ from the disk's by no act of anybody (a new id, the lists from before this store): key → seq
  let owedLines = [];                // { ks: its rows, line, stays? }: lines of the book whose act is not on disk yet (`stays`: of an act that is never taken back)
  const asked = new Set();           // the changes somebody waits for (hear)
  const markers = new Map();         // door → the one that marks its members (markedBy, marksOf)
  const landings = new Set(), noteWaits = new Set();
  const put = (k, row) => { if (row) rows.set(k, row); else rows.delete(k); };
  const markerOf = (door) => markers.get(door) || {};
  const narrow = (door, was, next) => { const m = markerOf(door); return GM.narrower(was, next, m.entry ? { entry: m.entry, says: m.says } : {}); };
  const ofKey = (k) => { const i = k.indexOf('\u0000'); return { door: k.slice(0, i), resource: k.slice(i + 1) }; };
  /** a marked door's row by the members whose mark holds: nobody has a right by another one, so one is no «before» and is not marked anew by a change that never named it. A row set with a mark made for it (`note`) is
   *  vouched for whole → the row | null (nothing of it is left) | undefined: it cannot be told now (a locked vault), and the rows are judged as they lie */
  const vouched = (k, row, note, disk = false) => { const { door, resource } = ofKey(k), { vouched: ask } = markerOf(door); return !row || !ask || (note && !note.back) ? row || null : ask(resource, row, disk); };
  /** what a change of row `k` does (GM.narrower): from `o` = { was, had: the vouched view of it } to `row`, set with `note` */
  const judged = (k, o, row, note) => between(k, o, { was: row, had: vouched(k, row, note) });
  const between = (k, a, b) => (a.had === undefined || b.had === undefined ? narrow(ofKey(k).door, a.was, b.was) : narrow(ofKey(k).door, a.had, b.had));
  /** every row that the disk may have for `k`: the one that landed last, the one on its way (`air`: these bytes may land yet), and those whose write ended with its thread, in place or not (`doubt`). Where it could not
   *  be told who is vouched for in one as it was noted (the vault was locked), it is asked again here, by the numbers the disk has */
  const lying = (k, o, air = null) => [o, ...(doubt.get(k) || []), ...(air && air.rows.has(k) ? [air.rows.get(k)] : [])];
  const mayLie = (k, o, air) => lying(k, o, air).map((x) => { if (x.had === undefined) x.had = vouched(k, x.was, null, true); return x; });
  /** …and the narrower of them all: `o` itself where none of them has less */
  const least = (k, o, air) => mayLie(k, o, air).reduce((a, b) => { const v = between(k, a, b); return !v.takes ? a : !v.gives ? b : { was: v.row, had: v.row }; });
  function bytesNow() {
    flying = { seq, rows: new Map([...open].map(([k, o]) => [k, { was: rows.get(k) || null, had: vouched(k, rows.get(k) || null, o.note), note: o.note }])), number: place.followed ?? null, lines: owedLines, moves: movesOwed, waits: waitsDue };
    owedLines = []; movesOwed = 0; waitsDue = false;
    // where there was no file, and there is nothing to put in one, none is made: the boot reads from that whether the store was deleted (server/migrations.js grantsStoreBoot)
    if (absent && !wanted && !rows.size && !bad.length && !doubt.size) { const due = flying.waits; wentOut(true); waitsDue = waitsDue || due; return null; }
    return JSON.stringify(docOf(sync.version, [...ride.doc(), ...flying.lines.map((l) => l.line)]), null, 1);
  }
  function hand() {
    if (!file || unreadable) return;
    try { W().dirty(file, { name: 'grants.write', memory: true, mode: 0o600, makeDir: true, rank: 0, urgent: true, answers: true, ...(absent && !flying ? { exclusive: true } : {}), produce: bytesNow, onWritten: (ok, e) => (ok ? wentOut() : stayed(e)) }); }
    catch (e) { log(`[grants] not handed to the store writer (${(e && (e.code || e.name)) || 'error'}) — kept in memory`); }
  }
  /** the bytes of `flying` are on the disk (`none`: there was nothing to write) */
  function wentOut(none = false) {
    const f = flying; flying = null; if (!f) return;
    landedSeq = f.seq; movesSaid = 0; if (!none) absent = false;
    const went = []; doubt.clear(); for (const [k, n] of aside) if (n <= f.seq) aside.delete(k);
    for (const [k, x] of f.rows) { const o = open.get(k); if (o && o.seq <= f.seq) open.delete(k); else if (o) Object.assign(o, { was: x.was, had: x.had }); went.push({ ...ofKey(k), note: x.note }); }
    for (const a of asked) if (a.seq <= f.seq) asked.delete(a);
    ride.went(f.lines.map((l) => l.line));
    if (ids) ids.landed(place, f.number);
    for (const [door, m] of markers) { const its = m.landed ? went.filter((x) => x.door === door) : []; if (its.length) m.landed(its); }
    for (const w of [...waits.values()]) if (w.code === 'not_landed') api.leaveOutAlong(w.from, w.to, w.by, w);
    noteSettled(); for (const fn of landings) { try { fn(went); } catch (e) { log(`[grants] a landing's listener threw: ${e && e.message}`); } }
  }
  const noteSettled = (all = false) => { for (const w of [...noteWaits]) if (all || (waits.get(w.to) || {}).code !== 'not_landed') { noteWaits.delete(w); w.done(); } };
  /** they are not: the writer keeps the file owed and tries again by itself */
  function stayed(err) {
    const f = flying, code = (err && err.code) || 'write failed'; flying = null;
    if (f) { owedLines = [...f.lines, ...owedLines]; waitsDue = waitsDue || f.waits; }
    if (f) movesOwed += f.moves;
    if (code === 'EDROPPED') { if (f && err.posted) for (const [k, x] of f.rows) { const l = doubt.get(k) || []; if (!l.some((y) => JSON.stringify(y.was) === JSON.stringify(x.was))) doubt.set(k, [...l, x]); } return; }   // nothing failed, the same is made again (its thread was lost with it: it may have landed)
    if (code === 'EEXIST' && absent) { unreadable = `${path.basename(file)} was not there when this start read it, and is there now`; log(`[grants] ${unreadable} — nothing is written over it; every grant is refused by name until the next start reads it`); noteSettled(true); return; }
    const moves = movesOwed;
    if (moves > movesSaid) log(`[grants] ${moves} row(s) go by a conversation's new id in memory and are not on disk yet (${code}) — written with the next write that lands, else followed again at the next start`);
    movesSaid = Math.max(moves, movesSaid);
    takeBack([...open.keys()]); noteSettled(true);
  }
  /** THE NARROWER OF BEFORE AND AFTER stands for these rows, and is owed: at a failed write for every open one (the writer tells everybody who waits «no», whoever came after it was made among them), at a
   *  bound for the rows of the one who waited. AN ACT GOES BACK WHOLE (主开发 r17996): whoever gave more on one of these rows hears «not saved, it is as it was before», so what else that act gave goes with it, in this very step and not at a bound of
   *  its own, for a write that lands in between would leave it standing. A row whose members carry a mark goes back with the marks the disk has, or is marked anew by the one that marks; where that cannot be now, it holds no member */
  function takeBack(keys, air = null) {
    const changes = [];
    for (const k of keys) {
      const o = open.get(k); if (!o) continue;
      const { door, resource } = ofKey(k), m = markerOf(door), was = rows.get(k) || null, disk = least(k, o, air), v = judged(k, disk, was, o.note), back = () => (m.back && m.back(resource)) || null;
      if (!v.gives || (!v.takes && disk.was === was)) continue;
      // (of a row on its way, or lost on it, the members it is vouched for alone: any other one would be marked anew with them. One that no member is left in takes the number that memory has: it stands in the file of them, and no other row's landing waits for it)
      let next = v.takes ? v.row : disk === o || disk.had === undefined ? disk.was : disk.had, note = o.note || null, had = v.takes ? undefined : disk.had;
      if (!v.takes && disk === o) note = back();   // (the disk's own row again, and its number with it: the bytes on their way may hold the other one, and land)
      else if (o.was && m.lost && m.lost(resource)) { next = { ...o.was, except: (next || o.was).except }; note = back(); had = undefined; }   // (nobody is vouched for in the row the disk has: its members let nobody in, and stay there for the Save that decides them)
      else if (m.mark && next && next.to.length) { const r = m.mark(resource, next) || asMarked(resource, o, next, m, back); next = r.row; note = r.note; had = o.had && !r.undecided ? next : undefined; }
      changes.push({ k, door, resource, was, next, note, had });
    }
    if (!changes.length) return;
    const n = ++seq, at = now(), rest = new Set();
    for (const c of changes) {
      put(c.k, c.next); Object.assign(open.get(c.k), { seq: n, note: c.note });
      const left = { was: c.next, had: c.had === undefined ? vouched(c.k, c.next, c.note) : c.had };
      for (const a of asked) if (!a.taking && a.keys.has(c.k) && between(c.k, left, a.keys.get(c.k)).gives) { if (!a.back) for (const k of a.keys.keys()) rest.add(k); a.back = true; }   // (whoever asked for more than stands now, also one whose act took something from what was given a moment before)
      Object.assign(c, { by: open.get(c.k).by || 'user', why: 'not-landed' });
    }
    // …AND THE BOOK HAS IT AS WHAT IT IS, behind the line of what it takes back: nobody's act, but the storage's no (one line for each line that is taken back: `of`)
    const lay = [...(flying ? flying.lines : []), ...owedLines].filter((l) => !l.stays), from = new Map();
    for (const c of changes) for (const s of SAID.setsOf(c.was, c.next)) { const l = lay.filter((x) => x.line.sets.some((y) => y.k === s.k)).pop(), n1 = l ? l.line.n : 0; if (!from.has(n1)) from.set(n1, { ks: new Set(), sets: [] }); from.get(n1).ks.add(c.k); from.get(n1).sets.push(s); }
    for (const [of, x] of from) says({ sets: x.sets, by: WHO.hub('not-saved'), how: 'not-saved', of: of || null, at }, x.ks);
    log(`[grants] ${changes.length} row(s) of who may use what were not saved: what was given is taken back, what was taken away stays so and is written by itself`);
    hand(); changes.forEach((c) => tellOf(c, c.was));
    const more = [...rest].filter((k) => !keys.includes(k)); if (more.length) takeBack(more, air);
  }
  /** …and while the vault marks nothing (it was locked since): members that all stand as the disk has them keep the marks they have there, where nobody else is left out now (a mark is made over that list too). Else none of them
   *  could be told from a forged one: nobody has decided that row, and its members stay in it, letting nobody in, for the Save that does */
  function asMarked(resource, o, next, m, back) {
    const from = o.had || o.was, names = (l) => JSON.stringify(keysOf(l).sort()), as = new Map(((from && from.to) || []).map((e) => [m.says(e), e])), to = next.to.map((e) => as.get(m.says(e)));
    return from && names(from.except) === names(next.except) && to.every(Boolean) ? { row: { ...next, to }, note: back() } : { row: next, note: m.undecide(resource), undecided: true };
  }
  /** a line of the book, owed with the rows `ks` (src/server/trail.js make: who, and by which right, is asked there) */
  function says(act, ks, stays = false) { for (const line of book.make({ act: 'grant', ...act })) owedLines.push({ ks: new Set(ks), line, ...(stays ? { stays: true } : {}) }); }
  /** ONE write of one or more row changes `[{k, door, resource, next, by, at, why?, group?, note?, gone?}]`: memory, the mirror and the listeners at once, the file by the store writer, and ONE LINE OF THE BOOK in that very write.
   *  `carried`: rows from the lists of before this store (seed), nobody's giving here: they stay in memory and owed, and a next start carries them again. `say`: what the line says beside the rows: `by`, where it is a rule of the
   *  hub's that the word does not name, `under`, `how`, `more` sets */
  function land(changes, { carried = false, taking = false, say = {} } = {}) {
    const { more = [], ...said } = say, was = changes.map((c) => rows.get(c.k) || null), sets = file ? changes.flatMap((c, i) => [...SAID.setsOf(was[i], c.next), ...(c.gone || [])]).concat(more) : [], had = changes.map((c, i) => (file ? vouched(c.k, was[i], (open.get(c.k) || {}).note) : null)), act = { seq: ++seq, keys: new Map(), back: false, taking, hear };   // (keys: each row as this act left it; `taking`: a click that takes somebody out and asks for nothing else of the row, a Deny over an Allow on its way: what others were given there and is on no disk yet is not its own)
    changes.forEach((c, i) => {
      put(c.k, c.next); takenOff(c.k, was[i], c.next); if (!file) return;
      const o = open.get(c.k); if (carried && !o) { aside.set(c.k, act.seq); return; }
      const note = c.note || (o && o.note) || null;   // (a change with no mark of its own, a Task Group that is deleted: the members it leaves are the ones marked before it, and their number is not on disk yet)
      open.set(c.k, { was: o ? o.was : was[i], had: o ? o.had : had[i], seq: act.seq, note, by: carried && o ? o.by : c.by });
      act.keys.set(c.k, { was: c.next, had: vouched(c.k, c.next, note) });
    });
    if (!file) for (const c of changes) { const m = markerOf(c.door); if (m.landed) m.landed([{ door: c.door, resource: c.resource, note: c.note || null }]); }
    says({ sets, word: changes[0].by, at: changes[0].at, how: changes.some((c) => c.repaired) ? 'repaired' : changes[0].by === 'import' ? 'backup' : null, ...said }, changes.map((c) => c.k), carried);
    hand();
    if (file && !carried) noted(act);
    changes.forEach((c, i) => tellOf(c, was[i]));
    return { ok: true };
  }
  /** WHAT A PERSON TOOK ONE OFF, IT IS NOT PUT BACK ON by the next ask of leaveOutAlong: while what it is left out of is on its way that is asked for more than once, and in between the person may have taken it off a list again. Set there anew, or
   *  the row gone, it is as any other. (Kept as long as the hub runs: after a start the ask goes by the rows alone, the narrower) */
  const listOf = (r, f) => (r && Array.isArray(r[f]) ? r[f] : []), OFF = { except: (r) => listOf(r, 'except').filter((e) => e && e.kind === 'conversation').map((e) => e.key), blocks: (r) => listOf(r, 'blocks').map((x) => String(x && x.key).replace(/^agent:/, '')) };   // (a row that is repaired by this act may hold anything in their place)
  function takenOff(k, was, next) {
    if (!next) { for (const m of laidFor.values()) m.delete(k); return; }
    for (const list of Object.keys(OFF)) { const on = OFF[list](next); for (const x of new Set([...OFF[list](was), ...on])) { const m = laidFor.get(x); if (!m) continue; const off = (m.get(k) || []).filter((l) => l !== list); if (!on.includes(x)) off.push(list); if (off.length) m.set(k, off); else m.delete(k); } }
  }
  function noted(act) { if (note(act)) asked.add(act); }
  /** a change that finds memory as it asks, of a row that is not on the disk like that: «nothing to change» is not «landed» (主开发 r17625), so whoever asks hears of that landing. `note`: the number its marker gives the row with this
   *  ask goes to the disk behind it, not before it → what the answer says of it */
  function sameInTheAir(k, note = null, taking = false) {
    const o = open.get(k); if (!o) { if (aside.has(k)) noted({ seq: aside.get(k), keys: new Map(), back: false, hear }); return {}; }
    if (note) { Object.assign(o, { note, seq: ++seq }); hand(); }
    noted({ seq: o.seq, keys: new Map([[k, { was: rows.get(k) || null, had: vouched(k, rows.get(k) || null, o.note) }]]), back: false, taking, hear }); return { waits: true };
  }
  /** a door that looked into memory and finds nothing left to take away says so through this: whoever asks hears of that row's landing all the same */
  api.asItStands = (door, resource, { taking = false } = {}) => ({ ok: true, changed: false, ...sameInTheAir(keyOf(door, String(resource)), null, taking) });
  function tellOf(c, was) { if (c.next) sync.set(c.k, GM.publicRow(c.next)); else if (c.k in sync.data) sync.delete(c.k); else sync.version++; tell(c, was); }
  /** WHOEVER ASKED FOR `acts` HEARS WHAT STANDS OF THEM, once, inside the writer's own settle: `answer({ ok })`, or `{ ok: false, half, why }`: 'given' (what was given is not saved, nothing else was asked),
   *  'taken' (what was taken away stands and is written by itself), 'both'. The wait is the writer's own bound for a person (durable) */
  function hear(acts, answer, { press = false } = {}) {
    let over = false;
    const end = (ok) => {
      if (over) return; over = true;
      const on = ok ? flying : null;   // (it is answered in front of `wentOut`: what these bytes hold is on the disk)
      const lost = acts.filter((a) => a.back || (!ok && a.seq > landedSeq)), w = lost.length ? W().whyNotDurable(file) : null, air = w && w.why === 'queued' ? flying : null;   // (past the bound the bytes on their way may land yet; the ones of a failed write do not)
      for (const a of lost) if (!a.back && !a.taking && inIt(a, air, (k, y, x) => between(k, y, x).gives)) takeBack([...a.keys.keys()], air);
      for (const a of acts) asked.delete(a);
      const gives = lost.some((a) => a.back) || (!!unreadable && lost.length > 0), takes = !unreadable && lost.some((a) => !a.keys.size || inIt(a, air, (k, y, x, m) => between(k, y, x).takes && between(k, y, m).takes, on));
      answer(gives || takes ? { ok: false, half: gives && takes ? 'both' : gives ? 'given' : 'taken', why: (w && (w.code || w.why)) || null } : { ok: true });
    };
    if (unreadable) return end(false);
    try { W().durable(file, { answer: end, press }); } catch { end(false); }
  }
  /** does `test(k, y, x, m)` hold in a row of `a` that is not on the disk: `y` = a row the disk may have there, `x` = as the act left it, `m` = as memory has it now (a right taken away and given again before either was
   *  written is as the disk has it: there is nothing to tell of) */
  const inIt = (a, air, test, on = null) => [...a.keys].some(([k, x]) => { const o = open.get(k), its = on && on.rows.get(k); if (!o || (its && o.seq <= on.seq)) return false; const m = { was: rows.get(k) || null, had: vouched(k, rows.get(k) || null, o.note) }; return (its ? [its] : mayLie(k, o, air)).some((y) => test(k, y, x, m)); });
  api.hear = hear;
  /** a step that must not go before the grants are on disk: `fn` changes them → { value: what it answered, landed(): a promise of { ok, half?, why? } } (a request that runs it answers for itself, not `answerAfterLanding`) */
  api.answering = (fn, { own = false } = {}) => { const at = ACTS.getStore(), how = { press: !!(at && at.press) }, ctx = { acts: [], over: false }, value = ACTS.run(ctx, fn); ctx.over = true; return { value, none: !ctx.acts.length && (own || (!open.size && !aside.size)), landed: () => new Promise((r) => hearActs(ctx.acts.length || !(open.size || aside.size) ? ctx.acts : [{ seq, keys: new Map(), back: false, hear }], r, how)) }; };   // (nothing to change, and a row is still on its way: whatever was asked before; `own`: `fn` says by itself what it finds gone, asItStands, and no other row is waited for)
  /** the same, with the step itself: `fn` changes the grants and answers as this store does, `then(its answer)` is the step. A refusal is answered at once. Where nothing is on its way to the disk the step goes at once too,
   *  and its answer is answered as it is; else a promise: of the step's answer once all of it has landed, or of `not_written` with the words of what stands (`half`), and no step. `again`: the step takes away a thing whose name
   *  can come again (a web login, an agent's entry, an account), and `fn` takes its rows: what somebody was given there while that waited goes too, till `fn` finds nothing on its way */
  api.landing = (fn, then = (v) => v, how = {}) => {
    const a = api.answering(fn, how), v = a.value; if (!v || !v.ok) return v;
    return a.none ? then(v) : a.landed().then((r) => (r.ok ? (how.again ? api.landing(fn, then, { ...how, own: true }) : then(v)) : { ...v, ok: false, code: 'not_written', error: NOT_SAVED[r.half], half: r.half, grantHalf: r.half, why: r.why }));   // (`grantHalf`: the page's word, for a door that hands this answer on as it is)
  };
  /** `fn([{door, resource, note}])` after each write that landed: the rows that it carried */
  api.onLanded = (fn) => { landings.add(fn); return () => landings.delete(fn); };
  /** at a start, and in a suite: what is owed lands now, within the writer's bound → whether it is on disk */
  api.landNow = (waitedBy = 'grants.json') => { if (!file) return true; if (unreadable) return false; if (!W().pending(file)) return true; const r = W().flushSync([file], { waitedBy }); return !r.deferred && !unreadable && !(r.left || []).some((x) => x.file === file); };
  function tell(c, was) {
    for (const fn of listeners) { try { fn({ door: c.door, resource: c.resource, row: c.next ? copy(c.next) : null, was: was ? copy(was) : null, by: c.by, ...(c.why ? { why: c.why, ...(c.group ? { group: c.group } : {}) } : {}) }); } catch (e) { log(`[grants] a change listener threw: ${e && e.message}`); } }
  }
  /** The change one `{door, resource, to, except, removeExcept?}` asks for → `{ok:true, change|null (nothing to do), row, was}` |
   *  a refusal (lane held-except-doors: an exception `was` holds that `except` leaves out unnamed ⇒ `except_unnamed`). */
  /** r5809: a channel-api row's hour windows, each as one comparable text (its principal + the window as stored) */
  const windowsOfRow = (r) => ((r && Array.isArray(r.to)) ? r.to : []).flatMap((e) => (e && Array.isArray(e.windows) ? e.windows.map((w) => JSON.stringify([GM.principalKey(e), w])) : []));
  /** r5931 M5 / (f): a write ADDS a window when one of its windows is not a stored one (a new window, one stretched or moved); a write
   *  that only leaves windows out ENDS them (a prune, a revoke, access taken away) — ending never grants */
  /** r5982 (b): the STANDING windows (still live) a write leaves out — {conv, cls, until} each — so its writer's page can say the hour ended */
  const endedWindows = (was, row, t) => { const kept = new Set(windowsOfRow(row)); return ((was && Array.isArray(was.to)) ? was.to : []).flatMap((e) => (e && Array.isArray(e.windows) ? e.windows.filter((w) => Number(w.until) > t && !kept.has(JSON.stringify([GM.principalKey(e), w]))).map((w) => ({ conv: e.key, cls: w.cls, until: w.until })) : [])); };
  const addsWindow = (was, row) => { const stored = new Set(windowsOfRow(was)); return windowsOfRow(row).some((w) => !stored.has(w)); };
  function plan(door, resource, { to = [], except = [], removeExcept = [], removePlaces = [], rule = undefined, blocks = undefined, cleared = undefined, base = undefined } = {}, by, at, { named = true, windowDoor = false, judge = undefined, laid = false, goesOnAs = null } = {}) {   // lane lg-group-parents B-526c: + what a channel row carries (GM.rowFieldsOf)
    // row B-98ea lane A (主开发 r7041): the links that STAND, read AT THIS WRITE (never an earlier one) — CLOSED BY DEFAULT: no getter, a
    // getter that throws or answers nothing ⇒ no link stands ⇒ no peer entry is admitted (refused by name, as the release)
    const standingLinks = (() => { try { const l = typeof standingLinksOf === 'function' ? standingLinksOf() : null; return l instanceof Set || Array.isArray(l) ? l : []; } catch { return []; } })();
    let v = GM.validateWrite(door, resource, { to, except, rule, blocks, cleared }, { at, by, standingLinks });
    if (v.code === 'too_many') isFull({ door, resource });
    if (!v.ok) return v;
    const k = keyOf(door, v.row.resource);
    const was = rows.get(k) || null;
    // r5809 (lane bl-proposals): A WINDOW IS WRITTEN THROUGH ONE DOOR ONLY — a channel-api row that adds, stretches or moves an hour window
    // is refused unless its writer is the window door (src/server/channels-grants.js setApiWindow): the grants editor, a tier save, a
    // standing request, an agent's ask never write one. r5931 M5: a write that only ENDS windows (leaves them out) is any writer's
    if (door === 'channel-api' && !windowDoor && addsWindow(was, v.row)) return { ok: false, code: 'window_one_door', error: 'an hour window is written by its own door only (a card\'s «Allow for 1 hour», its revoke) — nothing was written' };
    // lane lg-group-parents: «仅本组» leaves by name only (GM.onlyCarried) — a write silent on the flag keeps it; a marked entry ⇒ only_unnamed
    const co = GM.onlyCarried(was, GM.placesCarried(was, to, removePlaces, door));   // (and row B-5418: a place in a team leaves it by its name only, too)
    if (co.refused) return { ok: false, code: 'only_unnamed', error: GM.ONLY_UNNAMED_WORDS, principal: co.refused };
    if (co.to !== to) { v = GM.validateWrite(door, resource, { to: co.to, except, rule, blocks, cleared }, { at, by, standingLinks }); if (!v.ok) return v; }
    if (base !== undefined) { const { ok, ...no } = GS.saveVerdict({ base, was, next: v.row, judge }); if (!ok) return { ok, ...no, error: OVER_WORDS[no.code] }; }   // row B-708a
    // lane held-except-doors r4 (主开发's acceptance of r3, MAJOR): a row this release cannot read (kept «judged as it is» at load)
    // holds NO exception a door could have shown (GM.publicRow publishes none for it) — so none can be named, and the Save
    // that replaces it is a REPAIR (the dialogs promise it: «save it again»). The writer accepts it and names what it drops
    // ITSELF, in its line of the book (how: `repaired`); never a refusal (r3 refused every repair except_unnamed, for ever)
    const nw = was ? GM.normRow(was) : null;
    const raw = nw && !nw.ok ? was : null;
    v.row = GM.marksAfter(goesOnAs || (laid && was ? { ...was, except } : was), v.row, { person: !goesOnAs && /^user\b/.test(by), by });   // row B-2484: which entries are the hub's own (`laid`: the vault's writer hands on the marks of the list it was given; `goesOnAs`: the row that goes on here under a new name, nobody's giving)
    const unnamed = named && !raw ? GM.exceptUnnamed(was, v.row.except, removeExcept) : null;
    if (unnamed) return { ok: false, code: 'except_unnamed', error: GM.EXCEPT_UNNAMED_WORDS, principal: unnamed };
    // lane lg-group-parents B-526c: a row that carries a rule's record or the agents' blocks is a row (never removed for empty
    // lists); a change of what it carries alone is a change
    const carried = (r) => (r ? { rule: r.rule, blocks: r.blocks, cleared: r.cleared } : {});
    const removing = !v.row.to.length && !v.row.except.length && !v.row.rule && !(v.row.blocks && v.row.blocks.length) && !v.row.cleared;   // r937 MUST 2: a row a removal emptied is KEPT (`cleared`)
    if (removing ? !was : (was && JSON.stringify({ to: was.to, except: was.except, ...carried(was) }) === JSON.stringify({ to: v.row.to, except: v.row.except, ...carried(v.row) }))) return { ok: true, change: null, k, row: was, was };
    // r5 (主开发's acceptance of r4, MINOR): WHAT A REPAIR DROPS = exactly the stored exceptions this write does NOT keep (by principal key, else by their raw shape), never a kept one. Whom this release can name goes by its key
    // (SAID.setsOf); of the others the book has the shape, the first 20, then «and N more»
    const shapeOf = (x) => { try { return JSON.stringify(x); } catch { return String(x); } };
    const pkSafe = (x) => { try { return GM.principalKey(x) || null; } catch { return null; } };
    const keptKeys = new Set(v.row.except.map(pkSafe).filter(Boolean)), keptShapes = new Set(v.row.except.map(shapeOf));
    const gone = raw ? (Array.isArray(raw.except) ? raw.except : []).filter((x) => { const pk = pkSafe(x); return !(pk && keptKeys.has(pk)) && !keptShapes.has(shapeOf(x)); }) : [];
    // r6 (主开发's acceptance of r5, 3): an `except` that is NOT a list (a newer release's shape) is dropped WHOLE — named as its
    // raw shape, bounded (≤ 200 characters) and with every secret-shaped value masked (src/secret-shapes.js)
    const notList = raw && raw.except !== undefined && !Array.isArray(raw.except);
    // r7–r9 (主开发's acceptance of r6 / r7 / r8): every string that a repair writes down goes through the ONE masker. A dropped entry
    // this release can name is written as its principal key, masked by value. Any other shape (an entry from a newer release, a
    // non-list `except`) is masked BOTH ways and the two unioned: (1) every raw string value and field name on its own — real
    // newlines, so the line rules fire (a PEM block, a .netrc «password …»; r8's JSON text held them as the two characters \n and
    // wrote both in clear) — and a value under a secret NAME masked whole; (2) the whole JSON text — the name rules over every pair.
    // An exception's own conversation key stays readable (r8 wrote «"key": «redacted»» — the record no longer said which
    // conversations it dropped): r10 — ONLY `key` inside an object whose `kind` is 'conversation' (r9 exempted key / id / principal /
    // kind at every depth, and its \u0001 name hid them from the whole-text pass too: a nested config `key` was written in clear).
    // A value that spells its newlines as the two characters \n (a PEM or a .netrc kept in a .env line or JSON-in-a-string) is
    // masked again with them read as newlines, in both passes — union (r9 and the base wrote it in clear: the line rules split on
    // real newlines only). No depth cutoff: a shape too deep for the walk is written as one masked word, never in clear
    const maskStr = (s) => { const a = redactSecrets(s).text; if (!/\\n/.test(a)) return a; const b = redactSecrets(a.replace(/\\r\\n|\\n/g, '\n')); return b.redacted ? b.text : a; };
    const maskShape = (x) => {
      try {
        const walk = (y) => (typeof y === 'string' ? maskStr(y) : Array.isArray(y) ? y.map(walk) : y && typeof y === 'object' ? Object.fromEntries(Object.entries(y).map(([f, z]) => (f === 'key' && y.kind === 'conversation' ? ['\u0001key', walk(z)] : [maskStr(f), secretName(f) ? REDACTED : walk(z)]))) : y);
        return maskStr(JSON.stringify(walk(x))).replace(/"\\u0001key":/g, '"key":');
      } catch { return `${REDACTED} (a shape too deep to read)`; }
    };
    const nameOf = (x) => { const pk = pkSafe(x); return pk ? redactSecrets(pk).text : maskShape(x); }, odd = gone.filter((x) => !GM.bareOf(x));
    const dropped = notList ? [`(not a list) ${maskShape(raw.except).slice(0, 200)}`] : [...odd.slice(0, 20).map((x) => nameOf(x).slice(0, 120)), ...(odd.length > 20 ? [`and ${odd.length - 20} more`] : [])];
    return { ok: true, row: removing ? null : v.row, was, change: { k, door, resource: v.row.resource, next: removing ? null : v.row, by, at, ...(raw ? { repaired: true, gone: dropped.map((x) => ({ k: SAID.trailKeys.except(door, v.row.resource, `(unread) ${x.replace(/\|/g, '¦')}`), from: true, to: null })) } : {}) } };
  }

  /**
   * THE ONE WRITER: the row of (door, resource) becomes `{to, except}`. An empty `to` with no `except` REMOVES the row
   * (no row = nobody — the same answer, one shape on disk). `removeExcept` names each stored exception the write takes away
   * (lane held-except-doors — one left out unnamed ⇒ `except_unnamed`, nothing written). `by` = who wrote it ('user' — a cookie route — or
   * 'migration', or an agent's conversation key for a door an agent may write, e.g. a window it opened itself).
   * `base` in the lists (row B-708a): the stamp the saving page was given with the row, null where it says none; `judge`: the door's own, where its entries carry a setting that is more or less.
   * → `{ok:true, row, changed, was}` | `{ok:false, code, error}`.
   */
  api.set = (door, resource, lists = {}, by = 'user', { windowDoor = false, judge = undefined, note = null, carried = false, taking = false, laid = false } = {}) => {   // windowDoor: the hour window's own door alone (r5809); note: what the marker of this door keeps beside the row (marksOf); carried: a start's step that writes a row in another form, nobody's giving (as `seed`): never taken back, the step asks `landNow` before it says done; taking: a click that only takes somebody out (land)
    if (owed) return owedRefusal();   // r12339
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const p = plan(door, resource, lists, String(by || 'user'), now(), { windowDoor: windowDoor === true, judge, laid: laid === true });
    if (!p.ok) return p;
    if (!p.change) return { ok: true, row: p.row ? copy(p.row) : null, changed: false, was: p.was ? copy(p.was) : null, ...sameInTheAir(p.k, note, taking) };   // `waits`: that row is not on the disk yet
    const ended = door === 'channel-api' ? endedWindows(p.was, p.row, now()) : [];   // r5982 (b): a write that ENDS a standing hour names it
    land([{ ...p.change, note }], { carried, taking });
    return { ok: true, row: p.row ? copy(p.row) : null, changed: true, was: p.was ? copy(p.was) : null, ...(ended.length ? { endedWindows: ended } : {}) };
  };
  /** Several rows in ONE write (all or nothing — a machine's two lists, a channel grain's access + watch): each
   *  `{door, resource, to, except, removeExcept?}`. → `{ok:true, changed:[{door, resource}]}` | the first refusal (nothing written). */
  api.setMany = (list, by = 'user') => many(list, by);
  /** A ROW GOES ON UNDER ANOTHER RESOURCE'S NAME (a window that is started again has a new id, and its share is the same one): nobody's giving. What the disk has of it, what is on its way there and what is waited for go
   *  along, as at a changed id (moveAll): a write that fails takes back what somebody gave there a moment before, and nothing else. Both names are owed. Over a name that has a row, or had one a moment ago, it is a change like any other */
  api.goesOn = (door, from, to, by = 'user') => {
    const a = keyOf(door, String(from)), b = keyOf(door, String(to)), r = rows.get(a), free = !owed && !unreadable && a !== b && ![rows, open, doubt].some((m) => m.has(b)); if (!r) return { ok: true, changed: [] };
    const under = [...(r.to || []).map((e) => SAID.trailKeys.grant(door, String(from), GM.principalKey(e))), ...(r.except || []).map((e) => SAID.trailKeys.except(door, String(from), GM.principalKey(e)))], list = [{ door, resource: String(to), to: r.to, except: r.except || [] }, { door, resource: String(from), to: [], except: [], removePlaces: true, removeExcept: r.except || [] }], p = free ? plan(door, list[0].resource, list[0], String(by), now()) : null, goes = !!(p && p.ok && p.change);
    if (goes) {
      const as = (x) => { for (const f of ['was', 'had']) if (x[f]) x[f] = { ...x[f], resource: String(to) }; };
      for (const m of [open, doubt, ...(flying ? [flying.rows] : []), ...[...asked].map((x) => x.keys)]) { const x = m.get(a); if (!x) continue; [x].flat().forEach(as); m.delete(a); m.set(b, x); }
      for (const m of laidFor.values()) if (m.has(a)) { m.set(b, m.get(a)); m.delete(a); }   // (and who was taken off it since a window left it: a person's word, still)
    }
    return many(list, by, { carried: goes, say: { under }, goesOnAs: goes ? r : null });
  };
  function many(list, by, { carried = false, goesOnAs = null, say = {} } = {}) {
    if (owed) return owedRefusal();   // r12339
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const at = now(), changes = [], seen = new Set();
    for (const it of Array.isArray(list) ? list : []) {
      const p = plan(it && it.door, it && it.resource, it || {}, String(by || 'user'), at, { goesOnAs: it === list[0] ? goesOnAs : null });
      if (!p.ok) return { ...p, door: it && it.door, resource: it && it.resource };
      if (!p.change) { sameInTheAir(p.k); continue; }
      if (seen.has(p.change.k)) return { ok: false, code: 'bad_row', error: `${it.door} ${String(it.resource).slice(0, 80)} is written twice in one change` };
      seen.add(p.change.k); changes.push(p.change);
    }
    if (!changes.length) return { ok: true, changed: [] };
    land(changes, { carried, say });
    return { ok: true, changed: changes.map(rowOf) };
  }
  /** Remove the row of (door, resource) — nobody. → `{ok:true, changed, was}` | a refusal. */
  api.remove = (door, resource, by = 'user', { note = null } = {}) => {
    if (owed) return owedRefusal();   // r12339
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    if (!GM.DOORS.includes(door)) return { ok: false, code: 'unknown_door', error: `no door "${String(door).slice(0, 40)}"` };
    const p = plan(door, resource, { to: [], except: [], removePlaces: true }, String(by || 'user'), now(), { named: false });   // the resource is gone: the call names the whole row
    if (!p.ok) return p;
    if (!p.change) return { ok: true, changed: false, was: null, ...sameInTheAir(p.k, note) };
    land([{ ...p.change, note }]);
    return { ok: true, changed: true, was: p.was ? copy(p.was) : null };
  };
  /** Rows the MIGRATION carries over: only resources that hold no row yet (a row the owner already wrote wins). Row B-f2a0: the lists they come from name a conversation by the id it had
   *  before any change that stands in the list of them, whatever this store has followed by now (that step may have failed at the starts before this one): each row follows all of them here.
   *  They are ON DISK when this answers (a start's step, stamped as done behind it): where they are not, it throws, the rows stay in memory and owed, and the step runs again at the next start.
   *  `whole`: these are all there are (none was refused): with them stands that nothing is left to carry (r20215) */
  api.seed = (list, by = 'migration', { whole = false } = {}) => {
    const since = ids ? ids.all() : { changes: [], short: null }, asNow = (r) => since.changes.reduce((row, c) => GM.moveConversationKey(row, c.from, c.to, { forkWaits: c.forkWaits }).row, r);
    const all = (Array.isArray(list) ? list : []).map(asNow);
    const fresh = all.filter((r) => r && !rows.has(keyOf(r.door, String(r.resource))));
    if (fresh.length && since.short) log(`[grants] ${fresh.length} row(s) carried in go by the changes of a conversation's id that are known now, and those are not all there were: a row that names an id of before one of the others stays as it is — ${since.short}`);
    const had = carriedIn; if (fresh.length) carriedIn = whole || had === true ? true : new Set([...(had || []), ...all.filter(Boolean).map((r) => keyOf(r.door, String(r.resource)))]);
    const w = many(fresh.map((r) => ({ door: r.door, resource: r.resource, to: r.to || [], except: r.except || [] })), by, { carried: true });
    if (!w.ok) { carriedIn = had; throw new Error(`${w.door || ''} ${String(w.resource || '').slice(0, 80)}: ${w.error}`.trim()); }
    if (w.changed.length && !api.landNow('grants.json, the lists from before this store')) throw new Error(`the ${w.changed.length} grant row(s) carried over are in memory and not on disk yet`);
    return { added: w.changed.length, kept: all.length - fresh.length };
  };
  /** r20215: was this row carried in from the lists of before this store? It may be gone since: then a person took it away */
  api.wasCarried = (door, resource) => carriedIn === true || !!(carriedIn && carriedIn.has(keyOf(door, String(resource))));
  /** Is data/grants.json on disk? (The boot's rollback check — verify F2: a store deleted after the migration ran.) */
  api.onDisk = () => !!file && fs.existsSync(file);
  /** The migration's first run leaves a store on disk even when it carried nothing (a fresh instance), so a LATER boot that
   *  finds none knows it was deleted — never silence. Writes the empty document only when no file is there and the
   *  store is readable; never a row, never a line of the book. → whether it wrote. */
  api.ensureFile = () => {
    if (!file || unreadable || api.onDisk()) return false;
    wanted = true; hand(); if (api.landNow('grants.json, made at the first start') && api.onDisk()) return true;
    log('[grants] grants.json not created: it is not on disk yet'); return false;
  };
  /** row B-9bf6 (主开发 r11333 J1, J6): a conversation's grants go with it when THIS hub changed its id — every entry of every row
   *  that names `from` names `to`, at every door, in ONE write (all or nothing). → {ok:true, moved:[{door, resource}]} | a
   *  refusal (nothing moved). A row this release cannot read is never touched. `forkWaits`: grant-model moveConversationKey's.
   *  `only` = { door, resource }: that row alone (a right given under the earlier name of a conversation: src/server/sign-in-notice.js) */
  api.moveConversation = (from, to, by = 'id-change', { forkWaits = false, only = null } = {}) => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was moved` };
    const m = moveAll(from, to, by, forkWaits, only && keyOf(only.door, String(only.resource))); if (!only && owedGoesOn(from, to)) waitsDue = true;
    if (m.changes.length || waitsDue) hand();
    for (const [c, was] of m.told) tellOf(c, was);
    return { ok: true, moved: m.changes.map(rowOf), left: m.left };
  };
  /** row B-5418: A CHAT OF A TEAM WAS CLEARED, and the shares of `team` that name `from` name `to` from now on, every door in one step, by the PURE rule GM.moveShares. A MOVE, as a changed id is one, and nobody's giving: written as a right given beside one taken,
   *  a write that fails would leave neither (takeBack). In memory they are right at once, and they go to the disk with this write or the next one; the team's record owes them till that is told (src/server/team-gives.js followOver), and says it again after a start.
   *  → {ok:true, moved:[{door, resource}]} | a refusal (nothing moved) */
  api.moveShares = (team, from, to, by = 'team') => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was moved` };
    const m = moveAll(from, to, by, false, null, (r) => GM.moveShares(r, String(team), String(from), String(to))); if (m.changes.length) hand();
    for (const [c, was] of m.told) tellOf(c, was);
    return { ok: true, moved: m.changes.map(rowOf) };
  };
  /** the rows go by the new id in memory, and with them every row that is kept aside till a write lands (what the disk has, what is on its way): the disk's own bytes and the list of the changes say the same. `as`: the rule by which a row does (a cleared chat's shares), else the one of a conversation's id */
  function moveAll(from, to, by, forkWaits, only = null, as = null) {
    const goes = as || ((r) => GM.moveConversationKey(r, from, to, { forkWaits })), m = movesOf(from, to, by, goes, only), its = (k) => !only || (k === only && m.changes.length > 0), told = m.changes.map((c) => [c, rows.get(c.k) || null]), n = ++seq, on = (r) => (r && GM.normRow(r).ok ? goes(r).row : r);
    // (a changed id is ONE line of the book, `renamed`, whoever hears of it first: none of these rows. A cleared chat goes on as another conversation: each of its shares ends, and the next one's begins)
    for (const [c, was] of told) { put(c.k, c.next); if (!file) continue; aside.set(c.k, n); if (as) says({ sets: SAID.setsOf(was, c.next), by: WHO.hub('clear'), under: SAID.setsOf(was, c.next).filter((x) => x.to === null).map((x) => x.k), at: c.at }, [c.k], true); else if (!only) movesOwed++; }
    for (const [k, x] of [...open, ...(flying ? flying.rows : []), ...[...doubt].flatMap(([k, l]) => l.map((x) => [k, x])), ...[...asked].flatMap((a) => [...a.keys])]) if (its(k)) Object.assign(x, { was: on(x.was), had: on(x.had) });
    return { ...m, told };
  }
  const rowOf = (c) => ({ door: c.door, resource: c.resource });
  /** row B-0848: what is still owed to another (`waits`) goes by whichever name a row has now → did one change */
  function owedGoesOn(from, to) { let any = false; for (const w of waits.values()) if (w.from.includes(String(from)) && !w.from.includes(String(to))) { w.from.push(String(to)); any = true; } return any; }
  function movesOf(from, to, by, goes, only = null) {
    const at = now(), changes = [], left = [];
    for (const [k, r] of rows) {
      if ((only && k !== only) || !GM.normRow(r).ok) continue;
      const m = goes(r);
      if (m.left) left.push({ door: r.door, resource: r.resource });   // r11397 a: K5 left it as it is — the follower says so once
      if (m.moved) changes.push({ k, next: m.row, at, by: String(by), door: r.door, resource: r.resource });
    }
    return { changes, left };
  }
  /** row B-f2a0 (主开发 r17366): THE ROWS FOLLOW EVERY CHANGE OF A CONVERSATION'S ID that they have not followed yet (src/server/id-changes-store.js), here behind the one read of a life and at each change.
   *  An id has changed whatever the disk says, so the rows are right in memory at once: a move is no grant that somebody asks for and could be refused. They go to disk with their number (one snapshot:
   *  bytesNow), in this write or in the next one. A hub that ends before that follows again at its next start.
   *  → { ok: true } (right in memory; a write that failed is said as it fails) | { ok: false, code }: not followed yet (`store_unreadable`: this store reads once a life, the next start follows; `store_owed`: as that settles) */
  const followAndSay = () => { api.followIds(); };
  const ids = idChanges && file ? idChanges.keeper('the grants', followAndSay, { loses: true }) : null;
  api.followIds = () => {
    if (!ids) return { ok: false, code: 'no_list' };
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was moved` };
    const told = [];
    const r = ids.follow(place, (c) => {
      const m = moveAll(c.from, c.to, 'id-change', c.forkWaits), owes = owedGoesOn(c.from, c.to); if (owes) waitsDue = true;
      told.push(...m.told);
      return { ok: true, moved: m.changes.map(rowOf), left: m.left, some: m.changes.length > 0 || owes };
    });
    // the number is written at every change, as in the other stores, also where no grant names the conversation. Where there is no file, and nothing to put in one, none is made (bytesNow).
    // What the disk refuses goes with the next write; till then the list remembers them where their file stands, for the next start.
    // (No file is a store that has followed all there is: remembered further back, it would have a grant that an older version makes there go along with a change of long before it)
    if (r.save && !rows.size && !api.onDisk()) ids.landed(place); else if (r.save) hand();
    for (const [x, was] of told) tellOf(x, was);
    return { ok: true };
  };
  /** row B-0848 (主开发 r17371): A PERSON'S NARROWER WORD GOES ALONG with the next conversation of a clear or of a branch made in a window: `to` is
   *  left out wherever `from` (one name or several) is, by the PURE rule GM.leaveOutAlong; no grant goes with it. Asked BEFORE `to` answers at any
   *  door (src/server/window-standing.js adopt), so a refusal keeps that window nobody. The rows in ONE landed write; one whose members the vault
   *  marks is written by the vault's own writer (`markedBy`), after them. Asked again it adds what is still wanting, and nothing twice.
   *  One that is refused WAITS IN THIS FILE under the name it is owed to (`waits`), for the window it was begun in may be gone and the hub started
   *  again before it can be written: a start of that conversation asks (`leftOutWaits`), and the write that lands takes it out.
   *  Where a name of `from` is itself owed something, what it is owed for counts too. A row that takes no more, or that its marker refuses, keeps none of the others back.
   *  TRUE IS SAID FOR WHAT IS ON THE DISK (主开发 r17625): «nothing to change» in memory is not that, so while a row that holds such a no is on its way (this ask's own, an earlier ask's, a person's act of a moment
   *  ago) the answer is `not_landed`: whoever asks holds nobody till then, it waits in `waits` as a refused one does, and the landing asks again by itself (wentOut, then `onLanded`).
   *  → {ok:true, added:[{door, resource}]} | a refusal (`full`, of a full list: which one, {door, resource, left: the one of `from` who stands on it}; `added` beside `not_landed`) */
  const WAITS_MAX = 2000;
  const marker = (door, more) => markers.set(door, { ...markerOf(door), ...more });
  /** who writes a row of `door` when a name is left out along (its members carry a mark): `write(resource, except, {by})` */
  api.markedBy = (door, write, shut = null) => { marker(door, { write, shut }); };   // (`shut()`: the code its writer refuses every write with now, or null)
  /** the same one's words for what a write did not carry to the disk (src/server/vault-use-grants.js): `entry` / `says` (GM.narrower), `mark(resource, row)` → { row, note } | null (it cannot now), `back(resource)` → the row's note (`back: true`), `undecide(resource)` → the note of a row that nobody has decided:
   *  the row is the disk's again, with its marks, `lost(resource)` → the row on the disk is one whose marks were lost: it holds nobody till a Save decides it, `vouched(resource, row, disk)` → the row by its members whose mark holds (`disk`: by the numbers the disk has) | null | undefined (it cannot tell now), `landed([{resource, note}])`: these rows are on disk, each with the `note` it was set with */
  api.marksOf = (door, words) => { marker(door, words); };
  /** (a file that could not be read is never written over, and one that is not there is not made: whether it is missing is asked by a step of every start, server/migrations.js grantsStoreBoot. What waits
   *  is in memory then, and goes into the file as that step is done, or with the next row that is written: `waitsDue`) */
  function saveWaits() { waitsDue = true; if (!unreadable && !owed) hand(); }
  /** does a row that leaves one of `names` out, as memory has it, as the disk has it, or as it is on its way between them, wait for the disk */
  const inTheAir = (names) => [...open].some(([k, o]) => [rows.get(k), ...lying(k, o, flying).map((x) => x.was)].some((r) => !!r && GM.normRow(r).ok && GM.leaveOutAlong(r, names, 'the-next-one').added > 0));
  api.leftOutWaits = (to) => { const w = waits.get(String(to)); return w ? { from: w.from.slice(), by: w.by, code: w.code || null, ...(w.on ? { on: w.on } : {}) } : null; };
  /** settles as soon as `leaveOutAlong` answers something else for `to` than «not landed», or the write failed (at once where nothing is on its way): ask it again then */
  api.leftOutLanding = (to) => new Promise((done) => { noteWaits.add({ to: String(to), done }); noteSettled(!open.size); });
  /** every conversation something is still owed to */
  api.leftOutOwed = () => [...waits.keys()];
  /** …written now where it can be (src/server/vault-use-grants.js setRow) */
  api.payLeftOut = () => { for (const w of [...waits.values()]) api.leaveOutAlong(w.from, w.to, w.by, w); };
  /** is one of `names` left out of anything, or owed it → true also where nobody can read that now (a Restart asks: src/server/window-standing.js begins) */
  api.leavesOut = (names) => !!(owed || unreadable) || names.some((n) => waits.has(String(n))) || inTheAir(names) || [...rows.values()].some((r) => GM.normRow(r).ok && GM.leaveOutAlong(r, names, 'the-next-one').added > 0);
  /** COULD that be written now for a window that is to begin in the place of `instead` → true | the code it would be refused with; nothing is written (a Restart asks before it ends anything, row B-9a0f). A write that fails on the disk is not foreseen */
  api.leftOutCould = (from, instead = '') => {
    if (owed || unreadable) return owed ? 'store_owed' : 'store_unreadable';
    const names = from.map(String).flatMap((n) => [n, ...(waits.get(n) || { from: [] }).from]);
    for (const r of rows.values()) { const m = GM.normRow(r).ok ? GM.leaveOutAlong(r, names, 'webui:the-next-one', [], { window: true, instead }) : { added: 0 }, { shut } = markerOf(r.door), no = !m.added ? null : m.full ? 'too_many' : m.marked && shut ? shut() : null; if (no) return no; }
    return true;
  };
  /** …nothing is owed to `to` any more: the start it was for did not come about (row B-9a0f) */
  api.leftOutLetGo = (to) => { if (waits.delete(String(to))) saveWaits(); };
  api.leaveOutAlong = (from, to, by = 'window-went-on', { here = '', on = '', window = false, instead = '', whole = false } = {}) => {   // (here: the program `to` began in on this machine, row B-2484, GM.leaveOutAlong · window, instead: a window's own name, and the one `to` stands in the place of, row B-9a0f, there too; whole: leaveOutNow · on: the paired machine it began on, row B-8656: a start that names no conversation waits for what is owed on its own machine alone, window-standing.js typedHeld)
    if (!laidFor.has(String(to))) { laidFor.set(String(to), new Map()); if (laidFor.size > WAITS_MAX) laidFor.delete(laidFor.keys().next().value); }
    let freed = false; for (const w of waits.values()) if (w.instead === String(to)) { delete w.instead; freed = true; }   // (a window's name that is asked for is somebody again, row B-9a0f: its machine opened a new program. What still waits for the conversation before goes beside it then, not in its place)
    const was = waits.get(String(to)), own = (Array.isArray(from) ? from : [from]).map(String), names = [...new Set([...own, ...own.flatMap((n) => (waits.get(n) || { from: [] }).from), ...(was ? was.from : [])])], local = here || (was && was.here) || '', there = on || (was && was.on) || '', byWindow = window === true || !!(was && was.window), place = instead || (was && was.instead) || '', r = ACTS.run(null, () => leaveOutNow(names, to, by, local, byWindow, place, whole));   // (no act of the request it runs in: a window's own look writes this, an unlock, a landing. Whoever asks there is answered for what they asked)
    const news = r.ok ? !!was : !was || was.from.length !== names.length || was.code !== r.code;
    if (news) {
      if (r.ok) waits.delete(String(to)); else waits.set(String(to), { to: String(to), from: names, by: String(by), at: was ? was.at : now(), code: r.code, ...(local ? { here: local } : {}), ...(there ? { on: there } : {}), ...(byWindow ? { window: true } : {}), ...(place ? { instead: place } : {}) });
      if (waits.size > WAITS_MAX) { const [first] = waits.keys(); waits.delete(first); log(`[grants] more than ${WAITS_MAX} conversations wait to be left out: the oldest is let go`); }
    }
    const over = !!place && (r.ok || r.code === 'marks_undecided') && waits.delete(place); if (place) laidFor.delete(place);   // (what was owed to the name it stands in the place of is owed to this one now: `names`. Nobody took that name off a list: `takenOff` is a person's word)
    if (news || over || freed) saveWaits();
    return r;
  };
  /** would the list be longer than one may be if the write that is on its way failed: whom either row leaves out stays left out then (GM.narrower), and a row with a longer list lets nobody in (row B-2484: room is made in a full list, and taken at once) */
  const tooLongBack = (k, next) => { const o = open.get(k); return !!o && Object.keys(OFF).some((f) => new Set([...lying(k, o, flying).map((x) => x.was), next].flatMap((r) => listOf(r, f).map((e) => (f === 'blocks' ? String(e && e.key) : GM.principalKey(e))))).size > GM.LIST_MAX); };
  /** `whole` (row B-9a0f): `to` is the name of a window that does not begin where this is refused, so it is all of it or nothing: a list that takes it is not written while another refuses it, and the ended window's name stays on both */
  const leaveOutNow = (from, to, by, here, window = false, instead = '', whole = false) => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was written` };
    const at = now(), changes = [], marked = [], under = [], taken = laidFor.get(String(to)) || new Map(); let no = null, undecided = null;
    /** (the persons' words it goes by: whom of `from` that row leaves out) */
    const leans = (r) => { for (const f of from) { if (listOf(r, 'except').some((e) => e && e.kind === 'conversation' && e.key === String(f))) under.push(SAID.trailKeys.except(r.door, r.resource, `conversation:${f}`)); if (listOf(r, 'blocks').some((b) => b && b.key === `agent:${f}`)) under.push(SAID.trailKeys.block(r.door, r.resource, `agent:${f}`)); } }, say = { by: WHO.hub('left-out-along') };
    for (const [k, r] of rows) {
      if (!GM.normRow(r).ok) continue;   // (it lets nobody in as it stands)
      const m = GM.leaveOutAlong(r, from, to, taken.get(k), { here, window, instead }); if (!m.added) continue;
      if (m.full) { const row = redactSecrets(String(r.resource)).text; no ||= { ok: false, code: 'too_many', full: { door: r.door, resource: r.resource, left: m.left }, error: `the row ${r.door} ${row} takes no further entry — it was not written` }; continue; }
      if (tooLongBack(k, m.row)) { no ||= { ok: false, code: 'not_landed', error: 'a change of that list is on its way to the disk, and both together are more than it takes: asked again as it lands' }; continue; }
      leans(r);
      if (m.marked) marked.push({ door: r.door, resource: r.resource, except: m.row.except, removeExcept: m.instead ? [`conversation:${instead}`] : [] });
      else changes.push({ k, next: m.row, at, by: String(by), door: r.door, resource: r.resource });
    }
    if (changes.length && !whole) land(changes, { say: { ...say, under } });
    for (const { door, resource, except, removeExcept } of marked) {
      if (whole && no) break;
      const { write } = markerOf(door), v = write ? WHO.as(WHO.hub('left-out-along'), () => TRAIL.saying({ under: under.filter((x) => x.startsWith(`except|${door}|${resource}|`)) }, () => write(resource, except, { by, removeExcept }))) : null;
      if (v && v.ok) continue;
      const r = { ok: false, code: (v && v.code) || 'not_written', error: (v && v.error) || `nobody here marks a row of ${door} — it was not written` }; if (r.code === 'marks_undecided') undecided ||= r; else no ||= r;
    }
    if (no && no.full) isFull(no.full);
    if (changes.length && whole && !no) land(changes, { say: { ...say, under } });
    if (no) return no;   // (undecided, below: a vault row whose marks were lost hands nothing out until a person's Save decides it: whoever asks holds nobody for that one alone, and the Save pays it)
    const added = [...changes, ...marked].map(rowOf);
    return inTheAir([...from, String(to)]) ? { ok: false, code: 'not_landed', added, error: 'what it is left out of is on its way to the disk: asked again as it lands' } : undecided || { ok: true, added };
  };
  /** row B-2484 (主开发 r17759): WHAT ONLY THE HUB ADDED GOES AGAIN ONCE ITS CONVERSATION CANNOT COME BACK, for a list takes no more than LIST_MAX and one is added with each clear, branch and tick. Which entries those are says their mark (GM.laidIn):
   *  → [{ key: the conversation, program: whose it is, looked: its first look that found it gone (0: none yet), rows: how many }], the one with the oldest look first */
  api.laidOnes = ({ only = null } = {}) => {
    const by = new Map();
    for (const [k, r] of rows) { if (only && k !== keyOf(only.door, String(only.resource))) continue; for (const x of GM.laidIn(r)) { const k1 = `${x.program}:${x.key}`, o = by.get(k1); if (o) { o.rows++; o.looked = o.looked && x.looked ? Math.min(o.looked, x.looked) : o.looked || x.looked; } else by.set(k1, { key: x.key, program: x.program, looked: x.looked, rows: 1 }); } }
    return [...by.values()].sort((a, b) => (a.looked || Infinity) - (b.looked || Infinity));
  };
  /** …AFTER A LOOK (src/server/gone-entries.js): `gone(key, program)` = true · false · null, as GM.afterLook takes it, over every row or the `only` one, in one write. It is nobody's act: no request that runs meanwhile answers for it, and `by` says so. A row
   *  whose members the vault marks is written by the vault's own writer; where that cannot be now it stays as it is, for the next look → { ok: true, gone, looked, back, grants: [resource]: the grants of a key that go whole, the engine's to take } | a refusal */
  api.afterLook = (gone, { only = null, by = 'ended:gone' } = {}) => ACTS.run(null, () => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was written` };
    const at = now(), changes = [], out = { ok: true, gone: 0, looked: 0, back: 0, grants: [] };
    for (const [k, r] of rows) {
      if (only && k !== keyOf(only.door, String(only.resource))) continue;
      if (!GM.normRow(r).ok) continue;
      const m = GM.afterLook(r, gone, at); if (m.whole) out.grants.push(r.resource); if (m.row === r) continue;
      const { write } = markerOf(r.door), keys = new Set(keysOf(m.row.except));
      if (m.gone && write && (r.to || []).length) {
        let v = null; try { v = write(r.resource, m.row.except, { by, removeExcept: keysOf(r.except).filter((x) => !keys.has(x)) }); } catch (e) { log(`[grants] a row of ${r.door} was not looked through (${(e && e.code) || 'an error'}): it stands as it is`); }
        if (!v || !v.ok) continue;   // (the other rows are looked through all the same)
      }
      else {
        const n = m.row, stands = n.to.length || n.except.length || n.rule || n.blocks || n.cleared;
        changes.push({ k, next: stands ? n : null, at, by, door: r.door, resource: r.resource });   // (a look that only marks one decides nothing: no line)
      }
      out.gone += m.gone; out.looked += m.looked; out.back += m.back;
    }
    if (changes.length) land(changes);
    return out;
  });
  /** `fn({ door, resource })` where a list takes no further entry (a write, leaveOutAlong; `isFull`: a door that counted by itself says so): what is the hub's own in it may be looked at now, before the day's look */
  api.onFullList = (fn) => { onFull = fn; };
  let onFull = null;
  const isFull = api.isFull = ({ door, resource }) => { if (onFull) try { onFull({ door, resource }); } catch (e) { log(`[grants] who listens for a full list threw (${(e && (e.code || e.name)) || 'an error'})`); } };
  /** row B-96a4 (主开发 r15843 / r15860): what names this Task Group — `to` = the rows it was given (its own visibility row, keyed by it, is
   *  no right of its own and is not among them; `only: true` = its entry says «this group only»: no child group has it from here), `except` =
   *  the rows that leave it out. → {ok:true, to:[{door, resource, only?}], except:[{door, resource}]} | a refusal */
  api.groupHolds = (id) => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const out = { ok: true, to: [], except: [] }, p = { kind: 'group', id: String(id) };
    for (const r of rows.values()) {
      const n = GM.names(r, p), own = r.door === 'group-visibility' && r.resource === p.id;
      if (n.to && !own) out.to.push({ door: r.door, resource: r.resource, ...(r.to.every((e) => !(e.kind === 'group' && e.id === p.id) || e.only === true) ? { only: true } : {}) });
      if (n.except && !own) out.except.push({ door: r.door, resource: r.resource });
    }
    return out;
  };
  /** row B-96a4: A DELETED TASK GROUP LEAVES THE ROWS, one `side` a call ('to' with its own visibility row, then 'except' — the order is the
   *  delete's: src/task-groups.js _removeNow), every door in ONE write (all or nothing), by the PURE rule GM.withoutGroup. Each row
   *  that changed has its broadcast and its listeners' call (marked `why: 'group-deleted'`), and all of them one line of the book, how: that very word. A row this release cannot
   *  read is never touched: it admits nobody. → {ok:true, changed:[{door, resource}], kept:[{door, resource}]} | a refusal (nothing written) */
  api.dropGroup = (id, side, by = 'user') => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const goneUse = (res) => { const u = rows.get(keyOf('automation-key-use', res)); if (!u) return false; const x = GM.withoutGroup(u, id, 'to', { at }); return !!x.gone && !x.row; };
    const at = now(), changes = [], kept = [], WHY = 'group-deleted', word = String(by || 'user');
    for (const [k, r] of rows) {
      const w = GM.withoutGroup(r, id, side, { at });
      if (w.kept) kept.push({ door: r.door, resource: r.resource });
      // an automation key's grant that goes takes its reach row with it, as the grant's own ✕ does (automation-engine dropRows)
      if (r.door === 'automation-key-reach' && side === 'to' && goneUse(r.resource)) { w.gone = w.gone || 1; w.row = null; }
      if (!w.gone) continue;
      changes.push({ k, next: w.row, at, by: word, door: r.door, resource: r.resource, why: WHY, group: String(id) });
    }
    // (a row that leaves the group out and is marked by the vault stays as it is: the line says that it was looked at, from = to)
    const more = kept.map((x) => ({ k: SAID.trailKeys.except(x.door, x.resource, `group:${String(id)}`), from: true, to: true }));
    if (changes.length) land(changes, { say: { how: WHY, more } }); else if (more.length && file) book.note({ act: 'grant', sets: more, word, how: WHY, at });
    return { ok: true, changed: changes.map(rowOf), kept };
  };
  /** row B-5418: WHOEVER IS TAKEN OUT OF A TEAM leaves its shares behind (`keys`: conversations, or what says them for a door), every door in ONE write, by the PURE rule GM.withoutShares; each row that changed has its broadcast, its place in the one line of the book and its
   *  listeners' call, `why: 'left-team'`. → {ok:true, changed:[{door, resource}]} | a refusal (nothing written: they give nothing all the same while that one is out) */
  api.dropShares = (team, keys, by = 'user') => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const at = now(), changes = [], WHY = 'left-team', by1 = new Map(), of = (d) => { if (!by1.has(d)) by1.set(d, typeof keys === 'function' ? keys(d) : keys); return by1.get(d); };
    for (const [k, r] of rows) { const next = GM.withoutShares(r, String(team), of(r.door)); if (next === r) continue; changes.push({ k, next, at, by: String(by || 'user'), door: r.door, resource: r.resource, why: WHY, group: String(team) }); }
    if (changes.length) land(changes, { say: { how: WHY } });
    return { ok: true, changed: changes.map(rowOf) };
  };
  /** row B-333c (主开发 r19514): THE CONVERSATIONS ARE DELETED (`ids`): the name beside each of them goes out of every row; what it was given stands by its id, as the logs of it do → { ok, changed } | a refusal, as above (its caller keeps the debt) */
  api.forgetNames = (ids, by = 'user') => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const at = now(), changes = [], its = (e) => !!e && e.kind === 'conversation' && typeof e.name === 'string' && ids.some((id) => e.key === id || String(e.key).endsWith(`:${id}`)), bare = (l) => (Array.isArray(l) && l.some(its) ? l.map((e) => { if (!its(e)) return e; const { name, ...rest } = e; return rest; }) : l);
    for (const [k, r] of rows) { const to = bare(r.to), except = bare(r.except); if (to !== r.to || except !== r.except) changes.push({ k, next: { ...r, ...(r.to === undefined ? {} : { to }), ...(r.except === undefined ? {} : { except }) }, at, by: String(by || 'user'), door: r.door, resource: r.resource, why: 'name-forgotten' }); }   // (`door`: whoever holds these lists in its memory reads them again by it)
    if (changes.length) land(changes);
    return { ok: true, changed: changes.length };
  };
  api.onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  api.flush = () => { api.landNow('grants.json, a flush'); };   // (at a stop the writer's own exit pass writes it: rank 0)
  api.sync = sync;
  api.dataDir = dataDir ? path.resolve(dataDir) : null;
  api.file = file;
  api.trail = book;   // the book of decisions these rows are said in
  /** THIS FILE HAS BECOME THE MEMORY OF A LIFE (server.js, once its start's steps are over): what stands is held against the last word of the book, and what rode in the file and is not there goes now (src/server/trail.js held). Off the
   *  loop, written later; nothing waits for it → a promise of { ok, begun, old, found } */
  api.trailBegins = () => {
    if (!file || unreadable) return Promise.resolve({ ok: false, code: unreadable ? 'store_unreadable' : 'no_book' });
    if (owed) return new Promise((r) => forMade.push(() => r(api.trailBegins())));
    return book.held('grants', () => {
      const standing = []; for (const r of rows.values()) { const all = (l) => (Array.isArray(l) ? l : []), by = new Map([...all(r.to), ...all(r.except), ...all(r.blocks)].filter(Boolean).map((e) => [e.kind ? GM.principalKey(e) : String(e.key), e])); for (const s of SAID.setsOf(null, r)) { const e = by.get(s.k.slice(s.k.lastIndexOf('|') + 1)) || {}; standing.push([s.k, s.to, Number(e.at || r.at) || 0, String(e.by || r.by || '')]); } }
      return { standing, waiting: [...(flying ? flying.lines : []), ...owedLines].map((l) => l.line), ride, renames: (idChanges && typeof idChanges.all === 'function' ? idChanges.all().changes : []).map((c) => ({ from: c.from, to: c.to, at: c.at })) };
    }, { stays: GM.DOORS.filter((d) => !SAID.movesWithId(d)) });
  };
  if (ids && !unreadable) followAndSay();   // before any door reads a row
  return api;
}

// THE INSTANCE'S STORE — installed once at boot (server.js, before any door is built) and read by the doors that are not
// handed it (the keeper singleton pattern). Nothing installed (a suite that builds one door alone) ⇒ ONE in-memory store for
// the process: grants a door writes there are judged by the same model, nothing reaches a disk, and a grant written
// before nothing was installed is never read from anywhere else (a narrowing, never a widening). A suite that needs a file
// or isolation constructs its own with `create` and passes it in.
let current = null, installs = 0;
function install(s) { current = s; installs++; return s; }
/** How many times a store was installed — a door that keeps the store it resolved keeps it until this moves. */
function installGeneration() { return installs; }
function store() { return current || (current = create({ memory: true })); }
/** The store of a door that knows its data dir but was handed no store: the installed one when it holds that dir (the
 *  instance: every door's dir is data/), else ONE file-backed store per dir for the process (a suite's scratch world —
 *  never two writers on one file). No dir ⇒ `store()`. */
const byDir = new Map();
// an ABSOLUTE dir's resolved form, kept (lane grants-read-is-a-lookup: every channel grant read asked forDir, and its
// path.resolve was the hub's top held frame — 104 s a day); a relative one resolves each time (it follows the process's cwd)
const resolvedOf = new Map();
function forDir(dataDir) {
  if (!dataDir) return store();
  let d = typeof dataDir === 'string' && path.isAbsolute(dataDir) ? resolvedOf.get(dataDir) : undefined;
  if (d === undefined) { d = path.resolve(dataDir); if (typeof dataDir === 'string' && path.isAbsolute(dataDir) && resolvedOf.size < 64) resolvedOf.set(dataDir, d); }
  if (current && current.dataDir === d) return current;
  if (!byDir.has(d)) byDir.set(d, create({ dataDir: d }));
  return byDir.get(d);
}

/** `landing` of the store a door has (one with no disk of its own, a suite's stand-in: the step goes at once) */
/** …and the ask alone, for a step whose first half does not wait (src/server/vault-run-door.js): `fn` changes the grants → { value, none: nothing is on its way to the disk, landed() } */
const answering = (g, fn, how = {}) => (g && typeof g.answering === 'function' ? g.answering(fn, how) : { value: fn(), none: true, landed: async () => ({ ok: true }) });
const landing = (g, fn, then = (v) => v, how = {}) => { if (g && typeof g.landing === 'function') return g.landing(fn, then, how); const v = fn(); return v && v.ok ? then(v) : v; };
/** what stands of `acts` (each says which store it changed) → `answer` once, as `hear` gives it */
function hearActs(acts, answer, how = {}) {
  const by = new Map(); for (const a of acts) by.set(a.hear, [...(by.get(a.hear) || []), a]);
  let left = by.size, no = null; if (!left) return answer({ ok: true });
  for (const [hear, its] of by) hear(its, (r) => { if (!r.ok) no = no && no.half !== r.half ? { ...no, half: 'both' } : no || r; if (--left === 0) answer(no || { ok: true }); }, how);
}
/** WHAT A PERSON IS TOLD where a change of who may use what did not reach the disk (主开发 r17398: after the landing, in its own words, and which half stands); the page says it in the person's language (src/lib/utils.js grantHalfWords) */
const NOT_SAVED = Object.freeze({
  given: 'not saved: the storage did not write it (it is slow or failing). It is as it was before; try again',
  taken: 'in effect here, but not on disk yet: the storage did not write it (it is slow or failing). It stays so and is written by itself; a restart of VibeSpace before then undoes it',
  both: 'only half of it stands: the storage did not write it (it is slow or failing). What was taken away stays taken away and is written by itself (a restart of VibeSpace before then undoes that); the rest is not saved, try that part again',
});
/** B-574d (主开发 r17398): THE REPLY OF A REQUEST THAT CHANGED A GRANT GOES OUT BEHIND THE LANDING, as the release's did (its write was synchronous): one door before every /api route (server.js), counted by the
 *  request's own async chain. A request that changed none is not held, nor one that failed by itself. Not on disk ⇒ 503 `not_written` with the act's own answer beside it (an id it made), and `grantHalf` */
function answerAfterLanding(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const how = require('../store-writer.js').pageWait(res), ctx = { acts: [], over: false, ...how }, json = res.json.bind(res);   // (`press`: a page waits, so the wait ends with the drive's silence)
  res.json = (body) => {
    ctx.over = true; if (!ctx.acts.length || res.statusCode >= 400) return json(body);
    hearActs(ctx.acts, (r) => {
      try { require('../store-writer.js').identityAtExit(res); } catch { }   // an answer on the landing's road may be made inside the exit's flush
      if (r.ok) return json(body);
      const { notOnDisk, ...said } = body && typeof body === 'object' && !Array.isArray(body) ? body : {};   // (`notOnDisk`: another store's word for the same act, a sentence of its own on the page)
      res.status(503); json({ ...said, ...('success' in said ? { success: false } : {}), ok: false, code: 'not_written', error: NOT_SAVED[r.half], grantHalf: r.half });
    }, how);
    return res;
  };
  return ACTS.run(ctx, next);
}

/** row B-9bf6 (主开发 r11333): the hub's own id change of one conversation (src/copied-from.js onIdChange) — its grants MOVE with it
 *  (J1), unless the change is a fork (J3), another live conversation of this hub still holds the old id (J2: a copy beside a living
 *  original is a new conversation — the grant stays with the original, the copy holds nothing) or already holds the new one (K3). Those
 *  tests are THE ONE VERDICT (src/copied-from.js followVerdict, 主开发 r11403 G3): the id-change hook decides once and hands it here as
 *  `verdict` (src/server/task-groups-wiring.js followIdChange, which says the skip in its one journal line); a caller that hands none
 *  asks the same function. What does not go to disk is said ONCE in the journal by ids (J6).
 *  `change` (row B-f2a0): { list, of } = this change in the list of them (src/server/id-changes-store.js): the store follows that, and a move that cannot be written now is not lost
 *  → the store's answer, or {ok:true, skipped} */
function followConversation({ session, oldId, newId, copy } = {}, { activeSessions = new Map(), store: g = store(), log = (l) => console.warn(l), verdict = null, forkWaits = false, change = null } = {}) {
  const v = verdict || require('../copied-from.js').followVerdict({ session, oldId, newId, copy }, activeSessions);
  if (!v.go) return { ok: true, skipped: v.why };
  const r = change ? followed(g.followIds(), change.list.went(change.of, 'the grants')) : g.moveConversation(oldId, newId, 'id-change', { forkWaits });   // (`forkWaits`: the hook's word, row B-3a0a)
  // r11397 a: a row the move left as it is (it would give AND leave out the conversation) — said ONCE, by its door and resource ids
  for (const x of (r && r.left) || []) log(`[grants] the grant row ${x.door} ${redactSecrets(String(x.resource)).text} names both ${redactSecrets(String(oldId)).text} and ${redactSecrets(String(newId)).text} — left as it is (it would give and leave out one conversation)`);
  const [was, is] = [oldId, newId].map((id) => redactSecrets(String(id)).text);
  if (!r.ok) log(`[grants] the grants of ${was} did not move to its new id ${is} (${r.code}) — ${change && !r.passed ? 'they follow once this store reads, at the latest at a next start' : 'they name the old id until set again'}`);
  return r;
}
/** the store's word, and its step's of this change: one that threw is passed for good */
const followed = (r, went) => (went && went.failed ? { ok: false, code: went.failed, passed: true } : r.ok && !went && !Array.isArray(r.moved) ? { ok: false, code: 'not_followed', passed: true } : { ...went, ...r });

/** AN ACT OF THE REQUEST THAT RUNS NOW, of this store or of another one whose answer waits for its own disk by the same law (src/server/automation-engine.js): `act.hear(acts, answer)` says what stands of them
 *  → does anybody wait for it */
function note(act) { const ctx = ACTS.getStore(); if (!ctx || ctx.over) return false; ctx.acts.push(act); return true; }
/** What the hub writes beside a request, and nobody asked for in it (what a load carries behind an unlock): no act of that request, whose answer says nothing of it */
const unasked = (fn) => ACTS.run(null, fn);

module.exports = { create, install, installGeneration, store, forDir, followConversation, answerAfterLanding, landing, answering, note, unasked, NOT_SAVED, STORE_REFUSALS };
