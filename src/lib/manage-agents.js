// Manage-Agents dialog + Anthropic/ChatGPT account rosters (mixin split from app.js, 2.82.0 audit seam). Methods run with the App instance as `this`.
import { UI_ICONS } from './icons.js';
import { receiptLine, offLine, refusalLine, recoveredLine } from './cli-config-chips.js';
// WHAT VIBESPACE KEEPS IN A CLI'S OWN SETTINGS on a machine (design-harness-settings §4.4): one line per managed key from the
// server's FRESH read (local /api/agent-hooks cliConfig, remote agent-tools cliConfig) — the same wording as the Settings
// window's apply chip, never a second phrasing → [{ text, tone }]. The menu of «VibeSpace integration» prints them.
function cliConfigChipLines(cc, { where, remote = false }) {
  const lines = [];
  if (cc.refused) lines.push(refusalLine(cc.refused, { t, remote })); // the root verdict first: this server writes nothing here
  else if (cc.registeredAfterError) lines.push(recoveredLine(cc.registeredAfterError, { t })); // verify r2 ①: registered after an earlier read error
  for (const r of cc.receipts || []) {
    if (r.state === 'unknown' && !r.key) { lines.push(receiptLine(r, { t, where, remote })); continue; }
    lines.push(receiptLine(r, { t, where, remote, lastWriteAt: cc.lastWrite && (cc.lastWrite.receipts || []).some((x) => x.key === r.key && x.harness === r.harness) ? cc.lastWrite.at : null }));
  }
  for (const o of cc.off || []) lines.push(offLine({ t, rel: o.rel, path: o.path }));
  return lines;
}
import { t, tc } from './i18n.js';
import { keyFileWords } from './key-file-words.js';   // round 973: an API key's row says it when the key file is gone
import { ago, dateOf, dayAndTime, stampAt as when } from './page-time.js';
import { agentUpdateAction, isAgentOld } from './agent-update-door.js';
import { needLine, pairDoor, settingsDoor } from './need-line.js'; // lane ui-needs-a-button (agents-accounts-6): a need + its doors
import { techFold, techFoldHtml } from './plain-words.js'; // lane ui-plain-words: where a CLI was found folds when nothing is wrong
import { SETTINGS_SCHEMA } from './settings-schema.js';
import { markLandedOnSave, carryUnsaved, agoText, api, copyText, createModalShell, escHtml, estDisplayPair, fetchJson, showConfirmDialog, showContextMenu, showInputDialog, showToast, readAnswer, uiScale, usageDoorWords } from './utils.js';
import { reloginAskHtml, reloginDoneHtml, reloginMade, reloginMenuItems, reloginPress } from './relogin-ask.js';   // a held sign-in's question and its two answers, on lines of their own under the row
export { reloginAskHtml, reloginDoneHtml };
import { accountsWithTails, withHostKeyTail, tailOf } from './account-tails.js'; // B-ba7d (B-ee0a: a paired machine's CLI-key tail too): the roster's own read of the accounts, the person's tails laid on
import { createPopover } from './utils.js';
import { cliWhereWords, remoteCliWhereWords } from './cli-missing-dialog.js'; // lane cli-shell-truth: the census line (where the login shell found each CLI)
import { ownProgramView, signInWords, installAgainWords, stopInstallWords } from './own-program-row.js'; // row B-6631: a program that keeps its own sign-ins (OpenCode)
import { installOf, installPurpose } from '../day-one.js';
import { placeKeeper } from './redraw-place.js'; // row B-6631: drawn anew, the page keeps its place
import { track } from './telemetry-client.js';
import { openPermissionRulesDialog, runLocalOracle } from './permission-rules-view.js';
import { accountBound, accountUsageStore, permissionRulesCaps, resetCreditCapable, scopedCapsReadOnDemand, billingRow, getBackendMeta, memberBound, poolCapable, poolIsEmpty, backendFeatureCaps, BACKEND_META } from './agent-meta.js';
import { oatExpiredBy } from '../login-expiry.js'; // B-8703 follow: ONE last day — 0 days left still serves (the server's)
import { allLinesItems, applyFolds, linePress, turnBlock, wireHeadFold } from './account-folds.js';
import { keepNoteField, noteBusy, notePress, noteWriter } from './account-note.js';
import { whoData, whoPress, whoSetHtml, wireWhoSet } from './who-set.js'; // row B-6631: who set a value, and when: one sign beside it
import { besideButton, byName, convsHtml, drawnFor, drawProgramFacts, fillMachines, flagPress, iconButton, keysInto, landOn, lightPool, machineChips, machineLine, needRows, nextNeed, noRings, openMachines, poolCanHtml, poolHues, poolMarksHtml, poolPress, poolUsesSlot, programCard, programMark, programItems, rosterHtml, rowHeadHtml, rowHtml, settleRows, wireHead, wordsOnHold } from './program-cards.js'; // row B-6631: one card for each program, in names, figures and icons
import { askMoney, askSplit, drawMoney } from './account-money-view.js';
import { linesOf } from './account-lines-view.js'; // row B-6631: what each account used, in money
import { isOld, memberIdsOf, pctWords } from './account-lines.js';
import { familyOfScopedBucket } from '../model-family.js'; // PURE: a limit of one family of models alone
import { rosterResetOffer } from '../reset-credit.js'; // PURE (design-reset-credits p2): what a row says about stored reset credits
import { conversationsOn } from '../model-providers.js';
import { renderSharedKeys, namedLiveRows } from './provider-roster.js'; // lane lg-providers U5 (B-d578): a third party's rows under the roster
import { openProviderWizard } from './provider-wizard.js'; // lane lg-providers U5: Add a third-party model… (four screens)
import { shippedOf } from '../model-providers.js'; // (r3945) a pay-as-you-go key's vendor: the preset the person chose in the wizard
import { openAccountModelsDialog } from './account-models.js'; // lane provider-record (q-053 §3): ⋯ → 模型… — the account's provider and the models it may use
import { openOatShapeDialog, planWordsOf } from './oat-shape-dialog.js'; // lane oat-add-door: the guided door — sign in once, or choose the subscription type; planWordsOf: a plan by the table's CURRENT names on the row's line
import { openResetCreditDialog } from './reset-credit-dialog.js'; // THE one confirm dialog (three entry points: this roster, the chat wall card, the For-you item)
// The oracle registry + its measured PROOFS and the measured-and-REJECTED
// candidates are PURE and shared with the server (CJS pulled into the bundle
// like search-card.js): the menu can only offer what the server will run, and
// a rejected candidate is NAMED here rather than silently missing.
import { oraclesFor, rejectedFor, blockingRejectionsFor } from '../local-oracles.js';
import { overageChip, spendControlChip, creditsChipHtml, creditsState, bucketView, unconfirmedText, resetInstantText, guessText, capRing, capWord, readingCaps, NO5H_RINGS } from './usage-source.js';
import { wallWords, groupWalls, staleLaneAge, markT, markTryRowWords, claimTestWords, refreshAnswerWords, broughtNothingNew, refreshUnsavedWords, notOnDiskWords } from './account-wall-words.js'; // PURE (lane account-reset-door): the pool's cause in a person's words, one sentence per cause
import * as quotaModel from '../quota-model.js'; // PURE: the display verdict every bucket below is drawn by (windowDisplay — lane reset-unproven)
import { ETA_MIN_MS, accountResetEta, bucketEta, compactEta, bucketMayNameDeadline, bucketResetMs, fullEta } from './usage-eta.js'; // the ONE compact reset countdown (PURE, 2026-09-14) + the per-account full form (2026-09-15)
import { THRESH, unplaceableSaid } from '../account-pool-auto.js'; // the pool's own hard bars = what "spent" means for the per-account countdown (PURE)
import { markOwnNotice, newPressMark, noticeWords, takeOwnNotice } from './notice-words.js'; // B-2083 unit B (r5539): the press's own mark — the pool's notice of it is for every OTHER page
import { memberState, boundMemberState, seedPriority, movePriority, priorityRows, rowWords, placementWords, gatherCount, gatherConfirmWords, gatherWords, evictedWords, fallbackPressToasts, pinAllConfirmWords, pinAllWords, pinClearWords } from './pool-priority-model.js'; // manual priority (2026-09-28): the Members… dialog's rows, words and moves (PURE)
import { overageState, spendControlState } from '../spend-authorizer.js'; // the ONE overage / spend-control verdict (PURE)
import { dialRowState } from '../dial-facts.js'; // lane-pairing ③: THE one dial state (the machine row, this page's dot, the pairing sheet)
import { dialStateText } from './dial-address-picker.js'; // …and its words: a refused machine is never just «offline»
import { signinWords } from './machine-signin-chip.js'; // lane desktop-vnc-remember: a machine whose desktop sign-in is remembered, and whether it is of use
import { runtimeWords, runtimeFixEl } from './machine-runtime-line.js'; // lane device-node-version: the Node its agent runs on, once it is too old
import { refusedByName } from '../device-acts.js'; // row B-0577: a machine's «no» to an ask nobody pressed, by its name
import { platformLabel } from '../exit-shell.js'; // lane-exit-run-output E1: the device's stated platform on its row (its shell follows it)
import { enterSubmits } from './chat-enter-keys.js';
import { revealAccountKey } from './vault-reveal.js'; // lane vault-contents-window r2: Show key… through THIS page's reveal window (验证是你 first)
import { hubRegistrationRow, draftLine } from './cli-registration-words.js'; // lane cli-2-1-308-records: the hub's claude is a build with no record table ⇒ the line + 「生成记录草稿」
import { mintShowVerdict } from '../oat-mint-model.js'; // PURE (lane heavy3-flake-races): a late answer never repaints over a newer push
import { redrawn } from './person-input.js';
import { SignInCard } from './signin-card.js'; // lane door-signin-card: the humane sign-in card (the same one the chat and the tour show)
import { startSaid } from '../browser-fact.js'; // r15311 (2): a start whose time ran out, in the page's language
import { oneAfterAnother } from '../pool-terminal-move.js'; // B-ca30 (主开发 r13588 small 2): a press's handed restarts, one after another
/** A sign-in that is watched for is asked after ONE question at a time (an answer may wait a minute for the disk), and what was not kept is said once; it goes on asking, for the next one may be kept (row B-574d (c)).
 *  → look(ask): the answer, or null while one is out */
const oneLook = () => { let out = false, said = false; return async (ask) => { if (out) return null; out = true; try { const r = await ask(); if (r && r.notKept === true && r.error && !said) { said = true; showToast(r.error, { type: 'error', duration: 12000 }); } return r; } finally { out = false; } }; };

/** a computer's own dialog in Apps (its desktop, and the sign-in that is remembered for it) */
async function openMachineApps(app, m) {
  const r = await fetchJson('/api/desktop/machines').catch(() => null), row = ((r && r.machines) || []).find((x) => x && x.hostId === m.id); if (!row) { showToast(t('{host} does not answer: {why}', { host: m.name, why: (r && r.error) || t('server unreachable') }), { type: 'error' }); return; }
  const { showMachineDesktopDialog } = await import('./machine-desktop.js'); showMachineDesktopDialog(app, row, {});
}
/** what the hub takes for a long-lived token (src/accounts.js setOat): asked before the form closes, so that a wrong paste is said there, in the person's language, and nothing typed is lost */
export const OAT_SHAPE = /^sk-ant-oat\d{2}-[\w-]{20,600}$/;
const notAToken = () => t('That is not a long-lived token: one begins with sk-ant-oat01-');
/** a new subscription by its long-lived token → { token: '' for «sign in and make one», name, tick } | null */
function askOldToken(tick) {
  return new Promise((resolve) => {
    let out = false; const end = (v) => { if (out) return; out = true; resolve(v); }, val = (s) => (body ? (body.querySelector(s) || {}).value || '' : '').trim();
    // one subject: the token of an account that is not in the list yet
    const { body, close, raised } = createModalShell({ id: 'oat-add', title: t('Add by a long-lived token'), minWidth: 'min(460px, 92vw)', kind: 'form', escapeToClose: true, onClose: () => end(null), unsaved: { isDirty: () => !!val('.oat-add-token'), save: () => go(), discard: () => { body.querySelector('.oat-add-token').value = ''; } } });
    if (raised) { end(null); return; }
    // ui-words: how such a token begins (the vendor's own letters), in its empty box
    body.innerHTML = `<label>${escHtml(t('Token'))}<input type="text" class="oat-add-token" placeholder="sk-ant-oat01-…" spellcheck="false" autocomplete="off" autocapitalize="off"></label>
      <label>${escHtml(t('Name'))}<input type="text" class="oat-add-name" placeholder="${escHtml(t('e.g. Work Max'))}" autocomplete="off"></label>
      ${tick ? `<label class="dialog-tick"><input type="checkbox"> <span>${escHtml(tick.label)}</span></label>` : ''}
      <div class="dialog-buttons"><button type="button" class="btn-cancel oat-add-make" title="${escHtml(t('Claude makes one, valid for a year, after a sign-in in the browser'))}">${escHtml(t('No token yet: sign in to make one…'))}</button><button type="button" class="btn-create oat-add-save">${escHtml(t('Save'))}</button></div>`;
    const read = (token) => { if (tick) tick.checked = !!body.querySelector('.dialog-tick input')?.checked; return { token, name: val('.oat-add-name'), tick }; };
    const go = () => { const token = val('.oat-add-token'); if (!token) { showToast(t('Paste the sk-ant-oat01-… token first'), { type: 'error' }); body.querySelector('.oat-add-token').focus(); return false; } if (!OAT_SHAPE.test(token)) { showToast(notAToken(), { type: 'error' }); body.querySelector('.oat-add-token').select(); return false; } end(read(token)); return true; };
    body.querySelector('.oat-add-save').onclick = () => { if (go()) close(); };
    body.querySelector('.oat-add-make').onclick = () => { end(read('')); close(); };
    for (const x of body.querySelectorAll('input[type=text]')) x.onkeydown = (e) => { if (enterSubmits(e)) { e.preventDefault(); if (go()) close(); } };
    setTimeout(() => body.querySelector('.oat-add-token')?.focus(), 0);
  });
}
/** a menu of this page, under the button at `r`; its entries are as high as a finger where one presses them. `row`: its head says in words what the row says in icons */
const pageMenu = (r, items, row = null) => { const head = row ? rowHeadHtml(row) : ''; return besideButton(wireHead(showContextMenu(r.left, r.bottom + 4, [...(head ? [{ captionHtml: head }, { separator: true }] : []), ...items], 'context-menu', { extraClass: 'row-more-menu row-head-menu' }), row), r); };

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
  if (host && c.code !== 'remote') return c.code === 'host_needs_daemon' ? t('{host}: the VibeSpace agent there is too old for this. Until it is updated, use a terminal there.', { host }) : `${host}: ${cliUpdateWords(c, { cli })}`;   // (row B-6631: another machine's, in the same words, behind its name)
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
/** row B-6631: the answer of taking a program off (src/cli-update-run.js runRemove), or why nothing was touched */
export function cliRemoveWords(r, { cli = 'CLI', host = '' } = {}) {
  const c = r && typeof r === 'object' ? r : {}, at = c.copy || c.path || '', o = { cli, host, path: at };
  switch (c.code || c.outcome) {
    case 'removed': return t('{cli} is off {host}. Its conversations, settings and sign-ins are still there.', o);
    case 'another': return t('That copy is off {host}, and its shell finds another one now: {cli} {v} at {path}.', { ...o, v: c.after || '?' });
    case 'unread': return t('Whether {cli} is off {host} is not known: the answer did not come. Re-check looks again.', o);
    case 'failed': return t('{cli} was not taken off {host} whole ({why}).', { ...o, why: [c.why, c.last].filter(Boolean).join(': ') || '?' }) + (Array.isArray(c.left) && c.left.length ? ' ' + t('Still there: {paths}', { paths: c.left.join(', ') }) : '');
    case 'cli-missing': return t('The login shell of {host} finds no {cli}: nothing was removed.', o);
    case 'changed': return t('{cli} on {host} is another one than the question said: nothing was removed. Open the question again.', o);
    case 'managed': return t('{path} belongs to a package manager of {host}. Remove {cli} with that one: nothing was removed here.', o);
    case 'outside-home': return t('{path} is outside your home folder, so it is not removed here. Remove {cli} the way it was installed.', o);
    case 'not-yours': return t('{path} belongs to another account, so nothing was removed.', o);
    case 'not-writable': return t('{path} is a folder this account may not write: nothing was removed.', o);
    case 'no-npm': return t('No npm could be found for {path}: nothing was removed. Remove {cli} in a terminal with the npm that installed it.', o);
    case 'not-a-package': case 'package-name': case 'link-unfollowed': case 'by-hand': return t('It cannot be told how {path} was installed, so nothing was removed. Remove {cli} the way it was installed.', o);
    case 'update-running': case 'choice-running': return t('{cli} on {host} is being changed right now: try again when that is over.', o);
    case 'host_needs_daemon': return cliUpdateWords(c, o);
    default: return t('{cli} could not be removed from {host}: {why}', { ...o, why: String(c.error || c.why || c.code || '?') });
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
 *  container image's, and that is the shell's truth; the head of the program's «…» says it, the arrow beside it names the version, and nothing is changed → text | null */
function cliNewerCopyWords(r, { cli = 'CLI' } = {}) {
  const n = r && r.newer;
  return n && n.version && n.than ? t('Your shell runs {cli} {old}; a newer copy, {v}, is in {path}.', { cli, old: n.than, v: n.version, path: n.pkgDir }) : null;
}
/** every copy of a program on the computer VibeSpace runs on, as the hub lists them (null: nobody knows) */
const readCopies = async (key) => { let r = null; try { r = await fetchJson(`/api/cli-copies?backend=${encodeURIComponent(key)}`); } catch { r = null; } return r && r.ok && Array.isArray(r.copies) ? r : null; };
/** …in lines: each copy, the one the shell runs, and «Use this copy» on one that the shell runs through a link of the person's (the exact change shown first, then ONE press). null: there is one copy alone */
function copiesEl(r, b, after = () => {}) {
  const lines = r && r.copies.length > 1 ? [...cliCopiesLines(r, { cli: b.label })] : [], fold = lines.length ? techFold(lines.map((l) => l.text), { summary: t('{n} copies of {cli} on this machine', { n: r.copies.length, cli: b.label }), mono: true, className: 'ob-cli-copies' }) : null;
  if (!fold) return null;
  const els = fold.querySelectorAll('.tech-fold-line'), shellCopy = r.copies.find((c) => c.shell) || {}; fold.open = true;
  lines.forEach((l, i) => {
    if (!l.copy || !l.copy.use || !els[i]) return;
    const btn = document.createElement('button'); btn.className = 'agent-btn ob-cli-use'; btn.textContent = t('Use this copy');
    btn.onclick = async () => {
      btn.closest('.prog-pop')?.remove();   // (it lay over the question, and one reader pressed yes without having read it)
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
  return fold;
}
/** «2.1.355» of what a program answered, and which of two is the newer */
const versionOf = (info) => (info && info.version ? String(info.version).replace(/\s*\((?:claude code|codex(?:-cli)?)\)\s*$/i, '').replace(/^codex-cli\s+/i, '') : '');
const versionCmp = (a, b) => { const n = (v) => String(v).split(/[^0-9]+/).filter(Boolean).map(Number), x = n(a), y = n(b); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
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
    out.push({ id: x.id, name: x.label || x.id, ready: false, notReady: x.notFor ? 'not-for' : x.fits === false ? 'no-fit' : 'unknown', preset: null, tail: null });   // (r3908 small) a held record that no longer serves this vendor, said as that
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
    : code === 'not-for' ? t('You chose that Claude Code may not use this key — it stays on this list until you uncheck it')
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
  // (the row says it by a sign, whose press opens these words with this press under them: program-cards.js flagPress. In the name's line it had stood outside every list narrower than about 700 px)
  return `<span class="acct-fb-line">${lines.map((l) => esc(l.text)).join(' · ')}${back ? ` <button class="agent-btn pool-fb-back" data-pool="${esc(a.id)}">${esc(t('Move them back'))}</button>` : ''}</span>`;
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
 *  is bound to the real account its start picked), so the row never says «no target»: what the pool DOES is the tip of its icon and
 *  the head of its «…», and its members' readings stand on their own rows, which a press on the pool lights up.
 *  data-pooled: never one of the two rows closest to a reset (markSoonRows). PURE → the row's HTML */
export function boundPoolRowHtml(a, { isDef = false, login = '', hue = '', star = '', where = '' } = {}) {
  const members = Array.isArray(a && a.memberOptions) ? a.memberOptions : [];
  return poolRowHtml(a, { isDef, hue, star, where, kind: t('Pooled account — each conversation starts on one of your {login} accounts and stays on it until it reaches a limit there', { login }), words: poolWarnHtml(a, members.length ? '' : t('no account of the pool is signed in — it can start no conversation')) });
}
/** what a pool's line says while nobody can take a conversation of it: one that nobody is in yet says that, with the way in (`_placeRows` wires it); `else_`: its program's own words where it has members */
/** what runs on an account loses its sign-in with it: said before the press, by name ('' where nothing does) */
const losesSignInWords = (on, bound = false) => { const names = on.names.join(', ') + (on.more ? ' ' + t('and {n} more', { n: on.more }) : ''); return !on.n ? '' : bound ? (on.n === 1 ? t('One conversation runs on it now ({names}) and stops.', { names }) : t('{n} conversations run on it now ({names}) and stop.', { n: on.n, names })) : (on.n === 1 ? t('One conversation runs on it now ({names}): it loses this sign-in and stops at its next message, until you start it again on another account.', { names }) : t('{n} conversations run on it now ({names}): they lose this sign-in and stop at their next message, until you start them again on another account.', { n: on.n, names })); };
const poolWarnHtml = (a, else_) => (poolIsEmpty(a) ? `<span class="acct-warn">${escHtml(t('nobody is in it yet, so nothing can run on it'))} <button type="button" class="agent-btn pool-fill" data-pool="${escHtml(a.id)}">${escHtml(t('Choose its accounts…'))}</button></span>` : else_ ? `<span class="acct-warn">${escHtml(else_)}</span>` : '');
/** A POOL IN ONE LINE (row B-6631): its icon in its colour, its name, how many can serve, a mark a member, what was spent through it. Its members stand in the list below it, whole */
function poolRowHtml(a, { isDef = false, hue = '', kind = '', words = '', star = '', where = '' } = {}) {
  return rowHtml({ id: a.id, cls: 'acct-pool-row' + (isDef ? ' is-default' : ''), data: ` data-pooled="1" role="button" tabindex="0" aria-pressed="false" style="--hue:${hue}"`, kind, name: a.name, tip: [a.name, where, t('press: only its accounts stay bright')].filter(Boolean).join(' · '), note: a.note || '', after: poolCanHtml(), words, cell: poolUsesSlot(), star, menu: moreHtml(a.name) });
}
const moreHtml = (name = '') => `<button type="button" class="acct-icon acct-menu" title="${escHtml(t('More actions'))}" aria-label="${escHtml(name ? t('{name}: more actions', { name }) : t('More actions'))}" aria-haspopup="menu">${ROSTER_ICONS.DOTS}</button>`;
/** THE DEFAULT (said by a word; it was a star): what a new conversation starts on where nobody picks an account. One a program, for all machines together or for the one that is chosen; `where`: the machines it can start on (empty: all) · `by`: who chose it (the head of the line's «…» says it) */
const starHtml = (on, name, where = '', by = null) => { const w = (on ? t('New conversations start on “{name}”', { name }) : t('Start new conversations on “{name}”', { name })) + (where ? ` · ${where}` : '') + (on ? ' · ' + t('press again to take that back') : ''); return `<button type="button" class="acct-icon acct-def${on ? ' on' : ''}" title="${escHtml(w)}" aria-label="${escHtml(w)}" aria-pressed="${on}"${on ? whoData(by) : ''}>${escHtml(on ? t('Default') : t('Set as default'))}</button>`; };
/** …and one that is no choice of the person's: on the chosen machine the default cannot start (or there is none), so what that machine is signed in as takes it. It tells, and is no press */
const starHere = (words) => `<span class="acct-icon acct-def on is-here" role="img" title="${escHtml(words)}" aria-label="${escHtml(words)}">${escHtml(t('Default'))}</span>`;
export const rosterSort = (a, b) => acctTypeRank(a) - acctTypeRank(b) || byName(a.name, b.name);
// Roster row icons (SVG only, never emoji) — shared by both rosters so a
// pooled account draws the SAME overlapping-circles glyph whatever its
// backend (a pool is NOT a login: the crown/key misread as one, real report).
// Each glyph carries its OWN size (lane lapsed-chip-size, 2026-10-09: the lapsed
// chip's clock sat in a wrapper no CSS sized and drew column-wide — the third
// unsized roster SVG after 2.369.13). A container rule (.acct-login-chip svg
// 10 px) still wins over the attributes; an unstyled wrapper gets 14 px, never
// the row. scripts/test-login-expiry.mjs censuses every use site.
const rosterSvg = (d, sw = 1.4) => `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** the square that stops what runs */
const STOP_ICON = rosterSvg('<rect x="4" y="4" width="8" height="8" rx="1.2" fill="currentColor" stroke="none"/>');
export const ROSTER_ICONS = Object.freeze({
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
    const date = escHtml(loginWhenText(ls.oatValidUntil)), title = !ls.refreshExpiresAt ? t('Nobody has signed in to this account here: its sessions run on its long-lived token (valid until {date}). After a sign-in the quota refresh (⟳) works too.', { date })   // (a token that was pasted: no login ever stood here, and none has ended)
      : t('This account’s OAuth login ended {when}; sessions keep running on its long-lived token (valid until {date}); only the quota refresh (⟳) needs you to sign in again.', { when: escHtml(loginWhenText(ls.refreshExpiresAt)), date });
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
/** WHO AN ACCOUNT IS, in words: the head of its «…», and the tip of its name → { mail, plan, also: [words] }.
 *  A row that asks whose its new sign-in is: whose it was, as known (the question stands under it, relogin-ask.js). A ROW WHOSE FILE IS ITS LONG-LIVED TOKEN never signed in (acceptance r1 item 5): its plan is
 *  the one that its stated shape names (a sign-in's or the person's), by the table's names; one that has nothing but such a token says so. A choice that a sign-in REPLACED is said for its 7 days (acceptance r1),
 *  not only inside the guide. An account whose sign-in is not read yet claims nothing (B-360d: factsWordsHtml says it) */
export function identWords(a, { email = '', local = true } = {}) {
  const ask = a.reloginAsk, mail = String((ask ? ask.typed || (ask.was || {}).address : '') || email || ''), file = !!(a.loggedIn && a.loginState && a.loginState.oatFile), stated = planWordsOf(a.oatShape && !a.oatShape.typeless ? a.oatShape : null);
  const plan = a.subscriptionType && !file ? planWordsOf({ subscriptionType: a.subscriptionType, rateLimitTier: a.rateLimitTier || null }) : stated, was = a.oatShapeReplaced ? planWordsOf(a.oatShapeReplaced) : '';
  return { mail, plan, also: [a.oat && !a.loggedIn && !oatOnlyChipShown(a, { local }) ? t('long-lived token only') : '', !a.oatShapeReplaced ? '' : was ? t('a sign-in replaced your choice ({was})', { was }) : t('a sign-in replaced your choice')].filter(Boolean) };
}

/** The identity post-check said this row's token is ANOTHER account's (lane oat-identity-postcheck, B-3102 (b)). */
export const oatForeign = (a) => !!(a && a.oat && a.oatIdentity === 'mismatch');
/** …the press beside what the check says or asks (2.369.468): both are answered in the account's long-lived token dialog, which only the ⋯ menu opened — the words asked, and named it in a tooltip */
const oatDoorHtml = (a) => ` <button type="button" class="agent-btn acct-oat-door" data-oat-door="${escHtml(a.id)}" title="${escHtml(t('Open this account’s long-lived token'))}">${escHtml(t('Long-lived token…'))}</button>`;
const oatForeignTitle = (a) => t('Its first usage reading carried another account’s weekly window, so it bills that account, not this one. Conversations already running on it continue; pools place nothing new on it. Fix it in «Use on every machine (long-lived token)…».')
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
  ? t('This row has no usage window of its own, and the token’s first reading carried {other}’s weekly window. Two accounts can share a reset hour by chance, so nothing was marked and pools keep using it. Answer in «Use on every machine (long-lived token)…».', { other: a.oatIdentityOther || '?' })
  : a.oatIdentity === 'lost'
  ? t('This row’s usage window was last written by a step that could not tell this account’s sign-in from its long-lived token, so nothing proves whose the token is. Nothing was marked and pools keep using it. Answer in «Use on every machine (long-lived token)…».')
  : t('The account’s usage window moved by this token’s own readings, so the move cannot vouch for the token. Nothing was marked and pools keep using it. Answer in «Use on every machine (long-lived token)…».'));

/** Long-lived token state: quiet while healthy, amber under 30 days,
 *  red once expired (a 401 on an expired oat has no self-heal). A host
 *  section (`local: false`) shows only the dead one. The healthy green tag
 *  is not drawn beside the 「仅长期 token」 chip (the word already says there
 *  is a token); a countdown or a death is another fact and stays. */
/** THE TOKEN'S LAST DAY IS SAID ONCE (lane oat-chip-icon r2): while the login chip counts the token down («ends in {left}» —
 *  an oat-only row on this machine, under a day left) the ≤ 30-day countdown tag is the same fact in another unit — it steps
 *  aside, and its hover sentence (re-mint it in «Use on every machine (long-lived token)…», the row menu's item) rides the chip's hover. The chip keeps its door. */
export const oatEndOnChip = (a, { local = true } = {}) => !!(local && a && a.loginState && a.loginState.state === 'oat-only'
  && typeof a.loginState.msLeft === 'number' && a.loginState.msLeft < 24 * 3600e3);
/** the countdown tag's own case (oatTagHtml's ≤ 30-day branch: no other token fact ahead of it) */
const oatCountdownCase = (a) => !!(a && a.type === 'subscription' && a.oat && !oatExpiredBy(a) && a.oatDaysLeft <= 30
  && !oatForeign(a) && !oatIdentityAsk(a) && !oatUnknownRoad(a) && !oatUnverified(a));
const oatCountdownTitle = (a) => t('Long-lived token (used for remote machines) expires in {n} days — re-mint it in «Use on every machine (long-lived token)…».', { n: a.oatDaysLeft });
export function oatTagHtml(a, { local = true } = {}) {
  if (!a || a.type !== 'subscription' || !a.oat) return '';
  const oatDead = oatExpiredBy(a);
  if (!local && !oatDead) return '';
  return oatExpiredBy(a)
    ? ` <span class="acct-blocked-hint" style="color:var(--red,#e55)" title="${t('The long-lived token EXPIRED — sessions using it fail until you re-mint one («Use on every machine (long-lived token, expired)…»).')}">${t('· long-lived token expired')}</span>`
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
    ? ` <span class="acct-blocked-hint acct-oat-unverified" title="${escHtml(t('No usage reading has checked this long-lived token against the account since it was saved over a day ago. Re-bind it, or re-mint it while signed in as this account, in «Use on every machine (long-lived token)…».'))}">· ${t('Identity unverified')}</span>`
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
// `_acctUsageHtml` stamps each row with ONE instant (`data-next-ms`): PURE `accountResetEta` picks it (the LATEST reset among the row's SPENT
// buckets when it is blocked, for that is when it becomes usable, else the EARLIEST upcoming reset; «spent» = the pool's own hard bars, THRESH).
// THE TWO SOONEST ROWS OF A LIST SAY SO IN WORDS ALONE, at the name's tip and at the head of the «…» (`row.__soon`): a green ground on two rows was taken for a state of
// theirs, and the thin green line that came after it for «in use now» (two readers of three, 01-01). The countdowns
// under the rings carry their own instants and are spelled anew every 30 s with no refetch (`retickNextLabels`), and the two are marked anew with them.
const SOON_ROWS = 2;   // …of a list of four or more; of two or three it is one, and one account alone is «the soonest» of nothing (row B-6631)
/** a five-hour countdown as this page writes it: the whole of it, without the zeros at its end («2h6m», «3h») */
const rowEta = (ms, now) => { const s = fullEta(ms, now); return s && s.replace(/^(\d+[dh](?:\d+h)?)0m$/, '$1').replace(/^(\d+d)0h$/, '$1'); };
/** Does an account's sign-in let nothing start until a person signs in there again: it ended or was cleared (`loginState`), or the pool and a start refuse it (`leaving`; `signInRefused`, row B-8764's)? All three
 *  speak of this machine's folder; a list of another machine holds only what is usable there, so nothing of it is out. PURE */
export const signInOut = (a, { local = true } = {}) => !!a && local && (['expired', 'logged-out'].includes((a.loginState || {}).state) || !!(a.leaving || a.signInRefused));
/** Name the SOON_ROWS rows of `list` whose countdown is smallest (`row.__soon`; fewer rows
 *  carrying one ⇒ name what exists; none ⇒ nothing named). A POOL row is never a candidate
 *  (2026-09-18, owner: "你会把池账号也算作即将刷新的账号然后 highlight"): its
 *  countdown is its current TARGET's, so counting it spends one of the two
 *  slots on a member that is already listed — the pool keeps its label, the
 *  member row is the one that says it. Nor is a row whose sign-in lets nothing start (row B-fa62, `signInOut`, on the row as data-out): what comes
 *  back at its reset is of no use until a person signs in there again, so it takes no slot from a row that can serve. Exported for the smoke. */
export function markSoonRows(list, now = Date.now()) {
  if (!list) return;
  const rows = [...list.querySelectorAll('.acct-key-row')].map((row) => ({ row, ms: Number(row.querySelector('.acct-usage[data-next-ms]')?.dataset.nextMs) || 0, pooled: row.dataset?.pooled === '1', out: row.dataset?.out === '1' }));
  const may = rows.filter((r) => r.ms > now && !r.pooled && !r.out), soon = new Set(may.sort((a, b) => a.ms - b.ms).slice(0, Math.min(SOON_ROWS, Math.floor(may.length / 2))).map((r) => r.row));
  for (const { row, ms } of rows) {
    row.__soon = soon.has(row) ? t('its limits come back soonest here: {when}', { when: dayAndTime(ms, { now }) }) : '';
  }
}
/** Re-spell every countdown under a ring from the instant it was stamped with (a passed one goes blank and is «the soonest» no more), then
 *  re-mark the soon rows of every list. Exported for the smoke. */
export function retickNextLabels(root, now = Date.now()) {
  if (!root) return;
  for (const el of root.querySelectorAll('.acct-donut-eta[data-at]')) { const w = etaWords(Number(el.dataset.at), el.dataset.full === '1', now); if (el.textContent !== w) el.textContent = w; }
  for (const list of root.querySelectorAll('.acct-list')) markSoonRows(list, now);
}
const etaWords = (at, full, now) => (at > now + ETA_MIN_MS ? (full ? rowEta(at, now) : compactEta(at, now)) || '' : '');
const NEXT_TICK_MS = 30 * 1000;

/** the facts of every subscription of this computer, or none while the list of accounts could not be read */
const linesKnown = (app) => { const x = app._accounts || {}; return x.held || (x.answered !== true && !(x.accounts || []).length) ? [] : linesOf(app, Date.now(), signinUnread, heldFiveHourOf); };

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
export const unreadUsageHtml = () => noRings(t('no reading yet — confirms when a session uses it'));
/** a group of models as its vendor names it, without the word «models» («Claude / GPT») */
const groupWords = (g) => String(g).replace(/\s+models$/i, '').split(/\s+and\s+/i).join(' / ');
// A MACHINE LOGIN'S SNAPSHOT IS A READING when it carries a 5h bucket — or, for an account Anthropic lifted the 5-hour
// limit from (lane no-5h-window), a weekly window that states a spend. The four host-own gates used to ask `fiveHour`
// alone and blanked a weekly-only reading whole. PURE, exported for the gate.
/** what a program's row declares of the sign-in that it has by itself on a machine (agent-meta.js `ownSignIn`), {} where nobody asks it for one */
const ownOf = (key) => getBackendMeta(key).ownSignIn || {};
export function hostOwnReading(h) {
  if (!h || typeof h !== 'object') return null;
  const w = h.sevenDay;
  return h.fiveHour || (w && typeof w === 'object' && (w.utilization != null || w.usedPercent != null)) ? h : null;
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
  'day-fence': ['stopped for today', 'The automatic reads of this account stopped for today — pressing Refresh usage still reads it.'],   // 主开发 r7315: the day's fence, said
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
  return code === 'unparsed' ? t('Its automatic usage reads wait until an answer is understood (⋯ Refresh usage reads once) or the hub restarts.') : t('Its automatic usage reads stay stopped until the hub restarts.');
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
        group: String(l.name || l.limitId || ''), label: String(w.kind || '?').slice(0, 3), kind: w.kind === '5h' ? 'fiveHour' : 'weekly',
        utilization: used / 100, ...(w.resetsAt ? { resetsAt: w.resetsAt } : {}), ...(w.state && w.state !== 'running' ? { state: w.state } : {}),
        name: `${groupWords(l.name || l.limitId)} · ${w.kind === '5h' ? t('5 hours') : w.kind === '7d' ? t('7 days') : names[`${l.limitId}/${w.kind}`] || w.kind}`,
        tip: `${groupWords(l.name || l.limitId)} · ${w.kind === '5h' ? t('5 hours') : w.kind === '7d' ? t('7 days') : names[`${l.limitId}/${w.kind}`] || w.kind}: ${t('{pct}% used', { pct: Math.round(used * 100) / 100 })}${w.state === 'unknown' && !w.resetsAt && !used ? ' · ' + t('not started — no reset yet') : ''}`,   // keyed on the window's state (r5868)
      });
    }
  }
  const unreadAt = Number(r.reads && r.reads.unreadAt) || 0, unreadCode = (r.reads && r.reads.unreadCode) || 'unparsed';
  return windows.length ? { windows, fetchedAt: r.fetchedAt || null, ...(unreadAt > (Number(r.fetchedAt) || 0) ? { unreadAt, unreadCode } : {}) } : null;
}

/** THE DAY'S READS OF AN ACCOUNT (lane usage-predict, 2026-11-15; law A3): how often its CLI was asked for its usage today, and by whom — a figure a person looks up, never one that asks for attention (no badge, no
 *  colour): in the head of the account's «…», whenever it is above zero. '' when nothing was read today. */
export function doorReadsLine(r) {
  const n = Math.max(0, Math.floor(Number(r && r.total) || 0));
  if (!n) return '';
  const k = (x) => Math.max(0, Math.floor(Number(x) || 0));
  return t('Usage read {n}× today: {person} by you · {wall} after a usage wall · {after} after a turn', { n, person: k(r.person), wall: k(r.wall), after: k(r.afterTurn) });
}
/** …and, of an account with NO reading whose last answer was not understood, that word too (r5799 law 3: its usage cell has nothing to draw) */
export const doorReadsNote = (r, { reading = true } = {}) => [doorReadsLine(r), !reading && r && Number(r.unreadAt) > 0 ? readFailureWords(r.unreadCode || 'unparsed')[0] : ''].filter(Boolean).join(' · ');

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
    queueMicrotask(() => this._drawPrograms?.());   // row B-6631: what the cards say beside their rings, from the same poll, once the rings below are drawn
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
    if (!(this._usageFolder && this._usageFolder.unsaved)) { for (const [at, x] of this._refreshTold || []) if (x.unsaved) this._refreshTold.delete(at); try { for (const el of document.querySelectorAll('.acct-refresh-err[data-unsaved]')) { el.remove(); n++; } } catch { } }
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
  /** WHAT THE CARDS OF THE PROGRAMS SAY BESIDE THEIR RINGS (row B-6631, src/lib/program-cards.js), on each open page: who can serve, whose sign-in ends, how many conversations run on whom. */
  _drawPrograms() {
    try { drawProgramFacts(this, { unread: signinUnread, held: heldFiveHourOf }); } catch (e) { console.error('[agents] the cards of the programs could not be brought up to date', e); }
    keepNoteField();
    this._accountMoney?.({ byItself: true });
  },
  /** …AND WHAT EACH KEY WAS BILLED, with the strip over the cards (src/lib/account-money-view.js): drawn with them; asked of the hub's own ledger at a person's opening or refresh, by itself only where no figures are here (`byItself`: drawn from what is here).
   *  `box.__machine`: which machine that page shows, null = all of them */
  _accountMoney(o = {}) {
    const boxes = () => { try { return [...document.querySelectorAll('.acct-strip')]; } catch { return []; } }, of = (box) => (box.__machine === undefined ? null : box.__machine), draw = () => {
      for (const box of boxes()) try {
        const rows = [...box.parentElement.querySelectorAll('.prog-card .acct-key-row')], here = new Set(rows.map((r) => (r.dataset.machine ? `${r.dataset.machine}:${r.closest('.prog-card').dataset.program}` : r.dataset.id)));
        drawMoney(box, this, { rows, lines: linesKnown(this).filter((l) => of(box) === null || here.has(l.id)), machine: of(box), at: box.__name || '', ...((its) => ({ asks: its.length, out: its.out }))(needRows(box.parentElement)) });
      } catch (e) { console.error('[agents] the strip and what the keys were billed could not be drawn', e); }
    };
    const all = () => { draw(); for (const box of boxes()) askSplit(this, { machine: of(box), alive: () => boxes().length > 0, draw }); };   // (once for each count of the money)
    if (boxes().length) askMoney(this, { ...o, alive: () => boxes().length > 0, draw: all });
    all();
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
        label: t('{check}…', { check: t(o.label) }),
        title: `${t(o.description)} (${backend} ${o.argv.join(' ')})`,
        action: () => runLocalOracle({ id: o.id, label: t(o.label), accountId, accountName }),
      });
    }
    // the honest note. `blocks` rows always; the rest only when the menu would
    // otherwise be empty (they answer "why is there nothing here").
    const notes = oracles.length ? blockingRejectionsFor(backend) : rejectedFor(backend);
    for (const r of notes) {
      // lane ui-controls-and-bugs: the why in words ON the row (every rejected candidate was measured reaching its vendor);
      // the measurement itself (English, a design record) stays the row's hover detail
      if (!accountId) items.push({ label: t('{cmd} — not offered', { cmd: r.label }), off: t('it connects to the vendor’s servers (measured)'), title: r.verdict });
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
  /** A NEW ACCOUNT HAS SIGNED IN → the one act its message offers: put it into the pool that new conversations use. Five readers of five asked whether a second subscription joins by itself: it does not, and then nothing ever starts on it. null where there is
   *  nothing to offer: new conversations start on no pool, or it takes every account, or this one is in it, or cannot serve in one (a long-lived token alone) */
  async _poolOffer(id, backend = 'claude') {
    const x = await this.refreshAccounts?.(), all = (x && x.accounts) || [], a = all.find((y) => y.id === id), p = all.find((y) => y.id === x?.[billingRow(backend).defaultIdField]);
    const asked = (this._joinWhenIn || {})[id]; if (asked) { delete this._joinWhenIn[id]; if (a && !a.pooled) { this._joinPool(asked, id); return null; } }   // (ticked beside its name)
    if (!a || a.type !== 'subscription' || a.pooled || (a.loginState?.state === 'oat-only' && !a.loginState.oatFile) || !p || !p.pooled || !Array.isArray(p.members) || !p.members.length || memberIdsOf(p, all).includes(id)) return null;
    return { label: t('Put it into “{pool}”', { pool: p.name }), run: () => this._joinPool(p.id, id) };
  },
  /** …said with it. `words`: the message as it was */
  async _sayAdded(id, backend, words, o = {}) {
    let action = null; try { action = await this._poolOffer(id, backend); } catch { /* the message says what happened all the same */ }
    showToast(words, action ? { ...o, action, duration: 30000 } : o);
  },
  async _joinPool(poolId, id) {
    const x = await this.refreshAccounts?.(), all = (x && x.accounts) || [], p = all.find((y) => y.id === poolId), a = all.find((y) => y.id === id), name = a?.name || '', pool = p?.name || '', ids = p && p.members;   // (a list, and an empty one means that nobody is in it yet; no list: all of them, this one too)
    let r = null; if (p && a && Array.isArray(ids) && !ids.includes(id)) r = await fetchJson('/api/accounts/pool/' + encodeURIComponent(poolId), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ members: [...ids, id], membersOpened: { all: false, ids } }) }).catch(() => null);
    else if (p && a) r = { success: true };   // (it is in already)
    if (!r || r.error) showToast(t('Not put into the pool: {why}', { why: r?.error || t('server unreachable') }), { type: 'error', action: { label: t('Try again'), run: () => this._joinPool(poolId, id) } });
    else showToast(t('“{name}” is in “{pool}” now', { name, pool }), { type: 'success' });
    this._agentsRefreshHook?.();
  },
  _openSignInCard({ rawFirst = false, onClose = null } = {}) {
    let card = null;
    // one subject: the one Claude sign-in card (a live run is joined, never a second)
    const { body, close, raised } = createModalShell({ id: 'signin-dialog', title: t('Sign in with Claude'), minWidth: rawFirst ? 'min(640px, 94vw)' : 'min(460px, 92vw)', escapeToClose: true, onClose: () => { try { card?.destroy(); } catch { } try { onClose?.(); } catch { } }, kind: 'form' });
    if (raised) return;   // raised: the same subject's form, as it was
    const host = document.createElement('div');
    body.appendChild(host);
    card = new SignInCard({ ws: this.ws, hasWaiting: () => false, rawFirst, onConnected: (got) => { try { this.refresh?.(); } catch { } if (got && got.id) this._poolOffer(got.id).then((action) => { if (action) showToast(t('✓ Added {name}', { name: got.email || t('subscription') }), { action, duration: 30000 }); }, () => { }); setTimeout(() => { try { close(); } catch { } }, 1500); } });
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
    const tick = hostId ? null : this._joinTick('claude'), name = await showInputDialog({
      tick,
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
    tick?.on(created.id);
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
        if (last?.loggedIn) { this._sayAdded(created.id, 'claude', t('✓ Added {name}', { name: last.name || t('subscription') })); return; }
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
          else this._sayAdded(created.id, 'claude', t('✓ Added {name}', { name: r.name || t('subscription') }));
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
    const tick = this._joinTick('codex'), name = await showInputDialog({
      tick,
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
    tick?.on(created.id);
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
    this._watchSignInAgain(id, r.attempt, { first });
  },

  // How it ended, asked by the page that pressed (its socket may sleep while the person signs in elsewhere, as on a phone) and said here once; the hub's notice of it is for every other page
  _watchSignInAgain(id, attempt, { first = false } = {}) {
    const key = `signin-again-${attempt}`, until = Date.now() + 17 * 60e3; let over = false;
    markOwnNotice(key);
    const iv = setInterval(async () => {
      const r = await fetchJson(`/api/accounts/${encodeURIComponent(id)}/signin-again/${encodeURIComponent(attempt)}`, { method: 'POST', byItself: true });
      if (over || !(r?.ended || r?.code === 'signin_gone' || Date.now() > until)) return;
      over = true; clearInterval(iv);
      if (r?.ended && first && r.level < 2) this._sayAdded(id, 'codex', noticeWords(r, t), { duration: 10000 });
      else if (r?.ended) showToast(noticeWords(r, t), { type: r.level >= 2 ? 'error' : undefined, duration: 10000 }); else takeOwnNotice(key);
    }, 3000);
  },

  // Add an ISOLATED-HOME login of a harness whose descriptor declares one (lane antigravity-harness: a Google
  // account for the Antigravity CLI). The server seeds the dir and answers the CLI's OWN login command
  // (creds.loginCommand); the terminal runs it, and finalize is polled until the login file appears.
  async _addHomeSubscription(be) {
    const bill = billingRow(be);
    const label = getBackendMeta(be).label, tick = this._joinTick(be);
    const name = await showInputDialog({
      tick,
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
    tick?.on(created.id);
    this.openSignInTerminal(undefined, { initialCommand: created.loginCmd });
    showToast(t('A terminal opened — {cli} shows a sign-in link: open it, sign in with the account you want to add, and paste the code back. Your other logins are untouched; VibeSpace captures it automatically.', { cli: label }), { duration: 8000 });
    this._watchHomeLogin(created.id, { backend: be });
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
  _watchHomeLogin(id, { again = false, backend = '' } = {}) {
    const said = (name) => (again ? showToast(t('✓ Signed in as {name}', { name: name || '' })) : this._sayAdded(id, backend, t('✓ Added {name}', { name: name || t('account') })));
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
      if (!OAT_SHAPE.test(tok)) { showToast(notAToken(), { type: 'error' }); return false; }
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
    // the field for the token stands open, the name under it; who has none signs in to make one (it was asked for by name first, with the field folded away under that button)
    const got = await askOldToken(this._joinTick('claude')); if (!got) return;
    const name = got.name;
    let created;
    try { created = await fetchJson('/api/accounts/subscription', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: (name || '').trim() }) }); }
    catch { showToast(t('Could not start — server unreachable'), { type: 'error' }); return; }
    if (!created?.id) { showToast(created?.error || t('Could not start'), { type: 'error' }); return; }
    got.tick?.on(created.id);
    const refresh = () => { this._agentsRefreshHook?.(); }; let told = false;
    if (got.token) {
      const r = await fetchJson(`/api/accounts/${encodeURIComponent(created.id)}/oat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: got.token }) }).catch(() => null), called = (name || '').trim() || created.name || t('subscription');
      if (!r?.success) { await fetchJson(`/api/accounts/${encodeURIComponent(created.id)}`, { method: 'DELETE' }).catch(() => null); refresh(); showToast(r?.error || t('Save failed'), { type: 'error' }); return; }   // (a token that was refused leaves no row behind)
      refresh();
      if (r.oatFile === 'no-scopes') { openOatShapeDialog({ id: created.id, name: called, fresh: true, onSignIn: () => this._reloginSubscription(created.id, { id: created.id, name: called }, refresh), refresh }); return; }
      const action = await this._poolOffer(created.id); showToast(t('Long-lived token stored — “{name}” is now usable on any machine.', { name: called }), action ? { action, duration: 30000 } : {}); return;
    }
    refresh();
    this._oatDialog(created.id, { name: (name || '').trim() || 'Subscription' }, async () => {
      refresh();
      try {
        const list = await fetchJson('/api/accounts');
        const a = (list?.accounts || []).find((x) => x.id === created.id);
        if (a && !signinUnread(a) && !a.loggedIn && !a.oat) { await fetchJson(`/api/accounts/${encodeURIComponent(created.id)}`, { method: 'DELETE' }); refresh(); }   // B-360d: a sign-in not read decides nothing
        else if (a && a.oat && !told) { told = true; const action = await this._poolOffer(created.id); if (action) showToast(t('✓ Added {name}', { name: a.name || t('subscription') }), { action, duration: 30000 }); }   // (that the token is stored is said already)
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
  _poolMenuItems(id, a, refresh, at) {
    const members = a.memberOptions || [];
    const hotOk = a.hotSupported !== false;
    const patchPool = async (body) => {
      try { await api('/api/accounts/pool/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if ('hot' in body) showToast(body.hot ? t('“{pool}” changes its account without stopping a conversation now', { pool: a.name }) : t('“{pool}” starts a conversation again when it changes its account now', { pool: a.name })); }
      catch (e) { showToast(e?.message || t('Update failed'), { type: 'error' }); }
    };
    // the placement is SET in Members… (automatic, or the owner's order); the menu says which
    const mode = Array.isArray(a.priority) && a.priority.length ? 'priority' : 'automatic';
    const top = mode === 'priority' ? members.find((m) => m.id === a.priority[0]) : null;
    const items = [
      { label: t('Members & placement…'), title: a.memberBound ? t('starts each conversation on the account with the most room') : placementWords(mode, t) + (top ? ' — #1 ' + top.name : ''), action: () => this._poolMembersDialog(id, a, refresh) },
    ];
    if (!a.memberBound && at && members.length > 1) items.push({ label: t('Move its conversations to…'), action: () => { const its = [...members].sort((x, y) => byName(x.name, y.name)), on = (m) => (this.sidebar?._webuiSessions || []).filter((s) => s && s.accountId === id && s.poolPin && s.poolPin.memberId === m.id).length, held = its.filter(on); pageMenu(at, [...held.map((m) => ({ label: t('Back to automatic ({n} on “{name}”)', { n: on(m), name: m.name }), action: () => this._poolPinClear(id, m.id, m.name, a.name || '') })), ...(held.length ? [{ separator: true }] : []), ...its.map((m) => ({ label: m.name, action: () => this._poolPinAll(id, m.id, m.name, a.name || '') }))]); } });   // (the twin of «Move the conversations of a pool here…» on the account's own: two readers of two looked for it here)
    if (a.memberBound) return items;   // B-4373 unit C (r7362): a member-bound pool has no link — nothing to switch, hot or cold: no hot item, no caption
    if (hotOk) items.push({ label: (a.hot ? '✓ ' : '') + t('Change its account without a restart'), action: () => patchPool({ hot: !a.hot }) });
    else items.push({ caption: t('Hot switch unavailable — every switch restarts the session'), title: t('The Codex app-server keeps its login in memory, so a re-pointed login never reaches a running session (verified) — switches restart the conversation via resume.') });
    return items;
  },
  /** ONE «REMOVE» FOR EVERY ROW, each said as what it is: a pool is taken apart and its accounts stay (three readers of three turned back at a question that spoke of a key), a subscription goes on being paid, of a key the only copy goes */
  /** …AND THE CONVERSATIONS THAT GO WITH IT (row B-333c): a program that keeps them in the account's own folder (Antigravity) has them no more then. The hub sets them aside first, so they stay in the list and can be read, and no other account goes on with them: one that runs is moved before, or ends with them. How many, by the list's own rule; where that is not known in a moment it is said without a number */
  async _goesWith(a) {
    if (a?.type !== 'subscription' || a.pooled || !accountBound(a.backend)) return '';
    const r = await Promise.race([fetchJson(`/api/accounts/${encodeURIComponent(a.id)}/conversations`), new Promise((ok) => setTimeout(ok, 1500))]).catch(() => null), n = r && Number.isInteger(r.n) ? r.n : null, program = getBackendMeta(a.backend).label;
    return n === 0 ? '' : n === 1 ? t('Afterwards its one conversation can only be read here, not continued, and it is gone from {program}. To keep it going, move it to another account first: “Switch billing…” in the conversation\'s menu.', { program }) : n ? t('Afterwards its {n} conversations can only be read here, not continued, and they are gone from {program}. To keep one going, move it to another account first: “Switch billing…” in the conversation\'s menu.', { n, program }) : t('Afterwards its conversations can only be read here, not continued, and they are gone from {program}. To keep one going, move it to another account first: “Switch billing…” in the conversation\'s menu.', { program });
  },
  async _removeRow(a, refresh) {   // (row B-6631) of a subscription the hub holds the sign-in, and it goes: what runs on it directly loses it, and the question says whom. A pool's conversations keep theirs until they end (src/accounts.js _takePoolLinks)
    if (this._removalAsks) return; this._removalAsks = true; let goes = ''; try { goes = await this._goesWith(a); } finally { this._removalAsks = false; }   // (the count may take a moment: pressed again meanwhile, one question comes and not two)
    const name = a?.name || '', id = a?.id, n = a?.pooled ? memberIdsOf(a, this._accounts?.accounts || []).length : 0;
    const q = a?.pooled ? { title: t('Take the pool “{name}” apart?', { name }), confirmText: t('Take it apart'), message: (n === 0 ? t('Nobody is in it.') : n === 1 ? t('Its one account stays, as it is.') : t('Its {n} accounts stay, as they are.', { n })) + ' ' + t('Conversations that run on the pool keep working.') }
      : a?.type === 'subscription' ? { title: t('Remove account'), confirmText: t('Remove'), message: [t('Remove "{name}" from VibeSpace? This does not cancel the subscription.', { name }), goes, a.oat && !a.loggedIn ? '' : losesSignInWords(conversationsOn(namedLiveRows(this), id), accountBound(a.backend))] }
        : { title: t('Remove account'), confirmText: t('Remove'), message: t('Remove "{name}"? The roster is one shared list — this deletes the MASTER key copy held by VibeSpace (it disappears from every machine’s view) and sweeps the per-session working copies it placed on hosts. The Anthropic Console cannot re-show an existing key’s value, so make sure it’s saved elsewhere first. Running sessions keep working.', { name }) };
    if (!(await showConfirmDialog({ title: q.title, message: [].concat(q.message, this._afterWords(id).trim()), confirmText: q.confirmText }))) return;
    try { const r = await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' }); showToast(a?.pooled ? t('The pool “{name}” is taken apart; its accounts are still in the list', { name }) : r && r.keptFolder ? (r.keptFolder.pools > 0 ? t('Removed “{name}” — its sign-in folder is kept: a pool could not be moved off it', { name }) : t('Removed “{name}” — its folder is kept: its conversations could not be moved out of it ({code})', { name, code: (r.keptFolder.codes || []).join(', ') || '?' })) : t('Removed “{name}”', { name })); }   // B-e381: a kept folder is said
    catch (err) { showToast(t('Could not remove the account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
    refresh?.();
  },
  _removeItem(a, refresh) { return { label: a?.pooled ? t('Take this pool apart…') : t('Remove account'), action: () => this._removeRow(a, refresh) }; },
  /** ONE «RENAME» (B-ae8c: the ID stands in it too, read-only, copyable) */
  async _renameRow(a, refresh) {
    const name = await showInputDialog({ title: a?.pooled ? t('Rename pool') : t('Rename account'), label: a?.pooled ? t('Pool name') : t('Account name'), value: a?.name || '', confirmText: t('Save'), rows: accountIdRows(a?.id) });
    if (!name || !name.trim() || name.trim() === a?.name) return;
    try { await api(`/api/accounts/${encodeURIComponent(a.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim() }) }); }
    catch (err) { showToast(t('Rename failed — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
    refresh?.();
  },
  _renameItem(a, refresh) { return { label: a?.pooled ? t('Rename pool') : t('Rename account'), action: () => this._renameRow(a, refresh) }; },
  /** THE PERSON'S OWN NOTE on an account, a pool or a key: written where it stands, under the name (account-note.js); one that has none gets its first here */
  _noteItem(a, row) { return { label: a?.note ? t('Edit note…') : t('Set note…'), action: noteWriter(row, (id, note) => this._saveNote(id, note)) }; },
  async _saveNote(id, note) {
    try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note }) }); }
    catch (err) { showToast(t('Could not save the note — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); return false; }
    const a = (this._accounts?.accounts || []).find((x) => x.id === id); if (a) a.note = note || null; return true;   // (the other pages hear of it by the hub's own word, accounts-updated)
  },
  /** WHAT IS PAID BY USE, a third party's key or an API key of the list, AS WHAT NEW CONVERSATIONS START ON (row B-6631, the owner 2026-12-30: by the person's own press alone, and the page says at that press that it costs by use) */
  async _startOnKey(be, p, refresh, opts = {}) {
    const program = getBackendMeta(be).label, from = document.activeElement;
    const yes = await showConfirmDialog({ title: t('Start new conversations of {program} on “{name}”?', { program, name: p.label }), confirmText: t('Start them there'),
      message: t('“{name}” is paid by use: each new conversation of {program} costs money from now on, those that an agent, an automation or the phone opens too. Conversations that exist stay on the account they have, and no pool ever goes there by itself. Press “Default” there to take it back.', { program, name: p.label }) });
    if (from && from !== document.body && from.isConnected && (!document.activeElement || document.activeElement === document.body)) from.focus({ preventScroll: true });   // (answered, by whichever button: the keyboard goes on where the press was, and the page that is drawn anew keeps its place there)
    if (yes) await this._setDefaultRow(be, p.id, refresh, opts);
  },
  /** the programs whose new conversations start on `id` now → [{ key, label }] */
  _startsOn(id) { const x = this._accounts || {}; return id ? Object.keys(BACKEND_META).filter((be) => backendFeatureCaps(be).accounts && x[billingRow(be).defaultIdField] === id && (x.accounts || []).some((a) => a.id === id && (a.backend || 'claude') === be)).map((be) => ({ key: be, label: getBackendMeta(be).label })) : []; },
  /** …and what becomes of them when it goes: said before the press that takes it away ('' = none start there) */
  _afterWords(id) {
    // …a pool that has nobody by it (row B-6631): it is of no use then, and is no default any more (src/accounts.js removing)
    const all = this._accounts?.accounts || [], left = all.filter((p) => p.pooled && Array.isArray(p.members) && p.members.length === 1 && p.members[0] === id);
    const its = this._startsOn(id); return left.map((p) => ' ' + t('The pool “{pool}” has nobody in it then.', { pool: p.name || '' }) + this._afterWords(p.id)).join('') + (!its.length ? '' : ' ' + t('New conversations of {programs} start on it now. Without it, they start on the account each machine is signed in to.', { programs: its.map((b) => b.label).join(' / ') }));
  },
  /** …and on which machines they start on it, for the page `ctx`, whichever machine is chosen there: a pool and a third party's key on the computer VibeSpace runs on alone */
  _startsWhere(ctx, be, a) {
    if (!ctx || !ctx.many || !a) return ''; const all = { ...ctx, chosen: null }, w = a.pooled || a.type === 'provider' ? this._homeAlone(all).where : this._runsWhere(all, be, a);
    return w ? w.short || (w.none ? '' : w.words) || '' : t('on every machine');
  },
  /** ONE WAY TO CHOOSE WHAT NEW CONVERSATIONS START ON. One touch on a star does it, so what holds now is said, with the way back · `ctx`: the page it was pressed on · `undoes`: the choice that this press takes back. Where another one was made since, on another
   *  device, nothing is taken back (the hub judges it, in one step), and what holds is said */
  async _pressDefault(be, a, isDef, refresh, opts = {}) { if (!isDef && a && a.type === 'api') return this._startOnKey(be, { id: a.id, label: a.name || '' }, refresh, opts); return this._setDefaultRow(be, isDef ? null : a.id, refresh, opts); },
  async _setDefaultRow(be, id, refresh, { ctx = null, undoes } = {}) {
    const field = billingRow(be).defaultIdField, was = (this._accounts || {})[field] || null, program = getBackendMeta(be).label;
    try { await api('/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, backend: be, ...(undoes !== undefined ? { ifNow: undoes } : {}) }) }); }
    catch (err) {
      if (err?.code === 'default_moved') {
        const x = await this.refreshAccounts?.().catch(() => null), now = x && x[field], a = now && (x.accounts || []).find((y) => y.id === now);
        showToast(a ? t('Nothing was taken back: another choice was made since. New conversations of {program} start on “{name}”', { program, name: a.name || '' }) : t('Nothing was taken back: another choice was made since. New conversations of {program} start on what each machine is signed in as', { program }), { duration: 9000 }); refresh?.(); return;
      }
      showToast(t('Could not change the default account — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); refresh?.(); return; }
    const x = await this.refreshAccounts?.().catch(() => null), a = ((x && x.accounts) || this._accounts?.accounts || []).find((y) => y.id === id), own = !id && ctx ? this._ownSignIn(ctx, be, ctx.home) : null, who = own && own.in ? (own.same && own.same.name) || own.email || own.head[0] || '' : '';
    const where = id ? this._startsWhere(ctx, be, a) : '', words = id ? t('New conversations of {program} start on “{name}” now', { program, name: (a && a.name) || '' }) + (a && (a.type === 'provider' || a.type === 'api') ? ' · ' + t('paid by use') : '') + (where ? ' · ' + where : '') : who ? t('No default any more: new conversations of {program} start on “{name}”, as {host} is signed in', { program, name: who, host: ctx.home.name }) : t('No default any more: new conversations of {program} start on what each machine is signed in as', { program });
    showToast(words, { duration: 9000, action: { label: t('Undo'), run: () => this._setDefaultRow(be, was, refresh, { ctx, undoes: id || null }) } });
    refresh?.();
  },
  /** THE TWINS OF «EXCLUDE», on the account's own «…»: into a pool it is not in; the conversations of a pool it is in, all to this one. One pool: the line names it; several: the line asks which. `at`: where the menu stands */
  _intoPoolItems(a, allAccts, refresh, at) {
    if (!a || a.type !== 'subscription' || a.pooled || !(a.loggedIn || signinUnread(a)) || signInOut(a)) return [];
    const be = a.backend || 'claude', pools = (allAccts || []).filter((p) => p.pooled && (p.backend || 'claude') === be), has = (p) => memberIdsOf(p, allAccts).includes(a.id);
    const line = (xs, one, many, act) => (!xs.length ? [] : xs.length === 1 ? [{ label: one(xs[0].name), action: () => act(xs[0]) }] : [{ label: many, action: () => pageMenu(at, xs.map((p) => ({ label: p.name, action: () => act(p) }))) }]);
    return [...line(pools.filter((p) => !has(p)), (pool) => t('Put it into “{pool}”', { pool }), t('Put it into a pool…'), (p) => this._joinPool(p.id, a.id)),
      ...line(pools.filter((p) => has(p) && !p.memberBound && memberIdsOf(p, allAccts).length > 1), (pool) => t('Move the conversations of “{pool}” here…', { pool }), t('Move the conversations of a pool here…'), (p) => this._poolPinAll(p.id, a.id, a.name, p.name))];
  },
  /** the tick «into the pool» under the name of a new account → for showInputDialog, or null where there is nothing to offer (unticked: that an account serves a pool is the person's word). `on(id)`: said once the account has its id */
  _joinTick(backend) {
    const x = this._accounts || {}, p = (x.accounts || []).find((y) => y.id === x[billingRow(backend).defaultIdField]); if (!p || !p.pooled || !Array.isArray(p.members) || !p.members.length) return null;
    const tick = { label: t('Put it into “{pool}”', { pool: p.name }), checked: false, on: (id) => { if (id && tick.checked) (this._joinWhenIn ||= {})[id] = p.id; } }; return tick;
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
      && (Array.isArray(p.members) ? p.members.includes(a.id) : true));   // (`null` = all of them; a list, also an empty one = those)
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
    if (again) await this._accountsAgain(refresh);
  },
  /** reads the held accounts once more: a person's press, here and at the words that say so on the page */
  async _accountsAgain(refresh) {
    try { await this.refreshAccounts?.(); } catch { }
    refresh?.();
    if (this._accounts?.held) showToast(t('The accounts still could not be read — nothing was changed'), { type: 'warning' });
  },
  async _createPoolDialog(backend, refresh) {
    // B-4373 unit C (主开发 r9926): the words by the same DECLARED row as «Members & placement…» (a pool that lists no pay-as-you-go
    // keys is a ChatGPT login's pool), never the harness's name; a member-bound pool says its own line first (boundPoolLine)
    const codex = !billingRow(backend).apiKeys;
    const name = await showInputDialog({
      title: t('New pool of accounts'),
      label: boundPoolLine(backend) || (codex
        ? t('One account entry that internally switches between your logged-in ChatGPT accounts. Sessions pick it like any account; you (or auto-switching) choose which real account it currently uses — every switch restarts the session (Codex cannot switch hot).')
        : t('One account entry that internally switches between your logged-in subscriptions. Sessions pick it like any account; you (or later, auto-switching) choose which real subscription it currently uses.')),
      value: t('Pool'), confirmText: t('Create'),
    });
    if (name == null) return;
    const before = new Set((this._accounts?.accounts || []).map((x) => x.id)); let made = null;
    try { made = await api('/api/accounts/pool', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, backend, members: [] }) }); }   // (row B-6631, the owner 2026-12-30: it begins empty, and is no use until somebody is in it: who pays is picked, never taken) B-4373 unit C: the roster's own harness, every time (the hub refuses one whose caps say no pool)
    catch (e) { showToast(e?.message || t('Create failed'), { type: 'error' }); refresh?.(); return; }
    // who is in it is asked at once; closed without a pick, the pool stands there empty, and its line says so
    const x = await this.refreshAccounts?.().catch(() => null), all = (x && x.accounts) || [], p = all.find((y) => y.id === (made?.account?.id || made?.id)) || all.find((y) => y.pooled && !before.has(y.id)); refresh?.();
    if (p) await this._poolMembersDialog(p.id, p, refresh); else showToast(t('Pooled account created'));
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
    const here = !!(msg && msg.backend && !msg.host && Object.hasOwn(this._cliUpdatePressed || {}, msg.backend));   // the press this page made, answered: its rows are read as that press's (row B-0577)
    if (msg && msg.backend && !msg.host && this._cliUpdatePressed) { const { [msg.backend]: _was, ...rest } = this._cliUpdatePressed; this._cliUpdatePressed = rest; }
    const label = (getBackendMeta(msg && msg.backend) || {}).label || String((msg && msg.backend) || ''), hostId = (msg && msg.host) || '', host = hostId ? this._hostLabel?.(hostId) || hostId : this._selfName || t('This computer'), ok = !!(msg && msg.answer && msg.answer.ok);   // `host`: a paired machine's (row B-6631)
    showToast(msg && msg.act === 'remove' ? cliRemoveWords(msg.answer, { cli: label, host }) : cliUpdateWords(msg && msg.answer, { cli: label, host: hostId ? host : '' }), { duration: 15000, ...(msg && msg.act === 'remove' && !ok ? { type: 'error' } : {}) });
    if (hostId) { if (this._agentsLooks?.[hostId]) this._agentsLooks[hostId].at = 0; } else this._cliRecheckDue = true; this._agentsRefreshHook?.({ byItself: !here });
  },
  /** A PRESS THAT PUTS A PROGRAM ON A MACHINE, OR A NEWER ONE OF IT, IS ANSWERED WHEN IT IS THERE (in ten runs of readers none heard that it was done; two opened the list again to be sure): that machine is asked
   *  every six seconds while the terminal of it stands, a quarter of an hour at most. `was`: the version before, for an update · `lasts`: the copy that a rebuilt container keeps. A terminal that ends with nothing there ends the watch, and the page says what stands */
  _watchProgram({ hostId = '', host, program, label, was = null, lasts = false }) {
    const all = (this._programWatches ||= {}), key = `${hostId}|${program}`, begun = Date.now(); clearInterval(all[key]);
    const stands = () => Date.now() - begun < 12e3 || (this.sidebar?._webuiSessions || []).some((s) => s && (s.host || '') === hostId && installOf(s.purpose) === program);
    const again = () => { if (this._agentsLooks?.[hostId]) this._agentsLooks[hostId].at = 0; if (!hostId) this._cliRecheckDue = true; this._agentsRefreshHook?.({ byItself: true }); };
    let asking = false, over = false;
    const iv = all[key] = setInterval(async () => {
      if (asking) return; asking = true; const last = !stands() || Date.now() - begun > 15 * 60e3;
      const r = await fetchJson((hostId ? `/api/hosts/${encodeURIComponent(hostId)}/backend-status` : '/api/backend-status') + (last ? '?recheck=1' : '')).catch(() => null); asking = false; if (all[key] !== iv) return;
      const x = r && !r.error ? r[program] : null, v = versionOf(x), there = !!(x && x.installed) && (was === null || (v && v !== was)) && (!lasts || !!(x.install && x.install.userLocal));
      if (!there && !last) { if (!over && x && !x.installed && x.installing && x.installing.runs === false) { over = true; again(); } return; }   // (its command has ended and brought nothing: the card says so once. It went on saying «being installed» until somebody drew the page anew. The watch goes on: a person may help it along in that terminal)
      clearInterval(iv); delete all[key];
      if (there) showToast(lasts ? t('✓ {program} is on {host} now, and a rebuilt container keeps it', { program: [label, v].filter(Boolean).join(' '), host }) : was === null ? t('✓ {program} is on {host} now', { program: [label, v].filter(Boolean).join(' '), host }) : t('✓ {program} on {host} is {v} now', { program: label, host, v }), { duration: 8000 });
      if (there || last) again();
    }, 6000);
  },
  /** …AND THIS COMPUTER'S OWN SIGN-IN, MADE IN A TERMINAL: the hub tells the pages of Claude's and of Codex's; Antigravity's was seen by nobody, and the card asked for a sign-in until somebody opened the page anew. Asked every
   *  four seconds, a quarter of an hour at most; one look costs the hub a stat */
  _watchOwnSignIn(program) {
    const all = (this._programWatches ||= {}), key = `sign-in|${program}`, begun = Date.now(); clearInterval(all[key]); let asking = false;
    const iv = all[key] = setInterval(async () => {
      if (asking) return; asking = true; const r = await fetchJson('/api/backend-status').catch(() => null); asking = false; if (all[key] !== iv) return;
      const there = !!(r && !r.error && (r[program] || {}).loggedIn); if (!there && Date.now() - begun < 15 * 60e3) return;
      clearInterval(iv); delete all[key]; if (there) this._agentsRefreshHook?.({ byItself: true });
    }, 4000);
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
    const explicit = Array.isArray(fresh.members) ? fresh.members : null;   // (`[]`: nobody is in it yet, row B-6631)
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
    // row B-6631: who chose what is SAVED, beside it (what is being changed in this form is nobody's yet)
    const setBy = fresh.setBy || {}, mode0 = st.mode, whoMembers = whoSetHtml(setBy.members || null, t('Who is in the pool')), whoOrder = (mode) => (mode === mode0 && 'priority' in setBy ? whoSetHtml(setBy.priority, t('The order in which the pool uses its accounts')) : '');
    const draw = () => {
      // B-2083 unit B: how many live conversations of THIS pool are pinned to each member (the row's «Back to automatic» shows only then)
      const pinnedHere = (id) => (this.sidebar?._webuiSessions || []).filter((x) => x && x.accountId === poolId && x.poolPin && x.poolPin.memberId === id).length;
      const rows = priorityRows({ members: subs, checked: st.checked, order: st.order, mode: st.mode, current: fresh.current || null, stateOf, pinnedHere }).map((r) => (parts.memberActs ? r : { ...r, actions: [] }));
      const now = savedNow();   // B-6f71: beside each field the person had changed when the pool moved, what is saved now
      body.innerHTML = `
      <div class="usage-note">${escHtml(bound ? boundPoolLine(be) : codex ? t('The pool switches between these ChatGPT accounts. Not-signed-in accounts are skipped until they log in.') : t('The pool switches between these subscriptions. Not-signed-in accounts are skipped until they log in.'))}</div>
      ${!parts.placement ? '' : `<div class="pool-place-row" role="radiogroup" aria-label="${escHtml(t('Placement'))}">
        <label class="pool-place-opt"><input type="radio" name="pool-place" value="automatic" ${st.mode === 'automatic' ? 'checked' : ''}><span><b>${escHtml(t('Automatic'))}</b><br><span class="pool-mem-sub">${escHtml(t('the pool picks: the member whose weekly quota resets soonest'))}</span></span>${whoOrder('automatic')}</label>
        <label class="pool-place-opt"><input type="radio" name="pool-place" value="priority" ${st.mode === 'priority' ? 'checked' : ''}><span><b>${escHtml(t('Manual priority'))}</b><br><span class="pool-mem-sub">${escHtml(t('your order: the top usable member serves; an exhausted one hands over to the next and takes back at each conversation’s next stop'))}</span></span>${whoOrder('priority')}</label>
      </div>`}
      <label class="pool-mem-row pool-mem-all"><input type="checkbox" id="pool-mem-all" ${st.all ? 'checked' : ''}>
        <span><b>${escHtml(bound ? t('All {login} accounts', { login: boundLogin }) : codex ? t('All ChatGPT accounts') : t('All subscriptions'))}</b><br><span class="pool-mem-sub">${escHtml(t('including accounts you add in the future'))}</span></span>${whoMembers}</label>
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
      wire(rows); wireWhoSet(body);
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
        pageMenu(rect, row.actions.map((ac) => ({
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
      clearInterval(this._hostLoginWatch); this._hostLoginWatch = null; if (this._agentsLooks) delete this._agentsLooks[hostId];
      // B-9f45: the answer that ended the watch is the newest word on that machine's accounts — a conversation refused over the sign-in that
      // stood there before asks again on it: its bar turns back into Resume, and the act's own bar goes (not where that answer still says no)
      if (latest?.ownLogins) delete this._hostUnheard?.[hostId], this._hostOwnLogins = { ...(this._hostOwnLogins || {}), [hostId]: latest.ownLogins };   // …and on whose that machine's own login is now (B-a69b)
      if (latest?.verdicts) { this._hostVerdicts = { ...(this._hostVerdicts || {}), [hostId]: latest.verdicts }; const of = accountId && latest.verdicts[accountId]?.usable !== false ? `${hostId} ${accountId}` : ''; for (const v of this.sessions?.values?.() || []) v?._signInDone?.(of); }
      if (machineLoginChanged) (this._hostLoginSeenAt ||= {})[hostId] = Date.now();
      // …SOMEBODY ELSE'S THAN THE ONE THAT WAS TO SIGN IN THERE: it is not done, for no conversation of that account can start there (the hub refuses it by this very word)
      const v = accountId && latest?.verdicts?.[accountId], other = v && v.reason === 'held-identity-mismatch', a = other && (this._accounts?.accounts || []).find((x) => x.id === accountId), name = (a && a.name) || '';
      if (other) showToast(t('The sign-in on {host} is {email}, not “{name}”, so conversations of “{name}” cannot start there', { host: hostLabel, email: v.dirEmail || t('another account'), name }), { type: 'error', duration: 15000, action: { label: t('Sign in there again…'), run: () => this._loginOnHostAs({ hostId, hostLabel, id: accountId, name, backend: (a && a.backend) || 'claude' }) } });
      else showToast(t('✓ Login on {host} updated', { host: hostLabel }), { duration: 5000 });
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
      const doubt = noRings(t('its usage is in doubt'), t('usage in doubt'));   // (a blank would read as a page that has not finished; why it is, the row's own icon says)
      if (u.windowUnknown.by === 'same-instant') return doubt;
      const own = { ...u }; delete own.windowUnknown;
      const unread = !Array.isArray(own.windows) && quotaModel.memberProofState(own, Date.now()) === 'unread';
      return unread ? doubt : this._acctUsageHtml(own, est, probeNote, backend);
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
    const etaTip = (x, five = false) => { const ms = resetMs(x); return ms && ms > now + ETA_MIN_MS && bucketMayNameDeadline(x) ? ' · ' + t('resets {when}', { when: dayAndTime(ms, { now }) }) + ' · ' + t('resets in {dur}', { dur: etaWords(ms, five, now) || fmtEta(ms) }) : ''; };   // (written as it stands beside the ring: «26h» there and «1d1h» here were two times to four readers)
    const wins = Array.isArray(u.windows) ? u.windows : null;   // an ON-DEMAND reading (onDemandUsageView) names its own windows; every other row is the 5h + 7d (+ scoped) view
    const undated = quotaModel.isUndated(u, 'plan');   // nobody knows since when (主开发 r18193): no age, a mark of its own. The plan's windows: the row's age is theirs, not a model cap's
    // RED SAYS THAT THE ACCOUNT CANNOT WORK, and nothing else does (row B-6631, five readers took a full model for a full account): a limit of ALL models whose reading stands over the pool's own bar of «spent»
    // (account-lines.js limitsRead: an estimate alone puts nobody out). A model's own limit that is full is amber, for its account goes on with the others; of several groups of models (Google) one with room is enough
    const pressure = (eff, out = false) => out || eff >= 100 ? 'var(--red,#e55)' : eff > 80 ? 'var(--yellow,#e5c07b)' : 'var(--green,#3fb950)';
    // …of the FIGURE beside the ring: the same colour drawn toward the text's own, so that ten px of it can be read in the light themes too
    const figure = (eff, out) => `color-mix(in srgb, ${pressure(eff, out)} 47%, var(--text))`;   // (as --warn-text is mixed)
    const readPct = (x) => Number(x?.usedPercent ?? ((x?.utilization || 0) * 100)), groupsOut = !!wins && wins.every((w) => wins.some((y) => (y.group || '') === (w.group || '') && readPct(y) > 99.5));
    const holdsAll = (label, x0, v) => !v.unconfirmed && !v.served && (wins ? groupsOut && readPct(v.reading) > 99.5 : readPct(v.reading) > 100 - THRESH[label === '5h' ? 'fiveHour' : 'weekly'].hard && (label === '5h' || label === '7d' || !familyOfScopedBucket(x0 && x0.name)));
    // THE FIGURE IS WHERE IT STANDS BY NOW: as it was read, or as this hub's own count since then has it (estDisplayPair; a window that started over since is counted from nothing). One that is an estimate, or was
    // read long ago (account-lines.js isOld), is written «≈64%», in the row and in its tooltip, and its arc is whole and of one colour: a dashed ring has one meaning on this page, no reading.
    // Each donut is a COLUMN (`.acct-donut-col`): the donut, beside it the figure over its own
    // compact reset countdown (`.acct-donut-eta`), coloured by the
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
    const aged = [], guesses = new Set();   // the limits of this row that were read long before its newest · why a figure is a guess, a sentence each
    let next = null;   // THE ROW'S OWN countdown: worked out below, before the rings that are drawn with it
    const donut = (label, x0, tipName, est0, readAt = u.fetchedAt, model = '') => {   // `model`: a limit of one model alone: its whole name stands beside the ring, before the figure (of two letters in the ring two readers of three knew none)
      const v = bucketView(quotaModel, x0, est0, now, { readAt });
      const x = v.reading, estBucket = v.est;
      const pair = estDisplayPair(x, estBucket);
      const p = pair.estPct != null ? pair.darkPct : pct(x);
      const eff = pair.estPct ?? p;
      const out = holdsAll(label, x0, v), c = pressure(eff, out);
      const bg = `conic-gradient(${c} ${Math.round(eff * 3.6)}deg, var(--ring-track, var(--bg-input)) ${Math.round(eff * 3.6)}deg)`;
      const lk = laneOfDonut(x0), at0 = (lk && laneAts.get(lk)) || Number(readAt) || Number(u.fetchedAt) || 0, idle = !!(x0 && x0.state === 'empty');
      const guessed = pair.estPct != null && (pair.rolled || pair.estPct !== p), old = !idle && (undated || !!u.unreadAt || isOld(label === '5h' ? '5h' : '7d', at0, now)), about = guessed || old || !!guessText(x0), fig = pctWords(eff, about);
      const tip = (v.served ? `${escHtml(tipName || label)}: ${escHtml(t('reset — a conversation ran on it at {time}; its figure shows at its next reading', { time: resetInstantText(v.served, now) }))}`   // 主开发 r8808 (10)
        : v.unconfirmed ? `${escHtml(tipName || label)}: ${escHtml(unconfirmedText(v, { t, nowMs: now }))}${pair.estPct != null ? ' · ' + fig : ''}`
        : typeof x?.tip === 'string' ? escHtml(about ? `${x.name}: ${fig}` : x.tip) // an on-demand window says itself (onDemandUsageView)
        : `${escHtml(tipName || label)}: ${fig}${!guessed ? '' : ' · ' + escHtml(pair.rolled ? t('window reset since last reading') : t('{pct}% when it was read', { pct: p }))}`)
        // what the colour does not say: that the whole account stops though it is not at 100 %, and that it goes on where one model alone is used up
        + (out && eff < 100 ? ' · ' + escHtml(t('{pct}% counts as used up', { pct: eff })) : !out && eff >= 100 && !wins && familyOfScopedBucket(x0 && x0.name) ? ' · ' + escHtml(t('only {model} is used up, the other models go on', { model: capWord(x0.name) })) : '') + escHtml(etaTip(x, label === '5h'));
      const guessW = guessText(x0, { t, name: tipName || label }); if (guessW) guesses.add(guessW);   // r8321 (3): a guessed mark says so on its ring — in ONE word (主开发 r8687: its sentence is said once, at the head of the row's «…»)
      const at = resetMs(x), full = label === '5h', eta = bucketEta(x, now) && etaWords(at, full, now);
      // 2026-09-16 (owner: 排版非常歪): a label-less column renders an EMPTY SLOT of
      // the label's height, so every donut sits at the same y whether or not
      // its bucket names a deadline (the min-height alone kept the ROW height
      // equal while the donut floated above an empty gap).
      // the figure beside the ring: how much is used. One whose reset has come and that nobody has read since stands at about nothing (dashed is «nobody has read it», and that alone); one on which something ran since has no figure yet
      const none = v.served && pair.estPct == null, fresh = v.unconfirmed && pair.estPct == null;
      // …and where a limit is used up the word, and no «100%»: a hundred stood in red and in amber and nobody knew why, and of a red «98%» two readers of three asked whether that one is used up (it is: account-lines.js). Used up is red at a model too: of two colours for one word five readers of six asked what the second means; an account that cannot serve has a pale name. The figure is in the tooltip
      const spent = out || eff >= 100, figHtml = none ? '' : fresh ? `<b class="acct-donut-pct">${pctWords(0, true)}</b>` : `<b class="acct-donut-pct"${eff > 80 ? ` style="color:${figure(eff, out)}"` : ''}>${spent ? escHtml(t('used up')) : fig}</b>`;
      // ui-words: an attribute of the mark and its colour, no words
      const etaHtml = none ? '' : eta && !fresh ? `<span class="acct-donut-eta" data-at="${at || ''}"${full ? ' data-full="1"' : ''} style="color:${eff > 80 ? figure(eff, out) : 'var(--text-secondary)'}">${escHtml(eta)}</span>` : '<span class="acct-donut-eta-slot" aria-hidden="true"></span>';
      // L3 (lane account-reset-door): a lane whose own reading is far older than the row's freshest says so ON ITSELF: in the ring's tooltip, in the interface's words, and at the head of the row's «…»
      const staleOf = (tt) => (lk && laneAts.get(lk) ? staleLaneAge(laneAts.get(lk), Math.max(0, ...laneAts.values()), now, { t: tt }) : '');
      const stale = staleOf(markT); if (stale) aged.push({ label: label === '5h' || label === '7d' ? label : String((x0 && x0.name) || label), at: laneAts.get(lk) });   // (with the limit's name: a mark at one ring's corner reads as its neighbour's)
      const staleTip = stale ? ' · ' + escHtml(t('read {age} ago', { age: staleOf(t) })) : old && at0 ? ' · ' + escHtml(t('read {when}', { when: ago(at0, { now }) })) : '';
      const words = `${tip}${staleTip}${guessW ? ' · ' + escHtml(t('guessed')) : ''}`;   // (the figure beside the ring says them too: «≈58%» is the sign itself, and it is there that one asks)
      // ui-words: the ring's two colours, no words
      return `<span class="acct-donut-col${stale ? ' acct-donut-aged' : ''}${none || fresh ? '' : out ? ' is-out' : eff >= 100 ? ' is-spent' : eff > 80 ? ' is-high' : ''}" data-w="${label === '5h' ? '5h' : label === '7d' ? '7d' : 'cap'}"><span class="acct-usage-donut${about ? ' acct-donut-about' : ''}${v.served && none ? ' acct-donut-unconfirmed' : ''}${v.served ? ' acct-donut-served' : ''}" title="${words}" style="background:${fresh ? 'var(--ring-track, var(--bg-input))' : bg}"><span>${model ? '' : escHtml(label)}</span></span><span class="acct-donut-fig" title="${words}"><span class="acct-donut-top">${model ? `<b class="acct-donut-name">${escHtml(model)}</b>` : ''}${figHtml}</span>${etaHtml}</span></span>`;
    };
    // A READING WITHOUT A 5h WINDOW SHOWS ITS OTHER LIMIT (lane usage-two-rings r2, owner 2026-11-05 — the taskbar row's
    // twin, ONE builder `capRing`): 7d + the model-scoped cap in NO5H_RINGS' order (every cap, the one that exhausts first
    // leading) — never `pct(undefined)`'s 0 % «5h» donut nobody measured (lane no-5h-window); the 5h's own place stays empty
    // and says so. None in the reading ⇒ the cap ring says so in the last read's words — «no data yet — press ⟳» / «… the
    // last ⟳ (<when>) returned no cap figure — press ⟳ to read again» (an empty dashed ring; never a slash, never «no cap» —
    // an empty read proves nothing, r4).
    // A READING'S OWN CAPS ARE DRAWN FOR EVERY HARNESS; ONLY THE PLACEHOLDER IS CLAUDE'S (r5): capRing — its words, its
    // lead, its not-read ring — runs only for a harness whose not-read cap only the ⟳ read can answer (its caps row,
    // `scopedCapsReadOnDemand` — Claude's); any other reading draws the caps it CARRIES (`readingCaps`: a Codex Spark limit
    // keeps its donut and its part in the row's countdown) and never a ring it cannot fill — a Codex push that names only its
    // week is its 7d alone (r4).
    // `acctCap` = the account's caps as capRing reads them, with or without a 5h window (`cap` = it, drawn as the second ring)
    const has5h = !!(u.fiveHour && typeof u.fiveHour === 'object');
    const acctCap = wins || !scopedCapsReadOnDemand(backend) ? null : capRing(quotaModel, u, est, now, { pair: estDisplayPair, t, refreshOff: (this?.settings?.get?.('accounts.onDemandQuotaRefresh') || 'manual') === 'off' });
    const cap = has5h ? null : acctCap;
    const caps = wins ? [] : acctCap ? acctCap.all : readingCaps(u, est); // every cap the reading carries, in its order
    const capDonut = (c) => (c.state === 'read' ? donut(c.label, c.bucket, c.tipName, c.est, c.readAt, capWord(c.name) || c.name)
      // ui-words: the ring's ground, a colour of the theme
      : `<span class="acct-donut-col" data-w="cap"><span class="acct-usage-donut acct-donut-unconfirmed" title="${escHtml(c.tip)}" style="background:var(--ring-track, var(--bg-input))"><span>${c.name ? '' : escHtml(c.label)}</span></span><span class="acct-donut-fig">${c.name ? `<span class="acct-donut-top"><b class="acct-donut-name">${escHtml(capWord(c.name) || c.name)}</b></span>` : ''}</span></span>`);
    // 主开发 r8606: a five-hour figure held apart, on a member with no five-hour figure of its own: an EMPTY dashed ring in its place (no count, no countdown)
    const heldRing = !wins && !has5h && heldFiveHourOf(u, now) ? `<span class="acct-donut-col" data-w="5h"><span class="acct-usage-donut acct-donut-unconfirmed acct-donut-held" title="${escHtml(t('5h: a figure that may be another account’s — not counted'))}" style="background:var(--ring-track, var(--bg-input))"><span>5h</span></span><span class="acct-donut-fig"></span></span>` : '';
    // EACH LIMIT HAS ITS PLACE (row B-6631): 5h, 7d, then the models' own, one under the other down a card. A plan without a five-hour limit says so where that ring would stand; a set of limits of
    // several groups of models (Google) is a line for each group, and the group's name stands where a model's own limit would
    const age = u.fetchedAt ? Math.round((now - u.fetchedAt) / 60000) : null;
    // THE ROW'S OWN countdown (2026-09-15), of all its limits, each through the ONE display verdict: blocked ⇒ when its last
    // spent bucket resets (the pool's hard bars say what "spent" is), else the earliest reset any bucket names.
    // The two soonest of a list are marked by it (markSoonRows).
    next = accountResetEta((wins ? wins.map((w) => [w, null, w.kind]) : [...(has5h ? [[u.fiveHour, est?.fiveHour, 'fiveHour']] : []), [u.sevenDay, est?.sevenDay, 'weekly'], ...caps.map((c) => [c.bucket, c.est, 'weekly'])])
      .map(([x0, e0, kind]) => { const v = bucketView(quotaModel, x0, e0, now, { readAt: u.fetchedAt }); return { bucket: v.reading, pct: estDisplayPair(v.reading, v.est).estPct ?? pct(v.reading), spentPct: 100 - THRESH[kind].hard }; }).filter((b) => Number.isFinite(b.pct)), now);
    const groups = wins ? [...new Set(wins.map((w) => w.group || ''))] : [];
    const parts = wins ? groups.map((g, i) => wins.filter((w) => (w.group || '') === g).map((w) => donut(w.label, w, null, null)).join('') + (g ? `<span class="acct-ring-group" title="${escHtml(g)}">${escHtml(groupWords(g))}</span>` : ''))
      : [has5h ? donut('5h', u.fiveHour, null, est?.fiveHour) : heldRing || `<span class="acct-donut-col acct-donut-gap" data-w="5h" role="img" title="${escHtml(u.fiveHourAbsent ? t('this account has no 5-hour limit') : t('no 5-hour limit was read'))}" aria-label="${escHtml(u.fiveHourAbsent ? t('this account has no 5-hour limit') : t('no 5-hour limit was read'))}">${u.fiveHourAbsent ? `<small>${escHtml(t('no 5h limit'))}</small>` : ''}</span>`, ...NO5H_RINGS.flatMap((k) => (k === '7d' ? donut('7d', u.sevenDay, null, est?.sevenDay) : (cap ? [cap, ...cap.rest] : caps).map(capDonut)))];
    // r5799 law 3 + r5868 (2): WHY THE NUMBER IS OLD (an on-demand reading's `unreadAt` / `unreadCode`) — said in words, never only an old number
    const unreadWords = u.unreadAt ? readFailureWords(u.unreadCode || 'unparsed') : null;
    const unreadLine = unreadWords ? `${unreadWords[1]} ${t('No read has written anything since {when}; these numbers are from {age}.', { when: agoText(u.unreadAt), age: u.fetchedAt ? agoText(u.fetchedAt) : '?' })}` : '';
    // THE PROBE NOTE (acctProbeNote, lane auto-cli-oat-unprobeable): why this reading ages — never probed / the last probe's
    // failure; a failure older than the reading it would explain is not said
    const probeLine = probeNote && probeNote.text && !(probeNote.at && u.fetchedAt > probeNote.at) ? probeNote.text : '';
    // r8321 (3): A GUESSED MARK SAYS SO ON THE ROW — a short «guessed» beside its own ring's countdown (donut above), the sentence in its title
    // …AND A LIMIT WHOSE FIGURE IS MUCH OLDER THAN THE ROW'S NEWEST, by its name, in the place of the row's age («Fa 47 小时前»)
    const oldest = aged.length ? Math.min(...aged.map((x) => x.at)) : 0, oldWords = oldest ? ago(oldest, { now }) : '';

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
    // HOW OLD IT IS, in words, for the head of the row's «…» (on the row an old figure is «≈64%», and nothing else: five readers took a clock with «2d» for something that ends): one limit read long before the others, why it is no younger, or a read that failed since. `data-old` = those words (program-cards.js flagsOf)
    const doubts = [undated ? t('It is not known when this figure was read; it may be old.') : '', oldest ? t('{limits} read {when}', { limits: aged.map((x) => x.label).join(' / '), when: oldWords }) : '', oldest || undated || age > 60 ? probeLine : '', unreadWords ? unreadLine : '', ...guesses].filter(Boolean).join(' · ');   // (when it was read stands there anyway)
    return `<span class="acct-usage"${doubts ? ` data-old="${escHtml(doubts)}" data-old-tone="${unreadWords ? 'warn' : 'said'}"` : ''}${next ? ` data-next-ms="${next.ms}"` : ''}><span class="acct-rings${wins ? ' is-grouped' : ''}">${parts.join('')}</span></span>${ovHtml}`;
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
  async _refreshAllQuota(btn, bodyEl, { view = [] } = {}) {
    if ((this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') === 'off') {
      showToast(t('Claude usage refresh is off'), { type: 'error', action: settingsDoor(this, 'accounts.onDemandQuotaRefresh', { label: t('Turn on…') }) || undefined });
      return;
    }
    this._accountMoney?.({ press: true });   // the money too: the hub's own records, no vendor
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
      // The computer VibeSpace runs on: its own login (unless it IS a named account — that account's own
      // refresh covers the shared quota via the server-side merge), and each account signed in here
      if (view.some((m) => m.home)) {
        if ((gl.loggedIn || gl.email) && !gl.accountId) targets.push({ host: '', id: '__global__', body: { account: '__global__' } });
        for (const a of claudeSubs) if (a.loggedIn || signinUnread(a)) targets.push({ host: '', id: a.id, body: { account: a.id } });   // B-360d: the ⟳ reads a sign-in not read yet fresh (refused by name if it cannot)
      }
      for (const h of view) {
        if (h.home) continue;
        const own = this._ownSignIn({ factsOf: (m) => (this._agentsLooks?.[m.id] || {}).facts || {} }, 'claude', h); if (own && own.sub && !own.left) targets.push({ host: h.id, id: '__global__', body: { host: h.id } });
        for (const [aid, v] of Object.entries(this._hostVerdicts?.[h.id] || {})) {
          if (v?.usable && v.how === 'host-held') targets.push({ host: h.id, id: aid, body: { host: h.id, account: aid } });
          // …and one that runs there on a long-lived token, or on a sign-in that is sent there: its row draws this computer's reading, asked once whatever the machines that list it
          else if (v?.usable && (v.how === 'oat' || v.how === 'ship') && claudeSubs.some((a) => a.id === aid && (a.loggedIn || signinUnread(a))) && !targets.some((x) => !x.host && x.id === aid)) targets.push({ host: '', id: aid, body: { account: aid } });
        }
      }
      const rowOf = (tg) => [...bodyEl.querySelectorAll(`.acct-key-row[data-id="${CSS.escape(tg.id)}"]`)].find((r) => (tg.id === '__global__' ? r.dataset.machine === tg.host : !tg.host || r.closest('.agents-machine-sec').dataset.host === tg.host)) || null;
      // Failures for targets with NO rendered row (Accounts tab has no machine
      // sections at all; a COLLAPSED accordion's section holds no rows) used to
      // be dropped entirely — the Anthropic call was made, the click "worked",
      // and the user saw zero evidence anything failed.
      const unreported = [], oldTold = [], notSaved = [];
      // lane account-reset-door: refusals the POOL names (a code) — ONE sentence per cause, its count, its door
      const walled = [];
      const labelOf = (tg) => {
        const hostName = (view.find((m) => m.id === tg.host) || {}).name || tg.host || t('this machine');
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
        if (!row || !row.isConnected) { // no row to write on (an account's own sign-in on a machine, with all machines on show) — collect for the summary
          const m = msgOf();
          if (m && broughtNothingNew(r)) oldTold.push(m);   // no failure: said as it is
          else if (m && !r?.wall) unreported.push(m.includes(labelOf(tg)) ? m : `${labelOf(tg)}: ${m}`);
          else if (unsaved) notSaved.push(unsaved.text);   // it was read: never among those that failed
          return;
        }
        row.querySelector('.acct-refresh-note')?.remove();
        const its = msgOf(), msg = its || (unsaved && unsaved.text), noNew = broughtNothingNew(r);   // 主开发 r18193: Claude Code answered with a figure it already had — no failure, and the row may show more than before
        this._refreshSaid(row, `${tg.host}|${tg.id}`, !msg ? null : noNew ? { cls: 'acct-refresh-told', text: msg } : !its ? { cls: 'acct-refresh-told usage-warn', text: '⚠ ' + msg, unsaved: true } : { cls: 'usage-warn', text: '⚠ ' + msg }, msg);   // (read, and not saved yet: the note goes once the readings are saved, _repaintRosterUsage)
        if (msg) {
          this._drawPrograms();   // (an icon on the row says it: program-cards.js)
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
        if (u) { cell.innerHTML = this._acctUsageHtml(u, est); markSoonRows(cell.closest('.acct-list')); patchCreditsSlot(row.querySelector('.acct-credits-slot'), creditsChipFor(u)); this._drawPrograms(); }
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
            (row.querySelector('.acct-words') || row).appendChild(note);
          }
        }
      };
      if (!targets.length) { showToast(t('Nothing to refresh: no Claude account is signed in here'), { type: 'error' }); return; }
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

  /** WHAT A ⟳ SAID OF A ROW STAYS ON IT, however often the page is drawn anew: every answer moves the accounts, and they draw the page again, so a refusal stood for the twentieth of a second (test-agents-overview,
   *  red on a slower computer since 2.369.412). It goes with the next press on that row, with a reading that is newer, or after ten minutes. `at`: «machine|account» · `said`: { text, cls, unsaved } of the answer that has
   *  come · null: that answer had nothing to say · left out: what is kept is drawn into a row that has just been made */
  _refreshSaid(row, at, said, title = '') {
    const kept = this._refreshTold ||= new Map(); if (said) kept.set(at, { ...said, title, when: Date.now() }); else if (said === null) kept.delete(at);
    const x = kept.get(at); if (x && said === undefined && (Date.now() - x.when > 600e3 || (row.__facts?.snap?.()?.u?.fetchedAt || 0) > x.when)) kept.delete(at);
    row.querySelector('.acct-refresh-err')?.remove(); if (!kept.has(at)) return;
    const el = document.createElement('span'); el.className = `acct-refresh-err ${x.cls}`; el.textContent = x.text; el.title = x.title; if (x.unsaved) el.dataset.unsaved = '1'; (row.querySelector('.acct-words') || row).appendChild(el);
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
  /** ONE «ADD» A PROGRAM (row B-6631): a plus in its head (or, where the program is not there yet, the first line of its «…»); its press opens the ways there are, or is the one way */
  _addDoor(ctx, items) {
    if (!ctx.head || !items.length) return;
    // (a program that is not installed here may run on another machine: its accounts are added here all the same)
    ctx.head.add({ tip: items.length === 1 ? items[0].label : t('Add account…'), open: (r) => { if (items.length === 1) items[0].action(); else pageMenu(r, items); } });
  },
  /** a list's rows in their places: its pools, then every account, once; and the presses that light up a pool's members */
  _placeRows(left, ctx, { rows, own = [], kept = '' }) {
    left.innerHTML = `<div class="acct-list">${rosterHtml(rows, { own })}</div>${kept}`;
    const list = left.querySelector('.acct-list'), all = this._accounts?.accounts || [], members = (id) => memberIdsOf(all.find((a) => a.id === id) || {}, all);
    for (const r of [...own, ...rows]) { const el = [...list.querySelectorAll(`.acct-key-row[data-id="${CSS.escape(r.a.id)}"]`)].find((x) => r.a.machine === undefined || x.dataset.machine === r.a.machine); if (el) { el.__facts = { a: r.a, pair: estDisplayPair, ...(r.facts || {}) }; for (const at of new Set([r.a.machine === undefined ? '' : r.a.machine, ...(r.a.machine === undefined && ctx.chosen ? [ctx.chosen.id] : [])])) if (this._refreshTold?.has(`${at}|${r.a.id}`)) this._refreshSaid(el, `${at}|${r.a.id}`); } }
    // (which place each account has was settled when the page opened: a redraw, a sign-in, a conversation that ends move none of them)
    const home = !ctx.chosen || ctx.chosen.home, view = `${ctx.chosen ? ctx.chosen.id || 'local' : 'all'}|${ctx.key}`, places = ctx.order.views[view] ||= { at: ctx.order.at, live: false, places: new Map() };
    list.__settle = () => settleRows(list, places, { live: this.sidebar?._webuiSessions || [], at: ctx.chosen ? ctx.chosen.id : null, program: ctx.key, home }); list.__settle();
    const lit = this._agentsLit; if (lit && rows.some((r) => r.a.id === lit)) lightPool(list, lit, members(lit));
    applyFolds(list.closest('.prog-card'));
    const press = (e) => { if (notePress(e, (id, note) => this._saveNote(id, note)) || flagPress(e) || whoPress(e) || poolPress(e, { members, keep: (id) => { this._agentsLit = id; } }) || linePress(e)) e.stopPropagation(); };
    list.addEventListener('click', () => { places.touched = true; }, true);   // (a press on any of them settles all: what it changes moves no row, however lately the page was opened)
    list.addEventListener('click', press);
    for (const b of list.querySelectorAll('.pool-fill')) b.onclick = (e) => { e.stopPropagation(); this._poolMembersDialog(b.dataset.pool, all.find((a) => a.id === b.dataset.pool), ctx.refresh); };
    list.addEventListener('keydown', (e) => { if ((enterSubmits(e) || e.key === ' ') && e.target.classList?.contains('acct-pool-row')) { e.preventDefault(); press(e); } });
    queueMicrotask(keepNoteField); markSoonRows(list); return list;   // (the list stands on the page once this turn is over)
  },
  /** can this account start a conversation on the computer VibeSpace runs on, as the page knows it */
  _runsHome(a) { return a.type === 'api' || a.type === 'pooled' || signinUnread(a) || (!!a.loggedIn && !signInOut(a)) || (!!a.oat && !oatExpiredBy(a)); },
  /** ON WHICH MACHINES AN ACCOUNT CAN RUN → null: on each that has this program (then nothing is said of machines), or { names, words, there: [the machines where it cannot yet] }: a fact of the account, for the head of its «…» */
  _runsWhere(ctx, key, a) {
    if (ctx.chosen) return null; if (!ctx.many) return this._runsHome(a) ? null : { none: true, there: [], names: '', short: '', words: '' };
    const seen = [];
    for (const m of ctx.machines) {
      if (!((ctx.factsOf(m).status || {})[key] || {}).installed) continue;
      const v = m.home ? { usable: this._runsHome(a) } : ((ctx.factsOf(m).accounts || {}).verdicts || {})[a.id];
      if (v) seen.push({ m, ok: !!v.usable, other: v.reason === 'held-identity-mismatch' ? v.dirEmail || t('another account') : '' });   // (`other`: whose sign-in lies there in this one's place)
    }
    const yes = seen.filter((x) => x.ok), no = seen.filter((x) => !x.ok); if (!no.length) return null; if (!yes.length) return { none: true, there: no.map((x) => x.m), names: '', short: '', words: '' };   // (its sign-in is over: it can start nowhere)
    const names = (xs) => xs.map((x) => x.m.name + (x.other ? ` (${t('signed in there as {email}', { email: x.other })})` : x.m.up === false ? ` (${t('offline')})` : '')).join(' / ');
    return { there: no.map((x) => x.m), names: names(yes), short: t('runs on {names} alone', { names: names(yes) }), words: t('Runs on {names}.', { names: names(yes) }) + ' ' + (billingRow(key).longLivedToken ? t('For {names}: sign in there with it, or give it a long-lived token.', { names: names(no) }) : t('For {names}: sign in there with it first.', { names: names(no) })) };
  },
  /** …OF ONE THAT RUNS ON THE COMPUTER VIBESPACE RUNS ON ALONE (a pool; a third party's key) → { where } for all machines together; {}: one machine is all there is, or is chosen. (With another one chosen it is not on the page: five readers of five wondered why it stood there) */
  _homeAlone(ctx) {
    return ctx.many && !ctx.chosen ? { where: { names: ctx.home.name, words: t('runs on {names} alone', { names: ctx.home.name }) } } : {};
  },
  /** …and the ways to change that, for each machine by its name, in the same words */
  _runThereItems(ctx, key, a) {
    const where = this._runsWhere(ctx, key, a), its = !where || where.none || a.type !== 'subscription' || !billingRow(key).hostLogin ? [] : where.there.filter((m) => m.up !== false);
    return its.map((m) => ({ label: t('Log in on {host}…', { host: m.name }), title: t('Signs in as “{name}” there, in a folder of its own: the machine’s own login stays', { name: a.name || '' }), action: () => { ctx.done(); if (m.home) this._reloginSubscription(a.id, a, ctx.refresh); else this._loginOnHostAs({ hostId: m.id, hostLabel: m.name, id: a.id, name: a.name || '' }); } }));
  },
  /** THE SIGN-IN THAT A PROGRAM HAS BY ITSELF ON ONE MACHINE, the same facts for each, the one VibeSpace runs on too → { in, email, head: [words], hot: [warnings], same: the listed account that it is, src / srcKey: where its reading stands, key: the API key it bills, away: when that machine
   *  was last heard, or null } | null: the program is not there. One that does not answer now keeps what its last look said, or what the hub read there last */
  _ownSignIn(ctx, key, m) {
    const f = ctx.factsOf(m), st = f.status || {}, info = st[key] || {}, r = f.accounts || {}, accts = this._accounts || {}, own = ownOf(key), hu = m.home || !own.keys ? null : this._hostOwnUsage?.[m.id], away = st.away || st.error ? { at: st.awayAt || (hu && hu.fetchedAt) || 0 } : null;
    // (`left`: the program was taken off that machine and its sign-in stayed, as the page said it would: its line stays, with what it used and what runs on it, and says that the program is not there)
    const left = !info.installed && !away && !!(own.keys ? ((m.home ? accts.subscription : r[own.facts]) || {}).loggedIn : own.row && ((m.home ? this._usageCodexGlobal : r[own.facts]) || {}).email), known = !!info.installed || left || !!(st.error && hu && hu.orgEmail); if (!known) return null;
    const out = { left, in: !!info.loggedIn || left, email: '', head: [], hot: [], same: null, src: '', srcKey: '', cliKey: null, away };
    const mailOf = (a) => String((accountUsageStore(this, key) || {})[a.id]?.orgEmail || a.email || '').trim().toLowerCase();
    if (own.keys) {   // (its sign-in, or a key in its place)
      const sub = m.home ? accts.subscription || {} : r[own.facts] || (st.error ? { loggedIn: true } : {}), cliKey = m.home ? ctx.acct?.cliKey || accts.cliKey || {} : r.cliKey || {}, loginAt = this._hostLoginSeenAt?.[m.id] || 0;
      // (the address that its own reading names beats the settings file's, which goes stale after a sign-in there; not one from before the last sign-in seen: 2.188.0, 2.195.0)
      out.email = m.home ? this._usageGlobalIdent?.actualEmail || sub.email || '' : (hu?.orgEmail && (hu.fetchedAt || 0) > loginAt ? hu.orgEmail : '') || sub.email || '';
      if (hu?.orgEmail && loginAt && (hu.fetchedAt || 0) <= loginAt) out.hot.push(t('The login on this machine changed after the last identity/quota refresh — the cached account info may belong to the previous login. Press ⟳ to confirm.'));
      const helper = m.home ? info.keyHelper || info.loginMethod === 'key-helper' : r.keyHelper;
      out.sub = !!sub.loggedIn; out.in = !!(sub.loggedIn || info.loggedIn || cliKey.present || helper); out.cliKey = cliKey.present ? cliKey : null; out.byKey = !sub.loggedIn && !!(cliKey.present || helper); out.head = [out.email, sub.plan || '', !sub.loggedIn && cliKey.present ? t('API key') + (cliKey.tail ? ' …' + cliKey.tail : '') : '', helper ? 'apiKeyHelper' : ''].filter(Boolean);
      out.helper = !!helper && !!sub.loggedIn;   // (what starts on this machine's own login is billed to that key, by use: this sign-in is no start's)
      if (out.helper) out.hot.push(t('The CLI prefers a configured apiKeyHelper over the OAuth login \u2014 sessions using the machine\u2019s own login bill via the helper key. Sessions that bill a subscription account you chose bypass the helper (from their next start); to change the machine-wide default, remove apiKeyHelper from ~/.claude/settings.json.'));
      if (!out.in && m.home && info.machineLoginState === 'expired') out.ended = true;
      if (out.sub) Object.assign(out, m.home ? { src: own.here, srcKey: billingRow(key).globalUsageKey } : { src: own.there, srcKey: m.id });
    } else if (own.row) {
      const g = m.home ? this._usageCodexGlobal || {} : r[own.facts] || {}; out.sub = out.in; out.email = g.email || ''; out.head = [out.email, planWordsOf({ subscriptionType: g.plan || '' })].filter(Boolean);
      if (out.in) Object.assign(out, m.home ? { src: own.here, srcKey: billingRow(key).globalUsageKey } : { src: own.there, srcKey: m.id });   // (r19564: that machine's own Codex login is an account of its own, read as its own conversations last said it)
    } else { out.email = info.email || ''; out.head = [out.email].filter(Boolean); }
    if (out.byKey && out.cliKey && out.cliKey.tail) out.same = (accts.accounts || []).find((a) => a.type === 'api' && (a.backend || 'claude') === key && (a.tail || tailOf(a.id)) === out.cliKey.tail) || null;   // (a key that is in the list already is one line, not two)
    if (out.sub && out.email) out.same = (accts.accounts || []).find((a) => a.type === 'subscription' && !a.pooled && (a.backend || 'claude') === key && mailOf(a) === out.email.toLowerCase()) || null;
    out.unseen = !out.in && !m.home && info.loggedIn === null;   // (that machine could not say whether somebody is signed in)
    return out;
  },
  /** the machines whose own sign-in IS this account → { ownOn: [ids], words }: what runs there without a choice runs on it, and is counted on its row. ONE ACCOUNT, TWO SIGN-INS (B-ce1c): one quota, but the program's own file
   *  and the account's copy in VibeSpace are two, each ends and is renewed on its own (the owner read «= “Personal Max”» while that copy had been over for five days), so the words say «a separate sign-in» · `hot`: what is wrong with that machine's sign-in (a key helper that is billed in its place; a login that changed), for this row, which is the only one it has */
  _ownOn(ctx, key, a) {
    const its = ctx.view.filter((m) => { const o = this._ownSignIn(ctx, key, m); return o && o.in && o.same && o.same.id === a.id; }); return { ownOn: its.map((m) => m.id), hot: its.flatMap((m) => this._ownSignIn(ctx, key, m).hot.map((w) => `<span class="acct-warn">${escHtml(ctx.many ? `${m.name}: ${w}` : w)}</span>`)).join(''), words: its.length ? (a.type === 'api' ? t('{names}: runs on this key', { names: its.map((m) => m.name).join(' / ') }) : t('{names}: signed in as this one too, a separate sign-in', { names: its.map((m) => m.name).join(' / ') })) : '' };
  },
  /** WHAT A NEW CONVERSATION STARTS ON where nobody picks an account → { def: the starred one, one: the one machine on this page or null, runs: the default can start there, own: else that machine's own sign-in, or null } (src/resume-account.js defaultOnHost: the same choice) */
  _startsWith(ctx, key) {
    const accts = this._accounts || {}, def = (accts.accounts || []).find((a) => a.id === accts[billingRow(key).defaultIdField]) || null, m = ctx.view.length === 1 ? ctx.view[0] : null; if (!m) return { def, one: null, runs: !!def, own: null };
    const how = def && (((ctx.factsOf(m).accounts || {}).verdicts || {})[def.id] || {}).how, runs = !!def && (!!m.home || def.type === 'api' || (ownOf(key).startsBy || []).includes(how)), own = runs ? null : this._ownSignIn(ctx, key, m);
    return { def, one: m, runs, own: own && own.in && !own.left && !own.helper ? own : null, helper: !!own && !!own.helper };   // (`helper`: something starts there, on a key and not on this sign-in: no star says that it is this one)
  },
  /** the words of a star that is nobody's choice */
  _hereWords(s) { return s.def ? t('New conversations on {host} start on this one: “{name}” cannot run there', { host: s.one.name, name: s.def.name }) : t('New conversations on {host} start on this one, as that machine is signed in', { host: s.one.name }); },
  /** who chose what new conversations of `key` start on, and when (null: nobody ever did) */
  _whoChose(key) { return ((this._accounts || {}).defaultsSetBy || {})[billingRow(key).defaultIdField] || null; },
  /** the star of one row */
  _starOf(ctx, key, a, { where = null } = {}) {
    if (poolIsEmpty(a)) return '';   // (nobody is in it yet: nothing could start on it)
    const s = ctx.starts ||= this._startsWith(ctx, key), isDef = !!s.def && s.def.id === a.id; if ((s.one && isDef && !s.runs) || (!isDef && where && where.none)) return '';
    if (!isDef && s.own && s.own.same && s.own.same.id === a.id) return starHere(this._hereWords(s));
    return starHtml(isDef, a.name || a.email || '', !ctx.many ? '' : where ? where.short || where.words : s.one || ctx.machines.filter((m) => ((ctx.factsOf(m).status || {})[key] || {}).installed).length < 2 ? '' : t('on every machine'), this._whoChose(key));
  },
  /** …the same choice in words, first in a row's «…» (a narrow page draws the filled star alone) */
  _starItems(row) { const b = row.querySelector('button.acct-def'); return b ? [{ label: b.classList.contains('on') ? t('No default account any more') : t('Start new conversations on it'), title: b.title, action: () => b.click() }] : []; },
  /** THE MACHINES' OWN SIGN-INS THAT ARE NO ACCOUNT OF THE LIST → [{ a, html, facts }] for _placeRows: accounts like the others, by their address. One that is in the list needs no second row (`_ownOn`), and where nobody is signed in there is none */
  _ownRows(ctx, key) {
    const id = ownOf(key).row || '__home_global__', out = [], s = ctx.starts ||= this._startsWith(ctx, key);
    for (const m of ctx.view) {
      const o = this._ownSignIn(ctx, key, m); if (!o || !o.in || o.same) continue;
      const byKey = !!o.byKey, maps = { rateLimit: this._rateLimit, estimates: this._usageEstimates, hostOwn: this._hostOwnUsage, codex: this._codexAccountUsage }, snap = o.src ? rosterUsageSnapshot({ usageSrc: o.src, usageKey: o.srcKey }, maps) : null, u = snap && snap.u, est = snap && snap.est;   // (by the very stamp that the poll repaints it from)
      const cell = byKey ? '' : (u && this._acctUsageHtml(u, est, null, snap.backend)) || noRings(o.src ? t('no reading yet — confirms when a session uses it') : t('No usage reading'));
      const canReset = m.home && !!o.src && resetCreditCapable(key), name = o.email || (o.byKey ? m.name : o.head[0]) || m.name, whose = o.byKey ? t('the key that {program} uses on {host}', { program: getBackendMeta(key).label, host: m.name }) : ctx.many ? t('{names}: signed in as this one', { names: m.name }) : t('signed in by {program} itself', { program: getBackendMeta(key).label }), gone = o.away ? [t('offline'), o.away.at ? t('read {when}', { when: ago(o.away.at) }) : ''].filter(Boolean).join(' · ') : '';
      const words = `${o.src ? creditsSlotHtml(u) : ''}${canReset ? `<span class="acct-reset-slot" data-reset-src="${o.src}" data-reset-key="${o.srcKey}">${resetChipHtml(rosterResetOffer(u, { capable: true }), { key: o.srcKey })}</span>` : ''}${o.hot.map((w) => `<span class="acct-warn">${escHtml(w)}</span>`).join('')}`;
      out.push({ a: { id, machine: m.id, own: true, name, key: byKey }, facts: { own: o, m, head: o.head, also: [gone, o.left ? t('{program} is not on {host} now', { program: getBackendMeta(key).label, host: m.name }) : '', byKey ? t('paid by use') : ''].filter(Boolean), where: ctx.many && !ctx.chosen ? { names: m.name, words: whose } : null, snap: () => (u ? { u, est } : null) },
        html: rowHtml({ id, cls: 'acct-own-row' + (o.away ? ' is-away' : ''), data: ` data-machine="${escHtml(m.id)}"`, kind: byKey ? t('API key') : t('Subscription'), name, tip: [...new Set([name, ...o.head, whose])].join(' · '), after: o.away ? `<i class="mach-dot is-off" role="img" title="${escHtml(`${m.name}: ${gone}`)}" aria-label="${escHtml(`${m.name}: ${gone}`)}"></i>` : '', convs: convsHtml(id), words, cell, cellAttrs: cell && o.src ? ` data-usage-src="${o.src}" data-usage-key="${escHtml(o.srcKey)}"` : '', star: s.one && s.own ? starHere(this._hereWords(s)) : '', menu: moreHtml(name) }) });
    }
    return out;
  },
  /** signing a program in on a machine: in a terminal there. It replaces the login that stands there, so that is asked first, and a key found beside it is kept. Where nobody can see from here whether one stands there (`unseen`) it is asked too */
  async _ownLogin(ctx, key, m, o) {
    const b = ctx.backends.find((x) => x.key === key), hasKey = o.cliKey && !hostKeyImported(this._accounts?.accounts || [], o.cliKey) && !o.cliKey.imported;
    if (o.in && !(await showConfirmDialog({ title: t('Switch {host}’s own login?', { host: m.name }), confirmText: t('Open login terminal'),
      message: t('This opens the sign-in of {program} on {host} and REPLACES the login that stands there. The accounts of the list are untouched: to add one, press the plus.', { program: b.label, host: m.name }) + (hasKey ? ' ' + t('The Console API key currently on it will be imported into VibeSpace first so it isn’t lost.') : '') }))) return;
    if (!o.in && o.unseen && !(await showConfirmDialog({ title: t('Sign in on {host}?', { host: m.name }), confirmText: t('Open login terminal'),
      message: t('Whether {program} is signed in on {host} cannot be seen from here. If it is, this sign-in takes the place of that one. The accounts of the list are untouched: to add one, press the plus.', { program: b.label, host: m.name }) }))) return;
    if (hasKey) await this._ownKeyImport(m);
    if (!m.home) this._watchHostLogin(m.id, m.name); else if (!o.in) this._watchOwnSignIn(key);
    ctx.runOn(m, ownOf(key).command && (o.in || !m.home) ? ownOf(key).command : b.loginCmd, { signIn: true, b });
  },
  /** the key that Claude Code bills on a machine, copied into the list */
  async _ownKeyImport(m) {
    const r = await fetchJson(m.home ? '/api/accounts/import-cli' : '/api/accounts/import-cli-host', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m.home ? {} : { hostId: m.id }) }).catch(() => null);
    if (this._agentsLooks?.[m.id]) this._agentsLooks[m.id].at = 0;   // (its key is in the list now: that machine's next look says so)
    showToast(r?.account ? t('Imported: {name}', { name: r.account.name }) : r?.error || t('Import failed'), r?.account ? {} : { type: 'error' });
  },
  /** what can be done with the sign-in that a program has by itself on a machine: the same acts for each, in the «…» of its row and of that machine */
  _ownItems(ctx, key, m, o) {
    const items = o.left ? [] : [{ label: o.in ? t('Log in again on {host}…', { host: m.name }) : t('Log in on {host}…', { host: m.name }), title: t('Opens a terminal ON {host} — this login lands on that machine, not in VibeSpace', { host: m.name }), action: () => this._ownLogin(ctx, key, m, o) }];
    if (billingRow(key).usage === 'accounts' && o.sub && !o.same && (this.settings.get('accounts.onDemandQuotaRefresh') || 'manual') !== 'off') items.push({ label: t('Refresh usage'), title: t('Confirm identity + quota of {host}’s own login (one on-demand read of its token — never scheduled)', { host: m.name }), action: async () => {
      const r = await fetchJson('/api/usage/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m.home ? { account: '__global__' } : { host: m.id }) }).catch(() => null);
      if (!r) showToast(t('Refresh failed'), { type: 'error' });
      else if (r.error) { const w = refreshAnswerWords(r, { t, name: m.name, doorWords: usageDoorWords }); showToast(w.text, { ...(w.type ? { type: w.type } : {}), duration: 6000 }); }   // 主开发 r8244 (3)
      else if (r.throttled) showToast(t('Refreshed less than a minute ago — try again shortly'), { type: 'error' });
      else { const w = refreshUnsavedWords(r, { t, name: m.name }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // read, and not saved yet (B-574d U2a)
      ctx.refresh();
    } });
    if (o.cliKey && !o.cliKey.imported && !hostKeyImported(this._accounts?.accounts || [], o.cliKey)) items.push({ label: t('Import its key'), title: t('Copy the Console key found on {host} into VibeSpace so any machine can use it', { host: m.name }), action: async () => { await this._ownKeyImport(m); ctx.refresh(); } });
    return items;
  },
  /** a press on the row of such a sign-in: its «…» */
  _ownPress(e, ctx, key, row) {
    const f = row.__facts || {}, at = e.target.closest('.acct-menu'); if (f.m && f.own && at) pageMenu(at.getBoundingClientRect(), this._ownItems(ctx, key, f.m, f.own), row);
  },
  async _renderCodexAccounts(ctx) {
    const { body, selectedHost, done, run, refresh, st } = ctx;
    let accts;
    try { accts = await this.refreshAccounts(); } catch { return; }
    const codexAccts = (accts.accounts || []).filter(a => a.backend === 'codex' && a.type !== 'provider') // a third party's row is drawn by its own section (provider-roster.js)
      .sort(rosterSort); // type-order parity with the claude roster: pool → ChatGPT login
    const hostLabel = selectedHost ? (ctx.hostLabel || t('remote host')) : null;
    const row = document.createElement('div'); row.className = 'acct-roster';
    const left = document.createElement('div'); left.style.flex = '1';
    const usageHtml = (u) => this._acctUsageHtml(u, null, null, 'codex'); // a ChatGPT limit set: the caps its reading carries (Spark among them) are drawn as read — no on-demand placeholder ring (its caps row's scopedCapsOnDemand is false, r5)
    // THE RESET SLOT (p2): the local rows of a harness that can SPEND a stored
    // credit carry it, stamped with the usage key so the 8 s poll repaints the
    // count (`_repaintRosterUsage`); empty until the count is known and > 0
    const canReset = !selectedHost && resetCreditCapable('codex');
    const resetSlot = (key) => canReset
      ? `<span class="acct-reset-slot" data-reset-src="codex" data-reset-key="${escHtml(key)}">${resetChipHtml(rosterResetOffer(this._codexAccountUsage?.[key], { capable: true }), { key })}</span>` : '';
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
      : codexAccts.filter(a => !a.pooled && ctx.racct?.verdicts?.[a.id]?.usable);   // (a pool runs on the computer VibeSpace runs on alone)
    const pools = (accts.accounts || []).filter((a) => a.backend === 'codex' && a.pooled), hues = poolHues(pools), alone = this._homeAlone(ctx);
    const rows = rosterCx.map(a => {
      const isDef = accts.defaultCodexAccountId === a.id, isPool = !!a.pooled, where = isPool ? alone.where || null : this._runsWhere(ctx, 'codex', a), star = this._starOf(ctx, 'codex', a, { where }), mine = isPool ? null : this._ownOn(ctx, 'codex', a);
      // Pools run on the computer VibeSpace runs on alone (the verdict is pool-local-only)
      if (isPool) return { a, facts: { head: [t('{n} accounts', { n: memberIdsOf(a, accts.accounts).length }), a.currentName ? t('new conversations start on {name}', { name: a.currentName }) : ''], ...alone }, html: poolRowHtml(a, { isDef, hue: hues.get(a.id), star, where: (alone.where || {}).words, kind: t('Pooled account'), words: poolWarnHtml(a, a.current ? '' : t('no target — pick a ChatGPT account in «Members & placement…»')) }) };
      const linked = subBlocked && !!cxHostEmail && cxEmailOf(a) === cxHostEmail, blocked = subBlocked && !linked, away = !a.loggedIn && !signinUnread(a), u = this._codexAccountUsage?.[a.id], read = a.loggedIn || signinUnread(a);
      return { a, facts: { head: [a.email, planWordsOf({ subscriptionType: a.subscriptionType })], also: [mine.words || (linked ? t('uses {host}’s own login', { host: hostLabel }) : '')], ownOn: mine.ownOn, where: where && where.names ? where : null, signIn: away ? t('not logged in') : '', signInNow: () => this._signInCodexAgain(a.id, a), snap: () => (this._codexAccountUsage?.[a.id] ? { u: this._codexAccountUsage[a.id] } : null) },
        html: rowHtml({ id: a.id, cls: (isDef ? 'is-default' : '') + (blocked ? ' acct-row-blocked' : ''), data: `${blocked ? ' data-blocked="1"' : ''} data-out="${signInOut(a, { local: !selectedHost }) ? 1 : 0}"`, kind: t('ChatGPT account'), name: a.name || a.email, tip: [a.name, a.email, planWordsOf({ subscriptionType: a.subscriptionType }), mine.words, where && where.short].filter(Boolean).join(' · '), note: a.note || '', more: poolMarksHtml(a, pools, accts.accounts, hues, ROSTER_ICONS), convs: convsHtml(a.id),
          words: mine.hot + (a.loggedIn ? creditsSlotHtml(u) + resetSlot(a.id) : '') + (signinUnread(a) ? `<span class="acct-warn">${factsWordsHtml(a)}</span>` : '') + loginExpiryChipHtml(a, { local: !selectedHost }), cell: read ? usageHtml(u) || unreadUsageHtml() : '', cellAttrs: read ? ` data-usage-src="codex" data-usage-key="${escHtml(a.id)}"` : '', star, menu: moreHtml(a.name || a.email) }) };
    });
    this._placeRows(left, ctx, { rows, own: this._ownRows(ctx, 'codex') });
    if (!selectedHost) this._drawKeptFolders(left, accts, 'codex', refresh);   // B-e381 (r4680): a kept sign-in folder's line, only while one is owed
    if (ctx.stale?.()) return; // a newer refresh took over mid-await
    this._addDoor(ctx, selectedHost && ctx.head?.absent ? [] : selectedHost ? [{ label: t('Log in on {host}…', { host: hostLabel }), action: () => { const m = ctx.chosen; this._ownLogin(ctx, 'codex', m, this._ownSignIn(ctx, 'codex', m) || { unseen: true }); } }] : [
      { label: t('Add ChatGPT account…'), title: t('Sign in another ChatGPT account — stored in VibeSpace (not on any one machine), switchable per session'), action: () => { done(); this._addCodexSubscription(); } },
      { label: t('Add a third-party model…'), action: () => { done(); openProviderWizard({ backend: 'codex', programs: ctx.programs, onDone: refresh }); } }, // lane lg-providers U5
      // codex pool (P2, cold-switch): same pseudo-account model as claude's — needs ≥1 logged-in ChatGPT subscription to point at
      ...(codexAccts.some((x) => x.type === 'subscription' && (x.loggedIn || signinUnread(x))) ? [{ separator: true }, { label: t('New pool of accounts…'), title: t('One account entry that internally switches between your logged-in ChatGPT accounts. Sessions pick it like any account; you (or auto-switching) choose which real account it currently uses — every switch restarts the session (Codex cannot switch hot).'), action: () => { done(); this._createPoolDialog('codex', refresh); } }] : []),
    ]);
    row.append(left);
    body.appendChild(row);
    left.onkeydown = loginChipKeys;
    left.onclick = async (e) => {
      const keyRow = e.target.closest?.('.acct-key-row');
      if (!keyRow) return;
      const id = keyRow.dataset.id;
      // THE ROSTER ENTRY POINT of the one confirm dialog (p2)
      const useBtn = e.target.closest('.acct-reset-use');
      if (useBtn) { e.stopPropagation(); if (!useBtn.disabled && useBtn.dataset.resetKey) openResetCreditDialog(this, { accountKey: useBtn.dataset.resetKey }); return; }
      if (id === '__codex_global__') { this._ownPress(e, ctx, 'codex', keyRow); return; }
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
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) }); showToast(email.trim() ? t('Saved: {email}', { email: email.trim() }) : t('Saved.')); }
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
      if (e.target.closest('.acct-def')) {
        const isDef = accts.defaultCodexAccountId === id;
        // Default is GLOBAL — starring a "this machine only" row while a host
        // is selected read as "I switched the remote's account" (2.188.0)
        if (keyRow.dataset.blocked && !isDef) {
          showToast(t('The default is global, and “{name}” can’t run on {host} — new sessions there keep using its own login.', { name: a?.name, host: escHtml(hostLabel) }) + ' ' + t('Already logged in as this account ON {host}? Then pick “CLI login @ {host}” when switching the session’s billing — that uses the host’s own login.', { host: escHtml(hostLabel) }), { type: 'error', duration: 8000 });
          return;
        }
        await this._pressDefault('codex', a || { id }, isDef, refresh, { ctx });
      } else if (e.target.closest('.acct-menu')) {
        const r = e.target.closest('.acct-menu').getBoundingClientRect();
        const items = [
          { label: t('Check this account works'), action: doTest }, // lane ui-plain-words agents-accounts-10: what «Test» tests
          this._renameItem(a, refresh),
        ];
        // pool: Switch target / Members… / Auto-switch / hot — the SAME block
        // the Anthropic roster uses (2.369.18); whatever machine is chosen: they are facts of the pool
        if (a?.pooled) items.splice(0, 1, ...this._poolMenuItems(id, a, refresh, r));
        if (!a?.pooled && !selectedHost && (a?.loggedIn || a?.signInRefused || signinUnread(a))) items.splice(1, 0, { label: t('Sign in again'), action: doSignIn });   // row B-8764: not on one that was never signed in, whose new sign-in could be matched to nobody
        else if (!a?.pooled && !selectedHost && a?.neverSignedIn) items.splice(0, 0, { label: t('Finish the sign-in…'), action: doSignIn });   // row B-6631: …and that one goes on with its first
        if (!a?.pooled && !selectedHost && a?.loggedIn) items.splice(1, 0, { label: t('Refresh usage'), title: t('Read current limits + stored reset credits from a running Codex session (its own app-server makes the call)'), action: () => this._refreshCodexQuota(null, { key: id }) });   // (the usage popup's own press, for this account)
        if (!a?.pooled && a?.loggedIn && (!a.email || a.emailDeclared)) items.push({ label: a.email ? t('edit email') : t('set email…'), action: doEmail });
        items.push(this._noteItem(a, keyRow));
        items.push({ label: t('Models…'), title: t('The model provider of this account and the models it may use'), action: () => openAccountModelsDialog({ accountId: id, name: a?.name || '', onTest: (model) => doTest(model) }) });
        if (!selectedHost) items.push(...this._intoPoolItems(a, codexAccts, refresh, r), ...this._excludeFromPoolItems(a, codexAccts, refresh)); // one click into a pool, or off it (B-ad05)
        const how = selectedHost ? ctx.racct?.verdicts?.[id]?.how : null, sent = how === 'ship' || (how === 'host-login' && allowSubRemote && this.sidebar?._hostsData?.hosts?.find((h) => h.id === selectedHost)?.transport !== 'dial');
        if (sent) items.push({ label: t('Log in on {host} as “{name}”…', { host: hostLabel, name: a?.name || '' }), action: () => { done(); this._loginOnHostAs({ hostId: selectedHost, hostLabel, id, name: a?.name || '', backend: 'codex' }); } });   // B-9f45: its own folder there, whoever it is signed in as now — only where starts there use that folder: a login that is sent, which with shipping on it is on a machine whose own login is this account too
        items.unshift(...this._starItems(keyRow));
        items.push(...this._rulesAndChecksItems('codex', { accountId: id, accountName: a?.name || '', selectedHost }));
        items.push({ separator: true }, this._removeItem(a, refresh));
        pageMenu(r, items, keyRow);
      }
    };
  },


  // ── THE ROSTER OF A HARNESS WITH ISOLATED-HOME LOGINS (lane antigravity-harness: the Antigravity CLI's Google accounts).
  // This machine only — a named account's usage cell draws the reading its last «Refresh usage» left (lane antigravity-card-fixes:
  // /api/usage homeAccounts, stamped 'home' so the 8 s poll repaints it). Its pool (B-4373 unit C, 主开发 r7362): the add
  // control where the served caps say `pool`, a pool's row by its own branch (member-bound: what it does, its members'
  // readings — boundPoolRowHtml), «Exclude from pool» on an account's ⋯. The words come from the descriptor's billing row,
  // so nothing here names the harness.
  async _renderHomeAccounts(ctx, be) {
    const { body, selectedHost, done, refresh } = ctx;
    let accts;
    try { accts = await this.refreshAccounts(); } catch { return; }
    if (ctx.stale?.() || !drawnFor(body)) return;
    const bill = billingRow(be);
    const label = getBackendMeta(be).label;
    const login = t(bill.accountLogin || bill.globalLogin); // the ACCOUNT word (antigravity: 'Google'); the machine row says globalLogin
    const list = (accts.accounts || []).filter((a) => a.backend === be && a.type !== 'provider').sort(rosterSort);   // lane lg-providers: a provider row is never an account row here
    const defId = accts[bill.defaultIdField] || null;
    const st = ctx.st?.[be] || {};
    const usageOf = (id) => { const v = onDemandUsageView(this._homeAccountUsage?.[id]); return v ? this._acctUsageHtml(v) : ''; };
    const row = document.createElement('div'); row.className = 'acct-roster';
    const left = document.createElement('div'); left.style.flex = '1';
    const pools = list.filter((a) => a.type === 'pooled'), hues = poolHues((accts.accounts || []).filter((a) => pools.includes(a)));
    // (a Google sign-in never leaves the computer it was made on: with another machine chosen its own sign-in alone stands here)
    const rows = (selectedHost ? [] : list).map((a) => {
      const isDef = defId === a.id, where = a.type === 'pooled' ? this._homeAlone(ctx).where || null : this._runsWhere(ctx, be, a), star = this._starOf(ctx, be, a, { where });
      if (a.type === 'pooled') return { a, facts: { head: [t('{n} accounts', { n: memberIdsOf(a, accts.accounts).length })], also: [t('starts each conversation on the account with the most room')], where }, html: boundPoolRowHtml(a, { isDef, login, hue: hues.get(a.id), star, where: where && where.words }) };   // B-4373 unit C: an account-bound harness's pool is member-bound (backend-caps deriveMemberBound)
      const readsNow = () => { const h = this._homeAccountUsage?.[a.id]; return doorReadsNote(h?.reads, { reading: !!(h && Array.isArray(h.limits) && h.limits.length) }); };   // the day's reads of its usage (law A3), as they stand when the «…» is pressed
      return { a, facts: { head: [a.email], also: [readsNow], where: where && where.names ? where : null, signIn: a.loggedIn || signinUnread(a) ? '' : t('not logged in'), signInNow: () => { done(); this._signInHomeAccount(be, a.id); }, snap: () => { const raw = this._homeAccountUsage?.[a.id]; return raw ? { u: raw, raw, home: true } : null; } },
        html: rowHtml({ id: a.id, cls: isDef ? 'is-default' : '', kind: t('{login} account', { login }), name: a.name || a.email, tip: [a.name, a.email].filter(Boolean).join(' · '), note: a.note || '', more: poolMarksHtml(a, pools, accts.accounts, hues, ROSTER_ICONS), convs: convsHtml(a.id), words: signinUnread(a) ? `<span class="acct-warn">${factsWordsHtml(a)}</span>` : '', cell: usageOf(a.id) || (a.loggedIn ? unreadUsageHtml() : ''), cellAttrs: ` data-usage-src="home" data-usage-key="${escHtml(a.id)}"`, star, menu: moreHtml(a.name || a.email) }) };
    });
    this._placeRows(left, ctx, { rows, own: this._ownRows(ctx, be), kept: sandboxNoteHtml(st.sandbox, label) });
    this._drawKeptFolders(left, accts, be, refresh);   // B-e381 (r4680): a kept sign-in folder's line, only while one is owed
    if (ctx.stale?.()) return;
    // B-4373 unit C (r7362): «Add pooled account…» where the SERVED caps say this harness pools (backend-caps `pool`, never its name) and one of its accounts is signed in
    if (!selectedHost) this._addDoor(ctx, [
      { label: t('Add {login} account…', { login }), title: t('Sign in another {login} account for the {cli} — stored in VibeSpace, switchable per session', { login, cli: label }), action: () => { done(); this._addHomeSubscription(be); } },
      ...(poolCapable(be) && list.some((x) => x.type === 'subscription' && (x.loggedIn || signinUnread(x))) ? [{ label: t('New pool of accounts…'), title: boundPoolLine(be) || '', action: () => { done(); this._createPoolDialog(be, refresh); } }] : []),
    ]);
    row.append(left);
    body.appendChild(row);
    left.onclick = async (e) => {
      const keyRow = e.target.closest?.('.acct-key-row');
      if (!keyRow) return;
      const id = keyRow.dataset.id;
      if (id === '__home_global__') { this._ownPress(e, ctx, be, keyRow); return; }
      const a = list.find((x) => x.id === id);
      if (e.target.closest('.acct-def')) { await this._pressDefault(be, a || { id }, defId === id, refresh, { ctx }); return; }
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
        // (a hub that failed, or cannot be reached, has said nothing of the sign-in: that is no «not signed in»)
        if (!r || r.error) { showToast(t('Could not read “{name}” — {reason}', { name: a?.name || login, reason: (r && r.error) || t('server unreachable') }), { type: 'error', duration: 8000 }); return; }
        showToast(!r?.loggedIn ? t('Still not signed in — open “Add {login} account…” to finish the login.', { login })
          : u?.ok ? t('✓ Signed in as {name} — usage read', { name }) + (u.stopped ? ' · ' + stopWords('turn-started') : '')
          : u && !u.throttled && u.code !== 'no-reading' ? t('✓ Signed in as {name} — usage not read: {reason}', { name, reason: usageNotReadReason(u) || t('server unreachable') })   // r5868 (2): the row's own words for that cause
          : t('✓ Signed in as {name}', { name }), { type: !r?.loggedIn ? 'error' : undefined });
        { const w = refreshUnsavedWords(u, { t, name }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // read, and not saved yet (B-574d U2a)
        refresh();
      };
      const r = e.target.closest('.acct-menu').getBoundingClientRect();
      // B-4373 unit C (r7362): a pool's ⋯ = the pools' ONE block (Members…; a member-bound pool draws no hot item) + Rename + Remove;
      // an account's gains «Exclude from pool “…”», as the Claude and Codex menus have it
      pageMenu(r, a?.pooled ? [
        ...this._starItems(keyRow), ...this._poolMenuItems(id, a, refresh, r),
        this._renameItem(a, refresh), this._noteItem(a, keyRow),
        { separator: true }, this._removeItem(a, refresh),
      ] : [
        ...this._starItems(keyRow), { label: t('Sign in again'), action: () => { done(); this._signInHomeAccount(be, id); } },
        { label: t('Refresh usage'), title: t('Asks {cli} once: is it signed in, and how much is left', { cli: label }), action: doRecheck },
        this._renameItem(a, refresh), this._noteItem(a, keyRow),
        ...this._intoPoolItems(a, list, refresh, r), ...this._excludeFromPoolItems(a, list, refresh),   // one click into a pool, or off it (B-ad05)
        { separator: true }, this._removeItem(a, refresh),
      ], keyRow);
    };
  },


  /** B-3d6a: Manage agents opened FOR a machine (the «not found» dialog's door): that machine is chosen, so the page shows its programs and its sign-ins; none ⇒ the page over all machines. */
  _showAgentsFor(hostId = null, opts = {}) {
    try { localStorage.setItem('vibespace.agentsTab', 'accounts'); localStorage.setItem('vibespace.agentsMachine', hostId ? String(hostId) : 'all'); } catch { /* the page as it was left */ }
    // its read: the rail's Agents panel ALREADY showing is not redrawn by the open below — repaint it so that machine stands chosen
    const shown = !opts.container && !opts.forceModal && !this.isMobile && !!this.sidebar?._railEl && this.sidebar?._activeTab === 'agents';
    const r = this._showAgentsDialog(opts);
    if (shown) { try { this._agentsRefreshHook?.(); } catch { } }
    return r;
  },
  /** (.468) Manage agents AT one account's row: where an item of For you about that account goes (src/foryou-actions.js, the door `account`) */
  openAccountRow(id) { this._agentsFocusAccount = id ? String(id) : null; return this._showAgentsFor(); },
  /** WHAT ANOTHER MACHINE SAID OF ITS SIGN-INS, for every place that asks (B-f531: the hub's verdicts, never a comparison of the page's): the billing switcher and New Session read the same store */
  _takeHostFacts(hostId, racct) {
    sayHostFoldUnjudged(hostId, racct);   // B-360d: the host's fold could not compare these rows — said
    if (!racct || racct.error || racct.kept || racct.away) return;   // the machine answered NOW: a reply that carries an error says nothing of it, and is no reading; one kept from an earlier look (row B-0577: held back; or it does not answer now) is none either, and is stamped nowhere as read just now
    if (this._hostAcctWarmErr) delete this._hostAcctWarmErr[hostId];   // the mark of an ask that failed before ends with it (New Session: such a row holds no press)
    this._hostSubsKnown = { ...(this._hostSubsKnown || {}), [hostId]: racct.hostSubs || [] };
    // the FRESH machine-login identity shared with the switcher's cache (2.240.1, userN's «左右状态不一致»: one fact, one store, freshest write wins)
    this._hostOwnEmailKnown = { ...(this._hostOwnEmailKnown || {}), [hostId]: String(racct.subscription?.email || this._hostOwnUsage?.[hostId]?.orgEmail || '').trim().toLowerCase() };
    this._hostAcctWarmAt = { ...(this._hostAcctWarmAt || {}), [hostId]: Date.now() };
    this._hostAcctWarmState = { ...(this._hostAcctWarmState || {}), [hostId]: 'done' };
    if (racct.verdicts) this._hostVerdicts = { ...(this._hostVerdicts || {}), [hostId]: racct.verdicts };
    if (racct.ownLogins) delete this._hostUnheard?.[hostId], this._hostOwnLogins = { ...(this._hostOwnLogins || {}), [hostId]: racct.ownLogins };   // whose its own login is (B-a69b)
    for (const v of this.sessions?.values?.() || []) { try { v?._reaskAccount?.(hostId); } catch { } }   // …a resume bar standing over a conversation of that machine is drawn on it
  },
  /** A PHONE SHOWS ONE THING AT A TIME: where the page made room for a terminal, it comes back once that terminal is closed (asked at every change of the windows) */
  _agentsComeBack() {
    const left = this._agentsLeft, wins = this.wm?.windows; if (!left || !left.had || !wins) return;
    if (!left.sid) { left.sid = [...wins].find(([id, w]) => !left.had.has(id) && w.type === 'terminal')?.[0] || null; return; }
    if (!wins.has(left.sid)) { left.had = null; this._showAgentsDialog({ opener: 'system' }); }
  },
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
    const { body, close } = shell;
    // THE PAGE STAYS where what a press opens stands beside it: a window of its own, or the side panel. A phone shows one thing at a time: there it makes room, and is opened again where it was left
    const sheet = () => !container && (!!this.isMobile || !!shell.overlay?.classList.contains('form-sheet')), done = () => { if (!sheet()) return; this._agentsLeft = { at: Date.now(), top: body.scrollTop }; close(); };
    this._agentsYield = (terminal = false) => { if (body.isConnected) done(); if (terminal && this._agentsLeft) Object.assign(this._agentsLeft, { had: new Set(this.wm?.windows?.keys?.() || []), sid: null }); };
    wordsOnHold(body, { touch: () => !!this.isTouch || matchMedia('(pointer: coarse)').matches, signal: surface.signal });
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
      // Antigravity CLI (lane antigravity-harness): its named accounts are this machine's only (a login never leaves it); the program itself stands
      // on every machine that has it (row B-6631). The machine login = agy's own sign-in in its TUI (a link + a pasted code); `agy update` is its
      // own updater (it also updates itself in the background); the installer is Google's documented one (user-local).
      { key: 'antigravity', label: 'Antigravity CLI', cliName: 'agy', localOnly: true, homeRoster: true, loginCmd: 'agy', installCmd: 'curl -fsSL https://antigravity.google/cli/install.sh | bash' },
      // OpenCode (row B-6631), on every machine that has it. What installs it, its vendor's page and its own sign-in command come with its row from the hub (src/server/harness-setup.js), the
      // words of its states from own-program-row.js. `ownSignIns`: it keeps its sign-ins itself, so no roster stands under it and nothing says «not logged in»
      { key: 'opencode', label: 'OpenCode', cliName: 'opencode', ownSignIns: true, localOnly: true },
    ];
    // Reentrancy guard: a refresh mid-fill starts a NEW pass whose
    // innerHTML='' wipes the old one's partial rows — but the OLD fills
    // resume after their next await and would keep appending. Generation
    // ticket; stale runs stop at every await/append point.
    let refreshGen = 0, drawnTab = '';
    const order = { at: Date.now(), views: {} };   // the places of the accounts, for as long as this page is open (program-cards.js settleRows)
    const place = placeKeeper(body, { word: () => t('Checking…'), scale: uiScale }); surface.signal.addEventListener('abort', place.stop, { once: true });
    let renderCtl = null;
    surface.signal.addEventListener('abort', () => renderCtl?.abort(), { once: true });
    const hand = { down: 0 };   // (since when a finger, or the pointer's button, is down on this page: 0 = none)
    body.addEventListener('pointerdown', () => { hand.down = Date.now(); }, { capture: true, signal: surface.signal }); for (const k of ['pointerup', 'pointercancel']) window.addEventListener(k, () => { setTimeout(() => { hand.down = 0; }); }, { capture: true, signal: surface.signal });   // (the click of it comes in the same step as its end)
    const refresh = (o = {}) => { this._agentsRefreshHook?.(o); };

    // ── WHAT EACH MACHINE SAYS OF ITSELF (row B-6631): the programs there, whose sign-ins, VibeSpace's own tools. The one VibeSpace runs on is asked by the same three questions as the others and is one of
    // the list. A look is kept for a minute; «Re-check», an act on that machine and a sign-in that ended there look anew. What the last look read stays drawn where this one is refused (row B-0577).
    // THE LAST LOOK OF ALL IS THE HUB'S (src/server/machine-looks.js): a page that has none of a machine asks for it first, and draws it as what it is, an old one (`old`), while the machine is asked.
    const looks = (this._agentsLooks ||= {}), factsOf = (m) => (looks[m.id] || {}).facts || {}, LOOK_KEEP_MS = 60e3;
    const lookAt = (m, { anew = false, byItself = false } = {}) => {
      const at = looks[m.id] ||= { facts: {}, read: {}, at: 0, busy: null }, was = JSON.stringify(at.facts); if (at.busy) { at.asked ||= !byItself; return at.busy; }
      if (!m.home && !anew && Date.now() - at.at < LOOK_KEEP_MS) return Promise.resolve(false);
      at.at = -1; at.asked = false;   // (on its way; whatever is done on that machine meanwhile writes 0 here, as at any other time)
      const get = (url, how) => fetchJson(url, how).then((r) => r || { error: t('server unreachable') }, (e) => ({ error: e?.message || t('server unreachable'), code: e?.code })), id = encodeURIComponent(m.id);   // (each of them says who asks: `byItself`, row B-0577)
      const take = (what, r) => {
        const refused = byItself && refusedByName(r), { old, ...had } = at.facts[what] || (r.last && r.last.facts ? (at.read[what] = r.last.at, r.last.facts) : { error: true });
        if (refused && !had.error) { at.facts[what] = { ...had, kept: at.read[what] }; return; }
        if (r.error && !refused && !had.error) { at.facts[what] = { ...had, away: r.error, awayAt: at.read[what] }; return; }   // (it does not answer now: what it said last stays, and is said to be old)
        at.facts[what] = refused ? { ...r, unasked: true } : r; if (!r.error) at.read[what] = Date.now();
      };
      const shell = !!at.shell; at.shell = false; const recheck = m.home && !!this._cliRecheckDue; if (recheck) this._cliRecheckDue = false;   // a person's Install / Re-check asked for a fresh look at this machine's CLIs (cliCmds.check's `force`)
      const asks = m.home ? [get(`/api/backend-status${recheck ? '?recheck=1' : ''}`, { byItself }).then(async (r) => { take('status', r); const copies = {}; await Promise.all(BACKENDS.filter((b) => (r[b.key] || {}).installed).map(async (b) => { const c = await readCopies(b.key); if (c) copies[b.key] = c; })); at.facts.copies = copies; }), get('/api/agent-hooks', { byItself }).then((r) => take('hooks', r)), get('/api/cli-update', { byItself }).then((r) => take('door', r)), get('/api/backend-status?only=installs', { byItself }).then((r) => take('installs', r))]
        : [get(`/api/hosts/${id}/backend-status${shell ? '?recheck=1' : ''}`, { byItself }).then((r) => take('status', r)), get(`/api/hosts/${id}/accounts-status`, { byItself }).then((r) => withHostKeyTail(m.id, r)).then((r) => { take('accounts', r || {}); this._takeHostFacts(m.id, at.facts.accounts); }), get(`/api/hosts/${id}/agent-tools`, { byItself }).then((r) => take('tools', r))];
      // AN ACT THAT ENDED WHILE THIS LOOK WAS ON ITS WAY MADE IT OLD: it began before that, and may show the program that is gone by now. One more is made, and whoever waits for this one waits for that one
      at.busy = Promise.allSettled(asks).then(() => { const old = at.at === 0 || (m.home && !!this._cliRecheckDue), moved = JSON.stringify(at.facts) !== was, asked = at.asked; at.busy = null; at.at = old ? 0 : Date.now(); return old ? lookAt(m, { byItself: byItself && !asked }).then((x) => x || moved) : moved; });
      return at.busy;
    };
    /** …and before the first of them, what the hub kept of the last one: one answer for all of them, from its memory (`old`: since when) */
    const seed = (list) => { const first = list.filter((m) => !m.home && !(looks[m.id] || {}).seeded); if (!first.length) return; for (const m of first) (looks[m.id] ||= { facts: {}, read: {}, at: 0, busy: null }).seeded = true;
      fetchJson('/api/hosts/looks', { byItself: true }).catch(() => null).then((r) => { for (const m of first) for (const [what, l] of Object.entries(((r && r.machines) || {})[m.id] || {})) { const at = looks[m.id]; if (at.facts[what] || !Number(l.at)) continue; at.facts[what] = { ...l.facts, old: l.at }; at.read[what] = l.at; } }); };
    /** its next look is a new one, and its shell is asked now, never what was kept: a person asks */
    const askAnew = (m) => { if (looks[m.id]) Object.assign(looks[m.id], { at: 0, shell: true }); if (m.home) this._cliRecheckDue = true; };
    /** something was done on that machine */
    const lookAgain = (m) => { askAnew(m); refresh(); };
    const absCmd = (b, cmd) => {   // helper terminals are LOGIN shells — /etc/profile resets PATH, and a computer without ~/.local/bin in ~/.profile made a bare `claude update` die «command not found» (him188): here a command that starts with the CLI's name uses the path the hub found
      const path = ((factsOf({ id: '' }).status || {})[b.key] || {}).cmdPath, name = b.cliName || b.key; return path && (cmd === name || cmd.startsWith(name + ' ')) ? `"${path}"` + cmd.slice(name.length) : cmd;
    };
    /** a command in a terminal window of that machine (`signIn`: a login terminal, not a session row: lane door-day-one-landing) */
    const runOn = (m, cmd, { signIn = false, purpose, b = null } = {}) => {
      this._agentsYield(true); const o = { ...(m.home ? {} : { hostId: m.id }), initialCommand: m.home && b && cmd ? absCmd(b, cmd) : cmd, ...(purpose ? { purpose } : {}) };
      if (signIn) this.openSignInTerminal(undefined, { ...o, name: cmd.split(' --')[0] }); else this.openShellTerminal(undefined, o);   // (called by its command, «opencode auth login»: a reader read the path of the program as a failure)
    };

    /** THE TERMINAL THAT PUTS A PROGRAM ON A MACHINE RIGHT NOW (it carries its mark, `install:<program>`: day-one.js), whatever page began it → { sid, name, cwd, runs: true | false: it is over | null: nobody can tell } | null */
    const installOn = (b, m, info = {}) => {
      const s = (this.sidebar?._webuiSessions || []).filter((x) => x && installOf(x.purpose) === b.key && (x.host || '') === m.id).pop(); if (!s) return null;
      const each = { ...(((factsOf(m).installs || {})[b.key] || {}).each || {}), ...((info.installing || {}).each || {}) }; return { sid: s.id, name: s.name || b.label, cwd: s.cwd || '', runs: s.id in each ? each[s.id] : null };
    };
    const showInstall = (run) => { this._agentsYield(true); this.attachSession(run.sid, run.name, run.cwd, { mode: 'terminal', backend: 'shell' }); };
    const stopInstall = async (b, run) => { document.querySelectorAll('.prog-pop').forEach((x) => x.remove()); if (!(await showConfirmDialog({ ...stopInstallWords(b.label, run.runs === true) }))) return; this.endConversation(run.sid, undefined, { endTree: true }); for (const [wid, term] of [...(this.sessions || [])]) { const w = term && term.sessionId === run.sid && this.wm.windows.get(wid); if (w) { w._closeEnds = () => false; this.wm.closeWindow(wid); } } };   // (its window too, as the press says: it stood there, frozen at «61/214»)
    /** its two presses: look at it, stop it */
    const runActs = (b, run) => [{ icon: UI_ICONS.terminal, word: t('Show the terminal'), tip: t('Show the terminal'), act: () => showInstall(run) }, { icon: STOP_ICON, word: t('Stop'), tip: t('Stop the install'), act: () => stopInstall(b, run) }];

    /** the newest version of a program that is known: of all machines, and of the other copies on this one */
    const newestOf = (b, machines) => { const its = (factsOf({ id: '' }).copies || {})[b.key] || {}; return [...machines.map((m) => versionOf((factsOf(m).status || {})[b.key])), (its.newer || {}).version, ...(its.copies || []).map((c) => c.version)].filter(Boolean).sort(versionCmp).pop() || ''; };
    // ── THE ACTS OF ONE PROGRAM ON ONE MACHINE: the popover of all machines and the head of the one that is chosen draw the same icons, and the same «…» holds the rest ──
    const actsOf = (b, m, newest) => {
      const st = factsOf(m).status || {}, info = st[b.key] || {}, own = b.ownSignIns ? ownProgramView(info, { cli: b.label }) : null, on = { program: b.label, host: m.name }, ver = versionOf(info), out = { install: null, page: null, run: null, update: null, signIn: null, copies: null, hook: null, info, own, ver, newer: '', away: st.error || st.away ? t('unreachable') : '' };
      if (out.away) return out;
      if (!info.installed) { out.run = installOn(b, m, info); if (out.run && out.run.runs !== false) return out; }
      // NOT KNOWN IS NOT «NOT INSTALLED»: that machine's shell gave no answer (and none was ever heard), so nothing is offered to be installed over what may stand there
      if (!info.installed && !own && (info.installed === undefined || info.answer === 'unanswered')) { out.unsure = t('not known whether it is installed: “Re-check the programs” asks that machine’s login shell'); return out; }
      if (info.seenAt) out.seen = t('seen {when}: “Re-check the programs” asks that machine’s login shell again', { when: ago(info.seenAt) });
      const cmd = b.installCmd || (info.setup || {}).install;
      if (!info.installed && cmd && (!own || own.state === 'absent' || own.state === 'not-found')) out.install = { icon: UI_ICONS.download, word: tc('head', 'Install'), tip: t('Install {program} on {host}', on), act: () => { if (m.home) this._cliRecheckDue = true; else if (looks[m.id]) looks[m.id].at = 0; runOn(m, cmd, { purpose: installPurpose(b.key) }); this._watchProgram({ hostId: m.id, host: m.name, program: b.key, label: b.label }); } };   // (the next look is a person's: the shell is asked now, never the read-time bound's last answer)
      else if (!info.installed && own && own.state === 'absent' && (info.setup || {}).page) out.page = { icon: UI_ICONS.download, word: t('How to install'), tip: t('How to install {program}: opens the page of its vendor', on), act: () => { try { window.open(info.setup.page, '_blank', 'noopener'); } catch { } } };   // (no install line of its own yet: the same arrow leads to its maker's)
      if (!info.installed) return out;
      const mine = own ? null : this._ownSignIn({ factsOf }, b.key, m); out.mine = mine;
      if (mine && !mine.in && !mine.unseen) out.signIn = { icon: UI_ICONS.signIn, word: t('Sign in'), tone: 'warn', tip: t('{what}: sign in', { what: t('{program} is not signed in on {host}, and no account can start there', on) }), act: () => this._ownLogin({ backends: BACKENDS, runOn }, b.key, m, mine) };
      const c = m.home ? (factsOf(m).copies || {})[b.key] : null; if (c && c.copies.length > 1) out.copies = c; out.newerCopy = c ? cliNewerCopyWords(c, { cli: b.label }) : null;   // (said for a program whose list of copies is empty, too: one with an installer of its own)
      out.newer = newest && ver && versionCmp(ver, newest) < 0 ? newest : '';
      if (!(own && !own.update)) { const u = updateOf(b, m); out.update = { icon: u.busy ? UI_ICONS.refresh : UI_ICONS.update, word: t('Update'), tone: 'new', tip: out.newer ? t('Update {program} on {host}: {v} is known', { ...on, v: out.newer }) : t('Update {program} on {host}', on), ...u }; }
      out.hook = hookOf(b, m);
      if (m.home || st.acts) out.remove = { label: t('Remove it from {host}…', { host: m.name }), title: t('Takes {program} off {host}; its conversations, settings and sign-ins stay', on), action: () => takeOff(b, m) };
      return out;
    };
    /** A PROGRAM TAKEN OFF A MACHINE (row B-6631): the hub, or that machine's own agent, says first what goes; the question names it, and the press takes that alone */
    const takeOff = async (b, m) => {
      document.querySelectorAll('.prog-pop').forEach((x) => x.remove()); const on = { program: b.label, host: m.name }, at = { backend: b.key, ...(m.home ? {} : { host: m.id }) }, r = await askHub('/api/cli-remove/read', at);
      if (!r.ok) { showToast(cliRemoveWords(r, { cli: b.label, host: m.name }), { type: 'error', duration: 15000, ...oldAgent(r, m) }); return; }
      const live = (this.sidebar?._webuiSessions || []).filter((s) => s && s.backend === b.key && (s.host || '') === m.id).length;
      if (!(await showConfirmDialog({ title: t('Remove {program} from {host}?', on), confirmText: t('Remove'), danger: true, items: r.takes, message: [t('This is deleted there. The conversations, the settings and the sign-ins stay.'), live === 1 ? t('One conversation runs on it there now and may stop.') : live ? t('{n} conversations run on it there now and may stop.', { n: live }) : ''] }))) return;
      const a = await askHub('/api/cli-remove', { ...at, from: r.from }); if (!a.started) showToast(cliRemoveWords(a, { cli: b.label, host: m.name }), { type: 'error', duration: 15000, ...oldAgent(a, m) }); lookAgain(m);
    };
    /** the checks of that program that are not offered: one quiet line, its reasons where the pointer rests and by a press */
    const notOffered = (key, at) => { const its = this._rulesAndChecksItems(key).filter((x) => x.off != null); return its.length ? [{ label: its.length === 1 ? t('1 check is not offered') : t('{n} checks are not offered', { n: its.length }), style: 'color: var(--text-dim)', title: its.map((x) => `${x.label}: ${x.off}`).join('\n'), action: () => pageMenu(at, [{ captionHtml: its.map((x) => `<span class="row-head-line">${escHtml(`${x.label}: ${x.off}`)}</span>`).join('') }]) }] : []; };
    /** …and the rest of them, in words: where it is, who is signed in, its copies, VibeSpace's own tools → { head: [html lines], items } */
    const thereOf = (b, x, at, own = []) => {
      const m = x.m, i = x.info || {}, o = x.mine, w = m.home ? cliWhereWords(i) : remoteCliWhereWords(((factsOf(m).status || {}).cliWhere || {})[b.key], m.name), who = o && o.in ? (o.same ? [o.same.name, ...o.head].join(' · ') : o.head.join(' · ')) || m.name : '';
      const rows = x.copies ? x.copies.copies.map((c) => `<span class="row-head-line row-head-copy">${c.shell ? UI_ICONS.check : '<i></i>'}<b>${escHtml(c.version || '?')}</b><span title="${escHtml(c.pkgDir || '')}"><bdi dir="ltr">${escHtml(c.pkgDir || c.folder || '')}</bdi></span></span>`) : [];
      const ctx = { backends: BACKENDS, runOn, refresh }, items = [...(x.update ? [{ label: x.newer ? t('Update to {version}', { version: x.newer }) : t('Update if there is a newer one'), title: x.update.tip, leaves: !m.home, action: () => x.update.act(at) }] : []), ...(o ? this._ownItems(ctx, b.key, m, o).map((i) => ({ ...i, leaves: true })) : []), ...own.filter((a) => a.act !== 'install').map((a) => ({ ...a, leaves: true })),
        ...(x.copies && x.copies.copies.length ? [{ copies: true, label: t('Copies of {cli}…', { cli: b.label }), title: t('{n} copies of {cli} on this machine', { n: x.copies.copies.length, cli: b.label }), action: () => { const pop = createPopover(at, 'copies-pop prog-pop'), el = copiesEl(x.copies, b, () => lookAgain(m)); if (el && !pop._closedByAnchor) pop.append(el); } }] : []),
        ...(x.hook ? [{ label: t('VibeSpace integration…'), action: () => x.hook.act(at) }] : []), ...(x.remove ? [{ separator: true }, { ...x.remove, leaves: true }] : [])];
      return { head: [w && w.text ? `<span class="row-head-line">${escHtml(w.text)}</span>` : '', ...rows, x.newerCopy ? `<span class="row-head-line">${escHtml(x.newerCopy)}</span>` : '', i.installed && o ? `<span class="row-head-line">${escHtml(who ? t('signed in as {who}', { who }) : i.loggedIn === null && !m.home ? t('whether it is signed in cannot be seen here') : t('not logged in'))}</span>` : '', x.hook && x.hook.tone ? `<span class="row-head-line"><span class="is-hot">${escHtml(x.hook.tip)}</span></span>` : ''].filter(Boolean), items };
    };
    // 主开发 r5800 / r5855 (THE CLI LOCATION LAW, applied to an update): on the computer VibeSpace runs on, the hub's door updates THE COPY THE PERSON'S SHELL RUNS — its folder's npm, into that folder or the one
    // that npm names (row B-e243; or the npm the shell resolves, that copy's prefix named), or the CLI's own updater — and reads the version again: the press answers at once, the outcome comes by the hub's push
    // (every open page: _cliUpdateDone), never the package manager's own words; a page opened mid-run sees it turn. On another machine a CLI with its own updater is updated there AS AT THE RELEASE (that updater
    // typed into that machine's login-shell terminal: its shell updates its own copy); one with none types nothing, says why, and gives the recipe.
    /** the way out of «that machine's agent is too old for it»: its own door, on the words that say so */
    const oldAgent = (r, m) => (r && isAgentOld(r.code) ? { action: agentUpdateAction(m.id) } : {});
    const askHub = async (url, body) => { try { return await fetchJson(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined) || { error: t('server unreachable') }; } catch (e) { return { error: String((e && e.message) || e) }; } };
    const updateOf = (b, m) => {
      const door = factsOf({ id: '' }).door || {}, ownUpdate = (door.own || {})[b.key] || null;
      const there = (door.hosts || {})[m.id];   // row B-6631: that machine's own agent updates the copy its shell runs, as the hub's door does here; one that cannot yet (`acts`) keeps the terminal
      if (!m.home && (factsOf(m).status || {}).acts) return { busy: !!there && there.running.includes(b.key), act: async (btn) => {
        if (btn.classList.contains('is-busy')) return; btn.classList.add('is-busy'); const r = await askHub('/api/cli-update', { backend: b.key, host: m.id });
        showToast(cliUpdateWords(r && r.started ? { code: 'started' } : r, { cli: b.label, host: m.name }), { duration: r && r.started ? 8000 : 15000, ...oldAgent(r, m) }); if (r && r.started) refresh(); else lookAgain(m);
      } };
      if (!m.home) return { act: () => { if (looks[m.id]) looks[m.id].at = 0; if (ownUpdate) { const was = versionOf((factsOf(m).status || {})[b.key]); runOn(m, `${b.cliName || b.key} ${ownUpdate.join(' ')}`, { purpose: installPurpose(b.key) }); if (was) this._watchProgram({ hostId: m.id, host: m.name, program: b.key, label: b.label, was }); } else { showToast(cliUpdateWords({ code: 'remote', command: b.installCmd }, { cli: b.label, host: m.name }), { duration: 15000 }); runOn(m, undefined); } } };
      return { busy: (door.running || []).includes(b.key), act: async (btn) => {
        if (btn.classList.contains('is-busy')) return; btn.classList.add('is-busy');
        const press = async (confirmHold) => { try { return await fetchJson('/api/cli-update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backend: b.key, ...(confirmHold ? { confirmHold: true } : {}) }) }); } catch (e) { return { error: String((e && e.message) || e) }; } };
        let r = await press(false);
        // B-27e2: the door started nothing — the update would leave a pool with no account for new conversations while the new build is checked; the tree's own dialog says who and for how long, and its confirm is the second press
        if (r && r.code === 'would-empty-pool') {
          document.querySelectorAll('.prog-pop').forEach((x) => x.remove());   // (a question is read before it is answered: nothing lies over it)
          const w = cliHoldWords(r, { cli: b.label }), tail = document.createElement('p'); tail.className = 'dialog-hint'; tail.textContent = w.tail;   // the dialog's own hint style, no size of its own
          if (!(await showConfirmDialog({ title: w.title, message: w.message, items: w.items, extra: tail, confirmText: w.confirmText }))) { btn.classList.remove('is-busy'); return; }
          r = await press(true);
        }
        if (r && r.started) { this._cliUpdatePressed = { ...(this._cliUpdatePressed || {}), [b.key]: r.since }; showToast(cliUpdateWords({ code: 'started' }, { cli: b.label }), { duration: 8000 }); return; }
        showToast(cliUpdateWords(r, { cli: b.label }), { duration: 15000 }); lookAgain(m);
      } };
    };

    // ── VIBESPACE'S OWN TOOLS in a program on a machine (task context hook, reporting tools): installed at the server's start here, at each start of a conversation there. An icon; its state in words, the files it
    // keeps and the two acts are in the small menu it opens ──
    const integrationOf = (key) => getBackendMeta(key).integration || null;   // (agent-meta.js)
    /** the programs of the hub's own computer that have an entry of ours in their hooks file, or may have one: where a program of `here` never ran there is no folder for it, and nothing to say */
    const hooked = (m) => { const hs = factsOf(m).hooks || {}; return BACKENDS.filter((x) => { const i = integrationOf(x.key); return i && (!i.here || (!!hs[x.key] && hs[x.key].dirExists !== false)); }); };
    const hookOf = (b, m) => {
      const own = integrationOf(b.key); if (!own || (own.here && !m.home)) return null;
      const f = factsOf(m), k = b.key, label = b.label, title = t('VibeSpace integration on {host}', { host: m.name }), menu = (tone, lines, items) => ({ icon: UI_ICONS.layers, word: t('Integration'), tone: tone === 'ok' ? '' : tone, ok: tone === 'ok', tip: [title, ...lines.map((x) => (x && x.text) || x)].filter(Boolean).join(' · '), act: (btn) => showHook(btn, title, lines, items) });
      const failed = (r) => (r.unasked ? t('not looked at: this machine’s Hub automation did not let VibeSpace look by itself — press Re-check to look now') : t('Could not check the integration on {host} — {reason}', { host: m.name, reason: r.error })), off = this.settings?.get?.('agents.vibespaceIntegration') === false;
      const door = () => { const d = settingsDoor(this, 'agents.vibespaceIntegration', { label: t('Turn on…') }); return d ? [{ label: d.label, action: () => d.run() }] : []; }, managed = (cc, o, quiet = false) => cliConfigLines(cc, o).filter((l) => !quiet || l.tone !== 'ok').map((l) => l.text);   // `quiet`: something else is wrong, and what is in order is not said beside it
      if (m.home) {
        const hs = f.hooks; if (!hs) return null; if (hs.error) return menu('warn', [failed(hs)], []);
        if (hs.integrationOff) return menu('warn', [t('Disabled — its master switch is off'), t('Sessions run the pristine CLI: no hooks, no injected context, no agent tools. Turning it on restores Task Group context.')], door());   // the master switch (Settings → Integration) outranks this: the install route refuses and boot strips
        const its = hooked(m), more = its.some((x) => integrationOf(x.key).here); if (!its.includes(b)) return null;
        const st = hs[k] || {}, will = !st.installed && !st.fileExists && st.creatable && !hs.optedOut;
        if (hs.refused) return menu('warn', [refusalLine(hs.refused, { t }).text, ...managed({ ...hs.cliConfig, refused: null }, { where: m.name })], []);   // THE ROOT VERDICT (src/server-root.js): a worktree / temp server registers nothing: why, and no act that the route would refuse
        const say = st.installed ? '' : st.unread ? t('{label}: not read — {why}', { label, why: st.unread }) : st.stale ? t('{label}: needs update', { label }) : st.parseError ? t('{label}: config unreadable', { label }) : will ? t('{label}: will be created at the next start — or press Apply', { label }) : !st.fileExists && st.dirExists === false ? t('{label}: the CLI has not run on this machine', { label }) : t('{label}: not installed', { label });
        const create = will || ((hs.cliConfig && hs.cliConfig.receipts) || []).some((r) => r.harness === k && r.state === 'missing' && (r.missing || r.reason) === 'will-create'), any = its.some((x) => (hs[x.key] || {}).installed || (hs[x.key] || {}).stale);
        return menu(st.installed && !create ? 'ok' : 'warn', [say || t(own.does), ...managed({ ...hs.cliConfig, receipts: ((hs.cliConfig || {}).receipts || []).filter((r) => r.harness === k) }, { where: m.name }, !st.installed)],
          [{ label: create ? t('Apply') : st.installed ? t('Reinstall') : st.stale ? t('Update') : t('Install'), title: more ? t('For Claude Code, Codex and Antigravity on {host}', { host: m.name }) : t('For Claude Code and Codex on {host}', { host: m.name }), action: () => hookInstall(m, create) }, ...(any ? [{ label: t('Remove'), title: t("Take VibeSpace's hooks out of these programs (conversations stop receiving Task Group context)"), action: () => hookRemove(m) }] : [])]);
      }
      const rs = f.tools; if (!rs) return null; if (!rs.tools) return menu('warn', [failed(rs)], []);
      const names = Object.keys(rs.tools), here = names.filter((n) => rs.tools[n].present).length, old = names.filter((n) => rs.tools[n].present && !rs.tools[n].current).length, hook = (rs.hooks || {})[k], good = !here || (rs.node && hook !== null);   // (tools that are old, or none: each start of a conversation there lays the new ones, so nobody has to do anything)
      const free = Number(rs.keptOff) || 0, lines = [off ? t('Disabled — its master switch is off') : '', free ? { text: t('Kept off this computer since {when}: conversations there start without VibeSpace’s tools', { when: when(free, { words: true }) }), who: whoSetHtml(rs.keptOffBy || null, t('Kept off this computer')) } : '', !here ? t('tools: not installed') : here < names.length || old ? t('tools: {n}/{total} present, {stale} outdated', { n: here, total: names.length, stale: old }) : t('{n} tools current', { n: here }), hook ? '' : hook === null ? `${label} ${t('hook')}: ${t('not known — its hook file could not be read')}` : `${label} ${t('hook')}: ${t('not registered')}`, rs.node ? '' : t('node missing on the host — agent tools cannot run'), rs.keeperSessions ? t('{n} keeper session file(s)', { n: rs.keeperSessions }) : '', ...managed({ receipts: (rs.cliConfig || []).filter((r) => r.harness === k), refused: rs.refused || null }, { where: m.name, remote: true })].filter(Boolean);
      return menu(good || off || free ? 'ok' : 'warn', [...(free && !here ? lines.slice(0, off ? 2 : 1) : lines), m.transport === 'dial' && !off && !free ? t('managed automatically — each session spawn refreshes the tools') : ''].filter(Boolean), [...(off ? door() : [{ label: here ? t('Reinstall') : t('Install'), title: free ? t('Puts them on this computer, and conversations there bring them up to date again') : t('Creating a remote session re-installs them automatically.'), action: () => hookInstall(m) }]), ...(here ? [{ label: t('Remove'), title: t('Unregisters the hook from the host\'s CLIs and deletes the tools. A future remote session on this host re-installs them.'), action: () => hookRemove(m) }] : [])]);
    };
    /** the same for a machine as a whole, for its own «…» (two readers of two looked there first): one line, what is wrong before what is in order; its acts are for both programs anyway → [one] | [] */
    const toolsOf = (m) => { const its = BACKENDS.filter((b) => ((factsOf(m).status || {})[b.key] || {}).installed).map((b) => hookOf(b, m)).filter(Boolean); return its.length ? [its.find((x) => x.tone) || its[0]] : []; };
    const cliConfigLines = (cc, { where, remote = false }) => (cc ? cliConfigChipLines(cc, { where, remote }) : []);
    const showHook = (btn, title, lines, items) => { const r = btn.getBoundingClientRect(); besideButton(showContextMenu(r.left, r.bottom + 4, [{ captionHtml: [title, ...lines].map((x) => `<span class="row-head-line">${escHtml((x && x.text) || x)}${(x && x.who) || ''}</span>`).join('') }, ...(items.length ? [{ separator: true }, ...items] : [])], 'context-menu', { extraClass: 'row-more-menu row-head-menu' }), r); for (const m of document.querySelectorAll('.row-head-menu')) wireWhoSet(m); };
    const hookInstall = async (m, create = false) => {
      const bad = (w) => showToast(w, { type: 'error' }), stands = t('VibeSpace integration on {host}: in place', { host: m.name });
      if (m.home && create) { const r = await fetchJson('/api/cli-config/apply', { method: 'POST' }).catch(() => null); if (!r || r.error || r.ok === false) bad(t('Could not apply the CLI config — {reason}', { reason: (r && r.error) || t('server unreachable') })); else showToast(t('CLI config applied on this machine')); }
      else if (m.home) {
        const r = await fetchJson('/api/agent-hooks/install', { method: 'POST' }).catch(() => null), said = Array.isArray(r?.rowsNotLanded) && r.rowsNotLanded.length ? t('a setting did not land: {what}', { what: r.rowsNotLanded.join('; ') }) : '';   // r3064 (7): a setting of the same run that did not land is said at the press, by name, in whichever toast it shows
        if (!r || typeof r.error === 'string') bad([r ? r.error : t('Install failed'), said].filter(Boolean).join(' — '));   // B-225b r552: a refusal by name (the HELD settings in the hold's words; the switch off; a refused write) — never «installed»
        else if (said) bad(`${stands} — ${said}`);
        else if (Array.isArray(r.noCli) && r.noCli.length) showToast(t('Nothing registered: no CLI folder on this machine ({dirs})', { dirs: r.noCli.join(', ') }));   // r3784: say what was done
        else showToast(`✓ ${stands}`);
      } else {
        const r = await fetchJson(`/api/hosts/${encodeURIComponent(m.id)}/agent-tools/install`, { method: 'POST' }).catch(() => null), host = m.name;
        if (r?.success) showToast(`✓ ${stands}`);
        else if (Array.isArray(r?.notLanded) && r.notLanded.length) bad(t('Not everything landed on {host}: {what}', { host, what: r.notLanded.join('; ') }));   // r3064 (4): what did not land there, by name
        else if (r?.code === 'tools-landing') bad(t('The agent tools are still being written to disk here — nothing was sent to {host}. Try again in a moment.', { host }));   // r11073 law 1
        else if (r?.code === 'tools-held') bad(t('The agent tools cannot be written here: the data folder’s disk does not answer — nothing was sent to {host}. Restart VibeSpace once the disk answers.', { host }));   // r11208 S3: held for good — said with what to do
        else bad(r?.error || t('Install failed'));
      }
      lookAgain(m);
    };
    const hookRemove = async (m) => {
      document.querySelectorAll('.prog-pop').forEach((x) => x.remove());   // (nothing lies over the question)
      if (m.home) {
        if (!(await showConfirmDialog({ title: t('Remove the VibeSpace integration from this computer?'), message: !hooked(m).some((x) => integrationOf(x.key).here) ? t('The hook is taken out of Claude Code and Codex. Claude Code conversations, and Codex ones in a terminal, then no longer get the context of their Task Groups and your instructions for agents by themselves. It can be installed again here at any time.') : t('The hooks are taken out of Claude Code, Codex and Antigravity. Claude Code conversations, and Codex ones in a terminal, then no longer get the context of their Task Groups and your instructions for agents by themselves, and Antigravity no longer waits for your answer when it asks you something. They can be installed again here at any time.'), confirmText: t('Remove'), danger: true }))) return;   // row B-6631: as on another machine
        const r = await fetchJson('/api/agent-hooks/uninstall', { method: 'POST' }).catch(() => null); if (!r || r.success === false || typeof r.error === 'string') showToast(t('The hooks were not removed — {reason}', { reason: (r && r.error) || t('server unreachable') }), { type: 'error' }); else showToast(t('Integration removed from {host}', { host: m.name }));   // B-ddf3 unit 2 (r1518): a removal that did not land is said
      } else {
        // the owner, 2026-12-30: a computer that others use too stays clean, where a person says so here
        const host = m.name, tick = document.createElement('label'), box = document.createElement('input'), its = document.createElement('span'); tick.className = 'dialog-tick'; box.type = 'checkbox'; its.textContent = t('Do not install them there again'); tick.append(box, its); tick.title = t('Conversations there then start without VibeSpace’s tools, until somebody presses Install here');
        if (!(await showConfirmDialog({ title: t('Remove VibeSpace integration from {host}?', { host }), message: t("Unregisters the hook from the host's CLIs and deletes the tools. Running remote sessions lose their reporting tools; the next conversation there installs them again."), extra: tick, confirmText: t('Remove'), danger: true }))) return;
        const r = await fetchJson(`/api/hosts/${encodeURIComponent(m.id)}/agent-tools/uninstall`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keepOff: box.checked }) }).catch(() => null);
        if (r?.success) showToast(r.keptOff ? t('Integration removed from {host}, and it stays off there', { host }) : t('Integration removed from {host}', { host }));
        else showToast(r?.code === 'look-no-reply' ? t('{host}: the look at its hook files did not reply — nothing was removed', { host })
          : r?.code === 'look-err' && Array.isArray(r.unread) ? t('{host}: the tools were kept — whether our hook entries are left is not known: {what}', { host, what: [...(Array.isArray(r.left) ? r.left : []).map((c) => `${getBackendMeta(c)?.label || c} (${t('still in its hook file')})`), ...r.unread.map((u) => `${getBackendMeta(u.cli)?.label || u.cli} (${(Object.hasOwn(LOOK_ERR_WHY, u.why) ? LOOK_ERR_WHY[u.why] : LOOK_ERR_WHY.unknown)()})`)].join(', ') })   // r4073 (2): err's own door, its causes in their true words
          : (r?.error || t('Remove failed')), { type: 'error' });   // r4014 (2): the look's own door, by its code
      }
      lookAgain(m);
    };

    // ── THE CARDS: one for each program, over all machines or for the one that is chosen (its versions, its own sign-ins, the accounts that can run there, in the same places) ──
    const page = body, renderPage = async (body, { machines, chosen, byItself, stale }) => {
      const hub = machines.find((m) => m.home), many = machines.length > 1, view = chosen ? [chosen] : machines, one = view.length === 1 ? view[0] : null, selectedHost = one ? one.id : '', withHub = view.includes(hub), facts = factsOf(one || hub);
      const st = facts.status || {}, racct = one && !one.home ? facts.accounts || null : null;
      const programs = BACKENDS.map((b) => ({ key: b.key, label: b.label, installed: !!((factsOf(hub).status || {})[b.key] || {}).installed }));   // (the keys of third parties run on the hub's own computer alone)
      body.querySelector('.ob-loading')?.remove();
      const retryHeld = () => { const x = document.createElement('button'); x.type = 'button'; x.className = 'agent-btn agents-held-retry'; x.textContent = t('Retry'); x.onclick = async () => { x.disabled = true; await this._accountsAgain(refresh); }; return x; };   // (the round arrow over the page asks for usage: three readers of three pressed it for this)
      const said = (w, cls = '') => { const el = document.createElement('div'); el.className = 'ob-backend usage-warn' + cls; el.textContent = w; body.appendChild(el); };
      if (one && !one.home) {
        const kept = Math.min(...['status', 'accounts', 'tools'].map((x) => (facts[x] || {}).kept || Infinity)); if (kept < Infinity) said(t('Not looked at now: this machine’s Hub automation did not let VibeSpace look by itself, so what is shown here is from {when}. Re-check looks now.', { when: when(kept, { words: true }) }), ' agents-kept');
        // one that does not answer: said, with the press that asks again; under it what its last look, or the hub, knows of it. (It is never one without programs)
        if (st.error || st.away) { said(st.unasked ? t('not looked at: this machine’s Hub automation did not let VibeSpace look by itself — press Re-check to look now') : st.away ? t('{host} does not answer. This is from {when}.', { host: one.name, when: ago(st.awayAt) }) : t('{host} does not answer: {why}', { host: one.name, why: one.say || st.error })); body.lastChild.append(iconButton({ icon: UI_ICONS.refresh, tip: t('Re-check'), act: () => { askAnew(one); refresh(); } })); if (st.error && !(this._hostOwnUsage?.[one.id] || {}).orgEmail) return; }
        else if (one.say) said(one.say);   // (it answers, and something of its link is refused)
        else if (st.old) said(t('{host} is being asked. This is from {when}.', { host: one.name, when: ago(st.old) }), ' agents-kept');   // (it takes its time: what it said last, until it answers)
        if (one.runtime) { const fix = runtimeFixEl(one.runtime, { onReinstall: one.transport === 'dial' && one.h.deviceId ? () => { done(); this.sidebar?._showDevicePairDialog?.(one.h); } : null }); if (fix) body.appendChild(fix); }   // …and the pairing sheet, whose command run again is the re-install
      }
      await this.refreshAccounts().catch(() => null); if (stale()) return;   // (whose sign-in is whose, before the first head is drawn)
      const base = { machines, many, chosen: chosen && many ? chosen : null, view, home: hub, factsOf, backends: BACKENDS, selectedHost, hostLabel: one && !one.home ? one.name : null, hostTransport: one ? one.transport : null, done, run: (cmd, o) => runOn(one || hub, cmd, o), runOn, refresh, st, stale, racct, once: {}, programs, order };
      // the B-f276 family (主开发 r2947 (3)): accounts that could not be read are never shown as none — the panel says so above the rosters
      if (this._accounts?.held) said(this._accounts.held.code === 'torn bytes' ? t('The accounts file is damaged — its bytes are kept beside it. Nothing is changed and no conversation starts on another login until it is mended or removed and VibeSpace restarted.') : t('The accounts could not be read — none is shown as gone. Nothing is changed and no conversation starts on another login until they read; VibeSpace reads them again by itself.')), body.lastChild.append(retryHeld());
      // (r2947 (2)): while held, every Add… door of the panel is refused BY NAME in one dialog — never a list written from nothing
      if (this._accounts?.held && !body._accountsHeldDoor) { body._accountsHeldDoor = true; body.addEventListener('click', (ev) => { const b = ev.target && ev.target.closest ? ev.target.closest('.acct-add') : null; if (!b || !this._accounts?.held) return; ev.stopPropagation(); ev.preventDefault(); this._accountsHeldDialog(refresh); }, true); }
      const shared = fetchJson('/api/providers/list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => null);   // a person's read (U1 cure (B)), one for the page: which keys every program could use
      // A THROWN roster render used to vanish the whole accounts list from the section with no trace (it hid a real ReferenceError for releases and read as «no accounts»)
      const renderRoster = async (b, card, head, starts) => {
        if (b.ownSignIns || (head.absent && !accountsOf(b.key).length)) return;   // this program's sign-ins are nobody's accounts here; one that is not there, and has no account, has no list
        const actx = { ...base, body: card, head, key: b.key, shared, starts };
        try { if (b.key === 'claude') await this._renderClaudeAccounts(actx); else if (b.homeRoster) await this._renderHomeAccounts(actx, b.key); else await this._renderCodexAccounts(actx); } catch (err) {
          try { track('error', 'agents-roster-render-failed', `${b.key}: ${err?.message || err}`, err?.stack); } catch { }
          if (stale() || !drawnFor(body)) return;
          const warn = document.createElement('div'); warn.className = 'ob-backend'; warn.innerHTML = `<div class="usage-warn">${escHtml(t('The {backend} accounts list failed to render — {reason}', { backend: b.label, reason: String(err?.message || err) }))}</div>`; card.appendChild(warn);
        }
      };
      const accountsOf = (key) => ((this._accounts || {}).accounts || []).filter((a) => (a.backend || 'claude') === key && a.type !== 'provider');
      /** can anybody start this program on that machine: its own sign-in, an account of the list, a third party's key */
      const works = (b, m) => { const o = this._ownSignIn(base, b.key, m), v = (factsOf(m).accounts || {}).verdicts || {}, all = this._accounts || {}; return !!(o && o.in) || (all.accounts || []).some((a) => (a.backend || 'claude') === b.key && a.type !== 'pooled' && !a.pooled && (m.home ? this._runsHome(a) : (v[a.id] || {}).usable)) || (!!m.home && (all.providerRows || []).some((p) => p.backend === b.key)); };
      for (const b of BACKENDS) {
        if (one && st.error && !ownOf(b.key).keys) continue;   // (of a machine that has not answered since this page opened the hub knows one thing: what it read of its Claude sign-in)
        const known = view.filter((m) => { const s = factsOf(m).status; return s && (s.error || s[b.key]); }); if (!known.length) continue;   // (a machine that says nothing of a program is no machine without it)
        const newest = newestOf(b, machines), its = known.map((m) => ({ m, ...actsOf(b, m, newest) })), here = its.filter((x) => (x.info && x.info.installed) || x.unsure || (x.away && (factsOf(x.m).status || {}).error && !b.localOnly)), solo = its.length === 1 ? its[0] : null, absent = !here.length && its.every((x) => x.away || !x.own || x.own.state === 'absent' || (!solo && x.own.state === 'not-found'));   // (an install that is over and brought nothing: with several machines on show the card keeps its «Install», beside the terminal that says why; it stood there with a «0» and no way to begin anew)
        const card = programCard(body, b.key), row = document.createElement('div'), left = document.createElement('div'), acts = document.createElement('span'), notes = document.createElement('div'), starts = b.ownSignIns ? null : this._startsWith(base, b.key);
        row.className = 'prog-head'; left.className = 'prog-id'; acts.className = 'prog-acts'; notes.className = 'prog-notes'; card.classList.toggle('is-absent', absent);
        const on = here.filter((x) => !x.away && (x.info || {}).installed), run = its.find((x) => x.run && x.run.runs !== false) || null, ended = its.find((x) => x.run && x.run.runs === false) || null;
        left.innerHTML = `${programMark(b.key)}<b>${escHtml(b.label)}</b><span class="prog-can"></span>`;
        const button = (x, cls = '') => iconButton({ ...x, cls: cls + (x.busy ? ' is-busy' : ''), act: x.act });
        for (const x of its) if (x.signIn && works(b, x.m)) x.signIn = null;   // (an account can start there: that the machine itself is not signed in asks nothing of anybody; the sign-in is in its «…»)
        /** the sign-in of this program on one machine, whether somebody is signed in there or not */
        const signInOn = (x) => (x.own ? ownActs(x).find((a) => a.act === 'signin') || null : x.mine ? { title: x.mine.in ? t('Log in again on {host}…', { host: x.m.name }) : t('Log in on {host}…', { host: x.m.name }), action: () => this._ownLogin({ backends: BACKENDS, runOn }, b.key, x.m, x.mine) } : null);
        /** the small list of the machines. `want`: opened by a line of the «…», which asks for one act: that one alone stands behind each machine that has the program */
        const openAll = (at, want = '') => { const pop = openMachines(at, { key: b.key, label: t('{program} on each machine', { program: b.label }) }); if (pop._closedByAnchor) return; Object.assign(pop, { __want: want, __page: page }); fillAll(pop); keysInto(pop, at); };
        const fillAll = (pop) => {
          const want = pop.__want, only = { update: (x) => x.update, signin: (x) => { const s = signInOn(x); return s && { icon: UI_ICONS.signIn, word: t('Sign in'), tip: s.title || s.label, act: () => s.action() }; }, hook: (x) => x.hook }[want] || null;
          fillMachines(pop, its.map((x) => {
            const then = (a) => a && button({ ...a, act: (el) => { if (a.act.length === 0) pop.remove(); a.act(el); } }), w = x.m.home ? cliWhereWords(x.info || {}) : remoteCliWhereWords(((factsOf(x.m).status || {}).cliWhere || {})[b.key], x.m.name);
            const rest = !only && !x.away && (x.info || {}).installed ? iconButton({ icon: ROSTER_ICONS.DOTS, tip: t('{name}: more actions', { name: x.m.name }), pops: 'menu', act: (btn) => { const p = thereOf(b, x, btn, ownActs(x)); pageMenu(btn.getBoundingClientRect(), [...(p.head.length ? [{ captionHtml: p.head.join('') }, { separator: true }] : []), ...p.items.map((i) => (i.leaves ? { ...i, action: () => { pop.remove(); i.action(); } } : i))]); } }) : null;   // (what opens a terminal or a question ends this popover: it would stand over them with what it said before)
            const row = { m: x.m, ver: x.ver, away: x.away, absent: !x.away && !x.unsure && !(x.info || {}).installed, say: x.run && x.run.runs !== false ? t('being installed') : x.unsure ? t('not known') : '', where: [x.unsure || x.seen, w && w.text].filter(Boolean).join(' · ') };
            if (only) return { ...row, acts: [row.absent || row.say || x.away ? null : then(only(x))] };
            return { ...row, acts: [...(row.say ? runActs(b, x.run).map(then) : [then(x.install) || (x.newer || (x.update && x.update.busy) ? then(x.update) : null), x.run ? then(runActs(b, x.run)[0]) : null]), then(x.signIn), x.hook && x.hook.tone ? button(x.hook) : null, rest] };
          }));
        };
        const own = solo && solo.own;
        const there = document.createElement('span'); there.className = 'prog-here';   // (behind the name, or under it where the card is narrow: never left out)
        if (solo) {
          const i = solo.info || {}, lm = i.loginMethod; left.append(there);
          if (i.installed && solo.newer && solo.update) { const v = button({ ...solo.update, icon: `<span>${escHtml(solo.ver)}</span>${solo.update.icon}` }, 'prog-ver'); v.classList.remove('is-new'); there.append(v); }   // (its version is the press that brings the newer one)
          else if (solo.unsure) there.insertAdjacentHTML('beforeend', `<small class="prog-ver is-warn" title="${escHtml(solo.unsure)}">${escHtml(t('not known'))}</small>`);
          else if (i.installed) there.insertAdjacentHTML('beforeend', `<small class="prog-ver"${solo.seen || lm === 'console-key' || lm === 'env-key' ? ` title="${escHtml([lm === 'console-key' || lm === 'env-key' ? t('API key') : '', solo.seen].filter(Boolean).join(' · '))}"` : ''}>${escHtml(solo.ver || '?')}</small>`);   // (apiKeyHelper outranks OAuth in the CLI: 2.191.0, its own row in the list says so, `_ownSignIn`)
          else if (own && own.state !== 'absent' && !run) there.insertAdjacentHTML('beforeend', `<small class="prog-ver${own.tone === 'warn' ? ' is-warn' : ''}">${escHtml(own.status)}</small>`);
        } else if (!absent) left.append(machineChips(here.map((x) => ({ m: x.m, ver: x.ver, say: x.unsure || x.seen, newer: x.newer, away: x.away, signIn: !!x.signIn, hook: x.hook && x.hook.tone ? x.hook.tip : '' })), { open: openAll, busy: run ? t('{program} is being installed on {host}', { program: b.label, host: run.m.name }) : '', label: b.label, lack: its.filter((x) => x.install).map((x) => x.m.name) }));
        // an install that runs: said, with its two presses; one that is over and brought nothing: its terminal says why
        if (run && !here.length) {
          there.insertAdjacentHTML('beforeend', `<small class="prog-ver">${escHtml(its.length > 1 ? `${t('being installed')} · ${run.m.name}` : t('being installed'))}</small>`); if (!solo) left.append(there);
          const [look, stop] = runActs(b, run.run), show = document.createElement('button'), bar = document.createElement('div'); bar.className = 'prog-run'; show.type = 'button'; show.className = 'agent-btn'; show.textContent = look.word; show.onclick = look.act; bar.append(show, button(stop)); notes.append(bar);
        } else if (ended && !here.length && !own) {
          there.insertAdjacentHTML('beforeend', `<small class="prog-ver is-warn">${escHtml(t('not found yet'))}</small>`); if (!solo) left.append(there);
          const show = document.createElement('button'); show.type = 'button'; show.className = 'agent-btn'; show.textContent = t('Show the terminal'); show.onclick = () => showInstall(ended.run); notes.append(show);
        }
        // what asks something, where there is one machine to act on: VibeSpace's own tools; a sign-in, where a new conversation has none to start on. While nobody at all can start it, that is the one act of the card, and keeps its word
        const word = (x, cls, act) => { const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'agent-btn prog-install ' + cls; btn.innerHTML = `${x.icon}<span>${escHtml(x.word)}</span>`; btn.title = x.tip; btn.setAttribute('aria-label', x.tip); btn.onclick = act; return btn; };
        if (solo && solo.hook && solo.hook.tone) there.append(button(solo.hook));
        if (solo && solo.signIn) acts.append(word(solo.signIn, 'primary is-word', () => solo.signIn.act()));
        else if (solo && !solo.away && starts && (solo.info || {}).installed && !starts.runs && !starts.own && !starts.helper) there.append(button({ icon: UI_ICONS.signIn, tone: 'warn', tip: t('{what}: sign in', { what: starts.def ? t('new conversations on {host} have nothing to start on: “{name}” cannot run there', { host: solo.m.name, name: starts.def.name }) : t('new conversations on {host} have nothing to start on', { host: solo.m.name }) }), act: () => this._ownLogin(base, b.key, solo.m, solo.mine || {}) }));
        const inst = its.find((x) => x.install), toPage = its.find((x) => x.page); if (absent && !inst && toPage) acts.append(word(toPage.page, '', () => toPage.page.act()));
        if (absent && inst && !run) acts.append(word(solo ? inst.install : { ...inst.install, tip: t('Install {program}: on which machine?', { program: b.label }) }, withHub && !programs.some((x) => x.installed) ? 'primary' : '', (e) => { if (!solo) { openAll(e.currentTarget); return; } e.currentTarget.remove(); inst.install.act(); }));   // (gone at the first press: a second one would lay a second install over the first)
        // a program that keeps its own sign-ins: the acts of its state (row B-6631). Its install is a terminal that says so: the hub knows by it that one stands, whatever page looks
        const ownActs = (x) => ((x && x.own) ? x.own.acts : []).filter((a) => !(absent && a.act === 'install')).map((a) => ({ act: a.act, label: a.label, title: a.title, primary: a.primary, action: async (gone = () => { }) => {
          const info = x.info || {}, solo = x;
          if (a.act === 'page') { try { window.open(info.setup.page, '_blank', 'noopener'); } catch { } return; }
          if (a.act === 'show') {
            const now = info.installing || {}, sid = Object.keys(now.each || {}).filter((x) => now.each[x] === now.runs).pop(), s = (this.sidebar?._webuiSessions || []).find((x) => x && x.id === sid) || {};
            done(); if (sid) this.attachSession(sid, s.name || b.label, s.cwd || '', { mode: 'terminal', backend: 'shell' }); return;
          }
          if (a.act === 'install') {
            const first = info.installing && info.installing.runs === null ? Object.keys(info.installing.each || {}) : [];   // nobody can tell whether it has ended: two npm at once would lay one over the other
            if (first.length && !(await showConfirmDialog({ ...installAgainWords() }))) return;
            gone(); for (const sid of first) this.endConversation(sid, undefined, { endTree: true });
            await this._terminalsGone(first);
            this._cliRecheckDue = true; runOn(solo.m, info.setup.install, { purpose: installPurpose(b.key) }); return;
          }
          if (await showConfirmDialog({ ...signInWords(b.label, info.setup.offers) })) runOn(solo.m, info.setup.signIn, { signIn: true, b });
        } }));
        if (own && !absent && !run && own.state !== 'here') for (const a of ownActs(solo)) { const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'agent-btn' + (a.primary ? ' primary' : ''); btn.textContent = a.label; btn.title = a.title; btn.onclick = () => a.action(() => btn.remove()); notes.append(btn); }
        if (withHub) await hubNotes(b, factsOf(hub).status[b.key] || {}, notes, stale);
        if (stale()) return;
        let add = null; const folded = (absent && !accountsOf(b.key).length) || !!(solo && solo.signIn);   // (beside the one act that the card is for, adding an account is a line of its «…»)
        const more = iconButton({ icon: ROSTER_ICONS.DOTS, tip: t('{name}: more actions', { name: b.label }), cls: 'prog-more', pops: 'menu', act: (btn) => {
          // THE SAME LINES, whatever is chosen (five first looks of six went here and found nothing of them): where the program stands on one machine they act there, where on several they open the small list of machines
          const it = solo || (on.length === 1 ? on[0] : null), several = !it && on.length > 1, copied = several && on.find((x) => x.copies), ask = (label, want) => ({ label, title: t('On which machine?'), action: () => openAll(btn, want) });
          const p = it && (it.info || {}).installed ? thereOf(b, it, btn, ownActs(it)) : { head: [], items: several ? [...(on.some((x) => x.update) ? [ask(t('Update…'), 'update')] : []), ...(on.some(signInOn) ? [ask(t('Sign in…'), 'signin')] : []), ...(copied ? [thereOf(b, copied, btn).items.find((i) => i.copies)] : []), ...(on.some((x) => x.hook) ? [ask(t('VibeSpace integration…'), 'hook')] : [])].filter(Boolean) : [] }, head = [...(own ? own.lines : []).filter(Boolean).map((x) => `<span class="row-head-line">${escHtml(x)}</span>`), ...(it && it.ver ? [`<span class="row-head-line">${escHtml(it === solo ? it.ver : `${it.ver} · ${it.m.name}`)}</span>`] : []), ...p.head];
          pageMenu(btn.getBoundingClientRect(), [...(head.length ? [{ captionHtml: head.join('') }, { separator: true }] : []), ...allLinesItems(card), ...(folded && add ? [{ label: t('Add account…'), action: () => add.open(btn.getBoundingClientRect()) }] : []), ...p.items,
            ...(withHub && !b.ownSignIns && programs.find((x) => x.key === b.key).installed ? this._rulesAndChecksItems(b.key).filter((x) => !x.separator && x.off == null) : []), ...(withHub && !b.ownSignIns ? notOffered(b.key, btn.getBoundingClientRect()) : []), ...(SETTINGS_SCHEMA[`${b.key}.defaultModel`] && !absent && this._settingsUI ? [{ label: t('Default settings…'), title: t('Settings of {program}: its model, and how much it may do without asking', { program: b.label }), action: () => { done(); this._settingsUI.open({ focusKey: `${b.key}.defaultModel` }); } }] : []),
            { label: own ? own.recheck : t('Re-check'), title: t('Look for the {cli} command on this machine again', { cli: b.cliName || b.key }), action: () => { for (const m of view) askAnew(m); this._cliRecheckDue = true; refresh(); } }]);
        } });
        // ONE ⟳ (HUMAN-CLICK-initiated only, §ban-safety: never wire this to any timer), at the figures that it asks for: over the page it looked as if it asked for all of them
        if (billingRow(b.key).usage === 'accounts' && (its.some((x) => x.mine && x.mine.in) || accountsOf(b.key).some((a) => a.type === 'subscription' && !a.pooled))) left.append(iconButton({ icon: UI_ICONS.refresh, say: t('Refresh usage'), cls: 'agents-refresh-all', tip: t('Refresh Claude usage') + ' · ' + t('Asks Anthropic once for each Claude sign-in on this page, only when you press it. No other program is asked.'), act: (btn) => this._refreshAllQuota(btn, page, { view }) }));
        row.append(left, acts); card.append(row, notes);
        for (const pop of document.querySelectorAll(`.prog-pop[data-program="${b.key}"]`)) if (pop.__page === page) fillAll(pop);   // (one that stands open says what is so now)
        await renderRoster(b, card, { absent, add: (x) => { add = x; if (!folded) acts.append(iconButton({ icon: UI_ICONS.plus, say: t('Account'), tip: x.tip, cls: 'acct-add', act: (btn) => x.open(btn.getBoundingClientRect()) })); } }, starts);
        if (stale()) return;
        wireHeadFold(card);
        acts.append(more);
      }
      const runs = this._homeAlone(base).where ? { name: hub.name } : null;
      if (withHub) await renderSharedKeys(body, { list: shared, refresh, done, sessions: () => namedLiveRows(this), programs, runs, starts: { on: (id) => this._startsOn(id).map((b) => b.key), who: (be) => this._whoChose(be), take: (be, p) => this._startOnKey(be, p, refresh, { ctx: base }), leave: (be) => this._setDefaultRow(be, null, refresh, { ctx: base }), after: (id) => this._afterWords(id) }, draw: () => this._drawPrograms() }).catch((e) => { console.error('[agents] the keys of third parties could not be drawn', e); });   // the keys that no one program owns
    };
    /** what is wrong with a program on the hub's own computer, and what is lost there: rare, and said in words with its press */
    const hubNotes = async (b, info, notes, stale) => {
      const line = (w, ...more) => { const el = document.createElement('div'); el.className = 'ob-cli-where ob-cli-where-warn'; el.textContent = w; el.append(...more); notes.appendChild(el); }, own = b.ownSignIns ? ownProgramView(info, { cli: b.label }) : null;
      const where = own && own.where === false ? null : cliWhereWords(info), plainly = !info.installed && info.answer === 'none' && !info.notExecutable && !info.wrapper && !info.hubPath;
      if (where && where.tone === 'warn' && !plainly) line(where.text);   // a path the shell printed is data. (nothing is wrong ⇒ where it was found stands at the head of the program's «…»)
      // an old copy that an update never makes new: what to do about it stands in sight, with the page of its vendor (a «…» that nobody has a reason to open is no place for it)
      if (own && own.state === 'here' && own.tone === 'warn') { const what = info.takeOff ? own.lines.find((x) => x.includes(info.takeOff)) : '', page = own.acts.find((a) => a.act === 'page'), go = page && Object.assign(document.createElement('button'), { type: 'button', className: 'agent-btn', textContent: page.label, title: page.title, onclick: () => { try { window.open(info.setup.page, '_blank', 'noopener'); } catch { } } }); line([own.status, what].filter(Boolean).join(' — '), ...(go ? [go] : [])); }
      if (!info.installed) return;
      const pend = cliUpdatePending((this._cliUpdatePressed || {})[b.key], factsOf({ id: '' }).door || {}, b.key);   // r5907 (2)
      if (pend && pend !== 'running') { const { [b.key]: _was, ...rest } = this._cliUpdatePressed || {}; this._cliUpdatePressed = rest; }
      if (pend && pend.show) showToast(cliUpdateWords(pend.show, { cli: b.label }), { duration: 15000 });
      if (pend === 'unknown') { const rb = document.createElement('button'); rb.className = 'agent-btn cli-recheck'; rb.textContent = t('Re-check'); rb.onclick = () => { this._cliRecheckDue = true; refresh(); }; line(t('The outcome of the {cli} update is not known — VibeSpace restarted while it ran. Re-check reads the version again.', { cli: b.label }), rb); }
      // Ephemeral-install warning (2.229.0): a claude living outside $HOME (image-baked npm-global) is wiped back to the baked version on every container rebuild — userW updated, got Opus 5 for 3 days, then a pod
      // rebuild silently reverted the opus alias to 4.8. The persistent user-local install is offered here (native installer → ~/.local, which wins PATH; the login shell is asked again at the next look, so new
      // sessions take it then). Row B-e243: a row that declares a home copy's command says it on a VibeSpace image only (homeCopyOf).
      const hub = { id: '', home: true }, homeCopy = homeCopyOf(b, info, { remote: false }), lay = (cmd) => { this._cliRecheckDue = true; runOn(hub, cmd, { purpose: installPurpose(b.key) }); this._watchProgram({ host: this._selfName || t('This computer'), program: b.key, label: b.label, lasts: true }); };
      if (homeCopy) notes.appendChild(homeCopyRow({ path: info.install.binPath, ...homeCopy, press: () => lay(homeCopy.cmd) }));
      if (b.key !== 'claude') return;
      if (info.install && !info.install.userLocal && b.installCmd) notes.appendChild(homeCopyRow({ path: info.install.binPath, words: t('If this runs in a container, this copy is lost when the container is rebuilt.'), cmd: b.installCmd, press: () => lay(b.installCmd) }));
      // THE UNREGISTERED BUILD (lane cli-2-1-308-records — the treadmill): the hub's claude is a build this release has no record table for (src/server/cli-registration.js) ⇒ say so, and offer its record draft — the
      // static dump of the installed binary (its strings; it is never run) into data/claude-cli-dumps/<v>.json for the next release
      const w = hubRegistrationRow(await fetchJson('/api/cli-registration'), { t }); if (stale() || !w) return;
      const regRow = document.createElement('div'); regRow.className = 'ob-cli-unregistered'; regRow.innerHTML = `<span class="usage-warn">⚠ ${escHtml(w.line)}</span>${w.draft ? ` <span class="dim ob-cli-draft">${escHtml(w.draft)}</span>` : ''}`;
      if (w.button) {
        const draftBtn = document.createElement('button'); draftBtn.className = 'agent-btn'; draftBtn.textContent = w.button.label; draftBtn.title = w.button.title;
        draftBtn.onclick = async () => {
          draftBtn.disabled = true;
          try {
            const r = await api('/api/cli-registration/draft', { method: 'POST' }), words = draftLine({ file: r.file, changes: r.changes, against: r.against }, t), said = document.createElement('span'); said.className = 'dim ob-cli-draft'; said.textContent = words;
            draftBtn.replaceWith(said); showToast(words, { type: 'success' });
          } catch (e) { draftBtn.disabled = false; showToast(t('Could not draft the record table: {why}', { why: e.message }), { type: 'error' }); }
        };
        regRow.appendChild(draftBtn);
      }
      notes.appendChild(regRow);
    };

    // Exposed so the host-login watcher can refresh THIS surface in place
    // (returns false once the body left the document — panel rebuilt/closed).
    const draw = async ({ byItself = false, redraw = false } = {}) => {
      const myGen = ++refreshGen;
      const stale = () => myGen !== refreshGen;
      let hostsList = [], self = null, hostsHeld = false;   // the B-f276 remainder's cure: a HELD list is no «there are none» — the page says the hold
      try { const hd = await fetchJson('/api/hosts'); hostsList = hd?.hosts || []; hostsHeld = !!(hd && hd.unread); self = hd?.self || null; } catch {}
      if (stale() || surface.signal.aborted) return;
      this._agentsHostsList = hostsList; // the refresh-all fan-out reads this
      if (self?.name) this._selfName = self.name;   // (the Usage window calls this computer by its name too)
      // ── ONE PAGE (row B-6631): the accounts, over all machines or for the one that is chosen; and the instructions. The computer VibeSpace runs on is one of the machines, by its name, where the names put it ──
      const tab = localStorage.getItem('vibespace.agentsTab') === 'instructions' ? 'instructions' : 'accounts';
      const machines = [{ id: '', name: self?.name || t('This computer'), home: true, transport: null, up: true, platform: self?.platform, address: location.host }, ...hostsList.map((h) => { const drs = h.transport === 'dial' || h.graduated ? dialRowState(h) : null; return { id: h.id, name: h.name || h.id, home: false, transport: h.transport || null, h, drs, platform: h.dial && h.dial.lastAccept && h.dial.lastAccept.platform, address: h.host ? `${h.user ? h.user + '@' : ''}${h.host}` : (h.dial && h.dial.lastAccept && h.dial.lastAccept.from) || '' }; })].sort((a, b) => byName(a.name, b.name));   // (by name, as the accounts are)
      const kept = localStorage.getItem('vibespace.agentsMachine') || 'all', pick = kept === 'all' ? null : kept === 'local' ? '' : kept, chosen = machines.length > 1 && pick !== null ? machines.find((m) => m.id === pick) || null : null;
      let late = null;
      if (tab === 'accounts' && !redraw) {   // each machine is asked; one that takes its time is drawn with what its last look said, and once more when it has answered
        seed(machines);   // (first in the line; the page waits for it no longer than for the machines)
        const asks = machines.map((m) => lookAt(m, { byItself })), all = Promise.all(asks), first = await Promise.race([Promise.all([asks[machines.findIndex((m) => m.home)], Promise.race([all, new Promise((r) => setTimeout(r, 900, 'late'))])])]);
        if (first[1] === 'late') late = all;
        if (stale() || surface.signal.aborted) return;
      }
      for (const m of machines) {   // its state, its system, its address, and what is older there than one that is known: the same facts of each, in the same order
        const f = factsOf(m), s = f.status; if (!m.home) m.up = s && (s.error || s.away) ? false : m.drs ? m.drs.state === 'connected' : s && !s.old ? true : null; m.since = s && (s.old || (s.away && s.awayAt)) || 0;
        m.say = m.drs && m.drs.state !== 'connected' ? dialStateText(m.drs) + (m.drs.state === 'key-refused' ? ' ' + t('(Its doors are in Remote → {machine}.)', { machine: m.name }) : '') : '';   // the ONE dial state's own sentence: refused, never connected, offline since when
        const rt = m.h && m.h.runtime ? runtimeWords(m.h.runtime, { dial: m.transport === 'dial' && !!m.h.deviceId }) : null; m.runtime = rt && rt.old ? rt : null;
        m.tip = [m.say || (m.up === true ? t('online') : m.up === false ? t('offline') : ''), platformLabel(m.platform || (f.accounts || {}).platform), m.address, m.since ? t('from {when}', { when: ago(m.since) }) : ''].filter(Boolean).join(' · ');
        m.old = m.up === false ? [] : BACKENDS.map((b) => { const v = versionOf((s || {})[b.key]), n = newestOf(b, machines); return v && n && versionCmp(v, n) < 0 ? t('{program} {v}, {newer} is known', { program: b.label, v, newer: n }) : ''; }).filter(Boolean); if (m.runtime) m.old.unshift(`${t('Runtime too old')}: ${m.runtime.text}`);
      }
      this._machineOwn = machines.filter((m) => !m.home).flatMap((m) => ['claude', 'codex'].map((k) => { const o = this._ownSignIn({ factsOf }, k, m); return o && o.in && o.sub && !o.same ? { host: m.id, name: o.email || m.name, backend: k } : null; }).filter(Boolean));
      if (chosen && !chosen.home && !(Date.now() - this._machineSigninsAt < 60e3)) this._machineSigninsAt = Date.now(), fetchJson('/api/desktop/machine-desktop/signins', { byItself }).then((r) => { if (r && r.signins && typeof r.signins === 'object') this._machineSignins = r.signins; }, () => { });   // which machines have their desktop sign-in remembered: a line of its «…», read when that opens
      renderCtl?.abort(); renderCtl = new AbortController(); // the rows this pass replaces let go of their listeners before it draws
      const stays = adv.form && adv.form.parentNode === body ? adv.form : null;   // the instructions once drawn stay on the page, hidden under another tab: what is typed in them holds a stale page's reload there too
      // THE BLOCK OF THE PROGRAMS STANDS UNTIL THE NEW ONE IS READY (`before`), and gives way to it in one step: a letter typed into a note and a press find their row at every moment. Not while a finger is down on the page, or somebody writes in a note
      const before = tab === 'accounts' && drawnTab === tab ? [...body.children].find((x) => x.classList.contains('agents-machine-sec')) || null : null, stand = (el) => (before ? before.before(el) : body.append(el));
      const release = place.redraw({ keep: tab === drawnTab, stays, holds: before }); drawnTab = tab;   // the same tab again keeps its place and the pressed button's focus (redraw-place.js). A pass that a newer one overtook stops with its rows not back and lets go of nothing: the newer one holds the same place
      if (stays) stays.style.display = tab === 'instructions' ? '' : 'none';
      const tabs = document.createElement('div');
      tabs.className = 'agents-tabs';
      for (const [k, label] of [['accounts', t('Accounts')], ['instructions', t('Instructions')]]) {
        const b = document.createElement('button');
        b.className = 'agents-tab' + (k === tab ? ' active' : '');
        b.textContent = label;
        b.onclick = () => { localStorage.setItem('vibespace.agentsTab', k); refresh(); };
        tabs.appendChild(b);
      }
      body.prepend(tabs);
      const fills = []; let sec = null;
      if (tab === 'accounts') {
        const view = chosen ? [chosen] : machines, remote = () => { done(); this.sidebar?.toggle?.(true); this.sidebar?._railShow?.('mounts'); }, tools = document.createElement('span'); tools.className = 'agents-tools';
        const recheck = () => { for (const m of view) askAnew(m); this._cliRecheckDue = true; refresh(); };
        const more = iconButton({ icon: ROSTER_ICONS.DOTS, cls: 'agents-more', pops: 'menu', tip: t('More actions'), act: (btn) => pageMenu(btn.getBoundingClientRect(), [...programItems(body),
          { label: t('Re-check the programs'), title: t('Looks at each machine again: which programs are there, and who is signed in'), action: recheck },
          { label: t('All usage…'), action: () => { done(); this.openUsage(); } }, { separator: true }, { label: t('Machines, in Remote…'), title: t('Add a machine, or see its link and who may use it'), action: remote }]) });
        tools.append(more); tabs.append(tools);
        const strip = document.createElement('div'); strip.className = 'acct-strip'; strip.__machine = chosen ? chosen.id : null; strip.__name = chosen ? chosen.name : ''; strip.onclick = (e) => { if (e.target.closest('[data-need]')) nextNeed(body); else if (e.target.closest('.figs-door')) { done(); this.openUsage(); } }; stand(strip); this._accountMoney({ byItself });
        if (machines.length < 2) body.style.removeProperty('--mach-h'); else stand(machineLine({ signal: renderCtl.signal, list: machines, chosen: chosen ? chosen.id : null, pick: (id) => { localStorage.setItem('vibespace.agentsMachine', id === null ? 'all' : id || 'local'); refresh({ redraw: true }); }, more: (m, btn) => pageMenu(btn.getBoundingClientRect(), [
          ...[m.home ? null : signinWords((this._machineSignins || {})[m.id])].filter(Boolean).map((w) => ({ ...w, action: () => { done(); openMachineApps(this, m); } })),
          ...toolsOf(m).map((x) => ({ label: t('VibeSpace integration…'), action: () => x.act(btn) })),
          { label: t('Its page in Remote…'), title: t('{host} in Remote: its link, and who may use it', { host: m.name }), action: () => { remote(); const go = (n = 0) => { if (document.querySelector('.mounts-row[data-host-id]')) this.sidebar?._focusHostRow?.(m.home ? 'local' : m.id); else if (n < 30) setTimeout(() => go(n + 1), 100); }; go(); } },
          { label: t('Re-check the programs'), title: t('Looks at each machine again: which programs are there, and who is signed in'), action: recheck }]),
          add: (btn) => pageMenu(btn.getBoundingClientRect(), [{ label: t('Add a machine over SSH…'), action: async () => { const hd = await fetchJson('/api/hosts').catch(() => null); if (!hd || !hd.key) { showToast(t('Could not open it: {why}', { why: hd && hd.error ? String(hd.error) : t('Could not reach the server') }), { type: 'error' }); return; } done(); this.sidebar?._showAddHostDialog?.(hd); } }, { label: t('Pair a device…'), action: () => { done(); pairDoor(this)?.run(); } }]) }));
        if (hostsHeld) stand(needLine({ words: t('VibeSpace cannot read its paired machines right now, so none are listed. Nothing is lost: they come back here when they read (it tries again every few minutes); changes to machines wait until then.'), tone: 'info', cls: 'empty-hint' }));   // no door: a change to the machines waits for the read
        sec = document.createElement('div'); sec.className = 'agents-machine-sec'; sec.dataset.host = chosen ? chosen.id : ''; sec.__machine = chosen ? chosen.id : null; sec.__page = body; const ld = document.createElement('div'); ld.className = 'ob-loading'; ld.textContent = t('Checking…'); sec.append(ld); if (!before) body.append(sec);
        fills.push(renderPage(sec, { machines, chosen: chosen || (machines.length > 1 ? null : machines[0]), byItself, stale }));
      }
      // Refresh-all awaits this so a click right after open still sees every
      // rendered machine's verdicts before building its target list.
      this._agentsFill = Promise.allSettled(fills);
      const placed = this._agentsFill.then(async () => {
        if (!before) return; for (const from = Date.now(); !stale() && ((hand.down && Date.now() - hand.down < 3000) || noteBusy()) && Date.now() - from < 60e3;) await new Promise((r) => setTimeout(r, 40));
        if (!stale() && before.parentNode === body) place.swap(() => { before.replaceWith(sec); keepNoteField(); });
      });
      if (tab === 'accounts') placed.then(() => { this._drawPrograms(); });   // (the cards and their rows are there now: their figures)
      placed.then(() => { if (!stale()) release(); }).then(() => { const left = this._agentsLeft; if (!left) return; this._agentsLeft = null; if (sheet() && Date.now() - left.at < 10 * 60e3) body.scrollTop = left.top; }).then(() => {   // the account that a door named (openAccountRow): once its row is there, whatever block it is folded into
        const at = tab === 'accounts' && !stale() ? this._agentsFocusAccount : null, row = at && body.querySelector(`.acct-key-row[data-id="${CSS.escape(at)}"]`); if (!at) return; this._agentsFocusAccount = null; if (!row) return;
        if (row.closest('.is-shut')) turnBlock(row.closest('.prog-card')); row.scrollIntoView({ block: 'center' }); landOn(row);
      });   // …and only then: the lines stand over the rows, and push them down as they come. (On a phone it comes back where it made room for a terminal)
      if (late) Promise.all([late, placed]).then(([changed]) => { if (!stale() && !surface.signal.aborted && changed.some(Boolean)) draw({ byItself: true, redraw: true }); });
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
        note.textContent = t('Every agent on every machine reads this');
        body2.appendChild(note);
        const FIELDS = [
          ['agents.injectPreamble', 4000, 4,
            t('At the start of each conversation'),
            t('e.g. Always reply in Chinese. File a vibespace-ask before starting anything destructive.')],
          ['agents.perTurnExtra', 500, 2,
            t('With every message'),
            t('e.g. Prefer minimal diffs; never commit without asking.')],
          ['agents.stopNudgeExtra', 500, 2,
            t('When it stops'),
            t('e.g. Also update the shared context folder if you learned something reusable.')],
        ];
        const tas = []; let lastField = null;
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
          body2.appendChild(field); lastField = field;
        }
        // when the third one comes at all: its two conditions stand under its title, each a sentence with the
        // number input embedded where {n} sits in the translation.
        const numInputs = [];
        const condWrap = document.createElement('div');
        condWrap.className = 'agents-conds';
        for (const [key, label, tip] of [
          // t() WITHOUT params keeps the literal {n} — it marks where the
          // number input embeds into the translated sentence.
          // ui-words: {n} marks where the number input is embedded
          ['agents.stopNudgeStaleMinutes', t('after a turn of {n} min or more'), t('It comes only after a turn at least this long that did something and wrote nothing down, and never after one that only answered. 0: however short it was.')],
          // ui-words: {n} marks where the number input is embedded
          ['agents.stopNudgeCooldownMinutes', t('at most once in {n} min in a conversation'), t('Once it came, it does not come again in that conversation for this long. 0: it may come again at once.')],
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
        lastField.querySelector('label').after(condWrap);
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
          if (typeof this.settings.onSaveState !== 'function') { showToast(t('Saved: each conversation has it from its next turn on')); return all; }
          all.then((got) => {
            if (adv.press !== press) return;
            if (got.every((a) => a === 'landed')) showToast(t('Saved: each conversation has it from its next turn on'));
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

    };
    // Latest surface wins; the watcher checks isConnected so a stale hook
    // (panel rebuilt / modal closed) reports false and triggers a reopen.
    // All machines render at once since 2.245.0 — nothing to select/force.
    this._agentsRefreshHook = ({ byItself: itself = false, redraw = false } = {}) => {   // a row's own press names nothing; a push, a watch, a link that came back says `byItself`
      if (!body.isConnected) return false;
      draw({ byItself: itself, redraw });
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
    draw({ byItself });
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
    ctx.acct = acct;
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
    const row = document.createElement('div'); row.className = 'acct-roster';
    const left = document.createElement('div');
    left.style.flex = '1';
    const sub = acct.subscription || {};
    // Compact per-account usage readout — shared with the Codex roster.
    const usageHtml = (u, est, probeNote = null) => this._acctUsageHtml(u, est, probeNote);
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
    // Machine sections (2.245.0): a HOST section lists only accounts the
    // server says are USABLE there (B-f531 verdicts — never computed
    // client-side). No verdicts (host unreachable) → no named rows; the
    // CLI-login row carries the unreachable state and the note says why.
    // The LOCAL section stays the FULL roster — it is the management home
    // (rename/remove/finish-login of any account, usable anywhere or not).
    const rosterAccts = !selectedHost ? claudeAccts
      : claudeAccts.filter(a => !a.pooled && racct?.verdicts?.[a.id]?.usable);   // (a pool runs on the computer VibeSpace runs on alone; whose member an account is, its line says on every machine)
    const pools = (accts.accounts || []).filter((a) => (a.backend || 'claude') === 'claude' && a.pooled), hues = poolHues(pools), alone = this._homeAlone(ctx);
    const rows = rosterAccts.map(a => {
      const isDef = accts.defaultAccountId === a.id;
      if (a.pooled) return { a, facts: { head: [t('{n} accounts', { n: memberIdsOf(a, accts.accounts).length }), a.currentName ? t('new conversations start on {name}', { name: a.currentName }) : ''], ...alone }, html: poolRowHtml(a, { isDef, hue: hues.get(a.id), star: this._starOf(ctx, 'claude', a, { where: alone.where || null }), where: (alone.where || {}).words, kind: t('Pooled account'),
        words: (a.supported === false ? `<span class="acct-warn">${escHtml(t('not supported on this platform'))}</span>` : poolWarnHtml(a, a.current ? '' : t('no target — pick a subscription in «Members & placement…»'))) + fallbackRowHtml(a, t, escHtml) }) };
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
      const { mail: aEmail, plan, also: who } = identWords(a, { email: this._accountUsage?.[a.id]?.orgEmail || a.email || '', local: !selectedHost }), away = isSub && !a.pooled && !a.loggedIn && !a.oat && !signinUnread(a) && !a.reloginAsk, elsewhere = Object.keys(a.hostLogins || {});
      // where it runs on the machine that is chosen, and by what (the hub's own word for it: evaluateOnHost)
      const how = !selectedHost ? '' : linked ? t('uses {host}’s own login', { host: hostLabel }) : hostSub ? (v?.dirEmail ? t('signed in on {host} as {email}', { host: hostLabel, email: v.dirEmail }) : t('signed in on {host}', { host: hostLabel })) : viaOat ? t('by its long-lived token') : v?.how === 'ship' && isSub ? t('its sign-in is sent there') : '';
      // Long-lived token state (oatTagHtml): quiet while healthy, amber under 30 days, red once expired.
      // ui-words: the chip's colour, no words
      const oatWarns = isSub && !!a.oat && (oatExpiredBy(a) || oatForeign(a) || oatIdentityAsk(a) || oatUnverified(a) || a.oatDaysLeft <= 30), oatTag = oatWarns ? `<span data-oat="1"${oatExpiredBy(a) || oatForeign(a) ? ' style="color:var(--red)"' : ''}>${oatTagHtml(a, { local: !selectedHost })}</span>` : '';
      // LOGIN-SESSION expiry (2026-09-07): the chip that makes a dying login
      // visible BEFORE a turn dies on it. A pool folded says each member's by its name (program-cards.js asksOfHtml), open its rows do.
      // (+ a LAPSED subscription's chip, 2026-10-08 — the same hard slot: a member the pool skips is said beside its login)
      const loginTag = (isSub ? loginExpiryChipHtml(a, { local: !selectedHost }) : '') + (isSub && !selectedHost ? serveLapsedChipHtml(a, { mode: this.settings?.get?.('accounts.onDemandQuotaRefresh') || 'manual', pooled: a.inPools !== false }) : '');
      // B-87fd identity item (d): a row the one comparison puts in another row's group says so, naming the other row(s) — the list's
      // `sameAccount` (the engine's own groups, src/routes/account-tails.js sameAccountRowsOf), never a comparison of the page's
      const sameIds = (accts.sameAccount && accts.sameAccount[a.id]) || [];
      const sameNames = sameIds.map((id) => ((accts.accounts || []).find((x) => x.id === id) || {}).name || id);
      // row B-0577: …and two rows of one account which that machine's Hub automation list kept the hub from joining there say that (`foldHeld`, pairs of ids on the host's accounts answer)
      const heldWith = selectedHost && !racct?.error ? (racct?.foldHeld || []).filter((p) => p.includes(a.id)).map((p) => p.find((x) => x !== a.id)) : [];
      const heldNames = heldWith.map((id) => ((accts.accounts || []).find((x) => x.id === id) || {}).name || id).join(', ');
      const heldLine = heldNames ? `<span class="acct-key-foreign acct-same-held">${escHtml(t('The same account as {names}, in two rows: {host}’s Hub automation did not let VibeSpace join them', { names: heldNames, host: hostLabel }))}</span>` : '';   // a line of its own, wrapped: the tags below share one line that is cut
      const oatSaid = oatTag && !/^<span[^>]*><\/span>$/.test(oatTag) ? oatTag : '';
      // ONE usage snapshot per row (the cell below and the credits tag read the
      // same one). Usage source follows the VERDICT's how (2.245.0): a linked
      // account runs on the host's own login (its quota IS the host quota); a
      // host-held one has its own snapshot ('<host>:<id>', ⟳ Refresh all);
      // ship/local read the local passive cache, dead-reckoned like any other row.
      // (row B-6631) signed in there itself, and nobody read it there yet: the same address is the same subscription, so its own reading stands, as with all machines on show; it gave an empty line
      const heldThere = !!selectedHost && v?.how === 'host-held' && !(v.heldVerified && !this._hostAccountUsage?.[selectedHost + ':' + a.id] && this._accountUsage?.[a.id]);
      // …and one that is signed in on another machine alone, seen with all of them: what was read there, or the dashed rings of one that nobody read (its line was empty)
      const heldKey = heldThere ? selectedHost + ':' + a.id : !selectedHost && away ? elsewhere.map((h) => h + ':' + a.id).sort((x, y) => !!this._hostAccountUsage?.[y] - !!this._hostAccountUsage?.[x])[0] || null : null;
      const rowSnap = (() => {
        if (!isSub) return null;
        let u = null, estKey = null;
        if (selectedHost && v?.how === 'host-login') u = hostOwnReading(this._hostOwnUsage?.[selectedHost]);
        else if (heldKey) u = this._hostAccountUsage?.[heldKey] || null;
        else if (a.loggedIn || a.oat || signinUnread(a)) { u = this._accountUsage?.[a.id]; estKey = a.id; }
        return u ? { u, est: estKey ? this._usageEstimates?.[estKey] : null } : null;
      })();
      // WHERE THIS CELL'S NUMBERS COME FROM, stamped on the cell so the 8 s usage
      // poll can repaint it in place (2026-09-18, owner: "agents 侧边栏的内容不会
      // 实时更新") — the same decision the snapshot above made, as data.
      const usageStamp = !isSub ? null
        : (selectedHost && v?.how === 'host-login') ? { src: 'host-own', key: selectedHost }
        : heldKey ? { src: 'host-account', key: heldKey }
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
      const where = this._runsWhere(ctx, 'claude', a), star = this._starOf(ctx, 'claude', a, { where }), mine = this._ownOn(ctx, 'claude', a);
      // Redesign (2.178.0): rows carry ONLY the star + a ⋯ menu — Test/Rename/
      // email/Remove live in the menu (four inline buttons crushed every row,
      // modal AND panel; real screenshot report). Star stays direct: most-used.
      // THE TOKEN IN ONE LINE at the head of the «…», where nothing of it needs the person: how long it lives, and that nobody has a sign-in beside it (a quiet token has no sign on the line at all; owner, 2026-10-14: 「直接说仅长期 token 就行了」)
      const tokenSaid = !isSub || !a.oat || oatWarns ? '' : !a.loggedIn || oatOnlyChipShown(a, { local: !selectedHost }) ? t('long-lived token only, {n} days left', { n: a.oatDaysLeft }) : t('long-lived token, {n} days left', { n: a.oatDaysLeft });
      const words = loginTag + oatSaid + creditsTag + (resetTag ? `<span class="acct-reset-slot">${resetTag}</span>` : '') + heldLine + (signinUnread(a) ? `<span class="acct-warn">${factsWordsHtml(a)}</span>` : '') + (a.keyFile ? `<span class="acct-warn">${escHtml(keyFileWords(a.keyFile.code, a.keyFile.file))}</span>` : '')
        + (rowSnap?.u?.windowUnknown ? windowUnknownHtml(rowSnap.u.windowUnknown) : '') + (rowSnap?.u ? heldFiveHourHtml(rowSnap.u, (k) => (rosterAccts.find((x) => x && x.id === k) || {}).name) + markTryHtml(rowSnap.u, a.name, a.id) : '');
      return { a, facts: { head: isSub ? [aEmail, plan] : ['API …' + (a.tail || '')], also: [mine.words || how, isSub ? '' : t('paid by use'), ...(isSub ? who.filter((w) => !(tokenSaid && w === t('long-lived token only'))) : []), a.originHost ? t('from {host}', { host: a.originHost }) : '', tokenSaid, !heldNames && sameNames.length ? t('the same account as {names}: one usage for both', { names: sameNames.join(', ') }) : ''].filter(Boolean), ownOn: mine.ownOn, where: where && where.names ? where : null, signIn: away && !elsewhere.length ? t('not logged in') : '', signInNow: () => this._reloginSubscription(a.id, a, refresh), tokenNow: () => this._oatDialog(a.id, a, refresh),
        snap: () => { const x = usageStamp && rosterUsageSnapshot({ usageSrc: usageStamp.src, usageKey: usageStamp.key }, { accounts: this._accountUsage, hostOwn: this._hostOwnUsage, hostAccounts: this._hostAccountUsage, estimates: this._usageEstimates }); return x ? { u: x.u, est: x.est } : null; } },
        html: rowHtml({ id: a.id, cls: (isDef ? 'is-default' : '') + (blocked ? ' acct-row-blocked' : '') + (reloginMade(a.id) ? ' acct-row-found' : ''), data: ` data-sub="${isSub ? '1' : ''}"${blocked ? ' data-blocked="1"' : ''}${hostSub ? ' data-hostsub="1"' : ''}${linked ? ' data-linked="1"' : ''} data-out="${!selectedHost && (signInOut(a) || a.serve?.state === 'lapsed') ? 1 : 0}"`, kind: isSub ? t('Subscription') : t('API key'), name: a.name || aEmail, tip: [a.name, ...(isSub ? [aEmail, plan] : ['API …' + (a.tail || ''), t('paid by use'), a.originHost ? t('from {host}', { host: a.originHost }) : '']), mine.words, where && where.short].filter(Boolean).join(' · '), note: a.note || '', more: poolMarksHtml(a, pools, accts.accounts, hues, ROSTER_ICONS), convs: convsHtml(a.id), words: mine.hot + words,
          asks: reloginAskHtml(a) + reloginDoneHtml(a), cell: rowSnap ? usageHtml(rowSnap.u, rowSnap.est, probeNote) : usageStamp && (heldKey || (usageStamp.src === 'accounts' && !away)) ? unreadUsageHtml() : '', cellAttrs: usageStampAttrs, star, menu: moreHtml(a.name || aEmail) }) };
    });
    this._placeRows(left, ctx, { rows, own: this._ownRows(ctx, 'claude') });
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
      if (name === null || name === undefined) return;   // (cancelled here is cancelled: nothing is stored. A name left empty is «Save», and the hub names it)
      try {
        const r = await fetchJson('/api/accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: key.trim(), name: (name || '').trim() }) });
        if (r?.account) showToast(t('Saved: {name}. One check lets Claude Code ask once whether it may use this key', { name: r.account.name }), { duration: 15000, action: { label: t('Check it'), run: () => { done(); this.createSession({ backend: 'claude', mode: 'terminal', cwd: '', openAt: this._openStartNow?.(), accountId: r.account.id, ephemeral: true }); } } });
        else showToast(r?.error || t('Save failed'), { type: 'error' });
      } catch { showToast(t('Save failed'), { type: 'error' }); }
      refresh();
    };
    const importable = !selectedHost && acct.cliKey?.present && !acct.cliKey.imported;
    const addAccount = (r) => {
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
        // (the new one first: it stood last, below twelve that are there already)
        items.push({ label: t('New subscription — log in on {host}…', { host: hostLabel }), action: () => { done(); this._addSubscription(selectedHost, hostLabel); } }, { separator: true });
        for (const sa of claudeAccts.filter((x) => x.type === 'subscription')) {
          const other = racct?.verdicts?.[sa.id]?.reason === 'held-identity-mismatch';   // B-9f45: its folder there holds ANOTHER account's sign-in — this item is the act that ends it
          if (!other && hostSubIds.includes(sa.id)) continue; // already on this host
          if (!other && hostOwnEmail && acctEmailOf(sa) === hostOwnEmail) continue; // IS the host's own login
          items.push({ label: t('Log in on {host} as “{name}”…', { host: hostLabel, name: sa.name }), action: () => {
            done();
            this._loginOnHostAs({ hostId: selectedHost, hostLabel, id: sa.id, name: sa.name });
          } });
        }
        if (items[items.length - 1].separator) items.pop();
      } else {
        // lane ui-plain-words agents-accounts-13: the usual way first, named so; the others after a line, each saying what it adds
        items.push({ label: t('Sign in with Claude (recommended)…'), action: () => { done(); this._openSignInCard(); } }, { separator: true });
        items.push({ label: t('Sign in to another subscription in a terminal…'), action: () => { done(); this._addSubscription(); } });
        // …and one that stands on another machine alone: without this line nothing here said that there is such a one (two readers of two opened this menu for it and closed it again)
        const there = (ctx.machines || []).filter((m) => !m.home && m.up !== false && ((ctx.factsOf(m).status || {}).claude || {}).installed), on = (m) => { done(); this._addSubscription(m.id, m.name); };
        if (there.length === 1) items.push({ label: t('New subscription — log in on {host}…', { host: there[0].name }), action: () => on(there[0]) });
        else if (there.length) items.push({ label: t('Sign in on another machine…'), title: t('The sign-in stays on that machine'), action: () => pageMenu(r, there.map((m) => ({ label: m.name, action: () => on(m) }))) });
        // Add a subscription straight as a LONG-LIVED TOKEN (B-211a) — no local
        // login needed, usable on any machine. Mints the account record then
        // opens the mint dialog directly (real request: 'why can only add oat
        // to an existing account').
        items.push({ label: t('Add by a long-lived token…'), action: () => { done(); this._addSubscriptionViaOat(); } });
      }
      // (this computer alone: each of the three adds an account here, whatever machine's card the menu was opened on: row B-6631)
      if (!selectedHost) items.push(
        { label: t('Add a pay-as-you-go account (Console)…'), action: () => { done(); this._addConsoleAccount(); } },
        { label: t('Add API key…'), action: addApiKey },
        // lane lg-providers U5 (B-d578): a THIRD PARTY's model (DeepSeek, Kimi, GLM, MiniMax, OpenRouter, your own) — this machine only
        { label: t('Add a third-party model…'), action: () => { done(); openProviderWizard({ backend: 'claude', programs: ctx.programs, onDone: refresh }); } },
      );
      // Pooled pseudo-account (local only): one switchable identity over the
      // logged-in subscriptions. Needs at least one to point at.
      if (!selectedHost && claudeAccts.some((x) => x.type === 'subscription' && (x.loggedIn || signinUnread(x)))) {
        items.push({ separator: true }, { label: t('New pool of accounts…'), action: () => { done(); this._createPoolDialog('claude', refresh); } });
      }
      pageMenu(r, items);
    };
    if (ctx.stale?.()) return; // a newer refresh took over mid-await
    ctx.head?.add({ tip: t('Add account…'), open: addAccount });
    row.append(left);
    body.appendChild(row);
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
      if (id === '__global__') { this._ownPress(e, ctx, 'claude', keyRow); return; }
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
          try { await api(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) }); showToast(email.trim() ? t('Saved: {email}', { email: email.trim() }) : t('Saved.')); }
          catch (err) { showToast(t('Could not save the email — {reason}', { reason: err?.message || t('server unreachable') }), { type: 'error' }); }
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
            if (r && r.success) { showToast(r.lapsed ? (inPools ? t('{name} answered, but nothing in the answer shows its subscription active again — the pool keeps skipping it', { name }) : t('{name} answered, but nothing in the answer shows its subscription active again', { name })) : inPools ? t('{name} answered — it is back in its pools', { name }) : t('{name} answered — its subscription is active again', { name })); const w = refreshUnsavedWords(r, { t, name }); if (w) showToast(w.text, { type: w.type, duration: 9000 }); }   // …and not saved yet (B-574d U2a)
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
        await this._pressDefault('claude', a || { id }, isDef, refresh, { ctx });
      } else if (e.target.closest('.acct-menu')) {
        // Redesign (2.178.0): Test/Rename/email/Remove live behind ⋯
        const r = e.target.closest('.acct-menu').getBoundingClientRect();
        const items = [
          { label: t('Check this account works'), action: doTest }, // lane ui-plain-words agents-accounts-10: what «Test» tests
          this._renameItem(a, refresh),
        ];
        // pool: Switch target / Members / Auto-switch / Hot - ONE block shared
        // with the Codex roster (_poolMenuItems, 2.369.18)
        if (a?.pooled) items.splice(0, 1, ...this._poolMenuItems(id, a, refresh, r));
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
          items.splice(1, 0, { label: a?.loggedIn ? t('Log in again on {host}…', { host: ctx.home.name }) : t('Log in on {host}…', { host: ctx.home.name }), action: () => this._reloginSubscription(id, a, refresh) }, ...this._runThereItems(ctx, 'claude', a).filter((x) => a.loggedIn || x.label !== t('Log in on {host}…', { host: ctx.home.name })));
        }
        if (isSub && !a?.pooled && a?.oat) items.push({ label: t('Subscription type…'), title: t('Which subscription this long-lived token belongs to — stated by a sign-in, or chosen here'), action: () => openOatShapeDialog({ id, name: a?.name || '', onSignIn: () => this._reloginSubscription(id, a, refresh), refresh }) }); // lane oat-add-door
        if (isSub && !a?.pooled) items.push({ label: a?.oat ? (oatExpiredBy(a) ? t('Use on every machine (long-lived token, expired)…') : t('Use on every machine (long-lived token)…')) : t('Use on every machine…'), title: t('With a long-lived token of its own it runs on each of your machines, without a sign-in on each'), action: () => this._oatDialog(id, a, refresh) });
        // lane account-reset-door: «I reset this account on Anthropic's site» — the whole account (each lane's own act is where
        // the lane is drawn: the usage popup); a claim, never a reading — its next reading confirms or corrects it
        if (isSub && !a?.pooled && !selectedHost && billingRow(a?.backend).usage === 'accounts') items.push({ label: t('I reset this account on Anthropic’s site…'), title: t('Mark every limit of this account as reset — unconfirmed until the next refresh reads them'), action: () => this._resetClaim?.(id, 'all') });
        if (isSub && a.loggedIn && (!a.email || a.emailDeclared)) items.push({ label: a.email ? t('edit email') : t('set email…'), action: doEmail });
        items.push(this._noteItem(a, keyRow));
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
        if (!selectedHost) items.push(...this._intoPoolItems(a, claudeAccts, refresh, r), ...this._excludeFromPoolItems(a, claudeAccts, refresh)); // one click into a pool, or off it (B-ad05)
        items.unshift(...this._starItems(keyRow));
        items.push(...this._rulesAndChecksItems('claude', { accountId: id, accountName: a?.name || '', selectedHost }));
        items.push({ separator: true }, this._removeItem(a, refresh));
        items.unshift(...reloginMenuItems(a, refresh));   // the row's question, first: the same two answers as under the row; answered: the way back
        pageMenu(r, items, keyRow);
      }
    };
  },
  });
}
