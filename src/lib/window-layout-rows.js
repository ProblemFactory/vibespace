// B-cfe6 (window-restore-hook): THE LAYOUT ROWS of the core window kinds — what a saved window state keeps beyond its
// geometry, and the window reopened on it. Each kind's own registration spreads its row (src/lib/app.js: files, editor;
// src/lib/file-viewer.js: viewer, hex-viewer; src/lib/browser-window.js: browser), so src/lib/layout.js holds no literal type branch
// for them. PURE (no DOM, no import), so a suite's window world registers the product's own rows.
//   capture(win) → the fields a saved state needs (a field left undefined is not saved) | null
//   restore(app, ws) → what the opener gives, truthy when it handled the saved state `ws`: it opens the window UNDER THE ROW's ID, and its
//   place goes in as it is made (row B-b8f0: layout.js layRow; no kind places its window itself) | false when the state is not its
//   own (layout.js then tries the generic openSpec replay)

// openFile is async (FileViewer.open): a frame stands for it, and it goes into that; its promise says when it is over
function fileViewRestore(app, ws) {
  if (!ws.filePath) return false;
  return app.openFile(ws.filePath, ws.fileName || ws.filePath.split('/').pop(), { hex: ws.type === 'hex-viewer', host: ws.openSpec?.host, syncId: ws.winId }) || true;
}

// B-cfe6 slice 2 (主开发 r6504): THE TWO CONVERSATION KINDS — a chat and a terminal window are saved and restored BY THEIR SESSION's
// IDENTITY, so their rows read the page's facts from a context layout.js hands them (this module stays PURE: no import, no DOM). Each
// is the release's own literal branch of captureState / restoreState, moved whole (src/lib/session-lifecycle.js spreads them):
//   capture(win, { session, sessions, legacyIdFor }) — the window's own session (app.sessions), the sidebar's list of every session,
//     the id door (agent-meta legacyIdFor)
//   restore(app, ws, { activeSessions, allSessions, liveSessionOf, letItGo, hostOf, savedWindowName, nameRead, collectStopped, placeholder }) —
//     the page's live and every-session lists, the one resolution (desktop-record liveSessionOf), whether that session let the entry's
//     thread go and runs another one now (desktop-record letItGo), the entry's host, its saved name, the name its window had (layout.js nameRead),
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
  return (app, ws, ctx = {}) => {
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
      const customName = app.sidebar?.getCustomName(alive.early?.fork ? alive : backendSessionId || alive.backendSessionId || alive.claudeSessionId);
      // the attach CARRIES the conversation id: the window's openSpec names it before the attach answers
      const winInfo = app.attachSession(alive.id, customName || (backendSessionId === named && ctx.nameRead?.(ws, alive)) || alive.name || ctx.savedWindowName(ws) || 'Session', alive.cwd, kind === 'chat'
        ? { syncId: ws.winId, mode: 'chat', backend: alive.backend || backend, machine: true, backendSessionId: alive.backendSessionId || alive.claudeSessionId || backendSessionId || undefined, ...(ctx.shownOf ? { shown: ctx.shownOf(ws) } : {}) }   // STAGE B: the restore's word (layout.js restoreCtx.shownOf)
        : { syncId: ws.winId, backend: alive.backend || backend, mode: alive.mode || 'terminal', machine: true, backendSessionId: alive.backendSessionId || alive.claudeSessionId || backendSessionId || undefined });
      // a terminal's split-pane editor reopened if it was active (Ctrl+G) — in ITS window, named by its session, once that one is attached; the window
      // is not brought to the front for it (row B-b8f0). Not attached yet: the hub says a pending edit again as the attach is answered
      if (kind === 'terminal' && ws.editorState && winInfo) setTimeout(() => { const s = app.sessions.get(winInfo.id); if (s) app._openExternalEditor(ws.editorState.filePath, ws.editorState.signalPath, s.sessionId); }, 500);
    } else if (backendSessionId) {
      // the session not alive (server / machine restarted) — opened view-only, so a person sees its history and can press Resume
      const cwd = ws.cwd || '';
      const customName = app.sidebar?.getCustomName(backendSessionId);
      const stoppedMatch = (ctx.allSessions || []).find((s) => (s.backendSessionId || s.sessionId) === backendSessionId && (s.backend || 'claude') === backend);
      if (stoppedMatch) {
        const rOpts = { backend, backendSessionId, hostId: ctx.hostOf(ws) || undefined };
        app.viewSession(stoppedMatch.sessionId, stoppedMatch.cwd, customName || ctx.nameRead?.(ws, stoppedMatch) || stoppedMatch.name || ctx.savedWindowName(ws) || 'Session', { ...rOpts, syncId: ws.winId });
        ctx.collectStopped(stoppedMatch.sessionId, stoppedMatch.cwd, customName || stoppedMatch.name || ctx.savedWindowName(ws) || 'Session', rOpts);
      } else if (ctx.hostOf(ws)) {
        // REMOTE session: /api/sessions is LOCAL discovery only, so a remote session can never stoppedMatch — restored view-only
        // from the openSpec identity (viewSession is host-capable and prefetches the transcript; audit 2.192.0)
        const rOpts = { backend, backendSessionId, hostId: ctx.hostOf(ws) }; // the recipe's host, else the entry's own (a born / carried name — r2)
        app.viewSession(backendSessionId, cwd, customName || ctx.nameRead?.(ws) || ctx.savedWindowName(ws) || 'Session', { ...rOpts, syncId: ws.winId });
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
    restore: (app, ws) => app.openFileExplorer(ws.explorerPath, { host: ws.explorerHost, syncId: ws.winId }) || true,
  }),
  // the file an editor edits, and the editor reopened on it (lane file-preview-mount: a view-door window restores as one)
  editor: Object.freeze({
    capture: (win) => (win._filePath ? { filePath: win._filePath, fileName: win._fileName } : null),
    restore: (app, ws) => (ws.filePath ? app.openEditor(ws.filePath, ws.fileName || ws.filePath.split('/').pop(), { host: ws.openSpec?.host, view: ws.openSpec?.action === 'openFile', syncId: ws.winId }) || true : false),
  }),
  // the file a viewer / a hex viewer shows, and the window reopened on it
  viewer: Object.freeze({ capture: (win) => (win._filePath ? { filePath: win._filePath, fileName: win._fileName } : null), restore: fileViewRestore }),
  'hex-viewer': Object.freeze({ capture: (win) => (win._filePath ? { filePath: win._filePath, fileName: win._fileName } : null), restore: fileViewRestore }),
  // the page a web view shows, and the web view reopened on it
  browser: Object.freeze({
    capture: (win) => (win._browserUrl ? { browserUrl: win._browserUrl } : null),
    restore: (app, ws) => (ws.browserUrl ? app.openBrowser(ws.browserUrl, { proxy: ws.openSpec?.proxy, syncId: ws.winId }) || true : false),
  }),
});
