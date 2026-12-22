'use strict';
/**
 * THE ROAD OF A PERSON'S INPUT INTO A CONVERSATION's BRIDGE — ORCH (B-54e3's follow, 主开发 r15349 (1)). The bridge is this hub's attach to
 * the program's terminal (src/server/session-stdout.js setupSessionPty); one that never connected forwards nothing. Three things live here:
 *
 *   · `watchStdin` — THE broken-stdin detector, ONE function for both inputs: the typed message (src/server/user-input.js, whose end it
 *     was) and an answer (`sendAnswer` below; until this unit it was written bare, and one written into a bridge that forwards nothing was
 *     lost while its card said «allowed»).
 *   · THE ANSWERS NO BRIDGE HAS TAKEN YET (`owed`). A typed message is written at once and, by a bridge that never spoke, again through the
 *     healer's new attach (writeSessionInput's hold). AN ANSWER IS WRITTEN ONCE: it is never handed to a bridge that has not connected, it
 *     waits here and goes at the connect (`heard`, told by the one place that reads the attach's preamble) — because it is judged AGAIN
 *     before it goes (`still`: its question withdrawn, its id begun again for another call, the mode no longer bypass), and because a
 *     program that reads one request id twice may take the second as an answer to something else, or refuse it aloud.
 *     Each has one end, told to whoever answered: `sent` (written: the card, the For-you item and the record settle THEN, not at the
 *     press), `gone` (its question is not the one answered any more: nothing written), `lost` (no bridge connected: the detector's one
 *     heal and one more look, or the re-attach ladder's own end), `taken` (an Allow that had not gone, off by a later Stop or Deny).
 *   · A PRESS, UNTIL IT WAS READ (`sendPress`, 主开发 r15374): a Stop or a permission mode says the same thing when it is read twice, and it
 *     must not count as done before the program's wrapper said it read it — a Stop's second step ends the program.
 *
 * In memory only: after a hub restart the question of an unsent answer is still waiting and is asked again. WHAT THIS DOES NOT SEE: an answer
 * written into a bridge that HAD spoken and died since is healed and never written again (the typed message's rule: what a connected client
 * forwarded is read after it dies), so one lost inside a dead link is not said.
 */
const STDIN_QUIET_MS = 5000;     // no ack and no byte for this long after a write
const STDIN_CONFIRM_MS = 600;    // …and still none once the pending bytes are read (session-stdout's ATTACH_PROBE_CONFIRM_MS, same reason)
const BANNER_MS = 500;           // a bridge whose first bytes are not the attach's preamble: a refused attach ends within ms, one that stands is a bridge

/**
 * Detect broken pty stdin: the wrapper writes _stdin_ack on stdout immediately when it receives stdin input. If no ack AND no byte at all
 * came back from the pty within 5 s, the pipe is dead. Both signals checked for compat with old wrappers that don't send _stdin_ack
 * (wrapper only updates on server restart). 2026-09-09: the "did anything come back" half asks the LIVENESS STAMP (`ptyQuietSince`) instead
 * of `session.buffer.length` — the same fact read at the source, and a superset (a chat consumer need not append every byte to
 * session.buffer, and the terminal branch swallows dtach's attach preamble outright). The HEAL is the shared `reattachLocalPty`, which the
 * restore-path attach probe also uses: two triggers, one implementation — the caller hands it in as `heal(why, neverSpoke)`.
 * `owes` = an answer no bridge has taken yet: nothing was written, so that fact itself is what is watched, not an ack.
 */
function watchStdin({ activeSessions, sessionId, session, ptyQuietSince, heal, owes = null }) {
  if (!session.socketPath) return;
  const sentAt = Date.now();
  if (!owes) session._stdinAckReceived = false;
  const silent = () => activeSessions.get(sessionId) === session && (owes ? owes() : !session._stdinAckReceived   // this very session: another begun under its id meanwhile has a bridge and inputs of its own
    && ptyQuietSince(session, sentAt)); // no ack, and no byte came back (an old wrapper sends no ack, but the pty still speaks)
  setTimeout(() => { if (silent()) setTimeout(() => {
    // CONFIRMED AFTER A POLL PHASE (verify r1, reproduced on raw dtach): a blocked event loop runs the TIMERS phase
    // before the poll phase, so after a stall of 5 s or more this verdict ran ahead of the ack and the preamble that
    // had long since arrived — the bridge HAD connected and forwarded the input, and the heal replayed it: a second
    // billed turn. Judged again once the pending bytes are read (the attach probe's confirm stage, same reason).
    if (!silent()) return;
    // RE-SEND ONLY THROUGH A BRIDGE THAT NEVER SPOKE (lane-dead-bridge verify r1, reproduced on raw dtach): a dtach
    // client that spoke its attach preamble CONNECTED to a live master, and the input it forwarded sits in that
    // master's socket queue — read (attach, then every push) even after the client is killed. Re-sending through
    // the new attach then delivered the owner's message TWICE (the 15:05 shape: a stuck master, a connected but
    // never-attached client). A bridge that never spoke since it was opened (the device channel never opened, a
    // stale socket) has nothing queued — that is the one case the re-send exists for. WHAT is re-sent is the healer's
    // (B-c20d): EVERY input that bridge was handed, in order — this detector's own input re-sent alone lost a second
    // message typed inside its 5 s (the first re-send's ack ended the second detector).
    const neverSpoke = ptyQuietSince(session, Number(session._ptyOpenedAt) || 0);
    heal(`Broken pty stdin detected (${neverSpoke ? 'this bridge never spoke — re-sending every input it was handed, in order' : 'this bridge had spoken — its queued input rides the re-attach, nothing re-sent'})`, neverSpoke);
  }, STDIN_CONFIRM_MS); }, STDIN_QUIET_MS);
}

const owed = new WeakMap();   // session → [{line, still, sent, gone, lost, …}]: what no bridge has taken yet, in the order given
const take = (session) => { const l = owed.get(session) || []; owed.delete(session); return l; };
const waits = (session, a) => (owed.get(session) || []).includes(a);
const codeOf = (err) => (err && (err.code || err.name)) || 'error';
const tell = (fn, why) => { try { fn?.(why); } catch (err) { console.warn(`[answer] what became of an answer or a press was not told: ${(err && (err.code || err.name)) || 'error'}`); } };   // one that throws never stops the others, nor the bridge's own reader

/** Is it being ended, or ended and not proven gone, with no bridge left? (the healer's two marks, session-stdout reattachLocalPty) */
const ending = (session) => !!session && !session.pty && !!(session._ending || session._endState);
/** May a line be given to this conversation at all? → why not, or null. While the re-attach ladder runs it may (with a road): it waits for the
 *  next bridge. */
function unreachable(session, road) {
  if (ending(session)) return session._endState ? 'this conversation was ended' : 'this conversation is being ended';   // B-318f: no bridge is opened under an end that is under way
  if (session && !session.pty && typeof session._attachPending === 'function') session._attachPending();   // B-cd4b: a restored survivor whose batched attach still waits is attached at its first use
  if (session && !session.pty && session._attachFailed) return `this conversation could not be reconnected after the restart (${session._attachFailed})`;
  if (session && session.mode === 'chat' && session._ladder && session._ladder.stopped) return `this conversation could not be reconnected (${session._ladder.stopped})`;
  if (!session || session.mode !== 'chat' || !(session.pty || (road && session._ladder))) return 'not a live chat session';
  return null;
}
/** Is the bridge one that spoke (or has none to speak through: a pipe, another machine's link)? What is written into it now is forwarded, as far
 *  as this hub can know. */
const replaying = (session, pty) => { const held = session._bridgeHeldInputs; return !!(held && held.pty === pty && held.replaying); };   // typed lines still to go through this bridge: half a second after a heal (session-stdout replayHeldInputs)
const connected = (session, { ptyQuietSince }) => !!session.pty && !session._ladder && (!session.socketPath || !ptyQuietSince(session, Number(session._ptyOpenedAt) || 0));

/** `a` waits in `owed`, looked after until a bridge takes it or none will: one heal (`a.healed`), one more look. */
function wait(session, a, { activeSessions, reattachLocalPty, ptyQuietSince }, sessionId) {
  owed.set(session, [...(owed.get(session) || []), a]);
  const look = () => {
    const bridge = session.pty;   // the one this look began with
    watchStdin({ activeSessions, sessionId, session, ptyQuietSince, owes: () => waits(session, a), heal: (why) => {
      if (session._ladder && !session.pty) { look(); return; }   // between two tries of the re-attach ladder: it is bounded, and it tells its own end (giveUp)
      if (session.pty && session.pty !== bridge) { a.healed = true; look(); return; }   // another was opened since (the heal of an answer that waits beside this one, the ladder): it has a look of its own, never a second heal over it
      let again = false;
      try { again = !a.healed && reattachLocalPty(sessionId, session, why); } catch (err) { console.warn(`[${sessionId}] the re-attach for a waiting answer threw: ${(err && (err.code || err.name)) || 'error'}`); }
      if (again) { a.healed = true; look(); } else giveUp(session, 'no bridge connected');
    } });
  };
  look();
}

/**
 * ONE ANSWER ON ITS WAY → does it wait? `false`: the bridge had spoken, it was written and `sent` told before this returns (a write that
 * throws throws here, as before); `true`: it waits for a bridge, and one of `sent` / `gone` / `lost` / `taken` is told later. `road` =
 * {activeSessions, reattachLocalPty, ptyQuietSince} (server.js, through helper-asks.install). `id` = its question, `allow` = it says yes:
 * what `takeBack` asks.
 */
function sendAnswer(session, line, road, { sessionId, id = null, allow = false, still, sent, gone, lost, taken }) {
  if (connected(session, road)) {
    session.pty.write(line + '\n');
    sent?.();
    watchStdin({ activeSessions: road.activeSessions, sessionId, session, ptyQuietSince: road.ptyQuietSince, heal: (why) => road.reattachLocalPty(sessionId, session, why) });
    return false;
  }
  wait(session, { line, id: id == null ? null : String(id), allow, healed: false, still, sent, gone, lost, taken }, road, sessionId);
  return true;
}

/** AN ALLOW THAT HAS NOT GONE IS TAKEN OFF (主开发 r15374): by a Stop pressed after it (every one), by a Deny on the same question (`id`).
 *  Nothing was given yet, so the later word stands; `taken(why)` is told. → how many */
function takeBack(session, why, id = null) {
  const l = (session && owed.get(session)) || [], off = l.filter((a) => a.allow && (id == null || a.id === String(id)));
  if (off.length) owed.set(session, l.filter((a) => !off.includes(a)));
  for (const a of off) tell(a.taken, why);
  return off.length;
}

// ── A PRESS, UNTIL THE WRAPPER SAYS IT READ IT (主开发 r15374; src/server/press-road.js: a Stop, the permission mode) ──
const presses = new WeakMap();   // session → Map(slot → the press on its way): one a slot, the last one pressed
const ackers = new WeakSet();    // the conversations whose wrapper was heard to say that it read a line

/** The end of a press, told once: off every list. */
function end(session, p, what, why) {
  const all = presses.get(session);
  if (!all || all.get(p.slot) !== p) return false;
  all.delete(p.slot); p.read = what === 'heard';
  if (waits(session, p)) owed.set(session, owed.get(session).filter((a) => a !== p));
  tell(p.told[what], why);
  return true;
}
/** A wrapper that was never heard to say it read a line: any byte since the write counts, as watchStdin's rule has it. */
const heardByBytes = (session, p, ptyQuietSince) => !p.byId && !ackers.has(session) && p.at > 0 && !ptyQuietSince(session, p.at + 1);

/**
 * A LINE THAT MAY BE READ TWICE, AND IS DONE ONLY WHEN IT WAS READ. An answer is written once; a Stop or a mode says the same thing again. It
 * waits for a bridge as an answer does (`still`: judged again at the connect). Written, it is watched until the wrapper says it read it —
 * every wrapper answers each line at once; `byId` = this one names the line it read — and one that was not read goes ONCE more, through
 * the healed bridge, judged again. One a slot: the last press wins, an older one that waits is not sent.
 * What becomes of it is told in `told`: `went(heard)` at each write (`heard()` = was it read by now?), then ONE end: `heard` · `gone` (`still`
 * said no) · `lost(why)` · `replaced(written)` by a later press · `dropped(written)` by dropPress.
 */
function sendPress(session, line, road, { sessionId, slot, id = null, byId = false, still = null, ...told }) {
  if (!presses.has(session)) presses.set(session, new Map());
  const all = presses.get(session), older = all.get(slot), held = session._bridgeHeldInputs, { ptyQuietSince } = road;
  if (older) end(session, older, 'replaced', older.at > 0);
  const p = { line, slot, id: id == null ? null : String(id), byId: !!byId && id != null, still, told, at: 0, healed: false, read: false,
    after: !!(held && held.pty === session.pty && held.lines.length),   // typed lines this bridge has not forwarded were given before it: it follows them (`free`, `heard`)
    gone: () => end(session, p, 'gone'), lost: (why) => end(session, p, 'lost', why) };
  const mine = () => all.get(slot) === p, free = () => connected(session, road) && !(p.after && replaying(session, session.pty));
  const write = () => { try { if (p.still && !p.still()) { p.gone(); return; } session.pty.write(p.line + '\n'); } catch (err) { p.lost(codeOf(err)); return; } p.sent(); };
  p.sent = () => {   // it was written: here, or by `heard` at a connect
    const bridge = session.pty;
    p.at = Date.now();
    tell(p.told.went, () => p.read || (mine() && heardByBytes(session, p, ptyQuietSince)));
    watchStdin({ activeSessions: road.activeSessions, sessionId, session, ptyQuietSince, owes: () => {
      if (!mine() || waits(session, p)) return false;
      if (heardByBytes(session, p, ptyQuietSince)) { end(session, p, 'heard'); return false; }
      return true;
    }, heal: () => {
      if (p.healed) { p.lost('not read'); return; }
      p.healed = true;
      if (session.pty !== bridge && free()) { write(); return; }   // another bridge stands already
      let next = session.pty !== bridge || !!session._ladder;                        // …or is being opened
      try { next = next || road.reattachLocalPty(sessionId, session, 'Broken pty stdin detected (a press was not read — it goes once more through the new bridge)'); } catch (err) { console.warn(`[${sessionId}] the re-attach for a press that was not read threw: ${(err && (err.code || err.name)) || 'error'}`); }
      if (next) wait(session, p, road, sessionId); else p.lost('not read');
    } });
  };
  all.set(slot, p);
  if (free()) write(); else wait(session, p, road, sessionId);
}

/** A press that is not wanted any more (a Stop, once the person typed a new message): off the road. → was there one? */
function dropPress(session, slot) { const p = presses.get(session)?.get(slot); return p ? end(session, p, 'dropped', p.at > 0) : false; }

/** The wrapper's word that it read a line (its three readers under src/server/stdout/): the detector's fact, and the end of the press it names.
 *  A torn line's word (`_stdin_nack`) says that the pipe lives, not that a press was read. */
function acked(session, msg) {
  session._stdinAckReceived = true;
  if (msg.type !== '_stdin_ack') return;
  ackers.add(session);
  for (const p of [...(presses.get(session)?.values() || [])]) if (p.at > 0 && (msg.msg_id != null ? String(msg.msg_id) === p.id : !p.byId)) end(session, p, 'heard');
}

/** The first bytes of a bridge (session-stdout's setupSessionPty): connected ⇒ everything that waited goes now, each judged again first. A press
 *  that followed typed lines goes behind them: the healer writes those a moment later and calls here again. */
function heard(session, pty, up) {
  if (!owed.has(session)) return;
  if (!up) { setTimeout(() => { if (session.pty === pty && !session._ladder) heard(session, pty, true); }, BANNER_MS); return; }
  if (session.pty !== pty) return;
  const behind = replaying(session, pty), all = take(session), later = all.filter((a) => a.after && behind);
  if (later.length) owed.set(session, later);
  for (const a of all) {
    if (later.includes(a)) continue;
    let went = false, why = null;
    try {
      if (a.still && !a.still()) { tell(a.gone); continue; }
      pty.write(a.line + '\n');
      went = true;
    } catch (err) { why = codeOf(err); }
    if (went) tell(a.sent); else tell(a.lost, why);
  }
}

/** No bridge will take them: the detector's heal did not help, the re-attach ladder stopped, or the process ended. EVERYTHING of the
 *  conversation that waits is given up together, an answer pressed a moment ago too: they wait for the same bridge, and the one that did not
 *  come was the heal's; the questions are open again at once instead of one after the other. */
function giveUp(session, why) {
  const l = take(session), answers = l.filter((a) => !a.slot).length;
  if (answers) console.warn(`[answer] ${answers} answer(s) never reached the program (${why}) — their questions wait again`);
  for (const a of l) tell(a.lost, why);
}

module.exports = { STDIN_QUIET_MS, STDIN_CONFIRM_MS, watchStdin, ending, unreachable, sendAnswer, takeBack, sendPress, dropPress, acked, heard, giveUp };
