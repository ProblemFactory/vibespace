import { hostParam } from './file-download.js';
import { formatSize, attachPopoverClose, createPopover, createModalShell, showContextMenu, getStateSync, copyText, escHtml, frontTruncate, uploadFilesBatched, showInputDialog, showConfirmDialog, showToast, collectDroppedFiles, uiScale, storeHeldWords } from './utils.js';
import { installExplorerUploads } from './file-explorer-uploads.js';
import { installExplorerOps, fsErrorText, ATTENDED_HEADERS } from './file-explorer-ops.js';
import { listingAndProbe } from './explorer-listing.js'; // B-23e5 r336: the listing, then its probe only when owed (never after a storage refusal)
import { agentUpdateDoor, isAgentOld } from './agent-update-door.js'; // B-bd27 X1: the listing's old-agent refusal keeps its door
import { pathField } from './path-field.js'; // lane path-field: THE path field (the path bar)
import { startPointerDrag } from './drag-feed.js'; // THE feed for every drag door (lane-drag-release verify r2 census)
import { getFileIcon, hasDedicatedViewer, getCategory } from './file-types.js';
import { FILE_ICONS, UI_ICONS } from './icons.js';
import { FileViewer } from './file-viewer.js';
import { createBarFold, foldedMenuItems } from './bar-fold.js'; // lane ui-controls-and-bugs (files-2): the toolbar folds — words, then icons, then ⋯
import { explorerPhoneBits } from './phone-files.js'; // lane phone-files-door: ‹ home, the breadcrumbs, «New session here» (phone only)
import { t, tc } from './i18n.js';
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { needLine } from './need-line.js'; // lane ui-needs-a-button (phone-23)
import { heldBodyOf, noteStoreHeld, onStoreLift } from './store-held.js'; // B-225b: a held bookmarks file — no write before a landed read; read again at its lift

const DEFAULT_COLUMNS = { name: true, size: true, modified: true, created: false, type: false };
const ALL_COLUMNS = [
  { key: 'name', label: t('Name'), defaultWidth: 250, alwaysOn: true },
  { key: 'size', label: t('Size'), defaultWidth: 80 },
  { key: 'modified', label: t('Modified'), defaultWidth: 140 },
  { key: 'created', label: t('Created'), defaultWidth: 140 },
  { key: 'type', label: t('Type'), defaultWidth: 70 },
];

function _loadSettings() {
  try { return JSON.parse(localStorage.getItem('fileExplorerSettings')); } catch { return null; }
}
function _saveSettings(s) { localStorage.setItem('fileExplorerSettings', JSON.stringify(s)); }
function _loadColumns() {
  try { const c = JSON.parse(localStorage.getItem('fileExplorerColumns')); return c || { ...DEFAULT_COLUMNS }; } catch { return { ...DEFAULT_COLUMNS }; }
}
function _saveColumns(c) { localStorage.setItem('fileExplorerColumns', JSON.stringify(c)); }

class FileExplorer {
  constructor(winInfo, app, startPath) {
    this.winInfo = winInfo; this.app = app; this.currentPath = ''; this.items = [];
    this._startPath = startPath || null;
    this._startPressed = !!winInfo._explorerPressed;   // B-23e5's remainder: opened by a person's press — never a restore or a replay
    this._host = winInfo._explorerHost || ''; // '' = local; else host id (Files cross-host)
    this._listHost = null; // the machine the list on show was READ FROM; null: none was read from the machine this window is on (_acts)
    this._viewMode = 'list'; // 'list' or 'icon'
    this._renderLimit = 100; // initial batch size for large folders
    this._bookmarks = [];
    this._selectedPath = null;
    this._navSeq = 0; // monotonic navigation id — stale (superseded) replies are dropped

    // Load settings
    const saved = _loadSettings();
    this._bookmarksPanelVisible = saved?.bookmarksVisible !== false;
    this._previewVisible = saved?.previewVisible || false;
    this._showHidden = saved?.showHidden || false;
    this._mixedSort = saved?.mixedSort || false;
    this._sortBy = saved?.defaultSort || 'name';
    this._sortAsc = saved?.defaultSortAsc !== undefined ? saved.defaultSortAsc : true;

    // Grouping
    this._groupBy = localStorage.getItem('fileExplorerGroupBy') || 'none';
    this._collapsedGroups = new Set();

    // Load column visibility + widths
    this._columns = _loadColumns();
    this._columnWidths = JSON.parse(localStorage.getItem('fileExplorerColumnWidths') || '{}');

    const el = document.createElement('div'); el.className = 'file-explorer';
    this._el = el;

    // Apply initial column CSS custom properties
    this._applyColumnCSSVars();

    // Toolbar
    const toolbar = document.createElement('div'); toolbar.className = 'file-toolbar';
    const btnUp = this._btn('\u2191', t('Go up')); btnUp.onclick = () => this.navigateUp({ attended: true });   // B-23e5: a door a person presses
    // Host selector (Files cross-host): Local + each registered ssh host.
    // Switching re-browses that host's filesystem from its home dir.
    this._hostSelect = document.createElement('select');
    this._hostSelect.className = 'file-host-select';
    this._hostSelect.title = t('Browse files on this machine or a remote host');
    this._hostSelect.innerHTML = `<option value="">${escHtml(t('Local'))}</option>`;
    this._hostSelect.onchange = () => this.setHost(this._hostSelect.value);
    this._refreshHostOptions();
    this.winInfo._onHostRenamed = (r) => this._hostRenamed(r);   // the machine rename's follow (主开发 r11541 G5): its picker, bookmarks and title follow a rename
    this.pathInput = document.createElement('input'); this.pathInput.className = 'file-path-input';
    this._pathDrawn = '';   // what a navigation's landing last drew in the path bar (r7420 (3): _drawPath)
    this._pathCommitted = false;   // the person's text was committed (Enter, a pick, leaving the field): no longer «typing»
    this.pathInput.addEventListener('input', () => { this._pathCommitted = false; });   // a key the person types: typing again
    this._setupPathAutocomplete();
    const btnRefresh = this._btn('\u21BB', t('Refresh')); btnRefresh.onclick = () => this.refresh({ attended: true });   // THE door a person presses (B-23e5 r316)

    // View menu button
    const btnView = this._btn('', t('View options'));
    btnView.innerHTML = '<svg style="width:12px;height:12px;vertical-align:-1px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 8s3-5.5 7-5.5S15 8 15 8s-3 5.5-7 5.5S1 8 1 8z"/><circle cx="8" cy="8" r="2.5"/></svg> \u25BE';
    btnView.classList.add('media-btn');
    btnView.onclick = () => this._showViewMenu(btnView);

    const btnNewFile = this._btn('+', t('New file')); btnNewFile.onclick = () => this.createFile();
    const btnNewDir = this._btn('', t('New folder')); btnNewDir.innerHTML = FILE_ICONS.folderOpen; btnNewDir.onclick = () => this.createDir();
    const btnUpload = this._btn('', t('Upload')); btnUpload.innerHTML = UI_ICONS.upload; btnUpload.onclick = () => this._triggerUpload(btnUpload);   // its own mark (it was ⬆ beside ↑ Go up)
    btnUpload.style.position = 'relative';
    this._uploadBtn = btnUpload;
    // Ring progress indicator (Chrome-style, shown during active uploads)
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ring.setAttribute('viewBox', '0 0 20 20');
    ring.classList.add('upload-ring', 'hidden');
    const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bgCircle.setAttribute('cx', '10'); bgCircle.setAttribute('cy', '10'); bgCircle.setAttribute('r', '8');
    bgCircle.setAttribute('fill', 'none'); bgCircle.setAttribute('stroke', 'var(--border)'); bgCircle.setAttribute('stroke-width', '2');
    const fgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    fgCircle.setAttribute('cx', '10'); fgCircle.setAttribute('cy', '10'); fgCircle.setAttribute('r', '8');
    fgCircle.setAttribute('fill', 'none'); fgCircle.setAttribute('stroke', 'var(--accent)'); fgCircle.setAttribute('stroke-width', '2');
    fgCircle.setAttribute('stroke-linecap', 'round');
    fgCircle.setAttribute('stroke-dasharray', `${2 * Math.PI * 8}`);
    fgCircle.setAttribute('stroke-dashoffset', `${2 * Math.PI * 8}`);
    fgCircle.setAttribute('transform', 'rotate(-90 10 10)');
    ring.append(bgCircle, fgCircle);
    btnUpload.appendChild(ring);
    this._uploadRing = fgCircle;
    this._uploadRingSvg = ring;
    this._ringCircumference = 2 * Math.PI * 8;

    toolbar.style.position = 'relative';
    // lane ui-controls-and-bugs (the walk's files-2: two up-arrows — ↑ Go up and ⬆ Upload — and no words): every tool says its
    // WORD beside its icon; the bar folds through THE chrome-bar fold (bar-fold.js): the words go first, then the tools into ⋯
    // (View first, Upload last); Go up, the machine and the path never fold. The phone keeps the icons (its own layout).
    // each tool's ACT takes the place it was pressed from: its own button, or the ⋯ when it is folded (a View / Upload popover
    // opens there — never against a hidden button at the viewport's corner)
    const tools = { up: { el: btnUp, word: t('Go up'), act: () => this.navigateUp({ attended: true }) }, refresh: { el: btnRefresh, word: t('Refresh'), act: () => this.refresh({ attended: true }) },
      view: { el: btnView, word: t('View'), act: (a) => this._showViewMenu(a) }, newFile: { el: btnNewFile, word: t('New file'), act: () => this.createFile() },
      newDir: { el: btnNewDir, word: t('New folder'), act: () => this.createDir() }, upload: { el: btnUpload, word: t('Upload'), act: (a) => this._triggerUpload(a) } };
    for (const { el: b, word, act } of Object.values(tools)) { b.onclick = () => act(b); const w = document.createElement('span'); w.className = 'ftw-word'; w.textContent = word; b.appendChild(w); b.classList.add('file-tool-word'); if (app.isMobile) b.classList.add('ftw-compact'); }
    const btnMore = this._btn('', t('More')); btnMore.innerHTML = UI_ICONS.more; btnMore.classList.add('file-tool-more'); btnMore.setAttribute('aria-haspopup', 'menu');
    toolbar.append(btnUp, this._hostSelect, this._pathField.el, btnRefresh, btnView, btnNewFile, btnNewDir, btnUpload);
    // the phone keeps its icons and has no fold: no ⋯ in its toolbar at all (a hidden one measured 0×0 among its touch targets —
    // test-mobile-gaps #8, the lane's heavy claim on fd8da831d)
    if (!app.isMobile) toolbar.append(btnMore);
    const FOLD = { up: 0, host: 0, path: 0, upload: 10, newFile: 20, newDir: 30, refresh: 40, view: 50 };   // 0 never folds; a higher one folds first
    if (!app.isMobile) {
      const fold = createBarFold(toolbar, {
        more: btnMore,
        items: () => [['up', btnUp], ['host', this._hostSelect], ['path', this._pathField.el], ['refresh', btnRefresh], ['view', btnView], ['newFile', btnNewFile], ['newDir', btnNewDir], ['upload', btnUpload]]
          .map(([key, el]) => ({ key, el, priority: FOLD[key], ...(key === 'path' ? { flexMin: 90 } : {}), ...(tools[key] ? { compactClass: 'ftw-compact' } : {}) })),
        signal: winInfo._listenerCtl?.signal,
      });
      btnMore.onclick = () => { const r = btnMore.getBoundingClientRect(); showContextMenu(r.left, r.bottom + 2, foldedMenuItems(fold.folded(), tools, btnMore)); };
    }
    // THE PHONE'S EXPLORER (lane phone-files-door): the window IS the screen there; ‹ returns to the phone's home, the
    // breadcrumbs scroll sideways under the path bar, «New session here» heads the listing. Built only on a phone.
    this._phone = app.isMobile ? explorerPhoneBits(this) : null;
    if (this._phone) toolbar.prepend(this._phone.back);

    // Bookmark panel
    this._bookmarkPanel = document.createElement('div'); this._bookmarkPanel.className = 'file-bookmark-panel';
    this._bookmarkList = document.createElement('div'); this._bookmarkList.className = 'file-bookmark-list';
    const bkHeader = document.createElement('div'); bkHeader.className = 'file-bookmark-header';
    const bkTitle = document.createElement('span'); bkTitle.textContent = t('Bookmarks'); bkTitle.className = 'file-bookmark-title';
    bkHeader.append(bkTitle);
    // Phone layout (docs/design-mobile-gaps.md #6): the 130 px side pane is a
    // third of a 390 px window, so ≤768px the panel is a STRIP above the list
    // whose header folds it (the chevron is display:none on wider screens;
    // the class only hides the list, so the desktop side pane never changes).
    const bkToggle = document.createElement('button');
    bkToggle.className = 'file-bookmark-toggle icon-btn';
    bkToggle.title = t('Show or hide bookmarks');
    bkToggle.innerHTML = UI_ICONS.chevronDown;
    bkToggle.onclick = (e) => { e.stopPropagation(); this._bookmarkPanel.classList.toggle('bk-collapsed'); };
    bkHeader.appendChild(bkToggle);
    if (this.app.isMobile) this._bookmarkPanel.classList.add('bk-collapsed');
    this._bookmarkPanel.append(bkHeader, this._bookmarkList);

    // Sort header (for list view)
    this.sortHeader = document.createElement('div'); this.sortHeader.className = 'file-sort-header';
    this.sortHeader.addEventListener('contextmenu', (e) => { e.preventDefault(); this._showColumnMenu(e.clientX, e.clientY); });
    this._renderSortHeader();

    // Content area: browse area (bookmarks + file list) + preview panel
    const contentArea = document.createElement('div'); contentArea.className = 'file-content-area';
    this.listEl = document.createElement('div'); this.listEl.className = 'file-list';

    // Main pane wraps sort header + file list (so columns align with bookmarks panel open)
    const mainPane = document.createElement('div');
    mainPane.className = 'file-main-pane';
    // Touch "Select" mode bar (design-mobile-gaps #6): no modifier keys on a
    // phone, so a long-press → Select… turns every tap into a toggle and this
    // bar carries the batch verbs; hidden until the mode is entered.
    this._selectBar = document.createElement('div');
    this._selectBar.className = 'file-select-bar';
    this._selectBar.style.display = 'none';
    mainPane.append(...(this._phone ? [this._phone.newHere] : []), this.sortHeader, this._selectBar, this.listEl);

    // Browse area keeps bookmarks + main pane always side-by-side
    const browseArea = document.createElement('div');
    browseArea.className = 'file-browse-area';
    browseArea.append(this._bookmarkPanel, mainPane);

    // Preview panel (shows selected file content)
    this._previewPanel = document.createElement('div');
    this._previewPanel.className = 'file-preview-panel' + (this._previewVisible ? '' : ' hidden');
    this._previewContent = document.createElement('div');
    this._previewContent.className = 'file-preview-content';
    const previewHeader = document.createElement('div');
    previewHeader.className = 'file-preview-header';
    this._previewTitle = document.createElement('span');
    this._previewTitle.className = 'file-preview-title';
    this._previewTitle.textContent = t('No file selected');
    previewHeader.append(this._previewTitle);
    this._previewPanel.append(previewHeader, this._previewContent);

    contentArea.append(browseArea, this._previewPanel);
    this._contentArea = contentArea;
    this._el = el;
    // Apply saved column widths as CSS vars
    for (const [key, w] of Object.entries(this._columnWidths)) {
      el.style.setProperty(`--col-${key}-w`, w + 'px');
    }
    // Auto-detect preview layout direction based on window aspect ratio
    this._previewRO = new ResizeObserver(() => this._updatePreviewLayout());
    this._previewRO.observe(contentArea);

    // Upload inputs (hidden)
    this.uploadInput = document.createElement('input'); this.uploadInput.type = 'file'; this.uploadInput.multiple = true;
    this.uploadInput.style.display = 'none';
    this.uploadInput.onchange = (e) => { this._uploadFiles(e.target.files); e.target.value = ''; };
    this._folderInput = document.createElement('input'); this._folderInput.type = 'file';
    this._folderInput.setAttribute('webkitdirectory', ''); this._folderInput.style.display = 'none';
    this._folderInput.onchange = (e) => { this._uploadFiles(e.target.files, true); e.target.value = ''; };
    this._activeUploads = new Map(); // uploadId → {xhr, files, rows[]}

    // Multi-select state: names within the current directory
    this._selection = new Set();
    this._selAnchor = null;      // shift-range anchor
    this._renderOrder = [];      // current sorted order (for shift ranges / select-all)
    this._selectMode = false;    // touch multi-select (long-press → Select…)

    el.append(toolbar, ...(this._phone ? [this._phone.crumbs] : []), contentArea, this.uploadInput, this._folderInput);
    winInfo.content.appendChild(el);

    // Drag and drop (upload)
    el.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); });
    el.addEventListener('drop', (e) => {
      e.preventDefault(); e.stopPropagation();
      // OS file drop → upload; internal explorer→explorer drag → transfer.
      // MUST go through collectDroppedFiles: the flat dataTransfer.files list
      // represents a dragged FOLDER as one unreadable pseudo-File (size 0,
      // empty type) — uploading that always fails (real report: "dragging a
      // folder from the Mac always fails"). The entries API recurses the tree
      // and stamps _relPath so the folder structure is recreated. The call is
      // made synchronously (entries are neutered once the handler yields).
      if (e.dataTransfer.items?.length || e.dataTransfer.files.length) {
        const p = collectDroppedFiles(e.dataTransfer);
        p.then((files) => {
          if (!files.length) return;
          const isFolder = files.some((f) => (f._relPath || f.webkitRelativePath || '').includes('/'));
          this._uploadFiles(files, isFolder);
        });
        return;
      }
      const srcPath = e.dataTransfer.getData('application/x-file-path');
      if (srcPath) this._receiveDraggedFile(srcPath, e.dataTransfer.getData('application/x-file-host') || '');
    });

    this.listEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const item = e.target.closest('.file-item, .file-icon-cell');
      if (item) this._showContextMenu(e.clientX, e.clientY, item.dataset);
      else this._showBackgroundMenu(e.clientX, e.clientY);
    });

    // Keyboard: select-all / copy / cut / paste / delete on the file list
    this.listEl.tabIndex = -1;
    this.listEl.style.outline = 'none';
    this.listEl.addEventListener('mousedown', () => this.listEl.focus());
    this.listEl.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'a') { e.preventDefault(); this._selection = new Set(this._renderOrder); this._applySelectionClasses(); }
      else if (mod && e.key === 'c' && this._selection.size) { e.preventDefault(); this._clipboardSet('copy'); }
      else if (mod && e.key === 'x' && this._selection.size) { e.preventDefault(); this._clipboardSet('cut'); }
      else if (mod && e.key === 'v') { e.preventDefault(); this._paste(); }
      else if (e.key === 'Delete' && this._selection.size) { e.preventDefault(); this._deleteSelection(); }
    });

    // Load bookmarks from server
    this._loadBookmarks();

    // Listen for bookmark sync from other clients/windows (stored so dispose
    // can offGlobal it — audit 2.81.0: the anonymous handler outlived closed
    // explorers, pinning the whole instance incl. its detached DOM forever)
    this._bkHandler = (msg) => {
      if (msg.type === 'bookmarks-updated' && Array.isArray(msg.bookmarks)) {
        this._bookmarks = msg.bookmarks;
        this._bkLanded = true; this._bkHeld = null;   // the hub's whole list (B-225b: a landing)
        this._renderBookmarks();
      }
    };
    this.app.ws.onGlobal(this._bkHandler);
    this._offBkLift = onStoreLift('bookmarks.json', () => this._loadBookmarks());   // B-225b: read again at the lift (a word said while this page was away too)

    const startPressed = this._startPressed; this._startPressed = false;   // B-23e5: the window's opening press, used ONCE
    if (this._startPath) this.navigate(this._startPath, { attended: startPressed });   // B-23e5: marked only when a press opened the window
    else this._loadHome({ attended: startPressed });
  }

  _btn(text, title) { const b = document.createElement('button'); b.className = 'file-tool-btn'; b.textContent = text; b.title = title; return b; }

  // ── Column CSS custom properties ──
  _applyColumnCSSVars() {
    for (const col of ALL_COLUMNS) {
      if (col.alwaysOn) continue; // name column uses flex
      const w = this._columnWidths[col.key] || col.defaultWidth;
      this._el.style.setProperty(`--col-${col.key}-w`, w + 'px');
    }
  }

  _saveColumnWidths() {
    localStorage.setItem('fileExplorerColumnWidths', JSON.stringify(this._columnWidths));
  }

  // ── Bookmarks ──
  async _loadBookmarks() {
    try {
      const r = await fetch('/api/bookmarks');
      if (!r.ok) {
        let b = null;
        try { b = await r.json(); } catch { b = null; }
        const h = heldBodyOf(b);
        if (h) { this._bkHeld = h; noteStoreHeld(h); }   // B-225b: HELD — no list (never the empty one under its name)
        throw new Error(`HTTP ${r.status}`);
      }
      const list = await r.json();
      if (Array.isArray(list)) { this._bookmarks = list; this._bkLanded = true; this._bkHeld = null; }
    } catch { /* keep whatever we already show — a failed reload must not blank the panel */ }
    this._renderBookmarks();
  }

  async _saveBookmarks() {
    // Every caller re-renders the local array as if the change already stuck —
    // a swallowed POST failure (server lag/restart) let the edit quietly revert
    // on the next load or bookmarks-updated broadcast with nothing said.
    // B-225b R4 — NO WRITE BEFORE A LANDED READ: the list is POSTed WHOLE, so a page that never read the hub's (a held file, a
    // read still in flight) would land its own few rows over the real list — nothing is sent; said, and read again
    if (!this._bkLanded) {
      showToast(this._bkHeld ? storeHeldWords(this._bkHeld) : t('Bookmark change not saved: the bookmarks have not been read yet — try again in a moment'), { type: 'error' });
      this._loadBookmarks();
      return;
    }
    try {
      const r = await fetch('/api/bookmarks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(this._bookmarks) });
      if (!r.ok) {
        let b = null;
        try { b = await r.json(); } catch { b = null; }
        const h = heldBodyOf(b);
        if (h) { this._bkLanded = false; this._bkHeld = h; noteStoreHeld(h); throw Object.assign(new Error(storeHeldWords(h)), { said: true }); }
        // B-0248 (c) r1053 (3): NOT ON DISK YET — the hub KEEPS the change and writes it again: the list stays as shown (a reload here
        // would show it undone, then done again when the write lands); the door's own sentence, in the person's language
        if (b && b.code === 'not-durable') { showToast(t('Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.'), { type: 'warn' }); return; }   // (B-225b: this page's list is no longer the hub's — the next change is refused here until a read lands)
        throw new Error(`HTTP ${r.status}`);
      }
    } catch (e) {
      showToast(e && e.said ? e.message : t('Bookmark change not saved: {msg}', { msg: e.message }), { type: 'error' });
      this._loadBookmarks(); // reconcile the optimistic list with server truth
    }
  }

  _renderBookmarks() {
    this._bookmarkList.innerHTML = '';
    // Shared drop handler: determines insert position from mouse Y
    const getInsertIdx = (e) => {
      const items = this._bookmarkList.querySelectorAll('.file-bookmark-item');
      for (let j = 0; j < items.length; j++) {
        const r = items[j].getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) return j;
      }
      return this._bookmarks.length;
    };
    // Clear all insertion indicators
    const clearIndicators = () => {
      this._bookmarkList.querySelectorAll('.file-bookmark-item').forEach(el => {
        el.classList.remove('insert-above', 'insert-below');
      });
    };

    this._bookmarks.forEach((bk, i) => {
      const item = document.createElement('div'); item.className = 'file-bookmark-item';
      const bkHost = bk.host || '';
      item.title = (bkHost ? this._hostName(bkHost) + ': ' : '') + bk.path;
      item.textContent = bk.label;
      if (bkHost) {
        const badge = document.createElement('span');
        badge.className = 'file-bookmark-host';
        badge.textContent = this._hostName(bkHost);
        item.appendChild(badge);
      }
      item.onclick = () => { this.setHost(bkHost, { navigate: false }); this.navigate(bk.path, { attended: true }); };   // B-23e5: a bookmark pressed
      // Drag to reorder
      item.draggable = true;
      item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/x-bookmark-idx', String(i));
        e.dataTransfer.effectAllowed = 'move';
      });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        clearIndicators();
        const r = item.getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) item.classList.add('insert-above');
        else item.classList.add('insert-below');
      });
      item.addEventListener('dragleave', () => { item.classList.remove('insert-above', 'insert-below'); });
      item.addEventListener('drop', (e) => {
        e.preventDefault(); clearIndicators();
        const insertAt = getInsertIdx(e);
        const fromIdx = e.dataTransfer.getData('text/x-bookmark-idx');
        const filePath = e.dataTransfer.getData('application/x-file-path');
        if (fromIdx !== '') {
          const fi = parseInt(fromIdx);
          const [moved] = this._bookmarks.splice(fi, 1);
          this._bookmarks.splice(fi < insertAt ? insertAt - 1 : insertAt, 0, moved);
          this._saveBookmarks(); this._renderBookmarks();
        } else if (filePath) {
          const label = filePath.split('/').pop() || filePath;
          const srcHost = e.dataTransfer.getData('application/x-file-host') || '';
          if (!this._bookmarks.some(b => b.path === filePath && (b.host || '') === srcHost)) {
            this._bookmarks.splice(insertAt, 0, { label, path: filePath, ...(srcHost ? { host: srcHost } : {}) });
            this._saveBookmarks(); this._renderBookmarks();
          }
        }
      });
      // Right-click: context menu via showContextMenu
      item.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showContextMenu(e.clientX, e.clientY, [
          { label: t('Open'), action: () => { this.setHost(bkHost, { navigate: false }); this.navigate(bk.path, { attended: true }); } },
          { label: t('Open in new window'), action: () => this.app.openFileExplorer(bk.path, { host: bkHost || undefined, attended: true }) },   // B-23e5: pressed
          { label: t('Remove from bookmarks'), action: () => {
            this._bookmarks.splice(i, 1);
            this._saveBookmarks(); this._renderBookmarks();
          }},
          { label: t('Rename bookmark'), action: async () => {
            const n = await showInputDialog({ title: t('Rename Bookmark'), label: t('Bookmark name'), value: bk.label, confirmText: t('Rename') });
            if (n && n.trim()) { bk.label = n.trim(); this._saveBookmarks(); this._renderBookmarks(); }
          }},
        ]);
      });
      this._bookmarkList.appendChild(item);
    });
    // Drop zone at bottom
    const dropZone = document.createElement('div');
    dropZone.className = 'file-bookmark-dropzone';
    dropZone.textContent = this._bkHeld && !this._bkLanded ? storeHeldWords(this._bkHeld) : this._bookmarks.length === 0 ? t('Drop folders here') : '';   // B-225b: a HELD list says so — never the empty list's words
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault(); dropZone.classList.remove('drag-over');
      const filePath = e.dataTransfer.getData('application/x-file-path') || e.dataTransfer.getData('text/plain');
      if (filePath && filePath.startsWith('/')) {
        const label = filePath.split('/').pop() || filePath;
        const srcHost = e.dataTransfer.getData('application/x-file-host') || '';
        if (!this._bookmarks.some(b => b.path === filePath && (b.host || '') === srcHost)) {
          this._bookmarks.push({ label, path: filePath, ...(srcHost ? { host: srcHost } : {}) });
          this._saveBookmarks(); this._renderBookmarks();
        }
      }
    });
    this._bookmarkList.appendChild(dropZone);
  }

  // ── View menu (replaces old settings, view mode, group by buttons) ──
  _showViewMenu(anchor) {
    const pop = createPopover(anchor, 'file-view-menu');
    const rebuild = () => { pop.remove(); this._showViewMenu(anchor); };

    // Section: View Mode
    this._viewMenuSection(pop, t('View Mode'));
    this._viewMenuRadio(pop, [
      { label: t('List'), value: 'list' },
      { label: t('Icons'), value: 'icon' },
    ], this._viewMode, (v) => {
      this._viewMode = v;
      this._renderSortHeader();
      this._renderItems();
      rebuild();
    });

    this._viewMenuSep(pop);

    // Section: Options
    this._viewMenuSection(pop, t('Options'));
    this._viewMenuCheckbox(pop, t('Show hidden files'), this._showHidden, (v) => {
      this._showHidden = v; this._persistSettings(); this._renderItems();
    });
    this._viewMenuCheckbox(pop, t('Mixed sort (no dirs-first)'), this._mixedSort, (v) => {
      this._mixedSort = v; this._persistSettings(); this._renderItems();
    });
    this._viewMenuCheckbox(pop, t('Show bookmarks panel'), this._bookmarksPanelVisible, (v) => {
      this._bookmarksPanelVisible = v;
      this._bookmarkPanel.classList.toggle('hidden', !v);
      this._persistSettings();
    });
    this._viewMenuCheckbox(pop, t('Show preview panel'), this._previewVisible, (v) => {
      this._previewVisible = v;
      this._previewPanel.classList.toggle('hidden', !v);
      this._persistSettings();
      if (v) this._updatePreview();
    });

    this._viewMenuSep(pop);

    // Section: Group By
    this._viewMenuSection(pop, t('Group By'));
    this._viewMenuRadio(pop, [
      { label: t('None'), value: 'none' },
      { label: t('Type'), value: 'type' },
      { label: t('Modified'), value: 'modified' },
      { label: t('Size'), value: 'size' },
    ], this._groupBy, (v) => {
      this._groupBy = v;
      this._collapsedGroups.clear();
      localStorage.setItem('fileExplorerGroupBy', v);
      this._renderItems();
      rebuild();
    });

    // Section: Columns (only in list mode)
    if (this._viewMode === 'list') {
      this._viewMenuSep(pop);
      this._viewMenuSection(pop, tc('table', 'Columns'));
      for (const col of ALL_COLUMNS) {
        if (col.alwaysOn) continue;
        this._viewMenuCheckbox(pop, col.label, !!this._columns[col.key], (v) => {
          this._columns[col.key] = v;
          _saveColumns(this._columns);
          this._renderSortHeader();
          this._renderItems();
        });
      }
    }

    // Position: align right edge to anchor right edge
    requestAnimationFrame(() => {
      const anchorRect = anchor.getBoundingClientRect();
      const popRect = pop.getBoundingClientRect();
      const left = anchorRect.right - popRect.width;
      pop.style.left = Math.max(4, left) + 'px';
    });
  }

  _viewMenuSection(pop, title) {
    const el = document.createElement('div');
    el.className = 'file-view-menu-section';
    el.textContent = title;
    pop.appendChild(el);
  }

  _viewMenuSep(pop) {
    const el = document.createElement('div');
    el.className = 'file-view-menu-sep';
    pop.appendChild(el);
  }

  _viewMenuRadio(pop, options, current, onChange) {
    for (const opt of options) {
      const row = document.createElement('div');
      row.className = 'file-view-menu-item';
      if (opt.value === current) row.classList.add('active');
      const radio = document.createElement('span');
      radio.className = 'file-view-menu-radio';
      radio.textContent = opt.value === current ? '\u25CF' : '\u25CB';
      const label = document.createElement('span');
      label.textContent = opt.label;
      label.style.flex = '1';
      row.append(radio, label);
      row.onclick = (e) => { e.stopPropagation(); onChange(opt.value); };
      pop.appendChild(row);
    }
  }

  _viewMenuCheckbox(pop, label, checked, onChange) {
    const row = document.createElement('div');
    row.className = 'file-view-menu-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = checked;
    cb.style.width = '13px';
    cb.style.height = '13px';
    cb.style.accentColor = 'var(--accent)';
    const txt = document.createElement('span');
    txt.textContent = label;
    row.append(cb, txt);
    row.onclick = (e) => {
      e.stopPropagation();
      if (e.target !== cb) cb.checked = !cb.checked;
      onChange(cb.checked);
    };
    pop.appendChild(row);
  }

  _persistSettings() {
    _saveSettings({
      showHidden: this._showHidden,
      mixedSort: this._mixedSort,
      defaultSort: this._sortBy,
      defaultSortAsc: this._sortAsc,
      bookmarksVisible: this._bookmarksPanelVisible,
      previewVisible: this._previewVisible,
    });
  }

  // ── Column configuration ──
  _getVisibleColumns() {
    // Phone (design-mobile-gaps #6): the Size/Modified columns landed at
    // x 400–620 on a 390 px viewport — off-screen, and the list scrolled
    // sideways. ONE column there; the user's column choice is untouched.
    if (this.app.isMobile) return ALL_COLUMNS.filter(c => c.key === 'name');
    return ALL_COLUMNS.filter(c => c.alwaysOn || this._columns[c.key]);
  }

  _showColumnMenu(x, y) {
    const menuItems = ALL_COLUMNS.map(col => {
      const checked = col.alwaysOn || this._columns[col.key];
      return {
        label: (checked ? '\u2611 ' : '\u2610 ') + col.label,
        disabled: !!col.alwaysOn,
        action: () => {
          this._columns[col.key] = !this._columns[col.key];
          _saveColumns(this._columns);
          this._renderSortHeader();
          this._renderItems();
        },
      };
    });
    menuItems.push({ separator: true });
    menuItems.push({ label: t('Auto-fit column widths'), action: () => this._autoFitColumns() });
    showContextMenu(x, y, menuItems);
  }

  // Host query-param suffix for GET URLs / body field for POSTs (Files
  // cross-host). Empty string / no field when browsing the local machine.
  _hp() { return hostParam(this._host); } // THE host spelling (file-download.js) — the viewers' Download shares it
  _hb(obj = {}) { return this._host ? { ...obj, host: this._host } : obj; }
  // verify-r6 E1: WHERE an operation acts, frozen when the user starts it — the folder and the machine this explorer
  // shows NOW. Every op that awaits a dialog (a confirm, a name) builds its paths and its host from this snapshot, never
  // from the live `currentPath` / `_host` after the await: a layout sync from another client (layout.js setHost +
  // navigate) moves this window while the dialog is open, and "Delete "build"?" deleted a "build" in ANOTHER folder or
  // on another machine (the approval census — test-approval-census CAPTURE rule).
  _here() {
    const dir = this.currentPath, host = this._host || '';
    return Object.freeze({ dir, host, hp: host ? `&host=${encodeURIComponent(host)}` : '', hb: (obj = {}) => (host ? { ...obj, host } : obj), path: (n) => dir + '/' + n });
  }
  /** WHAT AN ACT IS DONE TO (主开发 r20098): the folder and the machine that the list on show was READ FROM. Another device of the person's may have put this window on another machine by now (layout.js), and the same path there is
   *  another folder, often with the same names. `at`: where it stood as a menu was opened · `folder: false`: a paste, whose entry names its folder. → where, for the whole act, or null: nothing is done, and it is said */
  _acts(at = null, { folder = true } = {}) {
    const here = at || this._here(), read = this._listHost !== null && this._listHost === (this._host || '');
    if (read && here.host === this._listHost && (!folder || here.dir === this.currentPath)) return here;
    showToast(read ? t('Nothing was done: this window shows another folder by now') : t('Nothing was done: this folder has not been read yet'), { type: 'error' }); return null;
  }
  /** the machine a question names, '' where the person has this one alone */
  _machineOf(here) { return here.host ? this._hostName(here.host) : Object.keys(this._hostNames || {}).length ? t('this machine') : ''; }

  async _refreshHostOptions() {
    try {
      const r = await fetch('/api/hosts'); const d = await r.json();
      const cur = this._host;
      this._hostSelect.innerHTML = `<option value="">${escHtml(t('Local'))}</option>`;
      this._hostNames = {};
      for (const h of d?.hosts || []) {
        const o = document.createElement('option');
        o.value = h.id; o.textContent = h.name;
        this._hostSelect.appendChild(o);
        this._hostNames[h.id] = h.name;
      }
      this._hostSelect.value = cur;
      this._renderBookmarks(); // host names may resolve after first render
    } catch {}
  }

  _hostName(id) { return (this._hostNames || {})[id] || id; }
  /** the machine rename's follow G5: a machine renamed while this window is open — its option, its bookmarks' badges and (when it is the
   *  machine browsed) the title read the new name at once (the next navigation reads the option) */
  _hostRenamed(r) {
    if (!r || !r.hostId) return;
    for (const o of this._hostSelect.options) if (o.value === r.hostId) o.textContent = r.to;
    if (this._hostNames) this._hostNames[r.hostId] = r.to;
    try { this._renderBookmarks(); } catch { }
    if (this._host === r.hostId && this.currentPath) this.app.wm.setTitle(this.winInfo.id, r.to + ': ' + frontTruncate(this.currentPath));
  }

  // Switch which host this explorer browses (programmatic — bookmark click,
  // remote layout sync). navigate:false skips the home load (caller navigates).
  setHost(hostId, { navigate = true } = {}) {
    const h = hostId || '';
    if (h === (this._host || '')) return;
    this._host = h;
    this._hostSelect.value = h;
    this.winInfo._explorerHost = h;
    if (this.winInfo._openSpec) this.winInfo._openSpec.host = h || undefined;
    // THE LIST GOES WITH ITS MACHINE: what was read from the one before, and what was picked in it, is no list of this one; a read that is still out is of that one too
    this._navSeq++; this._listHost = null; this.items = []; this._renderOrder = []; this._selection.clear(); this._selAnchor = null; if (this._selectMode) this._exitSelectMode();
    this.listEl.style.opacity = ''; this.listEl.innerHTML = `<div class="empty-hint">${escHtml(t('Loading…'))}</div>`;
    if (navigate) this._loadHome();
  }

  /** Another device of the person's has this window at `dir` on `hostId` (layout.js). On another machine the same path is another folder: it is read anew, also where it is spelled alike */
  follow(hostId, dir) {
    const other = (this._host || '') !== (hostId || ''); if (other) this.setHost(hostId, { navigate: !dir });
    if (dir && (other || this.winInfo._explorerPath !== dir)) this.navigate(dir);
  }

  async _loadHome({ attended = false } = {}) { try { const r = await fetch('/api/home?_=1' + this._hp()); const d = await r.json(); this.navigate(d.home || '/', { attended }); } catch { this.navigate('/', { attended }); } }   // B-23e5 (a): a window a press opened with no folder lists the home as that press

  // Receive a file dragged from ANOTHER explorer window into this one. Uses
  // the copy endpoint's smart routing: same host -> remote cp; different host
  // (or host<->local) -> server relay. Dropping into the SAME dir on the SAME
  // host is a no-op (avoids a pointless self-copy).
  async _receiveDraggedFile(srcPath, srcHost) {
    const here = this._acts(); if (!here) return;
    const destHost = here.host;
    const base = srcPath.replace(/\/+$/, '').split('/').pop();
    const destPath = (here.dir.endsWith('/') ? here.dir : here.dir + '/') + base;
    if (srcHost === destHost && srcPath === destPath) return; // same place
    const sameHost = srcHost === destHost;
    const label = sameHost ? '' : ` (${srcHost || t('local')} -> ${destHost || t('local')})`;
    try {
      // progress:1 like _paste (2.215.0): a cross-host folder drag runs the
      // tar relay for the whole transfer inside ONE request — without an op to
      // poll the drop showed NOTHING until the terminal toast and users
      // re-dragged, stacking concurrent relays.
      const body = { src: srcPath, dest: destPath, progress: 1 };
      if (srcHost) body.srcHost = srcHost;
      if (destHost) body.destHost = destHost;
      if (sameHost && destHost) body.host = destHost; // same remote host -> remote cp
      const r = await fetch('/api/file/copy', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || d.error) { showToast(t('Copy failed: {msg}', { msg: (d.error && fsErrorText(d)) || r.status }), { type: 'error' }); return; }
      if (d.opId) {
        const out = await this._trackTransferOp(d.opId, t('Copying {name}…', { name: base }), destPath);
        if (out.cancelled) return;
        if (!out.ok) {
          const why = out.error === 'exists' ? t('"{name}" already exists here', { name: base }) : (out.error || t('unknown error'));
          showToast(t('Copy failed: {msg}', { msg: why }), { type: 'error' });
          return;
        }
      }
      showToast(t('Copied {name}', { name: base + label }));
      this.refresh();
    } catch (e) { showToast(t('Copy failed: {msg}', { msg: e.message }), { type: 'error' }); }
  }

  // A listing can legitimately take seconds (?host= = a per-op ssh round trip,
  // the device-connect ladder, a slow mount). Two failures came out of having
  // NO pending state: the pane kept rendering the PREVIOUS directory so the
  // click read as dead (users re-clicked), and two in-flight navigations raced
  // — the SLOWER (older) reply overwrote the newer directory. Grace timer keeps
  // fast local navigation flicker-free.
  _navPending(dirPath, seq) {
    let el = null;
    const timer = setTimeout(() => {
      el = document.createElement('div');
      el.className = 'empty-hint';
      el.textContent = t('Loading {path}…', { path: dirPath });
      this.listEl.prepend(el);
      this.listEl.style.opacity = '0.55';
    }, 300);
    return () => {
      clearTimeout(timer);
      el?.remove();
      // only the CURRENT navigation may clear the dim — a superseded one
      // finishing late would otherwise undim while the newer load is still out
      if (seq === this._navSeq) this.listEl.style.opacity = '';
    };
  }

  /** `attended`: the person's own Refresh (B-23e5 r275 / r316 / r336: the ONE marked door) — the hub tries the listing once even when
   *  it remembers the folder as dead; after a STORAGE refusal no probe is asked at all, after any other it is asked unmarked */
  async navigate(dirPath, { attended = false } = {}) {
    const seq = ++this._navSeq, from = this._host || '';
    const init = attended ? { headers: ATTENDED_HEADERS } : undefined;
    const donePending = this._navPending(dirPath, seq);
    try {
      this._renderLimit = 100; // reset batch on navigation
      // r336: the probe («is it a file?») runs only after a refusal that is not the storage's — one press, one worker
      const { data, info } = await listingAndProbe(fetch, `/api/files?path=${encodeURIComponent(dirPath)}${this._hp()}`, `/api/file/info?path=${encodeURIComponent(dirPath)}${this._hp()}`, init);
      if (seq !== this._navSeq) return; // a newer navigation superseded this one
      if (data.error) {
        // If path is a file (not a directory), open it in a viewer
        if (info && !info.isDirectory) { this.app.openFile(dirPath, dirPath.split('/').pop(), { host: this._host || undefined, attended }); return; }   // B-23e5: a pressed path that is a file opens by the same press
        throw Object.assign(new Error(fsErrorText(data)), { agentOld: isAgentOld(data.code), noAnswer: /^storage_/.test(String(data.code || '')) }); // verify-r2: a refusal in the reader's language; B-bd27 X1: an old agent's refusal keeps its door
      }
      if (this.currentPath !== data.path) { this._selection.clear(); this._selAnchor = null; if (this._selectMode) this._exitSelectMode(); }
      this._drawPath(data.path, attended); this.currentPath = data.path; this.items = data.items; this._listHost = from;
      this.winInfo._explorerPath = data.path; // for layout persistence
      if (this.winInfo._openSpec) { this.winInfo._openSpec.path = data.path; this.winInfo._openSpec.host = this._host || undefined; }
      const hostName = this._host ? (this._hostSelect.selectedOptions[0]?.textContent || this._host) : '';
      this.app.wm.setTitle(this.winInfo.id, (hostName ? hostName + ': ' : '') + frontTruncate(data.path));
      this._renderItems();
      this._phone?.paint(data.path);
    } catch (err) {
      if (seq !== this._navSeq) return; // superseded — its error is not this view's truth
      if (err && err.noAnswer && !this.currentPath && dirPath) { this._drawPath(dirPath, attended); this.currentPath = dirPath; this.winInfo._explorerPath = dirPath; }   // row B-e5ba: a window that comes back while its storage does not answer keeps its folder: ↻ asks for it again, and the layout does not forget it
      this.listEl.innerHTML = `<div class="empty-hint" style="color:var(--red)">${escHtml(err.message)}</div>`;
      if (err && err.agentOld) { const d = document.createElement('div'); d.className = 'empty-hint empty-hint-door'; d.style.flexBasis = '100%'; d.style.gridColumn = '1 / -1'; d.append(agentUpdateDoor(this._host, { cls: 'btn-cancel agent-update-door', app: this.app })); this.listEl.append(d); } // B-bd27 X1: its own slot (never inside the red words)
    } finally { donePending(); }
  }

  _renderSortHeader() {
    this.sortHeader.innerHTML = '';
    this.sortHeader.style.display = this._viewMode === 'list' ? '' : 'none';
    // Icon spacer to align with file-icon in rows
    const iconSpacer = document.createElement('span');
    iconSpacer.style.cssText = 'width:16px;flex-shrink:0;padding:0 2px';
    this.sortHeader.appendChild(iconSpacer);
    const visCols = this._getVisibleColumns();
    for (const col of visCols) {
      const el = document.createElement('span');
      el.className = 'file-sort-col';
      el.style.width = `var(--col-${col.key}-w, ${col.defaultWidth}px)`;
      el.style.flexShrink = '0';
      el.style.position = 'relative';
      const arrow = this._sortBy === col.key ? (this._sortAsc ? ' \u25B2' : ' \u25BC') : '';
      el.textContent = col.label + arrow;
      el.onclick = () => {
        if (this._sortBy === col.key) this._sortAsc = !this._sortAsc;
        else { this._sortBy = col.key; this._sortAsc = col.key === 'name'; }
        this._persistSettings();
        this._renderSortHeader();
        this._renderItems();
      };

      // Resize handle on every column (name column adjusts flex min-width)
      const handle = document.createElement('div');
      handle.className = 'file-col-resize-handle';
      handle.addEventListener('pointerdown', (e) => { // THE DOOR (verify r2 census): captured on the handle, fed by the one feed
        if (e.button !== 0 || e.isPrimary === false) return;
        e.stopPropagation();
        this._startColumnResize(col, el, e, handle);
      });
      handle.addEventListener('mousedown', (e) => { if (e.button === 0) { e.preventDefault(); e.stopPropagation(); } }); // the compat press: no selection, no sort
      el.appendChild(handle);

      this.sortHeader.appendChild(el);
    }
  }

  _startColumnResize(col, headerEl, startEvent, handle = null) {
    const startX = startEvent.clientX;
    const startWidth = headerEl.offsetWidth; // layout px — gBCR is viewport px and compounded ×zoomⁿ into localStorage (F4)
    let currentWidth = startWidth;
    let rafId = null;
    let moved = false;
    const varName = `--col-${col.key}-w`;

    const onMove = (e) => {
      moved = true;
      const dx = (e.clientX - startX) / uiScale(); // viewport→layout px
      currentWidth = Math.max(20, startWidth + dx);
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        this._el.style.setProperty(varName, currentWidth + 'px');
      });
    };

    const onUp = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      this._columnWidths[col.key] = Math.round(currentWidth);
      this._saveColumnWidths();
      this._el.style.setProperty(varName, Math.round(currentWidth) + 'px');
      // Suppress the click event that fires after mouseup to prevent re-sort
      if (moved) {
        headerEl.addEventListener('click', (e) => { e.stopImmediatePropagation(); }, { once: true, capture: true });
      }
    };

    startPointerDrag(handle || headerEl, startEvent, { onMove, onEnd: onUp });
  }

  // Full teardown (audit 2.81.0 — FileExplorer previously had NO dispose: the
  // ws.onGlobal closure + ResizeObserver + in-flight upload XHRs outlived the
  // window and pinned the instance + its detached DOM tree forever).
  dispose() {
    this._disposed = true;   // r7421 (5): a press or a ring that ends after the window closed refreshes nothing (refresh())
    if (this._bkHandler) { this.app.ws.offGlobal(this._bkHandler); this._bkHandler = null; }
    this._offBkLift?.(); this._offBkLift = null;
    if (this._previewRO) { this._previewRO.disconnect(); this._previewRO = null; }
    if (this._activeUploads) for (const u of this._activeUploads.values()) { try { u.xhr?.abort(); } catch {} }
    try { this._previewEl?._viewerCtl?.abort(); } catch {} // preview-panel viewer listeners (image pan etc.)
  }

  _getExtension(name) {
    const idx = name.lastIndexOf('.');
    return idx > 0 ? name.slice(idx + 1).toLowerCase() : '';
  }

  _getSortedItems() {
    let items = [...this.items];
    if (!this._showHidden) items = items.filter(i => !i.name.startsWith('.'));

    const sortFn = (a, b) => {
      let cmp = 0;
      if (this._sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (this._sortBy === 'size') cmp = (a.size || 0) - (b.size || 0);
      else if (this._sortBy === 'modified') cmp = (a.modified || 0) - (b.modified || 0);
      else if (this._sortBy === 'created') cmp = (a.created || 0) - (b.created || 0);
      else if (this._sortBy === 'type') cmp = this._getExtension(a.name).localeCompare(this._getExtension(b.name));
      return this._sortAsc ? cmp : -cmp;
    };

    if (this._mixedSort) {
      items.sort(sortFn);
      return items;
    }

    // Dirs first, then sort within each group
    const dirs = items.filter(i => i.isDirectory);
    const files = items.filter(i => !i.isDirectory);
    dirs.sort(sortFn);
    files.sort(sortFn);
    return [...dirs, ...files];
  }

  _formatDate(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    return when(d);   // lane ui-language: the ONE formatter, the near shape 主开发 ruled (today «06:33», this year «11/12 06:33»)
  }

  _renderItems() {
    if (this._listHost === null) return;   // no list was read from the machine this window is on: what stands there says so, never «empty» (an upload's end draws too)
    const sorted = this._getSortedItems();
    this._renderOrder = sorted.map(i => i.name);
    this.listEl.innerHTML = '';
    this.listEl.className = 'file-list' + (this._viewMode === 'icon' ? ' icon-view' : '');
    // lane ui-needs-a-button (phone-23): every entry here is hidden — the empty list says so, its door on the line
    if (!sorted.length && Array.isArray(this.items) && this.items.length && !this._showHidden) {
      this.listEl.appendChild(needLine({ words: t('This folder is empty — {n} hidden files', { n: this.items.length }), tone: 'info', cls: 'empty-hint', doors: [
        { label: t('Show hidden files'), kind: 'secondary', door: 'show-hidden', run: () => { this._showHidden = true; this._persistSettings(); this._renderItems(); } }] }));
      return;
    }

    const groups = this._groupItems(sorted);
    if (groups) {
      // Grouped rendering
      if (this._viewMode === 'icon') this.listEl.classList.add('grouped');
      let totalRendered = 0;
      for (const [groupName, groupItems] of groups) {
        const isCollapsed = this._collapsedGroups.has(groupName);

        const header = document.createElement('div'); header.className = 'file-group-header';
        const chevron = document.createElement('span'); chevron.className = 'file-group-chevron';
        chevron.textContent = isCollapsed ? '\u25B6' : '\u25BC';
        const label = document.createElement('span'); label.className = 'file-group-label';
        label.textContent = groupName;
        const count = document.createElement('span'); count.className = 'file-group-count';
        count.textContent = groupItems.length;
        header.append(chevron, label, count);
        header.onclick = () => {
          if (this._collapsedGroups.has(groupName)) this._collapsedGroups.delete(groupName);
          else this._collapsedGroups.add(groupName);
          this._renderItems();
        };
        this.listEl.appendChild(header);

        if (isCollapsed) continue;

        const body = document.createElement('div'); body.className = 'file-group-body';
        if (this._viewMode === 'icon') body.classList.add('icon-view');
        const visible = groupItems.slice(0, Math.max(0, this._renderLimit - totalRendered));
        for (const item of visible) {
          body.appendChild(this._renderFileItem(item));
        }
        totalRendered += visible.length;
        this.listEl.appendChild(body);
        if (totalRendered >= this._renderLimit) break;
      }
      const totalItems = [...groups.values()].reduce((sum, g) => sum + g.length, 0);
      const remaining = totalItems - this._renderLimit;
      if (remaining > 0) {
        const loadMoreBtn = document.createElement('div'); loadMoreBtn.className = 'file-load-more';
        loadMoreBtn.textContent = t('Load more ({n} remaining)', { n: remaining });
        loadMoreBtn.onclick = () => { this._renderLimit += 100; this._renderItems(); };
        this.listEl.appendChild(loadMoreBtn);
      }
    } else {
      // Flat rendering (no grouping)
      const visible = sorted.slice(0, this._renderLimit);
      for (const item of visible) {
        this.listEl.appendChild(this._renderFileItem(item));
      }
      const remaining = sorted.length - this._renderLimit;
      if (remaining > 0) {
        const loadMoreBtn = document.createElement('div'); loadMoreBtn.className = 'file-load-more';
        loadMoreBtn.textContent = t('Load more ({n} remaining)', { n: remaining });
        loadMoreBtn.onclick = () => { this._renderLimit += 100; this._renderItems(); };
        this.listEl.appendChild(loadMoreBtn);
      }
    }
    // Inline progress rows for uploads targeting the current directory.
    // (This call was lost in a refactor — domRefs stayed empty, so progress
    // updates were no-ops and the documented inline bars never rendered.)
    this._renderUploadRows();
    // Select mode survives a refresh (a delete refreshes): drop names that no
    // longer exist and re-count, so the bar never claims a vanished row.
    if (this._selectMode) {
      const live = new Set(this._renderOrder);
      for (const n of [...this._selection]) if (!live.has(n)) this._selection.delete(n);
      this._renderSelectBar();
    }
    this._applySelectionClasses();
  }

  // Apply .selected (multi-select) and .cut-pending (clipboard cut) classes
  _applySelectionClasses() {
    const clip = this.app._fileClipboard;
    const cutNames = new Set(
      clip && clip.op === 'cut'
        ? clip.paths.filter(p => p.substring(0, p.lastIndexOf('/')) === this.currentPath).map(p => p.split('/').pop())
        : []
    );
    this.listEl.querySelectorAll('.file-item, .file-icon-cell').forEach(el => {
      el.classList.toggle('selected', this._selection.has(el.dataset.name));
      el.classList.toggle('cut-pending', cutNames.has(el.dataset.name));
    });
  }

  // Click with ctrl/shift multi-select semantics (shared by list + icon views)
  _onItemClick(e, item) {
    const name = item.name;
    if (this._selectMode) {
      // every tap toggles (the ctrl-click semantics without a key)
      if (this._selection.has(name)) this._selection.delete(name);
      else this._selection.add(name);
      this._selAnchor = name;
      this._applySelectionClasses();
      this._renderSelectBar();
      return;
    }
    if (e.shiftKey && this._selAnchor) {
      const a = this._renderOrder.indexOf(this._selAnchor), b = this._renderOrder.indexOf(name);
      if (a >= 0 && b >= 0) this._selection = new Set(this._renderOrder.slice(Math.min(a, b), Math.max(a, b) + 1));
    } else if (e.ctrlKey || e.metaKey) {
      if (this._selection.has(name)) this._selection.delete(name);
      else this._selection.add(name);
      this._selAnchor = name;
    } else {
      this._selection = new Set([name]);
      this._selAnchor = name;
    }
    this._applySelectionClasses();
    if (this._selection.size === 1) {
      const only = [...this._selection][0];
      const it = this.items.find(i => i.name === only);
      this._selectedPath = it && !it.isDirectory ? this.currentPath + '/' + only : null;
    } else this._selectedPath = null;
    this._updatePreview();
  }

  /** Enter touch multi-select (design-mobile-gaps #6). `name` = the row the
   *  long-press landed on (already selected by _showContextMenu). */
  _enterSelectMode(name) {
    this._selectMode = true;
    if (name) this._selection = new Set([name]);
    this._applySelectionClasses();
    this._renderSelectBar();
  }

  _exitSelectMode() {
    this._selectMode = false;
    this._selection.clear();
    this._selAnchor = null;
    this._applySelectionClasses();
    this._renderSelectBar();
  }

  _renderSelectBar() {
    const bar = this._selectBar;
    if (!bar) return;
    if (!this._selectMode) { bar.style.display = 'none'; bar.textContent = ''; return; }
    bar.style.display = '';
    bar.textContent = '';
    const n = this._selection.size;
    const count = document.createElement('span'); count.className = 'file-select-count';
    count.textContent = t('{n} selected', { n });
    // verbs are DISABLED at zero selected (never a silent no-op tap); the bar
    // re-renders on every toggle so `n` is always the current count
    const mk = (label, fn, cls = '', needsSel = true) => { const b = document.createElement('button'); b.className = 'file-select-btn' + (cls ? ' ' + cls : ''); b.textContent = label; b.disabled = needsSel && !n; b.onclick = fn; return b; };
    const sel = () => [...this._selection];
    bar.append(count,
      mk(t('All'), () => { this._selection = new Set(this._renderOrder); this._applySelectionClasses(); this._renderSelectBar(); }, '', false),
      mk(t('Copy'), () => { this._clipboardSet('copy'); this._exitSelectMode(); }),
      mk(t('Cut'), () => { this._clipboardSet('cut'); this._exitSelectMode(); }),
      mk(t('Compress'), () => { this._compressSelection(sel()); this._exitSelectMode(); }),
      mk(t('Delete'), () => this._deleteSelection(), 'file-select-danger'),
      mk(t('Done'), () => this._exitSelectMode(), 'file-select-done', false));
  }

  _renderFileItem(item) {
    const fullPath = this.currentPath + '/' + item.name;

    if (this._viewMode === 'icon') {
      const cell = document.createElement('div'); cell.className = 'file-icon-cell';
      cell.dataset.name = item.name; cell.dataset.isDir = item.isDirectory;
      const icon = document.createElement('div');
      icon.className = 'file-icon-large fic-' + (item.isDirectory ? 'folder' : getCategory(this._getExtension(item.name)));
      icon.innerHTML = item.isDirectory ? FILE_ICONS.folder : getFileIcon(item.name);
      const label = document.createElement('div'); label.className = 'file-icon-label'; label.textContent = item.name;
      cell.append(icon, label);
      cell.draggable = true;
      cell.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', fullPath); e.dataTransfer.setData('application/x-file-path', fullPath); e.dataTransfer.setData('application/x-file-host', this._host || ''); if (item.isDirectory) e.dataTransfer.setData('application/x-folder-path', fullPath); });
      cell.addEventListener('click', (e) => this._onItemClick(e, item));
      cell.addEventListener('dblclick', () => {
        if (this._selectMode) return; // every tap toggles in Select mode (verifier r2: a quick double-tap navigated and dropped the mode)
        if (item.isDirectory) this.navigate(fullPath, { attended: true });   // B-23e5: a folder or a file opened by a person's double-click
        else this.app.openFile(fullPath, item.name, { host: this._host || undefined, attended: true });
      });
      return cell;
    } else {
      const row = document.createElement('div'); row.className = 'file-item';
      row.dataset.name = item.name; row.dataset.isDir = item.isDirectory;
      const iconEl = document.createElement('span');
      iconEl.className = 'file-icon fic-' + (item.isDirectory ? 'folder' : getCategory(this._getExtension(item.name)));
      iconEl.innerHTML = item.isDirectory ? FILE_ICONS.folder : getFileIcon(item.name);
      row.appendChild(iconEl);

      const visCols = this._getVisibleColumns();
      for (const col of visCols) {
        if (col.key === 'name') {
          const nameEl = document.createElement('span'); nameEl.className = 'file-name'; nameEl.textContent = item.name;
          row.appendChild(nameEl);
        } else if (col.key === 'size') {
          const sizeEl = document.createElement('span'); sizeEl.className = 'file-meta file-size'; sizeEl.textContent = item.isDirectory || item.size == null ? '' : formatSize(item.size);   // B-3972 r11898: a size another machine could not read is not shown as «0 B»
          row.appendChild(sizeEl);
        } else if (col.key === 'modified') {
          const modEl = document.createElement('span'); modEl.className = 'file-meta file-modified';
          modEl.textContent = this._formatDate(item.modified);
          row.appendChild(modEl);
        } else if (col.key === 'created') {
          const crEl = document.createElement('span'); crEl.className = 'file-meta file-created';
          crEl.textContent = this._formatDate(item.created);
          row.appendChild(crEl);
        } else if (col.key === 'type') {
          const tyEl = document.createElement('span'); tyEl.className = 'file-meta file-type';
          tyEl.textContent = item.isDirectory ? t('dir') : (this._getExtension(item.name) || '-');
          row.appendChild(tyEl);
        }
      }

      row.draggable = true;
      row.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', fullPath); e.dataTransfer.setData('application/x-file-path', fullPath); e.dataTransfer.setData('application/x-file-host', this._host || ''); if (item.isDirectory) e.dataTransfer.setData('application/x-folder-path', fullPath); });
      row.addEventListener('click', (e) => this._onItemClick(e, item));
      row.addEventListener('dblclick', () => {
        if (this._selectMode) return; // every tap toggles in Select mode (verifier r2: a quick double-tap navigated and dropped the mode)
        if (item.isDirectory) this.navigate(fullPath, { attended: true });   // B-23e5: a folder or a file opened by a person's double-click
        else this.app.openFile(fullPath, item.name, { host: this._host || undefined, attended: true });
      });
      return row;
    }
  }

  /** 主开发 r7420 (3): a landing draws the path bar — EXCEPT a refresh of the folder on show while a person is typing in it (the
   *  field holds the focus, or holds text the person changed since the last draw): a finished copy's or upload's refresh, a
   *  mount's, never wipes a typed path. A navigation to another folder (the person's own Enter, a row, a crumb) draws as always;
   *  so does a landing after the person COMMITTED their text (Enter, a pick, leaving the field — the list it shows is then what
   *  the bar says) and the person's own ↻ (`attended`) */
  _drawPath(p, attended = false) {
    const typing = p === this.currentPath && !attended && !this._pathCommitted && (document.activeElement === this.pathInput || this.pathInput.value !== this._pathDrawn);
    if (!typing) { this.pathInput.value = p; this._pathDrawn = p; this._pathCommitted = false; }
  }

  navigateUp({ attended = false } = {}) { this.navigate(this.currentPath.replace(/\/[^/]+\/?$/, '') || '/', { attended }); }   // B-23e5: the Up press passes attended
  refresh({ attended = false } = {}) { if (this._disposed) return; this.navigate(this.currentPath, { attended }); }   // r7421 (5): a closed window's explorer lists nothing   // the Refresh button's press passes attended; a refresh after a delete, a host change: none

  
  

  // ── Upload popover menu (Chrome download-button style) ──
  

  

  

  

  // ── Upload with inline file-list progress ──
  

  // Render upload-in-progress rows for current directory. Called from _renderItems.
  

  

  

  // Background (empty area) right-click
  

  // Shared manual menu builder (supports {sep:true} dividers + lazy submenus)
  

  // ── Clipboard (copy/cut/paste), duplicate, compress, extract, properties ──

  

  

  

  

  

  

  

  

  
  

  _getFileExtension(name) {
    const dot = name.lastIndexOf('.');
    if (dot <= 0) return t('(no extension)');
    return name.substring(dot).toLowerCase();
  }

  _getModifiedGroup(ts) {
    if (!ts) return t('Unknown');
    const now = new Date();
    const d = new Date(ts);
    const diffMs = now - d;
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today - 86400000);
    const fileDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());

    if (fileDay >= today) return t('Today');
    if (fileDay >= yesterday) return t('Yesterday');
    if (diffDays < 7) return t('This Week');
    if (diffDays < 30) return t('This Month');
    return t('Older');
  }

  _getSizeGroup(size) {
    if (size == null) return t('Unknown');
    if (size < 1024) return t('Tiny (<1 KB)');
    if (size < 102400) return t('Small (<100 KB)');
    if (size < 1048576) return t('Medium (<1 MB)');
    if (size < 10485760) return t('Large (<10 MB)');
    return t('Huge (>10 MB)');
  }

  _groupItems(sorted) {
    if (this._groupBy === 'none') return null;

    const groups = new Map();
    for (const item of sorted) {
      let key;
      if (this._groupBy === 'type') {
        key = item.isDirectory ? t('Folders') : this._getFileExtension(item.name);
      } else if (this._groupBy === 'modified') {
        key = this._getModifiedGroup(item.modified);
      } else if (this._groupBy === 'size') {
        key = item.isDirectory ? t('Folders') : this._getSizeGroup(item.size);
      }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }

    if (this._groupBy === 'modified') {
      const order = [t('Today'), t('Yesterday'), t('This Week'), t('This Month'), t('Older'), t('Unknown')];
      return new Map(order.filter(k => groups.has(k)).map(k => [k, groups.get(k)]));
    }
    if (this._groupBy === 'size') {
      const order = [t('Folders'), t('Tiny (<1 KB)'), t('Small (<100 KB)'), t('Medium (<1 MB)'), t('Large (<10 MB)'), t('Huge (>10 MB)'), t('Unknown')];
      return new Map(order.filter(k => groups.has(k)).map(k => [k, groups.get(k)]));
    }
    const result = new Map();
    if (groups.has(t('Folders'))) { result.set(t('Folders'), groups.get(t('Folders'))); groups.delete(t('Folders')); }
    const extKeys = [...groups.keys()].sort();
    for (const k of extKeys) result.set(k, groups.get(k));
    return result;
  }

  // lane path-field: the path bar is THE path field — Enter or a picked candidate goes there (Tab completes into a
  // folder), leaving the bar with another folder typed goes there too; one that does not exist says so and stays put.
  // The machine is the window's own (this._host). No folder button: this window IS the browser. A RELATIVE name resolves
  // against the folder on show first (B-d027, lane phone-files-door: `payments` typed at ~/work stayed 「未生效」).
  _setupPathAutocomplete() {
    this._pathField = pathField(this.pathInput, {
      host: () => this._host || null, kind: 'folder', create: 'never', picker: false, id: 'file-explorer-path', personOnly: true,   // B-b589: leaving it navigates: only a person's text
      bases: () => (this.currentPath ? [{ path: this.currentPath, label: t('this folder') }] : []),
      // B-23e5: the field's Enter and a picked row are a person's press (marked); leaving the field (blur) and an api set are not
      // r7420 (3): committed text (Enter, a pick, leaving the field) is no longer «typing» — _drawPath reads _pathCommitted
      onCommit: (info) => { this._pathCommitted = true; if (info && info.path && info.path !== this.currentPath) this.navigate(info.path, { attended: info.how === 'enter' || info.how === 'pick' }); },
    });
  }

  _autoFitColumns() {
    const classMap = { size: '.file-size', modified: '.file-modified', created: '.file-created', type: '.file-type' };
    for (const col of this._getVisibleColumns().filter(c => !c.alwaysOn)) {
      const sel = classMap[col.key];
      if (!sel) continue;
      let maxW = 40;
      for (const cell of this.listEl.querySelectorAll(sel)) {
        const sw = cell.style.width; cell.style.width = 'auto'; cell.style.whiteSpace = 'nowrap';
        const w = cell.scrollWidth + 8;
        cell.style.width = sw; cell.style.whiteSpace = '';
        if (w > maxW) maxW = w;
      }
      this._columnWidths[col.key] = Math.round(maxW);
      this._el.style.setProperty(`--col-${col.key}-w`, Math.round(maxW) + 'px');
    }
    this._saveColumnWidths();
  }

  // ── Preview Panel ──

  _updatePreviewLayout() {
    if (!this._previewVisible || this._previewPanel.classList.contains('hidden')) return;
    const rect = this._contentArea.getBoundingClientRect();
    const isWide = rect.width > rect.height * 1.3;
    this._contentArea.classList.toggle('preview-horizontal', isWide);
    this._contentArea.classList.toggle('preview-vertical', !isWide);
  }

  async _updatePreview() {
    if (!this._previewVisible) return;
    if (!this._selectedPath) {
      this._previewTitle.textContent = t('No file selected');
      this._previewContent.innerHTML = `<div class="empty-hint">${escHtml(t('Select a file to preview'))}</div>`;
      return;
    }
    const fp = this._selectedPath;
    const name = fp.split('/').pop();
    const ext = name.split('.').pop().toLowerCase();
    const rawUrl = `/api/file/raw?path=${encodeURIComponent(fp)}${this._hp()}`;
    this._previewTitle.textContent = name;
    this._previewContent.innerHTML = `<div class="empty-hint">${escHtml(t('Loading...'))}</div>`;

    try {
      // Try dedicated viewer first (reuses FileViewer.renderInto for all formats)
      this._previewContent.innerHTML = '';
      const rendered = await FileViewer.renderInto(this._previewContent, fp, name, this.app, this._host || '');
      if (rendered) return;

      // Fallback: text preview for non-binary files
      const infoRes = await fetch(`/api/file/info?path=${encodeURIComponent(fp)}${this._hp()}`);
      const info = await infoRes.json();
      if (info.error) { this._previewContent.innerHTML = `<div class="empty-hint">${escHtml(info.error)}</div>`; return; }
      if (info.isBinary) {
        this._previewContent.innerHTML = `<div class="empty-hint">${escHtml(t('{size} binary file', { size: formatSize(info.size) }))}</div>`;
        return;
      }
      if (info.size > 512 * 1024) {
        this._previewContent.innerHTML = `<div class="empty-hint">${escHtml(t('{size} — too large to preview', { size: formatSize(info.size) }))}</div>`;
        return;
      }
      const res = await fetch(`/api/file/content?path=${encodeURIComponent(fp)}${this._hp()}`);
      const data = await res.json();
      if (data.error) { this._previewContent.innerHTML = `<div class="empty-hint">${escHtml(data.error)}</div>`; return; }
      const pre = document.createElement('pre');
      pre.className = 'file-preview-code';
      pre.textContent = data.content;
      this._previewContent.appendChild(pre);
    } catch (err) {
      this._previewContent.innerHTML = `<div class="empty-hint">${escHtml(t('Error: {msg}', { msg: err.message }))}</div>`;
    }
  }

}

export { FileExplorer };

// Upload + file-operation clusters live in their own modules (2.92.0 split).
installExplorerUploads(FileExplorer);
installExplorerOps(FileExplorer);
