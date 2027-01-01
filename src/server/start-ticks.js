'use strict';
/**
 * ORCH — WHAT A PERSON TICKED FOR ONE CONVERSATION IS GIVEN BY THE HUB (row B-604a, 主开发 r16792 / r17635; the rule is PURE src/start-ticks.js). The New Session form's ticks come with the create, stand in the
 * session's record (`ticked`), and are asked in the ONE pass that pays everything else a start gives (src/server/conversation-ops.js settlePicks): `settle`.
 *
 *  · THE PASS ONLY LOOKS. The giving runs beside it, one window at a time and one tick after another, on a clock of its own (`STEPS_MS`), never at the pace of the list.
 *  · «giving» IS ON DISK BEFORE THE STORE IS ASKED. A hub that ended in between asks the store what it has: there, or offered. Never given a second time.
 *  · EACH STORE KEEPS ITS OWN LAW (`storesOver`, below): it adds ONE grant, to that conversation, and touches no other row.
 *  · GIVEN MEANS ON THE DISK (row B-574d): the grants stand in memory at once, and one that its write did not get there is taken back by their store. So a giving ends, and `has` answers yes, behind the landing.
 *  · WHAT IS NOT GIVEN IS OFFERED WITH THE CONVERSATION (`offered` in its settings, by their one writer): it outlives the window, and reaches every open page by itself. The record lets go of it once that is on disk.
 *  · A PERSON'S ACT ENDS THE DEBT: given by hand, taken back, or let go (`touched`, `act`).
 *  · WHAT WAS TICKED IS THE WINDOW'S (`_ticksHere`): each conversation its program begins there is owed it anew (`owesNext`), and has it at its first prompt, as long as every one that had it by the tick has it still.
 *    One taken back from any of them leaves the window for good. Those are asked before each giving, so an act nobody here heard of (while the window was closed, or no hub ran) counts too.
 *  · EVERY OPEN PAGE HEARS OF A CHANGE (`tell`) and asks again: what is shown is read from here, never carried by that message.
 *
 * create({...}) → { nameOf, settle, ended, wentOn, owesNext, unspoken, kept, goesOn, touched, moved, shown, act, oldForm, refuses }
 */
const T = require('../start-ticks.js');
const { begunWord, addressableId } = require('../claude-lock-capture.js');
const { startedBy } = require('../grant-model.js');
const WHO = require('./who-acts.js'), TRAIL = require('./trail.js');   // the book of decisions: whose tick it was
const inDoubt = (s) => require('./window-standing.js').current().inDoubt(s);   // row B-8656: which conversation this terminal runs is being asked (of a paired machine, or of its locks: row B-9a0f): nothing is given to it before the answer
const errWord = (e) => (e && e.code) || 'an error';
const OPEN_FAMILY = /^(store-blocked|store_unread|store_unreadable|automation_unread)$/;   // a list that is held unread: neither a no nor a failed write

/** THE FOUR STORES, each { nameOf(id), stand(row, [at]) → how each of them stands with it, by ONE reading: [{ given: true | false | null (not to be told now), left: did a person leave that one out of it, beside what it has }], or null: it cannot
 *  be read now, give(row, at) → { ok } | { ok: false, code, error, gone? | full? | refused? | held? } }; `at` = { cid, key, by, over }; `after(row, s)`, where there is one: what window `s` owed of it is settled, given or not. `answering` = the grants store's own (src/server/grants-store.js): a step that changes grants, and whether that is on the disk */
function storesOver({ automation = () => null, channels = () => null, browsers = () => null, savePicks = () => null, configOf = () => null, picksLanded = async () => true, answering = (fn) => ({ value: fn(), landed: async () => ({ ok: true }) }) } = {}) {
  const no = (r, extra) => ({ ok: false, code: (r && r.code) || 'failed', error: (r && (r.error || r.why)) || '', ...extra });
  const LEFT = Object.freeze({ code: 'left_out', error: 'a person left this conversation out of it' }), PUT_AWAY = Object.freeze({ code: 'card_put_away', error: 'the card of its own ask to use it was put away' });
  /** …of one channel account, for several conversations → null: not to be told now. A list of the grants that is held unread refuses its doors by throwing */
  const ofAccount = (id, cids) => { const c = channels(); try { return (c && c.accountStands(id, cids)) || null; } catch (e) { if (errWord(e) === 'store-blocked') return null; throw e; } };
  const ofKey = (id, cids) => { const a = automation(); return (a && a.keyStands(id, cids)) || null; };
  const ofProfile = (id, cids) => { const k = browsers(); return (k && k.conversationStands(id, cids)) || null; };
  /** `is()` = how they stand in memory. A yes waits for the disk, and all are asked again: what did not get there stands no more; what is on its way still is not to be told now */
  const onDisk = async (is) => { const q = answering(is), a = q.value; if (!a || !a.some((x) => x.given)) return a; const l = await q.landed(), b = is(); return b && !l.ok ? b.map((x) => (x.given ? { ...x, given: null } : x)) : b; };
  /** …and of the settings of the conversations, whose list is written behind the act: is what it took on the disk? */
  const onList = async () => { try { return await picksLanded() !== false; } catch { return false; } };
  /** `fn` gives it → its answer, once that is on the disk; else a write that failed */
  const given = async (fn) => { const a = answering(fn), r = await a.value; if (!r || !r.ok) return r; const l = await a.landed(); return l.ok ? r : { ok: false, code: 'not_written', error: 'not saved: the storage did not write it. Try again' }; };
  return {
    channel: {
      nameOf: (id) => { const a = (channels().accountsBrief() || []).find((x) => x.id === id); return a ? a.label : ''; },
      stand: (row, ats) => onDisk(() => ofAccount(row.id, ats.map((x) => x.cid))),
      give: async (row, { cid, by, over = false }) => {
        const c = channels(); if (!c) return no({ code: 'store-blocked' }, { held: true });
        let r; try { r = await given(() => c.giveAccount(row.id, cid, { by, over })); } catch (e) { if (errWord(e) !== 'store-blocked') throw e; r = { code: 'store-blocked' }; }
        if (r && r.ok) return { ok: true };
        return no(r, OPEN_FAMILY.test((r && r.code) || '') ? { held: true } : r && r.code === 'not-found' ? { gone: true } : r && /^too[-_]many/.test(r.code) ? { full: true } : r && r.code === 'not_written' ? {} : { refused: true });
      },
    },
    key: {
      nameOf: (id) => { const a = automation(); return (a && a.keyNameOf(id)) || ''; },
      stand: (row, ats) => onDisk(() => ofKey(row.id, ats.map((x) => x.cid))),
      give: async (row, { cid, by, over = false }) => {
        const a = automation(), [is] = ofKey(row.id, [cid]) || []; if (!is) return no({ code: 'automation_unread' }, { held: true });
        if ((is.left || is.denied) && !over) return no(is.left ? LEFT : PUT_AWAY, { refused: true });   // (`denied`: a person put away the card of this one's own ask to use it, or said No there: no word about its window, so a next conversation is offered it too)
        const r = await given(() => a.grant(row.id, [`session:${cid}`], { by, reach: 'opened' })); if (r && r.ok) return { ok: true };   // (the narrowest reach, as the form's own words have it: what that key opened)
        return no(r, ofKey(row.id, [cid]) === null ? { held: true } : r && /^(not_found|key_revoked)$/.test(r.code) ? { gone: true } : r && /^(failed|not_written)$/.test(r.code) ? {} : { refused: true });
      },
    },
    /** …a named browser profile (row B-8656), by its one list of who may use it (src/server/browser-keeper.js). Whoever holds it by a lease meanwhile is judged once that is settled (`after`): till then a lease of the window's browser is «undecided» */
    browser: {
      nameOf: (id) => { const k = browsers(), p = k && k.profile(id); return p ? p.label : ''; },
      stand: (row, ats) => onDisk(() => ofProfile(row.id, ats.map((x) => x.cid))),
      give: async (row, { cid, by, over = false }) => {
        const [is] = ofProfile(row.id, [cid]) || []; if (!is) return no({ code: 'store_unread' }, { held: true });
        if (is.left && !over) return no(LEFT, { refused: true });
        const r = await given(() => browsers().giveConversation(row.id, cid, { by })); if (r && r.ok) return { ok: true };
        return no(r, ofProfile(row.id, [cid]) === null ? { held: true } : r && r.code === 'not-found' ? { gone: true } : r && r.code === 'too_many' ? { full: true } : r && /^(failed|not_written)$/.test(r.code) ? {} : { refused: true });
      },
      after: (row, s) => setImmediate(() => { const k = browsers(); if (k && s._browserKey) k.judgeKey(s._browserKey, row.id); }),   // (behind the turn it was settled in: a person's own change of that list judges its leases itself, and says who was let go)
    },
    /** …the tools: a setting of the conversation, which its next start hands the program again. Where one stands it stays, but for a person's own press on this one (`over`) */
    tools: {
      nameOf: () => '',
      stand: async (_row, ats) => { const l = ats.map(({ key }) => { const c = configOf(key); return { given: !!(c && c.tools), left: false }; }); return !l.some((x) => x.given) || await onList() ? l : l.map((x) => (x.given ? { ...x, given: null } : x)); },
      give: async (row, { key, over = false }) => (savePicks([{ key, config: { tools: row.pick }, over: over ? ['tools'] : [], waited: true }]) === null ? no({ code: 'store_unread', error: 'the settings of your conversations cannot be written now' }, { held: true })
        : await onList() ? { ok: true } : no({ code: 'not_written', error: 'not saved yet: the storage did not write it. It is tried again' }, { held: true })),
    },
  };
}

function create({ activeSessions = () => new Map(), keyOf = () => '', stores = {}, keepRecord = null, saveOffers = null, offersOf = () => null, keysOf = () => [], offersLanded = null, unproven = () => false, knowsNone = () => false, ask = null, tell = null, now = () => Date.now(), timer = setTimeout, clear = clearTimeout, log = console } = {}) {
  const clocks = new WeakMap();   // session → { busy, timer, landing: [the rows that are offered, and whose offer is not on disk yet], held: [the rows whose list could not be read at the last try] }
  const over = new WeakSet();     // sessions whose end was heard (more than one body notes an end)
  const unsaved = new Map();      // conversation key → { add, drop, then }: what its settings could not take yet (that list is held unread), in this hub's memory
  let landing = [], asking = false, unsaidOf = null;   // `unsaidOf`: why the settings could not take an offer, as the journal has it (once, until they take one again)
  const clockOf = (s) => { let c = clocks.get(s); if (!c) clocks.set(s, c = { busy: false, timer: null, landing: [], held: [] }); return c; };
  /** what a person is shown of this conversation is another by now: every open page that shows it asks again (`tell`: the hub's broadcast, by its key and its window's id) */
  const told = (id, key) => { if ((id || key) && typeof tell === 'function') try { tell({ id: id || '', key: key || '' }); } catch { } };
  const heldNow = (id, s, r, is) => { const c = clockOf(s), was = c.held.some((x) => T.same(x, r)); if (was === is) return; c.held = [...c.held.filter((x) => !T.same(x, r)), ...(is ? [r] : [])]; told(id, keyOf(s)); };
  const live = (id, s) => activeSessions().get(id) === s && !over.has(s);
  const holds = (s, r) => (T.owes(s) && s._ticked.rows.find((x) => T.same(x, r))) || null;
  const nameOf = (kind, id) => { try { return String(stores[kind].nameOf(id) || ''); } catch { return ''; } };
  const at = (s) => ({ cid: addressableId(s), key: keyOf(s), by: startedBy(s.host ? '' : s.backend || 'claude') });   // (whose conversation it is stands in the giver's word: gone for good, it leaves the list again, row B-2484)
  /** how each of `ats` stands with it, by one reading → null: it cannot be asked now */
  const stand = async (r, ats) => { try { const l = await stores[r.kind].stand(r, ats); return Array.isArray(l) ? l : null; } catch { return null; } };
  const has = async (r, a) => { const l = await stand(r, [a]); return l && typeof l[0].given === 'boolean' ? l[0].given : null; };
  const give1 = async (r, a) => { try { return await stores[r.kind].give(r, a); } catch (e) { return { ok: false, code: errWord(e), error: '', ...(OPEN_FAMILY.test(errWord(e)) ? { held: true } : {}) }; } };

  /** what the record says is owed: a row whose offer is not on disk yet is owed there still */
  const kept = (s) => (s ? clockOf(s).landing.filter((r) => !holds(s, r)).reduce((t, r) => T.withRow(t, r), s._ticked) || null : null);
  /** …written, with what is the window's own → true once that is on disk. (A window that has ended has none of its own any more: `ended`) */
  async function keep(id, s) {
    if (typeof keepRecord !== 'function' || over.has(s)) return true;
    try { return (await keepRecord(s, kept(s), id, s._ticksHere || null)) !== false; } catch (e) { const cause = errWord(e); log.warn(`[ticks] ${id}: what its start still owes is not in its record (${cause}); it is tried again`); return false; }
  }
  /** the first conversation of a window is offered what it does not get; a next one is not, where a person's own word is the reason, or where there is nothing left to give */
  const next = (s) => Array.isArray(s._letGoThreads) && s._letGoThreads.length > 0;
  /** IS IT THE WINDOW'S STILL (主开发 r17635, the first two edges)? Every conversation that had it by the tick, or was offered it, is asked, but the one it is for → true · null: one cannot be asked now · false: taken back from one of them,
   *  or that one left out of it; or neither there nor offered any more: a person let it go, or gave it and took it back, in a window that had ended too. (Offered still: a person has not said) */
  async function standsHere(s, r) {
    const w = T.hereRow(s._ticksHere, r), now1 = addressableId(s); if (!w) return false;
    const had = w.had.filter((x) => x !== now1).map((c) => ({ cid: c, key: `${s.backend || 'claude'}:${c}` })), l = had.length ? await stand(r, had) : []; if (T.hereRow(s._ticksHere, r) !== w) return standsHere(s, r); if (!l) return null;   // (one of them has another id since, or more have it: asked anew)
    let all = true;
    for (const [i, { given: is, left: out }] of l.entries()) {
      const list = is === false ? offered(had[i].key) : [];
      if (is === null || list === null) { all = null; continue; }
      if (out || (!is && !list.some((x) => T.same(x, r)))) return false;
    }
    return all;
  }
  /** …no more, and for good */
  function leaves(id, s, r) {
    if (T.hereRow(s._ticksHere, r)) { s._ticksHere = T.hereWithout(s._ticksHere, r); log.log(`[ticks] ${id}: ${T.countsOf([r])} ticked for this window was taken back: no conversation begun there gets it from now on`); }
    return strike(id, s, r);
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
    const all = { add: [...not(was.add, [...add, ...drop]), ...add], drop: [...not(was.drop, [...add, ...drop]), ...drop], then: [...was.then, ...(then ? [then] : [])] };
    let n = null; try { n = typeof saveOffers === 'function' ? saveOffers(key, { add: all.add, drop: all.drop }) : null; } catch (e) { const cause = errWord(e); if (unsaidOf !== cause) log.warn(`[ticks] ${key}: what is offered to it could not be saved (${cause}); it and every other is tried again at each pass`); unsaidOf = cause; }
    if (n === null) { unsaved.set(key, all); return false; }
    unsaidOf = null;
    unsaved.delete(key); landing.push(...all.then); askLanded(); told('', key); return true;
  }
  /** …the list as a reader finds it, what waits here laid over it; null: it cannot be read now */
  function offered(key) {
    const w = unsaved.get(key); let is; try { is = offersOf(key); } catch { return w ? T.offeredBack(w.add) : null; }
    return (w && T.offeredAfter(is, w)) || T.offeredBack(is);
  }

  /** what a window owed of these is settled: the store that has something to do then */
  const after = (s, rows) => { for (const r of rows) { const st = stores[r.kind]; if (st && typeof st.after === 'function') try { st.after(r, s); } catch (e) { const cause = errWord(e); log.warn(`[ticks] what follows on ${T.countsOf([r])} was not done (${cause})`); } } };

  /** NOT GIVEN: offered with the conversation, and owed no more */
  function offer(id, s, rows, why, key = keyOf(s)) {
    if (!key || !rows.length) return;
    const c = clockOf(s), cid = key.slice(key.indexOf(':') + 1); c.landing.push(...rows);
    for (const r of rows) { s._ticked = T.without(s._ticked, r); s._ticksHere = T.hereHad(s._ticksHere, r, cid, 'offered'); }
    log.log(`[ticks] ${id}: ${T.countsOf(rows)} ticked for it not given (${why}); offered with the conversation`);
    if (!offers(key, { add: rows.map((r) => T.offerOf(r, why, now())) }, () => { c.landing = c.landing.filter((r) => !rows.includes(r)); keep(id, s); })) told(id, key);
    after(s, rows);
  }
  /** given, or somebody did it by hand: owed no more, and offered no more */
  function strike(id, s, r) {
    s._ticked = T.without(s._ticked, r); after(s, [r]);
    const key = keyOf(s); told(id, key); if (key && (offered(key) || []).some((x) => T.same(x, r))) offers(key, { drop: [r] });
    return keep(id, s);
  }

  /** THE PASS (the session list's one notify point): what the one word says of each window that owes */
  function settle() {
    for (const [key, w] of [...unsaved]) offers(key, w);
    askLanded();
    for (const [id, s] of activeSessions().entries()) {
      if (!T.owes(s) || over.has(s) || s._metaUnread || s._nobody || s._nextWaits) continue;
      if (inDoubt(s)) continue;
      const word = begunWord(s), what = T.verdictOf(word), key = keyOf(s);
      const again = key && s._ticked.start ? (offered(key) || []).filter((x) => x.why === 'ended' && holds(s, x)) : []; if (again.length) offers(key, { drop: again });   // (a restart goes on with them: owed, and offered no more)
      if (what === 'give') give(id, s).catch((e) => { const cause = errWord(e); log.warn(`[ticks] ${id}: what was ticked for it is not given yet (${cause})`); });
      else if (what === 'offer') { if (clockOf(s).busy || unproven(s)) continue;   // (row B-eccc: the id a person typed; whether its program has that conversation, it has not shown yet)
        if (word === 'older' && next(s)) { unspoken(s); keep(id, s); } else offer(id, s, s._ticked.rows, word); }   // (an older one brought back where another began: nothing was ever ticked for it)
      else if (word === 'asking' && typeof ask === 'function') { try { Promise.resolve(ask(id, s)).catch(() => { }); } catch { } }
    }
  }
  /** one tick after another, while the window lives and shows what its start began */
  async function give(id, s) {
    const c = clockOf(s); if (c.busy || c.timer) return;
    c.busy = true; let wait = null; const cid = addressableId(s), key = keyOf(s), sooner = (ms) => { wait = wait === null ? ms : Math.min(wait, ms); };
    const stands = () => live(id, s) && !s._nobody && !s._nextWaits && !inDoubt(s) && addressableId(s) === cid && begunWord(s) === 'own';
    try {
      for (const r0 of [...s._ticked.rows]) {
        const there = stands() && holds(s, r0) ? await has(r0, at(s)) : undefined; if (there === undefined || !stands() || !holds(s, r0)) continue;
        if (there === true) { s._ticksHere = T.hereHad(s._ticksHere, r0, cid); await strike(id, s, r0); continue; }   // (somebody gave it, or a hub that ended before it could say so)
        const ours = there === null ? null : await standsHere(s, r0), r = stands() ? holds(s, r0) : null; if (!r) continue;
        if (ours === false) { await leaves(id, s, r); continue; }
        heldNow(id, s, r, ours === null); if (ours === null) { sooner(T.HELD_MS); continue; }   // (the one it is for, or one that had it, cannot be asked now: given at the read, by what stands then)
        if (r.state === 'giving') { offer(id, s, [r], 'restart'); continue; }   // (found so by a start of the hub, and the store has it not: somebody may have taken it back since)
        s._ticked = T.withRow(s._ticked, r, { state: 'giving' });
        const said = await keep(id, s); if (!holds(s, r)) continue;   // (let go meanwhile)
        if (!said || !stands()) { s._ticked = T.withRow(s._ticked, r, { state: 'owed' }); if (live(id, s)) keep(id, s); if (!said) sooner(T.HELD_MS); continue; }
        const a = await WHO.as(WHO.again(r.who) || WHO.nobody('start'), () => TRAIL.saying({ how: 'start' }, () => give1(r, at(s))), ''), v = T.afterTry(r, a);   // (in the book of decisions it is whoever ticked it, whose message was over long ago)
        if (addressableId(s) !== cid) { if (v.done) { s._ticksHere = T.hereHad(s._ticksHere, r, cid); if ((offered(key) || []).some((x) => T.same(x, r))) offers(key, { drop: [r] }); await keep(id, s); } break; }   // (the window went on as it was given: that one has it, and what is owed by now is the next one's)
        if (v.done) { log.log(`[ticks] ${id}: ${T.countsOf([r])} ticked for it given to the conversation it began`); s._ticksHere = T.hereHad(s._ticksHere, r, cid); await strike(id, s, r); continue; }
        if (!holds(s, r)) continue;
        if (v.offer === 'gone') s._ticksHere = T.hereWithout(s._ticksHere, r);
        if (v.offer && next(s) && (v.offer === 'gone' || (a && a.code === 'left_out'))) { log.log(`[ticks] ${id}: ${T.countsOf([r])} ticked for its window not given to its next conversation (${v.offer === 'gone' ? 'gone' : 'a person left it out'})`); await strike(id, s, r); continue; }
        if (v.offer) { offer(id, s, [r], v.offer); continue; }
        s._ticked = T.withRow(s._ticked, r, { state: 'owed', tries: v.tries }); heldNow(id, s, r, a.held === true); if (v.tries !== r.tries) told(id, keyOf(s)); if (live(id, s)) await keep(id, s); sooner(v.again);
      }
    } finally { c.busy = false; }
    if (!T.owes(s) || !live(id, s)) return;
    if (addressableId(s) !== cid) { settle(); return; }   // (…which was passed over while this one was in hand)
    if (wait === null) { if (begunWord(s) !== 'own') settle(); return; }   // (the word came while the last one was given)
    c.timer = timer(() => { c.timer = null; if (live(id, s)) settle(); }, wait); if (c.timer && c.timer.unref) c.timer.unref();
  }

  /** THE WINDOW ENDS with ticks owed (`shows` = the conversation it stands for as it ends: conversation-ops heldAs): they are offered to that one; with no id there is nobody to offer them to. (Its record is kept with
   *  what it owed: a restart after a hub's own start reads it there, and asks what is offered still: `goesOn`. Where the record of an ended run STANDS, and a later start of the hub reads it again, it lets go of it: `stands`) */
  function ended(id, s, { shows = s, stands = null } = {}) {
    if (!s || over.has(s) || !T.owes(s)) return;
    const c = clockOf(s), key = addressableId(shows) ? keyOf(shows) : '', rows = s._ticked.rows, word = begunWord(shows), inHand = c.busy;
    over.add(s); if (c.timer) { clear(c.timer); c.timer = null; }
    const here = T.endsHere(s, addressableId(shows)), letGo = () => { if (stands && typeof keepRecord === 'function') Promise.resolve(keepRecord({ _webuiId: id, ...stands }, null, id, here)).catch(() => { }); };
    if (s._nextWaits) { log.log(`[ticks] ${id}: it ended before anybody spoke to its next conversation: ${T.countsOf(rows)} ticked for the window are owed ${s._nobody ? 'to the one that a Restart of it begins' : 'to that one again only by a Restart'}`); letGo(); return; }   // (src/start-ticks.js carriedOf)
    const none = knowsNone(s); if (!key || none) { log.warn(`[ticks] ${id}: ${none ? 'its program knows no conversation by the id that was typed' : 'it ended before the hub knew its conversation'}: ${T.countsOf(rows)} ticked for it are given to nobody`); letGo(); return; }
    offers(key, { add: rows.map((r) => T.offerOf(r, word === 'older' || word === 'cannot' ? word : 'ended', now())) }, letGo);
    log.log(`[ticks] ${id}: it ended with ${T.countsOf(rows)} still owed; offered with its conversation`);
    if (!inHand) for (const r of rows.filter((x) => x.state === 'giving')) has(r, at(shows)).then((there) => { if (there === true) offers(key, { drop: [r] }); });   // (a hub that ended as it was given: the store may have it)
  }
  /** …A WINDOW THAT GOES ON with another conversation before that: what was owed to the one it leaves is offered to it. `begun`: one that began there and that the window never took (what it is left out of could not be written
   *  yet: src/server/window-standing.js owedGoes) is offered what a next one is owed */
  function wentOn(id, s, cid, { begun = false } = {}) { const rows = begun ? (T.nextOf(s._ticksHere) || { rows: [] }).rows : T.owes(s) ? [...s._ticked.rows] : []; if (rows.length && cid) offer(id, s, rows, 'went-on', `${s.backend || 'claude'}:${cid}`); }
  /** …THE NEXT ONE, begun there by its own program: owed what was ticked, anew → the debt as its record holds it (it is given at that one's first prompt: `settle` passes one that waits for it) */
  function owesNext(s) {
    const c = clockOf(s); if (c.timer) { clear(c.timer); c.timer = null; } c.held = [];   // (what the one before it waited for is no wait of this one)
    s._ticked = T.nextOf(s._ticksHere); return kept(s);
  }
  /** …and one that is left before anybody spoke to it is owed nothing any more → the same */
  function unspoken(s) { s._ticked = null; return kept(s); }
  /** …AND A RESTART: of what the run it names still owed (`ticked`: that run's note, or its kept record), what stands offered still → { rows, start }, or null */
  const goesOn = (key, ticked) => (ticked && key ? T.goesOn(ticked, offered(key) || []) : null);
  const unoffered = (r, cid) => { for (const key of keysOf(cid)) if ((offered(key) || []).some((x) => T.same(x, r))) offers(key, { drop: [r] }); };
  /** …a person GAVE it to that one: a start owes it that no more, and nothing offers it. What the store says counts, not that a row came: a use allowed once is no giving */
  async function byHand(r, cid) {
    if (await has(r, { cid, key: '' }) !== true) return;
    for (const [id, s] of activeSessions().entries()) {
      if (!s || addressableId(s) !== cid) continue; const w = !!T.hereRow(s._ticksHere, r);
      if (w && begunWord(s) !== 'older') s._ticksHere = T.hereHad(s._ticksHere, r, cid);
      if (w || holds(s, r)) await strike(id, s, r);
    }
    unoffered(r, cid);
  }
  /** how a window stands to that tick and that conversation: `w` its own row of it, `had`: that one had it by the tick, or was offered it, `shows`: it is what the window shows, `its`: …and one that it may give the tick to */
  const between = (s, r, cid) => { const w = T.hereRow(s._ticksHere, r), shows = addressableId(s) === cid; return { w, had: !!w && w.had.includes(cid), shows, its: shows && begunWord(s) !== 'older' }; };
  /** would a person's No to that one take back anything ticked at a start (`touched`, below)? The card of its own ask to use a key says so before it is pressed (src/server/automation-engine.js) */
  function takesBack(kind, tid, cid) {
    const r = { kind, id: String(tid) };
    for (const s of activeSessions().values()) if (s) { const { w, had, shows, its } = between(s, r, cid); if ((w && (had || its)) || (shows && holds(s, r))) return true; }
    return keysOf(cid).some((key) => (offered(key) || []).some((x) => T.same(x, r)));
  }
  /** THE STORE'S LIST CHANGED FOR ONE CONVERSATION (`hears`). By a person: a start owes it that no more, and nothing offers it; `taken`: a window that gave or offered it by the tick, or whose own conversation it is, gives it to none
   *  begun there from now on. By nobody's word (a key's ended grants cleared away): that one is asked about it no more */
  function touched(kind, tid, cid, { person = true, taken = false } = {}) {
    const r = { kind, id: String(tid) }, quiet = (p) => p.catch(() => { }); if (person && !taken) { quiet(byHand(r, cid)); return; }
    for (const [id, s] of activeSessions().entries()) {
      if (!s) continue; const { w, had, shows, its } = between(s, r, cid);
      if (!person) { if (taken && had) { s._ticksHere = T.hereHad(s._ticksHere, r, cid, false); quiet(keep(id, s)); } continue; }
      if (taken && w && (had || its)) { quiet(leaves(id, s, r)); continue; }
      if (shows && (w || holds(s, r))) quiet(strike(id, s, r));
    }
    if (person) unoffered(r, cid);
  }
  /** ONE OF THEM GOES ON UNDER ANOTHER ID (src/server/task-groups-wiring.js followIdChange, before what it was given follows there): a window that counts it goes by the new one from here on, and what a person takes from it is heard */
  function moved(from, to) {
    for (const [id, s] of activeSessions().entries()) { const here = s ? T.hereMoved(s._ticksHere, from, to) : null; if (!s || here === s._ticksHere) continue; s._ticksHere = here; keep(id, s); }
  }

  /** A PERSON PICKED IT for the conversation `cid` of a window (row B-8656, 主开发 r18328 a: a named browser profile, by the browser's key too), and `cid` stands on its list by that: it is the window's, as a tick is, whatever conversation the window shows: an
   *  older one's browser goes along with the next one as well. A pick on a window that has what it picked says nothing new */
  function picked(kind, tid, cid, { name = '', browserKey = '' } = {}) {
    for (const [id, s] of activeSessions().entries()) {
      if (!s || over.has(s) || (addressableId(s) !== cid && !(browserKey && s._browserKey === browserKey))) continue;
      const here = T.hereWith(s._ticksHere, { kind, id: String(tid), name }, cid); if (here === (s._ticksHere || null)) continue;
      s._ticksHere = here; keep(id, s);
    }
  }
  /** …does the window that browses with `browserKey` owe its conversation of now that profile still? No judge of a lease says No before that is settled (`after`) */
  const owesUse = (browserKey, tid) => { for (const s of activeSessions().values()) if (s && s._browserKey === browserKey) return !!holds(s, { kind: 'browser', id: String(tid) }); return false; };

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
    if (what === 'no') {   // (a No is a word about that tick: no window that this conversation is, or was, one of gives it on)
      for (const [wid, o] of activeSessions().entries()) if (o && T.hereRow(o._ticksHere, r) && (o === s || (cid && (addressableId(o) === cid || (o._letGoThreads || []).includes(cid))))) await leaves(wid, o, r);
      await done(); return { ok: true };
    }
    if (!cid || !key) return no('no_id', 'this conversation has no id of its own yet; it is given once it has');
    const a = await give1(owed || off, { cid, key, by: 'user', over: true });
    if (!a || !a.ok) return no((a && ((a.full && 'full') || (a.gone && 'gone') || a.code)) || 'failed', (a && a.error) || 'it could not be given; try again');
    if (s && addressableId(s) === cid && begunWord(s) === 'own') s._ticksHere = T.hereHad(s._ticksHere, r, cid);   // (its window's own: taken from it later, it is taken from the window)
    await done(); return { ok: true };
  }
  /** A PAGE FROM BEFORE THIS RELEASE keeps its ticks itself, and writes them the moment its window shows an id, whichever that is; its create says nothing of any (src/ws-create.js: `oldForm`). Where that conversation is not known
   *  to have begun there, that write is refused, once for each: the next one is a person's own press → null, or the refusal */
  const unsaid = new WeakMap();   // session → what was refused already
  const oldForm = (s) => { unsaid.set(s, new Set()); };
  async function refuses(kind, tid, cids) {
    for (const s of activeSessions().values()) {
      const c = s && unsaid.has(s) ? addressableId(s) : null, r = { kind, id: String(tid) }, k = `${kind} ${tid}`; if (!c || !cids.includes(c) || begunWord(s) === 'own' || unsaid.get(s).has(k) || await has(r, { cid: c, key: keyOf(s) }) === true) continue;
      unsaid.get(s).add(k); return { ok: false, code: 'old_page', why: 'this page was opened before VibeSpace was updated, and it is not known that this conversation began in the window it was ticked for. Reload the page and give it in the conversation\'s properties, or press once more to give it all the same' };
    }
    return null;
  }
  return { nameOf, settle, ended, wentOn, owesNext, unspoken, kept, goesOn, touched, takesBack, moved, picked, owesUse, shown, act, oldForm, refuses };
}

/** WHAT THE GRANTS STORE SAYS OF EACH CHANGE (its `onChange`), as `touched(kind, id, conversation, { person, taken })`: `person` by the name it was written under, `taken`: its entry went, or it was left out. Of a conversation named by
 *  itself alone. A grant of a key is a row by the grant's own id (`keyOfGrant`): a new one's record is written a moment after its row. What the store takes back itself, for it did not reach the disk (`why`), is nobody's word.
 *  …AND A NO THAT NO LIST HOLDS (row B-3fdf): on the card of a conversation's own ask to use a key, Deny pressed there (`onNo`, the engine's). It is a person's hand on what was ticked there, as one that takes the key away: owed and offered no more, and given to none begun
 *  in that window from then on. The window's record has that, so it holds over a start of the hub. Where it would take anything back that card says so (`takesBack`) */
function hears(store, { keyOfGrant, touched, takesBack = null, onNo = null, log = console }) {
  if (onNo) onNo((key, cid) => touched('key', key, cid, { person: true, taken: true }), takesBack && ((key, cid) => takesBack('key', key, cid)));
  const names = (row) => ['to', 'except'].flatMap((side) => ((row && row[side]) || []).filter((p) => p && p.kind === 'conversation').map((p) => `${side} ${p.key}`));
  return store.onChange(({ door, resource, row, was, by, why = '' }) => {
    if (!['channel-reach', 'automation-key-use', 'browser-profile'].includes(door)) return;
    const a = names(was), b = names(row), gone = a.filter((x) => !b.includes(x)), came = b.filter((x) => !a.includes(x)), who = (x) => x.slice(x.indexOf(' ') + 1), res = String(resource), person = /^user\b/.test(String(by)) && why !== 'not-landed';
    const taken = new Set([...gone.filter((x) => x.startsWith('to ')), ...came.filter((x) => x.startsWith('except '))].map(who)), moved = [...new Set([...gone, ...came].map(who))];
    if (!moved.length || by === 'id-change') return;   // (what an id has goes on under its next one: nobody's giving, and no taking back. The window follows by `moved`; one that did not hear of it asks the earlier id, and gives nothing)
    // (one that cannot be looked at now does not keep the others from being heard; it is asked again before a next giving)
    const moves = (kind, tid) => { for (const cid of moved) try { touched(kind, tid, cid, { person, taken: taken.has(cid) }); } catch (e) { const cause = errWord(e); log.warn(`[ticks] a change in who may use one ${kind} could not be followed for one conversation (${cause})`); } };
    if (door === 'channel-reach') { const m = /^account:([^#]+)$/.exec(res); if (m) moves('channel', m[1]); return; }
    if (door === 'browser-profile') { moves('browser', res); return; }
    const tell = () => { const key = keyOfGrant(res); if (key) moves('key', key); return !!key; };
    if (!tell()) setImmediate(tell);
  });
}

module.exports = { create, storesOver, hears };
