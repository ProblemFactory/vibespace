'use strict';
/**
 * THE THREE EVENTS THAT WOULD HAVE SHOWN THE 2026-10-19 INCIDENT REACH THE OWNER (lane device-act-audit, design q-042 D10).
 *
 * What a stolen hub does to the paired machines starts with one of three things, and before this lane none of them said a
 * word anywhere but a journal line: a pairing command was MINTED (whoever runs it joins a machine to this hub), a device
 * DIALED IN FROM AN ADDRESS it never used (the token is somewhere else now), and the hub PUSHED NEW CODE to a device (a
 * hub that ships code owns the machine — src/agentd/client.js `_upgrade`). Each is ONE For-you item, urgent (a signed forward upgrade: a notice, decision 8 below):
 *   pairing-minted  {hostKey, machine, deviceId, by, from, generation} — who minted it (`by`: the owner's sign-in handle,
 *                   or `system:graduate`) and from which browser address; the one minter is src/server/dial-pairing.js
 *   new-address     {hostKey, machine, address, addressKey} — hosts.noteDial's known set (src/hosts.js `knownFrom`, keyed
 *                   by src/device-acts.js addressKeyOf: IPv4, an IPv6 /64); a relay / ingress (loopback) is never news
 *   upgrade-pushed  {hostKey, machine, from, to, by, code} — device-upgrade-watch's `begun` (every transport's door);
 *                   `code: 'bad-signature'` (lane device-bundle-signing) = the SAME kind, the refusal's words — that lane
 *                   only sets the code. This machine's own daemon (`local`) is the hub itself: never an item.
 * DECISION 8 (design q-044, lane foryou-folds): an upgrade whose signature PASSED (`code` empty) to a NEWER version is a
 * NOTICE (kind notice, normal — the grey count; a fleet roll of 18 machines filed 18 urgent rows) — a bad signature, a
 * DOWNGRADE (`to` older than `from`) or a version we cannot compare stays URGENT (`upgradeIsNotice`).
 * FORM A (device-update unit 3, the owner 2026-12-21, 主开发 r14914 (5)) SUPERSEDES THE NOTICE: that ordinary push files NOTHING —
 * its one line in the machine's activity record is its audit; the urgent three are unchanged. The laws below that SETTLE notices
 * (2: at the machine's hello, its removal; 4: the pile at the load) stay for the notices a hub up to the release filed.
 * FILED ONCE PER EVENT: a dedup key per event (the pairing's generation, the address, from → to + code) in a bounded ledger
 * (data/device-alerts.json, atomic tmp + rename) — a hub restart, a retried upgrade, a re-dial never file it again.
 * RESOLVED BY THE OWNER'S CLICK: an URGENT item is never retracted by the system (an urgent item that heals itself is one nobody read).
 * ROW B-a824 (主开发 r12939, lane hub-loop-stalls — six upgrade notices refused «this session already has 20 open items» while the
 * journal said «told the owner»; from then on every machine alert of this key was dropped in silence, the two urgent ones among them):
 *   1. THE HUB's OWN ALERTS ARE NEVER REFUSED BY THE LIMIT MEANT FOR AN AGENT THAT LOOPS — every filing passes `openCap` OPEN_CAP (the
 *      list's own door for a producer whose domain bounds its items: one item an event key, the ledger's bound).
 *   2. AN UPGRADE NOTICE GOES BY ITSELF: ONE open a machine (itemKey `upg:<hostKey>` — a newer push takes the older one's place, in
 *      place; a notice filed before the key, of the same machine, is settled at that filing), settled (`system`) when that machine's
 *      agent says hello at the pushed version or a newer one (device-upgrade-watch `answered` → settleUpgrades).
 *   3. NOT FILED IS NEVER «TOLD»: the event is marked seen only once its item is in the list; a refusal is said by its CODE and the
 *      event stays unseen — filed at its next call, or (a held list: todos-unread) at the list's read (whenRead).
 *   4. WHAT PILED UP IS SETTLED BY THE HUB, ONCE, AT THE LOAD: of each machine's open upgrade notices all but the newest (the newest
 *      goes at that machine's hello at its version — no record keeps a machine's running version across a restart); off the start's
 *      turn (schedule), by the list's own batch door (one save, one broadcast — no synchronous write), at the list's read when held.
 * The words are STRUCTURE beside the English (`i18n` — the client words them in the device's language).
 */
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js'); // the store-read law: a ledger that cannot be read is HELD, never read as «first run»
const DA = require('../device-acts.js');

const INBOX_KEY = 'machines'; // the tray's jump lands on Manage Agents → Machines (the card's 「活动…」 is one click away)
const LEDGER_MAX = 500;
const OPEN_CAP = LEDGER_MAX;   // B-a824 law 1: the hub's own alerts are bounded by their own domain — never by the list's twenty a key
const RESOLVED_BY = 'system';   // B-a824 laws 2 + 4: a notice the hub settles itself (device-upgrade-watch's word for its own retracts)
const TODOS_UNREAD = 'todos-unread';   // src/user-todos.js: its refusal while the list cannot be read (held)
const KINDS = Object.freeze(['pairing-minted', 'new-address', 'upgrade-pushed']);
const i18nKey = (s) => s;
const nameOf = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 80) || 'a machine';
const verOf = (v) => (typeof v === 'string' && /^[0-9A-Za-z][0-9A-Za-z.+-]{0,39}$/.test(v) ? v : '?');
const addrOf = (a) => String(a == null ? '' : a).replace(/[^0-9A-Za-z.:%\[\]-]/g, '').slice(0, 64) || '?';
const whoOf = (by) => (DA.validBy(by) ? by : 'nobody named');
const fill = (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => (p[n] == null ? '' : String(p[n])));

/** Decision 8: a pushed upgrade is a NOTICE only when its signature passed (no `code`) and it goes FORWARD — every
 *  dotted number of `to` compared with `from`; a downgrade, an equal or an unreadable version stays urgent. */
const verParts = (v) => (/^\d+(\.\d+)*$/.test(String(v)) ? String(v).split('.').map(Number) : null);
function upgradeIsNotice(f = {}) {
  if (f.code) return false;
  const a = verParts(f.from), b = verParts(f.to);
  if (!a || !b) return false;
  for (let k = 0; k < Math.max(a.length, b.length); k++) { const x = a[k] || 0, y = b[k] || 0; if (y !== x) return y > x; }
  return false;
}

/** The item's words for one event → {key, text, detail, i18n, notice?} | null (an event that is not news). */
function itemOf(kind, f = {}) {
  const machine = nameOf(f.machine);
  if (kind === 'pairing-minted') {
    const p = { machine, by: whoOf(f.by), from: addrOf(f.from || 'this server'), generation: Number(f.generation) || 1 };
    const T = i18nKey('New pairing command for {machine} — made by {by} from {from}');
    const D1 = i18nKey('A pairing command for {machine} was made (pairing {generation}) by {by}, from the browser address {from}. Whoever runs it connects that machine to this VibeSpace.');
    const D2 = i18nKey("If you did not make it: Remote → {machine} → Pairing command → Generate a new command (it retires this one), then read the machine card's Activity….");
    return { key: `pair:${String(f.deviceId || f.hostKey || '').slice(0, 64)}:${p.generation}`, ...words(T, [D1, D2], p) };
  }
  if (kind === 'new-address') {
    const p = { machine, address: addrOf(f.address) };
    const T = i18nKey('{machine} connected from a new address: {address}');
    const D1 = i18nKey('{machine} connected to this VibeSpace from {address} — an address it has not connected from before.');
    const D2 = i18nKey("If that is not where the machine is: Remote → {machine} → Pairing command → Generate a new command, then read the machine card's Activity….");
    return { key: `addr:${String(f.hostKey || '').slice(0, 64)}:${String(f.addressKey || f.address || '').slice(0, 64)}`, ...words(T, [D1, D2], p) };
  }
  if (kind === 'upgrade-pushed') {
    if (String(f.hostKey || '') === 'local') return null; // the hub's own daemon: the hub itself
    const p = { machine, from: verOf(f.from), to: verOf(f.to), by: whoOf(f.by || 'system:device-upgrade') };
    const bad = f.code === 'bad-signature';
    const T = bad ? i18nKey('{machine} refused an agent update with a bad signature ({from} → {to})') : i18nKey('Agent update pushed to {machine}: {from} → {to}');
    const D1 = bad
      ? i18nKey('This VibeSpace sent {machine} a device agent ({from} → {to}, asked by {by}) that is not signed by the release key; the machine refused it and keeps running {from}.')
      : i18nKey('This VibeSpace sent {machine} a new device agent ({from} → {to}), asked by {by}; the machine runs it as soon as it lands.');
    const D2 = bad
      ? i18nKey("Someone may control this hub: read the machine card's Activity…, and rotate this hub's secrets before anything else.")
      : i18nKey("Expected after this VibeSpace was updated. An update you did not expect means someone else may control this hub — read the machine card's Activity….");
    return { key: `upg:${String(f.hostKey || '').slice(0, 64)}:${p.from}:${p.to}:${bad ? 'bad-signature' : 'ok'}`, ...words(T, [D1, D2], p), ...(upgradeIsNotice({ ...f, from: p.from, to: p.to }) ? { notice: true } : {}) };
  }
  return null;
}
function words(T, lines, p) {
  return { text: fill(T, p), detail: lines.map((l) => fill(l, p)).join('\n'), i18n: { text: { key: T, params: p }, detail: lines.map((l) => ({ key: l, params: p })) } };
}
// B-a824: an open upgrade NOTICE of this module — its words' own key (read off itemOf, one spelling), the machine and the version it names
const UPG_NOTICE_KEY = itemOf('upgrade-pushed', { hostKey: 'h', machine: 'm', from: '1', to: '2' }).i18n.text.key;
const paramsOf = (i) => (i && i.i18n && i.i18n.text && i.i18n.text.params) || {};
const isUpgNotice = (i) => !!i && i.sessionKey === INBOX_KEY && i.status === 'open' && !i.clearedAt && i.kind === 'notice' && !!i.i18n && !!i.i18n.text && i.i18n.text.key === UPG_NOTICE_KEY;
/** `v` at or past `t` — every dotted number compared (an unreadable one: never) */
function atOrPast(v, t) {
  const a = verParts(v), b = verParts(t);
  if (!a || !b) return false;
  for (let k = 0; k < Math.max(a.length, b.length); k++) { const x = a[k] || 0, y = b[k] || 0; if (x !== y) return x > y; }
  return true;
}
const codeOf = (e) => String((e && (e.code || e.name)) || 'an error').slice(0, 40);   // a refusal said by its code, never its words
/** B-a824 law 3 (+ r12972 (a)): WHAT WAITS FOR FOR YOU's READ — a held list refused it (todos-unread): one entry a key, all run once at
 *  the read (the list's whenRead). ONE helper for device-alerts and device-upgrade-watch. → atRead(key, fn) */
function owedAtRead({ userTodos = null, log = () => {}, step = 'device-alerts' } = {}) {
  const owed = new Map();
  let waiting = false;
  return function atRead(key, fn) {
    owed.set(key, fn);
    if (waiting || !userTodos || typeof userTodos.whenRead !== 'function') return;
    waiting = true;
    userTodos.whenRead(() => {
      waiting = false;
      const fns = [...owed.values()]; owed.clear();
      for (const f of fns) { try { f(); } catch (e) { log(`[${step}] a step owed at For you's read failed (${codeOf(e)})`); } }
    }, step);
  };
}

// THE LEDGER OFF THE LOOP (lane lg-store-writes, 主开发 2026-11-20 03:10Z — its temp + rename held the owner's hub once in the
// first hour of 2.369.412): the bytes go to the store writer by name (made at the write; mode 0600). THE HOLD (the store-read law):
// the release read ANY failure as «first run» — an EMPTY ledger the next filing wrote over the file it could not read (every alert
// it had told would be told again). A read that failed, or bytes that are not the ledger, HOLD: the file is never written over (the
// save and its producer refuse), the alerts are STILL FILED (a security event is never kept from the person — deduped in memory
// meanwhile), read again off the loop; at the lift the file's keys and the ones filed meanwhile are merged and written. The ledger
// has no other reader; the hub's stop lands it with every store (the writer's exit flush). A crash between a filing and the
// ledger's landing files that alert once more at the next event — told twice, never missed.
const LEDGER_VALID = (j) => !!j && typeof j === 'object' && !Array.isArray(j) && !!j.seen && typeof j.seen === 'object' && !Array.isArray(j.seen);
function create({ userTodos = null, dataDir = null, log = () => {}, now = () => Date.now(), writer = null, unreadRetry = null, schedule = (fn) => setImmediate(fn) } = {}) {
  const ledgerFile = dataDir ? path.join(dataDir, 'device-alerts.json') : null;
  let seen = {}; // dedup key → at (filed)
  let held = null, heldSaveSaid = false, heldT = null, heldTries = 0, heldP = null;
  const W = () => writer || require('../store-writer.js').storeWriter();
  function holdLedger(a) {
    held = { code: a.code, why: a.why };
    log(`[device-alerts] device-alerts.json could not be read (${a.code}: ${a.why}) — held: nothing is written over it, alerts are still filed, it is read again off the main loop`);
    retrySoon();
  }
  function retrySoon() {
    if (heldT || !held) return;
    const t = heldT = setTimeout(() => { heldT = null; readAgain().catch((e) => { log(`[device-alerts] the ledger's read again failed: ${(e && e.message) || e}`); retrySoon(); }); }, SR.retryDelay(++heldTries, unreadRetry || undefined));
    t.unref?.();
  }
  /** ONE read again of a held ledger, off the loop → lifted: the file's keys and the ones filed meanwhile, merged, written */
  async function readAgain() {
    if (!held || heldP) return;
    retrySoon();
    const p = heldP = fs.promises.readFile(ledgerFile, 'utf-8').then((text) => ({ text }), (error) => ({ error }));
    const read = await p; heldP = null;
    if (!held) return;
    const a = SR.storeAnswer(read, { valid: LEDGER_VALID });
    if (a.state !== 'data') { held.code = a.state === 'missing' ? 'ENOENT' : a.code; return; }   // a file GONE since the hold stays held
    held = null; heldSaveSaid = false;
    if (heldT) { clearTimeout(heldT); heldT = null; }
    seen = { ...a.value.seen, ...seen };
    log(`[device-alerts] device-alerts.json read again: ${Object.keys(seen).length} key(s) — the hold is lifted`);
    save();
  }
  if (ledgerFile) {
    // A LOAD READS WHAT THIS PROCESS STILL OWES (as the decision engine's): a ledger made again in the same process (a suite's restart)
    // lands the write the last one handed the writer BEFORE it reads; a hub's boot owes nothing (pending() is false: no wait)
    try { const w0 = W(); if (typeof w0.pending === 'function' && w0.pending(ledgerFile) && typeof w0.flushSync === 'function') w0.flushSync([ledgerFile]); } catch { /* read as it is */ }
    let read; try { read = { text: fs.readFileSync(ledgerFile, 'utf-8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: LEDGER_VALID });
    if (a.state === 'data') seen = a.value.seen;
    else if (a.state !== 'missing') holdLedger(a);   // a missing file is the first run; anything else HOLDS
  }
  const produce = () => { if (held) throw Object.assign(new Error('device-alerts.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' }); return JSON.stringify({ version: 1, seen }, null, 2); };
  function save() {
    if (!ledgerFile) return;
    if (held) { if (!heldSaveSaid) { heldSaveSaid = true; log('[device-alerts] the ledger\'s write was refused: device-alerts.json could not be read, and nothing is written over it until it reads'); } return; }
    const keys = Object.keys(seen);
    if (keys.length > LEDGER_MAX) for (const k of keys.sort((a, b) => seen[a] - seen[b]).slice(0, keys.length - LEDGER_MAX)) delete seen[k];
    try { W().dirty(ledgerFile, { name: 'device-alerts.write', mode: 0o600, produce, onWritten: (ok, e) => { /* r12716 (2): a DROP is the writer's own line, once an episode */ if (!ok && !(e && e.code === 'EDROPPED')) log(`[device-alerts] ledger not written: ${(e && (e.code || e.message)) || 'an error'} — kept in memory, the store writer retries`); } }); }
    catch (e) { log(`[device-alerts] ledger not written: ${e.message}`); }
  }
  // B-a824 law 3: WHAT WAITS FOR FOR YOU's READ — a held list refused it (todos-unread)
  const listHeld = () => { try { return !!(userTodos && typeof userTodos.isHeldUnread === 'function' && userTodos.isHeldUnread()); } catch { return false; } };
  const atRead = owedAtRead({ userTodos, log, step: 'device-alerts' });
  /** File ONE urgent item for an event (once per its key) — a signed forward upgrade files none (form A). → {filed, key, id?, code?, quiet?} | null */
  function file(kind, facts = {}) {
    if (!KINDS.includes(kind)) return null;
    const w = itemOf(kind, facts);
    if (!w) return null;
    // device-update unit 3 — THE OWNER's FORM A (2026-12-21, 主开发 r14914 (5)): an ORDINARY push (its signature passed, a newer version)
    // files NO notice: since design q-042 D2 a device lands only what its pinned release key signed, so a hub that is not the release's
    // cannot make one up; the push stays ONE line of that machine's activity record (its audit). A bad signature, an older version and
    // a first trust keep their URGENT items, unchanged
    if (kind === 'upgrade-pushed' && w.notice) { log(`[device-alerts] upgrade-pushed ${String(facts.hostKey || '').slice(0, 64) || '?'} ${paramsOf(w).from} → ${paramsOf(w).to} — an ordinary signed update: no notice (its activity line keeps it)`); return { filed: false, key: w.key, quiet: true }; }
    if (seen[w.key]) return { filed: false, key: w.key, again: true };
    // B-a824 law 3: the event is SEEN only once its item is in the list — a refusal is said by its code, never «told», and the event
    // stays unseen (filed at its next call; a held list's refusal at the list's read)
    let id = null, code = 'no-list';
    if (userTodos) {
      try {
        const it = userTodos.add(INBOX_KEY, { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: 'urgent', by: 'agent', sessionName: 'Machines', openCap: OPEN_CAP });
        id = it && it.id ? it.id : null;
        if (!id) code = 'no-id';
      } catch (e) { code = codeOf(e); }
    }
    const hkOf = String(facts.hostKey || facts.deviceId || '').slice(0, 64) || '?';
    if (!id) {
      // r12972 (b): what is TRUE — not filed, by its code; owed to the list's read where the read can cure it (a held list). No «next
      // call» is promised: a new address is remembered before its alert, a pairing is told once a generation
      const owed = code === TODOS_UNREAD;
      if (owed) atRead(w.key, () => file(kind, facts));
      log(`[device-alerts] ${kind} ${hkOf} NOT filed (${code}) — the owner was not told; the event stays unseen${owed ? ", owed to For you's read" : ''}`);
      return { filed: false, key: w.key, id: null, code };
    }
    seen[w.key] = now();
    save();
    // r12943: the journal names the machine by its KEY and the versions — never the item's words (a name a person gave the machine)
    const vers = kind === 'upgrade-pushed' ? ` ${paramsOf(w).from} → ${paramsOf(w).to}` : '';
    log(`[device-alerts] ${kind} ${hkOf}${vers} — told the owner (For you, urgent)`);
    return { filed: true, key: w.key, id };
  }
  /** B-a824 laws 2 + 4: settle the open upgrade NOTICES `pred` picks, by the list's own batch door (one save, one broadcast) → how many */
  function settleWhere(pred) {
    if (!userTodos || typeof userTodos.idsWhere !== 'function' || typeof userTodos.setStatusMany !== 'function' || listHeld()) return 0;
    let ids = [];
    try {
      ids = userTodos.idsWhere((i) => isUpgNotice(i) && pred(i));
      if (ids.length) userTodos.setStatusMany(ids, 'done', RESOLVED_BY);
    } catch (e) { log(`[device-alerts] ${ids.length} upgrade notice(s) not settled (${codeOf(e)})`); return 0; }
    return ids.length;
  }
  /** B-a824 law 2: a machine's agent said hello at `version` (device-upgrade-watch `answered`) — its upgrade notice whose pushed version
   *  it now runs (or a newer one) is settled: the keyed one (`upg:<hostKey>`), and one filed before the key under the same machine name */
  function settleUpgrades({ hostKey, version, machine = null } = {}) {
    const hk = String(hostKey || '').slice(0, 64), v = verOf(version);
    if (!hk || !verParts(v)) return 0;
    if (listHeld()) { atRead(`hello:${hk}`, () => settleUpgrades({ hostKey, version, machine })); return 0; }
    const name = machine ? nameOf(machine) : null;
    const n = settleWhere((i) => (i.itemKey === `upg:${hk}` || (!i.itemKey && name !== null && paramsOf(i).machine === name)) && atOrPast(v, paramsOf(i).to));
    if (n) log(`[device-alerts] ${n} upgrade notice(s) settled — the machine said hello at ${v}`);
    return n;
  }
  /** B-a824 follow (r12972 (d)): a machine UNPAIRED (hosts.remove, once its removal landed — server.js hosts.onHostRemoved): its
   *  upgrade notice goes (the keyed one; one filed before the key, by the machine's name) — a notice that never goes is what law 2 forbids */
  function settleRemoved(hostKey, machine = null) {
    const hk = String(hostKey || '').slice(0, 64);
    if (!hk) return 0;
    if (listHeld()) { atRead(`removed:${hk}`, () => settleRemoved(hostKey, machine)); return 0; }
    const name = machine ? nameOf(machine) : null;
    const n = settleWhere((i) => i.itemKey === `upg:${hk}` || (!i.itemKey && name !== null && paramsOf(i).machine === name));
    if (n) log(`[device-alerts] ${hk}: ${n} upgrade notice(s) settled — the machine was removed`);
    return n;
  }
  /** B-a824 law 4: AT THE LOAD, ONCE — of each machine's open upgrade notices all but the newest are settled (the newest goes at that
   *  machine's hello at its version: law 2). A second load finds one a machine and settles nothing. r12972 (c): a machine is its KEY
   *  where the notice carries one (two machines of one name keep a notice each); the name only for the release's unkeyed notices. */
  function settlePile() {
    if (!userTodos || typeof userTodos.idsWhere !== 'function' || typeof userTodos.get !== 'function') return 0;
    if (listHeld()) { atRead('pile', settlePile); return 0; }
    const newest = new Map();   // the machine (its key, else — the release's unkeyed notice — its name) → the newest open notice {id, at}
    try {
      for (const id of userTodos.idsWhere(isUpgNotice)) {
        const it = userTodos.get(id); if (!it) continue;
        const m = it.itemKey ? `key:${it.itemKey}` : `name:${paramsOf(it).machine}`, at = Number(it.createdAt) || 0, b = newest.get(m);
        if (!b || at >= b.at) newest.set(m, { id, at });
      }
    } catch (e) { log(`[device-alerts] the load's upgrade notices were not read (${codeOf(e)})`); return 0; }
    const keep = new Set([...newest.values()].map((x) => x.id));
    const n = settleWhere((i) => !keep.has(i.id));
    if (n) log(`[device-alerts] at the load: ${n} upgrade notice(s) superseded by a newer one of the same machine — settled; ${keep.size} machine(s) keep their newest until its hello at that version`);
    return n;
  }
  if (userTodos) schedule(() => { try { settlePile(); } catch (e) { log(`[device-alerts] the load's settle failed (${codeOf(e)})`); } });   // law 4: off the start's turn
  return { file, settleUpgrades, settleRemoved, settlePile, seen: () => ({ ...seen }), held: () => !!held, INBOX_KEY };
}

module.exports = { create, itemOf, upgradeIsNotice, atOrPast, codeOf, owedAtRead, KINDS, INBOX_KEY, OPEN_CAP };
