'use strict';
/**
 * A BROWSER's LARGE REPLY — PURE (row B-54e3, 主开发 r15625 (a)). The mediating proxy (src/server/cdp-mediator.js) read every reply whole and
 * wrote it out again, on the hub's one loop, though nearly every large one (a page's tree, a picture, a document) is handed on
 * unchanged: a tree of 15 MB held the loop 104 ms, for every conversation of the hub. Past LARGE_PAST only its ENVELOPE is read (the
 * number of the call it answers, its session) and its text goes on as it came.
 *   envelopeOf(text)          the browser's own form of a reply, `{"id":N,"result":{…}}` with `,"sessionId":"S"` before the last brace, or
 *                             a refusal by name; a text it refuses takes the whole road (JSON.parse), as every reply did
 *   BODY_READ                 THE CLOSED TABLE: the methods whose reply's body the hub reads. 'always' = the whole road; 'fenced' = read
 *                             only on a tab under a sign-in fence (such a row says who reads and decides nothing: the fence's rewriting is
 *                             asked for every method). A method the census does not know takes the whole road
 *   openLarge(text, pendOf)   the reply as the proxy's judges know it. ITS BODY OPENS WHEN IT IS READ: `result` parses the text at the
 *                             first look, so a reader the table does not name costs time and is never wrong
 * A page cannot write an envelope: what it says stands inside strings, where a quote is escaped. NOT TOLD without reading the whole: a
 * text cut exactly behind a brace, one more key behind the body whose value ends in a brace, a body that is no JSON in its middle. The
 * browser writes none of them, a WebSocket message is whole or not delivered, and the client judges what it gets itself; a body the hub
 * has to read and cannot is NULL, never an error thrown into the hub.
 * Gate: scripts/test-browser-large-reply.mjs.
 */
const CENSUS = require('./cdp-census.js');

/** The frame scrub's own limit for the hub's loop (src/server/browser-dialogs.js SCRUB_FIG.onLoopMax): a smaller reply is read whole in
 *  a millisecond or less. */
const LARGE_PAST = 64 * 1024;

const BODY_READ = Object.freeze({
  'Target.*': { when: 'always', who: 'browser-mediation admitReply: the tabs, sessions and contexts a lease gains or loses, and its listings; the proxy\'s placeSplitReply' },
  'Network.getRequestPostData': { when: 'always', who: 'the proxy: does the posted form carry a credential' },
  'Fetch.getRequestPostData': { when: 'always', who: 'the proxy asks it by this name too; no census row has it, so it takes the whole road without this row as well' },
  'Page.getFrameTree': { when: 'fenced', who: 'browser-mediation fencedReadResult: a fenced tab\'s address and frames are the fill\'s' },
  'Runtime.evaluate': { when: 'fenced', who: 'browser-mediation fencedReadResult: a fenced tab\'s title and address are the fill\'s' },
});
const rowOf = (method) => { const m = String(method || ''); return BODY_READ[m] || BODY_READ[m.slice(0, m.indexOf('.') + 1) + '*'] || null; };

const HEAD = /^\{"id":(\d{1,15}),"result":\{/, TAIL = /\}(?:,"sessionId":"([^"\\]{1,256})")?\}$/;
function envelopeOf(text) {
  const no = (why) => ({ ok: false, why });
  const t = typeof text === 'string' ? text : '', start = t.slice(0, 48), end = t.slice(-320);
  const head = HEAD.exec(start);
  if (!head) return no(/^\{"(?:result|sessionId)":/.test(start) ? 'body_first' : /^\{"id":\d+,"error":/.test(start) ? 'an_error' : 'not_a_reply');
  if (!end.endsWith('}')) return no('cut');
  if (t.indexOf('},"id":', head[0].length - 1) !== -1) return no('number_repeated');   // (also a body that says «id» behind a brace: read whole, as before)
  const tail = TAIL.exec(end);
  return tail ? { ok: true, id: Number(head[1]), sessionId: tail[1] === undefined ? null : tail[1] } : no('cut');
}

/** `pendOf(id)` → the call this reply answers ({method, sessionId}) or null. → {msg, opened()} or null: the whole road. */
function openLarge(text, pendOf) {
  const e = envelopeOf(text), pend = e.ok ? pendOf(e.id) : null;
  if (!pend || !CENSUS.hasRow(pend.method) || String(pend.sessionId ?? '') !== String(e.sessionId ?? '')) return null;
  const row = rowOf(pend.method);
  if (row && row.when === 'always') return null;
  let body, open = false;
  const msg = { id: e.id, get result() { if (!open) { open = true; try { body = JSON.parse(text).result; } catch { body = null; } } return body; } };
  if (e.sessionId !== null) msg.sessionId = e.sessionId;
  return { msg, opened: () => open };
}

module.exports = { LARGE_PAST, BODY_READ, rowOf, envelopeOf, openLarge };
