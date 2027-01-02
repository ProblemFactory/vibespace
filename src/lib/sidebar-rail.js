// Sidebar Activity Rail (vscode-style) — docs/design-sidebar-rail.md.
// A ~44px vertical icon strip on the sidebar's edge replaces the 3-tab bar:
// content panels (Folders / Task Groups / Remote / Ports) + management panels
// (Agents / Plugins) + pinned launchers (Diagnostics / Settings). The panels
// render into the SAME list area the tabs used; Agents/Plugins reuse their
// modal renderers via the { container } option (one source of truth).
// Setting `sidebar.activityRail` (default ON) restores the classic tab bar +
// modal dialogs when off. Mobile keeps its own nav — the rail never renders.
import { t as tr } from './i18n.js';
import { clockOf } from './page-time.js';   // r12348 M2: the stalled read's «since» in the page's own clock
import { openJobsWindow } from './jobs-panel.js';
import { paintIndexLine } from './search-window.js';
import { paintHeldLists } from './held-lists.js'; // B-f276 family unit B: the section «Lists that could not be read» (each by its plain name + «Read again now»)
import { paintVaultLine } from './vault-window.js'; // lane vault-contents-window: the System panel's vault line (its state + 「查看内容…」)
import { badgeCounts, badgeText, heldText } from './jobs-layout.js';
import { renderChannelsPanel } from './channels-panel.js';
// lane attention-predicate-shared (design q-044 decision 7): the Channels badge = the attention list's bands 1–4 (PURE)
import { channelsBadge, attentionPolicy, signinAccounts } from '../channel-focus.js';
import { needsMe, settingsPolicy } from '../attention-model.js';
import { takeoverBadge } from '../browser-takeover-request.js'; // lane browser-takeover-queue: the Browser badge = the waiting takeover requests in bands 1–4 (PURE)
import { copyText, createPopover, escHtml, fillDevices, hubSays, showToast, fetchJson, showContextMenu, showConfirmDialog, showInputDialog, absUrl, latestRender } from './utils.js';
import { registerMenuItem } from './contributions.js';
import { pluginProvides, pluginState, relayRefusalWords } from './plugins-ui.js';
import { registerWindowType } from './window-types.js';
import { svcMarkWords, wireSvcMark } from './svc-mark.js';
import { owedRowText } from './ports-owed.js';   // B-73c4 (r5561): an owed row's words, PURE
import { track } from './telemetry-client.js';
import { censusRows, WORDS as MEMORY_WORDS } from '../memory-census.js'; // PURE: the server memory census's rows (lane server-memory-census)
import { CLEARED_TEXT } from '../record-clear.js'; // PURE: a cleared service's label / scan tag holds the stored key — worded here
import { clearedText } from './record-clear-ui.js';
import { Chart, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Filler } from 'chart.js';
import { enterSubmits } from './chat-enter-keys.js';
import { agentUpdateDoor } from './agent-update-door.js';   // B-55ac: «Update its agent…» beside the reason on an older agent's row
import { rowPress, rowKey, carryOpened, read as wasRead } from './process-row.js';   // B-55ac: what a row of the process table offers, PURE
import { railLabels, railUsed, RAIL_DONE } from '../day-one.js'; // lane door-day-one-landing: the rail's words for the first week
// Self-contained registration (idempotent) — the rail must not depend on the
// usage-dashboard module having run its own Chart.register first.
Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Filler);

/** lane ui-plain-words system-ports-7: a store's WORDS by what it holds (its file path's first part — src/timed-sync.js STORES). */
const STORE_SLOW_MS = 100;
const STORE_WORDS = { 'session-meta': 'Conversations', 'session-status': 'Conversations', 'usage-history': 'Usage', 'usage-anchors': 'Usage', 'usage-reset-claims': 'Usage',
  'user-todos': 'For you', 'task-groups': 'Task Groups', 'jobs': 'Background Work', 'job-notifications': 'Background Work', 'jobs-logs-sweep': 'Background Work',
  'channels': 'Channels', 'telemetry': 'Diagnostics' };
export const storeWords = (store, tr) => { const w = STORE_WORDS[String(store || '').split('/')[0]]; return w ? tr(w) : tr('Other data'); };

/** B-6ae9 (主开发 r10277 (4)): THE MEMORY LINE FROM SAMPLES, PURE — a group's figure with no kind is an older version's (it counted the
 *  active file cache): the line BREAKS (a null) where the kind changes, and `older` says such a sample is in the window; a host with no
 *  group (no sample with a kind, a host source) never breaks. `shown` = the points drawn (the decimated ones), judged by the whole window */
export function memLine(pts, source = '', shown = pts) {
  const groupNow = pts.some((x) => x.k === 2) || /^cgroup/.test(String(source || ''));
  const olderFig = (x) => groupNow && !x.k;
  return { older: pts.some(olderFig), values: shown.map((x, i) => (i > 0 && olderFig(shown[i - 1]) !== olderFig(x) ? null : x.m)) };
}

// Protocol chip: what a port speaks (http/https/tcp) → how it can be shared.
// `over` = user override active (shown filled/accented). Clicking opens the
// override menu (Auto / HTTP / HTTPS / TCP).
export const PROTO_LABEL = { http: 'HTTP', https: 'HTTPS', tcp: 'TCP' };
export function protoChip(proto, { over = false } = {}) {
  if (!proto) return '';
  return `<span class="ports-proto ports-proto-${proto}${over ? ' ports-proto-over' : ''}" data-tip="${over ? escHtml(tr('Protocol forced to {p} (click to change)', { p: PROTO_LABEL[proto] })) : escHtml(tr('Detected {p} (click to override)', { p: PROTO_LABEL[proto] }))}">${PROTO_LABEL[proto]}${over ? '*' : ''}</span>`;
}

// Self-contained 18px icons (UI_ICONS lacks several shapes; MI is module-local
// to sidebar-mounts) — consistent stroke style, currentColor.
const R = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const RAIL_ICONS = { // exported: the regular class's trailing bar (src/lib/trailing-bar.js) wears the rail's own icons for the same doors
  folders: R('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  tasks: R('<rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="11" width="12" height="4" rx="1"/><rect x="3" y="18" width="15" height="3" rx="1"/>'),
  mounts: R('<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><circle cx="6.5" cy="6.5" r="0.9" fill="currentColor"/><circle cx="6.5" cy="17.5" r="0.9" fill="currentColor"/>'),
  ports: R('<path d="M9 7V3M15 7V3"/><rect x="6" y="7" width="12" height="8" rx="2"/><path d="M12 15v6"/>'),
  agents: R('<rect x="5" y="8" width="14" height="10" rx="2"/><circle cx="9.5" cy="13" r="1" fill="currentColor"/><circle cx="14.5" cy="13" r="1" fill="currentColor"/><path d="M12 8V5M8 3h8"/>'),
  plugins: R('<path d="M9 3v4M15 3v4M7 7h10v5a5 5 0 0 1-10 0zM12 17v4"/>'),
  // the AGENT browser's window-with-a-dot, the 24-grid variant of UI_ICONS.browserLive (design-browser-faces B: the globe is the web view's alone)
  browser: R('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M6.5 7h.01M9.5 7h.01"/><circle cx="12" cy="14" r="2.2"/>'),
  diagnostics: R('<path d="M3 12h4l2-7 4 14 2-7h6"/>'),
  settings: R('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
  system: R('<path d="M12 12l3.5-3.5"/><path d="M5 19a9 9 0 1 1 14 0"/>'),
  jobs: R('<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M6.5 7h.01M6.5 17h.01"/><path d="M14 6l3 1.5-3 1.5z" fill="currentColor"/>'),
  channels: R('<path d="M4 5h16v10h-9l-4 3.5V15H4z"/><path d="M8 9h8M8 12h5"/>'),
};

// 13px action icons for the ports rows (emoji glyphs clash with the mono
// stroke style of the rest of the chrome — real user report on the 🌐)
const A = (d) => `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const PORT_ICONS = {
  open: A('<path d="M7 17L17 7M9 7h8v8"/>'),
  globe: A('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
  globeOff: A('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/><path d="M4 4l16 16" stroke-width="2.6"/>'),
  x: A('<path d="M6 6l12 12M18 6L6 18"/>'),
  fwd: A('<path d="M4 12h14M12 6l6 6-6 6"/>'),
  copy: A('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
  info: A('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.6v.01" stroke-width="2.6"/>'),
  path: A('<path d="M4 6h16M4 12h10M4 18h6"/><path d="M17 15l3 3-3 3"/>'),
  pathOff: A('<path d="M4 6h16M4 12h10M4 18h6"/><path d="M15 15l6 6M21 15l-6 6"/>'),
  lock: A('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  unlock: A('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.9"/>'),
};

// The rail-only panels. EXPORTED because src/lib/sidebar.js dispatches on the
// same set in _render(); a hand-copied literal there is the whitelist-drift
// class this file has already paid for (a new rail id that renders nothing).
export const PANEL_TABS = ['ports', 'agents', 'plugins', 'jobs', 'channels', 'system'];

// Sidebar header title per rail item (the tab bar is hidden, so the header is
// the only label saying which panel is showing).
const RAIL_TITLES = {
  folders: 'Sessions', tasks: 'Task Groups', mounts: 'Remote',
  ports: 'Ports', agents: 'Agents', plugins: 'Plugins', jobs: 'Background Work', channels: 'Channels', system: 'System', browser: 'Agent browser',
};

/** ⚙ → System… / Ports… (docs/design-mobile-gaps.md #9): the two rail-only
 *  panels had NO entry point where the rail is not built (a phone, or
 *  `sidebar.activityRail` off) — sysinfo was unreachable there, the Ports
 *  panel only as a per-host dialog. Same ladder as Background Work / Channels:
 *  the rail panel when it exists, else ONE singleton window hosting the very
 *  same renderer (the System panel's own 5 s tick + charts are disposed with
 *  the window through the dispose the renderer publishes). Registered HERE,
 *  by the owning module — gear-menu.js's block stays byte-identical. */
export function openRailPanel(app, tab, { syncId, forceWindow = false } = {}) {
  const sb = app.sidebar;
  if (!sb || !PANEL_TABS.includes(tab)) return null;
  if (!forceWindow && sb._railEl && sb.listEl) {
    if (sb._activeTab !== tab) sb._railShow(tab);
    else {
      if (!sb.isOpen) sb.toggle(true);
      sb.listEl.querySelector('.rail-panel-' + tab)?.remove();
      sb._renderRailPanel();
    }
    return true;
  }
  for (const [, w] of app.wm.windows) if (w.type === tab) { app.wm.revealWindow(w.id, { replay: !!syncId }); return w; }
  app._hideWelcome?.();
  const action = tab === 'system' ? 'openSystem' : 'openPorts';
  const winInfo = app.wm.createWindow({ title: tr(RAIL_TITLES[tab]), type: tab, syncId, openSpec: { action }, width: 560, height: 620 });
  const c = document.createElement('div');
  c.className = 'rail-panel rail-panel-' + tab + ' rail-window';
  winInfo.content.appendChild(c);
  const prevDispose = sb._panelDispose; sb._panelDispose = null; // the renderer publishes its own dispose there
  const render = tab === 'system' ? sb._renderSystemPanel(c) : sb._renderPortsPanel(c);
  Promise.resolve(render).then(() => {
    const d = sb._panelDispose; sb._panelDispose = prevDispose;
    if (typeof d !== 'function') return;
    if (!c.isConnected) { try { d(); } catch {} return; } // closed before the async render landed
    winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { d(); } catch {} });
  }).catch((e) => { sb._panelDispose = prevDispose; console.warn('[rail] window panel render failed:', e); });
  return winInfo;
}
const SYS_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12l3.5-3.5"/><path d="M5 19a9 9 0 1 1 14 0"/></svg>';
const PORTS_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7V3M15 7V3"/><rect x="6" y="7" width="12" height="8" rx="2"/><path d="M12 15v6"/></svg>';
// Under the ⚙ System HEAD (2.369.129, owner inc-mub8xwrb-z57x "设置菜单里有俩系统"): 2.369.125
// added these as top-level rows one release after 2.369.124 made System a head — two
// "System" entries. The monitor row is named for what the panel shows.
registerMenuItem({ menu: 'gear', parent: 'system', order: 70, separator: true });
registerMenuItem({ menu: 'gear', parent: 'system', order: 80, icon: SYS_ICON, label: () => tr('System monitor…'), run: (c) => openRailPanel(c.app, 'system') });
registerMenuItem({ menu: 'gear', parent: 'system', order: 90, icon: PORTS_ICON, label: () => tr('Ports…'), run: (c) => openRailPanel(c.app, 'ports') });
// A layout-sync REPLAY must produce the WINDOW it names (verifier r2): without
// forceWindow a phone-opened System window replayed on a rail-bearing desktop
// as the rail panel (its sidebar opened by itself, no window with that syncId
// existed) and the desktop's next save closed the phone's window. The
// rail-first ladder is for the human ⚙ click only. test-window-types pins
// every replay that routes through a rail ladder.
registerWindowType({ type: 'system', label: 'System', singleton: true, icon: '', action: 'openSystem', replay: (app, spec, { syncId } = {}) => openRailPanel(app, 'system', { syncId, forceWindow: true }) });
registerWindowType({ type: 'ports', label: 'Ports', singleton: true, icon: '', action: 'openPorts', replay: (app, spec, { syncId } = {}) => openRailPanel(app, 'ports', { syncId, forceWindow: true }) });

// lane door-day-one-landing (the naive-user studies: the way to the sign-in («Agents») and to machines («Remote») was found
// only by hovering every icon): the rail carries its doors' WORDS under the icons for the first week, or until every door
// was used once (PURE src/day-one.js railLabels; the record — the week's start + the doors used — is this device's
// localStorage `vs-rail-labels`; the chrome suites' scratch hubs preset it to done: scripts/scratch.mjs PRESET_KEYS)
const RAIL_LABELS_KEY = 'vs-rail-labels';
const RAIL_CAPTION = { diagnostics: 'Diagnostics' };   // a door whose tip is a sentence carries a word under its icon
const readRailRecord = () => { try { const v = localStorage.getItem(RAIL_LABELS_KEY); return v === RAIL_DONE ? RAIL_DONE : v ? JSON.parse(v) : null; } catch { return null; } };
const keepRailRecord = (r) => { try { localStorage.setItem(RAIL_LABELS_KEY, r === RAIL_DONE ? RAIL_DONE : JSON.stringify(r)); } catch { } };

/** What the rail's first-week words add to its width (68 − 44 px, public/style.css #sidebar-rail.rail-labelled) — and so to
 *  the sidebar's floor while they show (ci-344-reds). */
const LABELLED_RAIL_EXTRA = 24;

/** The same first week for a door OUTSIDE the rail (lane phone-files-door: the phone's nav 文件 — a phone builds no rail):
 *  does `doors`' word still show? (the record is kept as railLabels answers it — the first sight starts the week) */
export function dayOneWords(doors) {
  const v = railLabels({ record: readRailRecord(), now: Date.now(), doors });
  keepRailRecord(v.record);
  return v.show;
}
/** …and such a door was used once. */
export function dayOneUsed(door) { keepRailRecord(railUsed(readRailRecord(), door)); }

export function installSidebarRail(Sidebar) {
  Object.assign(Sidebar.prototype, {

    _railInit() {
      if (this.app.isMobile) return; // mobile keeps its own two-level nav (a switch to the desktop class calls this again — src/lib/viewport-switch.js)
      if (!this._railApplySetting) { // wired once: a phone boot that unfolds to the desktop comes here first at the switch
        this._railApplySetting = () => {
          if (this.app.isMobile) return;
          const on = this.app.settings?.get('sidebar.activityRail');
          if (on === false) this._removeRail(); else this._buildRail();
        };
        this.app.settings?.on?.('sidebar.activityRail', this._railApplySetting);
        this.app.settings?.on?.('sidebar.railPersistent', () => { this._railApplyCollapsed(); this._applySidebarLayoutWidth(); });
      }
      this._railApplySetting();
    },

    _buildRail() {
      if (this._railEl) return;
      const sb = this.el;
      // wrap the sidebar's existing children once so the rail can sit beside them
      if (!this._railMain) {
        const main = document.createElement('div');
        main.className = 'sidebar-main';
        while (sb.firstChild) main.appendChild(sb.firstChild);
        sb.appendChild(main);
        this._railMain = main;
      }
      sb.classList.add('rail-on');
      const rail = document.createElement('div');
      rail.id = 'sidebar-rail';
      const item = (id, label, onClick) => {
        const b = document.createElement('button');
        b.className = 'rail-item';
        b.dataset.rail = id;
        b.innerHTML = RAIL_ICONS[id] || '';
        b.dataset.tip = label;
        // the icon is aria-hidden (icons carry no name) — the label is the button's accessible name; no `title` (the custom tip is the only visible tooltip)
        b.setAttribute('aria-label', label);
        const cap = document.createElement('span');   // the door's word — shown while the rail is labelled (lane door-day-one-landing)
        cap.className = 'rail-label';
        cap.setAttribute('aria-hidden', 'true');
        cap.textContent = RAIL_CAPTION[id] ? tr(RAIL_CAPTION[id]) : label;
        b.appendChild(cap);
        b.onclick = (e) => { this._railDoorUsed(id); return onClick(e); };
        return b;
      };
      rail.append(
        item('folders', tr('Folders'), () => this._railGo('folders')),
        item('tasks', tr('Task Groups'), () => this._railGo('tasks')),
        item('mounts', tr('Remote'), () => this._railGo('mounts')),
        item('ports', tr('Ports'), () => this._railGo('ports')),
        item('agents', tr('Agents'), () => this._railGo('agents')),
        item('plugins', tr('Plugins'), () => this._railGo('plugins')),
        item('jobs', tr('Background Work'), () => this._railGo('jobs')),
        item('channels', tr('Channels'), () => this._railGo('channels')),
        item('system', tr('System'), () => this._railGo('system')),
        // 2.369.145 (owner: "这个菜单藏太深了，建议放在rail能打开"): the Agent browser window (⚙ ▸ Tools ▸ Agent browser…) opens from the rail too — a window, not a panel, so no active state; named for the face it is since the direction-B rename (rail id `browser` unchanged)
        item('browser', tr('Agent browser'), () => this.app.openBrowserProfiles?.()),
      );
      const spacer = document.createElement('div');
      spacer.className = 'rail-spacer';
      rail.appendChild(spacer);
      rail.append(
        item('diagnostics', tr('Diagnostics report…'), () => this.app._openDiagnostics?.()),
        item('settings', tr('Settings'), () => this.app._settingsUI?.open?.()),
      );
      sb.insertBefore(rail, sb.firstChild);
      this._railEl = rail;
      this._railApplyLabels();
      const tabs = this.el.querySelector('.sidebar-tabs');
      if (tabs) tabs.style.display = 'none';
      // restore the last panel (per device, like the old tab persistence)
      const saved = localStorage.getItem('vibespace.railItem');
      if (saved && saved !== this._activeTab && ['folders', 'tasks', 'mounts', ...PANEL_TABS].includes(saved)) {
        this._activeTab = saved;
        this._updateTabs();
        this._render();
      }
      this._railSync();
      this._railWireBadges();
      this._railApplyTitle();
      this._railApplyCollapsed();
      this._applySidebarLayoutWidth();
    },

    /** The doors' words under the icons (src/day-one.js railLabels): the first week, or until every door was used once. */
    _railApplyLabels() {
      if (!this._railEl) return;
      const doors = [...this._railEl.querySelectorAll('.rail-item')].map((b) => b.dataset.rail);
      const v = railLabels({ record: readRailRecord(), now: Date.now(), doors });
      keepRailRecord(v.record);
      const was = this._railEl.classList.contains('rail-labelled');
      this._railEl.classList.toggle('rail-labelled', v.show);
      this.el.classList.toggle('rail-labelled', v.show);
      // ci-344-reds: the words widen the rail 44 → 68 px, so the sidebar's floor rises by the same 24 px — the panel keeps
      // the 156 px a 200 px sidebar gives it (at 132 px the Channels list cut its tags and scrolled sideways). The CSS
      // floor (.sidebar.rail-labelled min-width) holds a stored narrower width; the drag's own floor follows here.
      if (this._resizer) { this._resizer._floorMin ??= this._resizer.min; this._resizer.min = v.show ? this._resizer._floorMin + LABELLED_RAIL_EXTRA : this._resizer._floorMin; }
      if (was !== v.show) this._applySidebarLayoutWidth?.();
    },
    _railDoorUsed(id) {
      if (!this._railEl?.classList.contains('rail-labelled')) return;
      keepRailRecord(railUsed(readRailRecord(), id));
      this._railApplyLabels();
    },

    /** vscode behavior (sidebar.railPersistent, default ON): a collapsed
     *  sidebar keeps the rail as a 44px strip instead of hiding entirely. */
    _railApplyCollapsed() {
      const on = !!this._railEl && !this.isOpen && this.app.settings?.get('sidebar.railPersistent') !== false;
      this.el.classList.toggle('rail-collapsed', on); this._railSync();
    },

    _railApplyTitle() {
      const t = this.el.querySelector('.sidebar-title');
      if (t) t.textContent = tr(RAIL_TITLES[this._activeTab] || 'Sessions');
    },

    /** Small count/⚠ badge on a rail icon. val = number | string | falsy(clear). */
    _railSetBadge(id, val) {
      const b = this._railEl?.querySelector(`.rail-item[data-rail="${id}"]`);
      if (!b) return;
      let badge = b.querySelector('.rail-badge');
      if (!val) { badge?.remove(); return; }
      if (!badge) { badge = document.createElement('span'); badge.className = 'rail-badge'; b.appendChild(badge); }
      badge.textContent = String(val);
    },

    /** The Channels badge (lane attention-predicate-shared, design q-044 decision 7 — the owner accepted it 2026-10-19) =
     *  WHAT NEEDS THE OWNER: the conversations the attention list puts in bands 1–4 (the server's kept `needsMe`, every
     *  broadcast + `?scope=totals`) + the agent groups it puts there (an @ of the owner — PURE channelsBadge, the
     *  owner's switches) — never unread + awaiting. Each half arrives on its own broadcast and is kept here. */
    _railGroupsNeed(groups) {
      if (Array.isArray(groups)) this._railGroups = groups;
      const get = (k) => this.app?.settings?.get?.(k);
      return channelsBadge(0, this._railGroups || [], Date.now(), { policy: attentionPolicy(get), bands: settingsPolicy(get), needsMe });
    },
    /** lane channel-reauth-visible (the owner 2026-10-23: 「在 inbox 或者 sidebar 高亮出来这里需要处理」): the DEAD SIGN-INS — an
     *  account view list (a broadcast's `digest.adapters`, totals' `signin`) ⇒ their band-1 count (PURE channelsBadge: the
     *  owner's band switches) and their names, kept for the badge's tooltip */
    _railSigninFrom(accounts) {
      if (!Array.isArray(accounts)) return;
      const get = (k) => this.app?.settings?.get?.(k);
      this._railSignin = signinAccounts(accounts);
      this._railChanBadge('acct', channelsBadge(0, [], Date.now(), { policy: attentionPolicy(get), bands: settingsPolicy(get), needsMe, accounts }));
    },
    /** lane browser-takeover-queue: the Browser badge (channelsBadge's sibling) = the takeover requests WAITING for the person that
     *  the attention list puts in bands 1–4 (urgent: band 1; one set aside in For you: band 4) — the app's ONE copy of the queue. */
    _railTakeoverBadge(list) {
      const get = (k) => this.app?.settings?.get?.(k);
      const n = takeoverBadge(Array.isArray(list) ? list : (this.app?._browserTakeovers || []), Date.now(), { bands: settingsPolicy(get), needsMe });
      this._railSetBadge('browser', n > 99 ? '99+' : (n || ''));
      return n;
    },
    /** B-f276 1b: the channels PAUSED (a file of theirs could not be read — the digest's `paused: {files}`) ⇒ the badge warns (⚠) and its
     *  tip names the held file; nothing the badge counts is read from a list nobody read */
    _railPausedFrom(paused) {
      this._railPaused = paused && Array.isArray(paused.files) && paused.files.length ? paused.files.slice(0, 4) : null;
      this._railPausedLifts = paused && paused.lifts ? String(paused.lifts) : null;
      this._railReading = !!(this._railPaused && paused.reading);
      this._railReadingStalled = this._railReading && paused.reading.stalledSince ? clockOf(paused.reading.stalledSince) : null;   // r12348 M2   // r12339: the channels index read in steps after the start — a start, not a fault
      this._railReadingFailed = this._railReading && !!paused.reading.failed;   // r12642: a failure KNOWN (the start's own step) — says so, with its act
      this._railReadingNotAsked = this._railReading && paused.reading.notAsked ? clockOf(paused.reading.since) : null;   // r12642: by time alone — not reached since when
      this._railChanBadge('paused', this._railPaused ? 1 : 0);
    },
    _railChanBadge(part, n) {
      this._chanBadgeParts = { ...(this._chanBadgeParts || {}), [part]: Number(n) || 0 };
      const p = this._chanBadgeParts;
      const total = (p.ch || 0) + (p.grp || 0) + (p.acct || 0);
      // a dead sign-in turns the badge RED with ⚠ and names the accounts (the tip + the accessible name)
      this._railSetBadge('channels', p.acct || p.paused ? `⚠${total || ''}` : (total || ''));   // B-f276 1b: paused warns too (its own part, never counted)
      const b = this._railEl?.querySelector('.rail-item[data-rail="channels"]');
      if (!b) return;
      if (b.dataset.tipBase === undefined) b.dataset.tipBase = b.dataset.tip || tr('Channels');
      b.classList.toggle('rail-danger', !!(p.acct || (p.paused && !this._railReading)));   // r12339: a start that reads its index is no danger
      const names = p.acct ? (this._railSignin || []).map((x) => x.name) : [];
      const pf = this._railPaused && this._railPaused[0], lifts = this._railPausedLifts;
      const paused = p.paused && pf && this._railReading ? (this._railReadingFailed ? tr('The channels did not start: a step of this start failed before the list of conversations was read — restart VibeSpace') : this._railReadingNotAsked ? tr('Channels are starting: this start has not reached the read of the list of conversations since {time} — nothing is fetched or sent until it is read', { time: this._railReadingNotAsked }) : this._railReadingStalled ? tr('Channels are starting: the read of the list of conversations has not moved since {time} — check the storage that holds VibeSpace\'s data; the read goes on by itself once it answers', { time: this._railReadingStalled }) : tr('Channels are starting: the list of conversations is being read — nothing is fetched or sent until it is read')) : p.paused && pf ? (lifts === 'a-person' ? tr("Channels paused: {file} could not be read as itself — nothing is fetched or sent until it is started empty or a good copy is put back", { file: pf }) : lifts === 'next-start' ? tr("Channels paused: {file} could not be read — nothing is fetched or sent until it reads again and VibeSpace restarts", { file: pf }) : tr('Channels paused: {file} could not be read — nothing is fetched or sent until it reads again', { file: pf })) : '';
      const tip = [b.dataset.tipBase, names.length ? tr('Sign-in expired: {accounts}', { accounts: names.join(', ') }) : '', paused].filter(Boolean).join(' — ');
      if (b.dataset.tip !== tip) { b.dataset.tip = tip; b.setAttribute('aria-label', tip); }
    },

    /** Badge sources (design: tasks=⚠, remote=offline machines, ports=active
     *  forwards, diagnostics=recent errors). Wired once per rail build; ws
     *  handlers self-guard on the rail element still being alive. */
    _railWireBadges() {
      if (this._railBadgesWired) { this._railRefreshBadges(); this._railTakeoverBadge(); return; }
      this._railBadgesWired = true;
      if (typeof this.app?.onBrowserTakeovers === 'function') this.app.onBrowserTakeovers((list) => { if (this._railEl) this._railTakeoverBadge(list); }); // lane browser-takeover-queue
      this.app.ws.onStateChange?.((connected) => { const p = connected && this._activeTab === 'jobs' ? this.listEl?.querySelector('.rail-panel-jobs') : null; if (p && p.querySelector('.jobs-not-known')) { p.remove(); this._renderRailPanel(); } });   // 主开发 r16110: Background Work that said «did not answer» asks once when the connection is back
      this.app.ws.onGlobal((msg) => {
        if (!this._railEl) return;
        if (msg.type === 'port-forwards-updated' || msg.type === 'hosts-updated') this._railRefreshBadges();
        // Unlike ports / hosts / jobs, which re-fetch, this badge is computed
        // from the digest the engine ALREADY sends with every pass — one dirty
        // signal, one computation (the cache-invalidation law).
        if (msg.type === 'channels-updated') {
          if (msg.digest) this._railChanBadge('ch', Number(msg.digest.needsMe) || 0);   // lane attention-predicate-shared: the conversations in bands 1–4
          if (msg.digest) this._railSigninFrom(msg.digest.adapters);   // lane channel-reauth-visible: the dead sign-ins, live
          if (msg.digest) this._railPausedFrom(msg.digest.paused);   // B-f276 1b: the channels PAUSED — the badge never reads «nothing needs you»
          // The open Channels panel is NOT torn down here: its own broadcast
          // handler redraws in place from this very digest (a1 D12 — the
          // remove + re-render + refetch emptied the list for the fetch's
          // duration, so the scroller clamped to 0 on every pass and
          // /api/channels was asked once per broadcast; test-channels-e2e ⑬).
        }
        // g3: the agent groups' unread for the owner rides its own broadcast (the recomputed list)
        if (msg.type === 'channel-groups-updated' && Array.isArray(msg.groups)) this._railChanBadge('grp', this._railGroupsNeed(msg.groups));
        // lane attention-predicate-shared: a rule / band switch or the cap changed (the server stored it, then said so) ⇒
        //  the server's count is re-read and the groups' half recounted
        if (msg.type === 'settings-updated') {
          this._railTakeoverBadge(); // lane browser-takeover-queue: a band switch moves the Browser badge too
          fetchJson('/api/channels?scope=totals').then((r) => { if (r && !r.error) { this._railChanBadge('ch', Number(r.needsMe) || 0); this._railSigninFrom(r.signin); this._railPausedFrom(r.paused); } }).catch(() => {});
          this._railChanBadge('grp', this._railGroupsNeed());
        }
        if (msg.type === 'jobs-updated') {
          this._railRefreshBadges();
          if (this._activeTab === 'jobs') { const p = this.listEl.querySelector('.rail-panel-jobs'); if (p?._jobsRedraw) p._jobsRedraw(msg.cleared); else { p?.remove(); this._renderRailPanel(); } }   // drawn anew in the panel that stands: a box a person types in is never taken away (r18451)
        }
        // The renders-once panel guard (2.195.0) means the Ports panel's
        // machine roster no longer heals via incidental digest rebuilds — a
        // pair/unpair while it's open must rebuild it explicitly (its live
        // subscriptions cover forwards/scans, not the roster itself).
        if (msg.type === 'hosts-updated' && this._activeTab === 'ports') {
          this.listEl.querySelector('.rail-panel-ports')?.remove();
          this._renderRailPanel();
        }
      });
      this._railRefreshBadges();
      // diagnostics: one cheap cached probe per page load, not a poll
      fetchJson('/api/telemetry/summary?days=1').then((r) => {
        // + the kinds of record a harness sent that this release does not know (lane door-healthy-chat: they left the
        // person's chat — the admin's counter keeps the signal)
        const n = (r?.errors || []).reduce((a, g) => a + (g.count || 0), 0) + (Array.isArray(r?.drift) ? r.drift.length : 0);
        if (n) this._railSetBadge('diagnostics', n > 99 ? '99+' : n);
      }).catch(() => {});
      // system: one probe at load; live updates ride the sysinfo-alert
      // broadcast (app.js toasts it and calls _railSysBadge)
      fetchJson('/api/sysinfo').then((r) => this._railSysBadge(r?.mem?.pct)).catch(() => {});
      // channels: one probe at load; live updates ride 'channels-updated'
      // design 008: the badge reads two numbers — `?scope=totals`, never the first screen's rows
      fetchJson('/api/channels?scope=totals').then((r) => { this._railChanBadge('ch', Number(r?.needsMe) || 0); this._railSigninFrom(r?.signin); }).catch(() => {});
      fetchJson('/api/channel-groups').then((r) => { if (r && Array.isArray(r.groups)) this._railChanBadge('grp', this._railGroupsNeed(r.groups)); }).catch(() => {});
    },

    async _railRefreshBadges() {
      if (!this._railEl) return;
      try {
        const [fw, ho] = await Promise.all([fetchJson('/api/port-forwards'), fetchJson('/api/hosts')]);
        const nf = (fw?.forwards || []).length;
        this._railSetBadge('ports', nf || '');
        const off = (ho?.hosts || []).filter((h) => h.transport === 'dial' && !h.online).length;
        this._railSetBadge('mounts', off ? off + '⏻' : '');
        const ch = await fetchJson('/api/channels?scope=totals').catch(() => null);
        if (ch && !ch.error) { this._railChanBadge('ch', Number(ch.needsMe) || 0); this._railSigninFrom(ch.signin); }   // lane attention-predicate-shared; lane channel-reauth-visible
        const jb = await fetchJson('/api/jobs?open=1').catch(() => null);   // row B-9a2a: what a badge counts, no ended job that somebody has seen
        if (jb?.jobs) {
          // TRIAGE (design §13 rule 2): the badge counts awaiting-user +
          // UNACKNOWLEDGED failures only — one PURE counter shared with the
          // panel summaries (src/lib/jobs-layout.js); the tooltip names the
          // held notifications and why they are held (5b)
          const counts = badgeCounts(jb.jobs);
          const bt = badgeText(counts);
          this._railSetBadge('jobs', bt.text);
          const b = this._railEl.querySelector('.rail-item[data-rail="jobs"]');
          if (b) {
            b.classList.toggle('rail-danger', bt.tone === 'danger'); b.classList.toggle('rail-warn', bt.tone === 'warn');
            const held = jb.held && jb.held.total ? heldText(jb.held, { t: tr }) : '';
            b.title = held ? `${tr('Background Work')} — ${held}` : tr('Background Work');
          }
        }
      } catch { }
    },

    _removeRail() {
      if (!this._railEl) return;
      try { this._panelDispose?.(); } catch (e) { try { track('event', 'rail-dispose-failed'); } catch {} console.warn('[rail] panel dispose failed:', e); }
      this._panelDispose = null;
      this._railEl.remove(); this._railEl = null;
      this.el.classList.remove('rail-on', 'rail-collapsed', 'rail-labelled'); // the words' 68 px strip + 224 px floor leave with the rail (a fold to the phone: B-f5ec)
      if (this._resizer && this._resizer._floorMin != null) this._resizer.min = this._resizer._floorMin;
      const title = this.el.querySelector('.sidebar-title');
      if (title) title.textContent = tr('Sessions');
      this._applySidebarLayoutWidth();
      const tabs = this.el.querySelector('.sidebar-tabs');
      if (tabs) tabs.style.display = '';
      if (PANEL_TABS.includes(this._activeTab)) { this._activeTab = 'folders'; this._updateTabs(); this._render(); }
    },

    /** THE ONE SHOW DOOR (lane think-tools-phone, 主开发 2026-11-17 — «Locate in sidebar» on an open sessions list COLLAPSED it, the
     *  re-click rule): a PROGRAM asking the rail to show a tab ends with the sidebar OPEN on that tab, from any state — never the
     *  re-click's collapse (that stays the rail item's own click, `_railGo`). Every program caller comes here; scripts/
     *  test-locate-verdict's census refuses a `_railGo(` anywhere but the rail's own items. */
    _railShow(id, { byItself = false } = {}) {   // `byItself` (row B-0577): no person asked for it — what the panel asks of a machine, it asks by itself
      // a Task Group's drill-down is the Tasks tab's own (it outlived a switch to Sessions on the phone); cleared, the list is DRAWN
      // again even when the tab is already the one asked for (主开发's verdict, the must: else the stale detail stayed and Locate timed out)
      const hadDrill = id !== 'tasks' && !!this._mobileDrilldown;
      if (id !== 'tasks') this._mobileDrilldown = null;
      if (!this.isOpen) this.toggle(true);
      if (this._activeTab === id) { this._railSync?.(); if (hadDrill) this._render?.(); return; }
      if (this._railEl) { this._railGo(id, { byItself }); return; }   // open now and on another tab ⇒ the switch (_railGo collapses only its own tab)
      this._activeTab = id; this._updateTabs?.(); this._renderPressed(!byItself);   // the classic tab bar / the phone's drawer: the tab, drawn
    },

    /** the panel a person opens is drawn as theirs; one drawn again at the page's start, or by a list that moved, by nobody's press (row B-0577) */
    _renderPressed(press = true) {
      this._panelPress = press;
      try { this._render?.(); } finally { this._panelPress = false; }
    },

    _railGo(id, { byItself = false } = {}) {
      this._tabTouched = true;
      try { localStorage.setItem('vibespace.railItem', id); } catch { }
      if (!this.isOpen) { // collapsed strip: any click expands (never re-collapses)
        this.toggle(true);
        if (this._activeTab === id) { this._railSync(); return; }
      } else if (this._activeTab === id) { this.toggle(false); return; } // vscode: re-click = collapse
      try { this._panelDispose?.(); } catch (e) { try { track('event', 'rail-dispose-failed'); } catch {} console.warn('[rail] panel dispose failed:', e); }
      this._panelDispose = null;
      this._activeTab = id;
      this._updateTabs();
      this._railSync();
      this._railApplyTitle();
      this._renderPressed(!byItself);
    },

    /** the one that stands open beside the strip is lit; with the sidebar closed none does: a lit folder was read as «the files are open» */
    _railSync() {
      if (!this._railEl) return;
      this._railEl.querySelectorAll('.rail-item').forEach((b) => b.classList.toggle('active', !!this.isOpen && b.dataset.rail === this._activeTab));
    },

    /** _render() delegates here for the rail-only panel tabs. Renders once —
     *  the 5s poll's re-renders must not rebuild a panel mid-interaction. */
    _renderRailPanel() {
      const cls = 'rail-panel-' + this._activeTab;
      if (this.listEl.querySelector('.' + cls)) return;
      try { this._panelDispose?.(); } catch (e) { try { track('event', 'rail-dispose-failed'); } catch {} console.warn('[rail] panel dispose failed:', e); }
      this._panelDispose = null;
      this.listEl.innerHTML = '';
      const c = document.createElement('div');
      c.className = 'rail-panel ' + cls;
      this.listEl.appendChild(c);
      if (this._activeTab === 'plugins') {
        // container mode may return a cleanup fn; anything else (promise/void) is not one
        const d = this.app.openPluginsDialog?.({ container: c });
        this._panelDispose = typeof d === 'function' ? d : null;
      }
      else if (this._activeTab === 'agents') { const d = this.app._showAgentsDialog?.({ container: c, byItself: this._panelPress !== true }); this._panelDispose = typeof d === 'function' ? d : null; } // its rows' listeners end with the panel (lane phone-roster-fold r3)
      else if (this._activeTab === 'ports') this._renderPortsPanel(c);
      else if (this._activeTab === 'jobs') this._renderJobsRailPanel(c);
      else if (this._activeTab === 'channels') { const d = renderChannelsPanel(this.app, c); this._panelDispose = typeof d === 'function' ? d : null; }
      else if (this._activeTab === 'system') this._renderSystemPanel(c);
      this._railSync();
    },

    /** Background Work rail panel — THE primary surface since 2.357.0 (the
     *  window is the mobile/rail-off fallback): full list, inline expand,
     *  inline interaction forms. Renders-once guard + jobs-updated rebuild
     *  come from _renderRailPanel. All strings textContent (XSS law). */
    _renderJobsRailPanel(c) {
      openJobsWindow.renderRail?.(this.app, c);
    },

    /** Memory badge on the System rail icon: shown at ≥80% (amber via CSS
     *  class), red ≥92%. Called from the load probe + sysinfo-alert pushes. */
    _railSysBadge(pct) {
      if (!this._railEl) return;
      const b = this._railEl.querySelector('.rail-item[data-rail="system"]');
      if (!b) return;
      this._railSetBadge('system', pct >= 80 ? pct + '%' : '');
      b.classList.toggle('rail-danger', pct >= 92);
      b.classList.toggle('rail-warn', pct >= 80 && pct < 92);
    },

    /** CPU/memory history area charts for the System panel — hand-drawn
     *  canvas over the self-sampled rings (/api/sysinfo/history). Memory
     *  scales to the container limit; CPU to the observed peak (cpu count as
     *  the reference line when known). */
    _destroyRailSysCharts() {
      for (const ch of this._railSysCharts || []) { try { ch.destroy(); } catch {} }
      this._railSysCharts = [];
    },

    // History charts (2.226.3 REBUILD — the 2.223.1 commit shipped a partial
    // state: a draw function with no DOM builder and a dispose calling a
    // helper that never existed, so charts were invisible and LEAVING the
    // panel threw + bricked the rail. This is the intended interactive
    // Chart.js version; local instance only — the sampler runs in this
    // server, so the machine switcher hides history for remote machines.)
    async _renderRailResourceCharts(hist, range) {
      if (!hist.isConnected) return;
      if (!hist.querySelector('.sys-hist-wrap')) {
        hist.innerHTML = `
          <div class="usage-section-title">${escHtml(tr('History'))}<span class="sys-range">${['1h', '24h', '7d'].map((rr) => `<span class="sys-range-chip${rr === range ? ' on' : ''}" data-r="${rr}">${rr}</span>`).join('')}</span></div>
          <div class="sys-hist-wrap">
            <div class="sys-chart-label"><span>${escHtml(tr('Memory'))}</span><b class="sys-chart-cur" data-ch="mem"></b></div>
            <div class="sys-chart-box"><canvas class="sys-hist-chart" data-ch="mem"></canvas></div>
            <div class="sys-chart-label"><span>CPU</span><b class="sys-chart-cur" data-ch="cpu"></b></div>
            <div class="sys-chart-box"><canvas class="sys-hist-chart" data-ch="cpu"></canvas></div>
            <div class="sys-chart-label"><span>${escHtml(tr('Loop lag'))}</span><b class="sys-chart-cur" data-ch="lag"></b></div>
            <div class="sys-chart-box"><canvas class="sys-hist-chart" data-ch="lag"></canvas></div>
            <div class="sys-hist-note"></div>
          </div>`;
        hist.querySelectorAll('.sys-range-chip').forEach((chip) => chip.addEventListener('click', () => {
          this._railSysRange = chip.dataset.r;
          hist.querySelectorAll('.sys-range-chip').forEach((c2) => c2.classList.toggle('on', c2 === chip));
          this._renderRailResourceCharts(hist, this._railSysRange).catch(() => {});
        }));
      }
      let d = null;
      try { d = await fetchJson(`/api/sysinfo/history?range=${encodeURIComponent(range)}`); } catch {}
      if (!hist.isConnected) return;
      const note = hist.querySelector('.sys-hist-note');
      const pts = d?.points || [];
      this._destroyRailSysCharts();
      // B-f276 (lane nl-paired, 主开发 r4991 (d)): a HELD history is said in the chart's own place, beside the points it has (no tray
      // item, no toast, no greyed control) — the hub's history route answers `held` while its file could not be read
      const heldNote = d?.held ? `<div class="empty-hint empty-hint-inline">${escHtml(tr('The CPU and memory history could not be read just now — VibeSpace reads it again by itself; nothing in it was lost or changed. The charts show what was measured since this start.'))}</div>` : '';
      if (pts.length < 2) {
        if (note) note.innerHTML = heldNote || `<div class="empty-hint empty-hint-inline">${escHtml(tr('Collecting samples — history appears after a few minutes.'))}</div>`;
        return;
      }
      // B-6ae9 (r10202 (4)): NEVER ONE LINE ACROSS TWO MEANINGS — a sample with no kind on a group's figure is an older version's (it
      // counted the active file cache): the memory line breaks where the kind changes, and ONE note stands under the chart while
      // such a sample is in the window. Old samples are never recomputed; the rings age them out (24 h, 7 d)
      const ml = memLine(pts, this._railSysSource);   // r10277 (4): the line from samples, PURE — its break and its note
      const olderNote = ml.older ? `<div class="empty-hint empty-hint-inline">${escHtml(tr('Some memory figures here also count cache the system takes back.'))}</div>` : '';
      if (note) note.innerHTML = heldNote;
      if (note && olderNote) note.innerHTML += olderNote;   // B-6ae9: the older figure's one note beside the held words
      const cs = getComputedStyle(document.documentElement);
      const col = (v, fb) => (cs.getPropertyValue(v) || fb).trim() || fb;
      const tint = (c3) => /^#[0-9a-f]{6}$/i.test(c3) ? c3 + '20' : 'transparent';
      const fmtG = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(1) + 'G' : Math.round(b / 1048576) + 'M';
      // Decimate for tooltip/render perf — the fine ring is ~1900 points at 24h.
      const step = Math.max(1, Math.ceil(pts.length / 400));
      const p = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
      const labels = p.map((x) => new Date(x.t).toISOString().slice(range === '7d' ? 5 : 11, range === '7d' ? 10 : 16));
      const lim = Math.max(...pts.map((x) => x.l || 0), 1);
      const mk = (ch, data, color, yMax, fmtV) => {
        const canvas = hist.querySelector(`.sys-hist-chart[data-ch="${ch}"]`);
        if (!canvas) return;
        const inst = new Chart(canvas, {
          type: 'line',
          data: { labels, datasets: [{ data, borderColor: color, backgroundColor: tint(color), fill: true, pointRadius: 0, borderWidth: 1.4, tension: 0.25, xAxisID: 'x', yAxisID: 'y' }] },
          options: {
            animation: false, responsive: true, maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c2) => fmtV(c2.parsed.y) } } },
            scales: {
              x: { ticks: { maxTicksLimit: 4, color: col('--text-dim', '#888'), font: { size: 9 } }, grid: { display: false } },
              y: { beginAtZero: true, max: yMax || undefined, ticks: { maxTicksLimit: 3, color: col('--text-dim', '#888'), font: { size: 9 }, callback: (v) => fmtV(v) }, grid: { color: tint(col('--text-dim', '#888')) } },
            },
          },
        });
        this._railSysCharts = this._railSysCharts || [];
        this._railSysCharts.push(inst);
      };
      // AUTO-SCALE the memory axis to the data, not the machine limit (owner
      // report: 20G of use on a 122G machine drew as a flat line at the
      // bottom) — peak ×1.2 headroom, capped at the limit; the "cur / limit"
      // label above the chart keeps the absolute context.
      const peakM = Math.max(...pts.map((x) => x.m || 0), 1);
      mk('mem', memLine(pts, this._railSysSource, p).values, col('--blue', '#61afef'), Math.min(lim, peakM * 1.2), fmtG);   // a null where the kind changes: the break
      const peakC = Math.max(...pts.map((x) => x.c ?? 0), 0.1);
      const cpuMax = d.cpus && d.cpus >= peakC ? Math.min(d.cpus, Math.max(1, Math.ceil(peakC))) : Math.ceil(peakC);
      mk('cpu', p.map((x) => x.c), col('--red', '#e06c75'), cpuMax, (v) => (typeof v === 'number' ? v.toFixed(v < 10 ? 2 : 0) : v));
      // Event-loop lag (B-bb68, the metric that cracked the userN freeze
      // case): fine points carry `e` per sample; coarse (7d) points carry the
      // window max since 2.243.0 — older coarse samples lack it, so hide the
      // row when the range has no lag data at all.
      const fmtMs = (v) => (typeof v !== 'number' ? v : v >= 1000 ? (v / 1000).toFixed(1) + 's' : Math.round(v) + 'ms');
      const hasLag = pts.some((x) => x.e != null);
      const lagRow = hist.querySelector('.sys-chart-cur[data-ch="lag"]')?.parentElement;
      const lagBox = hist.querySelector('.sys-hist-chart[data-ch="lag"]')?.parentElement;
      if (lagRow) lagRow.style.display = hasLag ? '' : 'none';
      if (lagBox) lagBox.style.display = hasLag ? '' : 'none';
      if (hasLag) mk('lag', p.map((x) => x.e ?? null), col('--yellow', '#e5c07b'), undefined, fmtMs);
      const last = pts[pts.length - 1];
      const curMem = hist.querySelector('.sys-chart-cur[data-ch="mem"]'); if (curMem) curMem.textContent = fmtG(last.m) + ' / ' + fmtG(lim);
      const curCpu = hist.querySelector('.sys-chart-cur[data-ch="cpu"]'); if (curCpu && last.c != null) curCpu.textContent = last.c.toFixed(2);
      const curLag = hist.querySelector('.sys-chart-cur[data-ch="lag"]'); if (curLag && last.e != null) curLag.textContent = fmtMs(last.e);
    },

    // ── System panel: container memory / disk / load / top processes ──
    // Machine switcher (2.226.3, user request): the same panel can inspect any
    // configured machine — live snapshot over the shared read-only probe
    // channel (ssh AND dial); history stays local (the sampler runs here).
    async _renderSystemPanel(c) {
      c.innerHTML = `<div class="empty-hint">${escHtml(tr('Loading…'))}</div>`;
      const fmt = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(1) + ' GB' : Math.round(b / 1048576) + ' MB';
      const bar = (pct, label, backPct = 0) => {
        const color = pct >= 92 ? 'var(--red, #e55)' : pct >= 80 ? 'var(--yellow, #e5c07b)' : 'var(--green, #3fb950)';
        const back = backPct > 0 ? `<div class="sys-bar-fill sys-bar-back" style="left:${Math.min(100, pct)}%;width:${backPct}%"></div>` : '';   // B-6ae9: the lighter part (theme: .sys-bar-back)
        return `<div class="sys-bar" title="${escHtml(label)}"><div class="sys-bar-fill" style="width:${Math.min(100, pct)}%;background:${color}"></div>${back}<span class="sys-bar-label">${escHtml(label)}</span></div>`;
      };
      let hostsList = [];
      try { hostsList = (await fetchJson('/api/hosts'))?.hosts || []; } catch {}
      if (!c.isConnected) return;
      // zone order: bars → history charts → process table LAST (owner
      // report: the long table pushed the charts out of sight)
      c.innerHTML = '<div class="sys-host-row"></div><div class="sys-live"></div><div class="sys-hist"></div><div class="sys-procs"></div><div class="sys-held" hidden></div><div class="sys-search"></div><div class="sys-vault"></div>';
      paintIndexLine(c.querySelector('.sys-search')).catch(() => {}); // lane global-search: the search index's size + Rebuild (one line)
      paintVaultLine(c.querySelector('.sys-vault'), this.app).catch(() => {}); // lane vault-contents-window: the vault's state + 「查看内容…」 (one line)
      paintHeldLists(c.querySelector('.sys-held')); // B-f276 family unit B: the held lists, each by its plain name, and ONE «Read again now» (drawn only while one is held)
      const hostRow = c.querySelector('.sys-host-row');
      const live = c.querySelector('.sys-live');
      const procsEl = c.querySelector('.sys-procs');
      const hist = c.querySelector('.sys-hist');
      const render = async () => {
        if (!c.isConnected) return;
        const hostId = this._railSysHost || '';
        let d = null;
        try { d = await fetchJson('/api/sysinfo' + (hostId ? `?host=${encodeURIComponent(hostId)}` : '')); } catch {}
        if (!c.isConnected || hostId !== (this._railSysHost || '')) return; // stale response after a switch
        if (!d || d.error) { live.innerHTML = `<div class="empty-hint">${escHtml(d?.error || tr('Machine unreachable'))}</div>`; return; }
        if (!hostId) this._railSysBadge(d.mem?.pct || 0); // the taskbar badge tracks THIS instance only
        if (!hostId && d.mem) this._railSysSource = d.mem.source || '';   // B-6ae9: the history chart reads which figure this instance draws
        const parts = [];
        if (d.mem) {
          parts.push(`<div class="usage-section-title">${escHtml(tr('Memory'))}</div>`);
          // B-6ae9 (r10202 (3)): THE BAR IN TWO PARTS — solid, what the kernel cannot give back (the figure, its label on it); lighter,
          // what the system takes back (the group's own total beyond it), said in one short sentence — never counted
          const back = Math.max(0, (Number(d.mem.raw) || 0) - (Number(d.mem.used) || 0)), lim = Number(d.mem.limit) || 0;
          const backPct = lim ? Math.min(100 - Math.min(100, d.mem.pct), Math.round(back / lim * 100)) : 0;
          parts.push(bar(d.mem.pct, `${fmt(d.mem.used)} / ${fmt(d.mem.limit)} · ${d.mem.pct}%`, backPct));
          if (backPct >= 1) parts.push(`<div class="empty-hint empty-hint-inline">${escHtml(tr('Lighter: {size} of cache the system takes back — not counted.', { size: fmt(back) }))}</div>`);
          // a machine whose agent is older answers its group's figure with no kind: drawn as it comes, said in the one sentence
          if (hostId && !d.mem.kind && /^cgroup/.test(String(d.mem.source || ''))) parts.push(`<div class="empty-hint empty-hint-inline">${escHtml(tr('Some memory figures here also count cache the system takes back.'))}</div>`);
          if (!hostId && d.mem.pct >= 80) parts.push(`<div class="usage-warn">${escHtml(tr('Close to the container limit — the kernel may OOM-kill the whole instance (all sessions die). Stop the top consumers below.'))}</div>`);
        }
        if (!hostId && d.serverMemory && d.historiesOff) d.serverMemory = { ...d.serverMemory, historiesOff: d.historiesOff };   // C2 (stage C): the off-screen part (GET /api/sysinfo's historiesOff) drawn with the census's rows
        if (!hostId && d.serverMemory) parts.push(this._serverMemoryHtml(d.serverMemory, fmt)); // lane server-memory-census
        if (d.disk) {
          parts.push(`<div class="usage-section-title">${escHtml(tr('Disk (workspace)'))}</div>`);
          parts.push(bar(d.disk.pct, `${fmt(d.disk.used)} / ${fmt(d.disk.total)} · ${d.disk.pct}%`));
        }
        if (d.load) {
          parts.push(`<div class="usage-section-title">${escHtml(tr('Load'))}</div>`);
          parts.push(`<div class="sys-load">${d.load.join(' · ')}${d.cpus ? ` <span class="sys-load-cpus">/ ${d.cpus} CPU</span>` : ''}</div>`);
        }
        // design 011 lane 1 (store-timing): this instance's slowest named store writes of the last hour
        // lane ui-plain-words system-ports-7: in words — «存储写入正常» while the slowest stays under STORE_SLOW_MS, else the
        // slowest one by what it holds («对话 120 ms»); the store's file names are the tooltip's (and the diagnostics page's)
        if (!hostId && Array.isArray(d.storeWrites)) {
          const dur = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + ' s' : Math.round(v) + ' ms');
          const top = d.storeWrites.filter((w) => w && Number(w.ms) >= STORE_SLOW_MS).sort((x, y) => y.ms - x.ms)[0];
          const tip = d.storeWrites.map((w) => `${w.store} ${dur(w.ms)}`).join(' · ');
          const say = top ? tr('Slowest data write in the last hour: {what} {time}', { what: storeWords(top.store, tr), time: dur(top.ms) }) : tr('Data writes are normal');
          parts.push(`<div class="sys-load sys-store-writes" title="${escHtml(tip)}">${escHtml(say)}</div>`);
        }
        live.innerHTML = parts.join('');
        const fold = live.querySelector('.sys-mem-fold');
        if (fold) fold.ontoggle = () => { this._railMemOpen = fold.open; }; // the Workers fold survives the 5 s refresh
      };
      this._buildProcManager(procsEl, () => this._railSysHost || '');
      const renderHist = () => this._renderRailResourceCharts(hist, this._railSysRange || '24h').catch(() => {});
      const syncHist = () => {
        if (this._railSysHost) {
          this._destroyRailSysCharts();
          hist.innerHTML = `<div class="empty-hint empty-hint-inline">${escHtml(tr('History charts cover this instance only (sampling runs here).'))}</div>`;
        } else { hist.innerHTML = ''; renderHist(); }
      };
      if (hostsList.length) {
        const sel = document.createElement('select');
        sel.className = 'sys-host-sel';
        fillDevices(sel, tr('This machine'), hostsList.map((h) => [h.id, h.name || h.host || h.id])); sel.value = this._railSysHost || ''; if (sel.selectedIndex < 0) sel.value = '';
        sel.onchange = () => {
          this._railSysHost = sel.value;
          live.innerHTML = `<div class="empty-hint">${escHtml(tr('Loading…'))}</div>`;
          syncHist();
          render();
          this._prcRefresh?.(true); // immediate table swap to the new machine
        };
        hostRow.appendChild(sel);
      } else if (this._railSysHost) this._railSysHost = ''; // hosts removed since last open
      // Two lifecycles: the LIVE zone refreshes every 5s (remote: ~10s — each
      // refresh is a real probe round trip); the HISTORY zone rebuilds only on
      // range change + a slow 60s tick — a 5s innerHTML swap under the cursor
      // killed all interactivity.
      let lastRemote = 0;
      await render();
      syncHist();
      const t = setInterval(() => {
        if (!c.isConnected) { clearInterval(t); return; }
        if (this._railSysHost) { if (document.hidden || Date.now() - lastRemote < 9500) return; lastRemote = Date.now(); }   // another machine is asked only while the person has the page in front (row B-0577)
        render();
        if (!this._prcPaused) this._prcRefresh?.();
      }, 5000);
      const th = setInterval(() => { if (!c.isConnected) { clearInterval(th); return; } if (!this._railSysHost) renderHist(); }, 60000);
      this._panelDispose = () => { clearInterval(t); clearInterval(th); this._destroyRailSysCharts(); };
    },

    // lane server-memory-census: where THIS server's resident memory goes — the main heap, each worker isolate,
    // external Buffers, native — sampled every 60 s (src/server/memory-sampler.js → src/memory-census.js). The
    // per-worker rows sit under the Workers fold. A census: nothing here acts.
    _serverMemoryHtml(c, fmt) {
      const v = censusRows(c);
      if (!v) return '';
      const row = (label, bytes, sub, said = null) => `<span class="sys-mem-name">${escHtml(label)}</span><span class="sys-mem-mb">${escHtml(said != null ? said : bytes == null ? '—' : fmt(bytes))}</span><span class="sys-mem-sub">${escHtml(sub || '')}</span>`;   // `said`: a value in its own unit (C2's weights)
      const used = (r) => (r.used != null ? tr(MEMORY_WORDS.used, { used: fmt(r.used) }) : '');
      const out = [`<div class="usage-section-title">${escHtml(tr(MEMORY_WORDS.title))}</div>`, '<div class="sys-mem">'];
      for (const r of v.rows) {
        if (r.key !== 'workers') { out.push(`<div class="sys-mem-row sys-mem-${r.key}">${row(tr(r.words), r.bytes, used(r))}</div>`); continue; }
        const sub = [used(r), r.unknown ? tr(MEMORY_WORDS.unknownCount, { n: r.unknown }) : ''].filter(Boolean).join(' · ');
        out.push(`<details class="sys-mem-fold"${this._railMemOpen ? ' open' : ''}><summary class="sys-mem-row sys-mem-workers">${row(tr(r.words, { n: r.n }), r.bytes, sub)}</summary>`);
        for (const w of v.workers) out.push(`<div class="sys-mem-row sys-mem-worker">${row(w.name, w.bytes, w.unknown ? tr(MEMORY_WORDS.unknown) : [used(w), w.counted ? tr(MEMORY_WORDS.countedRow, { n: w.counted.count, size: fmt(w.counted.bytes), ceiling: w.counted.ceiling ? fmt(w.counted.ceiling) : '—' }) : '', w.counted && w.counted.over ? tr(MEMORY_WORDS.countedOver, { n: w.counted.over }) : ''].filter(Boolean).join(' · '))}</div>`);   // E4: what the worker counts itself, against its ceiling
        out.push('</details>');
      }
      if ((v.caches && v.caches.length) || c.histories) { // B-9428: each bounded cache inside the main heap, by name, against its ceiling
        out.push(`<details class="sys-mem-fold"${this._railMemOpen ? ' open' : ''}><summary class="sys-mem-row sys-mem-caches">${row(tr(MEMORY_WORDS.caches), (v.caches || []).reduce((t, x) => t + (x.kind === 'arraybuffers' ? 0 : x.bytes || 0), 0), '')}</summary>`); // the main heap's share only (ArrayBuffers live in External)
        for (const x of v.caches || []) out.push(`<div class="sys-mem-row sys-mem-worker">${row(x.name, x.bytes, `${x.count} ${x.unit}${x.ceiling ? ' · ≤ ' + fmt(x.ceiling) : ''}${x.kind === 'arraybuffers' ? ' · ArrayBuffers' : ''}${x.over ? ' · OVER' : ''}`)}</div>`);
        // C2 (stage C, r7676): lane lg-rewind's weight of the loaded histories (src/history-weight.js — characters fed, never bytes: never
        // summed above) and the part a release would let go first (src/shown-clock.js offScreenPart: GET /api/sysinfo's historiesOff)
        // r8512 MUST 3: BOTH ROWS FROM ONE MOMENT — the loaded figure computed at the ask beside the part (historiesOff.loaded*), the
        // sampler's (up to a minute old) only when an older hub sent no part; its ceiling stays the sampler's. (e): the page's language
        // C3 (r8894): the BUDGET IN FORCE, from the same part (historiesOff.budget — 0 = off, the hub's seam); an older hub: the census row's ceiling
        const h = c.histories, off = c.historiesOff || null, mi = (n) => ((Number(n) || 0) / 1048576).toFixed(1) + ' Mi';
        const now = off && off.at ? { loaded: off.loaded, loadedChars: off.loadedChars, resident: off.resident, residentChars: off.residentChars } : h;
        // r8979 (a): THE RESIDENT figure (whole and ring-drawn together) the pass judges, the loaded whole beside it — an older hub: the loaded row
        const resid = Number.isFinite(now.residentChars);
        if (h) out.push(`<div class="sys-mem-row sys-mem-worker" data-mem="histories-loaded">${row(resid ? tr('chat histories in memory') : tr('chat histories loaded'), null, (resid ? tr('{n} conversations, {m} loaded whole · characters', { n: now.resident, m: now.loaded }) : tr('{n} conversations · characters', { n: now.loaded })) + (off && Number.isFinite(off.budget) ? ' · ' + (off.budget > 0 ? tr('budget {x}', { x: mi(off.budget) }) + (Number.isFinite(off.held) ? ' · ' + tr('{x} cannot be let go now', { x: mi(off.held) }) : '') : tr('no budget')) : h.ceiling ? ' · ' + (h.proposed ? tr('≤ {x} proposed', { x: mi(h.ceiling) }) : '≤ ' + mi(h.ceiling)) : ''), mi(resid ? now.residentChars : now.loadedChars))}</div>`);
        if (h && off) out.push(`<div class="sys-mem-row sys-mem-worker" data-mem="histories-off">${row(tr('chat histories off screen'), null, tr('{n} conversations · characters · off screen {m} min or more', { n: off.count, m: off.floorMin }), mi(off.chars))}</div>`);
        out.push('</details>');
      }
      out.push('</div>', `<div class="empty-hint empty-hint-inline sys-mem-note">${escHtml(tr(v.note.words, { anon: v.note.anon != null ? fmt(v.note.anon) : '' }))}</div>`);
      return out.join('');
    },

    // ── Process manager (2.354.0, the btop analogue): full table, live CPU%,
    // sort / search / tree, per-row signals. Controls build ONCE (an input
    // inside the 5s-swapped zone would lose focus every tick); only the table
    // re-renders. Expansions keyed by pid survive refreshes. ──
    _buildProcManager(root, getHostId) {
      this._prcSort = this._prcSort || 'cpu';
      this._prcExpanded = this._prcExpanded || new Set();
      let query = '';
      let data = null; // last /api/sysinfo/procs response
      let dataHost = ''; // verify-r6 S1: the machine THAT listing came from — a row's signal goes there, never to the panel's machine at click time
      root.innerHTML = '';
      const head = document.createElement('div');
      head.className = 'usage-section-title prc-head';
      head.innerHTML = `<span>${escHtml(tr('Processes'))}</span><span class="prc-head-right"><span class="prc-count"></span></span>`;
      // auto-refresh pause (owner request: a row you're reading must not be
      // refreshed out from under you). Paused = the 5s tick skips this table
      // only; sort/filter/expand keep working on the frozen snapshot, and a
      // host switch or a kill outcome still refreshes explicitly.
      this._prcPaused = false;
      const pauseBtn = document.createElement('button');
      pauseBtn.className = 'mounts-icon-btn prc-pause';
      const drawPause = () => {
        pauseBtn.innerHTML = this._prcPaused
          ? R('<polygon points="6 4 20 12 6 20" fill="currentColor" stroke="none"/>')
          : R('<line x1="9" y1="5" x2="9" y2="19"/><line x1="15" y1="5" x2="15" y2="19"/>');
        pauseBtn.dataset.tip = this._prcPaused ? tr('Auto-refresh paused — click to resume') : tr('Pause auto-refresh');
        pauseBtn.classList.toggle('on', this._prcPaused);
        head.querySelector('.prc-count').classList.toggle('prc-count-paused', this._prcPaused);
      };
      pauseBtn.onclick = () => { this._prcPaused = !this._prcPaused; drawPause(); if (!this._prcPaused) refresh(false); };
      head.querySelector('.prc-head-right').prepend(pauseBtn);
      drawPause();
      const ctl = document.createElement('div');
      ctl.className = 'prc-ctl';
      const search = document.createElement('input');
      search.type = 'text'; search.className = 'prc-search';
      search.placeholder = tr('Filter by name / user / pid…');
      const sorts = document.createElement('div');
      sorts.className = 'sys-range prc-sorts';
      const SORTS = [['cpu', tr('CPU')], ['mem', tr('MEM')], ['pid', tr('PID')], ['name', tr('Name')], ['tree', tr('Tree')]];
      const table = document.createElement('div');
      table.className = 'prc-table';
      const drawSorts = () => {
        sorts.innerHTML = SORTS.map(([k, label]) => `<span class="sys-range-chip${this._prcSort === k ? ' on' : ''}" data-sort="${k}">${escHtml(label)}</span>`).join('');
        sorts.querySelectorAll('[data-sort]').forEach((el) => { el.onclick = () => { this._prcSort = el.dataset.sort; drawSorts(); drawTable(); }; });
      };
      const cpuOf = (p) => (p.pcpuNow != null ? p.pcpuNow : p.pcpu) || 0;
      const nameOf = (p) => {
        const first = String(p.cmd || '').split(' ')[0];
        if (first.startsWith('[')) return first; // kernel thread
        return first.replace(/:$/, '').split('/').pop() || first;
      };
      const fmtB = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(1) + 'G' : b >= 1048576 ? Math.round(b / 1048576) + 'M' : Math.round(b / 1024) + 'K';
      const fmtCpu = (p) => cpuOf(p).toFixed(cpuOf(p) >= 100 ? 0 : 1) + '%';
      // expansion keys are host-scoped (pid 1234 here and pid 1234 on another
      // machine are different processes); pid/ppid are Number-coerced before
      // any innerHTML — rows come from REMOTE machines and a compromised
      // daemon reply carrying string pids must never reach the DOM raw
      const expKey = (p) => rowKey(getHostId(), p);   // B-55ac: …and by the process's start (src/lib/process-row.js)
      const rowHtml = (p, depth, serverPid) => {
        const pid = String(Math.floor(Number(p.pid)) || 0);
        const ppidN = Math.floor(Number(p.ppid)) || 0;
        const exp = this._prcExpanded.has(expKey(p));
        const cv = Math.min(100, cpuOf(p));
        const hot = cv >= 50;
        const isSrv = !getHostId() && p.pid === serverPid;
        const stateChar = String(p.state || '')[0] || '';
        // subtle btop-style CPU fill behind the row (theme-agnostic mix)
        const bg = cv >= 1 ? ` style="background:linear-gradient(90deg,color-mix(in srgb,var(--${hot ? 'red' : 'accent'}) ${hot ? 18 : 12}%,transparent) ${cv}%,transparent ${cv}%)"` : '';
        let h = `<div class="prc-row${exp ? ' expanded' : ''}${stateChar === 'T' ? ' prc-stopped' : ''}" data-pid="${pid}"${bg}>`
          + `<span class="prc-pid">${pid}</span>`
          + `<span class="prc-name" ${depth ? `style="padding-left:${Math.min(depth, 8) * 10}px"` : ''} title="${escHtml(p.cmd)}"><span class="prc-nm">${escHtml(nameOf(p))}</span>${isSrv ? `<span class="prc-chip">${escHtml(tr('server'))}</span>` : ''}${stateChar === 'T' ? `<span class="prc-chip prc-chip-warn">${escHtml(tr('paused'))}</span>` : ''}${stateChar === 'Z' ? `<span class="prc-chip prc-chip-warn">${escHtml(tr('zombie'))}</span>` : ''}</span>`
          + `<span class="prc-cpu${hot ? ' hot' : ''}">${fmtCpu(p)}</span>`
          + `<span class="prc-mem">${fmtB(p.rss)}</span></div>`;
        if (exp) {
          // B-55ac: a row whose process has no start offers no signal, and says why; an older agent's row carries that agent's own door
          const may = rowPress(p, data), why = may.why === 'older' ? tr('The VibeSpace agent on this machine is too old to say when a process started: nothing can be sent to one from here.') : tr('When this process started is not known, so it cannot be told from another program that has its number now: nothing can be sent to it from here. One that has only just started gets its start time at the next reading of the list.');
          h += `<div class="prc-detail" data-pid="${pid}">`
            + `<div class="prc-cmdline">${escHtml(p.cmd)}</div>`
            + `<div class="prc-meta">pid ${pid} · ppid ${ppidN} · ${escHtml(p.user || '?')} · ${escHtml(p.state || '?')} · ${escHtml(tr('up {t}', { t: p.etime || '?' }))} · mem ${(Number(p.pmem) || 0).toFixed(1)}%</div>`
            + `<div class="prc-actions">`
            + (isSrv
              ? `<span class="empty-hint empty-hint-inline">${escHtml(tr('This is the VibeSpace server — restart it via Update, not a kill'))}</span>`
              : !may.buttons ? `<span class="empty-hint empty-hint-inline prc-why" data-why="${may.why}">${escHtml(why)}</span>`
              : `<button class="mounts-btn prc-act" data-sig="TERM">${escHtml(tr('Terminate'))}</button>`
              + `<button class="mounts-btn prc-act prc-danger" data-sig="KILL">${escHtml(tr('Force kill'))}</button>`
              + (stateChar === 'T'
                ? `<button class="mounts-btn prc-act" data-sig="CONT">${escHtml(tr('Resume'))}</button>`
                : `<button class="mounts-btn prc-act" data-sig="STOP">${escHtml(tr('Pause'))}</button>`))
            + `<button class="mounts-btn prc-act" data-copy="1">${escHtml(tr('Copy cmd'))}</button>`
            + `</div></div>`;
        }
        return h;
      };
      const drawTable = () => {
        if (!data) { table.innerHTML = `<div class="empty-hint empty-hint-inline">${escHtml(tr('Loading…'))}</div>`; return; }
        if (data.error) { table.innerHTML = `<div class="empty-hint empty-hint-inline">${escHtml(data.error)}</div>`; return; }
        let list = data.procs || [];
        const q = query.trim().toLowerCase();
        if (q) list = list.filter((p) => String(p.pid) === q || (p.cmd || '').toLowerCase().includes(q) || (p.user || '').toLowerCase().includes(q));
        const total = data.total || list.length;
        head.querySelector('.prc-count').textContent = q ? `${list.length}` : (total > list.length ? tr('Showing {shown} of {total} processes', { shown: list.length, total }) : `${total}`);   // lane ui-controls-and-bugs: what is on screen, of how many
        const parts = [];
        // lane ui-controls-and-bugs (the walk's system-ports-10: «+ 显示全部 350 个» beside «350 / 1131»): every row the server
        // sent is drawn — the server's own cap (sysinfo.js) is the one cap, and the head says it; no «show all» that showed 350
        if (this._prcSort === 'tree') {
          // partial-forest tree: missing parents (capped table) become roots
          const byPid = new Map(list.map((p) => [p.pid, p]));
          const kids = new Map();
          const roots = [];
          for (const p of list) {
            if (p.ppid && byPid.has(p.ppid) && p.ppid !== p.pid) {
              if (!kids.has(p.ppid)) kids.set(p.ppid, []);
              kids.get(p.ppid).push(p);
            } else roots.push(p);
          }
          const byCpu = (a, b) => cpuOf(b) - cpuOf(a) || b.rss - a.rss;
          roots.sort(byCpu);
          const walk = (p, depth) => {
            parts.push(rowHtml(p, depth, data.serverPid));
            for (const k of (kids.get(p.pid) || []).sort(byCpu)) walk(k, depth + 1);
          };
          for (const r of roots) walk(r, 0);
        } else {
          const sorters = {
            cpu: (a, b) => cpuOf(b) - cpuOf(a) || b.rss - a.rss,
            mem: (a, b) => b.rss - a.rss,
            pid: (a, b) => a.pid - b.pid,
            name: (a, b) => nameOf(a).localeCompare(nameOf(b)) || a.pid - b.pid,
          };
          list = [...list].sort(sorters[this._prcSort] || sorters.cpu);
          for (const p of list) parts.push(rowHtml(p, 0, data.serverPid));
        }
        // a truncated table cannot prove absence — say so instead of a
        // definitive "no match" (review-confirmed false negative)
        const truncated = (data.total || 0) > (data.procs || []).length;
        if (!parts.length) parts.push(`<div class="empty-hint empty-hint-inline">${escHtml(q ? (truncated ? tr('No match among the {n} transported rows (of {total} on the machine)', { n: (data.procs || []).length, total: data.total }) : tr('No process matches the filter')) : tr('No processes'))}</div>`);
        else if (q && truncated) parts.push(`<div class="empty-hint empty-hint-inline">${escHtml(tr('Searched the {n} transported rows (of {total} on the machine)', { n: (data.procs || []).length, total: data.total }))}</div>`);
        if (data.sampled === false && (data.procs || []).length) parts.push(`<div class="empty-hint empty-hint-inline">${escHtml(tr('CPU% is a lifetime average on this machine (no live sampling)'))}</div>`);
        table.innerHTML = parts.join('');
        table.querySelectorAll('.prc-row').forEach((row) => row.addEventListener('click', () => {
          const k = expKey((data.procs || []).find((x) => String(x.pid) === row.dataset.pid));
          if (this._prcExpanded.has(k)) this._prcExpanded.delete(k); else this._prcExpanded.add(k);
          drawTable();
        }));
        table.querySelectorAll('.prc-detail').forEach((det) => {
          const p = (data.procs || []).find((x) => String(x.pid) === det.dataset.pid);
          if (!p) return;
          det.querySelector('.prc-why[data-why="older"]')?.after(agentUpdateDoor(dataHost, { cls: 'mounts-btn agent-update-door' }));
          det.querySelectorAll('.prc-act').forEach((btn) => btn.addEventListener('click', async (ev) => {
            ev.stopPropagation();
            if (btn.dataset.copy) { copyText(p.cmd); showToast(tr('Copied')); return; }
            const sig = btn.dataset.sig;
            // verify-r6 S1: the machine and the pid the ROW shows, captured before the confirm — the kill re-read the panel's
            // machine after it (getHostId()), and a panel rebuild while the dialog was open (a machine removed ⇒ back to
            // "This machine") sent SIGKILL to the same pid on ANOTHER machine
            // B-55ac: …and the START the row carried — a number alone may be another process's by the time the question is answered
            const host = dataHost, pid = p.pid, start = p.start || null;
            if (sig === 'TERM' || sig === 'KILL') {
              const okGo = await showConfirmDialog({
                title: sig === 'KILL' ? tr('Force kill process?') : tr('Terminate process?'),
                message: tr('"{name}" (pid {pid}) will receive SIG{sig}.', { name: nameOf(p), pid: p.pid, sig }),
                confirmText: sig === 'KILL' ? tr('Force kill') : tr('Terminate'),
                danger: true,
              });
              if (!okGo) return;
            }
            const r = await fetchJson('/api/sysinfo/signal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host, pid, start, sig }) });
            // fetchJson returns null on network/parse failure — an unguarded
            // r.gone here crashed the handler silently AND let STOP/CONT show
            // a false success toast (review-confirmed no-silent-failures hit)
            if (!r || r.error) {
              showToast(r?.i18n?.key ? tr(r.i18n.key, r.i18n.params || {}) : (r && r.error) || tr('Machine unreachable'), { type: 'error' });
              if (r && (r.code === 'end_moved' || r.code === 'end_no_start')) refresh(false);   // the row was old: the list is read again, as the sentence says
              return;
            }
            if (sig === 'STOP') showToast(tr('Process paused (SIGSTOP)'));
            else if (sig === 'CONT') showToast(tr('Process resumed'));
            else if (r.gone) showToast(tr('Process terminated'));
            else showToast(tr('Signal sent — the process is still running (try Force kill)'), { type: 'error' });
            refresh(false);
          }));
        });
      };
      let seq = 0, good = null;   // good: the last reading that brought a table, whose machine's, when
      const refresh = async (loading) => {
        const my = ++seq;
        const hostId = getHostId();
        if (loading) { data = null; drawTable(); }
        const r = await fetchJson('/api/sysinfo/procs' + (hostId ? `?host=${encodeURIComponent(hostId)}` : ''));
        if (my !== seq || !root.isConnected) return; // stale response after a switch
        // B-55ac: a row opened before its start was known stays open when it comes, from one good reading of that machine to the next (a minute at most)
        carryOpened(this._prcExpanded, hostId, good && good.host === hostId && Date.now() - good.at < 60000 ? good.table : null, r);
        if (wasRead(r)) good = { host: hostId, at: Date.now(), table: r };
        data = r || { error: tr('Machine unreachable') };
        dataHost = hostId;
        // don't yank a text selection out from under a copy-in-progress in
        // the detail zone — data is fresh, the next tick redraws
        const sel = document.getSelection();
        if (!loading && sel && !sel.isCollapsed && table.contains(sel.anchorNode)) return;
        drawTable();
      };
      this._prcRefresh = refresh;
      let qT = null;
      search.addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { query = search.value; drawTable(); }, 150); });
      ctl.append(search, sorts);
      root.append(head, ctl, table);
      drawSorts();
      refresh(true);
    },

    // ── Ports panel (the vscode PORTS analogue) ──
    /** "This VibeSpace" — map the whole instance through the frp relay
     *  (2.367.0, owner request). Publishing makes that URL the address every
     *  "this instance's URL" consumer uses (reverse mounts, remote agent
     *  installs, published-page links); unpublishing falls straight back to
     *  whatever Settings → agentd.publicUrl said, because publishing never
     *  writes that setting — it only layers over it. */
    async _renderInstanceUrlRow(c, api, rerender) {
      let st = null;
      try { st = await api('/api/instance-url'); } catch { }
      if (!st || st.error) return;
      const sec = document.createElement('div');
      sec.innerHTML = `<div class="usage-section-title">${escHtml(tr('This VibeSpace'))}</div>`;
      const row = document.createElement('div');
      row.className = 'ports-row';
      const label = document.createElement('span');
      label.className = 'ports-row-label';
      if (!st.published) label.classList.add('ports-row-words');   // a sentence wraps, an address is cut
      label.textContent = st.held ? tr('VibeSpace could not read its publish setting; it reads it again every few minutes. Publish and Unpublish wait until it reads.') : st.torn ? tr('The publish setting was damaged; its damaged bytes are kept beside it as {name}. Publish again, or mend the file by hand and restart VibeSpace.', { name: st.torn }) : st.published ? st.url : tr('Not mapped to a public URL');   // r3009: instance-url.json held — unread, never «not mapped»
      label.title = st.published ? st.url : '';
      const acts = document.createElement('span');
      acts.className = 'ports-row-acts';
      const btn = (icon, tip, fn) => { const b = document.createElement('button'); b.className = 'mounts-icon-btn'; b.innerHTML = icon; b.dataset.tip = tip; b.onclick = fn; return b; };
      // lane vault-e2e-password-fix-r2: the relay's token is sealed and the vault is LOCKED — the vault's sentence, never "not configured"
      const FRP_MSG = st.frpVaultLocked ? tr('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)') : tr('Public URLs need the frp relay — not configured on this instance');
      if (st.published) {
        acts.append(btn(PORT_ICONS.open, tr('Open'), () => this.app.openBrowser?.(st.url)));
        acts.append(btn(PORT_ICONS.copy, tr('Copy'), () => { copyText(st.url); showToast(tr('Copied')); }));
      }
      const toggle = btn(st.published ? PORT_ICONS.globeOff : PORT_ICONS.globe,
        st.published ? tr('Unmap — this instance goes back to its configured address')
          : !st.frpConfigured ? FRP_MSG
            : !st.authEnabled ? tr('Turn on a password or SSO first — mapping would expose this instance with no login')
              : tr('Map this whole VibeSpace to a public URL'),
        async () => {
          if (st.published) {
            const r = await api('/api/instance-url/publish', { method: 'DELETE' });
            if (r?.error) { showToast(r.error, { type: 'error' }); return; }
            showToast(tr('Unmapped — back to the configured address'));
            rerender();
            return;
          }
          if (!st.frpConfigured) { showToast(FRP_MSG, { type: 'error' }); if (st.frpVaultLocked) window.dispatchEvent(new CustomEvent('vs-vault-door')); return; }
          if (!st.authEnabled) { showToast(tr('Turn on a password or SSO first — mapping would expose this instance with no login'), { type: 'error' }); return; }
          const sub = await showInputDialog({
            title: tr('Map this VibeSpace to a public URL'),
            label: st.subDomainHost ? tr('Subdomain (blank = keep/assign one) — <name>.{host}', { host: st.subDomainHost }) : tr('Subdomain (blank = keep/assign one)'),
            value: st.sub || '', placeholder: 'vibespace', confirmText: tr('Map'),
          });
          if (sub === null) return;
          const r = await api('/api/instance-url/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub: String(sub || '').trim() || undefined }) });
          if (r?.error) { showToast(relayRefusalWords(r), { type: 'error' }); return; }   // B-1217 its round: a relay refusal in the page's words
          showToast(tr('Mapped: {url}', { url: r.url }));
          rerender();
        });
      if (!st.published && (!st.frpConfigured || !st.authEnabled)) toggle.classList.add('ports-btn-off');
      acts.append(toggle);
      row.append(label, acts);
      sec.appendChild(row);
      // say WHICH address is in effect and what falls back — the whole point
      // of the feature is that the setting survives underneath
      const note = document.createElement('div');
      note.className = 'ports-instance-note';
      if (st.published && st.desired && !st.leftOut) {
        note.textContent = st.settingUrl
          ? tr('Used as this instance\'s address everywhere; the configured {url} is kept and restored when you unmap', { url: st.settingUrl })
          : tr('Used as this instance\'s address everywhere (reverse mounts, agent installs, page links)');
      } else if (st.published && st.auto && !st.leftOut) {
        note.textContent = tr('Published automatically for a remote agent install — not used as this instance\'s address');
      } else if (st.settingUrl) {
        note.textContent = tr('Currently using the configured address: {url}', { url: st.settingUrl });
      } else {
        note.textContent = tr('No public address configured — links fall back to the address each browser is using');
      }
      sec.appendChild(note);
      if (st.open) sec.appendChild(Object.assign(document.createElement('div'), { className: 'ports-instance-note ports-instance-err', textContent: st.leftOut ? tr('This address is down now: no sign-in is on, so the relay client left it out when it started. VibeSpace publishes it again when a sign-in is on. Set a password (⚙ → System → “Set password…”), or unmap it here.') : st.open === 'code' ? tr('No password is set: anyone who has the access code can open VibeSpace at this public address. VibeSpace does not publish the address again until a password is set. Set a password (⚙ → System → “Set password…”), or unpublish the address under Ports.') : tr('No sign-in is on: while this address is up, whoever knows it gets in. VibeSpace does not publish it again. Set a password (⚙ → System → “Set password…”), or unmap it here.') }));   // r19339
      if (st.error) {
        const err = document.createElement('div');
        err.className = 'ports-instance-note ports-instance-err';
        err.textContent = tr('Last attempt failed: {err}', { err: st.error });
        sec.appendChild(err);
      }
      c.appendChild(sec);
    },

    async _renderPortsPanel(c) {
      c.innerHTML = `<div class="empty-hint">${escHtml(tr('Loading…'))}</div>`;
      const api = (u, opts) => fetchJson(u, opts);
      this._portScanCache = this._portScanCache || new Map(); // hostId → last scan results (survives re-renders + panel reopen)
      // A SCAN NAMES A LISTENER BY ITS SERVICE'S JOB (row.service = the job's name, row.serviceJob = its id) and the cache
      // outlives the panel — "Clear content…" of that job must reach it (lane-redact verify r8, reproduced in chrome: the
      // page's heap kept the name, and a machine with fewer listeners drew it on every re-render until the next Scan).
      // ONE listener for the life of the page (the cache's), not the panel's.
      if (!this._portScanScrub) {
        this._portScanScrub = true;
        this.app.ws.onGlobal((msg) => {
          if (msg.type !== 'jobs-updated' || !Array.isArray(msg.cleared) || !msg.cleared.length) return;
          const gone = new Set(msg.cleared.map(String));
          for (const rows of this._portScanCache.values()) for (const p of rows) if (p && p.serviceJob && gone.has(String(p.serviceJob))) p.service = CLEARED_TEXT;
        });
      }
      let hosts = [];
      try { hosts = ((await api('/api/hosts')) || {}).hosts || []; } catch { }
      // publish needs the frp relay — without it the button must SAY so, not no-op
      const frpOk = await pluginProvides('relay'); // the declared capability, never a plugin id
      const FRP_MSG = !frpOk && (await pluginState('relay')).vaultLocked ? tr('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)') : tr('Public URLs need the frp relay — not configured on this instance');   // lane vault-e2e-password-fix-r2: the sealed relay token, LOCKED
      const machines = [{ id: '__local__', name: tr('This machine'), online: true }, ...hosts.map((h) => ({ id: h.id, name: h.name || h.id, online: h.transport === 'dial' ? !!h.online : true }))];
      const nameOf = (hid) => (machines.find((m) => m.id === hid) || {}).name || hid;

      // lane ui-controls-and-bugs (the walk's major: the forwards and the input box drawn TWICE): render() is ONE latest
      // render — built off-DOM, a newer call drops an older build, one replaceChildren lands it (utils.js latestRender)
      const render = latestRender(c, async (out) => {
        let fwds = [], fwdsHeld = null;   // r3009: port-forwards.json held (unread, never «empty») — the hub's words ride the list
        let fwdsTorn = null;   // r3104: the list was damaged — its bytes kept aside under this name
        try { const fr = (await api('/api/port-forwards')) || {}; fwds = fr.forwards || []; fwdsHeld = fr.held || null; fwdsTorn = fr.torn || null; } catch { }
        await this._renderInstanceUrlRow(out, api, render);
        let relayFiles = null; try { relayFiles = ((await api('/api/port-forwards/relay-files')) || {}).unmarked || null; } catch { }   // B-73c4: relay files with no owner mark
        // active forwards
        const sec = document.createElement('div');
        sec.innerHTML = `<div class="usage-section-title">${escHtml(tr('Active forwards'))}</div>`;
        if (fwdsTorn) sec.innerHTML += `<div class="empty-hint empty-hint-inline">${escHtml(tr('The list of port forwards was damaged; its damaged bytes are kept beside it as {name}. Addresses published before stay published at the relay and keep their names: a forward added again for the same port takes its old address back; one on another port that chooses one of those names is refused by the relay until you stop the relay plugin (which takes them all down) or choose another name. Add the forwards again, or mend the file by hand and restart VibeSpace.', { name: fwdsTorn }))}</div>`;
        if (!fwds.length) sec.innerHTML += `<div class="empty-hint empty-hint-inline">${escHtml(fwdsHeld ? tr('VibeSpace could not read its list of port forwards; it reads it again every few minutes. Nothing is lost: new forwards wait until it reads. Addresses published before stay published at the relay; to take them all down now, stop the relay plugin.') : tr('No forwards yet — scan a machine below'))}</div>`;
        for (const f of fwds) {
          // B-73c4: a row that is nothing but an OWED removal (its forward already removed, or a relay file of this hub no forward names):
          // its public address is still up — said with its reason, and «Try again» (a person's press); nothing else on it
          if (f.forwardGone || f.orphan) { if (f.unpublishOwed) sec.appendChild(this._owedPortRow(f, api, render, nameOf)); continue; }
          const row = document.createElement('div');
          row.className = 'ports-row ports-forward';   // its port is never cut: the machine's name yields, and in a narrow sidebar the buttons take the line below
          row.dataset.forwardId = f.id; // lane artifacts-services-url: a service card's "Show in Ports" finds its forward's row
          const where = `${escHtml(nameOf(f.hostId))}${f.targetHost ? '→' + escHtml(f.targetHost) : ''}`, label = `${where}:${f.remotePort}`;
          // service tag rides the forward's own label (owner report: it only
          // showed on scan rows) — forwards created by a Background Work
          // service carry label "service: <name>"
          const svcM = /^service:\s*(.+)$/.exec(f.label || '');
          const svcWords = svcM ? (svcM[1] === CLEARED_TEXT ? clearedText() : svcM[1]) : null;   // a cleared job's service in THIS device's words (verify r8)
          row.innerHTML = `<span class="ports-row-label" title="${label}${svcM ? ` · ${escHtml(svcWords)}` : ''}"><span class="ports-host">${where}</span><span class="ports-no">:${f.remotePort}</span>${svcM ? `<span class="ports-svc">${escHtml(svcWords)}</span>` : ''}<span class="ports-tags">${protoChip(f.proto, { over: !!f.protoOverride })}${f.publicUrl ? `<span class="ports-pub" title="${escHtml(f.publicUrl)}">${PORT_ICONS.globe}</span>` : ''}</span></span>`;
          if (f.ownerGone) row.insertAdjacentHTML('beforeend', `<div class="empty-hint empty-hint-inline">${escHtml(tr('Its background job is gone: this forward and its public address stay until you remove it here.'))}</div>`);   // r3327: a job row whose job is gone, said on it
          if (f.unpublishOwed) { row.classList.add('ports-row-owed'); row.insertAdjacentHTML('beforeend', this._owedDetailHtml(f, nameOf)); }   // B-73c4 (r5561): its unpublish not confirmed — why and THE ADDRESS, on their own line
          if (f.hubOpen) row.insertAdjacentHTML('beforeend', `<div class="ports-instance-note ports-instance-err">${escHtml(f.hubOpen === 'code' ? tr('No password is set: anyone who has the access code can open VibeSpace at this public address. VibeSpace does not publish the address again until a password is set. Set a password (⚙ → System → “Set password…”), or unpublish the address under Ports.') : tr('This port is VibeSpace itself, and no sign-in is on: while its public address is up, whoever knows it gets in. Set a password (⚙ → System → “Set password…”), or unpublish it here.'))}</div>`);   // r19339
          // the proto chip is the override handle
          const chip = row.querySelector('.ports-proto');
          if (chip) chip.onclick = (ev) => this._portProtoMenu(ev, f, render);
          const acts = document.createElement('span');
          acts.className = 'ports-row-actions';
          const btn = (icon, tip, fn) => { const b = document.createElement('button'); b.className = 'mounts-icon-btn'; b.innerHTML = icon; b.dataset.tip = tip; b.onclick = fn; return b; };
          if (f.unpublishOwed) acts.append(this._owedRetryBtn(f, api, render, btn));   // B-73c4: «Try again» — a person's press
          if (f.url) acts.append(btn(PORT_ICONS.open, tr('Open (through the app proxy)'), () => this.app.openBrowser?.(f.publicUrl || f.url, { proxy: !f.publicUrl })));
          // publish tooltip states the OUTCOME per effective proto (a raw-TCP
          // service becomes tcp://ip:port, an http one a trusted https URL)
          const pubHint = f.publicUrl ? tr('Unpublish from the internet')
            : f.proto === 'tcp' ? tr('Publish (raw TCP → tcp://host:port)')
            : f.proto === 'https' ? tr('Publish (HTTPS backend → https://host:port passthrough)')
            : f.proto === 'http' ? tr('Publish (HTTP → trusted https:// link)')
            : tr('Publish to the internet (frp relay)');
          const pubBtn = btn(f.publicUrl ? PORT_ICONS.globeOff : PORT_ICONS.globe,
            !frpOk && !f.publicUrl ? FRP_MSG : pubHint,
            async () => {
              if (!frpOk && !f.publicUrl) { showToast(FRP_MSG, { type: 'error' }); return; }
              let body = '{}';
              if (!f.publicUrl && f.proto !== 'tcp' && f.proto !== 'https') {
                // fixed-subdomain choice (2.358.0, owner request): blank keeps
                // the prior/random one; only HTTP backends ride subdomains
                const { showInputDialog } = await import('./utils.js');
                const sub = await showInputDialog({ title: tr('Publish to the internet'), confirmText: tr('Publish'), label: tr('Subdomain (optional — blank = keep previous or random)'), value: f.publicSub || '', placeholder: 'myapp' });
                if (sub === null) return; // cancelled
                body = JSON.stringify({ sub: sub.trim() });
              }
              // fetchJson never throws — a 4xx comes back as {error}; surface it
              const r = await api(`/api/port-forward/${encodeURIComponent(f.id)}/publish`, { method: f.publicUrl ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json' }, body: f.publicUrl ? undefined : body });
              if (r?.error) showToast(relayRefusalWords(r), { type: 'error' });   // B-1217 its round: a relay refusal in the page's words
              else if (r?.publicUrl) showToast(tr('Published: {url}', { url: r.publicUrl }));
              render();
            });
          if (!frpOk && !f.publicUrl) pubBtn.classList.add('ports-btn-off');
          acts.append(pubBtn);
          // main-domain path mount (2.358.0): /svc/<name>/ behind VibeSpace
          // auth — no relay, no random subdomain, works for remote machines
          acts.append(btn(f.pathMount ? PORT_ICONS.pathOff : PORT_ICONS.path,
            f.pathMount ? tr('Unmount from /svc/{name}/', { name: f.pathMount }) : tr('Mount under this domain at /svc/<name>/ (login-protected)'),
            async () => {
              if (f.pathMount) {
                const r = await api(`/api/port-forward/${encodeURIComponent(f.id)}/path`, { method: 'DELETE' });
                if (r?.error) showToast(r.error, { type: 'error' });
              } else {
                const { showInputDialog } = await import('./utils.js');
                const name = await showInputDialog({ title: tr('Mount under this domain'), confirmText: tr('Mount'), label: tr('Path name → /svc/<name>/ (apps must tolerate a URL prefix — vite base, jupyter base_url, code-server do)'), value: (svcM && svcM[1] !== CLEARED_TEXT ? svcM[1] : '').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, ''), placeholder: 'myapp', note: () => svcMarkWords() });
                if (name === null || !name.trim()) return;
                const r = await api(`/api/port-forward/${encodeURIComponent(f.id)}/path`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim() }) });
                if (r?.error) showToast(r.error, { type: 'error' });
                else showToast(tr('Mounted at {url}', { url: r.url || `/svc/${name.trim()}/` }));
              }
              render();
            }));
          acts.append(btn(PORT_ICONS.x, tr('Stop forwarding'), async () => {
            const r = await api(`/api/port-forward/${encodeURIComponent(f.id)}`, { method: 'DELETE' });
            if (r?.error) showToast(r.error, { type: 'error' });
            render();
          }));
          row.appendChild(acts);
          sec.appendChild(row);
          // published forwards show the ADDRESS itself — a tooltip-only 🌐 left
          // nothing to copy (real report); click opens, the button copies
          if (f.publicUrl) {
            const ur = document.createElement('div');
            ur.className = 'ports-url-row';
            const a = document.createElement('a');
            a.href = '#'; a.textContent = f.publicUrl;
            a.onclick = (ev) => { ev.preventDefault(); this.app.openBrowser?.(f.publicUrl); };
            const cp = document.createElement('button');
            cp.className = 'mounts-icon-btn'; cp.dataset.tip = tr('Copy URL');
            cp.innerHTML = PORT_ICONS.copy;
            cp.onclick = () => { copyText(f.publicUrl); showToast(tr('Copied')); };
            ur.append(a, cp);
            sec.appendChild(ur);
          }
          // path mount address row — a NORMAL same-origin link (the login
          // cookie rides along; no proxy hop needed). Lock toggle = per-mount
          // public/private (2.359.0): public shares WITHOUT login; making
          // something public is an explicit confirmed act, never a default.
          if (f.pathMount) {
            const ur = document.createElement('div');
            ur.className = 'ports-url-row';
            const a = document.createElement('a');
            const rel = `/svc/${f.pathMount}/`;
            a.href = absUrl(rel); a.target = '_blank'; a.rel = 'noopener'; a.textContent = rel; a.title = absUrl(rel); // shareable address, not this box's hostname
            if (f.pathPublic) { const pubChip = document.createElement('span'); pubChip.className = 'ports-svc ports-svc-pub'; pubChip.textContent = tr('public'); ur.appendChild(pubChip); }
            const lock = document.createElement('button');
            lock.className = 'mounts-icon-btn';
            lock.innerHTML = f.pathPublic ? PORT_ICONS.unlock : PORT_ICONS.lock;
            lock.dataset.tip = f.pathPublic ? tr('PUBLIC — anyone with the link, no login. Click to require login') : tr('Login required. Click to make PUBLIC (share with anyone)');
            lock.onclick = async () => {
              if (!f.pathPublic) {
                const { showConfirmDialog } = await import('./utils.js');
                const okGo = await showConfirmDialog({ title: tr('Make this service public?'), message: tr('Anyone with the link {url} will reach it WITHOUT logging in.', { url: absUrl(rel) }), confirmText: tr('Make public'), danger: true });
                if (!okGo) return;
              }
              const r = await api(`/api/port-forward/${encodeURIComponent(f.id)}/path`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.pathMount, public: !f.pathPublic }) });
              if (r?.error) showToast(r.error, { type: 'error' });
              render();
            };
            const cp = document.createElement('button');
            cp.className = 'mounts-icon-btn'; cp.dataset.tip = tr('Copy URL');
            cp.innerHTML = PORT_ICONS.copy;
            cp.onclick = () => { copyText(absUrl(rel)); showToast(tr('Copied')); };
            const mark = document.createElement('button');   // what sharing our address means, in one sentence (svc-mark.js)
            mark.className = 'mounts-icon-btn'; mark.innerHTML = PORT_ICONS.info;
            wireSvcMark(mark, (words) => { createPopover(mark, 'ports-svc-says').textContent = words; });
            ur.append(a, mark, lock, cp);
            sec.appendChild(ur);
          }
        }
        // B-73c4 (r5162): relay files of this home with NO owner mark and no row — shown ONCE as words, never touched, no press (a person
        // removes such a file by hand); the folder rides as a value, never inside the words
        if (relayFiles && Array.isArray(relayFiles.names) && relayFiles.names.length) sec.insertAdjacentHTML('beforeend', `<div class="empty-hint ports-words-wrap">${escHtml(tr('A relay file in this home has no owner mark and serves a public address: {names} — in {folder}. Remove it by hand if it is not wanted.', { names: relayFiles.names.join(', '), folder: relayFiles.folder || '' }))}</div>`);
        out.appendChild(sec);
        // per-machine scan sections
        for (const m of machines) {
          const ms = document.createElement('div');
          ms.className = 'ports-machine';
          const head = document.createElement('div');
          head.className = 'usage-section-title ports-machine-head';
          head.innerHTML = `<span>${escHtml(m.name)}</span>${m.id === '__local__' ? `<small class="ports-machine-says">${escHtml(hubSays())}</small>` : ''}`;
          const scan = document.createElement('button');
          scan.className = 'mounts-btn';
          scan.textContent = tr('Scan ports');
          scan.disabled = !m.online;
          if (!m.online) scan.dataset.tip = tr('Machine is offline');
          const list = document.createElement('div');
          // scan results are CACHED per machine (owner report: every
          // broadcast-driven re-render — e.g. the watch announcing a new
          // port — wiped the freshly scanned list back to blank). A rebuild
          // replays the cache with fresh forward state; Scan re-probes.
          const renderList = (all) => {
              list.innerHTML = '';
              // vscode-style: known non-web system listeners (sshd, dns, cups…)
              // fold behind an expander instead of burying the dev servers
              const vis = all.filter((p) => !p.hidden).slice(0, 40);
              const hid = all.filter((p) => p.hidden);
              const portRow = (p) => {
                const pr = document.createElement('div');
                pr.className = 'ports-row' + (p.hidden ? ' ports-row-sys' : '');
                // already-forwarded state (owner report: 8390 sat in Active
                // forwards above while its scan row looked untouched) — show
                // the state and drop the redundant forward arrow
                // field is remotePort (verified against the LIVE data/port-forwards.json
                // — the first f.port guess was the fixture-shape class again)
                const fwd = fwds.find((f) => f.hostId === m.id && Number(f.remotePort) === Number(p.port));
                pr.innerHTML = `<span class="ports-row-label">${p.port}${p.service ? ' <span class="ports-svc">' + escHtml(p.service === CLEARED_TEXT ? clearedText() : p.service) + '</span>' : ''}${p.proc ? ' <span class="ports-proc">' + escHtml(p.proc) + '</span>' : ''} ${protoChip(p.proto)}${fwd ? ` <span class="ports-svc" title="${escHtml(fwd.publicUrl || tr('Managed under Active forwards'))}">${escHtml(fwd.publicUrl ? tr('published') : tr('forwarded'))}</span>` : ''}${p.orphan ? ` <span class="ports-orphan" title="${escHtml(tr('This process is listening from a DELETED working directory — a removed worktree left its dev server running'))}">${escHtml(tr('orphan'))}</span>` : ''}</span>`;
                if (fwd) return pr; // its controls live on the Active forwards row
                // orphaned (deleted-cwd) listeners get a Kill instead of Forward
                if (p.orphan && p.pid && m.id === '__local__') {
                  const kb = document.createElement('button');
                  kb.className = 'mounts-icon-btn'; kb.innerHTML = PORT_ICONS.x; kb.dataset.tip = tr('Kill this orphaned process');
                  kb.onclick = async () => {
                    const kr = await api('/api/ports/kill-orphan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pid: p.pid, start: p.pidStart || null }) });   // B-55ac: the process the row showed — its number and its start
                    if (!kr || kr.error) showToast(kr?.i18n?.key ? tr(kr.i18n.key, kr.i18n.params || {}) : kr?.error || tr('Terminate failed'), { type: 'error' });   // null: no answer came
                    else showToast(kr.gone ? tr('It had already ended') : tr('Orphaned process killed'));
                    if (kr && (!kr.error || kr.code === 'end_moved')) scan.onclick();
                  };
                  pr.appendChild(kb);
                  return pr;
                }
                const fb = document.createElement('button');
                fb.className = 'mounts-icon-btn'; fb.innerHTML = PORT_ICONS.fwd; fb.dataset.tip = tr('Forward this port here');
                fb.onclick = async () => {
                  const fr = await api(`/api/hosts/${encodeURIComponent(m.id)}/port-forward`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ port: p.port }) });
                  if (fr?.error) showToast(fr.error, { type: 'error' });
                  render();
                };
                pr.appendChild(fb);
                return pr;
              };
              for (const p of vis) list.appendChild(portRow(p));
              if (hid.length) {
                const ex = document.createElement('button');
                ex.className = 'ports-sys-expander';
                ex.textContent = tr('+ {n} system listeners', { n: hid.length });
                ex.onclick = () => { ex.replaceWith(...hid.map(portRow)); };
                list.appendChild(ex);
              }
              if (!all.length) list.innerHTML = `<div class="empty-hint empty-hint-inline">${escHtml(tr('No listening ports found'))}</div>`;
          };
          scan.onclick = async () => {
            scan.disabled = true; scan.textContent = tr('Scanning…');
            try {
              const r = await api(`/api/hosts/${encodeURIComponent(m.id)}/ports`);
              if (r?.error) throw new Error(r.error);
              this._portScanCache.set(m.id, r?.ports || []);
              renderList(r?.ports || []);
            } catch (e) { list.innerHTML = `<div class="empty-hint empty-hint-inline">${escHtml(e.message || 'scan failed')}</div>`; }
            scan.disabled = false; scan.textContent = tr('Scan ports');
          };
          if (this._portScanCache.has(m.id)) renderList(this._portScanCache.get(m.id));
          head.appendChild(scan);
          // manual forward: a bare port (a service on this machine) OR ip:port
          // to reach ANOTHER machine on this machine's LAN (jump host)
          const man = document.createElement('div');
          man.className = 'ports-manual';
          const mi = document.createElement('input');
          mi.type = 'text'; mi.className = 'ports-manual-input';
          mi.placeholder = tr('port or ip:port…');
          mi.title = tr('e.g. 5173, or 10.0.0.5:8080 to forward a machine on its LAN');
          const mb = document.createElement('button');
          mb.className = 'mounts-icon-btn'; mb.innerHTML = PORT_ICONS.fwd; mb.dataset.tip = tr('Forward');
          const doManual = async () => {
            const v = mi.value.trim();
            const pm = v.match(/^(?:(\[[0-9a-fA-F:]+\]|[A-Za-z0-9._-]+):)?(\d{1,5})$/);
            if (!pm || +pm[2] < 1 || +pm[2] > 65535) { showToast(tr('Enter a port (5173) or ip:port (10.0.0.5:8080)'), { type: 'error' }); return; }
            const body = { port: +pm[2], targetHost: (pm[1] || '').replace(/^\[|\]$/g, '') };
            const r = await api(`/api/hosts/${encodeURIComponent(m.id)}/port-forward`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            if (r?.error) showToast(r.error, { type: 'error' }); else { mi.value = ''; render(); }
          };
          mb.onclick = doManual;
          mi.onkeydown = (e) => { if (enterSubmits(e)) doManual(); };
          man.append(mi, mb);
          ms.append(head, list, man);
          out.appendChild(ms);
        }
      });
      render();
      // live refresh: forwards changes + new-port announcements re-render;
      // handler self-disarms once the panel leaves the DOM
      const offPorts = this.app.ws.onGlobal((msg) => {
        if (!c.isConnected) { offPorts(); return; }   // the panel is gone: its listener goes with it (one per open was kept forever)
        if (msg.type === 'machine-ports-new' && Array.isArray(msg.ports) && this._portScanCache.has(msg.hostId)) {
          // merge the announced ports into the cached scan so the replayed
          // list actually SHOWS what the toast talked about
          const cached = this._portScanCache.get(msg.hostId);
          for (const p of msg.ports) if (!cached.some((q) => q.port === p.port)) cached.push(p);
        }
        if (msg.type === 'port-forwards-updated' || msg.type === 'instance-url' || msg.type === 'machine-ports-new' || (msg.type === 'jobs-updated' && Array.isArray(msg.cleared))) render();   // verify r8: a cleared service re-words its scan rows
      });
    },

    /** B-73c4: why a row's public address is still up, in the page's words (the relay's own codes worded here; another reason as the hub said it) */
    _owedPortWords(f) {
      const o = f.unpublishOwed || {}, c = o.code;
      const why = c === 'relay_held_elsewhere' || c === 'relay_owner_unknown' || c === 'relay_run_unproven' ? relayRefusalWords({ code: c })
        : c === 'relay_unpublish_unremoved' ? tr('the relay file could not be removed')
        : c === 'relay_unpublish_unreloaded' ? tr('the relay client did not take the removal and may still serve the address until it reloads')
        : c === 'relay_unanswered' ? tr('the relay did not answer in time')
        : c === 'relay_orphan' ? tr('no forward of this instance names it')
        : c === 'relay_unpublish_pending' ? tr('its removal is being asked of the relay')
        : String(o.reason || '');
      // r5486: a revived row still showing the old address says whose it is (the earlier owner's, still being taken down)
      const earlier = !!o.ownerSet && (o.ownerJob || null) !== (f.ownerJob || null);
      return tr('Its public address is still up: {reason}', { reason: why }) + (earlier ? ' ' + tr('That address is its earlier owner\'s and is still being taken down.') : '');
    },
    /** B-73c4: «Try again» on a row whose public address is still up — a person's press (the route refuses an agent's) */
    _owedRetryBtn(f, api, render) {   // r5561: the press carries its WORDS at every width (an icon's tooltip says nothing on a phone)
      const b = document.createElement('button');
      b.className = 'mounts-btn ports-owed-press';
      b.innerHTML = `${PORT_ICONS.globeOff}<span>${escHtml(tr('Try again'))}</span>`;
      b.onclick = async () => {
        const r = await api(`/api/port-forward/${encodeURIComponent(f.id)}/unpublish-again`, { method: 'POST' });
        if (r?.error) { const why = relayRefusalWords(r); showToast(why || r.error, { type: 'error' }); }
        else if (r?.confirmed) showToast(tr('Its public address is down now.'));
        render();
      };
      return b;
    },
    /** r5561: the service a row is for, in THIS device's words (a cleared job's: clearedText) — as the live rows say it */
    _owedSvc(f) { const m = /^service:\s*(.+)$/.exec(f.label || ''); return m ? (m[1] === CLEARED_TEXT ? clearedText() : m[1]) : null; },
    /** r5561: why its address is still up, then THE ADDRESS (to open) — its own line of the row, never a dim centred hint */
    _owedDetailHtml(f, nameOf) {
      const w = owedRowText(f, { nameOf, tr, why: this._owedPortWords(f), service: this._owedSvc(f) });
      const addr = w.link ? `${escHtml(w.addressLead)} <a class="ports-owed-url" href="${escHtml(w.link)}" target="_blank" rel="noopener noreferrer">${escHtml(w.url)}</a>`
        : w.url ? `${escHtml(w.addressLead)} <span class="ports-owed-url">${escHtml(w.url)}</span>` : escHtml(w.addressLead);   // r5572: never an href but http(s)
      return `<div class="ports-owed-detail"><div class="ports-owed-why">${escHtml(w.why)}</div><div class="ports-owed-addr">${addr}</div></div>`;
    },
    /** B-73c4: a row that is nothing but an owed removal: its name, why its address is still up, «Try again» */
    _owedPortRow(f, api, render, nameOf) {   // r5561: its NAME (the machine and port, its service), why, THE ADDRESS, the press with its words
      const w = owedRowText(f, { nameOf, tr, service: this._owedSvc(f) });
      const row = document.createElement('div');
      row.className = 'ports-row ports-row-owed';
      row.dataset.forwardId = f.id;
      row.innerHTML = `<span class="ports-row-label" title="${escHtml(w.name)}">${escHtml(w.name)}</span>`;
      const acts = document.createElement('span');
      acts.className = 'ports-row-actions';
      acts.append(this._owedRetryBtn(f, api, render));
      row.appendChild(acts);
      row.insertAdjacentHTML('beforeend', this._owedDetailHtml(f, nameOf));
      return row;
    },
    // Override the detected protocol of a forward. Auto = clear the override
    // (fall back to detection). A published forward re-publishes in the new
    // mode server-side, so the public URL SHAPE updates too.
    _portProtoMenu(ev, f, refresh) {
      ev.stopPropagation();
      const cur = f.protoOverride || null;
      const mark = (v) => (v === cur ? '✓ ' : (v === null && !cur ? '✓ ' : '   '));
      const set = async (proto) => {
        const r = await fetchJson(`/api/port-forward/${encodeURIComponent(f.id)}/proto`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ proto }),
        });
        if (r?.error) showToast(relayRefusalWords(r), { type: 'error' });
        refresh?.();
      };
      showContextMenu(ev.clientX, ev.clientY, [
        { label: `${mark(null)}${tr('Auto')}${f.protoDetected ? ` (${PROTO_LABEL[f.protoDetected] || f.protoDetected})` : ''}`, action: () => set(null) },
        { label: `${mark('http')}${tr('Force HTTP')}`, action: () => set('http') },
        { label: `${mark('https')}${tr('Force HTTPS')}`, action: () => set('https') },
        { label: `${mark('tcp')}${tr('Force TCP')}`, action: () => set('tcp') },
      ]);
    },
  });
}
