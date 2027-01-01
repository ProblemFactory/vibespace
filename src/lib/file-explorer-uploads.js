import { escHtml, createPopover, formatSize, uploadFilesBatched, postWithProgress, getStateSync, showToast } from './utils.js';
import { startProgress, record as recordUploadBytes, resend as resendUploadBytes, pause as pauseUpload, filesDone as uploadFilesDone, filesSentOf, fileSentBytes, view as uploadView } from '../upload-progress.js';   // B-bf17: the upload's line, ONE model
import { uploadLineWords, lineTicker } from './upload-line.js';
import { resumeRoad, RESUME_FROM } from './upload-resume.js';   // B-e0c3: a file of one piece or more goes on after a break
import { askUploadStands, skippedWords } from './upload-ask.js';   // B-1db4: asked before anything is sent
import { listNames, retryAfter } from '../upload-plan.js';
import { fsErrorText, rowEndLook } from './file-explorer-ops.js';   // B-1db4: a refusal by code in the reader's language · r7975: a transfer row's end look
import { getFileIcon } from './file-types.js';
import { FILE_ICONS, UI_ICONS } from './icons.js';
import { t } from './i18n.js';

/**
 * FileExplorer uploads mixin — the upload popover, batched multipart uploads
 * with inline progress + ring, and the synced upload history. Extracted from
 * file-explorer.js (2.92.0 split), installed on the prototype at module tail.
 */
export function installExplorerUploads(FileExplorer) {
  Object.assign(FileExplorer.prototype, {
    _triggerUpload(anchor) {
    const pop = createPopover(anchor, 'upload-popover');
    // Upload Files
    const fileBtn = document.createElement('div'); fileBtn.className = 'upload-menu-item';
    fileBtn.innerHTML = `${UI_ICONS.upload} ${escHtml(t('Upload Files'))}`;
    fileBtn.onclick = () => { pop.remove(); this.uploadInput.click(); };
    // Upload Folder
    const folderBtn = document.createElement('div'); folderBtn.className = 'upload-menu-item';
    folderBtn.innerHTML = `${FILE_ICONS.folder} ${escHtml(t('Upload Folder'))}`;
    folderBtn.onclick = () => { pop.remove(); this._folderInput.click(); };
    pop.append(fileBtn, folderBtn);

    // Active uploads section
    if (this._activeUploads.size > 0) {
      const divider = document.createElement('div'); divider.className = 'upload-menu-divider';
      pop.appendChild(divider);
      // r7340 F3: the head fits what runs — «Copying» / «Moving» for a paste's transfers alone, «Uploading» otherwise
      const kinds = new Set([...this._activeUploads.values()].map((u) => u.transfer || 'upload'));
      const activeLabel = document.createElement('div'); activeLabel.className = 'upload-menu-label'; activeLabel.textContent = kinds.size === 1 && kinds.has('copy') ? t('Copying') : kinds.size === 1 && kinds.has('move') ? t('Moving') : t('Uploading');
      pop.appendChild(activeLabel);
      for (const [id, upload] of this._activeUploads) {
        const item = document.createElement('div'); item.className = 'upload-active-item';
        // Row 1: spinner + name + cancel
        const row1 = document.createElement('div'); row1.className = 'upload-active-row1';
        const spinner = document.createElement('span'); spinner.className = 'upload-active-spinner'; spinner.setAttribute('aria-hidden', 'true');
        const nameList = upload.displayNames || [];
        const label = nameList.length > 1 ? t('{n} files', { n: nameList.length }) : (nameList[0] || t('uploading...'));
        const name = document.createElement('span'); name.className = 'upload-active-name'; name.textContent = label;
        const cancelBtn = document.createElement('span'); cancelBtn.className = 'upload-active-cancel'; cancelBtn.textContent = '\u2715';
        cancelBtn.onclick = (e) => { e.stopPropagation(); upload.xhr.abort(); pop.remove(); };
        row1.append(spinner, name, cancelBtn);
        // Row 2: progress bar + size
        const row2 = document.createElement('div'); row2.className = 'upload-active-row2';
        const track = document.createElement('span'); track.className = 'upload-active-track';
        const fill = document.createElement('span'); fill.className = 'upload-active-fill';
        fill.style.width = (upload.pct || 0) + '%';
        track.appendChild(fill);
        const totalSize = upload.files.reduce((s, f) => s + f.size, 0);
        const sizeLabel = document.createElement('span'); sizeLabel.className = 'upload-active-size';
        sizeLabel.textContent = upload.transfer ? (upload.total ? t('{done} of {total}', { done: formatSize(upload.done), total: formatSize(upload.total) }) : formatSize(upload.done)) : formatSize(totalSize);   // r7340 F3: a transfer's count moves (never «0 B» to its end)
        row2.append(track, sizeLabel);
        // B-bf17: an upload's two lines under its bar — percent · speed · time left, then files · sizes (a transfer's row unchanged)
        const row3 = document.createElement('div'); row3.className = 'upload-active-line';
        const pl1 = document.createElement('span'), pl2 = document.createElement('span'); row3.append(pl1, pl2);
        if (upload.prog && !upload.transfer) { upload.popRef = { l1: pl1, l2: pl2, fill }; pl1.textContent = (upload.lineWords && upload.lineWords.l1) || ''; pl2.textContent = (upload.lineWords && upload.lineWords.l2) || ''; }
        item.append(row1, row2, row3);
        pop.appendChild(item);
      }
    }

    // History section
    const sync = getStateSync();
    const historyData = sync ? this._getUploadHistory(sync) : [];
    // lane lg-recovery (r3262 / r3271): the list unread — said, never an empty list
    if (sync && sync.unreadOf && sync.unreadOf('uploads')) {
      const divider = document.createElement('div'); divider.className = 'upload-menu-divider';
      const note = document.createElement('div'); note.className = 'upload-menu-label'; note.textContent = t('The list of recent uploads can’t be read right now — it is read again by itself');
      pop.append(divider, note);
    }
    if (historyData.length > 0) {
      const divider = document.createElement('div'); divider.className = 'upload-menu-divider';
      pop.appendChild(divider);
      const histLabel = document.createElement('div'); histLabel.className = 'upload-menu-label'; histLabel.textContent = t('Recent Uploads');
      pop.appendChild(histLabel);
      for (const entry of historyData.slice(0, 10)) {
        const item = document.createElement('div'); item.className = 'upload-history-item';
        // Row 1: icon + name + status
        const row1 = document.createElement('div'); row1.className = 'upload-hist-row1';
        const icon = document.createElement('span'); icon.innerHTML = getFileIcon(entry.name);
        const name = document.createElement('span'); name.className = 'upload-hist-name'; name.textContent = entry.name;
        const statusIcon = document.createElement('span'); statusIcon.className = 'upload-hist-status';
        statusIcon.textContent = entry.status === 'ok' ? '\u2713' : entry.status === 'fail' ? '\u2717' : '\u2026';
        row1.append(icon, name, statusIcon);
        // Row 2: size + date
        const row2 = document.createElement('div'); row2.className = 'upload-hist-row2';
        row2.textContent = `${formatSize(entry.size)} · ${this._formatDate(entry.date)}`;
        item.append(row1, row2);
        item.onclick = () => { pop.remove(); if (entry.path) this.app.openFile(entry.path, entry.name, { attended: true }); };   // B-23e5: an upload's row pressed
        pop.appendChild(item);
      }
      if (historyData.length > 0) {
        const clearBtn = document.createElement('div'); clearBtn.className = 'upload-menu-item upload-menu-clear';
        clearBtn.textContent = t('Clear History');
        clearBtn.onclick = () => { pop.remove(); this._clearUploadHistory(); };
        pop.appendChild(clearBtn);
      }
    }
  },

    _getUploadHistory(sync) {
    const all = [];
    const data = sync.getAll('uploads');
    for (const [key, val] of Object.entries(data)) {
      if (key.startsWith('upload:') && val) {
        try { all.push(typeof val === 'string' ? JSON.parse(val) : val); } catch {}
      }
    }
    all.sort((a, b) => (b.date || 0) - (a.date || 0));
    return all;
  },

    _clearUploadHistory() {
    const sync = getStateSync();
    if (!sync) return;
    if (sync.unreadOf && sync.unreadOf('uploads')) { showToast(t('The list of recent uploads can’t be read right now — nothing was cleared')); return; }   // lane lg-recovery (r3262): never «cleared» over a list unread
    const data = sync.getAll('uploads');
    for (const key of Object.keys(data)) {
      if (key.startsWith('upload:')) sync.set('uploads', key, '');
    }
  },

    _saveUploadHistory(files, status) {
    const sync = getStateSync();
    if (!sync) return;
    const now = Date.now();
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const key = `upload:${now}-${i}`;
      sync.set('uploads', key, {
        name: f.name, path: f.destPath || '', size: f.size || 0,
        date: now, status,
      });
    }
    // Prune: upload history grew forever (every entry synced to every client
    // on every load — audit 2.81.0). Keep the newest 100.
    try {
      const all = Object.keys(sync.getAll('uploads') || {}).filter((k) => k.startsWith('upload:')).sort();
      for (const k of all.slice(0, Math.max(0, all.length - 100))) sync.set('uploads', k, '');
    } catch {}
  },

    async _uploadFiles(fileList, isFolder = false) {
    const picked = [...fileList];
    if (!picked.length) return;
    const here = this._acts(); if (!here) return;
    const destDir = here.dir, host = here.host;   // frozen before the ask (the person may move on while it is open)
    // B-1db4 (主开发 r6556): a name that stands where this lands is ASKED about first — the paste's own question, once for the batch
    const relOf = (f) => (isFolder ? (f._relPath || f.webkitRelativePath || f.name) : f.name);
    const asked = await askUploadStands(picked, { destDir, host: host || undefined, rel: relOf });
    if (asked.error) { showToast(t('Upload failed: {msg}', { msg: asked.error }), { type: 'error' }); return; }
    if (asked.skipped.length) showToast(skippedWords(asked.skipped), { type: 'error' });
    const files = asked.files, overwrite = asked.overwrite;
    if (!files.length) return;
    const uploadId = Date.now() + '-' + Math.random().toString(36).slice(2, 6);

    // Build FormData
    const fd = new FormData(); fd.append('destDir', destDir); if (host) fd.append('host', host);
    if (overwrite) fd.append('overwrite', '1');   // B-1db4: the person's word
    const names = [];
    for (const f of files) {
      fd.append('files', f);
      const rel = relOf(f);
      names.push(rel);
    }
    fd.append('fileNames', JSON.stringify(names));
    if (isFolder) fd.append('preservePaths', '1');

    // Display names for the file list (folder uploads show one entry per top-level dir)
    const displayNames = isFolder
      ? [...new Set(names.map(r => r.split('/')[0]))]
      : [...names];

    // Store upload metadata — _renderItems reads this to show progress rows
    const upload = {
      xhr: null, files, names, destDir, displayNames, isFolder,
      pct: 0, status: 'uploading', // status: uploading | done | error | cancelled (a paste's transfer the person cancelled, r7516)
      domRefs: new Map(), // displayName → {fill, pctLabel} — populated by _renderItems
    };
    // B-bf17 (主开发 r8013 / r8019, the owner's ask): THE WHOLE BATCH's LINE — percent, the bytes sent of the whole, its speed and its
    // time left (src/upload-progress.js); the one multipart knows only what it SENT, so its files are counted «sent», never done
    upload.sizes = files.map((f) => f.size || 0);
    upload.prog = startProgress({ totalBytes: upload.sizes.reduce((s, z) => s + z, 0), totalFiles: files.length, at: performance.now(), filesWord: 'sent' });
    upload.stopTick = lineTicker(() => this._paintUploadLine(upload), this.winInfo && this.winInfo._listenerCtl ? this.winInfo._listenerCtl.signal : null);   // r8047 (3): bound to the window's own abort signal
    this._activeUploads.set(uploadId, upload);

    // Render upload rows in current view (if we're viewing destDir)
    this._renderItems();

    // B-e0c3 (r8019 (7)): an upload holding a file of one piece or more goes the chat window's road — the resume road for each such file
    // (its pauses, its going on, the same file after a reload), the others in chunks of at most one piece; small uploads keep the one
    // multipart below
    if (files.some((f) => (f.size || 0) >= RESUME_FROM)) return this._uploadByRoad(upload, uploadId, files, names, { destDir, host, isFolder, overwrite });

    const xhr = new XMLHttpRequest();
    upload.xhr = xhr;

    // Show ring on upload button
    this._uploadRingSvg.classList.remove('hidden');

    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      upload.pct = Math.round(e.loaded / e.total * 100);
      // Update DOM refs directly (fast path, no re-render)
      for (const ref of upload.domRefs.values()) {
        ref.fill.style.width = upload.pct + '%';
        ref.pctLabel.textContent = upload.pct + '%';
      }
      recordUploadBytes(upload.prog, performance.now(), (e.loaded / e.total) * upload.prog.total);   // B-bf17: the multipart's own count, its files' bytes
      uploadFilesDone(upload.prog, filesSentOf(upload.sizes, upload.prog.sent));
      this._paintUploadLine(upload);
      // Update ring
      const offset = this._ringCircumference * (1 - upload.pct / 100);
      this._uploadRing.setAttribute('stroke-dashoffset', offset);
    };

    xhr.onload = () => {
      // onload fires for ANY completed response — a 4xx/5xx (disk full,
      // permission denied) used to record 'ok' and play the done animation
      if (xhr.status < 200 || xhr.status >= 300) {
        // B-1db4: what LANDED before a refusal (B-422c's `landed`, files 1..k−1) is never sent again, nor the file the hub refused BY
        // NAME (final) — the arithmetic is the PURE retryAfter (src/upload-plan.js; the round's leg runs it)
        let d = null; try { d = JSON.parse(xhr.responseText); } catch { }
        upload.retry = retryAfter(files.length, d, names);
        xhr.onerror(); return;
      }
      this._endUploadLine(upload);   // B-bf17: the line ends at the hub's answer
      let resultFiles = files.map((f, i) => ({ name: names[i], size: f.size, destPath: destDir + '/' + names[i] }));
      try {
        const resp = JSON.parse(xhr.responseText);
        if (resp.files) resultFiles = resp.files.map(f => ({ name: f.name, size: f.size, destPath: f.path }));
      } catch {}
      this._saveUploadHistory(resultFiles, 'ok');
      upload.status = 'done'; upload.pct = 100;
      for (const ref of upload.domRefs.values()) {
        ref.fill.style.width = '100%'; ref.pctLabel.textContent = '100%';
        ref.row.classList.add('file-upload-done');
      }
      setTimeout(() => {
        this._activeUploads.delete(uploadId);
        this._updateUploadRing();
        this.refresh();
      }, 800);
    };

    xhr.onerror = async () => {
      // The single multipart request failed (e.g. net::ERR_ACCESS_DENIED when a
      // file in the folder is unreadable). Salvage by retrying resiliently
      // (chunked + per-file) so the readable files still land; only the
      // unreadable ones are reported as failed.
      for (const ref of upload.domRefs.values()) ref.pctLabel.textContent = t('Retrying…');
      const plan = upload.retry || retryAfter(files.length, null, names);   // a network error: no answer of the hub's
      const landed = plan.landed, refused = plan.refused ? [plan.refused] : [];   // B-1db4: never sent twice
      // B-bf17: the salvage reports its bytes too — the files before plan.from are answered for; its re-send is shown as one (r8047 (1))
      const before = upload.sizes.slice(0, plan.from).reduce((s, z) => s + z, 0);
      upload.prog.filesWord = 'answered';
      resendUploadBytes(upload.prog, performance.now(), before, plan.from); this._paintUploadLine(upload);   // r8047 (1): a re-send, shown as one — from the files answered for
      const salvaged = await uploadFilesBatched(files.slice(plan.from), {
        // host MUST survive the retry — dropping it sent the salvaged files to
        // the LOCAL server at the remote path (silent wrong-machine landing)
        destDir, preservePaths: isFolder, host: host || undefined, overwrite, afterUnknown: !plan.answered,   // B-1db4: the first send's outcome unknown ⇒ a name standing now is `there`
        post: postWithProgress, onBytes: (sent) => { recordUploadBytes(upload.prog, performance.now(), before + sent); this._paintUploadLine(upload); },
        onProgress: (d, total) => {
          const p = Math.round(d / total * 100);
          for (const ref of upload.domRefs.values()) { ref.fill.style.width = p + '%'; ref.pctLabel.textContent = p + '%'; }
          uploadFilesDone(upload.prog, plan.from + d); this._paintUploadLine(upload);
        },
      });
      this._endUploadLine(upload);
      // B-1db4 (its reads' S): after an UNKNOWN outcome (no answer of the hub's) a name standing now is `there` — said as that and counted
      // as placed (the row done, the folder refreshed), never «not uploaded» / «Failed» for a file that is there; nothing was replaced
      const thereNow = salvaged.there || [];
      if (thereNow.length) showToast(t('{names}: there now — the first send may have placed them; nothing was replaced', { names: listNames(thereNow.map((f) => f.name)) }), { duration: 8000 });
      const uploaded = [...landed, ...salvaged.uploaded, ...thereNow];
      const failed = [...refused, ...salvaged.failed];
      // its read's S: some landed, some not — the reason reaches the person (the composer says it too)
      if (uploaded.length && failed.length) showToast(t('Uploaded {n}, {failed} not uploaded: {msg} (e.g. {name})', { n: uploaded.length, failed: failed.length, msg: failed[0].code ? fsErrorText(failed[0]) : failed[0].error, name: failed[0].name }), { type: 'error' });
      if (uploaded.length) {
        this._saveUploadHistory(uploaded.map(f => ({ name: f.name, size: f.size })), failed.length ? 'fail' : 'ok');
        upload.status = failed.length ? 'error' : 'done'; upload.pct = 100;
        for (const ref of upload.domRefs.values()) {
          ref.fill.style.width = '100%';
          ref.pctLabel.textContent = failed.length ? t('{n} failed', { n: failed.length }) : '100%';
          ref.row.classList.add(failed.length ? 'file-upload-error' : 'file-upload-done');
        }
        setTimeout(() => { this._activeUploads.delete(uploadId); this._updateUploadRing(); this.refresh(); }, failed.length ? 3000 : 800);
      } else {
        this._saveUploadHistory(files.map((f, i) => ({ name: names[i], size: f.size })), 'fail');
        // B-3767: nothing landed — the server's own reason reaches the person (a temp folder the hub cannot use names its path)
        if (failed[0]?.error) showToast(t('Upload failed: {msg}', { msg: failed[0].code ? fsErrorText(failed[0]) : failed[0].error }), { type: 'error' });
        upload.status = 'error';
        for (const ref of upload.domRefs.values()) { ref.row.classList.add('file-upload-error'); ref.pctLabel.textContent = t('Failed'); }
        setTimeout(() => { this._activeUploads.delete(uploadId); this._updateUploadRing(); if (this.currentPath === destDir) this._renderItems(); }, 3000);
      }
    };

    xhr.onabort = () => {
      this._endUploadLine(upload);
      this._activeUploads.delete(uploadId);
      this._updateUploadRing();
      if (this.currentPath === destDir) this._renderItems();
    };

    xhr.open('POST', '/api/upload');
    xhr.send(fd);
  },

    _renderUploadRows() {
    for (const [uploadId, upload] of this._activeUploads) {
      if (upload.destDir !== this.currentPath) continue;
      for (const displayName of upload.displayNames) {
        // Skip if a real file with this name already exists in the listing
        const existing = this.listEl.querySelector(`.file-item:not(.file-uploading) [data-name="${CSS.escape(displayName)}"]`);
        // Build upload row
        const row = document.createElement('div'); row.className = 'file-item file-uploading';
        const look = rowEndLook(upload.status, upload.pct);   // 主开发 r7815: a Cancel is no failure — drawn dim, never the error red (the end paint's own look)
        if (look.cls) row.classList.add(look.cls);
        const iconEl = document.createElement('span'); iconEl.className = 'file-icon';
        iconEl.innerHTML = upload.isFolder && upload.displayNames.length === 1 ? FILE_ICONS.folder : getFileIcon(displayName);
        const nameEl = document.createElement('span'); nameEl.className = 'file-name'; nameEl.textContent = displayName;
        const progressWrap = document.createElement('span'); progressWrap.className = 'file-upload-progress';
        const progressTrack = document.createElement('span'); progressTrack.className = 'file-upload-track';
        const progressFill = document.createElement('span'); progressFill.className = 'file-upload-fill';
        progressFill.style.width = upload.pct + '%';
        progressTrack.appendChild(progressFill);
        const pctLabel = document.createElement('span'); pctLabel.className = 'file-upload-pct';
        pctLabel.textContent = look.word;   // r7516: never «Failed» for a Cancel
        const cancelBtn = document.createElement('button'); cancelBtn.className = 'file-upload-cancel'; cancelBtn.textContent = '\u2715';
        cancelBtn.title = t('Cancel upload');
        cancelBtn.onclick = () => upload.xhr?.abort();
        progressWrap.append(progressTrack, pctLabel, cancelBtn);
        row.append(iconEl, nameEl, progressWrap);
        // Insert at top
        if (this.listEl.firstChild) this.listEl.insertBefore(row, this.listEl.firstChild);
        else this.listEl.appendChild(row);
        // Store DOM refs so onprogress can update directly without re-render
        upload.domRefs.set(displayName, { row, fill: progressFill, pctLabel });
      }
      // B-bf17 (r8019 (c)): ONE line for the whole upload, the first row of the listing above its files' rows (where the eye already is
      // while the upload runs; no click), each file's row keeping its percent. A single file too: the name column is a fixed width, so
      // the line in the file's own row would be squeezed to a few pixels; a folder is one name of many files
      upload.batchRef = null;
      if (upload.prog && upload.status === 'uploading' && !upload.lineEnded) {
        const row = document.createElement('div'); row.className = 'file-item file-uploading file-upload-batch';
        const one = document.createElement('span'); one.className = 'file-upload-batch-one';
        const two = document.createElement('span'); two.className = 'file-upload-batch-two';
        const l1 = document.createElement('span'), l2 = document.createElement('span'); two.append(l1, l2);
        row.append(one, two);
        if (this.listEl.firstChild) this.listEl.insertBefore(row, this.listEl.firstChild); else this.listEl.appendChild(row);
        upload.batchRef = { row, one, l1, l2 };
        this._paintUploadLine(upload);
      }
    }
  },

  /** B-e0c3: the shared road (src/lib/utils.js uploadFilesBatched, with the resume road): its bytes feed the files' rows, the ring and the
   *  line; a pause says so and goes on by itself; the rows' Cancel (the same press as the multipart's) aborts it — what landed stays */
  async _uploadByRoad(upload, uploadId, files, names, { destDir, host, isFolder, overwrite }) {
    const ctl = new AbortController();
    upload.xhr = { abort: () => ctl.abort() };   // the rows' and the popover's Cancel press, as for the one multipart
    upload.prog.filesWord = 'answered';
    const paintBytes = () => {
      upload.pct = upload.prog.total ? Math.min(100, Math.floor((upload.prog.sent * 100) / upload.prog.total)) : 100;
      for (const ref of upload.domRefs.values()) { ref.fill.style.width = upload.pct + '%'; ref.pctLabel.textContent = upload.pct + '%'; }
      if (this._uploadRing) this._uploadRing.setAttribute('stroke-dashoffset', this._ringCircumference * (1 - upload.pct / 100));
      this._paintUploadLine(upload);
    };
    let res = null;
    try {
      res = await uploadFilesBatched(files, { destDir, preservePaths: isFolder, host: host || undefined, overwrite, post: postWithProgress, resume: resumeRoad, signal: ctl.signal,
        onBytes: (s, how, x) => { const now = performance.now(); if (how === 'from') resendUploadBytes(upload.prog, now, s, null, false, { reload: !!(x && x.reload) }); else (how ? resendUploadBytes : recordUploadBytes)(upload.prog, now, s); paintBytes(); },
        onState: (s) => { if (s.kind === 'paused') pauseUpload(upload.prog); this._paintUploadLine(upload); },
        onProgress: (d) => { uploadFilesDone(upload.prog, d); this._paintUploadLine(upload); } });
    } catch (e) { res = { uploaded: [], failed: files.map((f, i) => ({ name: names[i], error: e && e.message })), there: [] }; }
    this._endUploadLine(upload);
    const there = res.there || [], uploaded = [...res.uploaded, ...there], failed = res.failed || [];
    if (there.length) showToast(t('{names}: there now — the first send may have placed them; nothing was replaced', { names: listNames(there.map((f) => f.name)) }), { duration: 8000 });
    if (res.cancelled) {   // a Cancel is no failure: what landed stays, said
      this._activeUploads.delete(uploadId); this._updateUploadRing();
      showToast(uploaded.length ? t('Upload cancelled — {n} file(s) had landed before it', { n: uploaded.length }) : t('Upload cancelled'));
      if (this.currentPath === destDir) this.refresh();
      return;
    }
    if (uploaded.length && failed.length) showToast(t('Uploaded {n}, {failed} not uploaded: {msg} (e.g. {name})', { n: uploaded.length, failed: failed.length, msg: failed[0].code ? fsErrorText(failed[0]) : failed[0].error, name: failed[0].name }), { type: 'error' });
    if (!uploaded.length && failed[0]?.error) showToast(t('Upload failed: {msg}', { msg: failed[0].code ? fsErrorText(failed[0]) : failed[0].error }), { type: 'error' });
    this._saveUploadHistory(uploaded.length ? uploaded.map((f) => ({ name: f.name, size: f.size })) : files.map((f, i) => ({ name: names[i], size: f.size })), failed.length ? 'fail' : 'ok');
    upload.status = !uploaded.length || failed.length ? 'error' : 'done'; upload.pct = 100;
    for (const ref of upload.domRefs.values()) {
      ref.fill.style.width = '100%';
      ref.pctLabel.textContent = !uploaded.length ? t('Failed') : failed.length ? t('{n} failed', { n: failed.length }) : '100%';
      ref.row.classList.add(upload.status === 'error' ? 'file-upload-error' : 'file-upload-done');
    }
    setTimeout(() => { this._activeUploads.delete(uploadId); this._updateUploadRing(); if (uploaded.length) this.refresh(); else if (this.currentPath === destDir) this._renderItems(); }, upload.status === 'error' ? 3000 : 800);
  },

  /** B-bf17: the line ends at the hub's answer (or a Cancel): its tick stops and its row dims, as the files' rows do; the row leaves
   *  when the listing is drawn again (r8047 (5): the list never moves under a finger before that) */
  _endUploadLine(upload) {
    if (upload.stopTick) upload.stopTick();
    upload.lineEnded = true;
    if (upload.batchRef) upload.batchRef.row.classList.add('file-upload-done');
  },

  /** B-bf17: the upload's line painted where it stands — the listing's line row, the Upload popover's entry (both lines) — from the
   *  one model; a copy's or a move's row is never painted here (r8013: not in this unit) */
  _paintUploadLine(upload) {
    if (!upload || !upload.prog || upload.status !== 'uploading' || upload.lineEnded) return;
    const v = uploadView(upload.prog, performance.now()), w = uploadLineWords(v);
    upload.lineWords = w;
    if (upload.batchRef) { upload.batchRef.one.textContent = w.one; upload.batchRef.l1.textContent = w.l1; upload.batchRef.l2.textContent = w.l2; }
    if (upload.popRef && upload.popRef.l2.isConnected) { upload.popRef.l1.textContent = w.l1; upload.popRef.l2.textContent = w.l2; if (upload.popRef.fill) upload.popRef.fill.style.width = `${v.phase === 'writing' ? 100 : v.pct}%`; }   // r8078 (C): the bar follows the same model
    this._paintFileRows(upload);
  },

  /** 主开发 r8078 (B): EACH ROW SAYS ITS OWN FILE — waiting, its own percent, or sent — from the model's bytes in the files' order (a
   *  folder's one row: the files under it, together); never the batch's percent on every row */
  _paintFileRows(upload) {
    if (!upload.sizes || !upload.names || !upload.domRefs.size) return;
    const own = fileSentBytes(upload.sizes, upload.prog.sent), by = new Map();
    upload.names.forEach((n, i) => { const key = upload.isFolder ? String(n).split('/')[0] : n, x = by.get(key) || { sent: 0, size: 0 }; x.sent += own[i]; x.size += upload.sizes[i]; by.set(key, x); });
    for (const [name, ref] of upload.domRefs) {
      const x = by.get(name); if (!x) continue;
      const pct = x.size ? Math.min(100, Math.floor((x.sent * 100) / x.size)) : (x.sent >= x.size ? 100 : 0);
      ref.fill.style.width = `${pct}%`;
      ref.pctLabel.textContent = x.sent >= x.size ? t('sent') : x.sent === 0 ? t('waiting') : `${pct}%`;
    }
  },

    _updateUploadRing() {
    if (this._activeUploads.size === 0) {
      this._uploadRingSvg.classList.add('hidden');
      this._uploadRing.setAttribute('stroke-dashoffset', this._ringCircumference);
    }
  },
  });
}
