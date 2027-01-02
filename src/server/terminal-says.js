'use strict';
/**
 * WHAT EACH TERMINAL OF AN AGENT SAYS OF ITSELF, READ AND TOLD (row B-1c52, units 2 and 3). The words, the identity of one wait and the item are
 * src/terminal-says.js (PURE: read its head first); whose record it is, src/server/window-standing.js answers. ONE instance a hub (`install`).
 *
 *   saysOf(s)    what the live list carries of a terminal: { is, kind } or null, not known (server.js activeSessionsPayload)
 *   digest()     the same of all of them in one line: the list's own look reads it (./list-told.js), so a change is sent once, as a chat's turn is
 *   note()       the live list moved (server.js broadcastActiveSessions): a terminal that is new is looked at once, one that ended takes its item with it
 *   ear(id, s)   …and what a program tells its terminal in the output (src/server/session-stdout.js, at each attach): the function that is given each piece of it, or null
 *   moved(host)  «something changed» on that paired machine (server.js, src/hosts.js onDeviceDirty): its agent is asked about the terminals this hub shows there
 *
 * NO PASS OVER ALL RECORDS ON A CLOCK. One watch of the folder (src/watch-door.js) names the file that changed. The number in its name is one terminal's own program: that one file is read.
 * It is nobody's that is known: its parents say whether it stands under a terminal, and a stranger (each chat writes there too) is not asked about again for STRANGER_MS. Where no watch can be had, the door polls the
 * first names of the folder alone, so each terminal's one record is read every SLOW_MS instead, the watch is asked for again once a minute, and each is read once more when it stands (what was written in between is told
 * by nobody). After a start of the hub one look finds the programs of all terminals, and each is read once; those without one share a later look, and more of them where one could not be judged (LATER_MS), the last
 * step again and again for as long as the storage gives no answer at all. A terminal whose item stands has its one record read once a minute: a change that nobody told must not leave it there.
 *
 * A PROGRAM THAT KEEPS NO SUCH RECORD BUT TELLS ITS TERMINAL (Codex, unit 3; src/terminal-word.js has the form, what of it is measured and what only read; src/backend-caps.js `terminalWord` says whose words count): the terminal's own
 * wrapper keeps what was said, on this computer whatever machine the program runs on, and its record is read here as the other is: at the terminal's first look, HEARD_MS after a word was heard, a few times more behind each attach
 * for as long as nothing was heard (ATTACH_MS: a word may have been said just before anybody listened, and one that the wrapper could not write stands later), and once more before an item is filed. What was heard says WHEN to read, and that the record is not behind it; the record says what
 * stands, and since when: so a hub that starts anew finds the same wait. A wrapper from before that keeps nothing: then what this hub heard since its attach counts, of a terminal of this computer alone (elsewhere the link
 * may be cut, and such a wrapper does not say so), and nothing is known until the next word.
 *
 * THE THIRD MODE, Chat (interactive) (src/interactive-ask-item.js): its program keeps the same record, and calls VibeSpace with what it asks. So each call is a wait of its own, with an item that names the question
 * (`judgeCalls`), looked at again at once as something else is asked (`asks`); what stands without a call is a plain terminal's wait. None of its waits is judged before its wrapper has told this hub what it said meanwhile, however long that takes.
 *
 * NOT READ IS NO END. Half a file, a record that is gone while its program lives, one that another process wrote under its number, a storage that does not answer (READ_MS, `ask`): not known, asked again, and what stood stands.
 *
 * THE ITEM follows a chat's (src/server/main-asks.js): after WAIT_MS, one for a wait, taken back the moment the wait is over; one that the person hid stays hidden. The record is read once more before it is filed.
 * A window in front of the person files too (they may have walked away); a key typed into that terminal begins the minute anew. The minute is this computer's clock's: set forward while a terminal waits, it is over at once, for that is what a computer that slept looks like too. Its key names the window, the time that the program wrote and for what it waits, so a hub that starts anew
 * finds what it filed, and nothing else is kept: a key typed before that start is forgotten, and an item that stands is taken as this wait's where the kind is the same (T.toldAs). At each reading whatever else stands
 * open for that window goes (one that a person opened again after its wait was over is such a one). A conversation that the window lets go
 * while it waits (a /clear) takes its item along, and the wait is not told again under the next one's name; while the hub finds out which one its program runs, nothing is filed and nothing goes.
 *
 * NOTHING ELSE READS THIS: no turn is started, no message handed over, no browser stopped and no program restarted by it (src/server/turn-facts.js answers those as before).
 */
const os = require('os');
const path = require('path');
const T = require('../terminal-says.js');
const W = require('../window-standing.js');
const P = require('../terminal-word.js');
const A = require('../interactive-ask-item.js');
const WHO = require('./who-asks.js');
const { capsOf } = require('../backend-caps.js');
const { listedFor } = require('./session-meta-verdict.js');   // (node builtins only)
const { MAIN_ASK_INBOX_MS } = require('../main-ask.js');   // one clock for whoever waits for the person

const WAIT_MS = MAIN_ASK_INBOX_MS;
const SETTLE_MS = 60;                  // the names of one burst of writes are taken together
const NOTE_MS = 250;                   // …and so are the calls of the list's one notify point
const TORN_MS = [500, 2000, 10000, 60000];   // what could not be read is read again, the last step for as long as it cannot (one record, of one terminal)
const READ_MS = 5000, HUNG_MAX = 3;    // one question of the records takes no longer; who has one that never answered asks no other, and with three of those nobody does until one of them is answered
const HEARD_MS = 300;                  // a word was heard: the wrapper has written it by then (its TOLD_MS), and a flood of them is one reading in that time
const ATTACH_MS = [10 * 1000, 60 * 1000, 5 * 60 * 1000];   // since that attach, or since the look before
const STRANGER_MS = 60 * 1000;
const YOUNG_MS = 5000;                 // …or this long, while a terminal's own wrapper has not said its number yet
const STRANGERS_MAX = 2000;
const LATER_MS = [10 * 1000, 60 * 1000, 5 * 60 * 1000];   // the terminals of which a look found no program (it was starting) share the next one; those it could not judge the others too; and where it could not be read at all, the last step until it can
const SLOW_MS = 15 * 1000;
const EVERY = 4;                       // …and in that state the watch is asked for again, and the programs that are not known are looked for, at every fourth of those
const START_MS = 2 * 60 * 1000;        // an item whose window this hub has not seen yet waits this long for it (a terminal may be listed late at a start)
const RECORD_RE = /^(\d{1,10})\.json$/;
const OP = 'claude-terminals-say';      // the question a paired machine's agent answers (src/claude-lock-rule.js saysThere)
const THERE_MS = 300, THERE_EVERY_MS = 2000;   // «something changed» there comes with every line of every conversation: one question for it, and no more than one in two seconds
const THERE_AGAIN_MS = [2000, 6000, 15000, 60000];   // …and again without one, a few times, while a terminal there is not known (its program is starting, or is not back in its terminal); the last step for as long as one of them waits

function create({ activeSessions, standing = () => require('./window-standing.js').current(), deviceOf = () => null, getUserTodos = () => null, sessionKeyOf = null, rings = (s) => require('../codex-session-store.js').ringCodex(s), sidecar = async () => ({}), sessionsDir = path.join(os.homedir(), '.claude', 'sessions'),
  watch = require('../watch-door.js').watch, now = Date.now, later = setTimeout, drop = clearTimeout, log = console, waitMs = WAIT_MS, getSessionStatus = () => null } = {}) {
  /** of each terminal: its word (`says`), the wait that stands (`wait`: `told` once its item stands, with the conversation it was told of, `cid`; `over` once the window let that one go), the timer of the next look, when it was read last (`readAt`) and how often it could not be */
  const KEPT = new WeakMap();
  const of = (s) => { let k = KEPT.get(s); if (!k) KEPT.set(s, k = { says: null, wait: null, timer: null, torn: 0, readAt: 0, seen: false, met: false }); return k; };
  const here = (s) => W.byRecord(s) && !s.host, there = (s) => W.byRecord(s) && !!s.host;   // a terminal of this computer · of a paired machine, whose agent reads its record (askThere)
  const tells = (s) => (s && s.mode === 'terminal' && !s.isTmuxView && !s._metaUnread && capsOf(s.backend).terminalWord) || null;   // …and one whose own program tells its terminal, wherever it runs → the name that program says
  const ours = (s) => here(s) || there(s) || !!tells(s);
  const stands = (id, s) => activeSessions.get(id) === s;
  const ROAD = () => require('./interactive-road.js'), third = (s) => !!s && s.form === 'interactive', CALL = (id) => `${T.KEY}${id}:c`;   // (`CALL`: how the items of its calls begin; a plain wait's go on with a number)
  const strangers = new Map();   // number → until when nobody asks whose it is
  const known = new Set();       // the windows this hub has seen live
  const names = new Set();       // the records that changed and were not taken yet
  let door = null, taking = null, noting = null, slow = null, ticks = 0, rearm = null, second = null, chain = Promise.resolve(), stopped = false, lifts = false, young = true;   // (`young`: this hub has just started)
  const timer = (fn, ms) => { const t = later(() => { if (!stopped) fn(); }, ms); if (t && t.unref) t.unref(); return t; };
  const again = (id, s) => { if (there(s)) askThere(s.host); else inTurn(() => (tells(s) ? readTold(id, s) : read(id, s))); };
  const askAgain = (id, s, k) => { drop(k.timer); k.timer = timer(() => again(id, s), TORN_MS[Math.min(k.torn, TORN_MS.length - 1)]); };   // …of what could not be read
  const inTurn = (fn) => (chain = chain.then(() => (stopped ? null : fn())).catch((e) => log.warn(`[says] a terminal's word was not read (${(e && e.code) || 'an error'})`)));   // one after another: an older reading never lands on a newer one
  /** ONE QUESTION OF THE RECORDS, BOUNDED: they stand on the home's storage, and one that never answers would hold every terminal's word for good → its answer · undefined: not known now */
  const hangs = new Set(), hangsTold = new Set();   // who asked one that was given up and has not answered yet: a window's id, or a number (`hangsTold`: of the wrappers' records, which stand on another storage)
  const ask = (who, question) => askOf(hangs, who, question);
  function askOf(hangs, who, question) {
    if (hangs.has(who) || hangs.size >= HUNG_MAX) return undefined;
    return new Promise((resolve, reject) => {
      const t = timer(() => { hangs.add(who); resolve(undefined); }, READ_MS), over = () => { drop(t); hangs.delete(who); };
      Promise.resolve().then(question).then((v) => { over(); resolve(v); }, (e) => { over(); reject(e); });
    });
  }
  /** the programs of all terminals are looked for by one look → the windows it could not judge · null: it could not be read */
  const programs = async () => { try { return (await ask('programs', () => standing().programsSeen())) || null; } catch { return null; } };

  // ── the item ──
  /** For you cannot be read now: once it can, each terminal is judged as at a start (an end meanwhile left its item standing, and a wait was not told) */
  const held = (ut) => {
    if (!ut || typeof ut.isHeldUnread !== 'function' || !ut.isHeldUnread()) return false;
    if (!lifts && typeof ut.whenRead === 'function') { lifts = true; ut.whenRead(() => { lifts = false; if (stopped) return; for (const [id, s] of activeSessions) if (ours(s)) { const k = of(s); k.met = false; if (k.wait) k.wait.next = 0; for (const w of k.calls ? k.calls.values() : []) w.next = 0; again(id, s); } note(); }, 'the terminals that wait for the person'); }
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
    if (had && had.status === 'open' && had.action && had.action.cid && had.action.cid !== wait.cid) { takeBack([had], 'wait-over'); return true; }   // (told of the conversation before, by a hub before this one)
    if (had && (had.status === 'open' || !(had.resolvedBy === 'ended' || (wait.ask && had.resolvedBy === 'wait-over')))) return true;   // («ended» is this file's own word for a window it had not found: that one is back. A call that is asked again is the same one, and it is told)
    try {
      ut.add(key, { ...WHO.named((wait.ask ? A : T).itemFor(id, wait, { name: s.name, cid: wait.cid }), s, id, { of: !!(wait.ask && wait.ask.agentId) }), origin: 'agent', by: 'agent', kind: 'action', urgency: 'high', sessionName: s.name || null });
      log.log(`[says] ${id}: its terminal has waited for the person since ${new Date(wait.from).toISOString()} (${wait.kind}): one item in For you`); return true;
    } catch (e) { if (!wait.said) log.warn(`[says] ${id}: the item was not filed (${(e && e.code) || 'an error'}); it is tried again while the terminal waits`); wait.said = true; return false; }
  }
  /** when a key was typed into it last (before this computer's clock was set back: nothing tells when) */
  const typedOf = (s, t) => { const key = Number(s._userInputAt) || 0; return key > t ? 0 : key; };
  /** what stands now, and what follows from it. `fresh`: its record was read just now; an item is filed on nothing older */
  function judge(id, s, { fresh = false, why = 'wait-over' } = {}) {
    const k = of(s), t = now(), typed = typedOf(s, t); if (k.says && k.says.is === 'working') k.began = k.began || k.says.since || k.says.at || t; else if (k.says && k.says.is === 'idle' && k.began) { const at = k.began; k.began = 0; if (sessionKeyOf) getSessionStatus()?.turnOver(sessionKeyOf(s, id), at, { typedAt: Number(s._userInputAt) || 0 }); }   // (a turn of it is over that began then: what its agent said of itself before it is, too)
    let wait = T.waitOf(k.wait, k.calls && [...k.calls.values()].some((c) => c.stands) ? null : k.says, t, typed);
    if (fresh) {   // what stands open for this window and is not this wait's goes: the wait before it, one that ended while no hub ran, one that a person opened again after its end
      const open = itemsOf(`${T.KEY}${id}:`).filter((it) => it.status === 'open' && !String(it.itemKey).startsWith(CALL(id))); let mine = wait && !wait.over ? open.find((it) => it.itemKey === T.itemKeyOf(id, wait)) : null;
      if (wait && !mine && !k.met) { mine = open.find((it) => T.toldAs(wait, id, it) && (!it.action.cid || it.action.cid === W.heldIdOf(s))); if (mine) wait = T.toldAs(wait, id, mine); }   // (the first reading of this hub: one that lasts is told already)
      k.met = true; k.readAt = t; takeBack(open.filter((it) => it !== mine), why);
    }
    k.wait = wait; k.readAt = Math.min(k.readAt, t); drop(k.timer); k.timer = null; if (!wait) return;   // (read later than now: the clock was set back)
    const look = (at) => { k.timer = timer(() => again(id, s), Math.min(Math.max(0, at - t), waitMs)); }, cid = W.heldIdOf(s);   // (never later than one minute on, wherever the clock was set)
    if (W.standsAt(s) === 'checking') { look(k.readAt + waitMs); return; }   // (its program runs another conversation than the window's, and which one is asked just now: the list moves once that is known)
    if (wait.told && !wait.over && wait.cid && wait.cid !== cid) { wait.over = true; takeBack(itemsOf(T.itemKeyOf(id, wait)), why); }
    if (wait.over || !T.tells(wait)) return;
    wait.cid = cid;   // (null: a window whose program went on with one that is not its own. It is told under the window's own name)
    if (wait.told) { look(k.readAt + waitMs); return; }
    if (wait.next > t + waitMs) wait.next = 0;
    const due = Math.max(T.dueAt(wait, typed, waitMs), wait.next || 0);
    if (due <= t && fresh) { wait.told = file(id, s, wait); if (!wait.told) wait.next = t + waitMs; look(t + waitMs); return; }
    look(due);
  }
  /** …of the third mode: its calls, each with its own minute and its own item. `fresh` as above · `why`: its program is no more */
  function judgeCalls(id, s, { fresh = false, why = null } = {}) {
    const k = of(s), t = now(), typed = typedOf(s, t); k.calls = why ? new Map() : A.callsOf(k.calls || new Map(), ROAD().askedOf(s), k.says, t);
    const keys = new Set([...k.calls.values()].map((w) => T.itemKeyOf(id, w))); takeBack(itemsOf(CALL(id)).filter((it) => !keys.has(it.itemKey)), why || 'wait-over'); drop(k.look); k.look = null; if (!k.calls.size) return;
    const names = W.standsAt(s) !== 'checking'; let next = t + waitMs;   // (which conversation its program runs is asked just now: nothing is filed)
    for (const w of k.calls.values()) {
      if (w.next > next) w.next = 0; if (fresh && !w.told && names && Math.max(T.dueAt(w, typed, waitMs), w.next || 0) <= t) { w.cid = W.heldIdOf(s); w.told = file(id, s, w); if (!w.told) w.next = t + waitMs; }
      if (!w.told && names) next = Math.min(next, Math.max(T.dueAt(w, typed, waitMs), w.next || 0)); if (w.loose !== null) next = Math.min(next, w.loose + A.LET_MS);
    }
    k.look = timer(() => again(id, s), Math.max(0, next - t));
  }

  // ── the reading: one record, off the loop ──
  async function read(id, s) {
    if (!stands(id, s) || !here(s)) return;
    const k = of(s), prog = await ask(id, () => standing().programNow(id, s)), rec = prog ? await ask(id, () => standing().recordOf(prog.pid)) : null; if (!stands(id, s) || stopped) return;
    k.says = T.saysOf(rec, prog); if (k.says && k.says.is === 'idle' && k.says.at) k.rested = Math.max(k.rested || 0, k.says.at); const known = !third(s) || ROAD().caughtUp(s); if (known && third(s)) judgeCalls(id, s, { fresh: true, why: prog === null ? 'ended' : null });   // (what a call says stands without the record. THE BOUND: a program that lives and whose lock carries no stamp of its start is «none» here as well, so nobody hears of its calls)
    if (!known || prog === undefined || (prog && (!rec || rec.unreadable || T.anothers(rec, prog)))) {   // not known now, and no end of a wait either: it is asked again
      askAgain(id, s, k); k.torn++; return;
    }
    k.torn = 0; judge(id, s, { fresh: true, why: prog ? 'wait-over' : 'ended' });
  }

  // ── the reading of one that tells its terminal ──
  async function readTold(id, s) {
    const app = tells(s); if (!stands(id, s) || !app) return;
    const k = of(s), rec = await askOf(hangsTold, id, () => sidecar(id)); if (!stands(id, s) || stopped) return;
    const older = !!rec && rec.told === undefined, unread = !rec || (!older && !P.holds(rec.told, k.heard, app, now())), told = older ? (s.host ? null : k.told) : rec && rec.told, says = unread || (older && !told) ? undefined : P.saysIn(told, app);
    k.says = says || null; if (spokenTo(told, app)) rings(s);   // (…and of what was said while nobody listened)
    if (unread || (older && !told)) {   // not known now, and no end of a wait. A record that could not be read, or is behind what was heard, is asked again
      if (unread) askAgain(id, s, k);
      k.torn++; return;
    }
    k.torn = 0; judge(id, s, { fresh: true });   // (a word that nobody knows is one all the same: the wait before it is over, as it is where a Claude's record says one)
  }
  /** row B-9a0f: a Codex that works, or whose turn is over, or was refused at once, was spoken to: where this hub does not know its conversation yet, that one has a file now, or will in a moment */
  const spokenTo = (words, app) => (Array.isArray(words) ? words : []).some((w) => w && !w.id && (!w.app || w.app === app) && ['working', 'done', 'error'].includes(w.state));
  function heardFrom(id, s) {
    const k = of(s); if (stopped || k.more) return; if (k.hears) { k.more = true; return; }   // (one that is said while a reading is due may come behind it in the record: one more reading then)
    k.hears = timer(() => { const more = k.more; k.hears = null; k.more = false; inTurn(() => readTold(id, s)); if (more) heardFrom(id, s); }, HEARD_MS);
  }
  const lookLate = (id, s, k, nth = 0) => { k.late = nth < ATTACH_MS.length ? timer(() => { if (nth && k.heard) return; inTurn(() => readTold(id, s)); lookLate(id, s, k, nth + 1); }, ATTACH_MS[nth]) : null; };
  function ear(id, s) {
    const app = tells(s); if (!app || stopped) return null;
    const k = of(s), r = P.reader(); k.heard = null; k.told = null; drop(k.late); lookLate(id, s, k); heardFrom(id, s);   // (what was said while nobody was attached is in the record alone)
    return (piece) => {
      const words = r.feed(piece).map(P.wordOf).filter((w) => w && (!w.app || w.app === app)), at = now(); if (!words.length) return;
      if (spokenTo(words, app)) rings(s);
      k.told = words.reduce((l, w) => P.take(l, w, at), k.told || []); k.heard = { ...words[words.length - 1], at }; heardFrom(id, s);
    };
  }

  /** the record of number `pid` changed: whose is it? */
  async function changed(pid, owner) {
    let id = owner.get(pid);
    if (!id) {
      const until = (strangers.get(pid) || 0) - now(); if (until > 0 && until <= STRANGER_MS) return;
      id = await ask(pid, () => standing().windowOver(pid));
      const s = id && activeSessions.get(id), prog = s ? await ask(id, () => standing().programNow(id, s)) : null;   // (its program was started again, or was not known yet: else it is another Claude that runs inside)
      if (!s || (prog !== undefined && (!prog || prog.pid !== pid))) {   // (undefined: not known now. It is read as any other then, again and again until it is)
        strangers.delete(pid); strangers.set(pid, now() + (id === null ? STRANGER_MS : YOUNG_MS)); if (strangers.size > STRANGERS_MAX) strangers.delete(strangers.keys().next().value);
        if (s && !prog && !of(s).timer) of(s).timer = timer(() => again(id, s), YOUNG_MS);   // (it stands under that terminal, of which no program can be told: one later look at it)
        return;
      }
    }
    const s = activeSessions.get(id); if (s) await read(id, s);
  }
  async function take() {
    const pids = [...names].map((n) => Number(n.slice(0, -5))), owner = new Map(standing().witnesses().map((w) => [w.pid, w.id])); names.clear();
    for (const pid of pids) await changed(pid, owner);
  }
  function heard(ev, name) {
    if (name == null || String(name) === path.basename(sessionsDir)) { if (!rearm) rearm = timer(() => { rearm = null; arm(true); inTurn(eachRecord); }, SETTLE_MS); return; }   // the folder itself went, or came anew
    if (!RECORD_RE.test(String(name))) return;
    names.add(String(name)); if (!taking) taking = timer(() => { taking = null; inTurn(take); }, SETTLE_MS);
  }
  function arm(anew = false) {
    if (stopped || (door && !anew)) return;
    if (!slow) tick();
    try { door?.close(); } catch { }
    door = null; if (hangs.size || standing().recordsHang()) return;   // (a watch is asked for on the loop, never while a question of the records is out unanswered. None stands now: the slow look goes on, and asks for it again)
    door = watch(sessionsDir, { persistent: false }, heard);
  }
  /** where a poll stands in for the watch: the terminals' own records, one by one; and the watch is tried again (the folder may have come since) */
  function tick() {
    slow = timer(() => { if (!door || door.polled) { const nth = ticks++ % EVERY === 0; if (nth) arm(true); inTurn(() => eachRecord(nth)); } tick(); }, SLOW_MS);
  }
  /** each terminal's one record. After a watch was asked for again too: what was written before it stood was told by nobody */
  async function eachRecord(anew = true) {
    if (anew) await programs();
    for (const { id } of standing().witnesses()) await read(id, activeSessions.get(id));
  }

  // ── the terminals of a paired machine ──
  /** Its agent reads the records there, and says «something changed» without what (src/hosts.js onDeviceDirty: `moved`): one question then for all that this hub shows of that machine. One that is due to be told is asked about once more first, as a record is read here. An agent that does not know the question is
   *  never asked, and nothing is known over a link that is gone: the word goes with it, and no wait ends by that. */
  const machines = new Map();   // host → { timer, due, at: the last question, air, more, lead, tries, pushed: that machine said that something changed, blind: the link of an agent that can never tell }
  const linkOf = (host) => { try { return deviceOf(host) || null; } catch { return null; } }, helloOf = (host) => { const dm = linkOf(host); return (dm && typeof dm.helloInfo === 'function' && dm.helloInfo()) || null; };   // (one object for as long as that link stands)
  const knows = (hello) => !!hello && Array.isArray(hello.capabilities) && hello.capabilities.includes(OP);
  const allOf = (host) => [...activeSessions].filter(([, s]) => there(s) && s.host === host);
  function askThere(host, ms = 0) {
    const hello = helloOf(host); if (stopped || !knows(hello)) return;
    let m = machines.get(host); if (m && m.blind === hello) return; if (!m) machines.set(host, m = { timer: null, due: 0, at: 0, air: false, more: false, lead: null, tries: 0, pushed: false, blind: null });
    const due = Math.max(now() + ms, Math.min(m.at, now()) + THERE_EVERY_MS); if (m.timer && m.due <= due) return;
    drop(m.timer); m.due = due; m.timer = timer(() => { m.timer = null; lookThere(host, m).catch((e) => log.warn(`[says] a paired machine's terminals were not asked about (${(e && e.code) || 'an error'})`)); }, Math.max(0, due - now()));
  }
  async function lookThere(host, m) {
    if (m.air) { m.more = true; return; }
    const all = allOf(host), dm = linkOf(host), hello = helloOf(host); if (!all.length) { machines.delete(host); return; }
    if (!knows(hello)) return;
    const pushed = m.pushed, asked = now(); m.pushed = false; m.air = true; m.at = asked; let a = null; try { a = await dm.claudeTerminalsSay(all.map(([id]) => id)); } catch { a = null; } finally { m.air = false; }   // (a link that went meanwhile, a machine that did not answer in time: not known, and asked again)
    if (stopped) return;
    if (a && Number.isSafeInteger(a.saidAt) && a.saidAt > 0) { const lead = a.saidAt - now(); if (m.lead === null || lead > m.lead || m.lead > a.saidAt - asked) m.lead = lead; }   // (an answer is some ms old: the largest lead seen is the nearest. It can be no larger than what that machine said less the moment it was asked: then a clock was set, there or here)
    const by = new Map((a && Array.isArray(a.says) ? a.says : []).filter((v) => v && typeof v.sid === 'string').map((v) => [v.sid, v]));
    let owed = false, silent = false, blind = all.some(([id, s]) => stands(id, s));   // (every terminal of this question may be gone by now: then it says nothing of that machine)
    for (const [id, s] of all) {
      if (!stands(id, s)) continue; const k = of(s), v = by.get(id), state = v && m.lead !== null ? v.state : 'unread'; k.link = hello;
      k.says = state === 'own' ? T.saysFrom(v, m.lead) : null; k.torn = state === 'own' || state === 'none' ? 0 : 1; blind = blind && state === 'no-procfs';
      if (k.says && k.says.since && k.goodAt) k.says.since = Math.max(k.says.since, k.goodAt); if (!k.torn) k.goodAt = asked;   // (a wait that was not there at the last answer began after it, whatever that machine's clock says: it may have been set, or lie)
      if (v && v.told === false) silent = true;
      if (state !== 'own' && state !== 'no-procfs') owed = true;
      if (!k.torn) judge(id, s, { fresh: true, why: state === 'own' ? 'wait-over' : 'ended' });
    }
    m.tries = !owed ? 0 : pushed && m.tries ? m.tries : m.tries + 1; m.blind = blind ? hello : null;   // (its changes come as they come: they use up none of the few looks that nobody asked for)
    if (m.more) { m.more = false; askThere(host); }
    if (owed && (pushed || m.tries <= THERE_AGAIN_MS.length || all.some(([, s]) => of(s).wait))) askThere(host, THERE_AGAIN_MS[Math.min(m.tries, THERE_AGAIN_MS.length) - 1]);   // (behind a change there is one more look at least: its agent looks for an unknown program by its own pauses. A wait that stands is asked about until it is known again)
    if (silent) askThere(host, SLOW_MS);   // (its record stands, or will, in a folder that nobody watches there)
  }
  /** …of the third mode: its person is asked something else than before, or nothing any more */
  function asks(id, s) { const k = of(s); if (!stopped && stands(id, s) && here(s) && !k.asks) k.asks = timer(() => { k.asks = null; again(id, s); }, SETTLE_MS); }
  const moved = (host) => { if (!host || !allOf(host).length) return; askThere(host, THERE_MS); const m = machines.get(host); if (m) m.pushed = true; };

  // ── the live list ──
  /** the terminals `fresh`, behind one look for the programs of all of them: a look for one alone goes over every record */
  async function lookAll(fresh, nth = 0) {
    const unsure = await programs(), found = new Set(standing().witnesses().map((w) => w.id)); let none = [];
    for (const [id, s] of fresh) { if (!stands(id, s)) continue; if (found.has(id)) await read(id, s); else { none.push([id, s]); if (unsure && !unsure.has(id) && !of(s).wait) judge(id, s, { fresh: true, why: 'ended' }); } }
    if (nth && unsure) none = none.filter(([id]) => unsure.has(id));
    if (!none.length || (unsure && nth >= LATER_MS.length)) return;   // (from then on a change of its record names it, or the next new terminal)
    const was = second, step = was ? Math.min(nth, was.nth) : nth, wait = LATER_MS[Math.min(step, LATER_MS.length - 1)], due = Math.min(now() + wait, was ? was.due : Infinity); if (was) drop(was.timer);   // (one look for all of them, at the nearest moment: an old one that goes on puts off no new terminal's)
    second = { fresh: [...new Map([...(was ? was.fresh : []), ...none])], nth: step, due, timer: timer(() => { const l = second.fresh; second = null; inTurn(() => lookAll(l, step + 1)); }, Math.max(0, due - now())) };
  }
  function listMoved() {
    const fresh = [];
    for (const [id, s] of activeSessions) {
      if (!there(s)) continue; known.add(id); const k = of(s), hello = helloOf(s.host);
      if (hello && k.asked !== hello) { k.asked = hello; const m = machines.get(s.host); if (m) m.tries = 0; askThere(s.host, THERE_MS); } else if (k.wait && !k.torn) judge(id, s);   // (new, or its machine is back over another link)
    }
    for (const [id, s] of activeSessions) { if (!here(s)) continue; known.add(id); const k = of(s); if (!k.seen) { k.seen = true; fresh.push([id, s]); continue; } if (k.calls && k.calls.size) judgeCalls(id, s); if (k.wait && !k.torn) judge(id, s); }
    for (const [id, s] of activeSessions) { if (!tells(s)) continue; known.add(id); const k = of(s); if (!k.seen) { k.seen = true; again(id, s); } else if (k.wait && !k.torn) judge(id, s); }
    if (fresh.length) { strangers.clear(); arm(); inTurn(() => lookAll(fresh)); }
    for (const it of itemsOf(T.KEY)) {   // whose window is gone; or whose window waits no more (a person opened it again after its end)
      const sid = it.action && it.action.sessionId, s = activeSessions.get(sid), k = s && KEPT.get(s); if (it.status !== 'open' || !sid) continue;
      if (!s && listedFor(activeSessions, sid)) continue;   // (a start of the hub has not read it yet: it runs, under its socket's name. The one that is read then finds its item, or ends it)
      const call = !!s && String(it.itemKey).startsWith(CALL(sid)), over = call ? k && k.calls && ![...k.calls.values()].some((w) => T.itemKeyOf(sid, w) === it.itemKey) : k && k.met && !k.torn && !k.wait;
      if (!activeSessions.has(sid) ? known.has(sid) || !young : over) takeBack([it], s ? 'wait-over' : 'ended');
    }
    for (const id of known) if (!activeSessions.has(id)) known.delete(id);
  }
  function note() { if (!noting && !stopped) noting = timer(() => { noting = null; listMoved(); }, NOTE_MS); }
  const late = timer(() => { young = false; note(); }, START_MS);   // what a hub before this one left open for a window that never came

  /** has the program of this terminal said a word of itself so far? One that has says the next ones too */
  /** when the program of this Claude terminal of this computer last wrote that it rests, as far as its record was read here (by its own clock, this computer's), 0 = never. ONE ACT ASKS IT, and is only held back by it: src/server/window-standing.js, whether a turn began with a prompt (row B-0848, step two) */
  const restedAt = (s) => { const k = s && KEPT.get(s); return (k && here(s) && k.rested) || 0; };
  const hasTold = (s) => { const k = s && KEPT.get(s); return !!(k && tells(s) && (k.says || k.heard)); };
  const saysOf = (s) => { const k = s && KEPT.get(s), h = helperOf(s); return h || (k && k.says && (here(s) || tells(s) || (there(s) && k.link === helloOf(s.host))) ? { is: k.says.is, kind: k.says.kind } : before(s)); };
  /** …of the third mode: one of its helpers asks for a permission. Its program says and writes nothing of it while VibeSpace holds that call: the window's card is the only place where it stands */
  const helperOf = (s) => { const v = s && s.form === 'interactive' ? require('./interactive-road.js').rowOf(s) : null; return v && v.waits && v.waits.kind === 'helper' ? { is: 'waiting', kind: 'permission' } : null; };
  /** …of the third mode, where there is no record: a page of its program's own stands before its start (which folder it may trust), or it waits by its own word to its terminal. The list says so, and no item is made of it: that takes a record's word, or a call (judgeCalls) */
  const before = (s) => { const v = s && s.form === 'interactive' ? require('./interactive-road.js').rowOf(s) : null; return v && v.waits ? { is: 'waiting', kind: v.waits.kind === 'permission' ? 'permission' : 'input' } : null; };
  function digest() { let out = ''; for (const [id, s] of activeSessions) { const v = saysOf(s); if (v) out += `${id}:${v.is}:${v.kind || ''},`; } return out; }
  function stop() { stopped = true; for (const t of [taking, noting, slow, rearm, second && second.timer, late, ...[...machines.values()].map((m) => m.timer)]) drop(t); try { door?.close(); } catch { } for (const s of activeSessions.values()) { const k = KEPT.get(s); if (k) for (const t of [k.timer, k.hears, k.late, k.asks, k.look]) drop(t); } }
  return { saysOf, hasTold, restedAt, digest, note, moved, asks, heard, ear, stop, settled: () => chain };
}

let one = null;
const install = (deps) => (one = create(deps));
module.exports = { create, install, saysOf: (s) => (one ? one.saysOf(s) : null), hasTold: (s) => !!(one && one.hasTold(s)), restedAt: (s) => (one ? one.restedAt(s) : 0), digest: () => (one ? one.digest() : ''), note: () => { if (one) one.note(); }, moved: (host) => { if (one) one.moved(host); }, asks: (id, s) => { if (one) one.asks(id, s); }, ear: (id, s) => (one ? one.ear(id, s) : null), OP, THERE_MS, THERE_EVERY_MS, THERE_AGAIN_MS, WAIT_MS, SETTLE_MS, NOTE_MS, TORN_MS, READ_MS, HEARD_MS, ATTACH_MS, STRANGER_MS, YOUNG_MS, LATER_MS, SLOW_MS, EVERY, START_MS };
