'use strict';
/**
 * THE GRANTS STORE — ORCH (lane grants-unify, 2026-10-23; the model is PURE src/grant-model.js). ONE file holds every
 * grant the owner gives agents — data/grants.json `{v, rows:[{door, resource, to, except, at, by}], syncVersion, followed}` —
 * and ONE writer changes it (`set` / `remove`). Every door (browser profiles, automation keys, channels, machines'
 * exits, desktop windows, Task Group visibility) READS its rows here (`rowsFor`) and judges them with the model's
 * `admits`; none keeps a who-list of its own any more (their old fields stay on disk for one release, unread — the
 * migration `2026-10-grants-unify` carried them over).
 *
 *  · ATOMIC + SAID: a write lands on disk (tmp + rename, mode 0600) BEFORE `set` answers; a write that fails changes
 *    nothing in memory and is refused BY NAME (`not_written`) — the route says so to the person. `flush()` exists for
 *    the shutdown belt (server.js calls every StateSync store's flush on SIGINT / SIGTERM); nothing is ever pending.
 *  · LIVE: every change is mirrored into the server-owned `grants` StateSync store (key = door + NUL + resource, value
 *    = the public row) so every open client redraws at once (the multi-client law); a client's state-set into it is
 *    refused (`clientWrites:false`); its version persists here so a client never sees a rollback.
 *  · AUDITED: one line per write to data/grants-audit.jsonl — who, when, which row, the principals added / removed in
 *    `to` and in `except` (principal keys: ids, never a value — a grant holds none). Rotated at 4 MiB (one `.1`).
 *  · «除了» LEAVES BY NAME ONLY (lane held-except-doors, 2026-10-31): a write keeps every exception the stored row holds
 *    unless it NAMES it (`removeExcept` — principal keys or entries: what the page SAID it takes away, «X will no longer be
 *    excluded»); one left out unnamed is refused `except_unnamed` (GM.exceptUnnamed — the sentence GM.EXCEPT_UNNAMED_WORDS),
 *    nothing written — never a dialog's silent drop, never a door's. Every writer inherits it: a door's code that takes an
 *    exception away (a row whose resource is gone, a config import that replaces it, a member the owner picked itself)
 *    names it; `remove` (the resource is gone) names the whole row by its call.
 *  · FAIL CLOSED: an unreadable grants.json (not missing — unparsable / unreadable) makes every `rowsFor` answer ONE
 *    row the model refuses BY NAME (`unknown_shape`) — never «nothing is granted, so nothing changes» silently and
 *    never «everyone»; every write is refused `store_unreadable` (a file we could not read is never overwritten).
 *  · THE READ API (stable — the permissions window and New Session's right column build on it):
 *      rowsFor(door, resource)       → [row]   — the rows of ONE resource (0 or 1 today; a list so a door may grow)
 *      rowsOfDoor(door)              → [row]   — every row of a door (a door that judges across resources: channels)
 *      rowsForPrincipal(facts)       → [{door, resource, ok, via, code, entry}] — every row that ADMITS the principal
 *                                      or EXCEPTS it («what may conversation X reach»; `facts` = admits' facts)
 *      whoMayUse(door, resource)     → {to, except} — «who may use resource Y» (the public row's two lists)
 *    `onChange(fn)` → fn({door, resource, row, was, by}) after each landed write (a door's live re-judge hook).
 */
const fs = require('fs');
const path = require('path');
const GM = require('../grant-model.js');
const { redactSecrets, secretName, REDACTED } = require('../secret-shapes.js');   // lane held-except-doors r6: a repaired row's raw `except` is named masked
const { SyncStore } = require('../sync-store.js');

const AUDIT_ROTATE_BYTES = 4 * 1024 * 1024;
const STORE_REFUSALS = Object.freeze(['not_written', 'store_unreadable', 'except_unnamed', 'only_unnamed', 'store_owed']);   // r12339: + store_owed (its own boot step still owed)   // lane lg-group-parents: + only_unnamed (a marked «仅本组» entry written silent on the flag)

function writeJsonAtomic(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

/** The server-owned mirror: no file of its own (the store persists), refuses client writes, flushes its owner. */
class GrantsSync extends SyncStore {
  constructor(wss, owner) { super('grants', null, wss, { clientWrites: false }); this.owner = owner; }
  flush() { this.owner.flush(); }
}

const keyOf = (door, resource) => GM.rowKey(door, resource);
// lane lg-group-parents: a «仅本组» entry is its own word in the audit (`group:X (only)`) — a flip of the flag is an added + a removed
const keysOf = (list) => (Array.isArray(list) ? list.map((e) => { const k = GM.principalKey(e); return k && e && e.only === true ? `${k} (only)` : k; }).filter(Boolean) : []);
const diff = (was, now) => ({ added: now.filter((k) => !was.includes(k)), removed: was.filter((k) => !now.includes(k)) });

function create({ dataDir, wss = { clients: new Set() }, now = () => Date.now(), log = () => { }, memory = false, idChanges = null } = {}) {
  if (!dataDir && !memory) throw new Error('grants-store: dataDir is required (or memory: true — a store that keeps nothing on disk)');
  const file = memory ? null : path.join(dataDir, 'grants.json');
  const auditFile = memory ? null : path.join(dataDir, 'grants-audit.jsonl');
  let standingLinksOf = null;   // row B-98ea lane A (主开发 r7041): the link engine's getter of the standing link ids (none: closed)
  const rows = new Map();          // door\0resource → the normalized row
  const bad = [];                  // rows on disk this release cannot read (kept, reported, never matched)
  const waits = new Map();         // row B-0848: conversation → { to, from: [names], by, at }: what `from` is left out of could not be written for it yet (leaveOutAlong), kept over a start of the hub (`outWaits`)
  let waitsDue = false;            // …and one of them changed and is not in the file yet (saveWaits)
  const place = {};                // row B-f2a0: `followed`, the last change of a conversation's id these rows follow (src/id-changes.js), written with them
  let syncVersion = 0, unreadable = null;
  if (file) try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.rows)) throw new Error('not a grants document');
    syncVersion = Number(raw.syncVersion) || 0;
    if (raw.followed !== undefined) place.followed = raw.followed;
    for (const r of raw.rows) {
      const n = GM.normRow(r);
      if (n.ok) rows.set(keyOf(n.row.door, n.row.resource), n.row);
      else if (r && typeof r === 'object' && GM.DOORS.includes(r.door) && typeof r.resource === 'string') rows.set(keyOf(r.door, r.resource), r);   // judged as it is: admits refuses it by name
      else bad.push(r);
    }
    for (const w of Array.isArray(raw.outWaits) ? raw.outWaits : []) if (w && typeof w.to === 'string' && Array.isArray(w.from)) waits.set(w.to, { to: w.to, from: w.from.filter((f) => typeof f === 'string'), by: String(w.by || 'window-went-on'), at: Number(w.at) || 0, code: typeof w.code === 'string' ? w.code : null });
  } catch (e) {
    if (!(e && e.code === 'ENOENT')) { unreadable = `${path.basename(file)} could not be read (${e && e.code ? e.code : 'unparsable'}: ${e && e.message})`; log(`[grants] ${unreadable} — every grant is refused by name until it is repaired`); }
  }
  const api = {};
  const sync = new GrantsSync(wss, api);
  sync.version = syncVersion;
  for (const [k, r] of rows) sync.data[k] = GM.publicRow(r);
  const listeners = new Set();

  const docOf = (version) => ({ v: 1, rows: [...rows.values(), ...bad], ...(waits.size ? { outWaits: [...waits.values()] } : {}), syncVersion: version, ...place });
  const audit = (line) => {
    if (!auditFile) return;
    try {
      try { if (fs.statSync(auditFile).size > AUDIT_ROTATE_BYTES) fs.renameSync(auditFile, `${auditFile}.1`); } catch { }
      fs.appendFileSync(auditFile, JSON.stringify(line) + '\n', { mode: 0o600 });
    } catch (e) { log(`[grants] audit line not written: ${e && e.message}`); }
  };
  const copy = (r) => JSON.parse(JSON.stringify(r));
  const UNREADABLE_ROW = (door, resource) => ({ door, resource, to: null, unreadable: true });
  // r12339 (主开发 r12339 (2), lane hub-loop-stalls): THE STORE's OWN BOOT STEP OWED — data/grants.json missing while its lists wait to be
  // carried again from the channels (grantsStoreBoot, run at the channels index's landing). Until it settles every read answers ONE row
  // the model refuses BY NAME with these words, and every write is refused `store_owed`: it never admits, and never refuses from a store
  // it has not finished making (an empty map read as «nothing is granted»).
  let owed = null;
  const OWED_ROW = (door, resource) => ({ door, resource, to: null, owed });
  const owedRefusal = () => ({ ok: false, code: 'store_owed', error: `${owed} — nothing was written` });
  api.owe = (why) => { owed = String(why || 'data/grants.json waits for its boot step'); };
  api.settle = () => { owed = null; if (ids) followAndSay(); };   // row B-f2a0: an id may have changed meanwhile; what that step carries in follows for itself (seed)
  api.owedNow = () => owed;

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
  /** Every row that admits or excepts this principal — `facts` as `admits` takes them. */
  api.rowsForPrincipal = (facts = {}) => {
    if (owed) return [{ door: null, resource: null, ok: false, code: 'unknown_shape', why: owed, owed: true }];   // r12339: never an empty list from a store not made yet
    const out = [];
    for (const r of rows.values()) {
      const v = GM.admits([r], facts);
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

  /** ONE landed write of one or more row changes `[{k, next, line}]`: memory, then the file (all or nothing — a failed
   *  write restores memory), then the mirror, the audit lines and the listeners. */
  function land(changes) {
    const was = changes.map((c) => rows.get(c.k));
    changes.forEach((c) => { if (c.next) rows.set(c.k, c.next); else rows.delete(c.k); });
    // the version the file records is the one the last broadcast below carries (SyncStore.set / delete bump it by one)
    try { if (file) writeJsonAtomic(file, docOf(sync.version + changes.length)); }
    catch (e) {
      changes.forEach((c, i) => { if (was[i]) rows.set(c.k, was[i]); else rows.delete(c.k); });
      return { ok: false, code: 'not_written', error: `the grant could not be saved (${e && e.code ? e.code : 'write failed'}) — nothing changed; try again` };
    }
    waitsDue = false;
    settleLines(); if (ids) ids.landed(place);
    changes.forEach((c, i) => {
      if (c.next) sync.set(c.k, GM.publicRow(c.next)); else if (c.k in sync.data) sync.delete(c.k); else sync.version++;
      audit(c.line); tell(c, was[i]);
    });
    return { ok: true };
  }
  function tell(c, was) {
    for (const fn of listeners) { try { fn({ door: c.line.door, resource: c.line.resource, row: c.next ? copy(c.next) : null, was: was ? copy(was) : null, by: c.line.by, ...(c.line.why ? { why: c.line.why, group: c.line.group } : {}) }); } catch (e) { log(`[grants] a change listener threw: ${e && e.message}`); } }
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
  function plan(door, resource, { to = [], except = [], removeExcept = [], rule = undefined, blocks = undefined, cleared = undefined } = {}, by, at, { named = true, windowDoor = false } = {}) {   // lane lg-group-parents B-526c: + what a channel row carries (GM.rowFieldsOf)
    // row B-98ea lane A (主开发 r7041): the links that STAND, read AT THIS WRITE (never an earlier one) — CLOSED BY DEFAULT: no getter, a
    // getter that throws or answers nothing ⇒ no link stands ⇒ no peer entry is admitted (refused by name, as the release)
    const standingLinks = (() => { try { const l = typeof standingLinksOf === 'function' ? standingLinksOf() : null; return l instanceof Set || Array.isArray(l) ? l : []; } catch { return []; } })();
    let v = GM.validateWrite(door, resource, { to, except, rule, blocks, cleared }, { at, by, standingLinks });
    if (!v.ok) return v;
    const k = keyOf(door, v.row.resource);
    const was = rows.get(k) || null;
    // r5809 (lane bl-proposals): A WINDOW IS WRITTEN THROUGH ONE DOOR ONLY — a channel-api row that adds, stretches or moves an hour window
    // is refused unless its writer is the window door (src/server/channels-grants.js setApiWindow): the grants editor, a tier save, a
    // standing request, an agent's ask never write one. r5931 M5: a write that only ENDS windows (leaves them out) is any writer's
    if (door === 'channel-api' && !windowDoor && addsWindow(was, v.row)) return { ok: false, code: 'window_one_door', error: 'an hour window is written by its own door only (a card\'s «Allow for 1 hour», its revoke) — nothing was written' };
    // lane lg-group-parents: «仅本组» leaves by name only (GM.onlyCarried) — a write silent on the flag keeps it; a marked entry ⇒ only_unnamed
    const co = GM.onlyCarried(was, to);
    if (co.refused) return { ok: false, code: 'only_unnamed', error: GM.ONLY_UNNAMED_WORDS, principal: co.refused };
    if (co.to !== to) { v = GM.validateWrite(door, resource, { to: co.to, except, rule, blocks, cleared }, { at, by, standingLinks }); if (!v.ok) return v; }
    // lane held-except-doors r4 (主开发's acceptance of r3, MAJOR): a row this release cannot read (kept «judged as it is» at load)
    // holds NO exception a door could have shown (GM.publicRow publishes none for it) — so none can be named, and the Save
    // that replaces it is a REPAIR (the dialogs promise it: «save it again»). The writer accepts it and names what it drops
    // ITSELF, in the audit line (`repaired`); never a refusal (r3 refused every repair except_unnamed, for ever)
    const nw = was ? GM.normRow(was) : null;
    const raw = nw && !nw.ok ? was : null;
    const unnamed = named && !raw ? GM.exceptUnnamed(was, v.row.except, removeExcept) : null;
    if (unnamed) return { ok: false, code: 'except_unnamed', error: GM.EXCEPT_UNNAMED_WORDS, principal: unnamed };
    // lane lg-group-parents B-526c: a row that carries a rule's record or the agents' blocks is a row (never removed for empty
    // lists); a change of what it carries alone is a change
    const carried = (r) => (r ? { rule: r.rule, blocks: r.blocks, cleared: r.cleared } : {});
    const removing = !v.row.to.length && !v.row.except.length && !v.row.rule && !(v.row.blocks && v.row.blocks.length) && !v.row.cleared;   // r937 MUST 2: a row a removal emptied is KEPT (`cleared`)
    if (removing ? !was : (was && JSON.stringify({ to: was.to, except: was.except, ...carried(was) }) === JSON.stringify({ to: v.row.to, except: v.row.except, ...carried(v.row) }))) return { ok: true, change: null, row: was, was };
    // r9: the audit's own key lists pass the masker too, by value (a token-shaped conversation key is never written in clear)
    const byValue = (dd) => ({ added: dd.added.map((x) => redactSecrets(String(x)).text), removed: dd.removed.map((x) => redactSecrets(String(x)).text) });
    const d = { to: byValue(diff(keysOf(was && was.to), removing ? [] : keysOf(v.row.to))), except: byValue(diff(keysOf(was && was.except), removing ? [] : keysOf(v.row.except))) };
    // r5 (主开发's acceptance of r4, MINOR): `dropped` = exactly the stored entries this write does NOT keep (by principal key, else
    // by their raw shape) — never a kept one — the first 20, then «and N more»
    const shapeOf = (x) => { try { return JSON.stringify(x); } catch { return String(x); } };
    const pkSafe = (x) => { try { return GM.principalKey(x) || null; } catch { return null; } };
    const keptKeys = new Set(v.row.except.map(pkSafe).filter(Boolean)), keptShapes = new Set(v.row.except.map(shapeOf));
    const gone = raw ? (Array.isArray(raw.except) ? raw.except : []).filter((x) => { const pk = pkSafe(x); return !(pk && keptKeys.has(pk)) && !keptShapes.has(shapeOf(x)); }) : [];
    // r6 (主开发's acceptance of r5, 3): an `except` that is NOT a list (a newer release's shape) is dropped WHOLE — named as its
    // raw shape, bounded (≤ 200 characters) and with every secret-shaped value masked (src/secret-shapes.js)
    const notList = raw && raw.except !== undefined && !Array.isArray(raw.except);
    // r7–r9 (主开发's acceptance of r6 / r7 / r8): every string the repair audit writes goes through the ONE masker. A dropped entry
    // this release can name is written as its principal key, masked by value. Any other shape (an entry from a newer release, a
    // non-list `except`) is masked BOTH ways and the two unioned: (1) every raw string value and field name on its own — real
    // newlines, so the line rules fire (a PEM block, a .netrc «password …»; r8's JSON text held them as the two characters \n and
    // wrote both in clear) — and a value under a secret NAME masked whole; (2) the whole JSON text — the name rules over every pair.
    // An exception's own conversation key stays readable (r8 wrote «"key": «redacted»» — the audit no longer said which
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
    const nameOf = (x) => { const pk = pkSafe(x); return pk ? redactSecrets(pk).text : maskShape(x); };
    const dropped = notList ? [`(not a list) ${maskShape(raw.except).slice(0, 200)}`] : [...gone.slice(0, 20).map((x) => nameOf(x).slice(0, 120)), ...(gone.length > 20 ? [`and ${gone.length - 20} more`] : [])];
    const repaired = raw ? { note: 'repaired an unreadable row', why: redactSecrets(String(nw.why || nw.code || 'unreadable')).text.slice(0, 120), dropped } : null;
    return { ok: true, row: removing ? null : v.row, was, change: { k, next: removing ? null : v.row, line: { at, by, op: removing ? 'remove' : 'set', door, resource: v.row.resource, to: d.to, except: d.except, ...(repaired ? { repaired } : {}) } } };
  }

  /**
   * THE ONE WRITER: the row of (door, resource) becomes `{to, except}`. An empty `to` with no `except` REMOVES the row
   * (no row = nobody — the same answer, one shape on disk). `removeExcept` names each stored exception the write takes away
   * (lane held-except-doors — one left out unnamed ⇒ `except_unnamed`, nothing written). `by` = who wrote it ('user' — a cookie route — or
   * 'migration', or an agent's conversation key for a door an agent may write, e.g. a window it opened itself).
   * → `{ok:true, row, changed, was}` | `{ok:false, code, error}`.
   */
  api.set = (door, resource, lists = {}, by = 'user', { windowDoor = false } = {}) => {   // windowDoor: the hour window's own door alone (r5809)
    if (owed) return owedRefusal();   // r12339
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const p = plan(door, resource, lists, String(by || 'user'), now(), { windowDoor: windowDoor === true });
    if (!p.ok) return p;
    if (!p.change) return { ok: true, row: p.row ? copy(p.row) : null, changed: false, was: p.was ? copy(p.was) : null };
    const ended = door === 'channel-api' ? endedWindows(p.was, p.row, now()) : [];   // r5982 (b): a write that ENDS a standing hour names it
    const r = land([p.change]);
    if (!r.ok) return r;
    return { ok: true, row: p.row ? copy(p.row) : null, changed: true, was: p.was ? copy(p.was) : null, ...(ended.length ? { endedWindows: ended } : {}) };
  };
  /** Several rows in ONE landed write (all or nothing — a machine's two lists, a channel grain's access + watch): each
   *  `{door, resource, to, except, removeExcept?}`. → `{ok:true, changed:[{door, resource}]}` | the first refusal (nothing written). */
  api.setMany = (list, by = 'user') => {
    if (owed) return owedRefusal();   // r12339
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const at = now(), changes = [], seen = new Set();
    for (const it of Array.isArray(list) ? list : []) {
      const p = plan(it && it.door, it && it.resource, it || {}, String(by || 'user'), at);
      if (!p.ok) return { ...p, door: it && it.door, resource: it && it.resource };
      if (!p.change) continue;
      if (seen.has(p.change.k)) return { ok: false, code: 'bad_row', error: `${it.door} ${String(it.resource).slice(0, 80)} is written twice in one change` };
      seen.add(p.change.k); changes.push(p.change);
    }
    if (!changes.length) return { ok: true, changed: [] };
    const r = land(changes);
    if (!r.ok) return r;
    return { ok: true, changed: changes.map((c) => ({ door: c.line.door, resource: c.line.resource })) };
  };
  /** Remove the row of (door, resource) — nobody. → `{ok:true, changed, was}` | a refusal. */
  api.remove = (door, resource, by = 'user') => {
    if (owed) return owedRefusal();   // r12339
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    if (!GM.DOORS.includes(door)) return { ok: false, code: 'unknown_door', error: `no door "${String(door).slice(0, 40)}"` };
    const p = plan(door, resource, { to: [], except: [] }, String(by || 'user'), now(), { named: false });   // the resource is gone: the call names the whole row
    if (!p.ok) return p;
    if (!p.change) return { ok: true, changed: false, was: null };
    const r = land([p.change]);
    if (!r.ok) return r;
    return { ok: true, changed: true, was: p.was ? copy(p.was) : null };
  };
  /** Rows the MIGRATION carries over: only resources that hold no row yet (a row the owner already wrote wins). Row B-f2a0: the lists they come from name a conversation by the id it had
   *  before any change that stands in the list of them, whatever this store has followed by now (that step may have failed at the starts before this one): each row follows all of them here */
  api.seed = (list, by = 'migration') => {
    const since = ids ? ids.all() : { changes: [], short: null }, asNow = (r) => since.changes.reduce((row, c) => GM.moveConversationKey(row, c.from, c.to, { forkWaits: c.forkWaits }).row, r);
    const all = (Array.isArray(list) ? list : []).map(asNow);
    const fresh = all.filter((r) => r && !rows.has(keyOf(r.door, String(r.resource))));
    if (fresh.length && since.short) log(`[grants] ${fresh.length} row(s) carried in go by the changes of a conversation's id that are known now, and those are not all there were: a row that names an id of before one of the others stays as it is — ${since.short}`);
    const w = api.setMany(fresh.map((r) => ({ door: r.door, resource: r.resource, to: r.to || [], except: r.except || [] })), by);
    if (!w.ok) throw new Error(`${w.door || ''} ${String(w.resource || '').slice(0, 80)}: ${w.error}`.trim());
    return { added: w.changed.length, kept: all.length - fresh.length };
  };
  /** Is data/grants.json on disk? (The boot's rollback check — verify F2: a store deleted after the migration ran.) */
  api.onDisk = () => !!file && fs.existsSync(file);
  /** The migration's first run leaves a store on disk even when it carried nothing (a fresh instance), so a LATER boot that
   *  finds none knows it was deleted — never silence. Writes the empty document only when no file is there and the
   *  store is readable; never a row, never an audit line. → whether it wrote. */
  api.ensureFile = () => {
    if (!file || unreadable || api.onDisk()) return false;
    try { writeJsonAtomic(file, docOf(sync.version)); if (ids) ids.landed(place); return true; } catch (e) { log(`[grants] grants.json not created: ${e && e.message}`); return false; }
  };
  /** row B-9bf6 (主开发 r11333 J1, J6): a conversation's grants go with it when THIS hub changed its id — every entry of every row
   *  that names `from` names `to`, at every door, in ONE landed write (all or nothing). → {ok:true, moved:[{door, resource}]} | a
   *  refusal (nothing moved). A row this release cannot read is never touched. `forkWaits`: grant-model moveConversationKey's */
  api.moveConversation = (from, to, by = 'id-change', { forkWaits = false } = {}) => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was moved` };
    const { changes, left } = movesOf(from, to, by, forkWaits); if (owedGoesOn(from, to)) waitsDue = true;
    if (!changes.length) { if (waitsDue) saveWaits(); return { ok: true, moved: [], left }; }
    const w = land(changes);
    return w.ok ? { ok: true, moved: changes.map(rowOf), left } : w;
  };
  const rowOf = (c) => ({ door: c.line.door, resource: c.line.resource });
  /** row B-0848: what is still owed to another (`waits`) goes by whichever name a row has now → did one change */
  function owedGoesOn(from, to) { let any = false; for (const w of waits.values()) if (w.from.includes(String(from)) && !w.from.includes(String(to))) { w.from.push(String(to)); any = true; } return any; }
  function movesOf(from, to, by, forkWaits) {
    const at = now(), changes = [], left = [];
    for (const [k, r] of rows) {
      if (!GM.normRow(r).ok) continue;
      const m = GM.moveConversationKey(r, from, to, { forkWaits });
      if (m.left) left.push({ door: r.door, resource: r.resource });   // r11397 a: K5 left it as it is — the follower says so once
      if (m.moved) changes.push({ k, next: m.row, line: { at, by: String(by), op: 'move', door: r.door, resource: r.resource, from: redactSecrets(String(from)).text, to: redactSecrets(String(to)).text, entries: m.moved, ...(m.stays ? { alsoLeftOut: redactSecrets(String(from)).text } : {}) } });
    }
    return { changes, left };
  }
  /** row B-f2a0 (主开发 r17366): THE ROWS FOLLOW EVERY CHANGE OF A CONVERSATION'S ID that they have not followed yet (src/server/id-changes-store.js), here behind the one read of a life and at each change.
   *  An id has changed whatever the disk says, so the rows are right in memory at once: a move is no grant that somebody asks for and could be refused. They go to disk with their number, in this
   *  write or in the next one (docOf writes every row; a write the disk refuses takes back its own rows alone). A hub that ends before that follows again at its next start.
   *  → { ok: true } | { ok: false, code }: `not_written` (right in memory), or not followed yet (`store_unreadable`: this store reads once a life, the next start follows; `store_owed`: as that settles) */
  const followAndSay = () => { const r = api.followIds(); if (r.code === 'not_written') log(`[grants] ${r.error}`); };   // (at the change itself the hook's line says it)
  const ids = idChanges && file ? idChanges.keeper('the grants', followAndSay, { loses: true }) : null;
  let owedLines = [];   // what the audit has not been told: moves that are not on disk yet
  const settleLines = () => { const l = owedLines; owedLines = []; for (const x of l) audit(x); };
  api.followIds = () => {
    if (!ids) return { ok: false, code: 'no_list' };
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was moved` };
    const told = [];
    const r = ids.follow(place, (c) => {
      const m = movesOf(c.from, c.to, 'id-change', c.forkWaits), owes = owedGoesOn(c.from, c.to); if (owes) waitsDue = true;
      for (const x of m.changes) { told.push([x, rows.get(x.k)]); rows.set(x.k, x.next); owedLines.push(x.line); }
      return { ok: true, moved: m.changes.map(rowOf), left: m.left, some: m.changes.length > 0 || owes };
    });
    let failed = null;
    // the number is written at every change, as in the other stores, also where no grant names the conversation (it is on the loop, a small write on a rare day). Where there is no file, and nothing to put in
    // one, none is made: the boot reads from that whether the store was deleted. What the disk refuses goes with the next write; till then the list remembers them where their file stands, for the next start.
    // (No file is a store that has followed all there is: remembered further back, it would have a grant that an older version makes there go along with a change of long before it)
    if (r.save && !rows.size && !api.onDisk()) ids.landed(place);
    if (r.save && (rows.size || api.onDisk())) try { writeJsonAtomic(file, docOf(sync.version + told.length)); waitsDue = false; settleLines(); ids.landed(place); } catch (e) { failed = String((e && e.code) || 'write failed'); }
    for (const [x, was] of told) { sync.set(x.k, GM.publicRow(x.next)); tell(x, was); }
    return failed ? { ok: false, code: 'not_written', error: `the rows are right in memory and go to disk with the next change of a grant (${failed})` } : { ok: true };
  };
  /** row B-0848 (主开发 r17371): A PERSON'S NARROWER WORD GOES ALONG with the next conversation of a clear or of a branch made in a window: `to` is
   *  left out wherever `from` (one name or several) is, by the PURE rule GM.leaveOutAlong; no grant goes with it. Asked BEFORE `to` answers at any
   *  door (src/server/window-standing.js adopt), so a refusal keeps that window nobody. The rows in ONE landed write; one whose members the vault
   *  marks is written by the vault's own writer (`markedBy`), after them. Asked again it adds what is still wanting, and nothing twice.
   *  One that is refused WAITS IN THIS FILE under the name it is owed to (`waits`), for the window it was begun in may be gone and the hub started
   *  again before it can be written: a start of that conversation asks (`leftOutWaits`), and the write that lands takes it out.
   *  Where a name of `from` is itself owed something, what it is owed for counts too. A row that takes no more, or that its marker refuses, keeps none of the others back.
   *  → {ok:true, added:[{door, resource}]} | a refusal (`full`, of a full list: which one, {door, resource, left: the one of `from` who stands on it}) */
  const markers = new Map(), WAITS_MAX = 2000;
  api.markedBy = (door, write) => { markers.set(door, write); };
  /** (a file that could not be read is never written over, and one that is not there is not made: whether it is missing is asked by a step of every start, server/migrations.js grantsStoreBoot. What waits
   *  is in memory then, and goes into the file with the next row that lands or the next call here: `waitsDue`) */
  function saveWaits() {
    waitsDue = true; if (unreadable || owed || !api.onDisk()) return;
    try { writeJsonAtomic(file, docOf(sync.version)); waitsDue = false; } catch (e) { log(`[grants] what waits to be left out is not saved yet: ${(e && e.code) || 'write failed'}`); }
  }
  api.leftOutWaits = (to) => { const w = waits.get(String(to)); return w ? { from: w.from.slice(), by: w.by, code: w.code || null } : null; };
  /** every conversation something is still owed to */
  api.leftOutOwed = () => [...waits.keys()];
  /** …written now where it can be (src/server/vault-use-grants.js setRow) */
  api.payLeftOut = () => { for (const w of [...waits.values()]) api.leaveOutAlong(w.from, w.to, w.by); };
  /** is one of `names` left out of anything, or owed it → true also where nobody can read that now (a Restart asks: src/server/window-standing.js begins) */
  api.leavesOut = (names) => !!(owed || unreadable) || names.some((n) => waits.has(String(n))) || [...rows.values()].some((r) => GM.normRow(r).ok && GM.leaveOutAlong(r, names, 'the-next-one').added > 0);
  api.leaveOutAlong = (from, to, by = 'window-went-on') => {
    const was = waits.get(String(to)), own = (Array.isArray(from) ? from : [from]).map(String), names = [...new Set([...own, ...own.flatMap((n) => (waits.get(n) || { from: [] }).from), ...(was ? was.from : [])])], r = leaveOutNow(names, to, by);
    const news = r.ok ? !!was : !was || was.from.length !== names.length || was.code !== r.code;
    if (news) {
      if (r.ok) waits.delete(String(to)); else waits.set(String(to), { to: String(to), from: names, by: String(by), at: was ? was.at : now(), code: r.code });
      if (waits.size > WAITS_MAX) { const [first] = waits.keys(); waits.delete(first); log(`[grants] more than ${WAITS_MAX} conversations wait to be left out: the oldest is let go`); }
    }
    if (news || waitsDue) saveWaits();
    return r;
  };
  const leaveOutNow = (from, to, by) => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — nothing was written` };
    const at = now(), changes = [], marked = []; let no = null, undecided = null;
    for (const [k, r] of rows) {
      if (!GM.normRow(r).ok) continue;   // (it lets nobody in as it stands)
      const m = GM.leaveOutAlong(r, from, to); if (!m.added) continue;
      if (m.full) { const row = redactSecrets(String(r.resource)).text; no ||= { ok: false, code: 'too_many', full: { door: r.door, resource: r.resource, left: m.left }, error: `the row ${r.door} ${row} takes no further entry — it was not written` }; continue; }
      if (m.marked) marked.push({ door: r.door, resource: r.resource, except: m.row.except });
      else changes.push({ k, next: m.row, line: { at, by: String(by), op: 'leave-out-along', door: r.door, resource: r.resource, to: redactSecrets(String(to)).text, entries: m.added } });
    }
    const w = changes.length ? land(changes) : { ok: true }; if (!w.ok) return w;
    for (const { door, resource, except } of marked) {
      const write = markers.get(door), v = write ? write(resource, except, { by }) : null;
      if (v && v.ok) continue;
      const r = { ok: false, code: (v && v.code) || 'not_written', error: (v && v.error) || `nobody here marks a row of ${door} — it was not written` }; if (r.code === 'marks_undecided') undecided ||= r; else no ||= r;
    }
    if (no || undecided) return no || undecided;   // (undecided: a vault row whose marks were lost hands nothing out until a person's Save decides it: whoever asks holds nobody for that one alone, and the Save pays it)
    return { ok: true, added: [...changes.map((c) => c.line), ...marked].map((x) => ({ door: x.door, resource: x.resource })) };
  };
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
   *  delete's: src/task-groups.js _removeNow), every door in ONE landed write (all or nothing), by the PURE rule GM.withoutGroup. Each row
   *  that changed has its broadcast, its audit line and its listeners' call, both marked `why: 'group-deleted'`. A row this release cannot
   *  read is never touched: it admits nobody. → {ok:true, changed:[{door, resource}], kept:[{door, resource}]} | a refusal (nothing written) */
  api.dropGroup = (id, side, by = 'user') => {
    if (owed) return owedRefusal();
    if (unreadable) return { ok: false, code: 'store_unreadable', error: `${unreadable} — repair or move it aside first; nothing was written` };
    const goneUse = (res) => { const u = rows.get(keyOf('automation-key-use', res)); if (!u) return false; const x = GM.withoutGroup(u, id, 'to', { at }); return !!x.gone && !x.row; };
    const at = now(), changes = [], kept = [], WHY = 'group-deleted', masked = (l) => l.map((x) => redactSecrets(String(x)).text);
    for (const [k, r] of rows) {
      const w = GM.withoutGroup(r, id, side, { at });
      if (w.kept) kept.push({ door: r.door, resource: r.resource });
      // an automation key's grant that goes takes its reach row with it, as the grant's own ✕ does (automation-engine dropRows)
      if (r.door === 'automation-key-reach' && side === 'to' && goneUse(r.resource)) { w.gone = w.gone || 1; w.row = null; }
      if (!w.gone) continue;
      const left = (f) => { const d = diff(keysOf(r[f]), keysOf(w.row && w.row[f])); return { added: [], removed: masked(d.removed) }; };
      changes.push({ k, next: w.row, line: { at, by: String(by || 'user'), op: w.row ? 'set' : 'remove', door: r.door, resource: r.resource, to: left('to'), except: left('except'), why: WHY, group: String(id) } });
    }
    const w = changes.length ? land(changes) : { ok: true };
    if (!w.ok) return w;
    for (const x of kept) audit({ at, by: String(by || 'user'), op: 'kept', ...x, except: { added: [], removed: [] }, note: `it leaves group:${String(id)} out and is marked by the vault: left as it is`, why: WHY });
    return { ok: true, changed: changes.map((c) => ({ door: c.line.door, resource: c.line.resource })), kept };
  };
  api.onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  api.flush = () => { /* every write lands before `set` answers — nothing is ever pending */ };
  api.sync = sync;
  api.dataDir = dataDir ? path.resolve(dataDir) : null;
  api.file = file;
  api.auditFile = auditFile;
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
  if (!r.ok && change && r.code === 'not_written') log(`[grants] the grants of ${was} go by its new id ${is} and are not on disk yet (${r.code}) — written with the next change of a grant, else followed again at the next start`);
  else if (!r.ok) log(`[grants] the grants of ${was} did not move to its new id ${is} (${r.code}) — ${change && !r.passed ? 'they follow once this store reads, at the latest at a next start' : 'they name the old id until set again'}`);
  return r;
}
/** the store's word of its write, and its step's of this change: one that threw is passed for good; one that moved nothing owes nothing, whatever an earlier move waits for */
const followed = (r, went) => (went && went.failed ? { ok: false, code: went.failed, passed: true } : r.code === 'not_written' && went && !went.some ? went : r.ok && !went && !Array.isArray(r.moved) ? { ok: false, code: 'not_followed', passed: true } : { ...went, ...r });

module.exports = { create, install, installGeneration, store, forDir, followConversation, STORE_REFUSALS, AUDIT_ROTATE_BYTES };
