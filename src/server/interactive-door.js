'use strict';
// THE DOOR OF THE SCREEN VIEW (row B-1c52: the third mode, Chat (interactive)): what a page may ask of a conversation's hub half
// (src/server/interactive-session.js, held as `session.interactive`). A socket that may attach to conversations may look at the screen of
// one; KEYS are a person's, proven at the handshake of this socket (ws-handler `_personPage`), and come by a frame of their own: the old
// terminal input never reaches this program, and these keys reach no other.
// KEYS GO IN IN THEIR ORDER OR NOT AT ALL: each waits for the answer to the one before it, and behind one that was refused nothing goes in
// until the page says that it knows (`after`): of a number typed in one go never the second half alone.
const { KEYS_MAX } = require('../interactive-words.js');
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs): the page words it through t()
const halfOf = (session) => { const h = session && session.interactive; return h && typeof h.look === 'function' ? h : null; };
/** a conversation whose terminal belongs to a wrapper of this kind, whether its half stands already or not */
const isInteractive = (session) => !!session && (!!session.interactive || session.form === 'interactive');
/** a person ended it: while its end runs, and where it is not proven gone, nothing goes in any more (as with a terminal's keys) */
const isEnding = (session) => !!(session._ending || session._endState);
/** …nor while it is being moved to another account: the program behind it is about to end · nor while its record or its files are still being read after a restart */
const isClosed = (session) => (isEnding(session) ? 'ended' : session._moveHold ? 'moving' : session._metaUnread ? 'unread' : '');
/** …the same for whoever asks from outside, also of a conversation that is gone from the list → '' or why not */
const shutOf = (session) => (session ? isClosed(session) : 'no-screen');
/** it has no screen: because there is none, or because its record is not read yet */
const noHalf = (session) => (session && session._metaUnread ? 'unread' : 'no-screen');

/** the view `view` of this page looks (on), or looks away → { ok } | { ok: false, code }. Looking away asks what this socket looks at, never the list: it
 *  works for a conversation that is gone from it, or that has another half by now */
function watch(ws, session, { on, view, sessionId } = {}) {
  const half = halfOf(session), name = String(view || '').slice(0, 40), looks = (ws._screens ||= new Map());
  if (on === false) { for (const [h, l] of [...looks]) if (h === half || (!!sessionId && l.id === sessionId)) { l.views.delete(name); if (!l.views.size) { looks.delete(h); h.leave(ws); } } return { ok: true }; }
  if (!half) return { ok: false, code: noHalf(session) }; if (half.state().over) return { ok: false, code: 'ended' };
  const l = looks.get(half) || { id: sessionId, views: new Set() }; l.views.add(name); looks.set(half, l); half.look(ws); return { ok: true };
}
/** a person's keys → { ok } | { ok: false, code } */
async function keys(ws, session, { bytes, seen, view, reqId, after } = {}) {
  if (!ws || ws._personPage !== true) return { ok: false, code: 'not-a-person' };
  if (!session) return { ok: false, code: 'no-screen' };
  const lines = (ws._keyLines ||= new WeakMap()), own = lines.get(session) || new Map(), name = String(view || '').slice(0, 40); lines.set(session, own);
  const line = own.get(name) || { tail: Promise.resolve(), refused: 0 }, no = Number.isInteger(reqId) ? reqId : 0; own.set(name, line);
  const refuse = (code) => { line.refused = Math.max(line.refused, no); return { ok: false, code }; };
  const mine = line.tail.then(async () => {
    if (line.refused > (Number(after) || 0)) { return refuse('behind'); }
    const half = halfOf(session); if (!half) return refuse(noHalf(session));                 // asked when its turn has come, not when it arrived
    if (isClosed(session)) return refuse(isClosed(session));
    if (typeof bytes !== 'string' || !bytes) return refuse('no-keys');
    if (bytes.length > KEYS_MAX) return refuse('too-long');
    if (!Number.isInteger(seen) || seen < 0) return refuse('old-screen');                  // on which screen it was pressed is no choice of the page
    const r = await half.keys(bytes, { seen });
    if (r.type === 'pressed') { session._userInputAt = session._personTypedAt = Date.now(); if (/[\r\n]/.test(bytes)) require('./member-holds.js').wrote(session); return { ok: true }; }   // a person is typing into this conversation (as the old input says it)
    return refuse(r.type === 'exit' ? 'ended' : r.code || 'refused');
  });
  line.tail = mine.catch(() => { }); return mine;
}
const OLD_KEYS = i18nKey('“{name}” takes no keys from this window: nothing was typed. Reload the page.'), OLD_KEYS_MS = 10000;
/** the old terminal input to such a conversation: refused, and said to the page that sent it. AS A NOTICE, which every page shows: an `error` that names
 *  the conversation is «Session ended» in a terminal window, with a button that starts it a second time. Once in ten seconds, not once a letter */
function refuseOldKeys(ws, session, sessionId) {
  const said = (ws._oldKeys ||= new WeakMap()), at = performance.now(), name = String(session.name || sessionId).slice(0, 80); try { ws.send(JSON.stringify({ type: 'interactive-keys-result', sessionId, reqId: null, ok: false, code: 'old-keys' })); } catch { }
  if (at - said.get(session) < OLD_KEYS_MS) return; said.set(session, at);
  try { ws.send(JSON.stringify({ type: 'server-notice', key: `interactive-old-keys:${sessionId}`, text: OLD_KEYS.replace('{name}', () => name), level: 2, i18n: { key: OLD_KEYS, params: { name } } })); } catch { }
}
/** a closed socket looks at nothing any more */
function socketClosed(ws) { for (const half of (ws._screens || new Map()).keys()) half.leave(ws); ws._screens = null; }

module.exports = { watch, keys, socketClosed, isInteractive, shutOf, refuseOldKeys };
