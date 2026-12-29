'use strict';
/**
 * A STUCK DEVICE-AGENT UPGRADE REACHES THE USER (lane device-upgrade-stuck, 2026-10-03).
 *
 * The hub upgrades a device's agent at every hello whose version differs from the bundle it ships; the 2.330.0 loop
 * breaker gives up after 3 attempts and keeps the link (src/agentd/client.js). That give-up was a journal line and an
 * `agentd-upgrade-stuck` event — `_onUpgradeStuck` was never assigned — so the owner's Windows machine sat on agent
 * 2.369.199 (its self-upgrade cannot land on Windows) and every command read "exit 1" with nothing anywhere saying why.
 *
 * THE ONE DOOR for every transport (dial, ssh, the local daemon): `hosts.onAgentUpgrade(event, facts)` → here.
 *   stuck   ONE For-you item per (device, expected version) — the machine, from → to, what no longer works on the old
 *           agent when it is KNOWN (a Windows agent without run-shell: running commands), and the one step (rerun the
 *           install command). Re-armed when a NEWER expected version fails too (the older item is retracted as
 *           superseded); never re-filed for the same version (a dismissed item stays dismissed; a hub restart or the
 *           10-min retry cycle gives up again into the same ledger row).
 *   matched the device reported the expected version — the item is retracted (`system`), the row's line goes away.
 * `rowOf(hostKey)` → `{from, to, at, lost}` for the /api/hosts row (`agentUpgrade`), the machine row's line.
 * A DEVICE THAT NEVER CAME BACK (lane win-upgrade-pipe, 2026-10-04): the owner's Windows agent died in its 2.369.205
 * re-exec (named pipe EADDRINUSE) — the hub logged "upgrading (attempt 1/3)", the device never dialled back, and nothing
 * spoke (`stuck` needs a device that answers). `begun` arms a deadline per device (persisted: a hub restart keeps it),
 * every hello is `answered`; a device silent GONE_AFTER_MS after its upgrade began gets ONE For-you item per (machine,
 * version) — `sweep()` (a 30 s unref'd tick) files it, `answered` retracts it (`system`) when the device dials in.
 * The ledger is data/device-upgrades.json (the store writer's — written, synced and renamed on its thread, B-574d): it outlives the in-memory upgrade ledger and restarts.
 * A PUSH IS NEWS (lane device-act-audit): `begun` also files the URGENT `upgrade-pushed` item (src/server/device-alerts.js —
 * once per device and from → to; the hub's own daemon never), the third of the three events of design q-042 D10.
 * A REFUSED UPGRADE (lane device-bundle-signing, design q-042 D2): `refused` with the code —
 *   a device refused the bundle (bad-signature / unknown-key / version-mismatch / malformed / unsigned): ONE URGENT For-you
 *           item per (device, version, code) — the machine, from → to, the code, the key, who pushed. The hub never pushes
 *           that bundle again; a later `matched` drops the row but never retracts the item (a refusal stays a fact).
 *   unsigned-local-build — THIS hub will not push (its build is not the signed release): the row's line only, no item.
 *   downgrade (fix r2, verify-r1 RED-1) — the device refused a validly signed release OLDER than one it ran: the same
 *           urgent item in its own words (「有人向 <machine> 推送了旧版本 X」, who pushed).
 * THE UNIT's CURE BEFORE AN UPDATE (row B-43ba road (i), 主开发 r10402 (C) R7): `cure` — what the hub's read of a paired Linux
 *   machine's unit found at a hello whose update was due (src/agentd/client.js _cureThenUpdate, src/device-unit-cure.js):
 *   held    the update WAITS (never pushed): the row's line says why and what the manager read, with the hand command; a repeat at
 *           a later hello is counted on the same record (its count, its last time), said in the log only when the why changes;
 *   cured   the hub wrote the cured text and read it back — a FACT kept on the row with its time (`did`), never retracted;
 *   fine    nothing to do (outside its unit, or already cured) — the held line goes; a fine hello with nothing held writes no file
 *           and repaints nothing (r10606).
 *   What the hub CHANGED on the machine is said on the row while it waits (r10606 R1, `wrote`: 'yes' the cured text written and its
 *   manager did not confirm it; 'sent' the cure went and its answer did not come back) — kept across the holds until the hold goes.
 *   The hand lines are served only for a hold they cure (r10606 R2, UC.HAND_CURES).
 *   No tray item and no toast (R7): the machine's own row and the hub's log. Kept in the same record (`cures`).
 * A FIRST TRUST (fix r2, verify-r1 RED-2): `trusted` — a device that trusted NO release key pinned the key set of the first
 *   validly signed release: ONE URGENT item per (device, keys) naming the fingerprints, never retracted; no row change.
 */
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');   // B-f276 (lane lg-remote-hardening, 主开发 r4718): device-upgrades.json under the store-read law…
const HOLD = require('../store-read-hold.js');   // …and its hold: a failed read held, never read as a first run
const XS = require('../exit-shell.js');
const UC = require('../device-unit-cure.js');   // B-43ba road (i): the hand lines and the restart, served with the row (the client never loads the module)

const INBOX_KEY = 'machines'; // the panel's jump lands on Manage Agents → Machines (src/lib/user-todos-actions.js)
const RESOLVED_BY = 'system';
const i18nKey = (s) => s;
// a healthy device re-dials within seconds of its re-exec (the Linux box: 17 s); 5 min of silence is a dead agent
const GONE_AFTER_MS = 5 * 60 * 1000;
const { OPEN_CAP, codeOf, owedAtRead } = require('./device-alerts.js');   // B-a824 law 1 (主开发 r12943): the hub's own URGENT items are never held by the agents' limit; a refusal said by its code (one helper)
const { verOf } = require('../agentd-signature.js'); // THE version grammar (one copy: the hello's verdict judges by it too)
const nameOf = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 80) || 'a machine';

/** What no longer works on the old agent, when it is KNOWN from its hello — 'commands' | null. */
function lostOf({ platform = null, capabilities = null } = {}) {
  return Array.isArray(capabilities) && !XS.canRunLine(platform, capabilities) ? 'commands' : null;
}
// device-update unit 3 — THE OWNER's FORM A (2026-12-21, 主开发 r14914; the card int359/owner-cards/ask-2026-12-21-agent-update-what-you-see):
// ONE item a machine, only on failure, filed at the THIRD failed try of a version and re-worded IN PLACE at each later one; at the end of
// its marks (or the release's three) it becomes «stopped»; it goes by itself once the machine stands at the version. The last try's
// closed word is said as a SENTENCE — every word a try can write has one (src/agentd/client.js TRY_CODES; a census holds them equal),
// never the word itself.
const CAUSE_WORDS = Object.freeze({
  'transfer-stalled': i18nKey('the machine stopped taking the update part way, its connection stuck'),
  'landing-silent': i18nKey('the machine took the whole update but never said whether it installed it'),
  'try-ceiling': i18nKey('the update took too long and was stopped'),
  'link-lost': i18nKey('the connection dropped during the update'),
  'landing-error': i18nKey('the machine could not install this update and gave no reason'),   // «this update», never «install the …»: the machine-needs net (src/machine-needs.js NET) reads «install the» beside «machine» as a need — this is an outcome
  'not-converged': i18nKey('the machine installed it but came back at the old version'),
  'unsigned-local-build': i18nKey('this VibeSpace\'s own agent build is not the signed release, so it sends none'),
  error: i18nKey('this VibeSpace hit a problem of its own while sending the update'),
  'bundle-not-synced': i18nKey('the machine could not write the update to its disk (is it full?)'),
  'disk-refused': i18nKey('the machine could not write the update to its disk (is it full?)'),   // B-a89e: the same for a person; tried again at the spaced marks
  'op-not-allowed': i18nKey('the machine\'s own settings do not allow agent updates'),
  malformed: i18nKey('the machine could not read the update it was sent'),
  'version-mismatch': i18nKey('the update\'s version did not match its signature'),
  'unknown-key': i18nKey('the update was signed by a key the machine does not trust'),
  'bad-signature': i18nKey('the update\'s signature did not check'),
  unsigned: i18nKey('the update carried no signature'),
  downgrade: i18nKey('the update was older than a version the machine already ran'),
});
const CAUSE_NONE = i18nKey('no cause was said');   // the release's shape: three tries counted with no failure written
const CAUSE_UNKNOWN = i18nKey('a reason this VibeSpace does not know');   // a device's own word by shape, outside the closed list
// round 396 S4: a throw of the hub's OWN that carries a runtime error's code (Node's ERR_… / E…) is «a problem of its own», never «a
// reason this VibeSpace does not know» — round 398: ONLY when the client says the end was the hub's own error (`own`), never for a word
// a device sent (an older device's «ENOSPC» stays its own word: the unknown sentence)
const RUNTIME_CODE = /^(?:ERR_[A-Z0-9_]+|E[A-Z0-9]{2,})$/;
const causeKeyOf = (code, own = false) => (code == null || code === '' ? CAUSE_NONE : Object.prototype.hasOwnProperty.call(CAUSE_WORDS, code) ? CAUSE_WORDS[code] : own === true && RUNTIME_CODE.test(code) ? CAUSE_WORDS.error : CAUSE_UNKNOWN);
/** The machine's ONE item's words — English text + the same sentences as STRUCTURE (the client words them per device): trying (the
 *  next try as a clause the client words: its time while ahead, what it waits for once passed) or stopped; the commands line. */
function itemOf({ machine, from, to, lost, tries = 3, code = null, nextAt = 0, final = false, own = false }) {
  const m = nameOf(machine);
  const T = final ? i18nKey("Stopped updating {machine}'s agent") : i18nKey("{machine}'s agent could not update to {to} yet");
  const D_TRIED = i18nKey('Tried {tries} times. The last try: {cause}.');
  const D_NEXT = i18nKey('It tries again by itself {when}.');
  const D2 = i18nKey('What does not work there until it is updated: running commands (vibespace-exit run) — this agent cannot run them on Windows.');
  const fill = (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => (p[n] == null ? '' : typeof p[n] === 'object' ? (p[n].key ? fill(p[n].key, p[n].params || {}) : '') : String(p[n])));
  const n = Math.max(3, Math.floor(Number(tries) || 3)), at = Number(nextAt) || 0;
  const p = { machine: m, from, to };
  const tried = { key: D_TRIED, params: { tries: n, cause: { key: causeKeyOf(code, own), params: {} } } };
  // the card's words, made true when read (round 396 W1 + W2): stopped = its title and the tried line (no line of its own); trying = the
  // next try's time in the viewer's clock while it is ahead — a hello BEFORE that time tries nothing (and must not), so «or when the
  // machine next connects after that»; once the time has passed (or none is written) it says what it waits for: a connected, free machine
  const AHEAD = i18nKey('at {time}, or when the machine next connects after that');
  const WAITS = i18nKey('once the machine is connected and free');
  const when = at ? { at, key: AHEAD, gone: WAITS } : { key: WAITS, params: {} };
  const lines = [tried, ...(final ? [] : [{ key: D_NEXT, params: { when } }]), ...(lost === 'commands' ? [{ key: D2 }] : [])];
  // the English text an agent reads names the WHOLE instant (test-task-injection §8: no sliced ISO time renders for an agent)
  const plain = (l) => (l.key === D_NEXT ? fill(D_NEXT, { when: at ? fill(AHEAD, { time: new Date(at).toISOString() }) : WAITS }) : fill(l.key, l.params || {}));
  return {
    text: fill(T, p),
    detail: lines.map(plain).join('\n'),
    i18n: { text: { key: T, params: p }, detail: lines },
  };
}
const AGENT_UPDATE_TYPE = 'agent-update-failed';   // src/foryou-actions.js ROWS: its one button «Try once more» (the press door)
const itemKeyOf = (key) => `agent-update:${String(key).slice(0, 160)}`;

/** The never-came-back item's words — the same shape as itemOf. */
function goneItemOf({ machine, to }) {
  const m = nameOf(machine);
  const T = i18nKey('{machine} stopped answering after its upgrade to {to} began — rerun its install command (Remote → {machine} → Pairing command)');
  const D1 = i18nKey('VibeSpace started updating the device agent on {machine} to {to}; the device has not connected since. This item resolves itself when it connects again.');
  const fill = (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => (p[n] == null ? '' : String(p[n])));
  const p = { machine: m, to };
  return { text: fill(T, p), detail: fill(D1, p), i18n: { text: { key: T, params: p }, detail: [{ key: D1, params: p }] } };
}

// THE UPDATE's TRY LEDGER (device-update unit 1, 主开发 r14718 / r14724 (3) / r14752 (A)): a road's tries of ONE bundle version —
// {expected, tries, gaveUp, mark, nextAt, code, bytes, size, final} (src/agentd/client.js reads and writes it). ONE map in memory,
// ONE RECORD A ROAD (a dial device 'dev:<id>', an ssh row 'host:<id>' — a graduated host's ssh road too: its two roads reach two agent
// processes that can stand at different versions), so a rebuilt manager never starts over; MIRRORED into the watch's record (`tries`, through the watch's door: the
// events 'tries-get' / 'tries-set') so a hub restart neither forgets a given-up version nor gives a restart loop fresh tries. A key
// the memory has not seen asks the record once; a record HELD unread answers nothing — the release's three tries, the hold said.
const TRY_LEDGERS = new Map();
const tryRecOf = (r) => ({ expected: verOf(r && r.expected) || null, tries: Math.max(0, Math.floor(Number(r && r.tries) || 0)), gaveUp: !!(r && r.gaveUp), spaced: !!(r && r.spaced), mark: Math.max(0, Math.floor(Number(r && r.mark) || 0)), nextAt: Number(r && r.nextAt) || 0, code: r && typeof r.code === 'string' ? r.code.replace(/[^\w-]/g, '').slice(0, 40) || null : null, bytes: r && Number.isFinite(r.bytes) ? r.bytes : null, size: r && Number.isFinite(r.size) ? r.size : null, final: !!(r && r.final), pushId: r && typeof r.pushId === 'string' ? r.pushId.replace(/[^0-9a-f]/g, '').slice(0, 16) || null : null });
function ledgerFor(key, { store = null } = {}) {
  const k = String(key || '').slice(0, 160);
  return {
    get: (expected) => {
      let r = TRY_LEDGERS.get(k);
      if (!r && store) { try { const s = store.get(k); if (s && typeof s === 'object') { r = tryRecOf(s); TRY_LEDGERS.set(k, r); } } catch { } }
      return r && r.expected === expected ? { ...r } : null;
    },
    set: (expected, rec) => { const r = tryRecOf({ ...rec, expected }); TRY_LEDGERS.set(k, r); if (store) { try { store.set(k, r); } catch { } } },
  };
}
const REFUSAL_CODES = ['bad-signature', 'unknown-key', 'version-mismatch', 'malformed', 'unsigned', 'downgrade'];
const keyOf = (k) => (typeof k === 'string' && /^[0-9a-f]{16}$/.test(k) ? k : null);
/** The refused-upgrade item's words (an URGENT item) — the same shape as itemOf. */
function refusedItemOf({ machine, from, to, code, keyId = null, by = null, floor = null }) {
  const m = nameOf(machine);
  if (code === 'downgrade') {
    const T = i18nKey('{machine}: someone pushed an OLDER agent version ({to}) — refused');
    const D1 = i18nKey('The device agent on {machine} runs {from} and has already run {floor}; it refused {to}, an older release. An older agent lands only as a rollback the release key signed. Nothing was installed; it keeps running {from}.');
    const D2 = i18nKey("The update was pushed by {by}. Replaying an old signed release is how a compromised VibeSpace would bring back a hole a newer release closed — check this VibeSpace's build and its log. A rollback on purpose is signed (sign-agentd --allow-downgrade-to). It will not send that update again.");
    const fillD = (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => (p[n] == null ? '' : String(p[n])));
    const pD = { machine: m, from, to, floor: verOf(floor) || from, by: nameOf(by || 'this VibeSpace (the automatic update at the device\'s hello)') };
    return { text: fillD(T, pD), detail: [fillD(D1, pD), fillD(D2, pD)].join('\n'), i18n: { text: { key: T, params: pD }, detail: [{ key: D1, params: pD }, { key: D2, params: pD }] } };
  }
  const T = i18nKey('{machine} REFUSED an agent update ({from} → {to}): its release signature did not check ({code})');
  const D1 = i18nKey('The device agent on {machine} checked the update this VibeSpace sent ({from} → {to}) against the release keys it trusts and refused it: {code}{key}. Nothing was installed; it keeps running {from}.');
  const D2 = i18nKey("The update was pushed by {by}. A VibeSpace that sends an update without the release signature is misbuilt or compromised — check this VibeSpace's build (release/agentd/manifest.json, its log) before anything else. It will not send that update again.");
  const fill = (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => (p[n] == null ? '' : String(p[n])));
  const p = { machine: m, from, to, code, key: keyId ? ` (key ${keyId})` : '', by: nameOf(by || 'this VibeSpace (the automatic update at the device\'s hello)') };
  return { text: fill(T, p), detail: [fill(D1, p), fill(D2, p)].join('\n'), i18n: { text: { key: T, params: p }, detail: [{ key: D1, params: p }, { key: D2, params: p }] } };
}

/** The first-trust item's words (an URGENT item, fix r2) — the same shape as itemOf. */
function trustedItemOf({ machine, from, to, keyIds = [], by = null }) {
  const m = nameOf(machine);
  const T = i18nKey('{machine} trusted a release key for the first time: {keys}');
  const D1 = i18nKey('The device agent on {machine} trusted no release key (it was installed from a VibeSpace build that carried none), so it trusted the key that signed this update ({from} → {to}): {keys}. From now on it lands only updates signed by that key or its signed successors.');
  const D2 = i18nKey("Pushed by {by}. If {keys} is not your release key (src/agentd/release-keys.js lists it), this machine now runs someone else's code: re-pair it (its install command resets the trust).");
  const fill = (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => (p[n] == null ? '' : String(p[n])));
  const p = { machine: m, from, to, keys: keyIds.map(keyOf).filter(Boolean).join(', '), by: nameOf(by || 'this VibeSpace (the automatic update at the device\'s hello)') };
  return { text: fill(T, p), detail: [fill(D1, p), fill(D2, p)].join('\n'), i18n: { text: { key: T, params: p }, detail: [{ key: D1, params: p }, { key: D2, params: p }] } };
}

function create({ userTodos = null, dataDir, log = () => {}, now = () => Date.now(), bcast = () => {}, tickMs = 30000, goneAfterMs = GONE_AFTER_MS, alerts = null, held = () => false, writer = null } = {}) {
  const file = path.join(dataDir, 'device-upgrades.json');
  let ledger = {}; // hostKey → { machine, from, to, at, lost, itemId, text }
  let gone = {}; // hostKey → { machine, to, at (the upgrade began), pending, filedFor, itemId, text } (lane win-upgrade-pipe)
  let cures = {}; // hostKey → { held: { why, read, key, inside, to, words, wrote, at, n, last } | null, did: { at, key, read } | null } (B-43ba road (i))
  // B-f276 THE STORE-READ LAW (主开发 r4718, slice machine-watch-ledgers, lane lg-remote-hardening; login-expiry.json's form): the release
  // read ANY failed read or torn bytes as a first run — the next upgrade event filed its For-you item again, lost the ids of the items it
  // retracts (a stuck, refused or never-came-back item left open for good) and the deadlines it arms, and saved that over the file. Now
  // through store-read's answer to the hold (src/store-read-hold.js, code `device_upgrades_unread`): HELD, every event that reads the
  // ledger files, retracts, arms and drops NOTHING (said once a hold) and nothing is written over the file; LIFTED, the ledger as at a
  // start (the next event of each device judges it); TORN, kept aside once, then empty (a re-filed item of the same words is the SAME
  // item in For you: its add matches by its text)
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  let tries = {}; // ledger key → the try ledger of one version (device-update unit 1: ledgerFor's record, mirrored here)
  function load(j) { ledger = {}; gone = {}; cures = {}; tries = {}; if (j && isObj(j.devices)) ledger = j.devices; if (j && isObj(j.gone)) gone = j.gone; if (j && isObj(j.cures)) cures = j.cures; if (j && isObj(j.tries)) tries = j.tries; }
  let heldSaid = false;
  const hold = HOLD.create({ file, valid: isObj, code: 'device_upgrades_unread', aside: (m) => file + '.corrupt-' + m,
    words: (h) => `the record of the machines' agent updates could not be read (${h && h.code}) — VibeSpace reads it again by itself every few minutes. Nothing was lost or changed: nothing is written over it, and an update event waits for it`,
    // r4775: the lift BROADCASTS after the owed events — while held every row answered «held» (its «update failed» line off an open
    // machines list); a lift that owes nothing would leave the list so until some later change
    log: (l) => log(`[device-upgrade] ${l}`), onLift: (v) => { load(v); heldSaid = false; heldUntil = now(); replayOwed(); try { bcast(); } catch { } } });
  // B-574d (主开发 r4760, lane lg-remote-hardening; login-expiry.json's form): the record is THE STORE WRITER's (save, below) — a suite's
  // own writer, else the process's. The release wrote an unsynced temp and renamed it ON THE LOOP at every event; the writer makes the
  // bytes at the write (the newest record), writes, syncs and renames on its thread, says a failed write and writes it again; one owed
  // at a stop is written by the hub's exit (the writer's exitFlush). A second watch over this file in ONE process (a suite's restart)
  // reads what the writer still OWES it, never the older file
  const SW = () => writer || require('../store-writer.js').storeWriter();
  const owedNow = () => { try { const w = SW(); return typeof w.owed === 'function' ? w.owed(file) : null; } catch { return null; } };
  { let read; const owedBytes = owedNow(); if (owedBytes != null) read = { text: owedBytes }; else try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: isObj });
    if (hold.start(a) === 'data') load(a.value); }
  /** HELD: an event over an unread ledger changes NOTHING now — said once a hold, nothing filed, retracted, armed or written — and is
   *  OWED: replayed in its order at the lift (a device's hello comes once: a restart is exactly when every device re-dials, inside the
   *  hold's first rung — dropped, a landed update's item would stay open and a re-dialed device be told «stopped answering»). At most
   *  OWED_MAX events are owed; past it the rest are counted and said (each device's next hello says its state again). → true when held */
  const owed = []; let owedDropped = 0; const OWED_MAX = 500;
  const heldNow = (what, replay = null) => {
    const h = hold.held(); if (!h) return false;
    if (replay) { if (owed.length < OWED_MAX) owed.push(replay); else owedDropped++; }
    if (!heldSaid) { heldSaid = true; log(`[device-upgrade] ${what} waits — the record of the machines' agent updates could not be read (${h.code || 'unread'}); nothing filed, retracted or written until it reads, then the events that came meanwhile are judged in their order`); }
    return true;
  };
  function replayOwed() {
    const q = owed.splice(0), lost = owedDropped; owedDropped = 0;
    if (q.length || lost) log(`[device-upgrade] the record reads again — ${q.length} event(s) that came while it could not be read judged now${lost ? `; ${lost} more were not kept (over ${OWED_MAX}): each device's next hello says its state again` : ''}`);
    for (const fn of q) { try { fn(); } catch (e) { log(`[device-upgrade] an owed event failed at the lift: ${e.message}`); } }
  }
  function save() {
    if (!hold.writable('a write of the machines\' agent updates record')) return;   // HELD: never over a file that could not be read
    try { SW().dirty(file, { name: 'device-upgrades.write', mode: 0o600, produce: () => JSON.stringify({ version: 1, devices: ledger, gone, cures, tries }, null, 2) }); }
    catch (e) { log(`[device-upgrade] ledger not written: ${e.message}`); }
  }
  /** the record as memory holds it is on disk — true when written, false when the writer's write failed or passed its bound (it stays
   *  owed); at once when nothing is owed (a suite's next life and its readers wait on it) */
  const whenWritten = () => { try { return Promise.resolve(SW().durable(file)).then((ok) => ok !== false, () => false); } catch { return Promise.resolve(false); } };
  /** Retract OUR item (never one the user already handled, never anyone else's — and never a REFUSAL's: a fact, not a state). */
  const atListRead = owedAtRead({ userTodos, log, step: 'device-upgrade' });   // r12972 (a): a filing a held For you refused, owed to its read
  const retract = (rec) => {
    if (!rec || !rec.itemId || !userTodos || rec.refused) return;
    try {
      const it = userTodos.get(rec.itemId);
      if (it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.text === rec.text) userTodos.setStatus(rec.itemId, 'done', RESOLVED_BY);
    } catch (e) { log(`[device-upgrade] could not clear the For-you item: ${e.message}`); }
  };
  // device-update unit 3 (form A): the facts a failed try hands (client.js _saidStuck) — the tries, the last closed word, the next try's
  // time, given up or not
  const factsOf = ({ tries = null, code = null, nextAt = 0, final = false, hubOwn = false } = {}) => ({ tries: Math.max(3, Math.floor(Number(tries) || 3)), code: typeof code === 'string' ? code.replace(/[^\w-]/g, '').slice(0, 40) || null : null, nextAt: Math.max(0, Number(nextAt) || 0), final: !!final, own: hubOwn === true });
  /** THE ONE ITEM RE-WORDED IN PLACE (form A): only while it is open (a dismissed item stays dismissed); its words follow its record */
  function redraw(key, rec) {
    if (!userTodos || !rec.itemId || typeof userTodos.redrawItem !== 'function') return;
    const w = itemOf(rec);
    try { userTodos.redrawItem((i) => i.id === rec.itemId, { text: w.text, detail: w.detail, i18n: w.i18n }); const it = userTodos.get(rec.itemId); if (it && it.status === 'open') rec.text = it.text; }
    catch (e) { log(`[device-upgrade] ${key}: the update item was not re-worded (${(e && (e.code || e.name)) || 'an error'})`); }
  }
  // round 396 W4: EACH ROAD of the machine keeps its own record (its record's key, handed by its wiring: dev:<device id> for the dial
  // road, host:<row id> for the ssh road — round 398); the one item shows the last failed try's count and word (whichever road failed
  // last), the EARLIEST next try of a road still trying, and says «stopped» only once every road has stopped. Round 398 W4 (2): a road of
  // this machine that has not told the item yet (its tries one and two) is read from the record the watch already mirrors (`tries`, the
  // 'tries-set' door — no new read): of this version and not given up, it still tries. A call that names no road is the road '-'
  const ROADS_MAX = 4;
  const roadOf = (more) => (typeof more.road === 'string' && more.road ? more.road.replace(/[^\w:.-]/g, '').slice(0, 80) || '-' : '-');
  const roadsOfMachine = (key, deviceId) => ['host:' + key, ...(typeof deviceId === 'string' && deviceId ? ['dev:' + deviceId.slice(0, 120)] : [])];
  const mergeRoads = (prev, road, facts, { to = null, mirrors = [] } = {}) => {
    const all = { ...(prev && isObj(prev.roads) ? prev.roads : {}), [road]: { ...facts, at: now() } };
    const roads = Object.fromEntries(Object.entries(all).sort((a, b) => (Number(b[1].at) || 0) - (Number(a[1].at) || 0)).slice(0, ROADS_MAX));
    const quiet = mirrors.filter((k) => !roads[k] && isObj(tries[k])).map((k) => tries[k]).filter((r) => r.expected === to && !r.final && Number(r.tries) > 0);
    const open = [...Object.values(roads).filter((r) => !r.final), ...quiet], nexts = open.map((r) => Number(r.nextAt) || 0).filter((x) => x > 0);
    return { roads, tries: facts.tries, code: facts.code, own: facts.own, final: open.length === 0, nextAt: open.length && nexts.length ? Math.min(...nexts) : 0 };
  };
  /** THE MACHINE's ONE ITEM FILED THROUGH ITS KEY — a first filing; one the list refused before, at the next failed try (round 396 S1: not
   *  filed is never «told»); a release hub's open item re-filed with its door (S2). Its press door unless the hub's own agent (it updates
   *  with the hub) or a key with no row of the machines list (S4: the dial road's fallback key) */
  function fileItem(key, rec) {
    if (!userTodos) return;
    const w = itemOf(rec);
    try {
      const it = userTodos.add(INBOX_KEY, { origin: 'machines', itemKey: itemKeyOf(key), text: w.text, detail: w.detail, i18n: w.i18n, urgency: rec.lost ? 'high' : 'normal', by: 'agent', sessionName: 'Machines', ...(key !== 'local' && !rec.unlisted ? { action: { type: AGENT_UPDATE_TYPE, hostId: key } } : {}) });
      if (it && it.id) { rec.itemId = it.id; rec.text = it.text; rec.keyed = true; }
    } catch (e) { log(`[device-upgrade] ${key}: the stuck update's For-you item was not filed (${codeOf(e)})`); }
  }
  function stuck({ hostKey, machine, from, to, platform = null, capabilities = null, ...more } = {}) {
    const f = verOf(from), t = verOf(to), key = String(hostKey || '').slice(0, 160);
    if (!key || !f || !t || f === t) return null;
    if (heldNow('a stuck update', () => stuck(arguments[0]))) return { filed: false, held: true, row: null };
    payFirst(key);   // F1 (stuck): a row still marked removed under this record name is settled FIRST
    const prev = ledger[key];
    if (prev && prev.removed) {   // round 398 F1: its retract is STILL owed (For you unread, or the retract refused) — told once it is paid, said once
      if (!prev.saidOwed) { prev.saidOwed = true; save(); log(`[device-upgrade] ${key}: a failed update try under a record name whose removed machine's item is still owed its retract — told once that is paid`); }
      if (userTodos && userTodos.isHeldUnread?.()) atListRead(`stuck-after-removed:${key}`, () => stuck(arguments[0]));   // after the read's payment (owed in order)
      return { filed: false, row: null };
    }
    const lost = lostOf({ platform, capabilities }), facts = factsOf(more), unlisted = more.unlisted === true;
    const merge = (p) => mergeRoads(p, roadOf(more), facts, { to: t, mirrors: roadsOfMachine(key, more.deviceId) });
    if (prev && prev.to === t) { // the same (device, version): never a second item
      if (prev.refused || prev.unsigned) { // a refusal's or an unsigned build's record keeps its own item and words — refresh the row's facts only
        if (prev.from !== f || prev.lost !== lost) { prev.from = f; prev.lost = lost; save(); try { bcast(); } catch { } }
        return { filed: false, row: rowOf(key) };
      }
      prev.from = f; prev.lost = lost; prev.unlisted = unlisted; Object.assign(prev, merge(prev));   // form A: the machine's ONE item
      // S2: an item a release hub filed (no key, no door). Round 398: WAITS while For you is held unread (its answer there is no answer);
      // still open: the keyed item is added FIRST, the release's retracted only once the add answered, its state read after the retract
      // (still open: the keyed one is withdrawn — ONE item stands, judged again at the next try); gone from the list: filed below;
      // dismissed (or ended): it stays so
      if (prev.itemId && !prev.keyed && userTodos && !userTodos.isHeldUnread?.()) {
        let old; try { old = userTodos.get(prev.itemId); } catch { old = undefined; }
        if (old && old.status === 'open') {
          const fresh = { ...prev, itemId: null, text: null };
          fileItem(key, fresh);
          if (fresh.itemId) {
            retract({ itemId: prev.itemId, text: old.text });
            let still = true; try { const o2 = userTodos.get(prev.itemId); still = !!(o2 && o2.status === 'open'); } catch { still = true; }
            if (!still) { prev.itemId = fresh.itemId; prev.text = fresh.text; prev.keyed = true; }
            else {
              try { userTodos.setStatus(fresh.itemId, 'done', RESOLVED_BY); } catch (e) { log(`[device-upgrade] ${key}: the keyed item beside a release hub's could not be withdrawn (${(e && (e.code || e.name)) || 'an error'})`); }
              log(`[device-upgrade] ${key}: a release hub's item could not be retracted — it stays, the keyed one withdrawn (judged again at the next try)`);
            }
          }
        } else if (old === null) { prev.itemId = null; prev.text = null; }   // gone from the list: filed now, through its key
        else if (old) prev.keyed = true;
      }
      if (!prev.itemId) {   // S1 + S2: filed now, through its key
        fileItem(key, prev); save();
        log(`[device-upgrade] ${key}: agent stays at ${f} (expected ${t}) — ${prev.itemId ? 'told the user (For you) at this later try' : 'NOT told (no item filed)'}`);
        try { bcast(); } catch { }
        return { filed: !!prev.itemId, row: rowOf(key) };
      }
      redraw(key, prev); save(); try { bcast(); } catch { }
      return { filed: false, row: rowOf(key) };
    }
    if (prev) retract(prev); // a NEWER expected version failed too: the older item is superseded
    const rec = { machine: nameOf(machine), from: f, to: t, at: now(), lost, ...merge(null), unlisted, itemId: null, text: null };
    fileItem(key, rec);
    ledger[key] = rec; save();
    // r12972 (e): the machine by its KEY; never «told» when nothing was filed
    log(`[device-upgrade] ${key}: agent stays at ${f} (expected ${t})${lost ? ' — it cannot run commands there' : ''} — ${rec.itemId ? 'told the user (For you)' : 'NOT told (no item filed)'}`);
    try { bcast(); } catch { }
    return { filed: !!rec.itemId, row: rowOf(key) };
  }
  function matched({ hostKey, version } = {}) {
    if (heldNow('an update that landed', () => matched(arguments[0]))) return false;
    const key = String(hostKey || '').slice(0, 160), rec = ledger[key];
    // B-43ba road (i): the version is there (an update landed, or the person re-installed) — an update that waited holds nothing now
    const hadHold = !!(cures[key] && cures[key].held);
    if (hadHold) cures[key].held = null;
    if (!rec) { if (hadHold) { save(); try { bcast(); } catch { } } return false; }
    if (hadHold) save();
    if (userTodos && userTodos.isHeldUnread?.()) return false;   // B-44f3: For you held unread — «gone» is unread there: keep the record (its retract would be refused — the item would stay open for good); the next report after the read resolves it
    retract(rec); delete ledger[key]; save();
    log(`[device-upgrade] ${key}: agent reports ${verOf(version) || '?'} — the stuck-upgrade item is resolved`);
    try { bcast(); } catch { }
    return true;
  }
  function rowOf(hostKey) {
    { const h = hold.held(); if (h) return { held: h.code || 'unread' }; }   // B-f276 (r4718): HELD — answered by name, never an empty ledger's «nothing»
    const r0 = ledger[String(hostKey || '')], r = r0 && !r0.removed ? r0 : null, c = cureRowOf(hostKey);   // round 398: a removed machine's kept row is no row
    if (!r) return c ? { cure: c } : null;
    // round 396 W5: the row's line agrees with the item — `trying` while it says «yet» (a record this tree wrote, a road still trying);
    // stopped, or a release hub's record, keeps the release's words
    return { from: r.from, to: r.to, at: r.at, lost: r.lost || null, ...(r.refused ? { refused: r.refused } : {}), ...(r.unsigned ? { unsigned: true } : {}), ...(isObj(r.roads) && !r.final && !r.refused && !r.unsigned ? { trying: true } : {}), ...(c ? { cure: c } : {}) };
  }
  /** B-43ba road (i): the row's unit facts — { held?: { why, read, key, to, at, n, last }, did?: { at, key, read } } | null */
  function cureRowOf(hostKey) {
    const c = cures[String(hostKey || '')];
    if (!c || (!c.held && !c.did)) return null;
    const hand = c.held && c.held.key && UC.HAND_CURES.includes(c.held.why) ? UC.handLines(c.held.key) : null;   // r10606 R2: only where they cure
    return { ...(c.held ? { held: { ...c.held, ...(hand ? { hand, restart: UC.restartLine(c.held.key) } : {}), rewrites: UC.NOT_INSTALLERS.includes(c.held.why) } } : {}), ...(c.did ? { did: { ...c.did } } : {}) };
  }
  const CURE_STATES = new Set(['held', 'cured', 'fine']);
  const clip = (v, n = 200) => (v == null ? null : String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n));
  /** B-43ba road (i) (R7): what the hub's read of the machine's unit found at a hello whose update was due — the row's own line */
  function cure({ hostKey, machine, state, why = null, read = null, key = null, inside = null, to = null, words = null, wrote = null } = {}) {
    const k = String(hostKey || '').slice(0, 160);
    if (!k || !CURE_STATES.has(state)) return null;
    if (heldNow('a unit cure', () => cure(arguments[0]))) return { held: true };
    const prev = cures[k] || { held: null, did: null }, at = now();
    if (state === 'fine' && !prev.held) return { row: rowOf(k) };   // r10606 (small): nothing to do and nothing held — no file written, no repaint
    const next = { held: prev.held, did: prev.did };
    if (state === 'held') {
      // r10606 R1: what the hub wrote stays said until the hold goes ('yes' outranks 'sent'; a later hold that wrote nothing keeps it)
      const w = wrote === 'yes' || (prev.held && prev.held.wrote === 'yes') ? 'yes' : wrote === 'sent' || (prev.held && prev.held.wrote === 'sent') ? 'sent' : null;
      const same = prev.held && prev.held.why === why && prev.held.read === clip(read, 40) && prev.held.to === verOf(to) && (prev.held.wrote || null) === w;
      next.held = same ? { ...prev.held, n: (prev.held.n || 1) + 1, last: at } : { why: clip(why, 40), read: clip(read, 40), key: clip(key, 120), inside: inside === true ? true : null, to: verOf(to) || null, words: clip(words), wrote: w, at, n: 1, last: at };
      if (!same) log(`[device-upgrade] ${k}: its agent update WAITS — its unit was not cured (${why}${read ? `, KillMode=${read}` : ''}${w === 'yes' ? '; the hub wrote the cured text, its manager did not confirm it' : w === 'sent' ? '; the hub sent the cure, its answer did not come back' : ''}) — said on the machine's row`);
    } else {
      next.held = null;
      if (state === 'cured') { next.did = { at, key: clip(key, 120), read: clip(read, 40) }; log(`[device-upgrade] ${k}: the hub cured its agent's unit (read back KillMode=${read}) — kept on the machine's row`); }
      // r10769 R3: WHAT THE HUB CHANGED IS SAID, ALSO WHEN ITS ANSWER WAS LOST — a held cure that WROTE (or was sent and never answered)
      // and a later read that finds the unit cured: that end is the hub's cure, kept on the row as its act, its ground said
      else if (why === 'cured' && prev.held && (prev.held.wrote === 'yes' || prev.held.wrote === 'sent')) { next.did = { at, key: clip(prev.held.key || key, 120), read: clip(read, 40), ground: prev.held.wrote }; log(`[device-upgrade] ${k}: its unit reads cured now — the hub's earlier cure (${prev.held.wrote === 'yes' ? 'written, not confirmed then' : 'sent, its answer lost'}) took; kept on the machine's row`); }
      else if (prev.held) log(`[device-upgrade] ${k}: its unit needs nothing now (${why}) — the update goes`);
    }
    cures[k] = next; save();
    try { bcast(); } catch { }
    return { row: rowOf(k) };
  }
  /** lane device-bundle-signing: the upgrade was REFUSED — by the device (its signature did not check: ONE urgent item per
   *  (device, version, code)) or by this hub (`unsigned-local-build`: the row's line only). */
  function refused({ hostKey, machine, from, to, code, keyId = null, by = null, floor = null } = {}) {
    const f = verOf(from), t = verOf(to), key = String(hostKey || '').slice(0, 160);
    if (!key || !f || !t || f === t) return null;
    if (heldNow('a refused update', () => refused(arguments[0]))) return { filed: false, held: true, row: null };
    payFirst(key);   // F1 (refused): a row still marked removed under this record name is settled FIRST
    const prev = ledger[key];
    if (code === 'unsigned-local-build') {
      if (prev && prev.to === t && prev.unsigned) return { filed: false, row: rowOf(key) };
      if (prev) retract(prev);
      ledger[key] = { machine: nameOf(machine), from: f, to: t, at: now(), lost: null, unsigned: true, itemId: null, text: null }; save();
      log(`[device-upgrade] ${key}: not upgraded ${f} → ${t} — this hub's agent build is not the signed release`);
      try { bcast(); } catch { }
      return { filed: false, row: rowOf(key) };
    }
    const c = REFUSAL_CODES.includes(code) ? code : 'bad-signature';
    if (prev && prev.to === t && prev.refused === c && prev.itemId) return { filed: false, row: rowOf(key) };   // r12972 (a): SEEN only once its item stood — one the list refused is filed at the next refusal
    if (prev) retract(prev); // a stuck item for the same device is superseded (a refusal's item never is — retract)
    const rec = { machine: nameOf(machine), from: f, to: t, at: now(), lost: null, refused: c, keyId: keyOf(keyId), by: by ? nameOf(by) : null, ...(verOf(floor) ? { floor: verOf(floor) } : {}), itemId: null, text: null };
    if (userTodos) {
      const w = refusedItemOf({ ...rec, code: c });
      try {
        const it = userTodos.add(INBOX_KEY, { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: 'urgent', by: 'agent', sessionName: 'Machines', openCap: OPEN_CAP });
        if (it && it.id) { rec.itemId = it.id; rec.text = it.text; }
      } catch (e) {
        log(`[device-upgrade] ${key}: the refused update's For-you item was not filed (${codeOf(e)})`);
        if (e && e.code === 'todos-unread') atListRead(`refused:${key}`, () => refused(arguments[0]));   // r12972 (a): owed to For you's read
      }
    }
    ledger[key] = rec; save();
    // B-a824 (r12943): the journal names the machine by its KEY, never the name a person gave it; never «told» when nothing was filed
    log(`[device-upgrade] ${key}: REFUSED the agent update ${f} → ${t} (${c}${rec.keyId ? ', key ' + rec.keyId : ''}) — ${rec.itemId ? 'told the user (For you, urgent)' : 'NOT told (no item filed)'}`);
    try { bcast(); } catch { }
    return { filed: !!rec.itemId, row: rowOf(key) };
  }
  /** fix r2 (verify-r1 RED-2): a device that trusted NO release key pinned the first validly signed one — ONE URGENT item
   *  per (device, keys), never retracted (a fact, not a state); the machine row is untouched (the update landed). */
  const trustedSeen = new Set();
  function trusted({ hostKey, machine, from, to, keyIds = [], by = null } = {}) {
    const key = String(hostKey || '').slice(0, 160);
    const ids = (Array.isArray(keyIds) ? keyIds : []).map(keyOf).filter(Boolean).slice(0, 16);
    if (!key || !ids.length) return null;
    const seen = key + '|' + ids.join(',');
    if (trustedSeen.has(seen)) return { filed: false };
    let filed = false;
    if (userTodos) {
      const w = trustedItemOf({ machine, from: verOf(from) || '?', to: verOf(to) || '?', keyIds: ids, by });
      try { const it = userTodos.add(INBOX_KEY, { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: 'urgent', by: 'agent', sessionName: 'Machines', openCap: OPEN_CAP }); filed = !!(it && it.id); }
      catch (e) {
        log(`[device-upgrade] ${key}: the first trust's For-you item was not filed (${codeOf(e)})`);
        if (e && e.code === 'todos-unread') atListRead(`trusted:${seen}`, () => trusted(arguments[0]));   // r12972 (a): owed to For you's read
      }
    }
    if (filed) trustedSeen.add(seen);   // r12972 (a): SEEN only once its item stands — one the list refused is filed at the next call
    log(`[device-upgrade] ${key}: trusted release key ${ids.join(', ')} on first use (${verOf(from) || '?'} → ${verOf(to) || '?'}) — ${filed ? 'told the user (For you, urgent)' : 'NOT told (no item filed)'}`);
    try { bcast(); } catch { }
    return { filed };
  }
  /** The hub STARTED an upgrade of this device: arm its deadline (re-armed by every attempt). */
  function begun({ hostKey, machine, from = null, to } = {}, { alerted = false } = {}) {
    const key = String(hostKey || '').slice(0, 160), t = verOf(to);
    if (!key || !t) return false;
    // lane device-act-audit (design q-042 D10): a push of new code to a device is an URGENT For-you item, ONCE per (device,
    // from → to) — src/server/device-alerts.js (`upgrade-pushed`); a device's REFUSAL stays this module's own `refused` item
    // (int315: one item per refusal, never a second `upgrade-pushed` with `code: 'bad-signature'` beside it). Form A (主开发 r14914
    // (5)): an ordinary signed forward push files nothing there — an older version or an unreadable one stays urgent
    if (!alerted) try { alerts?.file('upgrade-pushed', { hostKey: key, machine, from, to: t, by: 'system:device-upgrade' }); } catch (e) { log(`[device-upgrade] the pushed-update item was not filed: ${e.message}`); }
    // B-f276 (r4718): the push's alert is device-alerts' own store (filed above, at once); only the deadline waits for THIS record —
    // replayed at the lift, its deadline counts from the lift (as the sweep's silence does)
    if (heldNow('an update that began', () => begun(arguments[0], { alerted: true }))) return false;
    payFirst(key);   // F1 (begun): a row still marked removed under this record name is settled FIRST
    // round 398 F1: the mark is NEVER spread into the new deadline record — a debt still owed rides it only as the old item's id and
    // words, so this machine's answer retracts it
    const g0 = gone[key] ? (gone[key].removed ? { itemId: gone[key].itemId || null, text: gone[key].text || null } : gone[key]) : {};
    gone[key] = { ...g0, machine: nameOf(machine), to: t, at: now(), pending: true };
    save();
    return true;
  }
  /** The device answered (any hello): no deadline left, and an open never-came-back item resolves itself. */
  function answered({ hostKey, version = null, machine = null } = {}) {
    // B-a824 law 2 (主开发 r12939): the hello at the pushed version settles that machine's upgrade NOTICE — device-alerts' own store,
    // at once (as begun's filing above); this record's hold waits for nothing of it
    try { alerts?.settleUpgrades?.({ hostKey, version, machine }); } catch (e) { log(`[device-upgrade] the pushed-update notice was not settled (${codeOf(e)})`); }
    if (heldNow('a device that answered', () => answered(arguments[0]))) return false;
    const key = String(hostKey || '').slice(0, 160), g = gone[key];
    if (!g) return false;
    const had = !!g.itemId;
    retract(g);
    if (g.filedFor) { g.pending = false; g.itemId = null; g.text = null; } else delete gone[key];
    save();
    if (had) { log(`[device-upgrade] ${key}: dialled in again — the never-came-back item is resolved`); try { bcast(); } catch { } }
    return had;
  }
  let heldUntil = now();   // the B-f276 remainder: the last sweep that met the hold (its silence is not the device's) — and its read r2 (N10): from this
  // process's start (a device cannot dial a hub that is down, nor one restarted meanwhile until it re-dials)
  /** A device silent goneAfterMs after its upgrade began: ONE item per (machine, version). */
  function sweep() {
    // the B-f276 remainder's cure (主开发 23:20Z): while the paired machines cannot be read, a device's dials are answered «wait»
    // (a 503) — its silence is the hub's, not the device's: nothing is judged (no «rerun its install command»), the next sweep after
    // the read judges it
    try { if (held()) { heldUntil = now(); return false; } } catch { }
    if (heldNow('the never-came-back sweep')) { heldUntil = now(); return false; }   // B-f276 (r4718): its OWN record unread — nothing judged until it reads, the silence counted from then
    let changed = false;
    for (const [key, g] of Object.entries(gone)) {   // B-ae8c (r11789): the record's key IS the machine's registry id, the word its journal lines name it by
      // its read S2: the silence is counted from the hold's END — the first sweep after the read races the device's own re-dial
      // (a healthy device told «rerun its install command», and that version's one telling spent)
      if (!g || !g.pending || now() - Math.max(Number(g.at || 0), heldUntil) < goneAfterMs) continue;
      g.pending = false; changed = true;
      if (g.filedFor === g.to) { log(`[device-upgrade] ${key}: silent again after its upgrade to ${g.to} began — already told the user for this version`); continue; }
      g.filedFor = g.to;
      if (userTodos) {
        const w = goneItemOf(g);
        try {
          const it = userTodos.add(INBOX_KEY, { origin: 'machines', text: w.text, detail: w.detail, i18n: w.i18n, urgency: 'high', by: 'agent', sessionName: 'Machines' });
          if (it && it.id) { g.itemId = it.id; g.text = it.text; }
        } catch (e) { log(`[device-upgrade] ${key}: the never-came-back item was not filed (${codeOf(e)})`); }
      }
      // r12972 (e): the machine by its KEY; never «told» when nothing was filed
      log(`[device-upgrade] ${key}: no dial-in ${Math.round((now() - g.at) / 1000)} s after its upgrade to ${g.to} began — ${g.itemId ? 'told the user (For you)' : 'NOT told (no item filed)'}`);
    }
    if (changed) { save(); try { bcast(); } catch { } }
    return changed;
  }
  const tick = tickMs > 0 ? setInterval(sweep, tickMs) : null;
  if (tick && tick.unref) tick.unref();
  /** THE door (hosts.onAgentUpgrade): 'stuck' | 'matched' | 'begun' | 'answered' | 'refused' | 'trusted' | 'cure' | 'removed'. */
  /** device-update unit 1: the try ledger's record of a key (null while the record is HELD unread: the release's three tries) */
  function triesOf({ key } = {}) {
    const k = String(key || '').slice(0, 160);
    if (!k || hold.held()) return null;
    return isObj(tries[k]) ? tryRecOf(tries[k]) : null;
  }
  /** …and its write (never over a record HELD unread: the memory keeps it, the hold is said once) → true when kept */
  function noteTries({ key, rec } = {}) {
    const k = String(key || '').slice(0, 160);
    if (!k || !isObj(rec)) return false;
    if (heldNow('an update try')) return false;
    tries[k] = { ...tryRecOf(rec), at: now() };
    save();
    return true;
  }
  /** round 396 M1: A MACHINE REMOVED from the list (hosts.remove, once its removal landed): its «could not update» item and its
   *  never-came-back item go (retracted by the hub — never one the person already handled), and its records with them: the update's,
   *  the deadline, the unit's cure facts and the try records of its roads (host:<row id>, dev:<device id>). Round 398: THE RECORDS GO AT
   *  ONCE; what stays is only the DEBT of a retract, DURABLE — an item's row kept, marked `removed` (saved: nothing else of it), until
   *  that item no longer stands open; settled now, at For you's read when it is held unread, and at every boot (a restart before the
   *  read keeps the debt). A retract that leaves the item open keeps its row the same way */
  function removed({ hostKey, deviceId = null } = {}) {
    const key = String(hostKey || '').slice(0, 160);
    if (!key) return false;
    if (heldNow('a machine removed', () => removed(arguments[0]))) return false;
    const roads = roadsOfMachine(key, typeof deviceId === 'string' ? deviceId : null);
    const had = !!(ledger[key] || gone[key] || cures[key] || roads.some((r) => tries[r]));
    delete cures[key];
    for (const r of roads) { delete tries[r]; TRY_LEDGERS.delete(r); }
    for (const m of [ledger, gone]) if (m[key]) m[key] = { machine: m[key].machine, itemId: m[key].itemId || null, text: m[key].text || null, removed: true, pending: false };
    if (!had) return false;
    settleRemoved(); save();
    log(`[device-upgrade] ${key}: removed from the machines list — its records dropped${ledger[key] || gone[key] ? '; its item\'s retract is owed (kept as its row until done)' : ', its update items retracted'}`);
    try { bcast(); } catch { }
    return true;
  }
  /** round 398: THE REMOVED MACHINES' ROWS — each item retracted (by the hub, never one the person handled); a row whose item no longer
   *  stands open goes, one still open stays (the next read, the next boot). For you held unread: owed to its read. → how many went */
  function settleRemoved() {
    const rows = [ledger, gone].flatMap((m) => Object.keys(m).filter((k) => m[k] && m[k].removed).map((k) => [m, k]));
    if (!rows.length) return 0;
    if (userTodos && userTodos.isHeldUnread?.()) { atListRead('removed-rows', () => { if (settleRemoved()) { save(); try { bcast(); } catch { } } }); return 0; }
    let n = 0;
    for (const [m, k] of rows) {
      const r = m[k];
      retract(r);
      let still = false; try { const it = userTodos && r.itemId ? userTodos.get(r.itemId) : null; still = !!(it && it.status === 'open' && it.text === r.text); } catch { still = true; }
      if (!still) { delete m[k]; n++; }
    }
    return n;
  }
  /** round 398 F1 (r14959): a call that meets a row still marked removed under its record name (the machine back under the same name
   *  while its debt is owed) settles the debt FIRST */
  function payFirst(key) { if ((ledger[key] && ledger[key].removed) || (gone[key] && gone[key].removed)) { if (settleRemoved()) { save(); try { bcast(); } catch { } } } }
  if (settleRemoved()) save();   // round 398: at every boot — a removed machine's item whose retract a restart interrupted
  function onAgentUpgrade(event, facts) { return event === 'tries-get' ? triesOf(facts) : event === 'tries-set' ? noteTries(facts) : event === 'cure' ? cure(facts) : event === 'stuck' ? stuck(facts) : event === 'matched' ? matched(facts) : event === 'begun' ? begun(facts) : event === 'answered' ? answered(facts) : event === 'refused' ? refused(facts) : event === 'trusted' ? trusted(facts) : event === 'removed' ? removed(facts) : null; }
  return { stuck, matched, begun, answered, refused, trusted, removed, cure, sweep, rowOf, onAgentUpgrade, triesOf, noteTries, tries: () => JSON.parse(JSON.stringify(tries)), ledger: () => JSON.parse(JSON.stringify(ledger)), gone: () => JSON.parse(JSON.stringify(gone)), held: () => hold.held(), heldWords: () => hold.words(), readAgain: () => hold.again(), whenWritten, stop: () => { if (tick) clearInterval(tick); hold.stop(); }, INBOX_KEY };
}

module.exports = { create, itemOf, goneItemOf, refusedItemOf, trustedItemOf, REFUSAL_CODES, lostOf, INBOX_KEY, RESOLVED_BY, GONE_AFTER_MS, ledgerFor, CAUSE_WORDS, CAUSE_NONE, CAUSE_UNKNOWN, AGENT_UPDATE_TYPE };
