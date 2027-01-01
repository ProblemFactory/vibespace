'use strict';
/**
 * A PRESS ON ITS WAY TO THE PROGRAM: STOP, AND THE PERMISSION MODE — ORCH (row B-54e3's follow, 主开发 r15374). Both were written bare: into a
 * bridge that forwards nothing the line was lost and nothing said so. For a Stop that was worse than a lost line. Its second step, two seconds
 * after the press, ends the PROGRAM when a turn still streams (SIGINT ends the whole process in the versions of today), and it never asked
 * whether the first step had been heard: on a deaf bridge a person's Stop killed the conversation's process.
 *
 * Here a press goes by the road of src/server/input-road.js (`sendPress`): it waits for a bridge, it counts only when the wrapper said it read
 * it, it goes once more when it was not, and it has one end. THE FIVE LAWS:
 *   1. NOTHING IS SIGNALLED FOR A STOP THAT WAS NOT HEARD. The two seconds of the second step begin at the wrapper's word. A wrapper too old to
 *      name the line it read keeps its clock from the write, and the clock's end asks whether one word came back since.
 *   2. AN ALLOW THAT HAS NOT GONE IS TAKEN OFF BY A STOP pressed after it: the later word stands, the question is open again and ends with its turn.
 *   3. A STOP IS FOR THE TURN THAT STOOD AT THE PRESS, by the hub's own mark (`turnMark`): one that ended meanwhile, with another begun after it, is
 *      not stopped by an old press.
 *   4. A NEW MESSAGE OF THE PERSON TAKES A WAITING STOP OFF (src/server/user-input.js): it would stop the turn of the words just typed.
 *      WHAT THE HUB ITSELF STILL HOLDS IS TAKEN BACK BY A STOP (row B-b4bf): a line that no connection was given yet, typed behind a pick that is on its way, say. The Stop goes at once and none
 *      of those runs behind it; where they alone had set the conversation running there is nothing to stop, and no line is written: a message typed right behind it is touched by neither step.
 *   5. NOT DELIVERED IS SAID, and every mark of the press goes back: the turn is not «stopped by the person», its wall and its continue behave as
 *      if nobody had pressed; the mode's badge returns.
 *
 * TWO CALLERS of `pressStop`: a page's Stop (src/ws-handler.js) and the product's own, on a model fallback the person's setting forbids
 * (src/server/usage-pool-engine.js maybeStopOnFallback: a lost one is journalled here and said by the engine, in its own words). `install` is server.js's; without it (a suite's stand-in) a
 * line is written bare, as before.
 */
const { sendPress, dropPress, onItsWay, modesOnTheWay, typedBehind, takeBack, ending, unreachable, closedNow, watchStdin, nthAct, switchedSince, isStarting } = require('./input-road.js');
const { wrapperCaps } = require('./wrapper-files.js');
const { inTurn } = require('./turn-facts.js');   // PURE: a turn that nobody can tell of may run
const { byName, narrowerBy } = require('../waits-as-typed.js');
const MA = require('../mode-asked.js');   // PURE: the picks that no program has answered, on the record
const WHO = require('./who-acts.js'), TRAIL = require('./trail.js'), MODES = require('./mode-notes.js'), { owes } = MODES;   // the book of decisions: whose press it is, also over a start of the hub

const STOP_UNDELIVERED = 'Stop did not reach the agent: nothing was stopped. Press Stop again.';
const MODE_UNDELIVERED = 'The new permission mode did not reach the agent: it was not changed. Pick it again.';
const MODE_OVER = 'The permission mode you picked does not hold: a switch to another mode was accepted on a card after it.';   // row B-b79a: it was not lost, a later act of the person's holds: nothing to pick again
/** What a mode's yes says beside itself when its record did not get to the disk (`ok` = the write's own answer): one text for the three readers of
 *  src/server/stdout (主开发 r15762). */
const notSaved = (ok) => (ok === false ? { persisted: false, error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.' } : {});

let deps = null;   // { road: {activeSessions, reattachLocalPty, ptyQuietSince}, broadcast(session, id, msg), buffersDir, heldBack(id): what the hub holds of typed lines is taken back (src/server/user-input.js) → how many }
function install(d) { deps = d || null; }

/** the id the wrapper names when it read this line (Claude's control requests carry one; the other harnesses' presses have none) */
const idOf = (line) => { try { return JSON.parse(line).request_id || null; } catch { return null; } };
/** Does this conversation's wrapper name the line it read? By its own side file (`caps.receipts` came with it). Not there to read: taken as yes,
 *  so that only its word on this line counts. */
function namesLines(session, sessionId) {
  if (session.host) return false;   // its side file is on its own machine: its word by this id counts and so does its word on any line (nothing is signalled from here)
  let c = null;
  try { c = wrapperCaps(deps.buffersDir, sessionId, session.socketPath); } catch { return true; }
  return !c || c.reason === 'no-sidecar' ? true : !!(c.caps && c.caps.receipts);
}

/** Why a press was lost, as the journal has it: a fixed word of this road or an error's code. Anything else is not written down. */
const inJournal = (why) => (/^[\w -]{1,60}$/.test(String(why)) ? String(why) : 'another reason');

/** The turn the hub sees now: when it opened, and whether one stands (a question inside it counts). */
const turnMark = (s) => ({ opened: Number(s._turnOpenedAt) || 0, live: inTurn(s) });
const sameTurn = (s, was) => { const now = turnMark(s); return now.opened === was.opened && (now.live || !was.live); };
const onTheWay = new WeakMap();    // session → is the Stop on its way a person's? The product's own that takes its place stays the person's too
const lastHeard = new WeakMap();   // session → {opened, person}: the turn a Stop was read in. A later press there that is lost takes no mark off it

/**
 * STOP. `person` = a page of the person's (proven at its handshake); `origin` = the product's own stop, by name (no page is told here, its asker
 * is: `read`, `lost(why, runs)` with `runs` = the turn it was for still runs, `replaced` = another Stop took its place before it was read);
 * `say` = where the words of a withheld second step go.
 */
function pressStop(session, sessionId, adapter, { person = false, origin = null, say = null, read = null, lost = null, replaced = null } = {}) {
  if (!session || session.mode !== 'chat' || !adapter) return;
  const line = origin ? adapter.formatInterrupt({ webuiOrigin: origin }) : adapter.formatInterrupt();
  if (!deps) {
    if (!session.pty) return;
    if (person) session._turnPersonStop = true;
    session.pty.write(line + '\n');
    adapter.postInterrupt(session, sessionId, { say });
    read?.();
    return;
  }
  if (deps.heldBack?.(sessionId) && !turnMark(session).live) {   // …and nothing runs but for what was taken back
    console.log(`[${sessionId}] a Stop took back what waited here, and no turn runs: none is sent`);
    lost?.('no turn runs', false);
    return;
  }
  if (isStarting(session) && turnMark(session).live !== true) { lost?.('no turn runs', false); return; }   // row B-fea9: its program does not read yet, so nothing runs that a Stop could end; what waited for it went back already
  const mark = turnMark(session), whose = origin ? 'the product\'s own Stop' : 'a Stop', persons = person || onTheWay.get(session) === true;
  const heardHere = () => { const h = lastHeard.get(session); return h && h.opened === mark.opened ? h : null; };
  if (person) session._turnPersonStop = true;   // B-60a0 U4 follow (主开发 r14198 F5 / r14201): the turn it stops keeps its wall and arms no continue (onWalledTurn); cleared at the next turn's start — and below, when it stopped nothing
  adapter.stopPressed?.(session);
  onTheWay.set(session, persons);
  const undelivered = (why) => {
    onTheWay.delete(session);
    if (!heardHere()) session._stopAskedAt = 0;
    if (persons && !heardHere()?.person) session._turnPersonStop = false;
    console.warn(`[${sessionId}] ${whose} never reached the program (${inJournal(why)}): nothing was signalled`);
    if ((!origin || persons) && why !== 'process-ended') deps.broadcast(session, sessionId, { type: 'error', scope: 'action', code: 'stop-undelivered', sessionId, error: STOP_UNDELIVERED, message: STOP_UNDELIVERED });
    lost?.(why, why !== 'process-ended' && mark.live && sameTurn(session, mark));
  };
  if (unreachable(session, deps.road)) { undelivered(ending(session) ? 'process-ended' : 'no connection'); return; }
  takeBack(session, 'stopped');
  const id = idOf(line), byId = id != null && namesLines(session, sessionId);
  sendPress(session, line, deps.road, {
    sessionId, slot: 'stop', id, byId, still: () => sameTurn(session, mark),
    went: (heard) => { if (!byId) adapter.postInterrupt(session, sessionId, { say, heard }); },
    heard: () => {
      onTheWay.delete(session);
      lastHeard.set(session, { opened: mark.opened, person: persons || !!heardHere()?.person });
      if (byId && sameTurn(session, mark)) adapter.postInterrupt(session, sessionId, { say });   // over by then, or another begun: no second step
      read?.();
    },
    gone: () => {   // its turn is over. Another runs ⇒ said: whoever pressed sees a turn go on. None ⇒ there is nothing to stop any more
      if (turnMark(session).live) { undelivered('the turn it was pressed in is over'); return; }
      onTheWay.delete(session); session._stopAskedAt = 0;
      console.log(`[${sessionId}] ${whose} waited for a connection until its turn was over: not sent`);
    },
    lost: undelivered, replaced: () => replaced?.(),
    dropped: (written) => { if (written) onTheWay.delete(session); else undelivered('a new message was typed before it went'); },
  });
}
/** The person typed a new message: a Stop that still waits is off (law 4). */
const dropStop = (session) => dropPress(session, 'stop');

/** Is this mode known to be narrower than the one that stands, and than every one that is on its way (row B-b79a: noted, or waiting for a bridge) or that waits behind a message (`more`)? Then it waits behind no message: one that was typed before it runs in less than stood
 *  then, never in more. Any other mode goes behind what was typed before it (where the mode that stands is not known yet, all but the program's narrowest one, and that one too where a person's config may add modes: `ownModes`); so does every one where the conversation was started with a sandbox or
 *  an approval of its own (`_toolPick`, Codex): a mode that is picked puts both back to its own, and its name alone says nothing of that. The order: the program's own (`spawn.permissionOrder` of its descriptor) */
function narrows(session, mode, more = []) {
  const narrower = narrowerIn(session);
  return [session._permissionMode, ...[...(session._pendingModeReqs?.values() || [])].map((p) => p.mode), ...onItsWay(session, 'mode'), ...more].every((was) => narrower(mode, was));
}

function narrowerIn(session) {
  if (session._toolPick?.sandbox || session._toolPick?.approval) return () => false;
  const SP = require('../harnesses').spawnOf(session.backend || 'claude');
  return narrowerBy(byName(SP.permissionOrder, { whole: !SP.ownModes }));
}
/** Was this pick (`nth` among the person's acts) undone by a later one, a switch of the mode accepted on a card (row B-b79a)? Not where it is the narrower of the two: what was typed
 *  behind it would run in more than it was typed in. It goes, and it is the one that holds. Nor where the card switched to the very mode that was picked: it goes, and is saved as the person's own pick */
const undone = (session, mode, nth) => { const to = mode ? switchedSince(session, nth) : null; return !!to && to !== mode && !narrowerIn(session)(mode, to); };
const BY_A_CARD = 'a switch accepted on a card came after it';
/** A mode that never reached the program, to every window: the one it was picked in says it, and each badge goes back to the mode the program has */
function notReached(session, sessionId, mode, by, why) {
  console.warn(`[${sessionId}] a permission mode never reached the program (${inJournal(why)})`);
  if (why !== 'process-ended') deps?.broadcast(session, sessionId, { type: 'permission-mode-ack', sessionId, ok: false, undelivered: true, mode, by: windowName(by), ...(why === BY_A_CARD ? { over: 'card', error: MODE_OVER } : { error: MODE_UNDELIVERED }) });
}

/** The name a page gives itself with a press: said back as it came, never read; anything but a short word is none. */
const windowName = (by) => (typeof by === 'string' && /^[a-z0-9]{1,32}$/.test(by) ? by : undefined);

/**
 * THE PERMISSION MODE. Claude ANSWERS it by its id (2.1.215 refuses bypassPermissions unless the session was launched so): the press is noted in
 * `_pendingModeReqs` AT THE PRESS, its line taken by a bridge or not — one that leaves bypass stops the hub's own allowing now (主开发 r15349
 * (4), src/server/bypass-auto-allow.js leavingBypass) — and the reader settles it at that answer. The other harnesses answer nothing by name:
 * their wrapper says the new mode, or refuses in a line of its own. So each press of theirs has a note of its own in the same list (`untracked`), from
 * when its line WENT until that record names its mode: then it is the person's pick (主开发 r15027, r15727, r15748; src/stated-picks.js confirmsMode). One
 * that never went, or was not read, is no pick: the person was told that the mode was not changed. `by` = the name the pressing window gives itself: a
 * refusal and a loss go to every window with it, and that one alone says them to the person (src/lib/chat-view.js _onPermissionModeAck).
 * `person` = the socket that pressed was proven a person's at its handshake: then the pick is saved as made by hand (row B-4492, src/stated-picks.js ⑪).
 * `nth` = its place among the person's acts, where it has one: it is taken ONCE, as the pick comes in. One that waited behind a message (src/server/user-input.js `behind`) would else be the later act
 * of the two as it is sent, and go behind a switch that was accepted on a card meanwhile.
 */
function pressMode(session, sessionId, adapter, mode, by, { person = false, nth = nthAct(), its: had = null } = {}) {
  if (!session || session.mode !== 'chat' || !mode || !adapter) return;
  const first = narrows(session, mode);   // asked before its own note stands below
  const tracked = adapter.buildTrackedSetPermissionMode?.(mode) || null, id = tracked ? tracked.requestId : null;
  const pend = tracked ? askedOf(session, sessionId) : null, its = had || { who: WHO.kept(), via: WHO.door(), under: TRAIL.leans() };   // (`its`: whose press it is, for the book of decisions, which hears of it once the program says yes; of one that is asked for once more behind a start of the hub, whoever pressed it then)
  if (pend) {
    pend.set(id, { mode, ts: Date.now(), by: windowName(by), person, ...its });
    for (const [rid, p] of pend) if (Date.now() - p.ts > 120000) pend.delete(rid);
  }
  owes(session, sessionId);
  const line = tracked ? tracked.line : adapter.formatSetPermissionMode(mode, { person });
  const note = tracked ? null : { mode, ts: 0, untracked: true, by: windowName(by), person, ...its };   // a press with no id: its own note, kept under itself
  const went = () => {
    if (!note) return;
    const all = askedOf(session, sessionId); note.ts = Date.now(); all.set(note, note);
    for (const [k, p] of all) if (note.ts - p.ts > 120000) all.delete(k);
    owes(session, sessionId);
  };
  if (!deps) { if (session.pty) { session.pty.write(line + '\n'); went(); } return; }
  const undelivered = (why) => {
    if (note) session._pendingModeReqs?.delete(note);   // its own alone: an older press that was read may still be confirmed (主开发 r15748)
    if (pend?.has(id)) for (const rid of [...pend.keys()]) { pend.delete(rid); if (rid === id) break; }   // …and every older one, as the reader does at an answer: the badge turns back to the mode the program has, and the hub's own allowing with it
    keepAsked(session, sessionId); notReached(session, sessionId, mode, by, why); owes(session, sessionId);
  };
  if (unreachable(session, deps.road)) { undelivered(ending(session) ? 'process-ended' : 'no connection'); return; }
  sendPress(session, line, deps.road, { sessionId, slot: 'mode', hand: person === true, what: mode, first, each: true, id, byId: id != null && namesLines(session, sessionId), went, lost: undelivered, waits: (why) => sayWaits(session, sessionId, WISHES.mode, why),
    replaced: (written) => { if (!written) pend?.delete(id); },   // an older press that never went: the last one wins
    still: () => !undone(session, mode, nth), gone: () => undelivered(BY_A_CARD) });
  keepAsked(session, sessionId);   // (one whose line waits for a bridge is a pick as well)
}

// ── A PICK THAT NO PROGRAM HAS ANSWERED, OVER A START OF THE HUB (src/mode-asked.js) ──
const ANSWER_LEAST_MS = 15000;   // …and never less than this behind the connection: what was said before it is still being read
const askedSaid = new WeakMap(), askedDue = new WeakSet(), runsIn = new WeakMap();   // what the record was told last · whose record is written in a moment · the mode its wrapper named as this hub read its file
const askedOf = (session, sessionId) => (session._pendingModeReqs ||= new MA.Asked(() => keepAsked(session, sessionId)));
/** the record follows the list, once for all that changes in one step. The line does not wait for the disk: one that narrows would else run in more for as long as a slow drive takes */
function keepAsked(session, sessionId) {
  if (!deps || !deps.patch || !session.sockName || askedDue.has(session)) return;
  askedDue.add(session);
  queueMicrotask(() => {
    askedDue.delete(session); const rows = MA.rowsOf(session._pendingModeReqs, modesOnTheWay(session)), is = JSON.stringify(rows); if ((askedSaid.get(session) || '[]') === is) return;
    askedSaid.set(session, is); try { Promise.resolve(deps.patch(session.sockName, { modeAsked: rows.length ? rows : null }, { owner: sessionId, durable: true })).catch(() => { }); } catch (e) { console.warn(`[${sessionId}] a picked permission mode is not on the record (${(e && (e.code || e.name)) || 'an error'})`); }
  });
}
/** A START OF THE HUB TAKES THE CONVERSATION UP: what its record says was picked and not answered stands as it stood, before one line of the program is read. `runs`: the mode that its wrapper's own file names */
function askedBack(session, sessionId, kept, runs = null) {
  const rows = MA.readRows(kept); if (!rows.length || session.mode !== 'chat') return;
  askedSaid.set(session, JSON.stringify(rows)); runsIn.set(session, typeof runs === 'string' && runs ? runs : null);
  const all = new MA.Asked(() => keepAsked(session, sessionId)); session._pendingModeReqs = all;
  for (const r of rows) { const had = MODES.waited(session, r.mode), p = { mode: r.mode, ts: r.at, person: r.person, by: undefined, ...(had ? { who: had.who, via: had.via, under: had.under || [] } : {}), ...(r.id ? {} : { untracked: true }) }; all.set(r.id || p, p); }   // (whoever pressed it, for the book of decisions: its own record has that, src/server/mode-notes.js owes)
}
/**
 * …AND AS IT IS CONNECTED AGAIN each of them comes to its end. Answered meanwhile: as the reader has it, the mode is the run's and the person's pick, or it was refused. Not answered: whether the line ever arrived is not known. One that is narrower than what runs is
 * asked for once more, for the same word twice does no harm. A wider one is not set by a hub's start: it has its two minutes as while the hub runs, for its answer may be on its way, and is given up and said then.
 */
function askedAgain(session, sessionId) {
  const all = session._pendingModeReqs; if (!runsIn.has(session)) return; const runs = runsIn.get(session); runsIn.delete(session); if (!all || !all.size || !deps) return;
  const entries = [...all], rows = entries.map(([k, p]) => ({ id: typeof k === 'string' ? k : null, mode: p.mode, at: p.ts, person: p.person === true })), a = MA.answerOf(rows, { ring: session.buffer, runs });
  if (a) {
    for (const [k] of entries.slice(0, a.n)) all.delete(k);
    if (a.ok) {
      const p = entries[a.n - 1][1]; try { require('./conversation-ops.js').modePressed(session, p); } catch { }
      MODES.byProgram(session, sessionId, p.mode); session._permissionMode = p.mode; let w = Promise.resolve(true);
      if (deps.patch && session.sockName) w = Promise.resolve(deps.patch(session.sockName, { permissionMode: p.mode, beforePlan: session._beforePlan || undefined }, { owner: sessionId, durable: true }));
      w.then((ok) => deps.broadcast(session, sessionId, { type: 'permission-mode-ack', sessionId, ok: true, mode: p.mode, ...notSaved(ok) }), () => { });
    }
  }
  const left = entries.slice(a ? a.n : 0), last = left.length ? left[left.length - 1][1] : null; if (!last) return;
  const now = Date.now(), adapter = deps.adapterOf ? deps.adapterOf(session.backend || 'claude') : null, off = () => { for (const [k] of left) all.delete(k); };
  if (last.mode === session._permissionMode) { off(); return; }
  if (adapter && MA.waitsStill(rows[rows.length - 1], now) && narrowerIn(session)(last.mode, session._permissionMode)) {
    console.log(`[${sessionId}] a permission mode that was picked before this hub began had no answer: asked for once more`);
    const had = MODES.waited(session, last.mode); pressMode(session, sessionId, adapter, last.mode, undefined, { person: last.person === true, ...(had ? { its: { who: had.who, via: had.via, under: had.under || [] } } : {}) }); return;   // (the older notes end with its answer, or with its loss)
  }
  const late = () => { if (!left.some(([k]) => all.has(k)) || session._pendingModeReqs !== all) return; off(); notReached(session, sessionId, last.mode, undefined, 'no answer before this hub began'); };
  const ms = MA.waitsStill(rows[rows.length - 1], now) ? Math.max(ANSWER_LEAST_MS, last.ts + MA.ANSWER_MS - now) : 0; if (!ms) { late(); return; } const t = setTimeout(late, ms); t?.unref?.();
}

/**
 * THE MODEL AND THE EFFORT (主开发 r15374 (9)): A WISH THAT STANDS. The pick is saved as the person's own at the press and its chip shows it; its
 * line is never given up while the process lives: no bridge now ⇒ it goes at the next connect, however late, the last pick alone (an older one too that something was typed behind, in front of that), and that it
 * waits is said once. A model takes the place of one that still waits, so an effort judged for it stays behind it; an effort goes to the end, for
 * it is judged for the model picked last. `effort-reset` is the line that
 * puts the effort back to automatic, because the new model does not take it (src/effort-verdict.js) or because the person picked that (`picked`): a
 * place of its own, always IN FRONT OF THE MODEL, for a CLI must not meet a pair it refuses. It takes an effort off that no program has read
 * yet; one the person picks afterwards goes behind both.
 * WHERE NO CONNECTION WILL COME (the ladder stopped, the attach failed and has no try left) that would be untrue: the wait is in memory, and only the hub's next start
 * opens a bridge. Those say so by a code of their own: saved, not told, pick it again once it is connected.
 */
const WISHES = Object.freeze({
  mode: { code: 'mode-waits', words: 'The new permission mode has not reached the agent yet: it goes with the next connection, before what was typed after it.' },   // row B-b79a: only where something was; else it is given up, and said (MODE_UNDELIVERED)
  model: { code: 'model-waits', words: 'The new model has not reached the agent yet: it goes with the next connection.',
    cut: { code: 'model-not-told', words: 'The new model is saved and shown here, but the running agent has not been told. Pick it again once this conversation is connected.' } },
  effort: { code: 'effort-waits', words: 'The new effort level has not reached the agent yet: it goes with the next connection.',
    cut: { code: 'effort-not-told', words: 'The new effort level is saved and shown here, but the running agent has not been told. Pick it again once this conversation is connected.' } },
});
function sayWaits(session, sessionId, say, why, cut = false) {
  console.warn(`[${sessionId}] a pick (${say.code}) did not reach the program (${inJournal(why)}): ${cut ? 'no connection will come before the hub\'s next start' : 'it goes at the next connect'}`);
  deps.broadcast(session, sessionId, { type: 'error', scope: 'action', code: say.code, sessionId, error: say.words, message: say.words });
}
/** Is this a conversation a pick can still reach: over a bridge, or once one is there again (the re-attach ladder, an attach that waits or failed)? */
const takesWish = (session) => !!session && session.mode === 'chat' && !!(session.pty || session._ladder || session._attachFailed || typeof session._attachPending === 'function');
function pressWish(session, sessionId, kind, line, { picked = false } = {}) {
  if (!session || session.mode !== 'chat') return;
  if (!deps) { session.pty?.write(line + '\n'); return; }
  const id = idOf(line), reset = kind === 'effort-reset', wish = WISHES[reset && picked ? 'effort' : kind];
  if (reset && !typedBehind(session, 'effort', deps.road)) dropPress(session, 'effort');
  sendPress(session, line, deps.road, { sessionId, slot: kind, id, byId: id != null && namesLines(session, sessionId), keeps: true, inPlace: kind === 'model', each: true, ahead: reset ? 'model' : null, waits: (why, cut) => {
    if (wish) sayWaits(session, sessionId, cut ? wish.cut : wish, why, cut);
  }, lost: () => { if (wish) console.log(`[${sessionId}] a pick (${wish.code}) was not sent: the conversation ended`); } });
}

/**
 * A REWIND (row B-437e; src/server/rewind-requests.js writes the conversation's line, rewind-files-door.js the files').
 * It goes now or not at all, and ONCE: read twice it would cut twice. So it waits for no
 * bridge: `rewindClosed` is asked before its plan is drawn, for the confirm and for the press, and `rewindWritten` looks after the bridge that took the
 * line: one that says nothing within the detector's seconds is healed for what comes next, the line is not written again, and the page's own
 * minute says that no answer came.
 */
const rewindClosed = (session) => (deps ? closedNow(session, deps.road) : null);
function rewindWritten(session) {
  if (!deps) return;
  const { activeSessions, reattachLocalPty, ptyQuietSince } = deps.road, sessionId = [...activeSessions].find(([, s]) => s === session)?.[0];
  if (sessionId) watchStdin({ activeSessions, sessionId, session, ptyQuietSince, heal: (why) => reattachLocalPty(sessionId, session, why) });
}

module.exports = { askedBack, askedAgain, install, turnMark, pressStop, dropStop, narrows, undone, notReached, BY_A_CARD, pressMode, pressWish, takesWish, rewindClosed, rewindWritten, notSaved, STOP_UNDELIVERED, MODE_UNDELIVERED, MODE_OVER, WISHES };
