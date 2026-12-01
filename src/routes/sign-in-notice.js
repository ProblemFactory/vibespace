'use strict';
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856; cure r6943) — the SIGN-IN NOTICE's doors (the engine: src/server/sign-in-notice.js):
//   POST /api/agent/sign-in-notice   THE HOOK's door — the conversation's own session token; the body is {tool, kind, file, act} (a kind,
//                                    a path word and read | name: the PreToolUse hook matched IN the hook, never a command's text);
//                                    answered AT ONCE {decision: 'pass' | 'deny', reason?, noticeId?}. Anything this door cannot judge
//                                    PASSES — a paired machine's conversation (unit 2), an error, a word holding a control character
//                                    (logged without the word, nothing filed): the notice never fails closed. A missing or unknown
//                                    token is refused 401 `unauthorized` by name, a body over BODY_MAX 413 — the hook passes on any
//                                    answer that is not a deny, so the step still runs.
//   POST /api/sign-in-notices/asks/:askId THE OWNER's door — the person on this page alone (personOnlyDoor: a bearer — vsst_ / jbt_ / an
//                                    automation key — is refused 403 credential_person_only by name); {answer: once | always | deny}.
//   DELETE /api/sign-in-notices/always/:kind?conversation=<id>   THE OWNER's TAKE BACK of an «Always» (Session Properties → What it
//                                    may use): the conversation leaves the door's grants row (the store's one writer); its next key
//                                    read is asked again. The person's alone, as the answer.
const { sameToken } = require('../pairing-token.js');
const { personOnlyDoor } = require('./account-tails.js');

const BODY_MAX = 4096;   // {tool, kind, file, act} is a few hundred bytes: the door's own bound, under the app's parser
// the control characters (both ranges), the direction marks and overrides, and the two line separators (r7031 (1)): a word holding
// one is never drawn or logged — the call passes, nothing is filed
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;

function register(app, { engine, activeSessions, log = () => { } }) {
  const GM = require('../grant-model.js');
  const tokenOf = (req) => String((req.headers && req.headers.authorization) || '').replace(/^Bearer\s+/i, '');
  /** the vsst_'s conversation → { conversationKey, conversationKeys (the grant model's one spelling), sessionKey (the For-you
   *  item's key), name, remote } — or null */
  function callerOf(req) {
    const token = tokenOf(req);
    if (!token.startsWith('vsst_')) return null;
    for (const [id, s] of activeSessions) {
      if (!s || !sameToken(token, s.agentToken)) continue;
      const cid = s.backendSessionId || s.claudeSessionId || null;
      const wid = s._webuiId || id;
      return { conversationKey: GM.conversationKeyOf(s, wid), conversationKeys: GM.conversationKeysOf(s, wid), sessionKey: cid ? `${s.backend || 'claude'}:${cid}` : null, name: s.name || s.webuiName || null, remote: !!(s._dialDeviceId || (s.host && s.host !== 'local')) };
    }
    return null;
  }
  /** a conversation id the page names → every key it answers to (a live one's webui key too) */
  function keysOfConversation(cid) {
    const c = String(cid || '');
    if (!c || c.length > 200 || CONTROL.test(c)) return [];
    for (const [id, s] of activeSessions) {
      if (!s) continue;
      const keys = GM.conversationKeysOf(s, s._webuiId || id);
      if (keys.includes(c)) return keys;
    }
    return [c];
  }
  app.post('/api/agent/sign-in-notice', (req, res) => {
    if (!tokenOf(req).startsWith('vsst_')) return res.status(401).json({ error: 'missing session token', code: 'unauthorized' });
    if (Number(req.headers && req.headers['content-length']) > BODY_MAX) return res.status(413).json({ error: 'the body is over the door\'s bound', code: 'body_too_large' });
    let c = null;
    try { c = callerOf(req); } catch { c = null; }
    if (!c) return res.status(401).json({ error: 'unknown session token', code: 'unauthorized' });
    let v = { decision: 'pass' };
    try {
      const b = (req.body && typeof req.body === 'object') ? req.body : {};
      const tool = String(b.tool || ''), file = String(b.file || ''), kind = String(b.kind || ''), act = String(b.act || '');
      if (CONTROL.test(tool) || CONTROL.test(file) || CONTROL.test(kind)) { log('[sign-in] a word holding a control character was asked — the step passes, nothing filed'); return res.json(v); }
      v = engine.verdict(c, { tool: tool.slice(0, 40), kind: kind.slice(0, 20), file: file.slice(0, 200), act: act === 'read' ? 'read' : 'name' });
    } catch (e) { log(`[sign-in] the verdict failed (${(e && e.message) || e}) — the step passes`); v = { decision: 'pass' }; }
    res.json(v);
  });
  app.post('/api/sign-in-notices/asks/:askId', (req, res) => {
    if (!personOnlyDoor(req, res)) return;
    const r = engine.answer(req.params.askId, String((req.body && req.body.answer) || ''), { by: 'owner' });
    res.status(r.ok ? 200 : (r.code === 'ask_unknown' || r.code === 'ask_restarted') ? 404 : r.code === 'bad_answer' ? 400 : 503).json(r);
  });
  app.delete('/api/sign-in-notices/always/:kind', (req, res) => {
    if (!personOnlyDoor(req, res)) return;
    const r = engine.revoke(String(req.params.kind || ''), keysOfConversation(req.query && req.query.conversation), { by: 'owner' });
    res.status(r.ok ? 200 : (r.code === 'kind_unknown' || r.code === 'conversation_unknown') ? 400 : 503).json(r);
  });
}

module.exports = { register, BODY_MAX };
