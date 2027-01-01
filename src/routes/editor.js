/**
 * THE Ctrl+G EDITOR ROUTES — POST /api/editor/open (the `code` helper inside a session shell, vsst_ auth)
 * and POST /api/editor/signal (the client's save/close). MOVED VERBATIM out of server.js (lane
 * dc-seams-server, decoupling wave 2b, review rv-server-core M9: server.js is bootstrap + wiring);
 * the one added line is the late-boot remote-fs singleton crossing as a getter (server.js idiom).
 * auth.middleware still exempts /api/editor/open by path; the pending edit rides session-meta
 * `pendingEditor` (re-broadcast on terminal attach by ws-handler).
 */
const fs = require('fs');
const { sameToken } = require('../pairing-token'); // B-8dda: a vsst_ compare in constant time
const { agentTokenOf } = require('../window-standing.js');   // the one reader of the token a window's agent hands

function registerEditorRoutes(app, { activeSessions, wss, WS_OPEN, readSessionMeta, writeSessionMeta, getRemoteFs }) {
// Editor: open request from the `code` helper script (via HTTP, not terminal
// output). The caller lives INSIDE the session shell — no cookie exists there,
// so auth.middleware exempts this path and WE validate the per-session vsst_
// token instead (same trust model as /api/agent/*). Without this, enabling
// password auth silently broke Ctrl+G: the script's POST got 401 and claude
// sat on "Save and close editor to continue…" forever.
app.post('/api/editor/open', (req, res) => {
  const token = agentTokenOf(req, { body: false });
  let ok = false;
  if (token && token.startsWith('vsst_')) {
    for (const [, s] of activeSessions) { if (sameToken(token, s.agentToken)) { ok = true; break; } }
  }
  if (!ok && (app.locals.authEnabled || app.locals.guarded)) return res.status(401).json({ error: 'unauthorized (session token required)' });
  // row B-e978: with no sign-in the word was never asked, and this path is a door, before the gate's question of the name: a website's page could open an editor here on a file of its choice, and the
  // signal file it named was written when the person closed it. Without the word the name decides (src/own-names.js)
  if (!ok && app.locals.strangerName && app.locals.strangerName(req)) return res.status(403).json({ error: 'this VibeSpace has no sign-in on, and it was asked by a name a website could use', code: 'stranger_name' });
  const { file, signal, sessionId } = req.body;
  // Remote Ctrl+G (B-2de8): the POST came from the fake `code` helper running
  // ON THE HOST (over the reverse tunnel) — the tmpfile + signal file live
  // there. Resolve the session's host server-side and ship it in the
  // broadcast so the client editor reads/writes/signals the right machine.
  const editorHost = (sessionId && activeSessions.get(sessionId)?.host) || null;
  // Persist the pending edit on the session + its meta: the helper script
  // waits FOREVER on the signal file while claude shows "Save and close
  // editor to continue…" — a server restart + page reload (or pod recreation
  // for remote sessions, whose helper+claude survive on the host) otherwise
  // loses the only record of it and the session silently hangs mid-turn.
  // Cleared by /api/editor/signal; re-broadcast on terminal attach.
  let persisted = Promise.resolve(true);
  if (sessionId && activeSessions.has(sessionId)) {
    const s = activeSessions.get(sessionId);
    s._pendingEditor = { filePath: file, signalPath: signal, host: editorHost, at: Date.now() };
    try { if (s.sockName) persisted = Promise.resolve(writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), pendingEditor: s._pendingEditor }, { durable: true })); } catch {}   // round 2 (law B): the only record of an edit in flight — on disk before the editor opens
  }
  // Broadcast to all WebSocket clients — include sessionId so each client opens editor on the right window
  const msg = JSON.stringify({ type: 'editor-open', filePath: file, signalPath: signal, sessionId: sessionId || null, host: editorHost });
  const answer = () => {
    wss.clients.forEach(client => {
      if (client.readyState === WS_OPEN) {
        try { client.send(msg); } catch {}
      }
    });
    res.json({ success: true });
  };
  persisted.then(answer, answer);
});

// Editor: signal completion (called by client when user saves/closes editor)
app.post('/api/editor/signal', async (req, res) => {
  const { signalPath, filePath, content, host } = req.body;
  const remoteFs0 = getRemoteFs(); // server.js defines it after these routes register
  // lane device-act-audit: the person saved / closed the editor in their browser — the remote writes name their sign-in
  const remoteFs = remoteFs0 && typeof remoteFs0.as === 'function' ? remoteFs0.as(require('../device-audit.js').byOfReq(req)) : remoteFs0;
  // B-23e5 line 311's musts — 主开发 r2222 (5): THE TELLING gets the hub's bound for its ANSWER only (src/server/file-writes.js BOUND_MS):
  // told, or not told with why, within it; a telling still in flight at the bound is answered «not told yet — it may still arrive» and
  // goes on — never stopped (its late arrival, the editor-close below, is law B's on the page: a pane holding typing is never removed unasked)
  let answered = false, boundTimer = null;
  const answer = (status, body) => { if (answered) return; answered = true; res.status(status).json(body); };
  try {
    if (host && remoteFs) {
      boundTimer = setTimeout(() => answer(504, { error: 'not told yet — it may still arrive', code: 'telling_out' }), require('../server/file-writes').BOUND_MS);
      // remote Ctrl+G: the CLI polls the signal file ON ITS machine
      if (content !== undefined) await remoteFs.write(String(host), filePath, Buffer.from(content));
      await remoteFs.write(String(host), signalPath, Buffer.from('done'));
    } else {
      if (content !== undefined) fs.writeFileSync(filePath, content);
      fs.writeFileSync(signalPath, 'done');
    }
    // The edit is settled — drop the persisted pending-editor record so a
    // later restart/attach doesn't re-open a dead pane
    for (const [, s] of activeSessions) {
      if (s._pendingEditor?.signalPath === signalPath) {
        s._pendingEditor = null;
        try { if (s.sockName) writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), pendingEditor: null }); } catch {}
      }
    }
    // Broadcast editor-close to all clients so they remove the split pane
    const msg = JSON.stringify({ type: 'editor-close', filePath, signalPath });
    wss.clients.forEach(client => {
      if (client.readyState === WS_OPEN) { try { client.send(msg); } catch {} }
    });
    answer(200, { success: true });
  } catch (err) { answer(400, { error: err.message }); } finally { clearTimeout(boundTimer); }
});
}

module.exports = { registerEditorRoutes };
