'use strict';
/**
 * B-5a4d ROOT UNIT 3 — THE PERSON'S TWO ACTS ON A MESSAGE PROVEN NOT DELIVERED (the coordinator's r4655 / r4664): «Send again» and
 * «Dismiss», on the bubble where the message stands (src/lib/chat-renderers.js beside its chip; nothing global). THIS file only ASKS:
 *  - THE PERSON ONLY: `by` is handed only for a socket whose handshake proved a person on this page (ws-handler `_personPage`,
 *    src/server/rewind-requests.js personOfUpgrade: no press bearer + the page verdict) — anything else is refused by name
 *    (`human_only`): an agent's, a job's or an automation's sign-in never reaches either act; no CLI of ours offers them.
 *  - THE WRAPPER IS THE ONE WRITER of the conversation's records (data/bin/chat-wrapper.js resendGate / dismissUndelivered): the old
 *    record ends in its file before anything is handed on or said. Drawn only where the running wrapper advertises
 *    `caps.undeliveredActs` (never a harness's name), as the page's attach was told (session._undeliveredActs).
 *  - ONCE: a second press of either act on the same message while the first one's word is out is refused here by name (`pending`: the
 *    hub's one loop marks the press before it writes); a message whose chip no longer says «not delivered» is refused by its chip; a
 *    press that reaches the wrapper after its record ended is refused there again. A pending press clears on the WORD that answers it
 *    (the normalizer's act count for that message moved: the end state, or the wrapper's refusal) — never on a clock.
 *  - SEND AGAIN IS A TYPED SEND WITH THE OLD WORDS: the person's own send road (src/server/user-input.js, origin 'ws', the
 *    conversation's Enter door) — a turn in progress, a hold, a wall and the model lock meet it as they meet a message typed now; it
 *    is never a turn nobody typed (test-spend-paths' ALLOW row for this file). IT GOES WITH THE PICTURES ITS CARD HAS (row B-1e68,
 *    主开发 r18246): in front of the words, as the page sends them, each once, by one look at the message's id; what the card has no
 *    bytes of any more (it is no longer kept) stays behind — the answer counts those and the page says so.
 *  - A PICTURE THAT COULD NOT BE READ AS THE CARD WAS DRAWN (row B-3a40, 主开发 r18376) is looked at once more before anything is sent; can it not be
 *    read then either, nothing is sent and the answer says so (`picture-unread`): never without it, as if it were gone. An attach looks again too.
 *  - NEITHER ACT ON A CARD ABOVE THE LINE OF A CLEAR (`before-clear`): it is the conversation's before, whose own record has it; this wrapper has none. But for one that went along
 *    at that clear (row B-e4c4): the wrapper says which, and has its record.
 */
const HANDED = require('../handed-records.js');
const PENDING = new WeakMap();   // conversation → Map(old msgId → the act count when the press went out)
const pendingOf = (session) => PENDING.get(session) || PENDING.set(session, new Map()).get(session);
const newMsgId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const refused = (reason, more = {}) => ({ ok: false, reason, ...more });
const endedWhy = (state) => (state === 'resent' ? 'already-resent' : state === 'dismissed' || state === 'removed' ? 'dismissed' : 'not-undelivered');

/** The checks both acts share → { ok, bubble } | a refusal by name. */
function gate(session, sessionId, { by, msgId }) {
  if (!by) return refused('human_only');
  if (!session || !session.pty || session.mode !== 'chat') return refused('not-live');
  if (typeof msgId !== 'string' || !msgId || msgId.length > 200) return refused('malformed');
  // the advert the page was told at its attach (ws-handler: the running wrapper's own sidecar, read there) — the door reads no file on
  // the hub's loop, and a button the page drew is a button that acts
  if (session._undeliveredActs !== true) return refused(session._undeliveredActs === null ? 'starting' : 'wrapper-old');
  const n = session._normalizer;
  const bubble = n && typeof n.undeliveredOf === 'function' ? n.undeliveredOf(msgId) : null;
  if (!bubble) return refused('gone');
  if (bubble.before) return refused('before-clear');
  const pend = pendingOf(session);
  if (pend.has(msgId)) { if (pend.get(msgId) === bubble.acts) return refused('pending'); pend.delete(msgId); }   // its word came: judged by the chip below
  return { ok: true, bubble };
}

/** THE WRAPPER's WORD COMES BEHIND THE ATTACH (row B-4f35, 主开发 r18594). A page that attaches right behind a start is there before the new wrapper has written its side file: it was told «no», for
 *  good, and a message never delivered stood in the resumed conversation with no act till that page was loaded again. No file yet is «not known» (null, ws-handler's attach) and drawn as such. The look
 *  that every birth of a wrapper starts (wrapper-files primeWrapperCaps: off the loop, bounded; a first write behind its bound is heard by the wrapper's own publication) tells it here: the fact is
 *  set, and every page that is attached hears it. Where none asked yet (undefined) the attach that comes reads it itself */
function actsHeard(session, id, caps, broadcastToSession) {
  const was = session ? session._undeliveredActs : undefined, acts = !!(caps && caps.caps && caps.caps.undeliveredActs);
  if (was === undefined || was === acts || !caps || caps.reason === 'no-sidecar') return false;
  session._undeliveredActs = acts;
  if (typeof broadcastToSession === 'function') broadcastToSession(session, id, { type: 'msg', sessionId: id, op: 'meta', subtype: 'undelivered-acts', data: { acts } });
  return true;
}

/** THE PICTURES THAT COULD NOT BE READ, looked at once more, off the loop and bounded (src/handed-records.js again): what is there comes into its card on every page.
 *  Asked behind each attach, where nobody waits for it and a slow disk has its time, and by a press of «Send again», which waits as a read of the history does → a promise */
const ATTACH_LOOK_MS = 30000;
async function lookAgain(session, { only = null, dir, boundMs = only ? undefined : ATTACH_LOOK_MS, fsp } = {}) {
  const n = session && session._normalizer, late = n && typeof n.latePictures === 'function' ? n.latePictures().filter((id) => !only || id === only) : [];
  if (!late.length) return;
  const ids = require('../session-store.js').handedIdsOf(session);
  for (const msgId of ids ? late : []) { const blocks = await HANDED.again(ids, msgId, { dir, boundMs, fsp }); if (blocks !== undefined && session._normalizer === n) n.picturesRead(msgId, blocks); }
}

/** «Send again» → { ok, pictures: how many did NOT go with it } | a refusal (the send road's own refusal rides as `send-refused` with its
 *  code and words). More than 64 KB (any picture of a camera), or a big message of this conversation still landing before them (user-input.js landing) → a promise of the same answer. */
function resend(session, sessionId, { by = null, msgId, sendUserInput, dir }) {
  const g = gate(session, sessionId, { by, msgId });
  if (!g.ok) return g;
  if (g.bubble.state !== 'undelivered') return refused(endedWhy(g.bubble.state));
  const late = () => !!session._normalizer.latePictures?.().includes(msgId);
  if (late()) {   // looked at once more first; a second press meets this one, as it meets a sent one
    const mine = pendingOf(session); mine.set(msgId, g.bubble.acts);
    return lookAgain(session, { only: msgId, dir }).catch(() => { }).then(() => { mine.delete(msgId); return late() ? refused('picture-unread') : resend(session, sessionId, { by, msgId, sendUserInput, dir }); });
  }
  const words = g.bubble.words.trim() ? [{ type: 'text', text: g.bubble.words }] : [];
  const pics = (session._normalizer.picturesOf?.(msgId) || []).map((p) => ({ type: 'image', source: { type: 'base64', media_type: p.mediaType || 'image/png', data: p.data } }));
  if (!words.length && !pics.length) return refused('no-words');
  const frame = JSON.stringify({ type: 'user', message: { role: 'user', content: [...pics, ...words] }, webui_resend_of: msgId });
  const pend = pendingOf(session);
  pend.set(msgId, g.bubble.acts);   // before the write: a second press on this loop meets it
  const nid = newMsgId(), pictures = Math.max(0, g.bubble.pictures - pics.length), told = { back: () => pend.delete(msgId) };   // row B-b4bf: a Stop took it back before the wrapper had it, so no word of the wrapper's will answer this press
  const go = () => {
    const r = sendUserInput(sessionId, frame, { msgId: nid, origin: 'ws', door: 'enter', told });   // THE typing path (test-spend-paths: its ALLOW row for this file)
    if (!r || !r.ok) { pend.delete(msgId); return refused('send-refused', { code: (r && r.code) || null, error: (r && r.error) || null, i18n: (r && r.i18n) || null, left: (r && r.left) || null }); }
    return { ok: true, pictures };
  };
  const landing = typeof sendUserInput.landing === 'function' ? sendUserInput.landing(sessionId, frame, { msgId: nid, door: 'enter' }) : null;
  return landing ? landing.then(go) : go();
}

/** «Dismiss» → { ok } | a refusal by name. */
function dismiss(session, sessionId, { by = null, msgId }) {
  const g = gate(session, sessionId, { by, msgId });
  if (!g.ok) return g;
  if (g.bubble.state !== 'undelivered' && g.bubble.state !== 'unconfirmed') return refused(endedWhy(g.bubble.state));
  const pend = pendingOf(session);
  pend.set(msgId, g.bubble.acts);
  try { session.pty.write(JSON.stringify({ type: 'undelivered-dismiss', msg_id: msgId }) + '\n'); }
  catch (e) { pend.delete(msgId); return refused('write-failed', { error: (e && e.code) || 'write' }); }
  return { ok: true };
}

module.exports = { resend, dismiss, lookAgain, actsHeard };
