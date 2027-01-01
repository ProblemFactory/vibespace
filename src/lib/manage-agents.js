// Manage-Agents dialog + Anthropic/ChatGPT account rosters (mixin split from app.js, 2.82.0 audit seam). Methods run with the App instance as `this`.
import { UI_ICONS } from './icons.js';
import { receiptLine, offLine, refusalLine, recoveredLine } from './cli-config-chips.js';
// THE CLI-CONFIG CHIPS on a machine row (design-harness-settings §4.4): one
// line per managed key from the server's FRESH read (local /api/agent-hooks
// cliConfig, remote agent-tools cliConfig) — the same wording as the Settings
// window's apply chip, never a second phrasing. escHtml on every string: a
// receipt carries a value read off a config file on another machine.
function cliConfigChipsHtml(cc, { where, remote = false }) {
  if (!cc) return '';
  const lines = [];
  if (cc.refused) lines.push(refusalLine(cc.refused, { t, remote })); // the root verdict first: this server writes nothing here
  else if (cc.registeredAfterError) lines.push(recoveredLine(cc.registeredAfterError, { t })); // verify r2 ①: registered after an earlier read error
  for (const r of cc.receipts || []) {
    if (r.state === 'unknown' && !r.key) { lines.push(receiptLine(r, { t, where, remote })); continue; }
    lines.push(receiptLine(r, { t, where, remote, lastWriteAt: cc.lastWrite && (cc.lastWrite.receipts || []).some((x) => x.key === r.key && x.harness === r.harness) ? cc.lastWrite.at : null }));
  }
  for (const o of cc.off || []) lines.push(offLine({ t, rel: o.rel, path: o.path }));
  if (!lines.length) return '';
  const cls = (tone) => (tone === 'ok' ? 'ob-ok' : tone === 'warn' ? 'ob-warn' : tone === 'bad' ? 'ob-bad' : 'ob-ver');
  return `<div class="agents-cli-config">${lines.map((l) => `<div class="${cls(l.tone)}">${escHtml(l.text)}</div>`).join('')}</div>`;
}
import { t } from './i18n.js';
import { keyFileWords } from './key-file-words.js';   // round 973: an API key's row says it when the key file is gone
import { dateOf, stampAt as when, durationMark } from './page-time.js';
import { needLine, pairDoor, needDoorButton, settingsDoor, sayOnLine } from './need-line.js'; // lane ui-needs-a-button (agents-accounts-6): a need + its doors
import { techFold, techFoldHtml } from './plain-words.js'; // lane ui-plain-words: where a CLI was found folds when nothing is wrong
import { SETTINGS_SCHEMA } from './settings-schema.js';
import { markLandedOnSave, carryUnsaved, agoText, api, copyText, createModalShell, escHtml, estDisplayPair, fetchJson, showConfirmDialog, showContextMenu, showInputDialog, showToast, readAnswer, uiScale, usageDoorWords } from './utils.js';
import { reloginAskHtml, reloginDoneHtml, reloginMenuItems, reloginPress } from './relogin-ask.js';   // a held sign-in's question and its two answers, on lines of their own under the row
export { reloginAskHtml, reloginDoneHtml };
import { placeKeeper } from './keep-place.js';   // the form drawn anew stays where it is read (.468)
import { accountsWithTails, withHostKeyTail, tailOf } from './account-tails.js'; // B-ba7d (B-ee0a: a paired machine's CLI-key tail too): the roster's own read of the accounts, the person's tails laid on
import { cliWhereWords, remoteCliWhereWords } from './cli-missing-dialog.js'; // lane cli-shell-truth: the census line (where the login shell found each CLI)
import { ownProgramView, signInWords, installAgainWords } from './own-program-row.js'; // row B-6631: a program that keeps its own sign-ins (OpenCode)
import { installOf, installPurpose } from '../day-one.js';
import { track } from './telemetry-client.js';
import { openPermissionRulesDialog, runLocalOracle } from './permission-rules-view.js';
import { permissionRulesCaps, resetCreditCapable, scopedCapsReadOnDemand, billingRow, getBackendMeta, memberBound, poolCapable } from './agent-meta.js';
import { oatExpiredBy } from '../login-expiry.js'; // B-8703 follow: ONE last day — 0 days left still serves (the server's)
import { rosterResetOffer } from '../reset-credit.js'; // PURE (design-reset-credits p2): what a row says about stored reset credits
import { renderProviderRows, namedLiveRows } from './provider-roster.js'; // lane lg-providers U5 (B-d578): a third party's rows under the roster
import { openProviderWizard } from './provider-wizard.js'; // lane lg-providers U5: Add a third-party model… (four screens)
import { shippedOf } from '../model-providers.js'; // (r3945) a pay-as-you-go key's vendor: the preset the person chose in the wizard
import { openAccountModelsDialog } from './account-models.js'; // lane provider-record (q-053 §3): ⋯ → 模型… — the account's provider and the models it may use
import { openOatShapeDialog } from './oat-shape-dialog.js';
import { shapeName } from '../plan-names.js'; // PURE (lane oat-add-door, acceptance r1): a plan by the table's CURRENT names on the row's line // lane oat-add-door: the guided door — sign in once, or choose the subscription type
import { openResetCreditDialog } from './reset-credit-dialog.js'; // THE one confirm dialog (three entry points: this roster, the chat wall card, the For-you item)
// The oracle registry + its measured PROOFS and the measured-and-REJECTED
// candidates are PURE and shared with the server (CJS pulled into the bundle
// like search-card.js): the menu can only offer what the server will run, and
// a rejected candidate is NAMED here rather than silently missing.
import { oraclesFor, rejectedFor, blockingRejectionsFor } from '../local-oracles.js';
import { overageChip, spendControlChip, creditsChipHtml, creditsState, bucketView, unconfirmedText, resetInstantText, guessText, capRing, readingCaps, NO5H_RINGS } from './usage-source.js';
import { wallWords, groupWalls, staleLaneAge, markT, markTryRowWords, claimTestWords, refreshAnswerWords, broughtNothingNew, refreshUnsavedWords, notOnDiskWords } from './account-wall-words.js'; // PURE (lane account-reset-door): the pool's cause in a person's words, one sentence per cause
import * as quotaModel from '../quota-model.js'; // PURE: the display verdict every bucket below is drawn by (windowDisplay — lane reset-unproven)
import { ETA_MIN_MS, accountResetEta, bucketEta, bucketMayNameDeadline, bucketResetMs, fullEta } from './usage-eta.js'; // the ONE compact reset countdown (PURE, 2026-09-14) + the per-account full form (2026-09-15)
import { THRESH, unplaceableSaid } from '../account-pool-auto.js'; // the pool's own hard bars = what "spent" means for the per-account countdown (PURE)
import { markOwnNotice, newPressMark, noticeWords, takeOwnNotice } from './notice-words.js'; // B-2083 unit B (r5539): the press's own mark — the pool's notice of it is for every OTHER page
import { memberState, boundMemberState, seedPriority, movePriority, priorityRows, rowWords, placementWords, gatherCount, gatherConfirmWords, gatherWords, evictedWords, fallbackPressToasts, pinAllConfirmWords, pinAllWords, pinClearWords } from './pool-priority-model.js'; // manual priority (2026-09-28): the Members… dialog's rows, words and moves (PURE)
import { deviceLocale } from './i18n.js';
import { overageState, spendControlState } from '../spend-authorizer.js'; // the ONE overage / spend-control verdict (PURE)
import { dialRowState } from '../dial-facts.js'; // lane-pairing ③: THE one dial state (the machine row, this card, the pairing sheet)
import { dialStateText, dialHistoryLine, dialHistoryText } from './dial-address-picker.js';
import { openExitAccessDialog, exitSummaryText, exitCodeWords, agentUpgradeText, agentUpdateNow, unitCureSteps } from './exit-access-dialog.js'; // lane-pairing ⑥: "Who can use it" 
import { signinChipHtml } from './machine-signin-chip.js'; // lane desktop-vnc-remember: the Machines card's 「登录已记住」
import { runtimeLineEl, runtimeFixEl } from './machine-runtime-line.js'; // lane device-node-version: the node its agent runs on + 「运行时过旧」
import { openExitRunsDialog } from './exit-runs-dialog.js'; // lane-exit-run-output E4: the machine's command list
import { openDeviceActsDialog } from './device-acts-dialog.js'; // lane device-act-audit: what the hub did on the machine, who asked
import { allowLineText, allowRemedyText } from './device-allow-words.js'; // lane device-allow-flags: the machine's own allow list in words
import { refusedByName } from '../device-acts.js'; // row B-0577: a machine's «no» to an ask nobody pressed, by its name
import { platformLabel } from '../exit-shell.js'; // lane-exit-run-output E1: the device's stated platform on its row (its shell follows it)
import { enterSubmits } from './chat-enter-keys.js';
import { revealAccountKey } from './vault-reveal.js'; // lane vault-contents-window r2: Show key… through THIS page's reveal window (验证是你 first)
import { hubRegistrationRow, draftLine } from './cli-registration-words.js'; // lane cli-2-1-308-records: the hub's claude is a build with no record table ⇒ the line + 「生成记录草稿」
import { mintShowVerdict } from '../oat-mint-model.js'; // PURE (lane heavy3-flake-races): a late answer never repaints over a newer push
import { redrawn } from './person-input.js';
import { SignInCard } from './signin-card.js'; // lane door-signin-card: the humane sign-in card (the same one the chat and the tour show)
import { rowActionsFold } from './row-fold-model.js'; // PURE (lane phone-roster-fold): which of a phone row's buttons stand inline, which fold into its «…»
import { startSaid } from '../browser-fact.js'; // r15311 (2): a start whose time ran out, in the page's language
import { FOLDED } from './bar-fold.js'; // the fold's ONE class (the chrome bars wear it too)
import { oneAfterAnother } from '../pool-terminal-move.js'; // B-ca30 (主开发 r13588 small 2): a press's handed restarts, one after another
/** A sign-in that is watched for is asked after ONE question at a time (an answer may wait a minute for the disk), and what was not kept is said once; it goes on asking, for the next one may be kept (row B-574d (c)).
 *  → look(ask): the answer, or null while one is out */
const oneLook = () => { let out = false, said = false; return async (ask) => { if (out) return null; out = true; try { const r = await ask(); if (r && r.notKept === true && r.error && !said) { said = true; showToast(r.error, { type: 'error', duration: 12000 }); } return r; } finally { out = false; } }; };

// THE ROW'S FOLD FOLLOWS THE VIEWPORT TIER (lane phone-roster-fold — nightly380, B-7671: the Codex row's Re-check · Log in ·
// Update · Rules & checks drew 362 px in a 352 px phone section). Every status row that holds buttons is handed here with the
// tier's reader; ONE verdict (layout) runs when the row's WIDTH changes (its ResizeObserver) and on the tier's own signal
// (viewport-switch's vs-viewport-class — the Agents form outlives a phone ↔ desktop crossing: the switch re-hosts the same
// element, so the tier is read at every verdict, never once at render):
//   · the phone tier (app.isMobile — a finger device under 1024 CSS px, the compact / regular class): at most THREE buttons
//     stand inline; the rest, and whatever the row's width cannot hold, fold into ONE «…» whose menu lists each folded
//     button by its own words (PURE rowActionsFold decides; the context menu shows it, Esc closes it). Each button is
//     measured once per tier at its natural width in layout px (rect / uiScale: a crossing out of a zoomed desktop is
//     measured under the zoom the page still wears);
//   · the desktop tier: the base's inline bar, byte for byte — every folded class off, the «…» gone.
// ITS LISTENERS ARE THE RENDER'S (r3): the window's vs-viewport-class listener is bound to the signal of the render that drew
// the row and its ResizeObserver is disconnected by that signal's abort — the next render of the surface aborts it before it
// draws, the surface's end aborts the last one. Never a teardown inside layout(): a row removed while its surface is
// display:none (the rail panel of a collapsed sidebar, a minimized window) gets no resize callback, and every re-render of
// the hidden surface left its rows' listeners behind.
const ROW_MORE = 'row-more';
function foldRowByTier(row, actions, isPhone, signal) {
  if (signal.aborted) return;
  let px = new WeakMap(), more = null, moreW = 0, lastW = -1, tier = null;
  const layoutPx = (el) => el.getBoundingClientRect().width / (uiScale() || 1);
  const layout = () => {
    const phone = !!isPhone();
    if (phone !== tier) { tier = phone; px = new WeakMap(); lastW = -1; if (more) { more.remove(); more = null; } }
    if (!phone) { for (const b of actions.querySelectorAll(':scope > .' + FOLDED)) b.classList.remove(FOLDED); return; }
    const cs = getComputedStyle(row);
    const width = row.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    if (width <= 0 || width === lastW) return;
    lastW = width;
    const btns = [...actions.children].filter((el) => el.tagName === 'BUTTON' && el !== more);
    for (const b of btns) if (!px.get(b)) { if (b.classList.contains(FOLDED)) b.classList.remove(FOLDED); const w = layoutPx(b); if (w > 0) px.set(b, w); }
    if (!more) {
      more = document.createElement('button'); more.type = 'button'; more.className = 'agent-btn ' + ROW_MORE;
      more.innerHTML = UI_ICONS.more; more.title = t('More actions'); more.setAttribute('aria-label', t('More actions')); more.setAttribute('aria-haspopup', 'menu');
      const own = more;
      more.onclick = () => {
        const r = own.getBoundingClientRect();
        const items = [...actions.children].filter((el) => el.tagName === 'BUTTON' && el !== own && el.classList.contains(FOLDED))
          .map((b) => ({ label: b.textContent, title: b.title || '', disabled: b.disabled, action: () => b.click() }));
        showContextMenu(r.left, r.bottom + 4, items, 'context-menu', { extraClass: 'row-more-menu' });
      };
      actions.appendChild(more); moreW = layoutPx(more);
    }
    const v = rowActionsFold({ items: btns.map((b, i) => ({ key: String(i), px: px.get(b) || 0, primary: b.classList.contains('primary') })), widthPx: width, gapPx: parseFloat(getComputedStyle(actions).columnGap) || 0, moreW });
    const folded = new Set(v.folded);
    btns.forEach((b, i) => { const f = folded.has(String(i)); if (b.classList.contains(FOLDED) !== f) b.classList.toggle(FOLDED, f); });
    if (!folded.size) more.remove(); else if (!more.isConnected) actions.appendChild(more);
  };
  const ro = new ResizeObserver(() => layout());
  ro.observe(row);
  window.addEventListener('vs-viewport-class', layout, { signal });
  signal.addEventListener('abort', () => ro.disconnect(), { once: true });
}
/** The element a button's follow-up menu opens from: the button — or, while it is folded, its row's «…». */
const foldAnchor = (btn) => (btn.classList.contains(FOLDED) && btn.parentElement?.querySelector(':scope > .' + ROW_MORE)) || btn;

// Roster order = TYPE, never add-order (2.268.5): pool → subscription → API
// key, name-sorted within a type. ONE comparator for both rosters (2.369.18 —
// the codex roster name-sorted "because all codex entries are logins", which
// stopped being true with codex pools); the billing switcher and the New
// Session dropdown inline the same comparator — keep them in step.
// r4073 (2): the Remove road's «err» causes (src/hosts.js LOOK_ERR_WORDS), in the person's language — each a t() of its own words
const LOOK_ERR_WHY = { unreadable: () => t('its hook file is there but could not be read'), dangling: () => t('its hook file is a link to nowhere (a volume not mounted yet?)'), 'folder-dangling': () => t('its folder is a link to nowhere (a volume not mounted yet?)'), unsearchable: () => t('its folder cannot be searched'), unknown: () => t('its hook file could not be looked at') };
/** B-e381 (主开发 r4680): the answer of a kept folder's «Clear it», in plain words — cleared, gone, held by an account again, or kept
 *  with why (a pool still reads it; or the folder could not be deleted, with the machine's code) */
function keptFolderWords(r) {
  if (r && r.cleared) return t('Cleared — the removed account’s sign-in folder is deleted');
  if (r && r.gone) return t('That folder was already gone — the line is dropped');
  if (r && r.live) return t('An account holds that folder again — nothing was deleted, the line is dropped');
  if (r && r.kept) return r.kept.pools > 0 ? t('Kept — a pool still reads that folder and could not be moved to another signed-in account') : t('Kept — the folder could not be deleted ({code})', { code: (r.kept.codes || []).join(', ') });
  return t('Nothing is owed for that folder any more');
}
/** B-27e2 (主开发 r8274, the owner's word «A»): the update door's FIRST answer where the update would leave some pool with no
 *  account it can place while the new build is checked — ALL that waits (r8293 (b)): which accounts take no new conversation and
 *  no conversation moved from another account, for about how long (the last measured check, else about five minutes), and in which
 *  pool the conversations that would move to another account wait; the confirm is the second press. Plain words: no code word, no name
 *  of a sign-in kind. → the tree's own confirm dialog's options */
export function cliHoldWords(r, { cli = 'CLI' } = {}) {
  const c = r && typeof r === 'object' ? r : {};
  const names = (xs) => (Array.isArray(xs) ? xs : []).map((x) => String((x && (x.name || x.id)) || '')).filter(Boolean);
  const mins = Number(c.aboutMs) > 0 ? Math.max(1, Math.round(Number(c.aboutMs) / 60e3)) : null;
  const about = mins === null ? t('about five minutes') : mins === 1 ? t('about a minute') : t('about {n} minutes', { n: mins });
  const pools = names(c.emptied);
  return {
    title: t('Update {cli} now?', { cli }),
    message: [
      t('While the new version of {cli} is checked, for {about}, these accounts take no new conversation and no conversation moved from another account:', { cli, about }),
    ],
    items: names(c.held),
    tail: pools.length === 1 ? t('In the pool {pool}, conversations that would move to another account wait until then.', { pool: pools[0] }) : t('In these pools, conversations that would move to another account wait until then: {pools}.', { pools: pools.join(', ') }),
    confirmText: t('Update anyway'),
  };
}

/** 主开发 r5800 (THE CLI LOCATION LAW, applied to an update): the update door's answer (src/server/cli-update.js) in plain words —
 *  «updated to X» only when the copy the person's shell runs reads X (the door's re-read, never the package manager's own
 *  words); every refusal by name, with what a person can do; another machine's row with no updater of its own says why the hub
 *  types nothing there and gives the recipe in words (r5855 (1)) */
function cliUpdateWords(r, { cli = 'CLI', host = '' } = {}) {
  const c = r && typeof r === 'object' ? r : {};
  const at = c.copy || c.path || '';
  // row B-e243: the update went into another folder than the copy's (that copy's npm installs there): both are named
  const went = c.left && c.prefix ? ' ' + t('It went into {where}; the copy in {left} stays as it was.', { where: c.prefix, left: c.left }) : '';
  // 主开发 r15497: a run that did not finish, what it left there; the shell may run that very copy
  const half = c.half ? ' ' + (c.halfRuns ? t('The unfinished copy is in {where}, and your shell runs it now. Press Update again to install it anew.', { where: c.half }) : t('The unfinished copy is in {where}.', { where: c.half })) : '';
  switch (c.code || c.outcome) {
    case 'updated': return t('{cli} updated to {v} — the copy your shell runs ({path}).', { cli, v: c.after, path: at }) + went;
    case 'reads': return t('{cli} now reads {v} — the copy your shell runs ({path}).', { cli, v: c.after, path: at }) + went;   // r5855 (5): no read before ⇒ never «updated»
    case 'newest': return t('{cli} {v} is the newest already.', { cli, v: c.after });   // 主开发 r15497: nothing was installed, no second copy
    case 'same': if (c.anew) return t('{cli} {v} was installed anew — the copy your shell runs ({path}).', { cli, v: c.after, path: at });   // the press after an unfinished one
      if (went) return t('{cli} {v} is the newest already. A copy of it now stands in {where}, before the one in {left}; it stays, and gets no newer by itself.', { cli, v: c.after, where: c.prefix, left: c.left });
      return t('{cli} still reads {v} — nothing newer was installed.', { cli, v: c.after });
    case 'elsewhere': return t('{cli} {v} went to {where}, but your shell runs {path}, which still reads {old} — that copy was not updated.', { cli, v: c.newVersion, where: c.newCopy, path: at, old: c.after });
    case 'failed': if (c.why === 'timed out' && !c.last) return c.after ? t('The {cli} update did not finish within its time, and the program said nothing more — the copy your shell runs reads {v}.', { cli, v: c.after }) + half : t('The {cli} update did not finish within its time, and the program said nothing more — nothing is claimed.', { cli }) + half;   // r5907 (3)
      if (c.last) return c.after ? t('The {cli} update did not finish ({why}): «{last}». The copy your shell runs reads {v}.', { cli, why: c.why || '?', last: c.last, v: c.after }) + half : t('The {cli} update did not finish ({why}): «{last}». Nothing is claimed.', { cli, why: c.why || '?', last: c.last }) + half;   // r5855: the program's own last words, as text
      return c.after ? t('The {cli} update did not finish ({why}) — the copy your shell runs reads {v}.', { cli, why: c.why || '?', v: c.after }) + half : t('The {cli} update did not finish ({why}) — nothing is claimed.', { cli, why: c.why || '?' }) + half;
    case 'unread': return t('The {cli} update ran, but the copy your shell runs could not be read again — nothing is claimed. Press Re-check.', { cli });
    case 'cli-missing': return t('Your login shell finds no {cli} — nothing was installed.', { cli });
    case 'link-unfollowed': return t('{path} could not be followed to its program — nothing was installed. Update {cli} the way it was installed.', { cli, path: at });
    case 'not-a-package': return t('{path} was not installed by npm, and {cli} has no updater of its own — nothing was installed. Update it with the tool that installed it.', { cli, path: at });
    case 'no-npm': return t('No npm could be found for {path} — nothing was installed. Update {cli} in a terminal with the npm that installed it.', { cli, path: at });
    case 'package-name': return t('The package in {path} has a name npm does not take — nothing was installed.', { path: at });
    case 'not-the-page': return t('An update starts only from your own VibeSpace page — nothing was installed.');
    case 'started': return t('{cli} is updating — the result shows here when it ends.', { cli });
    case 'not-writable': return t('{path} is a folder this account may not write — nothing was installed. Update {cli} there the way it was installed.', { cli, path: at });
    case 'update-running': return t('A {cli} update is already running.', { cli });
    case 'no-cli': return t('{cli} is not a program this hub updates — nothing was installed.', { cli });
    case 'remote': return t('On {host} the hub cannot read which folder {cli}’s copy belongs to, so it types nothing there. In the terminal that opens, update it with the npm of the node version that copy is in: {command}', { cli, host, command: c.command || '?' });
    default: return t('The {cli} update could not be asked ({why}) — nothing is claimed.', { cli, why: String(c.error || '?') });
  }
}
/** row B-e243: A COPY A REBUILD OF THE CONTAINER TAKES AWAY — the line a row draws for it, or null. Only this machine's row, only a
 *  row that declares the command for a copy under the home (`homeCopyCmd`), and only when the hub SAYS the copy goes with its image
 *  (`install.inImage`, src/image-stamp.js): npm's own folder outside the home is the ordinary place on a person's computer, and
 *  nothing is said there. It says both halves: a rebuild brings the image's version back, and a home copy grows old by itself.
 *  → {cmd, words} | null */
function homeCopyOf(b, info, { remote = false } = {}) {
  if (remote || !b.homeCopyCmd || !info || !info.installed || !info.install || info.install.inImage !== true) return null;
  return { cmd: b.homeCopyCmd, words: t('This copy of {cli} is part of the container image: rebuilding the container brings the image’s version back. A copy in your home folder stays, and gets no newer by itself.', { cli: b.label }) };
}
/** that line with its press (Claude Code's row draws the same one since 2.229.0): the path on hover; the button types `cmd` into a
 *  terminal, where the person sees it run. Its title says where the copy goes and what to look at when the line does not go away; it
 *  promises no rebuild: a home that is no volume of its own goes with the container too */
function homeCopyRow({ path, words, cmd, press }) {
  const row = document.createElement('div');
  row.className = 'ob-cli-ephemeral btn-bar'; // the button-bar rule: «Install persistent copy» stays whole at the rail's 200 px
  row.innerHTML = `<span class="usage-warn" title="${escHtml(path || '')}">⚠ ${escHtml(words)}</span>`;
  const btn = document.createElement('button'); btn.className = 'agent-btn'; btn.textContent = t('Install persistent copy');
  btn.title = `${cmd} — ${t('installs under your home directory. When it is done, press Re-check. If this line stays, read the terminal’s last lines; if the install went through, VibeSpace still finds another copy first.')}`;
  btn.onclick = press;
  row.appendChild(btn);
  return row;
}
/** r5907 (2): A MISSED PUSH NEVER LEAVES «UPDATING» FOR EVER — what a page that pressed Update shows at its next draw (or when its
 *  link returns), from the door's own state (GET /api/cli-update): {show: the door's last answer} when one is newer than the press;
 *  'running' while the door says it runs; 'unknown' when neither (the hub restarted mid-run: its outcome is not known — said with
 *  the Re-check door, never «Updating»); null when this page pressed nothing */
function cliUpdatePending(since, door, key) {
  if (since == null) return null;
  const last = door && door.last ? door.last[key] : null;
  if (last && Number(last.at) >= Number(since)) return { show: last };
  if (door && Array.isArray(door.running) && door.running.includes(key)) return 'running';
  return 'unknown';
}
/** 主开发 r5805 / r5854: the copies of one CLI on this machine (GET /api/cli-copies) as the fold's lines — each copy (its version,
 *  its folder), the one the shell runs, what decides it, the recipe where the PATH decides, the bounds said — and the person's
 *  press words. → [{text, copy?}] */
function cliCopiesLines(r, { cli = 'CLI' } = {}) {
  const out = [], d = (r && r.decides) || {};
  for (const c of (r && r.copies) || []) {
    const marks = [c.shell ? t('your shell runs this one') : null, c.hub ? t('the node that runs VibeSpace') : null, c.targetWhy ? t('no runnable {command} file of its own', { command: r.command }) : null, c.noBack ? t('no press here: the copy your shell runs now would not be listed again from this one') : null].filter(Boolean);
    out.push({ text: `${c.version || '?'} — ${c.folder ? t('the folder of node {v}', { v: c.folder }) : c.pkgDir}${marks.length ? ' · ' + marks.join(' · ') : ''}`, copy: c });
  }
  if (d.kind === 'link') out.push({ text: d.why ? cliCopiesWords({ code: d.why, path: d.link }, { cli }) : t('{link} is a link of yours: it decides which copy your shell runs.', { link: d.link }) });
  if (d.kind === 'file') out.push({ text: t('Your shell runs {file}, a program of your own and not a link: the hub changes nothing there.', { file: d.file }) });
  if (d.kind === 'unread') out.push({ text: t('Some folders did not answer in time — nothing is offered until they do.') });
  if (d.kind === 'path') {
    out.push({ text: t('Your shell runs the copy in the first folder it searches for programs: {dir}.', { dir: d.dir }) });
    for (const c of (r && r.copies) || []) if (c.recipe) out.push({ text: t('For {v}, run in a terminal: {command}', { v: c.version || '?', command: c.recipe }) });
  }
  if (r && r.bound && r.bound.cut) out.push({ text: t('Only the first {n} version folders were read.', { n: r.bound.max }) });
  if (r && r.bound && r.bound.timedOut) out.push({ text: t('Some folders did not answer in time — the list may be short.') });
  if (((r && r.copies) || []).some((c) => c.use)) out.push({ text: t('Running conversations keep the copy they started with; new ones start the one your shell runs.') });
  return out;
}
function cliCopiesWords(r, { cli = 'CLI' } = {}) {
  const c = r && typeof r === 'object' ? r : {};
  switch (c.code || c.outcome) {
    case 'confirm': return t('{link} now points at {points} and runs {from} ({v0}). It will point at {to} ({v1}). Nothing else changes.', { link: c.link, points: c.points || c.from, from: c.from, v0: c.v0 || '?', to: c.to, v1: c.v1 || '?' });   // r5956 (b): what the link points at AND what it runs (a chain of links)
    case 'now-runs': return t('Your shell now runs {cli} {v}.', { cli, v: c.after });
    case 'still-runs': return c.after ? t('The link was changed, but your shell still runs {cli} {v} — something else comes first.', { cli, v: c.after }) : t('The link was changed, but the copy your shell runs could not be read again. Press Re-check.');
    case 'link-not-yours': return t('{path} belongs to another account, so it is not changed here.', { path: c.path });
    case 'folder-not-yours': return t('The folder of {path} belongs to another account, so the link is not changed here.', { path: c.path });
    case 'folder-open': return t('Other accounts may write the folder of {path}, so the link is not changed here.', { path: c.path });
    case 'outside-home': return t('{path} is outside your home folder, so it is not changed here.', { path: c.path });
    case 'no-link': case 'not-a-link': return t('Your shell does not run {cli} through a link of yours now — nothing was changed.', { cli });
    case 'changed': return t('What the link points at changed after the list was read — nothing was changed. Look again.');
    case 'not-a-listed-copy': return t('That copy is not there any more — nothing was changed.');
    case 'no-command-file': case 'target-outside-copy': case 'target-not-a-file': case 'target-not-runnable': return t('That copy has no runnable {cli} file of its own — nothing was changed.', { cli });
    case 'swap-failed': return t('The link could not be changed ({why}) — nothing else was touched.', { why: c.why || '?' });
    case 'no-way-back': return t('That copy would leave no way back to the one your shell runs now — nothing was changed.');
    case 'timed-out': return t('Some folders did not answer in time — nothing was changed. Look again.');
    case 'choice-running': return t('A choice of a {cli} copy is already being made.', { cli });
    case 'not-the-page': return t('A copy can be chosen only from your own VibeSpace page — nothing was changed.');
    case 'cli-missing': return t('Your login shell finds no {cli} — nothing was changed.', { cli });
    case 'no-cli': return t('{cli} is not a program whose copies this hub lists — nothing was changed.', { cli });
    case 'update-running': return t('A {cli} update is already running.', { cli });
    default: return t('The choice could not be asked ({why}) — nothing is claimed.', { why: String(c.error || c.why || '?') });
  }
}
/** row B-e243 (主开发 r15442): THE COPY THE SHELL RUNS IS OLDER THAN ANOTHER ONE HERE — a copy under the home stays before a newer
 *  container image's, and that is the shell's truth; the row says it beside Update, out of the fold, and changes nothing → text | null */
function cliNewerCopyWords(r, { cli = 'CLI' } = {}) {
  const n = r && r.newer;
  return n && n.version && n.than ? t('Your shell runs {cli} {old}; a newer copy, {v}, is in {path}.', { cli, old: n.than, v: n.version, path: n.pkgDir }) : null;
}
/** the fold under a CLI row of this machine, only when more than one copy stands (folded until a person opens it); «Use this
 *  copy» on a copy where the shell runs it through a link of the person's — the exact change shown first, then ONE press */
async function fillCliCopies(left, b, { stale = () => false, after = () => {} } = {}) {
  let r = null; try { r = await fetchJson(`/api/cli-copies?backend=${encodeURIComponent(b.key)}`); } catch { r = null; }
  if (stale() || !left.isConnected || !r || !r.ok || !Array.isArray(r.copies)) return;
  const newer = cliNewerCopyWords(r, { cli: b.label });
  if (newer) { const el = document.createElement('div'); el.className = 'ob-cli-where'; el.textContent = newer; left.appendChild(el); }
  if (r.copies.length < 2) return;
  const lines = cliCopiesLines(r, { cli: b.label });
  const fold = techFold(lines.map((l) => l.text), { summary: t('{n} copies of {cli} on this machine', { n: r.copies.length, cli: b.label }), mono: true, className: 'ob-cli-copies' });
  if (!fold) return;
  const els = fold.querySelectorAll('.tech-fold-line'), shellCopy = r.copies.find((c) => c.shell) || {};
  lines.forEach((l, i) => {
    if (!l.copy || !l.copy.use || !els[i]) return;
    const btn = document.createElement('button'); btn.className = 'agent-btn ob-cli-use'; btn.textContent = t('Use this copy');
    btn.onclick = async () => {
      const ok = await showConfirmDialog({ title: t('Use this copy of {cli}?', { cli: b.label }), confirmText: t('Use this copy'), message: cliCopiesWords({ code: 'confirm', link: r.decides.link, points: r.decides.points, from: r.decides.from, v0: shellCopy.version, to: l.copy.target, v1: l.copy.version }) });
      if (!ok) return;
      btn.disabled = true;
      let a = null;
      try { a = await fetchJson('/api/cli-copies/use', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backend: b.key, prefix: l.copy.id, from: r.decides.from }) }); } catch (e) { a = { error: String((e && e.message) || e) }; }
      showToast(cliCopiesWords(a, { cli: b.label }), { duration: 15000 });
      after();
    };
    els[i].appendChild(btn);
  });
  left.appendChild(fold);
}
const acctTypeRank = (x) => (x.pooled || x.type === 'pooled') ? 0 : (x.type === 'subscription' ? 1 : 2);
/** a paired machine's CLI key «already imported»? Only when its tail is KNOWN and an account's tail matches it (B-ee0a: an unknown tail —
 *  a refused read, a hub restarted between the two asks — is never «imported»: the import is offered, and it is idempotent) */
// ── B-d578 F3b, THE PAGE of the fallback member (r3316): the «When every member is out» section of «Members & placement…» and the
// pool row's fallback counts + its ONE press. PURE string builders (the suites drive them); nothing here asks a vendor — every
// fact is the accounts list the client already holds (r3316 (6)).
export { fallbackPressToasts };   // (r3918) the press's reply words now live in the PURE pool model — the pool row and the conversation's strip say the same
export const FALLBACK_MAX = 8;   // the store's own bound (accounts FALLBACK_PROVIDERS_MAX)
/** the providers a pool may list: the accounts list's provider rows that fit ITS harness (`backend`, the pool's own), one per provider */
export function fallbackChoices(providerRows, backend) {
  const seen = new Set(), out = [];
  for (const r of Array.isArray(providerRows) ? providerRows : []) {
    if (!r || !backend || r.backend !== backend || r.type !== 'provider' || !r.id || seen.has(r.id)) continue;   // a provider ROW (its type — never a branch on the id's shape) of the pool's own harness (handed, never a literal: §78)
    seen.add(r.id); out.push({ id: r.id, name: r.name || r.id, ready: !!r.loggedIn, notReady: r.loggedIn ? null : (r.notReady || null), preset: r.preset || null, tail: typeof r.tail === 'string' && r.tail ? r.tail : null });   // (r3945) tail: the person's own read laid on the row (accountsWithTails) — the list carries none
  }
  return out;
}
/** (r3886 (C)) the choices plus every provider ON the pool's saved list that the roster does not offer now (`known: false` on the row:
 *  removed, skipped, the store unreadable) — LISTED with its word, so a save never drops a provider the person could not see */
export function fallbackChoicesWithListed(providerRows, backend, listed) {
  const out = fallbackChoices(providerRows, backend);
  for (const x of Array.isArray(listed) ? listed : []) {
    if (!x || !x.id || out.some((c) => c.id === x.id)) continue;
    out.push({ id: x.id, name: x.label || x.id, ready: false, notReady: x.fits === false ? 'no-fit' : 'unknown', preset: null, tail: null });   // (r3908 small) a held record that no longer serves this vendor, said as that
  }
  return out;
}
/** (r3945 (1)) a pay-as-you-go key's VENDOR in words: the preset the person chose in the wizard, by its own name there (DeepSeek, Kimi,
 *  GLM, MiniMax, OpenRouter; a self-hosted record «Other or self-hosted»); null when the row names no preset (a listed key the
 *  store does not know now) */
export function fallbackVendorOf(row, t) {
  const s = row && row.preset ? shippedOf(row.preset) : null;
  return s ? t(s.label) : null;
}
/** (r3945 (1)) WHAT A ROW IS, under its name: its vendor and ••••<the last four characters of its key> — two keys of one vendor told
 *  apart at a glance; the tail only from the person's own read (never in the accounts list or its push, B-ba7d) */
export function fallbackWhatWords({ vendor = null, tail = null } = {}) {
  return [vendor, tail ? '••••' + tail : null].filter(Boolean).join(' · ');
}
/** (r3945 (3)) THE ROWS IN THE ORDER OF USE: the engine walks the saved list top first (usage-pool-engine fallbackRows, then
 *  the chooser's stable order — no reading ranks one key over another) and takes the first that can take the conversation; so the
 *  checked rows stand first, in the saved list's order (a newly checked one last), then the others in the roster's order */
export function fallbackRowsInOrder(choices, picked) {
  const list = Array.isArray(choices) ? choices : [], on = Array.isArray(picked) ? picked : [];
  const byId = new Map(list.map((c) => [c.id, c]));
  return [...on.map((id) => byId.get(id)).filter(Boolean), ...list.filter((c) => !on.includes(c.id))];
}
const sameIds = (a, b) => (Array.isArray(a) ? a : []).join('\n') === (Array.isArray(b) ? b : []).join('\n');
/** (r3886 (A)) THE DIALOG's SAVE SENDS WHAT THE PERSON CHANGED: the members and their order, together, only when the person touched either
 *  (B-6f71: sent at every save, a page opened before put back a member taken out on another), with what the dialog READ of them; the switch
 *  only when it differs from its value at the dialog's opening, the list only when it differs from the opening list — a members-only save
 *  carries neither (the pool's setting and its queued moves are left alone). → the PATCH body */
export function poolSaveBody({ members, priority, codex = false, cross, fb, cross0, fb0, crossTouched = false, fbTouched = false, billing, billing0, billingTouched = false, boundMove, boundMove0, boundMoveTouched = false, membersRead = null, priorityRead = [], membersTouched = false, ordered = true } = {}) {
  const body = membersTouched ? { members, membersOpened: membersRead, ...(ordered ? { priority, priorityOpened: priorityRead } : {}) } : {};   // a member-bound pool has no order
  // B-4373 step 2 (r13915): a member-bound pool's «When a conversation reaches its limit» — sent only when touched, with its opening value
  if (boundMove !== undefined && (boundMoveTouched || boundMove !== boundMove0)) { body.boundMove = boundMove === 'allow' ? 'allow' : 'ask'; body.boundMoveOpened = boundMove0 === 'allow' ? 'allow' : 'ask'; }
  if (codex) return body;
  // (r3908 (1)) a field the person TOUCHED is sent (even changed and changed back) WITH the value the dialog opened with: the hub refuses
  // by name when its stored value is no longer that one (changed on another page) — never a stale value written over a newer one
  if (crossTouched || cross !== cross0) { body.crossProvider = cross; body.crossProviderOpened = cross0; }
  if (fbTouched || !sameIds(fb, fb0)) { body.fallbackProviders = (Array.isArray(fb) ? fb : []).slice(); body.fallbackProvidersOpened = (Array.isArray(fb0) ? fb0 : []).slice(); }
  // B-87fd (1), the owner's setting: sent only when the person touched it, with its value at the dialog's opening
  if (billing !== undefined && (billingTouched || billing !== billing0)) { body.billedLastResort = billing === 'never' ? 'never' : 'allow'; body.billedLastResortOpened = billing0 === 'never' ? 'never' : 'allow'; }
  return body;
}
/** B-6f71 (主开发 r16974 / r16975) — a save refused because the pool moved on another page: the dialog opens again on what stands now; a field the
 *  person did not change takes it, one they CHANGED keeps their hand, with what stands beside it. TICKS (accounts, keys) are kept one by one
 *  (主开发 r17227): the list is what stands now with this hand's own puts and takes laid on it, so whom another page took out stands out, whom it
 *  put in stands in. The dialog shows that whole list and the next Save says it. Who is ticked and the order are two fields here (one question
 *  to the hub): a hand that moved a row alone ticks nobody. */
const POOL_FIELDS = { members: ['all', 'checked'], order: ['mode', 'order'], cross: ['cross'], fb: ['fb'], billing: ['billing'], boundMove: ['boundMove'] };
const holds = (hand, f) => !!hand && POOL_FIELDS[f][0] in hand.set;
const fieldDiffers = (a, b, f) => POOL_FIELDS[f].some((k) => { const of = (s) => JSON.stringify(k === 'checked' ? s.checked.slice().sort() : s[k]); return of(a) !== of(b); });   // the ticks are a set; an order and the keys, a sequence
const TICKS = { members: 'checked', fb: 'fb' }, less = (a, b) => a.filter((x) => !b.includes(x));
/** the ticks of a kept hand, one by one: whom, or which keys, it put in and took out; and such a pair laid on a list */
const ticksOf = (h, k) => ({ puts: less(h.set[k], h.was[k]), takes: less(h.was[k], h.set[k]) });
const layTicks = (list, { puts, takes }) => less([...new Set([...list, ...puts])], takes);
/** what a field was changed FROM. A list: the state's own with this hand's ticks turned back, never what another page moved in it meanwhile. A tick
 *  is this hand's where it differs from what the dialog showed at its opening (`read` with the ticks it `came` with), or came with it and stands;
 *  one taken back is nobody's. «All» ticks everyone: no tick is the hand's own under it */
function changedFrom(f, st, read, came) {
  const k = TICKS[f]; if (!k) return came ? came.was : read;
  const had = came ? ticksOf(came, k) : { puts: [], takes: [] }, shown = layTicks(read[k], had), all = f === 'members' && st.all;
  const puts = all ? [] : st[k].filter((x) => had.puts.includes(x) || !(shown.includes(x) || had.takes.includes(x)));
  const takes = all ? [] : [...had.takes, ...shown].filter((x) => !(st[k].includes(x) || had.puts.includes(x)));
  const was = { [k]: layTicks(st[k], { puts: takes, takes: puts }) };
  if (f === 'members') {   // the «All» box by itself: a take from a pool of all makes a list of it, and that is not the box
    const box = !!came && came.set.all !== came.was.all, stood = box ? came.set.all : read.all && !had.takes.some((x) => read.checked.includes(x));
    was.all = st.all !== stood ? read.all : box ? came.was.all : st.all;
  }
  return was;
}
/** what the person's hand CHANGED, by field → { set, was }: `set` = the state's own values of those fields, `was` = what the person changed them FROM.
 *  Changed = it differs from the pool as this dialog `read` it, or, for a field the hand came with (`before`), from what it was changed from: a
 *  second refusal lets none of it go, and what the person took back is not held as theirs */
export function poolHandOf(st, touched, read, before = null) {
  const set = {}, was = {};
  for (const f of Object.keys(POOL_FIELDS)) {
    const from = changedFrom(f, st, read, holds(before, f) ? before : null);
    if (touched[f] && (fieldDiffers(st, read, f) || fieldDiffers(st, from, f))) for (const k of POOL_FIELDS[f]) { set[k] = st[k]; was[k] = from[k]; }
  }
  return { set, was };
}
/** that hand laid on a state read anew: a value as the hand left it, a list tick by tick on what stands, in the order that stands. `ids` = the
 *  accounts there are now, `keys` = the keys the dialog can show (null: not read): one removed meanwhile has no row to untick, so it is not kept.
 *  The keys are used in the order they are listed in: the hand's own among those that remain, one put in elsewhere last (r17233).
 *  An order names who is ticked, each of them: one without a place in it (ticked here, or put in on the other page) stands last, as a tick puts
 *  them; «All» leaves the others unranked, as its own box does */
export function keepPoolHand(st, hand, { ids, keys = null }) {
  const here = (l, of) => (of ? l.filter((x) => of.includes(x)) : l.slice()), now = { ...st }, stood = st.order;
  Object.assign(st, hand.set);
  if (holds(hand, 'members')) {
    const own = ticksOf(hand, 'checked');
    st.all = hand.set.all !== hand.was.all ? hand.set.all : now.all && !here(own.takes, ids).length;   // the box as the hand left it; else as it stands, a list once somebody is taken out
    st.checked = st.all ? ids.slice() : here(layTicks(now.checked, own), ids);
  }
  if (holds(hand, 'members') || holds(hand, 'order')) st.order = st.mode === 'priority' ? here([...new Set([...st.order, ...stood, ...(st.all ? [] : st.checked)])], st.checked) : [];
  if (holds(hand, 'fb')) { const list = layTicks(now.fb, ticksOf(hand, 'fb')); st.fb = here([...hand.set.fb.filter((x) => list.includes(x)), ...less(list, hand.set.fb)], keys); }
  return st;
}
/** per field of a kept hand what is saved now, where the hand differs from it → { [field]: { what, puts?, takes? } } in words: `puts` / `takes` =
 *  whom, or which keys, the next Save puts in and takes out. `now` = the state as read, `st` = with the hand on it; a name not known here is not said */
export function poolSavedNow({ now, st, hand, nameOf, keyName, allWords }, t) {
  const names = (l, of) => l.map(of).filter(Boolean).join(', '), out = {}, had = { ...now, checked: now.checked.filter(nameOf) };
  const say = (f, words) => { if (holds(hand, f) && fieldDiffers(had, st, f)) out[f] = words(); };
  const list = (k, of, all) => ({ what: all || names(had[k], of) || t('None'), puts: names(st[k].filter((x) => !had[k].includes(x)), of), takes: names(had[k].filter((x) => !st[k].includes(x)), of) });
  say('members', () => list('checked', nameOf, had.all ? allWords : ''));
  say('order', () => ({ what: placementWords(had.mode, t) + (had.mode === 'priority' ? ' (' + names(had.order, nameOf) + ')' : '') }));
  say('cross', () => ({ what: had.cross === 'allow' ? t('Move without asking') : t('Ask me first') }));
  say('fb', () => list('fb', keyName));
  say('billing', () => ({ what: had.billing === 'never' ? t('Wait for a reset — only my own press spends') : t('Go on, billed (paid overage, or usage credits past their quota)') }));
  say('boundMove', () => ({ what: had.boundMove === 'allow' ? t('Move without asking') : t('Ask me first') }));
  return out;
}
/** the line beside such a field ('' = nothing to say) */
export const poolSavedNowHtml = (x, t, esc) => (x ? `<div class="usage-note pool-saved-now">${esc([t('Saved now: {what}. Save replaces it with your choice.', { what: x.what }), x.puts ? t('Save puts in: {names}.', { names: x.puts }) : '', x.takes ? t('Save takes out: {names}.', { names: x.takes }) : ''].filter(Boolean).join(' '))}</div>` : '');
/** the refusal in words, by the field the hub names (none: the pool's keys and their switch); `read` = the pool could be read again (null: nobody waits
 *  for it, the person closed the dialog meanwhile) */
export function poolMovedWords(field, t, read = true) {
  const what = field === 'members' ? t('Pool members or their order') : field === 'billedLastResort' ? t('When no account with quota left can take the work') : field === 'boundMove' ? t('When a conversation reaches its limit') : t('When every member is out: pay-as-you-go API keys');
  return read === null ? t('«{what}» was changed on another page — nothing was saved.', { what }) : read ? t('«{what}» was changed on another page — nothing was saved. The dialog shows the pool as it is now; what you changed is still there, with what is saved beside it.', { what })
    : t('«{what}» was changed on another page — nothing was saved, and the pool could not be read again. What you changed is still here: press Save again in a moment.', { what });
}
/** ONE SAVE AT A TIME (r17233): a press while one is out sends nothing and gets that one's answer; `dead(on)` = its button, dead meanwhile */
export function oneSave(send, dead) {
  let out = null;
  return () => { if (!out) { out = send().finally(() => { out = null; dead(false); }); dead(true); } return out; };
}
/** the word a provider that cannot start wears beside its row (never a greyed control: its press says it too) */
export function fallbackNotReadyWords(code, t) {
  return code === 'vault-locked' ? t('The vault is locked — this key can take conversations once you unlock it')
    : code === 'no-key' ? t('This key\'s value is not stored yet — add it in the account dialog first')
    : code === 'unknown' ? t('VibeSpace does not find this key now (removed, or its list cannot be read) — it stays on this list until you uncheck it')
    : code === 'no-fit' ? t('This key no longer serves Claude Code — it stays on this list until you uncheck it') : null;
}
/** (r3908 (2)) the words of the list's lock, from the hub's ONE fact: the store's own words while it is held; after a torn lift the
 *  family's own sentence for a list that started empty (provider-roster, the wizard) and the way out — a restart reads it again */
export function fallbackLockWords({ unread = null, damaged = null } = {}, t) {
  if (unread) return String(unread);
  if (damaged) return t('The list of model providers was damaged, so it starts empty — VibeSpace kept the damaged bytes aside (their name is below). Add the providers again: each gets a new key; their old keys stay in the Vault window until you remove them there.') + ' ' + t('The pool\'s fallback providers stay as they are until VibeSpace restarts with the list it reads now.');
  return null;
}
/** B-87fd item (1), THE OWNER's SETTING (主开发 r5465 / r5472): its ONE radio row in «Members & placement…», beside «When every member is
 *  out» — the heading and both values are a person's words; «Go on, billed» stays the default (the built behaviour). A ChatGPT pool holds
 *  no member that bills this way: no row there. Under the values one plain line (r5491 (D): the choice is only about the moment every
 *  account's quota is used up), and in the help words the one sentence of what «bills» rests on (r5491 (C): the vendor's reading alone) */
export function billingRowHtml({ codex = false, billing = 'allow' } = {}, t, esc) {
  if (codex) return '';
  const never = billing === 'never';
  const head = t('When no account with quota left can take the work');
  return `<div class="pool-fb-section pool-bill-section"><div class="pool-fb-head">${esc(head)}</div>
    <div class="pool-place-row pool-bill-switch" role="radiogroup" aria-label="${esc(head)}">
      <label><input type="radio" name="pool-bill-mode" value="allow" ${never ? '' : 'checked'}> ${esc(t('Go on, billed (paid overage, or usage credits past their quota)'))}</label>
      <label><input type="radio" name="pool-bill-mode" value="never" ${never ? 'checked' : ''}> ${esc(t('Wait for a reset — only my own press spends'))}</label>
    </div>
    <div class="usage-note pool-bill-why">${esc(t("An account is used for its plan's quota like every other; this choice is only about what happens when every account's quota is used up."))}</div>
    <div class="usage-note pool-bill-note">${esc(never ? t('The pool never moves a conversation, or starts one, on an account that bills by itself: it waits at the wall and goes on at the reset. A pin, or a press of yours, still spends.') + ' ' + t('A paired device that cannot reach the hub keeps the list it last had, so a usage-credits account inside its quota there can go past its quota before the hub hands it a new list.') : t('When every account with quota left is out, the pool goes on with an account that bills — paid overage, or usage credits past their quota — and says so.'))} ${esc(t('An account counts as billing only when its usage reading says so (extra usage turned on, or in use); an account whose reading does not say is treated as an ordinary account, as it is today.'))}</div>
  </div>`;
}
/** B-4373 step 2 (主开发 r13915, the owner's decision of 2026-11-30): a MEMBER-BOUND pool's ONE radio row — «When a conversation reaches its
 *  limit»: «Ask me first» (the default — a card asks each time) or «Move without asking» (the pool moves it by itself, each move counted
 *  in the pool's hourly limit). A link pool draws no row (the hub refuses the field there by name). Under the values one plain line. PURE */
export function boundMoveRowHtml({ bound = false, boundMove = 'ask' } = {}, t, esc) {
  if (!bound) return '';
  const allow = boundMove === 'allow';
  const head = t('When a conversation reaches its limit');
  return `<div class="pool-fb-section pool-bound-section"><div class="pool-fb-head">${esc(head)}</div>
    <div class="pool-place-row pool-bound-switch" role="radiogroup" aria-label="${esc(head)}">
      <label><input type="radio" name="pool-bound-mode" value="ask" ${allow ? '' : 'checked'}> ${esc(t('Ask me first'))}</label>
      <label><input type="radio" name="pool-bound-mode" value="allow" ${allow ? 'checked' : ''}> ${esc(t('Move without asking'))}</label>
    </div>
    <div class="usage-note pool-bound-note">${esc(allow ? t('The pool moves a conversation by itself to another of its accounts with room, each move counted in the pool\'s hourly limit. With Auto-continue on, it goes on there by itself; otherwise nothing is sent until you type.') : t('A card in For you asks each time before a conversation moves to another of the pool\'s accounts.'))}</div>
  </div>`;
}
/** B-4373 unit C (主开发 r7362): WHICH PARTS «Members & placement…» DRAWS for a pool — `bound` is the hub's row (backend-caps
 *  memberBound, never the harness's name). A member-bound pool's dialog is its MEMBERS alone: no placement radio (nor its order and
 *  drag), no keys section, no per-member gather / pin item (the routes refuse them `member_bound`). The keys section's words and
 *  the paid-overage row follow the billing row's `apiKeys` (the dialog's `codex`, fallbackSectionHtml / billingRowHtml). PURE */
export function poolDialogParts({ bound = false } = {}) {
  return bound ? { placement: false, keys: false, memberActs: false } : { placement: true, keys: true, memberActs: true };
}
/** the section's HTML — the switch (its words say the BILL, r3316 (4)) and the list (r3316 (5)) */
export function fallbackSectionHtml({ codex = false, cross = 'never', picked = [], choices = [], unread = null, damaged = null, besideSwitch = '', besideList = '' } = {}, t, esc) {   // beside…: B-6f71, what is saved now (html)
  const head = `<div class="pool-fb-head">${esc(t('When every member is out: pay-as-you-go API keys'))}</div>`;   // (r3945 (2)) METERED keys, never «provider» alone (read as a vendor)
  if (codex) return `<div class="pool-fb-section">${head}<div class="usage-note">${esc(t('Pay-as-you-go API keys are for Claude pools — a ChatGPT pool waits for its own accounts.'))}</div></div>`;
  const allow = cross === 'allow';
  const bill = allow
    ? t('The pool moves a conversation to one of these keys by itself — it then continues there and is BILLED THERE, on that key\'s own bill at its vendor, not on this pool\'s subscriptions.')
    : t('The pool asks you in For you before a conversation moves to one of these keys (its use there is billed on that key\'s own bill at its vendor).');
  const rows = fallbackRowsInOrder(choices, picked).map((c) => {
    const on = picked.includes(c.id), why = c.ready ? null : fallbackNotReadyWords(c.notReady, t), what = fallbackWhatWords({ vendor: fallbackVendorOf(c, t), tail: c.tail });
    return `<label class="pool-fb-row" data-id="${esc(c.id)}"><input type="checkbox" class="pool-fb-cb" data-id="${esc(c.id)}" ${on ? 'checked' : ''} aria-label="${esc(c.name)}"> <span class="pool-fb-name">${esc(c.name)}</span>${what ? `<br><span class="pool-mem-sub pool-fb-what">${esc(what)}</span>` : ''}${why ? `<br><span class="pool-mem-sub pool-fb-why">${esc(why)}</span>` : ''}</label>`;
  }).join('');
  return `<div class="pool-fb-section">${head}
    <div class="pool-place-row pool-fb-switch" role="radiogroup" aria-label="${esc(t('When every member is out: pay-as-you-go API keys'))}">
      <label><input type="radio" name="pool-fb-mode" value="never" ${allow ? '' : 'checked'}> ${esc(t('Ask me first'))}</label>
      <label><input type="radio" name="pool-fb-mode" value="allow" ${allow ? 'checked' : ''}> ${esc(t('Move without asking'))}</label>
    </div>${besideSwitch}
    <div class="usage-note pool-fb-bill">${esc(bill)}</div>
    ${unread ? `<div class="usage-note pool-fb-unread">${esc(unread)}</div>` : ''}
    ${damaged ? `<div class="usage-note pool-fb-unread">${esc(fallbackLockWords({ damaged }, t))}</div><div class="usage-note pool-fb-copy"><code>${esc(String(damaged.copy || ''))}</code></div>` : ''}
    <div class="pool-fb-list">${rows || (unread || damaged ? '' : `<div class="empty-hint">${esc(t('No pay-as-you-go API key serves Claude yet — add one in the account dialog'))}</div>`)}</div>${besideList}
    <div class="usage-note pool-fb-bound">${esc(t('Each row is one API key you added, paid as you go: its vendor bills its use on that key\'s own bill — never on this pool\'s subscriptions. Used only when every member is out, top first: the first key that can take the conversation then. At most {n}.', { n: FALLBACK_MAX }))}</div>
  </div>`;
}
/** the pool row's fallback lines from the counts the list carries (r3316 (2)) → [{ text, back }] — `back`: the row's ONE press is offered */
export function fallbackStatusLines(status, t) {
  const out = [];
  for (const r of Array.isArray(status) ? status : []) {
    if (!r) continue;
    const name = r.label || r.provider;
    if (r.running > 0) out.push({ text: r.running === 1 ? t('1 conversation runs on {provider}', { provider: name }) : t('{n} conversations run on {provider}', { n: r.running, provider: name }), back: r.canReturn > 0 });
    if (r.waiting > 0) out.push({ text: t('{provider}: {n} waiting their turn', { provider: name, n: r.waiting }), back: false });
    // (r3338 (2)) the reasons a conversation stays — in words a person can act on, each count apart
    if (r.lapsed > 0) out.push({ text: t('{n} cannot come back yet: the pool\'s default member has lapsed', { n: r.lapsed }), back: false });
    if (r.familyUnknown > 0) out.push({ text: t('{n} cannot come back yet: VibeSpace cannot tell their first model\'s family', { n: r.familyUnknown }), back: false });
    if (r.noModel > 0) out.push({ text: t('{n} cannot come back by themselves: their first model is unknown', { n: r.noModel }), back: false });
  }
  return out;
}
export function fallbackRowHtml(a, t, esc) {
  const lines = fallbackStatusLines(a && a.fallbackStatus, t);
  if (!lines.length) return '';
  const back = lines.some((l) => l.back);
  // on lines of its own under the row (relogin-ask.js's rule): in the name's line the press stood outside every list narrower than about 700 px, and pushed the row sideways
  return `<div class="acct-row-ask acct-fb-line"><span class="acct-row-said">${lines.map((l) => esc(l.text)).join(' · ')}</span>${back ? `<span class="acct-row-presses"><button class="agent-btn acct-row-press pool-fb-back" data-pool="${esc(a.id)}">${esc(t('Move them back'))}</button></span>` : ''}</div>`;
}
export function hostKeyImported(accts, cliKey) {
  const tails = new Set((accts || []).map((a) => a && a.tail).filter((x) => typeof x === 'string' && x));
  return !!(cliKey && typeof cliKey.tail === 'string' && cliKey.tail && tails.has(cliKey.tail));
}
/** B-4373 unit C (主开发 r7362 (a)): how a member-bound pool behaves, in plain words from declared rows (the hub's caps
 *  `memberBound`, the descriptor's billing row's account word) — the create dialog's line under its name field, the add button's
 *  hover, the Members dialog's head. Never a rule about pooling. null for a pool that is not member-bound (its own words stand). */
export function boundPoolLine(backend) {
  if (!memberBound(backend)) return null;
  const b = billingRow(backend);
  return t('A new conversation starts on whichever of your {login} accounts has the most room; each conversation stays on the account it started on until it reaches a limit there.', { login: t(b.accountLogin || b.globalLogin) });
}
/** B-ae8c (主开发 r12025, the form of r11789): THE ACCOUNT's ID IN ITS OWN RENAME DIALOG — the journal names an account (and a pool) by
 *  its row's own id (src/accounts.js, the pool engine's journal word: a row's id prints as itself), so the dialog a person opens for that
 *  account shows it read-only with the product's copy control — the shared input dialog's `rows` (utils showInputDialog, lane
 *  lg-vault-file's B-ae8c: Session Properties' copy control) — never a taller row, a new column or a menu row. A row of no record (the
 *  logins' `__…__` rows) hands none. PURE → the dialog's rows: [{ label, value }] | [] */
export function accountIdRows(id) {
  const s = typeof id === 'string' ? id : '';
  return s && !s.startsWith('__') ? [{ label: t('ID'), value: s }] : [];
}
/** B-4373 unit C (主开发 r7362): a member-bound pool's ROW on an isolated-home roster. It has no current member (each conversation
 *  is bound to the real account its start picked), so the row never says «no target»: it says what the pool DOES, and its usage
 *  cell lists each member's own reading as that member's row draws it — each a cell the 8 s poll repaints by the member's own key.
 *  data-pooled: never one of the two rows closest to a reset (markSoonRows). PURE → the row's HTML */
export function boundPoolRowHtml(a, { isDef = false, usageOf = () => '', login = '' } = {}) {
  const { POOL, STAR_F, STAR_O, DOTS } = ROSTER_ICONS;
  const members = Array.isArray(a && a.memberOptions) ? a.memberOptions : [];
  const said = members.length ? t('starts each conversation on the account with the most room') : t('no account of the pool is signed in — it can start no conversation');
  const what = members.length ? escHtml(said) : `<span class="ob-warn">${escHtml(said)}</span>`;
  // 主开发 r10031 (the round's must): the members' readings go on THEIR OWN LINES under the name line (as an account's row puts its
  // usage under its name), never on the row's line beside its actions — there a long member name and a wide red reading pushed the
  // row's ⋯ (the only door to Members & placement…, Rename and Remove) out of the drawer. A member's name shrinks with an ellipsis
  // and keeps its title; the pool's sentence keeps its title too (r10031 R8)
  const uses = members.map((m) => `<span class="acct-pool-mem-use"><span class="acct-pool-mem-name" title="${escHtml(m.name || m.id)}">${escHtml(m.name || m.id)}</span><span class="acct-usage-cell" data-usage-src="home" data-usage-key="${escHtml(m.id)}">${usageOf(m.id)}</span></span>`).join('');
  return `<div class="acct-key-row${isDef ? ' is-default' : ''}" data-id="${escHtml(a.id)}" data-pooled="1">
        <span class="acct-type-icon" title="${escHtml(t('Pooled account — each conversation starts on one of your {login} accounts and stays on it until it reaches a limit there', { login }))}">${POOL}</span>
        <span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name" title="${escHtml(a.name)}">${escHtml(a.name)}</span><span class="acct-key-tail" title="${escHtml(said)}">${what}</span></span>${uses ? `<span class="acct-key-extra acct-pool-members">${uses}</span>` : ''}</span>
        <span class="acct-key-actions">
          <button class="acct-icon acct-def ${isDef ? 'on' : ''}" title="${isDef ? t('Default for new sessions — click to clear') : t('Set as default for new sessions')}">${isDef ? STAR_F : STAR_O}</button>
          <button class="acct-icon acct-menu" title="${t('More actions')}">${DOTS}</button>
        </span></div>`;
}
export const rosterSort = (a, b) => acctTypeRank(a) - acctTypeRank(b) || String(a.name || '').localeCompare(String(b.name || ''));
// Roster row icons (SVG only, never emoji) — shared by both rosters so a
// pooled account draws the SAME overlapping-circles glyph whatever its
// backend (a pool is NOT a login: the crown/key misread as one, real report).
// Each glyph carries its OWN size (lane lapsed-chip-size, 2026-10-09: the lapsed
// chip's clock sat in a wrapper no CSS sized and drew column-wide — the third
// unsized roster SVG after 2.369.13). A container rule (.acct-login-chip svg
// 10 px) still wins over the attributes; an unstyled wrapper gets 14 px, never
// the row. scripts/test-login-expiry.mjs censuses every use site.
const rosterSvg = (d, sw = 1.4) => `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ROSTER_ICONS = Object.freeze({
  CROWN: rosterSvg('<path d="M2.5 12.5h11M3 12.5L2 4.5l3.2 2.6L8 3l2.8 4.1L14 4.5l-1 8z"/>'),
  GLOBE: rosterSvg('<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c-2 2-2 10 0 12M8 2c2 2 2 10 0 12"/>'),
  KEY: rosterSvg('<circle cx="5" cy="9" r="2.6"/><path d="M7.4 8.2 14 3M11.5 5.2l1.6 1.6M13 3.7l1.6 1.6"/>', 1.5),
  POOL: rosterSvg('<circle cx="5.4" cy="6.2" r="3"/><circle cx="10.6" cy="6.2" r="3"/><circle cx="8" cy="10.6" r="3"/>', 1.3),
  STAR_F: rosterSvg('<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .8 4.3L8 11.6 4.1 13.6l.8-4.3-3.1-3 4.3-.6z" fill="currentColor"/>'),
  STAR_O: rosterSvg('<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .8 4.3L8 11.6 4.1 13.6l.8-4.3-3.1-3 4.3-.6z"/>'),
  DOTS: rosterSvg('<circle cx="3" cy="8" r="1.3" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.3" fill="currentColor" stroke="none"/><circle cx="13" cy="8" r="1.3" fill="currentColor" stroke="none"/>'),
  // Login-session expiry (2026-09-07): a clock, because the fact is a
  // DEADLINE, not a permission problem (SVG only — never emoji).
  CLOCK: rosterSvg('<circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.4 1.6"/>'),
});

// ── Login-session expiry chip (2026-09-07) ───────────────────────────────
// The server hands every subscription row `loginState` = the PURE reading of
// its credential file (src/login-expiry.js): {state, refreshExpiresAt,
// msLeft}. NOTE the same-spelling trap: the /relogin(-finalize) routes return
// a STRING `loginState` meaning "how the login TERMINAL went" ('error') —
// this one is an OBJECT about the login's LIFETIME. Different objects,
// different types; never join them.
// A pool's row carries its members' WORST state plus `worstName`/`worstId`,
// because a pool has no login of its own.
const loginLeftText = (ms) => {
  const v = Math.max(0, Number(ms) || 0);
  if (v < 90 * 60e3) return t('{n} min', { n: Math.max(1, Math.round(v / 60e3)) });
  if (v < 36 * 3600e3) return t('{n} h', { n: Math.round(v / 3600e3) });
  return t('{n} d', { n: Math.round(v / 86400e3) });
};
// Short date + short time (no seconds): the chip sits on the row's one extras
// line, and a second-precision timestamp is noise for a deadline the user acts
// on in hours. Locale-formatted — the device decides, like every other time here.
const loginWhenText = (ms) => when(ms, { full: true, words: true });   // every use is inside a sentence: the words form («2026年11月12日 19:27»)
/** Why a member's long-lived token is NOT in its folder (lane pool-oat-materialize) —
 *  what to do, in words; '' when there is no refusal to name. */
function oatFileRefusedText(reason, code = '', { choose = true } = {}) {
  if (reason === 'cli-unmeasured') return t('this Claude Code version is not cleared on this machine yet'); // lane cli-self-measure: never «not measured»
  // lane oat-add-door: never «re-login» — the guided door; «or choose it» only where this hub offers way ② (acceptance r1)
  if (reason === 'no-scopes') return choose ? t('the subscription type is missing — sign in once, or choose it') : t('the subscription type is missing — sign in once');
  if (reason === 'write-failed') return code === 'symlink' ? t('the credential file is a symlink — nothing written') : t('could not write it to the account folder');
  // pool-oat-materialize verify r1: a READ that failed (F2), a symlinked folder (F8), a token that no longer decrypts (F4)
  if (reason === 'read-failed') return t('could not read the account folder ({code})', { code: escHtml(code || '?') });
  if (reason === 'dir-symlink') return t('the account folder is a symlink — nothing written');
  if (reason === 'oat-unreadable') return t('the long-lived token can’t be decrypted — mint it again');
  // the KEY FILE is why (lane oat-census-closure, O1): restore it / it will be read again — never a new key, never a re-mint
  if (reason === 'key-missing') return t('the key file is missing — restore it from a backup');
  if (reason === 'key-unreadable' && code === 'vault_locked') return t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)'); // lane vault-e2e-password: the taskbar's lock chip is the door
  if (reason === 'key-unreadable' && code === 'another_key') return t('the key file holds another key — restore the right one from a backup');
  if (reason === 'key-unreadable') return t('the key file could not be read ({code}) — nothing was replaced', { code: escHtml(code || '?') });
  return '';
}
/** The chip, or '' when there is nothing worth saying (ok / unknown — an
 *  unreadable deadline is ignorance and must never be dressed as a warning).
 *  `local` = the "This machine" roster; a host section only ever shows the
 *  DEAD state (the same rule oatTag uses: an expiry warning about this
 *  machine's creds dir would be noise while looking at a host). */
export function loginExpiryChipHtml(a, { local = true } = {}) {
  if (a && a.reloginAsk) return '';   // a row that asks offers no sign-in press beside its question (row B-87fd identity unit 3, r2734)
  // THE ROW THE POOL AND A START REFUSE (B-f892, 主开发 r18394): the newest sign-in in its folder is another account's, or nobody could tell whose.
  // Said in the pool's own words, in place of how long that sign-in lasts: it is not known to be this account's. Red where only the person can end it
  if (a && a.leaving && local) return ` <span class="acct-blocked-hint acct-login-chip${a.leaving === 'unproven' ? ' acct-login-refused' : ''}" role="button" tabindex="0" data-relogin="${escHtml(a.id)}">${UI_ICONS.alert}<span>${escHtml(noticeWords({ i18n: unplaceableSaid({ code: 'leaving', how: a.leaving }) }, t))}</span></span>`;
  // …AND ONE WHOSE SIGN-IN THE VENDOR REFUSED IN A TURN (row B-8764): the pool's own words, red, for only the person can end it; the press is the sign-in's
  if (a && a.signInRefused && local) return ` <span class="acct-blocked-hint acct-login-chip acct-login-refused" role="button" tabindex="0" data-relogin="${escHtml(a.id)}" title="${escHtml(t('Refused {when}. A new sign-in here brings it back at once.', { when: loginWhenText(a.signInRefused.at) }))}">${UI_ICONS.alert}<span>${escHtml(noticeWords({ i18n: unplaceableSaid({ code: 'signin-refused' }) }, t))}</span></span>`;
  const ls = a && a.loginState;
  if (!ls || typeof ls !== 'object') return '';
  // OAT-ONLY (2026-10-13, owner: "都绑定长期token了，怎么还提示过期"): the OAuth login ended but the
  // row's long-lived token is valid — sessions keep running, only the quota ⟳ needs a re-login.
  // WARNING colour (the class default), never the dead red; same re-login door. In its last day
  // the chip counts the TOKEN down (the oat chip beside it says re-mint).
  // ONE WORD (2026-10-14, owner: "这些提示有些多余，直接说仅长期 token 就行了"): the label is 「仅长期 token」 —
  // the ident line and the healthy green token tag stop repeating it (oatOnlyChipShown); the tooltip
  // keeps the whole sentence (login ended / token valid until / only ⟳ needs a re-login).
  if (ls.state === 'oat-only') {
    if (!local) return ''; // a host section shows the DEAD state only (and the token rides to hosts)
    const near = local && typeof ls.msLeft === 'number' && ls.msLeft < 24 * 3600e3;
    // …and its tooltip ENDS with why the reading ages (lane auto-cli-oat-unprobeable): never probed, refreshed by use —
    // after the facts the owner ruled lead the hover (2026-10-15: where the token sits, which CLI verified it)
    const pn = /^unprobeable:(oat-no-profile|cli-unmeasured|oat-not-in-folder|oat-folder-no-panel)$/.test(String(a.probeEligibility || '')) ? acctProbeNote(a) : null;
    const tail = pn ? ' · ' + escHtml(pn.text) : '';
    // THE TOKEN IN THE FOLDER (lane pool-oat-materialize): a member with no usable login whose
    // long-lived token was written into its credential file — pooled sessions spend it too. A POOL
    // row whose worst member is such a slot has nothing to warn about until the token's last day.
    if (ls.oatFile || ls.worstId) {
      if (ls.worstId && !near) return '';
      const who = ls.worstName ? escHtml(ls.worstName) + ': ' : '';
      const cli = escHtml((a.oatFile && a.oatFile.cli) || ls.oatFileCli || '');
      // HELD (verify r1 F5): the hub's CLI moved to an unmeasured version — the file stays for the sessions
      // already on it, the pool places nothing new here
      const held = !ls.worstId && a.oatFile && a.oatFile.state === 'held';
      // A NOUN (2026-10-15, owner: "哪有人在这种提示的地方写这么长的废话的，就写长期token不就行了？"): the chip says
      // 「长期 token」 (HELD too); where the token sits and which CLI verified it lead the hover — HELD's hover names its
      // CLI as unmeasured (a held file's cli is the hub's NEW version — never "verified")
      const label = near ? t('long-lived token ends in {left}', { left: escHtml(loginLeftText(ls.msLeft)) })
        : t('Long-lived token');
      const date = escHtml(loginWhenText(ls.oatValidUntil));
      // lane cli-self-measure: the hub checks a new Claude Code itself — the hover follows its state (never «not measured»)
      const lst = held && a.oatFile.local && a.oatFile.local.state;
      const title = !held ? null
        : lst === 'checking' ? t('Written to this account’s folder. Claude Code {cli} is new on this machine and VibeSpace is checking it (about {typ} min): running sessions continue, new ones are placed here once it passes. The long-lived token is valid until {date}.', { date, cli, typ: String(a.oatFile.local.typicalMin || 5) })
        : lst === 'fail' ? t('Written to this account’s folder, but Claude Code {cli} uses long-lived tokens differently: running sessions continue, no new ones are placed here — For you says what differed and what to do. The long-lived token is valid until {date}.', { date, cli })
        : lst === 'cannot-run' || lst === 'aborted' ? t('Written to this account’s folder, but VibeSpace could not check Claude Code {cli} on this machine: running sessions continue, no new ones are placed here — For you says why and has Check again. The long-lived token is valid until {date}.', { date, cli })
        : t('Written to this account’s folder, but Claude Code {cli} is not in this VibeSpace’s records yet: running sessions continue, no new ones are placed here. The long-lived token is valid until {date}; only the quota refresh (⟳) needs you to sign in.', { date, cli });
      // A QUIET STATE IS A MARK (lane oat-chip-icon, 2026-11-12, owner: «让这个长期 token 不要占据备注的空间，变成一个小
      // icon 或者放到别处。»): a token in the folder, verified, not in its last day, not held, asks nothing of the person — the
      // chip is its clock alone (its noun is the screen reader's name, its sentence the hover, its door the same), and the note
      // behind it gets the line. Words stay where they are news: the last day, HELD, a pool member's name (below)
      // THE PERSON'S «先不选» (lane oat-add-door): a token written with the mint's scopes and NO type runs on the CLI's default
      // model for a typeless login (Sonnet, measured on 2.1.321) — news the row says, with the guided door (choose, or sign in)
      const typeless = !ls.worstId && !held && !!(a.oatShape && a.oatShape.typeless);
      if (typeless && !near) return ` <span class="acct-blocked-hint acct-login-chip acct-login-oat" role="button" tabindex="0" data-relogin="${escHtml(a.id)}" data-oat-shape="${escHtml(a.id)}" title="${escHtml(t('No subscription type was chosen for this long-lived token, so Claude Code uses its default model (Sonnet) when no model is picked. Choose the type, or sign in once and the sign-in states it.'))}${tail}">${ROSTER_ICONS.CLOCK}${escHtml(t('no subscription type — Sonnet by default'))}</span>`;
      const quiet = !near && !held;
      const titleOk = held ? title
        : t('Written to this account’s folder; CLI {cli} verified. No usable OAuth login here, so pooled sessions run on this long-lived token too (valid until {date}). It never refreshes; only the quota refresh (⟳) needs you to sign in.', { date, cli });
      const endTail = near && oatCountdownCase(a) ? ' · ' + oatCountdownTitle(a) : '';   // the countdown tag's hover, said once (r2)
      if (quiet) return ` <span class="acct-blocked-hint acct-login-chip acct-login-oat acct-login-quiet" role="button" tabindex="0" data-relogin="${escHtml(ls.worstId || a.id)}" aria-label="${escHtml(label)}" title="${titleOk}${tail}">${ROSTER_ICONS.CLOCK}</span>`;
      return ` <span class="acct-blocked-hint acct-login-chip acct-login-oat" role="button" tabindex="0" data-relogin="${escHtml(ls.worstId || a.id)}" title="${titleOk}${tail}${endTail}">${ROSTER_ICONS.CLOCK}${who}${label}</span>`;
    }
    // a token NOT in the folder: the ONE word (.268), and the refusal that kept it out (pool-oat-materialize) beside it
    const refused = a.oatFile && a.oatFile.state === 'refused' ? oatFileRefusedText(a.oatFile.reason, a.oatFile.code, { choose: a.oatChoose !== false }) : '';
    const label = near ? t('long-lived token only · ends in {left}', { left: escHtml(loginLeftText(ls.msLeft)) })
      : t('long-lived token only');
    const title = t('This account’s OAuth login ended {when}; sessions keep running on its long-lived token (valid until {date}); only the quota refresh (⟳) needs you to sign in again.', { when: escHtml(loginWhenText(ls.refreshExpiresAt)), date: escHtml(loginWhenText(ls.oatValidUntil)) });
    // …and «long-lived token only» is quiet too (lane oat-chip-icon, law 3): nothing to do now — the account's own sessions
    // run on the token, only ⟳ needs a sign-in, which its hover says; its last day and a refusal keep their words
    if (!near && !refused) return ` <span class="acct-blocked-hint acct-login-chip acct-login-oat acct-login-quiet" role="button" tabindex="0" data-relogin="${escHtml(a.id)}" aria-label="${escHtml(label)}" title="${title}${tail}">${ROSTER_ICONS.CLOCK}</span>`;
    const endTail = near && oatCountdownCase(a) ? ' · ' + oatCountdownTitle(a) : '';   // the countdown tag's hover, said once (r2)
    // lane oat-add-door: a token the CLI cannot be handed for want of its subscription type opens the GUIDED DOOR (sign in once, or
    // choose it) — never the re-login alone
    const shapeDoor = a.oatFile && a.oatFile.state === 'refused' && a.oatFile.reason === 'no-scopes' ? ` data-oat-shape="${escHtml(a.id)}"` : '';
    return ` <span class="acct-blocked-hint acct-login-chip acct-login-oat" role="button" tabindex="0" data-relogin="${escHtml(a.id)}"${shapeDoor} title="${title}${tail}${endTail}">${ROSTER_ICONS.CLOCK}${label}${refused ? ' · ' + refused : ''}</span>`;
  }
  const dead = ls.state === 'expired' || ls.state === 'logged-out';
  if (!dead && !(local && ls.state === 'expiring')) return '';
  const target = ls.worstId || a.id;           // pool ⇒ the member that earned the state
  const who = ls.worstName ? escHtml(ls.worstName) + ': ' : '';
  const when = loginWhenText(ls.refreshExpiresAt);
  const label = ls.state === 'logged-out' ? t('login signed out — re-login')
    : ls.state === 'expired' ? t('login expired {when} — re-login', { when: escHtml(when) })
    : t('login expires in {left}', { left: escHtml(loginLeftText(ls.msLeft)) });
  // a POOL row whose dead member holds a valid long-lived token: the token runs that member's OWN
  // sessions, but a pooled session reads the login file — say why the token does not help here
  const poolOat = !!(ls.worstName && ls.worstOatValidUntil);
  const poolRefused = poolOat ? oatFileRefusedText(ls.worstOatFileRefused, '', { choose: ls.oatChoose !== false }) : '';
  const poolOatNote = poolOat ? ' · ' + t('the pool can’t use its long-lived token') + (poolRefused ? ' · ' + poolRefused : '') : '';
  const title = poolOat
    ? t('{name}’s OAuth login ended. Its long-lived token (valid until {date}) keeps its own sessions running, but a pooled session reads the login file, so this pool cannot use the token — re-login to bring it back. Click to re-login.', { name: escHtml(ls.worstName), date: escHtml(loginWhenText(ls.worstOatValidUntil)) })
    : ls.state === 'logged-out'
    ? t('This account’s login session ran out and the CLI cleared its tokens — every session on it fails until you sign in again. Click to re-login.')
    : ls.state === 'expired'
    ? t('This account’s login session ended {when}. Refreshing the access token does NOT extend it, so the CLI can no longer authenticate — every session on this account fails. Click to re-login.', { when: escHtml(when) })
    : t('This account’s login session ends {when} — that deadline does NOT move when the access token refreshes. Re-login before then or sessions on it will start failing. Click to re-login.', { when: escHtml(when) });
  return ` <span class="acct-blocked-hint acct-login-chip" role="button" tabindex="0" data-relogin="${escHtml(target)}"`
    + `${dead ? ' style="color:var(--red,#e55)"' : ''} title="${title}">${ROSTER_ICONS.CLOCK}${who}${label}${poolOatNote}</span>`;
}

/** The row's extras line (2.369.212, owner: "这个登陆过期提示会被备注抢占位置导致看不到"):
 *  ordered by what can stop a session. The login chip, then a long-lived-token
 *  WARNING (expired / ≤ 30 d) come first and stay WHOLE (a warning with a button
 *  is whole or it is not there; .acct-key-extra > .acct-blocked-hint never
 *  shrinks and wraps inside itself only when the row is narrower than it). The
 *  rest — provenance, a healthy token, the note LAST — shares ONE ellipsis box
 *  (.acct-extra-soft), so the clip always eats the note first, then provenance;
 *  the note's whole text stays in its title and ⋯ → Account note. */
/** A LAPSED SUBSCRIPTION's chip (2026-10-08): "subscription inactive since {when} · Re-check" on the member's own
 *  row. The pool already skips it and keeps its membership; Re-check runs the human-gated ⟳ for this one account
 *  (POST /api/usage/refresh) — the panel's answer is the evidence that re-admits it. Nothing to re-add. */
export function serveLapsedChipHtml(a, { mode = 'manual', pooled = true } = {}) {
  const s = a && a.serve;
  if (!s || typeof s !== 'object' || s.state !== 'lapsed') return '';
  const when = loginWhenText(s.since);
  // said as it is (verify r1 ⑧, r2 ②③): by the account's facts (a pool lists it, or none does) and by the instance's
  // usage-refresh setting — only 'auto-cli' asks by itself, 'manual' needs the person's Re-check, and under 'off' the
  // ⟳ route refuses (403), so the chip names the setting and offers NO Re-check verb
  const why = escHtml(s.why || '');
  const head = pooled
    ? t('This account’s subscription no longer serves ({why}). The pool skips it and keeps its membership, note and readings.', { why })
    : t('This account’s subscription no longer serves ({why}); its conversations fail until it answers again.', { why });
  const tail = mode === 'off' ? t('Usage refresh is off — click to turn it on, or run a turn on it directly.')
    : mode === 'auto-cli' ? t('It rejoins by itself once it answers again (checked about hourly). Click to check now.')
    : t('Nothing asks it by itself under the current usage-refresh setting — after renewing, click to check it now.');
  const label = `${ROSTER_ICONS.CLOCK}${t('subscription inactive since {when}', { when: escHtml(when) })}`;
  // lane ui-needs-a-button pick 5: under 'off' the chip is the SETTING's door (the ⟳ route refuses — no Re-check verb); the verifier's
  // list (picks 3–6): its words say that act («· Turn on usage refresh…», as the other chip says «· Re-check»), never only its title
  if (mode === 'off') return ` <span class="acct-blocked-hint acct-serve-chip-off" role="button" tabindex="0" data-serve-setting="accounts.onDemandQuotaRefresh" style="color:var(--red,#e55)" title="${head} ${tail}">${label} · ${escHtml(t('Turn on usage refresh…'))}</span>`;
  return ` <span class="acct-blocked-hint acct-serve-chip" role="button" tabindex="0" data-serve-recheck="${escHtml(a.id)}" style="color:var(--red,#e55)"`
    + ` title="${head} ${tail}">${label} · ${escHtml(t('Re-check'))}</span>`;
}

/** The login chip is role=button: Enter/Space must do what a click does. One handler for every roster that draws it */
const loginChipKeys = (e) => { const c = (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.acct-login-chip'); if (c) { e.preventDefault(); c.click(); } };

export function acctExtrasHtml({ login = '', oat = '', oatWarn = false, prov = '', note = '' } = {}) {
  const hard = login + (oatWarn ? oat : '');
  let soft = prov + (oatWarn ? '' : oat) + note;
  // A SEPARATOR STANDS BETWEEN WORDS (lane oat-chip-icon r2): when nothing WORDED precedes the soft box on its line — no chip,
  // or a quiet chip that is its clock alone — its first part starts at once, without its «·» (the line's gap is enough)
  if (soft && !hard.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, '').trim()) soft = soft.replace(/^(\s*<span\b[^>]*>)\s*[·・]\s*/, '$1');
  if (!hard && !soft) return '';
  return `<span class="acct-key-extra">${hard}${soft ? `<span class="acct-extra-soft">${soft}</span>` : ''}</span>`;
}

/** Does this row's login chip already say 「仅长期 token」 (loginExpiryChipHtml's oat-only branch —
 *  local roster only)? Then the row says it ONCE (2026-10-14, owner: "这里为啥没有仅长期 token 的提示了" /
 *  "直接说仅长期 token 就行了"): the ident line never repeats the word and the healthy green token tag
 *  folds into it. An expired login still parses loggedIn, so this reads the chip's state, never loggedIn. */
export const oatOnlyChipShown = (a, { local = true } = {}) => !!(local && a && a.loginState && a.loginState.state === 'oat-only');

/** What the row says about its QUOTA PROBE (lane auto-cli-oat-unprobeable, 2026-10-22, the owner: «为什么现在开始出现很多
 *  长时间没刷新过用量信息的账户 因为一直没用到过吗？»): `{text, at}` for the age chip's tooltip, or null. An oat-only row the probe
 *  cannot prove (the row's `probeEligibility`, the verdict the auto-cli loop and the probe door read — src/auto-cli-model.js)
 *  is never asked, so its reading refreshes only when a session uses it — said WITH the fact that failed (no profile scope /
 *  an unmeasured claude CLI / the token not in its folder), while the age stays (it is a fact); an oat-only row that IS
 *  probeable says nothing new; a probeable row whose last probe failed says why (`probe.why`, scrubbed by the hub), until a
 *  reading newer than that failure lands (`at`). No new control: the oat-only chip beside it is the 「登录…」 door. */
export function acctProbeNote(a) {
  if (!a || typeof a !== 'object') return null;
  const el = a.probeEligibility;
  if (el === 'unprobeable:oat-no-profile') return { text: t('Long-lived token only, without the profile scope: can’t be probed — refreshes when a session uses it'), at: 0 };
  if (el === 'unprobeable:cli-unmeasured') return { text: t('Long-lived token only, and Claude Code {cli} isn’t cleared for it on this machine yet: can’t be probed — refreshes when a session uses it', { cli: String((a.oatCli && a.oatCli.cli) || '?') }), at: 0 };
  if (el === 'unprobeable:oat-not-in-folder') return { text: t('Long-lived token only, not in its folder: can’t be probed — refreshes when a session uses it'), at: 0 };
  // lane pool-silent-members R3: the token IS in its folder, but the panel prints no quota line for it (measured 10-26 → 10-28)
  if (el === 'unprobeable:oat-folder-no-panel') return { text: t('Long-lived token in its folder: claude {cli} prints no quota lines for it — refreshes when a session uses it', { cli: String((a.oatCli && a.oatCli.cli) || '?') }), at: 0 };
  const p = a.probe;
  // 主开发 r18193 (5): no failure, and not «read» — and no word that Anthropic gave nothing where nobody can say it
  if (p && p.old && Number(p.at) > 0) return { text: p.old === 'known' ? t('The last read brought no new figure: Claude Code answered with one it already had.') : t('The last read brought no figure that is certainly new.'), at: Number(p.at) };
  if (a.probeEligibility === 'probeable' && p && p.ok === false && p.why) return { text: t('Last probe failed: {why}', { why: String(p.why) }), at: Number(p.at) || 0 };
  return null;
}
/** The note stamped on a usage cell (`data-probe-note` / `data-probe-at`) — what the poll's repaint hands back. */
const probeNoteOfCell = (ds) => (ds && ds.probeNote ? { text: ds.probeNote, at: Number(ds.probeAt) || 0 } : null);
const probeNoteAttrs = (n) => (n && n.text ? ` data-probe-note="${escHtml(n.text)}" data-probe-at="${Number(n.at) || 0}"` : '');

/** A subscription row's ident (the tail beside the name). `email` = the best-known address,
 *  `hostTag` = the "· logged in on {host}" tag ('' when no machine holds its login). */
/** A plan in the row's words (lane oat-add-door, acceptance r1 item 5): the table's CURRENT name («Ultra (formerly Max 20x)» —
 *  never «max», now the other plan's name), a value no row names by the CLI's own id, '' when nothing is stated */
export function planWordsOf(shape) {
  const n = shapeName(shape);
  return !n ? '' : n.formerly ? t('{name} (formerly {old})', { name: n.name, old: n.formerly }) : n.name;
}
/** B-360d (主开发 r1217): a row whose sign-in facts are not read yet — the hub reads them OFF its loop — or could not be read (a
 *  share that did not answer: the reason by name) — never «not logged in»; '' when they are read */
export const signinUnread = (a) => !!(a && a.facts && a.facts.state !== 'read');
export function factsWordsHtml(a) {
  if (!signinUnread(a)) return '';
  const f = a.facts;
  if (f.state === 'unreadable') {
    const why = f.reason === 'timeout' ? t('the share did not answer in time') : f.reason === 'no-reader' ? t('no file reader on this hub') : String(f.reason || '');
    return `<span class="ob-warn">${escHtml(why ? t('sign-in could not be read ({why})', { why }) : t('sign-in could not be read'))}</span>`;
  }
  return `<span class="acct-linked-hint">${escHtml(t('sign-in not read yet'))}</span>`;
}
/** B-360d: a same-account fold that could not compare rows (their sign-in could not be read in time) is SAID, never silent — the
 *  finish's answer names the login just made; a host's accounts answer (its view, its login poll: nobody may have just signed in)
 *  says only what may be (round wge361035's small, 主开发 r2297); '' when every row it compares was read */
export function foldUnjudgedWords(list, { host = false } = {}) {
  if (!Array.isArray(list) || !list.length) return '';
  const names = list.map((x) => x.name || x.id).join(', ');
  return host ? t('Could not compare with {names} — their sign-in could not be read; two rows may name one account', { names })
    : t('Could not compare with {names} — their sign-in could not be read; if this login is one of them, two rows now name one account', { names });
}
/** …and an account that was added beside a row of the same address, and is not that row's or may not be (`foldApart`, .469: one address may stand in two organizations), says why there are two now: '' where there is none */
export function foldApartWords(list) {
  const named = (why) => (Array.isArray(list) ? list : []).filter((x) => x && (x.why === 'different') === (why === 'different')).map((x) => x.name || x.id).join(', '), two = named('different'), open = named('unknown');
  return [two && t('{names}: the same address in another organization, so it is another account and stays a row of its own.', { names: two }),
    open && t('{names}: the same address, but VibeSpace cannot tell whether it is the same account, so both rows stay. If it is, remove one of them.', { names: open })].filter(Boolean).join(' ');
}
// a host's accounts answer is read at every render of its view and every login poll: its words are said once a change (B-360d
// follow, 主开发 r1574) — host → the words last said; an answer with every row compared forgets them
const _hostFoldSaid = new Map();
export function sayHostFoldUnjudged(hostId, r) {
  const said = foldUnjudgedWords(r && r.foldUnjudged, { host: true });   // not `words`: test-plain-words reads a file's first `const words = …(` as a dialog's builder
  if (!said) { _hostFoldSaid.delete(hostId); return; }
  if (_hostFoldSaid.get(hostId) === said) return;
  _hostFoldSaid.set(hostId, said); showToast(said, { duration: 10000 });
}
const markTryAnswering = new Set();   // the owner's ruling of 2026-12-03: the rows whose mark-try press is out (one press at a time)
export function subIdentHtml(a, { email = '', hostSub = false, hostTag = '', local = true } = {}) {
  if (a && a.reloginAsk && local) return escHtml(a.reloginAsk.typed || (a.reloginAsk.was && a.reloginAsk.was.address) || email) + (hostTag ? ` ${hostTag}` : '');   // whose row it is, as known; the question and its presses stand under the row (relogin-ask.js), never in this cut line
  if (signinUnread(a)) return factsWordsHtml(a) + (hostTag ? ` ${hostTag}` : '');   // B-360d: no claim until read
  // A ROW WHOSE FILE IS ITS LONG-LIVED TOKEN never signed in (acceptance r1 item 5): never «logged in» — its address and the
  // plan its stated shape names (a sign-in's or the person's), by the table's names
  const tokenFile = !!(a.loggedIn && a.loginState && a.loginState.oatFile);
  // …and a choice a sign-in REPLACED is said on the row itself for its 7 days (acceptance r1) — not only inside the guide
  const rp = a.oatShapeReplaced ? planWordsOf(a.oatShapeReplaced) : '';
  const replaced = a.oatShapeReplaced ? ` <span class="acct-linked-hint">${escHtml(rp ? t('a sign-in replaced your choice ({was})', { was: rp }) : t('a sign-in replaced your choice'))}</span>` : '';
  if (tokenFile) { const p = planWordsOf(a.oatShape && !a.oatShape.typeless ? a.oatShape : null); return escHtml(email + (p ? (email ? ' · ' : '') + p : '')) + replaced; }
  const plan = a.subscriptionType ? planWordsOf({ subscriptionType: a.subscriptionType, rateLimitTier: a.rateLimitTier || null }) : '';
  return a.loggedIn ? (escHtml(email + (plan ? (email ? ' · ' : '') + plan : '')) || t('logged in')) + replaced
    // Host-held login + empty LOCAL dir: "not logged in" (which is
    // about the local dir) next to "logged in on {host}" read as a
    // contradiction (real report) — the host tag carries the state.
    : hostSub ? escHtml(email)
    : hostTag ? `${escHtml(email)}${email ? ' ' : ''}${hostTag}`
    // a token row is never "not logged in"; when the chip says 「仅长期 token」 the ident is the e-mail or nothing
    : a.oat ? (oatOnlyChipShown(a, { local }) ? escHtml(email) : `${escHtml(email)}${email ? ' ' : ''}<span class="acct-linked-hint">${t('long-lived token only')}</span>`)
    : `<span class="ob-warn">${t('not logged in')}</span>`;
}

/** The identity post-check said this row's token is ANOTHER account's (lane oat-identity-postcheck, B-3102 (b)). */
export const oatForeign = (a) => !!(a && a.oat && a.oatIdentity === 'mismatch');
/** …the press beside what the check says or asks (2.369.468): both are answered in the account's long-lived token dialog, which only the ⋯ menu opened — the words asked, and named it in a tooltip */
const oatDoorHtml = (a) => ` <button type="button" class="agent-btn acct-row-press acct-oat-door" data-oat-door="${escHtml(a.id)}" title="${escHtml(t('Open this account’s long-lived token'))}">${escHtml(t('Long-lived token…'))}</button>`;
const oatForeignTitle = (a) => t('Its first usage reading carried another account’s weekly window, so it bills that account, not this one. Conversations already running on it continue; pools place nothing new on it. Fix it in «Long-lived token (active)…».')
  + (a.oatIdentityOther ? ' ' + t('Its usage matches {other}.', { other: a.oatIdentityOther }) : '');
/** The identity check ASKED the owner (lane oat-identity-fix, verify r1 F4 / F6): 'hint' — the row has no window of its
 *  own and the token's reading carried another row's; 'anchor' — the row's window moved by the token's own readings;
 *  'lost' — (fix r3) the row's window can no longer say whose it is: 「身份未验证」 with the one anchor ask.
 *  None is a mark: the pool keeps using the token until the owner answers. */
export const oatIdentityAsk = (a) => !!(a && a.oat && (a.oatIdentity === 'hint' || a.oatIdentity === 'anchor' || a.oatIdentity === 'lost'));
/** F8: armed for over a day and no reading has judged it — said on the row, never filed */
export const oatUnverified = (a) => !!(a && a.oat && a.oatIdentity === 'unverified');
/** fix r3 (verify r3 F-R1): a conversation whose road is unknown read the token — it judged nothing; its next start records
 *  the road. Said on the row, never filed. */
export const oatUnknownRoad = (a) => !!(a && a.oat && a.oatIdentity === 'unknown-road');
const oatUnknownRoadWords = () => t('This conversation’s token road is unknown — it takes no part in the identity check');
const oatUnknownRoadTitle = () => t('A conversation restored after a restart from a record older than this version cannot say whether it runs on this long-lived token or on the sign-in, so its usage readings never judge the token. Its next start (a resume or a new conversation) records the road.');
const oatAskWords = (a) => (a.oatIdentity === 'hint'
  ? t('This long-lived token looks like {other}’s — confirm or re-bind it', { other: a.oatIdentityOther || '?' })
  : a.oatIdentity === 'lost'
  ? t('Identity unverified — the usage window can no longer say whose this token is: confirm or re-bind it')
  : t('Its usage window moved away from the one this token was confirmed with — confirm or re-bind it'));
const oatAskTitle = (a) => (a.oatIdentity === 'hint'
  ? t('This row has no usage window of its own, and the token’s first reading carried {other}’s weekly window. Two accounts can share a reset hour by chance, so nothing was marked and pools keep using it. Answer in «Long-lived token (active)…».', { other: a.oatIdentityOther || '?' })
  : a.oatIdentity === 'lost'
  ? t('This row’s usage window was last written by a step that could not tell this account’s sign-in from its long-lived token, so nothing proves whose the token is. Nothing was marked and pools keep using it. Answer in «Long-lived token (active)…».')
  : t('The account’s usage window moved by this token’s own readings, so the move cannot vouch for the token. Nothing was marked and pools keep using it. Answer in «Long-lived token (active)…».'));

/** Long-lived token state: quiet while healthy, amber under 30 days,
 *  red once expired (a 401 on an expired oat has no self-heal). A host
 *  section (`local: false`) shows only the dead one. The healthy green tag
 *  is not drawn beside the 「仅长期 token」 chip (the word already says there
 *  is a token); a countdown or a death is another fact and stays. */
/** THE TOKEN'S LAST DAY IS SAID ONCE (lane oat-chip-icon r2): while the login chip counts the token down («ends in {left}» —
 *  an oat-only row on this machine, under a day left) the ≤ 30-day countdown tag is the same fact in another unit — it steps
 *  aside, and its hover sentence (re-mint it in «Long-lived token (active)…», the row menu's item) rides the chip's hover. The chip keeps its door. */
export const oatEndOnChip = (a, { local = true } = {}) => !!(local && a && a.loginState && a.loginState.state === 'oat-only'
  && typeof a.loginState.msLeft === 'number' && a.loginState.msLeft < 24 * 3600e3);
/** the countdown tag's own case (oatTagHtml's ≤ 30-day branch: no other token fact ahead of it) */
const oatCountdownCase = (a) => !!(a && a.type === 'subscription' && a.oat && !oatExpiredBy(a) && a.oatDaysLeft <= 30
  && !oatForeign(a) && !oatIdentityAsk(a) && !oatUnknownRoad(a) && !oatUnverified(a));
const oatCountdownTitle = (a) => t('Long-lived token (used for remote machines) expires in {n} days — re-mint it in «Long-lived token (active)…».', { n: a.oatDaysLeft });
export function oatTagHtml(a, { local = true } = {}) {
  if (!a || a.type !== 'subscription' || !a.oat) return '';
  const oatDead = oatExpiredBy(a);
  if (!local && !oatDead) return '';
  return oatExpiredBy(a)
    ? ` <span class="acct-blocked-hint" style="color:var(--red,#e55)" title="${t('The long-lived token EXPIRED — sessions using it fail until you re-mint one («Long-lived token (expired)…»).')}">${t('· long-lived token expired')}</span>`
    // the identity post-check (lane oat-identity-postcheck): its first reading carried ANOTHER account's window
    : oatForeign(a)
    ? ` <span class="acct-blocked-hint acct-oat-foreign" style="color:var(--red,#e55)" title="${escHtml(oatForeignTitle(a))}">· ${t('This long-lived token belongs to another account — re-mint or re-bind it')}</span>${oatDoorHtml(a)}`
    // …it ASKED (lane oat-identity-fix): amber, no mark — the owner's answer decides
    : oatIdentityAsk(a)
    ? ` <span class="acct-blocked-hint acct-oat-ask" style="color:var(--warn-text)" title="${escHtml(oatAskTitle(a))}">· ${escHtml(oatAskWords(a))}</span>${oatDoorHtml(a)}`
    // …or a conversation whose road is unknown read it (fix r3): it judged nothing
    : oatUnknownRoad(a)
    ? ` <span class="acct-blocked-hint acct-oat-unknown-road" title="${escHtml(oatUnknownRoadTitle())}">· ${escHtml(oatUnknownRoadWords())}</span>`
    : oatUnverified(a)
    ? ` <span class="acct-blocked-hint acct-oat-unverified" title="${escHtml(t('No usage reading has checked this long-lived token against the account since it was saved over a day ago. Re-bind it, or re-mint it while signed in as this account, in «Long-lived token (active)…».'))}">· ${t('Identity unverified')}</span>`
    : a.oatDaysLeft <= 30
    ? (oatEndOnChip(a, { local }) ? '' : ` <span class="acct-blocked-hint" title="${oatCountdownTitle(a)}">${t('· long-lived token · {n}d left', { n: a.oatDaysLeft })}</span>`)
    : oatOnlyChipShown(a, { local }) ? ''
    : ` <span class="acct-linked-hint" title="${t('Has a long-lived token: usable on any machine (incl. paired devices) without shipping the login. Renews in {n} days.', { n: a.oatDaysLeft })}">${t('· long-lived token')}</span>`;
}

/** an account's own sign-in ON another machine, into the folder a start there reads (row B-9f45), for a program whose sign-in is its own
 *  command under a home of its own (agent-meta's `hostSignIn`: the folder's name there, the variable, the command); the machine's own
 *  login is untouched */
function remoteHomeLoginCommand(row, id) {
  if (!/^[a-z]+-[\w-]{1,60}$/.test(id)) throw new Error('invalid account id');
  const dir = `$HOME/.vibespace/${row.folder}/${id}`;
  return { attempt: null, command: `umask 077; mkdir -p "${dir}" && ${row.envVar}="${dir}" ${row.command}` };
}
function remoteClaudeSubscriptionLoginCommand(id) {
  if (!/^sub-[a-f0-9]+$/.test(id)) throw new Error('invalid subscription id');
  const dir = `$HOME/.vibespace/subs/${id}`;
  const attempt = `vslogin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  // The server ships this single transport helper even when agent Integration
  // is off. It runs the official login and, on a Mac host, captures Keychain
  // credentials before the interactive terminal/security session ends.
  return {
    attempt,
    command: `mkdir -p "${dir}" && node "$HOME/.vibespace/bin/vibespace-claude-subscription-login.mjs" --config-dir "${dir}" --claude claude --attempt "${attempt}" --forget-before`,   // B-9f45: a name left there from before goes with a sign-in that is done
  };
}

// ── THE PER-ACCOUNT "next reset" LABEL (2026-09-15, owner: "usage界面还是可以
// 展示下每个账号最近刷新时间的, 写成 2d21h38m 的形式就行, 跟之前差不多, 这样一眼扫过去
// 就能知道哪个账号马上要可用了, 顺便可以把即将刷新的两个账号 highlight 一下").
// `_acctUsageHtml` renders ONE full-precision countdown per row: PURE
// `accountResetEta` picks the instant (the LATEST reset among the row's SPENT
// buckets when it is blocked — that is when it becomes usable — else the
// EARLIEST upcoming reset; "spent" = the pool's own hard bars, THRESH) and
// `fullEta` spells it (`2d21h38m`). The label carries the instant it counts to
// (`data-next-ms` — the row's own datum riding its element, never display text
// read back) so the TWO SOONEST rows of a list can be marked once the list is
// in the DOM (`markSoonRows` → .usage-acct-soon) and every label can be
// re-spelled from that instant on a 30 s tick with no refetch
// (`retickNextLabels`): the roster repaints only on broadcasts and the ⟳ click,
// so a countdown printed once would sit stale for the life of the panel.
const SOON_ROWS = 2;
const nextTipFor = ({ text, label, blocked }) => blocked
  ? t('usable again in {dur} — {bucket} is spent', { dur: text, bucket: label || '?' })
  : t('next reset in {dur} ({bucket})', { dur: text, bucket: label || '?' });
const nextFromEl = (lbl, now) => { const ms = Number(lbl.dataset.nextMs); return { ms, text: fullEta(ms, now), label: lbl.dataset.bucket || '?', blocked: lbl.dataset.blocked === '1' }; };
// ALWAYS rendered (empty when there is nothing to count) at a fixed min-width,
// so the right-anchored donut columns stay aligned across rows (the 2.245.2
// invariant — a conditional cell shifts that row's donuts).
const nextLabelHtml = (next) => next
  ? `<span class="acct-usage-next" data-next-ms="${next.ms}" data-bucket="${escHtml(String(next.label || '?'))}"${next.blocked ? ' data-blocked="1"' : ''} title="${escHtml(nextTipFor(next))}">${UI_ICONS.hourglass}<span>${escHtml(next.text)}</span></span>`
  : '<span class="acct-usage-next"></span>';
/** Does an account's sign-in let nothing start until a person signs in there again: it ended or was cleared (`loginState`), or the pool and a start refuse it (`leaving`; `signInRefused`, row B-8764's)? All three
 *  speak of this machine's folder; a list of another machine holds only what is usable there, so nothing of it is out. PURE */
export const signInOut = (a, { local = true } = {}) => !!a && local && (['expired', 'logged-out'].includes((a.loginState || {}).state) || !!(a.leaving || a.signInRefused));
/** Mark the SOON_ROWS rows of `list` whose countdown is smallest (fewer rows
 *  carrying one ⇒ mark what exists; none ⇒ nothing marked). Re-titles each
 *  label so the highlighted ones say why. A POOL row is never a candidate
 *  (2026-09-18, owner: "你会把池账号也算作即将刷新的账号然后 highlight"): its
 *  countdown is its current TARGET's, so counting it spends one of the two
 *  slots on a member that is already listed — the pool keeps its label, the
 *  member row is the one that lights up. Nor is a row whose sign-in lets nothing start (row B-fa62, `signInOut`, on the row as data-out): what comes
 *  back at its reset is of no use until a person signs in there again, so it takes no slot from a row that can serve. Exported for the smoke. */
export function markSoonRows(list, now = Date.now()) {
  if (!list) return;
  const rows = [...list.querySelectorAll('.acct-key-row')].map((row) => {
    const lbl = row.querySelector('.acct-usage-next[data-next-ms]');
    return { row, lbl, next: lbl ? nextFromEl(lbl, now) : null, pooled: row.dataset?.pooled === '1', out: row.dataset?.out === '1' };
  });
  const soon = new Set(rows.filter((r) => r.next?.text && !r.pooled && !r.out).sort((a, b) => a.next.ms - b.next.ms).slice(0, SOON_ROWS).map((r) => r.row));
  for (const { row, lbl, next } of rows) {
    const isSoon = soon.has(row);
    row.classList.toggle('usage-acct-soon', isSoon);
    if (lbl && next?.text) lbl.title = nextTipFor(next) + (isSoon ? ' · ' + t('one of the two accounts closest to a reset') : '');
  }
}
/** Re-spell every countdown under `root` from the instant it was stamped with
 *  (a passed one goes blank and stops being a highlight candidate), then
 *  re-mark the soon rows of every list. Exported for the smoke. */
export function retickNextLabels(root, now = Date.now()) {
  if (!root) return;
  for (const lbl of root.querySelectorAll('.acct-usage-next[data-next-ms]')) {
    const next = nextFromEl(lbl, now);
    const inner = lbl.querySelector('span');
    if (!next.text) { lbl.removeAttribute('data-next-ms'); lbl.removeAttribute('title'); if (inner) inner.textContent = ''; continue; }
    if (inner) inner.textContent = next.text;
  }
  for (const list of root.querySelectorAll('.acct-list')) markSoonRows(list, now);
}
const NEXT_TICK_MS = 30 * 1000;

/** THE MACHINE LOGIN AND A NAMED ACCOUNT OF THE SAME IDENTITY ARE TWO SIGN-INS
 *  (B-ce1c, PURE: the words only, exported for the gate). One account ⇒ one
 *  quota, so the usage views merge them, but the credentials are two files:
 *  the CLI's own (~/.claude, ~/.codex) and the account's copy in VibeSpace.
 *  Each one expires and is renewed on its own. Owner, 2026-09-07: the row read
 *  "= “Personal Max”" while Personal Max's copy had expired five days earlier
 *  and only the machine login was alive. The refresh token ROTATES (the CLI
 *  stores the one each refresh returns), so the two can never be one file
 *  copied twice. Callers escape both strings. */
export function machineLoginLinkHint(name, vendor = 'Anthropic') {
  return {
    label: t('same account as “{name}” · a separate sign-in', { name }),
    tip: t('This machine’s CLI login and “{name}” are the same {vendor} account — one quota, usage shown merged — but two separate sign-ins: each expires and is renewed on its own, and signing in one does not sign in the other.', { name, vendor }),
  };
}

/** WHICH SNAPSHOT A ROSTER USAGE CELL SHOWS, resolved from the stamp the render
 *  left on it (PURE, exported for the gate). `maps` = the usage meter's tables:
 *  {accounts, hostOwn, hostAccounts, codex, rateLimit, estimates}. Returns
 *  {u, est} or null when the maps cannot answer — a cell whose source has no
 *  snapshot right now keeps its last paint (the poll never blanks a row). */
/** A MEMBER NEVER READ says so in its bucket slot (lane reset-unproven r2, 主开发's ruling): an empty slot reads as «no
 *  data, unusable»; the words say what fills it. Kept visible at every width (its own class, not `.acct-usage`). */
// B-6a92 (主开发 r560): the row's OWN weekly window is unknown — its readings name ANOTHER known account's window, and nothing moved
// or was filed. The other account is named as the person named it (never an address; «another account» when it has no name).
// 主开发 r8606 / r8610 (the owner's five-hour report): a five-hour figure the hub could NOT place on this member — stated by a
// conversation that came from another member after that window began — is held apart (usage-pool-engine heldFiveHourOf, the
// statusline's twin): nothing counts it. The row says why under its name (B-6a92's form) and, where the member has no five-hour
// figure of its own, draws an EMPTY dashed ring in its place. Gone once its window ended or the member's own figure came after it.
// r8626: `side: 'left'` — a figure filed on the member a conversation had LEFT, its window begun after that move
export function heldFiveHourOf(u, now = Date.now()) {
  const h = u && u.heldFiveHour;
  if (!h || typeof h !== 'object') return null;
  if (Number(h.resetsAt) > 0 && Number(h.resetsAt) * 1000 <= now) return null;
  if (!(Number(h.resetsAt) > 0) && (Number(h.at) || 0) + (18000 + 1800) * 1000 <= now) return null;   // 主开发 r8641: no reset stated — one window and a snap at most
  const own = u.fiveHour && typeof u.fiveHour === 'object' ? u.fiveHour : null;
  if (own && (Number(own.asOf || own.measuredAt) || 0) > (Number(h.at) || 0)) return null;
  return h;
}
export function heldFiveHourHtml(u, nameOfKey = null) {
  const h = heldFiveHourOf(u);
  if (!h) return '';
  const named = h.fromName || (h.from && typeof nameOfKey === 'function' ? nameOfKey(h.from) : null);
  const other = typeof named === 'string' && named && !named.includes('@') ? named : t('another account');
  const none = !(u.fiveHour && typeof u.fiveHour === 'object') && Number(u.fiveHourAbsent) > 0;
  return `<span class="acct-key-foreign acct-usage-foreign acct-five-hour-held">${escHtml(h.side === 'left' ? t('Five-hour figure not counted — stated by a conversation after it had moved to {other}', { other }) : none ? t('Five-hour figure not counted — stated by a conversation that came from {other}; this account’s own conversations state no five-hour limit', { other }) : t('Five-hour figure not counted — stated by a conversation that came from {other}; this account’s own conversations have not stated one since', { other }))}</span>`;
}
/** THE OWNER's RULING OF 2026-12-03 (主开发 r8794 / r8801): THE ROW SAYS WHAT THE RESET MARK's TRY DID, at once — one line under the
 *  name (src/lib/account-wall-words.js markTryRowWords), and where the try failed, did not run or proved nothing, its TWO presses:
 *  «Try again» (the same road, the person's own press) and «Undo the reset mark» (the claim's dismissal). `u.markTry` is the hub's
 *  state of the account's one try (/api/usage). The vendor's words are escaped here like every quoted text. */
export function markTryHtml(u, name, acctId) {
  const w = u && u.markTry ? markTryRowWords(u.markTry, { t, name }) : null;
  if (!w || !w.text) return '';
  const kind = String(u.markTry.kind || '').replace(/[^a-z-]/g, '');
  const presses = w.presses.map((p) => `<button type="button" class="btn-create acct-mark-try-act" data-mark-try="${escHtml(p.act)}" data-account="${escHtml(acctId)}" title="${escHtml(p.title)}">${escHtml(p.label)}</button>`).join('');
  return `<span class="acct-key-foreign acct-mark-try acct-mark-try-${kind}">${escHtml(w.text)}${presses}</span>`;
}
export function windowUnknownHtml(wu) {
  const other = (Array.isArray(wu && wu.otherNames) ? wu.otherNames : []).find((n) => typeof n === 'string' && n) || t('another account');
  // B-6a92 (主开发 r2561): held by the standing check — the row's window is ANOTHER account's to the second; said where a person looks
  if (wu && wu.by === 'same-instant') return `<span class="acct-key-foreign acct-usage-foreign">${escHtml(t('This account’s weekly window is the same as {other}’s to the second, so it is shown as unknown until this account’s own usage is read — press refresh', { other }))}</span>`;
  return `<span class="acct-key-foreign acct-usage-foreign">${escHtml(t('Its readings name {other}’s weekly window — this account’s own window is unknown until its own read proves it', { other }))}</span>`;
}
export function unreadUsageHtml() {
  return `<span class="acct-usage-unread">${escHtml(t('no reading yet — confirms when a session uses it'))}</span>`;
}
// A MACHINE LOGIN'S SNAPSHOT IS A READING when it carries a 5h bucket — or, for an account Anthropic lifted the 5-hour
// limit from (lane no-5h-window), a weekly window that states a spend. The four host-own gates used to ask `fiveHour`
// alone and blanked a weekly-only reading whole. PURE, exported for the gate.
export function hostOwnReading(h) {
  if (!h || typeof h !== 'object') return null;
  const w = h.sevenDay;
  return h.fiveHour || (w && typeof w === 'object' && (w.utilization != null || w.usedPercent != null)) ? h : null;
}
/** A MACHINE'S QUOTA PILL (the Agents machine row's summary): its tightest bucket, the compact reset countdown, the
 *  snapshot's age. Every bucket through `bucketView` first (lane reset-unproven): a reset that landed since the snapshot
 *  is drawn reset — 0 %, «reset · unconfirmed» in the tooltip. Hoisted out of the machines overview in r3 so the census
 *  leg (test-roster-live-usage) draws it. → html or ''. */
export function hostQuotaPillHtml(hu, nowMs = Date.now()) {
  const pctOf = (x) => Math.min(100, Math.round(x?.usedPercent ?? ((x?.utilization || 0) * 100)));
  // every cap from capRing, the ONE builder: two letters on the pill, its words in the tooltip («Fable weekly limit: 42%» — r4)
  const caps = hu ? capRing(quotaModel, hu, null, nowMs, { pair: estDisplayPair, t }).all : [];
  const bs = hu ? [['5h', hu.fiveHour], ['7d', hu.sevenDay], ...caps.map((c) => [c.label, c.bucket, c.tipName])].filter(([, x]) => x && Number.isFinite(pctOf(x)))
    .map(([l, x, words]) => { const v = bucketView(quotaModel, x, null, nowMs, { readAt: hu.fetchedAt }); return [l, v.reading, v.unconfirmed, words]; }) : [];
  if (!bs.length) return '';
  const [wl, wx] = bs.reduce((a, b) => (pctOf(b[1]) > pctOf(a[1]) ? b : a));
  const wp = pctOf(wx);
  const c = wp > 95 ? 'var(--red,#e55)' : wp > 80 ? 'var(--yellow,#e5c07b)' : 'var(--green,#3fb950)';
  // AGE MARKER (the row-level donuts have one; this pill didn't): this is the persisted usage-cache snapshot,
  // potentially DAYS old, so a dead host showed a healthy-looking green "5h 12%" that read as current.
  const ageMs = hu.fetchedAt ? nowMs - hu.fetchedAt : 0;
  const ageTxt = ageMs > 5 * 60000 ? ' · ' + agoText(hu.fetchedAt) : '';
  // …and the tightest bucket's compact reset countdown (2026-09-14, the same rule the roster donuts carry —
  // bucketEta refuses a window that may not name a deadline).
  const wEta = bucketEta(wx, nowMs);
  const tip = bs.map(([l, x, un, words]) => `${words ? `${words}:` : l} ${pctOf(x)}%${un ? ` (${t('reset · unconfirmed')})` : ''}`).join(' · ') + (hu.fetchedAt ? ' · ' + t('as of {when}', { when: agoText(hu.fetchedAt) }) : '');
  return `<span class="agents-mach-quota" style="color:${c}" title="${escHtml(tip)}">${escHtml(wl)} ${wp}%${wEta ? ' · ' + escHtml(wEta) : ''}${escHtml(ageTxt)}</span>`;
}

export function rosterUsageSnapshot(stamp, maps) {
  const src = stamp && stamp.usageSrc, key = stamp && stamp.usageKey;
  if (!src) return null;
  const m = maps || {};
  let u = null, est = null, backend = null; // `backend` = the harness the renderer asks its caps row for (absent = claude)
  if (src === 'accounts') { u = m.accounts?.[key] || null; est = m.estimates?.[key] || null; }
  else if (src === 'global') { u = m.rateLimit || null; est = m.estimates?.__global__ || null; }
  else if (src === 'host-own') { const h = m.hostOwn?.[key]; u = hostOwnReading(h); }
  else if (src === 'host-codex') { u = m.hostOwn?.[key]?.codex || null; backend = 'codex'; }   // (r19564) that machine's own Codex login
  else if (src === 'host-account') { u = m.hostAccounts?.[key] || null; }
  else if (src === 'codex') { u = m.codex?.[key] || null; est = m.estimates?.[key] || null; backend = 'codex'; }
  else if (src === 'home') { u = onDemandUsageView(m.home?.[key]); }
  return u ? { u, est, backend } : null;
}

/** WHY A ROW'S NUMBER IS OLD (主开发 r5799 law 3 + r5868 (2)): the cause of the account's last read that wrote nothing — the door's
 *  code, on the read record (`reads.unreadCode`) and in a press's reply (`code`) — → [the short words beside the age, the
 *  sentence: the cell's title and the press's toast]. ONE table: the row and the toast say the same words. Every cause the door
 *  names has its own; another code reads as the last row («the last read wrote nothing»). */
export const READ_FAILURE = Object.freeze({   // the short words fit the 72 px cell beside the age (two short lines at most)
  unparsed: ['not understood', 'The CLI answered in a shape VibeSpace cannot read yet — nothing was written or guessed.'],
  timeout: ['no answer in time', 'The CLI gave no answer in time — nothing was read.'],
  'no-answer': ['no answer', 'The CLI ended without an answer — nothing was read.'],
  'not-installed': ['CLI not found', 'The CLI is not installed on this machine, so its usage cannot be read.'],
  'spawn-failed': ['could not start', 'The CLI could not be started — nothing was read.'],
  error: ['read failed', 'The CLI answered with an error — nothing was written.'],
  'login-needed': ['signed out', 'The CLI says this account is signed out — sign in again to read its usage.'],
  'turn-started': ['showed a turn', 'The usage command showed a turn — nothing was written.'],
  'write-refused': ['not kept', 'The reading could not be kept — nothing was written.'],
  'day-fence': ['stopped for today', 'The automatic reads of this account stopped for today — pressing Re-check still reads it.'],   // 主开发 r7315: the day's fence, said
});
const READ_FAILURE_ANY = ['read wrote nothing', 'The last usage read wrote nothing.'];
/** [short, sentence] of a cause code, translated; null for none. PURE. */
export function readFailureWords(code) {
  if (!code) return null;
  const [s, w] = (Object.prototype.hasOwnProperty.call(READ_FAILURE, code) ? READ_FAILURE[code] : READ_FAILURE_ANY);
  return [t(s), t(w)];
}
/** THE PRESS's REASON (the ⋯ Re-check toast): the same sentence the row says for a cause the door NAMES (a refusal before any
 *  read — the count not written, the accounts list unread … — keeps the door's own words); a stop the answer set says how long it
 *  holds. PURE. */
export function usageNotReadReason(u) {
  if (!u || !Object.prototype.hasOwnProperty.call(READ_FAILURE, u.code)) return (u && u.error) || '';
  return `${readFailureWords(u.code)[1]}${u.stopped ? ' ' + stopWords(u.code) : ''}`;
}
/** How long a stop holds, said to the person who pressed (a turn's never lifts by a read; «not understood» lifts by one). PURE. */
export function stopWords(code) {
  return code === 'unparsed' ? t('Its automatic usage reads wait until an answer is understood (⋯ Re-check reads once) or the hub restarts.') : t('Its automatic usage reads stay stopped until the hub restarts.');
}

/** THE COMMAND SANDBOX ON THIS MACHINE (lane lg-providers, 主开发 r5749 unit two / r5751): where a harness is listed, a machine
 *  whose check refused its sandbox (/api/backend-status `<id>.sandbox`, src/machine-probes.js nestedProcFact: the nested /proc
 *  refused where the user namespace was granted) says so in the check's own words — nothing more (no default rides it, 主开发
 *  r6248). '' for any other answer, the first step refused («userns-closed») included. PURE. */
export function sandboxNoteHtml(fact, label) {
  if (!fact || fact.state !== 'refused') return '';
  return `<div class="agents-note ob-warn acct-sandbox-note">${escHtml(t('This machine cannot hold {cli}\'s command sandbox: a nested process namespace cannot mount its own /proc ({why}).', { cli: label, why: String(fact.why || '?') }))}</div>`;
}

/** A NAMED ACCOUNT'S ON-DEMAND READING AS ROSTER DONUTS (lane antigravity-card-fixes): the typed limit set a person's
 *  Re-check left (/api/usage `homeAccounts` — antigravity's `agy -p /usage`) → the view the shared renderer
 *  (`_acctUsageHtml`) draws: one donut per window, each limit's 5h before its 7d, as a legacy-shaped bucket
 *  (utilization 0..1, resetsAt in seconds, state); its tooltip is the CLI's own words and number ("Gemini Models ·
 *  Weekly Limit Remaining 100%" — agy prints what REMAINS, the donut fills with what is used). A window that states no
 *  spend is not drawn (lane agy-wall-signal: `Number(null)` is 0 — a spend-less window drew a 0 % donut; the gauge law:
 *  no reading is «no reading», never 0 %). null = nothing to draw. PURE, exported for the gate.
 *  主开发 r5799: a window NOT STARTED (the vendor stated it wholly unused, with no reset) draws at 0 % with no countdown and its
 *  tooltip says so; `unreadAt` / `unreadCode` = since when the account's reads wrote nothing after this reading, and why (law 3 + r5868: the cell says why its
 *  number is old, beside the age). */
export function onDemandUsageView(r) {
  if (!r || !Array.isArray(r.limits) || !r.limits.length) return null;
  const names = r.windowNames && typeof r.windowNames === 'object' ? r.windowNames : {};
  const windows = [];
  for (const l of r.limits) {
    const ws = (Array.isArray(l && l.windows) ? l.windows : []).filter((w) => w && w.usedPct != null && w.usedPct !== '' && Number.isFinite(Number(w.usedPct))).slice().sort((a, b) => (Number(a.minutes) || 0) - (Number(b.minutes) || 0));
    for (const w of ws) {
      const used = Math.max(0, Math.min(100, Number(w.usedPct)));
      windows.push({
        label: String(w.kind || '?').slice(0, 3), kind: w.kind === '5h' ? 'fiveHour' : 'weekly',
        utilization: used / 100, ...(w.resetsAt ? { resetsAt: w.resetsAt } : {}), ...(w.state && w.state !== 'running' ? { state: w.state } : {}),
        tip: `${l.name || l.limitId} · ${names[`${l.limitId}/${w.kind}`] || w.kind} ${Math.round((100 - used) * 100) / 100}%${w.state === 'unknown' && !w.resetsAt && !used ? ' · ' + t('not started — no reset yet') : ''}`,   // keyed on the window's state (r5868)
      });
    }
  }
  const unreadAt = Number(r.reads && r.reads.unreadAt) || 0, unreadCode = (r.reads && r.reads.unreadCode) || 'unparsed';
  return windows.length ? { windows, fetchedAt: r.fetchedAt || null, ...(unreadAt > (Number(r.fetchedAt) || 0) ? { unreadAt, unreadCode } : {}) } : null;
}

/** THE DAY'S READS OF AN ACCOUNT (lane usage-predict, 2026-11-15; law A3): how often its CLI was asked for its usage today —
 *  a figure a person looks up, never one that asks for attention (no badge, no colour): VISIBLE text on the account's
 *  identity line whenever it is above zero (`doorReadsNote`), the split by caller as its title (`doorReadsLine`). */
export function doorReadsNote(r, { reading = true } = {}) {
  const n = Math.max(0, Math.floor(Number(r && r.total) || 0));
  // r5799 law 3: an account with NO reading whose last answer was not understood says so here (its usage cell has nothing to draw)
  return [n ? t('usage read {n}× today', { n }) : '', !reading && r && Number(r.unreadAt) > 0 ? readFailureWords(r.unreadCode || 'unparsed')[0] : ''].filter(Boolean).join(' · ');
}
/** …its title: the split by caller (a person, a usage wall, the end of a turn); '' when nothing was read today. */
export function doorReadsLine(r) {
  const n = Math.max(0, Math.floor(Number(r && r.total) || 0));
  if (!n) return '';
  const k = (x) => Math.max(0, Math.floor(Number(x) || 0));
  return t('Usage read {n}× today: {person} by you · {wall} after a usage wall · {after} after a turn', { n, person: k(r.person), wall: k(r.wall), after: k(r.afterTurn) });
}

// ── THE CREDITS CHIP (2.369.189, owner: "这啥玩意啊 不如显示个钱的图标") ────────────
// An account billing paid overage (kind 'inUse') or whose org allows it past
// 100 % (kind 'credits', B-ad05) wears ONE compact chip on its identity line —
// UI_ICONS.money + one short word, the sentence in title + aria-label — in the
// row's `.acct-credits-slot` (beside the name, like the reset chip: never the
// usage cell, whose right edge the donut / next-usable columns align on — the
// in-use SENTENCE used to sit there and push the 12.5ch column left). The 8 s
// poll PATCHES the chip in place (`patchCreditsSlot`, from `_repaintRosterUsage`
// and the ⟳ path): same node, attributes and word updated, removed when the
// state ends — never an innerHTML swap of a chip that is already there.
export function creditsChipFor(u) { return u ? overageChip(overageState(u), { t }) : null; }
const creditsSlotHtml = (u) => `<span class="acct-credits-slot">${creditsChipHtml(creditsChipFor(u), { esc: escHtml, icon: UI_ICONS.money })}</span>`;
/** Bring `slot`'s chip to `chip` (null = no chip). Returns true when anything
 *  changed. An existing chip is PATCHED (same element); only a missing one is
 *  created, only an ended state removes it. Exported for the suite. */
export function patchCreditsSlot(slot, chip) {
  if (!slot) return false;
  const cur = slot.querySelector ? slot.querySelector('.credits-chip') : null;
  if (!chip) { if (!cur) return false; slot.innerHTML = ''; return true; }
  if (!cur) { slot.innerHTML = creditsChipHtml(chip, { esc: escHtml, icon: UI_ICONS.money }); return true; }
  let changed = false;
  const set = (attr, v) => { if (cur.getAttribute(attr) !== v) { cur.setAttribute(attr, v); changed = true; } };
  set('data-credits', creditsState(chip));
  set('title', chip.tip);
  set('aria-label', chip.tip);
  const word = cur.querySelector ? cur.querySelector('.credits-chip-word') : null;
  if (word && word.textContent !== chip.label) { word.textContent = chip.label; changed = true; }
  return changed;
}

// ── THE RESET CHIP (design-reset-credits §5, p2) ─────────────────────────────
// A row's stored reset credits ride its identity line (like the credits tag —
// never the usage cell, whose right edge the donut columns align on): the
// count, then a "Use…" button that opens THE confirm dialog. Where the harness
// cannot spend one (backend-caps `resetCredit`), the button is DISABLED WITH
// its reason — never a grey button that says nothing. `offer` = PURE
// `rosterResetOffer(u, {capable})`; '' when there is nothing to say.
const CLAUDE_RESET_WHY = () => t('Claude Code offers only the interactive /limit-reset — run it in a terminal session');
export function resetChipHtml(offer, { key = '', disabledWhy = '' } = {}) {
  if (!offer) return '';
  const label = offer.count === 1 ? t('1 reset credit') : t('{n} reset credits', { n: offer.count });
  let until = '';
  if (offer.useBySec) { try { until = ' · ' + t('use by {date}', { date: dateOf(offer.useBySec * 1000, { words: true }) }); } catch { until = ''; } }
  const tip = offer.canUse
    ? t('Stored rate-limit reset credits on this account — “Use…” spends one now, after a confirmation')
    : (disabledWhy || t('This agent offers no reset-credit interface VibeSpace can use.'));
  const btn = offer.canUse
    ? `<button class="agent-btn acct-reset-use" data-reset-key="${escHtml(key)}" title="${escHtml(t('Use one stored reset credit on this account now…'))}">${escHtml(t('Use…'))}</button>`
    : `<button class="agent-btn acct-reset-use" disabled title="${escHtml(disabledWhy || tip)}">${escHtml(t('Use…'))}</button>`;
  return `<span class="acct-linked-hint acct-reset-chip" title="${escHtml(tip)}">· ${escHtml(label + until)}</span>${btn}`;
}

export function installManageAgents(App, ctx = {}) {
  Object.assign(App.prototype, {
  /** REPAINT EVERY MOUNTED ROSTER USAGE CELL FROM THE CURRENT MAPS (2026-09-18,
   *  owner: "agents 侧边栏的内容不会实时更新，有时候我开着来看用量信息，结果一直不更新得重新
   *  打开一次"). The rail's Agents panel and the Manage Agents dialog paint their
   *  rows ONCE at render and again only on a ⟳ click, while the usage meter's
   *  8 s poll refreshed the taskbar pies and the popup — the roster sat on
   *  its open-time numbers for as long as it stayed open. Called from
   *  `_renderUsage` (every poll and every popup refresh): each cell resolves
   *  its own snapshot from the stamp the render left on it, the html is
   *  replaced only when it changed (no churn, tooltips and inline errors on
   *  the row survive), and the two-soonest highlight is re-derived per list.
   *  Returns the number of cells repainted. */
  _repaintRosterUsage() {
    let cells;
    try { cells = (typeof document !== 'undefined' && document.querySelectorAll) ? document.querySelectorAll('.acct-usage-cell[data-usage-src]') : []; } catch { return 0; }
    if (!cells || !cells.length) return 0;
    const maps = { accounts: this._accountUsage, hostOwn: this._hostOwnUsage, hostAccounts: this._hostAccountUsage, codex: this._codexAccountUsage, home: this._homeAccountUsage, rateLimit: this._rateLimit, estimates: this._usageEstimates };
    let n = 0; const lists = new Set();
    for (const cell of cells) {
      const snap = rosterUsageSnapshot(cell.dataset, maps);
      if (!snap) continue;
      const html = this._acctUsageHtml(snap.u, snap.est, probeNoteOfCell(cell.dataset), snap.backend);
      if (cell.innerHTML !== html) { cell.innerHTML = html; n++; const list = cell.closest && cell.closest('.acct-list'); if (list) lists.add(list); }
      // …and the row's CREDITS CHIP from the SAME snapshot, patched in place
      const row = cell.closest && cell.closest('.acct-key-row');
      if (row && patchCreditsSlot(row.querySelector('.acct-credits-slot'), creditsChipFor(snap.u))) n++;
    }
    for (const list of lists) markSoonRows(list);
    // «not saved yet» beside a row that was read (B-574d U2a): gone once the hub says that nothing waits for the disk
    if (!(this._usageFolder && this._usageFolder.unsaved)) { try { for (const el of document.querySelectorAll('.acct-refresh-err[data-unsaved]')) { el.remove(); n++; } } catch { } }
    // an on-demand account's reads today (law A3): the identity line's note, patched from the same poll
    try {
      for (const el of document.querySelectorAll('.acct-reads[data-reads-key]')) {
        const h = maps.home?.[el.dataset.readsKey], r = h?.reads, note = doorReadsNote(r, { reading: !!(h && Array.isArray(h.limits) && h.limits.length) }), text = note ? ' · ' + note : '', tl = doorReadsLine(r);
        if (el.textContent !== text) { el.textContent = text; n++; }
        if ((el.getAttribute('title') || '') !== tl) el.setAttribute('title', tl);
      }
    } catch { }
    // …and the RESET CHIP beside each capable row's name (p2): the count moves
    // when a credit is spent or the on-demand read lands, from the SAME maps
    try {
      for (const slot of document.querySelectorAll('.acct-reset-slot[data-reset-src]')) {
        const snap = rosterUsageSnapshot({ usageSrc: slot.dataset.resetSrc, usageKey: slot.dataset.resetKey }, maps);
        if (!snap) continue;
        const html = resetChipHtml(rosterResetOffer(snap.u, { capable: true }), { key: slot.dataset.resetKey });
        if (slot.innerHTML !== html) { slot.innerHTML = html; n++; }
      }
    } catch { }
    return n;
  },
  /**
   * THE READ-ONLY "rules & checks" MENU BLOCK (owner rulings 10 + 6), shared
   * by both account rosters so the two never drift.
   *   · "Permission rules…" — the read-only tree, offered when the caps row
   *     says this harness answers at INSTANCE scope. Never on a remote host
   *     section: the rules live on that machine and the reader is local.
   *   · one row per registered LOCAL ORACLE for this harness — human-triggered,
   *     measured zero-network, run under the account's own config dir.
   *   · when a harness has NO oracles, the measured-and-REJECTED candidates
   *     are shown OFF with the reason on the row (the menu's off row), because "there is nothing here"
   *     and "we measured these and they phone home" are different facts and
   *     the second one is the one worth knowing.
   *   · a rejection that carries `blocks` is shown ALWAYS (round-2 verifier).
   *     It explains a MISSING BUTTON rather than an empty menu, and the one
   *     such row today belongs to codex — which has three shipped oracles, so
   *     the "only when there are none" rule would have hidden precisely the
   *     rejection a user needs to see when "Permission rules…" is not there.
   */
  _rulesAndChecksItems(backend, { accountId = '', accountName = '', selectedHost = null } = {}) {
    if (selectedHost) return [];                       // local machine only — say nothing rather than guess
    const items = [];
    const caps = permissionRulesCaps(backend);
    if (caps.source && caps.instance) {
      items.push({
        label: t('Permission rules…'),
        title: t('Read-only: which permission rule comes from which file or layer'),
        action: () => openPermissionRulesDialog({ backend, accountId, accountName }),
      });
    }
    const oracles = oraclesFor(backend);
    for (const o of oracles) {
      items.push({
        label: t('{check}…', { check: o.label }),
        title: `${o.description} (${backend} ${o.argv.join(' ')})`,
        action: () => runLocalOracle({ id: o.id, label: o.label, accountId, accountName }),
      });
    }
    // the honest note. `blocks` rows always; the rest only when the menu would
    // otherwise be empty (they answer "why is there nothing here").
    const notes = oracles.length ? blockingRejectionsFor(backend) : rejectedFor(backend);
    for (const r of notes) {
      // lane ui-controls-and-bugs: the why in words ON the row (every rejected candidate was measured reaching its vendor);
      // the measurement itself (English, a design record) stays the row's hover detail
      items.push({ label: t('{cmd} — not offered', { cmd: r.label }), off: t('it connects to the vendor’s servers (measured)'), title: r.verdict });
    }
    return items.length ? [{ separator: true }, ...items] : [];
  },

  // ── Manage Agents dialog: install/login status + login/update actions ──
  // One place for CLI lifecycle instead of scattered menu entries. Login and
  // update both run visibly in a shell terminal window (nothing hidden).
  // Guided "both accounts" setup (subscription OAuth + a saved API key). The
  // CLI's /login is mutually exclusive, so the wizard choreographs the order:
  // Console login FIRST (its minted key gets captured into VibeSpace), then log
  // BACK into the subscription — final state: subscription owns the global
  // login, the API key lives in our store, sessions pick per-spawn. Each login
  // step opens a terminal; a background watcher detects completion and reopens
  // the wizard at the next step.
  // THE HUMANE SIGN-IN (lane door-signin-card): the same CARD the chat's «Not
  // logged in» card and the tour show, in a modal. It drives `claude auth login
  // --claudeai` in a hub-owned PTY (src/server/claude-signin.js) — no terminal,
  // theme picker, method menu or trust prompt — and finalises through the normal
  // Add road (so signing in again folds into the existing account by e-mail). The
  // terminal and long-lived-token roads stay under «Add subscription…» (advanced).
  // lane signin-card-real-screen: `rawFirst` = the tour's «Advanced → sign in from a terminal» — the SAME login run
  // the tour's card drives (a live one is JOINED: one run per account, never a second helper on its dir), shown as
  // its raw screen; `onClose` tells the opener (the tour re-checks its cards).
  _openSignInCard({ rawFirst = false, onClose = null } = {}) {
    let card = null;
    // one subject: the one Claude sign-in card (a live run is joined, never a second)
    const { body, close, raised } = createModalShell({ id: 'signin-dialog', title: t('Sign in with Claude'), minWidth: rawFirst ? 'min(640px, 94vw)' : 'min(460px, 92vw)', escapeToClose: true, onClose: () => { try { card?.destroy(); } catch { } try { onClose?.(); } catch { } }, kind: 'form' });
    if (raised) return;   // raised: the same subject's form, as it was
    const host = document.createElement('div');
    body.appendChild(host);
    card = new SignInCard({ ws: this.ws, hasWaiting: () => false, rawFirst, onConnected: () => { try { this.refresh?.(); } catch { } setTimeout(() => { try { close(); } catch { } }, 1500); } });
    card.mount(host);
  },

  // Add another Claude subscription: name it, allocate an isolated creds dir,
  // open a login terminal scoped to that dir (does NOT disturb the CLI's global
  // login), and watch for the OAuth login to land. Held per-account, switchable
  // per session. (Local Claude only in P1.)
  async _addSubscription(hostId, hostLabel) {
    // NOT the dialog-scope refresh — this is a standalone method (real
    // incident inc-mslfbdjv: the 2.255.0 fix called the dialog's `refresh()`
    // here, the ReferenceError killed the flow BEFORE the login terminal
    // opened, and the click looked like a silent no-op).
    const refresh = () => { try { this._agentsRefreshHook?.(); } catch { } };
    const name = await showInputDialog({
      title: hostId ? t('Add subscription — log in on {host}', { host: hostLabel }) : t('Add subscription'),
      label: t('Name this subscription (e.g. Work Max, Personal Max)'),
      placeholder: t('e.g. Work Max'),
      confirmText: t('Continue'),
    });
    if (name === null) return; // cancelled
    let created;
    try {
      created = await fetchJson('/api/accounts/subscription', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: (name || '').trim() }),
      });
    } catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!created?.loginCmd) { showToast(created?.error || t('Could not start'), { type: 'error' }); return; }
    // With a MACHINE selected the login runs ON that machine, into the
    // account's per-host creds dir (2.199.0/2.200.0 — real trap: the dialog
    // said the devbox, the login terminal quietly opened LOCALLY, and the user's
    // account landed in the local store "moved to this machine"). The token
    // is minted on the host and never leaves it; the account record still
    // lives in VibeSpace (machine-independent identity).
    if (hostId) {
      const login = remoteClaudeSubscriptionLoginCommand(created.id);
      this._watchHostLogin(hostId, hostLabel, created.id, login.attempt);
      this.openSignInTerminal(undefined, { hostId, initialCommand: login.command });
      showToast(t('A terminal opened ON {host} — sign in there. The login lives on {host} only; sessions on it can then pick this account.', { host: hostLabel }), { duration: 7000 });
      refresh();
      return;
    }
    // Show the new (not-yet-logged-in) account in the roster IMMEDIATELY —
    // the create already succeeded server-side; without this the page looked
    // unchanged until a manual reopen (inc-msl890ua, real report).
    refresh();
    // Open a login terminal with the env-scoped command. The sign-in writes THIS
    // account's creds into its own dir — your current/global login is untouched.
    this.openSignInTerminal(undefined, { initialCommand: created.loginCmd });
    showToast(t('A terminal opened — sign in with the account you want to add. Your other logins are untouched; VibeSpace captures it automatically.'), { duration: 6000 });
    // Poll finalize until the creds file appears (or give up after ~5 min).
    let tries = 0; const look = oneLook();
    const iv = setInterval(async () => {
      // GIVING UP MUST BE SAID (静默失能零容忍): the user was promised
      // "VibeSpace captures it automatically", so a login finished after
      // minute 5 (slow browser flow, MFA) left the account silently stuck at
      // "not logged in" with nothing hinting a manual re-check was needed.
      if (++tries > 100) {
        clearInterval(iv);
        const last = await fetchJson(`/api/accounts/subscription/${encodeURIComponent(created.id)}/finalize`, { method: 'POST' }); // one last chance
        if (last?.loggedIn) { showToast(t('✓ Added {name}', { name: last.name || t('subscription') })); return; }
        showToast(t('Stopped watching for the login after 5 min. If you completed it, press Re-check in Manage agents to finish capturing it.'), { type: 'error', duration: 10000 });
        return;
      }
      try {
        const r = await look(() => fetchJson(`/api/accounts/subscription/${encodeURIComponent(created.id)}/finalize`, { method: 'POST' }));
        if (r?.loggedIn) {
          clearInterval(iv);
          // r2928 (4): a merge whose guard STOOD says so in plain words — what is there stands, the new sign-in is kept beside it
          // r3042 (4)(5): a kept folder says WHERE the sign-in is; only an EMPTY name asks for a new sign-in (a put-back that answered back stands)
          if (r.merged && r.mergeFoldKept) showToast(t("Recognized as existing account “{name}” — your new sign-in could not be moved to it: it stays in VibeSpace's data folder under {folder}, which no account names; sign in again", { name: r.account?.name || '', folder: r.mergeFoldKept }), { duration: 15000 });
          else if (r.merged && r.mergeStood) showToast(r.mergeStood.why === 'archived' ? t('Recognized as existing account “{name}” — the merge could not place a sign-in for it (yours is kept beside its file); sign in again', { name: r.account?.name || '' }) : t('Recognized as existing account “{name}” — its sign-in changed on this machine while merging, so it stays as it is; your new sign-in is kept beside it', { name: r.account?.name || '' }), { duration: 12000 });
          else if (r.merged) showToast(t('✓ Recognized as existing account “{name}” — merged (freshest login kept)', { name: r.account?.name || '' }), { duration: 7000 });
          else showToast(t('✓ Added {name}', { name: r.name || t('subscription') }));
          // B-360d: the same-account fold could not compare these rows (their sign-in could not be read in time) — SAID, never silent
          if (!r.merged && foldUnjudgedWords(r.foldUnjudged)) showToast(foldUnjudgedWords(r.foldUnjudged), { duration: 10000 });
          if (!r.merged && foldApartWords(r.foldApart)) showToast(foldApartWords(r.foldApart), { duration: 12000 });
        } else if (r?.loginFailed) {
          clearInterval(iv);
          showToast(t('Subscription login could not be saved. Check the login terminal for details, then try again.'), { type: 'error', duration: 8000 });
        }
      } catch { /* keep polling */ }
    }, 3000);
  },

  // Add a Console account (its minted API key) without disturbing the global
  // subscription — the /login runs in an isolated dir server-side, we poll for
  // the minted key and import it.
  async _addConsoleAccount() {
    let r;
    try { r = await fetchJson('/api/accounts/console-login', { method: 'POST' }); }
    catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!r?.loginCmd) { showToast(r?.error || t('Could not start'), { type: 'error' }); return; }
    this.openSignInTerminal(undefined, { initialCommand: r.loginCmd });
    showToast(t('A terminal opened — pick “Anthropic Console account” and sign in. Your subscription login stays intact.'), { duration: 6000 });
    let tries = 0; const look = oneLook();
    const iv = setInterval(async () => {
      if (++tries > 100) { // one final capture attempt, then SAY we stopped
        clearInterval(iv);
        const last = await fetchJson(`/api/accounts/console-login/${encodeURIComponent(r.id)}/capture`, { method: 'POST' });
        if (last?.captured) { showToast(t('✓ Added {name}', { name: last.account?.name || t('Console account') })); return; }
        showToast(t('Stopped watching for the login after 5 min. If you completed it, press Re-check in Manage agents to finish capturing it.'), { type: 'error', duration: 10000 });
        return;
      }
      try {
        const c = await look(() => fetchJson(`/api/accounts/console-login/${encodeURIComponent(r.id)}/capture`, { method: 'POST' }));
        if (c?.captured) { clearInterval(iv); showToast(t('✓ Added {name}', { name: c.account?.name || t('Console account') })); }
      } catch { /* keep polling */ }
    }, 3000);
  },

  // Add a Codex (ChatGPT) subscription — same isolation idea via CODEX_HOME.
  async _addCodexSubscription() {
    const name = await showInputDialog({
      title: t('Add ChatGPT account'),
      label: t('Name this account (e.g. Work ChatGPT, Personal)'),
      placeholder: t('e.g. Work ChatGPT'),
      confirmText: t('Continue'),
    });
    if (name === null) return; // cancelled
    let created;
    try {
      created = await fetchJson('/api/accounts/codex-subscription', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: (name || '').trim() }),
      });
    } catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!created?.id) { showToast(created?.error || t('Could not start'), { type: 'error' }); return; }
    // its sign-in goes by the road of every later one (row B-6631): into a fresh folder, and it lands with no page open; closed half way, the row's menu goes on with it
    await this._signInCodexAgain(created.id, { name: (name || '').trim() || 'ChatGPT', neverSignedIn: true }, { begun: created.loginCmd ? created : null });
  },

  // "Sign in again" on a ChatGPT account that stands (row B-8764, src/server/signin-again.js): the vendor's own sign-in in a terminal, into a fresh folder; the hub
  // compares, puts it in place and says what came of it (a notice, so it is heard on whichever page is open then).
  async _signInCodexAgain(id, a, { over = null, begun = null } = {}) {
    const name = a?.name || '', first = !!a?.neverSignedIn, title = first ? t('Finish the sign-in') : t('Sign in again');   // row B-6631: nobody was ever signed in on it
    if (!over && a?.loggedIn && !a.signInRefused && !(await showConfirmDialog({ title: t('Sign in again'), message: t('The sign-in of “{name}” works, as far as VibeSpace knows. Sign in again anyway?', { name }), confirmText: t('Sign in again') }))) return;
    const r = begun || await fetchJson(`/api/accounts/${encodeURIComponent(id)}/signin-again`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(over ? { over } : {}) });
    if (r?.code === 'signin_done') return;   // it was finished meanwhile: that is said by itself
    if (r?.code === 'signin_open' || r?.code === 'signin_left') {
      const message = r.code === 'signin_left' ? t('VibeSpace cannot look into the folder of “{name}” just now ({code}); a sign-in begun earlier may lie there. Try again in a moment, or start over here: an earlier one then counts for nothing.', { name, code: r.why || '?' })
        : t('A sign-in for “{name}” is open in a terminal already. Finish it there, or start over here: the other one then counts for nothing.', { name });
      if (await showConfirmDialog({ title, message, confirmText: t('Start over') })) await this._signInCodexAgain(id, a, { over: r.attempt || null });
      return;
    }
    if (r?.code === 'signin_unread') { showToast(t('VibeSpace could not read the sign-in of “{name}” just now ({code}). Try again in a moment.', { name, code: r.why || '?' }), { type: 'error' }); return; }
    if (r?.code === 'signin_unmatched') { showToast(t('VibeSpace cannot tell whose account “{name}” is, so a new sign-in could not be matched to it. Add it anew with “+ Add ChatGPT account…”.', { name }), { type: 'error', duration: 10000 }); return; }
    if (!r?.loginCmd) { showToast(r?.error || t('Could not start — server unreachable'), { type: 'error' }); return; }
    this.openSignInTerminal(undefined, { initialCommand: r.loginCmd });
    showToast(first ? t('A terminal opened — sign in with the ChatGPT account you want to add. Your other logins are untouched; VibeSpace captures it automatically.') : t('A terminal opened — sign in there with the ChatGPT account of “{name}”. The old sign-in stands until the new one is done; VibeSpace notices it by itself.', { name }), { duration: 8000 });
    this._watchSignInAgain(id, r.attempt);
  },

  // How it ended, asked by the page that pressed (its socket may sleep while the person signs in elsewhere, as on a phone) and said here once; the hub's notice of it is for every other page
  _watchSignInAgain(id, attempt) {
    const key = `signin-again-${attempt}`, until = Date.now() + 17 * 60e3; let over = false;
    markOwnNotice(key);
    const iv = setInterval(async () => {
      const r = await fetchJson(`/api/accounts/${encodeURIComponent(id)}/signin-again/${encodeURIComponent(attempt)}`, { method: 'POST', byItself: true });
      if (over || !(r?.ended || r?.code === 'signin_gone' || Date.now() > until)) return;
      over = true; clearInterval(iv);
      if (r?.ended) showToast(noticeWords(r, t), { type: r.level >= 2 ? 'error' : undefined, duration: 10000 }); else takeOwnNotice(key);
    }, 3000);
  },

  // Add an ISOLATED-HOME login of a harness whose descriptor declares one (lane antigravity-harness: a Google
  // account for the Antigravity CLI). The server seeds the dir and answers the CLI's OWN login command
  // (creds.loginCommand); the terminal runs it, and finalize is polled until the login file appears.
  async _addHomeSubscription(be) {
    const bill = billingRow(be);
    const label = getBackendMeta(be).label;
    const name = await showInputDialog({
      title: t('Add {login} account', { login: t(bill.accountLogin || bill.globalLogin) }), // the ACCOUNT word (antigravity: 'Google')
      label: t('Name this account (e.g. Work, Personal)'),
      placeholder: t('e.g. Personal'),
      confirmText: t('Continue'),
    });
    if (name === null) return; // cancelled
    let created;
    try {
      created = await fetchJson('/api/accounts/home-subscription', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backend: be, name: (name || '').trim() }) });
    } catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!created?.loginCmd) { showToast(created?.error || t('Could not start'), { type: 'error' }); return; }
    this.openSignInTerminal(undefined, { initialCommand: created.loginCmd });
    showToast(t('A terminal opened — {cli} shows a sign-in link: open it, sign in with the account you want to add, and paste the code back. Your other logins are untouched; VibeSpace captures it automatically.', { cli: label }), { duration: 8000 });
    this._watchHomeLogin(created.id);
  },

  // "Sign in again" on an existing isolated-home account (a lapsed or unfinished login): the server refreshes its
  // dir and answers the CLI's own login command on it; the same terminal + finalize loop as adding one.
  async _signInHomeAccount(be, id) {
    let r;
    try { r = await fetchJson(`/api/accounts/home-subscription/${encodeURIComponent(id)}/login`, { method: 'POST' }); }
    catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!r?.loginCmd) { showToast(r?.error || t('Could not start'), { type: 'error' }); return; }
    this.openSignInTerminal(undefined, { initialCommand: r.loginCmd });
    showToast(t('A terminal opened — {cli} shows a sign-in link: open it, sign in with this account, and paste the code back. VibeSpace captures it automatically.', { cli: getBackendMeta(be).label }), { duration: 8000 });
    this._watchHomeLogin(id, { again: true });
  },

  // Poll an isolated-home login's finalize until the CLI wrote its login (5 min), then SAY the outcome.
  _watchHomeLogin(id, { again = false } = {}) {
    const said = (name) => showToast(again ? t('✓ Signed in as {name}', { name: name || '' }) : t('✓ Added {name}', { name: name || t('account') }));
    const fin = () => fetchJson(`/api/accounts/home-subscription/${encodeURIComponent(id)}/finalize`, { method: 'POST' }), look = oneLook();
    let tries = 0;
    const iv = setInterval(async () => {
      if (++tries > 100) { // one final finalize attempt, then SAY we stopped
        clearInterval(iv);
        const last = await fin();
        if (last?.loggedIn) { said(last.name); return; }
        showToast(t('Stopped watching for the login after 5 min. If you completed it, press Re-check in Manage agents to finish capturing it.'), { type: 'error', duration: 10000 });
        return;
      }
      try {
        const r = await look(fin);
        if (r?.loggedIn) { clearInterval(iv); said(r.name); }
      } catch { /* keep polling */ }
    }, 3000);
  },

  // Watch a "Log in on <host>…" flow land (2.195.0, real report: after an
  // on-host login the dialog showed another machine + the old identity).
  // Polls the host's live login state — a read-only ssh probe, NO API calls
  // (§ban-safety) — until the credential files CHANGE vs the pre-login
  // snapshot, then brings the Agents surface back on the SAME machine.
  // ── Long-lived token (oat01, B-211a) ────────────────────────────────────
  // `claude setup-token` mints a 1-year, refresh-free subscription token.
  // Storing one here is the per-account consent to run it on remote machines
  // (it ships as CLAUDE_CODE_OAUTH_TOKEN over the same 0600-file channel API
  // keys use — nothing rotates, no login is shipped). The mint itself is an
  // interactive OAuth consent: the BROWSER login chooses which account the
  // token belongs to, so the dialog says that in bold terms.
  _oatDialog(id, a, refresh) {
    // THE MINT IN THE DIALOG (lane oat-mint-flow, owner 2026-10-13): the hub
    // runs `claude setup-token` itself (src/server/oat-mint.js) and this
    // dialog STAYS OPEN on its phases — the link, the code if the page shows
    // one, then "saved". The token never reaches this page; the WS
    // `oat-mint` broadcast keeps every client's dialog on the same phase.
    const name = a?.name || '';
    const enc = encodeURIComponent(id);
    let mint = null, closeTimer = null, gone = false;
    // lane signin-card-real-screen: the raw screen (the owner's fallback, the sign-in card's twin) — the toggle, the reader's cue, ONE xterm
    let rawOverride = null, rawCue = null, rawScr = null, rawHostEl = null, rawLoading = null; // src/lib/raw-screen.js loads the first time it shows (it carries xterm)
    // lane dialog-unsaved-guard: a token PASTED and not saved ⇒ ✕ / Esc / the backdrop asks; Discard clears it from the page
    // (a minted token waits on the hub — a reopened dialog shows its phase again — so the mint asks nothing here)
    const pasted = () => body.querySelector('#oat-paste');
    // not the subject: a — the account record `id` names (its name, its token state)
    const { overlay, body, close: shut, dismiss, raised, ready } = createModalShell({ id: 'oat-dialog', key: id, title: t('Long-lived token — {name}', { name }), minWidth: 'min(460px, 92vw)', onClose: () => { gone = true; off?.(); clearTimeout(closeTimer); try { rawScr?.destroy(); } catch { } rawScr = null; },
      unsaved: { isDirty: () => !!(pasted() && pasted().value.trim()), save: () => savePasted(), discard: () => { if (pasted()) pasted().value = ''; } },
      escapeToClose: true, onEscape: () => oatEscape(), kind: 'form' });
    if (raised) return null;   // raised: the same subject's form, as it was
    const live = () => mint && !['saved', 'failed', 'cancelled'].includes(mint.phase);
    // 改绑 (lane oat-identity-postcheck): the rows the token may move to — Claude subscriptions holding no live token
    const rebindTo = (oatForeign(a) || oatIdentityAsk(a) || oatUnverified(a)) ? (this._accounts?.accounts || []).filter((x) => x && x.id !== id && x.type === 'subscription' && !x.pooled && (x.backend || 'claude') === (a.backend || 'claude') && !(x.oat && !oatExpiredBy(x))) : [];
    const rebindPick = (a?.oatIdentityOtherIds || []).find((x) => rebindTo.some((r) => r.id === x)) || '';
    const status = a?.oat
      ? (oatExpiredBy(a)
        ? `<div class="usage-warn">${t('The stored token has EXPIRED — sessions using it fail until you paste a fresh one.')}</div>`
        : oatForeign(a)
        ? `<div class="usage-warn oat-foreign">${t('This long-lived token belongs to another account — re-mint or re-bind it')}${a.oatIdentityOther ? ' · ' + t('Its usage matches {other}.', { other: escHtml(a.oatIdentityOther) }) : ''}</div>`
          + (rebindTo.length
            ? `<div class="oat-row oat-rebind-row"><select id="oat-rebind-pick" class="settings-input-text" aria-label="${escHtml(t('Re-bind to'))}">${rebindTo.map((x) => `<option value="${escHtml(x.id)}"${x.id === rebindPick ? ' selected' : ''}>${escHtml(x.name || x.id)}</option>`).join('')}</select><button class="btn-create" id="oat-rebind">${t('Re-bind')}</button></div>`
            : `<div class="usage-note">${t('No other subscription row can take it — add the account it belongs to first, or re-mint it below.')}</div>`)
        // lane oat-identity-fix: an ASK (the owner's answer decides) / a token no reading has judged — confirm, re-bind
        : (oatIdentityAsk(a) || oatUnverified(a))
        ? (oatIdentityAsk(a)
          ? `<div class="usage-warn oat-ask">${escHtml(oatAskWords(a))}</div><div class="oat-row oat-answer-row"><button class="btn-create" id="oat-mine">${escHtml(t('It is {name}’s', { name }))}</button><button class="btn-create danger" id="oat-not-mine">${escHtml(t('Not {name}’s', { name }))}</button></div>`
          : `<div class="usage-note oat-unverified">${t('Identity unverified')} — ${rebindTo.length ? t('No usage reading has checked this long-lived token against the account since it was saved over a day ago. Re-bind it with «Re-bind», or re-mint it in this dialog while signed in as this account.') : t('No usage reading has checked this long-lived token against the account since it was saved over a day ago. Re-mint it in this dialog while signed in as this account.')}</div>`)
          + (rebindTo.length
            ? `<div class="oat-row oat-rebind-row"><select id="oat-rebind-pick" class="settings-input-text" aria-label="${escHtml(t('Re-bind to'))}">${rebindTo.map((x) => `<option value="${escHtml(x.id)}"${x.id === rebindPick ? ' selected' : ''}>${escHtml(x.name || x.id)}</option>`).join('')}</select><button class="btn-create" id="oat-rebind">${t('Re-bind')}</button></div>`
            : '')
        : oatUnknownRoad(a)
        ? `<div class="usage-note oat-unknown-road">${escHtml(oatUnknownRoadWords())} — ${escHtml(oatUnknownRoadTitle())}</div>`
        : `<div class="usage-note" id="oat-active">${t('Active — renews in {n} days.', { n: a.oatDaysLeft })}</div>`)
      : '';
    body.innerHTML = `
      <ul class="usage-note oat-face"><li>${escHtml(t('Lets this subscription run on remote machines and paired devices, for 1 year.'))}</li><li>${escHtml(t('It still uses this subscription’s limits.'))}</li><li>${escHtml(t('When it expires, sessions on it fail until you make a new one.'))}</li><li>${escHtml(t('Quota refresh (⟳) does not work through it.'))}</li></ul>
      ${status}
      <div class="oat-mint" id="oat-mint"></div>
      ${techFoldHtml([t('A long-lived token (Anthropic’s official `claude setup-token`, the same one the Claude Code GitHub Action uses) lets this subscription run on remote machines and paired devices WITHOUT shipping its interactive login: it lasts 1 year and never rotates, so nothing can get out of sync. This is the intended way to run your own subscription on your own remote/CI machines — safer than shipping the login. It still bills YOUR subscription and is tied to it, so treat it like the account itself; Anthropic recommends an API key instead when a credential is shared broadly across many contexts. Limits: quota refresh (⟳) does not work through it, and when it expires sessions fail until you re-mint.')], { summary: t('About this token'), className: 'oat-about' })}
      <details class="oat-manual"><summary>${t('Another way: paste a token')}</summary>
        <div class="usage-note">${t('Minted it yourself with `claude setup-token`? Paste the sk-ant-oat01-… value here.')}</div>
        <div class="oat-row"><input type="text" id="oat-paste" class="settings-input-text" placeholder="sk-ant-oat01-…" spellcheck="false" autocomplete="off" style="width:100%"></div>
        <div class="oat-row"><button class="btn-create" id="oat-save">${t('Save token')}</button></div>
      </details>
      <div class="dialog-buttons">
        ${a?.oat ? `<button class="btn-create danger" id="oat-remove">${t('Remove token')}</button>` : ''}
      </div>`;
    const box = body.querySelector('#oat-mint');
    const mintApi = (path, opts) => fetchJson(`/api/accounts/${enc}/oat/mint${path}`, opts);
    const startBtn = (label) => `<div class="oat-row"><button class="btn-create" id="oat-run">${escHtml(label)}</button></div>`;
    const render = (m) => {
      if (gone) return;
      if (m && mintShowVerdict(mint, m) !== 'show') return; // an older run's echo, or this run's late answer under a newer push
      const ran = mint?.id; mint = m || null;
      const ph = mint?.phase || 'idle';
      box.dataset.phase = ph;
      let h = '';
      // THE RAW SCREEN: the reader saw no link 4 s after the CLI's first output ('stalled') or the screen ends on a line
      // it cannot place ('unknown') ⇒ setup-token's own screen, read-only, the code box below; the toggle is always
      // there while a run lives; a state recognised later flips the parsed view back (the cue changed ⇒ the toggle resets)
      const liveRun = !!mint && ['starting', 'url', 'waiting-code', 'minting'].includes(ph);
      if ((mint?.rawHint || null) !== rawCue) { rawCue = mint?.rawHint || null; rawOverride = null; }
      const raw = liveRun && (rawOverride != null ? rawOverride : !!rawCue);
      const rawToggle = liveRun ? `<div class="oat-row"><button class="signin-link-btn" id="oat-raw">${escHtml(raw ? t('Show the simple view') : t('Show the raw screen'))}</button></div>` : '';
      if (raw) {
        h = `<div class="oat-who"><b>${t('Sign in as “{name}”', { name: escHtml(name) })}</b></div>`
          + `<div class="usage-note">${escHtml(rawCue === 'stalled' ? t('VibeSpace could not read the sign-in link — here is the sign-in screen itself. Open the link, sign in, then paste the code below.') : t('The sign-in screen itself. Open the link, sign in, then paste the code below.'))}</div>`
          + `<div class="oat-raw-host"></div>`
          + (ph === 'minting' ? `<div class="oat-wait"><span class="oat-spin"></span> ${t('Creating the token…')}</div>`
            : `<div class="oat-row oat-code-row"><input type="text" id="oat-code" class="settings-input-text" spellcheck="false" autocomplete="off" autocapitalize="off"><button class="btn-create" id="oat-send">${t('Send')}</button></div>`);
      } else if (ph === 'idle' || ph === 'cancelled') {
        h = (ph === 'cancelled' ? `<div class="usage-note">${t('Sign-in cancelled.')}</div>` : '')
          + `<div class="usage-warn">${t('The BROWSER account you sign in with decides which account the token bills — sign in as “{name}”.', { name: escHtml(name) })}</div>`
          + startBtn(t('Start: sign in in your browser'));
      } else if (ph === 'starting') {
        h = `<div class="oat-wait"><span class="oat-spin"></span> ${t('Starting the sign-in…')}</div>`;
      } else if (ph === 'url' || ph === 'waiting-code') {
        h = `<div class="oat-who"><b>${t('Sign in as “{name}”', { name: escHtml(name) })}</b></div>`
          + `<div class="oat-row oat-link-row"><a class="btn-create" id="oat-open" href="${escHtml(mint.url || '#')}" target="_blank" rel="noopener noreferrer">${t('Open the sign-in page')}</a>`
          + `<button class="acct-icon" id="oat-copy" title="${escHtml(t('Copy link'))}" aria-label="${escHtml(t('Copy link'))}">⧉</button></div>`
          + `<div class="oat-row" id="oat-hub-row" hidden></div>`
          + (ph === 'waiting-code'
            ? `<div class="usage-note">${t('This device’s browser cannot reach the sign-in command running on the hub, so the page shows a code instead.')}</div>`
              + `<label class="oat-code-label" for="oat-code">${t('If the page gave you a sign-in code, paste it here')}</label>`
              + `<div class="oat-row oat-code-row"><input type="text" id="oat-code" class="settings-input-text" spellcheck="false" autocomplete="off" autocapitalize="off"><button class="btn-create" id="oat-send">${t('Send')}</button></div>`
            : '');
      } else if (ph === 'minting') {
        h = `<div class="oat-wait"><span class="oat-spin"></span> ${t('Creating the token…')}</div>`;
      } else if (ph === 'confirm') {
        // oat-verify F1: nothing PROVED whose token this is — the person names
        // the account (the hub journals it owner-confirmed); the token waits on
        // the hub, never on this page
        const opts = (mint.choices || []).map((c) => `<option value="${escHtml(c.id)}"${c.id === id ? ' selected' : ''}>${escHtml(c.name)}</option>`).join('');
        h = `<div class="usage-warn oat-confirm-q">${t('The CLI’s setup-token does not record which account signed in, so this cannot be checked automatically. Which account did you just sign in with in the browser?')}</div>`
          + (mint.signedInAs ? `<div class="usage-note oat-signed-in">${t('This sign-in is {email}.', { email: escHtml(mint.signedInAs) })}</div>` : '')
          + `<div class="oat-row"><select id="oat-pick" class="settings-input-text">${opts}</select></div>`
          + `<div class="oat-row"><button class="btn-create" id="oat-keep">${t('Save')}</button><button class="btn-cancel" id="oat-drop">${t('Don’t save')}</button></div>`;
      } else if (ph === 'saved') {
        h = `<div class="usage-note oat-saved">✓ ${t('Saved · valid for 1 year')}</div>`;
      } else if (ph === 'failed') {
        // another account's token (its sign-in identity, or its /usage window
        // matching another row's) — said with display names only, nothing saved
        const said = mint.reason === 'anchor_mismatch'
          ? t('This token’s usage window differs from the one confirmed for {name} — not saved. Remove {name}’s token first to confirm another account.', { name: escHtml(name) })
          : mint.reason === 'identity_mismatch'
          ? (mint.other ? t('This token’s usage window matches {other}, not {name} — not saved.', { other: escHtml(mint.other), name: escHtml(name) })
            : t('This token belongs to {email}, not {name} — not saved.', { email: escHtml(mint.signedInAs || '?'), name: escHtml(name) }))
          : escHtml(mint.error || t('The sign-in did not finish.'));
        h = `<div class="usage-warn oat-failed">${said}</div>` + startBtn(t('Retry'));
      }
      const code = redrawn(box, '#oat-code', () => { box.innerHTML = h + rawToggle; }, ran === mint?.id);   // (what was pasted there stands, the keys and the caret with it)
      const slot = box.querySelector('.oat-raw-host');
      if (slot) {
        if (!rawHostEl) rawHostEl = document.createElement('div');
        slot.appendChild(rawHostEl);
        if (rawScr) rawScr.start();
        else if (!rawLoading) rawLoading = import('./raw-screen.js').then(({ RawScreen }) => {
          if (gone || rawScr) return;
          rawScr = new RawScreen({ screenUrl: () => (mint && mint.id ? `/api/accounts/${enc}/oat/mint/${encodeURIComponent(mint.id)}/screen` : null) }).mount(rawHostEl);
          if (box.querySelector('.oat-raw-host')) rawScr.start();
        }).catch(() => { rawLoading = null; });
      } else rawScr?.stop();
      const rawBtn = box.querySelector('#oat-raw');
      if (rawBtn) rawBtn.onclick = () => { rawOverride = !raw; render(mint); };
      const run = box.querySelector('#oat-run');
      if (run) run.onclick = async () => {
        run.disabled = true;
        const r = await mintApi('', { method: 'POST' }).catch(() => null);
        if (r?.mint) render(r.mint);
        if (!r?.success) { run.disabled = false; showToast(r?.error || t('Could not start — server unreachable'), { type: 'error' }); }
      };
      const cp = box.querySelector('#oat-copy');
      if (cp) cp.onclick = () => { copyText(mint?.url || ''); showToast(t('Copied'), { duration: 2000 }); };
      const send = box.querySelector('#oat-send');
      if (send) {
        const go = async () => {
          const v = code.value.trim();
          if (!v) { code.focus(); return; }
          send.disabled = true;
          const r = await mintApi(`/${encodeURIComponent(mint.id)}/code`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: v }) }).catch(() => null);
          if (r?.mint) render(r.mint);
          if (!r?.success) { if (box.querySelector('#oat-send')) box.querySelector('#oat-send').disabled = false; showToast(r?.error || t('Send failed'), { type: 'error' }); }
        };
        send.onclick = go;
        code.onkeydown = (e) => { if (enterSubmits(e)) { e.preventDefault(); go(); } };
      }
      const yesBtn = box.querySelector('#oat-keep'), noBtn = box.querySelector('#oat-drop');
      if (yesBtn && noBtn) {
        const answer = async (yes) => {
          yesBtn.disabled = noBtn.disabled = true;
          const pick = box.querySelector('#oat-pick')?.value || id;
          const r = await mintApi(`/${encodeURIComponent(mint.id)}/confirm`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(yes ? { save: true, accountId: pick } : { save: false }) }).catch(() => null);
          if (r?.mint) render(r.mint);
          if (!r?.success) { yesBtn.disabled = noBtn.disabled = false; showToast(r?.error || t('Save failed'), { type: 'error' }); }
        };
        yesBtn.onclick = () => answer(true);
        noBtn.onclick = () => answer(false);
      }
      if ((ph === 'url' || ph === 'waiting-code') && mint.localUrl) hubRow();
      if (ph === 'saved') {
        refresh?.();
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => shut(), 2000);
      }
    };
    // ZERO-COPY: a browser profile on the hub opens the URL whose callback is
    // the hub's own localhost — the CLI gets the sign-in with no code shown.
    // Offered only when a profile exists; the words name it.
    const hubRow = async () => {
      const row = box.querySelector('#oat-hub-row'); if (!row) return;
      const list = await fetchJson('/api/browser/profiles').catch(() => null);
      const profiles = (Array.isArray(list) ? list : (list?.profiles || [])).filter((p) => p && p.id);
      if (!profiles.length || !box.contains(row)) return;
      const p = profiles.find((x) => x.default || x.isDefault) || profiles[0];
      const label = p.label || p.name || p.id;
      row.hidden = false;
      row.innerHTML = `<button class="btn-create" id="oat-hub">${t('Sign in in VibeSpace’s browser')}</button><span class="usage-note">${t('Opens in the “{profile}” profile on the hub — no code to copy.', { profile: escHtml(label) })}</span>`;
      row.querySelector('#oat-hub').onclick = async () => {
        const url = mint?.localUrl; if (!url) return;
        // the keeper's browse answer is idempotent (a second press focuses):
        // take the tab's key, point it at the URL, then the live window
        const r = startSaid(await fetchJson('/api/browser/profiles/' + encodeURIComponent(p.id) + '/browse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => null), t);
        if (!r?.key) { showToast(r?.error || t('server unreachable'), { type: 'error' }); return; }
        await fetchJson('/api/browser/browse/' + encodeURIComponent(r.key) + '/navigate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) }).catch(() => null);
        this.browseYourself?.(p.id, { label });
      };
    };
    const off = this.ws?.onGlobal?.((msg) => { if (msg?.type === 'oat-mint' && msg.mint?.accountId === id) render(msg.mint); });
    // Esc: a sign-in in flight is cancelled (asked first); otherwise it closes — the shell's ONE Escape door asks this hook
    // FIRST (lane dialog-yield r2: a listener of its own on the root ran AFTER the shell's, which had closed the dialog under
    // its «Cancel the sign-in?»; a pasted token's guard sheet was opened and put away by the same key)
    const oatEscape = () => {
      if (!live()) return true; // nothing running: the shell's door (the guard asks for a pasted token)
      (async () => {
        if (!(await showConfirmDialog({ title: t('Cancel the sign-in?'), confirmText: t('Stop the sign-in'), message: t('The sign-in for “{name}” is still running. Cancel it?', { name }), danger: true }))) return;
        await mintApi(`/${encodeURIComponent(mint.id)}`, { method: 'DELETE' }).catch(() => null);
        shut();
      })();
      return false;
    };
    render(null);
    // a reopened dialog (this client or another) picks up a sign-in still
    // RUNNING; a finished one is history, not a phase to show again — read when it OPENS (r4: a queued dialog waits behind
    // another account's ask; the broadcast below keeps it current meanwhile)
    ready.then((s) => s && mintApi('').then((r) => { if (r?.mint && !mint && !['saved', 'failed', 'cancelled'].includes(r.mint.phase)) render(r.mint); })).catch(() => { });
    const savePasted = async () => {
      const tok = body.querySelector('#oat-paste').value.trim();
      if (!tok) { showToast(t('Paste the sk-ant-oat01-… token first'), { type: 'error' }); return false; }
      try {
        const r = await fetchJson(`/api/accounts/${enc}/oat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) });
        if (!r?.success) { showToast(r?.error || t('Save failed'), { type: 'error' }); return false; }
        // a token that states no subscription type is NOT usable yet (lane oat-add-door): never «now usable» — the guided door
        if (r.oatFile === 'no-scopes') { shut(); refresh?.(); openOatShapeDialog({ id, name, fresh: true, onSignIn: () => this._reloginSubscription(id, a || { id, name }, refresh), refresh }); return true; }
        showToast(t('Long-lived token stored — “{name}” is now usable on any machine.', { name }));
        shut(); refresh?.();
        return true;
      } catch (e) { showToast(e?.message || t('Save failed'), { type: 'error' }); return false; }
    };
    body.querySelector('#oat-save').onclick = () => { savePasted(); };
    const rb = body.querySelector('#oat-rebind');
    if (rb) rb.onclick = async () => {
      const to = body.querySelector('#oat-rebind-pick')?.value || '';
      const toName = rebindTo.find((x) => x.id === to)?.name || to;
      rb.disabled = true;
      const r = await fetchJson(`/api/accounts/${enc}/oat/rebind`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to }) }).catch(() => null);
      if (!r?.success) { rb.disabled = false; showToast(r?.error || t('Re-bind failed'), { type: 'error' }); return; }
      showToast(t('Token moved to {name}', { name: toName })); shut(); refresh?.();
    };
    // the owner's ANSWER to an identity ask (lane oat-identity-fix): mine ⇒ confirmed (its window anchors the row) · not mine ⇒ marked
    for (const [sel, answer, said] of [['#oat-mine', 'mine', () => t('Confirmed: the token is {name}’s', { name })], ['#oat-not-mine', 'not-mine', () => t('Marked: the token is not {name}’s', { name })]]) {
      const btn = body.querySelector(sel);
      if (btn) btn.onclick = async () => {
        btn.disabled = true;
        const r = await fetchJson(`/api/accounts/${enc}/oat/identity`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer }) }).catch(() => null);
        if (!r?.success) { btn.disabled = false; showToast(r?.error || t('Could not save the answer'), { type: 'error' }); return; }
        showToast(said()); shut(); refresh?.();
      };
    }
    const rm = body.querySelector('#oat-remove');
    if (rm) rm.onclick = async () => {
      if (!(await showConfirmDialog({ title: t('Remove token'), confirmText: t('Remove'), message: t('Remove the long-lived token from “{name}”? Machines relying on it lose access at their next spawn (running sessions keep working).', { name }) }))) return;
      const r = await fetchJson(`/api/accounts/${enc}/oat`, { method: 'DELETE' });
      if (!r?.success) { showToast(r?.error || t('Remove failed'), { type: 'error' }); return; }
      showToast(t('Removed')); shut(); refresh?.();
    };
  },


  // Re-login an EXISTING subscription on THIS machine (2.332.0, real ask —
  // until now the only path was remove + re-add, which loses pool membership
  // and identity continuity): same env-scoped helper terminal as the Add
  // flow, pointed at the account's own creds dir. Success is judged by the
  // helper's ATTEMPT id (a fresh run mints a new one), so re-logging a
  // still-logged-in account never reports success before the user actually
  // completes the browser flow.
  async _reloginSubscription(id, a, refresh) {
    let r;
    try { r = await fetchJson(`/api/accounts/${encodeURIComponent(id)}/relogin`, { method: 'POST' }); }
    catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!r?.loginCmd) { showToast(r?.code === 'relogin_ask_open' ? t('Answer the question on this row first — its two presses are right there.') : (r?.error || t('Could not start')), { type: 'error' }); return; }
    const baseline = r.baselineAttempt || null;
    this.openSignInTerminal(undefined, { initialCommand: r.loginCmd });
    showToast(t('A terminal opened — sign in as “{name}”. Only this account’s login is refreshed; every other login is untouched.', { name: a?.name || '' }), { duration: 6000 });
    let tries = 0; const look = oneLook();
    const iv = setInterval(async () => {
      if (++tries > 100) {
        clearInterval(iv);
        showToast(t('Stopped watching for the login after 5 min. If you completed it, press Re-check in Manage agents to finish capturing it.'), { type: 'error', duration: 10000 });
        return;
      }
      try {
        const fin = await look(() => fetchJson(`/api/accounts/${encodeURIComponent(id)}/relogin-finalize`, { method: 'POST' }));
        const freshAttempt = fin?.loginAttempt && fin.loginAttempt !== baseline;
        if (fin?.outcome === 'same' && (freshAttempt || !baseline)) {
          clearInterval(iv);
          showToast(t('✓ “{name}” signed in again', { name: fin.account?.name || a?.name || '' }), { duration: 6000 });
          refresh?.();
        } else if (fin?.outcome === 'split') {
          // identity guard (owner directive): wrong account ⇒ NEW entry, the
          // original record stays signed-out and keeps its history
          clearInterval(iv);
          showToast(t('The login belongs to a DIFFERENT account ({email}) — saved as the new entry “{new}”. “{name}” stays signed out.', { email: fin.freshEmail || '?', new: fin.account?.name || '', name: fin.keptName || a?.name || '' }), { duration: 10000 });
          refresh?.();
        } else if (fin?.outcome === 'refused') {
          // the sign-in could not be set aside to ask about it (r2915 (c)): said, and the watch ends
          clearInterval(iv);
          showToast(fin.code === 'relogin_not_moved' ? t('The login belongs to “{other}” and could not be moved there — sign in again.', { other: fin.movedTo?.name || '' }) : t('The new sign-in could not be set aside to ask about it, so this row was not asked — sign in again.'), { type: 'error', duration: 10000 });
          refresh?.();
        } else if (fin?.outcome === 'ask') {
          // the facts could not prove whose sign-in it is: HELD, the row asks (row B-87fd identity unit 3)
          clearInterval(iv);
          showToast(t('The new sign-in could not be matched to “{name}” — answer on its row whether it is the same account.', { name: fin.keptName || a?.name || '' }), { duration: 10000 });
          refresh?.();
        } else if (fin?.outcome === 'moved') {
          clearInterval(iv);
          showToast(t('The login belongs to “{other}” ({email}) — its login was refreshed there instead. “{name}” stays signed out.', { other: fin.movedTo?.name || '', email: fin.freshEmail || '?', name: fin.keptName || a?.name || '' }), { duration: 10000 });
          refresh?.();
        } else if (freshAttempt && fin?.loginState === 'error') {
          clearInterval(iv);
          showToast(t('Subscription login could not be saved. Check the login terminal for details, then try again.'), { type: 'error', duration: 8000 });
        }
      } catch { /* keep polling */ }
    }, 3000);
  },

  // Add a subscription record and go STRAIGHT to minting its long-lived token
  // (B-211a #2, user request 'why can oat only be added to an existing
  // account'): no local login step — the setup-token browser flow decides the
  // account, usable on any machine once pasted. Creates the record, opens
  // _oatDialog on it, and deletes the throwaway if the user cancels with no
  // token AND no login (a dead record otherwise).
  async _addSubscriptionViaOat() {
    const name = await showInputDialog({ title: t('Add via long-lived token'), label: t('Name this subscription (e.g. Work Max, Personal Max)'), placeholder: t('e.g. Work Max'), confirmText: t('Continue') });
    if (name === null) return;
    let created;
    try { created = await fetchJson('/api/accounts/subscription', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: (name || '').trim() }) }); }
    catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!created?.id) { showToast(created?.error || t('Could not start'), { type: 'error' }); return; }
    const refresh = () => { this._agentsRefreshHook?.(); };
    refresh();
    this._oatDialog(created.id, { name: (name || '').trim() || 'Subscription' }, async () => {
      refresh();
      try {
        const list = await fetchJson('/api/accounts');
        const a = (list?.accounts || []).find((x) => x.id === created.id);
        if (a && !signinUnread(a) && !a.loggedIn && !a.oat) { await fetchJson(`/api/accounts/${encodeURIComponent(created.id)}`, { method: 'DELETE' }); refresh(); }   // B-360d: a sign-in not read decides nothing
      } catch {}
    });
  },

  // ── THE WHOLE-POOL MANUAL SWITCH IS RETIRED (2026-09-28, owner: "手动切换整个池其实比较
  // confusing…做成'手动优先级'"): no "Switch target ▸", no "Auto-switch" toggle. A pool is
  // placed automatically or by its MANUAL PRIORITY (Members… → Placement), and the one
  // "everything now" act lives on the #1 row there ("Move every conversation here now",
  // POST …/gather — never greyed, addendum 4). `_poolGather` is that act.
  async _poolGather(poolId, memberId, memberName, poolName, hot) {
    const fmtTime = (ms) => when(ms);
    if (!hot) {
      // ONE confirm that names HOW MANY conversations restart (verify r1) — counted from the live
      // list; none to restart ⇒ nothing to confirm (the default alone moves)
      const words = gatherConfirmWords(gatherCount(this.sidebar?._webuiSessions || [], poolId), t, { memberName });
      if (words) { const ok = await showConfirmDialog({ ...words }); if (!ok) return; }   // ONE options object (the approval census §1b)
    }
    let r;
    try { r = await fetchJson('/api/accounts/pool/' + encodeURIComponent(poolId) + '/gather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId }) }); }
    catch (e) { showToast(e?.message || t('Switch failed'), { type: 'error' }); return; }
    // the answer in words: what moved, what was left alone (pinned / the member cannot serve it),
    // a refusal by its code — never "every conversation" when some stayed
    const said = gatherWords(r, t, { poolName, memberName, fmtTime });
    showToast(said.text, { type: said.type, duration: said.type ? 8000 : 6000, action: said.door ? this._wallDoorAction?.(said.door) : undefined });
    if (!r?.success) return;
    for (const sess of (r.affected || [])) this._poolColdRestart(sess, poolId);
  },
  // B-2083 unit B (lane lg-recovery, 主开发 r5166 / r5177): THE MEMBER ROW's ONE PRESS «Move every conversation of this pool here now».
  // It SAYS first — the hub's plan (POST …/pin-all/read, nothing written) in plain words: how many move now, at their next restart, wait and
  // why, were pinned to another member, stay — in the one confirm; then the press pins each conversation through the hub's one writer
  // (POST …/pin-all), and its answer is said in the same counts. A person's press (the hub refuses any other sign-in by name).
  async _poolPinAll(poolId, memberId, memberName, poolName) {
    const at = '/api/accounts/' + encodeURIComponent(poolId) + '/pin-all';
    const plan = readAnswer(await fetchJson(at + '/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId }) }));
    if (!plan || plan.error || plan.ok === false) { showToast((plan && plan.error) || t('Nothing was pinned — try again.'), { type: 'error' }); return; }
    const words = pinAllConfirmWords(plan, t, { poolName, memberName });
    if (!words.ask) { showToast(words.text, { duration: 8000 }); return; }
    const ok = await showConfirmDialog({ title: words.title, message: words.message, confirmText: words.confirmText });   // ONE options object (the approval census §1b)
    if (!ok) return;
    const press = newPressMark('pa'); markOwnNotice('pool-pin-all-' + press);   // marked BEFORE the press: its notice may come first
    const r = await fetchJson(at, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId, press }) });
    const said = pinAllWords(r, t, { poolName, memberName });
    showToast(said.text, { type: said.type, duration: 8000 });
  },
  // …and ONE press back: every conversation of the pool pinned to this member is placed automatically again (pins elsewhere untouched)
  async _poolPinClear(poolId, memberId, memberName, poolName) {
    const press = newPressMark('pc'); markOwnNotice('pool-pin-clear-' + press);
    const r = await fetchJson('/api/accounts/' + encodeURIComponent(poolId) + '/pin-all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId, clear: true, press }) });
    const said = pinClearWords(r, t, { poolName, memberName });
    showToast(said.text, { type: said.type, duration: 6000 });
  },
  // ── Pool ⋯ menu: ONE block for every backend (2.369.18 — the codex roster
  // had no pool menu at all, and a copy of the claude block would be the
  // whitelist-drift twin class). Wording rides a.backend; the hot toggle
  // rides the SERVER's capability verdict (list() → a.hotSupported, from
  // src/backend-caps.js): a codex pool is cold by structure (the app-server
  // holds tokens in memory — P3 experiment), so the row SAYS so instead of
  // offering a switch the engine ignores.
  _poolMenuItems(id, a, refresh) {
    const members = a.memberOptions || [];
    const hotOk = a.hotSupported !== false;
    const patchPool = async (body) => {
      try { await api('/api/accounts/pool/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
      catch (e) { showToast(e?.message || t('Update failed'), { type: 'error' }); }
    };
    // the placement is SET in Members… (automatic, or the owner's order); the menu says which
    const mode = Array.isArray(a.priority) && a.priority.length ? 'priority' : 'automatic';
    const top = mode === 'priority' ? members.find((m) => m.id === a.priority[0]) : null;
    const items = [
      { label: t('Members & placement…'), title: a.memberBound ? t('starts each conversation on the account with the most room') : placementWords(mode, t) + (top ? ' — #1 ' + top.name : ''), action: () => this._poolMembersDialog(id, a, refresh) },
    ];
    if (a.memberBound) return items;   // B-4373 unit C (r7362): a member-bound pool has no link — nothing to switch, hot or cold: no hot item, no caption
    if (hotOk) items.push({ label: (a.hot ? '✓ ' : '') + t('Hot switch (no restart)'), action: () => patchPool({ hot: !a.hot }) });
    else items.push({ caption: t('Hot switch unavailable — every switch restarts the session'), title: t('The Codex app-server keeps its login in memory, so a re-pointed login never reaches a running session (verified) — switches restart the conversation via resume.') });
    return items;
  },
  // ── 'Exclude from pool “X”' (B-ad05): ONE click on the MEMBER's own ⋯ menu,
  // one item per pool that lists it — the owner had to find the pool's
  // Members… dialog to drop the credits member. An IMPLICIT pool (members:null
  // = every subscription, incl. future ones) becomes an EXPLICIT list minus
  // this one, and the toast says so (subscriptions added later no longer join
  // it). Same refusals and same re-target handling as the Members… dialog.
  _excludeFromPoolItems(a, allAccts, refresh) {
    if (!a || a.type !== 'subscription' || a.pooled) return [];
    const be = a.backend || 'claude';
    const pools = (allAccts || []).filter((p) => p.pooled && (p.backend || 'claude') === be
      && (Array.isArray(p.members) && p.members.length ? p.members.includes(a.id) : true));
    return pools.map((p) => ({
      label: t('Exclude from pool “{pool}”', { pool: p.name }),
      title: p.memberBound ? t('Removes “{name}” from the pool’s member list: new conversations of the pool no longer start on it; conversations already on it stay there.', { name: a.name })   // B-4373 unit C: nothing moves off a member-bound pool's account
        : t('Removes “{name}” from the pool’s member list. The pool’s conversations running on it move to another member at once — or, when no other member can take them, stop after their current turn and wait; conversations that picked it directly keep running on it.', { name: a.name }),
      action: async () => {
        let r;
        try {
          // B-6f71: this ONE out of what stands now — never the list as this page read it, and the hub judges what would be left (the last one, nobody signed in)
          r = await fetchJson('/api/accounts/pool/' + encodeURIComponent(p.id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ withoutMember: a.id }) });
          const why = r?.code === 'last_member' ? t('“{name}” is the pool’s only member — add another subscription first, or remove the pool.', { name: a.name })
            : r?.code !== 'none_signed_in' ? null : p.memberBound ? t('None of the selected members is signed in — the pool could start no conversation. Sign one in first.') : t('None of the selected members is signed in — the pool would keep billing its current (non-member) target. Sign one in first.');
          if (!r || r.error) { showToast(why || r?.error || t('Update failed'), { type: 'error', duration: 8000 }); return; }
        } catch (e) { showToast(e?.message || t('Update failed'), { type: 'error' }); return; }
        refresh?.();
        showToast(t('Excluded “{name}” from pool “{pool}”', { name: a.name, pool: p.name })
          + (!r.wasAll ? '' : ' — ' + t('the pool now lists its members explicitly (subscriptions added later no longer join it automatically)')), { duration: 7000 });
        { const kept = evictedWords(r?.evicted, t); if (kept) showToast(kept, { type: 'error', duration: 10000 }); } // the act's own answer: what could NOT leave it (verify r1)
        // B-ca30 (the owner's A, 主开发 r13566 (4)): the removed members' restarts this press handed to THIS page — run here (attended: not counted)
        if (r?.restart && Array.isArray(r.restart.affected)) oneAfterAnother(r.restart.affected, (sess) => this._poolColdRestart(sess, r.restart.poolId)).catch(() => { });   /* r13588 small 2: one after another */
        // narrowing away the current target re-points the pool IMMEDIATELY —
        // the same consequences as the Members… dialog's save (review B1)
        if (r?.retargeted) {
          const effHot = p.hotSupported !== false && !!p.hot;
          showToast(t('“{name}” now uses {target}', { name: p.name, target: r.retargeted.name || '?' }) + ((!effHot && r.affected?.length) ? ' — ' + t('restarting {n} conversation(s)…', { n: r.affected.length }) : ''), { duration: 6000 });
          if (!effHot) for (const sess of (r.affected || [])) this._poolColdRestart(sess, p.id);
        }
      },
    }));
  },
  // "+ Add pooled account…" — ONE dialog for both rosters, wording per backend.
  // api() (not fetchJson): a 400 from createPool ("no logged-in … to pool")
  // used to toast "Pooled account created" and create nothing.
  /** the B-f276 family (主开发 r2947 (2)): a change while the accounts are HELD — the dialog says so by name, nothing was changed, and Try
   *  again asks the list now (the server reads the file again by itself, off its loop) */
  async _accountsHeldDialog(refresh) {
    const torn = this._accounts?.held?.code === 'torn bytes';   // r3173 (1): torn bytes never lift by Try again — the words by the cause
    const again = await showConfirmDialog({ title: t('The accounts could not be read'), message: torn ? t('Nothing was changed. The accounts file is damaged and does not mend by itself — mend it or remove it, then restart VibeSpace.') : t('Nothing was changed. VibeSpace reads them again by itself; Try again shows whether they read now.'), confirmText: t('Try again') });
    if (!again) return;
    try { await this.refreshAccounts?.(); } catch { }
    refresh?.();
    if (this._accounts?.held) showToast(t('The accounts still could not be read — nothing was changed'), { type: 'warning' });
  },
  async _createPoolDialog(backend, refresh) {
    // B-4373 unit C (主开发 r9926): the words by the same DECLARED row as «Members & placement…» (a pool that lists no pay-as-you-go
    // keys is a ChatGPT login's pool), never the harness's name; a member-bound pool says its own line first (boundPoolLine)
    const codex = !billingRow(backend).apiKeys;
    const name = await showInputDialog({
      title: t('Pooled account'),
      label: boundPoolLine(backend) || (codex
        ? t('One account entry that internally switches between your logged-in ChatGPT accounts. Sessions pick it like any account; you (or auto-switching) choose which real account it currently uses — every switch restarts the session (Codex cannot switch hot).')
        : t('One account entry that internally switches between your logged-in subscriptions. Sessions pick it like any account; you (or later, auto-switching) choose which real subscription it currently uses.')),
      value: t('Pool'), confirmText: t('Create'),
    });
    if (name == null) return;
    try { await api('/api/accounts/pool', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, backend }) }); showToast(t('Pooled account created')); }   // B-4373 unit C: the roster's own harness, every time (the hub refuses one whose caps say no pool)
    catch (e) { showToast(e?.message || t('Create failed'), { type: 'error' }); }
    refresh?.();
  },
  _poolColdRestart(sess, poolId) {
    if (!sess.backendSessionId) return Promise.resolve(false); // nothing to resume by — leave it be (B-ca30 r13588: the answer a list waits on)
    const live = (this.sidebar?._allSessions || []).find((x) => x.webuiId === sess.serverId);
    if (live?.early?.fork || this._forkHolds?.({ backend: sess.backend, id: sess.backendSessionId, hostId: sess.host, except: sess.serverId, ask: false })) return Promise.resolve(false);   // row B-34bd: a waiting fork, or one whose fork waits: left as it runs, for it could not be started again
    const name = this.sidebar?.getCustomName?.({ backend: sess.backend, backendSessionId: sess.backendSessionId }) || live?.name || sess.name || '';
    if (sess.asked) return this._restartStillWanted(sess, name).then((yes) => (yes ? this._poolColdRestart({ ...sess, asked: 0 }, poolId) : false));   // B-4b27: the hub asked for it (`asked`): a page that slept makes none that was given up meanwhile
    try { window.__vsOp?.('pool-cold-restart', { pool: poolId, sid: sess.backendSessionId, serverId: sess.serverId, host: sess.host || null }); } catch {}   // behind the question: one for each restart that is made
    const mode = sess.mode || live?.webuiMode || 'chat';   // B-ca30 unit 2 (r9719 (a)): the press's restart carries its own mode (a page whose list has not drawn it yet)
    const finish = () => this.resumeSession(sess.backendSessionId, sess.cwd || live?.cwd || '', name, { mode, backend: sess.backend, backendSessionId: sess.backendSessionId, accountId: poolId, hostId: sess.host || undefined, excludeWebuiId: sess.serverId, unattended: true, ...(sess.own === true ? { statesAccount: true } : {}), ...(sess.model ? { model: sess.model, ...(sess.modelKept === true ? { modelKept: true } : {}) } : {}) }); // (q-053 P0b) a move to another provider names the model its list serves; nobody pressed it (r4 N3: the record's z, the person's window keeps the keys); `own` = the person moved THIS conversation (r15131: the newest act, over an account saved before it)
    let done = false, settle = () => { }; const ran = new Promise((r) => { settle = r; });   // B-ca30 (主开发 r13588 small 2): answered when its resume is asked — a list runs one after another
    const go = () => { if (done) return; done = true; try { this.ws.offGlobal(onExit); finish(); } finally { settle(true); } };   // 主开发 r13601 (1): answered in a finally — a resume call that throws never strands the rest of a handed list
    const onExit = (msg) => { if (msg.type === 'exited' && msg.sessionId === sess.serverId) setTimeout(go, 400); else if (msg.type === 'killed' && msg.reason === 'went-on' && msg.sessionId === sess.serverId) { done = true; this.ws.offGlobal(onExit); settle(false); } }; // let the CLI flush its transcript · row B-8656: the hub ended nothing: nothing is started behind it
    const end = () => {
      this.ws.onGlobal(onExit);
      this.killSession(sess.serverId, sess.backendSessionId);
      setTimeout(go, 15000); // a lost exited must not strand the restart
    };
    // row B-0848: a terminal's program may have gone on with another conversation: one look first, and then it is not ended (the pool asks again at its next decision)
    if (live && this._goesOnByItself?.(live)) this._restartId(live, sess.backendSessionId, { exact: true, quiet: sess.own !== true }).then((id) => { if (id) end(); else settle(false); }, end);
    else end();
    return ran;
  },
  /** B-4b27: is the restart the hub asked this page for still wanted? No answer is no: nothing is ended, and a person whose own press asked for it (`tell`, the hub's mark) hears so at once */
  async _restartStillWanted(sess, name) {
    try { return (await api('/api/accounts/pool-restart/take', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sid: sess.serverId, asked: sess.asked }) })).wanted === true; }
    catch { if (sess.tell) showToast(t('“{name}” was not restarted: VibeSpace did not answer, so nothing was ended.', { name: name || sess.serverId }), { type: 'error', duration: 10000 }); return false; }
  },
  /** r5855 (4): the update door's outcome, pushed by the hub to every open page — its words in a notice, the rows read again */
  _cliUpdateDone(msg) {
    const here = !!(msg && msg.backend && Object.hasOwn(this._cliUpdatePressed || {}, msg.backend));   // the press this page made, answered: its rows are read as that press's (row B-0577)
    if (msg && msg.backend && this._cliUpdatePressed) { const { [msg.backend]: _was, ...rest } = this._cliUpdatePressed; this._cliUpdatePressed = rest; }
    const label = (getBackendMeta(msg && msg.backend) || {}).label || String((msg && msg.backend) || '');
    showToast(cliUpdateWords(msg && msg.answer, { cli: label }), { duration: 15000 });
    this._cliRecheckDue = true; this._agentsRefreshHook?.({ byItself: !here });
  },
  /** …until the hub has none of these terminals any more, two seconds at most: what begins behind them may write into the folder they wrote into */
  async _terminalsGone(sids) {
    for (let i = 0; i < 20 && (this.sidebar?._webuiSessions || []).some((s) => s && sids.includes(s.id)); i++) await new Promise((r) => setTimeout(r, 100));
  },
  /** row B-6631: the terminals that install a program, as the hub's live list has them: a new one, or one that is gone, and the row is read again. One that is gone may have
   *  put the program there: the shell is asked anew then, as after the press that began it (kept for the next opening where Manage agents is closed) */
  _installsMoved(sessions) {
    const now = (sessions || []).filter((s) => s && installOf(s.purpose)).map((s) => s.id), was = this._installsSeen;
    this._installsSeen = now;
    if (!was || (was.length === now.length && was.every((id) => now.includes(id)))) return;
    if (was.some((id) => !now.includes(id))) this._cliRecheckDue = true;
    this._agentsRefreshHook?.({ byItself: true });
  },
  /** r5956 (e): a copy was chosen on some page — every open page reads its rows again */
  _cliCopiesChanged() { this._agentsRefreshHook?.({ byItself: true }); },
  /** r5907 (2): the page's link came back — a press whose push may have been missed is read again (the next draw reconciles it) */
  _cliUpdateLinkBack() {
    if (Object.keys(this._cliUpdatePressed || {}).length) this._agentsRefreshHook?.({ byItself: true });
  },
  // Pool MEMBERS dialog (user request): choose which subscriptions the pool
  // switches over. "All" = members:null in the store — a DYNAMIC default that
  // includes subscriptions added LATER (the user's 全选 semantics), not a
  // snapshot of today's list. Explicit selection = a narrowed fixed set;
  // narrowing away the current target re-points server-side (updatePool).
  // MEMBERS & PLACEMENT (2026-09-28): who is in the pool, and — with Manual priority —
  // in which order the pool uses them (the top usable member takes it; an exhausted one
  // hands over to the next; one that can serve again takes it back at each
  // conversation's next stop). Rows are the PURE model's (src/lib/pool-priority-model.js):
  // the place, the state in words (never greyed), a ⋯ menu with only what applies, a
  // drag handle — and on #1 "Move every conversation here now" (never greyed).
  async _poolMembersDialog(poolId, a, refresh, hand = null, read = null) {   // B-6f71, a save refused because the pool moved: hand = what the person had changed, read = the accounts as read since
    let list = read;
    if (!list) try { list = await accountsWithTails(); } catch { }
    if (!list?.accounts) { showToast(t('Could not load accounts'), { type: 'error' }); return; }   // (r3945) the roster's own read: GET /api/accounts + the PERSON's tails (B-ba7d) laid on its rows
    // Members are the pool's OWN backend's logins (a codex pool switches
    // among ChatGPT accounts — 2.369.18; the dialog was claude-only)
    const be = a?.backend || 'claude';
    // B-4373 unit C (主开发 r7362): the dialog's parts come from DECLARED rows, never the harness's name — the descriptor's billing
    // row says whether a pool of it may list pay-as-you-go keys (`apiKeys`: without them no keys list, no paid-overage row, and the
    // save sends neither); the hub's row says whether the pool is MEMBER-BOUND (`bound`, below: the members alone)
    const codex = !billingRow(be).apiKeys;
    const effHot = a?.hotSupported !== false && !!a?.hot;
    const subs = (list?.accounts || []).filter((x) => x.type === 'subscription' && (x.backend || 'claude') === be && !x.pooled);
    const fresh = (list?.accounts || []).find((x) => x.id === poolId) || a || {};
    // B-4373 unit C (r7362): a MEMBER-BOUND pool's dialog is its MEMBERS only — no placement radio, no order or its drag, no keys
    // list, no paid-overage row, no per-member gather / pin item (its routes refuse them `member_bound`); the «All» box and Save stay
    const bound = !!(fresh.memberBound || a?.memberBound);
    const parts = poolDialogParts({ bound });
    const boundLogin = t(billingRow(be).accountLogin || billingRow(be).globalLogin);
    // lane dialog-unsaved-guard: members / placement / order changed and not saved ⇒ ✕ / Esc / the backdrop asks
    // not the subject: hand — what the person had changed in THIS pool's form, handed over by its own refused Save, which closes that form first
    // not the subject: read — the accounts as that Save read them again: with it nothing is awaited between the close and this form
    const { body, close, live, raised } = createModalShell({ id: 'pool-members-dialog', key: poolId, title: t('Pool members — {name}', { name: a?.name || '' }), minWidth: '460px', escapeToClose: true,   // not the subject: a — the pool's own row as the list drew it (its id is the key)
      unsaved: { isDirty: () => JSON.stringify(st) !== st0, save: () => save() }, kind: 'form' });
    if (raised) return null;   // raised: the same subject's form, as it was
    const explicit = Array.isArray(fresh.members) && fresh.members.length ? fresh.members : null;
    // the dialog's own state; nothing is saved until Save (the one act — gather — is immediate)
    const st = {
      all: !explicit,
      checked: explicit ? explicit.slice() : subs.map((x) => x.id),
      picked: explicit ? explicit.slice() : null,   // lane ui-controls-and-bugs (the walk's MAJOR): the person's own list, kept apart while «All» is on
      mode: Array.isArray(fresh.priority) && fresh.priority.length ? 'priority' : 'automatic',
      order: Array.isArray(fresh.priority) ? fresh.priority.slice() : [],
      cross: fresh.crossProvider === 'allow' ? 'allow' : 'never',   // (B-d578 F3b) «Ask me first» stays the default (r3316 (4))
      billing: fresh.billedLastResort === 'never' ? 'never' : 'allow',   // (B-87fd (1)) «Go on, billed» stays the default (r5472)
      boundMove: fresh.boundMove === 'allow' ? 'allow' : 'ask',   // B-4373 step 2 (r13915): «Ask me first» stays the default (a member-bound pool's row only)
      fb: Array.isArray(fresh.fallbackProviders) ? fresh.fallbackProviders.map((x) => x.id) : [],
    };
    const fbChoices = codex ? [] : fallbackChoicesWithListed(list?.providerRows, be, fresh.fallbackProviders);   // (r3886 (C)) every listed provider shown, a gone one with its word
    for (const c of fbChoices) if (!c.tail) c.tail = tailOf(c.id);   // (r3945) a listed key the roster does not offer now: its tail from the same read, if it gave one
    const fbUnread = codex ? null : (list?.providersUnread || null);   // (r3886 (B)) the provider store's own words while it cannot be read
    const fbDamaged = codex ? null : (list?.providersDamaged || null);   // (r3908 (2)) lifted EMPTY over torn bytes: the SAME fact the hub's refusal reads
    const fbLock = fbUnread || fbDamaged ? fallbackLockWords({ unread: fbUnread, damaged: fbDamaged }, t) : null;
    const cross0 = st.cross, fb0 = st.fb.slice();   // (r3886 (A)) the switch and the list as the dialog OPENED: a save sends only what changed
    const billing0 = st.billing;   // (B-87fd (1)) the owner's setting as the dialog OPENED
    const boundMove0 = st.boundMove;   // B-4373 step 2 (r13915): the member-bound pool's row as the dialog OPENED
    let crossTouched = holds(hand, 'cross'), fbTouched = holds(hand, 'fb'), billingTouched = holds(hand, 'billing'), boundMoveTouched = holds(hand, 'boundMove'), membersTouched = holds(hand, 'members'), orderTouched = holds(hand, 'order');   // (r3908 (1)) what the person touched is sent with its opening value
    const membersRead = { all: st.all, ids: st.checked.slice() }, priorityRead = st.order.slice();   // B-6f71: the members and their order as the dialog READ them
    const st0 = JSON.stringify(st);
    let saving = false;   // a Save is out: its button is dead, over a redraw too
    if (hand) keepPoolHand(st, hand, { ids: subs.map((x) => x.id), keys: fbLock ? null : fbChoices.map((c) => c.id) });
    const allWords = bound ? t('All {login} accounts', { login: boundLogin }) : codex ? t('All ChatGPT accounts') : t('All subscriptions');
    const savedNow = () => poolSavedNow({ now: JSON.parse(st0), st, hand, nameOf: (id) => subs.find((x) => x.id === id)?.name, keyName: (id) => fbChoices.find((c) => c.id === id)?.name, allWords }, t), beside = (x) => poolSavedNowHtml(x, t, escHtml);
    const nowSec = () => Date.now() / 1000;
    const stateOf = (id) => { const x = subs.find((y) => y.id === id) || {}; return (bound ? boundMemberState : memberState)({ serve: x.serve || null, refused: !!x.signInRefused, loggedIn: signinUnread(x) ? true : !!x.loggedIn, loginState: x.loginState || null, usage: this._accountUsage?.[id] || null, nowSec: nowSec() }); };
    const fmtTime = (ms) => when(ms);
    const draw = () => {
      // B-2083 unit B: how many live conversations of THIS pool are pinned to each member (the row's «Back to automatic» shows only then)
      const pinnedHere = (id) => (this.sidebar?._webuiSessions || []).filter((x) => x && x.accountId === poolId && x.poolPin && x.poolPin.memberId === id).length;
      const rows = priorityRows({ members: subs, checked: st.checked, order: st.order, mode: st.mode, current: fresh.current || null, stateOf, pinnedHere }).map((r) => (parts.memberActs ? r : { ...r, actions: [] }));
      const now = savedNow();   // B-6f71: beside each field the person had changed when the pool moved, what is saved now
      body.innerHTML = `
      <div class="usage-note">${escHtml(bound ? boundPoolLine(be) : codex ? t('The pool switches between these ChatGPT accounts. Not-signed-in accounts are skipped until they log in.') : t('The pool switches between these subscriptions. Not-signed-in accounts are skipped until they log in.'))}</div>
      ${!parts.placement ? '' : `<div class="pool-place-row" role="radiogroup" aria-label="${escHtml(t('Placement'))}">
        <label class="pool-place-opt"><input type="radio" name="pool-place" value="automatic" ${st.mode === 'automatic' ? 'checked' : ''}><span><b>${escHtml(t('Automatic'))}</b><br><span class="pool-mem-sub">${escHtml(t('the pool picks: the member whose weekly quota resets soonest'))}</span></span></label>
        <label class="pool-place-opt"><input type="radio" name="pool-place" value="priority" ${st.mode === 'priority' ? 'checked' : ''}><span><b>${escHtml(t('Manual priority'))}</b><br><span class="pool-mem-sub">${escHtml(t('your order: the top usable member serves; an exhausted one hands over to the next and takes back at each conversation’s next stop'))}</span></span></label>
      </div>`}
      <label class="pool-mem-row pool-mem-all"><input type="checkbox" id="pool-mem-all" ${st.all ? 'checked' : ''}>
        <span><b>${escHtml(bound ? t('All {login} accounts', { login: boundLogin }) : codex ? t('All ChatGPT accounts') : t('All subscriptions'))}</b><br><span class="pool-mem-sub">${escHtml(t('including accounts you add in the future'))}</span></span></label>
      ${st.all && subs.length ? `<div class="usage-note pool-mem-all-note">${escHtml(bound ? t('Every {login} account is in the pool, including ones you add later', { login: boundLogin }) : codex ? t('Every ChatGPT account is in the pool, including ones you add later') : t('Every subscription is in the pool, including ones you add later'))}</div>` : ''}
      <div class="pool-mem-list">${rows.map((r) => { const w = rowWords(r, t, { fmtTime }); return `
        <div class="pool-mem-row pool-prio-row${r.place ? ' ranked' : ''}" data-id="${escHtml(r.id)}"${r.place ? ' draggable="true"' : ''}>
          ${r.place ? `<span class="pool-prio-grip" title="${escHtml(t('Drag to reorder'))}" aria-hidden="true">⋮⋮</span>` : ''}
          ${st.all ? '' : `<input type="checkbox" class="pool-mem-cb" data-id="${escHtml(r.id)}" ${r.checked ? 'checked' : ''} aria-label="${escHtml(r.name)}">`}
          <span class="pool-prio-place">${escHtml(w.place)}</span>
          <span class="pool-prio-name">${escHtml(w.name)}${r.sub ? ` <span class="pool-mem-sub">${escHtml(r.sub)}</span>` : ''}<br><span class="pool-mem-sub pool-prio-state" data-state="${escHtml(r.state?.code || '')}">${escHtml(w.state)}${w.note ? ' · ' + escHtml(w.note) : ''}</span></span>
          ${r.actions.length ? `<button class="agent-btn pool-prio-menu" data-id="${escHtml(r.id)}" title="${escHtml(t('More actions'))}" aria-label="${escHtml(t('More actions'))}">⋯</button>` : ''}
        </div>`; }).join('')}
        ${subs.length ? '' : `<div class="empty-hint">${escHtml(t('No subscription accounts yet'))}</div>`}</div>${beside(now.members)}${beside(now.order)}
      ${!parts.keys ? '' : fallbackSectionHtml({ codex, cross: st.cross, picked: st.fb, choices: fbChoices, unread: fbUnread, damaged: fbDamaged, besideSwitch: beside(now.cross), besideList: beside(now.fb) }, t, escHtml)}
      ${billingRowHtml({ codex, billing: st.billing }, t, escHtml)}${beside(now.billing)}
      ${boundMoveRowHtml({ bound, boundMove: st.boundMove }, t, escHtml)}${beside(now.boundMove)}
      <div class="dialog-buttons"><button class="btn-create" id="pool-mem-save"${saving ? ' disabled' : ''}>${escHtml(t('Save'))}</button></div>`;
      wire(rows);
    };
    const wire = (rows) => {
      // (B-d578 F3b) the section: the switch, the list (≤ FALLBACK_MAX; the ninth refused in words; a provider that cannot start says why)
      for (const r of body.querySelectorAll('input[name="pool-fb-mode"]')) r.onchange = () => { st.cross = r.value === 'allow' ? 'allow' : 'never'; crossTouched = true; draw(); };
      for (const r of body.querySelectorAll('input[name="pool-bill-mode"]')) r.onchange = () => { st.billing = r.value === 'never' ? 'never' : 'allow'; billingTouched = true; draw(); };
      for (const r of body.querySelectorAll('input[name="pool-bound-mode"]')) r.onchange = () => { st.boundMove = r.value === 'allow' ? 'allow' : 'ask'; boundMoveTouched = true; draw(); };   // B-4373 step 2 (r13915)
      for (const cb of body.querySelectorAll('.pool-fb-cb')) cb.onchange = () => {
        const id = cb.dataset.id, c = fbChoices.find((x) => x.id === id);
        if (fbLock) { cb.checked = st.fb.includes(id); showToast(fbLock, { type: 'error' }); return; }   // (r3886 (B), r3908 (2)) no change of the list while the store cannot be read — the hub's own fact, its words
        fbTouched = true;
        if (cb.checked && !st.fb.includes(id)) {
          if (st.fb.length >= FALLBACK_MAX) { cb.checked = false; showToast(t('A pool lists at most {n} pay-as-you-go API keys — remove one first', { n: FALLBACK_MAX }), { type: 'error' }); return; }
          st.fb.push(id);
          if (c && !c.ready) { const why = fallbackNotReadyWords(c.notReady, t); if (why) showToast(why, { type: 'info' }); }
        } else if (!cb.checked) st.fb = st.fb.filter((x) => x !== id);
        draw();   // (r3945 (3)) the row stands where the pool will use it: the checked ones first, in the list's order
      };
      for (const r of body.querySelectorAll('input[name="pool-place"]')) r.onchange = () => {
        st.mode = r.value; orderTouched = true;
        // ON seeds the order with the member the pool sits on at the top (nothing moves
        // by the switch itself); OFF clears it
        st.order = st.mode === 'priority' ? seedPriority({ current: fresh.current || null, memberIds: subs.map((x) => x.id).filter((id) => st.checked.includes(id)) }) : [];
        draw();
      };
      const allCb = body.querySelector('#pool-mem-all');
      // ticking ALL keeps the person's own list aside; unticking brings THAT list back — never every subscription silently ticked
      allCb.onchange = () => { st.all = allCb.checked; membersTouched = true; if (st.all) { st.picked = st.checked.slice(); st.checked = subs.map((x) => x.id); } else if (st.picked) st.checked = st.picked.slice(); draw(); };
      for (const cb of body.querySelectorAll('.pool-mem-cb')) cb.onchange = () => {
        const id = cb.dataset.id; membersTouched = true;
        st.checked = cb.checked ? [...new Set([...st.checked, id])] : st.checked.filter((x) => x !== id);
        if (st.mode === 'priority') st.order = cb.checked ? [...st.order.filter((x) => x !== id), id] : st.order.filter((x) => x !== id);
        draw();
      };
      for (const b of body.querySelectorAll('.pool-prio-menu')) b.onclick = (e) => {
        e.stopPropagation();
        const row = rows.find((x) => x.id === b.dataset.id);
        const rect = b.getBoundingClientRect();
        showContextMenu(rect.left, rect.bottom + 4, row.actions.map((ac) => ({
          label: t(ac.key, ac.params || {}),
          action: () => {
            if (ac.act === 'gather') { close(); this._poolGather(poolId, row.id, row.name, a?.name || '', effHot); return; }
            if (ac.act === 'pin-all') { close(); this._poolPinAll(poolId, row.id, row.name, a?.name || ''); return; }   // B-2083 unit B
            if (ac.act === 'pin-clear') { close(); this._poolPinClear(poolId, row.id, row.name, a?.name || ''); return; }
            st.order = movePriority(st.order, row.id, ac.act); orderTouched = true; draw();
          },
        })));
      };
      // drag to reorder (the menu is the path that works everywhere — a phone has no drag)
      let dragId = null;
      for (const el of body.querySelectorAll('.pool-prio-row.ranked')) {
        el.addEventListener('dragstart', (e) => { dragId = el.dataset.id; try { e.dataTransfer.setData('text/plain', dragId); } catch { } });
        el.addEventListener('dragover', (e) => { if (dragId) e.preventDefault(); });
        el.addEventListener('drop', (e) => {
          e.preventDefault();
          const to = el.dataset.id;
          if (!dragId || dragId === to) return;
          const rest = st.order.filter((x) => x !== dragId);
          rest.splice(rest.indexOf(to), 0, dragId);
          st.order = rest; orderTouched = true; dragId = null; draw();
        });
      }
      body.querySelector('#pool-mem-save').onclick = save;
    };
    const send = async () => {
      // nobody ticked is no pool, and never «all»: said here, before the store refuses the empty list
      const whoTouched = membersTouched || orderTouched, members = st.all ? null : st.checked.slice(), judged = whoTouched ? members : null;   // B-6f71: a list nobody touched is not sent, so it is not judged here
      if (judged && !judged.length) { showToast(t('Pick at least one member (or choose All)'), { type: 'error' }); return false; }
      // review B2: a selection with ZERO signed-in members can never take over
      // — the pool would keep billing the current (now non-member) target
      // while the row still shows it, with nothing telling the user why
      if (judged && !judged.some((mid) => { const x = subs.find((y) => y.id === mid); return !!(x && (x.loggedIn || signinUnread(x))); })) {   // B-360d
        showToast(bound ? t('None of the selected members is signed in — the pool could start no conversation. Sign one in first.') : t('None of the selected members is signed in — the pool would keep billing its current (non-member) target. Sign one in first.'), { type: 'error', duration: 8000 }); return;
      }
      const priority = st.mode === 'priority' ? st.order.filter((id) => (members ? members.includes(id) : true)) : [];
      if (whoTouched && st.mode === 'priority' && !priority.length) { showToast(t('Put at least one member in the order (or choose Automatic)'), { type: 'error' }); return; }
      let r;
      try {
        r = await fetchJson('/api/accounts/pool/' + encodeURIComponent(poolId), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(poolSaveBody({ members, priority, codex, cross: st.cross, fb: st.fb, cross0, fb0, crossTouched, fbTouched, billing: st.billing, billing0, billingTouched, boundMove: bound ? st.boundMove : undefined, boundMove0, boundMoveTouched, membersRead, priorityRead, membersTouched: whoTouched, ordered: !bound })) });   // (B-d578 F3b) the switch and the list ride the same save
        if (r?.code === 'pool_changed_elsewhere') {   // (r3908 (1), B-6f71) the person chooses again on what is true, their own changes kept
          let again = null; try { again = await accountsWithTails(); } catch { }
          const there = live();   // closed while the pool was read again: what the person let go does not come back in a new dialog
          showToast(poolMovedWords(r.field, t, there ? !!again?.accounts : null), { type: 'error', duration: 8000 });
          if (!there || !again?.accounts) return;   // not read: this dialog stays with what the person changed; the next Save is refused again and reads anew
          close(); this._poolMembersDialog(poolId, a, refresh, poolHandOf(st, { members: membersTouched, order: orderTouched, cross: crossTouched, fb: fbTouched, billing: billingTouched, boundMove: boundMoveTouched }, JSON.parse(st0), hand), again); return;
        }
        if (!r || r.error) { showToast(r?.error || t('The server did not answer. What you changed may have been saved all the same: press Save again to be sure.'), { type: 'error', duration: 8000 }); return; }   // that press is taken where it was saved: what is asked stands
      } catch (e) { showToast(e?.message || t('Update failed'), { type: 'error' }); return; }
      close(); refresh?.();
      showToast(!whoTouched ? t('Saved.') : (members ? t('Pool members updated ({n} selected)', { n: members.length }) : bound ? t('Pool set to all {login} accounts (incl. future ones)', { login: boundLogin }) : codex ? t('Pool set to all ChatGPT accounts (incl. future ones)') : t('Pool set to all subscriptions (incl. future ones)')) + (bound ? '' : ' · ' + placementWords(st.mode, t)));
      { const kept = evictedWords(r?.evicted, t); if (kept) showToast(kept, { type: 'error', duration: 10000 }); } // the act's own answer: what could NOT leave a removed member (verify r1)
      // B-ca30 (the owner's A, 主开发 r13566 (4)): the removed members' restarts this press handed to THIS page — run here (attended: not counted)
      if (r?.restart && Array.isArray(r.restart.affected)) oneAfterAnother(r.restart.affected, (sess) => this._poolColdRestart(sess, r.restart.poolId)).catch(() => { });   /* r13588 small 2: one after another */
      // Narrowing away the current target re-points the pool IMMEDIATELY —
      // same consequences as an explicit target switch (review B1): tell the
      // user, and cold-restart affected conversations unless the pool is hot
      // (effHot: a codex pool's `hot` flag is inert — always restart).
      if (r?.retargeted) {
        showToast(t('“{name}” now uses {target}', { name: a?.name || '', target: r.retargeted.name || '?' }) + ((!effHot && r.affected?.length) ? ' — ' + t('restarting {n} conversation(s)…', { n: r.affected.length }) : ''), { duration: 6000 });
        if (!effHot) for (const sess of (r.affected || [])) this._poolColdRestart(sess, poolId);
      }
    };
    const save = oneSave(send, (on) => { saving = on; const b = body.querySelector('#pool-mem-save'); if (b && on) b.disabled = true; else if (b) b.disabled = false; });
    draw();
  },

  /** SIGN IN ON {host} AS ONE NAMED ACCOUNT, into its own folder there — the machine's «+ Add account…» item, a Claude row's ⋯ and a ChatGPT
   *  row's ⋯ on that machine, and the button on a start refused because that folder holds another account's sign-in (row B-9f45), New Session's
   *  held press included: one act for all five. For Claude it is `claude auth login` with CLAUDE_CONFIG_DIR set to that folder (the helper), so it writes the login AND the
   *  settings file that names its account — not a `/login` inside a conversation, which writes the login alone */
  _loginOnHostAs({ hostId, hostLabel, id, name, backend = 'claude' }) {
    const home = getBackendMeta(backend)?.hostSignIn || null, login = home ? remoteHomeLoginCommand(home, id) : remoteClaudeSubscriptionLoginCommand(id);
    if (login.attempt) this._watchHostLogin(hostId, hostLabel, id, login.attempt);   // the Claude helper's own completion mark; a program's own command leaves none
    this.openSignInTerminal(undefined, { hostId, initialCommand: login.command });
    showToast(t('Sign in as “{name}” in the terminal — this login lives ON {host} only; the machine’s own login is untouched.', { name, host: hostLabel }), { duration: 7000 });
  },
  _watchHostLogin(hostId, hostLabel, accountId = null, loginAttempt = null) {
    if (!hostId) return;
    if (this._hostLoginWatch) { clearInterval(this._hostLoginWatch); this._hostLoginWatch = null; }
    const sig = (r) => (r && !r.error)
      ? [r.credsMtime || 0, r.codexAuthMtime || 0, r.subscription?.loggedIn ? 1 : 0, r.subscription?.email || '', r.codex?.email || '', (r.hostSubs || []).join('+')].join('|')
      : null;
    // Baseline = the FIRST SUCCESSFUL poll (t≈6s), never a pre-click fetch:
    // (a) a transient probe failure at t0 must not make the first good poll
    // of the UNCHANGED login read as "updated" (review-confirmed); (b) the
    // login terminal's claude may refresh its own token at startup, bumping
    // credsMtime seconds in — baselining after that absorbs it, while a real
    // OAuth login takes ≥15-30s and still lands after the baseline.
    let baseSig = null;
    let tries = 0;
    let latest = null;   // the machine's newest answer
    const complete = (machineLoginChanged) => {
      clearInterval(this._hostLoginWatch); this._hostLoginWatch = null;
      // B-9f45: the answer that ended the watch is the newest word on that machine's accounts — a conversation refused over the sign-in that
      // stood there before asks again on it: its bar turns back into Resume, and the act's own bar goes (not where that answer still says no)
      if (latest?.ownLogins) delete this._hostUnheard?.[hostId], this._hostOwnLogins = { ...(this._hostOwnLogins || {}), [hostId]: latest.ownLogins };   // …and on whose that machine's own login is now (B-a69b)
      if (latest?.verdicts) { this._hostVerdicts = { ...(this._hostVerdicts || {}), [hostId]: latest.verdicts }; const of = accountId && latest.verdicts[accountId]?.usable !== false ? `${hostId} ${accountId}` : ''; for (const v of this.sessions?.values?.() || []) v?._signInDone?.(of); }
      if (machineLoginChanged) (this._hostLoginSeenAt ||= {})[hostId] = Date.now();
      showToast(t('✓ Login on {host} updated', { host: hostLabel }), { duration: 5000 });
      // Refresh the open Agents surface in place, else reopen it (the wizard
      // pattern). Since 2.245.0 the surface stacks EVERY machine's section, so
      // there's no machine selection to force — a plain refresh shows it.
      if (latest && !latest.error) ((this._agentsRead ||= {})[hostId] ||= {}).accounts = { at: Date.now(), r: latest };   // the watch's own answer: what the redraw below shows where that machine lets nobody look unasked
      if (!this._agentsRefreshHook?.({ byItself: true })) this._showAgentsDialog({ opener: 'system' });   // (a login the WATCH noticed re-opens it: the system's open — lane dialog-yield r3)
    };
    this._hostLoginWatch = setInterval(async () => {
      // Silent give-up is the failure mode here (the user was told VibeSpace
      // notices the login by itself): an on-host sign-in that lands after
      // ~5 min never refreshed the surface and nothing said the watch ended.
      if (++tries > 50) {
        clearInterval(this._hostLoginWatch); this._hostLoginWatch = null;
        showToast(t('Stopped watching {host} for the login after 5 min. If you finished signing in there, press Re-check to pick it up.', { host: hostLabel }), { type: 'error', duration: 10000 });
        this._agentsRefreshHook?.({ byItself: true }); // one last repaint in case it did land
        return;
      }
      let cur = null;
      try { cur = await fetchJson(`/api/hosts/${encodeURIComponent(hostId)}/accounts-status`); } catch { return; }
      latest = cur; sayHostFoldUnjudged(hostId, cur);   // B-360d: the host's fold could not compare these rows — said
      if (accountId && loginAttempt) {
        const loginStatus = cur?.hostSubLoginStatus?.[accountId];
        // A named-account helper owns its exact completion signal (PR #23).
        // Never let another account/global refresh satisfy this watcher, and
        // do not lose a fast login that completed before the first poll.
        if (!loginStatus || loginStatus.attempt !== loginAttempt || loginStatus.state === 'running') return;
        if (loginStatus.state === 'error') {
          clearInterval(this._hostLoginWatch); this._hostLoginWatch = null;
          showToast(t('Subscription login could not be saved. Check the login terminal for details, then try again.'), { type: 'error', duration: 8000 });
          return;
        }
        if (loginStatus.state === 'success') complete(false);
        return;
      }
      const s = sig(cur);
      if (s === null) return;
      if (baseSig === null) { baseSig = s; return; }
      if (s === baseSig) return;
      // Stamp for the roster's identity-freshness note — ONLY when the
      // MACHINE login itself changed (a per-account host login landing is
      // the last sig field; it must not arm the CLI-login row's amber
      // "login changed" note). Local clocks only — remote mtimes rotate on
      // normal token refresh and skew.
      const machinePart = (x) => x.split('|').slice(0, 5).join('|');
      complete(machinePart(s) !== machinePart(baseSig));
    }, 6000);
  },

  // ── Codex/OpenAI accounts roster (rendered UNDER Codex in Manage Agents).
  // Same unified model as the Anthropic roster: the peer "CLI login" row is
  // the SELECTED machine's own codex login; the named ChatGPT accounts below
  // are stored by VibeSpace (machine-independent, ship per session). No usage
  // bars (OpenAI quota isn't polled).
  // Compact per-account usage readout (mini donuts, same visual language as
  // the taskbar quota pies) shared by the Claude and Codex rosters. Data:
  // Claude = the passive statusline cache; Codex = the per-account rate-limit
  // buckets (both ride /api/usage). Scoped weekly buckets (e.g. Fable, Codex's
  // Spark) get their own donut when present. `backend` = the harness whose
  // reading this is — its caps row decides whether a reading naming no
  // model-scoped cap is NOT READ (only the ⟳ read can answer it), i.e. whether
  // it gets the not-read cap ring (absent = claude, capsOf's own rule; the
  // Codex roster passes 'codex').
  _acctUsageHtml(u, est, probeNote = null, backend = null) {
    if (!u) return '';
    // B-6a92: a row whose own window is UNKNOWN says so by the other account's name first; its own last reading (if any) follows —
    // never the other account's numbers (the engine never filed them)
    // B-6a92: the cell keeps the row's OWN last reading only; the words of its unknown window are the row's own line
    // (acct-key-foreign, under its name) — never squeezed into the cell, and never «no reading yet» (sessions DO use it)
    if (u.windowUnknown) {
      // B-6a92 (主开发 r2688 (2)): held on ANOTHER account's instant — its last reading froze and may be that account's numbers;
      // the pool reads none for it, and neither does the cell (the row's own line says why)
      if (u.windowUnknown.by === 'same-instant') return '';
      const own = { ...u }; delete own.windowUnknown;
      const unread = !Array.isArray(own.windows) && quotaModel.memberProofState(own, Date.now()) === 'unread';
      return unread ? '' : this._acctUsageHtml(own, est, probeNote, backend);
    }
    const now = Date.now();
    // a reading that states no window at all is NO READING (quota-model memberProofState) — words, never 0 % donuts (r2)
    if (!Array.isArray(u.windows) && quotaModel.memberProofState(u, now) === 'unread') return unreadUsageHtml();
    const pct = (x) => Math.min(100, Math.round(x?.usedPercent ?? ((x?.utilization || 0) * 100)));
    // Reset countdown (2.268.7, user request — THIS surface, not the popup;
    // 2026-09-14: UNDER EVERY DONUT, owner: "把每个进度条的刷新时间都展示出来,
    // 同时不能让画面太挤" — one compact token per bucket, `bucketEta` in
    // src/lib/usage-eta.js). resetsAt is unix SECONDS in the usage cache;
    // tolerate ms just in case. The tooltip keeps the full "resets in …".
    const resetMs = (x) => bucketResetMs(x);
    const fmtEta = (ms) => {
      const sec = Math.max(0, Math.round((ms - now) / 1000));
      const dd = Math.floor(sec / 86400), hh = Math.floor((sec % 86400) / 3600), mm = Math.floor((sec % 3600) / 60);
      return dd ? `${dd}d${hh}h` : hh ? `${hh}h${mm}m` : `${mm}m`;
    };
    const etaTip = (x) => { const ms = resetMs(x); return ms && ms > now + ETA_MIN_MS && bucketMayNameDeadline(x) ? ' · ' + t('resets in {dur}', { dur: fmtEta(ms) }) : ''; };
    const pressure = (eff) => eff > 95 ? 'var(--red,#e55)' : eff > 80 ? 'var(--yellow,#e5c07b)' : 'var(--green,#3fb950)';
    // With a dead-reckoning estimate (B-fcff v2): DARK arc = confirmed reading,
    // LIGHT arc = estimated delta since; after a window reset (est < reading —
    // the clean discriminator) the reading no longer applies, dark collapses to
    // 0 and the whole arc renders light. Dashed ring marks "estimating".
    // Each donut is a COLUMN (`.acct-donut-col`): the donut on top, its own
    // compact reset countdown below (`.acct-donut-eta`, ≈8px), coloured by the
    // bucket's pressure from 80 % up and text-secondary below that. The label
    // is rendered ONLY when the bucket may name a deadline — an 'empty'
    // window's reset slides with the clock (B-8b12) and a missing/passed reset
    // is not a countdown — and the column keeps its height either way so the
    // rows stay aligned.
    // A RESET NOT YET CONFIRMED (lane reset-unproven): a bucket whose reset landed since its reading is drawn RESET —
    // 0 % used, a dashed muted ring, a reset glyph under it, the words in its tooltip — never the stale pre-reset arc
    // `readAt` = the bucket's reading instant: the cap ring hands its own (capRing: `scopedFetchedAt || fetchedAt`, the popup's)
    // L3 (lane account-reset-door r2): each lane dated by ITS window (quotaModel.lanesOfReading) — a cap the statusline just
    // read is not «14 h old» because the file's scopedFetchedAt is
    const laneAts = new Map(quotaModel.lanesOfReading(u).map((x) => [x.lane, Math.max(Number(x.at) || 0, Number(u.lanesReadAt?.[x.lane]) || 0)]));   // …or when it was last STATED (r3)
    const laneOfDonut = (x0) => (x0 && x0 === u.fiveHour ? 'plan:5h' : x0 && x0 === u.sevenDay ? 'plan:7d' : x0 && x0.name ? quotaModel.laneOfBucket(u, 'scoped', x0.name) : null);
    const donut = (label, x0, tipName, est0, readAt = u.fetchedAt) => {
      const v = bucketView(quotaModel, x0, est0, now, { readAt });
      const x = v.reading, estBucket = v.est;
      const pair = estDisplayPair(x, estBucket);
      const p = pair.estPct != null ? pair.darkPct : pct(x);
      const eff = pair.estPct ?? p;
      const c = pressure(eff);
      const light = `color-mix(in srgb, ${c} 38%, var(--bg-input))`;
      const bg = pair.estPct != null && pair.estPct > pair.darkPct
        ? `conic-gradient(${c} ${Math.round(p * 3.6)}deg, ${light} ${Math.round(p * 3.6)}deg ${Math.round(pair.estPct * 3.6)}deg, var(--bg-input) ${Math.round(pair.estPct * 3.6)}deg)`
        : `conic-gradient(${c} ${Math.round(p * 3.6)}deg, var(--bg-input) ${Math.round(p * 3.6)}deg)`;
      const tip = (v.served ? `${escHtml(tipName || label)}: ${escHtml(t('reset — a conversation ran on it at {time}; its figure shows at its next reading', { time: resetInstantText(v.served, now) }))}`   // 主开发 r8808 (10)
        : v.unconfirmed ? `${escHtml(tipName || label)}: ${escHtml(unconfirmedText(v, { t, nowMs: now }))}${pair.estPct != null ? ' · ' + escHtml(t('est {pct}%', { pct: pair.estPct })) : ''}`
        : typeof x?.tip === 'string' ? escHtml(x.tip) // an on-demand window says itself (onDemandUsageView)
        : pair.estPct != null
        ? `${escHtml(tipName || label)}: ${p}% · ${escHtml(t('est {pct}%', { pct: pair.estPct }))}${pair.rolled ? ' · ' + escHtml(t('window reset since last reading')) : ''}`
        : `${escHtml(tipName || label)}: ${p}%`) + escHtml(etaTip(x));
      const guessW = guessText(x0, { t, name: tipName || label });   // r8321 (3): a guessed mark says so on its ring — in ONE word (主开发 r8687: its sentence is said once, by the «guessed» mark under it)
      const eta = bucketEta(x, now);
      // 2026-09-16 (owner: 排版非常歪): a label-less column renders an EMPTY SLOT of
      // the label's height, so every donut sits at the same y whether or not
      // its bucket names a deadline (the min-height alone kept the ROW height
      // equal while the donut floated above an empty gap).
      const etaHtml = v.unconfirmed || v.served ? `<span class="acct-donut-eta acct-donut-reset" aria-hidden="true">${UI_ICONS.refresh}</span>`
        : eta ? `<span class="acct-donut-eta" style="color:${eff >= 80 ? c : 'var(--text-secondary)'}">${escHtml(eta)}</span>` : '<span class="acct-donut-eta-slot" aria-hidden="true"></span>';
      // L3 (lane account-reset-door): a lane whose own reading is far older than the row's freshest says so ON ITSELF
      const lk = laneOfDonut(x0);
      // the badge is a MARK (m / h / d in every language — the owner's «不如还是继续用 h/d», like the counts under the rings); the ring's
      // tooltip keeps the sentence in the interface's words
      const staleOf = (tt) => (lk && laneAts.get(lk) ? staleLaneAge(laneAts.get(lk), Math.max(0, ...laneAts.values()), now, { t: tt }) : '');
      const stale = staleOf(markT);
      const staleTip = stale ? ' · ' + escHtml(t('read {age} ago', { age: staleOf(t) })) : '';
      return `<span class="acct-donut-col${stale ? ' acct-donut-aged' : ''}"><span class="acct-usage-donut${pair.estPct != null ? ' acct-donut-est' : ''}${v.unconfirmed ? ' acct-donut-unconfirmed' : ''}${v.served ? ' acct-donut-served' : ''}${guessW ? ' acct-donut-guessed' : ''}" title="${tip}${staleTip}${guessW ? ' · ' + escHtml(t('guessed')) : ''}" style="background:${bg}"><span>${escHtml(label)}</span></span>${stale ? `<span class="acct-donut-age" aria-hidden="true">${escHtml(stale)}</span>` : ''}${etaHtml}</span>`;
    };
    // an ON-DEMAND reading (onDemandUsageView) names its own windows; every other row is the 5h + 7d (+ scoped) view
    const wins = Array.isArray(u.windows) ? u.windows : null;
    // A READING WITHOUT A 5h WINDOW SHOWS ITS OTHER LIMIT (lane usage-two-rings r2, owner 2026-11-05 — the taskbar row's
    // twin, ONE builder `capRing`): 7d + the model-scoped cap in NO5H_RINGS' order — never `pct(undefined)`'s 0 % «5h»
    // donut nobody measured (lane no-5h-window), never an empty 5h beside a third donut. The cap donut it has always drawn
    // moves into the 5h's place (every cap, the one that exhausts first leading); none in the reading ⇒ the cap ring says
    // so in the last read's words — «no data yet — press ⟳» / «… the last ⟳ (<when>) returned no cap figure — press ⟳ to
    // read again» (an empty track; never a slash, never «no cap» — an empty read proves nothing, r4).
    // A READING'S OWN CAPS ARE DRAWN FOR EVERY HARNESS; ONLY THE PLACEHOLDER IS CLAUDE'S (r5): capRing — its words, its
    // lead, its not-read ring — runs only for a harness whose not-read cap only the ⟳ read can answer (its caps row,
    // `scopedCapsReadOnDemand` — Claude's); any other reading draws the caps it CARRIES exactly as the base drew them
    // (`readingCaps`: a Codex Spark limit keeps its donut, its pill bucket, its «GP is spent» countdown) and never a ring
    // it cannot fill — a Codex push that names only its week is its 7d alone (r4).
    // `acctCap` = the account's caps as capRing reads them, with or without a 5h window (`cap` = it, drawn as the second ring)
    const has5h = !!(u.fiveHour && typeof u.fiveHour === 'object');
    const acctCap = wins || !scopedCapsReadOnDemand(backend) ? null : capRing(quotaModel, u, est, now, { pair: estDisplayPair, t, refreshOff: (this?.settings?.get?.('accounts.onDemandQuotaRefresh') || 'manual') === 'off' });
    const cap = has5h ? null : acctCap;
    const caps = wins ? [] : acctCap ? acctCap.all : readingCaps(u, est); // every cap the reading carries, in its order
    const capDonut = (c) => (c.state === 'read' ? donut(c.label, c.bucket, c.tipName, c.est, c.readAt)
      : `<span class="acct-donut-col"><span class="acct-usage-donut" title="${escHtml(c.tip)}" style="background:var(--bg-input)"><span>${escHtml(c.label)}</span></span><span class="acct-donut-eta-slot" aria-hidden="true"></span></span>`);
    const ring = cap && { '7d': [donut('7d', u.sevenDay, null, est?.sevenDay)], cap: [cap, ...cap.rest].map(capDonut) };
    // 主开发 r8606: a five-hour figure held apart, on a member with no five-hour figure of its own: an EMPTY dashed ring in its place (no count, no countdown)
    const heldRing = !wins && !has5h && heldFiveHourOf(u, now) ? `<span class="acct-donut-col"><span class="acct-usage-donut acct-donut-unconfirmed acct-donut-held" title="${escHtml(t('5h: a figure that may be another account’s — not counted'))}" style="background:var(--bg-input)"><span>5h</span></span><span class="acct-donut-eta-slot" aria-hidden="true"></span></span>` : '';
    const parts = [...(heldRing ? [heldRing] : []), ...(wins ? wins.map((w) => donut(w.label, w, null, null)) : ring ? NO5H_RINGS.flatMap((k) => ring[k]) : [...(has5h ? [donut('5h', u.fiveHour, null, est?.fiveHour)] : []), donut('7d', u.sevenDay, null, est?.sevenDay)])];
    // no cap ring: every cap after the 5h + 7d, in the reading's order as the base drew them — Claude's in capRing's words
    // («Fable weekly limit: 12% · resets in …», never a bare «Fable: 12%» — ONE sentence per cap, r3) at the cap's reading
    // instant, any other harness's as the base drew them («GPT-5.3-Codex-Spark: 97% · resets in …» — r5)
    if (!cap) parts.push(...caps.map(capDonut));
    const age = u.fetchedAt ? Math.round((now - u.fetchedAt) / 60000) : null;
    // The age span ALWAYS renders (empty when fresh) at a fixed min-width —
    // conditional rendering shifted the right-aligned donut group per row and
    // broke the column alignment across the roster (measured: 28px jump).
    // Since 2026-09-14 it is ONE line again: the row-level "tightest bucket"
    // countdown moved under the donut it describes (every donut carries its
    // own now), and the min-width stays so the donut columns stay aligned.
    // a MARK: m / h in every language (page-time's mark — the owner's h/d); its title keeps the sentence («Last refreshed {n} min ago»)
    const undated = quotaModel.isUndated(u, 'plan');   // nobody knows since when (主开发 r18193): no age, a mark of its own. The plan's windows: the row's age is theirs, not a model cap's
    const ageLabel = age != null && age > 5 ? durationMark(age * 60000, { hoursFrom: 100, daysFrom: Infinity }) : '';
    // Narrow-width companion (rail panel, 2.179.1): the donut cluster is
    // ~100px and doesn't shrink — below ~340px a container query swaps it for
    // ONE pill showing the TIGHTEST bucket (+ its compact countdown; full
    // detail in the tooltip).
    // ONE SENTENCE PER CAP (r4): every cap rides `caps` — two letters on the pill; a Claude cap's words («Fable weekly limit:
    // 42%») in the tooltip, never «Fa 42%»; any other harness's cap keeps the base's two letters (`words` null, r5 — «GP 97%»);
    // `words` rides each bucket (null for the 5h / 7d)
    const buckets = (wins ? wins.map((w) => [w.label, w, null, w.kind]) : [...(has5h ? [['5h', u.fiveHour, est?.fiveHour, 'fiveHour']] : []), ['7d', u.sevenDay, est?.sevenDay, 'weekly'], ...caps.map((c) => [c.label, c.bucket, c.est, 'weekly', c.words])])
      .map(([label, x0, e0, kind, words]) => { const v = bucketView(quotaModel, x0, e0, now, { readAt: u.fetchedAt }); const x = v.reading; const pr = estDisplayPair(x, v.est); return [label, pr.estPct ?? pct(x), pr.estPct != null, x, kind, v.unconfirmed, words || null]; }).filter(([, p]) => Number.isFinite(p));
    // THE ROW'S OWN countdown (2026-09-15): one full-precision token per
    // account — blocked ⇒ when its last spent bucket resets (the pool's hard
    // bars say what "spent" is), else the earliest reset any bucket names.
    // Rendered after the age cell (right-anchored ⇒ a straight column down
    // the roster) and folded into the narrow pill's tooltip.
    const next = accountResetEta(buckets.map(([label, p, , x, kind, , words]) => ({ bucket: x, pct: p, label: words || label, spentPct: 100 - THRESH[kind].hard })), now);
    const nextTip = next ? nextTipFor(next) : '';
    // r5799 law 3 + r5868 (2): WHY THE NUMBER IS OLD (an on-demand reading's `unreadAt` / `unreadCode`) — said in words beside the age
    // (the narrow pill says it too: there the cluster and its age are hidden), never only an old number
    const unreadWords = u.unreadAt ? readFailureWords(u.unreadCode || 'unparsed') : null;
    const unreadLine = unreadWords ? `${unreadWords[1]} ${t('No read has written anything since {when}; these numbers are from {age}.', { when: agoText(u.unreadAt), age: u.fetchedAt ? agoText(u.fetchedAt) : '?' })}` : '';
    let mini = '', etaTitle = '';
    if (buckets.length) {
      const [wl, wp, wEst, wx, , wUn, wWords] = buckets.reduce((a, b) => (b[1] > a[1] ? b : a));
      const allUn = buckets.every((b) => b[5]); // every bucket reset since its reading: the pill says so in words (lane reset-unproven)
      const wc = pressure(wp);
      const wEta = bucketEta(wx, now);
      if (wEta) etaTitle = `${wWords || wl} ${t('resets in {dur}', { dur: fmtEta(resetMs(wx)) })}`;
      // the cap ring's words when the reading has no cap figure (not read) — the narrow pill's tooltip says them too
      const tip = [cap && cap.state !== 'read' ? cap.tip : '', buckets.map(([l, p, isE, bx, , un, words]) => `${words ? `${words}:` : l} ${isE ? t('est {pct}%', { pct: p }) : p + '%'}${un ? ` (${t('reset · unconfirmed')})` : ''}${guessText(bx) ? ` (${t('guessed')})` : ''}`).join(' · '), etaTitle, nextTip, unreadLine].filter(Boolean).join(' · ');
      mini = `<span class="acct-usage-mini${wEst ? ' acct-mini-est' : ''}${wUn ? ' acct-mini-unconfirmed' : ''}" style="color:${wUn ? 'var(--text-secondary)' : wc}" title="${escHtml(tip)}">${allUn ? escHtml(t('reset · unconfirmed')) : `${escHtml(wl)} ${wp}%`}${wEta ? ' · ' + escHtml(wEta) : ''}${unreadWords ? ' · ' + escHtml(unreadWords[0]) : ''}</span>`;
    }
    // THE PROBE NOTE (acctProbeNote, lane auto-cli-oat-unprobeable): why this reading ages — never probed / the last probe's
    // failure; a failure older than the reading it would explain is not said
    const probeLine = probeNote && probeNote.text && !(probeNote.at && u.fetchedAt > probeNote.at) ? probeNote.text : '';
    const unreadHtml = unreadWords ? `<span class="acct-usage-notread" title="${escHtml(unreadLine)}">${escHtml(unreadWords[0])}</span>` : '';
    // r8321 (3): A GUESSED MARK SAYS SO ON THE ROW — a short «guessed» beside the rings, each guessed limit's sentence in its title
    const guessLines = buckets.map(([l, , , bx, , , words]) => guessText(bx, { t, name: words || l })).filter(Boolean);
    const guessHtml = guessLines.length ? `<span class="acct-usage-guess" title="${escHtml(guessLines.join(' · '))}">${escHtml(t('guessed'))}</span>` : '';
    const ageTitle = [undated ? t('It is not known when this figure was read; it may be old.') : age != null ? t('Last refreshed {n} min ago', { n: age }) : '', etaTitle, probeLine, unreadLine].filter(Boolean).join(' · ');
    // PAID OVERAGE (design §1.4 + D3): this roster is where the owner picks a
    // switch target, and an overage member's donuts are the friendliest ones on
    // the row while every token it serves is billed pay-per-use.
    // Both credits states (in use / allowed) are drawn by the row's CREDITS
    // CHIP on its identity line (`creditsSlotHtml`, patched by the poll), NOT
    // here: a sentence beside the donut cluster pushed the next-usable column
    // (2.369.189, the owner's screenshot: "正在使用付费溢出额度").
    // …the harness's own refusal fact (§1.4's third field) stays: nothing marks
    // a window spent for it, so this row's donuts stay the friendliest ones here.
    const scc = spendControlChip(spendControlState(u), { t });
    const ovHtml = scc ? `<span class="acct-usage-overage" title="${escHtml(scc.tip)}">${escHtml(scc.label)}</span>` : '';
    return `<span class="acct-usage">${parts.join('')}${unreadHtml}${guessHtml}<span class="acct-usage-age" title="${escHtml(ageTitle)}"><span>${undated ? '?' : ageLabel}</span></span>${nextLabelHtml(next)}</span>${ovHtml}${mini}`;
  },
  // Re-spell every per-account countdown under `root` from its stamped instant
  // and re-mark the soon rows — the 30 s tick's body; the clock is a parameter
  // so the smoke can drive it forward without waiting.
  _retickNextLabels(root, now) { retickNextLabels(root || document, now ?? Date.now()); },

  // ── ⟳ Refresh all (2.245.0): ONE human click fans out a per-target
  // on-demand quota refresh across every signed-in identity the machine
  // overview shows — local subscriptions, each host's machine login, and
  // host-HELD account logins. §ban-safety: strictly click-initiated (never a
  // timer), and the Anthropic calls are STAGGERED ~1.5s apart — the usage
  // endpoint hard-429s on bursts (~5 rapid requests, CLAUDE.md §9), so a
  // simultaneous volley of N identities from one IP risks tripping the shared
  // backoff. Rows still update independently as each answer lands; failures
  // render inline on their row (静默失败零容忍 — never silent).
  /** `there`: the machines alone, else the accounts of this computer alone (row B-6631): a press asks for what stands on the page, and the button's words say whom */
  async _refreshAllQuota(btn, bodyEl, { there = false } = {}) {
    if ((this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') === 'off') {
      showToast(t('Claude usage refresh is off'), { type: 'error', action: settingsDoor(this, 'accounts.onDemandQuotaRefresh', { label: t('Turn on…') }) || undefined });
      return;
    }
    // Same one-time explainer + ack key as the usage popup's ⟳.
    let acked = false;
    try { acked = localStorage.getItem('vibespace.quotaRefreshAck') === '1'; } catch {}
    if (!acked) {
      const ok = await showConfirmDialog({
        title: t('Check Claude’s usage limits now?'),
        message: t('VibeSpace asks Anthropic once for each machine and each signed-in Claude account on this page how much of its usage limits is left — the same check Claude Code makes when you type /usage. It costs nothing and uses no tokens. It runs only when you press refresh, at most once a minute per account. You see this note once.'),
        confirmText: t('Check now'),
      });
      if (!ok) return;
      try { localStorage.setItem('vibespace.quotaRefreshAck', '1'); } catch {}
    }
    if (btn.disabled) return;
    btn.disabled = true;
    btn.classList.add('usage-refresh-spin');
    try {
      // Wait out the section fills so every host's verdicts (held accounts)
      // are known before the target list is built.
      try { await this._agentsFill; } catch {}
      const targets = []; // rows addressed by (section data-host, row data-id)
      const accts = this._accounts?.accounts || [];
      const gl = this._usageGlobal || this._usageGlobalIdent || {};
      const claudeSubs = accts.filter(a => billingRow(a.backend).usage === 'accounts' && a.type === 'subscription');
      // Local CLI login (unless it IS a named account — that account's own
      // refresh covers the shared quota via the server-side merge).
      if (!there && (gl.loggedIn || gl.email) && !gl.accountId) targets.push({ host: '', id: '__global__', body: { account: '__global__' } });
      for (const a of there ? [] : claudeSubs) if (a.loggedIn || signinUnread(a)) targets.push({ host: '', id: a.id, body: { account: a.id } });   // B-360d: the ⟳ reads a sign-in not read yet fresh (refused by name if it cannot)
      for (const h of there ? this._agentsHostsList || [] : []) {
        targets.push({ host: h.id, id: '__global__', body: { host: h.id } });
        for (const [aid, v] of Object.entries(this._hostVerdicts?.[h.id] || {})) {
          if (v?.usable && v.how === 'host-held') targets.push({ host: h.id, id: aid, body: { host: h.id, account: aid } });
          // …and one that runs there on a long-lived token, or on a sign-in that is sent there: its row on that card draws this computer's reading, asked once whatever the cards that list it
          else if (v?.usable && (v.how === 'oat' || v.how === 'ship') && claudeSubs.some((a) => a.id === aid && (a.loggedIn || signinUnread(a))) && !targets.some((x) => !x.host && x.id === aid)) targets.push({ host: '', id: aid, body: { account: aid } });
        }
      }
      const rowOf = (tg) => bodyEl.querySelector(`.agents-machine-sec[data-host="${tg.host}"] .acct-key-row[data-id="${tg.id}"]`);
      // Failures for targets with NO rendered row (Accounts tab has no machine
      // sections at all; a COLLAPSED accordion's section holds no rows) used to
      // be dropped entirely — the Anthropic call was made, the click "worked",
      // and the user saw zero evidence anything failed.
      const unreported = [], oldTold = [], notSaved = [];
      // lane account-reset-door: refusals the POOL names (a code) — ONE sentence per cause, its count, its door
      const walled = [];
      const labelOf = (tg) => {
        const hostName = tg.host ? ((this._agentsHostsList || []).find(h => h.id === tg.host)?.name || tg.host) : t('this machine');
        if (tg.id === '__global__') return hostName;
        const an = (this._accounts?.accounts || []).find(a => a.id === tg.id)?.name || tg.id;
        return tg.host ? `${an} @ ${hostName}` : an;
      };
      const one = async (tg) => {
        let r = null;
        try {
          r = await fetchJson('/api/usage/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(tg.body) });
        } catch {}
        if (r?.wall) walled.push({ wall: r.wall, name: labelOf(tg) });
        const msgOf = () => (r?.wall ? wallWords(r.wall, { t, name: labelOf(tg) }).text : r?.error ? refreshAnswerWords(r, { t, name: labelOf(tg), doorWords: usageDoorWords }).text   // 主开发 r8244 (3): the route's code in the page's words
          : r?.throttled ? t('Refreshed less than a minute ago — try again shortly')
          : !r ? t('Refresh failed') : null);
        const unsaved = refreshUnsavedWords(r, { t, name: labelOf(tg) });   // read, and not saved yet (B-574d U2a): said on the row beside its new numbers
        const row = rowOf(tg);
        if (!row || !row.isConnected) { // no row to write on — collect for the summary
          const m = msgOf();
          if (m && broughtNothingNew(r)) oldTold.push(m);   // no failure: said as it is
          else if (m && !r?.wall) unreported.push(`${labelOf(tg)}: ${m}`);
          else if (unsaved) notSaved.push(unsaved.text);   // it was read: never among those that failed
          return;
        }
        row.querySelector('.acct-refresh-err')?.remove();
        row.querySelector('.acct-refresh-note')?.remove();
        const its = msgOf(), msg = its || (unsaved && unsaved.text), noNew = broughtNothingNew(r);   // 主开发 r18193: Claude Code answered with a figure it already had — no failure, and the row may show more than before
        if (msg) {
          const err = document.createElement('span');
          err.className = 'acct-refresh-err usage-warn';
          err.textContent = '⚠ ' + msg;
          if (noNew) { err.className = 'acct-refresh-err acct-refresh-told'; err.textContent = msg; }
          if (!its) { err.className = 'acct-refresh-err acct-refresh-told usage-warn'; err.dataset.unsaved = '1'; }   // it was read: the note wraps, and goes once the readings are saved (_repaintRosterUsage)
          err.title = msg;
          (row.querySelector('.acct-key-main') || row).appendChild(err);
          // B-5e0d: a machine login's ⟳ the law refused may still have brought its sessions' PASSIVE reading (merged by the
          // route) — that row's usage cell repaints under its error; every other refusal leaves the cell as it was
          if (!noNew && !unsaved && !(tg.body.host && !tg.body.account && r && r.error)) return;
        }
        // Success → repaint just this row's usage cell from fresh data (a
        // full refresh() here would wipe the other rows' inline errors).
        const u0 = await fetchJson('/api/usage');
        if (u0) this._applyUsage(u0);
        const cell = row.querySelector('.acct-usage-cell');
        if (!cell) return;
        let u = null, est = null;
        if (tg.body.host && tg.body.account) u = this._hostAccountUsage?.[tg.body.host + ':' + tg.body.account];
        else if (tg.body.host) u = hostOwnReading(this._hostOwnUsage?.[tg.body.host]);
        else if (tg.body.account === '__global__') { u = this._rateLimit; est = this._usageEstimates?.__global__; }
        else { u = this._accountUsage?.[tg.body.account]; est = this._usageEstimates?.[tg.body.account]; }
        if (u) { cell.innerHTML = this._acctUsageHtml(u, est); markSoonRows(cell.closest('.acct-list')); patchCreditsSlot(row.querySelector('.acct-credits-slot'), creditsChipFor(u)); }
        // B-855a: which RUNG answered (the account's own isolated /usage panel
        // or a live session's CLI) and whether the identity was VERIFIED —
        // on the cell's tooltip always, as an inline note when it was not
        if (noNew) cell.removeAttribute('title');   // «refreshed via …» was an earlier press's
        if (r?.rung && !noNew) {
          const rungLabel = r.rung === 'control' ? t('a live session') : t('this account\u2019s own /usage panel');
          const verified = r.identityVerified === true;
          const head = verified ? t('Refreshed via {rung} · identity verified', { rung: rungLabel }) : t('Refreshed via {rung} · identity not verified', { rung: rungLabel });
          cell.title = head + (r.why ? '\n' + r.why : '');
          if (!verified) {
            const note = document.createElement('span');
            note.className = 'acct-refresh-note';
            note.textContent = t('identity not verified');
            note.title = head + (r.why ? '\n' + r.why : '');
            (row.querySelector('.acct-key-main') || row).appendChild(note);
          }
        }
      };
      if (!targets.length) { showToast(t('Nothing to refresh: no Claude account is signed in on this computer'), { type: 'error' }); return; }
      const jobs = targets.map((tg, i) => (async () => {
        await new Promise((r) => setTimeout(r, i * 1500)); // stagger starts
        await one(tg);
      })());
      await Promise.allSettled(jobs);
      for (const g of groupWalls(walled, { t })) showToast(g.text, { type: 'error', duration: 10000, action: this._wallDoorAction?.(g.door) });
      if (oldTold.length) showToast(oldTold.slice(0, 4).join(' · ') + (oldTold.length > 4 ? ' …' : ''), { duration: 9000 });
      if (notSaved.length) showToast(notSaved.slice(0, 2).join(' · ') + (notSaved.length > 2 ? ' …' : ''), { type: 'error', duration: 10000 });
      if (unreported.length) {
        showToast(t('Quota refresh failed for {n} target(s): {details}', { n: unreported.length, details: unreported.slice(0, 4).join(' · ') + (unreported.length > 4 ? ' …' : '') }), { type: 'error', duration: 10000 });
      }
    } finally {
      btn.disabled = false;
      btn.classList.remove('usage-refresh-spin');
    }
  },

  /** B-e381 (主开发 r4680): ONE need line per sign-in folder a removal KEPT for this harness (a pool could not be moved off it) — drawn
   *  only while its row is owed, on this machine's roster, under the list. Its button always acts (the person's door retries the wipe:
   *  the removal's own heal first, the folder deleted only when no link reads it) and answers in plain words; never greyed. */
  _drawKeptFolders(left, accts, be, refresh) {
    const rows = ((accts && accts.keptSignIns) || []).filter((r) => r && r.harness === be && typeof r.id === 'string');
    if (!rows.length) return;
    const box = document.createElement('div'); box.className = 'acct-kept-lines';
    for (const row of rows) {
      const words = row.pools > 0 ? t('A removed account’s sign-in folder is kept here: a pool still reads it') : t('A removed account’s sign-in folder is kept here: it could not be deleted');
      box.appendChild(needLine({ words, tone: 'need', cls: 'acct-kept-line', doors: [{ label: t('Clear it'), kind: 'primary', door: 'kept-folder-clear', run: async () => {
        let r = null;
        try { r = await api(`/api/accounts/kept/${encodeURIComponent(row.id)}/wipe`, { method: 'POST' }); }
        catch (err) { showToast(t('Could not clear the folder — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error', duration: 8000 }); refresh(); return; }
        showToast(keptFolderWords(r), r && r.kept ? { duration: 8000 } : {});
        refresh();
      } }] }));
    }
    const list = left.querySelector('.acct-list');
    if (list) list.after(box); else left.prepend(box);
  },
  async _renderCodexAccounts(ctx) {
    const { body, selectedHost, done, run, refresh, st } = ctx;
    let accts;
    try { accts = await this.refreshAccounts(); } catch { return; }
    const codexAccts = (accts.accounts || []).filter(a => a.backend === 'codex' && a.type !== 'provider') // a third party's row is drawn by its own section (provider-roster.js)
      .sort(rosterSort); // type-order parity with the claude roster: pool → ChatGPT login
    // st is already machine-scoped: /api/hosts/<id>/backend-status on a host.
    const gLoggedIn = !!(st?.codex?.loggedIn);
    const hostLabel = selectedHost ? (ctx.hostLabel || t('remote host')) : null;
    const { CROWN, GLOBE, POOL, STAR_F, STAR_O, DOTS } = ROSTER_ICONS;
    const row = document.createElement('div'); row.className = 'ob-backend acct-section acct-roster';
    const left = document.createElement('div'); left.style.flex = '1';
    const gDef = !accts.defaultCodexAccountId;
    const usageHtml = (u) => this._acctUsageHtml(u, null, null, 'codex'); // a ChatGPT limit set: the caps its reading carries (Spark among them) are drawn as read — no on-demand placeholder ring (its caps row's scopedCapsOnDemand is false, r5)
    // THE RESET SLOT (p2): the local rows of a harness that can SPEND a stored
    // credit carry it, stamped with the usage key so the 8 s poll repaints the
    // count (`_repaintRosterUsage`); empty until the count is known and > 0
    const canReset = !selectedHost && resetCreditCapable('codex');
    const resetSlot = (key) => canReset
      ? `<span class="acct-reset-slot" data-reset-src="codex" data-reset-key="${escHtml(key)}">${resetChipHtml(rosterResetOffer(this._codexAccountUsage?.[key], { capable: true }), { key })}</span>` : '';
    const cgl = !selectedHost ? (this._usageCodexGlobal || {}) : {};
    const gName = selectedHost ? t('CLI login on {host}', { host: escHtml(hostLabel) }) : t('CLI login');
    // Host codex identity from its auth.json JWT (probed once in refresh —
    // the JWT email can't go stale relative to the token itself, 2.188.0)
    const rcx = selectedHost ? ctx.racct?.codex : null;
    let gIdent = gLoggedIn
      ? (selectedHost
          ? `${rcx?.email ? escHtml(rcx.email + (rcx.plan ? ' · ' + rcx.plan : '')) + ' · ' : ''}<span class="ob-ok">${t('logged in')}</span>`
          : (escHtml(cgl.email || '') || t('logged in')))
      : (selectedHost && (!ctx.racct || ctx.racct.error))
        ? `<span class="ob-warn">${t('unreachable')}</span>`
        : `<span class="ob-warn">${t('not logged in')}</span>`;
    // The machine's codex login may BE one of the named ChatGPT accounts (same
    // email) — say so; their quota buckets are then merged newest-wins.
    const linkedCx = !selectedHost && gLoggedIn && cgl.accountId ? codexAccts.find(a => a.id === cgl.accountId) : null;
    if (linkedCx) { const h = machineLoginLinkHint(linkedCx.name, 'ChatGPT'); gIdent += ` <span class="acct-linked-hint" title="${escHtml(h.tip)}">${escHtml(h.label)}</span>`; }
    // Host actions live in a ⋯ menu (2.245.2 — same [★][⋯] actions width on
    // every row keeps the right-anchored donut column aligned; see the
    // Anthropic roster's note).
    const gExtraActions = selectedHost
      ? `<button class="acct-icon acct-menu" title="${t('More actions')}">${DOTS}</button>` : '';
    const hostCx = selectedHost && gLoggedIn ? this._hostOwnUsage?.[selectedHost]?.codex || null : null;   // (r19564) as that machine's own conversations last said it
    const globalRow = `<div class="acct-key-row${gDef ? ' is-default' : ''}" data-id="__codex_global__">
      <span class="acct-type-icon" title="${selectedHost ? t("This machine's own login — lives on {host}, not in VibeSpace", { host: escHtml(hostLabel) }) : t('The CLI’s own global login on this machine')}">${GLOBE}</span>
      <span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name">${gName}</span><span class="acct-key-tail">${gIdent}</span>${!selectedHost && gLoggedIn ? creditsSlotHtml(this._codexAccountUsage?.['__global_codex__']) + resetSlot('__global_codex__') : selectedHost && gLoggedIn ? creditsSlotHtml(hostCx) : ''}</span></span>
      <span class="acct-usage-cell"${!selectedHost && gLoggedIn ? ' data-usage-src="codex" data-usage-key="__global_codex__"' : selectedHost && gLoggedIn ? ` data-usage-src="host-codex" data-usage-key="${escHtml(selectedHost)}"` : ''}>${!selectedHost && gLoggedIn ? usageHtml(this._codexAccountUsage?.['__global_codex__']) : hostCx ? usageHtml(hostCx) : ''}</span>
      <span class="acct-key-actions">
        <button class="acct-icon acct-def ${gDef ? 'on' : ''}" title="${gDef ? t('Default for new sessions — pick another to change') : t('Set as default for new sessions')}">${gDef ? STAR_F : STAR_O}</button>${gExtraActions}
      </span></div>`;
    // §ban-safety: a ChatGPT account (isolated CODEX_HOME) can't run on a
    // remote host unless the opt-in is set — same as Claude subscriptions.
    const allowSubRemote = !!this.settings?.get?.('accounts.shipSubscriptionToRemote') && !this._hostSends?.(selectedHost)?.paired;   // never to a paired machine (B-a69b): an account signed in there says so with the setting on too
    const subBlocked = !!selectedHost && !allowSubRemote;
    // Same-account link vs the host's own codex login (see the Anthropic
    // roster note) — a linked account is usable on the host via its own login
    // (2.245.0: `ctx.racct` — the bare `racct` here was a latent
    // ReferenceError that silently killed the codex roster on every host
    // view, swallowed by the caller's try/catch)
    const cxHostEmail = selectedHost ? String(ctx.racct?.codex?.email || '').trim().toLowerCase() : '';
    const cxEmailOf = (a) => String(a.email || (String(a.name || '').includes('@') ? a.name : '')).trim().toLowerCase();
    // Host sections list VERDICT-usable accounts only (B-f531) — same rule as
    // the Anthropic roster; the local section stays the full roster.
    const rosterCx = !selectedHost ? codexAccts
      : ctx.racct?.verdicts ? codexAccts.filter(a => ctx.racct.verdicts[a.id]?.usable) : [];
    const keyLines = rosterCx.map(a => {
      const isDef = accts.defaultCodexAccountId === a.id;
      // Pool row (2.369.18): `→ target · email`, the POOL glyph (never the
      // crown — the misread the claude roster fixed), usage = the current
      // TARGET's buckets (that's what the pool bills right now). Pools are
      // local-only by construction (host views never list them: the verdict
      // is pool-local-only), so the ship/link hints don't apply.
      const isPool = !!a.pooled;
      const linked = !isPool && subBlocked && !!cxHostEmail && cxEmailOf(a) === cxHostEmail;
      const blocked = !isPool && subBlocked && !linked;
      let ident = isPool
        ? (a.current ? escHtml('→ ' + (a.currentName || a.current) + (a.email ? ' · ' + a.email : ''))
          : `<span class="ob-warn">${t('no target — pick a ChatGPT account in «Members & placement…»')}</span>`)
        : signinUnread(a) ? factsWordsHtml(a)
        : a.loggedIn
        ? escHtml((a.email || '') + (a.subscriptionType ? (a.email ? ' · ' : '') + a.subscriptionType : '')) || t('logged in')
        : `<span class="ob-warn">${t('not logged in')}</span>`;
      const hint = linked
        ? ` <span class="acct-linked-hint" title="${t('Same account as {host}’s current CLI login — sessions on {host} picking it run on the host’s own login directly (nothing is shipped).', { host: escHtml(hostLabel) })}">${t('· = {host}’s own login', { host: escHtml(hostLabel) })}</span>`
        : blocked ? ` <span class="acct-blocked-hint" title="${t('Runs on this machine only. For {host}, log in on the host — or turn on “Ship subscription logins to remote hosts” (pressing the row offers it).', { host: escHtml(hostLabel) })}">${t('· this machine only')}</span>` : '';
      const iconTitle = isPool ? t('Pooled account — one billing identity auto-switching across your ChatGPT accounts') : t('ChatGPT account — runs on this machine (or a host you log into)');
      const usageCell = isPool
        ? (a.current && this._codexAccountUsage?.[a.current] ? this._acctUsageHtml(this._codexAccountUsage[a.current], this._usageEstimates?.[a.current], null, 'codex') : '')
        : (a.loggedIn || signinUnread(a)) ? usageHtml(this._codexAccountUsage?.[a.id]) : '';
      // Redesign (2.178.0): star + ⋯ menu, same as the Anthropic roster
      return `<div class="acct-key-row${isDef ? ' is-default' : ''}${blocked ? ' acct-row-blocked' : ''}" data-id="${escHtml(a.id)}"${blocked ? ' data-blocked="1"' : ''} data-out="${signInOut(a, { local: !selectedHost }) ? 1 : 0}"${isPool ? ' data-pooled="1"' : ''}>
        <span class="acct-type-icon" title="${iconTitle}">${isPool ? POOL : CROWN}</span>
        <span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name" title="${escHtml(a.name)}">${escHtml(a.name)}</span><span class="acct-key-tail">${ident}${hint}</span>${(isPool ? a.current : a.loggedIn) ? creditsSlotHtml(this._codexAccountUsage?.[isPool ? a.current : a.id]) : ''}${!isPool && a.loggedIn ? resetSlot(a.id) : ''}</span>${acctExtrasHtml({ login: isPool ? '' : loginExpiryChipHtml(a, { local: !selectedHost }) })}</span>
        <span class="acct-usage-cell"${isPool ? (a.current ? ` data-usage-src="codex" data-usage-key="${escHtml(a.current)}"` : '') : ((a.loggedIn || signinUnread(a)) ? ` data-usage-src="codex" data-usage-key="${escHtml(a.id)}"` : '')}>${usageCell}</span>
        <span class="acct-key-actions">
          <button class="acct-icon acct-def ${isDef ? 'on' : ''}" title="${isDef ? t('Default for new sessions — click to clear') : t('Set as default for new sessions')}">${isDef ? STAR_F : STAR_O}</button>
          <button class="acct-icon acct-menu" title="${t('More actions')}">${DOTS}</button>
        </span></div>`;
    }).join('');
    const note = selectedHost
      ? (ctx.racct?.verdicts
          ? t('Only accounts usable on {host} are listed; all of them are on the “Accounts” tab. The “CLI login” row is {host}’s own login.', { host: escHtml(hostLabel) })
          : t('Machine unreachable — account availability unknown. The accounts are managed on the “Accounts” tab.'))
      : t('Each Codex session can pick its ChatGPT login (New Session dialog / card ⚙). Held in isolated logins, switchable per session; threads stay shared.');
    left.innerHTML = `<div class="acct-list">${globalRow}${keyLines}</div>
      <div class="agents-note">${note}</div>`;
    markSoonRows(left.querySelector('.acct-list'));
    if (!selectedHost) this._drawKeptFolders(left, accts, 'codex', refresh);   // B-e381 (r4680): a kept sign-in folder's line, only while one is owed
    const head = document.createElement('div'); head.className = 'acct-roster-head btn-bar';
    const title = document.createElement('b'); title.className = 'btn-bar-text'; title.textContent = t('ChatGPT / OpenAI accounts');
    const addBtn = document.createElement('button'); addBtn.className = 'agent-btn acct-add' + (codexAccts.length ? '' : ' primary'); addBtn.textContent = '+ ' + t('Add ChatGPT account…');
    addBtn.title = t('Sign in another ChatGPT account — stored in VibeSpace (not on any one machine), switchable per session');
    addBtn.onclick = () => { done(); this._addCodexSubscription(); };
    head.append(title);   // row B-6631: this button adds an account on this computer, so it stands on this computer's list alone
    if (!selectedHost) head.append(addBtn);
    if (!selectedHost) { const pvBtn = document.createElement('button'); pvBtn.className = 'agent-btn acct-add'; pvBtn.textContent = '+ ' + t('Add a third-party model…'); pvBtn.onclick = () => { done(); openProviderWizard({ backend: 'codex', onDone: refresh }); }; head.append(pvBtn); } // lane lg-providers U5
    // codex pool (P2, cold-switch): same pseudo-account model as claude's —
    // needs ≥1 logged-in ChatGPT subscription to point at
    if (!selectedHost && codexAccts.some((x) => x.type === 'subscription' && (x.loggedIn || signinUnread(x)))) {
      const poolBtn = document.createElement('button'); poolBtn.className = 'agent-btn acct-add'; poolBtn.textContent = '+ ' + t('Add pooled account…');
      poolBtn.title = t('One account entry that internally switches between your logged-in ChatGPT accounts. Sessions pick it like any account; you (or auto-switching) choose which real account it currently uses — every switch restarts the session (Codex cannot switch hot).');
      poolBtn.onclick = () => { done(); this._createPoolDialog('codex', refresh); };
      head.append(poolBtn);
    }
    if (ctx.stale?.()) return; // a newer refresh took over mid-await
    row.append(head, left);
    body.appendChild(row);
    if (!selectedHost) renderProviderRows(body, 'codex', { refresh, sessions: () => namedLiveRows(this) }).catch(() => { }); // lane lg-providers U5: this machine's third-party providers that serve Codex
    left.onkeydown = loginChipKeys;
    left.onclick = async (e) => {
      const keyRow = e.target.closest?.('.acct-key-row');
      if (!keyRow) return;
      const id = keyRow.dataset.id;
      // THE ROSTER ENTRY POINT of the one confirm dialog (p2)
      const useBtn = e.target.closest('.acct-reset-use');
      if (useBtn) { e.stopPropagation(); if (!useBtn.disabled && useBtn.dataset.resetKey) openResetCreditDialog(this, { accountKey: useBtn.dataset.resetKey }); return; }
      if (id === '__codex_global__') {
        const doHostLogin = async () => {
          // Runs ON the selected host — lands in ITS ~/.codex, not VibeSpace.
          // --device-auth: a plain `codex login` would open localhost:1455 on
          // the host, unreachable from the user's browser. Confirmed first —
          // this REPLACES the machine's login (same semantics as claude).
          const okGo = await showConfirmDialog({
            title: t('Switch {host}’s own login?', { host: hostLabel }),
            message: t('This opens codex login ON {host} and REPLACES that machine’s current ChatGPT login. VibeSpace’s named accounts are untouched — to add a switchable account instead, use “+ Add ChatGPT account…” on the “Accounts” tab.', { host: hostLabel }),
            confirmText: t('Open login terminal'),
          });
          if (!okGo) return;
          this._watchHostLogin(selectedHost, hostLabel);
          run('codex login --device-auth');
        };
        if (e.target.closest('.acct-menu')) {
          const r = e.target.closest('.acct-menu').getBoundingClientRect();
          showContextMenu(r.left, r.bottom + 4, [
            { label: t('Log in on {host}…', { host: hostLabel }), title: t('Opens a terminal ON {host} — this login lands on that machine, not in VibeSpace', { host: hostLabel }), action: doHostLogin },
          ]);
        } else if (e.target.closest('.acct-def')) {
          // fetchJson never throws → the old catch was dead code and a failed
          // write repainted the OLD state as if it had succeeded.
          try { await api('/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: null, backend: 'codex' }) }); }
          catch (err) { showToast(t('Could not change the default account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
        return;
      }
      const a = codexAccts.find(x => x.id === id);
      const doSignIn = () => { done(); this._signInCodexAgain(id, a); };
      if (e.target.closest('.acct-login-chip')) { e.stopPropagation(); doSignIn(); return; }   // row B-8764: the refused sign-in's own line
      const doEmail = async () => {
        const email = await showInputDialog({
          title: t('Account email'),
          label: t('Email of this ChatGPT account. Used to recognize when it is the same account as a machine login (their usage then shows merged).'),
          value: a?.email || '', placeholder: 'you@example.com', confirmText: t('Save'),
        });
        if (email != null) {
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) }); }
          catch (err) { showToast(t('Could not save the email — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
      };
      const doTest = (model = '') => { // model: a 模型… row's id (the dialog's 「测试」); the menu's Test passes none
        const openAt = this._openStartNow?.();   // B-c87d r871: the probe terminal's start is this press
        if (!a?.loggedIn && !signinUnread(a)) { showToast(a?.neverSignedIn ? t('This account is not signed in yet. Finish its sign-in first, in its “…” menu.') : t('This account is signed out. Add it anew with “+ Add ChatGPT account…”, then remove this one.'), { type: 'error' }); return; }
        if (keyRow.dataset.blocked) {
          showToast(t('“{name}” runs on this machine only. For {host}, use “Log in on host…” on the CLI-login row, or turn on “Ship subscription logins to remote hosts”.', { name: a?.name, host: escHtml(hostLabel) }) + ' ' + t('Already logged in as this account ON {host}? Then pick “CLI login @ {host}” when switching the session’s billing — that uses the host’s own login.', { host: escHtml(hostLabel) }), { type: 'error', duration: 8000, action: settingsDoor(this, 'accounts.shipSubscriptionToRemote', { label: t('Turn on…') }) || undefined });
          return;
        }
        done();
        // With a remote host selected the test runs ON that host (auth.json
        // ships to it) — proving the full remote path.
        this.createSession({ backend: 'codex', mode: 'terminal', cwd: '', openAt, accountId: id, ephemeral: true, hostId: selectedHost || undefined, ...(model ? { model } : {}) });
      };
      const doRename = async () => {
        const name = await showInputDialog({ title: t('Rename account'), label: t('Account name'), value: a?.name || '', confirmText: t('Save'), rows: accountIdRows(id) });   // B-ae8c: its ID, read-only, copyable
        if (name && name.trim() && name.trim() !== a?.name) {
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim() }) }); }
          catch (err) { showToast(t('Rename failed — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
      };
      const doDelete = async () => {
        if (!(await showConfirmDialog({ title: t('Remove account'), confirmText: t('Remove'), message: t('Remove "{name}" from VibeSpace? Sessions already running keep working.', { name: a?.name }) }))) return;
        try { const r = await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' }); showToast(r && r.keptFolder ? t('Removed “{name}” — its sign-in folder is kept: a pool could not be moved off it', { name: a?.name || '' }) : t('Removed “{name}”', { name: a?.name || '' })); }   // B-e381: a kept folder is said
        catch (err) { showToast(t('Could not remove the account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
        refresh();
      };
      if (e.target.closest('.acct-def')) {
        const isDef = accts.defaultCodexAccountId === id;
        // Default is GLOBAL — starring a "this machine only" row while a host
        // is selected read as "I switched the remote's account" (2.188.0)
        if (keyRow.dataset.blocked && !isDef) {
          showToast(t('The default is global, and “{name}” can’t run on {host} — new sessions there keep using its own login.', { name: a?.name, host: escHtml(hostLabel) }) + ' ' + t('Already logged in as this account ON {host}? Then pick “CLI login @ {host}” when switching the session’s billing — that uses the host’s own login.', { host: escHtml(hostLabel) }), { type: 'error', duration: 8000 });
          return;
        }
        try { await api('/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: isDef ? null : id, backend: 'codex' }) }); }
        catch (err) { showToast(t('Could not change the default account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
        refresh();
      } else if (e.target.closest('.acct-menu')) {
        const r = e.target.closest('.acct-menu').getBoundingClientRect();
        const items = [
          { label: t('Check this account works'), action: doTest }, // lane ui-plain-words agents-accounts-10: what «Test» tests
          { label: t('Rename account'), action: doRename },
        ];
        // pool: Switch target / Members… / Auto-switch / hot — the SAME block
        // the Anthropic roster uses (2.369.18)
        if (a?.pooled && !selectedHost) items.splice(0, 1, ...this._poolMenuItems(id, a, refresh));
        if (!a?.pooled && !selectedHost && (a?.loggedIn || a?.signInRefused || signinUnread(a))) items.splice(1, 0, { label: t('Sign in again'), action: doSignIn });   // row B-8764: not on one that was never signed in, whose new sign-in could be matched to nobody
        else if (!a?.pooled && !selectedHost && a?.neverSignedIn) items.splice(0, 0, { label: t('Finish the sign-in…'), action: doSignIn });   // row B-6631: …and that one goes on with its first
        if (!a?.pooled && a?.loggedIn && (!a.email || a.emailDeclared)) items.push({ label: a.email ? t('edit email') : t('set email…'), action: doEmail });
        items.push({ label: t('Models…'), title: t('The model provider of this account and the models it may use'), action: () => openAccountModelsDialog({ accountId: id, name: a?.name || '', onTest: (model) => doTest(model) }) });
        if (!selectedHost) items.push(...this._excludeFromPoolItems(a, codexAccts, refresh)); // one click off a pool (B-ad05)
        const how = selectedHost ? ctx.racct?.verdicts?.[id]?.how : null, sent = how === 'ship' || (how === 'host-login' && allowSubRemote && this.sidebar?._hostsData?.hosts?.find((h) => h.id === selectedHost)?.transport !== 'dial');
        if (sent) items.push({ label: t('Log in on {host} as “{name}”…', { host: hostLabel, name: a?.name || '' }), action: () => { done(); this._loginOnHostAs({ hostId: selectedHost, hostLabel, id, name: a?.name || '', backend: 'codex' }); } });   // B-9f45: its own folder there, whoever it is signed in as now — only where starts there use that folder: a login that is sent, which with shipping on it is on a machine whose own login is this account too
        items.push(...this._rulesAndChecksItems('codex', { accountId: id, accountName: a?.name || '', selectedHost }));
        items.push({ separator: true }, { label: t('Remove account'), action: doDelete });
        showContextMenu(r.left, r.bottom + 4, items);
      }
    };
  },


  // ── THE ROSTER OF A HARNESS WITH ISOLATED-HOME LOGINS (lane antigravity-harness: the Antigravity CLI's Google accounts).
  // This machine only — a named account's usage cell draws the reading its last ⋯ Re-check left (lane antigravity-card-fixes:
  // /api/usage homeAccounts, stamped 'home' so the 8 s poll repaints it). Its pool (B-4373 unit C, 主开发 r7362): the add
  // control where the served caps say `pool`, a pool's row by its own branch (member-bound: what it does, its members'
  // readings — boundPoolRowHtml), «Exclude from pool» on an account's ⋯. The words come from the descriptor's billing row,
  // so nothing here names the harness.
  async _renderHomeAccounts(ctx, be) {
    const { body, selectedHost, done, refresh } = ctx;
    if (selectedHost) return; // the roster lives under “This machine” (a remote run of these logins is not wired)
    let accts;
    try { accts = await this.refreshAccounts(); } catch { return; }
    if (ctx.stale?.() || !body.isConnected) return;
    const bill = billingRow(be);
    const label = getBackendMeta(be).label;
    const login = t(bill.accountLogin || bill.globalLogin); // the ACCOUNT word (antigravity: 'Google'); the machine row says globalLogin
    const machineLogin = t(bill.globalLogin);
    const list = (accts.accounts || []).filter((a) => a.backend === be && a.type !== 'provider').sort(rosterSort);   // lane lg-providers: a provider row is never an account row here
    const defId = accts[bill.defaultIdField] || null;
    const st = ctx.st?.[be] || {};
    const { CROWN, GLOBE, STAR_F, STAR_O, DOTS } = ROSTER_ICONS;
    const usageOf = (id) => { const v = onDemandUsageView(this._homeAccountUsage?.[id]); return v ? this._acctUsageHtml(v) : ''; };
    // the day's reads as text on the identity line (law A3) — also for an account that has no reading yet
    const readsNote = (id) => { const h = this._homeAccountUsage?.[id], r = h?.reads, note = doorReadsNote(r, { reading: !!(h && Array.isArray(h.limits) && h.limits.length) }); return `<span class="acct-reads" data-reads-key="${escHtml(id)}" title="${escHtml(doorReadsLine(r))}">${note ? ' · ' + escHtml(note) : ''}</span>`; };
    const row = document.createElement('div'); row.className = 'ob-backend acct-section acct-roster';
    const left = document.createElement('div'); left.style.flex = '1';
    const globalRow = `<div class="acct-key-row${!defId ? ' is-default' : ''}" data-id="__home_global__">
      <span class="acct-type-icon" title="${escHtml(t('This machine’s own login'))}">${GLOBE}</span>
      <span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name">${escHtml(machineLogin)}</span><span class="acct-key-tail">${st.loggedIn ? escHtml(st.email || t('logged in')) : `<span class="ob-warn">${t('not logged in')}</span>`}</span></span></span>
      <span class="acct-usage-cell"></span>
      <span class="acct-key-actions"><button class="acct-icon acct-def ${!defId ? 'on' : ''}" title="${!defId ? t('Default for new sessions — pick another to change') : t('Set as default for new sessions')}">${!defId ? STAR_F : STAR_O}</button></span></div>`;
    const lines = list.map((a) => {
      const isDef = defId === a.id;
      if (a.type === 'pooled') return boundPoolRowHtml(a, { isDef, usageOf, login });   // B-4373 unit C: an account-bound harness's pool is member-bound (backend-caps deriveMemberBound)
      const ident = signinUnread(a) ? factsWordsHtml(a) : a.loggedIn ? escHtml(a.email || t('logged in')) : `<span class="ob-warn">${t('not logged in')}</span>`;
      return `<div class="acct-key-row${isDef ? ' is-default' : ''}" data-id="${escHtml(a.id)}">
        <span class="acct-type-icon" title="${escHtml(t('{login} account — runs on this machine', { login }))}">${CROWN}</span>
        <span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name" title="${escHtml(a.name)}">${escHtml(a.name)}</span><span class="acct-key-tail">${ident}${readsNote(a.id)}</span></span></span>
        <span class="acct-usage-cell" data-usage-src="home" data-usage-key="${escHtml(a.id)}">${usageOf(a.id)}</span>
        <span class="acct-key-actions">
          <button class="acct-icon acct-def ${isDef ? 'on' : ''}" title="${isDef ? t('Default for new sessions — click to clear') : t('Set as default for new sessions')}">${isDef ? STAR_F : STAR_O}</button>
          <button class="acct-icon acct-menu" title="${t('More actions')}">${DOTS}</button>
        </span></div>`;
    }).join('');
    left.innerHTML = `<div class="acct-list">${globalRow}${lines}</div>
      <div class="agents-note">${escHtml(t('Each {cli} session can pick its {login} (New Session dialog / card ⚙). Each account is its own isolated login on this machine, switchable per session.', { cli: label, login }))}</div>${sandboxNoteHtml(st.sandbox, label)}`;
    this._drawKeptFolders(left, accts, be, refresh);   // B-e381 (r4680): a kept sign-in folder's line, only while one is owed
    const head = document.createElement('div'); head.className = 'acct-roster-head btn-bar';
    const title = document.createElement('b'); title.className = 'btn-bar-text'; title.textContent = t('{login} accounts', { login });
    const addBtn = document.createElement('button'); addBtn.className = 'agent-btn acct-add' + (list.length ? '' : ' primary'); addBtn.textContent = '+ ' + t('Add {login} account…', { login });
    addBtn.title = t('Sign in another {login} account for the {cli} — stored in VibeSpace, switchable per session', { login, cli: label });
    addBtn.onclick = () => { done(); this._addHomeSubscription(be); };
    head.append(title, addBtn);
    // B-4373 unit C (r7362): «+ Add pooled account…» where the SERVED caps say this harness pools (backend-caps `pool`, never its
    // name) and one of its accounts is signed in — the Claude menu's and the Codex button's own gate; this roster is this machine's
    if (poolCapable(be) && list.some((x) => x.type === 'subscription' && (x.loggedIn || signinUnread(x)))) {
      const poolBtn = document.createElement('button'); poolBtn.className = 'agent-btn acct-add'; poolBtn.textContent = '+ ' + t('Add pooled account…');
      poolBtn.title = boundPoolLine(be) || '';
      poolBtn.onclick = () => { done(); this._createPoolDialog(be, refresh); };
      head.append(poolBtn);
    }
    if (ctx.stale?.()) return;
    row.append(head, left);
    body.appendChild(row);
    const setDefault = async (id) => {
      try { await api('/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, backend: be }) }); }
      catch (err) { showToast(t('Could not change the default account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
      refresh();
    };
    left.onclick = async (e) => {
      const keyRow = e.target.closest?.('.acct-key-row');
      if (!keyRow) return;
      const id = keyRow.dataset.id;
      if (id === '__home_global__') { if (e.target.closest('.acct-def')) await setDefault(null); return; }
      const a = list.find((x) => x.id === id);
      if (e.target.closest('.acct-def')) { await setDefault(defId === id ? null : id); return; }
      if (!e.target.closest('.acct-menu')) return;
      const doRecheck = async () => {
        let r = null, u = null;
        this._cliRecheckDue = true; // the refresh below also looks for the CLI again (an install after start)
        try { r = await fetchJson(`/api/accounts/home-subscription/${encodeURIComponent(id)}/finalize`, { method: 'POST' }); } catch { r = null; }
        // signed in ⇒ the SAME press reads its usage (the CLI's own usage command, once a minute — lane
        // antigravity-card-fixes); the answer lands in /api/usage's homeAccounts, re-read here so the row paints now
        if (r?.loggedIn) {
          try { u = await fetchJson(`/api/accounts/home-subscription/${encodeURIComponent(id)}/usage`, { method: 'POST' }); } catch { u = null; }
          if (u?.ok || (u && READ_FAILURE[u.code])) { try { const d = await fetchJson('/api/usage'); if (d) this._applyUsage?.(d); } catch { } }   // r5799 / r5868: a read that wrote nothing repaints the row's words now
        }
        const name = r?.email || r?.name || '';
        showToast(!r?.loggedIn ? t('Still not signed in — open “Add {login} account…” to finish the login.', { login })
          : u?.ok ? t('✓ Signed in as {name} — usage read', { name }) + (u.stopped ? ' · ' + stopWords('turn-started') : '')
          : u && !u.throttled && u.code !== 'no-reading' ? t('✓ Signed in as {name} — usage not read: {reason}', { name, reason: usageNotReadReason(u) || t('server unreachable') })   // r5868 (2): the row's own words for that cause
          : t('✓ Signed in as {name}', { name }), { type: !r?.loggedIn ? 'error' : undefined });
        { const w = refreshUnsavedWords(u, { t, name }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // read, and not saved yet (B-574d U2a)
        refresh();
      };
      const doRename = async () => {
        const name = await showInputDialog({ title: t('Rename account'), label: t('Account name'), value: a?.name || '', confirmText: t('Save'), rows: accountIdRows(id) });   // B-ae8c: its ID, read-only, copyable
        if (name && name.trim() && name.trim() !== a?.name) {
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim() }) }); }
          catch (err) { showToast(t('Rename failed — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
      };
      const doDelete = async () => {
        if (!(await showConfirmDialog({ title: t('Remove account'), confirmText: t('Remove'), message: t('Remove "{name}" from VibeSpace? Sessions already running keep working.', { name: a?.name }) }))) return;
        try { const r = await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' }); showToast(r && r.keptFolder ? t('Removed “{name}” — its sign-in folder is kept: a pool could not be moved off it', { name: a?.name || '' }) : t('Removed “{name}”', { name: a?.name || '' })); }   // B-e381: a kept folder is said
        catch (err) { showToast(t('Could not remove the account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
        refresh();
      };
      const r = e.target.closest('.acct-menu').getBoundingClientRect();
      // B-4373 unit C (r7362): a pool's ⋯ = the pools' ONE block (Members…; a member-bound pool draws no hot item) + Rename + Remove;
      // an account's gains «Exclude from pool “…”», as the Claude and Codex menus have it
      showContextMenu(r.left, r.bottom + 4, a?.pooled ? [
        ...this._poolMenuItems(id, a, refresh),
        { label: t('Rename account'), action: doRename },
        { separator: true }, { label: t('Remove account'), action: doDelete },
      ] : [
        { label: t('Sign in again'), action: () => { done(); this._signInHomeAccount(be, id); } },
        { label: t('Re-check'), action: doRecheck },
        { label: t('Rename account'), action: doRename },
        ...this._excludeFromPoolItems(a, list, refresh),   // one click off a pool (B-ad05)
        { separator: true }, { label: t('Remove account'), action: doDelete },
      ]);
    };
  },


  /** B-3d6a: Manage agents opened FOR a machine (the «not found» dialog's door): a paired machine's id ⇒ Machines › THAT machine (its
   *  card open — the remembered open set, so its probe runs as a remembered card's — and scrolled into view once drawn); none ⇒
   *  this machine: the Accounts tab, where its Re-check lives. */
  _showAgentsFor(hostId = null, opts = {}) {
    try { localStorage.setItem('vibespace.agentsTab', hostId ? 'machines' : 'accounts'); } catch { /* the tab falls back to Accounts */ }
    if (hostId) {
      try { const open = new Set(JSON.parse(localStorage.getItem('vibespace.agentsMachOpen') || '[]')); open.add(String(hostId)); localStorage.setItem('vibespace.agentsMachOpen', JSON.stringify([...open])); } catch { /* a closed card, as before */ }
      this._agentsFocusHost = String(hostId);
    }
    // its read: the rail's Agents panel ALREADY showing (left on Accounts, brought back after a reload) is not redrawn by the open
    // below — repaint it so the Machines tab and the machine's card appear
    const shown = !opts.container && !opts.forceModal && !this.isMobile && !!this.sidebar?._railEl && this.sidebar?._activeTab === 'agents';
    const r = this._showAgentsDialog(opts);
    if (shown) { try { this._agentsRefreshHook?.(); } catch { } }
    return r;
  },
  /** (.468) Manage agents AT one account's row: where an item of For you about that account goes (src/foryou-actions.js, the door `account`) */
  openAccountRow(id) { this._agentsFocusAccount = id ? String(id) : null; return this._showAgentsFor(); },
  /** `byItself` (row B-0577): nobody pressed for this drawing — the watch opened it, or the page's start laid the rail's last panel again */
  _showAgentsDialog({ container, forceModal, onClose, opener = 'person', byItself = opener === 'system' } = {}) {
    // rail mode: render into the sidebar panel instead of a modal (one source).
    // Skip _railGo when the agents panel is ALREADY active — its re-click
    // semantics COLLAPSE the sidebar (the usage popup's "Full overview" door
    // would close the very panel it points at). forceModal callers (the
    // onboarding wizard, 2.267.4) need the MODAL regardless — the rail panel
    // would open BEHIND the wizard overlay.
    if (!container && !forceModal && !this.isMobile && this.sidebar?._railEl) {
      this.sidebar.toggle?.(true);
      this.sidebar._railShow?.('agents', { byItself });   // the rail's one show door (never the re-click's collapse)
      return;
    }
    // lane dialog-unsaved-guard: the Advanced fold's instructions / stop-nudge numbers typed and not saved ⇒ ✕ / Esc / the
    // backdrop asks (every other row here acts at once); the fold registers its own test and Save below
    const adv = { dirty: () => false, save: () => true, form: null, follow: () => {} };   // form: made once for this surface — a push or a tab press never draws over what is typed in it (r18451)
    // THE SURFACE OWNS ITS ROWS' LISTENERS (lane phone-roster-fold r3): ONE controller per drawn surface, aborted by its end —
    // every door of the form runs onClose (✕, Esc, its window closed, a queued form dropped); the rail panel's dispose is the
    // function returned below. Each render holds its own controller under it (renderCtl), aborted by the next render
    // before it draws; a row's fold binds to its render's signal
    const surface = new AbortController();
    const shell = container ? { body: container, close: () => {} } : createModalShell({
      // one subject: the one Agents manager (every machine's section on one surface)
      id: 'agents-dialog-overlay', title: t('Agents'), dialogClass: 'agents-dialog',
      bodyClass: 'agents-dialog-body', escapeToClose: true, onClose: () => { surface.abort(); onClose?.(); }, opener,
      unsaved: { isDirty: () => adv.dirty(), save: () => adv.save() }, kind: 'form',
    });
    // lane dialog-yield r3: the manager opened again is RAISED — its refresh hook and its countdown tick stay bound to the live
    // body (c3ed5f0a bound them to a detached one: _agentsRefreshHook answered false and the visible manager stopped refreshing)
    if (shell.raised) { this._agentsRefreshHook?.({ byItself }); return; }
    // rail panel: carry the SAME body class so one stylesheet (incl. the
    // container queries) serves modal and panel — the panel's narrow-width
    // crush came from modal-scoped rules never applying there
    if (container) container.classList.add('agents-dialog-body');
    const { body, close: done } = shell;
    body.innerHTML = `<div class="ob-loading">${t('Checking\u2026')}</div>`;

    const BACKENDS = [
      // installCmd: claude's official native installer is user-local
      // (~/.local/bin, no root, no npm-prefix permission trap); codex is
      // installed by npm: the vendor has an installer of its own too, but the update door knows the owner of an npm folder's
      // copy, never of that one's (codex's descriptor declares no updater). «Update» is the hub's door (主开发 r5800): each row's recipe is
      // what owns the copy the shell runs (its npm folder, else the harness descriptor's `ownUpdate`).
      { key: 'claude', label: 'Claude Code', loginCmd: 'claude', installCmd: 'curl -fsSL https://claude.ai/install.sh | bash' },
      // codex login is ALWAYS --device-auth (user directive, 2.105.1): plain
      // `codex login` starts a localhost:1455 callback server on the machine
      // running the CLI — unreachable from the user's browser on remote hosts
      // AND on managed/container instances (the callback would land on the
      // user's own machine). Device auth prints a URL + one-time code instead
      // and works everywhere, including this dev box.
      { key: 'codex', label: 'Codex', loginCmd: 'codex login --device-auth', installCmd: 'npm install -g @openai/codex@latest',
        // row B-e243: the copy a container's rebuild keeps — the same package into the home's own folder. The update door takes it
        // from there as it is (that folder named, the login shell's npm): nothing here is remembered about it
        homeCopyCmd: 'npm install -g --prefix "$HOME/.local" @openai/codex@latest' },
      // Antigravity CLI (lane antigravity-harness): this machine only (no remote probe reports it; a named account's login
      // never leaves it). The machine login = agy's own sign-in in its TUI (a link + a pasted code); `agy update` is its
      // own updater (it also updates itself in the background); the installer is Google's documented one (user-local).
      { key: 'antigravity', label: 'Antigravity CLI', cliName: 'agy', localOnly: true, homeRoster: true, loginCmd: 'agy', installCmd: 'curl -fsSL https://antigravity.google/cli/install.sh | bash' },
      // OpenCode (row B-6631): this machine only. What installs it, its vendor's page and its own sign-in command come with its row from the hub (src/server/harness-setup.js), the
      // words of its states from own-program-row.js. `ownSignIns`: it keeps its sign-ins itself, so no roster stands under it and nothing says «not logged in»
      { key: 'opencode', label: 'OpenCode', cliName: 'opencode', ownSignIns: true, localOnly: true },
    ];
    // Machine-sectioned overview (2.245.0): no host selector anymore — the
    // surface stacks "This machine" plus one section per configured host,
    // each with its full block (CLI status rows, account rosters, integration
    // row). Host sections list only VERDICT-usable accounts (B-f531 — the
    // server computes usable/linked/held, never the client) plus the host's
    // own CLI-login row with its quota.
    // Reentrancy guard: a refresh mid-fill starts a NEW pass whose
    // innerHTML='' wipes the old one's partial rows — but the OLD fills
    // resume after their next await and would keep appending. Generation
    // ticket; stale runs stop at every await/append point.
    let refreshGen = 0;
    let renderCtl = null;
    surface.signal.addEventListener('abort', () => renderCtl?.abort(), { once: true });
    const place = placeKeeper(body, '.acct-key-row[data-id], .agents-mach-acc[data-host]');
    // Render ONE machine's full block into its own section container. The
    // container param is deliberately named `body` so the extensive existing
    // append logic below (backend rows, rosters, integration) runs unchanged
    // inside the section — nothing in it needs the OUTER dialog body.
    const renderMachine = async (body, selectedHost, hostLabel, hostTransport, stale, byItself = false) => {
      const run = (cmd, { signIn = false, purpose } = {}) => {   // signIn: a login terminal — not a session row (lane door-day-one-landing)
        done();
        const open = signIn ? (c, o) => this.openSignInTerminal(c, o) : (c, o) => this.openShellTerminal(c, o);
        if (selectedHost) open(undefined, { hostId: selectedHost, initialCommand: cmd });
        else open(undefined, { initialCommand: cmd, ...(purpose ? { purpose } : {}) });
      };
      // Row actions re-render the WHOLE surface (all machines) — the same
      // full-refresh semantics the single-machine dialog had.
      const refresh = () => { this._agentsRefreshHook?.(); };
      // WHO LOOKS AT THAT MACHINE (row B-0577): the person who opened it or pressed a row, or this surface drawing itself again (a push, a page laid at
      // its start): then its asks say so, and one that machine's list refuses takes nothing away — what the last look read stays drawn
      const read = selectedHost ? ((this._agentsRead ||= {})[selectedHost] ||= {}) : {};
      // — MARKED (`kept`: when it was read), with its date said above it, and stamped nowhere as read now
      let keptAt = 0, keptLine = null;
      const look = (what, r) => {
        if (r && !r.error) { read[what] = { at: Date.now(), r }; return r; }
        const had = byItself && refusedByName(r) ? read[what] : null;
        if (!had) return r;
        keptAt = Math.min(keptAt || had.at, had.at);
        return { ...had.r, kept: had.at };
      };
      const sayKept = () => {
        if (!keptAt) return;
        if (!keptLine) { keptLine = document.createElement('div'); keptLine.className = 'ob-backend usage-warn agents-kept'; body.appendChild(keptLine); }
        keptLine.textContent = t('Not looked at now: this machine’s Hub automation did not let VibeSpace look by itself, so what is shown here is from {when}. Re-check looks now.', { when: when(keptAt, { words: true }) });
      };
      let st = {};
      // a person's Install / Re-check asked for a fresh look at this machine's CLIs (cliCmds.check's `force`)
      const recheck = !selectedHost && !!this._cliRecheckDue;
      if (recheck) this._cliRecheckDue = false;
      try { st = look('status', await fetchJson(selectedHost ? `/api/hosts/${selectedHost}/backend-status` : `/api/backend-status${recheck ? '?recheck=1' : ''}`, { byItself })) || {}; } catch {}
      if (stale() || !body.isConnected) return;
      // Accounts render UNDER their CLI: Anthropic accounts below Claude Code,
      // OpenAI/Codex accounts below Codex. Shared context for the extracted
      // renderers (they capture the same closures the dialog builds).
      // Host login identity probed ONCE for both rosters (claude email/key
      // shapes + codex JWT email — 2.188.0).
      let racct = null;
      if (selectedHost) { try { racct = look('accounts', await withHostKeyTail(selectedHost, await fetchJson(`/api/hosts/${encodeURIComponent(selectedHost)}/accounts-status`, { byItself }))); } catch {} }   // B-ee0a: its CLI-key tail, the person's read
      if (stale() || !body.isConnected) return;
      if (selectedHost) sayHostFoldUnjudged(selectedHost, racct);   // B-360d: the host's fold could not compare these rows — said
      body.querySelector('.ob-loading')?.remove();
      sayKept();
      const actx = { body, selectedHost, hostLabel, done, run, refresh, st, stale, racct };
      // the B-f276 family (主开发 r2947 (3)): accounts that could not be read are never shown as none — the panel says so above the rosters
      if (!selectedHost && this._accounts?.held) { const hb = document.createElement('div'); hb.className = 'ob-backend'; hb.innerHTML = `<div class="usage-warn">${escHtml(this._accounts.held.code === 'torn bytes' ? t('The accounts file is damaged — its bytes are kept beside it. Nothing is changed and no conversation starts on another login until it is mended or removed and VibeSpace restarted.') : t('The accounts could not be read — none is shown as gone. Nothing is changed and no conversation starts on another login until they read; VibeSpace reads them again by itself.'))}</div>`; body.appendChild(hb); }
      // (r2947 (2)): while held, every Add… door of the panel is refused BY NAME in one dialog — never a list written from nothing
      if (!selectedHost && this._accounts?.held && !body._accountsHeldDoor) { body._accountsHeldDoor = true; body.addEventListener('click', (ev) => { const b = ev.target && ev.target.closest ? ev.target.closest('.acct-add') : null; if (!b || !this._accounts?.held) return; ev.stopPropagation(); ev.preventDefault(); this._accountsHeldDialog(refresh); }, true); }
      // A THROWN roster render used to vanish the whole accounts list from the
      // section with no trace — that empty catch already hid a real
      // ReferenceError (`racct`) that killed the codex roster on every host
      // view for releases, and it read as "this machine just has no accounts".
      const renderRoster = async (which) => {
        if (BACKENDS.find((x) => x.key === which)?.ownSignIns) return;   // (before the Codex branch below: this program's sign-ins are nobody's accounts here)
        try {
          if (which === 'claude') await this._renderClaudeAccounts(actx);
          else if (BACKENDS.find((x) => x.key === which)?.homeRoster) await this._renderHomeAccounts(actx, which); // the row DECLARES an isolated-home roster (antigravity)
          else await this._renderCodexAccounts(actx);
        } catch (err) {
          try { track('error', 'agents-roster-render-failed', `${which}: ${err?.message || err}`, err?.stack); } catch { }
          if (stale() || !body.isConnected) return;
          const warn = document.createElement('div');
          warn.className = 'ob-backend';
          warn.innerHTML = `<div class="usage-warn">${escHtml(t('The {backend} accounts list failed to render — {reason}', { backend: getBackendMeta(which).label, reason: String(err?.message || err) }))}</div>`;
          body.appendChild(warn);
        }
      };
      // A host whose status probe failed must SAY so — the empty status
      // object otherwise renders "not installed" + Install buttons for a
      // machine that is simply unreachable (honest-state rule).
      const unreachable = !!selectedHost && (!!st?.error || (!st?.claude && !st?.codex)), unasked = byItself && refusedByName(st);   // refused by its list, nothing read before: nobody looked, and the row says so — never «unreachable»
      // r5855 (1) / (4): the update door's state — the CLIs updating now (a page opened mid-run sees «Updating…») and each
      // harness's own updater (the paired machine's road); one read per section
      const doorState = (await fetchJson('/api/cli-update').catch(() => null)) || {};
      if (stale() || !body.isConnected) return;
      for (const b of BACKENDS) {
        if (b.localOnly && selectedHost) continue; // a CLI no remote probe reports (antigravity) — its row and roster live under “This machine”
        if (unreachable) {
          const row = document.createElement('div'); row.className = 'ob-backend';
          const left = document.createElement('div'); left.className = 'ob-backend-id';
          left.innerHTML = `<b>${b.label}</b> <span class="ob-warn">${unasked ? t('not looked at: this machine’s Hub automation did not let VibeSpace look by itself — press Re-check to look now') : t('unreachable')}</span>`;
          row.append(left);
          body.appendChild(row);
          // Rosters still render — the CLI-login row + note carry the state
          await renderRoster(b.key);
          if (stale()) return;
          continue;
        }
        const info = st[b.key] || {}, own = b.ownSignIns ? ownProgramView(info, { cli: b.label }) : null;
        const row = document.createElement('div'); row.className = 'ob-backend'; row.dataset.program = b.key;
        const left = document.createElement('div');
        // one line: name \u00b7 version chip \u00b7 status \u2014 the version's own "(Claude
        // Code)" suffix just repeats the label and wrapped badly when narrow
        const ver = info.version ? String(info.version).replace(/\s*\((?:claude code|codex(?:-cli)?)\)\s*$/i, '') : '';
        left.className = 'ob-backend-id';
        // API-key-style logins (console-managed key / env var / apiKeyHelper)
        // say so \u2014 mirrors the CLI's own "API Usage Billing" statusline
        const lm = info.loginMethod;
        const lmLabel = (lm === 'console-key' || lm === 'env-key') ? t('API key') : lm === 'key-helper' ? 'apiKeyHelper' : '';
        // apiKeyHelper OUTRANKS OAuth in the CLI (2.191.0, CW-H200 incident:
        // fresh OAuth login + a leftover helper = every session bills the
        // helper key while this row said just "logged in") \u2014 warn loudly.
        const helperWarn = (info.keyHelper && lm !== 'key-helper')
          ? ` <span class="ob-warn" title="${escHtml(t('The CLI prefers a configured apiKeyHelper over the OAuth login \u2014 sessions using the machine\u2019s own login bill via the helper key. Sessions that bill a subscription account you chose bypass the helper (from their next start); to change the machine-wide default, remove apiKeyHelper from ~/.claude/settings.json.'))}">\u26a0 ${t('apiKeyHelper overrides this login')}</span>` : '';
        left.innerHTML = `<b>${b.label}</b>${ver ? ` <span class="ob-ver">${escHtml(ver)}</span>` : ''} ${
          own ? `<span class="${{ ok: 'ob-ok', dim: 'ob-ver', warn: 'ob-warn', bad: 'ob-bad' }[own.tone]}">${escHtml(own.status)}</span>`
          : !info.installed ? `<span class="ob-bad">${t('not installed')}</span>`
          : info.loggedIn ? `<span class="ob-ok">\u2713 ${t('logged in')}</span>${lmLabel ? ` <span class="ob-ver">${escHtml(lmLabel)}</span>` : ''}${helperWarn}`
          // Machine login dead but NAMED/pooled accounts carry the sessions
          // (the pooling-era normal state, 2.267.1): "not logged in" read as
          // "Claude is broken" \u2014 say what's actually true. Log in stays
          // offered (it's still how you revive the machine login). The cause
          // is only claimed when KNOWN (2.267.4): token-less creds = expired;
          // no creds at all = never set up \u2014 don't invent idle-expiry.
          : (info.namedLoggedIn > 0)
            ? `<span class="ob-ver">${info.machineLoginState === 'expired' ? t('machine login inactive') : t('machine login not set up')}</span> <span class="ob-ok">${t('{n} named account(s) in use', { n: info.namedLoggedIn })}</span>`
          : `<span class="ob-warn">${t('not logged in')}</span>`
        }`;
        // THE OBSERVED CENSUS (lane cli-shell-truth): ONE line under the version chip — where this machine's CLI was
        // found and by whom («found by your zsh at ~/.nvm/…/codex» / «not found by your zsh · the hub's PATH has …» /
        // «your zsh could not be asked (timed out) · using the hub's PATH»). A remote host's row is its probe's own.
        // B-69ec: a remote host's row says where THAT machine's login shell found it (its last create's answer)
        {
          const where = own && own.where === false ? null : !selectedHost ? cliWhereWords(info) : remoteCliWhereWords(st.cliWhere && st.cliWhere[b.key], hostLabel);
          if (where && where.tone === 'warn') {
            const el = document.createElement('div');
            el.className = 'ob-cli-where ob-cli-where-warn';
            el.textContent = where.text; // a path the shell printed is data
            left.appendChild(el);
          } else if (where) {
            // lane ui-plain-words agents-accounts-4: nothing is wrong ⇒ where it was found is a technical detail (folded)
            const fold = techFold([where.text], { mono: true, className: 'ob-cli-where-fold' });
            fold.querySelector('.tech-fold-line').classList.add('ob-cli-where');
            left.appendChild(fold);
          }
        }
        for (const line of own ? own.lines : []) { const el = document.createElement('div'); el.className = 'agents-note'; el.textContent = line; left.appendChild(el); }
        // 主开发 r5805 / r5854: more than one copy of this CLI on this machine — each, the one the shell runs, and the person's choice
        if (!selectedHost && info.installed) fillCliCopies(left, b, { stale, after: () => { this._cliRecheckDue = true; refresh(); } });
        const actions = document.createElement('div'); actions.className = 'agent-actions';
        if (!info.installed && b.installCmd) {
          const instBtn = document.createElement('button'); instBtn.className = 'agent-btn primary'; instBtn.textContent = t('Install');
          instBtn.title = b.installCmd + (selectedHost ? ` — ${t('runs on the selected remote host')}` : '');
          // the next status read after an Install is a PERSON'S: the server looks the CLI up NOW (?recheck=1), never
          // the read-time bound's last answer (lane antigravity-card-fixes)
          instBtn.onclick = () => { if (!selectedHost) this._cliRecheckDue = true; run(b.installCmd); };
          actions.appendChild(instBtn);
        }
        // a program that keeps its own sign-ins: the acts of its state (row B-6631). Its install is a terminal that says so: the hub knows by it that one stands, whatever page looks
        for (const a of own ? own.acts : []) {
          const btn = document.createElement('button'); btn.className = a.primary ? 'agent-btn primary' : 'agent-btn'; btn.textContent = a.label; btn.title = a.title; btn.dataset.act = a.act;
          btn.onclick = async () => {
            if (a.act === 'page') { try { window.open(info.setup.page, '_blank', 'noopener'); } catch { } return; }
            if (a.act === 'show') {
              const now = info.installing || {}, sid = Object.keys(now.each || {}).filter((x) => now.each[x] === now.runs).pop(), s = (this.sidebar?._webuiSessions || []).find((x) => x && x.id === sid) || {};
              done(); if (sid) this.attachSession(sid, s.name || b.label, s.cwd || '', { mode: 'terminal', backend: 'shell' }); return;
            }
            if (a.act === 'install') {
              const first = info.installing && info.installing.runs === null ? Object.keys(info.installing.each || {}) : [];   // nobody can tell whether it has ended: two npm at once would lay one over the other
              if (first.length && !(await showConfirmDialog({ ...installAgainWords() }))) return;
              btn.remove();   // gone at the first press: in the side panel the page stays, and a second one would start a second npm
              for (const sid of first) this.endConversation(sid, undefined, { endTree: true });
              await this._terminalsGone(first);
              this._cliRecheckDue = true; run(info.setup.install, { purpose: installPurpose(b.key) }); return;
            }
            const cmd = absCmd(info.setup.signIn); if (await showConfirmDialog({ ...signInWords(b.label, info.setup.offers) })) run(cmd, { signIn: true });
          };
          actions.appendChild(btn);
        }
        // a CLI installed some other way (a terminal, a package manager): Re-check asks your login shell now — on an
        // installed row too (lane cli-shell-truth: a newer install under another node version is adopted then)
        if (!selectedHost && (!info.installed && b.installCmd || info.answer || own)) {
          const reBtn = document.createElement('button'); reBtn.className = 'agent-btn cli-recheck'; reBtn.textContent = own ? own.recheck : t('Re-check');
          reBtn.title = t('Look for the {cli} command on this machine again', { cli: b.cliName || b.key });
          reBtn.onclick = () => { this._cliRecheckDue = true; refresh(); };
          actions.appendChild(reBtn);
        }
        // Helper terminals are LOGIN shells — /etc/profile resets PATH, and a
        // host missing ~/.local/bin in ~/.profile made a bare `claude update`
        // die "command not found" (fleet-wide him188 incident). Local commands
        // that START with the CLI name use the server-resolved absolute path;
        // remote hosts keep the bare name (their path layout is unknown here).
        const absCmd = (cmd) => {
          if (selectedHost || !info.cmdPath) return cmd;
          const name = b.cliName || (b.key === 'claude' ? 'claude' : 'codex');
          return cmd.startsWith(name + ' ') || cmd === name ? `"${info.cmdPath}"` + cmd.slice(name.length) : cmd;
        };
        // With named/pooled accounts carrying the sessions, a PRIMARY "Log in"
        // next to "+ Add account…" was two green look-alikes with no visible
        // distinction (2.268.4, user report) — the machine-wide login demotes
        // into the Add-account menu then ("Log in machine-wide…"); a machine
        // with NO named accounts keeps the button (it IS the primary path).
        // lane ui-needs-a-button (agents-accounts-8): with named accounts in use the machine login stays ON its row — a quiet
        // «Log in on this machine…» (two green look-alikes were the 2.268.4 report), never only the last item of a menu
        const quietLogin = b.key === 'claude' && !selectedHost && info.namedLoggedIn > 0;
        if (info.installed && !info.loggedIn && !own) {
          const loginBtn = document.createElement('button'); loginBtn.className = quietLogin ? 'agent-btn' : 'agent-btn primary'; loginBtn.textContent = quietLogin ? t('Log in on this machine…') : t('Log in');
          loginBtn.title = selectedHost ? t('Logs in ON the selected remote host (its own login, not VibeSpace)') : '';
          loginBtn.onclick = () => run(selectedHost && b.remoteLoginCmd ? b.remoteLoginCmd : absCmd(b.loginCmd), { signIn: true });
          actions.appendChild(loginBtn);
        }
        // 主开发 r5800 / r5855 (THE CLI LOCATION LAW, applied to an update): on this machine the hub's door updates THE COPY THE
        // PERSON'S SHELL RUNS — its folder's npm, into that folder or the one that npm names (row B-e243; or the npm the shell resolves,
        // that copy's prefix named), or the CLI's own updater — and reads the version again: the press answers at once, the outcome comes by the hub's push (every
        // open page: _cliUpdateDone), never the package manager's own words; a page opened mid-run sees «Updating…». Another
        // machine's row: a CLI with its own updater is updated there AS AT THE RELEASE (that updater typed into that machine's
        // login-shell terminal: its shell updates its own copy); one with none types nothing, says why, and gives the recipe.
        if (info.installed && !(own && !own.update)) {
          const updBtn = document.createElement('button'); updBtn.className = 'agent-btn'; updBtn.textContent = t('Update');
          const ownUpdate = (doorState.own || {})[b.key] || null;
          if (selectedHost && ownUpdate) {
            updBtn.title = t('Runs {cli}’s own updater in a terminal on that machine — its shell updates its own copy', { cli: b.label });
            updBtn.onclick = () => run(`${b.cliName || b.key} ${ownUpdate.join(' ')}`);
          } else if (selectedHost) {
            updBtn.title = t('Opens a terminal on that machine — the hub cannot read which folder that copy belongs to');
            updBtn.onclick = () => { showToast(cliUpdateWords({ code: 'remote', command: b.installCmd }, { cli: b.label, host: hostLabel }), { duration: 15000 }); run(undefined); };
          } else {
            updBtn.title = t('Updates {cli} with what installed it, then reads the version your shell runs', { cli: b.label });
            const pend = cliUpdatePending((this._cliUpdatePressed || {})[b.key], doorState, b.key);   // r5907 (2)
            if (pend && pend !== 'running') { const { [b.key]: _was, ...rest } = this._cliUpdatePressed || {}; this._cliUpdatePressed = rest; }
            if (pend && pend.show) showToast(cliUpdateWords(pend.show, { cli: b.label }), { duration: 15000 });
            if (pend === 'unknown') {
              const note = document.createElement('div'); note.className = 'ob-cli-where ob-cli-where-warn';
              note.textContent = t('The outcome of the {cli} update is not known — VibeSpace restarted while it ran. Re-check reads the version again.', { cli: b.label });
              const rb = document.createElement('button'); rb.className = 'agent-btn cli-recheck'; rb.textContent = t('Re-check');
              rb.onclick = () => { this._cliRecheckDue = true; refresh(); };
              note.appendChild(rb); left.appendChild(note);
            }
            if ((doorState.running || []).includes(b.key)) { updBtn.disabled = true; updBtn.textContent = t('Updating…'); }
            updBtn.onclick = async () => {
              updBtn.disabled = true; updBtn.textContent = t('Updating…');
              const press = async (confirmHold) => { try { return await fetchJson('/api/cli-update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backend: b.key, ...(confirmHold ? { confirmHold: true } : {}) }) }); } catch (e) { return { error: String((e && e.message) || e) }; } };
              let r = await press(false);
              // B-27e2: the door started nothing — the update would leave a pool with no account for new conversations while the new
              // build is checked; the tree's own dialog says who and for how long, and its confirm is the second press
              if (r && r.code === 'would-empty-pool') {
                const w = cliHoldWords(r, { cli: b.label });
                const tail = document.createElement('p'); tail.className = 'dialog-hint'; tail.textContent = w.tail;   // the dialog's own hint style, no size of its own
                const go = await showConfirmDialog({ title: w.title, message: w.message, items: w.items, extra: tail, confirmText: w.confirmText });
                if (!go) { updBtn.disabled = false; updBtn.textContent = t('Update'); return; }
                updBtn.disabled = true; updBtn.textContent = t('Updating…');
                r = await press(true);
              }
              if (r && r.started) { this._cliUpdatePressed = { ...(this._cliUpdatePressed || {}), [b.key]: r.since }; showToast(cliUpdateWords({ code: 'started' }, { cli: b.label }), { duration: 8000 }); return; }
              showToast(cliUpdateWords(r, { cli: b.label }), { duration: 15000 });
              this._cliRecheckDue = true; refresh();
            };
          }
          actions.appendChild(updBtn);
        }
        // READ-ONLY rule view + the human-triggered local checks for the
        // MACHINE's own login (rulings 10 + 6). The per-account rosters carry
        // the same block for named accounts; this row is the only door for a
        // machine that has none. Local only — a remote host's rules and CLI
        // live on that machine and this reader does not.
        {
          const checks = own ? [] : this._rulesAndChecksItems(b.key, { selectedHost });
          if (info.installed && checks.length) {
            const chkBtn = document.createElement('button'); chkBtn.className = 'agent-btn'; chkBtn.textContent = t('Rules & checks');
            chkBtn.title = t('Read-only: permission rules, plus local checks that make no network requests');
            // lane ui-controls-and-bugs (the walk: a menu of ONE live row beside rows that only explain): one live act ⇒ the button
            // IS that act («权限规则…»); the checks it cannot offer say why in its title (they are not doors)
            const live = checks.filter((x) => !x.separator && typeof x.action === 'function' && x.off == null);
            if (live.length === 1) {
              chkBtn.textContent = live[0].label;
              const whyNot = checks.filter((x) => x.off != null).map((x) => `${x.label}: ${x.off}`);
              if (whyNot.length) chkBtn.title = [live[0].title, ...whyNot].filter(Boolean).join('\n');
              chkBtn.onclick = () => live[0].action();
            } else chkBtn.onclick = () => { const rect = foldAnchor(chkBtn).getBoundingClientRect(); showContextMenu(rect.left, rect.bottom + 4, checks.filter((x) => !x.separator)); };
            actions.appendChild(chkBtn);
          }
        }
        // Ephemeral-install warning (2.229.0, LOCAL machine only — remote
        // hosts' layout is theirs): a claude living outside $HOME (image-baked
        // npm-global) is wiped back to the baked version on every container
        // rebuild — userW updated, got Opus 5 for 3 days, then a pod rebuild
        // silently reverted the opus alias to 4.8. Offer the persistent
        // user-local install right here (native installer → ~/.local, which
        // wins PATH; the login shell is asked again at the next look, so new sessions take it then).
        // Row B-e243: a row that declares a home copy's command says it on a VibeSpace image only (homeCopyOf).
        const homeCopy = homeCopyOf(b, info, { remote: !!selectedHost });
        if (homeCopy) left.appendChild(homeCopyRow({ path: info.install.binPath, ...homeCopy, press: () => { this._cliRecheckDue = true; run(homeCopy.cmd); } }));
        if (!selectedHost && b.key === 'claude' && info.installed) {
          if (info.install && !info.install.userLocal && b.installCmd) {
            // lane ui-plain-words agents-accounts-4: the risk in one line; the system path on hover
            left.appendChild(homeCopyRow({ path: info.install.binPath, words: t('If this runs in a container, this copy is lost when the container is rebuilt.'), cmd: b.installCmd, press: () => { this._cliRecheckDue = true; run(b.installCmd); } }));
          }
          // THE UNREGISTERED BUILD (lane cli-2-1-308-records — the treadmill): the hub's claude is a build this release has
          // no record table for (src/server/cli-registration.js) ⇒ say so, and offer its record draft — the static dump of
          // the installed binary (its strings; it is never run) into data/claude-cli-dumps/<v>.json for the next release
          {
            const w = hubRegistrationRow(await fetchJson('/api/cli-registration'), { t });
            if (stale()) return;
            if (w) {
              const regRow = document.createElement('div');
              regRow.className = 'ob-cli-unregistered';
              regRow.innerHTML = `<span class="usage-warn">⚠ ${escHtml(w.line)}</span>${w.draft ? ` <span class="dim ob-cli-draft">${escHtml(w.draft)}</span>` : ''}`;
              if (w.button) {
                const draftBtn = document.createElement('button'); draftBtn.className = 'agent-btn'; draftBtn.textContent = w.button.label;
                draftBtn.title = w.button.title;
                draftBtn.onclick = async () => {
                  draftBtn.disabled = true;
                  try {
                    const r = await api('/api/cli-registration/draft', { method: 'POST' });
                    const words = draftLine({ file: r.file, changes: r.changes, against: r.against }, t);
                    const said = document.createElement('span'); said.className = 'dim ob-cli-draft'; said.textContent = words;
                    draftBtn.replaceWith(said);
                    showToast(words, { type: 'success' });
                  } catch (e) { draftBtn.disabled = false; showToast(t('Could not draft the record table: {why}', { why: e.message }), { type: 'error' }); }
                };
                regRow.appendChild(draftBtn);
              }
              left.appendChild(regRow);
            }
          }
        }
        if (stale()) return;
        if (own) row.classList.toggle('acts-below', actions.childElementCount > 2);   // its words are sentences: beside three buttons they stood in a narrow column
        row.append(left, actions);
        body.appendChild(row);
        foldRowByTier(row, actions, () => this.isMobile, renderCtl.signal); // the fold follows the CURRENT tier: on a phone beyond three buttons (or the row's width) the rest fold into «…»; on the desktop the row is the base's
        // Account roster for THIS backend, right under its status row.
        await renderRoster(b.key);
        if (stale()) return;
      }
      // ── VibeSpace integration (task context hook) — local machine only.
      // Auto-installed at server start; this row makes the state VISIBLE and
      // repairable for non-engineers (auto-install can fail silently if e.g.
      // the CLI's settings file doesn't exist yet).
      if (!selectedHost) {
        // These probes run AFTER the section's '.ob-loading' was removed, so
        // while in flight the section looked complete with the row simply
        // ABSENT — and on failure the row never appeared at all, making a
        // failed probe indistinguishable from "integration not applicable".
        const probeStub = document.createElement('div');
        probeStub.className = 'ob-backend';
        probeStub.innerHTML = `<div><b>${t('VibeSpace integration')}</b> <span class="ob-ver">${t('checking…')}</span></div>`;
        body.appendChild(probeStub);
        let hs = null, hsErr = null;
        try { hs = await api('/api/agent-hooks'); } catch (err) { hsErr = err?.message || t('probe failed'); }
        if (stale()) { probeStub.remove(); return; }
        probeStub.remove();
        if (!hs) {
          const warn = document.createElement('div');
          warn.className = 'ob-backend';
          warn.innerHTML = `<div><b>${t('VibeSpace integration')}</b></div><div class="usage-warn">${escHtml(t('Could not read the hook status — {reason}', { reason: hsErr || t('server unreachable') }))}</div>`;
          body.appendChild(warn);
        }
        if (hs) {
          const row = document.createElement('div'); row.className = 'ob-backend';
          const left = document.createElement('div');
          const stateOf = (k, label) => {
            const st = hs[k] || {};
            if (st.installed) return `<span class="ob-ok">✓ ${label}</span>`;
            // r2345: the hook file was not read (the home did not answer in time, or an earlier read is still out) — no fact is
            // claimed either way, the reason is said
            if (st.unread) return `<span class="ob-warn">${escHtml(t('{label}: not read — {why}', { label, why: st.unread }))}</span>`;
            if (st.stale) return `<span class="ob-warn">${t('{label}: needs update', { label })}</span>`;
            if (st.parseError) return `<span class="ob-bad">${t('{label}: config unreadable', { label })}</span>`;
            // a missing hook file (lane hooks-create): its directory exists ⇒ the next start (or Apply, below) creates it;
            // no directory ⇒ that CLI has not run here and nothing is written (the retired advice to start the CLI was
            // false: the CLI does not write settings.json on its own — a chat-only user never had one)
            if (!st.fileExists) {
              if (st.creatable && !hs.optedOut) return `<span class="ob-warn">${t('{label}: will be created at the next start — or press Apply', { label })}</span>`;
              if (st.dirExists === false) return `<span class="ob-ver">${t('{label}: the CLI has not run on this machine', { label })}</span>`;
            }
            return `<span class="ob-warn">${t('{label}: not installed', { label })}</span>`;
          };
          const agy = hs.antigravity && hs.antigravity.dirExists !== false ? hs.antigravity : null;   // r19884: the hook that makes its question wait; a machine where it never ran has no row of it
          const allGood = hs.claude?.installed && hs.codex?.installed && (!agy || agy.installed);
          if (hs.integrationOff) {
            // Master switch (Settings → Integration) outranks this row — the
            // install route refuses and boot strips, so offer no buttons.
            left.innerHTML = `<b>${t('VibeSpace integration')}</b><div><span class="ob-warn">${t('Disabled — its master switch is off')}</span></div>`
              + `<div class="agents-note">${t('Sessions run the pristine CLI: no hooks, no injected context, no agent tools. Turning it on restores Task Group context.')}</div>`;
            { const d = settingsDoor(this, 'agents.vibespaceIntegration', { label: t('Turn on…') }); if (d) left.appendChild(needDoorButton(d)); } // lane ui-needs-a-button pick 5: the switch's door
            row.append(left);
            body.appendChild(row);
          } else if (hs.refused) {
            // THE ROOT VERDICT (src/server-root.js): a worktree / temp server
            // registers nothing — say why, offer no Install/Remove (the route
            // refuses by name), never a ✓ read off the owner's own file.
            left.innerHTML = `<b>${t('VibeSpace integration')}</b><div><span class="ob-warn">${escHtml(refusalLine(hs.refused, { t }).text)}</span></div>`
              + cliConfigChipsHtml({ ...hs.cliConfig, refused: null }, { where: t('this machine') });
            row.append(left);
            body.appendChild(row);
          } else {
            left.innerHTML = `<b>${t('VibeSpace integration')}</b><div>${stateOf('claude', 'Claude')} &nbsp; ${stateOf('codex', 'Codex')}${agy ? ` &nbsp; ${stateOf('antigravity', 'Antigravity')}` : ''}</div>`
              + cliConfigChipsHtml(hs.cliConfig, { where: t('this machine') })
              + `<div class="agents-note">${t("Lets sessions in a Task Group automatically receive the group's context (objective, shared files).")}</div>`;
            const actions = document.createElement('div'); actions.className = 'agent-actions';
            const installBtn = document.createElement('button');
            // the "Apply" the will-be-created lines name (lane hooks-create): while a hook file or a managed key's file
            // will be created, the primary button IS that Apply (POST /api/cli-config/apply — the boot registration +
            // the CLI-config plan, human-triggered); otherwise Install / Reinstall as before
            const willCreate = (!hs.optedOut && Object.values(hs).some((v) => v && typeof v === 'object' && v.creatable))
              || ((hs.cliConfig && hs.cliConfig.receipts) || []).some((r) => r.state === 'missing' && (r.missing || r.reason) === 'will-create');
            installBtn.className = 'agent-btn' + (allGood && !willCreate ? '' : ' primary');
            installBtn.textContent = willCreate ? t('Apply') : allGood ? t('Reinstall') : t('Install');
            installBtn.onclick = async () => {
              installBtn.disabled = true;
              try {
                if (willCreate) {
                  const r = await fetchJson('/api/cli-config/apply', { method: 'POST' });
                  if (!r || r.error || r.ok === false) showToast(t('Could not apply the CLI config — {reason}', { reason: (r && r.error) || t('server unreachable') }), { type: 'error' });
                  else showToast(t('CLI config applied on this machine'));
                } else {
                  const r = await fetchJson('/api/agent-hooks/install', { method: 'POST' });
                  // r3064 (7): a setting of the same run that did not land is said at the press, by name, in whichever toast it shows
                  const rowsSaid = Array.isArray(r?.rowsNotLanded) && r.rowsNotLanded.length ? t('a setting did not land: {what}', { what: r.rowsNotLanded.join('; ') }) : '';
                  if (!r || typeof r.error === 'string') showToast([r ? r.error : t('Install failed'), rowsSaid].filter(Boolean).join(' — '), { type: 'error' });   // B-225b r552: a refusal by name (the HELD settings in the hold's words, fetchJson's store_unread mapping; the switch off; a refused write) — never «installed»
                  else if (rowsSaid) showToast(`${t('Task Group context hook installed')} — ${rowsSaid}`, { type: 'error' });
                  else if (Array.isArray(r.noCli) && r.noCli.length) showToast(t('Nothing registered: no CLI folder on this machine ({dirs})', { dirs: r.noCli.join(', ') }));   // r3784: say what was done
                  else showToast(t('Task Group context hook installed'));
                }
              } catch { showToast(t('Install failed'), { type: 'error' }); }
              refresh();
            };
            actions.appendChild(installBtn);
            if ([hs.claude, hs.codex, agy].some((x) => x?.installed || x?.stale)) {
              const rmBtn = document.createElement('button'); rmBtn.className = 'agent-btn'; rmBtn.textContent = t('Remove');
              rmBtn.title = t("Take VibeSpace's hooks out of these programs (conversations stop receiving Task Group context)");
              rmBtn.onclick = async () => {
                if (!(await showConfirmDialog({ title: t('Remove the VibeSpace integration from this computer?'), message: t('The hooks are taken out of Claude Code, Codex and Antigravity. Claude Code conversations, and Codex ones in a terminal, then no longer get the context of their Task Groups and your instructions for agents by themselves, and Antigravity no longer waits for your answer when it asks you something. They can be installed again here at any time.'), confirmText: t('Remove'), danger: true }))) return;   // row B-6631: as on another machine
                rmBtn.disabled = true;
                try { const r = await fetchJson('/api/agent-hooks/uninstall', { method: 'POST' }); if (!r || r.success === false || typeof r.error === 'string') showToast(t('The hooks were not removed — {reason}', { reason: (r && r.error) || t('server unreachable') }), { type: 'error' }); else showToast(t('Hook removed')); } catch {}   // B-ddf3 unit 2 (r1518): a removal that did not land is said
                refresh();
              };
              actions.appendChild(rmBtn);
            }
            row.append(left, actions);
            body.appendChild(row);
            foldRowByTier(row, actions, () => this.isMobile, renderCtl.signal);
          }
        }
      } else {
        // ── VibeSpace integration ON THE HOST (2.129.0, backlog B-34bb):
        // remote sessions drop tools + a hook + keeper files under
        // ~/.vibespace there (per-spawn, silently — a user was rightly
        // startled finding them). This row makes that footprint VISIBLE:
        // per-tool freshness vs the local copies, remote hook registration,
        // keeper session files — with explicit Install/refresh + Remove.
        // ssh/dial round trip — same rule as the local probe: name the wait,
        // and never let a failed probe read as "integration not applicable"
        // (a user checking why remote context injection is broken saw nothing).
        const hostNameStub = hostLabel || t('remote host');
        const probeStub = document.createElement('div');
        probeStub.className = 'ob-backend';
        probeStub.innerHTML = `<div><b>${t('VibeSpace integration on {host}', { host: escHtml(hostNameStub) })}</b> <span class="ob-ver">${t('checking…')}</span></div>`;
        body.appendChild(probeStub);
        let rs = null, rsErr = null, rsUnasked = false;   // refused by its list with nothing read before: «not looked at», never a failed check
        try { rs = look('tools', await api(`/api/hosts/${encodeURIComponent(selectedHost)}/agent-tools`, { byItself })); }
        catch (err) { const had = look('tools', { error: err?.message || t('probe failed'), code: err?.code }); if (had.tools) rs = had; else { rsErr = had.error; rsUnasked = byItself && refusedByName(err); } }
        if (stale()) { probeStub.remove(); return; }
        probeStub.remove(); sayKept();
        if (!rs?.tools) {
          const warn = document.createElement('div');
          warn.className = 'ob-backend';
          warn.innerHTML = `<div><b>${t('VibeSpace integration on {host}', { host: escHtml(hostNameStub) })}</b></div>`
            + `<div class="usage-warn">${escHtml(rsUnasked ? t('not looked at: this machine’s Hub automation did not let VibeSpace look by itself — press Re-check to look now') : t('Could not check the integration on {host} — {reason}', { host: hostNameStub, reason: rsErr || t('unreachable') }))}</div>`;
          body.appendChild(warn);
        }
        if (rs && rs.tools) {
          const hostName = hostLabel || t('remote host');
          const row = document.createElement('div'); row.className = 'ob-backend';
          const left = document.createElement('div');
          const names = Object.keys(rs.tools);
          const presentN = names.filter(n => rs.tools[n].present).length;
          const outdatedN = names.filter(n => rs.tools[n].present && !rs.tools[n].current).length;
          const perTool = names.map(n => `${rs.tools[n].present ? (rs.tools[n].current ? '✓' : '≠') : '✗'} ${n}`).join('\n');
          let toolsHtml;
          if (!presentN) toolsHtml = `<span class="ob-warn">${t('tools: not installed')}</span>`;
          else if (presentN < names.length || outdatedN) toolsHtml = `<span class="ob-warn">${t('tools: {n}/{total} present, {stale} outdated', { n: presentN, total: names.length, stale: outdatedN })}</span>`;
          else toolsHtml = `<span class="ob-ok">✓ ${t('{n} tools current', { n: presentN })}</span>`;
          const hookHtml = ['claude', 'codex'].map((k) => rs.hooks?.[k]
            ? `<span class="ob-ok">✓ ${escHtml(getBackendMeta(k).label)} ${t('hook')}</span>`
            : rs.hooks?.[k] === null ? `<span class="ob-warn">${escHtml(getBackendMeta(k).label)} ${t('hook')}: ${t('not known — its hook file could not be read')}</span>`   // r4073 (3)
            : `<span class="ob-warn">${escHtml(getBackendMeta(k).label)} ${t('hook')}: ${t('not registered')}</span>`).join(' &nbsp; ');
          const extras = [];
          if (!rs.node) extras.push(`<span class="ob-bad">${t('node missing on the host — agent tools cannot run')}</span>`);
          if (rs.keeperSessions) extras.push(`<span>${t('{n} keeper session file(s)', { n: rs.keeperSessions })}</span>`);
          // Master switch awareness (live-synced settings store, same pattern
          // as the shipSubscriptionToRemote gate): the STATUS still renders —
          // seeing residue from earlier ON spawns is exactly what a pristine
          // verification needs — but the note tells the truth and Install is
          // withheld (the route refuses anyway); Remove stays as the cleanup.
          const masterOff = this.settings?.get?.('agents.vibespaceIntegration') === false;
          const noteHtml = masterOff
            ? `<div><span class="ob-warn">${t('Disabled — its master switch is off')}</span></div>`
              + `<div class="agents-note">${t('New remote sessions ship no tools and register no hook. Anything shown above is residue from earlier sessions — inert without the session env; Remove deletes it from the host.')}</div>`
            : `<div class="agents-note">${t('Reporting tools, the Task Group context hook, and the session keeper live under ~/.vibespace on the host. Creating a remote session re-installs them automatically.')}</div>`;
          left.innerHTML = `<b>${t('VibeSpace integration on {host}', { host: escHtml(hostName) })}</b>`
            + `<div title="${escHtml(perTool)}">${toolsHtml} &nbsp; ${hookHtml}${extras.length ? ' &nbsp; ' + extras.join(' &nbsp; ') : ''}</div>`
            + cliConfigChipsHtml({ receipts: rs.cliConfig || [], refused: rs.refused || null }, { where: hostName, remote: true })
            + noteHtml;
          if (masterOff) { const d = settingsDoor(this, 'agents.vibespaceIntegration', { label: t('Turn on…') }); if (d) left.appendChild(needDoorButton(d)); } // lane ui-needs-a-button pick 5: the switch's door
          const actions = document.createElement('div'); actions.className = 'agent-actions';
          const allGood = presentN === names.length && !outdatedN;
          // Dial devices: install/uninstall ride the SESSION SPAWN channel
          // (deviceAgentSetup ships the tools per spawn) — the tar-over-ssh
          // buttons here are ssh-only, so on a device they'd just error.
          // The status above still works (probes run via the device link).
          if (hostTransport === 'dial') {
            const note = document.createElement('span'); note.className = 'ob-ver';
            note.textContent = t('managed automatically — each session spawn refreshes the tools');
            actions.appendChild(note);
            row.append(left, actions);
            body.appendChild(row);
          } else {
          if (!masterOff) {
            const installBtn = document.createElement('button');
            installBtn.className = 'agent-btn' + (allGood ? '' : ' primary');
            installBtn.textContent = presentN ? t('Reinstall') : t('Install');
            installBtn.onclick = async () => {
              installBtn.disabled = true;
              try {
                const r = await fetchJson(`/api/hosts/${encodeURIComponent(selectedHost)}/agent-tools/install`, { method: 'POST' });
                if (r?.success) showToast(t('Integration installed on {host}', { host: hostName }));
                else if (Array.isArray(r?.notLanded) && r.notLanded.length) showToast(t('Not everything landed on {host}: {what}', { host: hostName, what: r.notLanded.join('; ') }), { type: 'error' });   // r3064 (4): what did not land there, by name
                else if (r?.code === 'tools-landing') showToast(t('The agent tools are still being written to disk here — nothing was sent to {host}. Try again in a moment.', { host: hostName }), { type: 'error' });   // r11073 law 1
                else if (r?.code === 'tools-held') showToast(t('The agent tools cannot be written here: the data folder’s disk does not answer — nothing was sent to {host}. Restart VibeSpace once the disk answers.', { host: hostName }), { type: 'error' });   // r11208 S3: held for good — said with what to do
                else showToast(r?.error || t('Install failed'), { type: 'error' });
              } catch { showToast(t('Install failed'), { type: 'error' }); }
              refresh();
            };
            actions.appendChild(installBtn);
          }
          if (presentN) {
            const rmBtn = document.createElement('button'); rmBtn.className = 'agent-btn'; rmBtn.textContent = t('Remove');
            rmBtn.title = t('Unregisters the hook from the host\'s CLIs and deletes the tools. A future remote session on this host re-installs them.');
            rmBtn.onclick = async () => {
              const ok = await showConfirmDialog({
                title: t('Remove VibeSpace integration from {host}?', { host: hostName }),
                message: t("Unregisters the hook from the host's CLIs and deletes the tools under ~/.vibespace/bin. Running remote sessions lose their reporting tools; a future remote session re-installs everything."),
                confirmText: t('Remove'), danger: true,
              });
              if (!ok) return;
              rmBtn.disabled = true;
              try {
                const r = await fetchJson(`/api/hosts/${encodeURIComponent(selectedHost)}/agent-tools/uninstall`, { method: 'POST' });
                if (r?.success) showToast(t('Integration removed from {host}', { host: hostName }));
                else showToast(r?.code === 'look-no-reply' ? t('{host}: the look at its hook files did not reply — nothing was removed', { host: hostName })
                  : r?.code === 'look-err' && Array.isArray(r.unread) ? t('{host}: the tools were kept — whether our hook entries are left is not known: {what}', { host: hostName, what: [...(Array.isArray(r.left) ? r.left : []).map((c) => `${getBackendMeta(c)?.label || c} (${t('still in its hook file')})`), ...r.unread.map((u) => `${getBackendMeta(u.cli)?.label || u.cli} (${(Object.hasOwn(LOOK_ERR_WHY, u.why) ? LOOK_ERR_WHY[u.why] : LOOK_ERR_WHY.unknown)()})`)].join(', ') })   // r4073 (2): err's own door, its causes in their true words
                  : (r?.error || t('Remove failed')), { type: 'error' });   // r4014 (2): the look's own door, by its code
              } catch { showToast(t('Remove failed'), { type: 'error' }); }
              refresh();
            };
            actions.appendChild(rmBtn);
          }
          row.append(left, actions);
          body.appendChild(row);
          foldRowByTier(row, actions, () => this.isMobile, renderCtl.signal);
          } // end non-dial actions
        }
      }
    }; // end renderMachine

    // Exposed so the host-login watcher can refresh THIS surface in place
    // (returns false once the body left the document — panel rebuilt/closed).
    const refresh = async ({ byItself = false } = {}) => {
      const myGen = ++refreshGen;
      const stale = () => myGen !== refreshGen;
      let hostsList = [];
      let hostsHeld = false;   // the B-f276 remainder's cure: a HELD list is no «no machines yet» — the Machines tab says the hold
      try { const hd = await fetchJson('/api/hosts'); hostsList = hd?.hosts || []; hostsHeld = !!(hd && hd.unread); } catch {}
      if (stale() || surface.signal.aborted) return;
      renderCtl?.abort(); renderCtl = new AbortController(); // the rows this pass replaces let go of their listeners before it draws
      this._agentsHostsList = hostsList; // the refresh-all fan-out reads this
      // ── 2.262.0 REDESIGN (user: 平铺缺分级看着累 + 指令环节孤立): three
      // tabs — Accounts (management home = the local roster), Machines (one
      // ACCORDION card per host, lazily probed on first expand), Instructions
      // (the agent-injection fields, no longer dangling at the bottom). ──
      const tab = ['accounts', 'machines', 'instructions'].includes(localStorage.getItem('vibespace.agentsTab')) ? localStorage.getItem('vibespace.agentsTab') : 'accounts';
      const stays = adv.form && adv.form.parentNode === body ? adv.form : null;   // the instructions once drawn stay on the page, hidden under another tab: what is typed in them holds a stale page's reload there too
      place.hold(tab);
      for (const n of [...body.childNodes]) if (n !== stays) n.remove();
      place.room();
      if (stays) stays.style.display = tab === 'instructions' ? '' : 'none';
      const tabs = document.createElement('div');
      tabs.className = 'agents-tabs btn-bar'; // THE BUTTON-BAR RULE: in the 200 px rail every tab keeps its whole word and the strip wraps
      for (const [k, label] of [['accounts', t('Accounts')], ['machines', t('Machines') + (hostsList.length ? ` (${hostsList.length})` : '')], ['instructions', t('Instructions')]]) {
        const b = document.createElement('button');
        b.className = 'agents-tab' + (k === tab ? ' active' : '');
        b.textContent = label;
        b.onclick = () => { localStorage.setItem('vibespace.agentsTab', k); refresh(); };
        tabs.appendChild(b);
      }
      body.prepend(tabs);
      // Header: ONE ⟳ Refresh-all (HUMAN-CLICK-initiated only, §ban-safety:
      // never wire this to any timer). Not shown on the Instructions tab.
      if (tab !== 'instructions') {
        const there = tab === 'machines', head = document.createElement('div');
        head.className = 'agents-overview-head btn-bar';
        const headNote = document.createElement('span');
        headNote.className = 'agents-note btn-bar-text';
        headNote.textContent = tab === 'accounts' ? t('Accounts & quota on this machine') : t('Accounts & quota by machine');
        const refreshAll = document.createElement('button');
        refreshAll.className = 'agent-btn agents-refresh-all';
        refreshAll.innerHTML = `${UI_ICONS.refresh}<span>${t('Refresh Claude usage')}</span>`;
        refreshAll.title = there ? t('Asks Anthropic once for the Claude sign-in of each machine below, and for the signed-in accounts on the cards you have opened, only when you press it')
          : t('Asks Anthropic once for the usage of each Claude account that is signed in on this computer, only when you press it. No other program is asked.');
        refreshAll.onclick = () => this._refreshAllQuota(refreshAll, body, { there });
        head.append(headNote, ...(there && !hostsList.length ? [] : [refreshAll]));
        body.appendChild(head);
      }
      const mkSection = (label, hostId, sub, parent) => {
        const sec = document.createElement('div');
        sec.className = 'agents-machine-sec';
        sec.dataset.host = hostId || '';
        if (label) {
          const hd2 = document.createElement('div');
          hd2.className = 'usage-section-title agents-machine-title';
          const sp = document.createElement('span'); sp.textContent = label; hd2.appendChild(sp);
          if (sub) { const ss = document.createElement('span'); ss.className = 'agents-machine-sub'; ss.textContent = sub; hd2.appendChild(ss); }
          sec.appendChild(hd2);
        }
        const ld = document.createElement('div'); ld.className = 'ob-loading'; ld.textContent = t('Checking…');
        sec.appendChild(ld);
        (parent || body).appendChild(sec);
        return sec;
      };
      const fills = [];
      if (tab === 'accounts') {
        // The LOCAL machine is the management home: full roster + local CLI
        // logins + local integration (renderMachine('') unchanged).
        fills.push(renderMachine(mkSection('', ''), '', null, null, stale));
      } else if (tab === 'machines') {
        if (!hostsList.length) {
          // lane ui-needs-a-button (agents-accounts-6): the two ways are DOORS on the line, never «in the Remote tab»; the verifier's list
          // (picks 3–6): a press that cannot open the form SAYS why on this line (fetchJson never throws: null = unreachable, {error})
          const sbHost = this.sidebar && typeof this.sidebar._showAddHostDialog === 'function' ? this.sidebar : null;
          const addSsh = sbHost ? { label: t('Add an SSH machine…'), kind: 'primary', door: 'add-ssh-host', run: async () => { const hd = await fetchJson('/api/hosts'); if (hd && hd.key) { sayOnLine(noneLine, ''); sbHost._showAddHostDialog(hd); return; } sayOnLine(noneLine, t('Could not open it: {why}', { why: hd && hd.error ? String(hd.error) : t('Could not reach the server') })); } } : null;
          const noneLine = body.appendChild(!hostsHeld ? needLine({ words: t('No machines yet — add an SSH machine or pair a device.'), cls: 'empty-hint', doors: [addSsh, pairDoor(this, null, { kind: 'secondary' })] })
            : needLine({ words: t('VibeSpace cannot read its paired machines right now, so none are listed. Nothing is lost: they come back here when they read (it tries again every few minutes); changes to machines wait until then.'), tone: 'info', cls: 'empty-hint' }));
          // ↑ the B-f276 remainder meets lane ui-needs-a-button: a HELD machines list says why none are listed — no door (a change to the
          // machines waits for the read), never «No machines yet»
        }
        // Accordion: one collapsible card per host; the ssh/dial probe runs
        // LAZILY on first expand (opening the dialog no longer fans probes to
        // every configured machine). Open-set remembered per device.
        let openSet;
        try { openSet = new Set(JSON.parse(localStorage.getItem('vibespace.agentsMachOpen') || '[]')); } catch { openSet = new Set(); }
        // Collapsed-header health at a glance (2.268.9, inbox follow-up) —
        // WITHOUT expanding (the ssh/dial probe stays lazy): a conn dot from
        // the dial registry's live truth (dial `online` / graduated ssh
        // `dialLive`; plain ssh has no probe-free signal → no dot, never
        // guess) + the machine login's worst quota bucket from the cached
        // /api/usage snapshot (local read, zero Anthropic calls).
        try {
          const u = await fetchJson('/api/usage');
          if (u && !stale()) { this._accountUsage = u.accounts || this._accountUsage; this._hostOwnUsage = u.hosts || this._hostOwnUsage; this._hostAccountUsage = u.hostAccounts || this._hostAccountUsage; }
        } catch {}
        // lane desktop-vnc-remember: which machines have their desktop sign-in REMEMBERED (one read — the rows' state, never a secret)
        let signins = {};
        try { const si = await fetchJson('/api/desktop/machine-desktop/signins'); if (si && si.signins && typeof si.signins === 'object' && !stale()) signins = si.signins; } catch {}
        if (stale() || surface.signal.aborted) return;   // a newer pass (another tab, a push) has drawn meanwhile: this one adds nothing under it
        for (const h of hostsList) {
          const det = document.createElement('details');
          det.className = 'agents-mach-acc';
          det.dataset.host = h.id;
          if (openSet.has(h.id) || hostsList.length === 1) det.open = true;
          if (this._agentsFocusHost === h.id) { this._agentsFocusHost = null; det.open = true; setTimeout(() => { try { det.scrollIntoView({ block: 'nearest' }); } catch { } }, 0); }   // B-3d6a: the machine a door named
          const sum = document.createElement('summary');
          sum.className = 'agents-mach-sum';
          // lane-pairing ③: the dot + its words read THE one dial state (a refused dial is never just "not dialed in")
          const drs = h.transport === 'dial' || h.graduated ? dialRowState(h) : null;
          const live = drs ? drs.state === 'connected' : null;
          const dialWords = drs ? dialStateText(drs) + (drs.state === 'key-refused' ? ' ' + t('(Its doors are in Remote → {machine}.)', { machine: h.name || h.id }) : '') : ''; // lane lg-remote-hardening (主开发 00:36Z small 3): this page draws none of them
          const dot = live == null ? '' : `<span class="agents-mach-dot${live ? '' : ' off'}${drs && (drs.state === 'refused' || drs.state === 'auth-fail' || drs.state === 'greeting-refused' || drs.state === 'key-refused') ? ' err' : ''}" data-tip="${escHtml([dialWords, dialHistoryText(drs)].filter(Boolean).join(' · '))}"></span>`;
          const pill = hostQuotaPillHtml(this._hostOwnUsage?.[h.id]); // the tightest bucket, through bucketView (lane reset-unproven)
          const kept = signinChipHtml(Object.hasOwn(signins, h.id) ? signins[h.id] : null); // lane desktop-vnc-remember: 「登录已记住」
          sum.innerHTML = `${dot}<span class="agents-mach-name">${escHtml(h.name)}</span><span class="agents-machine-sub">${escHtml(h.transport === 'dial' ? t('device') : `${h.user ? h.user + '@' : ''}${h.host}`)}</span>${kept}${pill}`;
          // the summary's SECOND line: the dial state's words + who can use it as an exit (textContent — names are the user's)
          {
            const l2 = document.createElement('span');
            l2.className = 'agents-machine-sub agents-mach-line2';
            l2.dataset.dialState = drs ? drs.state : '';
            // lane-exit-run-output E1: the device's STATED platform (its hello / dial headers) — a Windows machine runs commands under cmd.exe
            const plat = platformLabel(h.dial && h.dial.lastAccept && h.dial.lastAccept.platform);
            // lane win-input-elevated: a Windows device agent raised to run as administrator says so here
            const elevWord = (h.dial && h.dial.lastAccept && h.dial.lastAccept.platform === 'win32' && h.deviceElevated === true) ? t('administrator') : '';
            l2.textContent = [dialWords, plat, elevWord, exitSummaryText(h.exit), agentUpgradeText(h)].filter(Boolean).join(' · '); // no `exit` ⇒ nobody / nobody (the ONE reader)
            sum.appendChild(l2);
          }
          // lane device-allow-flags (design q-042 D5): the machine's OWN allow list (what its agent stated, kept on the record) —
          // what this VibeSpace may do there and what is off; only re-running the pairing command ON the machine changes it
          if (h.devicePolicy) {
            const l3 = document.createElement('span');
            l3.className = 'agents-machine-sub agents-mach-allow';
            l3.dataset.allowSource = h.devicePolicy.source || '';
            l3.textContent = allowLineText(h.devicePolicy);
            l3.title = allowRemedyText(h.name || h.id);
            sum.appendChild(l3);
          }
          // lane device-node-version: the node its agent runs on (the row's `runtime` — the hub's verdict over the floor table);
          // 「运行时过旧」 below its line's floor, the recipe under the tools (a dial device: the 「重新安装…」 door)
          const isDialDev = h.transport === 'dial' && !!h.deviceId;
          const rtl = runtimeLineEl(h.runtime, { dial: isDialDev });
          sum.appendChild(rtl.el);
          det.appendChild(sum);
          // B-43ba road (i) (r10421 (5)(a)): the unit's steps one press away — inside the machine's own fold, the house fold (plain-words techFold, «Details»)
          { const cs = unitCureSteps(h); const more = cs ? techFold(cs.split('\n'), { summary: 'details', mono: true }) : null; if (more) det.appendChild(more); }
          // lane-pairing ③⑥: two human-triggered tools per machine — its dial history (the device's own record, the
          // `dial-status` op; never fetched on render) and "Who can use it…" (the exit dialog)
          {
            const tools = document.createElement('div');
            tools.className = 'agents-mach-tools';
            const who = document.createElement('button');
            who.type = 'button'; who.className = 'btn-cancel agents-mach-who'; who.textContent = t('Who can use it…');
            who.onclick = (e) => { e.preventDefault(); openExitAccessDialog(this, { hostId: h.id, name: h.name }); };
            tools.appendChild(who);
            { const now = agentUpdateNow(h); if (now) tools.appendChild(now); }   // row B-0577: its agent's update, held back by its Hub automation (the summary's line says so)
            // lane-exit-run-output E4: the last 50 commands agents ran there, with their output (human-triggered, a fresh GET)
            const runs = document.createElement('button');
            runs.type = 'button'; runs.className = 'btn-cancel agents-mach-runs'; runs.textContent = t('Commands…');
            runs.onclick = (e) => { e.preventDefault(); openExitRunsDialog(this, { hostId: h.id, name: h.name }); };
            tools.appendChild(runs);
            // lane device-act-audit (design q-042 D4): every act the hub took there — a person's, a conversation's, a job's,
            // VibeSpace's own — with who asked (human-triggered, a fresh GET)
            const acts = document.createElement('button');
            acts.type = 'button'; acts.className = 'btn-cancel agents-mach-acts'; acts.textContent = t('Activity…');
            acts.onclick = (e) => { e.preventDefault(); openDeviceActsDialog(this, { hostId: h.id, name: h.name }); };
            tools.appendChild(acts);
            if (h.deviceId) {
              const hist = document.createElement('button');
              hist.type = 'button'; hist.className = 'btn-cancel agents-mach-hist'; hist.textContent = t('Dial history…');
              const out = document.createElement('div');
              out.className = 'agents-mach-hist-out';
              hist.onclick = async (e) => {
                e.preventDefault();
                hist.disabled = true; out.textContent = t('Loading…');
                const r = await fetchJson(`/api/hosts/${encodeURIComponent(h.id)}/dial-status`);
                hist.disabled = false;
                if (!r || r.error) { out.textContent = r && r.code === 'offline' ? dialWords : exitCodeWords(r && r.code, { error: (r && r.error) || t('server unreachable') }); if (!r || r.code !== 'offline') showToast(out.textContent, { type: 'error' }); return; }
                const list = (r.status && Array.isArray(r.status.history) ? r.status.history : []).slice().reverse();
                out.textContent = '';
                if (!list.length) { out.textContent = t('No dial recorded on the device yet'); return; }
                for (const ev of list) { const d = document.createElement('div'); d.className = 'agents-mach-hist-row'; d.textContent = dialHistoryLine(ev); out.appendChild(d); }
              };
              tools.append(hist, out);
            }
            det.appendChild(tools);
          }
          { const fx = runtimeFixEl(rtl.words, { onReinstall: isDialDev ? () => this.sidebar?._showDevicePairDialog?.(h) : null }); if (fx) det.appendChild(fx); } // lane device-node-version: the pairing sheet = the re-install
          const sec = mkSection('', h.id, null, det);
          const fill = (itself = false) => {   // unfolded by a press: the person's look; standing open as the surface draws itself again: nobody's (row B-0577)
            if (det._filled) return;
            det._filled = true;
            const p = renderMachine(sec, h.id, h.name, h.transport || null, stale, itself);
            fills.push(p);
            this._agentsFill = Promise.allSettled(fills);
          };
          det.addEventListener('toggle', () => {
            try {
              const cur = new Set(JSON.parse(localStorage.getItem('vibespace.agentsMachOpen') || '[]'));
              if (det.open) cur.add(h.id); else cur.delete(h.id);
              localStorage.setItem('vibespace.agentsMachOpen', JSON.stringify([...cur]));
            } catch { }
            if (det.open) fill();
          });
          body.appendChild(det);
          if (det.open) fill(byItself);
        }
      }
      // Refresh-all awaits this so a click right after open still sees every
      // rendered machine's verdicts before building its target list.
      this._agentsFill = Promise.allSettled(fills);
      Promise.race([this._agentsFill, new Promise((r) => setTimeout(r, 8000))]).then(() => {   // (a machine that does not answer is not waited for)
        if (stale() || surface.signal.aborted) return;
        place.end();
        const at = tab === 'accounts' ? this._agentsFocusAccount : null; if (at) { this._agentsFocusAccount = null; body.querySelector(`.acct-key-row[data-id="${CSS.escape(at)}"]`)?.scrollIntoView({ block: 'center' }); }   // the account a door named (openAccountRow)
      });
      // ── Agent instructions — its OWN tab since 2.262.0 (it used to dangle
      // collapsed at the bottom of the machine stack). Layout: one labelled
      // field per injection surface; each nudge condition is a full sentence
      // with the number input embedded.
      if (tab === 'instructions' && adv.form) { adv.follow(); if (!stays) body.appendChild(adv.form); }
      else if (tab === 'instructions') {
        const advEl = document.createElement('div'); // (lane dialog-yield r2: was `adv` — it SHADOWED the shell's unsaved guard `adv` above, so the guard's dirty test was set on this div and never asked)
        advEl.className = 'agents-adv agents-adv-tab';
        const body2 = document.createElement('div');
        body2.className = 'agents-adv-body';
        const note = document.createElement('div');
        note.className = 'agents-note';
        note.textContent = t('Your custom text rides at the TOP of each VibeSpace injection surface — customize behavior fleet-wide (reply language, reporting habits, house rules). Each surface has its own field and cost profile.');
        body2.appendChild(note);
        const FIELDS = [
          ['agents.injectPreamble', 4000, 4,
            t('Session context (once per session + when edited)'),
            t('e.g. Always reply in Chinese. File a vibespace-ask before starting anything destructive.')],
          ['agents.perTurnExtra', 500, 2,
            t('Per-turn reminder (EVERY prompt — keep it short, costs tokens each turn)'),
            t('e.g. Prefer minimal diffs; never commit without asking.')],
          ['agents.stopNudgeExtra', 500, 2,
            t('Stop nudge (when the end-of-turn bookkeeping reminder fires)'),
            t('e.g. Also update the shared context folder if you learned something reusable.')],
        ];
        const tas = [];
        for (const [key, cap, rows, label, ph] of FIELDS) {
          const field = document.createElement('div');
          field.className = 'agents-field';
          const lab = document.createElement('label');
          lab.className = 'agents-field-label';
          lab.textContent = label;
          const ta = document.createElement('textarea');
          ta.className = 'settings-json';
          ta.rows = rows;
          ta.maxLength = cap;
          ta.placeholder = ph;
          ta.value = this.settings.get(key) || '';
          carryUnsaved(this.settings, key, ta);   // redrawn from words not yet on the server: they still hold a stale page's reload
          tas.push([key, ta]);
          field.append(lab, ta);
          body2.appendChild(field);
        }
        // Stop-nudge firing conditions — one full sentence per line, the
        // number input embedded where {n} sits in the translation.
        const numInputs = [];
        const condWrap = document.createElement('div');
        condWrap.className = 'agents-field';
        const condLab = document.createElement('label');
        condLab.className = 'agents-field-label';
        condLab.textContent = t('Stop nudge conditions');
        condWrap.appendChild(condLab);
        for (const [key, label, tip] of [
          // t() WITHOUT params keeps the literal {n} — it marks where the
          // number input embeds into the translated sentence.
          // ui-words: {n} marks where the number input is embedded
          ['agents.stopNudgeStaleMinutes', t('after a turn of {n} min or more'), t('The nudge only fires after a turn at least this long, and never after one that wrote something down or only answered. 0 = however short it was (with cooldown 0: after every turn that did something and wrote nothing down).')],
          // ui-words: {n} marks where the number input is embedded
          ['agents.stopNudgeCooldownMinutes', t('at most once per {n} min per session'), t('After nudging a session once, wait at least this long before nudging it again. 0 = no cooldown.')],
        ]) {
          const line = document.createElement('label');
          line.className = 'agents-cond';
          line.title = tip;
          const inp = document.createElement('input');
          inp.type = 'number';
          inp.className = 'settings-input-text agents-cond-num';
          // Bounds/default come from the ONE schema (inc-mt0mozsp: this dialog
          // carried a hardcoded pre-2.210.0 twin [min 1/2] that clamped the
          // explicit-0 "every stop" mode back up, and `Number(v) || dflt`
          // erased 0 outright — both fields silently reverted to 10/30).
          const schema = SETTINGS_SCHEMA[key];
          inp.min = schema.min; inp.max = schema.max;
          inp.value = this.settings.get(key) ?? schema.default;
          numInputs.push([key, inp, schema]);
          const [before, after] = label.includes('{n}') ? label.split('{n}') : [label + ' ', ''];
          line.append(document.createTextNode(before), inp, document.createTextNode(after));
          condWrap.appendChild(line);
        }
        body2.appendChild(condWrap);
        const btnRow = document.createElement('div');
        btnRow.className = 'agents-adv-actions';
        const save = document.createElement('button');
        save.className = 'agent-btn'; save.textContent = t('Save');
        save.onclick = () => {
          // «Saved» only when the server has THIS press's words (the stale page's law): each key's answer is read from the store
          // (markLandedOnSave: true when its own words landed) — one «Not saved» when any did not; ONE answer per press: a later press
          // within the debounce speaks instead (one POST, one toast)
          adv.follow();   // a box nobody touched never sends an older text over a newer one
          const press = adv.press = (adv.press || 0) + 1;
          const answers = [];
          for (const [key, ta] of tas) { const v = ta.value.trim(); this.settings.set(key, v); answers.push(markLandedOnSave(this.settings, key, ta, v)); }   // released only when the store's POST for the key LANDED with these words
          for (const [key, inp, schema] of numInputs) {
            // Explicit 0 is a VALID value (every-stop mode) — only an empty or
            // non-numeric input falls back to the default. Never `|| dflt`.
            const raw = String(inp.value).trim();
            const n = Number(raw);
            const v = raw === '' || !Number.isFinite(n) ? schema.default : Math.min(schema.max, Math.max(schema.min, n));
            inp.value = v;
            this.settings.set(key, v); answers.push(markLandedOnSave(this.settings, key, inp, v));
          }
          const all = Promise.all(answers);
          if (typeof this.settings.onSaveState !== 'function') { showToast(t('Saved — new/updated sessions receive it on their next turn')); return all; }
          all.then((got) => {
            if (adv.press !== press) return;
            if (got.every((a) => a === 'landed')) showToast(t('Saved — new/updated sessions receive it on their next turn'));
            else if (got.includes('failed')) showToast(t('Not saved — the server did not answer; press Save again'), { type: 'error' });
            // else 'other' — a box changed before the answer, or another door's words landed: no «Saved»; the box holds and closing asks
          });
          return all;
        };
        adv.dirty = () => { adv.follow(); return tas.some(([key, ta]) => ta.value.trim() !== String(this.settings.get(key) || '').trim())
          || [...tas, ...numInputs].some(([key]) => stateIn(key, ['failed']))
          || numInputs.some(([key, inp, schema]) => String(inp.value).trim() !== String(this.settings.get(key) ?? schema.default)); };
        adv.save = async () => { const got = await save.onclick(); return got.every((a) => a === 'landed' || a === null) || (got.includes('failed') && t('the server did not answer')); };   // the «unsaved changes» sheet closes the form only once the hub has the words
        const stateIn = (key, states) => typeof this.settings.saveStateOf === 'function' && states.includes(this.settings.saveStateOf(key));
        // A BOX IS THE PERSON'S WHILE IT SAYS SOMETHING ELSE THAN THE STORE GAVE IT, or once the hub has refused words it does not hold; every other box takes the
        // words as they are now. `drawn` = what the store gave it (or what the person's own Save gave the store; a Save sends them trimmed)
        const drawn = new Map(), says = (v) => String(v ?? '').trim();
        adv.follow = () => {
          for (const [key, box, schema] of [...tas, ...numInputs]) {
            const now = this.settings.get(key) ?? schema?.default ?? '', hub = this.settings.serverValue?.(key) ?? schema?.default ?? '';
            if (stateIn(key, ['failed', 'refused']) && says(now) !== says(hub)) { drawn.delete(box); continue; }
            if (box.value === drawn.get(box) && says(box.value) !== says(now)) box.value = now;
            if (says(box.value) === says(now)) drawn.set(box, box.value);
          }
        };
        adv.follow();
        // …at once when another device's save arrives, and when a save lands or is refused: behind the store's own turn, so a Save has put all its words down first
        const keys = [...tas, ...numInputs].map(([key]) => key), soon = () => queueMicrotask(adv.follow), quiet = this.settings.onSaveState?.((p) => { if (keys.includes(p)) soon(); });
        for (const key of keys) this.settings.on?.(key, soon);
        surface.signal.addEventListener('abort', () => { quiet?.(); for (const key of keys) this.settings.off?.(key, soon); }, { once: true });
        adv.form = advEl;
        btnRow.appendChild(save);
        body2.appendChild(btnRow);
        advEl.appendChild(body2);
        body.appendChild(advEl);
      }

      if (tab !== 'instructions') {
        const foot = document.createElement('div');
        foot.className = 'btn-bar agents-foot'; // lane ui-phone-and-fit pick 1 (test-ui-fit-chrome's first claim: «重新检查» squeezed to 48 px, one glyph a line, beside the note in a 128 px column) — THE BUTTON BAR: the note takes its 12 em, the button keeps its words and wraps whole
        const note = document.createElement('p'); note.className = 'agents-note btn-bar-text';
        note.textContent = t('A program’s Install and Log in open a terminal window, so that you see each step.');
        const recheck = document.createElement('button'); recheck.className = 'agent-btn'; recheck.textContent = t('Re-check');
        recheck.onclick = () => { if (tab === 'accounts') this._cliRecheckDue = true; refresh(); };   // row B-6631: it asks this computer's shell anew, as each row's own does; on the machines' tab it is a person's look at each open one
        foot.append(note, recheck);
        body.appendChild(foot);
      }
    };
    // Latest surface wins; the watcher checks isConnected so a stale hook
    // (panel rebuilt / modal closed) reports false and triggers a reopen.
    // All machines render at once since 2.245.0 — nothing to select/force.
    this._agentsRefreshHook = ({ byItself: itself = false } = {}) => {   // a row's own press names nothing; a push, a watch, a link that came back says `byItself`
      if (!body.isConnected) return false;
      refresh({ byItself: itself });
      return true;
    };
    // The countdown labels drift between repaints (broadcast / ⟳ only), so
    // re-spell them from their stamped instants while the surface is in the
    // document; the tick tears itself down once it is not (latest surface
    // wins, like the refresh hook). Zero fetches, zero vendor calls.
    clearInterval(this._agentsNextTick);
    this._agentsNextTick = setInterval(() => {
      if (!body.isConnected) { clearInterval(this._agentsNextTick); this._agentsNextTick = null; return; }
      this._retickNextLabels(body);
    }, NEXT_TICK_MS);
    refresh({ byItself });
    if (container) return () => surface.abort(); // the rail panel's dispose (sidebar-rail _panelDispose): its rows' listeners end with it
  },

  // ── Anthropic accounts roster (rendered UNDER Claude Code in Manage
  // Agents). Extracted from _showAgentsDialog so accounts sit beside their
  // CLI. ctx carries the dialog closures the block already used.
  async _renderClaudeAccounts(ctx) {
    const { body, selectedHost, done, run, refresh, st } = ctx;
    const ctxRacct = ctx.racct;
    // ── Anthropic accounts (billing identity) — ONE unified roster whose
    // meaning is machine-scoped ONLY on the first row: the peer "CLI login"
    // row is the SELECTED machine's own global login (pick a remote host →
    // that host's login, with a clearly-labeled "Log in on <host>…" action).
    // Every NAMED account below is stored by VibeSpace (machine-independent)
    // and ships to whichever machine a session spawns on. This split is what
    // answers "if I pick the devbox, where does a login land?" — the peer row's
    // login lands ON the devbox; the Add… buttons always land in VibeSpace.
    let acct = null;
    try { acct = await accountsWithTails(); } catch {}   // B-ba7d: the list carries no key tail — the person's read lays it on (the rows' «API …», the CLI key's import)
    if (!acct) return;
    // Prime per-account usage so the rows show current quota on open (the
    // 30s poll also keeps it fresh). Best-effort — rows render regardless.
    try { const u = await fetchJson('/api/usage'); if (u) { this._accountUsage = u.accounts || {}; this._hostOwnUsage = u.hosts || {}; this._hostAccountUsage = u.hostAccounts || {}; this._usageGlobalIdent = u.globalLogin || null; if (u.rateLimit) this._rateLimit = u.rateLimit; } } catch {}
    // Host section → its login state was probed once in renderMachine()
    // (shared with the codex roster — 2.188.0).
    const racct = ctxRacct;
    const hostLabel = selectedHost ? (ctx.hostLabel || t('remote host')) : null;
    const accts = await this.refreshAccounts(); // keep app cache in sync
    // Roster order = TYPE, not insertion (2.268.5, user request): pools first
    // (the umbrella identities you actually pick), then subscriptions, then
    // API keys; name-sorted within a type so the list stays predictable as
    // accounts come and go.
    const claudeAccts = (accts.accounts || []).filter(x => (x.backend || 'claude') === 'claude' && x.type !== 'provider').sort(rosterSort); // a third party's row is drawn by its own section (provider-roster.js — lane lg-providers U5 r1)
    // §ban-safety: on a REMOTE host a subscription can't run unless the opt-in
    // is set (its creds would ship to the host's — likely datacenter — IP). Its
    // rows render disabled with guidance; API keys are unaffected.
    const allowSubRemote = !!this.settings?.get?.('accounts.shipSubscriptionToRemote') && !this._hostSends?.(selectedHost)?.paired;   // never to a paired machine (B-a69b): an account signed in there says so with the setting on too
    const subBlocked = !!selectedHost && !allowSubRemote;
    // Roster card: header row (title + one Add menu) over the list — stacked,
    // never a side column (the side column is what crushed narrow widths)
    const row = document.createElement('div'); row.className = 'ob-backend acct-section acct-roster';
    const left = document.createElement('div');
    left.style.flex = '1';
    const sub = acct.subscription || {};
    // SVG icons (no emoji) — crown for a subscription, key for an API key,
    // overlapping circles for a pool (a pool is NOT an API key; the KEY icon
    // misread as one, real report), star for the default toggle. Shared with
    // the Codex roster (ROSTER_ICONS at module top).
    const { CROWN, GLOBE, KEY, POOL, STAR_F, STAR_O, DOTS } = ROSTER_ICONS;
    // Compact per-account usage readout — shared with the Codex roster.
    const usageHtml = (u, est, probeNote = null) => this._acctUsageHtml(u, est, probeNote);
    // Peer row: the SELECTED MACHINE's own global login. It's the default
    // whenever no named account is starred (a session with no account uses
    // the login of whatever machine it runs on). Not renamable/removable.
    const gDef = !accts.defaultAccountId;
    const hostKeyIn = (k) => hostKeyImported(claudeAccts, k);   // B-ee0a: an UNKNOWN tail is never «already imported» (the import is idempotent)
    let gName, gIdent, gExtraActions = '';
    if (selectedHost) {
      gName = t('CLI login on {host}', { host: escHtml(hostLabel) });
      // Every working auth shape reads as LOGGED IN (2.188.0 — an
      // apiKeyHelper host said "logged in (apiKeyHelper)" in the backend row
      // above and "not logged in" here, in the same dialog; a console key got
      // a warning tone for what is a working API-key auth). Email shown when
      // the host's config reports one.
      // identity preference: roles-derived orgEmail baked by the host quota ⟳
      // (live, tied to the actual token) beats the host's config-file email
      // (goes stale after a /login switch — the 2.114.1 mixup class) — BUT
      // only while the cache POSTDATES the last login the watcher saw land
      // on this host (2.195.0, real report): after an on-host /login switch
      // the cached orgEmail is a snapshot of the OLD token and kept winning
      // for hours. Anchor = the LOCAL _hostLoginSeenAt stamp, deliberately
      // NOT the creds-file mtime — the CLI rotates .credentials.json on its
      // own token refresh and remote clocks skew, so an mtime comparison
      // re-armed the warning forever on any active host (review-confirmed).
      // Trade: a login done OUTSIDE VibeSpace isn't detected — the ⟳ on the
      // row is the manual confirm for that case.
      const hu = this._hostOwnUsage?.[selectedHost];
      const loginAt = this._hostLoginSeenAt?.[selectedHost] || 0;
      const cacheFresh = hu?.orgEmail && (hu.fetchedAt || 0) > loginAt;
      const hEmailV = (cacheFresh ? hu.orgEmail : null) || racct?.subscription?.email;
      const hEmail = hEmailV ? escHtml(hEmailV) + ' · ' : '';
      const identStale = !!(hu?.orgEmail && loginAt && (hu.fetchedAt || 0) <= loginAt);
      const staleNote = identStale
        ? ` <span class="ob-warn" title="${escHtml(t('The login on this machine changed after the last identity/quota refresh — the cached account info may belong to the previous login. Press ⟳ to confirm.'))}">⚠ ${t('login changed — ⟳ to confirm')}</span>` : '';
      // NOT a preference ladder for the helper (2.191.0): the CLI prefers a
      // configured apiKeyHelper OVER OAuth, so when both exist the row must
      // show the helper as the effective billing, not hide it behind
      // "logged in" (CW-H200: fresh OAuth + leftover helper = API billing).
      // (unit «billing pick alive»: a subscription PICK sets the helper aside on every road since that unit, so this row says what
      // the local row says — the machine's own login bills the helper, a pick does not; it said every session billed it)
      const helperNote = racct?.keyHelper && racct?.subscription?.loggedIn
        ? ` <span class="ob-warn" title="${escHtml(t('The CLI prefers a configured apiKeyHelper over the OAuth login \u2014 sessions using the machine\u2019s own login bill via the helper key. Sessions that bill a subscription account you chose bypass the helper (from their next start); to change the machine-wide default, remove apiKeyHelper from ~/.claude/settings.json.'))}">⚠ ${t('apiKeyHelper overrides this login')}</span>` : '';
      gIdent = racct && !racct.error
        ? (racct.subscription?.loggedIn
            ? `${hEmail}<span class="ob-ok">${t('logged in')}</span>${helperNote}${staleNote}`
            : racct.cliKey?.present
            ? `<span class="ob-ok">${t('logged in')}</span> <span class="ob-ver">${t('API key')}${racct.cliKey.tail ? ' …' + escHtml(racct.cliKey.tail) : ''}</span>`
            : racct.keyHelper
            ? `<span class="ob-ok">${t('logged in')}</span> <span class="ob-ver">apiKeyHelper</span>`
            : `<span class="ob-warn">${t('not logged in')}</span>`)
        : `<span class="ob-warn">${t('unreachable')}</span>`;
      // Column alignment (2.245.2, real screenshot regression): the inline
      // text buttons (⟳ / Log in on host… / Import its key) made this row's
      // .acct-key-actions a DIFFERENT width than the account rows' [★][⋯],
      // shifting the right-anchored donut cluster per row (measured 26-150px).
      // Every row now carries the same [★][⋯] pair — the host actions live
      // in the ⋯ menu, exactly like the account rows' actions (2.178.0).
      gExtraActions = `<button class="acct-icon acct-menu" title="${t('More actions')}">${DOTS}</button>`;
    } else {
      gName = t('CLI login');
      // Prefer the token-derived identity (actualEmail, baked by the quota ⟳
      // roles fetch) over the config-file email — the config goes STALE after
      // a /login switch (the 2.114.1 mixup; the usage popup already prefers
      // it, this dialog didn't — 2.188.0).
      const gEmail = this._usageGlobalIdent?.actualEmail || sub.email;
      gIdent = sub.loggedIn
        ? escHtml((gEmail || '') + (sub.plan ? (gEmail ? ' · ' : '') + sub.plan : '')) || t('logged in')
        : `<span class="ob-warn">${acct.cliKey?.present ? t('not logged in (a Console login replaced it)') : t('not logged in')}</span>`;
      // The machine's login may BE one of the named accounts (same email) —
      // say so, since their rows then show the same (merged) usage, and say
      // that it is a SEPARATE sign-in (B-ce1c: machineLoginLinkHint).
      const linkedSub = sub.loggedIn && gEmail
        ? claudeAccts.find(a => a.type === 'subscription' && a.email && a.email.toLowerCase() === String(gEmail).toLowerCase())
        : null;
      if (linkedSub) { const h = machineLoginLinkHint(linkedSub.name); gIdent += ` <span class="acct-linked-hint" title="${escHtml(h.tip)}">${escHtml(h.label)}</span>`; }
    }
    const globalRow = `<div class="acct-key-row${gDef ? ' is-default' : ''}" data-id="__global__">
      <span class="acct-type-icon" title="${selectedHost ? t("This machine's own login — lives on {host}, not in VibeSpace", { host: escHtml(hostLabel) }) : t('The CLI’s own global login on this machine')}">${GLOBE}</span>
      <span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name">${gName}</span><span class="acct-key-tail">${gIdent}</span>${!selectedHost && sub.loggedIn ? creditsSlotHtml(this._rateLimit) : selectedHost ? creditsSlotHtml(hostOwnReading(this._hostOwnUsage?.[selectedHost])) : ''}</span></span>
      <span class="acct-usage-cell"${!selectedHost && sub.loggedIn ? ' data-usage-src="global" data-usage-key="__global__"' : (selectedHost ? ` data-usage-src="host-own" data-usage-key="${escHtml(selectedHost)}"` : '')}>${!selectedHost && sub.loggedIn ? usageHtml(this._rateLimit, this._usageEstimates?.__global__)
        : (selectedHost && hostOwnReading(this._hostOwnUsage?.[selectedHost]) ? usageHtml(this._hostOwnUsage[selectedHost]) : '')}</span>
      <span class="acct-key-actions">
        <button class="acct-icon acct-def ${gDef ? 'on' : ''}" title="${gDef ? t('Default for new sessions — pick another to change') : t('Set as default for new sessions')}">${gDef ? STAR_F : STAR_O}</button>${gExtraActions}
      </span></div>`;
    // The selected host's own login identity (live probe, ⟳-cache fallback) —
    // a named subscription with the SAME email IS that login: it must not
    // read "this machine only" (real report: user logged the very account in
    // ON the machine and the roster still called it unusable). Picking a
    // linked account for a session on that host runs on the host's own login
    // (server maps it since 2.198.0 — zero creds ship).
    const hostOwnEmail = selectedHost
      ? String(racct?.subscription?.email || this._hostOwnUsage?.[selectedHost]?.orgEmail || '').trim().toLowerCase() : '';
    const acctEmailOf = (a) => String(this._accountUsage?.[a.id]?.orgEmail || a.email || (String(a.name || '').includes('@') ? a.name : '')).trim().toLowerCase();
    // Host-side per-account logins (2.199.0): ids with a live creds dir on
    // the selected host (~/.vibespace/subs/<id>) — usable there directly.
    const hostSubIds = selectedHost ? (racct?.hostSubs || []) : [];
    const told = !!selectedHost && !!racct && !racct.error && !racct.kept;   // the machine answered NOW: a reply that carries an error says nothing of it, and is no reading; one kept from an earlier look (row B-0577) is none either, and is stamped nowhere as read just now
    if (told) this._hostSubsKnown = { ...(this._hostSubsKnown || {}), [selectedHost]: hostSubIds };
    // Share the FRESH machine-login identity with the billing switcher's
    // cache (2.240.1, userN's "左右状态不一致": the roster probed the truth —
    // the host's machine login had CHANGED — while the switcher's page-old
    // warm cache kept the previous identity, labeling the WRONG account
    // "uses the host's own login". One fact, one store, freshest write wins.)
    if (told) {
      if (this._hostAcctWarmErr) delete this._hostAcctWarmErr[selectedHost];   // the mark of an ask that failed before ends with it (New Session: such a row holds no press)
      this._hostOwnEmailKnown = { ...(this._hostOwnEmailKnown || {}), [selectedHost]: hostOwnEmail };
      this._hostAcctWarmAt = { ...(this._hostAcctWarmAt || {}), [selectedHost]: Date.now() };
      this._hostAcctWarmState = { ...(this._hostAcctWarmState || {}), [selectedHost]: 'done' };
      // Server-computed verdicts (B-f531) — shared into the same store the
      // billing switcher and New Session dialog read (one fact, one store)
      if (racct.verdicts) this._hostVerdicts = { ...(this._hostVerdicts || {}), [selectedHost]: racct.verdicts };
      if (racct.ownLogins) delete this._hostUnheard?.[selectedHost], this._hostOwnLogins = { ...(this._hostOwnLogins || {}), [selectedHost]: racct.ownLogins };   // whose its own login is (B-a69b)
      for (const v of this.sessions?.values?.() || []) { try { v?._reaskAccount?.(selectedHost); } catch { } }   // …a resume bar standing over a conversation of that machine is drawn on it
    }
    // Machine sections (2.245.0): a HOST section lists only accounts the
    // server says are USABLE there (B-f531 verdicts — never computed
    // client-side). No verdicts (host unreachable) → no named rows; the
    // CLI-login row carries the unreachable state and the note says why.
    // The LOCAL section stays the FULL roster — it is the management home
    // (rename/remove/finish-login of any account, usable anywhere or not).
    const rosterAccts = !selectedHost ? claudeAccts
      : racct?.verdicts ? claudeAccts.filter(a => racct.verdicts[a.id]?.usable) : [];
    const keyLines = rosterAccts.map(a => {
      const isDef = accts.defaultAccountId === a.id;
      const isSub = a.type === 'subscription';
      // Verdict-driven when the probe answered (B-f531): the SAME
      // evaluateOnHost the spawn uses; legacy email/dir checks as fallback.
      const v = (selectedHost && racct?.verdicts) ? racct.verdicts[a.id] || null : null;
      const linked = v ? (isSub && subBlocked && v.usable && v.how === 'host-login') : (isSub && subBlocked && !!hostOwnEmail && acctEmailOf(a) === hostOwnEmail);
      const hostSub = v ? (isSub && subBlocked && v.usable && v.how === 'host-held') : (isSub && subBlocked && !linked && hostSubIds.includes(a.id));
      // Long-lived token (B-211a): usable on any machine via the secret env
      // channel — ranked below host-held/linked by the server verdict.
      const oatDead = isSub && !!a.oat && oatExpiredBy(a);
      const viaOat = !oatDead && (v ? (isSub && v.usable && v.how === 'oat') : (isSub && !!a.oat && !selectedHost));
      const blocked = isSub && subBlocked && !linked && !hostSub && !viaOat; // subscription on a remote host, opt-in off (incl. held-identity-mismatch — Test/spawn error explains)
      // token-derived orgEmail (per-account ⟳ roles bake) beats the creds
      // dir's config email — same staleness class as the global row (2.188.0)
      const aEmail = this._accountUsage?.[a.id]?.orgEmail || a.email;
      // Machines known to hold this account's own login dir (write-through
      // from host probes — 2.204.0): lets EVERY view say "logged in on X"
      // instead of a bare local "not logged in" for host-only accounts.
      const hlNames = Object.keys(a.hostLogins || {})
        .map((hid) => this._hostNamesKnown?.[hid] || this.sidebar?._hostsData?.hosts?.find((h) => h.id === hid)?.name || hid);
      const hlTag = hlNames.length
        ? ` <span class="acct-linked-hint">${t('· logged in on {host}', { host: escHtml(hlNames.join(', ')) })}</span>` : '';
      let ident = a.pooled
        ? (a.supported === false ? `<span class="ob-warn">${t('not supported on this platform')}</span>`
          : a.current ? escHtml('→ ' + (a.currentName || a.current) + (a.email ? ' · ' + a.email : ''))
          : `<span class="ob-warn">${t('no target — pick a subscription in «Members & placement…»')}</span>`)
        : isSub
        ? subIdentHtml(a, { email: aEmail || '', hostSub, hostTag: hlTag, local: !selectedHost })
        : `API …${escHtml(a.tail || '')} <span class="acct-master-hint" title="${t('VibeSpace holds the MASTER copy of this key; sessions get derived working copies on their machines (swept on removal). «Show key…» reveals the value.')}">${t('· master held by VibeSpace')}</span>${a.keyFile ? ` <span class="acct-blocked-hint" style="color:var(--red,#e55)">· ${escHtml(keyFileWords(a.keyFile.code, a.keyFile.file))}</span>` : ''}`;
      // Some login flows leave the creds dir without an identity file — the
      // email is then unknowable from disk, which breaks same-account detection
      // vs the machine login (merged usage). Let the user declare/fix it.
      const hint = linked
        ? ` <span class="acct-linked-hint" title="${t('Same account as {host}’s current CLI login — sessions on {host} picking it run on the host’s own login directly (nothing is shipped).', { host: escHtml(hostLabel) })}">${t('· = {host}’s own login', { host: escHtml(hostLabel) })}</span>`
        : hostSub
        ? ` <span class="acct-linked-hint" title="${t('This account holds its own login ON {host} (minted there, never leaves it) — sessions on {host} picking it use that login.', { host: escHtml(hostLabel) })}">${v?.dirEmail ? t('· signed in on {host} as {email}', { host: escHtml(hostLabel), email: escHtml(v.dirEmail) }) : t('· logged in on {host}', { host: escHtml(hostLabel) })}</span>`
        : (selectedHost && viaOat)
        ? ` <span class="acct-linked-hint" title="${t('Runs on {host} through its long-lived token (nothing rotates, no login is shipped).', { host: escHtml(hostLabel) })}">${t('· via long-lived token')}</span>`
        : blocked ? ` <span class="acct-blocked-hint" title="${a.localOnly
          ? t('This macOS Keychain-backed login stays on this machine. Log in as this account on {host} instead; copying it can invalidate rotating OAuth credentials.', { host: escHtml(hostLabel) })
          : t('Runs on this machine only. For {host}: use “Log in on {host} as “{name}”…” in the row’s menu (a per-account login held on the host), or turn on “Ship subscription logins to remote hosts”.', { host: escHtml(hostLabel), name: escHtml(a.name || '') })}">${t('· this machine only')}</span>` : '';
      // Provenance + user note tags (2.201.0, real report: a key imported
      // from a host read as live-shared FROM it — say where it came from and
      // that it's an independent copy)
      const provTag = a.originHost
        ? ` <span class="acct-linked-hint" title="${t('Imported from {host}’s Console login — an independent copy held in VibeSpace (not linked to {host}); usable on any machine.', { host: escHtml(a.originHost) })}">${t('· from {host}', { host: escHtml(a.originHost) })}</span>` : '';
      // the note is cut by its BOX alone (lane oat-chip-icon r3): the soft box's one line and its own ellipsis
      // (.acct-extra-soft — nowrap, so a line break or a long word never grows the row) decide what shows, never a count in
      // the markup; its whole text stays in the title and in ⋯ → Account note
      const noteTag = a.note
        ? ` <span class="acct-blocked-hint" title="${escHtml(a.note)}">· ${escHtml(String(a.note))}</span>` : '';
      // Long-lived token state (oatTagHtml): quiet while healthy, amber under 30 days, red once expired.
      const oatTag = oatTagHtml(a, { local: !selectedHost });
      // LOGIN-SESSION expiry (2026-09-07): the chip that makes a dying login
      // visible BEFORE a turn dies on it. Pools show their members' worst.
      // (+ a LAPSED subscription's chip, 2026-10-08 — the same hard slot: a member the pool skips is said beside its login)
      const loginTag = ((isSub || a.pooled) ? loginExpiryChipHtml(a, { local: !selectedHost }) : '') + (isSub && !selectedHost ? serveLapsedChipHtml(a, { mode: this.settings?.get?.('accounts.onDemandQuotaRefresh') || 'manual', pooled: a.inPools !== false }) : '');
      // B-87fd identity item (d): a row the one comparison puts in another row's group says so, naming the other row(s) — the list's
      // `sameAccount` (the engine's own groups, src/routes/account-tails.js sameAccountRowsOf), never a comparison of the page's
      const sameIds = (accts.sameAccount && accts.sameAccount[a.id]) || [];
      const sameNames = sameIds.map((id) => ((accts.accounts || []).find((x) => x.id === id) || {}).name || id);
      // row B-0577: …and two rows of one account which that machine's Hub automation list kept the hub from joining there say that (`foldHeld`, pairs of ids on the host's accounts answer)
      const heldWith = selectedHost && !racct?.error ? (racct?.foldHeld || []).filter((p) => p.includes(a.id)).map((p) => p.find((x) => x !== a.id)) : [];
      const heldNames = heldWith.map((id) => ((accts.accounts || []).find((x) => x.id === id) || {}).name || id).join(', ');
      const heldLine = heldNames ? `<span class="acct-key-foreign acct-same-held">${escHtml(t('The same account as {names}, in two rows: {host}’s Hub automation did not let VibeSpace join them', { names: heldNames, host: hostLabel }))}</span>` : '';   // a line of its own, wrapped: the tags below share one line that is cut
      const sameTag = !heldNames && sameNames.length
        ? ` <span class="acct-linked-hint acct-same-account" title="${escHtml(t('VibeSpace reads these rows as ONE account: their sign-ins say so, so they share one usage reading.'))}">${escHtml(t('· the same account as {names}', { names: sameNames.join(', ') }))}</span>` : '';
      const extrasTag = acctExtrasHtml({ login: loginTag, oat: oatTag, oatWarn: !!oatTag && (a.oatDaysLeft <= 30 || oatForeign(a) || oatIdentityAsk(a)), prov: sameTag + provTag, note: noteTag });
      const isPool = !!a.pooled;
      // ONE usage snapshot per row (the cell below and the credits tag read the
      // same one). Usage source follows the VERDICT's how (2.245.0): a linked
      // account runs on the host's own login (its quota IS the host quota); a
      // host-held one has its own snapshot ('<host>:<id>', ⟳ Refresh all);
      // ship/local read the local passive cache. A POOL row shows its current
      // TARGET's usage (that's what the pool bills right now), dead-reckoned
      // like any other row.
      const rowSnap = (() => {
        if (isPool) { const tid = a.current; const u = tid ? this._accountUsage?.[tid] : null; return u ? { u, est: this._usageEstimates?.[tid] } : null; }
        if (!isSub) return null;
        let u = null, estKey = null;
        if (selectedHost && v?.how === 'host-login') u = hostOwnReading(this._hostOwnUsage?.[selectedHost]);
        else if (selectedHost && v?.how === 'host-held') u = this._hostAccountUsage?.[selectedHost + ':' + a.id] || null;
        else if (a.loggedIn || a.oat || signinUnread(a)) { u = this._accountUsage?.[a.id]; estKey = a.id; }
        return u ? { u, est: estKey ? this._usageEstimates?.[estKey] : null } : null;
      })();
      // WHERE THIS CELL'S NUMBERS COME FROM, stamped on the cell so the 8 s usage
      // poll can repaint it in place (2026-09-18, owner: "agents 侧边栏的内容不会
      // 实时更新") — the same decision the snapshot above made, as data.
      const usageStamp = isPool ? (a.current ? { src: 'accounts', key: a.current } : null)
        : !isSub ? null
        : (selectedHost && v?.how === 'host-login') ? { src: 'host-own', key: selectedHost }
        : (selectedHost && v?.how === 'host-held') ? { src: 'host-account', key: selectedHost + ':' + a.id }
        : (a.loggedIn || a.oat || signinUnread(a)) ? { src: 'accounts', key: a.id } : null;
      // …and the PROBE NOTE (lane auto-cli-oat-unprobeable) rides the same stamp: this machine's own row only (a host's reading
      // is not this hub's probe)
      const probeNote = !selectedHost && usageStamp && usageStamp.src === 'accounts' && usageStamp.key === a.id ? acctProbeNote(a) : null;
      const usageStampAttrs = usageStamp ? ` data-usage-src="${usageStamp.src}" data-usage-key="${escHtml(usageStamp.key)}"${probeNoteAttrs(probeNote)}` : '';
      // THE CREDITS CHIP (B-ad05 + 2.369.189): paid overage in use OR usage
      // credits allowed — the money icon + one word on the identity line
      // (inline, so it neither adds a row line nor shifts the donut cluster /
      // next-usable columns), from the SAME `rowSnap` as the cell. The slot is
      // rendered whenever the cell is stamped, so the poll can fill it later.
      const creditsTag = (rowSnap || usageStamp) ? creditsSlotHtml(rowSnap ? rowSnap.u : null) : '';
      // THE RESET CHIP (p2): Claude Code has no reset interface VibeSpace can
      // drive (`resetCredit:false` — the CLI offers only the interactive
      // /limit-reset), so a row speaks only when a PASSIVE grant sample exists
      // (none is produced yet — design §7 P2) and its button is disabled WITH
      // that reason. Capability-gated, never a harness id.
      const claudeCanReset = resetCreditCapable('claude');
      const resetTag = !selectedHost && rowSnap ? resetChipHtml(rosterResetOffer(rowSnap.u, { capable: claudeCanReset }), { key: a.id, disabledWhy: claudeCanReset ? '' : CLAUDE_RESET_WHY() }) : '';
      const iconTitle = isPool ? t('Pooled account — one billing identity auto-switching across your subscriptions')
        : isSub ? t('Subscription (Pro/Max) — runs on this machine (or a host you log into)') : t('API key — stored in VibeSpace, runs on any machine');
      // Redesign (2.178.0): rows carry ONLY the star + a ⋯ menu — Test/Rename/
      // email/Remove live in the menu (four inline buttons crushed every row,
      // modal AND panel; real screenshot report). Star stays direct: most-used.
      return `<div class="acct-key-row${isDef ? ' is-default' : ''}${blocked ? ' acct-row-blocked' : ''}" data-id="${escHtml(a.id)}" data-sub="${isSub ? '1' : ''}"${blocked ? ' data-blocked="1"' : ''}${hostSub ? ' data-hostsub="1"' : ''}${linked ? ' data-linked="1"' : ''} data-out="${signInOut(a, { local: !selectedHost }) ? 1 : 0}"${isPool ? ' data-pooled="1"' : ''}>
        <span class="acct-type-icon" title="${iconTitle}">${isPool ? POOL : isSub ? CROWN : KEY}</span>
        <span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name" title="${escHtml(a.name)}">${escHtml(a.name)}</span><span class="acct-key-tail">${ident}${hint}</span>${creditsTag}${resetTag ? `<span class="acct-reset-slot">${resetTag}</span>` : ''}</span>${heldLine}${extrasTag}${rowSnap && rowSnap.u && rowSnap.u.windowUnknown ? windowUnknownHtml(rowSnap.u.windowUnknown) : ''}${rowSnap && rowSnap.u ? heldFiveHourHtml(rowSnap.u, (k) => (rosterAccts.find((x) => x && x.id === k) || {}).name) : ''}${rowSnap && rowSnap.u ? markTryHtml(rowSnap.u, a.name, a.id) : ''}</span>
        <span class="acct-usage-cell"${usageStampAttrs}>${rowSnap ? usageHtml(rowSnap.u, rowSnap.est, probeNote) : isSub && !isPool && usageStamp && usageStamp.src === 'accounts' ? unreadUsageHtml() : ''}</span>
        <span class="acct-key-actions">
          <button class="acct-icon acct-def ${isDef ? 'on' : ''}" title="${isDef ? t('Default for new sessions — click to clear') : t('Set as default for new sessions')}">${isDef ? STAR_F : STAR_O}</button>
          <button class="acct-icon acct-menu" title="${t('More actions')}">${DOTS}</button>
        </span>${isPool ? fallbackRowHtml(a, t, escHtml) : ''}${selectedHost ? '' : reloginAskHtml(a) + reloginDoneHtml(a)}</div>`;
    }).join('');
    const note = selectedHost
      ? (racct?.verdicts
          ? t('Only accounts usable on {host} are listed; all of them are on the “Accounts” tab. The “CLI login” row is {host}’s own login.', { host: escHtml(hostLabel) })
          : t('Machine unreachable — account availability unknown. The accounts are managed on the “Accounts” tab.'))
      : t('Each session can pick its account (New Session dialog / card ⚙). Subscriptions bill your Pro/Max plan; API keys bill pay-per-use. The starred account is the default when a session doesn’t pick one.');
    left.innerHTML = `<div class="acct-list">${globalRow}${keyLines}</div>
      <div class="agents-note">${note}</div>`;
    markSoonRows(left.querySelector('.acct-list'));
    if (!selectedHost) this._drawKeptFolders(left, accts, 'claude', refresh);   // B-e381 (r4680): a kept sign-in folder's line, only while one is owed
    // (B-d578 F3b, r3316 (3)) the pool row's ONE press: a person's act (the route's personVerdict), its reply says QUEUED and how many
    for (const b of left.querySelectorAll('.pool-fb-back')) b.onclick = async (e) => {
      e.stopPropagation();
      if (b.disabled) return;
      b.disabled = true;   // (r3886 small) held while its request is in flight — only then (never dimmed with a hint)
      let r = null;
      try { r = await fetchJson('/api/accounts/' + encodeURIComponent(b.dataset.pool) + '/fallback/move-back', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } finally { b.disabled = false; }
      if (!r || r.error || r.ok === false) { showToast(t('Could not move them back — {reason}', { reason: (r && (r.error || r.code)) || t('server unreachable') }), { type: 'error' }); return; }
      for (const m of fallbackPressToasts(r, t)) showToast(m.text, { type: m.type, duration: m.type === 'success' ? undefined : 8000 });   // (r3886 (F), smalls) the reply's words, built pure
    };
    // Redesign (2.178.0): the four Add… buttons collapse into ONE menu on the
    // roster header — they wrapped into a vertical CJK pile when narrow and
    // dominated the card even in the modal.
    const addApiKey = async () => {
      const key = await showInputDialog({ title: t('Add API key'), label: t('Anthropic API key (from console.anthropic.com)'), placeholder: 'sk-ant-…', confirmText: t('Save') });
      if (!key || !key.trim()) return;
      const name = await showInputDialog({ title: t('Name this account'), label: t('Shown in account pickers'), placeholder: t('e.g. Company API'), confirmText: t('Save') });
      try {
        const r = await fetchJson('/api/accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: key.trim(), name: (name || '').trim() }) });
        if (r?.account) showToast(t('Saved: {name} — use Test once to approve the CLI’s trust prompt', { name: r.account.name }));
        else showToast(r?.error || t('Save failed'), { type: 'error' });
      } catch { showToast(t('Save failed'), { type: 'error' }); }
      refresh();
    };
    const head = document.createElement('div'); head.className = 'acct-roster-head btn-bar';
    const title = document.createElement('b'); title.className = 'btn-bar-text'; title.textContent = t('Anthropic accounts');
    const needsSetup = !selectedHost && (!sub.loggedIn || !claudeAccts.length);
    const importable = !selectedHost && acct.cliKey?.present && !acct.cliKey.imported;
    const addAcctBtn = document.createElement('button');
    addAcctBtn.className = 'agent-btn acct-add' + ((needsSetup || importable) ? ' primary' : '');
    addAcctBtn.textContent = '+ ' + t('Add account…');
    addAcctBtn.onclick = () => {
      const r = addAcctBtn.getBoundingClientRect();
      const items = [];
      if (!selectedHost) {
        // 'Set up both…' (the 2.43.0 console+subscription wizard) retired from
        // the menu in 2.268.3 (user: 没啥意义了) and DELETED in 2.327.0 —
        // pooling/named accounts made the dual-login dance obsolete, and the
        // audit confirmed zero reachable callers remained.
        if (importable) items.push({
          label: t('Import CLI key') + (acct.cliKey.tail ? ` (…${acct.cliKey.tail})` : ''),
          action: async () => {
            try { const r2 = await fetchJson('/api/accounts/import-cli', { method: 'POST' }); showToast(t('Imported: {name}', { name: r2.account.name })); } catch { showToast(t('Import failed'), { type: 'error' }); }
            refresh();
          },
        });
        // separator only when something is actually above it (with the wizard
        // entry gone, a non-importable local menu otherwise led with a rule)
        if (items.length) items.push({ separator: true });
      }
      // These add to VibeSpace's store (machine-independent). With a MACHINE
      // selected, the subscription login runs ON that machine (per-host creds
      // dir) — the old always-local terminal was a trap: the dialog said the
      // host, the login quietly landed in the local store (real report).
      if (selectedHost) {
        // With a machine selected, "add" usually means "get an account ONTO
        // this machine" — offer the EXISTING subscriptions first (per-host
        // login into their own dir; picking one never mints a duplicate
        // record — real report: the always-new flow duplicated an account
        // the user already had), then the genuinely-new option.
        for (const sa of claudeAccts.filter((x) => x.type === 'subscription')) {
          const other = racct?.verdicts?.[sa.id]?.reason === 'held-identity-mismatch';   // B-9f45: its folder there holds ANOTHER account's sign-in — this item is the act that ends it
          if (!other && hostSubIds.includes(sa.id)) continue; // already on this host
          if (!other && hostOwnEmail && acctEmailOf(sa) === hostOwnEmail) continue; // IS the host's own login
          items.push({ label: t('Log in on {host} as “{name}”…', { host: hostLabel, name: sa.name }), action: () => {
            done();
            this._loginOnHostAs({ hostId: selectedHost, hostLabel, id: sa.id, name: sa.name });
          } });
        }
        items.push({ label: t('New subscription — log in on {host}…', { host: hostLabel }), action: () => { done(); this._addSubscription(selectedHost, hostLabel); } });
      } else {
        // lane ui-plain-words agents-accounts-13: the usual way first, named so; the others after a line, each saying what it adds
        items.push({ label: t('Sign in with Claude (recommended)…'), action: () => { done(); this._openSignInCard(); } }, { separator: true });
        items.push({ label: t('Sign in to another subscription in a terminal…'), action: () => { done(); this._addSubscription(); } });
        // Add a subscription straight as a LONG-LIVED TOKEN (B-211a) — no local
        // login needed, usable on any machine. Mints the account record then
        // opens the mint dialog directly (real request: 'why can only add oat
        // to an existing account').
        items.push({ label: t('Add with a long-lived token (sign in or paste)…'), action: () => { done(); this._addSubscriptionViaOat(); } });
      }
      // (this computer alone: each of the three adds an account here, whatever machine's card the menu was opened on: row B-6631)
      if (!selectedHost) items.push(
        { label: t('Add Console account…'), action: () => { done(); this._addConsoleAccount(); } },
        { label: t('Add API key…'), action: addApiKey },
        // lane lg-providers U5 (B-d578): a THIRD PARTY's model (DeepSeek, Kimi, GLM, MiniMax, OpenRouter, your own) — this machine only
        { label: t('Add a third-party model…'), action: () => { done(); openProviderWizard({ backend: 'claude', onDone: refresh }); } },
      );
      // Pooled pseudo-account (local only): one switchable identity over the
      // logged-in subscriptions. Needs at least one to point at.
      if (!selectedHost && claudeAccts.some((x) => x.type === 'subscription' && (x.loggedIn || signinUnread(x)))) {
        items.push({ separator: true }, { label: t('Add pooled account…'), action: () => { done(); this._createPoolDialog('claude', refresh); } });
      }
      // Machine-wide login lives HERE when it's down but named accounts run
      // the show (2.268.4): the backend row hides its "Log in" then — two
      // primary green buttons (Log in / Add account) read as look-alikes.
      if (!selectedHost && st?.claude?.installed && !st.claude.loggedIn && (st.claude.namedLoggedIn || 0) > 0) {
        const cmd = st.claude.cmdPath ? `"${st.claude.cmdPath}"` : 'claude';
        items.push({ separator: true }, {
          label: t('Log in on this machine…'),
          action: () => { done(); run(cmd); },
        });
      }
      showContextMenu(r.left, r.bottom + 4, items);
    };
    head.append(title, addAcctBtn);
    if (ctx.stale?.()) return; // a newer refresh took over mid-await
    row.append(head, left);
    body.appendChild(row);
    if (!selectedHost) renderProviderRows(body, 'claude', { refresh, sessions: () => namedLiveRows(this) }).catch(() => { }); // lane lg-providers U5: this machine's third-party providers that serve Claude Code
    // Per-key row actions (event delegation on the section)
    left.onkeydown = loginChipKeys;
    left.onclick = async (e) => {
      const keyRow = e.target.closest?.('.acct-key-row');
      if (!keyRow) return;
      const id = keyRow.dataset.id;
      // the reset chip's button (p2): disabled here while the harness cannot
      // spend a credit; the same ONE dialog the day it can
      const useBtn = e.target.closest('.acct-reset-use');
      if (useBtn) { e.stopPropagation(); if (!useBtn.disabled && useBtn.dataset.resetKey) openResetCreditDialog(this, { accountKey: useBtn.dataset.resetKey }); return; }
      // The peer CLI-login row: default star + (host sections) a ⋯ menu —
      // the host actions moved OFF the row into the menu in 2.245.2 so every
      // row's actions column is the same [★][⋯] width (donut alignment).
      if (id === '__global__') {
        const doHostLogin = async () => {
          // Runs ON the selected host (run() targets it) — lands in the
          // host's own ~/.claude, NOT in VibeSpace's store. That REPLACES
          // the machine's current login, which read too much like "add
          // account" (real report: user expected an add, got the machine
          // login swapped) — confirm with the semantics spelled out, and
          // save a not-yet-imported Console key on the host into VibeSpace
          // FIRST so the swap can't orphan it. The watcher then polls the
          // host's login state (read-only ssh probe) and brings the Agents
          // surface back once the login lands.
          const hasKey = racct?.cliKey?.present && !hostKeyIn(racct.cliKey);
          const okGo = await showConfirmDialog({
            title: t('Switch {host}’s own login?', { host: hostLabel }),
            message: t('This opens claude /login ON {host} and REPLACES that machine’s current CLI login. VibeSpace’s named accounts are untouched — to add a switchable account instead, use “+ Add account…”.', { host: hostLabel })
              + (hasKey ? ' ' + (racct.cliKey.tail ? t('The Console API key currently on it (…{tail}) will be imported into VibeSpace first so it isn’t lost.', { tail: racct.cliKey.tail }) : t('The Console API key currently on it will be imported into VibeSpace first so it isn’t lost.')) : ''),
            confirmText: t('Open login terminal'),
          });
          if (!okGo) return;
          if (hasKey) {
            try {
              const r = await fetchJson('/api/accounts/import-cli-host', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hostId: selectedHost }) });
              if (r?.account) showToast(t('Imported: {name}', { name: r.account.name }));
            } catch { /* best-effort — the dialog already told the user */ }
          }
          this._watchHostLogin(selectedHost, hostLabel);
          run('claude /login');
        };
        const doHostRefresh = async () => {
          try {
            const r = await fetchJson('/api/usage/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host: selectedHost }) });
            if (r?.error) { const w = refreshAnswerWords(r, { t, name: hostLabel, doorWords: usageDoorWords }); showToast(w.text, { ...(w.type ? { type: w.type } : {}), duration: 6000 }); }   // 主开发 r8244 (3)
            else if (r?.throttled) showToast(t('Refreshed less than a minute ago — try again shortly'), { type: 'error' });
            else { const w = refreshUnsavedWords(r, { t, name: hostLabel }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // read, and not saved yet (B-574d U2a)
          } catch { showToast(t('Refresh failed'), { type: 'error' }); }
          refresh();
        };
        const doHostImport = async () => {
          try {
            const r = await fetchJson('/api/accounts/import-cli-host', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hostId: selectedHost }) });
            if (r?.account) showToast(t('Imported: {name}', { name: r.account.name })); else showToast(r?.error || t('Import failed'), { type: 'error' });
          } catch { showToast(t('Import failed'), { type: 'error' }); }
          refresh();
        };
        if (e.target.closest('.acct-menu')) {
          const r = e.target.closest('.acct-menu').getBoundingClientRect();
          const items = [];
          if ((this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') !== 'off') {
            items.push({ label: t('Refresh quota'), title: t('Confirm identity + quota of {host}’s own login (one on-demand read of its token — never scheduled)', { host: hostLabel }), action: doHostRefresh });
          }
          items.push({ label: t('Log in on {host}…', { host: hostLabel }), title: t('Opens a terminal ON {host} — this login lands on that machine, not in VibeSpace', { host: hostLabel }), action: doHostLogin });
          if (racct?.cliKey?.present && !hostKeyIn(racct.cliKey)) {
            items.push({ label: t('Import its key'), title: racct.cliKey.tail ? t('Copy the Console key found on {host} (…{tail}) into VibeSpace so any machine can use it', { host: hostLabel, tail: racct.cliKey.tail }) : t('Copy the Console key found on {host} into VibeSpace so any machine can use it', { host: hostLabel }), action: doHostImport });
          }
          showContextMenu(r.left, r.bottom + 4, items);
        } else if (e.target.closest('.acct-def')) {
          try { await api('/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: null }) }); }
          catch (err) { showToast(t('Could not change the default account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
        return;
      }
      const a = claudeAccts.find(x => x.id === id);
      const isSub = a?.type === 'subscription';
      const doTest = (model = '') => { // model: a 模型… row's id (the dialog's 「测试」); the menu's Test passes none
        const openAt = this._openStartNow?.();   // B-c87d r871: the probe terminal's start is this press
        // LINKED account (2.237.3, userN's report "Test says not signed in"):
        // this account's email IS the selected host's own login, so on that
        // host it needs NO local creds and NO shipped dir — the correct spawn
        // is the CLI-login sentinel. The switcher/New-Session dialog already
        // model this (2.208.0); the Test guard was the last place still
        // treating an empty LOCAL creds dir as "not signed in".
        const linkedHere = isSub && !!keyRow.dataset.linked && !!selectedHost;
        // A not-logged-in subscription can't spawn — the server would
        // reject the create and leave a blank window. Guard it here.
        // EXCEPT host-held logins (2.203.0): the LOCAL dir is empty by
        // design; the spawn resolves against the host-side dir. And EXCEPT
        // any remote test at all (2.243.2, userN's "still says not signed
        // in"): dataset.hostsub/linked come from page caches that start COLD —
        // with a host selected the server resolves against live host facts
        // and errors honestly, so the client must not veto on stale data.
        if (isSub && !a.loggedIn && !a.oat && !signinUnread(a) && !selectedHost && !keyRow.dataset.hostsub && !linkedHere) {   // B-360d: a sign-in not read yet is the spawn's to read
          showToast(t('This subscription isn’t signed in yet — use “Sign in with Claude (recommended)…” to finish the login first.'), { type: 'error' });
          return;
        }
        // §ban-safety: a subscription can't run on a remote host by default.
        // Explain instead of firing a create the server will reject.
        if (keyRow.dataset.blocked) {
          showToast((a?.localOnly
            ? t('This macOS Keychain-backed login stays on this machine. Log in as this account on {host} instead; copying it can invalidate rotating OAuth credentials.', { host: escHtml(hostLabel) })
            : t('“{name}” runs on this machine only. For {host}, use “Log in on host…” on the CLI-login row, or turn on “Ship subscription logins to remote hosts”.', { name: a?.name, host: escHtml(hostLabel) }))
            + ' ' + t('Already logged in as this account ON {host}? Then pick “CLI login @ {host}” when switching the session’s billing — that uses the host’s own login.', { host: escHtml(hostLabel) }), { type: 'error', duration: 8000, ...(a?.localOnly ? {} : { action: settingsDoor(this, 'accounts.shipSubscriptionToRemote', { label: t('Turn on…') }) || undefined }) });
          return;
        }
        done();
        // Diagnostic session — ephemeral (closing its window terminates it).
        // With a remote host selected it runs ON that host. ALWAYS the real
        // account id (2.243.1, userN's inc-msghecvm-5ym8): the old
        // client-side linked→CLI-login-sentinel mapping spawned on the host's
        // CURRENT machine login — when that login had rotated to a different
        // account since the client's cache, "Test ClaudeLu" showed the OTHER
        // account signed in. The server resolves the id against LIVE host
        // facts (email-linked → host login; host-held dir → that dir), so the
        // test shows the account it claims to test. §ban-safety unaffected —
        // both server paths ship zero creds.
        this.createSession({ backend: 'claude', mode: 'terminal', cwd: '', openAt, accountId: id, ephemeral: true, hostId: selectedHost || undefined, ...(model ? { model } : {}) });
        // /status DISPLAY caveat (2.244.2, verified forensically on Novita:
        // the spawn refreshed the HELD dir's token — billing correct — while
        // /status Organization/Email showed the MACHINE login): the CLI reads
        // its identity display from the non-relocated ~/.claude.json, so for
        // a host-held login the display lies while the TOKEN (= billing) is
        // the held account's. Say so before the user reads /status and files
        // a wrong-account report.
        const vTest = selectedHost ? this._hostVerdicts?.[selectedHost]?.[id] : null;
        if (vTest?.usable && vTest.how === 'host-held') {
          showToast(t('This test bills “{name}” via its login held on {host}. Note: claude’s /status will show the MACHINE’s identity there — that display doesn’t follow relocated logins; the billed account is “{name}”.', { name: a?.name, host: escHtml(hostLabel) }), { duration: 14000 });
        }
      };
      const doEmail = async () => {
        const email = await showInputDialog({
          title: t('Account email'),
          label: t('Email of this Anthropic account. Used to recognize when it is the same account as a machine login (their usage then shows merged).'),
          value: a?.email || '', placeholder: 'you@example.com', confirmText: t('Save'),
        });
        if (email != null) {
          // api(), not fetchJson: fetchJson NEVER throws (null on failure,
          // {error} bodies handed back as data), so the old try/catch was dead
          // code and a rejected write silently no-op'd — refresh() repainted
          // the OLD value and the user never learned why it didn't take.
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) }); }
          catch (err) { showToast(t('Could not save the email — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
      };
      const doRename = async () => {
        const name = await showInputDialog({ title: t('Rename account'), label: t('Account name'), value: a?.name || '', confirmText: t('Save'), rows: accountIdRows(id) });   // B-ae8c: its ID, read-only, copyable
        if (name && name.trim() && name.trim() !== a?.name) {
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim() }) }); }
          catch (err) { showToast(t('Rename failed — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
      };
      const doDelete = async () => {
        // API keys: the store holds the ONLY copy VibeSpace has, the roster
        // is shared by every machine view, and Anthropic's Console never
        // re-shows a key's full value — deleting is effectively final (real
        // incident: a rescued key removed "from the local view" was gone
        // from the devbox's view too, and recoverable only from a rotating CLI
        // backup). Say all of that before acting.
        const msg = isSub
          ? t('Remove "{name}" from VibeSpace? Sessions already running keep working; the key itself stays valid.', { name: a?.name })
          : t('Remove "{name}"? The roster is one shared list — this deletes the MASTER key copy held by VibeSpace (it disappears from every machine’s view) and sweeps the per-session working copies it placed on hosts. The Anthropic Console cannot re-show an existing key’s value, so make sure it’s saved elsewhere first. Running sessions keep working.', { name: a?.name });
        if (!(await showConfirmDialog({ title: t('Remove account'), confirmText: t('Remove'), message: msg }))) return;
        try { const r = await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' }); showToast(r && r.keptFolder ? t('Removed “{name}” — its sign-in folder is kept: a pool could not be moved off it', { name: a?.name || '' }) : t('Removed “{name}”', { name: a?.name || '' })); }   // B-e381: a kept folder is said
        catch (err) { showToast(t('Could not remove the account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
        refresh();
      };
      const doNote = async () => {
        const note = await showInputDialog({
          title: t('Account note'),
          label: t('Shown as a small tag on the account row (e.g. “from laptop backup”). Empty clears it.'),
          value: a?.note || '', confirmText: t('Save'),
        });
        if (note != null) {
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: note.trim() }) }); }
          catch (err) { showToast(t('Could not save the note — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
          refresh();
        }
      };
      // The chip IS the re-login button (no new flow — it runs exactly what
      // the ⋯ menu's "Re-login on this machine…" runs). A pool's chip carries
      // the MEMBER id, so it re-logs in the account that is actually dying.
      // A LAPSED SUBSCRIPTION's Re-check: the SAME human-gated ⟳ for this one account (no new vendor surface)
      const offChip = e.target.closest?.('[data-serve-setting]');   // lane ui-needs-a-button pick 5: usage refresh is off ⇒ its setting
      if (offChip) { e.stopPropagation(); const d = settingsDoor(this, offChip.dataset.serveSetting, { label: t('Turn on…') }); if (d) d.run(); return; }
      const serveChip = e.target.closest?.('.acct-serve-chip');
      if (serveChip) {
        const target = serveChip.dataset.serveRecheck || id;
        const name = ((accts.accounts || []).find((x) => x.id === target) || a)?.name || target;
        const inPools = ((accts.accounts || []).find((x) => x.id === target) || a)?.inPools !== false; // no pool lists it ⇒ no pool words (verify r2 ③)
        fetchJson('/api/usage/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ account: target }) })
          .catch(() => null)
          .then((r) => {
            if (r && r.success) { showToast(inPools ? t('{name} answered — it is back in its pools', { name }) : t('{name} answered — its subscription is active again', { name })); const w = refreshUnsavedWords(r, { t, name }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // …and not saved yet (B-574d U2a)
            else if (r && r.refused) showToast(inPools ? t('{name} answered, but the reading was refused as another account’s window — the pool keeps skipping it', { name }) : t('{name} answered, but the reading was refused as another account’s window — it stays inactive', { name }), { type: 'error' });
            else if (r && r.error && !r.lapsed) { const w = refreshAnswerWords(r, { t, name, doorWords: usageDoorWords }); showToast(w.text, w.type ? { type: w.type } : {}); }   // the ROUTE's own refusal (e.g. the refresh is Off in Settings — verify r2 ②), never a vendor's; 主开发 r8244 (3): in the page's words
            else showToast(inPools ? t('{name} still does not answer — the pool keeps skipping it', { name }) : t('{name} still does not answer — its subscription stays inactive', { name }), { type: 'error' });
            refresh();
          });
        return;
      }
      // THE OWNER's RULING OF 2026-12-03 (主开发 r8794 / r8801): the row's two presses for the reset mark's try — «Try again» (the same road,
      // the person's own press, minted at the route's door) and «Undo the reset mark» (the claim's dismissal); each said in words
      const tryBtn = e.target.closest?.('[data-mark-try]');
      if (tryBtn) {
        e.stopPropagation();
        const target = tryBtn.dataset.account || id, act = ['undo', 'dismiss'].includes(tryBtn.dataset.markTry) ? tryBtn.dataset.markTry : 'retry';
        const nm = ((accts.accounts || []).find((x) => x.id === target) || a)?.name || target;
        if (markTryAnswering.has(target)) return;
        markTryAnswering.add(target);
        const url = `/api/accounts/${encodeURIComponent(target)}/reset-claim/${act === 'undo' ? 'undo' : act === 'dismiss' ? 'dismiss' : 'try'}`;   // 主开发 r8808 (5): the undo is the store's withdraw
        fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
          .catch(() => null)
          .then((r) => {
            markTryAnswering.delete(target);
            const disk = notOnDiskWords(r, { t });   // row B-574d (c), 主开发 r19493: a 503 that carries `ok: true` said «withdrawn» (and the Dismiss nothing): the mark is off here, and a restart before it is written brings it back
            if (disk && act !== 'retry') showToast(disk, { type: 'error', duration: 12000 });
            else if (act === 'undo') {   // 主开发 r8829 (1): nothing left is said plainly — never «try again»
              if (r && r.ok && r.nothing) showToast(t('Nothing is left of your reset mark on {name}: the account shows its latest reading.', { name: nm }));
              else if (r && r.ok) showToast(t('Your reset mark on {name} is withdrawn: the account shows its latest reading.', { name: nm }));
              else showToast(t('Your reset mark on {name} could not be undone now — try again.', { name: nm }), { type: 'error' });
            } else if (act === 'dismiss') {
              if (r && r.ok && r.nothing) showToast(t('Nothing is left of your reset mark on {name}: the account shows its latest reading.', { name: nm }));
              else if (!(r && r.ok)) showToast(t('Your reset mark on {name} could not be undone now — try again.', { name: nm }), { type: 'error' });
            } else {
              const w = r && r.test ? claimTestWords(r.test, { t }) : '';
              if (w) showToast(w);
              else showToast(t('The try on {name} could not start now — try again.', { name: nm }), { type: 'error' });
            }
            refresh();
          });
        return;
      }
      if (e.target.closest?.('[data-oat-door]')) { this._oatDialog(id, a, refresh); return; }
      if (reloginPress(e, a, refresh)) return;   // a held sign-in's two answers, and the way back (relogin-ask.js)
      const chip = e.target.closest?.('.acct-login-chip');
      if (chip) {
        const target = chip.dataset.relogin || id;
        const targetAcct = (accts.accounts || []).find((x) => x.id === target) || a;
        // the token that wants its subscription type (lane oat-add-door): the guided door — its way ① is this same sign-in
        if (chip.dataset.oatShape) { openOatShapeDialog({ id: chip.dataset.oatShape, name: targetAcct?.name || '', onSignIn: () => this._reloginSubscription(target, targetAcct, refresh), refresh }); return; }
        this._reloginSubscription(target, targetAcct, refresh);
        return;
      }
      if (e.target.closest('.acct-def')) {
        const isDef = accts.defaultAccountId === id;
        // Default is GLOBAL — starring a "this machine only" subscription
        // while a host is selected read as "I switched the remote's account"
        // when it actually set a default that host can never use (2.188.0)
        if (keyRow.dataset.blocked && !isDef) {
          showToast(t('The default is global, and “{name}” can’t run on {host} — new sessions there keep using its own login.', { name: a?.name, host: escHtml(hostLabel) }) + ' ' + t('Already logged in as this account ON {host}? Then pick “CLI login @ {host}” when switching the session’s billing — that uses the host’s own login.', { host: escHtml(hostLabel) }), { type: 'error', duration: 8000 });
          return;
        }
        try { await api('/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: isDef ? null : id }) }); }
        catch (err) { showToast(t('Could not change the default account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
        refresh();
      } else if (e.target.closest('.acct-menu')) {
        // Redesign (2.178.0): Test/Rename/email/Remove live behind ⋯
        const r = e.target.closest('.acct-menu').getBoundingClientRect();
        const items = [
          { label: t('Check this account works'), action: doTest }, // lane ui-plain-words agents-accounts-10: what «Test» tests
          { label: t('Rename account'), action: doRename },
        ];
        // pool: Switch target / Members / Auto-switch / Hot - ONE block shared
        // with the Codex roster (_poolMenuItems, 2.369.18)
        if (a?.pooled && !selectedHost) items.splice(0, 1, ...this._poolMenuItems(id, a, refresh));
        // Per-account login held ON the host (2.199.0): mint this account's
        // own creds dir on the selected machine via an on-host interactive
        // login (~/.vibespace/subs/<id> — the token is born there and never
        // leaves; §ban-safety-clean, unlike shipping). Coexists with the
        // machine's global login. Once it lands, sessions on that host can
        // pick this account directly.
        if (isSub && selectedHost && !a?.pooled) items.splice(1, 0, { label: t('Log in on {host} as “{name}”…', { host: hostLabel, name: a?.name || '' }), action: () => { done(); this._loginOnHostAs({ hostId: selectedHost, hostLabel, id, name: a?.name || '' }); } });   // B-9f45: whoever its folder there is signed in as (one address in two organizations shows no mismatch here)
        // Re-login on THIS machine (2.332.0): most useful when the row shows
        // signed-out (idle refresh-token expiry, external revocation) — but
        // also offered while logged in, for rotating to a different login.
        if (isSub && !a?.pooled && !selectedHost && !a?.reloginAsk) {   // a row that asks: its question first (r2734)
          items.splice(1, 0, { label: a?.loggedIn ? t('Re-login on this machine…') : t('Log in on this machine…'), action: () => this._reloginSubscription(id, a, refresh) });
        }
        if (isSub && !a?.pooled && a?.oat) items.push({ label: t('Subscription type…'), title: t('Which subscription this long-lived token belongs to — stated by a sign-in, or chosen here'), action: () => openOatShapeDialog({ id, name: a?.name || '', onSignIn: () => this._reloginSubscription(id, a, refresh), refresh }) }); // lane oat-add-door
        if (isSub && !a?.pooled) items.push({ label: a?.oat ? (oatExpiredBy(a) ? t('Long-lived token (expired)…') : t('Long-lived token (active)…')) : t('Long-lived token…'), action: () => this._oatDialog(id, a, refresh) });
        // lane account-reset-door: «I reset this account on Anthropic's site» — the whole account (each lane's own act is where
        // the lane is drawn: the usage popup); a claim, never a reading — its next reading confirms or corrects it
        if (isSub && !a?.pooled && !selectedHost && billingRow(a?.backend).usage === 'accounts') items.push({ label: t('I reset this account on Anthropic’s site…'), title: t('Mark every limit of this account as reset — unconfirmed until the next refresh reads them'), action: () => this._resetClaim?.(id, 'all') });
        if (isSub && a.loggedIn && (!a.email || a.emailDeclared)) items.push({ label: a.email ? t('edit email') : t('set email…'), action: doEmail });
        items.push({ label: a?.note ? t('Edit note…') : t('Set note…'), action: doNote });
        items.push({ label: t('Models…'), title: t('The model provider of this account and the models it may use'), action: () => openAccountModelsDialog({ accountId: id, name: a?.name || '', onTest: (model) => doTest(model) }) });
        // Reveal the key value (API keys only) — the store holds the MASTER
        // copy and the Console can never re-show it; users need a way to
        // save it elsewhere (real incident: removed key ≈ lost key). A POOLED
        // account has no key (it rendered "Show key…" once — real report).
        if (!isSub && !a?.pooled) items.push({ label: t('Show key…'), action: async () => {
          try {
            const r2 = await revealAccountKey(id);   // a set-up vault: the reveal window's door (验证是你 first when this page has none)
            if (r2 === null) return;
            if (!r2?.key) { showToast(r2?.error || t('Could not read the key'), { type: 'error' }); return; }
            const act = await showInputDialog({
              title: t('API key — {name}', { name: a?.name }),
              label: t('The full key value (the MASTER copy held by VibeSpace). Save it in a password manager — the Anthropic Console cannot re-show it.'),
              value: r2.key, confirmText: t('Copy'),
            });
            if (act != null) { copyText(r2.key); showToast(t('Copied')); }
          } catch { showToast(t('Could not read the key'), { type: 'error' }); }
        } });
        if (!selectedHost) items.push(...this._excludeFromPoolItems(a, claudeAccts, refresh)); // one click off a pool (B-ad05)
        items.push(...this._rulesAndChecksItems('claude', { accountId: id, accountName: a?.name || '', selectedHost }));
        items.push({ separator: true }, { label: t('Remove account'), action: doDelete });
        if (!selectedHost) items.unshift(...reloginMenuItems(a, refresh));   // the row's question, first: the same two answers as under the row
        showContextMenu(r.left, r.bottom + 4, items);
      }
    };
  },
  });
}
