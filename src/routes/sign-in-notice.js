'use strict';
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856; cure r6943) — the SIGN-IN NOTICE's doors (the engine: src/server/sign-in-notice.js):
//   POST /api/agent/sign-in-notice   THE HOOK's door — the conversation's own session token; the body is {tool, kind, file, act} (a kind,
//                                    a path word and read | name: the PreToolUse hook matched IN the hook, never a command's text);
//                                    answered AT ONCE {decision: 'pass' | 'deny', reason?, noticeId?}. A paired machine's conversation is
//                                    judged by the same law (unit 2a, 主开发 r9179), its machine named by the hosts store's name for it.
//                                    THE DOOR JUDGES WHAT THE SIGN-IN PROVES: a body naming a conversation or a machine its token does
//                                    not prove is refused 403 `caller_not_proven`, nothing filed. Anything this door cannot judge
//                                    PASSES — an error, a word holding a control character
//                                    (logged without the word, nothing filed): the notice never fails closed. A missing or unknown
//                                    token is refused 401 `unauthorized` by name, a body over BODY_MAX 413 — the hook passes on any
//                                    answer that is not a deny, so the step still runs.
//   POST /api/sign-in-notices/asks/:askId THE OWNER's door — the person on this page alone (personOnlyDoor: a bearer — vsst_ / jbt_ / an
//                                    automation key — is refused 403 credential_person_only by name); {answer: once | always | deny}.
//   DELETE /api/sign-in-notices/always/:kind?conversation=<id>   THE OWNER's TAKE BACK of an «Always» (Session Properties → What it
//                                    may use): the conversation leaves the door's grants row (the store's one writer); its next key
//                                    read is asked again. The person's alone, as the answer.
const { sameToken } = require('../pairing-token.js');
const { agentTokenOf, windowScope } = require('../window-standing.js');   // the one reader of the token a window's agent hands, and what the window's name stands for (row B-0848)
const { personOnlyDoor } = require('./account-tails.js');

const BODY_MAX = 4096;   // {tool, kind, file, act} is a few hundred bytes: the door's own bound, under the app's parser
// the control characters (both ranges), the direction marks and overrides, and the two line separators (r7031 (1)): a word holding
// one is never drawn or logged — the call passes, nothing is filed
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;
// unit 2a (主开发 r9179): the body words that would NAME a caller. The hook sends none ({tool, kind, file, act}); a body carrying one that
// is not the conversation or the machine its session token proves is refused by name — the door never takes the body's word for who asks
const CALLER_WORDS = Object.freeze(['conversation', 'conversationId', 'conversationKey', 'session', 'sessionId', 'sessionKey', 'machine', 'host', 'hostId', 'deviceId']);
const MACHINE_WORDS = new Set(['machine', 'host', 'hostId', 'deviceId']);
/** the first caller word of the body that names someone else than the token's caller (`c`), or null. A word PRESENT with an empty or
 *  null value is refused too (no own value is empty): the hook sends none of these words today — a later hook field spelled like one
 *  of them must be renamed, never let through by its emptiness */
function namesAnother(b, c) {
  for (const k of CALLER_WORDS) {
    if (!Object.prototype.hasOwnProperty.call(b, k)) continue;
    const v = String(b[k] == null ? '' : b[k]);
    const own = MACHINE_WORDS.has(k) ? (c.remote ? [c.machine, c.hostId, c.deviceId] : ['local']) : [...(c.conversationKeys || []), c.conversationKey, c.sessionKey];
    if (!own.filter(Boolean).map(String).includes(v)) return k;
  }
  return null;
}

function register(app, { engine, activeSessions, machineOf = () => null, log = () => { } }) {
  const CF = require('../caller-facts.js');   // row B-f7b2: who the caller is, by the one builder: a copy that waits is called by its page's name, never by the id it shows
  const tokenOf = (req) => agentTokenOf(req, { body: false });
  /** the vsst_'s conversation → { conversationKey, conversationKeys (the grant model's one spelling), sessionKey (the For-you
   *  item's key), name, remote, machine (unit 2a: a paired machine's name from the hosts store — never its address; null when it has
   *  none this door can say), hostId, deviceId } — or null */
  function callerOf(req) {
    const token = tokenOf(req);
    if (!token.startsWith('vsst_')) return null;
    for (const [id, s] of activeSessions) {
      if (!s || !sameToken(token, s.agentToken)) continue;
      const wid = s._webuiId || id, { conversationKeys: keys, forkOf } = CF.namesOf(s, wid), at = `webui:${windowScope(s, wid)}`;   // row B-0848: a window that went on with another conversation is not known by its name; one that is nobody files its card under this going-on of it, and only this one's
      const remote = !!(s._dialDeviceId || (s.host && s.host !== 'local'));
      let machine = null;
      if (remote) { try { const m = machineOf(s); machine = typeof m === 'string' && m.trim() && !CONTROL.test(m) ? m.trim().slice(0, 60) : null; } catch { machine = null; } }
      return { conversationKey: s._nobody ? at : keys[0], conversationKeys: s._nobody ? [at] : keys, ...(forkOf ? { forkOf } : {}), ...(s._nobody ? { nobody: true } : {}), sessionKey: CF.askerOf(s, wid).sessionKey, name: s.name || s.webuiName || null, remote, machine, hostId: remote && s.host ? String(s.host) : null, deviceId: remote && s._dialDeviceId ? String(s._dialDeviceId) : null, session: s, wid: id };
    }
    return null;
  }
  /** a conversation id the page names → every key it answers to (a live one's webui key too) */
  function keysOfConversation(cid) {
    const c = String(cid || '');
    if (!c || c.length > 200 || CONTROL.test(c)) return [];
    for (const [id, s] of activeSessions) {
      if (!s) continue;
      const keys = CF.namesOf(s, s._webuiId || id).conversationKeys;
      if (keys.includes(c)) return keys;
    }
    return [c];
  }
  app.post('/api/agent/sign-in-notice', function signInRoute(req, res) {
    if (!tokenOf(req).startsWith('vsst_')) return res.status(401).json({ error: 'missing session token', code: 'unauthorized' });
    if (Number(req.headers && req.headers['content-length']) > BODY_MAX) return res.status(413).json({ error: 'the body is over the door\'s bound', code: 'body_too_large' });
    let c = null;
    try { c = callerOf(req); } catch { c = null; }
    if (!c) return res.status(401).json({ error: 'unknown session token', code: 'unauthorized' });
    if (require('../server/window-standing.js').current().heard(req, res, signInRoute, c.session, c.wid)) return;   // row B-0848: a hook's call says which conversation its program runs
    let v = { decision: 'pass' };
    try {
      const b = (req.body && typeof req.body === 'object') ? req.body : {};
      const other = namesAnother(b, c);
      if (other) { log(`[sign-in] a call whose body names another ${other} than its session token proves was refused — nothing filed`); return res.status(403).json({ error: 'the body names a conversation or a machine its session token does not prove — this door judges the token alone', code: 'caller_not_proven' }); }
      // unit 2a's follow (主开发 r9243 (8)): a post of a PAIRED conversation's own hook, its sign-in proven, is proof at least as good as
      // the register's receipt — its «What it may use» row turns «on» (src/server/may-use.js reads `_noticeThere`)
      if (c.remote && c.session && typeof c.session === 'object') c.session._noticeThere = { on: true, why: null, by: 'hook' };
      const tool = String(b.tool || ''), file = String(b.file || ''), kind = String(b.kind || ''), act = String(b.act || '');
      if (CONTROL.test(tool) || CONTROL.test(file) || CONTROL.test(kind)) { log('[sign-in] a word holding a control character was asked — the step passes, nothing filed'); return res.json(v); }
      const { session: _s, wid: _w, ...caller } = c;   // the engine is handed the caller's facts, never the session object
      v = engine.verdict(caller, { tool: tool.slice(0, 40), kind: kind.slice(0, 20), file: file.slice(0, 200), act: act === 'read' || act === 'print' ? act : 'name' });   // U3a: 'print' — a store tool's printing command
    } catch (e) { log(`[sign-in] the verdict failed (${(e && e.message) || e}) — the step passes`); v = { decision: 'pass' }; }
    res.json(v);
  });
  app.post('/api/sign-in-notices/asks/:askId', async (req, res) => {
    if (!personOnlyDoor(req, res)) return;
    let r; try { r = await engine.answer(req.params.askId, String((req.body && req.body.answer) || ''), { by: 'owner' }); } catch (e) { r = { ok: false, code: 'grant_not_written', error: (e && e.message) || 'the answer could not be saved' }; }
    res.status(r.ok ? 200 : (r.code === 'ask_unknown' || r.code === 'ask_restarted') ? 404 : r.code === 'bad_answer' ? 400 : 503).json(r);
  });
  app.delete('/api/sign-in-notices/always/:kind', (req, res) => {
    if (!personOnlyDoor(req, res)) return;
    const r = engine.revoke(String(req.params.kind || ''), keysOfConversation(req.query && req.query.conversation), { by: 'owner' });
    res.status(r.ok ? 200 : (r.code === 'kind_unknown' || r.code === 'conversation_unknown') ? 400 : 503).json(r);
  });
}

module.exports = { register, BODY_MAX, CALLER_WORDS };
