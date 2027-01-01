/**
 * Centralized SVG icon library — all inline SVG icons in one place.
 * Uses currentColor for theme adaptation. All icons are 16x16 viewBox.
 */

const _s = (d, opts = {}) => {
  const fill = opts.fill ? 'currentColor' : 'none';
  const stroke = opts.fill ? 'none' : 'currentColor';
  const sw = opts.sw || 1.5;
  return `<svg aria-hidden="true" focusable="false" style="width:1em;height:1em;vertical-align:-0.125em" viewBox="0 0 16 16" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
};

// ── File type icons (used in file-types.js, file-explorer.js) ──
export const FILE_ICONS = {
  image:    _s('<rect x="2" y="2" width="12" height="12" rx="1.5"/><circle cx="5.5" cy="5.5" r="1.5" fill="currentColor" stroke="none"/><path d="M2 11l3-3 2 2 3-3 4 4"/>'),
  video:    _s('<rect x="1" y="3" width="10" height="10" rx="1.5"/><path d="M11 6l4-2v8l-4-2"/>'),
  audio:    _s('<path d="M6 3v10M6 3l6-1v10l-6 1"/><circle cx="3.5" cy="12" r="2.5" fill="currentColor" stroke="none"/><circle cx="9.5" cy="11" r="2.5" fill="currentColor" stroke="none"/>'),
  pdf:      _s('<path d="M4 1h6l4 4v9a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M10 1v4h4"/><text x="8" y="11.5" text-anchor="middle" font-size="5" font-weight="700" fill="currentColor" stroke="none" font-family="sans-serif">PDF</text>'),
  word:     _s('<path d="M4 1h6l4 4v9a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M10 1v4h4"/><path d="M5 8l1.5 5 1.5-3.5L9.5 13 11 8"/>'),
  sheet:    _s('<path d="M4 1h6l4 4v9a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M10 1v4h4"/><rect x="5" y="8" width="6" height="5" rx="0.6"/><path d="M5 10.5h6M8 8v5"/>'),
  slides:   _s('<path d="M4 1h6l4 4v9a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M10 1v4h4"/><rect x="5" y="8" width="6" height="5" rx="0.6"/><path d="M6.5 10h3M6.5 11.5h2"/>'),
  data:     _s('<path d="M3 1h10a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M2 5h12M2 9h12M6 1v14"/>'),
  web:      _s('<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c-2 2-2 10 0 12M8 2c2 2 2 10 0 12"/>'),
  code:     _s('<path d="M5 4L1 8l4 4M11 4l4 4-4 4"/>'),
  config:   _s('<path d="M4 1h8l2 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V3a2 2 0 012-2z"/><path d="M5 6h6M5 9h4M5 12h5"/>'),
  text:     _s('<path d="M4 1h8a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M5 5h6M5 8h6M5 11h3"/>'),
  markdown: _s('<rect x="1" y="3" width="14" height="10" rx="1.5"/><path d="M4 10V6l2 2.5L8 6v4M11 6v4M13 8l-2 2-2-2"/>'),
  shell:    _s('<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M4.5 7l2 2-2 2M8.5 11h3"/>'),
  archive:  _s('<path d="M3 5h10v8.5a1 1 0 01-1 1H4a1 1 0 01-1-1V5z"/><path d="M2 2h12v3H2z"/><path d="M8 7v1M8 9.5v1M8 12v1"/>'),
  folder:   _s('<path d="M2 4h4l2 2h6v7a1 1 0 01-1 1H3a1 1 0 01-1-1V4z"/>'),
  folderOpen: _s('<path d="M2 4h4l2 2h6v1H6L3.5 14H2V4z"/><path d="M6 7h9l-2.5 7H3.5z"/>'),
  mail:     _s('<rect x="1.5" y="3" width="13" height="10" rx="1.5"/><path d="M2 4.2l6 4.8 6-4.8"/>'),
  unknown:  _s('<path d="M4 1h6l4 4v9a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M10 1v4h4"/>'),
  python:   `<svg aria-hidden="true" focusable="false" style="width:1em;height:1em;vertical-align:-0.125em" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z"/></svg>`,
  style:    _s('<circle cx="8" cy="8" r="6"/><path d="M8 2a3 3 0 00-3 3c0 2 3 3 3 5a3 3 0 003-3c0-2-3-3-3-5z" fill="currentColor" stroke="none"/>'),
};

// ── UI icons (used across chat, session cards, toolbar, etc.) ──
export const UI_ICONS = {
  image:     FILE_ICONS.image, // image media cards (chat-renderers) share the file-type glyph
  camera:    _s('<path d="M2 5.5a1 1 0 011-1h2l1.2-1.8h3.6L11 4.5h2a1 1 0 011 1V12a1 1 0 01-1 1H3a1 1 0 01-1-1z"/><circle cx="8" cy="8.5" r="2.5"/>'), // lane phone-take-photo: the composer's 拍照 row
  folder:    FILE_ICONS.folder, // lane artifacts-by-intent: the Artifacts list's folder heads share the file-type glyph
  alert: `<svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.8v3.6" stroke-linecap="round"/><circle cx="8" cy="11" r="0.9" fill="currentColor" stroke="none"/></svg>`,
  // Tool cards
  // Classic open-end wrench (Lucide 'wrench' scaled to 16) — the old path
  // (diagonal shaft + angular head) read as an eyedropper/color picker.
  wrench:    _s('<path d="M9.8 4.2a.67.67 0 000 .93l1.07 1.07a.67.67 0 00.93 0l2.51-2.51a4 4 0 01-5.29 5.29l-4.61 4.61a1.41 1.41 0 01-2-2l4.61-4.61a4 4 0 015.29-5.29L9.8 4.2z"/>'),
  terminal:  _s('<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M4.5 7l2 2-2 2M8.5 11h3"/>'),
  robot:     _s('<rect x="3" y="4" width="10" height="9" rx="2"/><circle cx="6" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="8" r="1" fill="currentColor" stroke="none"/><path d="M8 1v3M4 7h8"/><path d="M1 8v3M15 8v3"/>'),
  workflow:  _s('<circle cx="3" cy="8" r="2"/><circle cx="13" cy="3.5" r="1.8"/><circle cx="13" cy="8" r="1.8"/><circle cx="13" cy="12.5" r="1.8"/><path d="M5 8h2M11.2 3.5H8a1 1 0 00-1 1v6a1 1 0 001 1h3.2M7 8h4"/>'),
  bellOff:   _s('<path d="M9.2 13.9a1.4 1.4 0 01-2.4 0M12.3 8.6A12 12 0 0112 5.3M4.2 4.2c-.1.4-.2.7-.2 1.1 0 4.7-2 6-2 6h9.3M12 5.3a4 4 0 00-6.2-3.3M1.3 1.3l13.4 13.4"/>'),
  lock:      _s('<rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 016 0v2"/>'),
  unlock:    _s('<rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 015.8-1"/>'),
  clipboard: _s('<path d="M5 2h6a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V5"/><path d="M6 1h4v2H6z"/>'),
  // split UX (docs/design-split-ux.zh.md R1/R4): the tab strip's ONE side-by-side button (two columns) + the swap verb
  columns:   _s('<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M8 2.5v11"/>'),
  swap:      _s('<path d="M2 5h11M10 2l3 3-3 3M14 11H3M6 8l-3 3 3 3"/>'),
  refresh:   _s('<path d="M2 8a6 6 0 0111-3M14 8a6 6 0 01-11 3"/><path d="M13 2v3h-3M3 14v-3h3"/>'),
  upload:    _s('<path d="M8 11V1M4 4l4-4 4 4"/><path d="M2 13h12"/>'),
  import:    _s('<path d="M8 1v9M4 7l4 4 4-4"/><path d="M2 13h12"/>'),
  book:      _s('<path d="M2 2h5a3 3 0 013 3v9a2 2 0 00-2-2H2zM14 2H9a3 3 0 00-3 3v9a2 2 0 012-2h6z"/>'),
  memo:      _s('<path d="M4 1h8a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V2a1 1 0 011-1z"/><path d="M6 5h4M6 8h4M6 11h2"/>'),
  tasks:     _s('<path d="M4 4l8 0M4 8l8 0M4 12l8 0"/><circle cx="2" cy="4" r="0.8" fill="currentColor" stroke="none"/><circle cx="2" cy="8" r="0.8" fill="currentColor" stroke="none"/><circle cx="2" cy="12" r="0.8" fill="currentColor" stroke="none"/>'),
  // Goal indicator + status icons (replace 🎯 ▶ ⏸ ⛔ ✓ ⏳ 🪙 emoji)
  goal:      _s('<circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="8" r="3.5"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/>'),
  design:    _s('<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M2.5 6.5h11M6.5 6.5v7"/>'),
  clock:     _s('<circle cx="8" cy="8" r="6.5"/><path d="M8 4.5V8l2.5 1.5"/>'),
  hourglass: _s('<path d="M4 2h8M4 14h8M5.5 2v2.2c0 1.3 2.5 2.5 2.5 3.8s-2.5 2.5-2.5 3.8V14M10.5 2v2.2c0 1.3-2.5 2.5-2.5 3.8s2.5 2.5 2.5 3.8V14"/>'),
  // clock + play: "continues by itself at the reset" — deliberately NOT the
  // hourglass, which sits next door on the style chip meaning "pending pick"
  autoContinue: _s('<circle cx="8" cy="8" r="6.5"/><path d="M6.6 5.5l4 2.5-4 2.5z" fill="currentColor" stroke="none"/>'),
  play:      _s('<path d="M5 3.5l7 4.5-7 4.5z"/>', { fill: true }),
  pause:     _s('<rect x="4.5" y="3" width="2.4" height="10" rx="0.6"/><rect x="9.1" y="3" width="2.4" height="10" rx="0.6"/>', { fill: true }),
  block:     _s('<circle cx="8" cy="8" r="6"/><path d="M3.8 3.8l8.4 8.4"/>'),
  check:     _s('<path d="M3 8.5l3.5 3.5L13 4.5"/>'),
  coin:      _s('<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.5"/>'),
  // MONEY (2.369.189, owner on the Agents roster: "这啥玩意啊 不如显示个钱的图标"): a coin
  // with a dollar sign = "this account bills paid overage / usage credits" — the ONE glyph
  // every surface that draws the credits state uses (src/lib/usage-source.js creditsChipHtml).
  // Deliberately not `coin` above, which is the chat status bar's budget-limited mark.
  money:     _s('<circle cx="8" cy="8" r="6.5"/><path d="M10.1 6c-.3-.7-1.1-1.2-2.1-1.2-1.2 0-2.1.6-2.1 1.5 0 2.1 4.2 1.2 4.2 3.3 0 .9-.9 1.6-2.1 1.6-1.1 0-1.9-.5-2.2-1.2M8 3.6v1.2M8 11.2v1.2"/>'),
  circle:    _s('<circle cx="8" cy="8" r="6"/>'),
  bolt:      _s('<path d="M9 1.2L3.8 9.2H7l-0.9 5.6L12.4 6.6H8.6z"/>', { fill: true }),
  // close/dismiss (§17: an SVG glyph, not the ✕ character) — queue strip rows
  close:     _s('<path d="M4 4l8 8M12 4l-8 8"/>'),
  // the input queue: messages waiting behind the running turn
  queue:     _s('<path d="M2.5 4h11M2.5 8h11M2.5 12h7"/>'),
  // Queue-row controls (§17: SVG, never a ✎/▶/⠿ text glyph). grip = the
  // drag handle, pencil = edit the queued text, playAll = run the WHOLE queue
  // now (deliberately different from `play`, which runs ONE item).
  grip:      _s('<circle cx="6" cy="4" r="1.1" fill="currentColor" stroke="none"/><circle cx="10" cy="4" r="1.1" fill="currentColor" stroke="none"/><circle cx="6" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="10" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="6" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="10" cy="12" r="1.1" fill="currentColor" stroke="none"/>'),
  pencil:    _s('<path d="M11.3 2.3l2.4 2.4-8 8-3.2.8.8-3.2z"/><path d="M10 3.6l2.4 2.4"/>'),
  playAll:   _s('<path d="M3 3.5l5 4.5-5 4.5z" fill="currentColor" stroke="none"/><path d="M8.5 3.5l5 4.5-5 4.5z" fill="currentColor" stroke="none"/>'),
  // Codex multi-agent collab rows (B-7473): direction is an ICON, never a
  // glyph/emoji (§17) — inbound report, outbound message, spawn, lifecycle dot
  agentIn:   _s('<path d="M14 8H4"/><path d="M8 4L4 8l4 4"/><path d="M2 2v12"/>'),
  agentOut:  _s('<path d="M2 8h10"/><path d="M8 4l4 4-4 4"/><path d="M14 2v12"/>'),
  agentSpawn: _s('<circle cx="8" cy="8" r="6"/><path d="M8 5v6M5 8h6"/>'),
  agentDot:  _s('<circle cx="8" cy="8" r="3.2" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="6.2" opacity="0.45"/>'),
  // GitHub "repo-forked" octicon — used for fork-from-message in chat
  // Run-fold chrome (2.369.37): floating run bar + bottom collapse line
  chevronUp:   _s('<path d="M3.5 10l4.5-4.5 4.5 4.5"/>'),
  chevronDown: _s('<path d="M3.5 6l4.5 4.5L12.5 6"/>'),
  arrowUpToLine: _s('<path d="M3 2.5h10"/><path d="M8 13.5V5.5M4.5 9L8 5.5 11.5 9"/>'),
  // A git worktree: the repo folder with a branch tipped out of it (owner
  // ruling 9's session-card badge + the New Session row). SVG only — never an
  // emoji (the icon law).
  worktree: _s('<path d="M1.5 4.2a1 1 0 011-1h3.1l1.2 1.6h6.7a1 1 0 011 1v6.4a1 1 0 01-1 1H2.5a1 1 0 01-1-1z"/><path d="M6.2 10.6V8.4a1 1 0 011-1h2.6"/><circle cx="6.2" cy="11.6" r="1"/><circle cx="10.6" cy="7.4" r="1"/>'),
  // Mobile-gap surfaces (2026-09-20, docs/design-mobile-gaps.md): the touch
  // faces of Ctrl+F / the For-you inbox / copy / the "+" sheet rows. SVG only.
  search:    _s('<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>'),
  // A published change / pull request (design-unknown-records, 2026-09-21): two
  // branch dots joined by the merge arc. SVG only.
  pullRequest: _s('<circle cx="4" cy="3.5" r="1.6"/><circle cx="4" cy="12.5" r="1.6"/><circle cx="12" cy="12.5" r="1.6"/><path d="M4 5.1v5.8"/><path d="M8.5 3.5H10a2 2 0 012 2v5.4"/><path d="M10 2l-1.5 1.5L10 5"/>'),
  inbox:     _s('<path d="M2 9.5h3l1 1.8h4l1-1.8h3"/><path d="M3.5 3.5h9l1.5 6v3.5a1 1 0 01-1 1H3a1 1 0 01-1-1V9.5z"/>'),
  // A For-you inbox reply (design-user-inbox-reply, 2026-09-23): the arrow
  // that turns back toward its sender. SVG only.
  reply:     _s('<path d="M6.5 3.5L2.5 7.5l4 4"/><path d="M2.5 7.5h6.5a4.5 4.5 0 014.5 4.5v1"/>'),
  copy:      _s('<rect x="5.5" y="5.5" width="8" height="8" rx="1.2"/><path d="M10.5 5.5V3.5a1 1 0 00-1-1h-6a1 1 0 00-1 1v6a1 1 0 001 1h2"/>'),
  eraser:    _s('<path d="M9.4 2.9l3.9 3.9-6.1 6.1H4.1L2.3 11.1a1 1 0 010-1.4z"/><path d="M5.9 6.4l3.9 3.9"/><path d="M8.4 12.9h5.3"/>'),
  globe:     _s('<circle cx="8" cy="8" r="6.5"/><path d="M1.5 8h13M8 1.5c2 2.2 2 10.8 0 13M8 1.5c-2 2.2-2 10.8 0 13"/>'),
  monitor:   _s('<rect x="1.5" y="2.5" width="13" height="9" rx="1.5"/><path d="M5.5 14h5M8 11.5V14"/>'),
  // THE VIRTUAL DESKTOPS (lane desktop-switch-phone): four screens — the phone classes' Desktops door
  desktops:  _s('<rect x="1.5" y="2.5" width="5.5" height="4.5" rx="0.8"/><rect x="9" y="2.5" width="5.5" height="4.5" rx="0.8"/><rect x="1.5" y="9" width="5.5" height="4.5" rx="0.8"/><rect x="9" y="9" width="5.5" height="4.5" rx="0.8"/>'),
  // THE AGENT BROWSER'S GLYPH (design-browser-faces direction B, 2.369.168): a
  // browser window with a dot — the ⚙ row, the status-bar chip, the card menu,
  // the phone sheet and the live view's window kind all read THIS one
  // definition (test-architecture §53 counts the path: once in src/lib). The
  // globe (`web` / `globe`) is the web view's alone. The rail's 24-grid variant
  // is RAIL_ICONS.browser in sidebar-rail.js.
  browserLive: _s('<rect x="1.5" y="2.5" width="13" height="10" rx="1.5"/><path d="M1.5 5.5h13M4 4h.01M6 4h.01"/><circle cx="8" cy="9" r="1.6"/>'),
  // A browser session's REPLAY (2026-09-27): the agent browser's window with a play mark in place of the dot — the
  // replay window's kind icon, the chat card's Replay row, the Sessions list's rows
  browserReplay: _s('<rect x="1.5" y="2.5" width="13" height="10" rx="1.5"/><path d="M1.5 5.5h13M4 4h.01M6 4h.01"/><path d="M6.8 7.4v3.4l2.9-1.7z"/>'),
  // lane engine-plugin: A BROWSER ENGINE (the Change build… dialog's «自研内核» card) — the agent browser's window with a chip
  // in it: the program inside is the plugin's own kernel
  browserEngine: _s('<rect x="1.5" y="2.5" width="13" height="10" rx="1.5"/><path d="M1.5 5.5h13M4 4h.01M6 4h.01"/><rect x="5.6" y="7.3" width="4.8" height="3.4" rx=".6"/><path d="M7 7.3v-.8M9 7.3v-.8M7 10.7v.8M9 10.7v.8"/>'),
  info:      _s('<circle cx="8" cy="8" r="6.5"/><path d="M8 7v4.5M8 4.8v.2"/>'),
  // Communication panel (docs/design-communication-panel-ui.md §4.7, a4
  // 2026-09-18): the channel KINDS (chat / mail / the built-in robot), the
  // chrome glyphs the panel + window + wizard use. Stroke on the 16-grid,
  // 1.5px, currentColor — sized by the wrapper's font-size (13px heads,
  // 9–11px inside pills and notes). SVG only, never a text symbol (§17).
  chat:      _s('<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>'),
  mail:      FILE_ICONS.mail,
  more:      _s('<circle cx="3.5" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="12.5" cy="8" r="1.1" fill="currentColor" stroke="none"/>'),
  chevronRight: _s('<path d="M6 3.5L10.5 8 6 12.5"/>'),
  chevronLeft: _s('<path d="M10 3.5L5.5 8 10 12.5"/>'), // the replay window's previous action
  expand:    _s('<path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9"/>'), // lane artifacts-list-scale: ⤢ the Artifacts popover opens as a window
  outbox:    _s('<path d="M2.5 4.5h11v8h-11z"/><path d="M2.5 4.5l5.5 4 5.5-4"/><path d="M8 2v3"/>'),
  tag:       _s('<path d="M2.5 3.2v4.3l6.3 6.2 4.9-4.9-6.2-6.3H3.2z"/><circle cx="5.3" cy="5.3" r=".9" fill="currentColor" stroke="none"/>'),   // a label of a team (src/lib/team-cast.js tagHtml): the sign that no conversation ever has
  person:    _s('<circle cx="8" cy="5" r="2.6"/><path d="M3 13.4c.5-2.9 2.5-4.4 5-4.4s4.5 1.5 5 4.4"/>'),   // a person set it by hand (src/lib/team-why.js giverHtml)
  filter:    _s('<path d="M2.5 3h11l-4.5 5.5V13l-2-1V8.5z"/>'),
  reach:     _s('<path d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8s-2.5 4.5-6.5 4.5S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>'),
  connect:   _s('<path d="M6.5 9.5l3-3M9 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M7 11.5l-1 1A2.5 2.5 0 012.5 9l1-1"/>'),
  plus:      _s('<path d="M8 3v10M3 8h10"/>'),
  // lane channel-threads (2026-09-28): a THREAD — a message and the replies hanging under it (the chip on a
  // root, the "in thread" tag on a reply, the pane's bar)
  thread:    _s('<path d="M2.5 3.5h8v5h-4l-2 2v-2h-2z"/><path d="M12.5 6.5h1v5h-1.5v1.5l-1.8-1.5H7.5V10"/>'),
  // lane reaction-hover (2026-10-01): a message's hover action bar — ADD A REACTION (a face with a small plus at its
  // shoulder, the chat apps' own glyph; never a text "+") and QUOTE (two quotation marks)
  emojiAdd:  _s('<path d="M7.5 3A5.5 5.5 0 1 0 13 8.5"/><path d="M5.3 10.2c.6.8 1.3 1.2 2.2 1.2s1.6-.4 2.2-1.2"/><path d="M5.6 7.1h.01M9.4 7.1h.01"/><path d="M12.8 1.5v4M10.8 3.5h4"/>'),
  quote:     _s('<path d="M2.5 8.5h3.5v4H2.5z"/><path d="M2.5 8.5c0-2.4 1.2-4 3.5-5"/><path d="M9.5 8.5H13v4H9.5z"/><path d="M9.5 8.5c0-2.4 1.2-4 3.5-5"/>'),
  // the Word viewer's zoom out / in (a magnifier with − / +)
  zoomOut:   _s('<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14M5 7h4"/>'),
  zoomIn:    _s('<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14M5 7h4M7 5v4"/>'),
  // the Design window (lane design-window): Fit = four corners drawn in; Print = a printer
  fit:       _s('<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/><rect x="5.5" y="5.5" width="5" height="5" rx="0.5"/>'),
  print:     _s('<path d="M4.5 6V2.5h7V6"/><rect x="2.5" y="6" width="11" height="5" rx="1"/><path d="M4.5 9.5h7v4h-7z"/>'),
  sliders:   _s('<path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6"/><circle cx="10" cy="4.5" r="1.5"/><circle cx="6" cy="11.5" r="1.5"/>'), // the Design window's Tweaks
  // lane chan-attn-door-icon (fleet inc-mv7egwmp-u4ql, 2026-10-14): the ⚙ System button's OWN cog (public/index.html
  // #btn-global-settings, its 24-unit path verbatim) — the Channels 「怎么判断需关注」 door draws it alone
  cog:       `<svg aria-hidden="true" focusable="false" style="width:1em;height:1em;vertical-align:-0.125em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
  // lane everyone-principal (2026-10-02): THE "All agents" principal — every conversation, now and later (three heads;
  // `users` stays a Task Group's / an agent group's glyph)
  everyone:  _s('<circle cx="8" cy="4.8" r="2"/><path d="M4.6 12.6c.4-2.1 1.7-3.3 3.4-3.3s3 1.2 3.4 3.3"/><circle cx="3.2" cy="6.4" r="1.5"/><path d="M.9 12c.2-1.5 1-2.5 2.3-2.7"/><circle cx="12.8" cy="6.4" r="1.5"/><path d="M15.1 12c-.2-1.5-1-2.5-2.3-2.7"/>'),
  // an agent GROUP (design §22, g3): two heads — the group list's row glyph,
  // the members chip and the New group button
  users:     _s('<circle cx="6" cy="5.5" r="2.2"/><path d="M1.8 13c.4-2.4 2.1-3.8 4.2-3.8s3.8 1.4 4.2 3.8"/><path d="M10.2 3.5a2.2 2.2 0 010 4.2M11.6 9.4c1.4.5 2.3 1.8 2.6 3.6"/>'),
  send:      _s('<path d="M2.5 8l11-5-4 10.5-2-4.5z"/><path d="M7.5 9l6-6"/>'),
  external:  _s('<path d="M7 3H4a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V9"/><path d="M9.5 2.5H13.5V6.5M13.5 2.5L7.5 8.5"/>'),
  // 2026-09-26 (the aggregated IM): a channel message's attachment chip + its download
  attachment: _s('<path d="M10.5 4.5l-5 5a1.4 1.4 0 002 2l5.5-5.5a2.8 2.8 0 00-4-4L3.5 7.5a4.2 4.2 0 006 6l4.5-4.5"/>'),
  download:  _s('<path d="M8 2.5v7.5M4.5 6.5L8 10l3.5-3.5"/><path d="M3 12.5h10"/>'),
  // B-5fe1: an account's VENDOR glyph on a conversation avatar's badge (`vendor-<kind>`, drawn ≤ 10 px — a silhouette)
  'vendor-gmail': _s('<path d="M2 12.5v-8l6 4.6 6-4.6v8"/><path d="M2 12.5h3V8.2M14 12.5h-3V8.2"/>', { sw: 1.8 }),
  // lane channels-badges: VIBESPACE's own mark (public/index.html's favicon — three stacked windows) on the badge of
  // VibeSpace's own talk (agent groups, agent chats, the built-in agents source); currentColor only
  vibespace: _s('<rect x="5.5" y="1.5" width="9" height="6.5" rx="1" opacity=".45"/><rect x="3.5" y="4" width="9" height="6.5" rx="1" opacity=".7"/><rect x="1.5" y="6.5" width="9" height="7" rx="1"/>', { fill: true }),
  'vendor-lark': _s('<path d="M2.5 9.2c2.6-.4 4.8.4 6.6 2.4l5-5c-2.2-1-4.5-.7-6.4.9"/><path d="M4.6 3.4h3.6l3.2 3.1"/>', { sw: 1.8 }),
  // lane channels-fold: SLACK's silhouette — its "#": each bar covers ONE crossing out to its edge, each line's other
  // end is a dot; no two pieces touch (no brand colours)
  'vendor-slack': _s('<path d="M2.9 6.4h3.5M9.6 2.9v3.5M13.1 9.6H9.6M6.4 13.1V9.6"/><path d="M6.4 2.9h0M13.1 6.4h0M9.6 13.1h0M2.9 9.6h0"/>', { sw: 1.8 }),
  // design 020 (lane doc-editor-ui): the Doc window's formatting bar — Bold, Italic, inline code, bulleted / numbered /
  // task lists, table, link, Raw (the markdown source: a page with a corner turned and `#`); the image is `image` above
  bold:      _s('<path d="M4.5 2.5h4.25a2.75 2.75 0 010 5.5H4.5zM4.5 8h5a2.75 2.75 0 010 5.5h-5z"/>', { sw: 1.8 }),
  italic:    _s('<path d="M6.5 2.5h6M3.5 13.5h6M9.5 2.5l-3 11"/>'),
  code:      _s('<path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5"/>'),
  listUl:    _s('<path d="M6 4h8M6 8h8M6 12h8"/><circle cx="2.75" cy="4" r=".9" fill="currentColor" stroke="none"/><circle cx="2.75" cy="8" r=".9" fill="currentColor" stroke="none"/><circle cx="2.75" cy="12" r=".9" fill="currentColor" stroke="none"/>'),
  listOl:    _s('<path d="M7 4h7M7 8h7M7 12h7M2.5 2.75L3.5 2.25v3.5M2.25 9.25c.2-.6 1.75-.8 1.75.2 0 .7-1.75 1.4-1.75 2.3h1.9"/>', { sw: 1.3 }),
  task:      _s('<rect x="2" y="2.5" width="11" height="11" rx="2"/><path d="M5 8l2 2 4-4.5"/>'),
  table:     _s('<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M2 10h12M6.5 6.5v7"/>'),
  link:      _s('<path d="M6.75 9.25a3 3 0 004.25.25l2-2a3 3 0 00-4.25-4.25l-1 1"/><path d="M9.25 6.75A3 3 0 005 6.5l-2 2a3 3 0 004.25 4.25l1-1"/>'),
  unlink:    _s('<path d="M6.75 9.25a3 3 0 004.25.25l2-2a3 3 0 00-4.25-4.25l-1 1"/><path d="M9.25 6.75A3 3 0 005 6.5l-2 2a3 3 0 004.25 4.25l1-1"/><path d="M2.5 2.5l11 11"/>'), // lane doc-link-bubble: the link bar's Remove
  raw:       _s('<path d="M4 1.5h5.5L13 5v9.5H4z"/><path d="M9.5 1.5V5H13M6.5 8.5l-.5 4M8.5 8.5l-.5 4M5.75 9.75h3.5M5.5 11.25h3.5"/>', { sw: 1.2 }),
  rewind:    _s('<path d="M2 8a6 6 0 1 0 6-6 6.5 6.5 0 0 0-4.49 1.83L2 5.33"/><path d="M2 2v3.33h3.33"/>'), // B-437e «Rewind to here»
  // MANAGE AGENTS IN PICTURES (row B-6631, the fourth sample): what stood there in words
  signIn:    _s('<path d="M9.5 2.5H12a1.5 1.5 0 011.5 1.5v8a1.5 1.5 0 01-1.5 1.5H9.5"/><path d="M2.5 8h7M6.8 5.2L9.6 8l-2.8 2.8"/>'),
  ask:       _s('<circle cx="8" cy="8" r="6.2"/><path d="M6.1 6.4a1.95 1.95 0 113 1.6c-.7.45-1.1.8-1.1 1.5"/><circle cx="8" cy="11.6" r=".9" fill="currentColor" stroke="none"/>'),   // a line that waits for the person's word
  update:    _s('<path d="M8 13V3.4M4 7.4l4-4 4 4"/>', { sw: 1.8 }),   // a newer version is known: beside the one that is there
  home:      _s('<path d="M2.5 7.6L8 3l5.5 4.6"/><path d="M4 6.6V13h8V6.6"/>'),
  plug:      _s('<path d="M6 1.5v4M10 1.5v4M4 5.5h8V8a4 4 0 01-8 0zM8 12v2.7"/>', { sw: 1.4 }),   // a third party's key
  layers:    _s('<path d="M8 2.4l5.6 2.9L8 8.2 2.4 5.3z"/><path d="M2.4 8L8 10.9 13.6 8M2.4 10.7L8 13.6l5.6-2.9"/>', { sw: 1.3 }),   // VibeSpace's own tools in a program (its mark, in lines)
  forkBranch: _s('<path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/>', { fill: true }),
};
