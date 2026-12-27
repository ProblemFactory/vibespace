'use strict';
/**
 * WHAT EACH CLAUDE TERMINAL SAYS OF ITSELF, READ AND TOLD (row B-1c52, unit 2). The words, the identity of one wait and the item are
 * src/terminal-says.js (PURE: read its head first); whose record it is, src/server/window-standing.js answers. ONE instance a hub (`install`).
 *
 *   saysOf(s)    what the live list carries of a terminal: { is, kind } or null, not known (server.js activeSessionsPayload)
 *   digest()     the same of all of them in one line: the list's one-second digest reads it, so a change is sent once, as a chat's turn is
 *   note()       the live list moved (server.js broadcastActiveSessions): a terminal that is new is looked at once, one that ended takes its item with it
 *
 * NO PASS OVER ALL RECORDS ON A CLOCK. One watch of the folder (src/watch-door.js) names the file that changed. The number in its name is one terminal's own program: that one file is read.
 * It is nobody's that is known: its parents say whether it stands under a terminal, and a stranger (each chat writes there too) is not asked about again for STRANGER_MS. Where no watch can be had, the door polls the
 * first names of the folder alone, so each terminal's one record is read every SLOW_MS instead. After a start of the hub each terminal is read once, all of them behind one look for their programs.
 *
 * THE ITEM follows a chat's (src/server/main-asks.js): after WAIT_MS, urgent, one for a wait, taken back the moment the wait is over; one that the person hid stays hidden. The record is read once more before it is filed.
 * A window in front of the person files too (they may have walked away); a key typed into that terminal begins the minute anew. Its key names the window and the time that the program wrote, so a hub that starts anew
 * finds what it filed, and nothing else is kept. A conversation that the window lets go while it waits (a /clear) takes its item along, and the wait is not told again under the next one's name.
 *
 * NOTHING ELSE READS THIS: no turn is started, no message handed over, no browser stopped and no program restarted by it (src/server/turn-facts.js answers those as before).
 */
const os = require('os');
const path = require('path');
const T = require('../terminal-says.js');
const W = require('../window-standing.js');
const { MAIN_ASK_INBOX_MS } = require('../main-ask.js');   // one clock for whoever waits for the person

const WAIT_MS = MAIN_ASK_INBOX_MS;
const SETTLE_MS = 60;                  // the names of one burst of writes are taken together
const NOTE_MS = 250;                   // …and so are the calls of the list's one notify point
const TORN_MS = [500, 2000, 10000];    // half a file is read again; its last write is another change, so this is the belt
const STRANGER_MS = 60 * 1000;
const YOUNG_MS = 5000;                 // …or this long, while a terminal's own wrapper has not said its number yet
const STRANGERS_MAX = 2000;
const SECOND_MS = 10 * 1000;           // a terminal of which its first look found nothing (its program was starting) is looked at once more
const SLOW_MS = 15 * 1000;
const PROGRAMS_EVERY = 4;              // …and in that state the programs that are not known are looked for at every fourth of those
const START_MS = 2 * 60 * 1000;        // an item whose window this hub has not seen yet waits this long for it (a terminal may be listed late at a start)
const RECORD_RE = /^(\d{1,10})\.json$/;

function create({ activeSessions, standing = () => require('./window-standing.js').current(), getUserTodos = () => null, sessionKeyOf = null, sessionsDir = path.join(os.homedir(), '.claude', 'sessions'),
  watch = require('../watch-door.js').watch, now = Date.now, later = setTimeout, drop = clearTimeout, log = console, waitMs = WAIT_MS } = {}) {
  /** of each terminal: its word (`says`), the wait that stands (`wait`: `told` once its item stands, with the conversation it was told of, `cid`; `over` once the window let that one go), the timer of the next look and how often a torn file was read */
  const KEPT = new WeakMap();
  const of = (s) => { let k = KEPT.get(s); if (!k) KEPT.set(s, k = { says: null, wait: null, timer: null, torn: 0, seen: false, met: false }); return k; };
  const here = (s) => W.standsFor(s) && !s.host;   // a terminal of this computer: one of a paired machine is not known (its agent gives the conversation alone)
  const stands = (id, s) => activeSessions.get(id) === s;
  const strangers = new Map();   // number → until when nobody asks whose it is
  const known = new Set();       // the windows this hub has seen live
  const names = new Set();       // the records that changed and were not taken yet
  const began = now();
  let door = null, taking = null, noting = null, slow = null, slowLooks = 0, chain = Promise.resolve(), stopped = false, lifts = false;
  const timer = (fn, ms) => { const t = later(() => { if (!stopped) fn(); }, ms); if (t && t.unref) t.unref(); return t; };
  const inTurn = (fn) => (chain = chain.then(() => (stopped ? null : fn())).catch((e) => log.warn(`[says] a terminal's word was not read (${(e && e.code) || 'an error'})`)));   // one after another: an older reading never lands on a newer one

  // ── the item ──
  /** For you cannot be read now: once it can, each terminal is judged as at a start (an end meanwhile left its item standing, and a wait was not told) */
  const held = (ut) => {
    if (!ut || typeof ut.isHeldUnread !== 'function' || !ut.isHeldUnread()) return false;
    if (!lifts && typeof ut.whenRead === 'function') { lifts = true; ut.whenRead(() => { lifts = false; if (stopped) return; for (const [id, s] of activeSessions) if (here(s)) { of(s).met = false; inTurn(() => read(id, s)); } note(); }, 'the terminals that wait for the person'); }
    return true;
  };
  const itemsOf = (prefix) => { const ut = getUserTodos(); return ut && !held(ut) && typeof ut.itemsWithKeyPrefix === 'function' ? ut.itemsWithKeyPrefix(prefix) : []; };
  function takeBack(items, why) {
    for (const it of items) { if (it.status !== 'open') continue; try { getUserTodos().setStatus(it.id, 'done', why); } catch (e) { log.warn(`[says] the item ${it.id} was not taken back (${(e && e.code) || 'an error'})`); } }
  }
  /** → true: it stands, or stood, or the person hid it · false: it could not be filed now */
  function file(id, s, wait) {
    const ut = getUserTodos(), key = sessionKeyOf ? sessionKeyOf(s, id) : null; if (!ut || !key || held(ut)) return false;
    const had = itemsOf(T.itemKeyOf(id, wait)).find((it) => it.itemKey === T.itemKeyOf(id, wait));
    if (had && had.status === 'open' && wait.cid && had.action && had.action.cid && had.action.cid !== wait.cid) { takeBack([had], 'went-on'); return true; }   // (told of the conversation before, by a hub before this one)
    if (had && (had.status === 'open' || had.resolvedBy !== 'ended')) return true;   // («ended» is this file's own word for a window it had not found: that one is back)
    try {
      ut.add(key, { ...T.itemFor(id, wait, { name: s.name, cid: wait.cid }), origin: 'agent', by: 'agent', kind: 'action', urgency: 'high', sessionName: s.name || null });
      log.log(`[says] ${id}: its terminal has waited for the person since ${new Date(wait.from).toISOString()} (${wait.kind}): one item in For you`); return true;
    } catch (e) { if (!wait.said) log.warn(`[says] ${id}: the item was not filed (${(e && e.code) || 'an error'}); it is tried again while the terminal waits`); wait.said = true; return false; }
  }
  /** what stands now, and what follows from it. `fresh`: its record was read just now; an item is filed on nothing older */
  function judge(id, s, { fresh = false, why = 'went-on' } = {}) {
    const k = of(s), t = now(), typed = Number(s._userInputAt) || 0, wait = T.waitOf(k.wait, k.says, t, typed), cid = W.heldIdOf(s);
    if (k.wait && wait !== k.wait) takeBack(itemsOf(T.itemKeyOf(id, k.wait)), why);
    if (fresh && !k.met) { k.met = true; takeBack(itemsOf(`${T.KEY}${id}:`).filter((it) => !wait || it.itemKey !== T.itemKeyOf(id, wait)), why); }   // (the first reading of this hub: a wait of before it that is over)
    k.wait = wait; drop(k.timer); k.timer = null; if (!wait) return;
    const nobody = !!W.nobodyOf(s);   // (its program runs a conversation that is not the window's yet: there is no name to tell it by, and the list moves once there is)
    if (!wait.cid) wait.cid = cid;
    if (wait.told && !wait.over && (nobody || wait.cid !== cid)) { wait.over = true; takeBack(itemsOf(T.itemKeyOf(id, wait)), why); }
    if (nobody || wait.over || wait.told || !T.tells(wait)) return;
    wait.cid = cid;
    const due = T.dueAt(wait, typed, waitMs);
    if (due <= t && fresh) { wait.told = file(id, s, wait); if (!wait.told) k.timer = timer(() => inTurn(() => read(id, s)), waitMs); return; }
    k.timer = timer(() => inTurn(() => read(id, s)), Math.max(0, due - t));
  }

  // ── the reading: one record, off the loop ──
  async function read(id, s) {
    if (!stands(id, s) || !here(s)) return;
    const k = of(s), prog = await standing().programNow(id, s), rec = prog ? await standing().recordOf(prog.pid) : null; if (!stands(id, s) || stopped) return;
    k.says = T.saysOf(rec, prog);
    if (prog === undefined || (rec && rec.unreadable)) {   // not known now, and no end of a wait either: it is asked again
      drop(k.timer); k.timer = k.torn < TORN_MS.length ? timer(() => inTurn(() => read(id, s)), TORN_MS[k.torn]) : null; k.torn++; return;
    }
    k.torn = 0; judge(id, s, { fresh: true, why: prog ? 'went-on' : 'ended' });
  }
  /** the record of number `pid` changed: whose is it? */
  async function changed(pid, owner) {
    let id = owner.get(pid);
    if (!id) {
      if (strangers.get(pid) > now()) return;
      id = await standing().windowOver(pid);
      const s = id && activeSessions.get(id), prog = s ? await standing().programNow(id, s) : null;   // (its program was started again, or was not known yet: else it is another Claude that runs inside)
      if (prog === undefined) return;
      if (!prog || prog.pid !== pid) { strangers.delete(pid); strangers.set(pid, now() + (id === undefined ? YOUNG_MS : STRANGER_MS)); if (strangers.size > STRANGERS_MAX) strangers.delete(strangers.keys().next().value); return; }
    }
    const s = activeSessions.get(id); if (s) await read(id, s);
  }
  async function take() {
    const pids = [...names].map((n) => Number(n.slice(0, -5))), owner = new Map(standing().witnesses().map((w) => [w.pid, w.id])); names.clear();
    for (const pid of pids) await changed(pid, owner);
  }
  function heard(ev, name) {
    if (name == null || String(name) === path.basename(sessionsDir)) { arm(true); return; }   // the folder itself went, or came anew
    if (!RECORD_RE.test(String(name))) return;
    names.add(String(name)); if (!taking) taking = timer(() => { taking = null; inTurn(take); }, SETTLE_MS);
  }
  function arm(anew = false) {
    if (stopped || (door && !anew)) return;
    try { door?.close(); } catch { }
    door = watch(sessionsDir, { persistent: false }, heard);
    if (!slow) tick();
  }
  /** where a poll stands in for the watch: the terminals' own records, one by one; and the watch is tried again (the folder may have come since) */
  function tick() {
    slow = timer(() => { if (door && door.polled) arm(true); if (door && door.polled) inTurn(slowLook); tick(); }, SLOW_MS);
  }

  async function slowLook() {
    if (slowLooks++ % PROGRAMS_EVERY === 0) await standing().askPrograms();
    for (const { id } of standing().witnesses()) await read(id, activeSessions.get(id));
  }

  // ── the live list ──
  async function lookAll(fresh) {
    await standing().askPrograms();   // one look for the programs of all of them
    for (const [id, s] of fresh) { await read(id, s); const k = of(s); if (!k.says && !k.timer && stands(id, s)) k.timer = timer(() => inTurn(() => read(id, s)), SECOND_MS); }
  }
  function listMoved() {
    const fresh = [];
    for (const [id, s] of activeSessions) { if (!here(s)) continue; known.add(id); const k = of(s); if (!k.seen) { k.seen = true; fresh.push([id, s]); } else if (k.wait && !k.torn) judge(id, s); }
    if (fresh.length) { strangers.clear(); arm(); inTurn(() => lookAll(fresh)); }
    const gone = itemsOf(T.KEY).filter((it) => it.status === 'open' && it.action && !activeSessions.has(it.action.sessionId) && (known.has(it.action.sessionId) || now() - began >= START_MS)); if (gone.length) takeBack(gone, 'ended');
    for (const id of known) if (!activeSessions.has(id)) known.delete(id);
  }
  function note() { if (!noting && !stopped) noting = timer(() => { noting = null; listMoved(); }, NOTE_MS); }
  const late = timer(note, START_MS);   // what a hub before this one left open for a window that never came

  const saysOf = (s) => { const k = s && KEPT.get(s); return k && k.says && here(s) ? { is: k.says.is, kind: k.says.kind } : null; };
  function digest() { let out = ''; for (const [id, s] of activeSessions) { const v = saysOf(s); if (v) out += `${id}:${v.is}:${v.kind || ''},`; } return out; }
  function stop() { stopped = true; for (const t of [taking, noting, slow, late]) drop(t); try { door?.close(); } catch { } for (const s of activeSessions.values()) { const k = KEPT.get(s); if (k) drop(k.timer); } }
  return { saysOf, digest, note, heard, stop, settled: () => chain };
}

let one = null;
const install = (deps) => (one = create(deps));
module.exports = { create, install, saysOf: (s) => (one ? one.saysOf(s) : null), digest: () => (one ? one.digest() : ''), note: () => { if (one) one.note(); }, WAIT_MS, SETTLE_MS, NOTE_MS, TORN_MS, STRANGER_MS, YOUNG_MS, SECOND_MS, SLOW_MS, START_MS };
