/**
 * Sidebar rendering mixin — folder-grouped and user-grouped session lists,
 * group context menus, folder linking, drag-drop.
 *
 * Installed on Sidebar.prototype via installSidebarRender(Sidebar).
 */
import { escHtml, createPopover, showContextMenu, copyText, showToast, showInputDialog, showConfirmDialog, stripCwdHostLabel } from './utils.js';
import { folderGroupOf } from '../user-state-ops.js'; // the rename's U1 + its follow (F3): a LABELLED row's group is its machine's id + the bare folder; a bare row's, the folder (PURE CJS)
import { onOtherMachine } from '../task-membership.js'; // PURE: B-06de — a folder group links as another machine's row only when it IS that machine's
import { track } from './telemetry-client.js';
import { t as tr } from './i18n.js';
import { createBackendIcon, getBackendMeta, getSessionKey } from './agent-meta.js';
import { renderSessionCard } from './session-card.js';
import { offeredLine } from './start-ticks-ui.js'; // row B-604a: the row's line on what was ticked at its start and is not given
import { paintSessionCard } from './warmth-chrome.js'; // lane cache-warmth-band (q-059 r1b): a phone row's prompt-cache band

export function installSidebarRender(SidebarClass) {
  const proto = SidebarClass.prototype;

  // Lazy render/unload folder contents based on viewport visibility.
  // Each folder group starts empty; IntersectionObserver triggers render
  // when the group enters viewport, and replaces with a height placeholder
  // when it scrolls far away — keeping DOM node count low.
  proto._setupLazyFolders = function() {
    if (this._folderObserver) this._folderObserver.disconnect();
    const scrollRoot = this.listEl.closest('.sidebar-section');
    this._folderObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const group = entry.target;
        const sessionsDiv = group.querySelector('.folder-sessions');
        if (!sessionsDiv) continue;
        if (entry.isIntersecting) {
          // Entering viewport — render cards if pending or placeholder
          if (sessionsDiv.dataset.lazy === 'pending' || sessionsDiv.dataset.lazy === 'placeholder') {
            const items = sessionsDiv._lazyItems;
            if (items) {
              sessionsDiv.innerHTML = '';
              sessionsDiv.style.minHeight = '';
              // Per-card try/catch (2.228.3): a single throwing card build
              // (real case: a record with a garbage timestamp → RangeError in
              // a date format) used to abort the WHOLE observer batch — this
              // folder was left a half-cleared empty husk AND every later
              // entry in the batch went unprocessed. One bad record must cost
              // one card, not the sidebar.
              for (const s of items) {
                try { sessionsDiv.appendChild(this._buildSessionCard(s, sessionsDiv._lazyOpts || {})); }
                catch (e) { try { track('error', 'sidebar-card-render', String(e?.message || e).slice(0, 120)); } catch {} }
              }
              sessionsDiv.dataset.lazy = 'rendered';
            }
          }
        } else {
          // Leaving viewport — replace cards with height placeholder
          if (sessionsDiv.dataset.lazy === 'rendered' && sessionsDiv.children.length > 0) {
            const h = sessionsDiv.offsetHeight;
            sessionsDiv.innerHTML = '';
            sessionsDiv.style.minHeight = h + 'px';
            sessionsDiv.dataset.lazy = 'placeholder';
          }
        }
      }
    }, { root: scrollRoot, rootMargin: '200px 0px' });
  };

  /** the name a folder's height is remembered by, from one draw to the next */
  proto._lazyKeyOf = (items) => `${items[0]?.sessionId || items[0]?.claudeSessionId || '?'}:${items.length}`;
  proto._observeFolder = function(group, sessionsDiv, items, opts = {}) {
    // Store items + per-card options (e.g. showCwd for the task board) for lazy re-render
    sessionsDiv._lazyItems = items;
    sessionsDiv._lazyOpts = opts;
    sessionsDiv.dataset.lazy = 'pending';
    // RESERVE the folder's height while pending (2.228.3, the "expand a card
    // → list jumps to top" recurrence): a re-render resets every folder to an
    // EMPTY pending div, so the list's scrollHeight collapses to a stack of
    // headers and _render()'s scrollTop restore gets CLAMPED to ~0 before the
    // IntersectionObserver (async, post-frame) can materialize anything — the
    // rAF re-assert clamps the same way. Remember each folder's real height
    // from the previous render (_lazyHeights, captured in _render) and hold
    // it as minHeight until the observer renders or placeholders the div;
    // first-ever renders estimate from the card count (exactness only matters
    // for folders ABOVE the restored viewport, which always have a remembered
    // height). Materialization clears minHeight (both observer + jump paths).
    const key = this._lazyKeyOf(items);
    sessionsDiv._lazyKey = key;
    if (items.length) {
      const prev = this._lazyHeights?.get(key);
      sessionsDiv.style.minHeight = Math.round(prev || items.length * 38) + 'px';
    }
    if (this._folderObserver) this._folderObserver.observe(group);
  };

  proto._renderGrouped = function(sessions) {
    // Must create the observer BEFORE the loop: _observeFolder registers on
    // this._folderObserver, and _setupLazyFolders() disconnects + replaces it.
    // (Calling it after the loop made every observe() land on the observer
    // that was about to be disconnected — lazy rendering never fired.)
    this._setupLazyFolders();
    // the rename's U1 + its follow (主开发 r11489 F3): a row whose folder arrives LABELLED («<name>: <path>», the name read from the
    // machine's record) is KEYED by the machine's id + the bare folder; a row of another machine whose folder arrives BARE (the shared-home
    // case, B-06de) stays in that folder's group as the base drew it (folderGroupOf). The label is only drawn; the fold sets key on the same key
    const groups = new Map(), labels = new Map();
    for (const s of sessions) {
      const key = folderGroupOf(s.host || null, s.cwd || '/unknown', s.hostName || null);
      if (!groups.has(key)) { groups.set(key, []); labels.set(key, s.cwd || '/unknown'); }
      groups.get(key).push(s);
    }

    let groupEntries = [...groups.entries()];
    if (this._sortMode === 'folder') {
      groupEntries.sort((a, b) => labels.get(a[0]).localeCompare(labels.get(b[0])));
    } else {
      groupEntries.sort((a, b) => {
        const aStarred = a[1].some(s => this._stateSetHas(this._starredIds, s)) ? 1 : 0;
        const bStarred = b[1].some(s => this._stateSetHas(this._starredIds, s)) ? 1 : 0;
        if (aStarred !== bStarred) return bStarred - aStarred;
        const aMax = Math.max(...a[1].map(s => s.startedAt || 0));
        const bMax = Math.max(...b[1].map(s => s.startedAt || 0));
        return bMax - aMax;
      });
    }

    for (const [fkey, items] of groupEntries) {
      const cwd = labels.get(fkey);   // the label: drawn, and handed to the doors that strip it (stripCwdHostLabel)
      const group = document.createElement('div'); group.className = 'folder-group';
      group._collapseKey = fkey; // for highlightSession to expand on jump

      const cwdShort = cwd.replace(/^\/home\/[^/]+/, '~');
      const hasLive = items.some(s => s.status === 'live' || s.status === 'tmux');

      // Huge all-stopped folders (auto-generated session dumps) start collapsed
      // so they don't dominate the sidebar; explicit expansion is remembered.
      const autoCollapse = items.length > 100 && !hasLive && !this._expandedFolders.has(fkey);
      if (this._collapsedFolders.has(fkey) || autoCollapse) group.classList.add('collapsed');

      const header = document.createElement('div'); header.className = 'folder-header';
      header.innerHTML = `<span class="folder-chevron">\u25BC</span><span class="folder-path">${escHtml(cwdShort)}</span><span class="folder-count">${items.length}</span>`;
      if (hasLive) {
        const dot = document.createElement('span');
        dot.style.cssText = 'width:6px;height:6px;border-radius:50%;background:var(--green);flex-shrink:0';
        header.insertBefore(dot, header.children[2]);
      }

      const addBtn = document.createElement('button'); addBtn.className = 'folder-add-btn';
      addBtn.textContent = '+'; addBtn.title = tr('New session in {dir}', { dir: cwdShort });
      addBtn.onclick = (e) => { e.stopPropagation(); this.app.showNewSessionDialog({ cwd }); };
      header.appendChild(addBtn);

      const linkBtn = document.createElement('button'); linkBtn.className = 'folder-add-btn';
      linkBtn.innerHTML = '<svg style="width:10px;height:10px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M7 9l2-2M6 12l-1.5 1.5a2 2 0 01-3-3L4 8M10 4l1.5-1.5a2 2 0 013 3L12 8"/></svg>'; linkBtn.title = tr('Link folder to a task');
      linkBtn.style.fontSize = '10px';
      // B-06de: another machine's folder group links as THAT machine's row (`host::/path`; a labelled group's key is its machine's id +
      // the folder since the rename's U1, its drawn label «<name>: /path» matched nothing as a row) — ONLY when every session in it is
      // that one machine's (a shared home's hub group with one live remote conversation laid over it stays the hub's row: a bare row
      // keeps that folder's group, the follow's F3)
      const hosts = new Set(items.map((s0) => (s0 && onOtherMachine(s0.host) ? String(s0.host) : '')));
      const groupHost = hosts.size === 1 ? [...hosts][0] : '';
      const linkPath = groupHost ? `${groupHost}::${stripCwdHostLabel(cwd)}` : cwd;
      linkBtn.onclick = (e) => {
        e.stopPropagation();
        this._showTaskBindPopover(linkBtn,
          (task) => this._folderPaths(task).includes(linkPath),
          (task, checked, pop) => { if (checked) this._taskAddFolder(task.id, linkPath); else this._taskRemoveFolder(task.id, linkPath); pop.remove(); });
      };
      header.appendChild(linkBtn);

      header.onclick = (e) => {
        if (e.target.closest('.folder-add-btn')) return;
        this._toggleCollapse(group, fkey);
      };

      // Folder-level bulk operations (right-click / long-press). Without this,
      // taming a noisy folder (e.g. thousands of auto-generated observer
      // sessions) meant archiving cards one at a time.
      header.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        const stopped = items.filter(s => s.status === 'stopped' && !this.isArchived(s));
        showContextMenu(e.clientX, e.clientY, [
          { label: tr('Archive {n} stopped sessions', { n: stopped.length }), disabled: !stopped.length, action: () => this.archiveSessions(stopped) },
          { label: tr('New session here'), action: () => this.app.showNewSessionDialog({ cwd }) },
          { label: tr('Copy path'), action: () => copyText(cwd) },
        ]);
      });

      const sessionsDiv = document.createElement('div'); sessionsDiv.className = 'folder-sessions';
      this._sortSessions(items); this._ordered(sessionsDiv, items);

      group.append(header, sessionsDiv);
      this.listEl.appendChild(group);
      // Defer card rendering to IntersectionObserver
      this._observeFolder(group, sessionsDiv, items);
    }
    // Trigger initial check for folders already in viewport
    requestAnimationFrame(() => {
      if (!this._folderObserver) return;
      for (const group of this.listEl.querySelectorAll('.folder-group')) {
        const sessionsDiv = group.querySelector('.folder-sessions');
        if (sessionsDiv?.dataset.lazy === 'pending') {
          const rect = group.getBoundingClientRect();
          const scrollRoot = this.listEl.closest('.sidebar-section');
          const rootRect = scrollRoot?.getBoundingClientRect() || { top: 0, bottom: window.innerHeight };
          if (rect.top < rootRect.bottom + 200 && rect.bottom > rootRect.top - 200) {
            const items = sessionsDiv._lazyItems;
            if (items) {
              for (const s of items) sessionsDiv.appendChild(this._buildSessionCard(s, sessionsDiv._lazyOpts || {}));
              sessionsDiv.dataset.lazy = 'rendered';
            }
          }
        }
      }
    });
  };


  proto._buildSessionCard = function(s, opts = {}) {
    const card = renderSessionCard(s, {
      state: this, app: this.app, settings: this.app.settings,
      expandedCardId: this._expandedCardId,
      onExpandToggle: (id) => { this._expandedCardId = id; this._render(); },
      onRename: (session, originalName) => this.renameSession(session, originalName),
      showCwd: !!opts.showCwd, // task board: show each session's cwd on row 2
      called: opts.called || '', // row B-5418: a member that has no name of its own
      startLine: opts.group ? this._startLineOf(this._taskById(opts.group), s) : null, // row B-16eb: how its start in this group stands, where there is something to say
      onStartAdd: () => this._taskBind(opts.group, s),
      ...((line) => ({ standLine: line, onStandPress: () => this.app._standPress?.(s, line) }))(this.app._standLineOf?.(s) || null),   // row B-0848: a terminal whose program went on, the conversation it runs, and the one it left
      ticksLine: s.early?.fork ? null : offeredLine(this.getSessionConfig?.(s)), onTicksPress: () => this.app.openSessionProps?.(s, { section: 'may-use' }), // row B-604a: what was ticked at its start and is not given
    });
    // lane foryou-honest (P2-4 — the owner's B): «needs you · N · <the newest question>» when the conversation holds open
    // For-you items (user-todos-panel.js app.sessionAsks — the row marks, the For-you window answers)
    this.app.sessionAsks?.markIn?.(card, s); if (!opts.group) this._saysLeads?.(card, s);   // row B-5418 (in the team's own block it is said on the team's line)
    if (this._doorFound && s.sessionId === this._doorFound) card.classList.add('door-found'); // the tile door's one match (r4)
    paintSessionCard(this.app, card); // lane cache-warmth-band: a phone row's warmth band + «N min left» (phone classes only)
    return card;
  };

}
