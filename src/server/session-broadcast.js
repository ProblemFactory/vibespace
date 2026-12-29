'use strict';
// THE SESSION BROADCAST CHOKE POINT (server.js broadcastToSession, moved here
// by perf lane chunk D so the suites drive the REAL function over fake ws
// clients). Every frame for a session's attached clients passes through
// `broadcastToSession(session, id, msg)`; since chunk D it also:
//
//  ① STAMPS `seq` on the session's OWN normalizer ops (`msg` frames whose
//    sessionId is the session's id — a subagent virtual session's frames ride
//    the parent's clients map but are not the parent's ops and stay unstamped)
//    from the session's ring (src/op-seq.js), serializing each frame ONCE — the
//    ring keeps that exact text, so a resume replays byte-identical frames;
//
//  ② CUTS a client whose send queue is past the limit — ONLY one that
//    advertised `caps:['op-seq']` on its attach AND has been answered by an
//    `attached` since (a client that cannot answer `lagged`, or has no view yet
//    to answer it, keeps today's unbounded delivery: never a silent drop). The
//    cut sends ONE `lagged {sessionId, normEpoch, seq}` (seq = the last frame
//    that client was handed), records telemetry `ws-lagged` with the queue
//    size, and skips that session's stamped frames for that client until it
//    re-attaches (its attach replaces the clients-map entry).
//
// `armResume(session, ws)` is called by the attach handler right after it
// wrote `attached` to the socket: from then on the entry is eligible for the
// cut and any earlier lagged mark is void (the attached payload — slab or
// replay — covers everything before it).

const { createOpRing, laggedVerdict, resumeVerdict, attachedWithReplay, OP_SEQ_CAP, LAGGED_LIMIT_BYTES } = require('../op-seq.js');

const WS_OPEN = 1;

/** The session's ring, created on its first stamped frame (every creation
 *  site — ws-create, boot-restore's two — gets one without a line each). */
function opRingOf(session) {
  if (!session._opRing) session._opRing = createOpRing();
  return session._opRing;
}

/** The capability list a client advertised on its attach — strings only, bounded. */
function clientCaps(data) {
  const c = data && data.caps;
  return Array.isArray(c) ? c.filter((x) => typeof x === 'string' && x.length <= 32).slice(0, 16) : null;
}

const hasOpSeqCap = (entry) => !!(entry && Array.isArray(entry.caps) && entry.caps.includes(OP_SEQ_CAP));

/** After `attached` went out on this socket: the entry may be cut from now on,
 *  and no earlier cut stands (the payload covers everything before it). */
function armResume(session, ws) {
  const entry = session && session.clients && session.clients.get(ws);
  if (!entry) return;
  entry.resumeArmed = true;
  entry.lagged = null;
}

/** The attach's rung for this session and this request (`data.sinceSeq`,
 *  `data.sinceEpoch`) — the ring is created here if the session has none yet,
 *  so a client that attached before the first op still resumes (sinceSeq 0). */
function resumeFor(session, data) {
  return resumeVerdict({ ring: opRingOf(session), normEpoch: session._normEpoch || 0, sinceSeq: data && data.sinceSeq, sinceEpoch: data && data.sinceEpoch });
}

/** The `attached` frame text: every live fact in `livePayload` + `opSeq` (the
 *  capability advert, both rungs), then EITHER the ring's frames verbatim with
 *  `slab:'held'` OR the slab `slabOf()` computes (called only on that rung —
 *  a held resume never builds the text window or the turn map). To a view that is past the ring the slab says which
 *  op the last rewind was, or the last compaction that left messages behind (`cutSeq`): its cards may stand on that page where neither the slab nor a catch-up reaches. */
function attachedFrameText(livePayload, resume, slabOf) {
  if (resume && resume.held) return attachedWithReplay({ ...livePayload, opSeq: resume.opSeq, slab: 'held' }, resume.replay);
  return JSON.stringify({ ...livePayload, opSeq: resume ? resume.opSeq : 0, ...(resume && resume.cutSeq ? { cutSeq: resume.cutSeq } : {}), ...(slabOf ? slabOf() : {}) });
}

function createSessionBroadcast({ limitBytes = LAGGED_LIMIT_BYTES, event = (name, detail) => global.__vsEvent?.(name, detail), log = console } = {}) {
  function broadcastToSession(session, id, msg) {
    let seq = 0, json;
    if (msg && msg.type === 'msg' && msg.sessionId === id) {
      const r = opRingOf(session).push(msg);
      seq = r.seq; json = r.frame;
    } else {
      json = JSON.stringify(msg);
    }
    for (const [client, entry] of session.clients) {
      if (client.readyState !== WS_OPEN) continue;
      if (seq && entry && entry.lagged) continue; // cut: this client resumes by seq when it re-attaches
      if (seq && entry && entry.pending) continue; // an attach in its pre-verdict waits (ws-handler, B-299b A2 r3): the verdict taken after them replays this frame or ships the slab
      if (seq && entry && entry.resumeArmed && hasOpSeqCap(entry)) {
        const v = laggedVerdict({ bufferedAmount: client.bufferedAmount, limitBytes });
        if (v.lagged) {
          entry.lagged = { normEpoch: session._normEpoch || 0, seq: seq - 1 };
          try { client.send(JSON.stringify({ type: 'lagged', sessionId: id, normEpoch: entry.lagged.normEpoch, seq: entry.lagged.seq })); } catch { }
          try { event('ws-lagged', `${v.bufferedAmount} bytes queued > ${v.limitBytes} sid=${String(id).slice(0, 24)} seq=${seq - 1}`); } catch { }
          try { log.warn?.(`[ws] ${id}: a client stopped draining (${v.bufferedAmount} bytes queued) — told it is lagged at seq ${seq - 1}; its frames resume on re-attach`); } catch { }
          continue;
        }
      }
      try { client.send(json); } catch { }
    }
  }
  return { broadcastToSession };
}

// 主开发 r11504 (row B-437e, the G4 follow): THE SENDS THE HUB TOOK — the fact a page's resume judges a lost send on, never the ring's
// silence. Kept on the live conversation (`session._takenSends`): the page's own send ids the typed door took (src/server/user-input.js
// send(), at the take, beside the record's feed), the TAKEN_MAX newest. Born at the conversation's first take or first attach on this hub,
// whichever comes first — a page sends only after its attach, so every id a page mints for this conversation is minted after the birth.
// ITS REACH: since its birth, or since the take of the newest id it let go. An attach that names its doubtful ids (`awaiting`) is answered
// with those the hub took (`taken`) and the reach as an AGE (`takenReachMs`): a send id carries its page's own instant, so the page
// measures each id's age on its own clock — no two clocks are compared. NOT KNOWN IS NOT «NOT TAKEN»: an id older than the reach is not judged.
const TAKEN_MAX = 256, AWAITING_MAX = 64;
const SEND_ID_RE = /^\d{10,16}-[a-z0-9]{1,16}$/;   // the page's send id: its instant (ms), a dash, its random part (src/lib/chat-input.js)
// r11607 T3: the set's instants and the reach are read on a clock that does not step (a wall clock set forward between an eviction
// and the answer would lengthen the reach); the page's own ids keep their wall instant — the page reads their age on its own clock
const monoNow = () => performance.now();
function takenSetOf(session, now) {
  if (!session._takenSends) session._takenSends = { ids: new Map(), floor: now, held: new Map() };   // held: B-574d «big message», below
  return session._takenSends;
}
/** At the take: a page's own send id, kept with its instant; the oldest let go past the bound moves the reach to its take. */
function noteTaken(session, id, now = monoNow()) {
  if (!session || typeof id !== 'string' || !SEND_ID_RE.test(id)) return;
  const s = takenSetOf(session, now);
  s.ids.delete(id); s.ids.set(id, now);
  while (s.ids.size > TAKEN_MAX) { const [old, at] = s.ids.entries().next().value; s.ids.delete(old); if (at > s.floor) s.floor = at; }
}
/** At EVERY live attach (the set is born here when no take came first): {} for a page that names nothing (an older page); else
 *  {taken: the named ids the hub took, waiting: those of them it still HOLDS (sendHeld — in its hands alone, not gone to the agent yet),
 *  takenReachMs: how far back its set reaches, as an age} — the first AWAITING_MAX ids of the shape. */
function takenAnswerOf(session, awaiting, now = monoNow()) {
  if (!session) return {};
  const s = takenSetOf(session, now);
  if (!Array.isArray(awaiting)) return {};
  const asked = awaiting.slice(0, AWAITING_MAX).filter((id) => typeof id === 'string' && SEND_ID_RE.test(id));   // r11607 T2: bounded BEFORE it is tested
  const given = s.given ? asked.filter((id) => s.given.has(id)) : [];
  return { taken: asked.filter((id) => s.ids.has(id)), waiting: asked.filter((id) => s.held.has(id)), takenReachMs: Math.max(0, now - s.floor), ...(given.length ? { given } : {}) };
}
/** …and those that the hub gave back into the box itself, for the page that sent them was gone (src/server/user-input.js heldToBox): a page that comes back after all does not lay them there a second time */
function noteGivenBack(session, ids) { const s = takenSetOf(session, monoNow()); s.given = new Set([...(s.given || []), ...ids].slice(-AWAITING_MAX)); }

// B-574d «big message» (主开发 r15279 (3)): A SEND THE HUB HOLDS — its frame file still lands, or it stands behind such a one (src/server/
// user-input.js landing). It is the hub's from that moment: in the taken set, so a page that came back on another socket meanwhile is never
// told «not taken» of a message that goes a moment later; and ITS PAGE IS TOLD (`send-wait`), because nothing that arrives meanwhile proves
// it went — the page keeps the words until the hub's second word, or gives them back when the hub that held them is gone. Its id stands in
// `held` (with the instant sendHeld put it in the taken set) until its send ran, so an attach is answered which of the taken ones still wait.
/** It begins to wait: its own socket is told. */
function sendHeld(session, ws, sessionId, msgId) {
  noteTaken(session, msgId);
  const s = session._takenSends;
  if (s && s.ids.has(msgId)) s.held.set(msgId, s.ids.get(msgId));
  try { ws.send(JSON.stringify({ type: 'send-wait', sessionId, msgId: msgId ?? null, waits: true })); } catch { }
}
/** Its send ran and answered `r` (user-input.js send(); null = it threw: nothing is said, its page keeps the words). It went: said to its
 *  own socket and to the conversation's others — its page may stand on a new one by now. It was refused: its own socket was told by its case;
 *  the others get the same refusal by the send's id (a page that did not send it finds no such id and draws nothing). Whatever its end, it
 *  waits no more; refused, or thrown before the typed door took it (its instant is still sendHeld's own), it is not the hub's any more — a
 *  page that comes back later is told so; thrown after the take, it stays taken: it may have gone. */
function sendHeldEnds(session, ws, sessionId, msgId, r) {
  const s = session._takenSends;
  if (s && (r ? !r.ok : s.held.has(msgId) && s.ids.get(msgId) === s.held.get(msgId))) s.ids.delete(msgId);
  if (s) s.held.delete(msgId);
  if (!r) return;
  const text = JSON.stringify(r.ok ? { type: 'send-wait', sessionId, msgId: msgId ?? null, waits: false }
    : { type: 'error', code: r.code === 'rewind_out' ? 'rewind-out' : 'send-refused', scope: 'action', reason: r.code, sessionId, msgId: msgId ?? null, left: r.left, error: r.error, message: r.error });
  const others = session.clients ? [...session.clients.keys()].filter((c) => c !== ws) : [];
  for (const client of r.ok ? [ws, ...others] : others) if (client.readyState === WS_OPEN) { try { client.send(text); } catch { } }
}

module.exports = { createSessionBroadcast, armResume, clientCaps, opRingOf, hasOpSeqCap, resumeFor, attachedFrameText, WS_OPEN, noteTaken, noteGivenBack, takenAnswerOf, sendHeld, sendHeldEnds, TAKEN_MAX, AWAITING_MAX };
