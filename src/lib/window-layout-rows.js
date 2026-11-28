// B-cfe6 (window-restore-hook): THE LAYOUT ROWS of the five stateless core window kinds — what a saved window state keeps beyond its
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

export const LAYOUT_ROWS = Object.freeze({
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
