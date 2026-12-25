'use strict';
/**
 * ORCH — WHAT A PERSON TICKED FOR ONE CONVERSATION IS GIVEN BY THE HUB (row B-604a, 主开发 r16792 / r17635; the rule is PURE src/start-ticks.js). The New Session form's ticks come with the create, stand in the
 * session's record (`ticked`), and are asked in the ONE pass that pays everything else a start gives (src/server/conversation-ops.js settlePicks): `settle`.
 *
 *  · THE PASS ONLY LOOKS. The giving runs beside it, one window at a time and one tick after another, on a clock of its own (`STEPS_MS`), never at the pace of the list.
 *  · «giving» IS ON DISK BEFORE THE STORE IS ASKED. A hub that ended in between asks the store what it has: there, or offered. Never given a second time.
 *  · EACH STORE KEEPS ITS OWN LAW (`storesOver`, below): it adds ONE grant, to that conversation, and touches no other row.
 *  · WHAT IS NOT GIVEN IS OFFERED WITH THE CONVERSATION (`offered` in its settings, by their one writer): it outlives the window, and reaches every open page by itself. The record lets go of it once that is on disk.
 *  · A PERSON'S ACT ENDS THE DEBT: given by hand, taken back, or let go (`touched`, `act`).
 *  · EVERY OPEN PAGE HEARS OF A CHANGE (`tell`) and asks again: what is shown is read from here, never carried by that message.
 *
 * create({...}) → { nameOf, settle, ended, wentOn, goesOn, touched, shown, act }
 */
const T = require('../start-ticks.js');
const { begunWord, addressableId } = require('../claude-lock-capture.js');
const errWord = (e) => (e && e.code) || 'an error';
const OPEN_FAMILY = /^(store-blocked|store_unread|store_unreadable|automation_unread)$/;   // a list that is held unread: neither a no nor a failed write

/** THE THREE STORES, each { nameOf(id), has(row, at) → true | false | null (cannot be read now), give(row, at) → { ok } | { ok: false, code, error, gone? | refused? | held? } }; `at` = { cid, key, by, over } */
function storesOver({ automation = () => null, channels = () => null, savePicks = () => null, configOf = () => null } = {}) {
  const no = (r, extra) => ({ ok: false, code: (r && r.code) || 'failed', error: (r && r.error) || '', ...extra });
  const LEFT = Object.freeze({ code: 'left_out', error: 'a person left this conversation out of it' });
  /** …of one channel account. A list of the grants that is held unread refuses its doors by throwing */
  const isGiven = (id, cid) => { const c = channels(); try { return c ? c.accountGiven(id, cid) : null; } catch (e) { if (errWord(e) === 'store-blocked') return null; throw e; } };
  return {
    channel: {
      nameOf: (id) => { const a = (channels().accountsBrief() || []).find((x) => x.id === id); return a ? a.label : ''; },
      has: (row, { cid }) => isGiven(row.id, cid),
      give: async (row, { cid, by, over = false }) => {
        const c = channels(); if (!c) return no({ code: 'store-blocked' }, { held: true });
        let r; try { r = await c.giveAccount(row.id, cid, { by, over }); } catch (e) { if (errWord(e) !== 'store-blocked') throw e; r = { code: 'store-blocked' }; }
        if (r && r.ok) return { ok: true };
        return no(r, OPEN_FAMILY.test((r && r.code) || '') ? { held: true } : r && r.code === 'not-found' ? { gone: true } : r && r.code === 'not_written' ? {} : { refused: true });
      },
    },
    key: {
      nameOf: (id) => { const a = automation(); return (a && a.keyNameOf(id)) || ''; },
      has: (row, { cid }) => { const a = automation(), is = a && a.keyStands(row.id, cid); return is ? is.given : null; },
      give: (row, { cid, by, over = false }) => {
        const a = automation(), is = a && a.keyStands(row.id, cid); if (!is) return no({ code: 'automation_unread' }, { held: true });
        if (is.left && !over) return no(LEFT, { refused: true });
        const r = a.grant(row.id, [`session:${cid}`], { by, reach: 'opened' }); if (r && r.ok) return { ok: true };   // (the narrowest reach, as the form's own words have it: what that key opened)
        return no(r, a.keyStands(row.id, cid) === null ? { held: true } : r && /^(not_found|key_revoked)$/.test(r.code) ? { gone: true } : r && r.code === 'failed' ? {} : { refused: true });
      },
    },
    /** …the tools: a setting of the conversation, which its next start hands the program again. Where one stands it stays, but for a person's own press on this one (`over`) */
    tools: {
      nameOf: () => '',
      has: (_row, { key }) => { const c = configOf(key); return !!(c && c.tools); },
      give: (row, { key, over = false }) => (savePicks([{ key, config: { tools: row.pick }, over: over ? ['tools'] : [], past: true }]) === null ? no({ code: 'store_unread', error: 'the settings of your conversations cannot be written now' }, { held: true }) : { ok: true }),
    },
  };
}

function create({ activeSessions = () => new Map(), keyOf = () => '', stores = {}, keepRecord = null, saveOffers = null, offersOf = () => null, keysOf = () => [], offersLanded = null, ask = null, tell = null, now = () => Date.now(), timer = setTimeout, clear = clearTimeout, log = console } = {}) {
  const clocks = new WeakMap();   // session → { busy, timer, landing: [the rows that are offered, and whose offer is not on disk yet], held: [the rows whose list could not be read at the last try] }
  const over = new WeakSet();     // sessions whose end was heard (more than one body notes an end)
  const unsaved = new Map();      // conversation key → { add, drop, then }: what its settings could not take yet (that list is held unread), in this hub's memory
  let landing = [], asking = false;
  const clockOf = (s) => { let c = clocks.get(s); if (!c) clocks.set(s, c = { busy: false, timer: null, landing: [], held: [] }); return c; };
  /** what a person is shown of this conversation is another by now: every open page that shows it asks again (`tell`: the hub's broadcast, by its key and its window's id) */
  const told = (id, key) => { if ((id || key) && typeof tell === 'function') try { tell({ id: id || '', key: key || '' }); } catch { } };
  const heldNow = (id, s, r, is) => { const c = clockOf(s), was = c.held.some((x) => T.same(x, r)); if (was === is) return; c.held = [...c.held.filter((x) => !T.same(x, r)), ...(is ? [r] : [])]; told(id, keyOf(s)); };
  const live = (id, s) => activeSessions().get(id) === s && !over.has(s);
  const holds = (s, r) => (T.owes(s) && s._ticked.rows.find((x) => T.same(x, r))) || null;
  const nameOf = (kind, id) => { try { return String(stores[kind].nameOf(id) || ''); } catch { return ''; } };
  const at = (s, by = 'start') => ({ cid: addressableId(s), key: keyOf(s), by });
  const has = async (r, a) => { try { const v = await stores[r.kind].has(r, a); return typeof v === 'boolean' ? v : null; } catch { return null; } };
  const give1 = async (r, a) => { try { return await stores[r.kind].give(r, a); } catch (e) { return { ok: false, code: errWord(e), error: '', ...(OPEN_FAMILY.test(errWord(e)) ? { held: true } : {}) }; } };

  /** the record says what is owed (a row whose offer is not on disk yet is owed there still) → true once that is on disk. (A window that has ended has none of its own any more: `ended`) */
  async function keep(id, s) {
    if (typeof keepRecord !== 'function' || over.has(s)) return true;
    const rows = clockOf(s).landing.filter((r) => !holds(s, r)), said = rows.reduce((t, r) => T.withRow(t, r), s._ticked);
    try { return (await keepRecord(s, said || null, id)) !== false; } catch (e) { const cause = errWord(e); log.warn(`[ticks] ${id}: what its start still owes is not in its record (${cause}); it is tried again`); return false; }
  }
  /** what waits until the list of settings is on disk, asked one question at a time and again at the next pass */
  function askLanded() {
    if (asking || !landing.length) return;
    asking = true; const batch = landing; landing = [];
    Promise.resolve().then(() => (typeof offersLanded === 'function' ? offersLanded() : true)).then((ok) => ok !== false, () => false).then((ok) => { asking = false; if (!ok) landing = [...batch, ...landing]; else { for (const fn of batch) fn(); askLanded(); } });
  }
  /** the conversation's settings take a change of what is offered; `then` once that is on disk → false: not now (kept here, and written at a later pass) */
  function offers(key, { add = [], drop = [] }, then = null) {
    const was = unsaved.get(key) || { add: [], drop: [], then: [] }, not = (l, m) => l.filter((x) => !m.some((y) => T.same(x, y)));
    const all = { add: [...not(was.add, [...add, ...drop]), ...add], drop: [...not(was.drop, add), ...drop], then: [...was.then, ...(then ? [then] : [])] };
    let n = null; try { n = typeof saveOffers === 'function' ? saveOffers(key, { add: all.add, drop: all.drop }) : null; } catch (e) { const cause = errWord(e); log.warn(`[ticks] ${key}: what is offered to it could not be saved (${cause}); it is tried again`); }
    if (n === null) { unsaved.set(key, all); return false; }
    unsaved.delete(key); landing.push(...all.then); askLanded(); told('', key); return true;
  }
  /** …the list as a reader finds it, what waits here laid over it; null: it cannot be read now */
  function offered(key) {
    const w = unsaved.get(key); let is; try { is = offersOf(key); } catch { return w ? T.offeredBack(w.add) : null; }
    return (w && T.offeredAfter(is, w)) || T.offeredBack(is);
  }

  /** NOT GIVEN: offered with the conversation, and owed no more */
  function offer(id, s, rows, why, key = keyOf(s)) {
    if (!key || !rows.length) return;
    const c = clockOf(s); c.landing.push(...rows);
    for (const r of rows) s._ticked = T.without(s._ticked, r);
    log.log(`[ticks] ${id}: ${T.countsOf(rows)} ticked for it not given (${why}); offered with the conversation`);
    if (!offers(key, { add: rows.map((r) => T.offerOf(r, why, now())) }, () => { c.landing = c.landing.filter((r) => !rows.includes(r)); keep(id, s); })) told(id, key);
  }
  /** given, or somebody did it by hand: owed no more, and offered no more */
  function strike(id, s, r) {
    s._ticked = T.without(s._ticked, r);
    const key = keyOf(s); told(id, key); if (key && (offered(key) || []).some((x) => T.same(x, r))) offers(key, { drop: [r] });
    return keep(id, s);
  }

  /** THE PASS (the session list's one notify point): what the one word says of each window that owes */
  function settle() {
    for (const [key, w] of [...unsaved]) offers(key, w);
    askLanded();
    for (const [id, s] of activeSessions().entries()) {
      if (!T.owes(s) || over.has(s) || s._metaUnread || s._nobody || s._nextWaits) continue;
      const word = begunWord(s), what = T.verdictOf(word), key = keyOf(s);
      const again = key && s._ticked.start ? (offered(key) || []).filter((x) => x.why === 'ended' && holds(s, x)) : []; if (again.length) offers(key, { drop: again });   // (a restart goes on with them: owed, and offered no more)
      if (what === 'give') give(id, s).catch((e) => { const cause = errWord(e); log.warn(`[ticks] ${id}: what was ticked for it is not given yet (${cause})`); });
      else if (what === 'offer') { if (!clockOf(s).busy) offer(id, s, s._ticked.rows, word); }
      else if (word === 'asking' && typeof ask === 'function') { try { Promise.resolve(ask(id, s)).catch(() => { }); } catch { } }
    }
  }
  /** one tick after another, while the window lives and shows what its start began */
  async function give(id, s) {
    const c = clockOf(s); if (c.busy || c.timer) return;
    c.busy = true; let wait = null; const cid = addressableId(s), sooner = (ms) => { wait = wait === null ? ms : Math.min(wait, ms); };
    const stands = () => live(id, s) && !s._nobody && !s._nextWaits && addressableId(s) === cid && begunWord(s) === 'own';
    try {
      for (const r0 of [...s._ticked.rows]) {
        const there = stands() && holds(s, r0) ? await has(r0, at(s)) : undefined, r = stands() ? holds(s, r0) : null; if (!r || there === undefined) continue;
        if (there === true) { await strike(id, s, r); continue; }   // (somebody gave it, or a hub that ended before it could say so)
        heldNow(id, s, r, there === null); if (there === null) { sooner(T.HELD_MS); continue; }
        if (r.state === 'giving') { offer(id, s, [r], 'restart'); continue; }   // (found so by a start of the hub, and the store has it not: somebody may have taken it back since)
        s._ticked = T.withRow(s._ticked, r, { state: 'giving' });
        const said = await keep(id, s); if (!holds(s, r)) continue;   // (let go meanwhile)
        if (!said || !stands()) { s._ticked = T.withRow(s._ticked, r, { state: 'owed' }); if (live(id, s)) keep(id, s); if (!said) sooner(T.HELD_MS); continue; }
        const a = await give1(r, at(s)), v = T.afterTry(r, a);
        if (v.done) { log.log(`[ticks] ${id}: ${T.countsOf([r])} ticked for it given to the conversation it began`); await strike(id, s, r); continue; }
        if (!holds(s, r)) continue;
        if (v.offer) { offer(id, s, [r], v.offer); continue; }
        s._ticked = T.withRow(s._ticked, r, { state: 'owed', tries: v.tries }); heldNow(id, s, r, a.held === true); if (v.tries !== r.tries) told(id, keyOf(s)); if (live(id, s)) await keep(id, s); sooner(v.again);
      }
    } finally { c.busy = false; }
    if (!T.owes(s) || !live(id, s)) return;
    if (wait === null) { if (begunWord(s) !== 'own') settle(); return; }   // (the word came while the last one was given)
    c.timer = timer(() => { c.timer = null; if (live(id, s)) settle(); }, wait); if (c.timer && c.timer.unref) c.timer.unref();
  }

  /** THE WINDOW ENDS with ticks owed (`shows` = the conversation it stands for as it ends: conversation-ops heldAs): they are offered to that one; with no id there is nobody to offer them to. (Its record is kept with
   *  what it owed: a restart after a hub's own start reads it there, and asks what is offered still: `goesOn`. Where the record of an ended run STANDS, and a later start of the hub reads it again, it lets go of it: `stands`) */
  function ended(id, s, { shows = s, stands = null } = {}) {
    if (!s || over.has(s) || !T.owes(s)) return;
    const c = clockOf(s), key = addressableId(shows) ? keyOf(shows) : '', rows = s._ticked.rows, word = begunWord(shows), inHand = c.busy;
    over.add(s); if (c.timer) { clear(c.timer); c.timer = null; }
    const letGo = () => { if (stands && typeof keepRecord === 'function') Promise.resolve(keepRecord({ _webuiId: id, ...stands }, null, id)).catch(() => { }); };
    if (!key || s._nextWaits) { log.warn(`[ticks] ${id}: it ended before ${key ? 'anybody spoke to its next conversation' : 'the hub knew its conversation'}: ${T.countsOf(rows)} ticked for it are given to nobody`); letGo(); return; }
    offers(key, { add: rows.map((r) => T.offerOf(r, word === 'older' || word === 'cannot' ? word : 'ended', now())) }, letGo);
    log.log(`[ticks] ${id}: it ended with ${T.countsOf(rows)} still owed; offered with its conversation`);
    if (!inHand) for (const r of rows.filter((x) => x.state === 'giving')) has(r, at(shows)).then((there) => { if (there === true) offers(key, { drop: [r] }); });   // (a hub that ended as it was given: the store may have it)
  }
  /** …A WINDOW THAT GOES ON with another conversation before that: what was owed to the one it leaves is offered to it */
  function wentOn(id, s, cid) { if (T.owes(s) && cid) offer(id, s, [...s._ticked.rows], 'went-on', `${s.backend || 'claude'}:${cid}`); }
  /** …AND A RESTART: of what the run it names still owed (`ticked`: that run's note, or its kept record), what stands offered still → { rows, start }, or null */
  const goesOn = (key, ticked) => (ticked && key ? T.goesOn(ticked, offered(key) || []) : null);
  /** A PERSON GAVE IT, OR TOOK IT BACK, in the store's own window (`hears`): a start owes that no more, and nothing offers it */
  function touched(kind, tid, cid) {
    const r = { kind, id: String(tid) };
    for (const [id, s] of activeSessions().entries()) if (s && addressableId(s) === cid && holds(s, r)) strike(id, s, r).catch(() => { });
    for (const key of keysOf(cid)) if ((offered(key) || []).some((x) => T.same(x, r))) offers(key, { drop: [r] });
  }

  /** what a person is shown: of a live window (`s`), of a conversation by its key, or both */
  function shown({ s = null, key = '' } = {}) {
    const list = key ? offered(key) : [], held = (r) => !!s && clockOf(s).held.some((x) => T.same(x, r));
    return { ...T.shownOf(s && s._ticked, list || [], { held, toolsOn: !!(s && s._toolPick) }), ...(list === null ? { unread: true } : {}) };
  }
  /** A PERSON'S PRESS on one of them (the route judges who presses): give · no → { ok } | a refusal by name. `cid`: the conversation it is for */
  async function act({ id = '', s = null, key = '', cid = '', kind = '', tid = '', act: what = '' } = {}) {
    const r = { kind, id: String(tid) }, no = (code, error) => ({ ok: false, code, error }), owed = s && holds(s, r), list = key ? offered(key) : [], off = owed ? null : (list || []).find((x) => T.same(x, r));
    if (what !== 'give' && what !== 'no') return no('bad_request', 'give or no');
    if (!owed && !off) return list === null ? no('store_unread', 'the settings of your conversations cannot be read now; try again in a moment') : no('not_found', 'that is not owed or offered to this conversation any more');
    if (owed && owed.state === 'giving' && clockOf(s).busy) return no('giving', 'it is being given at this moment; try again in a moment');
    const done = () => (owed ? strike(id, s, r) : offers(key, { drop: [r] }));
    if (what === 'no') { await done(); return { ok: true }; }
    if (!cid || !key) return no('no_id', 'this conversation has no id of its own yet; it is given once it has');
    const a = await give1(owed || off, { cid, key, by: 'user', over: true });
    if (!a || !a.ok) return no((a && a.code) || 'failed', (a && a.error) || 'it could not be given; try again');
    await done(); return { ok: true };
  }
  return { nameOf, settle, ended, wentOn, goesOn, touched, shown, act };
}

/** WHAT THE GRANTS STORE SAYS OF EACH CHANGE (its `onChange`), as `touched(kind, id, conversation)`: a person alone (`by`), and a conversation named by itself, given or left out. A grant of a key is a row by the grant's own id
 *  (`keyOfGrant`): a new one's record is written a moment after its row */
function hears(store, { keyOfGrant, touched }) {
  const names = (row) => ['to', 'except'].flatMap((side) => ((row && row[side]) || []).filter((p) => p && p.kind === 'conversation').map((p) => `${side} ${p.key}`));
  return store.onChange(({ door, resource, row, was, by }) => {
    if (!/^user\b/.test(String(by)) || !['channel-reach', 'automation-key-use'].includes(door)) return;
    const a = names(was), b = names(row), moved = [...new Set([...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))].map((x) => x.slice(x.indexOf(' ') + 1)))], res = String(resource);
    if (!moved.length) return;
    if (door === 'channel-reach') { const m = /^account:([^#]+)$/.exec(res); if (m) for (const cid of moved) touched('channel', m[1], cid); return; }
    const tell = () => { const key = keyOfGrant(res); if (key) for (const cid of moved) touched('key', key, cid); return !!key; };
    if (!tell()) setImmediate(tell);
  });
}

module.exports = { create, storesOver, hears };
