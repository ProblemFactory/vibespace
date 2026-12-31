import { marked } from 'marked';
import { HexViewer } from './hex-viewer.js';
import { CodeEditor } from './code-editor.js';
import { ATTENDED_HEADERS } from './file-explorer-ops.js';   // B-23e5's remainder: the open's first call carries a person's press
import { formatSize, escHtml, showConfirmDialog, showInputDialog, showToast, uiScale } from './utils.js';
import { startPointerDrag } from './drag-feed.js'; // THE feed for every drag door (lane-drag-release verify r2 census)
import { hasDedicatedViewer, getViewerType, getFileIcon, urlViewerKind, parseDelimited } from './file-types.js';
import { FILE_ICONS, UI_ICONS } from './icons.js';
import { sanitizeHtml } from './safe-html.js';
import { mountMdImages } from './md-images.js'; // r5721: a Markdown file's pictures (here: by URL, none drawn from a disk)
import { mountDiagrams, diagramPicture } from './mermaid-render.js'; // lane chat-mermaid
import { renderDocxViewer, showDocxRefusal } from './docx-viewer.js';
import { viewerVerdict, refusalText } from './docx-viewer-model.js';
import { openWithVerdict } from '../office-open.js'; // §7.9: the viewer's "Open in LibreOffice" — the ONE open-with verdict names the app
import { init as initPptx } from 'pptx-preview';
import { t, tc } from './i18n.js';
import { num, stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { registerWindowType, registerOpenAction, svgIcon16 } from './window-types.js';
import { LAYOUT_ROWS } from './window-layout-rows.js';   // B-cfe6: the viewer's and the hex viewer's layout rows
import { fsErrorText } from './file-explorer-ops.js'; // verify-r2: a Files refusal in the reader's language
import { wireFileDownload } from './file-download.js'; // lane viewer-download: every file window's Download
import { writeFrame, hostAddress } from './frame-host.js'; // lane frame-host-preview: the .eml body's frame

/** The viewer types renderInto draws itself (its if-chain, one entry each —
 *  scripts/test-window-binding-model.mjs pins the two lists equal); any other
 *  type opens in the code editor. */
const URL_TEXT_MAX = 2 * 1024 * 1024; // a URL-sourced text preview reads at most 2 MB (the rest: Download)
export const RENDERED_VIEWERS = new Set(['archive', 'image', 'video', 'audio', 'pdf', 'eml', 'csv', 'xlsx', 'docx', 'pptx']);

class FileViewer {
  static async open(app, filePath, fileName, opts = {}) {
    const ext = fileName.split('.').pop().toLowerCase();
    const host = opts.host || '';
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    // An open that a record asked for (a page's start, a desktop's first visit) is made only after the awaits below, so LATE: its FRAME stands by then
    // (row B-b8f0, layout.js layRow), and the window made here is that frame with its content in it — it never takes the front, on a phone neither (B-b35b)

    // Check file info first (size, binary detection). B-23e5's remainder (r1396 / r1442 (B)): THE OPEN'S FIRST CALL carries a person's
    // press (opts.attended) — every viewer behind it (hex, HTML, the rendered ones, the editor) rides that one try; when the storage
    // refuses it (503) the press is SPENT: the window opens as at the release and its own reads go unmarked (the memory's words in it)
    let fileInfo = { size: 0, isBinary: false };
    try {
      const res = await fetch(`/api/file/info?path=${encodeURIComponent(filePath)}${hq}`, opts.attended ? { headers: ATTENDED_HEADERS } : undefined);
      fileInfo = await res.json();
      if (res.status === 503 && opts.attended) opts = { ...opts, attended: false };   // r1442 (B): the press is SPENT — the rest of this open goes unmarked (no second try)
    } catch {}

    // Restoration provenance (stage workspaces / layout replay): a window
    // opened from a DERIVED temp file (archive entry) records the recipe so a
    // replay can re-derive it when the temp file is gone (docs/design-
    // dynamic-desktop.md §4b — the zip-PDF case).
    const openSpec = { action: 'openFile', path: filePath, name: fileName, ...(host ? { host } : {}), ...(opts.via ? { via: opts.via } : {}), ...(opts.hex ? { hex: true } : {}) };   // row B-7d58: «Open as Hex» is part of what was opened, or the window comes back as a text
    // Remote files show a "<host>: " title prefix so it's clear they're not
    // local. open() is async — resolve the real host NAME (not the raw id).
    if (host) { try { await app._ensureHostNames?.(); } catch {} }
    const hostPfx = host ? ((app.hostName?.(host) || host) + ': ') : '';
    // the machine rename's follow (主开发 r11541 G5): a window titled with the machine's name is retitled at a rename (app._hostRenamed)
    const renamedTitle = (w, rest) => { if (host) w._onHostRenamed = (r) => { if (r.hostId === host) app.wm.setTitle(w.id, r.to + ': ' + rest); }; };

    // Force hex mode
    if (opts.hex) {
      const winInfo = app.wm.createWindow({ title: hostPfx + t('Hex: {name}', { name: fileName }), type: 'hex-viewer', syncId: opts.syncId, openSpec, intoChain: opts.intoChain, quiet: !!opts.quiet });
      renamedTitle(winInfo, t('Hex: {name}', { name: fileName }));
      winInfo._filePath = filePath; winInfo._fileName = fileName;
      new HexViewer(winInfo, filePath, fileInfo, host);
      return;
    }

    // Binary file without a dedicated viewer → hex viewer
    if (fileInfo.isBinary && !hasDedicatedViewer(ext)) {
      const winInfo = app.wm.createWindow({ title: hostPfx + t('Hex: {name}', { name: fileName }), type: 'hex-viewer', syncId: opts.syncId, openSpec, intoChain: opts.intoChain, quiet: !!opts.quiet });
      renamedTitle(winInfo, t('Hex: {name}', { name: fileName }));
      winInfo._filePath = filePath; winInfo._fileName = fileName;
      new HexViewer(winInfo, filePath, fileInfo, host);
      return;
    }

    const viewerType = getViewerType(ext);

    // Large file warning (only for text files opened in editor)
    if (!hasDedicatedViewer(ext) && fileInfo.size > 1024 * 1024) {
      const ok = await showConfirmDialog({ title: t('Large File'), message: t('This file is {size}. Opening may slow down the UI. Continue?', { size: formatSize(fileInfo.size) }), confirmText: t('Open') });
      if (!ok) return false;   // …a no of the person's: a frame that a record laid for it says so (layout.js _waits)
      if (opts.syncId && app.layoutManager?.personWants?.(opts.syncId) === false) opts = { ...opts, syncId: undefined };   // the yes is a person's: the frame a record laid for it comes to the front, or, closed meanwhile, a window of its own opens
    }

    // HTML: the CodeEditor through its VIEW door (lane file-preview-mount, userW inc-mvq7sdky-j0ed) — a page opened to be
    // looked at shows its preview first (the frame host's sandboxed frame), one press to its source; a `path:line` link
    // means the source at that line. Edit / the code-editor door (app.openEditor) opens the source.
    if (viewerType === 'html-editor') {
      const winInfo = app.wm.createWindow({ title: hostPfx + fileName, type: 'editor', syncId: opts.syncId, openSpec, intoChain: opts.intoChain, quiet: !!opts.quiet });
      renamedTitle(winInfo, fileName);
      winInfo._filePath = filePath; winInfo._fileName = fileName;
      new CodeEditor(winInfo, filePath, fileName, app, { host, line: opts.line, view: !opts.line, attended: !!opts.attended });   // B-23e5: the press rides through
      return;
    }

    // No dedicated viewer (renderInto would return false) ⇒ straight to the
    // editor. It used to create a throwaway 'viewer' window, render nothing and
    // close it — a window born INTO a chain (F2) must not flash a tab in and out.
    if (!RENDERED_VIEWERS.has(viewerType)) { app.openEditor(filePath, fileName, { ...opts, quiet: !!opts.quiet }); return; }

    const winInfo = app.wm.createWindow({ title: hostPfx + fileName, type: 'viewer', syncId: opts.syncId, openSpec, intoChain: opts.intoChain, quiet: !!opts.quiet });
    renamedTitle(winInfo, fileName);
    winInfo._filePath = filePath; winInfo._fileName = fileName;
    const container = document.createElement('div'); container.className = 'file-viewer';
    winInfo.content.appendChild(container);
    winInfo.onClose = () => { try { container._viewerCtl?.abort(); } catch {} };
    // Reload from disk (2.341.0): viewers render once and never look back —
    // a file rewritten while open (agent output, re-export) was unreachable
    // without closing the window. _bustTs defeats the browser memory cache on
    // media src URLs (no cache headers on /api/file/raw ⇒ same-URL img/video
    // can serve stale from memory cache).
    const btnReload = document.createElement('button');
    btnReload.className = 'file-tool-btn media-btn viewer-reload-btn';
    btnReload.textContent = '⟳'; btnReload.title = t('Reload from disk');
    // Download (lane viewer-download): the file on its machine's disk — seated in the viewer's own toolbar after
    // every render (Word: beside "Open in LibreOffice"), else floating beside the ⟳
    const btnDownload = wireFileDownload(winInfo, { path: filePath, host });
    btnReload.onclick = async () => {
      // B-23e5's remainder (r1442): a PRESS — its first call is the file's info, marked: an answer forgives a remembered path (the re-render's
      // own reads are asked); a storage refusal says its words and leaves the view as it was (one press, one try)
      const chk = await fetch(`/api/file/info?path=${encodeURIComponent(filePath)}${host ? '&host=' + encodeURIComponent(host) : ''}`, { headers: ATTENDED_HEADERS }).then((r) => (r.status === 503 ? r.json().catch(() => ({})) : null), () => null);
      if (chk) { showToast(t('{name} was not reloaded — {why}; the view shows it as before', { name: fileName, why: chk.error ? fsErrorText(chk) : t('Error') }), { type: 'error' }); return; }   // a failed act: typed error (test-desktop-small LAW 2); r1733 (6): the view stayed
      container._bustTs = Date.now();
      container.innerHTML = '';
      await FileViewer.renderInto(container, filePath, fileName, app, host);
      FileViewer._seatDownload(container, btnDownload, winInfo.content);
    };
    winInfo.content.appendChild(btnReload);
    const rendered = await FileViewer.renderInto(container, filePath, fileName, app, host);
    FileViewer._seatDownload(container, btnDownload, winInfo.content);
    if (!rendered) {
      // No dedicated viewer — open in code editor
      app.openEditor(filePath, fileName, opts);
      app.wm.closeWindow(winInfo.id);
    }
  }

  /** lane outbox-attachment-preview: a `viewer` window over a file served BY URL (`app.openFile({rawUrl, fileName,
   *  title})` — a draft's / a message's attachment): titled by the file's name, its Download = the URL itself, replayed
   *  by URL (a closed draft's URL answers 404 ⇒ the window says its files are gone, never a blank). */
  static async openUrl(app, { rawUrl, fileName, title = '', mime = '', syncId, quiet = false } = {}) {
    const name = String(fileName || 'attachment');
    const openSpec = { action: 'openFile', rawUrl, name, ...(title ? { title } : {}), ...(mime ? { mime } : {}) };
    const winInfo = app.wm.createWindow({ title: title || name, type: 'viewer', syncId, openSpec, quiet: !!quiet });
    winInfo._fileName = name; winInfo._rawUrl = rawUrl;
    const container = document.createElement('div'); container.className = 'file-viewer';
    winInfo.content.appendChild(container);
    winInfo.onClose = () => { try { container._viewerCtl?.abort(); } catch {} };
    const dl = document.createElement('a');
    dl.className = 'file-tool-btn media-btn file-download-btn'; dl.href = rawUrl; dl.setAttribute('download', name);
    dl.innerHTML = UI_ICONS.download; dl.title = t('Download'); dl.setAttribute('aria-label', t('Download'));
    await FileViewer.renderInto(container, '', name, app, '', { rawUrl, mime });
    FileViewer._seatDownload(container, dl, winInfo.content);
    return winInfo;
  }

  /** lane chat-mermaid: 「放大」 — a diagram at full size in a `viewer` window, the image viewer's zoom + pan over the
   *  picture as an IMAGE (an <img> of the sanitized SVG: it runs nothing, fetches nothing). Drawn from its SOURCE: the
   *  openSpec carries the text, so a reload / another client re-draws it through the one sanitizing door; a theme change
   *  re-draws it. */
  static async openDiagram(app, { code, title = '', syncId, quiet = false } = {}) {
    const src = String(code ?? '');
    const openSpec = { action: 'openDiagram', code: src, ...(title ? { title } : {}) };
    const winInfo = app.wm.createWindow({ title: title || t('Diagram'), type: 'viewer', syncId, openSpec, quiet: !!quiet });
    const container = document.createElement('div'); container.className = 'file-viewer file-viewer-diagram';
    winInfo.content.appendChild(container);
    const ctl = container._viewerCtl = new AbortController();
    winInfo.onClose = () => { try { ctl.abort(); } catch {} };
    let url = '';
    ctl.signal.addEventListener('abort', () => { if (url) URL.revokeObjectURL(url); }, { once: true });
    const paint = async () => {
      const pic = await diagramPicture(src, container);
      if (ctl.signal.aborted) { if (pic.ok) URL.revokeObjectURL(pic.url); return; }
      if (url) URL.revokeObjectURL(url);
      url = pic.ok ? pic.url : '';
      container.textContent = '';
      if (!pic.ok) { const d = document.createElement('div'); d.className = 'empty-hint'; d.textContent = t('Rendering failed') + (pic.message ? ' — ' + pic.message : ''); container.appendChild(d); return; }
      FileViewer._renderImage(container, '', '', url);
    };
    window.addEventListener('theme-colors-changed', () => requestAnimationFrame(() => { paint(); }), { signal: ctl.signal });
    await paint();
    return winInfo;
  }

  /** The window's Download into the toolbar its viewer drew (Word: right after "Open in LibreOffice", else before
   *  the page count), or floating beside the ⟳ when the viewer has no toolbar (PDF, video, an error pane). */
  static _seatDownload(container, btn, floatHost) {
    const bar = container.querySelector('.docx-toolbar, .media-toolbar, .archive-toolbar');
    btn.classList.toggle('viewer-download-float', !bar);
    if (!bar) { floatHost.appendChild(btn); return; }
    const office = bar.querySelector('.docx-tool-office'), pages = bar.querySelector('.docx-pages');
    if (office) office.after(btn); else if (pages) bar.insertBefore(btn, pages); else bar.appendChild(btn);
  }

  /**
   * Render a file into a container element. Used by both the file viewer window
   * and the file explorer preview panel. Returns true if rendered, false if
   * no dedicated viewer exists for this file type.
   */
  static async renderInto(container, filePath, fileName, app = null, host = '', opts = {}) {
    // Per-render lifecycle: document-level listeners (image pan, PPTX keyboard
    // nav) and observers register against this signal. Re-rendering into the
    // same container (explorer preview panel) aborts the previous render's
    // listeners; window close aborts the last one (openFile onClose). Without
    // this, every image/PPTX ever viewed left permanent document listeners.
    if (container._viewerCtl) { try { container._viewerCtl.abort(); } catch {} }
    const ctl = container._viewerCtl = new AbortController();
    const ext = (fileName || filePath.split('/').pop()).split('.').pop().toLowerCase();
    const viewerType = getViewerType(ext);
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const rawUrl = `/api/file/raw?path=${encodeURIComponent(filePath)}${hq}${container._bustTs ? '&_r=' + container._bustTs : ''}`;

    try {
      if (opts.rawUrl) return await FileViewer._renderUrl(container, fileName, opts, ctl); // a URL source (an attachment): its own door
      if (viewerType === 'archive') {
        await FileViewer._renderArchive(container, filePath, app, host);
      } else if (viewerType === 'image') {
        FileViewer._renderImage(container, filePath, host);
      } else if (viewerType === 'video') {
        FileViewer._renderVideo(container, filePath, host);
      } else if (viewerType === 'audio') {
        FileViewer._renderAudio(container, filePath, fileName, host);
      } else if (viewerType === 'pdf') {
        FileViewer._renderPdf(container, filePath, host);
      } else if (viewerType === 'eml') {
        await FileViewer._renderEml(container, filePath, host);
      } else if (viewerType === 'csv') {
        FileViewer._renderCsv(container, filePath, ext, host);
      } else if (viewerType === 'xlsx') {
        const res = await fetch(`/api/file/excel?path=${encodeURIComponent(filePath)}${hq}`);
        const data = await res.json();
        if (data.error) throw new Error(fsErrorText(data));
        // Sheet tabs + table viewer
        const viewer = document.createElement('div'); viewer.className = 'sheet-viewer';
        const tableWrap = document.createElement('div'); tableWrap.className = 'sheet-table-wrap';
        // lane file-preview-mount r2: a cut the server made (src/safe-fs-worker.js xlsxSheets — rows, columns, a long cell's
        // text a sheet; sheets a workbook) is SAID above the table, in the reader's language
        const lim = data.limits || {}, cutNote = document.createElement('div'); cutNote.className = 'csv-status sheet-cut';
        const sayCut = (sheet) => {
          const c = sheet.cut || {}, parts = [];
          if (c.rows) parts.push(t('the first {n} rows', { n: lim.rows }));
          if (c.cols) parts.push(t('the first {n} columns', { n: lim.cols }));
          if (data.truncated?.sheets) parts.push(t('the first {n} of {total} sheets', { n: data.sheets.length, total: data.sheets.length + data.truncated.sheets }));
          if (c.cells) parts.push(t('the first {n} characters of a long cell', { n: lim.cell }));
          cutNote.textContent = parts.length ? t('Showing part of this workbook: {list}', { list: parts.join(' · ') }) : '';
          cutNote.style.display = parts.length ? '' : 'none';
        };
        viewer.appendChild(cutNote);
        const renderSheet = (sheet) => {
          sayCut(sheet);
          tableWrap.innerHTML = '';
          const table = document.createElement('table'); table.className = 'file-viewer-table';
          const tbody = document.createElement('tbody');
          (sheet.data || []).slice(0, 5000).forEach((row, ri) => {
            const tr = document.createElement('tr');
            (row || []).forEach(c => { const td = document.createElement(ri === 0 ? 'th' : 'td'); td.textContent = c ?? ''; tr.appendChild(td); });
            tbody.appendChild(tr);
          });
          table.appendChild(tbody); tableWrap.appendChild(table);
        };
        if (data.sheets.length > 1) {
          const tabs = document.createElement('div');
          tabs.className = 'sheet-tabs';
          data.sheets.forEach((sheet, i) => {
            const tab = document.createElement('div');
            tab.className = 'sheet-tab';
            tab.textContent = sheet.name;
            tab.onclick = () => {
              tabs.querySelectorAll('.sheet-tab').forEach(t => t.classList.remove('active'));
              tab.classList.add('active');
              renderSheet(sheet);
            };
            if (i === 0) tab.classList.add('active');
            tabs.appendChild(tab);
          });
          viewer.append(tableWrap, tabs);
        } else {
          viewer.appendChild(tableWrap);
        }
        renderSheet(data.sheets[0]);
        container.appendChild(viewer);
      } else if (viewerType === 'docx') {
        // Word documents (src/lib/docx-viewer.js; decisions in the PURE
        // docx-viewer-model.js). A legacy binary .doc is refused BY NAME before
        // any fetch — docx-preview reads Office Open XML only, and the old path
        // ended in JSZip's "Can't find end of central directory".
        const verdict = viewerVerdict(ext);
        if (verdict.kind === 'refuse') showDocxRefusal(container, refusalText(verdict.code, t));
        else await renderDocxViewer(container, rawUrl, { signal: ctl.signal, office: FileViewer._officeOpener(app, filePath, host) });
      } else if (viewerType === 'pptx') {
        FileViewer._renderPptx(container, filePath, rawUrl);
      } else {
        return false; // no dedicated viewer
      }
      return true;
    } catch (err) {
      // a render superseded mid-flight (window closed, the explorer preview
      // moved on) must not paint its error over the render that replaced it
      if (ctl.signal.aborted) return true;
      container.innerHTML = `<div class="empty-hint" style="color:var(--red)">${escHtml(t('Error: {msg}', { msg: err.message }))}</div>`;
      return true; // error shown, don't fall through to editor
    }
  }

  /**
   * §7.9 (docs/design-desktop-apps.zh.md) the Word viewer's "Open in LibreOffice" → { file, open(anchor) } | null
   * (no button: no door on this page, or a path the verdict refuses — never a string LibreOffice cannot be handed).
   * The app is the office-open VERDICT's (`catalogId` — the file's own module: Writer for .docx), never a hard-coded
   * exec; `file` = the REAL path on the file's machine (the window's `filePath`, never its host-labelled title);
   * `host` = the FILE's machine — the app runs where the file is. LibreOffice absent there ⇒ the explorer row's plain
   * sentence + "Install LibreOffice on <machine>…" under the button (app.officeOfferAt — never a greyed button);
   * otherwise THE DOOR (app.openWithDesktopApp), which says its own refusals. A throw is a toast, never silent.
   */
  static _officeOpener(app, filePath, host = '') {
    if (!app || typeof app.openWithDesktopApp !== 'function') return null;
    const h = host && host !== 'local' ? host : null;
    const v = openWithVerdict({ file: filePath, machine: { hostId: h, fileHost: h } });
    if (!v.ok) return null;
    return {
      file: v.label,
      open: async (anchor) => {
        try {
          if (await app.officeOfferAt?.(anchor, { host: h, file: v.file })) return null;
          return await app.openWithDesktopApp({ catalogId: v.catalogId, file: v.file, host: h });
        } catch (e) {
          showToast(t('Could not open the document in LibreOffice') + (e && e.message ? ': ' + e.message : ''), { type: 'error' });
          return null;
        }
      },
    };
  }

  // ── Image viewer with zoom controls ──
  // Archive contents viewer: entry list + filter + Extract All. Clicking a file
  // entry extracts just that entry to a temp file and opens it through the
  // normal viewer pipeline (editor / image / pdf / ...).
  /** lane outbox-attachment-preview: a file served BY URL (peer bytes, no path): fetched ONCE and drawn from its bytes —
   *  a blob: URL for a picture / media / PDF / Word / slides, text for markdown (through THE one sanitizer), CSV and
   *  code; HTML / SVG / XML read as TEXT (urlViewerKind), never rendered in our origin. A gone URL (404 / 410) says
   *  so; a type that needs a real path says "Download". */
  static async _renderUrl(container, fileName, { rawUrl, mime = '' }, ctl) {
    const kind = urlViewerKind(fileName, mime);
    const note = (s) => { const d = document.createElement('div'); d.className = 'empty-hint file-viewer-url-note'; d.textContent = s; container.appendChild(d); return true; };
    if (kind === 'none') return note(t('No preview for this type here — Download'));
    const res = await fetch(rawUrl, { signal: ctl.signal });
    if (res.status === 404 || res.status === 410) return note(/^\/api\/channels\/outbox\//.test(rawUrl) ? t('This draft’s files are gone') : t('This file is no longer kept'));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = await res.arrayBuffer();
    if (ctl.signal.aborted) return true;
    if (kind === 'text' || kind === 'markdown' || kind === 'csv') {
      if (new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 8192)).includes(0)) return note(t('No preview for this type here — Download'));
      const text = new TextDecoder().decode(bytes.byteLength > URL_TEXT_MAX ? bytes.slice(0, URL_TEXT_MAX) : bytes);
      if (kind === 'markdown') {
        const body = document.createElement('div'); body.className = 'markdown-preview file-viewer-md';
        // an attachment's markdown is PEER text: THE one sanitizer; served by URL, it has no machine and no folder, so no picture
        // on a disk is drawn — each says so in place (r5721); a remote / data: picture keeps the release's road
        mountMdImages(body, sanitizeHtml(marked.parse(text)), { local: false, t });
        for (const a of body.querySelectorAll('a[href]')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        mountDiagrams(body); // lane chat-mermaid: a ```mermaid fence draws (THE one diagram door)
        container.appendChild(body);
      } else if (kind === 'csv') {
        const wrap = document.createElement('div'); wrap.className = 'sheet-table-wrap';
        const table = document.createElement('table'); table.className = 'file-viewer-table';
        const tbody = document.createElement('tbody');
        parseDelimited(text, /\.tsv$/i.test(fileName) ? '\t' : ',').forEach((row, ri) => {
          const tr = document.createElement('tr');
          row.forEach((c) => { const td = document.createElement(ri === 0 ? 'th' : 'td'); td.textContent = c; tr.appendChild(td); });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody); wrap.appendChild(table); container.appendChild(wrap);
      } else { const pre = document.createElement('pre'); pre.className = 'file-viewer-text'; pre.textContent = text; container.appendChild(pre); }
      return true;
    }
    const type = kind === 'pdf' ? 'application/pdf' : (/^(image|video|audio)\//.test(mime) ? mime : '');
    const src = URL.createObjectURL(new Blob([bytes], type ? { type } : {}));
    ctl.signal.addEventListener('abort', () => URL.revokeObjectURL(src), { once: true });
    if (kind === 'image') FileViewer._renderImage(container, '', '', src);
    else if (kind === 'video') FileViewer._renderVideo(container, '', '', src);
    else if (kind === 'audio') FileViewer._renderAudio(container, '', fileName, '', src);
    else if (kind === 'pdf') FileViewer._renderPdf(container, '', '', src);
    else if (kind === 'docx') {
      const verdict = viewerVerdict(fileName.split('.').pop().toLowerCase());
      if (verdict.kind === 'refuse') showDocxRefusal(container, refusalText(verdict.code, t));
      else await renderDocxViewer(container, src, { signal: ctl.signal, office: null });
    } else if (kind === 'pptx') await FileViewer._renderPptx(container, '', src);
    return true;
  }

  static async _renderArchive(container, filePath, app, host = '') {
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const res = await fetch(`/api/archive/list?path=${encodeURIComponent(filePath)}${hq}`);
    const data = await res.json().catch(() => ({}));
    container.innerHTML = '';
    const root = document.createElement('div'); root.className = 'archive-viewer';
    if (!res.ok || data.error) {
      const err = document.createElement('div'); err.className = 'archive-empty';
      err.textContent = t('Cannot read archive: {msg}', { msg: (data.error && fsErrorText(data)) || t('unknown error') });
      root.appendChild(err);
      container.appendChild(root);
      return;
    }
    const entries = data.entries || [];
    const files = entries.filter(e => !e.isDirectory);
    const totalSize = files.reduce((a, e) => a + (e.size || 0), 0);

    const toolbar = document.createElement('div'); toolbar.className = 'archive-toolbar';
    const summary = document.createElement('span');
    let summaryText = t('{n} files', { n: files.length });
    if (entries.length > files.length) summaryText += t(', {n} folders', { n: entries.length - files.length });
    summaryText += ' \u00b7 ' + t('{size} uncompressed', { size: formatSize(totalSize) });
    if (data.truncated) summaryText += ' \u00b7 ' + t('list truncated');
    summary.textContent = summaryText;
    const filter = document.createElement('input');
    filter.placeholder = t('Filter\u2026'); filter.type = 'text';
    const extractBtn = document.createElement('button'); extractBtn.className = 'archive-extract-btn'; extractBtn.textContent = t('Extract All\u2026');
    toolbar.append(summary, filter, extractBtn);

    const list = document.createElement('div'); list.className = 'archive-list';
    const renderList = (q) => {
      list.innerHTML = '';
      const needle = (q || '').toLowerCase();
      let shown = 0;
      for (const e of entries) {
        if (needle && !e.name.toLowerCase().includes(needle)) continue;
        if (++shown > 3000) break;
        const row = document.createElement('div');
        row.className = 'archive-entry' + (e.isDirectory ? '' : ' is-file');
        const depth = (e.name.replace(/\/$/, '').match(/\//g) || []).length;
        row.style.paddingLeft = (12 + depth * 16) + 'px';
        const icon = document.createElement('span'); icon.className = 'ae-icon';
        icon.innerHTML = e.isDirectory ? FILE_ICONS.folder : getFileIcon(e.name);
        const name = document.createElement('span'); name.className = 'ae-name';
        name.textContent = e.name.replace(/\/$/, '').split('/').pop();
        name.title = e.name;
        const size = document.createElement('span'); size.className = 'ae-size';
        size.textContent = e.isDirectory ? '' : formatSize(e.size);
        row.append(icon, name, size);
        if (!e.isDirectory && app) {
          row.onclick = async () => {
            row.style.opacity = '0.5';
            try {
              const r = await fetch('/api/archive/extract-entry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: filePath, entry: e.name, ...(host ? { host } : {}) }) });
              const d = await r.json().catch(() => ({}));
              if (!r.ok) { showToast(t('Open failed: {msg}', { msg: (d.error && fsErrorText(d)) || '' }), { type: 'error' }); return; }
              app.openFile(d.path, e.name.split('/').pop(), { via: { kind: 'archive-entry', archive: filePath, entry: e.name }, ...(host ? { host } : {}), attended: true });   // B-23e5: an archive's entry pressed
            } finally { row.style.opacity = ''; }
          };
        }
        list.appendChild(row);
      }
      if (!shown) {
        const empty = document.createElement('div'); empty.className = 'archive-empty';
        empty.textContent = needle ? t('No matching entries') : t('Empty archive');
        list.appendChild(empty);
      }
    };
    renderList('');
    filter.addEventListener('input', () => renderList(filter.value));

    extractBtn.onclick = async () => {
      const base = filePath.split('/').pop().replace(/\.(zip|tar\.gz|tar\.bz2|tar\.xz|tar|tgz|tbz2|txz|gz|bz2|xz)$/i, '');
      const parent = filePath.substring(0, filePath.lastIndexOf('/'));
      const d = await showInputDialog({ title: t('Extract All'), label: t('Destination folder'), value: parent + '/' + base, confirmText: t('Extract') });
      if (!d || !d.trim()) return;
      showToast(t('Extracting\u2026'));
      const r = await fetch('/api/archive/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: filePath, dest: d.trim(), overwrite: false, ...(host ? { host } : {}) }) }).catch(() => null);
      const dd = await r?.json().catch(() => ({}));
      if (!r?.ok) showToast(t('Extract failed: {msg}', { msg: (dd?.error && fsErrorText(dd)) || '' }), { type: 'error' });
      else showToast(t('Extracted to {name}', { name: d.trim() }));
    };

    root.append(toolbar, list);
    container.appendChild(root);
  }

  static _renderImage(container, filePath, host = '', src = '') {
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const mediaViewer = document.createElement('div');
    mediaViewer.className = 'media-viewer';

    // Toolbar with zoom controls
    const toolbar = document.createElement('div');
    toolbar.className = 'media-toolbar';

    let zoom = 100;
    const zoomLabel = document.createElement('span');
    zoomLabel.className = 'media-zoom-label';
    zoomLabel.textContent = '100%';

    const btnFit = FileViewer._mediaBtn(t('Fit'));
    const btnZoomOut = FileViewer._mediaBtn('-');
    const btnZoomIn = FileViewer._mediaBtn('+');
    const btnActual = FileViewer._mediaBtn('1:1');

    const imgWrap = document.createElement('div');
    imgWrap.className = 'media-content';

    const img = document.createElement('img');
    img.src = src || `/api/file/raw?path=${encodeURIComponent(filePath)}${hq}${container._bustTs ? '&_r=' + container._bustTs : ''}`;
    img.className = 'media-image';
    img.draggable = false;
    // B-a1c5 (主开发 r11053): a picture that could not be loaded SAYS so, in the product's words (a cut transfer is destroyed by the hub)
    // r10878 (3) N5: a picture of a FILE that could not be shown asks WHY (its file's info, as md-images asks its head): a file simply
    // gone is said «not found», never a cut (a picture with no file — an address — keeps its line)
    img.addEventListener('error', async () => {
      let gone = false;
      if (filePath) { try { const r = await fetch(`/api/file/info?path=${encodeURIComponent(filePath)}${hq}`); if (!r.ok) { const d = await r.json().catch(() => ({})); gone = r.status === 404 || d.code === 'file_not_there'; } } catch { } }
      FileViewer._sayNotLoaded(imgWrap, gone ? t('This picture was not found: its file is no longer there.') : t('This picture could not be shown: its transfer was cut, or this browser cannot read it. Open it again to try once more.'));
    }, { once: true });

    const applyZoom = () => {
      zoomLabel.textContent = zoom + '%';
      img.style.transform = `scale(${zoom / 100})`;
      img.style.transformOrigin = 'center center';
    };

    btnZoomIn.onclick = () => { zoom = Math.min(500, zoom + 25); applyZoom(); };
    btnZoomOut.onclick = () => { zoom = Math.max(10, zoom - 25); applyZoom(); };
    btnActual.onclick = () => { zoom = 100; img.style.maxWidth = 'none'; img.style.maxHeight = 'none'; applyZoom(); };
    btnFit.onclick = () => { zoom = 100; img.style.maxWidth = '100%'; img.style.maxHeight = '100%'; applyZoom(); };

    // Mouse wheel zoom
    imgWrap.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 25 : -25;
      zoom = Math.max(10, Math.min(500, zoom + delta));
      applyZoom();
    }, { passive: false });

    // Drag to pan
    let panX = 0, panY = 0, dragging = false, startX, startY;
    imgWrap.style.overflow = 'hidden';
    const applyPan = () => { img.style.translate = `${panX}px ${panY}px`; };
    const panSignal = container?._viewerCtl?.signal;
    // THE DOOR (verify r2 census): a pointer press captured on the picture; the one feed ends the pan on every end kind
    imgWrap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false || dragging) return;
      dragging = true; startX = e.clientX - panX; startY = e.clientY - panY;
      imgWrap.style.cursor = 'grabbing';
      startPointerDrag(imgWrap, e, { onMove: (ev) => { panX = ev.clientX - startX; panY = ev.clientY - startY; applyPan(); }, onEnd: () => { dragging = false; imgWrap.style.cursor = 'grab'; }, signal: panSignal });
    });
    imgWrap.addEventListener('mousedown', (e) => { if (e.button === 0) e.preventDefault(); }); // the compat press: no image drag, no selection
    imgWrap.style.cursor = 'grab';

    // Reset pan on fit
    const origFit = btnFit.onclick;
    btnFit.onclick = () => { panX = 0; panY = 0; applyPan(); origFit(); };

    toolbar.append(btnFit, btnZoomOut, zoomLabel, btnZoomIn, btnActual);
    imgWrap.appendChild(img);
    mediaViewer.append(toolbar, imgWrap);
    container.appendChild(mediaViewer);
  }

  // ── Video viewer with native controls ──
  static _renderVideo(container, filePath, host = '', src = '') {
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const mediaViewer = document.createElement('div');
    mediaViewer.className = 'media-viewer';

    const videoWrap = document.createElement('div');
    videoWrap.className = 'media-content';

    const video = document.createElement('video');
    video.src = src || `/api/file/raw?path=${encodeURIComponent(filePath)}${hq}${container._bustTs ? '&_r=' + container._bustTs : ''}`;
    video.controls = true;
    video.className = 'media-video';
    video.preload = 'metadata';
    FileViewer._sayCut(video, videoWrap);   // B-a1c5

    videoWrap.appendChild(video);
    mediaViewer.appendChild(videoWrap);
    container.appendChild(mediaViewer);
  }

  // ── Audio viewer with native controls ──
  static _renderAudio(container, filePath, fileName, host = '', src = '') {
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const mediaViewer = document.createElement('div');
    mediaViewer.className = 'media-viewer media-viewer-audio';

    const label = document.createElement('div');
    label.className = 'media-audio-label';
    label.textContent = fileName;

    const audio = document.createElement('audio');
    audio.src = src || `/api/file/raw?path=${encodeURIComponent(filePath)}${hq}${container._bustTs ? '&_r=' + container._bustTs : ''}`;
    audio.controls = true;
    audio.className = 'media-audio';
    audio.preload = 'metadata';
    FileViewer._sayCut(audio, mediaViewer);   // B-a1c5

    mediaViewer.append(label, audio);
    container.appendChild(mediaViewer);
  }

  // ── PDF viewer via iframe/embed ──
  // ── .eml email viewer (2.134.0, Gmail mounts) — dependency-free MIME parse
  // (src/lib/eml.js) → header card + text/html toggle + attachment downloads.
  // The HTML part renders in a sandboxed iframe NAVIGATED to the hub's frame
  // host (lane frame-host-preview: `kind=eml` — NOTHING of the mail runs: the
  // host's own line alone, by its response's nonce; no network; remote
  // pictures only after "Show pictures", the mail frame's rule). A srcdoc
  // frame ran under the APP page's policy instead.
  static async _renderEml(container, filePath, host = '') {
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const { parseEml } = await import('./eml.js');
    const res = await fetch(`/api/file/raw?path=${encodeURIComponent(filePath)}${hq}`);
    if (!res.ok) throw new Error('failed to read file');
    const mail = parseEml(new Uint8Array(await res.arrayBuffer()));
    const wrap = document.createElement('div');
    wrap.className = 'eml-viewer';
    const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const h = mail.headers;
    wrap.innerHTML = `
      <div class="eml-head">
        <div class="eml-subject">${esc(h.subject) || esc(t('(no subject)'))}</div>
        <div class="eml-meta">
          ${h.from ? `<div><span class="eml-k">${esc(t('From'))}</span>${esc(h.from)}</div>` : ''}
          ${h.to ? `<div><span class="eml-k">${esc(t('To'))}</span>${esc(h.to)}</div>` : ''}
          ${h.cc ? `<div><span class="eml-k">${esc(t('Cc'))}</span>${esc(h.cc)}</div>` : ''}
          ${h.date ? `<div><span class="eml-k">${esc(tc('eml', 'Date'))}</span>${esc(Number.isFinite(Date.parse(h.date)) ? when(Date.parse(h.date), { full: true }) : h.date)}</div>` : ''}
        </div>
      </div>
      <div class="eml-tools"></div>
      <div class="eml-body"></div>
      <div class="eml-atts"></div>`;
    const body = wrap.querySelector('.eml-body');
    const tools = wrap.querySelector('.eml-tools');
    let pictures = false;
    const showHtml = () => {
      body.innerHTML = '';
      const frame = document.createElement('iframe');
      frame.className = 'eml-html-frame';
      frame.setAttribute('sandbox', 'allow-scripts'); // the HOST's one line only — its header lets nothing of the mail run
      body.appendChild(frame);
      writeFrame(frame, mail.htmlBody, hostAddress('eml', { pictures }));
    };
    const showText = () => {
      body.innerHTML = '';
      const pre = document.createElement('pre');
      pre.className = 'eml-text';
      pre.textContent = mail.textBody || t('(empty body)');
      body.appendChild(pre);
    };
    if (mail.htmlBody && mail.textBody) {
      const btn = document.createElement('button');
      btn.className = 'tv-tool-btn';
      let mode = 'html';
      btn.textContent = t('Text');
      btn.onclick = () => {
        mode = mode === 'html' ? 'text' : 'html';
        btn.textContent = mode === 'html' ? t('Text') : 'HTML';
        (mode === 'html' ? showHtml : showText)();
      };
      tools.appendChild(btn);
    }
    // remote pictures are blocked until the press (a tracking pixel is a read receipt) — the button only when there are any
    if (mail.htmlBody && /(?:\bsrc\s*=\s*["']?|\burl\(\s*["']?|\bbackground\s*=\s*["']?)\s*(?:https?:)?\/\//i.test(mail.htmlBody)) {
      const pics = document.createElement('button');
      pics.className = 'tv-tool-btn eml-pictures';
      pics.textContent = t('Show pictures');
      pics.title = t('Remote pictures are blocked — loading them can tell the sender you read this');
      pics.onclick = () => { pictures = true; pics.remove(); if (body.querySelector('.eml-html-frame')) showHtml(); };
      tools.appendChild(pics);
    }
    if (mail.htmlBody) showHtml(); else showText();
    const atts = wrap.querySelector('.eml-atts');
    for (const a of mail.attachments || []) {
      const row = document.createElement('a');
      row.className = 'eml-att';
      row.textContent = `📎 ${a.filename || t('attachment')} (${(a.size / 1024).toFixed(1)} KB)`;
      row.href = '#';
      row.onclick = (e) => {
        e.preventDefault();
        const blob = new Blob([a.content], { type: a.mime || 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const dl = document.createElement('a');
        dl.href = url; dl.download = a.filename || 'attachment.bin';
        dl.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      };
      atts.appendChild(row);
    }
    container.innerHTML = '';
    container.appendChild(wrap);
  }

  static _renderPdf(container, filePath, host = '', src = '') {
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const mediaViewer = document.createElement('div');
    mediaViewer.className = 'media-viewer';

    const embed = document.createElement('iframe');
    embed.src = src || `/api/file/raw?path=${encodeURIComponent(filePath)}${hq}${container._bustTs ? '&_r=' + container._bustTs : ''}`;
    embed.className = 'media-pdf';

    mediaViewer.appendChild(embed);
    container.appendChild(mediaViewer);
  }

  // B-a1c5 (主开发 r11053): a failed load reaches the person — ONE line under the element, once. A video or a sound says the cut
  // only for the network's own error (MEDIA_ERR_NETWORK: the hub destroyed a cut transfer); its other errors keep today's controls
  static _sayNotLoaded(wrap, words) {
    if (!wrap || wrap.querySelector('.media-not-loaded')) return;
    const note = document.createElement('div');
    note.className = 'empty-hint media-not-loaded';
    note.textContent = words;
    wrap.appendChild(note);
  }
  static _sayCut(el, wrap) {
    el.addEventListener('error', () => {
      if (el.error && el.error.code === 2) FileViewer._sayNotLoaded(wrap, t('The transfer of this file was cut before its end. Open it again to try once more.'));
    });
  }

  // ── Helper: create a styled button for media toolbars ──
  // ── PPTX viewer: thumbnail sidebar + main slide + responsive ──
  static async _renderPptx(container, filePath, rawUrl) {
    const res = await fetch(rawUrl);
    const buf = await res.arrayBuffer();

    const viewer = document.createElement('div');
    viewer.className = 'pptx-viewer';

    const sidebar = document.createElement('div');
    sidebar.className = 'pptx-sidebar';

    // Sidebar resize handle (hover highlight via CSS :hover; width stays inline — user-dragged)
    const sidebarHandle = document.createElement('div');
    sidebarHandle.className = 'pptx-sidebar-handle';
    sidebarHandle.addEventListener('pointerdown', (e) => { // THE DOOR (verify r2 census): captured on the handle, fed by the one feed
      if (e.button !== 0 || e.isPrimary === false) return;
      const startX = e.clientX, startW = sidebar.offsetWidth;
      const onMove = (ev) => { sidebar.style.width = Math.max(120, Math.min(400, startW + (ev.clientX - startX) / uiScale())) + 'px'; if (viewer._resizeThumbs) viewer._resizeThumbs(); };
      startPointerDrag(sidebarHandle, e, { onMove, onEnd: () => {} });
    });
    sidebarHandle.addEventListener('mousedown', (e) => { if (e.button === 0) e.preventDefault(); }); // the compat press: no selection

    const main = document.createElement('div');
    main.className = 'pptx-main';

    const slideContainer = document.createElement('div');
    slideContainer.className = 'pptx-slide';
    main.appendChild(slideContainer);

    viewer.append(sidebar, sidebarHandle, main);
    container.appendChild(viewer);

    // Load once for main view — this previewer is reused for slide switching
    const mainPreviewer = initPptx(slideContainer, { width: 800, height: 450, mode: 'slide' });
    await mainPreviewer.preview(buf);
    const count = mainPreviewer.slideCount;

    let activeIdx = 0;
    const thumbEls = [];

    // Render main slide — switching slides reuses previewer, resize recreates it
    let currentPreviewer = mainPreviewer;
    let lastW = 0, lastH = 0;

    const renderMain = (idx, forceResize = false) => {
      activeIdx = idx;
      const rect = main.getBoundingClientRect();
      const w = Math.max(300, rect.width - 40);
      const h = Math.max(170, rect.height - 40);
      const aspect = 16 / 9;
      let slideW, slideH;
      if (w / h > aspect) { slideH = h; slideW = h * aspect; }
      else { slideW = w; slideH = w / aspect; }
      slideW = Math.round(slideW); slideH = Math.round(slideH);

      if (forceResize || Math.abs(slideW - lastW) > 5 || Math.abs(slideH - lastH) > 5) {
        // Size changed — need to recreate previewer with new dimensions
        lastW = slideW; lastH = slideH;
        slideContainer.innerHTML = '';
        currentPreviewer = initPptx(slideContainer, { width: slideW, height: slideH, mode: 'slide' });
        // Re-load from already-fetched buffer (re-parses but no network request)
        currentPreviewer.load(buf).then(() => currentPreviewer.renderSingleSlide(idx));
      } else {
        // Same size — just switch slide
        currentPreviewer.removeCurrentSlide();
        currentPreviewer.renderSingleSlide(idx);
      }

      thumbEls.forEach((t, i) => t.classList.toggle('active', i === idx));
    };

    // Build thumbnails: render at high resolution, CSS scale to fit sidebar
    const THUMB_RENDER_W = 800;
    const THUMB_RENDER_H = 450;
    const thumbHidden = document.createElement('div');
    thumbHidden.className = 'pptx-thumb-offscreen';
    document.body.appendChild(thumbHidden);
    const thumbPreviewer = initPptx(thumbHidden, { width: THUMB_RENDER_W, height: THUMB_RENDER_H, mode: 'list' });
    await thumbPreviewer.preview(buf);

    // Extract rendered slides from list container
    const thumbWrapper = thumbHidden.querySelector('div') || thumbHidden;
    const thumbSource = [...thumbWrapper.children];

    const thumbContents = []; // store references for resize
    for (let i = 0; i < count; i++) {
      const thumb = document.createElement('div');
      thumb.className = 'pptx-thumb';

      const label = document.createElement('div');
      label.className = 'pptx-thumb-num';
      label.textContent = i + 1;

      const thumbContent = document.createElement('div');
      thumbContent.className = 'pptx-thumb-content';
      if (thumbSource[i]) {
        // Clone styles stay INLINE: this is foreign DOM from pptx-preview (own
        // classes/inline styles) and the width/height/scale are tied to the
        // THUMB_RENDER_* constants + dynamic sidebar width.
        const clone = thumbSource[i].cloneNode(true);
        clone.style.transformOrigin = 'top left';
        clone.style.width = THUMB_RENDER_W + 'px';
        clone.style.height = THUMB_RENDER_H + 'px';
        clone.style.position = 'absolute';
        clone.style.top = '0'; clone.style.left = '0';
        thumbContent.appendChild(clone);
      }
      thumbContents.push(thumbContent);

      thumb.append(label, thumbContent);
      thumb.onclick = () => { renderMain(i); thumb.scrollIntoView({ block: 'nearest' }); };
      thumbEls.push(thumb);
      sidebar.appendChild(thumb);
    }
    thumbHidden.remove();

    // Scale thumbnails to fit sidebar width — called on init and sidebar resize
    const resizeThumbs = () => {
      const displayW = sidebar.clientWidth - 16;
      const scale = displayW / THUMB_RENDER_W;
      const displayH = Math.round(THUMB_RENDER_H * scale);
      for (const tc of thumbContents) {
        tc.style.width = displayW + 'px';
        tc.style.height = displayH + 'px';
        const clone = tc.firstChild;
        if (clone) clone.style.transform = `scale(${scale})`;
      }
    };
    resizeThumbs();
    viewer._resizeThumbs = resizeThumbs;

    // Initial render at correct size
    renderMain(0, true);

    // Keyboard navigation
    const onKey = (e) => {
      if (!container.closest('.window-active')) return;
      if (e.target.closest('textarea, input, [contenteditable]')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); if (activeIdx < count - 1) renderMain(activeIdx + 1); thumbEls[activeIdx]?.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); if (activeIdx > 0) renderMain(activeIdx - 1); thumbEls[activeIdx]?.scrollIntoView({ block: 'nearest' }); }
    };
    const pptxSignal = container?._viewerCtl?.signal;
    document.addEventListener('keydown', onKey, pptxSignal ? { signal: pptxSignal } : undefined);

    // Responsive resize
    let resizeTimer = null;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => renderMain(activeIdx, true), 200);
    });
    ro.observe(main);
  }

  static _mediaBtn(text) {
    const b = document.createElement('button');
    b.className = 'file-tool-btn media-btn';
    b.textContent = text;
    return b;
  }

  // ── CSV/TSV viewer with virtual scroll (streaming from server) ──
  static async _renderCsv(container, filePath, ext, host = '') {
    const hq = host ? '&host=' + encodeURIComponent(host) : '';
    const sep = ext === 'tsv' ? '\t' : ',';
    const ROW_HEIGHT = 24;
    const PAGE_SIZE = 200;
    const cache = new Map(); // offset → rows array
    const inflight = new Map(); // offset → Promise (dedupe concurrent fetches during fast scroll)
    let header = null, total = 0;
    let onTotalChanged = null; // set after the spacer/status exist

    // Fetch a page of rows
    const fetchPage = (offset) => {
      if (cache.has(offset)) return Promise.resolve();
      if (inflight.has(offset)) return inflight.get(offset);
      const p = (async () => {
        const res = await fetch(`/api/file/csv?path=${encodeURIComponent(filePath)}&offset=${offset}&limit=${PAGE_SIZE}&sep=${encodeURIComponent(sep)}${hq}`);
        const data = await res.json();
        if (data.error) throw new Error(fsErrorText(data));
        if (!header && data.header) header = data.header;
        if (data.total && data.total > total) {
          total = data.total;
          // Later pages refine the row estimate — without this the spacer and
          // status stayed at the first page's value, so big files could only
          // be scrolled to ~10k rows
          onTotalChanged?.();
        }
        cache.set(offset, data.rows);
      })().finally(() => inflight.delete(offset));
      inflight.set(offset, p);
      return p;
    };

    // Initial fetch
    await fetchPage(0);
    if (!header) { container.innerHTML = `<div class="empty-hint">${escHtml(t('Empty file'))}</div>`; return; }

    // Build viewer
    const viewer = document.createElement('div');
    viewer.className = 'csv-viewer';

    // Status bar
    const status = document.createElement('div');
    status.className = 'csv-status';
    status.textContent = t('{rows} rows × {cols} columns', { rows: num(total), cols: header.length });

    // Header
    const thead = document.createElement('div');
    thead.className = 'csv-header';
    // Row number header
    const rnH = document.createElement('div');
    rnH.className = 'csv-th-num';
    rnH.textContent = '#';
    thead.appendChild(rnH);
    for (const col of header) {
      const th = document.createElement('div');
      th.className = 'csv-th';
      th.textContent = col;
      th.title = col;
      thead.appendChild(th);
    }

    // Virtual scroll area (spacer height = row estimate — stays inline, dynamic)
    const scrollArea = document.createElement('div');
    scrollArea.className = 'csv-scroll';
    const spacer = document.createElement('div');
    spacer.className = 'csv-spacer';
    spacer.style.height = ((total - 1) * ROW_HEIGHT) + 'px';
    scrollArea.appendChild(spacer);

    onTotalChanged = () => {
      spacer.style.height = ((total - 1) * ROW_HEIGHT) + 'px';
      status.textContent = t('{rows} rows × {cols} columns', { rows: num(total), cols: header.length });
    };

    const renderRows = () => {
      const scrollTop = scrollArea.scrollTop;
      const viewH = scrollArea.clientHeight;
      const startRow = Math.floor(scrollTop / ROW_HEIGHT);
      const visibleCount = Math.ceil(viewH / ROW_HEIGHT) + 2;

      // Determine which page(s) we need
      const pageStart = Math.floor(startRow / PAGE_SIZE) * PAGE_SIZE;
      if (!cache.has(pageStart)) fetchPage(pageStart).then(renderRows);
      if (!cache.has(pageStart + PAGE_SIZE) && startRow + visibleCount > pageStart + PAGE_SIZE) {
        fetchPage(pageStart + PAGE_SIZE).then(renderRows);
      }

      // Clear and render visible rows
      spacer.querySelectorAll('.csv-row').forEach(r => r.remove());
      for (let i = 0; i < visibleCount; i++) {
        const rowIdx = startRow + i;
        if (rowIdx >= total - 1) break;
        const page = Math.floor(rowIdx / PAGE_SIZE) * PAGE_SIZE;
        const rows = cache.get(page);
        if (!rows) continue;
        const row = rows[rowIdx - page];
        if (!row) continue;

        const rowEl = document.createElement('div');
        rowEl.className = 'csv-row' + (rowIdx % 2 ? ' csv-row-alt' : '');
        // Virtual-scroll offset + row height (tied to the ROW_HEIGHT constant) stay inline
        rowEl.style.top = (rowIdx * ROW_HEIGHT) + 'px';
        rowEl.style.height = ROW_HEIGHT + 'px';

        // Row number
        const rn = document.createElement('div');
        rn.className = 'csv-td-num';
        rn.textContent = rowIdx + 1;
        rowEl.appendChild(rn);

        for (const cell of row) {
          const td = document.createElement('div');
          td.className = 'csv-td';
          td.textContent = cell;
          td.title = cell;
          rowEl.appendChild(td);
        }
        spacer.appendChild(rowEl);
      }
    };

    scrollArea.addEventListener('scroll', renderRows);
    viewer.append(status, thead, scrollArea);
    container.appendChild(viewer);
    requestAnimationFrame(renderRows);
  }
}

export { FileViewer };

// ── WINDOW-TYPE REGISTRATIONS (Plugin Ph1) ──
// openFile dispatches by file type: 'viewer' | 'editor' (html/md) | 'hex-viewer'
// (binary or forced) — registered on its home kind.
registerWindowType({
  type: 'viewer', label: 'File viewer',
  icon: svgIcon16('<path d="M4 1h6l4 4v9H4V1z"/><path d="M10 1v4h4"/>'),
  action: 'openFile', replay: (app, spec, { syncId } = {}) => (spec.rawUrl ? app.openFile({ rawUrl: spec.rawUrl, fileName: spec.name, title: spec.title, mime: spec.mime, syncId }) : app.openFile(spec.path, spec.name, { syncId, host: spec.host, ...(spec.hex ? { hex: true } : {}) })),
  ...LAYOUT_ROWS.viewer,   // B-cfe6: its layout rows (src/lib/window-layout-rows.js)
});
// lane chat-mermaid: 「放大」's window — a `viewer` over a diagram's source (openSpec {action:'openDiagram', code, title})
registerOpenAction({ action: 'openDiagram', type: 'viewer', replay: (app, spec, { syncId } = {}) => app.openDiagram(spec.code, { title: spec.title, syncId }) });
registerWindowType({
  type: 'hex-viewer', label: 'Hex viewer',
  icon: svgIcon16('<path d="M2 2h12v12H2z"/><path d="M2 6h12M6 2v12"/>'),
  ...LAYOUT_ROWS['hex-viewer'],   // B-cfe6: its layout rows (src/lib/window-layout-rows.js)
});
