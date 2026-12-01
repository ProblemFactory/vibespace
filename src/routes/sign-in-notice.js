'use strict';
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856) — the SIGN-IN NOTICE's two doors (the engine: src/server/sign-in-notice.js):
//   POST /api/agent/sign-in-notice   THE HOOK's door — the conversation's own session token; the body is {tool, kind, file} (a kind
//                                    and a path word: the PreToolUse hook matched IN the hook, never a command's text); answered AT
//                                    ONCE {decision: 'pass' | 'deny', reason?, noticeId?}. Anything this door cannot judge PASSES —
//                                    a paired machine's conversation (unit 2), an error: the notice never fails closed. A missing or
//                                    unknown token is refused 401 `unauthorized` by name (the other agent doors' words) — the hook
//                                    passes on any answer that is not a deny, so the step still runs.
//   POST /api/sign-in-notices/asks/:askId THE OWNER's door — the person on this page alone (personOnlyDoor: a bearer — vsst_ / jbt_ / an
//                                    automation key — is refused 403 credential_person_only by name); {answer: once | always | deny}.
const { sameToken } = require('../pairing-token.js');
const { personOnlyDoor } = require('./account-tails.js');

function register(app, { engine, activeSessions, log = () => { } }) {
  const tokenOf = (req) => String((req.headers && req.headers.authorization) || '').replace(/^Bearer\s+/i, '');
  /** the vsst_'s conversation → { sessionKey, name, remote } — or null */
  function callerOf(req) {
    const token = tokenOf(req);
    if (!token.startsWith('vsst_')) return null;
    for (const [, s] of activeSessions) {
      if (!s || !sameToken(token, s.agentToken)) continue;
      const cid = s.backendSessionId || s.claudeSessionId || null;
      return { sessionKey: cid ? `${s.backend || 'claude'}:${cid}` : null, name: s.name || s.webuiName || null, remote: !!(s._dialDeviceId || (s.host && s.host !== 'local')) };
    }
    return null;
  }
  app.post('/api/agent/sign-in-notice', (req, res) => {
    if (!tokenOf(req).startsWith('vsst_')) return res.status(401).json({ error: 'missing session token', code: 'unauthorized' });
    let c = null;
    try { c = callerOf(req); } catch { c = null; }
    if (!c) return res.status(401).json({ error: 'unknown session token', code: 'unauthorized' });
    let v = { decision: 'pass' };
    try {
      const b = (req.body && typeof req.body === 'object') ? req.body : {};
      v = engine.verdict(c, { tool: String(b.tool || '').slice(0, 40), kind: String(b.kind || '').slice(0, 20), file: String(b.file || '').slice(0, 200) });
    } catch (e) { log(`[sign-in] the verdict failed (${(e && e.message) || e}) — the step passes`); v = { decision: 'pass' }; }
    res.json(v);
  });
  app.post('/api/sign-in-notices/asks/:askId', (req, res) => {
    if (!personOnlyDoor(req, res)) return;
    const r = engine.answer(req.params.askId, String((req.body && req.body.answer) || ''), { by: 'owner' });
    res.status(r.ok ? 200 : r.code === 'ask_unknown' ? 404 : r.code === 'bad_answer' ? 400 : 503).json(r);
  });
}

module.exports = { register };
