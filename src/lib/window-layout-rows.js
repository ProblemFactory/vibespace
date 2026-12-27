// B-cfe6 (window-restore-hook): THE LAYOUT ROWS of the core window kinds — what a saved window state keeps beyond its
// geometry, and the window reopened on it. Each kind's own registration spreads its row (src/lib/app.js: files, editor;
// src/lib/file-viewer.js: viewer, hex-viewer; src/lib/browser-window.js: browser), so src/lib/layout.js holds no literal type branch
// for them. PURE (no DOM, no import), so a suite's window world registers the product's own rows.
//   capture(win) → the fields a saved state needs (a field left undefined is not saved) | null
//   restore(app, ws, place) → true when it handled the saved state `ws`: it opens the window and hands it to place(winInfo, ws), now or
//   once an async opener shows it | false when the state is not its own (layout.js then tries the generic openSpec replay)

// openFile is async (FileViewer.open): the window is placed once it appears — polled briefly and capped (a file deleted since the
// save would otherwise poll for ever)
function fileViewRestore(app, ws, place) {
  if (!ws.filePath) return false;
  const beforeIds = new Set(app.wm.windows.keys());
  // B-b35b: the restore's own open — made late, it yields a phone's window on show (file-viewer.js quietNow)
  app.openFile(ws.filePath, ws.fileName || ws.filePath.split('/').pop(), { hex: ws.type === 'hex-viewer', host: ws.openSpec?.host, restored: true });
  let checkAttempts = 0;
  const checkWin = () => {
    for (const [id, win] of app.wm.windows) {
      if (!beforeIds.has(id) && (win.type === 'viewer' || win.type === 'hex-viewer')) { place(win, ws); return; }
    }
    if (++checkAttempts < 50) setTimeout(checkWin, 100);
  };
  setTimeout(checkWin, 100);
  return true;
}

// B-cfe6 slice 2 (主开发 r6504): THE TWO CONVERSATION KINDS — a chat and a terminal window are saved and restored BY THEIR SESSION's
// IDENTITY, so their rows read the page's facts from a context layout.js hands them (this module stays PURE: no import, no DOM). Each
// is the release's own literal branch of captureState / restoreState, moved whole (src/lib/session-lifecycle.js spreads them):
//   capture(win, { session, sessions, legacyIdFor }) — the window's own session (app.sessions), the sidebar's list of every session,
//     the id door (agent-meta legacyIdFor)
//   restore(app, ws, place, { activeSessions, allSessions, liveSessionOf, letItGo, hostOf, savedWindowName, collectStopped, placeholder }) —
//     the page's live and every-session lists, the one resolution (desktop-record liveSessionOf), whether that session let the entry's
//     thread go and runs another one now (desktop-record letItGo), the entry's host, its saved name,
//     the stopped windows a restore collects, and the placeholder an entry nothing here can build becomes. It always handles it.
function conversationCapture(kind) {
  return (win, ctx = {}) => {
    // r6667: no default id door — a caller that hands none fails here (windowTypeCapture says it once and saves the window without
    // these fields), never saving another backend's id under the claude name by mistake
    const o = {}, termSession = ctx.session, legacyIdFor = ctx.legacyIdFor;
    // the window's session: its server id and, from the sidebar's list, its backend, its conversation id (never the webui id:
    // match.sessionId === match.webuiId before the CLI reports a real id — a bogus id makes every other client's rematch miss) and
    // its folder; a terminal also its overrides and its split-pane editor (Ctrl+G)
    if (termSession) {
      o.serverSessionId = termSession.sessionId;
      const match = (ctx.sessions || []).find((s) => s.webuiId === termSession.sessionId);
      if (match) {
        o.backend = match.backend || 'claude';
        o.backendSessionId = match.backendSessionId || (match.sessionId && match.sessionId !== match.webuiId ? match.sessionId : null);
        o.claudeSessionId = legacyIdFor(o.backend, o.backendSessionId);
        o.cwd = match.cwd || '';
      }
      if (kind === 'terminal') {
        if (termSession.overrides) o.terminalOverrides = termSession.overrides;
        if (win._editorState) o.editorState = win._editorState;
      }
    }
    // Identity fallback from openSpec: a window whose server session died (stale serverId, not in the list) would otherwise persist
    // with NO backendSessionId — the restore then can't rematch it after refresh
    if (!o.backendSessionId && win._openSpec?.backendSessionId) {
      o.backend = win._openSpec.backend || 'claude';
      o.backendSessionId = win._openSpec.backendSessionId;
      o.claudeSessionId = legacyIdFor(o.backend, o.backendSessionId);
      if (!o.cwd) o.cwd = win._openSpec.cwd || '';
    }
    // …and a window born for a KNOWN conversation (a resume — session-lifecycle createSession's `_conversation`) names it before
    // its create answers (lane layout-stopped-window: the resume-all's new windows were captured with no identity)
    if (!o.backendSessionId && win._conversation?.backendSessionId) {
      o.backend = win._conversation.backend || 'claude';
      o.backendSessionId = win._conversation.backendSessionId;
      o.claudeSessionId = legacyIdFor(o.backend, o.backendSessionId);
      if (!o.cwd) o.cwd = win._conversation.cwd || '';
      if (win._conversation.hostId && !win._openSpec) o.hostId = win._conversation.hostId; // its host WITH it (r2 — hostOf: a recipe names its own)
    }
    return o;
  };
}
function conversationRestore(kind) {
  return (app, ws, place, ctx = {}) => {
    const backend = ws.backend || ws.openSpec?.backend || 'claude';
    const bsid0 = ws.backendSessionId || ws.claudeSessionId || ws.openSpec?.backendSessionId;
    const named = kind === 'chat' ? (bsid0 && bsid0 !== ws.serverSessionId ? bsid0 : null) : bsid0;   // a chat never takes its server id for it
    // the conversation id, else the serverSessionId, else a NAMELESS entry's recipe (lane layout-stale-record-sync) — THE ONE
    // resolution every copy verdict reads too (desktop-record liveSessionOf, r9)
    const alive = ctx.liveSessionOf(ws, ctx.activeSessions);
    // 主开发 r15104 (b): a thread the session it attaches let go (a paired terminal's ended program) names this window no more — neither
    // its recipe nor its name; the session's own id, once known, does
    const backendSessionId = alive && ctx.letItGo(alive, named) ? null : named;
    if (alive) {
      const customName = app.sidebar?.getCustomName(backendSessionId || alive.backendSessionId || alive.claudeSessionId);
      // the attach CARRIES the conversation id: the window's openSpec names it before the attach answers
      const winInfo = app.attachSession(alive.id, customName || alive.name || ctx.savedWindowName(ws) || 'Session', alive.cwd, kind === 'chat'
        ? { mode: 'chat', backend: alive.backend || backend, machine: true, backendSessionId: alive.backendSessionId || alive.claudeSessionId || backendSessionId || undefined, ...(ctx.shownOf ? { shown: ctx.shownOf(ws) } : {}) }   // STAGE B: the restore's word (layout.js restoreCtx.shownOf)
        : { backend: alive.backend || backend, mode: alive.mode || 'terminal', machine: true, backendSessionId: alive.backendSessionId || alive.claudeSessionId || backendSessionId || undefined });
      place(winInfo, ws);
      // a terminal's split-pane editor reopened if it was active (Ctrl+G)
      if (kind === 'terminal' && ws.editorState && winInfo) {
        setTimeout(() => {
          app.wm.focusWindow(winInfo.id);
          app._openExternalEditor(ws.editorState.filePath, ws.editorState.signalPath);
        }, 500);
      }
    } else if (backendSessionId) {
      // the session not alive (server / machine restarted) — opened view-only, so a person sees its history and can press Resume
      const cwd = ws.cwd || '';
      const customName = app.sidebar?.getCustomName(backendSessionId);
      const stoppedMatch = (ctx.allSessions || []).find((s) => (s.backendSessionId || s.sessionId) === backendSessionId && (s.backend || 'claude') === backend);
      if (stoppedMatch) {
        const rOpts = { backend, backendSessionId, hostId: ctx.hostOf(ws) || undefined };
        const viewWin = app.viewSession(stoppedMatch.sessionId, stoppedMatch.cwd, customName || stoppedMatch.name || ctx.savedWindowName(ws) || 'Session', rOpts);
        if (viewWin) place(viewWin, ws);
        ctx.collectStopped(stoppedMatch.sessionId, stoppedMatch.cwd, customName || stoppedMatch.name || ctx.savedWindowName(ws) || 'Session', rOpts);
      } else if (ctx.hostOf(ws)) {
        // REMOTE session: /api/sessions is LOCAL discovery only, so a remote session can never stoppedMatch — restored view-only
        // from the openSpec identity (viewSession is host-capable and prefetches the transcript; audit 2.192.0)
        const rOpts = { backend, backendSessionId, hostId: ctx.hostOf(ws) }; // the recipe's host, else the entry's own (a born / carried name — r2)
        const viewWin = app.viewSession(backendSessionId, cwd, customName || ctx.savedWindowName(ws) || 'Session', rOpts);
        if (viewWin) place(viewWin, ws);
        ctx.collectStopped(backendSessionId, cwd, customName || ctx.savedWindowName(ws) || 'Session', rOpts);
      } else ctx.placeholder(ws); // UNBUILT IS NOT DROPPED (lane layout-stopped-window): no transcript here — a placeholder (a press resumes)
    } else ctx.placeholder(ws); // …nothing names its conversation (a nameless entry): a placeholder with its name
    return true;
  };
}

export const LAYOUT_ROWS = Object.freeze({
  // the conversation a terminal / a chat window shows (B-cfe6 slice 2), and the window reattached, viewed or held as a placeholder
  terminal: Object.freeze({ capture: conversationCapture('terminal'), restore: conversationRestore('terminal') }),
  chat: Object.freeze({ capture: conversationCapture('chat'), restore: conversationRestore('chat') }),
  // the folder an explorer shows (+ which host), and the explorer reopened on it
  files: Object.freeze({
    capture: (win) => (win._explorerPath ? { explorerPath: win._explorerPath, explorerHost: win._explorerHost || undefined } : null),
    restore: (app, ws, place) => { place(app.openFileExplorer(ws.explorerPath, { host: ws.explorerHost }), ws); return true; },
  }),
  // the file an editor edits, and the editor reopened on it (lane file-preview-mount: a view-door window restores as one)
  editor: Object.freeze({
    capture: (win) => (win._filePath ? { filePath: win._filePath, fileName: win._fileName } : null),
    restore: (app, ws, place) => { if (!ws.filePath) return false; const w = app.openEditor(ws.filePath, ws.fileName || ws.filePath.split('/').pop(), { host: ws.openSpec?.host, view: ws.openSpec?.action === 'openFile' }); if (w) place(w, ws); return true; },
  }),
  // the file a viewer / a hex viewer shows, and the window reopened on it
  viewer: Object.freeze({ capture: (win) => (win._filePath ? { filePath: win._filePath, fileName: win._fileName } : null), restore: fileViewRestore }),
  'hex-viewer': Object.freeze({ capture: (win) => (win._filePath ? { filePath: win._filePath, fileName: win._fileName } : null), restore: fileViewRestore }),
  // the page a web view shows, and the web view reopened on it
  browser: Object.freeze({
    capture: (win) => (win._browserUrl ? { browserUrl: win._browserUrl } : null),
    restore: (app, ws, place) => { if (!ws.browserUrl) return false; place(app.openBrowser(ws.browserUrl, { proxy: ws.openSpec?.proxy }), ws); return true; },
  }),
});
