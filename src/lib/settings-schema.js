/**
 * Settings Schema — single source of truth for all configurable options.
 *
 * Each key is a dotted path (e.g. 'toolbar.showLayoutPresets').
 * Only non-default values are persisted (sparse storage).
 *
 * Two OPTIONAL row fields decide what the Settings window draws (B-df40, the
 * design desk's settings-cleanup §2 P2; the rules + WHEN_KINDS live in
 * ./settings-view.js, PURE): `tier: 'advanced'` (absent = everyday — drawn
 * only while "Show advanced settings" is on) and `when: <clause> | [clauses]`
 * (the row matters only while every clause holds — another row's value, a
 * machine fact, an installed harness CLI, a linked channel vendor; otherwise
 * it is hidden, never greyed, and a search still finds it). A derived harness
 * row takes its table's `when` (the Codex / OpenCode sections). test-architecture
 * 44e is the build-time gate on both fields.
 */

import { t } from './i18n.js';
import { HARNESS_SETTINGS, settingPath, checkTable, rowsOfKind } from '../harness-settings.js'; // PURE (CJS): the descriptor-declared per-harness tables — the Claude/Codex/OpenCode sections are DERIVED from them (docs/design-harness-settings.zh.md §4)
import { withWords } from '../harness-settings-words.js'; // B-82b8: a built-in table's words (a person's) live apart from its machine facts — joined here, by the row's own name
import { whenClauses } from './settings-view.js'; // PURE: the tier / when rules (WHEN_KINDS) — re-exported below
import { CHANNEL_SETTINGS, settingPath as channelSettingPath } from '../channel-settings.js';
import { IDLE_PAINT_DEFAULT } from '../browser-idle.js'; // PURE (CJS): browser.idlePaintFreeze's ONE default — the keeper reads the same value
import { PLUGIN_SETTINGS, checkPluginRows, manifestRows, rowPath as pluginRowPath, linksOf as pluginLinksOf } from '../plugin-settings.js'; // PURE (CJS): one table per built-in plugin — the 「插件 › <名>」 sections are DERIVED from it (docs/design-plugin-settings.zh.md); manifest rows share its validator // PURE (CJS): the per-vendor channel rows — the Channels "Per vendor" block is DERIVED from them (B-df40 part 3)

// lane attention-policy: the 「需关注 · 怎么判断」 block's shared fields (its rows, its head, the Settings search's words)
const ATTENTION_BLOCK = Object.freeze({ block: 'attention', blockTitle: t('Needs attention · how it is decided'), category: t('Channels'), liveApply: true });
// lane attention-predicate-shared (design q-044 decision 4): the attention list's bands, one switch each, + the first screen's size
const BANDS_BLOCK = Object.freeze({ block: 'bands', blockTitle: t('What needs me · the bands'), category: t('Toolbar & Layout'), liveApply: true });

const SETTINGS_SCHEMA = {
  // ── Toolbar & Layout ──
  'toolbar.showLayoutPresets': {
    type: 'boolean', default: true, label: t('Show layout presets'),
    description: t('Show the entire layout presets bar (built-in presets, custom grids, and + add button)'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'toolbar.showBrowserButton': {
    type: 'boolean', default: true, label: t('Show Web view button'),
    description: t('Show the embedded-browser button in the toolbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  // 2.369.97 (userW, inc-mu1qa5gj-9qe9 "找不到右上角的desktop了"): this key was
  // READ by applyChromeSettings and by customize mode since 2.111.4 but never
  // DECLARED, so `settings.get` answered undefined and the button hid whenever
  // chrome settings were re-applied after the VNC probe — which 2.369.96's
  // desktop-apps probe started doing on every page load.
  'toolbar.showDesktopButton': {
    type: 'boolean', default: true, label: t('Show Desktop button'),
    description: t('Show the shared-desktop (VNC) button in the toolbar (hidden anyway when this machine has no VNC server)'),
    when: { fact: 'vnc' },
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'toolbar.showDesktopAppsButton': {
    type: 'boolean', default: true, label: t('Show Apps button'),
    description: t('Show the desktop-application launcher button in the toolbar (hidden anyway when this machine has no display backend)'),
    when: { fact: 'desktopApps' },
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'toolbar.showTerminalButton': {
    type: 'boolean', default: true, label: t('Show Terminal button'),
    description: t('Show the plain-shell terminal button in the toolbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'toolbar.showPresetsButton': {
    type: 'boolean', default: true, label: t('Show Presets button'),
    description: t('Show the saved workspace presets button in the toolbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'toolbar.showFileExplorerButton': {
    type: 'boolean', default: true, label: t('Show Files button'),
    description: t('Show the file explorer button in the toolbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'sidebar.activityRail': {
    type: 'boolean', default: true, label: t('Activity rail (vscode-style)'),
    description: t('A vertical icon rail on the sidebar edge hosting the session panels (Folders / Task Groups / Remote / Ports) plus Agents, Plugins and quick launchers. Turn off to restore the classic tab bar and keep Agents/Plugins as dialogs.'),
    category: t('Sidebar'), liveApply: true,
  },
  'sidebar.railPersistent': {
    type: 'boolean', default: true, label: t('Keep the rail when the sidebar is collapsed'),
    description: t('vscode behavior: collapsing the sidebar leaves the 44px icon rail on screen — click any icon to expand back. Off = collapsing hides everything.'),
    when: { setting: 'sidebar.activityRail', is: true },
    category: t('Sidebar'), liveApply: true,
  },
  'sidebar.position': {
    type: 'enum', default: 'left', options: [
      { value: 'left', label: t('Left') },
      { value: 'right', label: t('Right') },
    ], label: t('Sidebar position'),
    description: t('Which screen edge the session sidebar docks to'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'taskbar.position': {
    type: 'enum', default: 'bottom', options: [
      { value: 'bottom', label: t('Bottom') },
      { value: 'top', label: t('Top') },
    ], label: t('Taskbar position'),
    description: t('Dock the taskbar (window list, desktop previews, usage) to the top or bottom of the screen'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'taskbar.visibility': {
    type: 'enum', default: 'show', options: [
      { value: 'show', label: t('Always visible') },
      { value: 'autohide', label: t('Auto-hide (reveal on edge hover)') },
      { value: 'hidden', label: t('Hidden') },
    ], label: t('Taskbar visibility'),
    description: t('Auto-hide slides the taskbar away and reveals it when the pointer touches the screen edge. Hidden removes it entirely (desktops still switch with Ctrl+Alt+Left/Right)'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'taskbar.showDesktopPreviews': {
    type: 'boolean', default: true, label: t('Show desktop previews'),
    description: t('Show the virtual-desktop miniature previews in the taskbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'taskbar.showUsage': {
    type: 'boolean', default: true, label: t('Show usage meters'),
    description: t('Show the 5h/7d rate-limit donuts in the taskbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'taskbar.showUserTodos': {
    type: 'boolean', default: true, label: t('Show the "For you" inbox'),
    description: t('Show the inbox of items agents filed for you (decisions/input needed) in the taskbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  // lane attention-predicate-shared (design q-044 decision 4 — the owner accepted it 2026-10-19): EACH BAND OF THE ATTENTION
  // LIST IS A SWITCH (on by default — the channels.attention.rule.* pattern) and the first screen's size a number. ONE block
  // (`block: 'bands'`), read ONLY by src/attention-model.js `settingsPolicy` (the tray, its badges and toasts, a chat
  // window's title-bar badge, the Channels first screen and its rail badge, the sidebar's rank). A band off ⇒ its rows sit
  // in band 5's order and never toast; no per-origin filter (design §5).
  'attention.band.urgent': {
    type: 'boolean', default: true, ...BANDS_BLOCK,
    label: t('Urgent'),
    description: t('A login about to end, a device alert, an action card. Off: these rows sit with Other questions and never raise a toast. For you and the Channels first screen both read this switch.'),
  },
  'attention.band.waiting': {
    type: 'boolean', default: true, ...BANDS_BLOCK,
    label: t('Someone is waiting'),
    description: t('A person wrote to you or @-mentioned you, an agent is blocked on you, a permission ask nobody answered for a minute, a plugin reminder. Off: these rows sit with Other questions and never raise a toast.'),
  },
  'attention.band.dated': {
    type: 'boolean', default: true, ...BANDS_BLOCK,
    label: t('A deadline or money'),
    description: t('A date within 48 hours, or the judging model read a deadline or an amount of money. Off: these rows sit with Other questions.'),
  },
  'attention.band.decide': {
    type: 'boolean', default: true, ...BANDS_BLOCK,
    label: t('Needs your decision'),
    description: t('Option chips, a button to press, a draft waiting for your approval to send. Off: these rows sit with Other questions.'),
  },
  'attention.band.ask': {
    type: 'boolean', default: true, ...BANDS_BLOCK,
    label: t('Other questions'),
    description: t('Every other ask. Off: they never take a first-screen row and wait behind their fold.'),
  },
  'attention.band.parked': {
    type: 'boolean', default: true, ...BANDS_BLOCK,
    label: t('On hold'),
    description: t('An ask nobody answered for 7 days (a plugin reminder: 3 days) folds into On hold; nothing is deleted. Off: nothing is put on hold — those rows sit with Other questions.'),
  },
  'attention.cap': {
    type: 'number', default: 6, min: 4, max: 8, step: 1, ...BANDS_BLOCK,
    label: t('First screen: rows before the folds'),
    description: t('How many rows For you and the Channels first screen show before the rest fold by band behind "N more — expand" (4–8). Urgent rows never fold.'),
  },
  'taskbar.showWindowCount': {
    type: 'boolean', default: true, label: t('Show window count'),
    description: t('Show the "N windows" counter/list button in the taskbar'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'toolbar.showCommandMode': {
    type: 'boolean', default: true, label: t('Enable command mode'),
    description: t('Enable Ctrl+\\ command mode for keyboard-driven window management'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'layout.enableDragSnap': {
    type: 'boolean', default: true, label: t('Snap on drag'),
    description: t('Snap windows to grid cells or screen edges when dragging'),
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'layout.enableShiftDragSelection': {
    type: 'boolean', default: true, label: t('Shift-drag cell selection'),
    description: t('Hold Shift while dragging title bar to select a range of grid cells'),
    when: { setting: 'layout.enableDragSnap', is: true },
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'desktop.dynamicEnabled': {
    type: 'boolean', default: false, label: t('Dynamic desktop (Stage)'),
    description: t('A special desktop at the left of the strip: sessions materialize into a shared slot together with their own workspace of helper windows.'),
    category: t('Window'), liveApply: true,
  },
  'desktop.idleTimeoutMin': {
    type: 'number', default: 0, min: 0, max: 1440, step: 5, label: t('Desktop app idle timeout (minutes)'),
    description: t('0 (the default) never stops an app for sitting still. Set minutes to stop a desktop application window that had no input for that long; "Keep running" in a window exempts that app.'),
    when: { fact: 'desktopApps' },
    tier: 'advanced',
    category: t('Desktop apps'), liveApply: true,
  },
  'desktop.appScale': {
    type: 'enum', default: 'auto', options: [
      { value: 'auto', label: t('Auto (this screen)') },
      { value: '1', label: '1×' },
      { value: '1.5', label: '1.5×' }, // lane D (a): a fraction is a real scale (drawn at 2×, shown at 75 %)
      { value: '2', label: '2×' },
    ], label: t('Desktop app scale (xpra)'),
    description: t('How large a desktop application draws itself, for sharp text on high-resolution screens. Auto: derived from the screen you launch it from — its pixel ratio × your UI scale (a 2× screen at UI scale 125 % = 2.5×). A fractional scale (1.5×, 2.5×) scales buttons and text alike: the app is drawn at the next whole scale and shown smaller, a little softer than a whole scale. The scale is fixed when the app starts; a window\'s ⋯ → Scale relaunches it at another one, and its status bar shows the scale and where it came from.'),
    when: { fact: 'desktopApps' },
    category: t('Desktop apps'), liveApply: true,
  },
  'desktop.seamless': {
    type: 'enum', default: 'auto', options: [
      { value: 'auto', label: t('Auto (apps that draw their own title bar)') },
      { value: 'off', label: t('Off (always show the window frame)') },
    ], label: t('Seamless desktop app windows'),
    description: t('An app that draws its own title bar (GTK header bars, e.g. GNOME Calculator) is shown with NO VibeSpace title bar or status strip: drag its own header bar to move the window. Hover the top edge (or hold Alt) to bring the bars back; the taskbar menu of the window has every control. Paused while an agent drives the app, in a tab group and on a phone. A window\'s ⋯ → Show window frame overrides this per app.'),
    when: { fact: 'desktopApps' },
    category: t('Desktop apps'), liveApply: true,
  },
  // lane app-display-portal: which desktop apps get their own file-dialog portal on their own display (desktop-serve launch)
  // lane app-display-secrets: an app on its own display keeps its logins in VibeSpace's Secret Service (sealed per display)
  'desktop.appSecrets': {
    type: 'enum', default: 'on', options: [
      { value: 'on', label: t('On') },
      { value: 'off', label: t('Off') },
    ], label: t('Desktop apps keep their logins'),
    description: t('An app in its own window (a browser, a mail or chat app) keeps its saved logins in a keyring; VibeSpace holds one for each app, sealed, so it does not ask again after a restart. Off: such an app finds no keyring and asks again each time.'),
    when: { fact: 'desktopApps' },
    tier: 'advanced',
    category: t('Desktop apps'), liveApply: true,
  },
  'desktop.appPortal': {
    type: 'enum', default: 'auto', options: [
      { value: 'auto', label: t('Browsers, Flatpak and Snap apps') },
      { value: 'all', label: t('Every app') },
      { value: 'off', label: t('Off') },
    ], label: t('Desktop app file dialogs in their own window'),
    description: t('A Flatpak or Snap app, and a browser, asks a desktop portal for its file dialogs; VibeSpace starts one on the app\'s own display, so the dialog opens inside its window, not on your main desktop (3 more processes per app, gone with it). Every app: GTK apps too. Off: as before. Applies to apps started after the change.'),
    when: { fact: 'desktopApps' },
    tier: 'advanced',
    category: t('Desktop apps'), liveApply: true,
  },
  // lane app-display-notify-sink: an app on its own display (the portal's private bus) gets a notifications sink (desktop-serve launch)
  'desktop.appNotifications': {
    type: 'enum', default: 'on', options: [
      { value: 'on', label: t('On') },
      { value: 'off', label: t('Off') },
    ], label: t('Desktop app notifications in their own window'),
    description: t('An app with its own file-dialog portal (see above) also gets a notifications service on its own display: what it announces shows inside its window, and in For you when it is urgent or the window is not in front. Off: those notifications are dropped, as before. Applies to apps started after the change.'),
    when: { fact: 'desktopApps' },
    tier: 'advanced',
    category: t('Desktop apps'), liveApply: true,
  },
  // lane agent-window-no-steal: the person's opt-in to the old behaviour (app.js agentWindowPlacement `front`)
  'desktop.agentWindowsFront': {
    type: 'boolean', default: false, label: t('Agent-opened windows come to the front'),
    description: t('OFF (the default): a window an agent opens — its own browser, an app it starts, its live view, a Design it opens — opens beside the agent\'s chat only while you are in that chat (or on that chat\'s desktop when it is another one); anywhere else nothing on your desk moves — the chat gets a card and a taskbar badge, and the window opens when you press Open. A second window of an app it started is placed behind what you are doing. None of them takes your focus or switches your desktop. ON: it comes to the front and takes the focus, as before.'),
    when: { fact: 'desktopApps' },
    category: t('Desktop apps'), liveApply: true,
  },
  'desktop.backendPrefs': {
    type: 'string', default: '',
    label: t('Desktop app display backend order'),
    description: t('Comma-separated rung ids that reorder the picture-backend ladder for NEW desktop apps on this instance, e.g. "vnc-display, xpra" to keep the whole-display rung first. Empty = installed order (xpra > vnc-display > desktop-singleton). Unknown ids are ignored; a running app keeps the backend it started with.'),
    when: { fact: 'desktopApps' },
    tier: 'advanced',
    category: t('Desktop apps'), liveApply: true,
  },
  // lane cache-warmth-tiles (the owner 2026-11-02: OPT-IN): while on, the session list carries each live conversation's
  // prompt-cache facts (routes/sessions warmthDiff — the same facts the pool's warm-cache hold reads); off = not even computed.
  // lane cache-warmth-band (q-059 r1b): the band it shows is drawn (src/lib/warmth-chrome.js) — the row is no longer held
  'desktop.cacheWarmth': {
    type: 'boolean', default: false, label: t("Prompt-cache warmth on conversation boxes"),
    description: t("Show how warm each conversation's prompt cache still is (a band on its box; green to red over the cache hour; nothing after it expires). Off by default. It costs nothing: no request and no timer of its own \u2014 it rides the session list the page already asks for."),
    category: t('Window'), liveApply: true,
  },
  'desktop.stageKeepAlive': {
    type: 'number', default: 3, min: 0, max: 10, step: 1, label: t('Stage: workspaces kept alive'),
    description: t('How many recent session workspaces stay loaded (hidden) for instant switching; older ones are saved and closed'),
    when: { setting: 'desktop.dynamicEnabled', is: true },
    tier: 'advanced',
    category: t('Window'), liveApply: true,
  },
  'layout.presetOneShot': {
    type: 'boolean', default: false, label: t('Layout buttons apply once'),
    description: t('A layout button arranges the current windows once and returns to free-form. Off (default): it also keeps that grid active, so windows snap to its cells until you pick Freeform'),
    when: { setting: 'toolbar.showLayoutPresets', is: true },
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'layout.shakeBypassSnap': {
    type: 'boolean', default: true, label: t('Shake to bypass snap'),
    description: t('Shake a window vigorously for ~1 second while dragging to turn off grid/edge snap for the rest of that drag (a mouse-only alternative to holding Alt)'),
    when: { setting: 'layout.enableDragSnap', is: true },
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'layout.shakeBypassSeconds': {
    type: 'number', default: 1, min: 0.3, max: 3, step: 0.1, label: t('Shake duration (seconds)'),
    description: t('How long you must keep shaking before grid snap turns off. Lower = triggers faster (but easier to trigger by accident).'),
    when: [{ setting: 'layout.enableDragSnap', is: true }, { setting: 'layout.shakeBypassSnap', is: true }],
    tier: 'advanced',
    category: t('Toolbar & Layout'), liveApply: true,
  },

  'taskbar.desktopPreviewRatio': {
    type: 'number', default: 70, min: 30, max: 100, step: 5,
    label: t('Desktop preview size (%)'),
    description: t('How much of the taskbar height the desktop preview occupies (rest goes to label text)'),
    when: { setting: 'taskbar.showDesktopPreviews', is: true },
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'chrome.arrangement': {
    type: 'json', default: null,
    label: t('Chrome element arrangement'),
    description: t('Which bar hosts each movable element, in what order ({zone: [elementId, …]}). Customize mode keeps it (drag the elements there); edit by hand only if you know what you are doing.'),
    door: 'customize',   // B-7aef: Customize mode's door on the row's own line (settings-ui.js SETTINGS_DOORS) — the words name no menu path
    tier: 'advanced',
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'chrome.zoneAlign': {
    type: 'json', default: null,
    label: t('Chrome alignment'),
    description: t('Alignment per area: taskbar-items left/center (Windows-11-style centered icons), toolbar-center left/center/right, taskbar-tray left/right end. Managed by Customize mode.'),
    door: 'customize',   // B-7aef (also cured): the row names Customize mode — its door on the row's own line
    tier: 'advanced',
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'chrome.springs': {
    type: 'json', default: null,
    label: t('Spring configs'),
    description: t('Per-spring config: {mode:"flex", weight:1-9} (strength = flex-grow share) or {mode:"fixed", px:N} (rigid spacer). Managed by Customize mode (click a spring).'),
    door: 'customize',   // B-7aef (also cured): the row names Customize mode — its door on the row's own line
    tier: 'advanced',
    category: t('Toolbar & Layout'), liveApply: true,
  },

  // ── Window ──
  'window.tabWrap': {
    type: 'boolean', default: false,
    label: t('Multi-row tabs'),
    description: t('Allow tab bar to wrap into multiple rows when there are many tabs (like a flow layout)'),
    category: t('Window'), liveApply: true,
  },
  // split tabs v2 (docs/design-split-ux.zh.md §8, inc-muhfb5al-jzk6 — the owner: "拖动窗口后是直接side by side
  // 还是普通tabbed，以及打开文件路径/链接默认用并排还是独立窗口也都加入设置选项"). Both are read AT THE ACT
  // (tab-group.js _afterUserMerge / app.js linkPlacement → settings.get), never cached at boot.
  'window.mergeDropLayout': {
    type: 'enum', default: 'tabs',
    options: [
      { value: 'tabs', label: t('Tabs (then offer side by side)') },
      { value: 'split', label: t('Side by side at once') },
    ],
    label: t('Dropping a window onto another'),
    description: t('What a window dragged onto another window\'s icon or tab bar becomes: grouped as tabs (a toast offers "Show side by side"), or shown side by side at once — the dragged window on the right, with Undo (it goes back where it was) and Unsplit (stay grouped as tabs).'),
    category: t('Window'), liveApply: true,
  },
  'window.openLinkPlacement': {
    type: 'enum', default: 'split',
    options: [
      { value: 'split', label: t('Side by side with the window') },
      { value: 'tab', label: t('As a tab of the window') },
      { value: 'window', label: t('In its own window') },
    ],
    label: t('Opening a file path or link from a window'),
    description: t('Where a file or folder opened from a chat (a path or a local link) appears: beside that chat window (the side it is not on, if it is already side by side), as a tab next to it, or in its own free window. Opening the same path again from the same window shows the tab it is already in. The phone always opens its own window.'),
    category: t('Window'), liveApply: true,
  },
  'window.closeBehavior': {
    type: 'enum', default: 'detach',
    options: [
      { value: 'terminate', label: t('Terminate session') },
      { value: 'detach', label: t('Detach (keep alive)') },
    ],
    label: t('Window close behavior'),
    description: t('What happens when closing a session window: detach and keep it running (default — the session stays in the sidebar for re-attach), or terminate it. Automation helper terminals always terminate.'),
    category: t('Window'), liveApply: true,
  },
  'window.titlebarSwitchScope': {
    type: 'enum', default: 'overlap',
    options: [
      { value: 'overlap', label: t('Overlapping this window') },
      { value: 'desktop', label: t('Current desktop windows') },
      { value: 'all', label: t('All windows') },
    ],
    label: t('Title-bar "Switch window" scope'),
    description: t('Which windows the title-bar right-click menu\'s "Switch window" submenu lists: only windows overlapping this one (classic), every window on the current desktop, or all windows across desktops (entries name their desktop; picking one switches to it).'),
    category: t('Window'), liveApply: true,
  },
  'window.activeHighlightIntensity': {
    type: 'enum', default: 'normal',
    options: [
      { value: 'subtle', label: t('Subtle') },
      { value: 'normal', label: t('Normal') },
      { value: 'strong', label: t('Strong') },
    ],
    label: t('Active window highlight'),
    description: t('How prominently the focused window is highlighted (subtle = shadow only, normal = accent border, strong = border + glow)'),
    category: t('Window'), liveApply: true,
  },

  // ── Terminal ──
  'terminal.minimumContrastRatio': {
    type: 'number', default: 1, min: 1, max: 21, step: 0.5,
    label: t('Minimum contrast ratio'),
    description: t('Auto-adjust text colors to meet this contrast ratio (4.5 = WCAG AA). Set to 1 to disable.'),
    category: t('Terminal'), liveApply: false,
  },
  'terminal.webgl': {
    type: 'boolean', default: true, label: t('WebGL renderer'),
    description: t('Draw terminals with WebGL (fast). Turn it off to test whether GPU-side freezes come from the terminals — new terminals then use the DOM renderer (existing ones keep theirs until reopened).'),
    category: t('Terminal'), liveApply: false,
  },
  'terminal.preserveScrollOnFit': {
    type: 'boolean', default: false, label: t('Preserve scroll on resize'),
    description: t('Keep viewport scroll position anchored when terminal is resized'),
    category: t('Terminal'), liveApply: true,
  },
  'terminal.waitingBlinkBehavior': {
    type: 'enum', default: 'onlyUnfocused',
    options: [
      { value: 'always', label: t('Always') },
      { value: 'onlyUnfocused', label: t('Only when window not focused') },
      { value: 'never', label: t('Never') },
    ],
    label: t('Waiting blink behavior'),
    description: t('When to show the orange blink on idle terminals'),
    category: t('Terminal'), liveApply: true,
  },

  // ── Chat ──
  'chat.compactMode': {
    type: 'boolean', default: true, label: t('Compact mode'),
    description: t('Dense document-style layout instead of chat bubbles. Closer to TUI information density.'),
    category: t('Chat'), liveApply: true,
  },
  // lane artifacts-model: a deliverable doc the agent WRITES opens beside the chat (src/lib/chat-view.js _onArtifactCard);
  // lane artifacts-auto-open-quiet: QUIETLY (never the keyboard), not on a phone; the same switch sits in the Artifacts chip
  'artifacts.autoOpenDocs': {
    type: 'boolean', default: true, label: t('Open a new document beside the chat automatically'),
    description: t('When the agent writes a NEW document (.md, .txt, .docx, .pdf…) while the chat is on screen, it opens beside the chat without taking the keyboard — the caret stays where you were typing. Not on a phone. Off = its card in the chat only. An edit never opens it again. The same switch is in the Artifacts chip.'),
    category: t('Chat'), liveApply: true,
  },
  'chat.roleIndicator': {
    type: 'enum', default: 'border',
    options: [
      { value: 'border', label: t('Color border') },
      { value: 'background', label: t('Background tint') },
      { value: 'icon', label: t('Icon') },
      { value: 'label', label: t('Text label (You/Claude)') },
    ],
    label: t('Role indicator style'),
    description: t('How to visually distinguish user vs assistant messages in compact mode.'),
    when: { setting: 'chat.compactMode', is: true },
    category: t('Chat'), liveApply: true,
  },

  // ── Session ──
  'session.defaultMode': {
    type: 'enum', default: 'chat',
    options: [
      { value: 'terminal', label: t('Terminal') },
      { value: 'chat', label: t('Chat') },
    ],
    label: t('Default session mode'),
    description: t('Default mode for new sessions and single-click resume from sidebar'),
    category: t('Session'), liveApply: true,
  },
  // lane-dead-bridge (2026-09-30): read by the server's dead-bridge watch (src/server/bridge-watch.js via serverSetting)
  'session.deadBridgeMinutes': {
    type: 'number', default: 3, min: 0, max: 60, step: 1,
    label: t('Reconnect a silent conversation after (minutes)'),
    description: t('When a conversation has sent VibeSpace nothing for this long while its agent is still working (its output file or its API requests say so), VibeSpace reconnects to its output by itself and shows what it missed as caught up — nothing is re-run. 0 turns this off.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'accounts.shipSubscriptionToRemote': {
    type: 'boolean', default: false,
    label: t('Ship subscription logins to remote hosts'),
    description: t('OFF (recommended): a subscription (Pro/Max) account can only run on THIS machine; for a remote host, log in on the host instead. Turning this ON copies the subscription’s login to the remote host — its token then appears from that host’s IP (often a datacenter), which can look like account abuse to Anthropic and risk a ban. API-key accounts are always allowed on remote hosts and are unaffected by this.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  // row B-f955 (the owner, 2026-12-28): read by the hub at a chat's start (src/ws-create.js)
  'chat.replyLetters': {
    type: 'boolean', default: true,
    label: t('Show Claude\'s replies letter by letter'),
    description: t('Claude\'s answers appear while they are written, no longer a paragraph at a time. Costs no usage. Holds from a chat\'s next start. Not for chats on a paired computer yet, nor with an earlier Claude Code that cannot do this.'),
    category: t('Chat'), liveApply: true,
  },
  // row B-333c (主开发 r20089): read by the hub alone, live, at the moment it would ask (src/server/name-ask.js)
  'chat.askClaudeForName': {
    type: 'boolean', default: true,
    label: t('Name new Claude conversations automatically'),
    description: t("After the first answer in a new conversation, Claude creates a short name for it. This happens once per conversation and uses a small amount of the account's usage."),
    details: [t('A name you set yourself always takes precedence. When off, your first message is used as the name.')],
    category: t('Chat'), liveApply: true,
  },
  'chat.showHookCards': {
    type: 'boolean', default: true,
    label: t('Show hook cards in chat'),
    description: t('Hook events (context injections, plugin hooks, stop nudges) render as collapsible ✓/✗ cards. Turn off to hide them all — applies to open chats instantly.'),
    category: t('Chat'), liveApply: true,
  },
  // The CLI's own notification queue calls EVERY Stop-hook block an "error"
  // (`system/notification` key stop-hook-error, priority immediate, live stream
  // only) — so VibeSpace's bookkeeping nudge, an expected block, painted a red
  // card at every stop (2.369.120–.125 as the Unknown-event fall-back card,
  // .126 as an immediate notice + toast; owner 2026-09-21: "本质上是预期行为,
  // 每次都这样渲染好丑"). The nudge itself stays visible as the "Stop hook
  // feedback" card and the Stop-hook summary card; this notice adds nothing.
  'accessibility.exposeChat': {
    type: 'boolean', default: true, label: t('Expose chat transcripts to assistive technology'),
    description: t('On: assistive tools see the messages near where you are reading — every rendered card farther than two viewports from the visible area is marked aria-hidden, so the browser\'s accessibility tree stays small however long the conversation grows (nothing visual or keyboard-reachable changes). Off: whole transcripts are marked aria-hidden — turn it off when an assistive tool (an IME, PowerToys, …) still makes Chrome or Edge freeze on large conversations (Chrome serialises the tree on the browser UI thread: 39 s for 27k nodes, measured).'),
    category: t('Chat'), liveApply: true,
  },
  // lane S3 (naive-user study 2, "聊天里到处是给助手看的内部文字"): what VibeSpace
  // tells the ASSISTANT — the Stop hook's bookkeeping nudge, the session-start
  // tools intro, the per-turn reminder — renders as ONE grey line (and folds
  // under the 'note' kind of chat.collapseKinds). Off = never shown at all; the
  // assistant still receives every word.
  'chat.showAssistantNotes': {
    type: 'boolean', default: true,
    label: t('Show VibeSpace notes to the assistant'),
    description: t('VibeSpace talks to the assistant too: a reminder to update its status before it stops, the list of VibeSpace tools at the start of a session, a short per-turn reminder. Each shows as one grey line ("VibeSpace reminded the assistant to update its status") you can expand to read. Off hides them entirely — the assistant still receives them. Applies to open chats instantly.'),
    category: t('Chat'), liveApply: true,
  },
  'chat.showStopHookErrorNotice': {
    type: 'boolean', default: false,
    label: t("Show the CLI's 'Stop hook error' notice"),
    description: t("The CLI posts a 'Stop hook error occurred' notice whenever a Stop hook blocks — including VibeSpace's own bookkeeping nudge, which is expected, not an error. Off hides that notice (the 'Stop hook feedback' and hook summary cards stay); on shows it as a red immediate notice. Applies to open chats instantly."),
    when: { setting: 'chat.showHookCards', is: true },
    category: t('Chat'), liveApply: true,
  },
  'chat.hideEmptyHooks': {
    type: 'boolean', default: true,
    label: t('Hide hooks with no output'),
    description: t('Hooks like PostToolUse fire on every tool call with nothing to show — by default those render no card at all. Turn off to see every hook event. Applies to newly loaded history (reopen the window for existing views).'),
    when: { setting: 'chat.showHookCards', is: true },
    category: t('Chat'), liveApply: true,
  },
  'history.keepCopies': {   // row B-333c: read by src/server/conversation-record.js alone, live, at each making
    type: 'boolean', default: true,
    label: t('Keep a copy of Claude and Codex conversations'),
    description: t('Claude and Codex may delete older conversations. When on, VibeSpace keeps a copy of each conversation and updates it after every answer. After the original is deleted, you can open and read the copy from the list, but you cannot continue it. When off, no copies are created or updated; existing copies are kept.'),
    details: [t('Messages are kept whole, long tool outputs are cut. All copies together take at most 1 GB.'), t("Once a conversation's file is gone, its copy is kept in VibeSpace's data folder, outside that limit, until you delete the conversation."), t('A conversation on another device is kept from the first time you open it here.'), t('Conversations with other agents are always kept, regardless of this setting.')],
    category: t('Chat'), liveApply: true,
  },
  'history.trimWindow': {   // E8 cut (ii), unit 14 (主开发 r17547 / r17699): read by src/server/history-trim.js alone, live: at each pass, and for whoever asks its mayCut (an older page, the walk behind an answer: src/server/short-load.js)
    held: 'the hub lets the oldest cards of a long conversation go only once 主开发 switches it on, by the figures a running instance shows: no row is drawn until then (主开发 r17699) ⇒ docs/kb-file-structure.md «A FLOOR»',
    type: 'boolean', default: false,
    label: t('Keep only the newest part of a long conversation in memory'),
    description: t('Once a conversation holds more than about 8 million characters, VibeSpace keeps the newest 4 million in memory and reads older messages from its file as you scroll up to them. Off keeps all of it in memory.'),
    details: [t('Only for a Claude conversation on this machine.')],
    category: t('Chat'),   // its tier is chosen when it is lifted (a held row is never drawn)
  },
  'history.openNewest': {   // 主开发 r19475 (row B-512b): read by src/server/history-trim.js opensNewest, live, at each load (src/server/short-load.js)
    held: 'on for everybody: how a conversation opens is nothing a person has to choose. The row is the way back for an instance on which it goes wrong: no row is drawn ⇒ docs/kb-file-structure.md «A FLOOR», THE SHORT LOAD',
    type: 'boolean', default: true,
    label: t('Open a long conversation with its newest messages'),
    description: t('A Claude conversation on this machine whose file is larger than 12 MiB opens with its newest 8 MiB; older messages are read from its file as you scroll up to them. Off reads up to 32 MiB of it before it opens.'),
    category: t('Chat'),
  },
  'chat.enterSends': {
    type: 'boolean', default: true,
    label: t('Enter sends the message'),
    description: t('On a desktop keyboard Enter sends and Shift+Enter inserts a newline. Turn off to make Enter insert a newline and send with Ctrl+Enter (\u2318+Enter on a Mac) \u2014 while a turn runs, the line under the composer names the send key. Phones and tablets follow \u201cEnter sends on touch devices\u201d.'),
    category: t('Chat'), liveApply: true,
  },
  'chat.touchEnterSends': {
    type: 'boolean', default: false,
    label: t('Enter sends on touch devices'),
    description: t('On phones and tablets the keyboard\u2019s enter key inserts a newline by default (soft keyboards have no Shift+Enter, so this is the only way to type one) and messages are sent with the send button. Turn on to make enter send instead.'),
    category: t('Chat'), liveApply: true,
  },
  // lane mobile-back-guard (the owner 2026-10-18: 「在手机版上能不能 block 一下那个返回手势啊？」) — read by src/lib/mobile-back.js;
  // phone only (app.isMobile): a desktop browser's back is never touched
  'mobile.backGuard': {
    type: 'boolean', default: true,
    label: t('Back closes the open panel first; press again to exit'),
    description: t('On a phone, back first closes what is open (a menu, a dialog, the window on show, which takes you back to the session list). At the list it asks you to press back once more within 2 seconds to leave VibeSpace. Off: back leaves the page at once, like any web page.'),
    category: t('Mobile'), liveApply: true,
  },
  'chat.hideEmptyThinking': {
    type: 'boolean', default: true,
    label: t('Hide empty thinking blocks'),
    description: t('Thinking cards with no visible text (redacted or zero-length thinking) are hidden. They never count toward or break run collapsing. Turn off to see every thinking card — applies to open chats instantly.'),
    category: t('Chat'), liveApply: true,
  },
  'chat.collapseRuns': {
    type: 'boolean', default: true,
    label: t('Collapse runs of working cards'),
    description: t('Consecutive working cards (kinds picked below) fold behind a one-line summary, like the Claude Code TUI — click to expand. The summary shows per-kind counts, the touched file names (✎ marks writes, memory/… marks agent-memory files) and a ✗ failure count. Searching expands everything.'),
    category: t('Chat'), liveApply: true,
  },
  'chat.collapseKinds': {
    // SEMANTIC kinds, one global set for every backend (Track B, owner-decided:
    // per-provider checkbox copies = config sprawl) — each backend's normalizer
    // maps its own tool names in (claude Bash / codex exec are both 'bash').
    type: 'multiSelect', default: ['thinking', 'bash', 'read', 'memory', 'mcp', 'skill', 'agent', 'search', 'image', 'note'],
    options: [
      // lane S3 (naive-user study 2): what VibeSpace says to the ASSISTANT — the
      // Stop nudge, the tools intro, the per-turn reminder. ON by default: a note
      // is folded with the calls it asked for (chat.showAssistantNotes hides it)
      { value: 'note', label: t('VibeSpace notes to the assistant (status reminders, the tools intro, per-turn reminders)') },
      { value: 'thinking', label: t('Thinking blocks') },
      { value: 'search', label: t('Web searches / fetches (WebSearch, WebFetch, web_search)') },
      { value: 'image', label: t('Image views (Read of an image file / view_image)') },
      { value: 'bash', label: t('Command runs (Bash / exec / terminal)') },
      { value: 'read', label: t('File reads') },
      { value: 'write', label: t('File writes (Write/Edit/Patch)') },
      { value: 'memory', label: t('Agent memory files (reads AND writes)') },
      { value: 'mcp', label: t('MCP tool calls (any server)') },
      { value: 'skill', label: t('Skill launches') },
      { value: 'agent', label: t('Sub-agent orchestration (spawn/wait/messages)') },
      // NOT in the default set: a sub-agent's report is the answer the user is
      // reading, not orchestration noise (B-7473 integration 2026-09-06)
      { value: 'report', label: t('Sub-agent reports (a child agent’s written answer)') },
      // NOT in the default set (lane group-report-card): a group message handed to this agent is what the owner
      // asked to SEE in the conversation — it folds only when the user ticks it
      { value: 'group', label: t('Group messages delivered to this agent (vibespace-msg)') },
      // NOT in the default set (lane peer-card-fold): a message another agent, a worker or a job sent — content the
      // owner reads; it already arrives folded to one line (chat.foldPeerMessages), and that line stays in a folded run
      { value: 'peer', label: t('Messages from other agents and jobs (outside a group)') },
      // NOT in the default set (2.369.120, owner): an Unknown event — a harness
      // record VibeSpace does not recognize — is the fall-back card and must
      // stay visible until the user decides it is noise.
      { value: 'unknown', label: t('Unknown events / new fields on known records (harness records VibeSpace does not recognize)') },
    ],
    label: t('Card kinds that collapse'),
    description: t('Which card kinds fold into the summary line, by MEANING — the same setting covers every backend (claude Bash and codex exec are both command runs). Enabled kinds collapse TOGETHER as one interleaved group (think → read → edit → run is the real work pattern; per-kind groups rarely get long enough to fold). Memory = operations on the agent\'s own memory directory — housekeeping, folded by default and listed as memory/<name> in the summary; project-file writes are off by default — diffs are usually worth seeing. A run of only thinking needs two or more; any tool card folds immediately. Cards waiting for your approval never fold.'),
    when: { setting: 'chat.collapseRuns', is: true },
    category: t('Chat'), liveApply: true,
  },
  'chat.foldPeerMessages': {
    // lane peer-card-fold (owner 2026-10-02: five worker reports, each under an H1, filled the window): a message
    // another agent / worker / group / job sent arrives as its head + one preview line + Show (src/lib/peer-card-model.js)
    type: 'boolean', default: true,
    label: t('Fold messages from other agents and jobs'),
    description: t('A message another agent, a worker, a group or a background job sent this chat arrives folded to its sender and first line; press Show to read the whole message. A one-line message is never folded. Turn off to show every such message whole.'),
    category: t('Chat'), liveApply: true,
  },
  'chat.reducedMotionSpin': {
    type: 'boolean', default: false,
    label: t('Keep the spinner rotating under reduced motion'),
    description: t('With "reduce motion" enabled in your OS, the working spinner normally swaps its rotation for a gentle opacity pulse. Turn this on to keep the rotation instead (the pulse can read as blinking).'),
    category: t('Chat'), liveApply: true,
  },
  'chat.uploadDir': {
    type: 'string', default: '',
    label: t('Upload files to'),
    description: t('Where files dropped or attached in chat are saved. Empty = the session’s working directory (default). Set an absolute path (e.g. ~/Downloads or /data/uploads) to collect every upload in one place, or a name (e.g. uploads) for a folder under the working directory. For remote sessions the path is on the remote machine. Empty and the working directory temporary (/tmp, /var/tmp): the files are kept with the conversation instead, in VibeSpace\'s data folder, and the chat says where. There a same-named file is never overwritten (a number is added); anywhere else you are asked before a same-named file is replaced.'),
    category: t('Chat'), liveApply: true, fact: 'kept-files',   // lane chat-attachments-persist: what the files dropped into a temporary folder take, beside where they go
  },
  // lane bypass-no-prompts (owner 2026-10-10): read SERVER-side at every ask (src/server/bypass-auto-allow.js)
  'permissions.bypassAnswersAsks': {
    type: 'boolean', default: true,
    label: t('Where everything is allowed, answer Claude Code’s own safety prompts too'),
    description: t('In conversations with “Allow everything, never ask”, VibeSpace also answers the CLI’s own safety-check prompts — nothing waits on you; every auto-allow is logged in the chat. OFF: those prompts show a permission card, as before. Never applies to any other permission mode.'),
    category: t('Chat'), liveApply: true,
  },
  'agents.vibespaceIntegration': {
    type: 'boolean', default: true,
    label: t('VibeSpace agent integration (master switch)'),
    description: t('On: agents get VibeSpace’s context, reminders and tools. Off: Claude Code and Codex run plain, with no VibeSpace hooks or tools — new sessions start that way, and running ones stop being nudged.'),
    details: [t('Everything the AGENT can see or use from VibeSpace. ON (default): sessions get the VibeSpace hooks (Task Group context, per-turn reminders, stop nudge) and the vibespace-status/ask/task tools on their PATH. OFF: the model gets a pristine claude/codex — the hook registration is removed from ~/.claude/settings.json, ~/.codex/hooks.json and ~/.gemini/config/hooks.json (the one that makes Antigravity wait for your answer when it asks) immediately (restored on re-enable, unless you had removed the hook manually in Manage Agents), new sessions spawn with no VibeSpace env or tools, and already-running sessions stop receiving injected context, nudges and task reads. Model-INVISIBLE plumbing keeps working either way: passive usage capture (statusline), billing/account env, the Ctrl+G editor, session persistence and remote transport. Every other option in this section only applies while this is ON.')], // lane ui-plain-words settings-19: the whole rule (its files, what keeps working) under «详情»
    category: t('Integration'), liveApply: true,
  },
  // lane agent-context-owner-facts (B-7960 a — userW: every time the product told an agent was UTC while he lives in
  // America/Los_Angeles; an agent relayed «23:16» for 16:16 PT). THE one zone every time an agent reads is printed in
  // (src/when-words.js; read on the server by src/server/owner-facts.js, on the page by src/lib/owner-clock.js). Empty =
  // the server's own zone: its TZ environment, else the system zone — never UTC by preference.
  'instance.timezone': {
    type: 'string', default: '',
    label: t('Your time zone (the times agents see and say to you)'),
    description: t('An IANA zone such as America/Los_Angeles or Asia/Shanghai. Every time an agent reads — the Task Group board, the Activity log, TASK.md, the context a session starts with, the backlog and the tools\' answers — is printed in this zone and named (16:16 PT), so the time an agent tells you is your clock. The Usage window counts its days and hours by it too. Empty = this server\'s own zone: its TZ setting, else the system\'s.'),
    category: t('Integration'), liveApply: true,
  },
  // ── AGENT BROWSER (P0, docs/design-agent-browser-v2 §3.2) ──────────────
  // Four environment variables at spawn; no VibeSpace process, no daemon. The
  // kill switch exists because every path in this feature falls back
  // structurally: OFF restores exactly today's behaviour (one shared profile,
  // one shared session) for sessions spawned after the change.
  // row B-1c15 (the owner 2026-12-28 «D», 主开发 r18630): THIS SERVER'S OWN EXIT, for the browsers without a proxy (src/server/server-exit.js; PURE src/browser-exit.js). THE ONE SWITCH of what VibeSpace asks by itself, who is asked, and on
  // the switch's row what was found, when, by whom, with the door to check, type or clear it
  'browser.serverExitAuto': {
    type: 'boolean', default: true,
    label: t('This server\'s exit: find it by itself'),
    description: t('ON (default): an agent\'s browser without a proxy shows sites the time zone and language of the place where this server goes out to the internet, not a bare server clock. VibeSpace asks for that place once, by itself.'),
    details: [
      t('When it asks: after the first browser without a proxy has started, and later only once VibeSpace itself has started again, at most once a day. No browser waits for it, and where no answer comes everything stays as it was.'),
      t('What it asks: one request to the chosen service. That service learns this server\'s public address and the time of the request, and nothing about you, your browsers or your profiles. VibeSpace keeps the time zone, the country and the day, never the address.'),
      t('Who follows it: the browsers of conversations, and profiles made from now on that have no proxy and no setting of their own; a copy of a profile that follows goes on following, a copy of any other does not. A profile you already have keeps what it has, unless its time zone or language is set to Automatic. A browser that runs is not touched, and a profile with a proxy is never checked by itself.'),
      t('OFF: VibeSpace asks nothing by itself. What is kept already stays until you clear it.'),
    ],
    category: t('Agent browser'), liveApply: true,
    fact: 'server-exit',
  },
  'browser.serverExitService': {
    type: 'enum', default: 'geojs', options: [
      { value: 'geojs', label: t('GeoJS, the service at get.geojs.io') },
      { value: 'ipwhois', label: t('ipwho.is, another such service') },
      { value: 'own', label: t('Your own exit check address') },
    ],
    label: t('This server\'s exit: who is asked'),
    description: t('The public service that VibeSpace asks for this server\'s exit, by itself or when you press Check. «Your own exit check address» takes the one given as «Exit check address»; while that is empty, nobody is asked.'),
    category: t('Agent browser'), liveApply: true,
  },
  // the exit check (lane cli-update-needs-nothing; the owner 2026-11-17 «A就行»): THE ONE check address — asked only at a person's
  // press, only through the profile's own proxy (src/server/browser-keeper.js exitCheck); empty by default, the tree names no
  // address; a person's write only (src/routes/persistence.js refuseExitUrl — https only, no login, no private literal)
  'browser.exitCheckUrl': {
    type: 'text', default: '',
    label: t('Exit check address'),
    description: t('An https address that answers a public address, a country and a time zone as JSON. It is asked only when you press «Check the exit…» on a profile, and only through that profile\'s own proxy; and for this server\'s own exit, once you choose it as the service for that. Empty: no check — type the exit by hand.'),
    category: t('Agent browser'), liveApply: true, tier: 'advanced',
    serverVerdict: true,   // the server judges it (https, no login, no private literal): a refused value is said at the row, never blocks another row
  },
  'browser.isolateSessions': {
    type: 'boolean', default: true,
    label: t('Give each session its own agent browser'),
    description: t('ON (default): a session that runs the agent-browser CLI gets its own browser — its own tabs, its own cookies and its own daemon — so two agents stop stealing each other\'s window and “close --all” can only close the caller\'s own. Costs four environment variables at spawn and nothing else: no extra VibeSpace process. OFF: sessions fall back to the single shared profile named by ~/.agent-browser/config.json, which is what every agent used before. Applies to sessions started after the change; a running session keeps the browser it has — and one that has none (it started while this was off, or before the feature) gets its own at its next browser command.'),
    category: t('Agent browser'), liveApply: true,
  },
  'browser.idleTimeoutMs': {
    type: 'number', default: 900000, min: 0, max: 86400000,
    label: t('Close an idle agent browser after (ms)'),
    description: t('How long an agent\'s browser may sit idle before its daemon shuts itself down. Set explicitly because the installed CLI has NO default (and newer ones exempt browsers with a visible window), so nothing else would ever reclaim the browsers this feature creates — one per browsing session instead of one per machine. 0 = never shut down for idleness, which is the CLI\'s own meaning and a real choice (a named browser no agent has used still stops by the next setting); anything unreadable falls back to 15 minutes.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // 主开发 r14990 / r14991 (E), the owner's answer: a named profile's browser conversations hold, unused by any agent this long, stops by
  // itself (its leases kept); read by the browser keeper (src/server/browser-keeper.js unusedStopMs) as the idle end's row is
  'browser.unusedStopHours': {
    type: 'number', default: 24, min: 0, max: 8760,
    label: t('Stop a named browser no agent has used after (hours)'),
    description: t('A named browser profile that conversations still hold, but that no agent has used for this many hours, stops by itself. The conversations keep it: their next command opens it again, signed in as before. 0 turns this off.'),
    details: [t('The tabs open before the stop are not restored. A person browsing it in VibeSpace, a running job and a command in progress keep it open; a live view left open does not.')],
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  'browser.headed': {
    // ENUM, not a boolean: the honest default is "whatever your own config
    // says", and a checkbox cannot express three states — it would render
    // "inherit" as "off" and turn the first click into a decision the user
    // never made.
    type: 'enum', default: '', options: [
      { value: '', label: t('Inherit from ~/.agent-browser/config.json') },
      { value: 'yes', label: t('Show the window') },
      { value: 'no', label: t('Headless') },
    ],
    label: t('Show the agent browser window'),
    // lane hooks-create H5 (the owner's decision 2026-10-01) — its rule (UNSET + no desktop + Xvfb ⇒ the hidden-window rung)
    // is OFF in 2.369.200 (browser-display NO_DESKTOP_WINDOW_DEFAULT): these words say .199's meaning until it ships (still OFF in 2.369.202)
    description: t('Whether an agent\'s browser draws a real window on this machine\'s desktop. Unset (default): whatever your own ~/.agent-browser/config.json says. A visible window per session is one framebuffer per session and, on the installed CLI, is also exempt from the idle timeout above.'),
    category: t('Agent browser'), liveApply: true,
    // lane headless-fallback (2026-09-28): a PREFERENCE — the row also shows the FACT (this machine's display now, read-only):
    // a window asked of a machine with no desktop session runs headless instead of failing
    fact: 'browser-display',
  },
  // lane headless-fallback addendum (2026-09-29): what a browser that asks for a window does on a machine with NO desktop
  // session — `auto` (default): a normal window on an invisible display when Xvfb is installed there (it looks like the
  // browser a person uses to sign-in pages), else headless; `headless`: always headless. Read at every launch.
  'browser.noDisplayMode': {
    type: 'enum', default: 'auto', options: [
      { value: 'auto', label: t('A hidden window when Xvfb is installed, else headless') },
      { value: 'headless', label: t('Always headless') },
    ],
    label: t('When this machine has no desktop session'),
    description: t('What an agent\'s browser does when it asks for a window but nobody is logged in to this machine\'s desktop. A hidden window (default, when Xvfb is installed) is a normal browser on an invisible screen — sign-in pages see an ordinary browser; headless has no screen at all and some sign-in pages refuse it. Either way the pages work and you can watch and take over in the live view. Applies to the next browser that starts.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // lane browser-propose (step 1, 2026-09-30): the ONE launch flag that stops the agent's Chromium announcing automation
  // (`navigator.webdriver` — measured false with it, headed and headless, on agent-browser 0.38.1). Read at every launch
  // of a chromium browser VibeSpace composes the config for; a user's own AutomationControlled value always wins.
  'browser.automationFlag': {
    type: 'boolean', default: true,
    label: t('Do not announce the agent browser as automated'),
    description: t('ON (default): the agent\'s browser starts with --disable-blink-features=AutomationControlled, so pages no longer read it as an automated browser (navigator.webdriver is false). It hides that one signal only — a site that still refuses the browser is told to you by the agent. If your own ~/.agent-browser/config.json already names an AutomationControlled value, yours is kept. Applies to the next browser that starts.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // lane browser-swiftshader-cpu-r2 (2026-10-07): a browser on an unseen rung (the hidden window, headless) that nobody
  // watches and no command drives for 30 s stops drawing (src/browser-idle.js — the page frozen; thawed at the next
  // command's resolve / a live view); read by the keeper at every sweep. ON by default since 2.369.332 (lane
  // idle-paint-default-on, the owner 2026-10-20): the default is IDLE_PAINT_DEFAULT (src/browser-idle.js), never a literal here.
  'browser.idlePaintFreeze': {
    type: 'boolean', default: IDLE_PAINT_DEFAULT,
    label: t('Stop drawing in a browser nobody watches'),
    description: t('ON (default): a browser nobody watches or drives for 30 s (hidden window / headless) stops drawing. It draws again before the next command, or within a frame when you open its live view. Turn it off to keep every page drawing.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // ── AGENT BROWSER P3 (design-agent-browser-v2 §4.3 / §4.3.1) ──────────
  'browser.takeoverIdleMs': {
    type: 'number', default: 600000, min: 0, max: 86400000,
    label: t('Hand the browser back to the agent after this long without input (ms)'),
    description: t('When you take over an agent\'s browser in the live view and then walk away, control goes back to the agent by itself after this many milliseconds without your input, so an abandoned takeover never parks an agent for ever. 0 = never (only an explicit Hand back or closing the live view returns control). Anything under 30 s is raised to 30 s.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // ── BROWSE YOURSELF (B-6ae8, the owner 2026-09-28 ruling 8): how long the user's OWN tab is kept after his browsing
  //    window closes, when HE launched the browser (a tab in a browser an agent launched keeps the takeover idle above) ──
  'browser.humanKeepMs': {
    type: 'number', default: 43200000, min: 0, max: 604800000,
    label: t('Keep your own browsing tab after its window closes (ms)'),
    description: t('When you open a profile\'s browser yourself (Browse yourself) and close its window without pressing Close, your tab stays open this long so you can continue where you were, and the browser keeps running for it. 12 hours by default. When you joined a browser an agent had started, your tab is kept as long as the takeover time above instead. 0 = keep it until you press Close or the browser stops; anything under 1 minute is raised to 1 minute.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // ── (verify S2 r4's `browser.fenceScriptsWhileDriven` was RETIRED 2026-09-27 by the owner's ruling — "直接打断所有脚本和agent操作":
  //    a takeover interrupts every script and page edit of the agent on every instance; a stored value is ignored and said once by the keeper) ──
  'browser.announceIdleHandback': {
    // §4.3.1's zero-spend default: an idle handback is nobody's action, so by
    // default it delivers NOTHING into the conversation (the lease flips, the
    // live view and the card update, one "For you" item is filed, the notice
    // rides your next message). ON routes it through the ladder under its OWN
    // declared reason, `browser-handback-idle`, which the unattended-spend
    // ceiling counts and may refuse (lane owner-press-attended: the explicit
    // handback is the ATTENDED `browser-handback` — a person pressed it).
    type: 'boolean', default: false,
    label: t('Announce an idle handback into the conversation (billed turn)'),
    description: t('OFF (default): when your takeover lapses on its own, the agent is told nothing until its next browser command succeeds or you send your next message — no billed turn is opened by a timer. ON: the lapse is announced into the conversation like an explicit Hand back (a turn the agent is billed for), under the same unattended-spend ceiling (Settings → Spending).'),
    category: t('Agent browser'), liveApply: true,
  },
  // ── AGENT BROWSER P4 (design-agent-browser-v2 §7.2) — lane engine-spi-egress L3: the anti-bot backend's two rows are
  // retired (src/retired-settings.js; the L3 boot migration carried their values into its plugin's own rows) ──
  // lane browser-admin 2b: THE BROWSER CLI VibeSpace drives — the one on PATH (as before), or the version its flag table was
  // measured on, installed by VibeSpace into its data folder (the Agent browser panel's Install the measured version…), or a
  // version you name (installed the same way; its flags are judged both ways — the table was measured on another). Read by
  // the browser keeper (src/server/browser-keeper.js cliPin) on every resolve of the CLI.
  'browser.cli': {
    type: 'string', default: 'path',
    label: t('Browser driver version'),
    description: t('Which agent-browser VibeSpace drives: "path" = the one on this computer\'s PATH; "pinned" = the version VibeSpace was tested with, installed by VibeSpace (Agent browser panel → Install the measured version…); or a version number such as 0.39.2, installed the same way.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // lane engine-plugin (docs/design-custom-browser-plugin.zh.md §1.4): THE DEFAULT ENGINE of NEW agent browsers — Chrome as the
  // browser CLI runs it, or the browser of an engine plugin. Lane engine-spi-egress: NO engine id is named here — the row's
  // other options are drawn from the engine table its fact carries (src/lib/settings-ui.js _renderEngineFact over GET
  // /api/browser/engines, browser-build-model engineOptions); a stored 'plugin:<id>' whose engine is not here stays a value
  // (src/browser-engines.js defaultEngineOf — its fact line says it is not running). Read when a profile is CREATED and when a
  // conversation's browser first STARTS, then written on that record (a later change moves new ones only; Change build…
  // switches an existing profile). The value in effect: the user's own › the cluster's (presets fleet.json `browserEngine`,
  // chart `customBrowser`) › 'default' — the row's fact line says where it came from («由集群预设»). Phase B (D1) flips the default.
  'browser.defaultEngine': {
    type: 'enum', default: 'default', options: [
      { value: 'default', label: t('Chrome (the automatic choice)') },
    ],
    label: t('Default browser engine'),
    description: t('Which browser program NEW agent browsers run: Chrome as the browser driver installs it (default), or the browser of a browser engine plugin enabled on this computer (the choices list them). Read when a profile is created and when a conversation\'s browser first starts, then kept on it. Change build… switches an existing profile. The temporary browser of an older conversation goes to a new default at its next start where it keeps nothing; where it may hold sign-ins, its row in the Agent browser panel has the button. A cluster can preset it; a value you pick here wins.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
    fact: 'browser-engine',
  },
  'browser.actionTrace': {
    // D35 (owner 2026-09-13): default ON — the first action that ever needs a
    // review is otherwise the one unrecorded. A fill's value / a type's text
    // are NEVER stored (only their length); kept by SIZE per profile
    // (browser.traceBytesPerProfile, 2026-09-27 — never by age; src/browser-trace.js).
    type: 'boolean', default: true,
    label: t('Record the agent\'s browser actions (before/after screenshots)'),
    description: t('ON (default): every action an agent sends to its browser is kept as a before and an after screenshot with the click point or element box and the command — expandable on the tool card in the transcript, as a timeline in the live view and as a replay of each browser session. A fill\'s value and a type\'s text are never stored (only their length). Each profile keeps its records up to the size below; over it, the oldest sessions\' screenshots are removed first and every action list stays. A screenshot of a logged-in page is a secret. OFF: nothing is recorded.'),
    category: t('Agent browser'), liveApply: true,
  },
  'browser.traceBytesPerProfile': {
    // 2026-09-27 (the owner: "记录不要按照 7 天上限，而是按照容量，每个浏览器 profile 最多保留 1GB 记录"): the ONE
    // retention rule of the action trace — per profile (the temporary browsers together count as one), in MB;
    // src/browser-trace.js traceBytesLimit reads it (the 64 MB floor is enforced there too). No age rule anywhere.
    type: 'number', default: 1024, min: 64, max: 102400, step: 64,
    label: t('Browser records kept per profile (MB)'),
    description: t('How much each profile\'s browser records may take — the before/after screenshots and the list of actions. Over it, the screenshots of the oldest sessions are removed first; the list of what the agent did is always kept. Records are never removed for being old. Default 1024 MB (1 GB), at least 64 MB.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // lane browser-resume (§3.9, the owner's ruling 1, 2026-09-30: "state survives the process"): a conversation's own
  // browser keeps its logins + its tabs after it closes, until the conversation ends or these bounds (src/browser-kept.js
  // reads all three — keptLimits; the floors are enforced there too). Never by a short timer; a running browser is never trimmed.
  'browser.keepConversationBrowser': {
    type: 'boolean', default: true,
    label: t('Keep each conversation\'s own browser'),
    description: t('ON (default): when the agent\'s own browser for a conversation closes — after its turn ends, when it idles out, when you stop it, or when VibeSpace restarts — its logins and its open tabs are kept for that conversation, and its next browser command starts it again with them. They go when the conversation ends, when you press Forget in the Agent browser panel, or when the kept browsers pass the sizes below (the least recently used first). A conversation fenced to allowed domains keeps its tabs only. OFF: each browser starts empty again (for conversations started or resumed from now on).'),
    category: t('Agent browser'), liveApply: true,
  },
  'browser.keptBytesPerConversation': {
    type: 'number', default: 512, min: 64, max: 102400, step: 64,
    label: t('Kept browser size per conversation (MB)'),
    description: t('How much one conversation\'s kept browser may take on disk. Over it, its caches are removed first (the browser rebuilds them); its logins are never removed for this. Default 512 MB, at least 64 MB.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  'browser.keptBytesTotal': {
    type: 'number', default: 4096, min: 256, max: 1048576, step: 256,
    label: t('Kept browsers, total (MB)'),
    description: t('How much all kept conversation browsers may take together. Over it, whole kept browsers are removed, the one used longest ago first. A browser that is running is never removed. Default 4096 MB (4 GB), at least 256 MB.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  'browser.autoBindLiveView': {
    // Agent browser P7 (design-agent-browser-v2 §4.6): default ON — an
    // agent-driven browser must not lose its owner, and a live view born
    // inside the session's chain is the one that never can.
    type: 'boolean', default: true,
    label: t('Open the live view beside the session when its browser starts'),
    description: t('ON (default): when a session attaches a browser profile and its window is open on the desktop you are looking at, the live view opens bound beside it — two panes in one window, so the browser never loses its owner. OFF: open it yourself (session menu → Agent browser — live view) and bind it with "Snap beside" (or group it with the session\'s window as tabs, then choose "Show side by side"). An ephemeral browser (no profile) is never auto-opened.'),
    category: t('Agent browser'), liveApply: true,
  },
  'browser.fitPageToView': {
    // lane S4 (naive study 2, 2026-09-26 — "实况画面只占窗格上面一截" + the phone's desktop-width strip): default ON —
    // the page is laid out at the live view's size (src/browser-fit.js). OFF = the pre-S4 view: the page keeps its own
    // size and the picture is scaled into the pane.
    type: 'boolean', default: true,
    label: t('Lay the agent’s page out at the live view’s size'),
    description: t('ON (default): while a live view is open, the agent’s page takes the size of the view’s pane — the picture fills the pane, and a phone sees the page at phone width. With several views, the one driving decides, else the largest on screen; when nobody has watched for 5 seconds the page goes back to its own size. A size the agent chose itself (set viewport / set device) is never overridden — the view scales it and offers “Fit the page to the window”. OFF: the page keeps its own size and the view scales the picture.'),
    category: t('Agent browser'), liveApply: true,
  },
  // ── MULTIVIEW (docs/design-browser-multiview.zh.md D4 / B-325a) ──────────
  // D4: the cap is a CONVERSATION's property — this is only its default (a
  // Task Group's default beats it; the conversation's own value, set from the
  // Agent browser window's chip or Session Properties, beats both). The
  // machine's ceiling (six, shared with desktop apps) stays the hard top.
  // lane browser-windows (U4, the owner 2026-10-01: "profile全局上限是6个？能不能允许用户配置？"): the machine's ceiling of
  // running agent browsers is a setting — the keeper's CONCURRENT_CAP (6) is its default; read at every start
  'browser.maxRunning': {
    type: 'number', default: 6, min: 1, max: 32,
    label: t('Browsers running at once on this machine'),
    description: t('The most agent browsers (desktop apps counted with them) that may run on this machine at the same time: 6 by default, 1 to 32. Several conversations on one profile share its one browser, each in its own window, so they count once. At the ceiling a new browser is refused by name — the agent is told which of its own run and how many others do — and nothing starts until one idles out or you stop one. A change applies to the next browser that starts; nothing running is stopped. The resource guard still only reports a browser that uses too much memory or CPU.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  'browser.defaultPerConversationCap': {
    type: 'number', default: 3, min: 1, max: 6,
    label: t('Browsers one conversation may run at once'),
    description: t('The default number of browsers one conversation (with its helpers) may have running at the same time. Each conversation can change its own from the count in its Agent browser window or in Session Properties, and a Task Group can give its new conversations a different default (a conversation keeps the group default it started with). The machine keeps its own ceiling (Browsers running at once on this machine, six by default), shared with desktop apps.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // B-325a: a conversation's own browser (and its helpers') is let go a few
  // minutes after its turn ends — the tab stays in the window, hollow, and the
  // next command starts it again. Never while you drive it or watch it. Chat
  // sessions only (lane P verify r2): a terminal session publishes no turn.
  'browser.idleReleaseAfterTurnMs': {
    type: 'number', default: 180000, min: 0, max: 86400000,
    label: t('Release a conversation\'s browser after its turn ends (ms)'),
    description: t('How long after a turn ends the conversation\'s own browser (and its helpers\' browsers) keep running before they are released. The tab stays in the Agent browser window and the next command starts the browser again. Never while you are driving it or watching it in a live view. Chat sessions only: a terminal session\'s browser keeps running until its idle timeout. 0 = never release; anything under 30 s is raised to 30 s.'),
    tier: 'advanced',
    category: t('Agent browser'), liveApply: true,
  },
  // ── AGENT BROWSER P10 (design-agent-browser-v2 §7.6 tier 3 / §6.6, D27 (b)) ──
  // THE SWITCH with its own consent: windows on the user's REAL desktop become
  // window targets. OFF by default; confirmOn = the confirmation dialog IS the
  // consent; turning it off drops every such lease at once (the engine reads
  // it at every verb, at its tick and at boot). Agents cannot write settings,
  // so this is a user act by construction.
  'window.realDesktopTargets': {
    type: 'boolean', default: false, confirmOn: true,
    label: t('\u26a0 Let agents address windows on your real desktop (tier 3)'),
    description: t('OFF (default): an agent may act only in windows VibeSpace started on its own private displays; your own desktop is never listed. ON: every application on this machine\u2019s accessibility bus becomes a window target an agent can read (its accessibility tree contains the text on your screen) and act in through the actions a node itself declares \u2014 including the window you are typing in. Nothing is ever injected on this class (no chords, no point clicks); every such row is marked \u201cyour desktop\u201d; you can pause an agent per window (Desktop apps \u2192 Agents on your real desktop); turning this OFF drops every such lease at once.'),
    when: { fact: 'desktopApps' },
    tier: 'advanced',
    category: t('Desktop apps'), liveApply: true,
  },
  'browser.defaultProfile': {
    // The INSTANCE rung of the profile pin ladder (design-agent-browser-v2
    // §3.2.5): a profile id or label every NEW session lands on unless it, its
    // conversation or its Task Group says otherwise. Empty = ephemeral (D3).
    type: 'string', default: '',
    label: t('Default browser profile for new sessions'),
    description: t('The id or label of a browser profile (Browser panel / vibespace-browser profiles) that new sessions are pinned to when nothing more specific applies. Empty (default): sessions browse an ephemeral browser and keep no logins. A session\'s own choice, its conversation\'s earlier pin and its Task Group\'s default all outrank this.'),
    category: t('Agent browser'), liveApply: true,
  },
  // lane vault-use-grants (the owner 2026-10-27 「每个密码请求都要我同意太麻烦了！」; round 6/7): an agent's paste request that names its
  // hosts (`vibespace-vault request … --host <h>`) and this setting ON ⇒ the paste opens an 8-HOUR run grant to the REQUESTING
  // conversation, HOST-SCOPED to those hosts (round 7 MINOR): a command toward them runs with no card; a command to any other
  // host (or a request that named no hosts) still draws the card; round 9/10 (BLOCKER): only a KNOWN tool whose destination the
  // reader READ with certainty (shape.destKnown — ruling C, NOT shape.always) runs with no card — a new KIND of command (a shell, an interpreter, an unknown program) still
  // draws it; a vault lock ends it; the entry switch is NOT flipped. Read by src/server/vault-paste-door.js (it passes the hosts
  // to vault-run-door's grantPasted, which judges them). OFF: the paste grants nothing — the receipt tells the agent to request.
  'vault.requestGrantsRequester': {
    type: 'boolean', default: true,
    label: t('A pasted secret may be used by the conversation that asked for it'),
    description: t('When an agent asks you to paste a secret and names the hosts it is for, the conversation that asked may use it in commands to those hosts for 8 hours — they are not asked again. A command to any other host still shows you its card, a new kind of command whose destination cannot be read (a shell, an interpreter, an unknown program) still shows you its card, and a request that named no hosts shows a card for every command. Locking the vault ends the grant, and the entry\'s own «Usable by agent runs» switch is untouched. OFF: a paste grants nothing — the agent\'s receipt tells it to request the secret, and you open the entry in the Vault window.'),
    category: t('Integration'), liveApply: true,
  },
  // lane vault-use-grants (R4): THE POLICY JUDGE — an entry's policy (its 「Who may use it…」) lets the decision API approve a run the
  // card would ask about (the LLM plugin's key and budget). Default OFF; read at every run (src/server/vault-run-door.js).
  'vault.policyJudge': {
    type: 'boolean', default: false,
    label: t('Let the policy judge approve vault uses'),
    description: t('An entry may carry your policy («only 192.168.1.1, read-only status calls») in the Vault window\'s «Who may use it…». ON: a run its grants do not cover is judged against that policy by the decision API (the LLM plugin, its key and its daily budget) — approved runs go without a card and are recorded in For you with a Revoke; a no, or a judge that cannot be asked, shows you the card. It never sees a value. OFF (default): every such run asks you.'),
    category: t('Integration'), liveApply: true,
  },
  'plugins.lookForUpdates': {   // row B-44c1 (lane bl-accounts): read on the server at every look (src/server/plugin-news.js)
    type: 'boolean', default: true,
    label: t('Look for new versions of plugins'),
    description: t('Once a day, and when you open the plugin list, VibeSpace asks where each plugin came from whether there is a new version. Nothing is installed by itself. OFF: it looks only when you press Look now.'),
    category: t('Integration'), liveApply: true,
  },
  // row B-2565 «Connections» (lane bl-tests-chrome, 主开发 r6781 / r6784): the switch, OFF by default — the person's declarations of
  // command-line tools that hold their own sign-in; read on the server by serverSetting only (src/routes/connections.js)
  'connections.cliLogins': {
    type: 'boolean', default: false,
    label: t('Connections (command-line tools with their own sign-in)'),
    description: t('ON: you may declare a command-line tool that keeps its own sign-in in its own folder. VibeSpace never copies or reads that sign-in. OFF (the default): nothing can be declared, changed or removed.'),
    door: 'connections',   // settings-ui.js SETTINGS_DOORS: «Connections…» on the row's own line (row B-2565 U4, 主开发 r10857)
    category: t('Integration'), liveApply: true,
  },
  'frontends.pairing': {   // row B-3dc8 P2 U2a (lane bl-tests-chrome, 主开发 r8764): the switch of the frontends' pairing, and the door to their list
    type: 'boolean', default: false,
    label: t('Paired frontends (an app or a page of your own on another address)'),
    description: t('ON: you may pair a frontend of your own (an app, a command-line tool or a web page on another address) by a one-time word. OFF (the default): no word is made; a frontend already pinned keeps reading until you revoke it.'),
    door: 'frontends',   // settings-ui.js SETTINGS_DOORS: «Paired frontends…» on the row's own line
    category: t('Integration'), liveApply: true,
  },
  'agents.contextInjection': {
    type: 'boolean', default: true,
    label: t('Inject Task Group context'),
    description: t('Deliver each session\'s Task Group context (objective, shared-context folder index, activity log, update diffs) into the agent via hooks. OFF: agents get no group payloads at all — the reporting tools below still work if enabled. The per-group "Inject context" checkbox in the group\'s detail window is the finer-grained version of this.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  'agents.toolStatus': {
    type: 'boolean', default: true,
    label: t('Agent tool: vibespace-status (board state)'),
    description: t('Lets agents self-report working/blocked/needs-input/… onto the session board. OFF: the tool is no longer taught in injected context or reminders, its endpoint refuses with skip-and-continue guidance, and the stop-time bookkeeping nudge (which is keyed on status staleness) never fires. Synthesized states (idle detection) keep working.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  'agents.toolAsk': {
    type: 'boolean', default: true,
    label: t('Agent tool: vibespace-ask (the For you tray)'),
    description: t('Lets agents mirror questions/decisions into the For you tray. OFF: not taught, endpoint refuses with skip-and-continue guidance — agents ask only in chat.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  'agents.toolTask': {
    type: 'boolean', default: true,
    label: t('Agent tool: vibespace-task (activity log & backlog)'),
    description: t('Lets agents log finished work into the group activity log and park items in the group backlog. OFF: not taught, the progress/backlog write endpoints refuse with skip-and-continue guidance; reading group state (vibespace-task show) still works while context injection is on.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  'agents.toolJobs': {
    type: 'boolean', default: true,
    label: t('Agent tool: vibespace-job (background work)'),
    description: t('Lets agents register services, long tasks and cron schedules that outlive their conversation (Background Work window). OFF: not taught, endpoints refuse with skip-and-continue guidance; existing jobs keep running and stay visible to you.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  // lane exit-transfer (design 013 B, 2026-10-03): THE bound of an agent's `vibespace-exit pull` / `push` (one file between
  // this machine and a paired one) — in MB (the browser trace's precedent); src/exit-reach.js transferMaxOf reads it
  // (absent ⇒ 1 GiB, at least 1 MB). A bigger file is refused `too_big` by name with both numbers.
  'exit.transferMaxBytes': {
    type: 'number', default: 1024, min: 1, max: 1048576, step: 64,
    label: t('Largest file an agent may pull or push, in MB'),
    description: t('Agents with "Run commands on it" on a paired machine can copy one file at a time between that machine and this one (vibespace-exit pull / push — sha256-checked, shown as a card and in the machine\'s command list). A bigger file is refused and nothing is copied. Default 1024 MB (1 GB).'),
    category: t('Integration'), liveApply: true,
  },
  // lane hub-act-ask (design q-042 D4, owner ② 2026-10-19): what a paired machine that never set its 「Hub 自动化」 list follows —
  // auto = by the instance's kind (a cluster instance asks, a local one does not); PURE src/hub-act-policy.js reads it
  'remote.hubAutomationDefault': {
    type: 'enum', default: 'auto', options: [
      { value: 'auto', label: t('Auto (a cluster instance asks, a local one does not)') },
      { value: 'ask', label: t('Ask me each time') },
      { value: 'everyone', label: t('Always allow') },
      { value: 'nobody', label: t('Never') },
    ], label: t('Hub automation on paired and SSH machines (default)'),
    description: t('What VibeSpace itself, its background jobs and agents\' tools may do on a paired machine, or on one reached by SSH, without your click (run a command, change files, use its keyboard, install an app, install or update its agent …), for every machine whose "Who can use it" dialog does not set Hub automation. Ask me each time = an agent’s tool asks you with an urgent card and is refused after 60 s; VibeSpace’s own acts and background jobs leave one notice in For you per machine and kind and are refused until you choose Always allow. On a machine reached by SSH the shared folders are still kept in step and conversations are still read. Your own clicks never ask; vibespace-exit follows its own two lists.'),
    category: t('Integration'), liveApply: true,
  },
  'agents.jobNotify': {
    type: 'boolean', default: true,
    label: t('Background jobs: notify the owner conversation'),
    description: t('When a background job finishes, fails, is parked, or needs input, its owner conversation gets a message through Claude Code’s own cross-session messaging inbox (delivered by the CLI under its inbound rules; an idle session starts a turn, billed like a typed prompt). When the conversation is closed, the notification is stashed and injected the next time it resumes. Per-group override in the Task Group detail window; per-job override at creation (--notify on/off).'),
    category: t('Background Work'), liveApply: true,
  },
  // ── Background Work TRIAGE (2026-09-14, docs/design-background-work.md §13):
  // terminal one-shots leave the live list for data/jobs-archive.json. The two
  // clocks are SETTINGS; an explicit 0 means "never archive that class". An
  // UNACKNOWLEDGED failure is never archived at any age — the failed clock
  // starts at the acknowledgement, not at the failure.
  'jobs.archiveDoneAfterHours': {
    type: 'number', default: 24, min: 0, max: 720, step: 1,
    label: t('Archive finished tasks after (hours)'),
    description: t('A one-shot task that finished successfully leaves the Background Work list for the archive this many hours after it ended (its runs, delivery log and acknowledgement are kept; poll/show of the id still answer). 0 = never archive finished tasks.'),
    tier: 'advanced',
    category: t('Background Work'), liveApply: true,
  },
  'jobs.archiveFailedAfterDays': {
    type: 'number', default: 7, min: 0, max: 90, step: 1,
    label: t('Archive acknowledged failures after (days)'),
    description: t('A failed, missed, interrupted or unverified one-shot leaves the list this many days after somebody ACKNOWLEDGED it (its owner conversation was notified, an owner agent polled it, or you expanded its row). An unacknowledged failure is never archived. 0 = never archive failures.'),
    tier: 'advanced',
    category: t('Background Work'), liveApply: true,
  },
  // lane job-logs-sweep (round 2 law 3): THE PAUSE of the job-logs clean-up — off gates its boot pass, its hourly pass and an
  // open catch-up; never the removals a record or a person asks for (removing a job, an archived job, the gc's own verdicts)
  'jobs.logsSweep': {
    type: 'boolean', default: true,
    label: t('Clean up old job logs'),
    description: t('On: the log files of runs that no background job lists any more are deleted 14 days after they ended, a few hundred at a time in the background. Off: they are kept, and the clean-up resumes where it stopped within the hour of being turned back on. Removing a job still removes its logs either way.'),
    tier: 'advanced',
    category: t('Background Work'), liveApply: true,
  },
  // lane jobs-memory-bound (F6 of B-7f9e): THE LADDER's owner rung (src/job-model.js memoryMbOf) — read by the engine at every
  // run AS STORED (unset ⇒ the cluster's default, else 4096); 0 = unbounded, only ever by the owner's own word
  'jobs.memoryMb': {
    type: 'number', default: 4096, min: 0, max: 1048576, step: 256,
    label: t('Memory bound of a background job (MB)'),
    description: t('Every background job runs under this memory bound unless it was given its own (its properties, or vibespace-job run --memory 8G). A job that goes past it is stopped and says so («stopped: used more than 4 GB»); two such ends in a row park it until you start it again. Enforced by a cgroup where this computer\'s user systemd offers one, else by a data limit on the job; the job\'s card names which. Not set: the cluster\'s default, else 4096. 0 = unbounded. Where this computer or pod has a memory limit of its own, every bound — 0 too — stays below it, leaving VibeSpace a quarter of it (at least 1 GB); the card says when it was lowered.'),
    category: t('Background Work'), liveApply: true,
  },
  'agents.stopNudgeStaleMinutes': {
    type: 'number', default: 30, min: 0, max: 240, step: 1,
    label: t('Stop nudge: shortest turn (minutes)'),
    description: t('The nudge only fires after a turn at least this long, and never after one that wrote something down or only answered. 0 = however short it was (with cooldown 0: after every turn that did something and wrote nothing down).'),
    when: [{ setting: 'agents.vibespaceIntegration', is: true }, { setting: 'agents.stopBookkeepingNudge', is: true }],
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'agents.stopNudgeCooldownMinutes': {
    type: 'number', default: 30, min: 0, max: 720, step: 1,
    label: t('Stop nudge: cooldown per session (minutes)'),
    description: t('After nudging a session once, wait at least this long before nudging it again — the ceiling on how often an agent pays the bookkeeping mini-turn. 0 = no cooldown.'),
    when: [{ setting: 'agents.vibespaceIntegration', is: true }, { setting: 'agents.stopBookkeepingNudge', is: true }],
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'tasks.backlogNudgeAt': {
    type: 'number', default: 20, min: 0, max: 1000, step: 1,
    label: t('Backlog cleanup nudge: items per session'),
    description: t('When one session holds this many open backlog items (claimed or parked by it), its backlog commands and its per-turn backlog note ask it to finish, drop or merge items before parking more. 0 = never.'),
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  // lane task-group-context: the key B-86d3 ② gave the old folder index, kept — it now budgets the whole Context table
  'tasks.contextIndexBytes': {
    type: 'number', default: 10240, min: 0, max: 65536, step: 256,
    label: t('Context table budget per group (bytes)'),
    description: t("How many bytes one Task Group's Context table may take in what a conversation is told. Rows are told in table order at the depth each one chose; a row that does not fit steps down (contents, then file names with key files, then file names, then only the path and note) and says so. The room the hook carries beside the tools and the standing instructions caps it too. 0 = only that room."),
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'agents.stopBookkeepingNudge': {
    type: 'boolean', default: true,
    label: t('Stop-time bookkeeping nudge for agents'),
    description: t('When an agent ends a turn of half an hour or more in which it wrote nothing down, it gets one short follow-up: to say so if the work is finished or waits for you, to mirror open questions with vibespace-ask, and to log finished work — then it stops. At most once per 30 minutes per session. Whether an agent works is seen without it. Claude enforces this via a blocking Stop hook; Codex via its wrapper at turn end.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  'ports.watchNew': {
    type: 'boolean', default: true,
    label: t('Notify when a machine opens a new port'),
    description: t('VS Code-style port discovery: linked machines (paired devices / connected hosts) are checked every ~30s, and a service that STARTS listening (a dev server, a database) shows a toast offering to forward it. Ports above 32767 and ports already forwarded are ignored. Turn off to stop the background checks.'),
    category: t('Session'), liveApply: true,
  },
  // THE KEY IS A LEGACY SPELLING, THE FEATURE IS NOT (owner ruling 2026-09-08;
  // design-harness-settings 2026-09-20: deliberately NOT a row of the claude
  // table below — it is generic, so it stays a hand-written Chat row here.
  // auto-resume is generic). It is the instance default for EVERY harness that
  // can both classify a limit and restart a turn — capsOf(backend).autoResume
  // .supported — so the copy says so. The KEY keeps its 'claude.' prefix on
  // purpose: renaming a persisted settings key is a migration, and this one is
  // read by every session that already has a per-session override recorded
  // against it (src/server/auto-resume.js globalDefault).
  'claude.autoResumeOnLimit': {
    type: 'boolean', default: false,
    label: t('Continue automatically when a usage limit resets'),
    description: t('DEFAULT for new chat sessions on any agent that reports usage limits (Claude, Codex): when the account is out of quota and there is no other account to switch to, wait for the reset — or for the quota to come back early — and then continue the interrupted task by itself. An Antigravity conversation waits for no reset: it goes on when its pool moves it to another account at a limit. Each session can override this in the chat status bar. Off by default because continuing spends quota without you being there.'),
    category: t('Spending'), liveApply: true,
    // lane auto-resume-bulk (.349): the row also holds the two bulk acts — «对所有会话开启自动继续» / «全部关闭» over the
    // sessions you HAVE (never this default), «恢复所有因用量/过载停止的会话 (N)» and the passive cost line
    // (src/lib/bulk-resume.js renderAutoResumeBulk; settings-ui draws it on this tag)
    fact: 'auto-resume-bulk',
  },
  // C3 of stage C (主开发 r8975 (7), lane bl-chat-a): THE PERSON's SWITCH of the release of loaded chat histories under the hub's budget —
  // read LIVE at each pass by the hub (src/server/history-release.js budgetNow, through serverSetting); the environment name
  // VIBESPACE_HISTORY_BUDGET, when set on the hub, wins (the note says so)
  'chat.historyRelease': {
    type: 'boolean', default: true,
    label: t('Let go of chat histories off screen'),
    description: t('When this hub holds too much chat history, a window off screen for ten minutes or more lets its history go, and loads it again when shown.'),
    details: [t('On: when the chat histories in memory on this hub pass their budget (256 Mi characters), a window off screen in every open page for ten minutes or more lets its history go from memory and loads it again when shown (a place scrolled to in old history is not kept). Off: every history stays loaded, as before. A VIBESPACE_HISTORY_BUDGET set on the hub wins over this switch.')],   // the note in a fold (test-plain-words: no wall, no environment name in plain view)
    category: t('Chat'), liveApply: true,
  },
  // lane design-systems-home (design 003 §2 S5): the design system a new design follows when the agent names none
  // (vibespace-design new copies its tokens.css); the chat's design chip preselects it. Read by the hub (serverSetting).
  'design.defaultSystem': {
    type: 'string', default: '',
    label: t('Default design system'),
    description: t('The design system a new design follows when none is named: its tokens.css is copied into the design and the check warns on colours and font sizes outside it. The name of a design system (the Design window\'s home lists them). Empty = none.'),
    category: t('Chat'), liveApply: true,
  },
  // lane https-tailscale (2026-10-12): the hub ALSO answers https on its own port (src/server/tls.js — one port, a
  // first-byte demux); `auto` fetches + renews a Tailscale certificate itself, `files` = VIBESPACE_TLS_CERT/_KEY. The
  // row's fact line (settings-ui _renderHttpsFact) is the live address with a Copy button, or the owner's step.
  'server.https': {
    type: 'enum', default: 'auto', options: [
      { value: 'auto', label: t('Automatic (a Tailscale certificate)') },
      { value: 'files', label: t('My own certificate files') },
      { value: 'off', label: t('Off (http only)') },
    ], label: t('Secure address (https)'),
    description: t('VibeSpace also answers https on its own port — the microphone, a Mac\'s sign-in and other secure-only features need this address on every device but this one. Automatic: on a Tailscale network it fetches and renews its own certificate.'),
    details: [t('Automatic: on a Tailscale network with HTTPS Certificates on, it fetches and renews a certificate for <machine>.<tailnet>.ts.net itself. My own certificate files: VIBESPACE_TLS_CERT + VIBESPACE_TLS_KEY.')], // lane ui-plain-words closure F19 / A3: the env names fold
    category: t('Session'), liveApply: true, fact: 'https-address',
  },
  'agentd.publicUrl': {
    type: 'string', default: '',
    label: t('This instance\'s public address (for reverse mounts)'),
    description: t('The https/http URL a remote machine uses to reach THIS VibeSpace (reverse mounts, remote agent installs, page share links). Leave blank to let each browser use its own address; with no sign-in on, a name of your own over plain http opens VibeSpace only if it stands here. The Ports panel\'s "This VibeSpace" row can map the whole instance to an frp URL, which takes precedence while mapped WITHOUT changing this value.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'peerLinks.privateAddresses': {   // row B-98ea unit 1 (lane bl-tests-chrome): the asking side's ONE allowPrivate (src/server/browser-peer-client.js)
    tier: 'advanced',
    type: 'boolean', default: false, category: t('Session'),
    label: t('Let a linked VibeSpace be reached on a private address'),
    description: t('ON: this VibeSpace may ask a linked VibeSpace whose address is private (a cluster-internal or home network). OFF (the default): only a public address is asked.'),
    liveApply: true,
  },
  'agentd.autoGraduate': {
    tier: 'advanced',
    type: 'boolean', default: true, category: t('Session'),
    label: t('Move machines to a ws link automatically'),
    description: t('When an SSH machine\u2019s agent is reachable, install it as a service so it dials back over WebSocket \u2014 fewer per-command SSH spawns and a link that notices breakage. Only runs when a public URL is set above; SSH always stays as the rescue channel.'),
  },
  'agentd.localPipeSessions': {
    tier: 'advanced',
    type: 'boolean', default: false, category: t('Session'),
    label: t('Local sessions via device daemon (R6)'),
    description: t('New local chat sessions run as device-daemon pipe sessions instead of dtach — the session-brain final form (survives server restarts via the daemon). Existing sessions are never migrated; any daemon failure falls back to dtach at spawn. Leave off until the device-assisted consumer path has soaked.'),
  },
  // B-460d (the owner's yes, 2026-11-17): WHAT A CONVERSATION STARTS NEVER OUTRANKS THE HUB — src/server/spawn-priority.js;
  // read at each START (a running conversation keeps the priority it started with); off = the spawn as it was
  'agents.lowerCpuPriority': {
    tier: 'advanced',
    type: 'boolean', default: true, category: t('Session'), liveApply: true,   // read at each start — never a page refresh
    label: t('Run conversations below the server\u2019s priority'),
    description: t('Every conversation and background job on this machine starts at a lower CPU priority than the server (nice +5), and so does everything it starts \u2014 a busy build in a conversation then gives way to the server. Off: they start at the server\u2019s own priority. A change applies from the next start; a running one keeps its priority (Session Properties shows it).'),
  },
  'agentd.localDiscovery': {
    tier: 'advanced',
    type: 'boolean', default: false, category: t('Session'),
    label: t('Local session discovery via device daemon'),
    description: t('The 5s session-list sweep reads its filesystem facts (lock files, transcript listing, tail ids) from the device daemon\'s snapshot — computed in a daemon child process, so a slow or network-mounted home directory can never stall the server. Local enrichment (window mapping, tmux) is unaffected. Falls back to the local scan on any failure.'),
  },
  'agents.injectPreamble': {
    type: 'text', default: '',
    label: t('Custom agent instructions (injected)'),
    description: t('Your own standing instructions for every agent session, injected at the TOP of the VibeSpace hook context (task context or the baseline tools intro). Delivered once per session and re-delivered when you change it — never on every turn. Edit comfortably in Manage Agents → Agent instructions. Max 4000 chars.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  'agents.perTurnExtra': {
    type: 'text', default: '',
    label: t('Per-turn reminder extra (injected EVERY prompt)'),
    description: t('Short custom text placed at the top of the per-turn reminder — reaches the agent on EVERY message you send, so keep it tight (≤500 chars; it costs tokens each turn). Delivers even if the standard tool reminder is turned off. Edit in Manage Agents → Agent instructions.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'agents.stopNudgeExtra': {
    type: 'text', default: '',
    label: t('Stop-nudge extra (injected when the bookkeeping nudge fires)'),
    description: t('Custom text placed at the top of the stop-time bookkeeping nudge (≤500 chars) — e.g. extra end-of-turn duties for your agents. Edit in Manage Agents → Agent instructions.'),
    when: [{ setting: 'agents.vibespaceIntegration', is: true }, { setting: 'agents.stopBookkeepingNudge', is: true }],
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'agents.perTurnToolReminder': {
    type: 'boolean', default: true,
    label: t('Per-turn tool reminder for agents'),
    description: t('Injects a one-line (~250 byte) reminder of the vibespace tools (status / ask / task) with every prompt you send, so agents keep using them in long sessions — the full rules injected at session start scroll out of the working context over time. Turn off to save the few tokens per turn.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'agents.contextUpdateDiffs': {
    type: 'boolean', default: true,
    label: t('Task Group updates as diffs'),
    description: t('When a Task Group changes mid-session, agents receive only WHAT changed (new activity entries, objective edits, backlog changes, changed shared files) instead of the whole group context again. The full context is still delivered on first contact and after a server restart. Turn off to always re-send the complete state.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'agents.allowGroupManagement': {
    type: 'boolean', default: false,
    label: t('Allow agents to manage Task Groups'),
    description: t('Lets sessions YOU designate as "Group manager" (Session Properties) create and configure Task Groups via their CLI — create/update/bind/unbind, the same organize-only operations you perform in the UI. Paths they may use are limited by the roots setting below; every operation is recorded in the group\'s activity log. Off = the API refuses all agents.'),
    when: { setting: 'agents.vibespaceIntegration', is: true },
    category: t('Integration'), liveApply: true,
  },
  'agents.stopNudgeMaxUnanswered': {
    type: 'number', default: 3, min: 0, max: 100, step: 1,
    label: t('Stop nudge: give up after this many unanswered nudges'),
    description: t('A session that has never reported a board status is being asked for bookkeeping it does not do — and every nudge costs a real mini-turn. After this many nudges with no status report at all, that session is not nudged again (any status report resets the count). 0 = never give up.'),
    when: [{ setting: 'agents.vibespaceIntegration', is: true }, { setting: 'agents.stopBookkeepingNudge', is: true }],
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  'agents.groupManagementRoots': {
    type: 'string', default: '~',
    label: t('Group management path roots'),
    description: t('Comma-separated absolute path prefixes a manager agent may use for a group\'s context folder / auto-include folders (~ = your home). Keeps agents from pointing context injection at arbitrary paths.'),
    when: [{ setting: 'agents.vibespaceIntegration', is: true }, { setting: 'agents.allowGroupManagement', is: true }],
    tier: 'advanced',
    category: t('Integration'), liveApply: true,
  },
  // ── SPENDING (docs/design-account-hardening.md §4.4c, owner decisions D2/D3/D6)
  // Every turn VibeSpace starts WITHOUT you passes one authorizer with these
  // ceilings, counted per credential slot and persisted across restarts
  // (data/spend-budget.json). Measured driver on this instance: 603 Stop-nudge
  // mini-turns over two months (536M cached tokens read on the turns they
  // forced; 21 of them on ONE conversation inside ONE hour), and an auto-resume
  // loop that once fired 130 billed continues into a wall in one night.
  'spend.unattendedPerIdentityHour': {
    type: 'number', default: 30, min: 0, max: 200, step: 1, proposable: true,   // lane setting-doors pick 2: an agent's ask may PROPOSE a change of this row, taken in ONE press (src/ask-setting.js mirrors the list)
    label: t('Unattended turns per account per hour'),
    description: t('The most turns VibeSpace may start by itself on ONE account in a rolling hour — the auto-continue after a usage limit, the Stop bookkeeping nudge, Background Work notifications and messages from other sessions all count. Turns YOU type are never counted, and neither is a button you press that says \u201cstarts a turn\u201d (Hand over now, Wake now, Hand back, Resume all). 0 = no automatic turns at all on any account. When a budget is spent the refusal is journalled and filed in the \u201cFor you\u201d inbox; nothing is lost: what waits for a conversation goes to it by itself, together in one turn, on places borrowed from the next hour, at most as many again.'),
    category: t('Spending'), liveApply: true,
  },
  'spend.unattendedPerIdentityDay': {
    type: 'number', default: 200, min: 0, max: 2000, step: 5, proposable: true,   // lane setting-doors pick 2: an agent's ask may PROPOSE a change of this row, taken in ONE press (src/ask-setting.js mirrors the list)
    label: t('Unattended turns per account per day'),
    description: t('The same ceiling over a rolling 24 hours. When it is full it borrows places from the next 24 hours, at most as many again: once, 24 hours can hold twice this number, and the hours behind them pay it back.'),
    details: [t('An account can be busy for an hour without spending its whole day. When a limit is used up nothing is lost: what waits for one conversation goes to it together in one turn, the quiet conversations first; no conversation waits longer than an hour, or twice the pace of the moment where that is longer, as long as there is a place left to borrow.')],
    category: t('Spending'), liveApply: true,
  },
  'spend.unattendedPerInstanceDay': {
    type: 'number', default: 800, min: 0, max: 10000, step: 10, proposable: true,   // lane setting-doors pick 2: an agent's ask may PROPOSE a change of this row, taken in ONE press (src/ask-setting.js mirrors the list)
    label: t('Unattended turns for this instance per day'),
    description: t('The ceiling across every account together, over a rolling 24 hours — the bound that still holds when a new subscription is added mid-incident. It borrows from the next 24 hours too, at most as many again.'),
    category: t('Spending'), liveApply: true,
  },
  'spend.urgentPasses': {   // row B-8c64 (the owner, 2026-12-29)
    type: 'boolean', default: true,
    label: t('Urgent notices go past these limits'),
    description: t('ON: what a job, a schedule or an agent calls urgent starts a turn at once, also while a limit above is used up, and is not counted. OFF: it goes as an ordinary notice, and its sender is told.'),
    details: [t('An account that cannot answer, paid overage and a limit of 0 still hold it, and you are told.')],
    category: t('Spending'), liveApply: true,
  },
  'spend.budgetNoticePct': {
    type: 'number', default: 80, min: 0, max: 100, step: 5,
    label: t('Warn when a spending budget reaches (%)'),
    description: t('File one \u201cFor you\u201d item when an account (or this instance) has used this share of its unattended-turn budget, so the ceiling is never a surprise. 0 = never warn.'),
    category: t('Spending'), liveApply: true,
  },
  'spend.allowOverageTurns': {
    type: 'boolean', default: false, confirmOn: true,
    label: t('\u26a0 Allow unattended turns while an account bills paid overage'),
    description: t('OFF (recommended): while an account reports that it is using PAID OVERAGE, VibeSpace refuses every turn it would have started by itself on that account — a turn nobody asked for is a quota decision when quota is included and a dollar decision when it is not. Turns YOU type always run. Turn this ON only if you want automatic continues to keep going at pay-per-use prices.'),
    tier: 'advanced',
    category: t('Spending'), liveApply: true,
  },
  // ── Channels (docs/design-communication-panel.zh.md §7.4 / fence 12, P2) ──
  'channels.pushCoalesceSeconds': {
    type: 'number', default: 60, min: 0, max: 600, step: 5,
    label: t('Coalesce pushed messages before waking an agent (seconds)'),
    description: t('Polling batches a minute of messages into ONE wake by nature; a push lane delivers them one by one, so a burst of 30 would become 30 billed turns. While a push lane carries messages, matched hits are gathered for this many seconds and delivered as one wake that lists them all. 0 = wake per message. Poll and scan lanes are already batches and never wait.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // lane dm-reply-infers (B-6b4b): how long after an agent's own message a PLAIN message in the same chat may still be judged
  // an answer to it (a reply rule with «judge plain replies» on — src/channel-filter.js INFER.hours; outside it nothing is judged)
  'channels.replyInferHours': {
    type: 'number', default: 24, min: 1, max: 168, step: 1,
    label: t('Judge a plain reply to an agent\'s message for (hours)'),
    description: t('For a reply rule with «Also judge plain replies» on: a message with no quote and no thread that arrives within this many hours of the agent\'s own message in the same chat is judged ONCE by the LLM plugin (is it an answer?). Later messages are never judged. Each judgment is one call within the plugin\'s daily budget.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // ── Webhook paths (docs/design-webhook.zh.md §4 / §10; verify r1 #10, int248 r2): the two switches the door and the
  //    egress fence read LIVE through serverSetting — each now has its door here ──
  'webhook.trustProxyHops': {
    type: 'number', default: 0, min: 0, max: 5, step: 1,
    label: t('Webhook: proxy hops in front of this instance'),
    description: t('The webhook door counts strangers per address and a path\'s allow-list judges the caller\'s address. Behind a reverse proxy or an ingress every call arrives from the proxy, so all callers would share one address: set how many proxies of yours stand in front (1 behind the Helm chart\'s ingress) and the door reads the caller\'s address that many hops from the right of X-Forwarded-For. 0 = the connecting address.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'webhook.allowPrivateReplyUrl': {
    type: 'boolean', default: false,
    label: t('Webhook: allow private reply URLs'),
    description: t('Off: a caller\'s reply URL and a paired instance must be public https addresses (the egress fence refuses loopback, private and reserved ranges). On: http and private addresses are allowed too — for a test bench or a LAN you trust.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // ── Channels: THE AGGREGATED IM's time and capacity numbers (owner ruling
  //    2026-09-26: "all of these time and capacity parameters should be
  //    configurable"; design §6.2 / §6.5). Every one is read LIVE by the
  //    channels engine through serverSetting — a change applies at the next
  //    tick, no restart. The engine keeps the same defaults beside its reads.
  'channels.pollHotSec': {
    type: 'number', default: 30, min: 10, max: 300, step: 5,
    label: t('Refresh a busy conversation every (seconds)'),
    description: t('A conversation open in a window, or with a message in the last hour, is "hot" and fetched this often. The vendor\'s own minimum still applies (Gmail: 30 s). Push, when it carries messages, makes polling a slow safety net instead.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.pollWarmSec': {
    type: 'number', default: 300, min: 30, max: 900, step: 30,
    label: t('Refresh a recent conversation every (seconds)'),
    description: t('A conversation with a message in the last day ("warm") is fetched this often.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.pollColdSec': {
    type: 'number', default: 900, min: 60, max: 900, step: 60,
    label: t('Refresh every other conversation every (seconds, at most 900)'),
    description: t('Every other conversation ("cold") is fetched this often — never less often than every 15 minutes. This is also how often the conversation list itself is re-read and the safety-net cadence while push carries messages.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.hotRecentMinutes': {
    type: 'number', default: 60, min: 5, max: 1440, step: 5,
    label: t('A conversation is busy for this long after a message (minutes)'),
    description: t('How recent the last message must be for a conversation to count as busy (hot).'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.warmRecentHours': {
    type: 'number', default: 24, min: 1, max: 168, step: 1,
    label: t('A conversation is recent for this long after a message (hours)'),
    description: t('How recent the last message must be for a conversation to count as recent (warm).'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.agentRefreshFloorSec': {
    type: 'number', default: 20, min: 5, max: 900, step: 5,
    label: t('An agent may refresh a conversation at most every (seconds)'),
    description: t('"vibespace-channels refresh" is refused, with the wait, when the conversation was fetched less than this long ago — an agent cannot turn itself into a polling loop. Every refresh counts against the account\'s vendor budget.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.agentBudgetSharePct': {
    type: 'number', default: 25, min: 5, max: 100, step: 5,
    label: t('Agent refreshes may use at most (% of an account\'s vendor budget per minute)'),
    description: t('Every "vibespace-channels refresh" counts against the account\'s vendor budget. Agents together may spend at most this share of each minute, so the conversations you watch keep their refresh cadence; past it an agent\'s refresh is refused with the wait. 100 = no separate limit.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // B-5ab4 step 3A (lane lg-providers): the background walk of all earlier messages — its share of each account's minute
  'channels.walkBudgetSharePct': {
    type: 'number', default: 25, min: 5, max: 50, step: 5,
    label: t('Fetching earlier messages and attachments by themselves may use at most (% of an account\'s requests per minute)'),
    description: t('Fetching all earlier messages and fetching attachments by themselves run slowly in the background; together they use at most this share of each account\'s per-minute limit, so new messages and your own reading always come first.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.historyPageSize': {
    type: 'number', default: 50, min: 10, max: 200, step: 10,
    label: t('Messages per history page'),
    description: t('A new conversation is fetched one page deep; older pages load when you scroll up in its window. Lark serves at most 50 per request.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.attachmentBudgetMB': {
    // B-5ab4 step 3 part B unit 1 (r6592 A6): the ONE door by which a person bounds the kept files — none by default (0): kept for good
    type: 'number', default: 0, min: 0, max: 102400, step: 64,
    label: t('Attachment storage limit per account (MB)'),
    description: t('0 (the default) = no limit: attachments are kept for good, nothing is ever removed. A number removes the least recently opened attachments beyond it, per account. They are never executed.'),
    details: [t('Full texts kept for older mails count toward this limit.')],   // U3c unit A (r11120 A3): the older mails' run keeps their full text in this storage (a fold: the face stays under the wall, test-plain-words)
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // row B-5ab4 unit 2b (lane lg-rewind, 主开发 r6561 / r6567): HOW LONG A CONVERSATION's MESSAGES ARE KEPT — read by the channels engine
  // at each trim (src/server/channels-engine.js retentionOpts): «keep» (the default) keeps every message; «bounds» is the design's decision 14
  // as it stood (90 days or 5,000 records, whichever is smaller, floor 7 days). Only the exact «bounds» trims: an unset key keeps.
  'channels.retention': {
    type: 'enum', default: 'keep', options: [
      { value: 'keep', label: t("Every message") },
      { value: 'bounds', label: t("The last 90 days or 5,000 per conversation") },
    ], label: t("Keep channel messages"),
    // row B-5ab4 unit 2b cure (主开发 r6814 MUST 2, D4 + D1): ON THE FACE — the disk it takes, where, and what the bound removes (never in the fold)
    description: t("With «Every message» they all stay in the channels folder of VibeSpace's data folder, and the disk they take only grows. With the bound, older ones are removed when a conversation next gets new messages, and are not restored."),
    details: [t("The old bounds keep only each conversation's last 90 days or last 5,000 messages, whichever is fewer (never less than 7 days); older ones are removed the next time that conversation gets new messages (at most once every six hours).")],
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // row B-5ab4 part B unit 2 (lane bl-vault, 主开发 r6653 / r6655): THE SIZE a channel message's files are FETCHED BY THEMSELVES up
  // to — ONE choice row of steps (a person picks «No limit» by its name); the stored value is a number of MB, -1 the one «no limit»
  // (src/attachment-auto.js AUTO_STEPS holds the same steps; test-attachments-auto pins them equal)
  'channels.attachmentAutoMB': {
    type: 'enum', numeric: true, default: 200, options: [{ value: 0, label: t('Off') }, { value: 50, label: t('50 MB') }, { value: 100, label: t('100 MB') }, { value: 200, label: t('200 MB') }, { value: 500, label: t('500 MB') }, { value: 1024, label: t('1 GB') }, { value: 2048, label: t('2 GB') }, { value: 5120, label: t('5 GB') }, { value: 10240, label: t('10 GB') }, { value: -1, label: t('No limit') }],
    label: t('Fetch attachments by themselves up to'),
    description: t('A file a message carries, up to this size, is fetched as soon as the message is stored and kept; a larger one is fetched when you open it.'),
    details: [t('A file whose size the service does not state is fetched up to this size and stops there. Nothing is ever deleted by this; while the disk is low it pauses by itself.'), t('It is also the most an agent may keep with one streamed read through an account\'s API; Off turns that read off.')],   // B-3774 (b) (主开发 r7855 (1)): the row's own words say it
    category: t('Channels'), liveApply: true,   // an everyday row: the owner's own ask (r6653)
  },
  // The per-VENDOR rows (Lark / Gmail requests per minute and per second) are DERIVED from
  // src/channel-settings.js below (deriveChannelTable, B-df40 part 3) — the Channels "Per vendor" block.
  // ── lane channel-threads (2026-09-28, spec §3.7, drain rule 20): reactions + threads ──
  'channels.reactionsPerMin': {
    type: 'number', default: 20, min: 0, max: 600, step: 5,
    label: t('Reactions: list calls per minute per account'),
    description: t('Reactions are read only for the messages an open window shows, one call per message, at most this many a minute per account (0 = never list — reactions arrive only as live events). Checked before the account\'s per-minute vendor budget, so reading reactions never takes the budget new messages need.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.reactionsTtlMin': {
    type: 'number', default: 10, min: 1, max: 1440, step: 1,
    label: t('Reactions: minutes a fetched list stays fresh'),
    description: t('A visible message whose reactions were read within this many minutes is not read again; the chips show the stored count and their tooltip says how old it is.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.threadFloorSec': {
    type: 'number', default: 60, min: 10, max: 3600, step: 10,
    label: t('Threads: seconds between two loads of one thread'),
    description: t('Opening a thread loads its replies from the vendor (where they are not listed with the conversation — Lark topics); the same thread is loaded again at most this often.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // lane lark-threads (A2, 2026-10-01): THE RECENT-ROOTS RECHECK — a message read before anyone answered it in a thread
  // (Lark names the thread on its first message only once the thread exists) is found again by re-reading each active
  // conversation's newest page this often (and at once on the owner's Refresh)
  'channels.threadRecheckSec': {
    type: 'number', default: 3600, min: 300, max: 86400, step: 300,
    label: t('Threads: seconds between two checks of a chat for new threads'),
    description: t('Where thread replies are not listed with the conversation (Lark, Slack), a message read before anyone replied to it in a thread is found again by re-reading the newest page of each chat active in the last 14 days this often — one request per chat. In Slack the same page also finds new replies in threads that nobody has open. Pressing Refresh in a chat checks it at once.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // lane dc-channels-manifest (rv C4 / F8): each vendor's OPTION rows (how a person is named, the relay page …) are
  // declared in its manifest's settings table (`options`) and derived here, in place — this file names no vendor
  ...channelOptionRows(),
  // lane lark-search-poll (B-5aab, design §8 + owner decision 4): THE CHANGE FEED — one account-wide search per tick
  // names every conversation with a new message (Lark: groups, single chats, thread replies)
  'channels.feedEverySec': {
    type: 'number', default: 30, min: 10, max: 300, step: 5,
    label: t('New-message search: seconds between two searches'),
    description: t('An account that offers a new-message search (Lark) asks it this often which conversations have new messages — one request finds them all, including single chats and thread replies.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.feedOverlapSec': {
    type: 'number', default: 60, min: 30, max: 600, step: 10,
    label: t('New-message search: seconds each search re-reads'),
    description: t('Each search also covers the last seconds of the previous one, so a message the vendor indexes late is still found. At least 30.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.feedBackfillDays': {
    type: 'number', default: 7, min: 0, max: 30, step: 1,
    label: t('New-message search: days of single chats found at first'),
    description: t('The first search after an account is connected (or re-authorized) also lists the single chats of this many days — as read, waking nobody. 0 = only new ones.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  'channels.relaxedPollSec': {
    type: 'number', default: 300, min: 60, max: 900, step: 30,
    label: t('Once the search finds everything: seconds between checks of each chat'),
    description: t('When the search has been measured to find every new message (at most 2 % missed over 200), each conversation is still checked on its own at least this often — an open window stays at the fast cadence. If the search starts missing messages, the normal cadence returns by itself.'),
    tier: 'advanced',
    category: t('Channels'), liveApply: true,
  },
  // ── Channels outbox GUARDS (design §9.1, decision 9, P3): they stack on
  //    the channel policy and can only TIGHTEN it. Audit is always on and is
  //    not a setting. Off-hours needs a time zone; without one that guard is
  //    OFF, never guessed.
  'channels.guardLinksReview': {
    type: 'boolean', default: true,
    label: t('Outbox: a message with a link always needs your approval'),
    description: t('A proposal whose text carries a link goes to review even on a channel whose policy is "send directly". A guard can only tighten a policy, never relax it. Also switched in the policy row (a conversation\'s or an account\'s Reach & policy…).'),
    category: t('Channels'), liveApply: true,
  },
  'channels.guardAttachmentsReview': {
    type: 'boolean', default: true,
    label: t('Outbox: a message with an attachment always needs your approval'),
    description: t('A proposal carrying an attachment goes to review even on a "send directly" channel. Off = an agent with send authority on a "send directly" channel sends files without asking. Also switched in the policy row (a conversation\'s or an account\'s Reach & policy…).'),
    category: t('Channels'), liveApply: true,
  },
  'channels.guardOffHours': {
    type: 'boolean', default: true,
    label: t('Outbox: outside working hours every message needs your approval'),
    description: t('Applies once a working-hours time zone is set below. Off = an agent with send authority on a "send directly" channel sends at any hour. Also switched in the policy row (a conversation\'s or an account\'s Reach & policy…).'),
    category: t('Channels'), liveApply: true,
  },
  'channels.offHoursTz': {
    type: 'string', default: '',
    label: t('Outbox: working-hours time zone (empty = the off-hours guard is off)'),
    description: t('An IANA zone such as Asia/Shanghai or America/Los_Angeles. Outside working hours every proposal goes to review. Leave empty and nothing is guessed: a wrong zone would silently send everything (or nothing) to review.'),
    category: t('Channels'), liveApply: true,
  },
  'channels.offHoursStart': {
    type: 'string', default: '09:00',
    label: t('Outbox: working hours start (HH:MM)'),
    description: t('Only used when the time zone above is set. Mon–Fri.'),
    when: { setting: 'channels.offHoursTz', isNot: '' },
    category: t('Channels'), liveApply: true,
  },
  'channels.offHoursEnd': {
    type: 'string', default: '18:00',
    label: t('Outbox: working hours end (HH:MM)'),
    description: t('Only used when the time zone above is set.'),
    when: { setting: 'channels.offHoursTz', isNot: '' },
    category: t('Channels'), liveApply: true,
  },
  // ── The sender honesty line (design §9.5, decision 17 as overruled, P4):
  //    OFF by default. The message goes out as the user's own words; who the
  //    other side will see is said on the approval card and in the receipt.
  //    Each adapter row can override this default (Channels panel).
  // lane attention-policy (owner 2026-10-13: "应该允许禁用原来的固定规则，或者直接加个配置选项可以改怎么判断需关注"): WHAT
  // LANDS ON THE FIRST SCREEN IS THE OWNER'S POLICY (src/channel-focus.js attentionPolicy) — ONE block (`block:
  // 'attention'`), drawn by the Settings window under its own head AND by the Channels first screen's ⚙ door with the
  // SAME row renderer (settings-ui renderBlock). Two rows store nothing here: the preset SETS the rule rows + the
  // judge's switch (`store: 'derived'`), and the judge's row IS the LLM plugin's `attention` feature (`store:
  // {plugin, feature}` — read from GET /api/plugins, written through the plugin's own config door; never a second flag).
  'channels.attention.preset': {
    type: 'enum', radio: true, store: 'derived', default: 'both', ...ATTENTION_BLOCK,
    options: [
      { value: 'both', label: t('Fixed rules + the judge (default)') },
      { value: 'judge', label: t('Only the judge') },
      { value: 'rules', label: t('Only the fixed rules') },
    ],
    label: t('How "needs attention" is decided'),
    description: t('A shortcut that sets this section\'s switches. Change any switch and this shows the mix you have.'),
  },
  'channels.attention.rule.direct': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('Someone wrote to me directly and I have not read it'),
    description: t('A one-to-one chat with unread messages from the last 24 hours (an app or bot never counts).'),
  },
  'channels.attention.rule.at-you': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('Someone @-mentioned me and I have not read it'),
    description: t('A message in a group or a one-to-one chat that names you with @, from the last 24 hours, that you have not read.'),
  },
  'channels.attention.rule.awaiting': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('A message waiting for my approval to send'),
    description: t('A draft or a reply sitting in the Outbox until you approve it.'),
  },
  'channels.attention.rule.assigned': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('Handed to an agent or a group, and it acted on it'),
    description: t('A conversation you handed over; a whole-account or pattern hand-over lists it once the agent was woken for it in the last 24 hours.'),
  },
  'channels.attention.rule.read': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('An agent read it (or new messages came after it read)'),
    description: t('An agent read the conversation in the last 24 hours.'),
  },
  'channels.attention.rule.held': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('A wake held for me'),
    description: t('An agent was not woken for new messages here (refused, or no lane to reach it) in the last 7 days.'),
  },
  'channels.attention.rule.unknown': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('A send whose delivery is unknown'),
    description: t('A message went out but the service never said whether it arrived.'),
  },
  'channels.attention.rule.replied': {
    type: 'boolean', default: true, ...ATTENTION_BLOCK,
    label: t('I replied in the last 24 hours'),
    description: t('A conversation where your own message is from the last 24 hours.'),
  },
  'channels.attention.judge': {
    type: 'boolean', default: false, store: { plugin: 'llm', feature: 'attention' }, fact: 'attention-today', ...ATTENTION_BLOCK,
    label: t('Let the judging model pick what needs me (LLM plugin)'),
    description: t('The LLM plugin\'s own switch, shown here too. It judges the rows no switch above lists; with the plugin turned off nothing is judged.'),
  },
  // decision.attentionBlock / decision.threshold: DERIVED from src/plugin-settings.js (the llm table, `path`
  // keeps the legacy spelling — zero migration); read SERVER-side by src/server/channels-attention.js via serverSetting
  'channels.senderHonestyLine': {
    type: 'boolean', default: false,
    label: t('Outbox: append a "drafted by <agent>" line to messages an agent drafted'),
    description: t('OFF (recommended): a message goes out exactly as you approved it. ON: an agent-drafted message ends with one line naming the drafting agent. Your own drafts never get one. Each channel can override this in the Channels panel. Either way the approval card and the receipt say who the recipient will see.'),
    category: t('Channels'), liveApply: true,
  },
  'pool.reserveFloorPct': {
    type: 'number', default: 15, min: 0, max: 90, step: 5,
    label: t('Keep this much of each account\u2019s weekly quota in reserve (%)'),
    description: t('The account pool drains the member whose weekly window resets soonest, which is right while there is a choice about when to burn quota — measured, it took one account from 60% to 95% of its weekly window in 12.4 hours. Below this floor a member stops being a VOLUNTARY switch target: it still serves its own conversations, and a conversation whose current account is genuinely dead may still escape onto it. 0 = no floor (the pre-2026-09 behaviour).'),
    category: t('Spending'), liveApply: true,
  },
  'pool.avoidOverageMembers': {
    type: 'boolean', default: false,
    label: t('Say when a conversation goes to an account billing paid overage'),
    description: t('An account billing paid overage is always used last: after every account with quota left that can take the conversation. With this on, a move onto such an account says so. Such an account wears a money icon in the quota panels either way.'),   // B-87fd (1) (主开发 r4668 / r4744): the ranking puts such an account last whatever this says; this names the bar only
    category: t('Spending'), liveApply: true,
  },
  'accounts.onDemandQuotaRefresh': {
    type: 'enum', default: 'manual',
    options: [
      { value: 'manual', label: t('Manual (⟳ button)') },
      { value: 'auto', label: t('Auto on popup open (when >30 min stale)') },
      { value: 'auto-cli', label: t('Auto via the CLI (burn-aware background refresh)') },
      { value: 'off', label: t('Off (never contact Anthropic)') },
    ],
    label: t('Claude usage refresh (model-scoped limits like Fable)'),
    // ONE VENDOR (lane usage-predict, 2026-11-16 — the owner's «fable是antigravity吗？»): this row governs Claude's reads only;
    // Antigravity's automatic reads have their own row (antigravity.autoUsageReads, src/harness-settings.js)
    description: t('Reads each Claude account’s limits (model-scoped ones like Fable) from Anthropic. Manual: only when you press ⟳ (at most once a minute per account), plus the few reads VibeSpace needs to continue a stopped conversation. Auto on popup open: also once when you open the quota popup and its reading is over 30 minutes old. Auto via the CLI: the official claude CLI reads /usage in the background — sooner while an account burns quota, never for an idle one. Off: never contacts Anthropic; the popup hides its ⟳, and Refresh usage in Manage agents says it is off.'),
    category: t('Session'), liveApply: true,
  },
  'usage.dashboard': {
    type: 'json', default: null,
    label: t('Usage dashboard panels'),
    description: t('The configurable panel layout of the Usage window ({metric, dim, chart, span, topN} per panel). Managed by the Usage window itself (Panels… menu, per-panel ✎/⋯); edit by hand only if you know what you are doing.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'telemetry.enabled': {
    type: 'boolean', default: true,
    label: t('Local diagnostics (errors + feature usage)'),
    description: t('Records page errors, boot crashes and coarse feature events (window opened, session created — names only, never content) into data/telemetry/ on THIS server. Nothing leaves your instance unless a forward URL is set below. The Diagnostics report reads it.'),
    door: 'diagnostics',   // B-7aef: the report's door on the row's own line (settings-ui.js SETTINGS_DOORS) — the words name no menu path
    category: t('Session'), liveApply: true,
  },
  'telemetry.loopHoldSampling': {   // lane hub-loop-stalls: THE off switch of the hold sampler (src/server/sync-fs-witness.js reads it at every beat)
    type: 'boolean', default: true,
    label: t('Name the code that holds the server'),
    description: t('When the server stops answering for a second or more, a helper thread asks it which of its own functions is running (a few times per hold, at most 20 holds an hour) and writes the answer in the journal and in ⚙ Diagnostics — function names and file lines of VibeSpace’s own code only. Off: nothing interrupts the server; the journal still says how long it was held and whether it was running, waiting in the system or waiting for a processor.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'telemetry.forwardUrl': {
    type: 'text', default: '',
    label: t('Forward diagnostics to a central collector (URL)'),
    description: t('Optional, for team deployments: POST event batches (with an anonymous per-instance id) to this URL so one maintainer can see errors across all instances. Leave empty to keep everything local.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'telemetry.forwardToken': {
    type: 'text', default: '',
    label: t('Central collector token'),
    description: t('Sent as a Bearer Authorization header with forwarded batches when the collector requires a shared token (a VibeSpace collector always does). Leave empty if none is required.'),
    when: { setting: 'telemetry.forwardUrl', isNot: '' },
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'usage.otelTruth': {
    type: 'boolean', default: true,
    label: t('Per-request billing truth (local telemetry)'),
    description: t('New LOCAL claude sessions export the CLI’s own OpenTelemetry api_request events to this VibeSpace instance over loopback (never to any external endpoint). Each event names the organization that ACTUALLY billed the request, so the usage ledger, quota estimates and pool decisions stay correct even while a running session still holds a pre-switch token after a pool account switch. Zero extra Anthropic traffic — the CLI pushes locally. Applies to sessions started after the change.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  // lane cli-self-measure (2026-11-09, the owner: «每次更新都要重新测量也太弱智了？»): the hub checks a new Claude Code ITSELF —
  // src/server/cli-self-measure.js forks the release road's measurement (fake token, loopback stand-in, nothing leaves the
  // machine); off = the release road only (a VibeSpace update that has measured the version places those accounts)
  'accounts.cliSelfMeasure': {
    type: 'boolean', default: true,
    label: t('Check a new Claude Code version on this machine'),
    description: t('ON (recommended): when Claude Code updates to a version VibeSpace has no record of, the hub checks on this machine how the new version uses an account’s long-lived token — with a fake token and a local stand-in server, so nothing leaves the machine — and the accounts that hold only such a token rejoin the pool when it passes, about five minutes later. A version whose program file does not say its models is asked for them once, the same way. OFF: those accounts wait until you update VibeSpace to a release that has measured the version. Linux hubs; the check needs strace.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'accounts.activeUsagePolling': {
    type: 'boolean', default: false, confirmOn: true,
    label: t('⚠ Actively poll subscription usage (automation risk)'),
    description: t('OFF (recommended): usage bars are captured passively from your live terminal sessions — VibeSpace never contacts Anthropic on its own. Turning this ON restores the old behavior: the server calls Anthropic’s usage endpoint on a ~90s timer with each subscription’s token, even for idle accounts. That off-CLI, fixed-cadence, non-human traffic is exactly what can get a Pro/Max account flagged as automated and BANNED — a real account was banned+refunded for this. Only enable it if you accept that risk (e.g. to see live usage for chat-only or idle accounts).'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },

  'taskbar.toastSeconds': {
    type: 'number', default: 6, min: 2, max: 60,
    label: t('Notification popup duration (seconds)'),
    description: t('How long toast cards (new inbox items, errors, confirmations) stay on screen. They appear next to the inbox button and every one is kept in the inbox popup’s Notifications tab.'),
    tier: 'advanced',
    category: t('Toolbar & Layout'), liveApply: true,
  },
  'mounts.vfsCacheMaxSizeGB': {
    type: 'number', default: 10, min: 1, max: 500,
    label: t('Storage mount cache size (GB)'),
    description: t('Per-mount disk budget for the rclone read/write cache (vfs-cache-mode full). Reads are cached chunk-wise on local disk; writes land locally and upload in the background — the cache survives crashes and resumes uploading on reconnect. Applied when a mount (re)connects.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },
  'mounts.mainThreadSyncGuard': {   // lane hub-fuse-sync-guard: a NEW guard, on from the start (src/server/sync-fs-witness.js)
    type: 'boolean', default: true,
    label: t("Never let the server wait on a storage mount"),
    description: t("The server refuses any synchronous file call on a storage mount (rclone, SMB, WebDAV, a storage you added) from its main loop, so a slow or stuck mount can no longer freeze VibeSpace. Turn it off only if a refusal breaks something you need: the call then runs and is only logged. Either way the journal names any file call that holds the server."),
    tier: 'advanced',
    category: t('Session'), liveApply: true, fact: 'data-folder',   // B-8797 (lane hub-loop-stalls, r5195): WHERE VibeSpace's own records live — words, no press (the guard never refuses that folder: it is the instance's own)
  },
  'mounts.vfsCacheRoot': {   // lane vfs-cache-local (B-4997): empty = the PURE rule in src/vfs-cache-place.js decides
    type: 'string', default: '',
    label: t('Storage mount cache folder'),
    description: t('Where the rclone read/write caches of storage mounts live. Empty = VibeSpace decides: a local disk (~/.cache/vibespace/vfs-cache) when the data folder sits on a network filesystem, else the data folder. A cache moves only at a reconnect with nothing waiting to upload — never copied. VIBESPACE_VFS_CACHE_DIR overrides this.'),
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },

  'mounts.onedriveHttp1': {   // 主开发 r10191 / r10195 (the owner's word, 2026-12-08): OneDrive mounts default to HTTP/1.1 — src/mount-argv.js httpArgs, read at a mount's start only
    type: 'boolean', default: true,
    label: t('OneDrive storage: use HTTP/1.1'),
    description: t('ON (default): OneDrive storage mounts talk to OneDrive over HTTP/1.1 instead of HTTP/2. A change takes effect when a mount next connects; a mount connected before keeps its current way until then.'),
    details: [t('Why: under HTTP/2 the mount program (rclone) keeps sending requests on a connection that has stopped replying, for as long as another request is written to it within its timeout; under HTTP/1.1 it leaves such a connection after the timeout, and other requests use connections of their own. This was measured on the program against a stand-in server; it does not say why a connection stops replying. ON passes rclone --disable-http2 to OneDrive mounts only.')],
    tier: 'advanced',
    category: t('Session'), liveApply: true,
  },

  // ── Sidebar ──
  'sidebar.defaultTab': {
    type: 'enum', default: 'folders',
    options: [
      { value: 'folders', label: t('Folders (sessions by directory)') },
      { value: 'tasks', label: t('Task Groups') },
      { value: 'mounts', label: t('Remote') },
    ],
    label: t('Default sidebar tab'),
    description: t('Which sidebar tab opens on page load'),
    category: t('Sidebar'), liveApply: false,
  },
  'tasks.autoStyleOrder': {
    type: 'enum', default: 'interleaved',
    options: [
      { value: 'interleaved', label: t('All dimensions from the start (textures early)') },
      { value: 'solid-first', label: t('Solid colors first (textures after 36 groups)') },
    ],
    label: t('Task Group auto-style order'),
    description: t('How automatic Task Group styles are sequenced. "All dimensions" cycles lightness bands AND line-style textures from the first groups (maximum visual difference — the 4th group is already dashed); "Solid first" uses 36 solid color slots before any texture (a cleaner look for small setups). Applies live; changing it re-renders existing auto styles.'),
    category: t('Sidebar'), liveApply: true,
  },
  'sidebar.defaultBoardView': {
    type: 'enum', default: 'groups',
    options: [
      { value: 'groups', label: t('Groups (board with member sessions)') },
      { value: 'tasks', label: t('Tasks (flat list, sorted by urgency)') },
    ],
    label: t('Task Groups tab: default view'),
    description: t('Which sub-view the Task Groups tab shows on page load'),
    category: t('Sidebar'), liveApply: false,
  },
  'sidebar.defaultStatusFilter': {
    type: 'multiSelect', default: ['live', 'tmux', 'external', 'stopped'],
    options: [
      { value: 'live', label: t('Live') },
      { value: 'tmux', label: 'Tmux' },
      { value: 'external', label: t('External') },
      { value: 'stopped', label: t('Stopped') },
      { value: 'archived', label: t('Archived') },
    ],
    label: t('Default status filter'),
    description: t('Which session statuses to show by default'),
    category: t('Sidebar'), liveApply: false,
  },
  'sidebar.enableStatusQuickTabs': {
    type: 'boolean', default: false, label: t('Status quick tabs'),
    description: t('Show quick-filter tabs (ALL/LIVE/STOP/...) below the search bar'),
    category: t('Sidebar'), liveApply: false,
  },

  // ── Session Card ──
  'sessionCard.clickBehavior': {
    type: 'enum', default: 'focus',
    options: [
      { value: 'focus', label: t('Focus window') },
      { value: 'expand', label: t('Expand card') },
      { value: 'flash', label: t('Flash window') },
      { value: 'goto', label: t('Go to window (switch desktop + flash)') },
    ],
    label: t('Card click behavior'),
    description: t('What happens when clicking a session card: focus/open the window, expand card details, or flash/bounce the window'),
    category: t('Session Card'), liveApply: true,
  },
  'sessionCard.findMode': {
    type: 'enum', default: 'find',
    options: [
      { value: 'find', label: t('Find (flash in place)') },
      { value: 'goto', label: t('GoTo (switch desktop + flash)') },
    ],
    label: t('Find button mode'),
    description: t('Default behavior for the Find button in session cards'),
    category: t('Session Card'), liveApply: true,
  },
  'sessionCard.clickToCopy': {
    type: 'boolean', default: false, label: t('Click detail values to copy'),
    description: t('Click on ID, Path, Time, or Tasks values to copy them to clipboard'),
    category: t('Session Card'), liveApply: true,
  },
  'sessionCard.visibleFields': {
    type: 'multiSelect', default: ['id', 'backend', 'cwd', 'started', 'status', 'groups'],
    options: [
      { value: 'id', label: t('Session ID') },
      { value: 'backend', label: t('Agent Backend / Role') },
      { value: 'cwd', label: t('Working Directory') },
      { value: 'started', label: t('Started Time') },
      { value: 'status', label: t('Status') },
      { value: 'groups', label: t('Task Groups') },
    ],
    label: t('Visible detail fields'),
    description: t('Choose which fields to show in the expanded session card'),
    category: t('Session Card'), liveApply: true,
  },
};

// RETIRED KEYS (B-df40 part 1): a key listed there never comes back as a row — scripts/test-architecture.mjs 44d.
// PURE (CJS), shared by identity with the boot migration 2026-10-settings-rows-retired that strips the stored values.
export { RETIRED_SETTING_KEYS } from '../retired-settings.js';

// ── HARNESS SECTIONS ARE DERIVED (docs/design-harness-settings.zh.md §4) ──
// The Claude / Codex / OpenCode categories are not hand-written rows any more:
// every row comes from the harness's DECLARED table in src/harness-settings.js
// (the same object the server reads through harnessSetting() and the
// descriptor carries by identity), re-wrapped with the real t() here so the
// same English key hits the same zh/ja entry. The persisted path is
// `${prefix}.${key}` — byte-identical to the old literal keys, so nothing in
// data/settings.json moves. Each derived entry also carries `harness` (the
// prefix) and `apply` (spawn | server | cli-config) so the Settings window can
// say WHERE a value goes and, for a cli-config row, WHICH machines it reached
// (the apply chip + receipts). scripts/test-harness-settings.mjs pins the
// derived rows field-equal to the pre-derivation schema snapshot.
const HARNESS_SETTING_OWNERS = new Map(); // prefix → { category, paths[], table }
function deriveHarnessRow(tbl, r) {
  const entry = { type: r.type, default: r.default, label: t(r.label), description: t(r.description), category: t(tbl.category), liveApply: true, harness: tbl.prefix, apply: r.apply };
  if (r.options) entry.options = r.options.map((o) => ({ value: o.value, label: t(o.label) }));
  if (Array.isArray(r.details)) entry.details = r.details.map((d) => t(d)); // lane ui-plain-words: a harness row's long rule folds too
  if (typeof r.placeholder === 'string') entry.placeholder = t(r.placeholder);   // r4483: a combobox row's typed field says what it takes
  if (typeof r.fact === 'string') entry.fact = r.fact;                           // r4483: the row's fact line (settings-ui draws it by this tag)
  for (const k of ['combobox', 'min', 'max', 'step', 'storeDefault', 'unsetFollows']) if (r[k] !== undefined) entry[k] = r[k];   // + the U2 pair (src/harness-settings.js unsetValue): the store keeps the person's own default; a row nobody set follows
  // the view fields (settings-view.js): the row's own tier, and the TABLE's `when` on every row of it
  // (`when: { harness: 'codex' }` hides the whole Codex section where that CLI is not installed)
  if (r.tier !== undefined) entry.tier = r.tier;
  const when = [...whenClauses(tbl.when), ...whenClauses(r.when)];
  if (when.length) entry.when = when.length === 1 ? when[0] : when;
  return entry;
}
function deriveHarnessTable(tbl) {
  const paths = [];
  for (const r of tbl.rows) { const p = settingPath(tbl.prefix, r.key); SETTINGS_SCHEMA[p] = deriveHarnessRow(tbl, r); paths.push(p); }
  HARNESS_SETTING_OWNERS.set(tbl.prefix, { category: t(tbl.category), paths, table: tbl });
  return paths;
}
for (const tbl of Object.values(HARNESS_SETTINGS)) deriveHarnessTable(withWords(tbl));   // B-82b8: the table joined to its words — the shape it always had
/** A CONTRIBUTED harness's table (design §7; arrives on /api/home): validated
 *  with the contributor rules — its prefix must be its own id, never a
 *  built-in namespace — then derived exactly like a built-in one. Mirrors
 *  registerPluginSettings below. Throws on an invalid table. */
export function registerHarnessSettings(id, table) {
  const errs = checkTable(table, { contributed: { id } });
  if (errs.length) throw new Error(`harness settings for '${id}' refused: ${errs.join('; ')}`);
  unregisterHarnessSettings(id);
  const paths = deriveHarnessTable(table);
  const cat = t(table.category);
  if (paths.length && !SETTINGS_CATEGORIES.includes(cat)) SETTINGS_CATEGORIES.push(cat);
  return paths;
}
export function unregisterHarnessSettings(id) {
  if (Object.prototype.hasOwnProperty.call(HARNESS_SETTINGS, id)) throw new Error(`harness '${id}' is built-in; its settings cannot be unregistered`);
  const own = HARNESS_SETTING_OWNERS.get(id);
  if (!own) return false;
  for (const p of own.paths) delete SETTINGS_SCHEMA[p];
  HARNESS_SETTING_OWNERS.delete(id);
  if (![...HARNESS_SETTING_OWNERS.values()].some((o) => o.category === own.category)) {
    const i = SETTINGS_CATEGORIES.indexOf(own.category);
    if (i >= 0) SETTINGS_CATEGORIES.splice(i, 1);
  }
  return true;
}
/** The harness whose section a category is (built-in or registered), with the
 *  CLI config files its cli-config rows write — for the section's intro line
 *  and the per-row apply chip. null for a non-harness category. */
export function harnessSectionFor(category) {
  for (const [prefix, own] of HARNESS_SETTING_OWNERS) {
    if (own.category !== category) continue;
    const files = Object.entries(own.table.files || {}).map(([id, f]) => ({ id, rel: '~/' + f.rel.join('/'), format: f.format }));
    const written = new Set(rowsOfKind(own.table, 'cli-config').map((r) => r.apply.file));
    return { prefix, files: files.filter((f) => written.has(f.id)) };
  }
  return null;
}
/** `~/.claude/settings.json` for a (prefix, file id) — the display path of a cli-config row's target. */
export function harnessFileRel(prefix, fileId) {
  const own = HARNESS_SETTING_OWNERS.get(prefix);
  const f = own && own.table.files && own.table.files[fileId];
  return f ? '~/' + f.rel.join('/') : null;
}
/** THE ROW A CHIP OF THE CHAT HAS A DOOR TO (row B-8a5c): the row of `harness`'s table that declares `chip` (src/harness-settings.js
 *  ROW_CHIPS), with its settings key — or null: a harness whose table names no such row draws no door. Read from the table,
 *  never by a harness's id. `words` = the present value as the Settings row says it: an option's label, else the typed text. */
export function chipSettingOf(harness, chip, get) {
  const own = HARNESS_SETTING_OWNERS.get(harness);
  const r = own && own.table.rows.find((x) => x.chip === chip);
  if (!r) return null;
  const key = settingPath(own.table.prefix, r.key), row = SETTINGS_SCHEMA[key];
  const v = String((typeof get === 'function' ? get(key) : undefined) ?? row.default);
  return { key, label: row.label, words: (row.options || []).find((o) => o.value === v)?.label ?? v };
}
export function harnessSettingPaths(prefix) { return [...(HARNESS_SETTING_OWNERS.get(prefix)?.paths || [])]; }
/** The section title of a harness prefix ('Codex') — the name in "the Codex CLI is not installed on this machine". */
export function harnessCategory(prefix) { return HARNESS_SETTING_OWNERS.get(prefix)?.category || null; }

// ── Per-VENDOR channel rows, DERIVED (B-df40 part 3, the design desk's settings-cleanup §2 P3) ──
// The harness precedent applied to channel adapters: src/channel-settings.js declares each vendor's budget / pace rows
// ONCE; the adapter's caps spread them, the engine's SETTING_BOUNDS derives its bounds from them, and here each becomes
// a Channels row under today's key (`channels.budgetLarkPerMin` …). Every derived row is advanced (a per-minute or
// per-second pace — the tier rule), matters only while an account of that vendor is linked (`when: { channel }`), and
// carries `channel` (the Settings window draws it in the "Per vendor" block with "Read by the Channels engine · Lark").
const CHANNEL_SETTING_OWNERS = new Map(); // vendor → { vendorName, paths[] }
function deriveChannelRow(tbl, r) {
  return {
    type: r.type, default: r.default, min: r.min, max: r.max, ...(r.step !== undefined ? { step: r.step } : {}),
    label: t(r.label), description: t(r.description),
    tier: 'advanced', when: { channel: tbl.vendor },
    category: t('Channels'), liveApply: true, channel: tbl.vendor,
  };
}
function deriveChannelTable(tbl) {
  const paths = [];
  for (const r of tbl.rows) { const p = channelSettingPath(r.key); SETTINGS_SCHEMA[p] = deriveChannelRow(tbl, r); paths.push(p); }
  CHANNEL_SETTING_OWNERS.set(tbl.vendor, { vendorName: tbl.vendorName, paths });
  return paths;
}
for (const tbl of Object.values(CHANNEL_SETTINGS)) deriveChannelTable(tbl);
/** lane dc-channels-manifest (rv C4 / F8): every vendor's OPTION rows (`options` of its table — a person's name form,
 *  a relay page …), as the schema rows they were written as by hand: the declared view fields, `when: { channel }`,
 *  under `channels.<key>`. Spread in place inside SETTINGS_SCHEMA (the Settings window keeps their order). */
function channelOptionRows() {
  const out = {};
  for (const tbl of Object.values(CHANNEL_SETTINGS)) for (const r of tbl.options || []) {
    out[channelSettingPath(r.key)] = {
      type: r.type, default: r.default, ...(r.options ? { options: r.options.map((o) => ({ value: o.value, label: t(o.label) })) } : {}),
      label: t(r.label), description: t(r.description), when: { channel: tbl.vendor }, ...(r.tier ? { tier: r.tier } : {}),
      category: t('Channels'), liveApply: true,
    };
  }
  return out;
}
/** The settings paths a vendor's table derived (`['channels.budgetLarkPerMin', 'channels.larkRequestsPerSec']`). */
export function channelSettingPaths(vendor) { return [...(CHANNEL_SETTING_OWNERS.get(vendor)?.paths || [])]; }
/** A channel vendor's name in the user's language ('Lark', 'Gmail'); a vendor without a table reads its slug capitalised. */
export function channelVendorName(vendor) {
  const own = CHANNEL_SETTING_OWNERS.get(vendor);
  // ui-words: a channel vendor with no table of its own: its slug as its name (a brand)
  return own ? t(own.vendorName) : String(vendor || '').charAt(0).toUpperCase() + String(vendor || '').slice(1);
}


// Ordered category list for UI rendering.
//
// THIS LIST IS THE RENDER LOOP, NOT A HINT. SettingsUI._renderContent groups
// every row by `schema.category` and then renders by iterating THIS ARRAY — a
// category that is missing here is grouped into a bucket nobody reads, so its
// rows are unreachable in the product AND invisible to search ("No settings
// match your search."). Measured on this file before the fix: 118 settings,
// 108 rendered, 10 dropped — the seven `Spending` rows (every money ceiling,
// the overage consent and the EDF reserve floor, while three shipped strings
// told the user to go to "Settings → Spending") and the three `OpenCode` rows,
// which had been invisible since they shipped.
// scripts/test-architecture.mjs §44 is the census that makes the next omission
// fail the BUILD; adding a category here is the whole fix.
// The ORDER follows docs/settings.md's "All Settings Reference" so the nav and
// the manual read the same way top to bottom — a convention, not an enforced
// invariant: §44 asserts MEMBERSHIP (which is what makes a setting reachable),
// never the sequence.
const SETTINGS_CATEGORIES = [
  t('Toolbar & Layout'),
  t('Window'),
  t('Terminal'),
  t('Chat'),
  t('Session'),
  t('Integration'),
  t('Background Work'),
  t('Spending'),
  t('Agent browser'),
  t('Desktop apps'),
  t('Channels'),
  t('Claude'),
  t('Codex'),
  t('OpenCode'),
  t('Antigravity CLI'),
  t('Sidebar'),
  t('Session Card'),
  t('Mobile'),
];

// ── PLUGIN-CONTRIBUTED SETTINGS (Plugin Ph4, 2.369.30 — docs/plugins.md) ──
// `contributes.settings[]` of an ENABLED plugin registers here as
// `plugin.<id>.<key>` under the category "Plugin: <label>". The Settings
// window, SettingsManager (sparse storage + settings-updated WS sync) and the
// plugin host API all read SETTINGS_SCHEMA live, so registering is the only
// step; unregister on disable removes the rows (stored values stay in the
// sparse store, harmless, and come back when the plugin is re-enabled).
// REGISTRATION FUNCTIONS ONLY — nothing outside this module mutates the
// schema object or the category list directly.
const PLUGIN_SETTING_OWNERS = new Map(); // pluginId → { category, paths[] }
export function pluginSettingPath(pluginId, key) { return `plugin.${pluginId}.${key}`; }
// lane plugin-settings-p0: a row (built-in table or a manifest's normalised contributes.settings[]) → its schema entry
const tx = (x) => (Array.isArray(x) ? t(x[0], Object.fromEntries(Object.entries(x[1] || {}).map(([k, v]) => [k, tx(v)]))) : t(x));
function derivePluginRow(pluginId, category, r) {
  const entry = { label: tx(r.label), description: r.description === undefined ? '' : tx(r.description), category, liveApply: true, plugin: pluginId, type: r.type, default: r.default };
  if (r.type === 'number') Object.assign(entry, { min: r.min, max: r.max, step: r.step });
  if (r.options) entry.options = r.options.map((o) => ({ value: o.value, label: tx(o.label) }));
  for (const k of ['multiline', 'maxLength', 'draft', 'tier']) if (r[k] !== undefined) entry[k] = r[k];
  if (r.apply !== undefined) entry.pluginApply = r.apply;
  return entry;
}
function derivePluginTable(pluginId, label, rows) {
  const category = t('Plugin: {name}', { name: label ? t(label) : pluginId });   // a built-in plugin's label in the reader's words
  const paths = [];
  for (const r of rows) { const path = pluginRowPath(pluginId, r); SETTINGS_SCHEMA[path] = derivePluginRow(pluginId, category, r); paths.push(path); }
  if (paths.length && !SETTINGS_CATEGORIES.includes(category)) SETTINGS_CATEGORIES.push(category);
  PLUGIN_SETTING_OWNERS.set(pluginId, { category, paths, builtin: Object.prototype.hasOwnProperty.call(PLUGIN_SETTINGS, pluginId) });
  return paths;
}
for (const [id, tbl] of Object.entries(PLUGIN_SETTINGS)) derivePluginTable(id, tbl.label, tbl.rows);
// int263 seam (b): the judge's threshold and "what matters to me" are ONE row each — plugin-settings-p0's 「插件 › LLM plugin」
// rows (the threshold keeps tier advanced) — and the 「需关注 · 怎么判断」 block (the Channels ⚙ door) renders the SAME rows: one row, two doors
for (const p of ['decision.threshold', 'decision.attentionBlock']) SETTINGS_SCHEMA[p].alsoBlock = 'attention';
/** A built-in plugin's section facts for the Settings window: its id and link rows (null for any other category). */
export function pluginSectionFor(category) {
  for (const [id, own] of PLUGIN_SETTING_OWNERS) if (own.builtin && own.category === category) return { id, links: pluginLinksOf(id) };
  return null;
}
/** The category a plugin's rows live under (null when it has none) — the Plugins list's ⚙ opens it. */
export function pluginCategoryOf(pluginId) { const own = PLUGIN_SETTING_OWNERS.get(pluginId); return own ? own.category : null; }
/** A MANIFEST plugin's `contributes.settings[]` (an enabled plugin, plugin-client.js): normalised, each row through
 *  the ONE validator (checkPluginRows — a broken or secret-shaped row is dropped by itself), derived like a built-in. */
export function registerPluginSettings(pluginId, label, items) {
  if (Object.prototype.hasOwnProperty.call(PLUGIN_SETTINGS, pluginId)) throw new Error(`plugin '${pluginId}' is built-in; its settings are its table`);
  unregisterPluginSettings(pluginId);
  const rows = manifestRows(items).filter((r) => !checkPluginRows([r]).length);
  return derivePluginTable(pluginId, label, rows);
}
export function unregisterPluginSettings(pluginId) {
  const own = PLUGIN_SETTING_OWNERS.get(pluginId);
  if (!own || own.builtin) return false; // a built-in table's rows are permanent (its on-switch is not a setting)
  for (const p of own.paths) delete SETTINGS_SCHEMA[p];
  PLUGIN_SETTING_OWNERS.delete(pluginId);
  if (![...PLUGIN_SETTING_OWNERS.values()].some((o) => o.category === own.category)) {
    const i = SETTINGS_CATEGORIES.indexOf(own.category);
    if (i >= 0) SETTINGS_CATEGORIES.splice(i, 1);
  }
  return true;
}

// ── SETTINGS GROUPS (2.369.132, owner: "所有设置界面也可以做一下设置分级") ──
// The nav is a TREE: group heads over the categories. SETTINGS_CATEGORIES stays
// the census of what renders (§44); a group only ORDERS and FOLDS. Every
// category maps to exactly one group (test-architecture pins it); a category
// no group names falls into the trailing groups by rule — a plugin's
// "Plugin: <label>" under Plugins, anything else under Other — never dropped.
const SETTINGS_GROUPS = [
  { id: 'appearance', label: t('Appearance & layout'), categories: [t('Toolbar & Layout'), t('Window'), t('Sidebar'), t('Session Card'), t('Mobile')] },
  { id: 'sessions', label: t('Sessions & chat'), categories: [t('Session'), t('Chat'), t('Terminal')] },
  { id: 'harness', label: t('Harnesses'), categories: [t('Claude'), t('Codex'), t('OpenCode'), t('Antigravity CLI')] },
  { id: 'services', label: t('Services'), categories: [t('Integration'), t('Channels'), t('Background Work'), t('Agent browser'), t('Desktop apps')] }, // Agent browser (agent browser v2, 2.369.134; the category was 'Browser' before the direction-B rename) is a service the instance runs — profiles, keeper, proxy
  { id: 'spending', label: t('Spending'), categories: [t('Spending')] },
  { id: 'plugins', label: t('Plugins'), categories: [] },
  { id: 'other', label: t('Other'), categories: [] },
];
/** The group a category belongs to (id). A contributed harness table lands in
 *  'harness'; a plugin's category in 'plugins'; anything unknown in 'other'. */
export function settingsGroupOf(category) {
  for (const g of SETTINGS_GROUPS) if (g.categories.includes(category)) return g.id;
  for (const own of HARNESS_SETTING_OWNERS.values()) if (own.category === category) return 'harness';
  if (/^Plugin: /.test(category) || [...PLUGIN_SETTING_OWNERS.values()].some((o) => o.category === category)) return 'plugins';
  return 'other';
}
/** SETTINGS_CATEGORIES re-ordered by group (the render + nav order); every
 *  listed category appears exactly once — the census set is untouched. */
export function orderedCategories(cats = SETTINGS_CATEGORIES) {
  const byGroup = new Map(SETTINGS_GROUPS.map((g) => [g.id, []]));
  for (const c of cats) byGroup.get(settingsGroupOf(c)).push(c);
  const out = [];
  for (const g of SETTINGS_GROUPS) {
    const own = byGroup.get(g.id);
    // a static group keeps its declared order, then any late-registered category of that group
    const declared = g.categories.filter((c) => own.includes(c));
    out.push(...declared, ...own.filter((c) => !declared.includes(c)));
  }
  return out;
}
export function settingsGroups() { return SETTINGS_GROUPS.map((g) => ({ id: g.id, label: g.label })); }

/** A number typed into a schema row, CLAMPED to the row's own bounds
 *  (2026-09-26, lane R2 verify: the Settings window stored 1800 for a
 *  "at most 900" row while the engine silently ran 900). `{value, bound}` —
 *  `bound` is 'max' | 'min' when the value was moved (the input then says
 *  so), null when it was in range. PURE: the input and the suites share it. */
export function clampToSchema(schema, num) {
  const n = Number(num);
  if (!schema || !Number.isFinite(n)) return { value: n, bound: null };
  if (schema.max !== undefined && n > schema.max) return { value: schema.max, bound: 'max' };
  if (schema.min !== undefined && n < schema.min) return { value: schema.min, bound: 'min' };
  return { value: n, bound: null };
}

/** A DOOR TO ONE SETTING (lane setting-doors pick 1): THE CLIENT'S SCHEMA TEST a `vibespace://settings/<key>` link is
 *  judged by (src/internal-link.js `has` — the chat, a For-you item's words, a toast): is `key` a row of the schema NOW?
 *  A derived harness / channel / plugin row counts from the moment it is registered; an own key only, never a prototype
 *  name. An unknown key stays plain text. */
export function isSettingKey(key) { return typeof key === 'string' && key !== '' && Object.hasOwn(SETTINGS_SCHEMA, key); }

export { SETTINGS_SCHEMA, SETTINGS_CATEGORIES, SETTINGS_GROUPS };
// The closed `when` tag set, the facts and the tiers (defined in settings-view.js, PURE) — exported here too,
// beside the rows they annotate: lane channel-declared-settings derives `when: { channel }` rows on this set.
export { WHEN_KINDS, WHEN_FACTS, TIERS } from './settings-view.js';
