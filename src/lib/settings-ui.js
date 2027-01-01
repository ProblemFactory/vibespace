import { personChange, personInput, personPut, PROSE } from './person-input.js'; // B-b589: a box that commits on change commits only what a person put there
import { SETTINGS_SCHEMA, SETTINGS_CATEGORIES, pluginSectionFor, harnessSectionFor, harnessFileRel, harnessCategory, channelVendorName, orderedCategories, settingsGroupOf, settingsGroups, clampToSchema, pluginCategoryOf } from './settings-schema.js';
import { settingsViewModel, hiddenAdvancedText, whenClauses, clauseKind, SHOW_ADVANCED_KEY, bindNumberField, inForceOf, saveMarkWords, settingFocusOf, footWords, resetRefusedWords, SPEND_LIMIT_FIELDS, spendNowWords } from './settings-view.js';
import { budgetLimits } from '../spend-authorizer.js';   // lane owner-press-attended: a Spending row says the number the server USES (the guard's own PURE reader) // PURE: what is drawn — tiers, `when`, search, modified (B-df40 part 2)
import { showConfirmDialog, fetchJson, showToast, copyText, markTyped, markLandedOnSave, carryUnsaved, storeHeldWords, optionHome } from './utils.js';
import { reportLine } from './cli-models-words.js';
import { receiptLine, offLine, applyHead, refusalLine, recoveredLine } from './cli-config-chips.js';
import { entryFactText } from './entry-label-words.js'; // 主开发 r4483: the entry label's fact line (what the next chat start passes)
import { codexWindowWords } from './value-words.js'; // B-e670: the Codex window's fact line
import { machineDisplayText } from './browser-display-words.js'; // lane headless-fallback: the display fact beside the headed preference
import { kernelDoors, kernelDownloadWords, kernelPollStep, kernelSaidStep } from './browser-build-model.js'; // B-0bc7: the engine row's «Download kernel» doors and their answer in words
import { drawOwnEngines } from './browser-build-dialog.js'; // row B-e523: the older conversations that a changed default leaves where they are, and the one press for them
import { engineFactText, engineFactDoor, fillEngineSelect } from './browser-build-model.js'; // lane engine-plugin: the default engine's fact line (where it came from, the engines here); lane engine-spi-egress: its options
import { t, deviceLocale } from './i18n.js';
import { openServerExitDialog, readServerExit } from './server-exit-dialog.js'; // row B-1c15: where this server goes out
import { serverExitLine } from './server-exit-words.js';
import { settingModeArgs, modeArgsRows } from './mode-args-said.js'; // row B-4492: a default permission mode the default extra args stand over
import { needLine, needDoorButton, reloadDoor, pluginDoor, pluginsDoor } from './need-line.js'; // lane ui-needs-a-button (settings-13): the reload a changed row waits for, on its line
import { techFold } from './plain-words.js'; // lane ui-plain-words: a row's long explanation (schema `details:`) under ONE «详情» fold
import { escHtml } from './utils.js';
import { UI_ICONS } from './icons.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { ATTENTION_RULES, attentionPolicy, presetOf, presetSwitches } from './channel-focus.js';   // lane attention-policy
import { paintDecisionLine, liveDecisionLine } from './decision-readout.js';   // lane decision-spend-readout: the judge's money (ONE PURE line)
import { mountSuggestionList } from './voice-teach-ui.js';   // lane voice-dictionary-nag: 「词典建议」's words, each 加入 / 忽略
import { mountLearnDraft } from './learn-card.js';   // lane rule-learning: 「从我的判定起草」 — the text model's proposal card (only with an OpenRouter key)
import { holdWords, agoText } from './user-todos-row.js';   // lane setting-doors pick 2: a held row's words («1600 until 22:00, then 800») — ONE spelling with the For-you card's held line
import { renderAutoResumeBulk } from './bulk-resume.js'; // lane auto-resume-bulk: the auto-resume row's two bulk acts + the passive cost line

/** THE DOORS A SETTINGS ROW MAY CARRY (B-7aef — B-8703's remainder: a Settings description named «⚙ → Diagnostics report» / «⚙ →
 *  Customize UI…» with no button): a row's `door` names one; the button stands on the row's own line, its words the command's own. */
const SETTINGS_DOORS = Object.freeze({
  diagnostics: { label: () => t('Diagnostics report…'), when: (app) => typeof app._openDiagnostics === 'function', run: (app) => app._openDiagnostics() },
  // the gear menu's own rule: no Customize mode on a phone
  customize: { label: () => t('Customize UI…'), when: (app) => !app.isMobile && typeof app._customize?.enter === 'function', run: (app) => app._customize.enter() },
  // row B-3dc8 P2 U2a: the paired frontends' list and «Add a frontend» (src/lib/frontends-dialog.js — one mount function)
  frontends: { label: () => t('Paired frontends…'), when: (app) => typeof app._openFrontends === 'function', run: (app) => app._openFrontends() },
  connections: { label: () => t('Connections…'), when: (app) => typeof app._openConnections === 'function', run: (app) => app._openConnections() },   // row B-2565 U4: the declared connections (src/lib/connections-dialog.js)
});
const secretOf = (l) => (l.to.kind === 'plugin-secret' ? `${l.to.id}/${l.to.key}` : '');   // a link row that holds a plugin's hidden value: its name
const DECISION_BUDGET_PATH = 'plugin.llm.dailyBudgetUsd';   // src/plugin-settings.js: the judge's daily cap row
const SERVER_EXIT_ROWS = Object.freeze(['browser.serverExitAuto', 'browser.serverExitService', 'browser.exitCheckUrl']);   // row B-1c15: what the line of this server's exit goes by
const VOICE_SUGGEST_PATH = 'plugin.voice-input.suggest';     // src/plugin-settings.js: 「词典建议」 — its row lists the words suggested now

// lane attention-policy: A PLUGIN'S FEATURE SWITCH shown as a settings row (`store: {plugin, feature}`) — read from GET
// /api/plugins (the plugin row's own `decision` / `config` answer), written through POST /api/plugins/<id>/config, the
// plugin's own door: ONE store, never a copy in settings. null = the plugin is not on this instance.
const pluginFeatureListeners = new Set();
async function readPluginFeature(id, feature) {
  try {
    const p = (((await fetchJson('/api/plugins')) || {}).plugins || []).find((x) => x && x.id === id);
    return p ? (p.decision || p.config || {})[feature] === true : null;
  } catch { return null; }
}
async function writePluginFeature(id, feature, on) {
  const r = await fetchJson(`/api/plugins/${encodeURIComponent(id)}/config`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [feature]: on }) });
  if (r && r.error) throw new Error(r.error);
  for (const f of [...pluginFeatureListeners]) f();
}

/**
 * SettingsUI — VS Code-style settings page.
 * Left: category nav. Right: searchable setting controls. Schema-driven.
 */
class SettingsUI {
  constructor(app) {
    this.app = app;
    this.settings = app.settings;
    this._search = '';
    this._facts = {};
  }

  /** The facts a row's `when` reads (settings-view.js), built ONCE per open: the display probes the app already
   *  ran, the harness CLIs /api/home reported, and — only when some row asks about a channel vendor — ONE read of
   *  the linked accounts (GET /api/channels/adapters, never on a timer). A fact not known yet stays undefined /
   *  null, and an unknown fact hides nothing. */
  _buildFacts(rerender) {
    const app = this.app || {};
    const facts = {
      vnc: typeof app._vncAvailable === 'boolean' ? app._vncAvailable : undefined,
      desktopApps: app._desktopAppsAvailable === true ? true : app._desktopAppsKnown ? false : undefined,
      harnesses: app._harnessesHere instanceof Set ? app._harnessesHere : null,
      channels: null,
    };
    const asksChannel = Object.values(SETTINGS_SCHEMA).some((r) => whenClauses(r.when).some((c) => clauseKind(c) === 'channel'));
    if (asksChannel) {
      Promise.resolve(fetchJson('/api/channels/adapters')).then((d) => {
        if (!d || !Array.isArray(d.adapters)) return; // a 401, a timeout, an older server: the fact stays unknown
        facts.channels = new Set(d.adapters.filter((a) => a && !a.builtin && a.kind).map((a) => String(a.kind)));
        if (this._facts === facts) rerender();
      }).catch(() => {});
    }
    return facts;
  }

  /** The context the view model reads a row's `when` through. */
  _viewCtx() {
    return {
      get: (k) => (SETTINGS_SCHEMA[k] ? this.settings.get(k) : undefined),
      facts: this._facts || {},
      nameOf: (kind, id) => (kind === 'setting' ? SETTINGS_SCHEMA[id]?.label : kind === 'harness' ? harnessCategory(id) : kind === 'channel' ? channelVendorName(id) : null),
    };
  }

  /** The header's ONE switch for advanced rows (persisted per device, beside the nav folds). */
  _setShowAdvanced(on) {
    this._showAdvanced = !!on;
    try { localStorage.setItem(SHOW_ADVANCED_KEY, this._showAdvanced ? '1' : '0'); } catch { }
    if (this._advInput) this._advInput.checked = this._showAdvanced;
  }

  open({ syncId, search, category, focusKey } = {}) {
    // Non-blocking: Settings is a normal same-level WINDOW (not a modal overlay)
    // so you can tweak a setting and watch the effect on the workspace live.
    // Singleton — focus an already-open settings window instead of stacking.
    // `search` (the switch dialog's "Set location in Settings…", 2026-09-27): the search box is filled with it and the
    // filter applied before the first render — the rows that match are the ones on screen (there is no category focus).
    // `focusKey` (lane setting-doors pick 1 — a `vibespace://settings/<key>` link through app.openSettingAt): THE ROW — its
    // category in view (on the phone that section alone), its nav group unfolded, the row drawn for THIS open even when it is
    // advanced or unused here (settings-view `reveal`; the per-device switch is never flipped), scrolled to and marked for a
    // moment; an open window moves there. An unknown key opens Settings as before. A link opens: nothing here writes a setting.
    const focus = settingFocusOf(SETTINGS_SCHEMA, focusKey, { categories: SETTINGS_CATEGORIES });
    this._reveal = focus ? focus.key : '';
    const want = !focus && typeof search === 'string' && search ? search : null;
    // `category` (lane plugin-settings-p0 — a Plugins list row's ⚙): the section's tree node selected and scrolled to;
    // on the phone (one column, no tree) the list shows that section alone until the search box is used
    const cat = focus ? focus.category : typeof category === 'string' && SETTINGS_CATEGORIES.includes(category) ? category : null;
    this._onlyCategory = cat && this.app.isMobile ? cat : null;
    const existing = [...this.app.wm.windows.values()].find(w => w.type === 'settings');
    if (existing) {
      this.app.wm.revealWindow(existing.id, { replay: !!syncId }); // its own tab, restored, raised (a replay only raises)
      const inp = existing.content.querySelector('.settings-search');
      if (focus) {   // lane setting-doors pick 1: a search the window held could hide the row — cleared, then the row
        const content = existing.content.querySelector('.settings-content'), nav = existing.content.querySelector('.settings-nav');
        if (inp) inp.value = '';
        this._search = '';
        if (content && nav) { this._renderContent(content, nav); this._focusRow(content, nav, focus); }
        return;
      }
      if (want && inp) {
        inp.value = want; this._search = want.toLowerCase();
        const content = existing.content.querySelector('.settings-content'), nav = existing.content.querySelector('.settings-nav');
        if (content && nav) this._renderContent(content, nav);
      }
      if (cat) { const content = existing.content.querySelector('.settings-content'), nav = existing.content.querySelector('.settings-nav'); if (content && nav) { this._renderContent(content, nav); this._showCategory(content, nav, cat); } return; }
      if (!syncId) inp?.focus();
      return;
    }
    // openSpec (2.106.0, user request): the Settings window participates in
    // layout sync/persistence like any other window — it used to be transient.
    const winInfo = this.app.wm.createWindow({ title: t('Settings'), type: 'settings', width: 720, height: 560, syncId, openSpec: { action: 'openSettings' } });
    winInfo.onClose = () => { this._dropReloadSubs(); this._offLand?.(); this._offLand = null; this._offLift?.(); this._offLift = null; };   // verifier #1: the reload lines' listeners leave with the window (B-225b: the landing's and the lift's too)
    const dialog = document.createElement('div');
    dialog.className = 'settings-dialog settings-window';
    winInfo.content.appendChild(dialog);

    // Header — the window titlebar provides the title + close; keep only the
    // in-content Reset All action here.
    const header = document.createElement('div');
    header.className = 'settings-header';
    const title = document.createElement('h3');
    title.textContent = t('Settings');
    const headerRight = document.createElement('div');
    headerRight.className = 'settings-header-actions';
    // "Show advanced settings" (B-df40 part 2): off = each category draws its everyday rows and ends with
    // "N advanced settings hidden · Show"; a search and a modified row draw regardless (settings-view.js)
    try { this._showAdvanced = localStorage.getItem(SHOW_ADVANCED_KEY) === '1'; } catch { this._showAdvanced = false; }
    const advSwitch = document.createElement('label');
    advSwitch.className = 'settings-adv-switch';
    advSwitch.title = t('Advanced settings: timers, budgets, paces and operator switches');
    const advToggle = document.createElement('span');
    advToggle.className = 'settings-toggle';
    const advInput = document.createElement('input');
    advInput.type = 'checkbox';
    advInput.checked = this._showAdvanced;
    this._advInput = advInput;
    advInput.onchange = () => { this._setShowAdvanced(advInput.checked); this._renderContent(content, nav); };
    const advSlider = document.createElement('span');
    advSlider.className = 'settings-toggle-slider';
    advToggle.append(advInput, advSlider);
    const advText = document.createElement('span');
    advText.className = 'settings-adv-switch-text';
    advText.textContent = t('Show advanced settings');
    advSwitch.append(advToggle, advText);
    headerRight.append(advSwitch);
    const resetAllBtn = document.createElement('button');
    resetAllBtn.className = 'settings-header-btn';
    resetAllBtn.textContent = t('Reset All');
    resetAllBtn.title = t('Reset all settings to defaults');
    // B-225b (round wyzvr7567's cure 1): a Reset All a hold refused is SAID after its confirm — inside the silent rungs too (a press is no
    // background read); nothing was changed
    resetAllBtn.onclick = async () => { if (await showConfirmDialog({ title: t('Reset Settings'), message: t('Reset all settings to defaults?'), confirmText: t('Reset'), danger: true })) { if (this.settings.resetAll() === false) showToast(resetRefusedWords(this.settings.held, t, storeHeldWords), { type: 'error' }); this._renderContent(content, nav); } };
    headerRight.append(resetAllBtn);
    header.append(title, headerRight);

    // Search
    const searchWrap = document.createElement('div');
    searchWrap.className = 'settings-search-wrap';
    const searchInput = document.createElement('input');
    searchInput.className = 'settings-search';
    searchInput.placeholder = t('Search settings...');
    this._search = want ? want.toLowerCase() : ''; // clear filter on open (or the caller's search)
    if (want) searchInput.value = want;
    searchInput.oninput = () => { this._search = searchInput.value.toLowerCase(); this._onlyCategory = null; this._renderContent(content, nav); };
    searchWrap.appendChild(searchInput);

    // Body: nav + content
    const body = document.createElement('div');
    body.className = 'settings-body';
    const nav = document.createElement('nav');
    nav.className = 'settings-nav';
    const content = document.createElement('div');
    content.className = 'settings-content';
    body.append(nav, content);

    // THE WINDOW SAYS ITS RULE WHERE IT IS ALWAYS SEEN (lane desktop-small P3-3 — the walk: a 19,500–21,700 px page, the one
    // Save it found 19,000 px down, no Save / Close at the foot): every row saves as it changes; a row with a Save of its
    // own (a secret, the decisions box) has it beside its field
    const foot = document.createElement('div');
    foot.className = 'settings-foot';
    this._foot = foot;
    this._drawFoot();   // B-225b: while the settings are held the foot says nothing (footWords)
    dialog.append(header, searchWrap, body, foot);

    this._facts = this._buildFacts(() => { if (content.isConnected) this._rerenderKeepingPlace(content, nav); });
    // the rows other rows' `when` reads: changing one re-draws, so a dependent row appears / goes at once
    this._content = content; this._nav = nav;
    this._offLand?.(); this._offLand = this.settings.onLand?.(() => { if (content.isConnected) this._renderContent(content, nav); });   // B-225b: a held file's rows come at its landing
    // B-225b: a hold this page met is over — the rows it refused read the stored value again (their typed marks leave with them)
    this._offLift?.(); this._offLift = this.settings.onLift?.((paths) => { for (const p of paths || []) this._typed?.delete(p); if (content.isConnected) this._rerenderKeepingPlace(content, nav); this._drawFoot(); });
    this._governors = new Set(Object.values(SETTINGS_SCHEMA).flatMap((r) => whenClauses(r.when)).filter((c) => clauseKind(c) === 'setting').map((c) => c.setting));
    this._renderContent(content, nav);
    if (focus) this._focusRow(content, nav, focus);   // lane setting-doors pick 1: a link to one row
    else if (cat) this._showCategory(content, nav, cat);
    else if (!syncId) searchInput.focus();   // (laid again by a record: it takes no keys)
  }
  /** lane setting-doors pick 1: THE ROW a `vibespace://settings/<key>` link opened on (settings-view settingFocusOf) — its
   *  section in view and its nav node marked (_showCategory), its nav group unfolded for this window (as the scroll-spy does;
   *  the saved folds are not written), the row scrolled to the middle of the list and marked for a moment
   *  (`settings-row-focus` — style.css's highlight-flash). Returns the row, or null when it is not drawn (a held row). Reads only. */
  _focusRow(content, nav, { key, category }) {
    this._showCategory(content, nav, category);
    const g = nav.querySelector(`.settings-nav-group[data-group="${settingsGroupOf(category)}"]`);
    if (g && g.classList.contains('is-folded')) {
      g.classList.remove('is-folded'); this._navFolds?.delete(g.dataset.group);
      const head = g.querySelector('.settings-nav-group-head'); if (head) head.title = t('Collapse group');
    }
    const row = [...content.querySelectorAll('.settings-row')].find((r) => r.dataset.path === key) || null;
    if (!row) return null;
    const place = () => {   // only the list scrolls (never the page behind the window)
      if (!row.isConnected) return;
      const c = content.getBoundingClientRect(), r = row.getBoundingClientRect();
      content.scrollTop += r.top - c.top - Math.max(0, (content.clientHeight - r.height) / 2);
    };
    place();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);   // a window still taking its size (a fresh open, the phone)
    // the mark is the window's STATE for its moment, not the node's: a re-render inside it (a store answering after a fresh open,
    // the spend readout) draws the row again WITH it (_renderSetting reads _focusMark) — measured: a fresh open lost a node-only mark
    this._focusMark = { key, until: Date.now() + 2400 };
    row.classList.remove('settings-row-focus'); void row.offsetWidth; row.classList.add('settings-row-focus');
    clearTimeout(this._focusMarkTimer);
    this._focusMarkTimer = setTimeout(() => { this._focusMark = null; for (const r of content.querySelectorAll('.settings-row-focus')) r.classList.remove('settings-row-focus'); }, 2400);
    return row;
  }
  /** the ⚙ door's landing: the category's section scrolled to the top and its nav node marked */
  _showCategory(content, nav, cat) {
    const section = [...content.querySelectorAll('.settings-section')].find((x) => x.dataset.category === cat);
    if (section) section.scrollIntoView({ block: 'start' });
    nav.querySelectorAll('.settings-nav-item').forEach((n) => n.classList.toggle('active', n.textContent === cat));
    nav.querySelector('.settings-nav-item.active')?.scrollIntoView({ block: 'nearest' });
  }
  /** a plugin section's LINK row (src/plugin-settings.js linksOf — no value, never in settings.json): the on-switch's
   *  place (the Plugins list), the key's place (Services › Integrations) or a plugin-held secret (written to the
   *  plugin itself, never shown again) */
  _pluginLinkRow(l, typed) {
    const own = secretOf(l);
    if (typed.has(own)) return typed.get(own);   // somebody typed in it: the same row, for its words are in its box and nowhere else (row B-b4ff)
    const row = document.createElement('div');
    row.className = 'settings-row settings-link-row'; row.dataset.link = l.to.kind; if (own) row.dataset.secretOf = own;
    const info = document.createElement('div'); info.className = 'settings-row-info';
    info.append(Object.assign(document.createElement('div'), { className: 'settings-row-label', textContent: t(l.label) }), Object.assign(document.createElement('div'), { className: 'settings-row-desc', textContent: t(l.description || '') }));
    const ctl = document.createElement('div'); ctl.className = 'settings-row-control';
    const b = document.createElement('button'); b.className = 'settings-link-btn';
    if (l.to.kind === 'plugin-secret') {
      const inp = document.createElement('input'); inp.type = 'password'; inp.className = 'settings-input-text'; inp.autocomplete = 'off'; inp.placeholder = '••••••••'; personInput(inp);
      b.textContent = t('Save');
      b.onclick = async () => {
        const sent = inp.value, r = await fetchJson(`/api/plugins/${encodeURIComponent(l.to.id)}/config`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [l.to.key]: sent }) });
        if (!r || r.error) { showToast((r && r.error) || t('Server unreachable — nothing was changed'), { type: 'error' }); return; }
        if (inp.value === sent) inp.value = '';   // typed on meanwhile: it stands
        showToast(t('Saved'));
      };
      ctl.append(inp, b);
    } else {
      b.textContent = l.to.kind === 'integration' ? t('Show in Integrations') : t('Open the Plugins list');
      b.onclick = () => { if (l.to.kind === 'integration') this.app.openIntegration?.(l.to.id); else this.app.openPluginsDialog?.(); };
      ctl.appendChild(b);
    }
    row.append(info, ctl);
    return row;
  }

  /** the marks of rows that are gone are let go of BEFORE a draw, never within one: the rows of the section that is being built stand in no document yet */
  _pruneMarks() {
    for (const m of this._marks || []) if (m.isConnected === false) this._marks.delete(m);
  }
  _renderContent(content, nav) {
    this._pruneMarks();
    this._drawFoot();   // B-225b: the foot follows the hold at every draw
    this._dropReloadSubs();   // verifier #1: the rows drawn last time leave with their listeners
    // a hidden value somebody is typing outlives the draw in its own row: its section is drawn whatever the search leaves out, and under a hold the row stands alone (row B-b4ff)
    const typed = new Map([...content.querySelectorAll('.settings-link-row[data-secret-of]')].filter((x) => { const i = x.querySelector('input'); return i.value && personPut(i); }).map((x) => [x.dataset.secretOf, x]));   // (what a browser filled in is nobody's typing)
    const at = document.activeElement, inTyped = [...typed.values()].some((x) => x.contains(at)), caret = inTyped && at.matches('input') ? [at.selectionStart, at.selectionEnd] : null;
    const backToTyped = () => { if (inTyped) { at.focus({ preventScroll: true }); if (caret) at.setSelectionRange(...caret); } };
    content.innerHTML = '';
    nav.innerHTML = '';

    // B-225b R4: a HELD settings file — no rows (nothing this page holds is the server's), only its words; the rows are drawn
    // when a read lands (onLand above)
    if (this.settings.landed === false && this.settings.held) {
      const p = document.createElement('p');
      p.className = 'settings-held';
      p.textContent = storeHeldWords(this.settings.held);
      content.append(p, ...typed.values());
      backToTyped();
      return;
    }
    const query = this._search;
    // CLI-config receipts are FRESH per render (design-harness-settings D2):
    // one /api/agent-hooks read shared by every cli-config row of this pass.
    this._cliConfigPromise = null;

    // Group settings by category (SETTINGS_CATEGORIES is the census of what
    // CAN render — test-architecture §44; the ORDER is the groups' — 2.369.132).
    // WHAT is drawn is the view model's answer (settings-view.js, PURE, B-df40
    // part 2): a search shows every match, a modified row always shows, a row
    // whose `when` is false is hidden, advanced rows wait for the header switch;
    // a category with nothing to draw is not drawn — nor its nav item.
    const vm = settingsViewModel(SETTINGS_SCHEMA, { categories: SETTINGS_CATEGORIES, query, showAdvanced: this._showAdvanced, ctx: this._viewCtx(), isModified: (p) => this.settings.isModified(p), t, reveal: this._reveal || '' });   // reveal: lane setting-doors pick 1
    const grouped = {};
    for (const cat of SETTINGS_CATEGORIES) grouped[cat] = this._onlyCategory && cat !== this._onlyCategory ? { ...vm.byCategory[cat], show: false } : vm.byCategory[cat];
    if (typed.size) for (const cat of SETTINGS_CATEGORIES) if (pluginSectionFor(cat)?.links.some((l) => typed.has(secretOf(l)))) grouped[cat] = { ...grouped[cat], show: true };

    // THE NAV IS A TREE (2.369.132, owner "设置分级"): one head per group, the
    // categories under it. Desktop heads fold (persisted per device); a search
    // shows everything that matched; the phone strip is SECTIONED (2.369.133:
    // CSS makes each group a full-width row — the head a plain label on its own
    // line, no pointer, its categories wrapping beneath; a saved fold is ignored
    // there). The scroll-spy opens the group it lands in.
    const folds = this._navFolds || (this._navFolds = (() => { try { return new Set(JSON.parse(localStorage.getItem('vibespace.settingsNavFolds') || '[]')); } catch { return new Set(); } })());
    const saveFolds = () => { try { localStorage.setItem('vibespace.settingsNavFolds', JSON.stringify([...folds])); } catch { } };
    const groupEls = new Map();
    for (const g of settingsGroups()) {
      const cats = orderedCategories().filter((c) => settingsGroupOf(c) === g.id && grouped[c] && grouped[c].show);
      if (!cats.length) continue;
      const box = document.createElement('div');
      box.className = 'settings-nav-group';
      box.dataset.group = g.id;
      const head = document.createElement('div');
      head.className = 'settings-nav-group-head';
      head.innerHTML = `${UI_ICONS.chevronDown || ''}<span>${escHtml(g.label)}</span>`;
      head.setAttribute('role', 'button');
      const folded = !query && folds.has(g.id);
      box.classList.toggle('is-folded', folded);
      head.title = folded ? t('Expand group') : t('Collapse group');
      head.onclick = () => { const now = !box.classList.contains('is-folded'); box.classList.toggle('is-folded', now); if (now) folds.add(g.id); else folds.delete(g.id); head.title = now ? t('Expand group') : t('Collapse group'); saveFolds(); };
      box.appendChild(head);
      nav.appendChild(box);
      groupEls.set(g.id, box);
    }

    for (const cat of orderedCategories()) {
      const sec = grouped[cat];
      if (!sec || !sec.show) continue;
      const items = sec.rows;

      // Nav item (inside its group)
      const navItem = document.createElement('div');
      navItem.className = 'settings-nav-item';
      navItem.textContent = cat;
      navItem.onclick = () => {
        const section = content.querySelector(`[data-category="${cat}"]`);
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      (groupEls.get(settingsGroupOf(cat)) || nav).appendChild(navItem);

      // Section
      const section = document.createElement('div');
      section.className = 'settings-section';
      section.dataset.category = cat;
      const sectionTitle = document.createElement('div');
      sectionTitle.className = 'settings-section-title';
      sectionTitle.textContent = cat;
      section.appendChild(sectionTitle);
      if (cat === t('Spending')) this._renderDecisionSpend(section, content, nav);   // lane decision-spend-readout: the judge bills too
      if (cat === t('Spending') && this.app?._authEnabled === false && !this.app._asksCode) this._renderSpendSignInOff(section);   // lane setting-doors pick 0 (b3): the truth on a sign-in-off instance — f1: only when it is KNOWN off (a window drawn before the home answer says nothing)
      // A HARNESS section (derived from its descriptor table, design §4.2):
      // one line saying what these values are for, then THREE sub-blocks by
      // what a row is (2.369.132, owner "区分全局配置项和 session-level 配置项"):
      // GLOBAL rows written into the CLI's own config file, PER-SESSION rows
      // passed to the CLI at spawn, and VibeSpace's own server-side rows.
      const hs = harnessSectionFor(cat);
      if (hs) {
        const note = document.createElement('div');
        note.className = 'settings-section-note';
        note.textContent = t('These values decide how new sessions start.');
        section.appendChild(note);
        const blocks = [
          { kind: 'cli-config', title: hs.files.length ? t('Global — written into the CLI config file') + ' (' + hs.files.map((f) => f.rel).join(', ') + ')' : t('Global — written into the CLI config file'), note: t('Applies to every session of this harness on this machine, inside VibeSpace or not; the machines each row reached are listed under it.') },
          { kind: 'spawn', title: t('Per session — passed to the CLI when a session starts'), note: t('New sessions start with these values; a resumed conversation keeps its own choice.') },
          { kind: 'server', title: t('VibeSpace — server-side behaviour for this harness'), note: t('Decided by VibeSpace itself; nothing is written into the CLI.') },
        ];
        const rest = items.filter((it) => !blocks.some((b) => it.schema.apply && it.schema.apply.kind === b.kind));
        for (const b of blocks) {
          const own = items.filter((it) => it.schema.apply && it.schema.apply.kind === b.kind);
          if (!own.length) continue;
          const st = document.createElement('div'); st.className = 'settings-subsection-title'; st.dataset.applyKind = b.kind; st.textContent = b.title;
          const sn = document.createElement('div'); sn.className = 'settings-subsection-note'; sn.textContent = b.note;
          section.append(st, sn);
          for (const { path, schema, chips } of own) section.appendChild(this._renderSetting(path, schema, chips));
        }
        for (const { path, schema, chips } of rest) section.appendChild(this._renderSetting(path, schema, chips));
        if (sec.hiddenAdvanced) section.appendChild(this._hiddenAdvancedLine(sec.hiddenAdvanced, content, nav));
        content.appendChild(section);
        continue;
      }

      // the per-VENDOR rows (derived from src/channel-settings.js, B-df40 part 3) draw after the category's own rows,
      // in one "Per vendor" sub-block — the way a harness section has its blocks
      const vendorRows = items.filter((it) => it.schema.channel);
      const blocksDrawn = new Set();   // lane attention-policy: a block's rows draw together under its head (renderBlock)
      for (const { path, schema, chips } of items) {
        if (schema.channel) continue;
        if (schema.block) {
          if (!blocksDrawn.has(schema.block)) { blocksDrawn.add(schema.block); section.appendChild(this.renderBlock(schema.block, { items: items.filter((it) => it.schema.block === schema.block) })); }
          continue;
        }
        section.appendChild(this._renderSetting(path, schema, chips));
      }
      if (vendorRows.length) {
        const st = document.createElement('div'); st.className = 'settings-subsection-title'; st.dataset.channelBlock = 'vendor'; st.textContent = t('Per vendor');
        const sn = document.createElement('div'); sn.className = 'settings-subsection-note'; sn.textContent = t('Each service\'s own request budget and pace, per linked account. A service\'s rows show while one of its accounts is linked.');
        section.append(st, sn);
        for (const { path, schema, chips } of vendorRows) section.appendChild(this._renderSetting(path, schema, chips));
      }
      if (sec.hiddenAdvanced) section.appendChild(this._hiddenAdvancedLine(sec.hiddenAdvanced, content, nav));
      // a built-in plugin's section ends with its LINK rows (src/plugin-settings.js linksOf — lane plugin-settings-p0)
      const ps = pluginSectionFor(cat);
      if (ps) for (const l of ps.links) section.appendChild(this._pluginLinkRow(l, typed));

      content.appendChild(section);
    }

    if (!content.children.length) {
      content.innerHTML = '<div class="settings-empty">' + t('No settings match your search.') + '</div>';
    }

    // Scroll-spy: highlight the category currently in view (user request).
    // Assigned (not addEventListener) so re-renders replace the handler.
    const spy = () => {
      const secs = [...content.querySelectorAll('.settings-section')];
      if (!secs.length) return;
      const cTop = content.getBoundingClientRect().top;
      let cur = secs[0];
      for (const sec of secs) { if (sec.getBoundingClientRect().top - cTop <= 70) cur = sec; else break; }
      // pinned to the bottom → the last section wins even if its top is below the line
      if (content.scrollTop + content.clientHeight >= content.scrollHeight - 4) cur = secs[secs.length - 1];
      const cat = cur.dataset.category;
      nav.querySelectorAll('.settings-nav-item').forEach((n) => n.classList.toggle('active', n.textContent === cat));
      const g = nav.querySelector(`.settings-nav-group[data-group="${settingsGroupOf(cat)}"]`);
      if (g && g.classList.contains('is-folded')) { g.classList.remove('is-folded'); this._navFolds?.delete(g.dataset.group); }
    };
    content.onscroll = spy;
    spy();
    backToTyped();
  }

  /** "N advanced settings hidden · Show" — the end of a category while the header switch is off. Show turns the
   *  switch on and keeps this category where it was on screen. */
  _hiddenAdvancedLine(n, content, nav) {
    const line = document.createElement('div');
    line.className = 'settings-adv-hidden';
    const words = document.createElement('span');
    words.textContent = hiddenAdvancedText(n, t);
    const show = document.createElement('button');
    show.className = 'settings-link-btn settings-adv-show';
    show.textContent = t('Show');
    show.onclick = () => { this._setShowAdvanced(true); this._rerenderKeepingPlace(content, nav, line.closest('.settings-section')?.dataset.category); };
    line.append(words, ' · ', show);
    return line;
  }

  /** Re-render without the view jumping: the anchor category (or the first one on screen) keeps its offset. */
  _rerenderKeepingPlace(content, nav, anchorCat) {
    const top = () => content.getBoundingClientRect().top;
    const secOf = (c) => [...content.querySelectorAll('.settings-section')].find((x) => x.dataset.category === c) || null;
    const cat = anchorCat || [...content.querySelectorAll('.settings-section')].find((x) => x.getBoundingClientRect().bottom > top())?.dataset.category;
    const before = cat && secOf(cat) ? secOf(cat).getBoundingClientRect().top - top() : null;
    this._renderContent(content, nav);
    const after = cat ? secOf(cat) : null;
    if (after && before !== null) content.scrollTop += after.getBoundingClientRect().top - top() - before;
  }

  /** lane ui-needs-a-button (settings-13; reader follow-up #13): the «reload» badge is a fact about the row; once ITS value differs
   *  from the value this PAGE loaded with (the settings store's first load — src/lib/settings.js loadedValue) the row's line says so
   *  with «Reload now». Re-judged on the store's change event (this page's control, another client's broadcast, a quick menu).
   *  verifier #1: the listener is kept in ONE list on this SettingsUI (`_reloadSubs`), taken down with the surface that bound it —
   *  at every re-render of the rows and when the Settings window closes (`_dropReloadSubs`). null for a row that applies live. */
  _reloadLine(path, schema) {
    if (schema.liveApply) return null;
    const json = (v) => { try { return JSON.stringify(v ?? null); } catch { return ''; } };
    const loaded = () => json(typeof this.settings.loadedValue === 'function' ? this.settings.loadedValue(path) : this.settings.get(path));
    const reloadLine = needLine({ words: t('Takes effect after a reload'), tone: 'info', cls: 'settings-reload-need', doors: [reloadDoor()] });
    const sync = () => { reloadLine.style.display = json(this.settings.get(path)) !== loaded() ? '' : 'none'; };
    const onSet = () => { if (!reloadLine.isConnected) { this.settings.off(path, onSet); return; } sync(); };
    sync();
    this.settings.on(path, onSet);
    (this._reloadSubs ||= []).push([path, onSet]);
    return reloadLine;
  }
  /** verifier #1: every reload line's store listener off — the rows they judged are being drawn again, or the window closed */
  _dropReloadSubs() {
    for (const [path, onSet] of this._reloadSubs || []) this.settings.off(path, onSet);
    this._reloadSubs = [];
  }

  _renderSetting(path, schema, chips = null) {
    const row = document.createElement('div');
    row.className = 'settings-row';
    row.dataset.path = path;   // lane setting-doors pick 1: every row says its key — a link to it finds it (_focusRow)
    if (this._focusMark && this._focusMark.key === path && Date.now() < this._focusMark.until) row.classList.add('settings-row-focus');   // the mark survives a re-render inside its moment
    if (this.settings.isModified(path)) row.classList.add('modified');

    const info = document.createElement('div');
    info.className = 'settings-row-info';
    const label = document.createElement('div');
    label.className = 'settings-row-label';
    label.textContent = schema.label;
    // the chips (settings-view.js): `reload` stays the badge inside the label; `advanced` and
    // `not in use here: <why>` get their own line under it (the label's text stays the row's name)
    const list = chips || (schema.liveApply ? [] : [{ kind: 'reload', text: t('reload'), title: t('Requires page reload to take effect') }]);
    const chipLine = document.createElement('div');
    chipLine.className = 'settings-row-chips';
    for (const c of list) {
      const badge = document.createElement('span');
      badge.className = c.kind === 'reload' ? 'settings-reload-badge' : `settings-chip settings-chip-${c.kind}`;
      badge.textContent = c.text;
      if (c.title) badge.title = c.title;
      (c.kind === 'reload' ? label : chipLine).appendChild(badge);
      if (c.recheck) { // B-544d r2: the CLI was not found here — Manage agents' Re-check asks the login shell again (a person's press)
        const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'btn-cancel settings-chip-recheck'; rb.textContent = t('Re-check');
        rb.title = t('Re-check there asks your shell again once {cli} is installed', { cli: c.recheck });
        rb.onclick = (e) => { e.preventDefault(); const a = this.app || {}; a._cliRecheckDue = true; a._showAgentsDialog?.(); };
        chipLine.appendChild(rb);
      }
    }
    const desc = document.createElement('div');
    desc.className = 'settings-row-desc';
    desc.textContent = schema.description;
    const pathEl = document.createElement('div');
    pathEl.className = 'settings-row-path';
    pathEl.textContent = path;
    pathEl.hidden = !this._showAdvanced; // lane ui-plain-words usage-17: the setting's key is an engineer's word — shown with «显示高级设置» only
    info.append(label);
    if (chipLine.childNodes.length) info.append(chipLine);
    info.append(desc);
    { // a default-model row says whose list its options are, by the menus' own line (主开发 r15579 (3); app.js applyAvailableModels sets it)
      const line = reportLine(schema.modelReport, { t, ago: (ts) => agoText(ts, t), harness: schema.modelReport ? schema.modelReport.by : '' });
      if (line) { const m = document.createElement('div'); m.className = 'settings-row-desc settings-row-models'; m.textContent = line.text; info.append(m); }
    }
    if (modeArgsRows().includes(path)) this._renderModeArgsLine(info, row, path);   // row B-4492
    // B-7aef (B-8703's remainder): a row whose words name a command elsewhere carries its DOOR on its own line — the sentence
    // says the state, the button does the act (src/ui-needs.js: a description never routes by a menu path)
    const door = schema.door ? SETTINGS_DOORS[schema.door] : null;   // a door whose opener is missing here is never drawn (a dead button is worse than none)
    if (door && door.when(this.app || {})) info.append(needDoorButton({ label: door.label(), kind: 'secondary', door: schema.door, run: () => door.run(this.app) }));
    const more = schema.details ? techFold(schema.details, { summary: 'details' }) : null;   // lane ui-plain-words: the face is the description, the mechanics fold
    if (more) info.append(more);
    info.append(pathEl);
    if (schema.apply) this._renderApplyChip(info, path, schema);
    else if (schema.channel) this._renderChannelChip(info, schema);
    if (schema.fact === 'browser-display') this._renderDisplayFact(info);
    if (schema.fact === 'server-exit') this._renderServerExitFact(info);   // row B-1c15: what is known of where this server goes out, whose word it is, and the door to check, type or clear it
    if (schema.fact === 'browser-engine') this._renderEngineFact(info, row, path); // lane engine-plugin: where the default engine comes from + the engines here
    if (schema.fact === 'attention-today') this._renderAttentionToday(info);
    if (schema.fact === 'entry-label') this._renderEntryLabelFact(info, row, path);   // 主开发 r4483: what the stored value makes the next chat start pass
    if (schema.fact === 'codex-window') this._renderCodexWindowFact(info, row, path);   // B-e670: what the stored window makes the next Codex start ask for
    if (schema.fact === 'kept-files') this._renderKeptFiles(info);   // lane chat-attachments-persist: what the dropped files take, and the orphans' Remove door
    if (schema.fact === 'data-folder') this._renderDataFolderFact(info);   // B-8797 (lane hub-loop-stalls, r5195): where VibeSpace's own records live — WORDS, no press
    if (path === DECISION_BUDGET_PATH) this._renderDecisionToday(info);   // the cap's row says what today cost against it
    if (SPEND_LIMIT_FIELDS[path]) this._renderSpendNow(info, SPEND_LIMIT_FIELDS[path], path);   // row B-8c64: what is used of it now, and the pace while it is full
    if (path === VOICE_SUGGEST_PATH) mountSuggestionList(info);            // every word suggested now, each with 加入 / 忽略 (the door)
    if (schema.fact === 'https-address') { row.classList.add('has-wide-fact'); this._renderHttpsFact(row); } // the full row's width (a phone's label column is too narrow for an address)
    if (schema.proposable === true) this._renderHeldLine(info, path);   // lane setting-doors pick 2: a hold an agent's proposed change left on the row — its words and «End now»
    if (schema.fact === 'auto-resume-bulk') { row.classList.add('has-wide-fact'); renderAutoResumeBulk(row, this.app); } // lane auto-resume-bulk: the two bulk acts + the batch's cost, said before the click (src/lib/bulk-resume.js)

    const controlWrap = document.createElement('div');
    controlWrap.className = 'settings-row-control';

    const control = this._createControl(path, schema, row);
    controlWrap.appendChild(control);
    if ((schema.type === 'number' && !schema.slider && !schema.store) || schema.serverVerdict) controlWrap.appendChild(this._saveMark(path));   // lane owner-press-attended (+ a row the server may refuse: its words wait here)
    // lane think-tools-phone: a text box's save says its outcome too — «Saving…» → «Saved», or «Not saved — the server did not answer…»
    // (a failed save keeps the words holding a stale page's reload; the person must be told they are not on the server)
    if ((schema.type === 'json' || (schema.type === 'text' && schema.multiline)) && !schema.store) controlWrap.appendChild(this._saveMark(path));
    // row B-574d (c), 主开发 r19493: a switch, a list, a short text showed its new value where nothing was saved, with no word. Such a row stays without a mark, and says it when its change did not land
    if (!schema.store && !controlWrap.querySelector('.settings-save-mark')) controlWrap.appendChild(this._saveMark(path, { quiet: true }));
    // lane settings-multiline-row (owner 2026-10-14): a multi-line box STACKS — the words above it across the row, the box
    // under them across the row (style.css "settings rows never squeeze their words"); read off the control, so every textarea row does
    if (control.tagName === 'TEXTAREA' || control.querySelector('textarea')) row.classList.add('settings-row-stack');
    if (this._governors?.has(path)) controlWrap.addEventListener('change', () => setTimeout(() => { if (this._content?.isConnected) this._rerenderKeepingPlace(this._content, this._nav); }, 0));

    // Reset button (only shown when modified)
    if (this.settings.isModified(path)) {
      const resetBtn = document.createElement('button');
      resetBtn.className = 'settings-reset-btn';
      resetBtn.textContent = '↺';
      resetBtn.title = t('Reset to default');
      resetBtn.onclick = () => { this.settings.reset(path); row.classList.remove('modified'); this._refreshControl(row, path, schema); if (this._governors?.has(path) && this._content?.isConnected) this._rerenderKeepingPlace(this._content, this._nav); };
      controlWrap.appendChild(resetBtn);
    }

    const reloadLine = this._reloadLine(path, schema);
    if (reloadLine) info.append(reloadLine);
    row.append(info, controlWrap);
    return row;
  }

  /** lane setting-doors pick 2: A HELD ROW SAYS SO — a one-press change from an agent's ask stands on it («1600 until 22:00, then 800»,
   *  the For-you card's own words) with «End now»: POST /api/setting-holds/end — the hold returns now (the hub's act: back to its
   *  «before» only while the row still holds the hold's value). A refusal is said in the hub's words. Redrawn when the holds change
   *  (app.js — the `setting-holds` broadcast ⇒ redrawOpen). No hold ⇒ nothing drawn. */
  _renderHeldLine(info, path) {
    const words = holdWords(path, t);
    if (!words) return;
    const line = document.createElement('div');
    line.className = 'settings-row-held';
    line.dataset.held = path;
    const said = document.createElement('span');
    said.className = 'settings-row-held-words';
    said.textContent = t('Held at {hold}', { hold: words });
    const end = document.createElement('button');
    end.type = 'button';
    end.className = 'settings-link-btn settings-held-end';
    end.textContent = t('End now');
    end.title = t('Ends the hold now: the row goes back at once');
    end.onclick = async () => {
      end.disabled = true;
      const r = await fetchJson('/api/setting-holds/end', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: path }) });
      end.disabled = false;
      // worded BY ITS CODE (the check's words-7): a settings file that refused says so and that the row stays — never «unreachable»
      if (!(r && r.ok)) {
        const why = !r ? t('server unreachable') : r.code === 'return-failed' ? t('the settings file could not be written — it stays at {value}', { value: Number(r.value) })
          : r.code === 'spend_row_owner_only' ? t('only your own page can change it — nothing changed')
          : r.code === 'setting_holds_unread' ? t('the record of raised ceilings could not be read, so the hold cannot end until it reads — you can still lower it on its row')   // r3095: the holds' file held — its own sentence
          : r.code === 'setting_holds_starting' ? t('VibeSpace has just started and nothing was changed — press again in a moment')   // r15120: the start's read of that file has not answered yet
          : t('this change cannot be pressed here — change it on the row');
        showToast(t('Could not end the hold: {why}', { why }), { type: 'error', duration: 9000 });
      } else if (r.changedByHand) showToast(t('You had changed it by hand, so the hold had already ended — it stays at {value}', { value: Number(r.value) }));
    };
    line.append(said, end);
    info.appendChild(line);
  }

  /** lane owner-press-attended: a number row's SAVE MARK — «Not saved yet» → «Saving…» → «Saved» (a Spending row adds the
   *  number the server USES: its echo of the last save, else the guard's own reader over what the server confirmed). ONE
   *  save-state subscription per SettingsUI (taken with the first mark) patches the marks of the OPEN window by their
   *  `data-path` — a re-render (every search keystroke draws the rows again) adds no listener. */
  _saveMark(path, { quiet = false } = {}) {
    const mark = document.createElement('span');
    mark.className = 'settings-save-mark';
    mark.dataset.path = path; if (quiet) mark.dataset.quiet = '1';
    mark.setAttribute('aria-live', 'polite');
    this._drawSaveMark(mark, path); const all = this._marks || (this._marks = new Set()); all.add(mark);
    // a settings stand-in without save states (a suite's fake store, a door that draws these rows elsewhere) draws the mark idle
    if (!this._saveMarkSub && typeof this.settings.onSaveState === 'function') this._saveMarkSub = this.settings.onSaveState((p) => {
      for (const m of this._marks) if (m.dataset.path === p && m.isConnected !== false) this._drawSaveMark(m, p);   // (wherever the row stands: the Channels' ⚙ draws rows of this renderer outside of the window)
      if (this._content && this._content.isConnected) this._drawFoot();   // a save a hold refused: the foot stops promising
    });
    return mark;
  }
  /** r2: a number typed and not yet committed (Enter / leaving the field) — the FIELD's state, the store holds nothing */
  _markTyped(path, typed) {
    if (!this._typed) this._typed = new Set();
    if (typed === this._typed.has(path)) return;
    if (typed) this._typed.add(path); else this._typed.delete(path);
    const c = this._content;
    if (c && c.isConnected) for (const m of c.querySelectorAll('.settings-save-mark')) if (m.dataset.path === path) this._drawSaveMark(m, path);
  }
  /** the window's foot: its rule, or nothing while the settings are held (footWords, B-225b) */
  _drawFoot() {
    const f = this._foot;
    if (!f) return;
    const words = footWords(this.settings.held, t);
    if (f.textContent !== words) f.textContent = words;
    f.hidden = !words;
  }
  _drawSaveMark(mark, path) {
    const S = this.settings;
    const st = this._typed && this._typed.has(path) ? 'typed' : typeof S.saveStateOf === 'function' ? S.saveStateOf(path) : 'idle';
    const inForce = inForceOf(path, { live: typeof S.liveEcho === 'function' ? S.liveEcho() : null, server: (k) => (typeof S.serverValue === 'function' ? S.serverValue(k) : S.get(k)), budgetLimits });
    const text = mark.dataset.quiet && st !== 'failed' && st !== 'refused' ? '' : saveMarkWords(st, t, { inForce, refused: typeof S.refusedOf === 'function' ? S.refusedOf(path) : null, held: typeof S.failHeldOf === 'function' && S.failHeldOf(path), away: typeof S.failDriveOf === 'function' && S.failDriveOf(path) });
    if (mark.textContent !== text) mark.textContent = text;
    if (mark.dataset.state !== st) mark.dataset.state = st;
    mark.hidden = !text;
  }

  /** lane headless-fallback (2026-09-28): the FACT beside the headed PREFERENCE — this machine's display right now, read
   *  only (GET /api/browser/display: a readdir + a few local socket connects, asked when the row draws, never on a timer).
   *  A window asked of a machine with no desktop session runs headless instead of failing; the line says which it is. */
  /** lane attention-policy: ONE BLOCK of rows (`schema.block`) under its own head. The Settings window draws it in its
   *  category; the Channels first screen's ⚙ door draws the SAME element — this renderer, never a copy. `items` = the
   *  view model's rows (a search keeps its matches); absent = every row of the block. A preset re-fills the block. */
  renderBlock(block, { items = null } = {}) {
    if (!items) this._pruneMarks();   // (a draw of its own: the Channels' ⚙)
    const box = document.createElement('div');
    box.className = 'settings-block';
    box.dataset.settingsBlock = block;
    const fill = () => {
      const list = items || Object.entries(SETTINGS_SCHEMA).filter(([, s]) => s.block === block || s.alsoBlock === block).map(([path, schema]) => ({ path, schema, chips: null }));
      const head = document.createElement('div');
      head.className = 'settings-subsection-title';
      head.textContent = (list[0] && list[0].schema.blockTitle) || '';
      box.replaceChildren(head, ...list.map(({ path, schema, chips }) => this._renderSetting(path, schema, chips)));
    };
    box._fill = fill;
    fill();
    return box;
  }

  /** lane attention-policy: the judge's readout under its switch — "Today: judged N · M needed you" (GET
   *  /api/channels/attention, asked when the row draws, never on a timer). */
  /** lane chat-attachments-persist (the cut): what the files a person dropped into a temporary folder take now (GET
   *  /api/chat-attachments/usage) — and, apart, what belongs to conversations that no longer exist, with a Remove door that
   *  names the count and the size BEFORE it acts (the POST carries exactly those; the hub refuses if they moved). A read that
   *  fails is said, never «0». */
  /** B-8797 (lane hub-loop-stalls, 主开发 r5195): WHERE VibeSpace's own records live (GET /api/data-folder — the hub's one verdict,
   *  src/server/data-folder-notice.js): on this computer's own disk, or on a network / user-space drive with the For-you notice's
   *  own words. Words only: no press on it, and nothing here silences the notice. */
  _renderDataFolderFact(info) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact';
    line.dataset.dataFolder = '1';
    line.textContent = t('checking…');
    info.appendChild(line);
    const say = (v) => {
      if (!v || typeof v !== 'object' || typeof v.folder !== 'string') return t('Could not read where VibeSpace keeps its own records');
      if (v.state === 'local') return t('VibeSpace keeps its own records in {folder}, on this computer\'s own disk', { folder: v.folder });
      // r5244: a VIEW is said here too (the notice's own line): through a view to a network drive, or a view over another file system
      const view = v.view && v.kind === 'network' ? ` ${t('The folder reaches that drive through a {view} view.', { view: String(v.view) })}` : v.view && v.shows ? ` ${t('The folder is a {view} view of a {shows} file system: the program that serves the view is what can stop answering.', { view: String(v.view), shows: String(v.shows) })}` : '';
      if (v.state === 'remote' && v.kind === 'network') return `${t('VibeSpace keeps its own records in {folder}, which is on a network drive ({type}): if that drive stops answering, VibeSpace stops answering with it', { folder: v.folder, type: String(v.type || '') })}. ${t('VibeSpace reads and writes these records all the time, so a slow or lost connection to that drive holds the whole hub.')}${view}`;
      if (v.state === 'remote') return `${t('VibeSpace keeps its own records in {folder}, which is on a drive served by a program in user space ({type}): if that program or its connection stops answering, VibeSpace stops answering with it', { folder: v.folder, type: String(v.type || '') })}. ${t('VibeSpace reads and writes these records all the time, so a slow or lost connection to that drive holds the whole hub.')}${view}`;
      if (v.why === 'a symlink loop') return t('Where VibeSpace keeps its own records ({folder}) is not known: the folder\'s path loops on its own links', { folder: v.folder });   // (the round's should: a loop is no unread table)
      return t('Where VibeSpace keeps its own records ({folder}) is not known: the mount table could not be read', { folder: v.folder });
    };
    fetchJson('/api/data-folder').then((v) => { line.textContent = say(v); }).catch(() => { line.textContent = say(null); });
  }
  _renderKeptFiles(info) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact';
    line.dataset.keptFiles = '1';
    line.textContent = t('checking…');
    info.appendChild(line);
    const gone = document.createElement('div');
    gone.className = 'settings-row-fact';
    gone.dataset.keptOrphans = '1';
    info.appendChild(gone);
    const mb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(b >= 10485760 ? 0 : 1)} MB` : `${Math.max(0, Math.round(b / 1024))} KB`);
    const unread = () => { line.textContent = t('Could not read what is kept now'); };
    fetchJson('/api/chat-attachments/usage').then((u) => { if (!u || !Number.isFinite(Number(u.files)) || !Number.isFinite(Number(u.bytes))) return unread(); line.textContent = t('Files you dropped into a temporary folder, kept with their conversations: {n} files, {size}', { n: Number(u.files), size: mb(Number(u.bytes)) }); }).catch(unread);
    fetchJson('/api/chat-attachments/orphans').then((o) => {
      if (o && Number(o.unchecked) > 0) {   // a read failed: those folders are kept, and the person is told why nothing is offered for them
        const un = document.createElement('div');
        un.className = 'settings-row-fact';
        un.dataset.keptUnchecked = '1';
        un.textContent = t('Could not check whether {n} conversations still exist — their files are kept', { n: Number(o.unchecked) });
        info.appendChild(un);
      }
      if (!o || !(Number(o.files) > 0)) return;
      const files = Number(o.files), bytes = Number(o.bytes);   // captured BEFORE the dialog: the door acts on exactly these
      gone.textContent = t('Files of conversations that no longer exist: {n} files, {size}', { n: files, size: mb(bytes) }) + ' ';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settings-link-btn';   // the settings page's own themed link button
      btn.textContent = t('Remove…');
      btn.addEventListener('click', async () => {
        const yes = await showConfirmDialog({ title: t('Remove files'), message: t('Remove {n} files ({size}) of conversations that no longer exist? This cannot be undone.', { n: files, size: mb(bytes) }), confirmText: t('Delete'), danger: true });
        if (!yes) return;
        const r = await fetchJson('/api/chat-attachments/orphans/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ files, bytes }) });
        if (!r || r.error) { showToast(r && r.code === 'changed' ? t('What would be removed changed — look again') : t('Not removed: {why}', { why: (r && r.error) || t('no answer') }), { type: 'error' }); return; }
        showToast(t('Removed {n} files ({size})', { n: Number(r.files) || 0, size: mb(Number(r.bytes) || 0) }));
        gone.textContent = '';
      });
      gone.appendChild(btn);
    });
    // B-3774 (b) (主开发 r8076): the files AGENTS fetched for conversations that no longer exist — their own line, the person's own sweep.
    // The full round's fold (c) (主开发 r9037): NOT READ IS NEVER EMPTY — a list that could not be made, or entries that could not be judged,
    // SAY so (their files stay kept, and counted on the account's card); a sweep that could not take every file says how many stayed and
    // the line is drawn again from what stands (never cleared while files remain)
    const ag = document.createElement('div');
    ag.className = 'settings-row-fact';
    ag.dataset.keptApiOrphans = '1';
    const agUn = document.createElement('div');
    agUn.className = 'settings-row-fact';
    agUn.dataset.keptApiUnchecked = '1';
    const drawAg = () => fetchJson('/api/channels/api/files/orphans').then((o) => {
      ag.textContent = ''; agUn.textContent = '';
      const all = !o || !!o.error || !!o.why;
      const un = all ? 0 : Number(o.unchecked) || 0;
      if (all) agUn.textContent = t('Could not check which files agents fetched belong to conversations that no longer exist — they are kept');
      else if (un === 1) agUn.textContent = t('Could not check whether 1 conversation that agents fetched files for still exists — its files are kept');
      else if (un > 1) agUn.textContent = t('Could not check whether {n} conversations that agents fetched files for still exist — their files are kept', { n: un });
      if (agUn.textContent && !agUn.isConnected) info.appendChild(agUn);
      if (all || !(Number(o.files) > 0)) return;
      const files = Number(o.files), bytes = Number(o.bytes);   // captured BEFORE the dialog: the door acts on exactly these
      ag.textContent = t('Files agents fetched for conversations that no longer exist: {n} files, {size}', { n: files, size: mb(bytes) }) + ' ';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settings-link-btn';
      btn.textContent = t('Remove…');
      btn.addEventListener('click', async () => {
        const yes = await showConfirmDialog({ title: t('Remove files'), message: t('Remove {n} files ({size}) that agents fetched for conversations that no longer exist? This cannot be undone.', { n: files, size: mb(bytes) }), confirmText: t('Delete'), danger: true });
        if (!yes) return;
        const r = await fetchJson('/api/channels/api/files/orphans/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ files, bytes }) });
        if (!r || r.error) { showToast(r && r.code === 'changed' ? t('What would be removed changed — look again') : t('Not removed: {why}', { why: (r && r.error) || t('no answer') }), { type: 'error' }); return; }
        if (Number(r.left) > 0) { showToast(t('Removed {n} files ({size}); {left} could not be removed now', { n: Number(r.files) || 0, size: mb(Number(r.bytes) || 0), left: Number(r.left) }), { type: 'warn' }); drawAg(); return; }
        showToast(t('Removed {n} files ({size})', { n: Number(r.files) || 0, size: mb(Number(r.bytes) || 0) }));
        ag.textContent = '';
      });
      ag.appendChild(btn);
      if (!ag.isConnected) info.appendChild(ag);
    });
    drawAg();
  }
  _renderAttentionToday(info) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact';
    line.dataset.attentionToday = '1';
    line.textContent = t('checking…');
    info.appendChild(line);
    // the counts are the 需关注 judge's own (GET /api/channels/attention); the money is the plugin's day (lane
    // decision-spend-readout: every place that names the judge says what it cost — the by-use breakdown on hover)
    let counts = null, money = null;
    const draw = () => {
      if (!counts) return;
      const d = counts.today || {};
      if (!counts.on) { line.textContent = t('The judge is off — nothing is judged'); line.title = ''; return; }
      paintDecisionLine(line, money || { title: '', warn: false }, () => t('Today: judged {n} · {m} needed you', { n: Number(d.judged) || 0, m: Number(d.hits) || 0 }) + (money && money.on ? ' · ' + money.spend : ''));
    };
    fetchJson('/api/channels/attention').then((r) => { counts = r || { on: false }; draw(); }).catch(() => { line.textContent = ''; });
    liveDecisionLine(line, (L) => { money = L; draw(); });
  }

  /** lane decision-spend-readout: under the plugin.llm.dailyBudgetUsd row — today's money against that cap
   *  (red at 90 %), the by-use breakdown on hover; patched in place while the row is drawn. */
  _renderDecisionToday(info) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact';
    line.dataset.decisionToday = '1';
    line.textContent = t('checking…');
    info.appendChild(line);
    liveDecisionLine(line, (L) => paintDecisionLine(line, L, 'text'));
  }

  /** row B-8c64 (主开发 r19435 / r19436): under each limit for turns nobody typed, how it stands (GET /api/spend/limits-now, asked when the row draws, never on a timer) and, while it is
   *  full, the pace of the moment: never a promise of five minutes. */
  _renderSpendNow(info, field, path) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact';
    line.dataset.spendNow = path;
    line.textContent = t('checking…');
    info.appendChild(line);
    this._askSpendNow(line, field);
    if (!this._spendNowSub && typeof this.settings.onSaveState === 'function') this._spendNowSub = this.settings.onSaveState((p, st) => {   // a limit was changed and saved: each of the three rows says how it stands under the new one
      if (st === 'saved' && SPEND_LIMIT_FIELDS[p]) for (const l of document.querySelectorAll('[data-spend-now]')) this._askSpendNow(l, SPEND_LIMIT_FIELDS[l.dataset.spendNow], true);
    });
  }
  /** the three rows are drawn, and drawn anew, in one moment: they read one answer */
  _askSpendNow(line, field, anew = false) {
    const had = this._spendNowAsk; if (!had || Date.now() - had.at > (anew ? 200 : 2000)) this._spendNowAsk = { at: Date.now(), p: fetchJson('/api/spend/limits-now').catch(() => null) };
    this._spendNowAsk.p.then((r) => { line.textContent = spendNowWords(r && r.now && r.now[field], t, field); });
  }

  /** lane setting-doors f1 (主开发 2026-11-15): the open Settings window redraws in place when a fact its rows read changed (the
   *  sign-in flag: the password set or removed, the home answer) — a sentence about who can change money limits is never left
   *  false while shown. */
  redrawOpen() {
    const w = [...this.app.wm.windows.values()].find((x) => x.type === 'settings');
    const content = w && w.content.querySelector('.settings-content'), nav = w && w.content.querySelector('.settings-nav');
    if (content && nav) this._rerenderKeepingPlace(content, nav);
  }

  /** lane setting-doors pick 0 (b3): with sign-in OFF nothing tells the owner's page from another program, so Settings › Spending
   *  says so — the ceilings refuse a bearer and a request with no mark of the owner's page, yet anything that can reach this
   *  instance and dresses as its page can change them — with the door to turn sign-in on (the ⚙ menu's own password dialog). */
  _renderSpendSignInOff(section) {
    // a STANDARD row's shape (words in .settings-row-info, the door in .settings-row-control) so the layout rail treats it as
    // any row (test-settings-row-layout: a row of its own shape wrapped its button under the words at 600 / 390 px)
    const row = document.createElement('div');
    row.className = 'settings-row settings-spend-signin';
    const info = Object.assign(document.createElement('div'), { className: 'settings-row-info' });
    info.append(Object.assign(document.createElement('div'), { className: 'settings-row-desc', textContent: t('Sign-in is off: anything that can reach VibeSpace can change these limits. Set a password so only you can.') }));
    const controlWrap = Object.assign(document.createElement('div'), { className: 'settings-row-control' });
    const open = Object.assign(document.createElement('button'), { className: 'settings-link-btn', textContent: t('Set password…') });
    open.onclick = () => this.app._showPasswordDialog();
    controlWrap.appendChild(open);
    row.append(info, controlWrap);
    section.appendChild(row);
  }

  /** lane decision-spend-readout: Settings › Spending lists what bills — the LLM plugin's day and month beside the
   *  ceilings, with a door to the plugin's own section (the cap lives there). */
  _renderDecisionSpend(section, content, nav) {
    const row = document.createElement('div');
    row.className = 'settings-row settings-spend-producer';
    row.dataset.spendProducer = 'llm';
    const line = Object.assign(document.createElement('div'), { className: 'settings-row-fact', textContent: t('checking…') });
    const open = Object.assign(document.createElement('button'), { className: 'settings-link-btn', textContent: t('Open settings') });
    const cat = pluginCategoryOf('llm');
    open.disabled = !cat;
    open.onclick = () => { if (cat) { this._onlyCategory = null; this._renderContent(content, nav); this._showCategory(content, nav, cat); } };
    row.append(line, open);
    section.appendChild(row);
    liveDecisionLine(line, (L) => paintDecisionLine(line, L, 'month'));
  }

  /** lane attention-policy: a row that stores NOTHING in settings — the judge's switch (`store: {plugin, feature}`, the
   *  plugin's own config) or the preset (`store: 'derived'`, which SETS the block's rule rows + the judge's switch). */
  _createStoredElsewhere(path, schema, row) {
    if (schema.store === 'derived') return this._createPreset(path, schema, row);
    const { plugin, feature } = schema.store;
    const toggle = document.createElement('label');
    toggle.className = 'settings-toggle';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.disabled = true;
    input.dataset.pluginFeature = `${plugin}.${feature}`;
    readPluginFeature(plugin, feature).then((v) => { input.checked = v === true; input.disabled = v === null; });
    input.onchange = async () => {
      const want = input.checked;
      try { await writePluginFeature(plugin, feature, want); } catch (e) { input.checked = !want; showToast(e.message, { type: 'error' }); }
    };
    const slider = document.createElement('span');
    slider.className = 'settings-toggle-slider';
    toggle.append(input, slider);
    return toggle;
  }

  /** The preset radio: shows which mix the switches are (PURE presetOf), and a pick SETS them (presetSwitches). */
  _createPreset(path, schema, row) {
    const wrap = document.createElement('div');
    wrap.className = 'settings-radio-group';
    wrap.setAttribute('role', 'radiogroup');
    const name = 'settings-radio-' + path.replace(/[^a-z0-9]+/gi, '-');
    const judgeRow = Object.values(SETTINGS_SCHEMA).find((s) => s.block === schema.block && s.store && s.store.plugin);
    const inputs = schema.options.map((opt) => {
      const l = document.createElement('label');
      l.className = 'settings-radio';
      const i = document.createElement('input');
      i.type = 'radio'; i.name = name; i.value = opt.value;
      l.append(i, document.createTextNode(' ' + opt.label));
      wrap.appendChild(l);
      return i;
    });
    let judge;
    const show = () => { const cur = presetOf(attentionPolicy((k) => this.settings.get(k), judge)); for (const i of inputs) i.checked = i.value === cur; };
    const reread = () => (judgeRow ? readPluginFeature(judgeRow.store.plugin, judgeRow.store.feature) : Promise.resolve(null)).then((v) => { judge = v === null ? undefined : v; show(); });
    const keys = ATTENTION_RULES.map((c) => `channels.attention.rule.${c}`);
    // a rule's switch or the judge's moved: say the mix again (each listener leaves once its row is gone)
    const onRule = () => { if (!wrap.isConnected) { off(); return; } show(); };
    const onJudge = () => { if (!wrap.isConnected) { off(); return; } reread(); };
    const off = () => { for (const k of keys) this.settings.off(k, onRule); pluginFeatureListeners.delete(onJudge); };
    for (const k of keys) this.settings.on(k, onRule);
    pluginFeatureListeners.add(onJudge);
    show();
    reread();
    for (const i of inputs) i.onchange = async () => {
      if (!i.checked) return;
      const sw = presetSwitches(i.value);
      if (!sw) return;
      for (const [k, v] of Object.entries(sw.settings)) this.settings.set(k, v);
      if (judgeRow) { try { await writePluginFeature(judgeRow.store.plugin, judgeRow.store.feature, sw.judge); } catch (e) { showToast(e.message, { type: 'error' }); } }
      const box = row.closest('[data-settings-block]');
      if (box && box._fill) box._fill();
    };
    return wrap;
  }

  /** `slider: true` on a number row: a range with its value beside it (lane attention-policy: the judge's threshold). */
  _createSlider(path, schema, row, value) {
    const wrap = document.createElement('div');
    wrap.className = 'settings-slider';
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'settings-input-range';
    input.min = schema.min; input.max = schema.max; input.step = schema.step; input.value = value;
    const out = document.createElement('output');
    out.className = 'settings-slider-value';
    const fmt = (v) => Number(v).toFixed(2);
    out.textContent = fmt(value);
    input.oninput = () => { out.textContent = fmt(input.value); };
    input.onchange = () => {
      const c = clampToSchema(schema, parseFloat(input.value));
      this.settings.set(path, c.value);
      out.textContent = fmt(c.value);
      row.classList.toggle('modified', this.settings.isModified(path));
    };
    wrap.append(input, out);
    return wrap;
  }

  _renderDisplayFact(info) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact';
    line.textContent = t('checking…');
    info.appendChild(line);
    fetchJson('/api/browser/display').then((r) => { if (line.isConnected || line.parentNode) line.textContent = machineDisplayText(r); });
  }

  /** row B-1c15: this server's own exit — the line (src/lib/server-exit-words.js) and its door; asked when the row draws, once a change of the switch, of the service or of its address is SAVED or comes from another page, and when any page or VibeSpace itself changes what is kept (`browser-server-exit`) */
  _renderServerExitFact(info) {
    const line = document.createElement('div'), ws = this.app && this.app.ws;
    line.className = 'settings-row-fact settings-server-exit-fact';
    line.textContent = t('checking…');
    let n = 0;
    const read = () => { const mine = ++n; readServerExit().then((r) => { if (mine === n && (line.isConnected || line.parentNode)) line.textContent = serverExitLine(r && r.ok ? r.exit : null, t, { lang: deviceLocale() }).text; }); };
    const onMsg = (m) => { if (!m || m.type !== 'browser-server-exit') return; if (line.isConnected) read(); else ws?.offGlobal?.(onMsg); };   // (a row that was drawn anew leaves its ear behind: taken off at the next word)
    ws?.onGlobal?.(onMsg);
    // another page's change is the server's already: read at once. This page's own is told before it is on its way (the store marks it behind that word), and is read once it is saved
    const heard = () => queueMicrotask(() => { if (!gone() && !SERVER_EXIT_ROWS.some((p) => ['pending', 'saving'].includes(this.settings.saveStateOf?.(p)))) read(); });
    const off = this.settings.onSaveState?.((p, state) => { if (!gone() && state === 'saved' && SERVER_EXIT_ROWS.includes(p)) read(); });
    const gone = () => { if (line.isConnected) return false; off?.(); for (const p of SERVER_EXIT_ROWS) this.settings.off?.(p, heard); return true; };
    for (const p of SERVER_EXIT_ROWS) this.settings.on?.(p, heard);
    info.append(line, needDoorButton({ label: t('Check or set it…'), kind: 'secondary', door: 'server-exit', run: () => openServerExitDialog(this.app, { onDone: read }) }));
    read();
  }

  /** 主开发 r4483: the entry label's fact line — the verdict of the STORED value (off, the name the next chat start reports, or a
   *  refused typed name with its reason), drawn again after every change of the row's select or typed field. */
  _renderEntryLabelFact(info, row, path) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact settings-entry-label-fact';
    const paint = () => { line.textContent = entryFactText(this.settings.get(path)); };
    paint();
    info.appendChild(line);
    if (row) row.addEventListener('change', () => setTimeout(paint, 0));
  }
  /** B-e670: the Codex window's fact line — what the STORED value makes the next start ask for (nothing, a number of tokens, or a
   *  typed text that is not used and why), drawn again after every change of the row. */
  _renderCodexWindowFact(info, row, path) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact settings-codex-window-fact';
    const paint = () => { line.textContent = codexWindowWords(this.settings.get(path), t); };
    paint();
    info.appendChild(line);
    if (row) row.addEventListener('change', () => setTimeout(paint, 0));
  }
  /** row B-4492: under a program's default permission mode, what its default extra args do to it. Two rows make the sentence, the mode and the arguments: a change of either says it again in its place. The page is not
   *  drawn anew for it: a box of arguments is left by a press on another control, and that control would be gone under the press */
  _renderModeArgsLine(info, row, path) {
    const line = document.createElement('div'), lines = (this._modeArgsLines ||= new Map());
    line.className = 'settings-row-desc settings-row-mode-args';
    const paint = () => { const says = settingModeArgs(this.settings, path); line.textContent = says; line.style.display = says ? '' : 'none'; };
    paint();
    info.appendChild(line);
    lines.set(path, paint);
    if (row) row.addEventListener('change', () => setTimeout(() => { for (const again of lines.values()) again(); }, 0));
  }
  /** lane engine-plugin: the FACT beside the default-engine PREFERENCE — where the value in effect comes from (a cluster preset
   *  says so: «由集群预设») and each engine plugin's kernel on this computer (GET /api/browser/engines, asked when the row draws).
   *  Lane engine-spi-egress: the SAME answer draws the row's options (engineOptions — no engine id named in the schema). */
  _renderEngineFact(info, row = null, path = '') {
    const line = document.createElement('div');
    line.className = 'settings-row-fact settings-engine-fact';
    line.textContent = t('checking…');
    info.appendChild(line);
    this._loadEngines(row, path, line);
    const older = document.createElement('div'); older.className = 'settings-row-fact settings-engine-older'; info.appendChild(older); drawOwnEngines(this.app, older);   // row B-e523
  }
  /** lane engine-spi-egress r2: GET /api/browser/engines at EVERY draw of the row (its first and a Reset's redraw) — the fact line and
   *  the <select> from the same answer; a failed answer keeps the stored value AS ITSELF (fillEngineSelect), never Chrome. */
  _loadEngines(row, path, line) {
    const paint = (r) => {
      if (r && !r.error) this._engines = r;
      if (line && (line.isConnected || line.parentNode)) {
        line.textContent = engineFactText(r, t);
        // lane ui-needs-a-button pick 5: what the line says is missing has its door on the line
        const fd = engineFactDoor(r), d = fd ? (fd.plugin ? pluginDoor(this.app, fd.plugin, { label: t('Its settings…'), kind: 'secondary' }) : pluginsDoor(this.app, { label: t('Plugins…'), kind: 'secondary' })) : null;
        if (d) line.append(' ', needDoorButton(d));
        this._paintKernelDoors(line, r, () => this._loadEngines(row, path, line));
      }
      const sel = row ? row.querySelector('select.settings-select') : null;
      if (sel) fillEngineSelect(sel, r && !r.error ? r : null, this.settings.get(path), t, document);
    };
    Promise.resolve(fetchJson('/api/browser/engines')).then(paint, () => paint({ error: 'unreachable' }));
  }
  /** B-0bc7: «Download kernel» under the engine fact — one button per door (kernelDoors: an engine plugin whose kernel is not here, or
   *  whose waiting kernel could not be read), drawn again with every answer, each door's last answer in words beside it (a refusal by
   *  its code). While any kernel downloads the row is asked again every 1.5 s — the card's progress (kernel.state), whoever started it,
   *  until it ends (installed, or failed with its words and the door back): the POST answers when the download STARTS. */
  _paintKernelDoors(line, r, again) {
    const next = line.nextElementSibling;
    let box = next && next.classList && next.classList.contains('settings-engine-doors') ? next : null;
    if (!this._kernelAsks) this._kernelAsks = new Set();
    if (!this._kernelSaid) this._kernelSaid = new Map();
    const tick = () => { if (!line._kernelTick) line._kernelTick = setTimeout(() => { line._kernelTick = null; if (line.isConnected) again(); }, 1500); }; // the tick is the LINE's: a redrawn row asks on its own
    // the second adversarial read: a read that FAILED (fetchJson's null, an error) never ends a download's progress — the doors stay as
    // drawn and the row is asked again while a download was running
    const step = kernelPollStep(r, line._kernelPolling);
    line._kernelPolling = step.polling;
    if (!step.redraw) { if (step.tick) tick(); return; }
    // its verdict's must: a door's old answer ends when its download STARTS (kernelSaidStep) — never on a read that still says
    // downloading, so a press on a busy door SHOWS its words
    { const ns = kernelSaidStep({ said: this._kernelSaid, states: this._kernelStates || new Map(), engines: r.engines }); this._kernelSaid = ns.said; this._kernelStates = ns.states; }
    const doors = kernelDoors(r);
    const said = doors.filter((d) => this._kernelSaid.get(d.id));
    if (!doors.length) { if (box) box.remove(); } else {
      if (!box) { box = document.createElement('div'); box.className = 'settings-engine-doors'; line.after(box); }
      // its verdict's should: the 1.5 s tick redraws only when the doors MOVED, and a redraw gives the focus back to its door.
      // (a kept draw keeps its buttons' onclick closures over the OLD `d`: every field an onclick reads must be in this signature)
      const sig = JSON.stringify(doors.map((d) => [d.id, d.label, !!(d.busy || this._kernelAsks.has(d.id)), this._kernelSaid.get(d.id) || '']).concat([doors.length]));
      if (box._doorsSig === sig) { if (step.tick) tick(); return; }
      box._doorsSig = sig;
      const focused = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.engine || null : null;
      box.replaceChildren(...doors.flatMap((d) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.engine = d.id;
        b.className = 'settings-engine-download';
        b.textContent = doors.length > 1 ? t('Download kernel: {plugin}', { plugin: d.label }) : t('Download kernel');
        const busy = d.busy || this._kernelAsks.has(d.id);
        b.classList.toggle('is-busy', busy); // the control-says-why census: the door stays live — a press while it downloads SAYS so (never a dead button)
        b.onclick = () => { if (d.busy || this._kernelAsks.has(d.id)) { this._kernelSaid.set(d.id, t('its kernel is already downloading')); again(); return; } this._downloadKernel(d.id, again); };
        if (!said.includes(d)) return [b];
        const w = document.createElement('span'); w.className = 'settings-engine-said'; w.textContent = this._kernelSaid.get(d.id);
        return [b, w];
      }));
      if (focused) { const fb = [...box.querySelectorAll('button.settings-engine-download')].find((x) => x.dataset.engine === focused); if (fb) fb.focus(); }
    }
    if (step.tick) tick();
  }
  /** B-0bc7: a person's «Download kernel» — POST /api/browser/engines/:id/kernel: it answers when the download STARTS (or at once with a
   *  refusal by name); the row is asked again then, and keeps asking while it downloads (_paintKernelDoors); one ask per engine. */
  async _downloadKernel(id, again) {
    if (!this._kernelAsks) this._kernelAsks = new Set();
    if (!this._kernelSaid) this._kernelSaid = new Map();
    if (this._kernelAsks.has(id)) return;
    this._kernelAsks.add(id); this._kernelSaid.delete(id);
    again();
    let ans = null;
    try { ans = await fetchJson(`/api/browser/engines/${encodeURIComponent(id)}/kernel`, { method: 'POST' }); } finally { this._kernelAsks.delete(id); }
    const words = kernelDownloadWords(ans, t);
    if (words) this._kernelSaid.set(id, words);
    again();
  }

  /** lane https-tailscale: the hub's https address (GET /api/tls — the plan src/server/tls.js holds, no probe on render):
   *  "Secure address: https://<domain>:<port> — …" with a Copy button, or the plan's `off` words (the owner's step).
   *  lane tls-pass-retry: Check again = POST /api/tls/recheck (a pass now); while off, the last failed call in small text. */
  _renderHttpsFact(host) {
    const line = document.createElement('div');
    line.className = 'settings-row-fact settings-https-fact';
    const text = document.createElement('span');
    text.className = 'settings-https-text';
    text.textContent = t('checking…');
    let copy = null;
    const again = document.createElement('button');
    again.className = 'settings-https-recheck';
    again.textContent = t('Check again');
    const probe = document.createElement('div');
    probe.className = 'settings-https-probe';
    // closure 2 (settings-5): the last check's raw words (a command, its error) are a debugger's — they fold under «Last check»; the
    // probe element keeps its class and its `hidden` (the https suite reads it)
    const probeFold = techFold(['…'], { mono: true, className: 'settings-https-probe-fold' }); // the door's «技术细节» — the line itself says «Last check:» (closure 2: the head was said twice)
    probeFold.querySelector('.tech-fold-body').replaceChildren(probe);
    line.append(text, again, probeFold);
    host.appendChild(line);
    const paint = (r) => {
      if (!r || !r.i18n) { text.textContent = r && r.words ? r.words : t('checking…'); return; }
      text.textContent = t(r.i18n.key, r.i18n.params || {});
      if (line._fold) { line._fold.remove(); line._fold = null; }
      line._fold = techFold((r.i18n.fold || []).map((f) => t(f.key, f.params || {})), { mono: true, className: 'settings-https-fold', summary: t('Use your own certificate') }); // lane ui-plain-words settings-5; closure F19: the summary names the option
      if (line._fold) line.appendChild(line._fold); // inside the fact line (a full-width row of it), never a column of the settings row
      line.classList.toggle('is-live', !!r.serving);
      if (copy) { copy.remove(); copy = null; }
      if (r.serving && r.url) {
        const btn = copy = document.createElement('button');
        btn.className = 'settings-https-copy';
        btn.textContent = t('Copy');
        btn.onclick = () => { copyText(r.url); btn.textContent = t('Copied'); setTimeout(() => { btn.textContent = t('Copy'); }, 1500); };
        line.insertBefore(btn, again);
      }
      const p = r.probe;
      probe.hidden = !p; probeFold.hidden = !p;
      probe.textContent = !p ? '' : t('Last check: {what}', { what: p.code === 'TIMEOUT' ? t('tailscale {cmd} timed out after {s} s', { cmd: p.cmd, s: Math.round(p.bound / 1000) })
        : p.code === 0 ? t('tailscale {cmd} answered {bytes} bytes that are not a status', { cmd: p.cmd, bytes: p.bytes })
        : t('tailscale {cmd} failed ({code}): {err}', { cmd: p.cmd, code: p.code, err: p.err || '' }) });
    };
    probe.hidden = true; probeFold.hidden = true;
    again.onclick = () => {
      again.disabled = true; text.textContent = t('checking…');
      fetchJson('/api/tls/recheck', { method: 'POST' }).then(paint).finally(() => { again.disabled = false; });
    };
    fetchJson('/api/tls').then(paint).catch(() => { text.textContent = t('checking…'); });
  }

  /** The apply-chip slot of a DERIVED per-vendor channel row (B-df40 part 3): who reads the value — the Channels
   *  engine, live, for every account of that vendor. */
  _renderChannelChip(info, schema) {
    const box = document.createElement('div');
    box.className = 'settings-row-apply';
    const head = document.createElement('div');
    head.className = 'settings-row-apply-head';
    head.textContent = t('Read by the Channels engine · {vendor}', { vendor: channelVendorName(schema.channel) });
    box.appendChild(head);
    info.appendChild(box);
  }

  /** The apply chip under a DERIVED harness row (design §4.3): what the value
   *  is for (spawn / server), and for a cli-config row the target file+key, the
   *  fresh local receipt, and a human-triggered "Check machines…" that asks
   *  every registered host's helper --status (one ssh each — never on render). */
  _renderApplyChip(info, path, schema) {
    const box = document.createElement('div');
    box.className = 'settings-row-apply';
    const head = document.createElement('div');
    head.className = 'settings-row-apply-head';
    head.textContent = applyHead(schema.apply, { t, advanced: !!this._showAdvanced }) || '';
    if (schema.apply.how) head.title = t(schema.apply.how);   // the note, on hover (lane ui-language) — prose in the person's language, a flag literal (cli-config-chips.js applyHead)
    box.appendChild(head);
    if (schema.apply.kind === 'cli-config') {
      const key = path.slice(schema.harness.length + 1);
      const rel = harnessFileRel(schema.harness, schema.apply.file) || '';
      const target = document.createElement('div');
      target.className = 'settings-row-apply-target';
      target.textContent = `${rel} → ${schema.apply.path.join('.')}`;
      box.appendChild(target);
      const list = document.createElement('div');
      list.className = 'settings-cli-receipts';
      const addLine = (l) => { const d = document.createElement('div'); d.className = 'settings-cli-receipt ' + (l.tone === 'ok' ? 'ob-ok' : l.tone === 'warn' ? 'ob-warn' : l.tone === 'bad' ? 'ob-bad' : 'settings-cli-dim'); d.textContent = l.text; list.appendChild(d); return d; };
      const pending = addLine({ tone: 'dim', text: t('checking…') });
      box.appendChild(list);
      this._cliConfigPromise ||= fetchJson('/api/agent-hooks');
      this._cliConfigPromise.then((hs) => {
        if (!list.isConnected) return;
        pending.remove();
        const cc = hs && !hs.error ? hs.cliConfig : null;
        if (!cc) { addLine({ tone: 'bad', text: `⚠ ${t('Could not read the hook status — {reason}', { reason: (hs && hs.error) || t('server unreachable') })}` }); return; }
        const r = (cc.receipts || []).find((x) => x.harness === schema.harness && x.key === key);
        const off = (cc.off || []).find((x) => x.harness === schema.harness && x.key === key);
        if (off) addLine(offLine({ t, rel: off.rel, path: off.path }));
        else if (r) {
          const lw = cc.lastWrite && (cc.lastWrite.receipts || []).some((x) => x.harness === schema.harness && x.key === key && (x.state === 'applied' || x.state === 'unchanged')) ? cc.lastWrite.at : null;
          const l = receiptLine(r, { t, where: t('this machine'), lastWriteAt: lw });
          const el = addLine(l);
          // a file that WILL be created (lane hooks-create): the line says "or press Apply" — this is that button,
          // human-triggered (the boot registration + the CLI-config plan on demand), never a greyed control
          if (l.apply) el.appendChild(this._cliApplyButton(el, (cc2) => (cc2.receipts || []).find((x) => x.harness === schema.harness && x.key === key)));
        } else addLine({ tone: 'dim', text: `? ${t('this machine')}: ${t('not checked — reinstall the agent tools')}` });
        if (cc.refused) addLine(refusalLine(cc.refused, { t })); // the root verdict (src/server-root.js) — never "applied" on a worktree / temp server
        else if (cc.registeredAfterError) addLine(recoveredLine(cc.registeredAfterError, { t })); // verify r2 ①: registered at HH:MM after an earlier read error
        else if (cc.safe === false) addLine({ tone: 'dim', text: t('This server runs from a temporary directory and never writes the real CLI config.') });
      });
      const btn = document.createElement('button');
      btn.className = 'settings-link-btn';
      btn.textContent = t('Check machines…');
      btn.title = t('Reads the CLI config on every registered machine (one connection each)');
      btn.onclick = async () => {
        btn.disabled = true;
        const hd = await fetchJson('/api/hosts');
        const hosts = (hd && hd.hosts) || [];
        // B-54b7 (the B-f276 remainder's cure, 主开发 23:20Z): a list held unread is no «none registered» — the hold is said
        if (hd && hd.unread) { addLine({ tone: 'dim', text: t('VibeSpace cannot read its paired machines right now, so none are listed. Nothing is lost: they come back here when they read (it tries again every few minutes); changes to machines wait until then.') }); btn.disabled = false; return; }
        if (!hosts.length) { addLine({ tone: 'dim', text: t('No other machines registered.') }); return; }
        // the root verdict (src/server-root.js), ONCE above the hosts: this server wrote none of what follows
        const own = await (this._cliConfigPromise || Promise.resolve(null)).catch(() => null);
        if (own && own.cliConfig && own.cliConfig.refused) addLine(refusalLine(own.cliConfig.refused, { t, remote: true }));
        else if (own && own.cliConfig && own.cliConfig.registeredAfterError) addLine(recoveredLine(own.cliConfig.registeredAfterError, { t }));
        await Promise.all(hosts.map(async (h) => {
          const rs = await fetchJson(`/api/hosts/${encodeURIComponent(h.id)}/agent-tools`);
          if (!list.isConnected) return;
          if (!rs || rs.error) { addLine({ tone: 'bad', text: `⚠ ${h.name}: ${t('could not be checked')}${rs && rs.error ? ' — ' + rs.error : ''}` }); return; }
          const all = rs.cliConfig || [];
          const r = all.find((x) => x.harness === schema.harness && x.key === key) || all.find((x) => x && !x.harness && !x.key) || { state: 'unknown' };   // r3064: any WHOLE-RUN line (an older helper, no node, the helper's own failure) — the card's words
          addLine(receiptLine(r, { t, where: h.name, remote: true }));
        }));
        btn.remove();
      };
      box.appendChild(btn);
    }
    info.appendChild(box);
  }

  /** The "Apply" a missing-file receipt line names (lane hooks-create): POST /api/cli-config/apply, then the line
   *  re-worded from the FRESH receipt the route answers (and the shared probe re-seeded with it); a failure toasts. */
  _cliApplyButton(lineEl, pick) {
    const b = document.createElement('button');
    b.className = 'settings-link-btn';
    b.textContent = t('Apply');
    b.title = t('Create the file now and register VibeSpace in it');
    b.onclick = async () => {
      b.disabled = true;
      const res = await fetchJson('/api/cli-config/apply', { method: 'POST' });
      if (!res || res.error || res.ok === false) {
        showToast(t('Could not apply the CLI config — {reason}', { reason: (res && res.error) || t('server unreachable') }), { type: 'error' });
        b.disabled = false;
        return;
      }
      this._cliConfigPromise = Promise.resolve({ cliConfig: res.cliConfig });
      const fresh = res.cliConfig ? pick(res.cliConfig) : null;
      if (fresh && lineEl.isConnected) {
        const l = receiptLine(fresh, { t, where: t('this machine'), lastWriteAt: res.cliConfig.lastWrite ? res.cliConfig.lastWrite.at : null });
        lineEl.className = 'settings-cli-receipt ' + (l.tone === 'ok' ? 'ob-ok' : l.tone === 'warn' ? 'ob-warn' : l.tone === 'bad' ? 'ob-bad' : 'settings-cli-dim');
        lineEl.textContent = l.text;
      }
      showToast(t('CLI config applied on this machine'));
    };
    return b;
  }

  _createControl(path, schema, row) {
    if (schema.store) return this._createStoredElsewhere(path, schema, row);   // lane attention-policy
    const value = this.settings.get(path);

    if (schema.type === 'boolean') {
      const toggle = document.createElement('label');
      toggle.className = 'settings-toggle';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = value;
      input.onchange = async () => {
        // confirmOn settings (e.g. the automation-risk usage poll) demand an
        // explicit acknowledgement before being ENABLED; disabling is free.
        if (schema.confirmOn && input.checked) {
          const ok = await showConfirmDialog({
            title: schema.label || t('Enable this setting?'),
            message: schema.description || t('Are you sure?'),
            confirmText: t('Enable anyway'),
            danger: true,
          });
          if (!ok) { input.checked = false; return; }
        }
        this.settings.set(path, input.checked);
        row.classList.toggle('modified', this.settings.isModified(path));
      };
      const slider = document.createElement('span');
      slider.className = 'settings-toggle-slider';
      toggle.append(input, slider);
      return toggle;
    }

    if (schema.type === 'number') {
      if (schema.slider) return this._createSlider(path, schema, row, value);
      const input = document.createElement('input');
      input.type = 'number';
      input.className = 'settings-input-number';
      input.value = value;
      if (schema.min !== undefined) input.min = schema.min;
      if (schema.max !== undefined) input.max = schema.max;
      if (schema.step !== undefined) input.step = schema.step;
      // Empty/invalid input must not store NaN (it persisted as null and broke numeric consumers like taskbar sizing) —
      // the `change` reverts it to the default. OUT OF RANGE IS SAID, never stored as typed (lane R2 verify, 2026-09-26):
      // the row's own bounds, written back into the field. lane owner-press-attended (r2): it commits on `change` only — a
      // half-typed number never reaches the server — and the row's mark (`_saveMark`) says «Not saved yet — press Enter or
      // leave the field» while the field differs from the store, «Saving…», then «Saved» once the server has it.
      bindNumberField(input, {
        schema, path, settings: this.settings,
        clamp: (num) => clampToSchema(schema, num),
        onTyping: (typed) => this._markTyped(path, typed),   // r2: the field differs from the store — said, never stored
        onBound: (c) => showToast(c.bound === 'max' ? t('{label}: kept at the maximum, {value}', { label: schema.label || path, value: c.value }) : t('{label}: raised to the minimum, {value}', { label: schema.label || path, value: c.value })),
        onCommit: () => row.classList.toggle('modified', this.settings.isModified(path)),
      });
      input.onchange = personChange(input, input.onchange);   // B-b589: a fill's number is never stored (settings-view stays PURE: wrapped here)
      return input;
    }

    if (schema.type === 'enum') {
      // Combobox mode: dropdown + custom text input for types that allow free-form values
      if (schema.combobox) {
        const wrap = document.createElement('div');
        wrap.className = 'settings-combobox';
        const select = document.createElement('select');
        select.className = 'settings-select';
        const customOpt = document.createElement('option');
        customOpt.value = '__custom__'; customOpt.textContent = t('Custom…');
        for (const opt of schema.options) {
          const o = document.createElement('option');
          o.value = opt.value; o.textContent = opt.label;
          optionHome(select, opt).appendChild(o);
        }
        select.appendChild(customOpt);
        const input = document.createElement('input');
        input.type = 'text'; input.className = 'settings-input-text';
        input.placeholder = schema.placeholder || '';   // the row itself says what its typed field takes (r4483); no word is put in its place (r15388)
        // Determine initial state
        const knownValues = schema.options.map(o => o.value);
        const isCustom = value && !knownValues.includes(value);
        if (isCustom) {
          select.value = '__custom__';
          input.value = value;
          input.style.display = '';
        } else {
          select.value = value;
          input.style.display = 'none';
        }
        select.onchange = () => {
          if (select.value === '__custom__') {
            input.style.display = ''; input.focus();
            this.settings.set(path, input.value);
          } else {
            input.style.display = 'none';
            this.settings.set(path, select.value);
          }
          row.classList.toggle('modified', this.settings.isModified(path));
        };
        input.onchange = personChange(input, () => { this.settings.set(path, input.value); row.classList.toggle('modified', this.settings.isModified(path)); });   // B-b589
        wrap.append(select, input);
        return wrap;
      }
      const select = document.createElement('select');
      select.className = 'settings-select';
      for (const opt of schema.options) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (String(value) === String(opt.value)) o.selected = true;
        optionHome(select, opt).appendChild(o);
      }
      // 主开发 r14962: options READ from a CLI's own list (schema.optionsRead) — a STORED value that list does not name is kept and drawn
      // as itself, never shown as another option (the store is not rewritten unless the person picks)
      if (schema.optionsRead && value != null && String(value) !== '' && !schema.options.some((opt) => String(opt.value) === String(value))) {
        const o = document.createElement('option');
        o.value = String(value); o.textContent = String(value); o.selected = true;
        select.appendChild(o);
      }
      if (schema.fact === 'browser-engine') fillEngineSelect(select, this._engines || null, value, t, document); // lane engine-spi-egress r2: the engines last read, the stored value as itself
      select.onchange = () => { this.settings.set(path, schema.numeric ? Number(select.value) : select.value); row.classList.toggle('modified', this.settings.isModified(path)); };   // B-5ab4 unit 2: a NUMERIC choice row stores its number
      return select;
    }

    if (schema.type === 'multiSelect') {
      const wrap = document.createElement('div');
      wrap.className = 'settings-multi-select';
      const current = Array.isArray(value) ? value : [];
      for (const opt of schema.options) {
        const label = document.createElement('label');
        label.className = 'settings-checkbox-label';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = current.includes(opt.value);
        cb.onchange = () => {
          const updated = [];
          wrap.querySelectorAll('input[type=checkbox]').forEach((c, i) => { if (c.checked) updated.push(schema.options[i].value); });
          this.settings.set(path, updated);
          row.classList.toggle('modified', this.settings.isModified(path));
        };
        const span = document.createElement('span');
        span.textContent = opt.label;
        label.append(cb, span);
        wrap.appendChild(label);
      }
      return wrap;
    }

    if (schema.type === 'json') {
      const textarea = document.createElement('textarea');
      textarea.className = 'settings-json';
      textarea.rows = 4;
      textarea.value = JSON.stringify(value, null, 2);
      carryUnsaved(this.settings, path, textarea);   // redrawn from words not yet on the server: they still hold a stale page's reload
      textarea.onchange = personChange(textarea, () => {   // B-b589
        try {
          const parsed = JSON.parse(textarea.value);
          textarea.classList.remove('invalid');
          this.settings.set(path, parsed); markLandedOnSave(this.settings, path, textarea, parsed);   // released only when the store's POST for this path LANDED (invalid JSON never reaches here)
          row.classList.toggle('modified', this.settings.isModified(path));
        } catch {
          textarea.classList.add('invalid');
        }
      });
      return textarea;
    }

    // lane decision-attention: a LONG text (the LLM plugin's "what matters to me") — a textarea bounded by the row's
    // maxLength; `draft: 'decision'` adds "Draft from my recent decisions": the server PROPOSES lines from the person's
    // ✓ / ✗ answers, they land in the box for editing, and nothing is saved until the person presses Save
    if (schema.type === 'text' && schema.multiline) {
      const wrap = document.createElement('div');
      wrap.className = 'settings-multiline';
      const ta = document.createElement('textarea');
      ta.className = 'settings-json settings-multiline-text';
      ta.rows = 5;
      if (schema.maxLength) ta.maxLength = schema.maxLength;
      ta.value = String(value || '');
      carryUnsaved(this.settings, path, ta);   // redrawn from words not yet on the server: they still hold a stale page's reload
      // THE ROW'S WRITE DOOR (lane rule-learning-fix F3): a value over maxLength is REFUSED by name, never sliced — a typed
      // value is bounded by the box's own maxLength already; a programmatic one (the drafter's card) is told {ok: false, why}
      const save = (v = ta.value) => {
        const text = String(v);
        if (schema.maxLength && text.length > schema.maxLength) return { ok: false, why: 'too-long', chars: text.length, max: schema.maxLength };
        ta.value = text;
        markTyped(ta);   // the door runs only on the person's press (a typed change, Save, the learn card's Save): the words hold until they land
        this.settings.set(path, text); const landed = markLandedOnSave(this.settings, path, ta, text); row.classList.toggle('modified', this.settings.isModified(path)); saveBtn.hidden = true;
        return { ok: true, landed };   // the learn card's toast speaks from the answer: 'landed' / 'failed' / 'other' (null: a store with no save states)
      };
      const saveTyped = () => { const w = save(); if (!w.ok) showToast(t('Not saved — {n} characters, at most {max}', { n: w.chars, max: w.max }), { type: 'error' }); };
      ta.onchange = personChange(ta, saveTyped, PROSE);   // B-b589 (r6188: a long text setting is prose)
      const saveBtn = document.createElement('button');
      saveBtn.className = 'settings-link-btn'; saveBtn.textContent = t('Save'); saveBtn.hidden = true; saveBtn.onclick = saveTyped;
      ta.oninput = () => { saveBtn.hidden = false; };
      wrap.appendChild(ta);
      if (schema.draft === 'decision') {
        const d = document.createElement('button');
        d.className = 'settings-link-btn'; d.dataset.draft = 'decision';
        d.textContent = t('Draft from my recent decisions');
        d.title = t('Asks the judging model which kinds of message your ✓ / ✗ answers set apart, and proposes lines for you to edit — never saved by itself');
        d.onclick = async () => {
          d.disabled = true;
          const r = await fetchJson('/api/channels/decision/draft', { method: 'POST' });
          d.disabled = false;
          if (!r || r.error || r.ok === false || !r.text) {
            // r7322 (2) (lane card-door-in-chat): the person's own press is refused by NAME, in plain words — the day's spend unread is said as
            // the drafter card says it (src/lib/learn-card.js), never its bare code
            const why = r && r.why === 'labels-unread' ? t('the labels you taught could not be read — nothing was lost; try again in a few minutes (it reads them again by itself)') : r && r.why === 'spend-unread' ? t('the LLM plugin\'s record of what it spent today could not be read — nothing was spent; try again in a few minutes (it reads it again by itself)') : r && r.why === 'need-both-labels' ? t('answer ✓ and ✗ on a few judged rows first') : (r && (r.why || r.error)) || t('server unreachable');   // r3193 MUST (4)
            showToast(t('No lines proposed ({n} of your decisions read) — {why}', { n: (r && r.read) || 0, why }), { type: 'error' });
            return;
          }
          ta.value = [ta.value.trim(), r.text].filter(Boolean).join('\n').slice(0, schema.maxLength || undefined);
          markTyped(ta);   // the person's own press put these words here (a billed judgment): they hold a stale page's reload until a Save lands
          saveBtn.hidden = false;
          ta.focus();
          showToast(t('Read {n} of your decisions — {m} lines proposed; edit them, then Save', { n: r.read, m: (r.lines || []).length }));
        };
        wrap.appendChild(d);
        // lane rule-learning (design q-037 P0): with an OpenRouter key on the Language model row this button gives way to
        // 「从我的判定起草」 (a proposal card under the box, saved through this row's own save); a 404 keeps it as it is
        mountLearnDraft(wrap, { catalogue: d, ta, apply: (text) => save(text), openRow: (p) => this.open({ search: String((SETTINGS_SCHEMA[p] || {}).label || p) }) });
      }
      wrap.appendChild(saveBtn);
      return wrap;
    }

    // Fallback: text input
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'settings-input-text';
    input.value = String(value);
    // cluster-injected default is the effective value when the field is empty
    if (path === 'agentd.publicUrl' && this.app?._publicUrlDefault) input.placeholder = t('cluster default: {url}', { url: this.app._publicUrlDefault });
    input.onchange = personChange(input, () => { this.settings.set(path, input.value); row.classList.toggle('modified', this.settings.isModified(path)); });   // B-b589
    return input;
  }

  _refreshControl(row, path, schema) {
    const controlWrap = row.querySelector('.settings-row-control'), mark = controlWrap.querySelector('.settings-save-mark');
    controlWrap.innerHTML = '';
    controlWrap.appendChild(this._createControl(path, schema, row)); if (mark) controlWrap.appendChild(mark);   // (a Reset is saved as any change: its row says when it was not)
    if (schema.fact === 'browser-engine') this._loadEngines(row, path, row.querySelector('.settings-engine-fact')); // lane engine-spi-egress r2: a Reset re-reads the engines
    row.dispatchEvent(new Event('change'));   // 主开发 r15169: the row is told its value changed — the lines under it (the Codex window's, the entry label's) say the value it has now
  }
}

export { SettingsUI };

// ── WINDOW-TYPE REGISTRATION (Plugin Ph1) ── singleton-focus window (see open())
registerWindowType({
  type: 'settings', label: 'Settings', singleton: true,
  icon: svgIcon16('<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M14.5 8h-2M3.5 8h-2M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4M12.6 12.6l-1.4-1.4M4.8 4.8L3.4 3.4"/>'),
  action: 'openSettings', replay: (app, spec, { syncId } = {}) => app._settingsUI?.open({ syncId }),
});
