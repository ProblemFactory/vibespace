'use strict';
/**
 * (lane cli-self-measure, 2026-11-09: the hub CHECKS a new build itself — src/server/cli-self-measure.js — so this item is
 * filed only when that check runs late, fails, cannot run or was stopped, or the switch is off; accounts.cliUnmeasuredNotice
 * answers null while a check runs inside its bound (ruling R2). Its words name what differed and carry the «check again»
 * press; a new state of the check is a new read at once, never paced by RECHECK_MS.)
 * THE UNMEASURED CLAUDE CLI'S ONE FOR-YOU ITEM (lane pool-silent-members R1, the owner's hub inc-mvsjhna7, 2026-10-28).
 * The box's claude auto-updated to a version scripts/fixtures/oat-in-file.json never measured, and the pool lost every
 * member it reaches only through our long-lived-token file — on 10-27 that was one journal line and six silent members
 * for 17 h. The store now KEEPS those files (login-expiry materializeVerdict holds them) and the pool's verdict names
 * the members; this module says it in the tray: ONE item per unmeasured version (accounts.cliUnmeasuredNotice — the
 * words PURE in src/cli-caps.js cliUnmeasuredItem: the version, how many accounts and which, the two ways out).
 * Created by the pool engine (its 60 s tick), like oat-identity; no spawn, no vendor call.
 *
 * ITS LIFECYCLE (acceptance r2 + r3 — 9d53db09 closed the item on an unreadable version and re-opened an item the owner
 * had dismissed once it left the For-you snapshot's display tail; b552c972 lost the owner's word in five places):
 *   · AN UNREADABLE VERSION IS NOT A VERDICT. `claude --version` timing out (a loaded boot, the binary mid-upgrade) or
 *     answering no number leaves every item exactly as it is — said once in the journal per unreadable spell.
 *   · the item resolves itself ONLY when the version is MEASURED (the fixture names it), when nobody is left out for its
 *     version any more, or when the CLI moved on to another version (that one is a new key).
 *   · THE ITEM CARRIES ITS FACT (r3): the version it is about is stored ON the item (`cliUnmeasured: '2.1.312'`) — a
 *     cleared item keeps it (Clear content… drops words, never facts) — and the module finds its item by that fact,
 *     never by its text. add() is called only when no item of that version exists and none shares the new words, so
 *     the store's text merge can never re-open an item the owner resolved.
 *   · THE OWNER'S WORD IS LEARNED ON EVERY TICK, whatever the version read (an unreadable spell, a measured CLI): the
 *     memory's `resolvedBy` is the item's LAST transition, in both directions — a dismissal, a Mark-all-read or a
 *     Clear content… (the owner's: FINAL for that version, filed once EVER — never re-opened, never re-filed, after any
 *     number of other resolutions, a restart, the store's 1000-item prune); a hand reopen or the Mark-all-read Undo
 *     (open again by the owner: patched like any open item). The agent's own close never overwrites the owner's word.
 *   · THE MODULE KEEPS ITS OWN MEMORY (`file`, written atomically: {versions: {v: {filedAt, itemId, count, resolvedBy,
 *     resolvedAt, usedAt}}}) for the day the store pruned the item; a missing file is rebuilt from the ledger, a DAMAGED
 *     one (not JSON, empty, truncated, no versions map, a record that is not a record) is said ONCE in the journal and
 *     rebuilt from the ledger BEFORE anything is filed. Bounded to VERSIONS_MAX: the version in use and the key just
 *     written are never evicted, an owner's word outlives an agent's, otherwise the least recently used goes first.
 *   · an OPEN item is PATCHED IN PLACE with the current count and names (the store's reshaping door: one save, one
 *     broadcast, the id kept — the live-card rule), never a new filing; one the AGENT resolved (nobody left out) is
 *     re-opened, the same id, when somebody is left out again on the same version.
 *   · A MEMBER THAT IS NOT KNOWN (a sign-in folder that does not answer, or not read yet since a start) IS NOT ONE THAT IS NO LONGER LEFT OUT: while one is, the
 *     item is neither closed nor made smaller, and the next tick asks again; the members that are known file it as ever (row B-e5ba).
 *   · the roster (every pool's members' credential files) is read at most once per RECHECK_MS per version, whatever it
 *     found the last time (9d53db09 re-read it every 60 s while nobody was held out); a measured CLI reads nothing.
 */
const fs = require('fs');
const path = require('path');
const FC = require('../fd-close.js');
// B-574d (主开发 r5834 — the exported unsynced writer's callers, the derived stores last): the unmeasured-CLI item's memory (cli-unmeasured-notice.json, derived: an
// item filed again at worst). SYNCHRONOUS BY THE RATE RULE (r4758): written only when its record changes — a build in use changed,
// its item filed, cleared or answered (setRec) — a rare event, never a cadence.
// A SYNCED REPLACE through the tree's one door (src/fd-close.js renameSynced) — the release renamed an UNSYNCED temp over it
// (channel-store.js writeJsonAtomic). The bytes are the release's (`_`-prefixed keys dropped, one space); a write, sync, close or
// rename that FAILS is the save's failed write — said as before —, the temp removed, the OLD file standing; only a file system with
// no sync at all lands, said once a run
const RUNTIME_KEYS = (k, v) => (k.startsWith('_') ? undefined : v);
function writeJsonAtomic(target, obj, say) {   // (not `file`: the sync-fs census reads a name as the module's own)
  FC.renameSynced(`${target}.tmp-${process.pid}`, target, JSON.stringify(obj, RUNTIME_KEYS, 1), { where: 'cli-unmeasured-notice.json', say });
}
const { cliVersionOf } = require('../cli-caps.js'); // PURE: the version's one spelling
const SR = require('../store-read.js');
const SRH = require('../store-read-hold.js');   // r3333 unit 3: the memory HELD when it cannot be read
const NAME = 'cli-unmeasured-notice.json';   // the memory's base name (the wiring hands its path; the family's notice names it by this)
const ITEM_KEY = 'pool:cli-unmeasured';
const FACT = 'cliUnmeasured';  // the version an item is ABOUT, stored on the item itself (r3)
const RECHECK_MS = 15 * 60e3; // a version's roster is re-read only this often
const VERSIONS_MAX = 20;      // the memory keeps this many versions (the one in use always)
const ownerWord = (by) => typeof by === 'string' && by !== '' && by !== 'agent';
/** an item's LAST transition, as the memory keeps it: null = open (nobody resolved it), 'user'… = the owner's word */
const lastWord = (it) => (it.clearedAt ? 'user' : it.status === 'open' ? null : String(it.resolvedBy || 'user'));
const isRec = (r) => !!r && typeof r === 'object' && !Array.isArray(r)
  && (r.itemId == null || typeof r.itemId === 'string') && (r.resolvedBy == null || typeof r.resolvedBy === 'string');

function create({ accounts = () => null, todos: getTodos = () => null, file = null, log = (...a) => console.log(...a), now = () => Date.now() } = {}) {
  let memory = null;            // {versions: {v: rec}} — read once, lazily
  let rebuild = false;          // the file was absent or damaged: rebuilt from the whole ledger on the next learn
  let damaged = false;          // …damaged: the rebuild is written over it at once
  let readFor = null, readAt = 0; // the version whose roster was read last, and when
  let inUse = null;             // the version the CLI is on (never evicted)
  let unreadableSaid = false;
  const ours = (x) => !!x && x.sessionKey === ITEM_KEY && typeof x.text === 'string';
  // r3333 unit 3 (lane lg-group-parents, the store-read family): THE MEMORY IS HELD when it cannot be read — the release took an
  // unreadable file for damage and rebuilt it from the For-you ledger OVER the file: a notice the owner dismissed (that the ledger no
  // longer holds) was filed again. HELD: the tick files nothing, resolves nothing and writes nothing; the file is read again off the
  // loop and the next tick after its read goes on with it. Torn bytes (or a file with no versions map): kept aside ONCE, then the
  // damaged road as before (rebuilt from the ledger before anything is filed).
  const memoryValid = (j) => !!j && typeof j === 'object' && !Array.isArray(j) && !!j.versions && typeof j.versions === 'object' && !Array.isArray(j.versions);
  let hold = null, liftedWith;   // liftedWith: the held file's read again ({ value, setAside }) — the next load takes it
  const load = () => {
    if (memory) return memory;
    if (hold && hold.held()) return null;   // HELD: no memory (never «none»)
    let j = null, damage = null;
    if (file && liftedWith) { j = liftedWith.value; if (liftedWith.setAside) damage = `not JSON (truncated or overwritten) — kept aside as ${liftedWith.setAside}`; liftedWith = undefined; }
    else if (file && !hold) {
      let read; try { read = { text: fs.readFileSync(file, 'utf8') }; } catch (error) { read = { error }; }
      const a = SR.storeAnswer(read, { valid: memoryValid });
      hold = SRH.create({ file, valid: memoryValid, aside: (mark) => `${file}.corrupt-${mark}`, words: () => `the unmeasured-CLI item's memory (${NAME}) could not be read — nothing is filed or resolved until it reads; it is read again by itself`,
        code: 'cli_unmeasured_memory_unread', log: (m) => log(`[oat-file] ${m}`), onLift: (value, f) => { liftedWith = { value, setAside: (f && f.setAside) || null }; } });
      const st = hold.start(a);
      if (st === 'held') return null;
      if (st === 'data') j = a.value;
    }
    memory = { versions: {} };
    rebuild = true;
    if (j) {
      for (const [v, r] of Object.entries(j.versions)) { if (isRec(r)) memory.versions[v] = { ...r }; else damage = 'a record that is not a record'; }
      if (!damage) rebuild = false;
    }
    // A DAMAGED MEMORY IS SAID, ONCE, AND REBUILT FROM THE LEDGER BEFORE ANYTHING IS FILED (r3 (a)): b552c972 read
    // garbage as «no memory», said nothing and overwrote it — and an owner-dismissed item the ledger still held came back
    if (damage) { damaged = true; log(`[oat-file] the unmeasured-CLI item's memory ${file} is damaged — ${damage}; rebuilt from the For-you ledger before anything is filed`); }
    return memory;
  };
  const used = (k) => Number(memory.versions[k].usedAt) || Number(memory.versions[k].filedAt) || 0;
  /** → true when written. The bound never evicts the version in use nor `keep` (the key just written) */
  const save = (keep = null) => {
    if (hold && !hold.writable('the unmeasured-CLI item\'s memory')) return false;   // r3333 unit 3: never over a held memory
    const keys = Object.keys(memory.versions);
    if (keys.length > VERSIONS_MAX) {
      const pinned = [inUse, keep].filter((k, i, a) => k && memory.versions[k] && a.indexOf(k) === i);
      const rest = keys.filter((k) => !pinned.includes(k))
        .sort((a, b) => (ownerWord(memory.versions[b].resolvedBy) - ownerWord(memory.versions[a].resolvedBy)) || (used(b) - used(a)));
      const kept = new Set([...pinned, ...rest].slice(0, VERSIONS_MAX));
      for (const k of keys) if (!kept.has(k)) delete memory.versions[k];
    }
    if (!file) return true;
    try { writeJsonAtomic(file, { versions: memory.versions }, (w) => log(`[oat-file] ${w}`)); return true; } catch (e) { log(`[oat-file] the unmeasured-CLI item's memory was not written — ${e && e.message}`); return false; }
  };
  /** → the stored record (the key just written is never the one evicted) */
  const setRec = (v, patch) => { const m = load(); m.versions[v] = { ...(m.versions[v] || {}), ...patch }; save(v); return m.versions[v]; };
  /** every item of ours in the ledger, by the version it is ABOUT (its fact) — one pass, every tick */
  const byFact = (todos) => {
    const out = new Map();
    let ids = [];
    try { ids = typeof todos.idsWhere === 'function' ? todos.idsWhere((i) => ours(i) && typeof i[FACT] === 'string') : []; } catch { ids = []; }
    for (const id of ids) {
      let it = null; try { it = todos.get(id); } catch { it = null; }
      if (!it) continue;
      const v = it[FACT];
      if (!out.has(v)) out.set(v, []);
      out.get(v).push(it);
    }
    return out;
  };
  /** THE item of version v: the one the memory names when the store still has it, else the ledger's newest by fact */
  const itemOf = (todos, ledger, v) => {
    const r = memory.versions[v];
    let it = null;
    if (r && r.itemId) { try { it = todos.get(r.itemId); } catch { it = null; } }
    if (it && ours(it) && (it[FACT] == null || it[FACT] === v)) return it; // (a fact-less one: filed before r3)
    const all = ledger.get(v) || [];
    return all.slice().sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))[0] || null;
  };
  /** THE OWNER'S WORD, LEARNED EVERY TICK (r3): each remembered version (and the one in use) reads its item's LAST
   *  transition; after a missing / damaged memory every version the ledger holds is learned (the rebuild) */
  const learn = (todos, ledger, v) => {
    const m = load();
    const keys = new Set(Object.keys(m.versions));
    if (v) keys.add(v);
    if (rebuild) for (const k of ledger.keys()) keys.add(k);
    let changed = damaged;
    for (const k of keys) {
      const it = itemOf(todos, ledger, k);
      if (!it) continue; // pruned: the memory keeps the last word it learned
      const r = m.versions[k] || null;
      const by = lastWord(it);
      const at = by ? (Number(it.resolvedAt) || Number(it.clearedAt) || (r && r.resolvedBy === by && r.resolvedAt) || now()) : null;
      if (r && r.itemId === it.id && r.resolvedBy === by && (r.resolvedAt || null) === at) continue;
      m.versions[k] = { filedAt: (r && r.filedAt) || Number(it.createdAt) || now(), count: r && Number.isFinite(r.count) ? r.count : null, ...(r || {}), itemId: it.id, resolvedBy: by, resolvedAt: at };
      changed = true;
    }
    rebuild = false; damaged = false;
    if (changed) save(v);
  };
  const resolveAgent = (todos, x, t) => {
    try { todos.setStatus(x.id, 'done', 'agent'); } catch { return; }
    const v = typeof x[FACT] === 'string' ? x[FACT] : null;
    if (v && memory.versions[v]) setRec(v, { itemId: x.id, resolvedBy: lastWord(x), resolvedAt: t }); // a cleared item stays the owner's word
  };
  /** the open item's words follow the roster IN PLACE (one save + one broadcast, the id kept); its fact rides along */
  const patch = (todos, id, v, it) => {
    if (typeof todos.reshapeItems !== 'function') return false;
    try {
      return todos.reshapeItems((x) => {
        if (x.id !== id) return false;
        let changed = false;
        if (x[FACT] !== v) { x[FACT] = v; changed = true; }
        if (it && x.status === 'open' && !x.clearedAt && (x.text !== it.text || x.detail !== it.detail || JSON.stringify(x.i18n || null) !== JSON.stringify(it.i18n || null) || JSON.stringify(x.action || null) !== JSON.stringify(it.action || null))) {
          x.text = it.text; x.detail = it.detail; x.i18n = it.i18n;
          if (it.action) x.action = it.action; else delete x.action; // lane cli-self-measure: the «check again» press rides a FAIL / cannot-run / stopped item
          delete x.judged; // new words, no old verdict (the store's F2 rule)
          changed = true;
        }
        return changed;
      }) > 0;
    } catch { return false; }
  };
  function tick() {
    let acc = null, todos = null;
    try { acc = accounts(); todos = getTodos(); } catch { return null; }
    if (!acc || typeof acc.oatFileCaps !== 'function' || typeof acc.cliUnmeasuredNotice !== 'function' || !todos || typeof todos.add !== 'function') return null;
    const caps = acc.oatFileCaps() || {};
    const t = now();
    const unreadable = !caps.ok && (!caps.known || !caps.cli || caps.cli === 'unparsed');
    const v = unreadable || caps.ok ? null : (cliVersionOf(caps.cli) || String(caps.cli));
    if (!load()) return null;   // r3333 unit 3: the memory HELD — nothing filed, resolved or written (the pass waits; no person's act is stopped)
    const ledger = byFact(todos);
    learn(todos, ledger, v); // whatever the version read — learning is free, only the filing waits (r3 U4)
    // AN UNREADABLE VERSION IS NOT A VERDICT (acceptance r2 item 1): nothing resolves, nothing is filed, nothing is read
    if (unreadable) {
      if (!unreadableSaid) { unreadableSaid = true; log('[oat-file] claude CLI version unreadable — the unmeasured-CLI For-you item is left as it is until the version reads again'); }
      return null;
    }
    unreadableSaid = false;
    const open = [];
    for (const items of ledger.values()) for (const x of items) if (x.status === 'open') open.push(x);
    // MEASURED: every open item resolves itself (and no roster is read)
    if (caps.ok) { for (const x of open) resolveAgent(todos, x, t); readFor = null; return null; }
    for (const x of open) if (x[FACT] !== v) resolveAgent(todos, x, t); // the CLI moved on: that version's item is over
    if (inUse !== v) { inUse = v; if (memory.versions[v]) setRec(v, { usedAt: t }); }
    // the hub's own check moves the words (lane cli-self-measure): a new state of it is a new read, never 15 min later
    const lc = caps.local && typeof caps.local.state === 'string' ? caps.local : null;
    const key = `${v}|${lc ? lc.state + (lc.state === 'checking' && Number(lc.lateAt) && t >= Number(lc.lateAt) ? ':late' : '') : '-'}`;
    try { if (typeof acc.held === 'function' && acc.held()) return null; } catch { return null; }   // r3044 (5): the list UNREAD closes NOTHING (it is not «nobody left»); asked BEFORE the recheck stamp, so the lift is read at once (r3197)
    if (readFor === key && t - readAt < RECHECK_MS) return null;
    readFor = key; readAt = t;
    let n = null;
    try { n = acc.cliUnmeasuredNotice(); } catch { n = null; }
    if (n && cliVersionOf(n.cli) !== v) n = null;
    let item = itemOf(todos, ledger, v);
    if (n && n.unread) { readFor = null; const was = memory.versions[v], had = item && item.status === 'open' && was ? Number(was.count) || 0 : 0; if (!n.members.length || n.members.length < had) return null; }   // not known: no word that somebody is no longer left out
    if (!n || !Array.isArray(n.members) || !n.members.length) { for (const x of [item, ...(ledger.get(v) || [])]) if (x && x.status === 'open') resolveAgent(todos, x, t); return null; } // nobody left out for it
    const rec = memory.versions[v] || null;
    if (rec && ownerWord(rec.resolvedBy)) return null; // the owner's word is FINAL for this version (learned this tick)
    const count = n.members.length;
    const it = n.item;
    // NEVER A TEXT MERGE ONTO A RESOLVED ITEM (r3 (a)): add() re-opens a same-text item whatever its status — an item
    // with these exact words but no fact (filed before r3) IS this version's item: it is adopted, never merged into
    if (!item) {
      let same = null;
      try { same = todos.idsWhere((i) => ours(i) && i.text === it.text && !i.clearedAt && (i[FACT] == null || i[FACT] === v)).map((id) => todos.get(id)).filter(Boolean)[0] || null; } catch { same = null; }
      if (same) {
        patch(todos, same.id, v, null);
        if (ownerWord(lastWord(same))) { setRec(v, { filedAt: Number(same.createdAt) || t, itemId: same.id, count, resolvedBy: lastWord(same), resolvedAt: Number(same.resolvedAt) || t }); return null; }
        item = same;
      }
    }
    if (item) {
      if (item.status !== 'open') {
        try { todos.setStatus(item.id, 'open', 'agent'); } catch { return null; } // the agent closed it (nobody was left out): the same item again
        log(`[oat-file] claude CLI ${v} is not measured: ${count} pool member(s) cannot be placed again — the For-you item is re-opened`);
      }
      const was = rec && Number.isFinite(rec.count) ? rec.count : null;
      if (patch(todos, item.id, v, it) && was != null && was !== count) log(`[oat-file] claude CLI ${v} is not measured: the For-you item now counts ${count} pool member(s) (was ${was})`); // never the item's words (record-clear census)
      let live = null; try { live = todos.get(item.id); } catch { live = null; }
      const by = live ? lastWord(live) : null; // a word the owner gave INSIDE the patch's own broadcast is kept (r3 (c))
      setRec(v, { filedAt: (rec && rec.filedAt) || Number(item.createdAt) || t, itemId: item.id, count, resolvedBy: by, resolvedAt: by ? (Number(live.resolvedAt) || t) : null });
      return null;
    }
    let id = null;
    try { const r = todos.add(ITEM_KEY, { origin: 'pool', kind: 'notice', urgency: 'high', by: 'agent', sessionName: 'Manage Agents', text: it.text, detail: it.detail, i18n: it.i18n, ...(it.action ? { action: it.action } : {}) }); id = (r && (r.id || (r.item && r.item.id))) || null; }
    catch (e) { log(`[oat-file] the unmeasured-CLI For-you item was not filed — ${e && e.message}`); }
    if (id) { patch(todos, id, v, null); setRec(v, { filedAt: t, itemId: id, count, resolvedBy: null, resolvedAt: null, usedAt: t }); }
    log(`[oat-file] claude CLI ${n.cli} is not measured: ${count} pool member(s) cannot be placed until it is (their token files are kept) — For-you item ${id ? 'filed' : 'NOT filed'}`); // never the item's words (record-clear census)
    return id;
  }
  return { tick };
}

module.exports = { create, ITEM_KEY, FACT, RECHECK_MS, VERSIONS_MAX };
