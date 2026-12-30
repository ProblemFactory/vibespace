'use strict';
/**
 * THE READINGS' WORD IN THE HUB'S RUN RECORD, and the list it leaves (row B-574d U2b, 主开发 r16135 / r18249 / r18262). ORCH; the rule is PURE src/readings-proof.js.
 *
 * `begin()`, once at the start, before a conversation is taken up and a reading heard: the record of the run before is read and written back «at work»
 * (src/server/hub-memory.js `begin`: one synchronous write, waited for a moment), and the accounts it leaves unproven are handed to the spend guard, which lets turns
 * nobody typed go on each of them one at a time until the account's program states overage. Once such a turn has had to wait for an account ONE For-you item names it,
 * with one press, «Let them go on now» (主开发 r18702): the whole line of that account goes then, by the person's word, and the item says beside it what is not known. It closes by itself.
 * Only the hub that keeps the spend ledger does this: another process on the same folder leaves the word as it stands and starts no such turn. One that takes the
 * ledger over later begins then, and does not stand still for its record: it is the store writer's to land.
 * The record that does not land at a start: a kill of this hub would leave the word of the run before, so every account is held and the item says it at once. As it lands, whoever the
 * met record did not name is let go. WHY an account is held stands beside it on the guard's list ('ended' · 'record'), for the item, the refusal and the dialog of «Resume all».
 * AND WHILE THE DISK TAKES NONE OF THEM (`watch`, every half minute, from memory): a reading that has waited a minute for the disk is said once, with the disk's code; the notice
 * goes with the last one that waited.
 */
const fs = require('fs'), path = require('path');
const RP = require('../readings-proof.js');
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs)
const TYPE = 'readings-unproven', ITEM = 'readings-unproven', RECORD_ITEM = 'readings-record', UNSAVED_ITEM = 'readings-not-saved', UNSAVED_MS = 60 * 1000;
const WORDS = Object.freeze({
  text: i18nKey('Automatic turns go one at a time on {account}: whether paid overage is in use on it is not known'),
  ended: i18nKey('This account\'s newest usage reading may not have been saved when VibeSpace last ended.'),
  record: i18nKey('VibeSpace\'s own record of this start is not on the disk yet, so a sudden end of VibeSpace would not be known at the next start.'),
  detail: i18nKey('Until its program has said so in a turn, each turn nobody typed waits until the one before it has ended, ten minutes at the most. Turns you type go at once.'),
  press: i18nKey('«Let them go on now» lets the turns that wait go on as on any other account. If paid overage is in use on it, they are billed.'),
  closes: i18nKey('This notice closes by itself.'),
  textDisk: i18nKey('The disk did not take VibeSpace\'s own record at this start: automatic turns go one at a time on each account until it does'),
  disk: i18nKey('That record tells the next start whether VibeSpace was stopped or was ended suddenly. It is written again until the disk takes it.'),
  unsaved: i18nKey('VibeSpace cannot save the accounts\' usage readings: the disk of its data folder does not take them ({code})'),
  unsavedDetail: i18nKey('It goes by what it holds and tries again by itself. If VibeSpace is ended now, the next start does not know what was learned since: automatic turns would go one at a time on each account until its program has said whether paid overage is in use. Check that this disk has room and can be written.'),
  source: i18nKey('Usage'),
});

/** WHOSE READING IT IS, by the accounts list (`accounts`: get, list, held), the engine's own test of a file's name (`knownOf`: true · false · a word where that cannot be told) and
 *  the harnesses' rows. A name that is no account's (a list of models, a file left behind by an account that was removed) is nobody's, unless the list itself could not be read */
function ownersOf(accounts, knownOf, harnessOf) {
  const held = () => { try { return !!accounts.held(); } catch { return true; } }, nobodys = (id) => { try { return knownOf(id) === false && !held(); } catch { return false; } };
  const backend = (id, r) => { if (nobodys(id)) return null; const a = accounts.get(id); return r ? require('../usage-cache-write.js').backendOfCacheObject(r) : a ? a.backend || 'claude' : /^__global_\w+__$/.test(id) ? id.slice(9, -2) : (require('../backend-caps.js').hostLoginOf(id) || {}).harness || 'claude'; };
  return {
    statesOverage: (id, r) => { const b = backend(id, r); return !!b && harnessOf(b).quota?.statesOverage === true; }, isGone: nobodys,
    /** the sign-ins that can bill overage though no reading of them is on the disk */
    accountIds: () => (accounts.list().accounts || []).filter((a) => a && a.type === 'subscription').map((a) => a.id),
  };
}

function create({ dataDir, hubMemory, folder, guard, accounts, knownOf = () => true, labelOf = (id) => id, harnessOf = (b) => require('../harnesses').get(b), modeOf = (r) => require('../spend-authorizer.js').overageState(r).mode, getUserTodos = () => null, app = null, waiting = () => require('../usage-cache-write.js').readingsWaiting(), log = console.log, now = Date.now, every = 30 * 1000,
  readLedger = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'migrations.json'), 'utf8')) } = {}) {
  const { statesOverage, isGone, accountIds } = ownersOf(accounts, knownOf, harnessOf);
  let begun = null, hooked = false, diskSaid = null; const shown = new Set();   // `shown`: the accounts that have, or had, an item since they are waited for · `diskSaid`: the record's notice stands (null: not looked yet)
  const rowStands = () => { try { const l = readLedger(); return !!(l && l.applied && l.applied[RP.ROW]); } catch (e) { return !(e && e.code === 'ENOENT'); } };   // no ledger: a first start · one that cannot be read may hold the row
  const idOf = (n) => n.slice(0, -5), files = () => folder.names().filter((n) => folder.isReading(n)).map((n) => { const k = folder.kept(n); try { return [idOf(n), typeof k.text === 'string' ? JSON.parse(k.text) : null]; } catch { return [idOf(n), null]; } });
  const kept = () => { const f = files(), has = new Set(f.map(([id]) => id)); let more = []; try { more = accountIds(); } catch { more = []; } return [...f, ...more.filter((id) => !has.has(id)).map((id) => [id, null])]; };   // …and an account whose first reading may have been lost with the hub: no file of it
  const pending = () => [...folder.notLanded().filter((n) => folder.isReading(n)).map(idOf), ...waiting()];   // …and those whose reading waits in memory for a file that nobody can read
  const word = (stopping) => (guard.keepsLedger() ? RP.wordOf({ stopping, pending: stopping ? pending() : [], unproven: guard.unproven().filter((id) => guard.unprovenWhy(id) !== 'record') }) : 'running');   // the ledger lost to another process: that one is at work
  let reads = false;   // the For-you list is held unread: nothing filed nor closed on a guess; `again` runs once it reads
  const todos = (again = null) => {
    let t = null; try { t = getUserTodos(); } catch { t = null; } if (!t || typeof t.isHeldUnread !== 'function' || !t.isHeldUnread()) return t;
    if (again && !reads && typeof t.whenRead === 'function') { reads = true; t.whenRead(() => { reads = false; again(); }, 'the notice of the accounts not proven yet'); }
    return null;
  };
  const fill = (l) => l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] != null ? String(l.params[k]) : m));
  const file = (t, key, text, lines, { action = null } = {}) => t.add(key, { origin: 'server', kind: action ? 'action' : 'notice', urgency: 'normal', by: 'agent', sessionName: 'Usage', text: fill(text), detail: lines.map(fill).join('\n\n'), ...(action ? { action } : {}), itemKey: action ? `${action.type}:${action.account}` : key, i18n: { text, detail: lines, sessionName: { key: WORDS.source } } });
  /** ONE ITEM AN ACCOUNT that a turn waits for: filed, or closed. One that a person has put away is not filed again · and one for a record that did not land */
  function say() {
    if (!begun) return false;   // another process keeps the ledger: the items are its own
    const ids = guard.unproven({ waited: true }), t = todos(say); if (!t) return false;
    try {
      for (const i of t.idsWhere((x) => x.sessionKey === ITEM && x.status === 'open' && !(x.action && ids.includes(x.action.account)))) t.setStatus(i, 'done', 'agent');   // …one of an earlier run among them
      for (const id of [...shown]) if (!ids.includes(id)) shown.delete(id);
      for (const id of ids) if (!shown.has(id)) {
        file(t, ITEM, { key: WORDS.text, params: { account: String(labelOf(id) || 'an account') } }, [{ key: guard.unprovenWhy(id) === 'record' ? WORDS.record : WORDS.ended }, { key: WORDS.detail }, { key: WORDS.press }, { key: WORDS.closes }], { action: { type: TYPE, account: id } }); shown.add(id);
      }
      const disk = !!begun.unlanded && guard.unproven().length > 0; if (disk === diskSaid) return true;
      if (disk) file(t, RECORD_ITEM, { key: WORDS.textDisk }, [{ key: WORDS.disk }, { key: WORDS.closes }]);
      else for (const i of t.idsWhere((x) => x.sessionKey === RECORD_ITEM && x.status === 'open')) t.setStatus(i, 'done', 'agent');
      diskSaid = disk; return true;
    } catch (e) { log(`[usage] the notice of the accounts not proven yet was not filed: ${(e && e.code) || 'an error'}`); return false; }
  }
  /** THE PRESS «Let them go on now» (a person's, on the page of its own: the route below) → { ok, state: 'pass' | 'none' (its program has said it meanwhile, or the account is gone) } */
  const goOn = (account) => ({ ok: true, state: guard.unproven().includes(String(account)) && guard.letGoOn(account) ? 'pass' : 'none' });
  if (app && typeof app.post === 'function') app.post('/api/usage-reading/:account/go-on', (req, res) => {
    const w = require('../write-origin.js').ownerPageWhy(req);
    if (w) { const why = `the turns that wait on an account are let go only by a person's press on this VibeSpace's own page; ${w === 'bearer' ? 'a request carrying a bearer token' : 'a request with no mark of that page'} cannot`; return res.status(403).json({ ok: false, why, error: why }); }
    const r = goOn(req.params && req.params.account); if (r.state === 'pass') log('[usage] an account not proven yet goes on by a person\'s press'); res.json(r);
  });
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
    const landing = () => { if (!begun) return; const was = begun.unlanded, ids = guard.unproven().filter((id) => guard.unprovenWhy(id) === 'record'); begun.unlanded = null; if (ids.length) guard.overageStated(ids); if (was || ids.length) say(); };   // a kill is known from here on: nobody is held for the record any more, whichever of two beginnings held them
    const { prev, landed: on } = hubMemory.begin({ word, ...(taken ? { waitMs: 0 } : {}), onLanded: landing }), landed = on || taken, want = RP.toProve(prev, { row: rowStands() });
    begun = { unlanded: landed ? null : 'not-landed' };
    const all = kept(), of = (w) => RP.unprovenOf(w, all, { states: statesOverage, modeOf }), ids = of(landed ? want : 'all');
    guard.prove(of(want), 'ended'); if (!landed) guard.prove(ids, 'record');
    if (ids.length) log(`[usage] ${ids.length} account${ids.length === 1 ? '' : 's'} not proven since the last run of VibeSpace (${!landed ? 'this start\'s record did not land' : want === 'all' ? 'it was ended, not stopped' : 'their newest readings were not saved'}): turns nobody typed go one at a time there until the program states overage`);
    if (taken) say();
    return { ids, landed };
  }
  return { begin, say, word, watch, goOn };
}
module.exports = { create, ITEM, TYPE, RECORD_ITEM, UNSAVED_ITEM, WORDS };
