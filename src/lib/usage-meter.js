// Taskbar quota pies + usage popup + on-demand quota refresh (mixin split from app.js, 2.82.0 audit seam).
import { UI_ICONS } from './icons.js'; // the credits chip's money glyph (2.369.189)
import { settingsDoor } from './need-line.js'; // lane ui-needs-a-button: the Credits chip's refusal has its door (the setting that allows the turns)
import { createBackendIconHtml, billingRow, getBackendMeta } from './agent-meta.js';
import { t, tc, deviceLocale } from './i18n.js';
import { stampAt as when, clockOf, stampAt, durationMark } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { anchorFixedPopup, escHtml, estDisplayPair, fetchJson, onOutsidePress, showConfirmDialog, showToast, usageDoorWords } from './utils.js';   // usageDoorWords: B-d7c4, a claim's promised read the door refused, named
import { backendFeatureCaps } from './agent-meta.js';
// PURE reading-provenance rules (2026-09-07 readings-by-slot): who produced the
// panel's latest number, and — for a member that can no longer produce one at
// all — how old the last REAL reading is. DOM-free so scripts/test-readings-
// attribution.mjs pins it in node.
import { corroborationNote, creditsChipHtml, overageChip, readingSource, spendControlChip, stampText, staleSince, windowNotStarted, windowNote, limitRows, codexRefreshToast, spendLedgerNote, bucketView, unconfirmedText, capRing, NO5H_RINGS } from './usage-source.js';
import { bucketMayNameDeadline, bucketResetMs, fullEta } from './usage-eta.js'; // the cap ring's «resets in …» (PURE)
// The ONE overage verdict (PURE, CJS — the same function the spend
// authorizer and the pool's voluntary-target rule read).
import { overageState, spendControlState } from '../spend-authorizer.js';
// THE TYPED LIMIT SET (src/quota-model.js) — PURE, bundled directly like
// task-color-seq/ssh-key-format. An account can hold SEVERAL limits at once and
// the panel used to show whichever pushed last (B-9213): measured on this
// instance, one codex conversation pushed `codex` (the plan), the
// GPT-5.3-Codex-Spark model cap and `premium`, and the file on disk held the
// Spark limit at 0 % while the plan limit — the one at 5 % — was gone.
import * as quotaModel from '../quota-model.js';
import { wallWords, outcomeText, laneWords, claimConfirmWords, staleLaneAge, markT, claimAnsweredWords, notOnDiskWords, claimAnswerAsksRead, refreshAnswerWords, refreshUnsavedWords } from './account-wall-words.js'; // PURE (lane account-reset-door)
import { showUnlock } from './vault-unlock.js'; // a vault wall's door: Unlock… in the toast itself
import { openOatShapeDialog } from './oat-shape-dialog.js'; // lane oat-add-door: a token with no subscription type — the guided door, never a re-login

/** THE POPUP'S ESTIMATE (law B4 of the look, 2026-11-15): /api/usage's `estimates` carry ON lanes only — what the rings, the
 *  switch menu and the phone's chip draw; a PROVISIONAL lane rides `provisional` beside them, and only the popup merges it in
 *  (its words mark it «· from N readings on this hub»). */
export function popupEst(e) {
  const p = e && e.provisional;
  if (!p) return e;
  const named = new Set((e.scopedWeekly || []).map((x) => String((x && x.name) || '').toLowerCase()));
  return { ...e, fiveHour: e.fiveHour || p.fiveHour || null, sevenDay: e.sevenDay || p.sevenDay || null,
    scopedWeekly: [...(e.scopedWeekly || []), ...(p.scopedWeekly || []).filter((x) => x && !named.has(String(x.name || '').toLowerCase()))] };
}
export function installUsageMeter(App, ctx = {}) {
  Object.assign(App.prototype, {
  _setupUsage() {
    this._usageData = new Map(); // sessionId → usage
    this._codexRateLimit = null;
    // Which account the pies/popup show: 'auto' (follow the default account),
    // '__global__' (the machine's own CLI login) or a named claude-subscription
    // id. A VIEW preference, so per-device (localStorage), not a synced setting.
    try { this._usageAcctSel = localStorage.getItem('vibespace.usageAccount') || 'auto'; } catch { this._usageAcctSel = 'auto'; }
    try { this._usageAcctSelCodex = localStorage.getItem('vibespace.usageAccountCodex') || 'auto'; } catch { this._usageAcctSelCodex = 'auto'; }
    const usageEl = document.getElementById('taskbar-usage');
    const popup = document.getElementById('usage-popup');

    const togglePopup = (anchorEl) => {
      popup.classList.toggle('hidden');
      // Anchor to the button's CURRENT position — customize mode can move it
      // to any bar, so the old fixed bottom-right CSS pointed nowhere.
      if (!popup.classList.contains('hidden')) {
        anchorFixedPopup(popup, anchorEl);
        this._maybeAutoRefreshQuota();
      }
    };
    usageEl.onclick = () => togglePopup(usageEl);
    // Phone entry point: the taskbar is hidden ≤768px, so the mobile nav's
    // quota chip is the only way to reach the popup (incl. account switching).
    const mChip = document.getElementById('mobile-nav-usage');
    if (mChip) mChip.onclick = () => togglePopup(mChip);
    // an outside press hides it — THE ONE closer (utils.js onOutsidePress: capture-phase pointerdown, so a press into
    // an app's picture counts too). A PERSISTENT element (hidden by class, never removed): armed once for the app's
    // life; the taskbar chip and the phone's quota chip are its toggles; a press in another popover hides it (its rule)
    onOutsidePress(popup, () => popup.classList.add('hidden'), { exclude: [usageEl, mChip], nested: false, once: false });
    // Account switcher chips (popup re-renders every poll → delegate)
    popup.addEventListener('click', (e) => {
      // "Full overview" → the Agents machine-sectioned account+quota center
      // (2.245.0 — the popup's Remote-hosts section moved there).
      const ov = e.target.closest('.usage-overview-link');
      if (ov) { e.stopPropagation(); this._openUsageOverview(); return; }
      // the codex ⟳ shares the .usage-refresh-btn look — dispatch the SPECIFIC
      // class first (owner report 2.369.32: clicking it refreshed CLAUDE's quota)
      const cxbtn = e.target.closest('.usage-refresh-codex-btn');
      if (cxbtn) { e.stopPropagation(); this._refreshCodexQuota(cxbtn); return; }
      const rbtn = e.target.closest('.usage-refresh-btn');
      if (rbtn) { e.stopPropagation(); this._refreshQuotaOnDemand(rbtn); return; }
      const cbtn = e.target.closest('.usage-claim-btn');   // lane account-reset-door: «I reset this on Anthropic's site»
      if (cbtn) { e.stopPropagation(); this._resetClaim(cbtn.dataset.claimKey, [cbtn.dataset.claimLane], { capName: cbtn.dataset.capName || null }); return; }
      const ox = e.target.closest('.usage-outcome-x');
      if (ox) { e.stopPropagation(); this._dismissClaimOutcome(ox.dataset.outcomeKey, ox.dataset.outcomeLane); return; }
      const sp = e.target.closest('.usage-spend-door');   // lane ui-needs-a-button: the Credits chip's «Allow automatic turns…»
      if (sp) { e.stopPropagation(); const d = settingsDoor(this, 'spend.allowOverageTurns', { label: t('Allow automatic turns…') }); if (d) d.run(); return; }
      const chip = e.target.closest('.usage-acct-chip');
      if (!chip) return;
      e.stopPropagation();
      if (billingRow(chip.dataset.be).usage === 'codexAccounts') {
        this._usageAcctSelCodex = chip.dataset.key || 'auto';
        try { localStorage.setItem('vibespace.usageAccountCodex', this._usageAcctSelCodex); } catch {}
      } else {
        this._usageAcctSel = chip.dataset.key || 'auto';
        try { localStorage.setItem('vibespace.usageAccount', this._usageAcctSel); } catch {}
        this._maybeAutoRefreshQuota();
      }
      this._renderUsage();
    });

    // B-8703 (part 3): the popup's Credits chip tip and its «Allow automatic turns…» door are worded by spend.allowOverageTurns —
    // redrawn the moment it flips (that door sends a person to this switch), never left to the next poll (8 s; 30 s while hidden)
    this.settings?.on?.('spend.allowOverageTurns', () => { try { this._renderUsage(); } catch { } });
    // Poll usage for active sessions
    this._pollUsage();
  },

  _applyUsage(data) {
    if (data?.rateLimit) this._rateLimit = data.rateLimit;
    else if (this._rateLimit === undefined) this._rateLimit = null;
    if (data?.codexRateLimit) this._codexRateLimit = data.codexRateLimit;
    else if (this._codexRateLimit === undefined) this._codexRateLimit = null;
    this._subSignedOut = !!data?.subscriptionSignedOut;
    this._usageFolder = data?.usageFolder || null;   // B-360d U3: the usage folder's last reply — held ⇒ its age is said
    this._subSignedOutCause = data?.subscriptionSignedOutCause || 'console';
    this._accountUsage = data?.accounts || {}; // per-subscription usage (Manage Agents rows)
    // WHEN EACH LANE WAS LAST STATED rides its account's reading (r3, the age badge): the popup and the roster donut read
    // `lanesReadAt` beside the typed window's age (a ⟳ that re-read a lane at the same number keeps the older one)
    for (const [id, m] of Object.entries(data?.lanesReadAt || {})) { if (this._accountUsage[id] && typeof this._accountUsage[id] === 'object') this._accountUsage[id] = { ...this._accountUsage[id], lanesReadAt: m }; else if (id === '__global__' && this._rateLimit && typeof this._rateLimit === 'object') this._rateLimit = { ...this._rateLimit, lanesReadAt: m }; }
    this._resetClaims = data?.resetClaims || {}; // lane account-reset-door: the lanes a person marked reset + the outcomes said once
    try { this._sayClaimOutcomes(); } catch { }
    this._usageGlobal = data?.globalLogin || null; // CLI-login identity (+ linked named account)
    this._usageCodexGlobal = data?.codexGlobalLogin || null;
    this._spendLedger = data?.spendLedger || null;   // B-ef83 r1648 (d): the spend ledger's lock state, drawn at the popup's head
    this._codexAccountUsage = data?.codexAccounts || {}; // per-account codex quota buckets
    this._hostUsage = data?.hosts || {}; // remote hosts' own-login quota (on-demand ⟳ only)
    this._hostOwnUsage = this._hostUsage; // canonical alias the Agents machine sections read
    this._hostAccountUsage = data?.hostAccounts || {}; // host-HELD account quota ('<hostId>:<acctId>', 2.245.0)
    this._homeAccountUsage = data?.homeAccounts || {}; // a named account's on-demand reading (Re-check — antigravity)
    this._usageEstimates = data?.estimates || {}; // dead-reckoned CURRENT utilization per account key (B-fcff v2)
    this._usageLogins = data?.logins || {}; // per-account credential state {state, usable, since} (src/login-state.js)
  },

  // Resolve the Claude account the pies/popup currently DISPLAY (same rules as
  // _renderUsage) + the refresh `target` key for /api/usage/refresh. Target
  // prefers '__global__' when the selection IS the machine's CLI login (its
  // token is the freshest — the CLI keeps it alive), and follows the default
  // account under 'auto' only when that default is a subscription.
  _claudeSelResolved() {
    const claudeSubs = (this._accounts?.accounts || []).filter(a => billingRow(a.backend).usage === 'accounts' && a.type === 'subscription');
    const gl = this._usageGlobal || {};
    const claudeDefId = this._accounts?.defaultAccountId;
    // B-2d35 (主开发's ruling 2026-11-19 22:23Z, the codex cure's law): 'auto' with a default set shows THAT account's OWN reading — a
    // pool's: its current member's (the accounts list's `current`, the slot the next conversation takes) — or none, «no reading yet»;
    // never the machine CLI login's numbers under its name. A CLI login linked to it by email IS that account (the hub merges the two):
    // its reading is the default's own. NO default set: Auto MEANS the CLI login — its reading, under the plain label, as before
    const defRow = claudeDefId ? (this._accounts?.accounts || []).find(a => a.id === claudeDefId) : null;
    const defKey = defRow && defRow.type === 'pooled' ? (defRow.current || null) : claudeDefId;
    let sel = this._usageAcctSel || 'auto';
    if (sel === '__global__' && gl.accountId) sel = gl.accountId;
    if (sel !== 'auto' && sel !== '__global__' && !claudeSubs.some(a => a.id === sel)) sel = 'auto';
    let rl;
    if (sel === 'auto') rl = !claudeDefId ? this._rateLimit : ((defKey && this._accountUsage?.[defKey]) || (defKey && gl.accountId === defKey ? this._rateLimit : null) || null);
    else if (sel === '__global__') rl = this._rateLimit;
    else rl = this._accountUsage?.[sel] || null;
    let target = sel === 'auto'
      ? (defKey && claudeSubs.some(a => a.id === defKey) ? defKey : '__global__')
      : sel;
    if (target !== '__global__' && gl.accountId === target) target = '__global__';
    if (sel === 'auto' && defRow && defRow.type === 'provider') target = null;   // (row B-6631) the default is a key paid by use: there is nothing to ask, and no other account is asked in its place
    // the account whose reading `rl` IS (r3, MUST 4): a claim is that account's, never the refresh's '__global__' key (none drawn: none)
    const drawnKey = sel === 'auto' ? ((defKey && this._accountUsage?.[defKey]) ? defKey : (rl ? '__global__' : null)) : sel;
    return { sel, rl, target, drawnKey };
  },

  // ── lane account-reset-door ────────────────────────────────────────────────
  /** A wall's door as a toast action: 'unlock' = the vault's Unlock…, 'relogin' = Manage agents (its re-login doors), 'oat-shape'
   *  = the guided door of the account `key` names (sign in once, or choose the type — lane oat-add-door), else Manage agents */
  _wallDoorAction(door, key = null) {
    if (door === 'unlock') return { label: t('Unlock…'), run: () => { try { showUnlock(); } catch { } } };
    if (door === 'oat-shape') return { label: t('Sign in or choose the type…'), run: () => { try { if (key && key !== '__global__') openOatShapeDialog({ id: key, name: this._usageKeyName(key), onSignIn: () => this._openUsageOverview(), refresh: async () => { const data = await fetchJson('/api/usage'); if (data) { this._applyUsage(data); this._renderUsage(); } } }); else this._openUsageOverview(); } catch { } } };
    if (door === 'relogin') return { label: t('Manage agents…'), run: () => { try { this._openUsageOverview(); } catch { } } };
    return undefined;
  },
  /** The popup's ONE door into the Agents surface — «Full overview» and a wall's re-login door alike */
  _openUsageOverview() { document.getElementById('usage-popup')?.classList.add('hidden'); this._showAgentsDialog(); },
  _usageKeyName(key) { return key === '__global__' ? t('CLI login') : ((this._accounts?.accounts || []).find((a) => a.id === key)?.name || key); },
  _capNameOf(key, lane, o = null) { return (o && o.name) || null; },   // the server hands the cap's own name with its lane (quotaModel.lanesOfReading)
  /** «I RESET THIS ON ANTHROPIC'S SITE» — one lane where it is drawn (`lanes` = [lane]) or the whole account ('all'). A claim
   *  (the claim itself bills nothing; its ONE test, if a stopped conversation waits, is the person's own act — B-9a24 U1); then the SAME ⟳ for that one account, so a reading confirms or corrects it at once.
   *  A wall that is not a quota (the CLI not measured, the vault, the login) is said at the press — the claim stands. */
  async _resetClaim(key, lanes, { capName = null } = {}) {
    const name = this._usageKeyName(key);
    const lane = Array.isArray(lanes) && lanes.length === 1 ? lanes[0] : null;
    // 主开发 r8244 (3): a member whose reading cannot be asked on demand (its row's probe eligibility, src/auto-cli-model.js) is asked no
    // refresh after the press (the dialog's words are the release's: they promise no reading at all, 主开发 r8808 (9))
    const onDemand = !/^unprobeable:/.test(String(((this._accounts?.accounts || []).find((a) => a.id === key) || {}).probeEligibility || ''));
    const words = claimConfirmWords({ t, name, lane, capName });
    if (!(await showConfirmDialog({ title: words.title, message: words.message, confirmText: words.confirmText }))) return;   // ONE options object (the approval census §1b)
    const r = await fetchJson('/api/accounts/' + encodeURIComponent(key) + '/reset-claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lanes }) });
    if (!r || !r.ok) { showToast(r?.code === 'no-reading' ? t('{name} has no reading yet — nothing to mark as reset', { name }) : r?.code === 'reading-not-read' ? t('{name}: its usage reading cannot be read right now — nothing was marked. Try again in a moment.', { name }) : r?.code === 'too-low' ? t('That limit is under 5 % — its next reading could show no reset, so it cannot be marked as reset') : (r?.error || t('Could not mark it as reset')), { type: 'error' }); return; }   // r5: «too low» in every language
    // 主开发 r6988: a step that throws while the answer is worded never stops the read the dialog promised — it is said, then the read is asked
    try {
      const what = lane ? laneWords(lane, { t, capName }) : t('every limit of {name}', { name });
      const said = claimAnsweredWords(r, { t, what, name });   // K2: marked — and, when it did not reach the disk, that too
      showToast(said.text, { ...(said.type ? { type: said.type } : {}), duration: said.duration, ...(said.door ? { action: this._wallDoorAction(said.door, key) } : {}) });
      if (said.disk) showToast(said.disk, { type: 'error', duration: 12000 });   // …and not on disk yet (the store writer's own sentence)
      // B-d7c4: no read follows because the usage read's door refuses (the settings could not be read): the answer's code, named in the person's words
      if (!r.refresh && r.refreshRefused) { const why = usageDoorWords(r.refreshRefused); if (why) showToast(why, { duration: 9000 }); }
    } catch (e) { console.warn('[usage] the reset mark\'s answer could not be worded', e); }
    if (claimAnswerAsksRead(r) && onDemand) {   // the refresh the dialog promised: what it answered is said (r4), never dropped — none after a mark's press, whatever its answer (主开发 r8829 (7): no reading ends the mark before its try) (r8244 (3): none is promised for a member read only by a turn)
      let rr = null; try { rr = await fetchJson('/api/usage/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ account: key }) }); } catch (e) { rr = { error: String((e && e.message) || e) }; }
      // 主开发 r6988: a read that did NOT run is SAID, with its reason and when — never dropped (a throttled answer carries no error; a null
      // answer is no answer at all)
      if (!rr) showToast(t('{name} was not read: its read was not answered', { name }), { type: 'error', duration: 9000 });
      else if (rr.throttled && rr.reason === 'backoff') showToast(t('{name} was not read now: the vendor asked to wait until {time}', { name, time: rr.retryAt ? clockOf(rr.retryAt) : '?' }), { duration: 9000 });
      else if (rr.throttled) showToast(t('{name} was not read now: it was read less than a minute ago — read it again in {s} s', { name, s: rr.retryAt ? Math.max(1, Math.ceil((rr.retryAt - Date.now()) / 1000)) : 60 }), { duration: 9000 });
      if (rr && rr.error) { const w = refreshAnswerWords(rr, { t, name, doorWords: usageDoorWords }); showToast(w.text, { ...(w.type ? { type: w.type } : {}), duration: 9000, ...(w.door ? { action: this._wallDoorAction(w.door, key) } : {}) }); }   // r5; 主开发 r8244 (3): the route's code in the page's words, never its English: the refresh's own reason, said
      { const w = refreshUnsavedWords(rr, { t, name }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // read, and not saved yet (B-574d U2a)
    }
    const data = await fetchJson('/api/usage');
    if (data) { this._applyUsage(data); this._renderUsage(); }
  },
  async _dismissClaimOutcome(key, lane) {
    let r = null; try { r = await fetchJson('/api/accounts/' + encodeURIComponent(key) + '/reset-claim/dismiss', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lane }) }); } catch { }
    const disk = notOnDiskWords(r, { t }); if (disk) showToast(disk, { type: 'error', duration: 9000 });   // K2: dismissed, not on disk yet — said
    const data = await fetchJson('/api/usage');
    if (data) { this._applyUsage(data); this._renderUsage(); }
  },
  /** An outcome (a reset a reading showed, a claim confirmed or contradicted) is said ONCE on each device — a toast — and
   *  stays as a note where the account's lanes are drawn until it is dismissed */
  _sayClaimOutcomes() {
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem('vibespace.resetOutcomesSeen') || '{}') || {}; } catch { seen = {}; }
    let moved = false;
    for (const [key, c] of Object.entries(this._resetClaims || {})) {
      for (const o of (c && c.outcomes) || []) {
        const k = `${key}|${o.lane}|${o.state}|${o.readAt}`;
        if (seen[k]) continue;
        seen[k] = Date.now(); moved = true;
        const text = outcomeText(o, { t, name: this._usageKeyName(key), capName: this._capNameOf(key, o.lane, o) });
        if (text) showToast(text, { type: o.state === 'contradicted' ? 'error' : undefined, duration: 9000 });
      }
    }
    if (!moved) return;
    const cut = Date.now() - 3 * 86400e3;
    for (const [k, at] of Object.entries(seen)) if (at < cut) delete seen[k];
    try { localStorage.setItem('vibespace.resetOutcomesSeen', JSON.stringify(seen)); } catch { }
  },
  /** Another device marked a reset / a reading settled one: the accounts frame says something moved — read usage now */
  _usageNow() {
    if (this._usageNowAt && Date.now() - this._usageNowAt < 1000) return;
    this._usageNowAt = Date.now();
    fetchJson('/api/usage').then((data) => { if (data) { this._applyUsage(data); this._renderUsage(); } }).catch(() => { });
  },

  // User-initiated quota refresh (⟳ / popup open) — the only way to get the
  // model-scoped weekly buckets (Fable), which the passive statusline feed
  // never carries. Server enforces ≥60s per account + the 429 backoff.
  // Gated by accounts.onDemandQuotaRefresh (manual/auto/off) + a one-time
  // first-use warning so the user knows an off-CLI call happens.
  // codex ⟳ (capability 'session-rpc'): one account/rateLimits/read on a LIVE
  // codex session's own app-server — carries the stored reset-credit count,
  // which the passive push never does. No live session ⇒ honest toast.
  // lane reset-path R4: THE PRESS IS ANSWERED. It reads the identity the popup SHOWS (the same selection
  // rule as _renderUsage) through a live local codex chat session on it — the server's caps-routed rung,
  // the session's own app-server — and waits for that round trip: one toast naming the reading (or the
  // refusal / the timeout / the missing session), the popup + the roster repainted at once. The fixed
  // 2.5 s refresh is only the fallback for an answer that never comes.
  /** `key`: the account of a row that asks for itself (Manage agents' «…»); none: the one that the popup shows */
  async _refreshCodexQuota(btn, { key: asked = null } = {}) {
    const live = (this.sidebar?._allSessions || []).find((s) => backendFeatureCaps(s.backend || 'claude').quotaRefresh === 'session-rpc' && s.status === 'live' && s.webuiId && !s.host);
    const cgl = this._usageCodexGlobal || {};
    let sel = this._usageAcctSelCodex || 'auto';
    if (sel === '__global_codex__' && cgl.accountId) sel = cgl.accountId;
    const key = asked || (sel === 'auto' ? (this._accounts?.defaultCodexAccountId || '__global_codex__') : sel);
    if (btn) btn.classList.add('spin');
    const fallback = setTimeout(() => this.refreshUsage?.(), 2500);
    const r = await fetchJson('/api/usage/codex-refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, sessionId: live ? live.webuiId : null }) });
    if (btn) btn.classList.remove('spin');
    const fmt = (sec) => when(Number(sec) * 1000, { full: true });
    if (r && typeof r === 'object' && !r.name && key && !/^__global/.test(key)) r.name = this._usageKeyName(key);   // (a refusal of the hub's own that names nobody: it is of the account that was asked for, never of the CLI's login)
    const toast = codexRefreshToast(r, { t, fmtTime: fmt });
    showToast(toast.text, toast.error ? { type: 'error' } : undefined);
    { const w = refreshUnsavedWords(r, { t, name: r && r.name && !/^__global/.test(r.name) ? r.name : t('CLI login') }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // read, and not saved yet (B-574d U2a)
    if (r) { clearTimeout(fallback); this.refreshUsage?.(); } // the round trip landed: repaint now (popup + roster ride _renderUsage)
  },

  async _refreshQuotaOnDemand(btn, { silent } = {}) {
    if ((this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') === 'off') return;
    if (!silent) {
      let acked = false;
      try { acked = localStorage.getItem('vibespace.quotaRefreshAck') === '1'; } catch {}
      if (!acked) {
        const ok = await showConfirmDialog({
          title: t('Check this account’s usage limits now?'),
          message: t('VibeSpace asks Anthropic once how much of this account’s usage limits is left — the same check Claude Code makes when you type /usage. It costs nothing and uses no tokens. It runs only when you press refresh, at most once a minute per account. You can turn it off later with the setting “Claude usage refresh”. You see this note once.'),
          confirmText: t('Check now'),
        });
        if (!ok) return;
        try { localStorage.setItem('vibespace.quotaRefreshAck', '1'); } catch {}
      }
    }
    const { target } = this._claudeSelResolved(); if (!target) return;
    if (btn) btn.classList.add('usage-refresh-spin');
    const r = await fetchJson('/api/usage/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ account: target, ...(silent ? { silent: true } : {}) }) });   // `silent`: the page's own ask — after an old answer the route paces it as after a true one
    // the pool's own cause, in this person's words, with its door (lane account-reset-door) — never the server's English
    // 主开发 r8244 (3): every refusal in the page's words (its code), with its door; no failure ⇒ not the error colour
    if (r?.error && !silent) { const w = refreshAnswerWords(r, { t, name: this._usageKeyName(target), doorWords: usageDoorWords }); showToast(w.text, { ...(w.type ? { type: w.type } : {}), duration: 9000, ...(w.door ? { action: this._wallDoorAction(w.door, target) } : {}) }); }
    // B-855a: the answer names the RUNG (own /usage panel vs a live session)
    // and whether the reading's identity was verified — an unverified one is
    // still recorded, so say so rather than let the number look proven
    else if (r?.success && !silent && r.rung && r.identityVerified === false && r.why) {
      showToast(t('Quota refreshed via {rung} — identity not verified: {why}', { rung: r.rung === 'control' ? t('a live session') : t('this account\u2019s own /usage panel'), why: r.why }), { duration: 9000 });
    }
    { const w = silent ? null : refreshUnsavedWords(r, { t, name: this._usageKeyName(target) }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // read, and not saved yet (B-574d U2a); a refresh nobody pressed leaves it to the popup's own line
    const data = await fetchJson('/api/usage');
    if (data) { this._applyUsage(data); this._renderUsage(); }
  },

  // Popup open / chip switch: silently refresh the displayed account when its
  // scoped data is stale (>30 min) — paced per target so this stays at CLI
  // /usage-command frequency, never a background cadence.
  _maybeAutoRefreshQuota() {
    if ((this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') !== 'auto') return;
    const { rl, target } = this._claudeSelResolved(); if (!target) return;
    this._quotaAutoPace = this._quotaAutoPace || {};
    if (Date.now() - (this._quotaAutoPace[target] || 0) < 60000) return;
    if (rl && Date.now() - (rl.scopedFetchedAt || 0) < 30 * 60 * 1000) return;
    this._quotaAutoPace[target] = Date.now();
    this._refreshQuotaOnDemand(null, { silent: true });
  },

  async _pollUsage() {
    const data = await fetchJson('/api/usage');
    this._applyUsage(data);
    this._renderUsage();
    // 8s: /api/usage is now a cheap LOCAL read (server just returns the passively
    // captured cache) — decoupled from any Anthropic call — so a snappy refresh
    // is free. Pause while the tab is hidden (no point polling a background tab).
    const next = document.hidden ? 30000 : 8000;
    setTimeout(() => this._pollUsage(), next);
  },

  _renderUsage() {
    // the roster rows (rail Agents panel / Manage Agents dialog) repaint from
    // the same fresh maps — they used to sit on their open-time numbers
    // (2026-09-18, manage-agents.js _repaintRosterUsage)
    try { this._repaintRosterUsage?.(); } catch { }
    const usageEl = document.getElementById('taskbar-usage');
    const popup = document.getElementById('usage-popup');
    // Which Claude account the pies show: by default ('auto') they follow the
    // DEFAULT account — that's what new sessions actually bill to — falling
    // back to the machine's own global login. The popup's switcher chips let
    // you view any named subscription (or the CLI login) instead. When the CLI
    // login IS one of the named accounts (email match — the server merges their
    // caches newest-wins), '__global__' resolves to that account so there is
    // one entry, not a duplicate pair.
    const claudeSubs = (this._accounts?.accounts || []).filter(a => billingRow(a.backend).usage === 'accounts' && a.type === 'subscription');
    const gl = this._usageGlobal || {};
    const claudeDefId = this._accounts?.defaultAccountId;
    // B-2d35 (主开发's ruling 2026-11-19 22:23Z, the codex cure's law): 'auto' with a default set shows THAT account's OWN reading — a
    // pool's: its current member's (the accounts list's `current`, the slot the next conversation takes) — or none, «no reading yet»;
    // never the machine CLI login's numbers under its name. A CLI login linked to it by email IS that account (the hub merges the two):
    // its reading is the default's own. NO default set: Auto MEANS the CLI login — its reading, under the plain label, as before
    const claudeDefRow = claudeDefId ? (this._accounts?.accounts || []).find(a => a.id === claudeDefId) : null;
    const claudeDefKey = claudeDefRow && claudeDefRow.type === 'pooled' ? (claudeDefRow.current || null) : claudeDefId;
    let sel = this._usageAcctSel || 'auto';
    if (sel === '__global__' && gl.accountId) sel = gl.accountId;
    if (sel !== 'auto' && sel !== '__global__' && !claudeSubs.some(a => a.id === sel)) sel = 'auto'; // account removed
    let rl, claudeUsageLabel, usageNote = '';
    if (sel === 'auto') {
      const defAcct = claudeDefKey ? claudeSubs.find(a => a.id === claudeDefKey) : null;
      rl = !claudeDefId ? this._rateLimit : ((claudeDefKey && this._accountUsage?.[claudeDefKey]) || (claudeDefKey && gl.accountId === claudeDefKey ? this._rateLimit : null) || null);
      claudeUsageLabel = defAcct ? defAcct.name : 'Claude';
      // B-2d35 (round wfm9rn69h): a POOL as the default names its CURRENT member — the note says that, never «Default account»
      if (defAcct) usageNote = claudeDefRow && claudeDefRow.type === 'pooled' ? t('The pool\'s current member · refreshes when you run it in a terminal session') : t('Default account · refreshes when you run it in a terminal session');
      else if (claudeDefRow && claudeDefRow.type === 'provider') { claudeUsageLabel = claudeDefRow.name; usageNote = t('Your default is paid by use: it has no limit to read'); }   // (a third party's key: row B-6631)
    } else if (sel === '__global__') {
      rl = this._rateLimit;
      // Prefer the token-derived identity (actualEmail, captured by ⟳) over
      // ~/.claude.json's oauthAccount, which goes stale after a /login switch.
      claudeUsageLabel = t('CLI login') + ((gl.actualEmail || gl.email) ? ` · ${gl.actualEmail || gl.email}` : '');
    } else {
      const a = claudeSubs.find(x => x.id === sel);
      rl = this._accountUsage?.[sel] || null;
      claudeUsageLabel = a?.name || sel;
      usageNote = t('Refreshes passively when you run this account in a terminal session');
    }
    // Dead-reckoned estimate for the DISPLAYED claude selection (mirrors the
    // rl resolution above; keys = account ids + '__global__'). Rendered as the
    // LIGHT/dashed layer over the dark confirmed reading (B-fcff v2).
    const estimates = this._usageEstimates || {};
    let estSel = null;
    if (sel === 'auto') estSel = !claudeDefId ? estimates.__global__ : (claudeDefKey && this._accountUsage?.[claudeDefKey]) ? estimates[claudeDefKey] || null : (rl ? estimates.__global__ || null : null);   // B-2d35: the estimate of the reading drawn, or none
    else if (sel === '__global__') estSel = estimates.__global__;
    else estSel = estimates[sel] || (gl.accountId === sel ? estimates.__global__ : null) || null;
    // the taskbar row, its rings and the phone's chip read estSel — ON lanes only; the popup's bars and words read estPop, where a
    // PROVISIONAL lane is merged in and marked by its words (law B4; the closure check's S1: the rings and the chip drew it unmarked)
    const estPop = popupEst(estSel);
    // Codex mirrors the Claude selection model: per-account quota buckets from
    // /api/usage codexAccounts (key = cxs id / '__global_codex__'), the machine
    // login linked to a named ChatGPT account by email, 'auto' = default account.
    // Same exclusion as claudeSubs above: a codex POOL is not a quota holder —
    // its usage is its current member's (the roster shows that); as a chip
    // it rendered as an account with "no usage captured yet" (2.369.18).
    const codexSubs = (this._accounts?.accounts || []).filter(a => billingRow(a.backend).usage === 'codexAccounts' && a.type === 'subscription');
    const cgl = this._usageCodexGlobal || {};
    const cBuckets = this._codexAccountUsage || {};
    const codexDefId = this._accounts?.defaultCodexAccountId;
    // B-87fd: a codex POOL as the default holds no reading of its own (the server files a pooled conversation's reading under
    // the member its process holds) — 'auto' shows the pool's CURRENT member, the one a new conversation starts on
    const codexDefRow = codexDefId ? (this._accounts?.accounts || []).find(a => a.id === codexDefId) : null;
    const codexDefKey = codexDefRow && codexDefRow.type === 'pooled' ? (codexDefRow.current || null) : codexDefId;
    let cSel = this._usageAcctSelCodex || 'auto';
    if (cSel === '__global_codex__' && cgl.accountId) cSel = cgl.accountId;
    if (cSel !== 'auto' && cSel !== '__global_codex__' && !codexSubs.some(a => a.id === cSel)) cSel = 'auto';
    let codex, codexLabel = 'Codex', codexNote = '';
    if (cSel === 'auto') {
      const defAcct = codexDefKey ? codexSubs.find(a => a.id === codexDefKey) : null;
      // B-87fd (主开发's ruling 2026-11-19 22:06Z): THE METER NAMES THE ACCOUNT THE NEXT CONVERSATION WILL USE (a pool's: its current
      // member) and shows ITS reading only — with none yet it says so, never another account's numbers under that name (the
      // server's overall reading is the freshest of ANY account: right after a pool moves off a member at its wall, that member's
      // 100 % under the new one's name), and no estimate either. Only with NO default set does 'auto' show the freshest reading,
      // under the plain «Codex» label (no account named)
      codex = codexDefId ? ((codexDefKey && cBuckets[codexDefKey]) || null) : this._codexRateLimit;
      codexLabel = defAcct ? defAcct.name : 'Codex';
      if (defAcct) codexNote = codexDefRow && codexDefRow.type === 'pooled' ? t('The pool\'s current member · refreshes as its sessions run') : t('Default account · refreshes as its sessions run');
      else if (codexDefRow && codexDefRow.type === 'provider') { codexLabel = codexDefRow.name; codexNote = t('Your default is paid by use: it has no limit to read'); }
    } else if (cSel === '__global_codex__') {
      codex = cBuckets['__global_codex__'] || null;
      codexLabel = t('Codex CLI login') + (cgl.email ? ` · ${cgl.email}` : '');
    } else {
      codex = cBuckets[cSel] || null;
      codexLabel = codexSubs.find(a => a.id === cSel)?.name || cSel;
      codexNote = t('Refreshes as this account’s sessions run');
    }
    // Dead-reckoned overlay for the selected codex identity (P1 — same
    // estimator, codex-prefixed identities; keys match codexAccounts)
    let cEstSel = null;
    if (cSel === 'auto') cEstSel = codexDefId ? ((codexDefKey && cBuckets[codexDefKey]) ? estimates[codexDefKey] || null : null) : estimates.__global_codex__;
    else cEstSel = estimates[cSel] || null;
    const cEstPop = popupEst(cEstSel);
    const hasSwitch = claudeSubs.length > 0;
    const codexHasSwitch = codexSubs.length > 0;

    // A login WITHOUT captured data still renders gray "no data yet" donuts —
    // chat-mode sessions never produce the passive statusline feed, so fresh
    // instances looked like the meters had vanished despite showUsage being
    // on (real report from the k8s instances). Only a machine with no logins
    // and no accounts at all hides the meters.
    const glKnown = !!(gl.loggedIn || gl.email);
    const cglKnown = !!(cgl.loggedIn || cgl.email);
    if (!rl && !codex && !hasSwitch && !codexHasSwitch && !glKnown && !cglKnown) {
      usageEl.innerHTML = '';
      popup.innerHTML = `<div class="empty-hint">${t('No usage data')}</div>`;
      return;
    }

    // THE PROVENANCE LINE (2026-09-07). "Updated 3min ago" alone is what let a
    // member whose login was wiped five days earlier look freshly-read: the
    // readings were real, they were just produced by sessions that had been
    // re-pointed to another account. So the line names the PRODUCER, adds the
    // corroboration verdict when one exists, and — when the account cannot
    // produce a reading at all — dates the last real one instead of implying
    // it is current. Pure rules live in usage-source.js.
    // a figure nobody can date (主开发 r18193: src/server/usage-answer.js) names no age: its stored time is only the earliest it can be
    const undatedHtml = () => `<span title="${escHtml(t('It is not known when this figure was read; it may be old.'))}">${escHtml(t('Not known since when'))}</span>`;
    const sourceLine = (snap, acctId) => {
      if (!snap) return '';
      const src = readingSource(snap.source, { t });
      const corr = corroborationNote(snap.corroborated, { t });
      const login = acctId ? (this._usageLogins || {})[acctId] : null;
      const stale = staleSince(login, snap.fetchedAt, { t });
      const parts = [quotaModel.isUndated(snap, 'plan') ? undatedHtml() : escHtml(t('Updated {ago}', { ago: agoText(snap.fetchedAt) }))];
      parts.push(`<span class="usage-src" title="${escHtml(src.tip)}">${escHtml(t('via {source}', { source: src.label }))}</span>`);
      if (corr) parts.push(`<span class="usage-src">${escHtml(corr)}</span>`);
      // REAL MONEY, said where the number is read. An account billing paid
      // overage keeps a utilization under 100% while every token costs, so the
      // donut alone is the most misleading thing on this panel.
      // …or the DIM credits chip (B-ad05): extra usage is enabled on this org,
      // so past 100 % it bills pay-per-use instead of stopping. Both are THE
      // credits chip (2.369.189: the money icon + one word, the sentence in
      // title + aria-label) — the same builder the Agents roster rows use.
      // lane ui-needs-a-button (the verifier's list for picks 3–6): «Automatic turns are refused … (a Spending setting can allow them)»
      // is the in-use chip's tip — its door sits beside the chip: the setting that allows them (the popup's click delegate); closure 3:
      // drawn only while that setting is OFF — a door names an act still to do; closure 4: the tip is worded by the same setting
      const turnsAllowed = this.settings?.get?.('spend.allowOverageTurns') === true;
      const ovc = overageChip(overageState(snap), { t, turnsAllowed });
      if (ovc) parts.push(creditsChipHtml(ovc, { esc: escHtml, icon: UI_ICONS.money }) + (ovc.kind === 'inUse' && !turnsAllowed ? ` <button type="button" class="mounts-btn need-door usage-spend-door" data-door="settings:spend.allowOverageTurns">${escHtml(t('Allow automatic turns…'))}</button>` : ''));
      // …and the harness's own "this account is refusing requests" fact, which
      // leaves the donut friendly (nothing marks a window spent for it).
      const scc = spendControlChip(spendControlState(snap), { t });
      if (scc) parts.push(`<span class="usage-src usage-overage" title="${escHtml(scc.tip)}">${escHtml(scc.label)}</span>`);
      let warn = '';
      if (stale) {
        const stampedFrom = stale.since ? stampText(stale.since) : t('unknown');
        warn = stale.suspect
          ? `<div class="usage-warn">${escHtml(t('This account has been {what} since {when} — readings newer than that were produced by sessions billing another member and are NOT this account\u2019s. Its last own reading is older.', { what: stale.what, when: stampedFrom }))}</div>`
          : `<div class="usage-note">${escHtml(t('{what} since {when} — showing its last real reading; nothing refreshes it.', { what: stale.what, when: stampedFrom }))}</div>`;
      }
      return `${warn}<div class="usage-updated">${parts.join(' · ')}</div>`;
    };
    const usageColor = (pct) => (pct > 80 ? 'var(--red)' : pct > 50 ? 'var(--yellow)' : 'var(--green)');
    // EVERY LIMIT THE ACCOUNT HOLDS, not just the plan one (B-9213). The two
    // rows above are the PLAN limit's projection; anything else the vendor
    // named — a model-scoped cap, a limit it reported no window for — gets its
    // own row here, with the producer and age of THAT limit's own reading
    // (three limits on one account are three readings, and the header's
    // "Updated 3min ago" describes only the newest). A window that has not
    // started says so instead of printing a reset that slides on every read.
    const extraLimitRows = (snap, backendId) => {
      if (!snap || !Array.isArray(snap.limits) || !snap.limits.length) return '';
      const set = quotaModel.makeLimitSet({ identity: null, fetchedAt: snap.fetchedAt, source: snap.source, limits: snap.limits });
      const rows2 = limitRows(quotaModel, set, { t }).filter((r) => r.limitId !== quotaModel.planLimit(set)?.limitId);
      if (!rows2.length) return '';
      return rows2.map((r) => {
        const wins = r.windows.length ? r.windows.map((w) => {
          const un = !!(w.display && w.display.state === 'reset-unconfirmed'); // its reset landed since the reading: drawn reset (lane reset-unproven)
          const pct = un ? 0 : w.usedPct == null ? null : Math.round(w.usedPct);
          const when = w.note ? escHtml(w.note) : fmtReset(w.resetsAt, (w.usedPct || 0) / 100);
          return `<span class="usage-stat">${escHtml(w.kind)} ${pct == null ? escHtml(t('no data')) : escHtml(t('{pct}% used', { pct }))}</span>`
            + (un ? `<span class="usage-stat usage-stat-unconfirmed">${escHtml(unconfirmedText({ unconfirmed: true, display: w.display }, { t }))}</span>`
              : `<span class="usage-stat"><span class="usage-stat-label">${t('Resets')}</span> ${when}</span>`);
        }).join('') : `<span class="usage-stat">${escHtml(t('no window reported'))}</span>`;
        const prov = r.sourceLabel ? `<span class="usage-src">${escHtml(t('via {source}', { source: r.sourceLabel }))}</span>` : '';
        const age = r.fetchedAt ? `<span class="usage-stat">${quotaModel.isUndated(snap, 'plan') && r.fetchedAt === snap.fetchedAt ? undatedHtml() : escHtml(t('Updated {ago}', { ago: agoText(r.fetchedAt) }))}</span>` : '';
        return `<div class="usage-session" data-limit-id="${escHtml(r.limitId)}" data-be="${escHtml(backendId)}">
        <div class="usage-session-name">${escHtml(r.label)}</div>
        <div class="usage-session-stats">${wins}${age}${prov}</div>
      </div>`;
      }).join('');
    };
    // Donut with the window label in the hole — 5h vs 7d distinguishable at a
    // glance instead of two identical pies. With a dead-reckoning pair the
    // CONFIRMED reading fills solid and the ESTIMATED delta fills LIGHT (same
    // hue mixed toward the track); after a window reset the reading no longer
    // applies, so the whole arc renders light (estDisplayPair's rolled rule).
    // `view` = the bucket's bucketView (lane reset-unproven): a reset that landed since the reading draws an EMPTY pie
    // inside a dashed muted ring, and its tooltip says «reset <time> · unconfirmed — confirms when a session uses it»
    // `name` / `tail` = the tooltip's own name and suffix when they differ from the hole's label (the cap ring: «Fable weekly
    // limit: 42% · resets in …» around «Fa»)
    const renderPie = (label, pct, noData, pair, view = null, name = label, tail = '') => {
      const unconf = !noData && !!(view && view.unconfirmed);
      const clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
      const hasEst = !noData && pair?.estPct != null;
      const dark = hasEst ? pair.darkPct : clamped;
      const estP = hasEst ? Math.max(pair.estPct, dark) : dark;
      const color = usageColor(hasEst ? estP : clamped);
      const darkDeg = noData ? 0 : Math.round(dark * 3.6);
      const estDeg = noData ? 0 : Math.round(estP * 3.6);
      const light = `color-mix(in srgb, ${color} 38%, var(--bg-input))`;
      const bg = hasEst
        ? `conic-gradient(${color} ${darkDeg}deg, ${light} ${darkDeg}deg ${estDeg}deg, var(--bg-input) ${estDeg}deg)`
        : `conic-gradient(${color} ${darkDeg}deg, var(--bg-input) ${darkDeg}deg)`;
      const tip = noData ? `${name}: ${t('no data yet')}`
        : unconf ? `${name}: ${unconfirmedText(view, { t })}${hasEst ? ' · ' + t('est {pct}%', { pct: estP }) : ''}`
        : hasEst ? `${name}: ${dark}% · ${t('est {pct}%', { pct: estP })}${pair.rolled ? ' · ' + t('window reset since last reading') : ''}${tail}`
        : `${name}: ${clamped}%${tail}`;
      return `<div class="usage-pie usage-donut${hasEst ? ' usage-donut-est' : ''}${unconf ? ' usage-donut-unconfirmed' : ''}" title="${escHtml(tip)}" style="background:${bg}"><span class="usage-donut-label">${label}</span></div>`;
    };
    // A ROW IS ITS TWO RINGS (lane usage-two-rings — .367 drew a reading without a 5h window as ONE ring): [5h, 7d], or for
    // a Claude reading without a 5h window [7d, cap] in NO5H_RINGS' order
    const ringRow = (backend, rings) => (
      `<div class="taskbar-usage-row">
        ${createBackendIconHtml(backend, { className: 'taskbar-usage-backend', title: getBackendMeta(backend).label })}
        <div class="taskbar-usage-pair">
          ${rings.join('\n          ')}
        </div>
      </div>`
    );
    const renderRow = (backend, primaryLabel, primaryPct, secondaryLabel, secondaryPct, noData, pairs, views = null) => ringRow(backend, [
      renderPie(primaryLabel, primaryPct, noData, pairs?.[0], views?.[0]), renderPie(secondaryLabel, secondaryPct, noData, pairs?.[1], views?.[1])]);
    // THE CAP RING (usage-source `capRing`, the roster's own builder): 'read' = the cap's arc — two letters in the hole, its
    // full name + «resets in …» in the tooltip; not read = an EMPTY track that says the last read's fact («… no data yet —
    // press ⟳» / «… the last ⟳ (<when>) returned no cap figure — press ⟳ to read again») — never a slash, never «no cap» (r4)
    const capPie = (c) => {
      if (c.state === 'read' && c.staleAge) {   // L3 (lane account-reset-door): its reading is hours older than its siblings'
        const pie = renderPie(escHtml(c.label), c.pct, false, c.pair, c.view, c.tipName, ' · ' + t('read {age} ago', { age: c.staleAge }));
        // the BADGE is a mark (K3 badge cure, .401): the compact «47h» on a 14 px ring — the full words in its tooltip and the popup's line
        return `<div class="usage-pie-aged">${pie}<span class="usage-age-badge" title="${escHtml(t('read {age} ago', { age: c.staleAge }))}">${escHtml(c.staleMark || c.staleAge)}</span></div>`;
      }
      if (c.state !== 'read') return `<div class="usage-pie usage-donut" title="${escHtml(c.tip)}" style="background:var(--bg-input)"><span class="usage-donut-label">${escHtml(c.label)}</span></div>`;
      const dur = bucketMayNameDeadline(c.view.reading) ? fullEta(bucketResetMs(c.view.reading), Date.now()) : null;
      return renderPie(escHtml(c.label), c.pct, false, c.pair, c.view, c.tipName, dur ? ' · ' + t('resets in {dur}', { dur }) : '');
    };
    // Popup-bar companions: hatched light span from the confirmed fill to the
    // estimate + a dashed marker at the estimate; a stat chip naming it.
    const estBar = (pair) => {
      if (pair?.estPct == null || pair.estPct <= pair.darkPct) return '';
      return `<div class="usage-bar-est" style="left:${pair.darkPct}%;width:${pair.estPct - pair.darkPct}%;--est-c:${usageColor(pair.estPct)}"></div>`;
    };
    // THE BAND'S WORDS (usage-predict P2; law B4 of the look, 2026-11-15): a lane is projected only where this instance's verdict
    // for its source is on or provisional — «about Y%», never «up to» (the rule measures how far off a projection lands, not
    // which side: it is no bound); a provisional band with its count of readings ON THIS HUB (the source's, not the account's);
    // a lane that draws nothing says how much was used here since its reading, and no number
    const estStat = (pair, est, lane) => {
      const ps = est && est.predict && est.predict[lane];
      if (pair?.estPct != null && ps && (ps.state === 'on' || ps.state === 'provisional')) {
        const words = ps.state === 'provisional' ? t('about {pct}% · from {n} readings on this hub', { pct: pair.estPct, n: ps.n }) : t('about {pct}%', { pct: pair.estPct });
        return `<span class="usage-stat usage-est-stat" title="${escHtml(t("An estimate, not a bound: the last reading plus this hub's use since, at this account's learned rate."))}">${escHtml(words)}${pair.rolled ? ' · ' + escHtml(t('window reset since last reading')) : ''}</span>`;
      }
      const n = est && Number.isFinite(Number(est.sinceRequests)) ? Number(est.sinceRequests) : null;
      return ps && (ps.state === 'learning' || ps.state === 'off') && n ? `<span class="usage-stat usage-est-plain">${escHtml(t('{n} requests here since', { n }))}</span>` : '';
    };
    // the «Resets» stat, or — for a reset that landed since the reading — its unconfirmed words (lane reset-unproven)
    const resetStat = (view, resetHtml) => (view && view.unconfirmed
      ? `<span class="usage-stat usage-stat-unconfirmed">${escHtml(unconfirmedText(view, { t }))}</span>`
      : `<span class="usage-stat"><span class="usage-stat-label">${t('Resets')}</span> ${resetHtml}</span>`);
    const barClass = (view) => (view && view.unconfirmed ? 'usage-bar usage-bar-unconfirmed' : 'usage-bar');
    const renderSectionTitle = (backend, label, extra = '') => (
      `<div class="usage-section-title">${createBackendIconHtml(backend, { className: 'usage-section-backend', title: label })}<span>${label}</span>${extra}</div>`
    );

    const rows = [];
    const sections = [];
    let chipWorst = -1; // worst utilization across all shown buckets — feeds the mobile nav chip
    const agoText = (ts) => {
      if (!ts) return '—';
      const m = Math.round((Date.now() - ts) / 60000);
      return m < 1 ? t('just now') : t('{m}min ago', { m });
    };
    // Countdown suffix "· in 1d10h50m" (2.268.6, user request) — rides the ONE
    // shared reset formatter so every Resets stat gains it with zero new UI.
    const fmtDur = (sec) => durationMark(Math.max(0, Math.round(sec)) * 1000, { full: true });   // a countdown MARK: «2d23h59m» in every language (the owner's h / d ruling)
    const fmtReset = (ts, util, est) => {
      // a bucket at 0% has no running window yet — Anthropic reports no reset
      // time until the first request lands (owner report 2.369.32: a freshly
      // reset account showed '?' everywhere)
      if (!ts) return (util === 0 || util === '0') ? `<span title="${escHtml(t('No window running yet — a reset time appears after the first request'))}">${escHtml(t('not started'))}</span>` : '?';
      const estMark = est ? `<span title="${escHtml(t('Estimated: weekly windows repeat every 7 days, projected from the last observed reset'))}">≈ </span>` : '';
      const d = new Date(ts * 1000), now = new Date();
      const time = clockOf(d);   // the ONE formatter (lane ui-language, the walk's usage-10: «10:00 PM»)
      let when;
      if (d.toDateString() === now.toDateString()) when = t('Today {time}', { time });
      else {
        const tmr = new Date(now); tmr.setDate(tmr.getDate() + 1);
        when = d.toDateString() === tmr.toDateString() ? t('Tomorrow {time}', { time })
          : stampAt(d);   // the import by its own name: `when` is this function's local
      }
      const left = ts - now.getTime() / 1000;
      return estMark + (left > 45 ? `${when} · ${t('in {dur}', { dur: fmtDur(left) })}` : when);
    };

    if (rl || hasSwitch || glKnown) {
      const noData = !rl;
      // «NO 5h LIMIT» (lane no-5h-window, 2026-10-30): an account Anthropic lifted the 5-hour limit from never shows a
      // 0 % 5h figure — and its 5h row says when it was lifted. A reading that has no 5h bucket for any other reason
      // shows no 5h figure at all (nobody measured one).
      const has5h = !!(rl && rl.fiveHour && typeof rl.fiveHour === 'object');
      const no5hSince = quotaModel.fiveHourAbsent(rl);
      // every bucket through its display verdict first (lane reset-unproven): a landed reset is drawn reset, unconfirmed
      const v5 = bucketView(quotaModel, rl?.fiveHour, estSel?.fiveHour, Date.now(), { readAt: rl?.fetchedAt });
      const v7 = bucketView(quotaModel, rl?.sevenDay, estSel?.sevenDay, Date.now(), { readAt: rl?.fetchedAt });
      const pct5h = Math.round((v5.reading?.utilization || 0) * 100);
      const color = usageColor(pct5h);
      const pct7d = Math.round((v7.reading?.utilization || 0) * 100);
      const color7d = usageColor(pct7d);
      const p5 = estDisplayPair(v5.reading, v5.est);
      const p7 = estDisplayPair(v7.reading, v7.est);
      // the popup's own views (law B4): a PROVISIONAL lane merged in, marked by its words — never the row's rings or the chip
      const pv5 = bucketView(quotaModel, rl?.fiveHour, estPop?.fiveHour, Date.now(), { readAt: rl?.fetchedAt });
      const pv7 = bucketView(quotaModel, rl?.sevenDay, estPop?.sevenDay, Date.now(), { readAt: rl?.fetchedAt });
      const pp5 = estDisplayPair(pv5.reading, pv5.est), pp7 = estDisplayPair(pv7.reading, pv7.est);
      // THE ROW KEEPS TWO RINGS (lane usage-two-rings, owner 2026-11-05: 「没有 5 hour 的话，你应该还是显示两个饼状图吧」 → 18:40
      // PT 「我是说没有 5h 就显示 7d+fable」): a reading without a 5h window shows the account's OTHER limit — the model-scoped
      // weekly cap (capRing: read / not read) — beside its 7d, in NO5H_RINGS' order; with a 5h window, 5h + 7d.
      // `acctCap` = the account's cap as capRing reads it, with or without a 5h (r3: the popup's scoped note says its words)
      const acctCap = noData ? null : capRing(quotaModel, rl, estSel, Date.now(), { pair: estDisplayPair, t, refreshOff: (this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') === 'off' });
      const cap = has5h ? null : acctCap;
      // lane account-reset-door: the account's usage key (the claim's), the lanes it marked, the freshest lane's instant (L3)
      const claimKey = this._claudeSelResolved().drawnKey;   // the account whose reading this popup draws (r3)
      const claimed = (this._resetClaims?.[claimKey] && this._resetClaims[claimKey].lanes) || {};
      // each lane dated by ITS window (r2: quotaModel.lanesOfReading — the typed window, the bucket's own stamp, then the file's)
      const statedAt = (rl && rl.lanesReadAt) || {};   // when the write path last STATED each lane (r3: a ⟳ that re-read it at the same number)
      const laneAt = new Map((noData || !rl ? [] : quotaModel.lanesOfReading(rl)).map((x) => [x.lane, Math.max(Number(x.at) || 0, Number(statedAt[x.lane]) || 0) || null]));
      const atOf = (lane) => (lane && laneAt.get(lane)) || null;
      const freshest = Math.max(0, ...[...laneAt.values()].map((v) => Number(v) || 0));
      if (cap && cap.state === 'read') {
        const capLane = quotaModel.laneOfBucket(rl, 'scoped', cap.name), capAt = quotaModel.isUndated(rl, capLane) ? freshest : atOf(capLane) || cap.readAt;   // no age where nobody knows one
        cap.staleAge = staleLaneAge(capAt, freshest, Date.now(), { t });   // the words: the tooltip and the popup's «read … ago»
        // …and the MARK the ring carries: m / h / d in every language, like the ring's own «5h» / «7d» labels (markT — the owner's h/d)
        cap.staleMark = staleLaneAge(capAt, freshest, Date.now(), { t: markT });
      }
      const laneAge = (at, lane) => { if (quotaModel.isUndated(rl, lane)) return `<span class="usage-stat usage-stat-stale">${undatedHtml()}</span>`; const a = staleLaneAge(at, freshest, Date.now(), { t }); return a ? `<span class="usage-stat usage-stat-stale">${escHtml(t('read {age} ago', { age: a }))}</span>` : ''; };
      const claimBtn = (lane, view, capName = null) => (noData || !lane || !view || view.unconfirmed || claimed[lane] || !(Number(view.reading?.utilization) >= quotaModel.RESET_SEEN_MIN_DROP / 100) ? ''
        : `<button class="usage-claim-btn" data-claim-key="${escHtml(claimKey)}" data-claim-lane="${escHtml(lane)}"${capName ? ` data-cap-name="${escHtml(capName)}"` : ''} title="${escHtml(t('Mark it as reset — unconfirmed until the next refresh reads it'))}">${escHtml(t('I reset this on Anthropic’s site'))}</button>`);
      const outcomeNotes = ((this._resetClaims?.[claimKey] && this._resetClaims[claimKey].outcomes) || []).map((o) => {
        const txt = outcomeText(o, { t, name: this._usageKeyName(claimKey), capName: this._capNameOf(claimKey, o.lane, o) });
        return txt ? `<div class="usage-note usage-claim-outcome${o.state === 'contradicted' ? ' usage-warn' : ''}">${escHtml(txt)} <button class="usage-outcome-x" data-outcome-key="${escHtml(claimKey)}" data-outcome-lane="${escHtml(o.lane)}" title="${escHtml(t('Dismiss'))}">×</button></div>` : '';
      }).join('');
      const ring = cap && { '7d': renderPie('7d', pct7d, false, p7, v7), cap: capPie(cap) };
      rows.push(ring ? ringRow('claude', NO5H_RINGS.map((k) => ring[k])) : renderRow('claude', '5h', pct5h, '7d', pct7d, noData, [p5, p7], [v5, v7]));
      if (!noData) chipWorst = Math.max(chipWorst, has5h ? (p5.estPct ?? pct5h) : -1, p7.estPct ?? pct7d);
      // Account switcher — one chip per viewable identity. When the CLI login
      // is a named account (gl.accountId), NO separate CLI-login chip renders:
      // that account's chip covers both (tooltip says so). ★ marks the default.
      const activeKey = (this._usageAcctSel || 'auto') === 'auto' ? 'auto' : sel;
      const entries = [{ key: 'auto', label: t('Auto'), tip: t('Follow the default account (what new sessions bill to)') }];
      if (!gl.accountId) entries.push({ key: '__global__', label: t('CLI login'), tip: gl.email || t("The machine's own CLI login") });
      for (const a of claudeSubs) entries.push({
        key: a.id, label: (claudeDefId === a.id ? '★ ' : '') + a.name,
        tip: (a.email || '') + (gl.accountId === a.id ? (a.email ? ' · ' : '') + t('same account as this machine’s CLI login — one quota, two separate sign-ins') : ''),
      });
      const switcher = hasSwitch ? `<div class="usage-acct-switch">${entries.map(en =>
        `<button class="usage-acct-chip${en.key === activeKey ? ' active' : ''}" data-key="${escHtml(en.key)}" title="${escHtml(en.tip || '')}">${escHtml(en.label)}</button>`).join('')}</div>` : '';
      const scopedSections = [];
      for (const sc of rl?.scopedWeekly || []) {
        const scEst = (estSel?.scopedWeekly || []).find((x) => String(x?.name || '').toLowerCase() === String(sc.name || '').toLowerCase()) || null;
        const vSc = bucketView(quotaModel, sc, scEst, Date.now(), { readAt: rl.scopedFetchedAt || rl.fetchedAt });
        const pSc = estDisplayPair(vSc.reading, vSc.est);
        const pctSc = pSc.estPct != null ? pSc.darkPct : Math.round((vSc.reading.utilization || 0) * 100);
        const scPop = (estPop?.scopedWeekly || []).find((x) => String(x?.name || '').toLowerCase() === String(sc.name || '').toLowerCase()) || null;
        const vScP = bucketView(quotaModel, sc, scPop, Date.now(), { readAt: rl.scopedFetchedAt || rl.fetchedAt });
        const pScP = estDisplayPair(vScP.reading, vScP.est), pctScP = pScP.estPct != null ? pScP.darkPct : pctSc;   // the popup's own (provisional marked)
        // A LIMIT WHOSE WINDOW HAS NOT STARTED (B-8b12): it is shown (the
        // vendor named it, and hiding a limit is its own kind of lie) but it
        // states no reset — its `resetsAt` is `now + duration` on every read —
        // and it is not a candidate for "worst bucket", which is a claim about
        // something being spent.
        const scNotStarted = windowNotStarted(sc);
        // the mobile chip claims "worst across all shown buckets" — the
        // scoped weeklies (the bucket that actually exhausts first under
        // Fable-heavy load) were missing from it (2.267.1, mobile parity)
        if (!scNotStarted) chipWorst = Math.max(chipWorst, pSc.estPct ?? pctSc);
        const colorSc = usageColor(pctSc);
        // Scoped buckets only arrive via on-demand refresh (⟳) — show THEIR
        // age, which can lag the passively-updated 5h/7d above.
        const scAt = atOf(quotaModel.laneOfBucket(rl, 'scoped', sc.name)) || rl.scopedFetchedAt;   // the cap's OWN age (r2: a statusline-read cap is not «14 h old»)
        const scAge = quotaModel.isUndated(rl, quotaModel.laneOfBucket(rl, 'scoped', sc.name)) ? `<span class="usage-stat">${undatedHtml()}</span>` : scAt ? `<span class="usage-stat" title="${escHtml(t('Model-scoped data comes from the ⟳ refresh, not the passive feed'))}">${escHtml(t('as of {ago}', { ago: agoText(scAt) }))}</span>` : '';
        scopedSections.push(`
      <div class="usage-session">
        <div class="usage-session-name">${t('{name} weekly limit', { name: escHtml(sc.name) })}</div>
        <div class="${barClass(vSc)}" style="width:100%;margin:4px 0"><div class="usage-bar-fill" style="width:${pctScP}%;background:${colorSc}"></div>${estBar(pScP)}</div>
        <div class="usage-session-stats">
          <span class="usage-stat">${t('{pct}% used', { pct: pctScP })}</span>
          ${estStat(pScP, estPop, 'scoped:' + String(sc.name || '').trim().toLowerCase())}
          ${resetStat(vSc, scNotStarted ? escHtml(windowNote(sc, { t })) : fmtReset(sc.resetsAt, sc.utilization, sc.resetsAtEstimated))}
          ${scNotStarted ? '' : scAge}${scNotStarted ? '' : claimBtn(quotaModel.laneOfBucket(rl, 'scoped', sc.name), vSc, sc.name)}
        </div>
      </div>`);
      }
      if (!scopedSections.length && !noData) {
        const odOff = (this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') === 'off';
        // THE POPUP AGREES WITH THE RING (lane usage-two-rings r3/r4): after a ⟳ read that named no cap the note says the
        // ring's own sentence — «… the last ⟳ (<when>) returned no cap figure — press ⟳ to read again», a fact, never «no cap
        // on this account» (an empty read proves nothing — B-9f4b); no ⟳ read yet keeps the passive-feed sentence
        scopedSections.push(`<div class="usage-note">${acctCap.lastReadAt ? escHtml(acctCap.tip) : odOff
          ? t('Model-scoped weekly limits (e.g. Fable) aren’t in the passive feed — on-demand refresh is off')
          : t('Model-scoped weekly limits (e.g. Fable) aren’t in the passive feed — ⟳ fetches them on demand')}</div>`);
      }
      // The signed-out warning concerns the GLOBAL login's data — only shown
      // when that's what's displayed (directly or via the linked account).
      const showingGlobal = sel === '__global__' || (gl.accountId && sel === gl.accountId) || (sel === 'auto' && rl === this._rateLimit);
      const byUse = sel === 'auto' && !!claudeDefRow && claudeDefRow.type === 'provider';   // (row B-6631) a key paid by use has no limit: its note says so, and there is nothing to refresh
      const body = byUse ? '' : noData
        ? `<div class="usage-note">${t('No usage captured yet — quota data arrives passively from terminal sessions (chat sessions don’t report it), or use ⟳ to fetch it on demand.')}</div>`
        : `${has5h ? `<div class="usage-session">
        <div class="usage-session-name">${t('5-hour limit')}</div>
        <div class="${barClass(v5)}" style="width:100%;margin:4px 0"><div class="usage-bar-fill" style="width:${pp5.estPct != null ? pp5.darkPct : pct5h}%;background:${color}"></div>${estBar(pp5)}</div>
        <div class="usage-session-stats">
          <span class="usage-stat">${t('{pct}% used', { pct: pp5.estPct != null ? pp5.darkPct : pct5h })}</span>
          ${estStat(pp5, estPop, 'fiveHour')}
          ${resetStat(v5, fmtReset(rl.fiveHour?.resetsAt, rl.fiveHour?.utilization))}
          ${laneAge(atOf('plan:5h'), 'plan:5h')}${claimBtn('plan:5h', v5)}
        </div>
      </div>` : no5hSince ? `<div class="usage-session usage-session-lifted" data-window="5h">
        <div class="usage-session-name">${escHtml(t('5-hour limit lifted ({when})', { when: stampText(no5hSince) }))}</div>
        <div class="usage-note">${escHtml(t('No 5-hour limit on this account since {when} — weekly limits only.', { when: stampText(no5hSince) }))}</div>
      </div>` : `<div class="usage-session usage-session-unread" data-window="5h">
        <div class="usage-session-name">${t('5-hour limit')}</div>
        <div class="usage-session-stats"><span class="usage-stat">${escHtml(t('no data yet'))}</span></div>
      </div>`}
      <div class="usage-session">
        <div class="usage-session-name">${t('7-day limit')}</div>
        <div class="${barClass(v7)}" style="width:100%;margin:4px 0"><div class="usage-bar-fill" style="width:${pp7.estPct != null ? pp7.darkPct : pct7d}%;background:${color7d}"></div>${estBar(pp7)}</div>
        <div class="usage-session-stats">
          <span class="usage-stat">${t('{pct}% used', { pct: pp7.estPct != null ? pp7.darkPct : pct7d })}</span>
          ${estStat(pp7, estPop, 'sevenDay')}
          ${resetStat(v7, fmtReset(rl.sevenDay?.resetsAt, rl.sevenDay?.utilization, rl.sevenDay?.resetsAtEstimated))}
          ${laneAge(atOf('plan:7d'), 'plan:7d')}${claimBtn('plan:7d', v7)}
        </div>
      </div>${scopedSections.join('')}${outcomeNotes}
      ${this._usageFolder && this._usageFolder.held ? `<div class="usage-warn">${escHtml(this._usageFolder.asOf ? t('⚠ The usage folder is not answering: the readings shown are as of {ago}.', { ago: agoText(this._usageFolder.asOf) }) : t('⚠ The usage folder is not answering: no reading from it yet.'))}</div>` : ''}
      ${this._usageFolder && this._usageFolder.unsaved ? `<div class="usage-warn">${escHtml(t('⚠ Usage readings not saved yet: {n} (since {ago}). The storage did not write them (it is slow or failing). VibeSpace goes by them and writes them when the storage can; a restart before then loses them.', { n: this._usageFolder.unsaved.count, ago: agoText(this._usageFolder.unsaved.since) }))}</div>` : ''}
      ${this._subSignedOut && showingGlobal ? `<div class="usage-warn">${this._subSignedOutCause === 'console'
        ? t('⚠ Subscription signed out (a Console login replaced it) — pies show its last-known quota. API-billed sessions never appear here.')
        : t('⚠ The machine’s own CLI login has no valid token (it sat idle until its refresh token expired — named/pooled accounts handle the sessions, so nothing refreshes it). This is NORMAL under pooling and needs no action; named accounts are unaffected. Do NOT run /logout to “clean it up” — on a multi-copy account that revokes the login everywhere. Run /login in a terminal only if you actually use the bare CLI login.')}</div>` : ''}
      ${showingGlobal && gl.accountId && sel === gl.accountId ? `<div class="usage-note">${t('The machine’s global CLI login is this same subscription — its quota is shown merged here.')}</div>` : ''}
      ${gl.identityMismatch && showingGlobal ? `<div class="usage-note">${t('The CLI config file records {cfg} — residue of the most recent account login (relocated logins still write their identity into the global config). The active token belongs to {actual}, whose quota is shown. No action needed.', { cfg: gl.email || '?', actual: gl.actualEmail || '?' })}</div>` : ''}
      ${sourceLine(rl, sel === 'auto' ? claudeDefId : (sel === '__global__' ? gl.accountId : sel))}`;
      const odMode = this.settings.get('accounts.onDemandQuotaRefresh') || 'manual';
      const refreshBtn = odMode === 'off' ? '' : byUse ? '' : `<button class="usage-refresh-btn" title="${escHtml(t('Refresh from Anthropic now (also fetches model-scoped limits like Fable) — user-initiated, min 60s apart'))}"><span class="uref-glyph">⟳</span></button>`;
      sections.push(`${renderSectionTitle('claude', escHtml(claudeUsageLabel), refreshBtn)}${switcher}
      ${usageNote ? `<div class="usage-note">${usageNote}</div>` : ''}
      ${body}`);
    }

    if (codex?.fiveHour || codex?.sevenDay || codexHasSwitch || cglKnown) {
      const cNoData = !(codex?.fiveHour || codex?.sevenDay);
      const cv5 = bucketView(quotaModel, codex?.fiveHour, cEstSel?.fiveHour, Date.now(), { readAt: codex?.fetchedAt }); // a landed reset is drawn reset (lane reset-unproven)
      const cv7 = bucketView(quotaModel, codex?.sevenDay, cEstSel?.sevenDay, Date.now(), { readAt: codex?.fetchedAt });
      const pct5h = Math.round(cv5.reading?.usedPercent || ((cv5.reading?.utilization || 0) * 100));
      const pct7d = Math.round(cv7.reading?.usedPercent || ((cv7.reading?.utilization || 0) * 100));
      const color5h = usageColor(pct5h);
      const color7d = usageColor(pct7d);
      const cp5 = estDisplayPair(cv5.reading, cv5.est);
      const cp7 = estDisplayPair(cv7.reading, cv7.est);
      // the popup's own codex views (law B4) — the row and the chip keep the ON-only ones above
      const cpv5 = bucketView(quotaModel, codex?.fiveHour, cEstPop?.fiveHour, Date.now(), { readAt: codex?.fetchedAt });
      const cpv7 = bucketView(quotaModel, codex?.sevenDay, cEstPop?.sevenDay, Date.now(), { readAt: codex?.fetchedAt });
      const cpp5 = estDisplayPair(cpv5.reading, cpv5.est), cpp7 = estDisplayPair(cpv7.reading, cpv7.est);
      rows.push(renderRow('codex', '5h', pct5h, '7d', pct7d, cNoData, [cp5, cp7], [cv5, cv7]));
      if (!cNoData) chipWorst = Math.max(chipWorst, cp5.estPct ?? pct5h, cp7.estPct ?? pct7d);
      // Account switcher — same model as Claude's: merged chip when the machine
      // login IS a named account, ★ marks the default; data-be routes the click.
      let cSwitcher = '';
      if (codexHasSwitch) {
        const cActive = (this._usageAcctSelCodex || 'auto') === 'auto' ? 'auto' : cSel;
        const cEntries = [{ key: 'auto', label: t('Auto'), tip: t('Follow the default account (what new sessions bill to)') }];
        if (!cgl.accountId) cEntries.push({ key: '__global_codex__', label: t('CLI login'), tip: cgl.email || t("The machine's own CLI login") });
        for (const a of codexSubs) cEntries.push({
          key: a.id, label: (codexDefId === a.id ? '★ ' : '') + a.name,
          tip: (a.email || '') + (cgl.accountId === a.id ? (a.email ? ' · ' : '') + t('same account as this machine’s CLI login — one quota, two separate sign-ins') : ''),
        });
        cSwitcher = `<div class="usage-acct-switch">${cEntries.map(en =>
          `<button class="usage-acct-chip${en.key === cActive ? ' active' : ''}" data-key="${escHtml(en.key)}" data-be="codex" title="${escHtml(en.tip || '')}">${escHtml(en.label)}</button>`).join('')}</div>`;
      }
      // "NO DATA" MEANS NO LIMITS, NOT "NO PLAN WINDOWS" (B-9213). An account
      // can have been read and still have nothing to show HERE: the codex
      // app-server pushes one snapshot per limit, so a file whose only reading
      // is the model-scoped one carries real numbers that simply are not the
      // plan limit's. Saying "run a session on it" about that is wrong twice —
      // a session HAS run, and the rows below prove it.
      const cOtherLimits = extraLimitRows(codex, 'codex');
      const cByUse = cSel === 'auto' && !!codexDefRow && codexDefRow.type === 'provider';
      const cBody = cByUse ? '' : cNoData
        ? (cOtherLimits
          ? `<div class="usage-note">${t('No reading for the plan limit yet — the limits below are what this account has reported.')}</div>${cOtherLimits}`
          : `<div class="usage-note">${t('No usage captured yet for this account — run a session on it.')}</div>`)
        : `<div class="usage-session">
        <div class="usage-session-name">${t('5-hour limit')}</div>
        <div class="${barClass(cv5)}" style="width:100%;margin:4px 0"><div class="usage-bar-fill" style="width:${pct5h}%;background:${color5h}"></div>${estBar(cpp5)}</div>
        <div class="usage-session-stats">
          <span class="usage-stat">${t('{pct}% used', { pct: pct5h })}</span>
          ${estStat(cpp5, cEstPop, 'fiveHour')}
          ${resetStat(cv5, fmtReset(codex.fiveHour?.resetsAt, codex.fiveHour?.utilization))}
        </div>
      </div>
      <div class="usage-session">
        <div class="usage-session-name">${t('7-day limit')}</div>
        <div class="${barClass(cv7)}" style="width:100%;margin:4px 0"><div class="usage-bar-fill" style="width:${pct7d}%;background:${color7d}"></div>${estBar(cpp7)}</div>
        <div class="usage-session-stats">
          <span class="usage-stat">${t('{pct}% used', { pct: pct7d })}</span>
          ${estStat(cpp7, cEstPop, 'sevenDay')}
          ${resetStat(cv7, fmtReset(codex.sevenDay?.resetsAt, codex.sevenDay?.utilization))}
          ${codex.planType ? `<span class="usage-stat"><span class="usage-stat-label">${tc('billing', 'Plan')}</span> ${escHtml(codex.planType)}</span>` : ''}
          ${codex.resetCredits ? `<span class="usage-stat" title="${escHtml(t('Stored rate-limit reset credits — one can be consumed when a limit is hit (Settings → Codex, or automatically when enabled)'))}"><span class="usage-stat-label">${escHtml(t('Reset credits'))}</span> ${Number(codex.resetCredits.availableCount) || 0}</span>` : ''}
        </div>
      </div>
      ${cOtherLimits}
      ${sourceLine(codex, null)}`;
      const cxRefreshBtn = !cByUse && backendFeatureCaps('codex').quotaRefresh === 'session-rpc'
        ? `<button class="usage-refresh-btn usage-refresh-codex-btn" title="${escHtml(t('Read current limits + stored reset credits from a running Codex session (its own app-server makes the call)'))}"><span class="uref-glyph">⟳</span></button>` : '';
      sections.push(`${renderSectionTitle('codex', escHtml(codexLabel), cxRefreshBtn)}${cSwitcher}
      ${codexNote ? `<div class="usage-note">${codexNote}</div>` : ''}
      ${cBody}`);
    }

    // Remote hosts moved to the Agents machine-sectioned overview (2.245.0) —
    // the popup stays the quick glance; this row is the door to the full
    // per-machine account+quota center.
    if (sections.length) {
      sections.push(`<div class="usage-overview-row"><button class="usage-btn usage-overview-link">${t('Full overview →')}</button></div>`);
    }

    // Change-guard: this runs every 8s poll; unchanged HTML must not churn
    // the taskbar pie DOM / popup subtree (constant layout + GC pressure).
    const rowsHtml = rows.join('');
    if (rowsHtml !== this._usageRowsHtml) { this._usageRowsHtml = rowsHtml; usageEl.innerHTML = rowsHtml; }
    // Per-SECTION freshness: claude and codex poll independently — a stalled
    // claude poll (e.g. signed out) must not make codex's data look stale too.
    // B-ef83 r1648 (d): the spend ledger's lock, at the popup's HEAD (where the owner looks at usage), while it lasts
    const ledgerSay = spendLedgerNote(this._spendLedger, { t });
    const secHtml = (ledgerSay ? `<div class="usage-warn usage-spend-ledger">${escHtml(ledgerSay)}</div>` : '') + sections.join('');
    if (secHtml !== this._usageSecHtml) { this._usageSecHtml = secHtml; popup.innerHTML = secHtml; }
    // Mobile nav quota chip: one worst-of donut (there's no room for the full
    // per-backend pie rows in the nav bar). Same change-guard discipline.
    const mChip = document.getElementById('mobile-nav-usage');
    if (mChip) {
      const deg = Math.round(Math.max(0, Math.min(100, chipWorst)) * 3.6);
      const chipHtml = chipWorst < 0 ? '' :
        `<div class="usage-pie usage-donut" style="background:conic-gradient(${usageColor(chipWorst)} ${deg}deg, var(--bg-input) ${deg}deg)"><span class="usage-donut-label">${Math.round(chipWorst)}</span></div>`;
      if (chipHtml !== this._usageChipHtml) {
        this._usageChipHtml = chipHtml;
        mChip.innerHTML = chipHtml;
        mChip.classList.toggle('hidden', !chipHtml);
      }
    }
  },
  });
}
