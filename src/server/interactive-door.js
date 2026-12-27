'use strict';
// THE DOOR OF THE SCREEN VIEW (row B-1c52: the third mode, Chat (interactive)): what a page may ask of a conversation's hub half
// (src/server/interactive-session.js, held as `session.interactive`). A socket that may attach to conversations may look at the screen of
// one; KEYS are a person's, proven at the handshake of this socket (ws-handler `_personPage`), and come by a frame of their own: the old
// terminal input never reaches this program, and these keys reach no other.
// KEYS GO IN IN THEIR ORDER OR NOT AT ALL: each waits for the answer to the one before it, and behind one that was refused nothing goes in
// until the page says that it knows (`after`): of a number typed in one go never the second half alone.
const { KEYS_MAX } = require('../interactive-words.js');
const halfOf = (session) => { const h = session && session.interactive; return h && typeof h.look === 'function' ? h : null; };
/** a conversation whose terminal belongs to a wrapper of this kind, whether its half stands already or not */
const isInteractive = (session) => !!session && (!!session.interactive || session.form === 'interactive');
/** a person ended it: while its end runs, and where it is not proven gone, nothing goes in any more (as with a terminal's keys) */
const isEnding = (session) => !!(session._ending || session._endState);
/** …nor while it is being moved to another account: the program behind it is about to end */
const isClosed = (session) => (isEnding(session) ? 'ended' : session._moveHold ? 'moving' : '');

/** the view `view` of this page looks (on), or looks away → { ok } | { ok: false, code } */
function watch(ws, session, { on, view } = {}) {
  const half = halfOf(session), name = String(view || '').slice(0, 40); if (!half) return { ok: false, code: 'no-screen' };
  const looks = (ws._screens ||= new Map()), views = looks.get(half) || new Set();
  if (on === false) { views.delete(name); if (!views.size) { looks.delete(half); half.leave(ws); } return { ok: true }; }
  if (half.state().over) return { ok: false, code: 'ended' };
  views.add(name); looks.set(half, views); half.look(ws); return { ok: true };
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
    const half = halfOf(session); if (!half) return refuse('no-screen');                   // asked when its turn has come, not when it arrived
    if (isClosed(session)) return refuse(isClosed(session));
    if (typeof bytes !== 'string' || !bytes) return refuse('no-keys');
    if (bytes.length > KEYS_MAX) return refuse('too-long');
    if (!Number.isInteger(seen) || seen < 0) return refuse('old-screen');                  // on which screen it was pressed is no choice of the page
    const r = await half.keys(bytes, { seen });
    if (r.type === 'pressed') { session._userInputAt = Date.now(); return { ok: true }; }   // a person is typing into this conversation (as the old input says it)
    return refuse(r.type === 'exit' ? 'ended' : r.code || 'refused');
  });
  line.tail = mine.catch(() => { }); return mine;
}
/** a closed socket looks at nothing any more */
function socketClosed(ws) { for (const half of (ws._screens || new Map()).keys()) half.leave(ws); ws._screens = null; }

module.exports = { watch, keys, socketClosed, isInteractive };
