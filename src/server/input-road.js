'use strict';
/**
 * THE ROAD OF A PERSON'S INPUT INTO A CONVERSATION's BRIDGE — ORCH (B-54e3's follow, 主开发 r15349 (1)). The bridge is this hub's attach to
 * the program's terminal (src/server/session-stdout.js setupSessionPty); one that never connected forwards nothing. Two things live here:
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
 *     heal and one more look, or the re-attach ladder's own end).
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

const owed = new WeakMap();   // session → [{line, still, sent, gone, lost}]: the answers no bridge has taken yet, in the order given
const take = (session) => { const l = owed.get(session) || []; owed.delete(session); return l; };
const tell = (fn, why) => { try { fn?.(why); } catch (err) { console.warn(`[answer] what became of an answer was not told: ${(err && (err.code || err.name)) || 'error'}`); } };   // one that throws never stops the others, nor the bridge's own reader

/**
 * ONE ANSWER ON ITS WAY → does it wait? `false`: the bridge had spoken, it was written and `sent` told before this returns (a write that
 * throws throws here, as before); `true`: it waits for a bridge, and one of `sent` / `gone` / `lost` is told later. `road` = {activeSessions,
 * reattachLocalPty, ptyQuietSince} (server.js, through helper-asks.install).
 */
function sendAnswer(session, line, { activeSessions, reattachLocalPty, ptyQuietSince }, { sessionId, still, sent, gone, lost }) {
  const watch = { activeSessions, sessionId, session, ptyQuietSince };
  const spoke = !session.socketPath || !ptyQuietSince(session, Number(session._ptyOpenedAt) || 0);
  if (session.pty && !session._ladder && spoke) {
    session.pty.write(line + '\n');
    sent?.();
    watchStdin({ ...watch, heal: (why) => reattachLocalPty(sessionId, session, why) });
    return false;
  }
  const a = { line, still, sent, gone, lost };
  owed.set(session, [...(owed.get(session) || []), a]);
  const look = (healed) => {
    const bridge = session.pty;   // the one this look began with
    watchStdin({ ...watch, owes: () => (owed.get(session) || []).includes(a), heal: (why) => {
      if (session._ladder && !session.pty) { look(healed); return; }   // between two tries of the re-attach ladder: it is bounded, and it tells its own end (giveUp)
      if (session.pty && session.pty !== bridge) { look(true); return; }   // another was opened since (the heal of an answer that waits beside this one, the ladder): it has a look of its own, never a second heal over it
      let again = false;
      try { again = !healed && reattachLocalPty(sessionId, session, why); } catch (err) { console.warn(`[${sessionId}] the re-attach for a waiting answer threw: ${(err && (err.code || err.name)) || 'error'}`); }
      if (again) look(true); else giveUp(session, 'no bridge connected');
    } });
  };
  look(false);
  return true;
}

/** The first bytes of a bridge (session-stdout's setupSessionPty): connected ⇒ every answer that waited goes now, each judged again first. */
function heard(session, pty, connected) {
  if (!owed.has(session)) return;
  if (!connected) { setTimeout(() => { if (session.pty === pty && !session._ladder) heard(session, pty, true); }, BANNER_MS); return; }
  if (session.pty !== pty) return;
  for (const a of take(session)) {
    let went = false, why = null;
    try {
      if (a.still && !a.still()) { tell(a.gone); continue; }
      pty.write(a.line + '\n');
      went = true;
    } catch (err) { why = (err && (err.code || err.name)) || 'error'; }
    if (went) tell(a.sent); else tell(a.lost, why);
  }
}

/** No bridge will take them: the detector's heal did not help, the re-attach ladder stopped, or the process ended. EVERY answer of the
 *  conversation that waits is given up together, one pressed a moment ago too: they wait for the same bridge, and the one that did not come
 *  was the heal's; the questions are open again at once instead of one after the other. */
function giveUp(session, why) {
  const l = take(session);
  if (l.length) console.warn(`[answer] ${l.length} answer(s) never reached the program (${why}) — their questions wait again`);
  for (const a of l) tell(a.lost, why);
}

module.exports = { STDIN_QUIET_MS, STDIN_CONFIRM_MS, watchStdin, sendAnswer, heard, giveUp };
