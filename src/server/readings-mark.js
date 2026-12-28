'use strict';
/**
 * THE READINGS' WORD IN THE HUB'S RUN RECORD, and the list it leaves (row B-574d U2b, 主开发 r16135 / r18249 / r18262). ORCH; the rule is PURE src/readings-proof.js.
 *
 * `begin()`, once at the start, before a conversation is taken up and a reading heard: the record of the run before is read and written back «at work»
 * (src/server/hub-memory.js `begin`: one synchronous write, waited for a moment), and the accounts it leaves unproven are handed to the spend guard, which lets turns
 * nobody typed go on each of them one at a time until the account's program states overage. Once such a turn has had to wait for one ONE For-you item names the
 * account; it closes by itself.
 * Only the hub that keeps the spend ledger does this: another process on the same folder leaves the word as it stands and starts no such turn. One that takes the
 * ledger over later begins then, and does not stand still for its record: it is the store writer's to land.
 * The record that does not land at a start: a kill of this hub would leave the word of the run before, so every account is held and the item says it at once, until it lands.
 * AND WHILE THE DISK TAKES NONE OF THEM (`watch`, every half minute, from memory): a reading that has waited a minute for the disk is said once, with the disk's code; the notice
 * goes with the last one that waited.
 */
const fs = require('fs'), path = require('path');
const RP = require('../readings-proof.js');
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs)
const ITEM = 'readings-unproven', UNSAVED_ITEM = 'readings-not-saved', UNSAVED_MS = 60 * 1000;
const WORDS = Object.freeze({
  text: i18nKey('Automatic turns go one at a time on some accounts: VibeSpace was ended before their newest usage readings were saved'),
  textDisk: i18nKey('Automatic turns go one at a time on each account: the disk did not take VibeSpace\'s own record at this start'),
  detail: i18nKey('Whether paid overage is in use is not known for: {names}. Until an account\'s program has said so in a turn, turns nobody typed go one at a time on it: each waits until the one before it has ended, ten minutes at the most. Turns you type go at once.'),
  disk: i18nKey('That record tells the next start whether VibeSpace was stopped or was ended suddenly. It is written again until the disk takes it.'),
  closes: i18nKey('This notice closes by itself.'),
  unsaved: i18nKey('VibeSpace cannot save the accounts\' usage readings: the disk of its data folder does not take them ({code})'),
  unsavedDetail: i18nKey('It goes by what it holds and tries again by itself. If VibeSpace is ended now, the next start does not know what was learned since: automatic turns would go one at a time on each account until its program has said whether paid overage is in use. Check that this disk has room and can be written.'),
  source: i18nKey('Usage'),
});

/** WHOSE READING IT IS, by the accounts list (`accounts`: get, list, held) and the harnesses' rows. A name that is no account's (a list of models, a file left behind by an account
 *  that was removed) is nobody's, unless the list itself could not be read */
function ownersOf(accounts, harnessOf) {
  const held = () => { try { return !!accounts.held(); } catch { return true; } }, machine = (id) => /^(?:__global(?:_\w+)?__$|host-)/.test(id), backendOf = (r) => require('../usage-cache-write.js').backendOfCacheObject(r);
  const backend = (id, r) => { const a = accounts.get(id), own = machine(id); if (!a && !own && !held()) return null; return r ? backendOf(r) : a ? a.backend || 'claude' : /^__global_\w+__$/.test(id) ? id.slice(9, -2) : 'claude'; };
  const statesOverage = (id, r) => { const b = backend(id, r); return !!b && harnessOf(b).quota?.statesOverage === true; };
  return {
    statesOverage, isGone: (id) => !accounts.get(id) && !machine(id) && !held(), nameOf: (id) => accounts.get(id)?.name || (machine(id) ? (id.startsWith('host-') ? "another machine's own login" : "this machine's own login") : id),
    /** the sign-ins that can bill overage though no reading of them is on the disk */
    accountIds: () => (accounts.list().accounts || []).filter((a) => a && a.type === 'subscription').map((a) => a.id),
  };
}

function create({ dataDir, hubMemory, folder, guard, accounts, harnessOf = (b) => require('../harnesses').get(b), modeOf = (r) => require('../spend-authorizer.js').overageState(r).mode, getUserTodos = () => null, log = console.log, now = Date.now, every = 30 * 1000,
  readLedger = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'migrations.json'), 'utf8')) } = {}) {
  const { statesOverage, isGone, nameOf, accountIds } = ownersOf(accounts, harnessOf);
  let begun = null, hooked = false, shown = new Set();   // `shown`: the accounts the item has named
  const rowStands = () => { try { const l = readLedger(); return !!(l && l.applied && l.applied[RP.ROW]); } catch (e) { return !(e && e.code === 'ENOENT'); } };   // no ledger: a first start · one that cannot be read may hold the row
  const idOf = (n) => n.slice(0, -5), files = () => folder.names().filter((n) => folder.isReading(n)).map((n) => { const k = folder.kept(n); try { return [idOf(n), typeof k.text === 'string' ? JSON.parse(k.text) : null]; } catch { return [idOf(n), null]; } });
  const kept = () => { const f = files(), has = new Set(f.map(([id]) => id)); let more = []; try { more = accountIds(); } catch { more = []; } return [...f, ...more.filter((id) => !has.has(id)).map((id) => [id, null])]; };   // …and an account whose first reading may have been lost with the hub: no file of it
  const pending = () => folder.notLanded().filter((n) => folder.isReading(n)).map(idOf);
  const word = (stopping) => (guard.keepsLedger() ? RP.wordOf({ stopping, pending: stopping ? pending() : [], unproven: guard.unproven() }) : 'running');   // the ledger lost to another process: that one is at work
  let reads = false;   // the For-you list is held unread: nothing filed nor closed on a guess; `again` runs once it reads
  const todos = (again = null) => {
    let t = null; try { t = getUserTodos(); } catch { t = null; } if (!t || typeof t.isHeldUnread !== 'function' || !t.isHeldUnread()) return t;
    if (again && !reads && typeof t.whenRead === 'function') { reads = true; t.whenRead(() => { reads = false; again(); }, 'the notice of the accounts not proven yet'); }
    return null;
  };
  const fill = (l) => l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] != null ? String(l.params[k]) : m));
  const file = (t, key, text, lines) => t.add(key, { origin: 'server', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Usage', text: fill(text), detail: lines.map(fill).join('\n\n'), itemKey: key, i18n: { text, detail: lines, sessionName: { key: WORDS.source } } });
  /** the one item: filed, worded anew, or closed. A person who has put it away hears of it again only for an account it has not named */
  function say() {
    if (!begun) return false;   // another process keeps the ledger: the item is its own
    const code = begun.unlanded, ids = guard.unproven({ waited: !code }), t = todos(say); if (!t) return false;
    try {
      const open = t.idsWhere((i) => i.sessionKey === ITEM && i.status === 'open');
      if (!ids.length) { for (const id of open) t.setStatus(id, 'done', 'agent'); shown.clear(); return true; }   // …one of an earlier run among them
      if (!open.length && ids.every((id) => shown.has(id))) return true;
      const names = ids.map((id) => { try { return String(nameOf(id) || id); } catch { return id; } }).slice(0, 12).join(', ');
      file(t, ITEM, { key: code ? WORDS.textDisk : WORDS.text }, [{ key: WORDS.detail, params: { names } }, ...(code ? [{ key: WORDS.disk }] : []), { key: WORDS.closes }]);
      shown = new Set([...shown, ...ids]); return true;
    } catch (e) { log(`[usage] the notice of the accounts not proven yet was not filed: ${(e && e.code) || 'an error'}`); return false; }
  }
  let told = null;   // the code its open item says · null: not looked yet (an earlier run may have left one) · '': none
  function watch() {
    if (!begun) return; const gone = guard.unproven().filter((id) => { try { return isGone(id); } catch { return false; } }); if (gone.length) guard.overageStated(gone);   // an account that was removed bills nobody any more
    const u = folder.state().unsaved, t = todos(); if (!t) return;
    const code = u && now() - u.since >= UNSAVED_MS ? String(u.code) : u ? told : '';
    if (code === told || (code === null)) return;
    try {
      if (!code) { for (const id of t.idsWhere((i) => i.sessionKey === UNSAVED_ITEM && i.status === 'open')) t.setStatus(id, 'done', 'agent'); }
      else file(t, UNSAVED_ITEM, { key: WORDS.unsaved, params: { code } }, [{ key: WORDS.unsavedDetail }, { key: WORDS.closes }]);
      told = code;
    } catch (e) { log(`[usage] the notice of the readings not saved was not ${code ? 'filed' : 'closed'}: ${(e && e.code) || 'an error'}`); }
  }
  if (every > 0) { const iv = setInterval(watch, every); if (iv.unref) iv.unref(); }
  function begin({ taken = false } = {}) {
    if (!hooked) { hooked = true; guard.onTaken(() => begin({ taken: true })); guard.onProven(() => { say(); }); folder.onSaved(() => { if (begun) hubMemory.again(); }); }
    if (begun && !taken) return null;   // …taken over anew: what the other process learned meanwhile may be lost with it
    if (!guard.keepsLedger()) { hubMemory.leave(); return null; }
    const landing = () => { if (begun && begun.unlanded) { begun.unlanded = null; shown.clear(); say(); } };
    const { prev, landed: on } = hubMemory.begin({ word, ...(taken ? { waitMs: 0 } : {}), onLanded: landing }), landed = on || taken, want = RP.toProve(prev, { row: rowStands() });
    begun = { unlanded: landed ? null : 'not-landed' };
    const ids = RP.unprovenOf(landed ? want : 'all', kept(), { states: statesOverage, modeOf });
    guard.prove(ids);
    if (ids.length) log(`[usage] ${ids.length} account${ids.length === 1 ? '' : 's'} not proven since the last run of VibeSpace (${!landed ? 'this start\'s record did not land' : want === 'all' ? 'it was ended, not stopped' : 'their newest readings were not saved'}): turns nobody typed go one at a time there until the program states overage`);
    if (taken) say();
    return { ids, landed };
  }
  return { begin, say, word, watch };
}
module.exports = { create, ITEM, UNSAVED_ITEM, WORDS };
