'use strict';
// WHO SETS A VALUE NOW, of one request (row B-6631) — ORCH: the one place where the author of a mark (src/set-by.js) is made, out of what came with the request. A door hands the request on and says nobody's name itself.
//   a token first: whoever hands one is not the page, whatever else came with it · the page of this very VibeSpace, or a browser that is signed in: the person, and which browser · anything else (a script where nobody signs in): not known
const { Auth } = require('../auth.js');
const WO = require('../write-origin.js');
const { sameToken } = require('../pairing-token.js');
const { viewerLabel } = require('../desktop-viewers.js');
const { authorOf } = require('../set-by.js');

/** `sessions`: the live ones (Map id → session) · `idOf(session)`: its conversation's own id → an author */
function ofReq(req, { sessions = null, idOf = () => null } = {}) {
  const h = (req && req.headers) || {}, head = /^Bearer\s+(\S+)/i.exec(String(h.authorization || ''));
  if (head && /^vsst_/.test(head[1])) { for (const [id, s] of sessions || []) if (s && sameToken(head[1], s.agentToken)) return authorOf({ kind: 'agent', id: idOf(s) || `webui:${id}`, name: s.name }); return authorOf({ kind: 'agent' }); }
  if (head && /^jbt_/.test(head[1])) return authorOf({ kind: 'agent' });
  if (WO.pressBearer(h)) return authorOf({ kind: 'key' });
  const handle = (() => { try { return Auth.signInHandle(req); } catch { return null; } })();
  const page = handle || WO.pageVerdict(h, WO.ownOriginOf(h, { encrypted: !!(req && req.socket && req.socket.encrypted) })).ok;
  return page ? authorOf({ kind: 'person', id: handle || 'local', name: h['user-agent'] ? viewerLabel(h['user-agent']).replace(' · ', ', ') : '' }) : authorOf(null);
}

module.exports = { ofReq };
