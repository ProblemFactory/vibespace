// THE CHANNELS PANEL (docs/design-communication-panel.zh.md §10; the a4 UI
// design docs/design-communication-panel-ui.md §4 — direction A, the Folders /
// Tasks idiom).
//
// The sidebar rail's `channels` panel: a bar (summary + the Outbox button
// carrying the awaiting count), one collapsible `folder-header` section per
// adapter (chevron · kind glyph · name · a 6px STATE DOT · conversations · ⋯),
// a status line ONLY when the adapter has something to say beyond
// "connected" (not connected / needs re-authorization / a re-authorization
// due within 7 days / disabled / failing / a withdrawn push claim), and the
// conversations as bordered `session-item-card` rows on ONE grid: line 1 =
// title + ONE freshness pill, line 2 = participants + the needs-you badges
// (awaiting outline pill, unread accent count), line 3 only when assigned.
// Every adapter VERB lives in the ⋯ menu (a `channel-adapter` contribution
// menu) — the a1 audit measured the verbs at 47–59 % of the panel's height.
//
// ON EVERY ROW A FRESHNESS CHIP. That chip is not decoration — it is this
// feature's honesty contract. A row says how often its evidence is gathered
// ("live" / "within 30s" / "4m ago" / "paused"), because
// that is the one number a user needs before handing something to a lane.
// Since 2026-09-26 a linked account is an AGGREGATED IM: there is no track
// step, every conversation is fetched on its own cadence (hot / warm / cold
// by activity, or the owner's "Refresh every ▸" override), and the chip IS
// that cadence. The CLAIM comes from the server's `freshnessClaim`, which resolves
// from the lane ACTUALLY carrying the row (`laneState` / `scanState`) — never
// from the adapter's static declaration, so a demoted or dead push lane draws
// the poll cadence it is really on (the `opencode-events` round-4 lesson: a
// lane that lies about being active is worse than no lane, because it turns
// the fallback off) — and the SENTENCE is composed here, in the language of
// the device reading it.
//
// ONE COLOUR PER MEANING (design §4.3): accent = needs you (unread fill,
// awaiting outline), green = live evidence, a neutral tint = an age, amber
// (`--warn-text`) = a warning, red = failed. Every glyph is an SVG from
// src/lib/icons.js (§17) — never a text symbol.
//
// XSS LAW: every string here is vendor- or peer-controlled and syncs to every
// client, so EVERYTHING renders through textContent. The only innerHTML is the
// icon library's own static SVG (`icon()`), never a string from the wire.
//
// THE MENUS AND THE GEAR ROW ARE CONTRIBUTIONS (src/lib/contributions.js), the
// same shape core's session-card / window / gear menus use — registered by the
// module that OWNS the feature, so gear-menu.js stays byte-identical to its
// pinned legacy row list.
import { fetchJson, showContextMenu, showToast, createModalShell, showConfirmDialog, escHtml, createPopover, stateLanded, heldWordsOf } from './utils.js';
import { t, deviceLocale } from './i18n.js';
import { keyFileWords } from './key-file-words.js';   // round 973: the accounts' key file is gone while their sign-ins still open
import { stampAt as when, clockOf, dateOf } from './page-time.js';
import { pushClaimOptions } from './value-words.js'; // lane ui-language: the push declaration's options, one list
import { needDoorButton, integrationDoor } from './need-line.js'; // lane ui-needs-a-button pick 5: the push steps' door
import { registerMenuItem, menuItems } from './contributions.js';
import { registerWindowType } from './window-types.js';
import { UI_ICONS } from './icons.js';
// the shared chrome primitives (one SVG helper, one textContent element, one house button)
import { icon, btn, noteLine, el as chanEl, convAvatar, accountBadge, warmAvatars } from './channel-chrome.js';
// lane channels-badges: ONE badge per account — the rows' corner and the account card's icon read the same record
import { accountBadges, INTERNAL_BADGE } from './channel-avatar.js';
// PURE, bundled directly (the task-color-seq / quota-model pattern). THE
// SENTENCE IS COMPOSED HERE (r2): `freshnessClaim` used to build it server
// side with no translator, so the chip this feature calls its honesty
// contract shipped ENGLISH-ONLY to a zh/ja UI — and the server cannot fix
// that, because the digest is broadcast to every client at once while the
// language is per DEVICE (localStorage).
import * as chanCaps from '../channel-caps.js';
import * as SR from '../channel-search.js';   // design 010 (PURE): coverage + the vendor tier's words
import { renderAroundRows } from './channel-window.js';   // design 010: the window's own row renderer, for the around sheet
// PURE, bundled: the credential `whyCode` → words (a3 i18n; the registry is
// already in the bundle for the Integrations window).
import * as R from '../integration-registry.js';
// a3 i18n: a route failure is worded by its CODE here, never by the engine's sentence.
import { routeErrorText, groupErrorText, statusTagParts, viewSwitchText } from './channel-words.js';
// g3 (design §22): the IM-first list's arithmetic and the group dialogs.
import { groupListRows, foldsFrom, GROUP_ADAPTER_ID, firstScreen, statusTag, listingTag, filterRows, internalBlock, isInternal } from './channel-groups-view.js';
import { accountFold, accountFoldDefault, accountFoldKey, accountMatches, accountsPartFold, channelsListStands, foldsToWrite, needsYou, oldMailNeedsYou } from './channel-groups-view.js';   // lane channels-fold-default
// design 008 (B-3cf8): the rows this panel HOLDS — the first read + every page read, keyed (PURE)
import { createRowStore, applyFirst, applyPage, applyBroadcast, listRows, focusRowsOf, ensureList, pageQueryOf, accountList, cardCount, archiveNotReady, archiveNoteState } from './channel-rows.js';
import { afterCursor, PAGE_MAX, listRowModel, attentionPolicy, ATTENTION_RULES, firstScreenSplit } from '../channel-focus.js';
// lane attention-predicate-shared (design q-044 decision 7): the first screen's 「需要我」 is the attention list's (PURE: the
// bands, the cap, the folds by band, the owner's switches — the For-you tray's own functions)
import { needsMe, settingsPolicy, bandKey, BANDS, CAP_KEY, FOLD_HEAD } from '../attention-model.js';
import { chipMode, titleMinText } from './title-chips.js'; // int214: a row's freshness pill folds (lane G), never cuts
import { clearedText } from './record-clear-ui.js'; // "Clear content…" (2026-09-28): a group row's cleared last line
import { showGroupMembersDialog, showGroupDetail, renameGroup, archiveGroup } from './channel-group-dialogs.js';
// R4: access and notification — two operations (Grant access… / Notify…),
// the grain menu, and the one-line summary a row draws.
import { showGrantAccessDialog, showNotifyDialog, showGrainMenu, assignmentSummary } from './channel-filter-editor.js';
import { offersPaths, accountSectionOrder, listNoteWords } from './webhook-view.js';   // lane webhook-l2-ui: an inbound door's account (its capability row)
import { showNewPathDialog, showJoinDialog } from './channel-webhook.js';
import { grainSummaryText, groupLastLine } from './channel-words.js';
import { seenGaps, gapsTold } from './channel-gaps.js';   // B-7169: which finished lines this page has shown, told with a Mark read
import { rowsShift } from './channel-paging.js';   // B-9506: the rows in view stay where they are
// P3: the reach/policy dialog (row menu) and the Outbox window (header button).
import { showReachDialog, showAccountReachDialog } from './channel-reach-editor.js';
import { showApiAccessDialog } from './channel-api-dialog.js';   // B-2198
import './channel-outbox.js';
// r4 (design-integrations-per-account, chunk 3): the account dialogs — every
// one the storage dialog component (src/lib/mounts-dialog.js, D1)
import { accountEnableDoor, showConnectAccountDialog, showReauthAccountDialog, showEditAccountDialog, showDuplicateAccountDialog, removeAccount, accountName, clientChipText, providerOf, purgeLeftText } from './channel-account-dialogs.js';
/** r2943 (B-92fc, L1): one removed account's leftovers on the first screen — what is left, and «Try again», the person's press (nothing
 *  removes it by itself; a second press while one runs waits for it — the control stays live) */
/** r3033 (bl-phone-ui's page, row 4): a removed account by its NAME as a person knows it — its service and the label they gave it (the
 *  mark keeps both); a mark without them (none this road writes) names the service its id starts with, never the whole id */
function removedName(p) {
  const n = p && p.name, svc = n && n.service ? n.service : String((p && p.id) || '').split(':')[0];
  return n && n.label && n.label !== svc ? `${svc} · ${n.label}` : svc;
}
/** r3033: a held store of the channels by its PLAIN name on the panel (each heads its sentence) — never its file's name: the table is
 *  keyed by the store's own name (the file without its extension; only the store names its files), a store it does not know keeps its own */
function heldName(file) {
  const plain = { index: t('The conversation list'), 'poll-stamps': t("The conversations' fetch times"), adapters: t('The channel accounts list'), outbox: t('The outbox'), groups: t('The agent groups list'), aliases: t('The names you gave people'), 'wake-pace': t("The agents' wake pace"), 'dispatch-ledger': t("The agent groups' delivery record"), 'purge-pending': t('The list of what removed accounts left on disk') };
  const stem = String(file || '').replace(/\.json$/, '');
  return plain[stem] || String(file || '');
}
function purgeLeftLine(p) {
  // B-360d r4666 (2): a row whose ONLY note is the poll times says what is not erased yet and that Try again asks for it now
  // r4995: the poll times have their own sentence beside the folders' (they DO leave by a landing or a start); while their file is
  // held (unread at this start) the sentence says so and promises no ask
  const folders = Array.isArray(p.left) ? p.left.filter((k) => k !== 'stamps') : p.left, owesStamps = Array.isArray(p.left) && p.left.includes('stamps');
  // r5016 (3): the sentence names the file that is held (the fetch times' own, or the conversation list); (4) a mixed row names the account once
  const stampsWords = p.stampsHeld === 'index' ? t("The removed account {name}: its conversations' fetch times are not erased from disk yet — the conversation list could not be read at this start; they are erased after the next start that reads it", { name: removedName(p) }) : p.stampsHeld ? t("The removed account {name}: its conversations' fetch times are not erased from disk yet — their file could not be read at this start; they are erased after the next start that reads it", { name: removedName(p) }) : t("The removed account {name}: its conversations' fetch times are not erased from disk yet — Try again asks for it now", { name: removedName(p) });
  const stampsAlso = p.stampsHeld === 'index' ? t("Its conversations' fetch times are not erased from disk yet either — the conversation list could not be read at this start; they are erased after the next start that reads it") : p.stampsHeld ? t("Its conversations' fetch times are not erased from disk yet either — their file could not be read at this start; they are erased after the next start that reads it") : t("Its conversations' fetch times are not erased from disk yet either — Try again asks for it now");
  const foldersWords = t('The removed account {name}: {left} could not be removed from disk — nothing removes it by itself', { name: removedName(p), left: purgeLeftText(folders) });
  const purgeNote = noteLine('chan-purge-left-note', owesStamps && Array.isArray(folders) && !folders.length ? stampsWords : owesStamps ? foldersWords + ' ' + stampsAlso : foldersWords, { warn: true });
  let busy = null;
  purgeNote.appendChild(btn(t('Try again'), () => {
    if (busy) return;
    busy = (async () => {
      const r = await fetchJson(`/api/channels/purge-left/${encodeURIComponent(p.id)}/retry`, { method: 'POST' });
      if (!r || r.error) showToast(routeErrorText(r), { type: 'error' });
      else if (r.done && r.stampsHeld) showToast(r.stampsHeld === 'index' ? t("The removed account {name}: its conversations' fetch times are not erased from disk yet — the conversation list could not be read at this start; they are erased after the next start that reads it", { name: removedName(p) }) : t("The removed account {name}: its conversations' fetch times are not erased from disk yet — their file could not be read at this start; they are erased after the next start that reads it", { name: removedName(p) }), { type: 'warn', duration: 9000 });   // r4995 / r5016 (3): the held family's own sentence, naming the file that is held
      else if (r.done && r.journalOwed) showToast(t('Removed "{name}" — some of its saved data is not erased from disk yet; it is erased when the disk takes the next write', { name: removedName(p) }), { type: 'warn', duration: 9000 });   // B-360d (r4642 (1)): its poll stamps not off the disk yet — the first removal's own words
      else if (r.done) showToast(t('The rest of the removed account {name} was removed from disk', { name: removedName(p) }));
      else showToast(t('{left} of the removed account {name} could still not be removed — it stays listed', { name: removedName(p), left: purgeLeftText(r.purgeLeft) }), { type: 'warn', duration: 9000 });
    })().catch(() => { }).finally(() => { busy = null; });
  }));
  return purgeNote;
}
import { enterSubmits } from './chat-enter-keys.js';
// B-5ab4 step 4 (lane lg-providers): THIS PAGE's OWN ID for the message search — one scan a requester and an account (two devices,
// two scans; a newer ask of this page supersedes only its own)
// 主开发 r10021 (M1): ONE id a DIALOG, never one a page — two dialogs side by side never share, stop or supersede each other's scan
const newSearchWho = () => { try { return crypto.randomUUID().replace(/-/g, '').slice(0, 16); } catch { return Math.random().toString(36).slice(2, 14); } };

/** A short, honest freshness chip. The server sends `{kind, state, seconds}`
 *  and `freshnessText` turns it into words: a claim whose `state` we do not
 *  recognise says `unknown` rather than inventing a number. ONE neutral pill
 *  for every age; green only for positive live evidence; dimmer when nothing
 *  is being gathered (`off` / `never`). */
function chip(freshness) {
  const el = document.createElement('span');
  const f = freshness || {};
  el.className = 'chan-chip' + (f.kind === 'live' ? ' chan-chip-live' : (f.state === 'off' || f.state === 'never') ? ' chan-chip-off' : '');
  // int214 (lane G's rule on a row): the pill's two forms — its words, or its glyph alone when the row cannot hold the
  // words beside a readable last message (fitRowPills); the sentence always rides the tooltip
  el.appendChild(icon('circle', 8, 'chan-chip-ic'));
  el.appendChild(chanEl('span', 'chan-chip-tx', chanCaps.freshnessText(f, { t, short: true }) || t('unknown')));
  el.title = `${chanCaps.freshnessText(f, { t }) || t('unknown')} — ${t('How fresh this row is — the lane actually carrying it, not the one the adapter declares.')}`;
  return el;
}

/** The section head's lane note — the lane's CODES in words (a3 i18n): a scan
 *  lane names its source, or the reason it has none, never the raw code.
 *  Since a4 it is the state dot's TOOLTIP (a1 D5: the raw lane code was the
 *  loudest thing on the head). */
function laneNote(lane) {
  if (!lane) return '';
  if (lane.via === 'scan') return lane.source ? `${t('scan')} · ${chanCaps.scanSourceText(lane.source, { t })}` : `${t('scan')} · ${chanCaps.laneWhyText(lane.why || 'no-source', { t })}`;
  if (lane.via === 'push') return t('push');
  return t('poll');
}

/** int214 (the coordinator's call B, lane G's chipMode): a chat row's freshness pill is WHOLE or it FOLDS to its glyph —
 *  the words while the last message beside them keeps TITLE_MIN_CHARS readable, else the glyph; never an ellipsis.
 *  One read pass (every width), then one write pass (the modes), so a fit never forces a layout per row. */
let pillCanvas = null;
function fitRowPills(scope) {
  const rows = scope ? scope.querySelectorAll('.chan-row-chat') : [];
  const plan = [];
  let font = null;
  for (const r of rows) {
    const who = r.querySelector(':scope > .chan-row-sub > .chan-row-who'), c = r.querySelector(':scope > .chan-row-sub > .chan-chip');
    if (!who || !c) continue;
    const cw = c.getBoundingClientRect().width;
    if (!cw) continue;   // hidden (the ≤160 px panel hides the pill) or not laid out
    if (c.dataset.mode !== 'icon') c._fullPx = cw;
    if (!Number.isFinite(c._fullPx)) continue;
    if (!font) { font = getComputedStyle(who).font; pillCanvas = pillCanvas || document.createElement('canvas'); }
    const g = pillCanvas.getContext('2d'); g.font = font;
    const text = who.textContent || '';
    plan.push([c, chipMode({ availablePx: who.getBoundingClientRect().width + cw, titlePx: who.scrollWidth, titleMinPx: g.measureText(titleMinText(text)).width, chipFullPx: c._fullPx, chipCompactPx: c._fullPx }) === 'icon' ? 'icon' : 'full']);
  }
  for (const [c, mode] of plan) if (c.dataset.mode !== mode) c.dataset.mode = mode;
}

async function api(pathname, init) {
  const r = await fetchJson(pathname, init);
  if (!r || r.error) { showToast(routeErrorText(r), { type: 'error', action: accountEnableDoor(r) }); return null; }   // B-7aef: a disabled account's refusal carries its Enable door
  return r;
}

function rowMenuCtx(app, conv) { return { app, conv }; }

// ── B-5ab4 step 3A U2 (lane lg-providers): THE EARLIER-MESSAGES WALK — the person's switch on the account card and in the
// window's menu. Every word is channel-caps walkLines' (PURE); the state is the latest digest's account rows (`walkKind`,
// `walkBounded`, `walk`), kept here for the window's menu, which is drawn from a conversation alone.
const walkState = new Map();   // adapterId -> {kind, bounded, walk}
const sizeWords = (b) => (b >= 1073741824 ? `${(b / 1073741824).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1048576))} MB`);
/** The press: start or stop — the account's (`convId` null) or one conversation's. r7863 (4): ONE toast, channel-caps walkPressToast's —
 *  a refusal as itself with the panel's Enable door on an account turned off (B-7aef, as the other road's), else the card's own first
 *  line over the answer (the engine answers once the press's first look is applied: «paused» on a hold, never «fetching»). */
async function walkPress(adapterId, convId, act) {
  const base = `/api/channels/${encodeURIComponent(adapterId)}${convId ? `/${encodeURIComponent(convId)}` : ''}/walk${act === 'stop' ? '/stop' : ''}`;
  const r = await fetchJson(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  const ws = walkState.get(String(adapterId)) || {};
  const toast = chanCaps.walkPressToast(r, { t, row: ws.row || {}, stamp: (ms) => dateOf(ms), size: sizeWords, errorText: (x) => routeErrorText(x) });
  if (!toast) return;
  if (toast.type === 'error') showToast(toast.text, { type: 'error', action: accountEnableDoor(r) });
  else showToast(toast.text, toast.type === 'warn' ? { type: 'warn' } : undefined);
}

// ── P1a: the adapter's own controls (design §10.1, §13, §14.5) ────────────
// The account card, the search, options, push. Every control reads a
// FACT the digest carries (`kinds[]`, `adapter.auth`, `adapter.credential`,
// `adapter.flow`, `adapter.presets`, `adapter.optionsSchema`) — nothing here
// branches on an adapter's kind (the contract suite's census), and every
// string a vendor or a peer could influence goes through textContent. The
// connect / re-authorize / edit / duplicate / remove DIALOGS are
// channel-account-dialogs.js (r4: the storage dialog component; the pre-r4
// wizard — its credential step, its stepper, its own flow dialog — is gone).

const JSON_HDR = { 'Content-Type': 'application/json' };
const post = (url, body) => api(url, { method: 'POST', headers: JSON_HDR, body: JSON.stringify(body || {}) });
const put = (url, body) => api(url, { method: 'PUT', headers: JSON_HDR, body: JSON.stringify(body || {}) });
const REAUTH_SOON_MS = 7 * 86400e3;

/** A compact "re-authorize in …" countdown; the CLOCK is an argument. */
export function reauthEta(expiresAt, now = Date.now()) {
  const ms = Number(expiresAt) - now;
  if (!Number.isFinite(ms)) return null;
  if (ms <= 0) return t('expired');
  if (ms < 2 * 3600e3) return t('{n}m', { n: Math.max(1, Math.round(ms / 60e3)) });
  if (ms < 72 * 3600e3) return t('{n}h', { n: Math.round(ms / 3600e3) });
  return t('{n}d', { n: Math.round(ms / 86400e3) });
}

function chanLine(cls, text) { const el = document.createElement('div'); el.className = cls; el.textContent = text; return el; }

/** The glyph a section carries: the built-in row is the robot; a channel whose
 *  rows are mail threads / mailboxes is mail; anything else is a chat. Read
 *  from the DIGEST'S FACTS (`builtin`, the rows' record `kind`), never an id. */
// ── THE ACCOUNT CARD (docs/design-integrations-per-account.zh.md r4 §2.5,
// §8.1 #1 / #3 / #6 / #7 / #10; lane integrations chunk 3). A section whose
// adapter is CONNECTABLE (`connectable` — a Lark / Gmail account, never the
// built-in watcher or a scan-only fixture) is drawn in the storage row's
// grammar, credential-first: the login IS the card — its dot, its client
// chip, a HEALTH line in the storage detail-line grammar (`[Gmail] Connected
// · Inbox · polling · N conversations · M unread · last sync <ago>`), and, when the sign-in died,
// the storage `.mounts-errline` with the mounts' auth-death sentence
// VERBATIM + the channel's why code in brackets (D8) and the primary
// `Re-authorize {provider}…` button. Its CHILDREN are ALL its conversations,
// as ↳ rows (the storage child-row grammar; 2026-09-26: an aggregated IM, no
// Track… step, the newest first and the rest behind "Show all"). Every
// dialog is the storage dialog component (channel-account-dialogs.js).
// Nothing here branches on a kind: the facts are the digest's.

/** The card's dot (§8.1 #1): connected → ok, the sign-in died → bad, no
 *  usable client → warn, never signed in / disabled → idle; a consent in
 *  flight → attn; a connected account failing its passes → warn. (Since
 *  2026-09-26 there is no "login only" state: a connected account fetches
 *  every conversation.) */
function accountDot(a) {
  const auth = a.auth || { state: 'unknown' };
  if (a.enabled === false) return 'idle';
  if (a.flow && a.flow.running) return 'attn';
  if (a.authState === 'expired') return 'bad';   // lane channel-reauth-visible: the dead sign-in, red until a pass goes through
  if (auth.state === 'connected') return a.consecutiveFailures >= 3 ? 'warn' : 'ok';
  if (auth.state === 'expired') return 'bad';
  if (auth.state === 'needs-credentials' || auth.state === 'vault-locked') return 'warn';
  return 'idle';
}
/** lane vault-e2e-password-fix-r2: THE VAULT'S LINE — a sign-in the LOCKED vault keeps closed: its sentence and its one
 *  verb, the vault's door (src/lib/vault-unlock.js listens) — never "expired", never "Re-authorize". */
const vaultLine = (a) => healthLine(a, t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)'), { warn: true, verbs: [btn(t('Unlock'), () => window.dispatchEvent(new CustomEvent('vs-vault-door')), 'mounts-btn-primary')] });
/** "{n} min ago" in the device's words (the keys the Usage window reads). */
function agoText(ms, now = Date.now()) {
  const s = Math.max(0, (now - Number(ms)) / 1000);
  if (!Number.isFinite(s)) return '';
  if (s < 60) return t('just now');
  if (s < 3600) return t('{n} min ago', { n: Math.round(s / 60) });
  if (s < 86400) return t('{n} h ago', { n: Math.round(s / 3600) });
  return t('{n} d ago', { n: Math.round(s / 86400) });
}
/** The HEALTH line (the storage row's detail line): `[type tag] words`. */
function healthLine(a, text, { warn = false, verbs = [] } = {}) {
  const line = document.createElement('div');
  line.className = 'chan-sec-health' + (warn ? ' chan-warn' : '');
  const tag = document.createElement('span');
  tag.className = 'mounts-typetag';
  tag.textContent = providerOf(a);
  const s = document.createElement('span');
  s.className = 'chan-sec-health-text';
  s.textContent = text;
  line.append(tag, s);
  for (const v of verbs) { v.classList.add('chan-sec-verb'); line.appendChild(v); }
  return line;
}
/** The storage error line: `Couldn’t connect: <sentence>` + (auth death) the button. */
function errLine(app, a, sentence, kinds) {
  const err = document.createElement('div');
  err.className = 'mounts-errline';
  err.textContent = t('Couldn’t connect:') + ' ' + sentence;
  err.title = sentence;
  const fix = document.createElement('button');
  fix.type = 'button';
  fix.className = 'mounts-btn mounts-btn-primary mounts-reauth-btn';
  fix.textContent = t('Re-authorize {provider}…', { provider: providerOf(a) });
  fix.onclick = (e) => { e.stopPropagation(); showReauthAccountDialog(app, a, { kinds }); };
  err.appendChild(fix);
  return err;
}
/** lane channel-reauth-visible (the owner 2026-10-23: 「进来之后账号行下方显示登录失效需要 reauth」): THE DEAD SIGN-IN'S RED LINE,
 *  first under the account's head — «Sign-in expired — re-authorize · <cause> · since <time>» + Reconnect (THE account's
 *  Re-authorize dialog: the same record — options, access rows, history kept); while a consent is in flight
 *  «Re-authorizing… (in the tab that opened)» + Cancel. Its own class (`.chan-sec-reauth`): a FOLDED section still shows
 *  it. A source with no login of its own (`verb: false`) says the words without a verb. null = the sign-in is not dead. */
function signinLine(app, a, kinds, { verb = true } = {}) {
  const text = chanCaps.signinLineText(a, { t, when: (ms) => rowTime(ms) });
  if (!text) return null;
  // lane lark-refresh-stall r2: a consent landed on a dead sign-in — «Signed in — verifying…» until its first request answers
  // (green: the red line and the item went with the landing; a refusal of that request turns it red ONCE with its own cause)
  if (a.authState === 'ok' && a.authVerifying === true) { const n = noteLine('chan-sec-note', text); n.dataset.chanVerifying = a.id; return n; }
  const el = document.createElement('div');
  el.className = 'chan-sec-reauth';
  el.dataset.chanReauth = a.id;
  el.dataset.state = a.authState;
  el.appendChild(icon('alert', 11));
  const s = document.createElement('span');
  s.className = 'chan-sec-reauth-text';
  s.textContent = text;
  s.title = text;
  el.appendChild(s);
  if (verb) {
    const b = a.authState === 'pending'
      ? btn(t('Cancel'), () => post(`/api/channels/adapters/${encodeURIComponent(a.id)}/auth/cancel`, {}))
      : btn(t('Reconnect'), () => showReauthAccountDialog(app, a, { kinds }), 'mounts-btn-primary');
    b.classList.add('chan-sec-reauth-btn');
    el.appendChild(b);
  }
  return el;
}
/** lane channel-row-notices (the owner 2026-10-23: 「这个提示最好不要常驻了，很丑陋；然后为啥我这里提示需要重新授权，重新授权干啥？」):
 *  THE ACCOUNT'S ⓘ FOLD — the lines that only inform (a parked push lane's cause and where its steps are, an optional
 *  re-authorization's gain) live here, closed by default, opened by ⓘ (per page session). null when there is nothing. */
function infoFold(a, lines) {
  if (!lines.length) return null;
  const f = document.createElement('div');
  f.className = 'chan-sec-details';
  f.dataset.chanMore = a.id;
  f.hidden = !INFO_OPEN.has(a.id);
  for (const l of lines) f.appendChild(l);
  return f;
}
/** The ⓘ that opens / closes the account's fold (its lines are already drawn — no redraw). */
function infoToggle(a, fold) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mounts-icon-btn chan-sec-info';
  b.dataset.chanInfo = a.id;
  b.title = t('Details');
  b.setAttribute('aria-label', t('Details'));
  b.setAttribute('aria-expanded', String(!fold.hidden));
  b.appendChild(icon('info', 12));
  b.onclick = (ev) => {
    ev.stopPropagation();
    // the fold IN THE DOCUMENT (a redraw may have kept the section's old nodes and moved this button into them)
    const sec = b.closest('.chan-sec');
    const f = (sec && sec.querySelector(`.chan-sec-details[data-chan-more="${CSS.escape(a.id)}"]`)) || fold;
    const open = f.hidden;
    f.hidden = !open;
    if (open) INFO_OPEN.add(a.id); else INFO_OPEN.delete(a.id);
    for (const x of (sec || document).querySelectorAll(`.chan-sec-info[data-chan-info="${CSS.escape(a.id)}"]`)) x.setAttribute('aria-expanded', String(open));
  };
  return b;
}
/** THE PUSH LANE'S STANDING STATE — `{line, details}`: ONE short plain line (null once the person said 「知道了」 to this very
 *  state — a changed state is shown again) + the fold's lines (the cause, the numbers, where the steps are — never a command).
 *  null = a healthy / off / unstarted lane says nothing. `kinds` = the digest's kinds (whose setup card has the steps). */
function pushNoticeParts(a, kinds) {
  const k = (kinds || []).find((x) => x && x.kind === a.kind) || null;
  const pn = a.push ? chanCaps.pushLaneNotice(a.push, a.lane, { t, now: Date.now(), steps: !!(k && k.pushSetup) }) : null;
  if (!pn) return null;
  const details = pn.details.map((s) => { const n = noteLine('chan-sec-note', s); n.dataset.chanPushDetail = a.id; return n; });
  // lane ui-needs-a-button pick 5: the «how to turn it on» line (the last detail of an unavailable lane drawn with steps) opens that card
  if (k && k.pushSetup && /^unavailable:/.test(String(pn.sig || '')) && details.length) { const d = integrationDoor(typeof window !== 'undefined' ? window.app : null, a.kind, { label: t('Open its setup card…'), kind: 'secondary' }); if (d) details[details.length - 1].append(' ', needDoorButton(d)); }
  if ((SEEN || {})[a.id] === pn.sig) return { line: null, details, verb: pn.verb };
  const n = noteLine('chan-sec-note', pn.line);
  n.dataset.chanPush = a.id;
  n.dataset.sig = pn.sig;
  if (pn.verb === 'redeclare') { const v = btn(t('Re-declare exclusive and retry'), () => put(`/api/channels/adapters/${encodeURIComponent(a.id)}`, { push: { claimedExclusive: 'exclusive' } })); v.classList.add('chan-sec-verb'); n.appendChild(v); }
  const ack = btn(t('Got it'), (ev) => { setSeen(a.id, pn.sig); ((ev && ev.target && ev.target.closest('[data-chan-push]')) || n).remove(); });   // the line in the document
  ack.classList.add('chan-sec-verb', 'chan-push-ack');
  n.appendChild(ack);
  return { line: n, details, verb: pn.verb };
}
/** THE LINES UNDER AN ACCOUNT'S HEAD — the health line when it is well, the
 *  error line + button when its sign-in died or its client is gone, a
 *  consent in flight, the countdown to a due re-authorization, a failing
 *  lane. Returns zero or more elements. */
function accountLines(app, a, kinds, { open = true } = {}) {   // `open`: the section is drawn open (r11839 M2: a folded section's notes are hidden)
  const out = [];
  const info = [];   // lane channel-row-notices: the ⓘ fold's lines
  let hl = null;
  const auth = a.auth || { state: 'unknown' };
  const provider = providerOf(a);
  const reauth = () => showReauthAccountDialog(app, a, { kinds });
  // the walk's lines (channel-caps walkLines) — r7863 (1): WHAT A PERSON SWITCHED ON, THE PERSON CAN SEE AND STOP: drawn on a connected
  // account always, and on every other (turned off, the vault locked, the sign-in expired) whenever a walk is on — its hold's words, its Stop
  const walkCard = () => {
    const wl = chanCaps.walkLines(a, { t, stamp: (ms) => dateOf(ms), size: sizeWords });
    return wl.lines.map((l, i) => {
      const n = noteLine('chan-sec-note', l.text, { warn: l.warn });
      n.dataset.chanWalk = a.id;
      if (i === 0 && wl.verb) { const v = btn(wl.verb === 'stop' ? t('Stop') : a.walkKind === 'all-mail' ? t('Fetch all earlier mail') : t('Fetch all earlier messages'), () => walkPress(a.id, null, wl.verb)); v.classList.add('chan-sec-verb'); v.dataset.chanWalkVerb = wl.verb; n.appendChild(v); }
      return n;
    });
  };
  const walkOn = !!(a.walk && a.walk.on);
  const missed = () => { const text = chanCaps.missedLineText(a, { t }); return text ? [noteLine('chan-sec-note', text)] : []; };   // B-7169: what was missed before is brought by itself
  let walkDrawn = false;
  if (a.enabled === false) {
    const n = noteLine('chan-sec-note', t('disabled'));
    const v = btn(t('Enable'), () => put(`/api/channels/adapters/${encodeURIComponent(a.id)}`, { enabled: true }));
    v.classList.add('chan-sec-verb'); n.appendChild(v);
    out.push(n);
    out.push(...missed());
    if (walkOn) out.push(...walkCard());   // r7863 (1): a walk that is on and will go on once the account is turned on
    return out;
  }
  const dead = signinLine(app, a, kinds);   // lane channel-reauth-visible: the dead sign-in, said first (its own Cancel while a consent runs)
  if (dead) out.push(dead);
  // lane lark-consent-chain: ONE press walking the vendor's consent pages — «Authorizing page 2/3…» + Cancel; a CONNECTED
  // account keeps its health line (what the earlier pages granted already works)
  const chainWords = chanCaps.consentChainText(a.consentChain, { t });
  const chainLine = () => { const n = noteLine('chan-sec-note', chainWords); n.dataset.chanChain = a.id; const v = btn(t('Cancel'), () => post(`/api/channels/adapters/${encodeURIComponent(a.id)}/auth/cancel`, {})); v.classList.add('chan-sec-verb'); n.appendChild(v); return n; };
  if (a.flow && a.flow.running && !(chainWords && auth.state === 'connected')) {
    if (!dead) out.push(healthLine(a, chainWords || t('Signing in…'), { verbs: [btn(t('Cancel'), () => post(`/api/channels/adapters/${encodeURIComponent(a.id)}/auth/cancel`, {}))] }));
  } else if (auth.state === 'vault-locked') {
    out.push(vaultLine(a));
  } else if (auth.state === 'connected') {
    // THE AGGREGATED IM's health line (2026-09-26): connected · the mailbox
    // scope (a declared choice's own words) · push or polling · N
    // conversations · M unread · last sync
    const bits = [t('Connected')];
    const f = (a.optionsSchema || [])[0];
    if (f && Array.isArray(f.choices) && f.choiceLabels) { const v = (a.options && a.options[f.key]) || f.default; if (v && f.choiceLabels[v]) bits.push(t(f.choiceLabels[v])); }
    else if (f && !(Array.isArray(f.choices) && f.choices.length)) { const v = (a.options && a.options[f.key]) || f.default; if (v) bits.push(String(v)); }
    const lane = a.lane || {};
    bits.push(lane.via === 'push' && lane.live ? (lane.carryContent ? t('push') : t('push + polling')) : t('polling'));
    const sc = a.scheduler || null;
    if (sc) { bits.push(t('{n} conversations', { n: sc.conversations })); if (sc.unread) bits.push(t('{n} unread', { n: sc.unread })); }
    // lane R5: the FIRST READ, how far and (at the account's per-second pace) how long
    const fr = sc ? chanCaps.firstReadText(sc, { t }) : '';
    if (fr) bits.push(fr);
    // "last sync" = the last GOOD pass; a failure is said on its own line
    // from the FIRST one, with the retry (lane R2 verify, 2026-09-26)
    const ps = chanCaps.passStateText(a, { t, now: Date.now() });
    if (ps.lastOkAt) bits.push(t('last sync {ago}', { ago: agoText(ps.lastOkAt) }));
    hl = healthLine(a, bits.join(' · '));
    // a refresh token that is RE-ISSUED at every automatic refresh (Lark) needs
    // no countdown while the instance runs — said here, on hover, once
    if (auth.renews) hl.title = t('The sign-in renews itself while this instance runs — re-authorize only if the instance is off for more than {days} days.', { days: Math.round((Number(auth.renewWindowMs) || 7 * 86400e3) / 86400e3) });
    out.push(hl);
    if (chainWords) out.push(chainLine());   // lane lark-consent-chain
    // B-5ab4 part B unit 2 (lane bl-vault): the fetch BY ITSELF, said only while it is held (paused: the disk; waiting: the vendor)
    const autoWords = chanCaps.autoFetchText(a.auto, { t, vendor: a.vendor ? t(a.vendor) : (a.label || a.kind) });
    if (autoWords) { const n = noteLine('chan-sec-note', autoWords); n.dataset.chanAuto = a.id; out.push(n); }
    if (auth.keyFile) { const n = noteLine('chan-sec-note', keyFileWords(auth.keyFile.code, auth.keyFile.file), { warn: true }); n.dataset.chanKeyFile = a.id; out.push(n); }
    const keptWords = chanCaps.autoKeptText(a.auto, { t });   // the account's kept attachments (unit 1's tally, read off the loop)
    if (keptWords) { const n = noteLine('chan-sec-note', keptWords); n.dataset.chanKept = a.id; out.push(n); }
    const unreadWords = chanCaps.autoUnreadText(a.auto, { t });   // the form's follow (主开发 r8539 (1)): conversations the keep pass passed by
    if (unreadWords) { const n = noteLine('chan-sec-note', unreadWords); n.dataset.chanUnread = a.id; out.push(n); }
    const agentsWords = chanCaps.agentsKeptText(a.auto, { t });   // B-3774 (b) (r8076 (2)): the files agents fetched through its api door — their own figure
    if (agentsWords) { const n = noteLine('chan-sec-note', agentsWords); n.dataset.chanAgentsKept = a.id; out.push(n); }
    // owner ruling (2026-09-28): the HELD sign-in lacks the reactions read scope — "can be read after one Re-authorize",
    // or (the last consent was narrowed because the vendor refused it) the vendor's refusal BY NAME; one verb.
    // lane lark-search-poll (§5.3): ONE line for EVERY declared grant the sign-in lacks — an account predating both lanes
    // reads "One Re-authorize adds: reading reactions · new-message search and single chats" (a server before the grant
    // list sends only `reactionsGrant` — its own line, as before)
    const vendorW = a.vendor ? t(a.vendor) : (a.label || a.kind);
    // lane channel-names-readable: a sign-in KNOWN not to read people's profiles says it on its own line below — the
    // grants line does not say "reading people's profiles" a second time
    const nl = chanCaps.namesText(a.namesReadable, { t });
    // lane lark-consent-chain: while a chain walks, its pages ARE the «N more» — that line waits for the chain's end
    const grantsNow = Array.isArray(a.grants) && chainWords ? a.grants.filter((g) => !(g && g.what === 'more')) : a.grants;
    const gl = Array.isArray(grantsNow) ? chanCaps.grantsText(nl ? grantsNow.filter((g) => !(g && g.what === 'people')) : grantsNow, { t, vendor: vendorW }) : { text: chanCaps.reactReadText(a.reactionsGrant, { t, vendor: vendorW }), warn: !!(a.reactionsGrant && a.reactionsGrant.refused && a.reactionsGrant.refused.length) };
    if (gl.text) {
      const n = noteLine('chan-sec-note', gl.text, { warn: gl.warn });
      n.dataset.chanRxRead = a.id;
      n.dataset.chanGrants = a.id;
      const v = btn(t('Re-authorize'), reauth); v.classList.add('chan-sec-verb'); n.appendChild(v);
      // lane channel-row-notices (ADDENDUM 1): an optional re-authorization nothing shipped needs lives under ⓘ
      (gl.fold ? info : out).push(n);
    }
    // lane channel-names-readable (userW: "Channels cannot find my conversation with" a colleague): the sign-in holds no
    // permission to read people's profiles — said HERE with its one verb, never only in the server's log
    if (nl) {
      const n = noteLine('chan-sec-note', nl, { warn: true });
      n.dataset.chanNames = a.id;
      const v = btn(t('Re-authorize'), reauth); v.classList.add('chan-sec-verb'); n.appendChild(v);
      out.push(n);
    }
    // lane lark-search-poll: THE CHANGE FEED's line (its state, the measurement, a park by name) + the catch-up's count
    if (a.feed) {
      // lane lark-p2p: a back-off names its END on this device's clock face ("until 03:28")
      const clock = (ms) => clockOf(ms);
      const fl = chanCaps.feedText(a.feed, { t, vendor: vendorW, now: Date.now(), clock });
      if (fl) {
        // lane lark-search-miss (owner 2026-10-11): the measurement's state is ONE QUIET line — a demotion is no warning (the
        // per-chat poll carries every message meanwhile); only a refusal and a failing search keep the warning style
        const n = noteLine('chan-sec-note', fl, { warn: a.feed.state === 'refused' || (a.feed.state === 'backoff' && a.feed.why === 'failed') });
        n.dataset.chanFeed = a.id;
        // its FACTS are the tooltip: the live numbers, the named misses with their class, the learned overlap, the topic checks
        const facts = chanCaps.feedFactsText(a.feed, { t, clock });
        if (facts) n.title = facts;
        if (a.feed.state === 'refused' && a.feed.why === 'forbidden') { const v = btn(t('Re-authorize'), reauth); v.classList.add('chan-sec-verb'); n.appendChild(v); }
        out.push(n);
        // lane lark-p2p verify r1: the hits the search returned that this version could not read are SAID on the card, with
        // the fields — its own line below the feed's (it used to be the line's tooltip: invisible on a phone, unread on a
        // desktop, while a feed dropping 89 % of what it finds is a silent failure); the shape park's line says them itself
        const un = a.feed.state === 'refused' && a.feed.why === 'shape' ? '' : chanCaps.feedUnreadableText(a.feed, { t });
        if (un) { const u = noteLine('chan-sec-note', un); u.dataset.chanFeedUnreadable = a.id; out.push(u); }
      }
      const cl = chanCaps.feedCatchUpText(a.feed.catchUp, { t });
      if (cl) { const n = noteLine('chan-sec-note', cl); n.dataset.chanFeedCatchup = a.id; out.push(n); }
      const tl = chanCaps.feedTopicsText(a.feed, { t, stamp: (ms) => when(ms, { words: true }), now: Date.now() });   // B-7169
      if (tl) out.push(noteLine('chan-sec-note', tl));
      // B-2f6c: how far back the feed read after a gap (a dead sign-in, a Disconnect, a restart) — said for a day
      const rl = chanCaps.feedResumeText(a.feed, { t, stamp: (ms) => when(ms, { words: true }), now: Date.now() });
      if (rl) { const n = noteLine('chan-sec-note', rl); n.dataset.chanFeedResume = a.id; out.push(n); }
    }
    // design 012 (Slack S1): an account whose vendor's terms take the local copy with it says WHERE the copy lives and who
    // reads it (the owner's Q2: agents read what the person can see — the model provider is named); the setup report's
    // facts the person must know: the free plan's hidden history, the distributed-app history cap (an alarm)
    if (a.retention === 'purge-on-remove') { const n = noteLine('chan-sec-note', t('Stored on this server. Messages an agent reads are sent to that agent’s model provider (Anthropic for Claude, OpenAI for Codex) to answer, not for training. Removing the account deletes this copy.')); n.dataset.chanCopy = a.id; out.push(n); }
    const probes = a.setup && a.setup.probes ? a.setup.probes : null;
    if (probes && probes.planLimited === true) { const n = noteLine('chan-sec-note', t('Free plan: {vendor} hides messages older than 90 days.', { vendor: vendorW })); n.dataset.chanPlan = a.id; out.push(n); }
    if (probes && probes.historyTier === 'limited-15') out.push(noteLine('chan-sec-note', t('{vendor} serves this app only 15 messages a minute (the limit for an app shared outside its workspace) — make your own app from the Connect link in this workspace.', { vendor: vendorW }), { warn: true }));
    const left = Number(auth.expiresAt) - Date.now();
    const eta = auth.expiresAt ? reauthEta(auth.expiresAt) : null;
    // a sliding token shows its countdown only once renewals have STOPPED (<1 day left)
    if (eta && left < (auth.renews ? 86400e3 : REAUTH_SOON_MS)) {
      // lane channel-row-notices: when it expires and that one re-authorization before then keeps it — warn only once overdue
      const rw = chanCaps.reauthWhyText('expiring', left <= 0 ? 'overdue' : auth.renews ? 'renewals-stopped' : 'expires', { eta }, { t });
      const n = noteLine('chan-sec-note', rw.text, { warn: rw.warn });
      n.dataset.chanExpiring = a.id;
      const v = btn(t('Re-authorize'), reauth); v.classList.add('chan-sec-verb'); n.appendChild(v);
      out.push(n);
    }
    // the VENDOR BUDGET, said with its numbers while it is spent (§6.2)
    const bt = a.budget ? chanCaps.budgetText(a.budget, { t }) : '';
    if (bt) out.push(noteLine('chan-sec-note', bt, { warn: true }));
    // lane gmail-quota-share: the vendor refused, so polling slowed itself — the ceiling, when, the shared-bucket possibility, back by
    const lb = a.budget ? chanCaps.learnedBudgetText(a.budget, { t, vendor: a.vendor ? t(a.vendor) : '' }) : '';
    if (lb) out.push(noteLine('chan-sec-note', lb, { warn: true }));
    // B-5ab4 step 3A U2: the earlier-messages walk — its record in plain words and the person's switch (no control where the hub
    // keeps history bounded, none where nothing earlier exists at a vendor — that said in one line)
    out.push(...walkCard()); walkDrawn = true;
    // a failing pass BEFORE the third failure (the "For you" line below takes over from there)
    if (ps.note && !(a.consecutiveFailures >= 3)) out.push(noteLine('chan-sec-note', ps.note, { warn: true }));
  } else if (auth.state === 'expired') {
    // D8: the mounts' auth-death sentence VERBATIM (its nouns the channel's), the channel's why CODE in brackets — unless the
    // red line above already says it (lane channel-reauth-visible: one sentence, one Reconnect)
    if (!dead) out.push(errLine(app, a, `${t('connected but the sign-in has expired or been revoked — conversations come from cache while every fetch fails; re-authorize to fix')} (${auth.why || 'needs-reauth'})`, kinds));
  } else if (auth.state === 'needs-credentials') {
    const cred = a.credential || {};
    const why = R.credentialWhyText({ whyCode: cred.whyCode || auth.whyCode || null, whyParams: cred.whyParams || auth.whyParams || null }, { t }) || chanCaps.authWhyText('no-credentials', { t });
    out.push(errLine(app, a, `${t('no usable OAuth client')} — ${why}`, kinds));
  } else {
    out.push(healthLine(a, t('Not connected — sign in to fetch its conversations.'), { verbs: [btn(t('Connect'), reauth, 'mounts-btn-primary')] }));
  }
  // U3c unit C (主开发 r11120 C1–C3): THE OLDER MAILS' RUN — ONE quiet line on this account's own page (the engine's facts, built off
  // its loop; nothing while the run is dark); never a card, a push, a toast or an item; an end line stands until the page was seen once
  { const om = a.oldMail ? chanCaps.oldMailLineText(a.oldMail, { t, vendor: a.vendor ? t(a.vendor) : (a.label || a.kind) }) : ''; if (om && oldMailLineShown(a.id, a.oldMail, open)) { const n = noteLine('chan-sec-note', om); n.dataset.chanOldMail = String(a.oldMail.line); out.push(n); } }
  out.push(...missed());
  if (walkOn && !walkDrawn) out.push(...walkCard());   // r7863 (1): the vault locked, the sign-in expired, no client, signing in — a walk that is on is drawn with its hold's words and its Stop
  if (a.lastAuthError && !(a.flow && a.flow.running)) out.push(noteLine('chan-sec-note', t('Last connect failed: {error}', { error: a.lastAuthError }), { warn: true }));
  // lane slack-grid-identity: an ACCEPTED sign-in whose vendor now names the organisation the workspace joined says so —
  // the same account, its identity learned the organisation (the engine's `lastAuthNote`; the next sign-in clears it)
  if (!a.lastAuthError && auth.state === 'connected' && a.lastAuthNote && a.lastAuthNote.code === 'enterprise-learned') { const n = noteLine('chan-sec-note', t('Re-authorized (the workspace is now in an Enterprise organisation)')); n.dataset.chanAuthNote = a.id; out.push(n); }
  if (a.consecutiveFailures >= 3 && a.lastPass && auth.state === 'connected') {
    const s = t('{n} failed passes ({code})', { n: a.consecutiveFailures, code: chanCaps.errorCodeText((a.lastPass && a.lastPass.code) || 'failed', { t }) });
    const retry = a.lastPass.ok === false ? chanCaps.passStateText(a, { t, now: Date.now() }).note : '';
    out.push(noteLine('chan-sec-note', s + (a.lastPass.error ? ` — ${a.lastPass.error}` : '') + (retry ? ` — ${retry}` : '') + (a.failureItem ? ` — ${t('a "For you" item was filed')}` : ''), { warn: true }));
  }
  // lane channel-row-notices: a parked / demoted push lane is ONE short plain line the person can put away (「知道了」, kept
  // per instance until the state changes); its cause, its numbers and where the steps are wait under ⓘ — the install
  // command and the console steps live on the setup card (⚙ → Integrations) and in Diagnostics, never on the row
  const pp = pushNoticeParts(a, kinds);
  if (pp && pp.line) out.push(pp.line);
  if (pp) info.push(...pp.details);
  // its ⓘ rides the health line and the standing line (a row with neither — not connected, the line put away — has no fold)
  const fold = infoFold(a, info);
  if (fold && (hl || (pp && pp.line))) {
    if (hl) hl.appendChild(infoToggle(a, fold));
    if (pp && pp.line) pp.line.insertBefore(infoToggle(a, fold), pp.line.querySelector('.chan-push-ack'));
    out.push(fold);
  }
  return out;
}
/** The ⋯ item "Open conversation window": the account's most recently
 *  active conversation. */
function openConversationOf(app, convs) {
  const list = (convs || []).filter((c) => !c.unlisted).sort((x, y) => (y.lastAt || 0) - (x.lastAt || 0));
  if (list[0]) app.openChannel(list[0].adapterId, list[0].id);
}

/** SEARCH ONE ACCOUNT's messages (2026-09-26, design §6.5): the server reads
 *  the local logs asynchronously with a byte cap; a result opens its
 *  conversation. Every string is vendor text ⇒ textContent only. */
function showSearchDialog(app, a, { q: initial = '', convId = null, convTitle = '', group = false, hits: agentHits = null, memo: agentMemo = null, searchedAt = 0 } = {}) {
  // R3 (§23): the first screen's filter hands its words to EVERY connected account's search (`a` = a list)
  const accounts = Array.isArray(a) ? a.filter(Boolean) : [a];
  // lane channel-search-view (.212): an AGENT'S search row opens here — pre-filled and run, scoped to its conversation
  // (`convId`; "Search all conversations" drops the scope), or unscoped and grouped by conversation (the card's tail)
  let scope = convId ? { convId: String(convId), title: String(convTitle || convId) } : null;
  const titleText = () => (scope ? t('Search: {q} — {conversation}', { q: initial, conversation: scope.title }) : scope === null && (convId || group) ? t('Search: {q}', { q: initial })
    : accounts.length === 1 ? t('Search messages — {label}', { label: accounts[0].label || accounts[0].id }) : t('Search messages…'));
  // THE SUBJECT (lane dialog-yield r5): the account SET, the words, the conversation scope and an agent card's own search — `a` is a
  // LIST for both pre-filled callers, so 37c1b566's `${a.id}` was «undefined» for every one of them: «bar» raised foo's results, a
  // second agent card showed the first card's hits. Two searches are two forms side by side (`beside`): results are a view the
  // person may compare, nothing in one is lost to the other; the same search asked again is raised
  const subject = JSON.stringify([accounts.map((x) => x && x.id).sort(), convId || '', !!group, initial, agentMemo || '', searchedAt || 0]);
  // not the subject: convTitle — the scope's display name (its id is convId) // not the subject: agentHits — the card's own hits, named by its memo + when it searched
  const { dialog, body, close, raised, ready } = createModalShell({ id: 'chan-search-dialog', key: subject, beside: true, title: titleText(), dialogClass: 'chan-dialog chan-search', escapeToClose: true, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  const row = document.createElement('div');
  row.className = 'chan-search-row';
  const input = document.createElement('input');
  input.type = 'search'; input.className = 'chan-opt-input'; input.placeholder = t('Words to find in this account\'s messages');
  input.spellcheck = false;
  const go = btn(t('Search'), null, 'mounts-btn-primary');
  // B-5ab4 step 4: STOP while the slices run (hidden otherwise); this page's own id, one scan a requester (`who`)
  const searchWho = newSearchWho();   // r10021 M1: this dialog's own id
  let stopNow = () => {};
  const stopBtn = btn(t('Stop'), () => stopNow());
  stopBtn.classList.add('chan-search-stop'); stopBtn.hidden = true;
  const postStop = () => { fetch('/api/channels/search/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ who: searchWho }) }).catch(() => {}); };
  row.append(input, go, stopBtn);
  if (scope) {
    const all = btn(t('Search all conversations'), () => { scope = null; all.remove(); const h = dialog.querySelector('h3'); if (h) h.textContent = titleText(); run(); });
    all.classList.add('chan-search-all');
    row.appendChild(all);
  }
  const status = chanLine('chan-flow-status', '');
  const list = document.createElement('div');
  list.className = 'chan-search-results';
  body.append(row, status, list);
  // design 010 (B-c9be): TWO SECTIONS — the saved copy at once ("Saved messages" + what it covered), then the vendor's
  // own search over its whole history on the SAME press ("Older messages — from Lark's search"), each hit marked "Not
  // saved here"; the end of section two loads its next page on scroll (a sentinel one screen ahead, a skeleton row —
  // the owner's rule: no "Show more"). Section two is built BELOW section one before anything lands: nothing in
  // section one ever moves. A press is the person's intent; typing, opening, the panel's filter box ask nothing.
  let gen = 0, observer = null;
  const aroundCache = new Map();   // the sheet's records, for the dialog's life (never stored)
  const vendorOf = (acc) => (acc.vendor ? t(acc.vendor) : (acc.label || acc.kind || acc.id));
  let curQ = '';
  // .212: the words a hit matched, MARKED — pieces by textContent, the mark a library element (PURE SR.matchParts)
  const markInto = (node, text) => { for (const p of SR.matchParts(text, curQ)) { if (!p.hit) { node.appendChild(document.createTextNode(p.text)); continue; } const m = document.createElement('mark'); m.className = 'chan-search-mark'; m.textContent = p.text; node.appendChild(m); } };
  const hitRow = (acc, head0, who0, text0, extra) => {
    const it = document.createElement('div');
    it.className = 'chan-search-hit';
    const head = document.createElement('div');
    head.className = 'chan-search-head';
    const ti = document.createElement('b'); ti.textContent = head0;
    const who = document.createElement('span'); who.className = 'chan-search-who'; who.textContent = who0;
    if (head0) head.appendChild(ti);   // .212: scoped / grouped — the conversation is said once, a hit is author · time · words
    head.appendChild(who);
    if (extra) head.appendChild(extra);
    const tx = document.createElement('div'); tx.className = 'chan-search-text'; markInto(tx, text0);
    it.append(head, tx);
    return it;
  };
  const section = (cls, words) => {
    const sec = document.createElement('div'); sec.className = 'chan-search-sec ' + cls;
    const h = document.createElement('div'); h.className = 'chan-search-sec-head'; h.textContent = words;
    const note = document.createElement('div'); note.className = 'chan-search-cov';
    const rows = document.createElement('div'); rows.className = 'chan-search-rows';
    sec.append(h, note, rows);
    list.appendChild(sec);
    return { sec, h, note, rows };
  };
  const openAround = async (acc, hit) => {
    const { body: sb, close: sclose, raised } = createModalShell({ id: 'chan-around-sheet', key: `${acc && acc.id}:${hit.convId}:${hit.vendorId}`, title: t('Around this message'), dialogClass: 'chan-dialog chan-around', escapeToClose: true, kind: 'form' });
    if (raised) return;   // raised: the same subject's form, as it was
    const note = chanLine('chan-flow-status', t("This is {vendor}'s history — VibeSpace did not save it", { vendor: vendorOf(acc) }));
    // lane around-sheet-fix (the owner's 2026-10-03 screenshot: names cut at the left, the avatar ON the name and the first
    // line, a sideways scrollbar): the rows sit in THE WINDOW'S LIST CLASS — `.chanmsg` lays out against its gutter
    // (`--chan-gutter`, undefined outside it ⇒ the row's padding fell to 0 under a −6 px margin) and its padding (the outbox's way)
    const box = document.createElement('div'); box.className = 'chanwin-list chan-around-list';
    sb.append(note, box);
    if (hit.known) { const open = btn(t('Open the conversation'), () => { sclose(); close(); app.openChannel(acc.id, hit.convId); }, 'mounts-btn-primary'); open.classList.add('chan-around-open'); sb.appendChild(open); }
    const k = `${acc.id}\u0000${hit.convId}\u0000${hit.vendorId}`;
    let x = aroundCache.get(k);
    if (!x) {
      box.appendChild(chanLine('chan-search-cov', t('Loading the messages around it…')));
      x = await fetchJson(`/api/channels/${encodeURIComponent(acc.id)}/${encodeURIComponent(hit.convId)}/around?msg=${encodeURIComponent(hit.vendorId)}&at=${encodeURIComponent(hit.at)}`);
      if (x && x.ok) aroundCache.set(k, x);
    }
    box.textContent = '';
    if (!x || !x.ok) { box.appendChild(chanLine('chan-search-cov', x && x.code ? routeErrorText(x) : t('Could not read the messages around it'))); return; }
    for (const r of renderAroundRows(x.records || [], { focus: hit.vendorId, gaps: x.gaps })) box.appendChild(r);
    // the found row CENTRED IN THE LIST, vertically only (`scrollIntoView` also scrolls every ancestor, the page included)
    const f = box.querySelector('.chanmsg-found');
    if (f) { const br = box.getBoundingClientRect(), fr = f.getBoundingClientRect(); box.scrollTop += (fr.top - br.top - box.clientTop) - (box.clientHeight - fr.height) / 2; }
  };
  // lane vendor-search-memo (.230): `how === 'open'` = the dialog opening pre-filled (an agent's row, the panel's
  // "Search messages for …") — the saved copy, and section two only from the account's memo (`peek`): never the vendor
  const run = async (how) => {
    const opening = how === 'open';
    const q = input.value.trim();
    if (q.length < 2) { status.textContent = t('Type at least 2 characters.'); return; }
    if (go.disabled) return;   // a held Enter key: one press at a time (the server's 2 s floor is the belt)
    const my = ++gen;
    const sc = scope;
    curQ = q;
    if (observer) { observer.disconnect(); observer = null; }
    go.disabled = true; status.textContent = t('Searching…');
    list.textContent = '';
    const s1 = section('chan-search-saved', t('Saved messages'));
    // B-5ab4 STEP 4 (lane lg-providers, 主开发 r9495 / r9583): THE CAP SLICED — every account's FIRST slice at once (its hits shown at
    // once, newest first), then the NEXT slices asked by themselves (no button), each adding its hits in their place and moving the
    // line («Searching… N of M conversations read») until every account's last log — «No message matches.» ONLY then. Stop (its own
    // button while it runs; the dialog closed; new words — the engine supersedes this requester's scan) ends it between two windows.
    // At the hits' bound (the newest hundred: the hundredth's instant at or after every account's next log) nothing further is read.
    const sliceUrl = (acc, from) => `/api/channels/search?adapter=${encodeURIComponent(acc.id)}&q=${encodeURIComponent(q)}${sc ? `&conv=${encodeURIComponent(sc.convId)}` : ''}&slice=1&who=${encodeURIComponent(searchWho)}&press=${my}${from ? `&from=${encodeURIComponent(from)}` : ''}`;
    const answers = await Promise.all(accounts.map((acc) => fetchJson(sliceUrl(acc, null)).then((x) => ({ acc, x }))));
    if (my !== gen) return;
    go.disabled = false;
    const bad = answers.find(({ x }) => !x || x.error);
    if (bad && answers.every(({ x }) => !x || x.error)) { status.textContent = routeErrorText(bad.x); return; }
    const LIMIT = 100;
    const hits = [], seen = new Set(), per = new Map(), savedKeys = new Set();   // savedKeys: section one's hits in section two's key (V6), every slice's
    const atOf = (h) => Number(h.record && h.record.at) || 0;
    const take = (acc, x) => {
      const p = per.get(acc.id) || { read: 0, total: 0, unread: 0, next: null, nextAt: null };
      per.set(acc.id, p);
      // 主开发 r10021 (M3): an answer that failed (the hub restarted, the network dropped, any refusal) is never «that account done»: it is
      // said with its cause, the coverage bounded to what was read, and «No message matches.» never drawn while any account failed
      if (!x || x.error) { p.failed = routeErrorText(x); p.next = null; return; }
      const c0 = x.files === undefined && x.coverage ? SR.coverageOf(x.coverage) : null;   // an answer of the release's shape (one whole pass, its own coverage)
      p.read += c0 ? c0.scanned : Number(x.files) || 0; p.total = Math.max(p.total, c0 ? c0.total : Number(x.total) || 0); p.unread += Number(x.unread) || 0;
      if (c0 && c0.capped) p.capped = true;
      p.next = x.next || null; p.nextAt = x.nextAt == null ? null : Number(x.nextAt);
      if (x.arrived !== undefined) { p.arrived = x.arrived; p.rewritten = Number(x.rewritten) || 0; }   // r10121: the walk's END — what arrived while it ran
      // a log rewritten under a paused walk is read again whole (r10121 (2)): a hit seen twice is dropped by its key
      for (const hit of x.results || []) { const k = `${acc.id}\u0000${hit.convId}\u0000${(hit.record && hit.record.vendorId) || ''}\u0000${atOf(hit)}`; if (!seen.has(k)) { seen.add(k); hits.push({ ...hit, adapterId: acc.id }); savedKeys.add(SR.searchHitKey(acc.id, hit.convId, hit.record && hit.record.vendorId)); } }
    };
    for (const { acc, x } of answers) take(acc, x);
    let ended = null;   // 'stop' | 'bound'
    const boundReached = () => {
      if (hits.length < LIMIT) return false;
      hits.sort((m, n) => atOf(n) - atOf(m));
      const edge = atOf(hits[LIMIT - 1]);
      for (const p of per.values()) if (p.next && p.nextAt != null && p.nextAt > edge) return false;   // r10021 R8: a log with no time is older than every hit
      return true;
    };
    // lane ui-plain-words (channels-accounts-1): «No message matches.» only when NOTHING more is coming — an account that also
    // searches its own vendor fills section two below; then the empty SAVED section says it in its own note, never the top line
    const vendorAsked = answers.some(({ x }) => x && !x.error && x.vendorSearch);
    // .212: the agent's hits the saved copy no longer holds (a search older than its window); lane search-card-open
    // (.233; the owner: 「既然 agent 进行了搜索说明 vibespace 已经获取到了相关 data，为啥我点不开？」): no longer a count at the
    // top — section two's head says it and SHOWS them from the memo (the agent's own answer read first, then 'all',
    // then this conversation's), each with its context; nothing remembered ⇒ said, beside "Search again"
    const fromAgent = q === initial && ((Array.isArray(agentHits) && agentHits.length > 0) || !!agentMemo);
    let gone = 0;
    if (sc && fromAgent) {
      const have = new Set(hits.map((h) => String((h.record && h.record.vendorId) || '')));
      gone = agentHits.filter((h) => h && !have.has(String(h.msgId))).length;
    }
    const grouped = group && !sc;
    const ck = (h) => `${h.adapterId}\u0000${h.convId}`;
    const draw = (running) => {
      hits.sort((m, n) => atOf(n) - atOf(m));
      const shown = hits.slice(0, LIMIT);
      const more = hits.length > LIMIT;   // r10021 R8: «more exist» only when more are held; at the bound the coverage says what was read
      const failed = [...per.values()].filter((p) => p.failed);
      const cov = { read: 0, total: 0, unread: 0 };
      for (const p of per.values()) { cov.read += p.read; cov.total += p.total; cov.unread += p.unread; }
      // r10121 (4): while the walk runs what it holds is never drawn as the newest or the whole — «N found so far», the line beside it how far
      status.textContent = shown.length ? (running ? t('{n} found so far', { n: shown.length }) : more ? t('{n} results — more exist; narrow the words', { n: shown.length }) : t('{n} results', { n: shown.length })) : running ? t('Searching…') : failed.length ? t('The search could not finish: {why}', { why: failed[0].failed }) : vendorAsked ? '' : t('No message matches.');
      // lane channel-names-readable: nothing matched words with letters on an account whose people's names cannot be read
      const blind = !running && !shown.length && /\p{L}/u.test(q) ? accounts.find((acc) => acc && acc.namesReadable && acc.namesReadable.ok === false) : null;
      if (blind) status.textContent = failed.length ? [status.textContent, chanCaps.namesSearchText(blind.namesReadable, { t })].join(' · ') : chanCaps.namesSearchText(blind.namesReadable, { t });   // the page's should (r10120): never written over the failure
      s1.note.textContent = SR.sliceText({ ...cov, running, bounded: ended !== null || failed.length > 0 || [...per.values()].some((p) => p.capped) }, { t });
      if (!running && failed.length && shown.length) s1.note.textContent = [s1.note.textContent, t('The search could not finish: {why}', { why: failed[0].failed })].join(' · ');
      if (!running && !shown.length && vendorAsked && !failed.length) s1.note.textContent = [t('No saved message matches'), s1.note.textContent].filter(Boolean).join(' · ');
      // r10121: at the walk's END (every account's walk ended — never at Stop, the bound or a failure) what arrived while it ran, by the hub's count
      if (!running && ended === null && !failed.length && per.size && [...per.values()].every((p) => p.arrived !== undefined)) {
        const all = [...per.values()];
        const arr = all.some((p) => p.arrived === null) ? null : all.reduce((a, p) => a + (Number(p.arrived) || 0), 0);
        const end = SR.arrivalText({ arrived: arr, rewritten: all.reduce((a, p) => a + (p.rewritten || 0), 0) }, { t });
        if (end.length) s1.note.textContent = [s1.note.textContent, ...end].join(' · ');
      }
      stopBtn.hidden = !running;
      s1.rows.textContent = '';
      let ordered = shown;
      if (grouped) { const first = new Map(); shown.forEach((h, i) => { if (!first.has(ck(h))) first.set(ck(h), i); }); ordered = shown.map((h, i) => [first.get(ck(h)), i, h]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]); }
      let lastKey = null;
      for (const hit of ordered) {
        const name = hit.title || chanCaps.untitledText(null, { t });
        if (grouped && ck(hit) !== lastKey) { const gh = document.createElement('div'); gh.className = 'chan-search-group'; gh.textContent = name; s1.rows.appendChild(gh); }
        lastKey = ck(hit);
        // lane gmail-draft-not-a-message: a hit on the account's unsent draft says so where an author would stand (it went to nobody)
        const by = hit.record.kind === 'draft' ? t('Draft · not sent') : (hit.record.author && (hit.record.author.name || hit.record.author.id)) || '';
        const it = hitRow(null, sc || grouped ? '' : name, `${by} · ${rowTime(hit.record.at)}`, String(hit.record.text || '').slice(0, 300));
        it.dataset.vid = String(hit.record.vendorId || '');
        // .212: a hit opens its conversation AT that message (the window's own jump)
        it.onclick = () => { close(); app.openChannel(hit.adapterId, hit.convId, { jump: { vid: hit.record.vendorId, at: hit.record.at } }); };
        s1.rows.appendChild(it);
      }
    };
    const going = () => [...per.values()].some((p) => p.next);
    stopNow = () => { if (!ended) { ended = 'stop'; postStop(); draw(false); } };
    draw(going() && !boundReached());
    // THE NEXT SLICES, by themselves — this press's own loop (a newer press, Stop or the dialog closed ends it at the next slice)
    (async () => {
      while (my === gen && !ended && going()) {
        if (boundReached()) { ended = 'bound'; break; }
        if (!dialog.isConnected) { ended = 'stop'; postStop(); return; }
        const todo = accounts.filter((acc) => { const p = per.get(acc.id); return p && p.next; });
        const got = await Promise.all(todo.map((acc) => fetchJson(sliceUrl(acc, per.get(acc.id).next)).then((x) => ({ acc, x }))));
        if (my !== gen || ended === 'stop') return;
        if (!dialog.isConnected) { ended = 'stop'; postStop(); return; }
        for (const { acc, x } of got) take(acc, x);
        draw(true);
      }
      if (my === gen && dialog.isConnected) draw(false);
    })();
    // SECTION TWO — every searched account's own search, on this press
    const asked = answers.filter(({ x }) => x && !x.error);
    if (!asked.length) return;
    const names = [...new Set(asked.filter(({ x }) => x.vendorSearch).map(({ acc }) => vendorOf(acc)))];
    const s2 = section('chan-search-vendor', SR.sectionHead(asked.filter(({ x }) => x.vendorSearch).map(({ x }) => x.vendorSearch.adds), { t, vendor: names.join(' · ') || vendorOf(asked[0].acc) }));
    if (gone) { const g = document.createElement('span'); g.className = 'chan-search-agenthits'; g.textContent = ` · ${t('{n} of the agent’s hits are not in the saved copy', { n: gone })}`; s2.h.appendChild(g); }
    const shown = new Set();   // B-5ab4 step 4: the vendor rows this section drew; section one's own keys live in savedKeys (they grow with every slice)
    const skel = document.createElement('div'); skel.className = 'chan-search-skel'; skel.hidden = true;
    const sentinel = document.createElement('div'); sentinel.className = 'chan-search-sentinel';
    s2.sec.append(skel, sentinel);
    const states = asked.map(({ acc, x }) => {
      const line = document.createElement('div'); line.className = 'chan-search-vstatus'; s2.note.appendChild(line);
      return { acc, line, offered: !!x.vendorSearch, next: null, busy: false, found: 0, match: x.vendorSearch && x.vendorSearch.match, adds: x.vendorSearch && x.vendorSearch.adds, retried: false, rows: [] };
    });
    const say = (st, v) => {
      st.line.textContent = (states.length > 1 ? `${st.acc.label || st.acc.id}: ` : '') + SR.statusText(v, { t, vendor: vendorOf(st.acc) });
      if (v.state === 'refused' && v.code === 'needs-scope' && !st.line.querySelector('button')) { const re = btn(t('Re-authorize'), () => { close(); showReauthAccountDialog(app, st.acc, { kinds: [] }); }); re.classList.add('chan-sec-verb'); st.line.appendChild(re); }
    };
    const busyAny = () => { skel.hidden = !states.some((st) => st.busy); };
    // "Search again" (lane vendor-search-memo): THIS account's remembered rows leave, its memo entry is forgotten by the
    // server (`again=1`), and the vendor is asked under today's floor / minute / budget
    const again = (st) => {
      if (st.busy || my !== gen) return;
      for (const { it, key } of st.rows) { it.remove(); shown.delete(key); }
      st.rows = []; st.found = 0; st.next = null; st.retried = false;
      ask(st, null, 'again');
    };
    const ask = async (st, page = null, mode = null) => {
      if (st.busy || my !== gen) return;
      st.busy = true; busyAny();
      if (!page && mode !== 'peek') say(st, { state: 'asking' });
      // lane search-card-open: opened from an agent's row, the first answer reads that search's memo scope, then 'all',
      // then this conversation's (what any searcher found for it) — the server's order; "Search again" forgets all three
      const scoped = !page && fromAgent ? `${agentMemo ? `&memo=${encodeURIComponent(agentMemo)}` : ''}${sc ? `&conv=${encodeURIComponent(sc.convId)}` : ''}` : '';
      const x = await fetchJson(`/api/channels/search/full?adapter=${encodeURIComponent(st.acc.id)}&q=${encodeURIComponent(q)}${page ? `&page=${encodeURIComponent(page)}` : ''}${!page && mode ? `&${mode === 'peek' ? 'peek' : 'again'}=1` : ''}${scoped}`);
      st.busy = false; busyAny();
      if (my !== gen) return;
      const againBtn = () => { const re = btn(t('Search again'), () => again(st)); re.classList.add('chan-sec-verb', 'chan-search-again'); re.title = t('Asks {vendor} anew — for a message recalled or edited there, or more results', { vendor: vendorOf(st.acc) }); return re; };
      if (x && x.unasked) {
        // the agent asked the vendor (its row names the memo) but nothing is remembered here: said, one press away
        if (fromAgent && agentMemo) { st.line.textContent = (states.length > 1 ? `${st.acc.label || st.acc.id}: ` : '') + SR.forgottenText(searchedAt ? Date.now() - searchedAt : 0, { t, vendor: vendorOf(st.acc), date: searchedAt ? rowTime(searchedAt) : '' }) + ' · '; st.line.appendChild(againBtn()); }
        else say(st, { state: 'unasked' });
        return;
      }
      if (!x || x.ok === false || x.error) {
        const code = (x && x.code) || 'failed';
        if (['not-supported', 'needs-scope', 'backoff', 'search-floor', 'search-minute', 'vendor-budget'].includes(code)) {
          say(st, { state: 'refused', code, retryAfterSec: x && x.retryAfterSec });
          // the dialog retries by itself ONCE when the wait ends (never a loop)
          if (code !== 'not-supported' && code !== 'needs-scope' && !st.retried && x && x.retryAfterSec) { st.retried = true; setTimeout(() => { if (my === gen && document.body.contains(list)) ask(st, page); }, Number(x.retryAfterSec) * 1000 + 250); }
        } else say(st, { state: 'failed' });
        return;
      }
      st.match = x.match || st.match; st.adds = x.adds || st.adds;
      // .212: scoped to one conversation; a hit section one already holds appears once (V6) — r10021: the rows from the ONE pure table
      for (const { h, key } of SR.vendorRowsToDraw(x.hits, { accId: st.acc.id, scopeConv: sc ? sc.convId : null, savedKeys, shown })) {
        shown.add(key);
        const chip = document.createElement('span'); chip.className = 'chan-search-chip'; chip.textContent = t('Not saved here');
        const it = hitRow(st.acc, h.known ? `${h.title || chanCaps.untitledText(null, { t })}${h.known === 'archived' ? ` · ${t('older mail')}` : ''}` : t('A conversation not yet synced'), `${h.author && h.author.name ? `${h.author.name} · ` : ''}${rowTime(h.at)}`, String(h.snippet || ''), chip);   // B-f37d C4b: a hit in an older thread says so
        it.classList.add('chan-search-vhit');
        it.dataset.vid = h.vendorId;
        it.onclick = () => openAround(st.acc, h);
        s2.rows.appendChild(it);
        st.rows.push({ it, key });
        st.found++;
      }
      st.next = x.next || null;
      say(st, { state: 'done', found: st.found, match: st.match, adds: st.adds });
      // a remembered answer is a snapshot and says so: its age, and the one way to ask anew
      if (x.memo && !page) {
        const m = document.createElement('span'); m.className = 'chan-search-memo';
        m.textContent = ` · ${SR.memoText(x.memo.ageMs, { t, vendor: vendorOf(st.acc), by: x.memo.by, date: rowTime(x.memo.askedAt) })} · `;
        st.line.append(m, againBtn());
      }
    };
    for (const st of states) { if (st.offered) ask(st, null, opening ? 'peek' : null); else say(st, { state: 'refused', code: 'not-supported' }); }
    // the end of section two, ONE screen ahead: each account's next page, one request each — asked by the person's
    // SCROLL (lane mirror-green-channels, the Actions mirror 2.369.203/.204). An IntersectionObserver speaks only when
    // the end CROSSES into that screen: where the first answer's rows left the end inside it (the runner's 40 px rows:
    // the end at 904 px of a 914 px reach; 944 px with 42 px rows elsewhere) it never crossed again, and a scroll to the
    // very end asked nothing (no "Show more" to press instead); where the observer's first look came after that answer
    // landed, it asked the next page with nobody scrolling (a metered vendor search, charged to the owner). Every scroll
    // of the list now looks where the end is (once a frame), and so does a wheel down at a list too short to scroll;
    // nothing else asks.
    const endNear = () => sentinel.isConnected && sentinel.getBoundingClientRect().top <= list.getBoundingClientRect().bottom + list.clientHeight;
    let looking = false;
    const look = () => {
      if (looking) return;
      looking = true;
      raf(() => { looking = false; if (my === gen && list.isConnected && endNear()) for (const st of states) if (st.next && !st.busy) ask(st, st.next); });
    };
    const onWheel = (e) => { if (e.deltaY > 0 && list.scrollHeight <= list.clientHeight) look(); };
    list.addEventListener('scroll', look, { passive: true });
    list.addEventListener('wheel', onWheel, { passive: true });
    observer = { disconnect() { list.removeEventListener('scroll', look); list.removeEventListener('wheel', onWheel); } };
  };
  go.onclick = run;
  input.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); if (!e.repeat) run(); } });
  if (initial) { input.value = initial; run('open'); }   // the panel's "Search messages for …" / an agent's row: the saved copy + the memo (lane vendor-search-memo)
  ready.then((s) => { if (s) setTimeout(() => input.focus(), 30); });   // once it opens (r4: a queued form waits behind the open one's ask)
}

/** .212 THE AGENT'S SEARCH, AS RESULTS (`app.openChannelSearch` — the card's search row and its tail; lane
 *  channel-search-view): the accounts the touches name, the search dialog pre-filled and run — scoped to one
 *  conversation, or unscoped and grouped by conversation. */
export async function openSearchResults(app, { adapterIds = [], q = '', convId = null, convTitle = '', group = false, hits = null, memo = null, searchedAt = 0 } = {}) {
  const want = new Set((adapterIds || []).map(String));
  const d = await fetchJson('/api/channels');
  const accounts = (d && Array.isArray(d.adapters) ? d.adapters : []).filter((x) => x && want.has(String(x.id)));
  if (!accounts.length) { showToast(t('That account is no longer connected'), { type: 'warn' }); return; }
  showSearchDialog(app, accounts, { q, convId, convTitle, group, hits, memo, searchedAt });
}

/** THE OPTIONS EDITOR: the adapter's DECLARED options only (a select for a
 *  `choices` option, a text input otherwise); `''` restores the default. */
function showOptionsDialog(app, a) {
  // lane dialog-unsaved-guard: an option changed and not saved ⇒ ✕ / Esc / the backdrop asks
  const { body, close, raised } = createModalShell({ id: 'chan-options-dialog', key: a.id, title: t('Options — {label}', { label: a.label || a.id }), dialogClass: 'chan-dialog chan-options', escapeToClose: true,
    unsaved: { isDirty: () => drawn() !== base, save: () => doSave() }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  const fields = [];
  for (const o of a.optionsSchema || []) {
    const wrap = document.createElement('div');
    wrap.className = 'chan-opt';
    // an adapter DECLARES keys (a3 i18n); the words are the device's
    const lab = chanLine('chan-opt-label', o.label ? t(o.label) : o.key);
    let input;
    if (Array.isArray(o.choices) && o.choices.length) {
      input = document.createElement('select');
      // a declared choice's WORDS (`choiceLabels`, keys worded here — 2026-09-26)
      for (const ch of o.choices) { const opt = document.createElement('option'); opt.value = ch; opt.textContent = o.choiceLabels && o.choiceLabels[ch] ? t(o.choiceLabels[ch]) : ch; input.appendChild(opt); }
      input.value = (a.options && a.options[o.key]) || o.default || o.choices[0];
    } else {
      input = document.createElement('input');
      input.type = 'text'; input.placeholder = o.placeholder || o.default || '';
      input.value = (a.options && a.options[o.key] !== undefined) ? String(a.options[o.key]) : String(o.default || '');
      input.spellcheck = false;
    }
    input.className = 'chan-opt-input';
    wrap.append(lab, input);
    if (o.help) wrap.appendChild(chanLine('chan-opt-help', t(o.help)));
    body.appendChild(wrap);
    fields.push([o.key, input, o, wrap]);
  }
  // an option USED only for certain values of a sibling (`usedWhen`) is shown
  // only then and restored to its default when hidden (never a stale value)
  const inUse = (o) => !o.usedWhen || Object.entries(o.usedWhen).every(([k, allowed]) => { const f = fields.find((x) => x[0] === k); return f && (Array.isArray(allowed) ? allowed : [allowed]).includes(f[1].value); });
  const sync = () => { for (const [, , o, wrap] of fields) wrap.style.display = inUse(o) ? '' : 'none'; };
  for (const [, input] of fields) input.addEventListener('change', sync);
  sync();
  const drawn = () => JSON.stringify(fields.map(([k, input]) => [k, input.value]));
  let base = drawn();
  const actions = document.createElement('div');
  actions.className = 'chan-flow-actions';
  const status = chanLine('chan-flow-status', '');
  const doSave = async () => {
    const options = {};
    for (const [k, input, o] of fields) options[k] = inUse(o) ? input.value : '';
    save.disabled = true;
    const r = await put(`/api/channels/adapters/${encodeURIComponent(a.id)}`, { options });
    save.disabled = false;
    if (!r) return false;
    base = drawn();
    status.className = 'chan-flow-status chan-ok'; status.textContent = t('Saved.');
    setTimeout(close, 400);
    return true;
  };
  const save = btn(t('Save'), () => { doSave(); }, 'mounts-btn-primary');
  actions.append(btn(t('Cancel'), close), save);
  body.append(actions, status);
}

/** THE PUSH DIALOG (P1b, design §6.4 / decision 18): the exclusivity
 *  DECLARATION — a per-deployment fact the operator asserts, the product
 *  measures and withdraws — and, on an opt-in lane (Gmail's Pub/Sub pull,
 *  decision 20), the switch itself. Saving a claim is a RE-DECLARATION: it
 *  clears a demotion's counters and retries the lane once, so the claim is
 *  sent only when it changed or the lane is demoted. */
/** WHAT PUSH IS (design §6.4) — the dialog's first line and the menu row's tooltip (ONE spelling, a t() literal the i18n scan sees). */
/** lane channel-vendor-one-file: the transport's own line is keyed on the account's DECLARED push transport
 *  (caps.pushTransport, in the push view) — the panel names no vendor. */
const PUSH_TRANSPORT_WORDS = Object.freeze({
  'pubsub-pull': () => t('This needs a Google Cloud Pub/Sub topic + this instance\'s own pull subscription (one re-authorize adds the Pub/Sub permission).'),
  'ws-long-conn': () => t('It uses the app\'s long connection — no public address needed.'),
});
const pushWhat = (a) => {
  const line = t('Push = the platform tells VibeSpace about a new message the moment it arrives (seconds); off = polling every few minutes.');
  const tw = a && a.push && PUSH_TRANSPORT_WORDS[a.push.transport];
  return tw ? `${line} ${tw()}` : line;
};
function showPushDialog(app, a) {
  const p = a.push || {};
  // lane dialog-unsaved-guard: the switch or the claim changed and not saved ⇒ ✕ / Esc / the backdrop asks
  const { body, close, raised } = createModalShell({ id: 'chan-push-dialog', key: a.id, title: t('Push lane — {label}', { label: a.label || a.id }), dialogClass: 'chan-dialog chan-options', escapeToClose: true,
    unsaved: { isDirty: () => drawn() !== base, save: () => doSave() }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  // WHAT PUSH IS, first (the owner: "'推送'按钮是干啥的？我没看明白，是gmail特有的吗") — both vendors' requirements, one line
  body.appendChild(chanLine('chan-flow-intro chan-push-intro', pushWhat(a)));
  body.appendChild(chanLine('chan-flow-intro', chanCaps.pushLaneText(p, a.lane, { t, now: Date.now() })));
  if (p.demotedAt) body.appendChild(noteLine('chan-flow-note', t('The claim was withdrawn by measurement. Re-declaring it clears the counters and retries the lane once.'), { warn: true }));
  let enabledBox = null;
  if (p.optIn) {
    const lab = document.createElement('label');
    lab.className = 'dialog-check-row';
    enabledBox = document.createElement('input');
    enabledBox.type = 'checkbox'; enabledBox.checked = !!p.enabled;
    const txt = document.createElement('span');
    txt.textContent = t('Push enabled');
    const hint = document.createElement('span');
    hint.className = 'dialog-check-hint';
    hint.textContent = t('Off by default — needs the Pub/Sub topic + subscription options and a re-authorize.');
    lab.append(enabledBox, txt, hint);
    body.appendChild(lab);
  }
  const wrap = document.createElement('div');
  wrap.className = 'chan-opt';
  wrap.appendChild(chanLine('chan-opt-label', t('Exclusivity declaration')));
  const sel = document.createElement('select');
  sel.className = 'chan-opt-input';
  // the ONE option list (src/lib/value-words.js — the account dialog reads it too)
  for (const [v, label] of pushClaimOptions(t)) { const o = document.createElement('option'); o.value = v; o.textContent = label; sel.appendChild(o); }
  const current = chanCaps.PUSH_CLAIMS.includes(p.claimedExclusive) ? p.claimedExclusive : 'unknown';
  sel.value = current;
  wrap.appendChild(sel);
  wrap.appendChild(chanLine('chan-opt-help chan-push-advice', t('Choose exclusive only when this VibeSpace is the only one using this app; otherwise keep the default.')));   // lane ui-needs-a-button (channels-accounts-17)
  const pushMore = document.createElement('details'); pushMore.className = 'chan-opt-more';
  const pushSum = document.createElement('summary'); pushSum.textContent = t('Details'); pushMore.appendChild(pushSum);
  pushMore.appendChild(chanLine('chan-opt-help chan-push-exclusive-help', t('Exclusive = only this VibeSpace consumes that subscription; shared = another instance also reads it, so push here only advances the cursor and polling stays fast.')));
  pushMore.appendChild(chanLine('chan-opt-help', t('The platform does not say how many clients share the app, so exclusivity is asserted here and MEASURED by the product: records the reconciliation poll sees before push do not happen on an exclusive lane. Past 2% over 20 records the lane demotes itself to cursor kicks and says so.')));
  wrap.appendChild(pushMore);
  body.appendChild(wrap);
  const drawn = () => JSON.stringify([enabledBox ? enabledBox.checked : null, sel.value]);
  let base = drawn();
  const actions = document.createElement('div');
  actions.className = 'chan-flow-actions';
  const status = chanLine('chan-flow-status', '');
  const doSave = async () => {
    const push = {};
    if (enabledBox) push.enabled = enabledBox.checked;
    if (sel.value !== current || p.demotedAt) push.claimedExclusive = sel.value;
    save.disabled = true;
    const r = await put(`/api/channels/adapters/${encodeURIComponent(a.id)}`, { push });
    save.disabled = false;
    if (!r) return false;
    base = drawn();
    status.className = 'chan-flow-status chan-ok'; status.textContent = t('Saved.');
    setTimeout(close, 400);
    return true;
  };
  const save = btn(t('Save'), () => { doSave(); }, 'mounts-btn-primary');
  actions.append(btn(t('Cancel'), close), save);
  body.append(actions, status);
}

/** The adapter's STATE for the head's dot: `ok` connected, `warn` needs the
 *  user (expired / no credential / failing), `attn` a consent flow is running,
 *  `idle` disabled or never connected. */
function adapterDot(a) {
  const auth = a.auth || { state: 'unknown' };
  if (a.enabled === false) return 'idle';
  if (a.flow && a.flow.running) return 'attn';
  if (a.authState === 'expired') return 'bad';   // lane channel-reauth-visible
  if (a.consecutiveFailures >= 3) return 'warn';
  if (auth.state === 'connected') return 'ok';
  if (auth.state === 'expired' || auth.state === 'needs-credentials' || auth.state === 'vault-locked') return 'warn';
  return 'idle';
}

/** The STATUS LINES under a SOURCE's head (a section that is not an account:
 *  the built-in watcher, a scan-only fixture — an account draws
 *  `accountLines`) — only when it has something to say beyond "connected"
 *  (a1 D1/D6, design §4.2): each is a wrapping 10px sentence carrying its ONE
 *  verb, amber when it needs the user. A source has no login of its own, so
 *  none of these carries a consent verb. */
function adapterNotes(app, a) {
  const notes = [];
  const auth = a.auth || { state: 'unknown' };
  const line = (text, { warn = false, verbs = [] } = {}) => {
    const n = noteLine('chan-sec-note', text, { warn });
    for (const v of verbs) { v.classList.add('chan-sec-verb'); n.appendChild(v); }
    notes.push(n);
  };
  const dead = a.enabled === false ? null : signinLine(app, a, [], { verb: false });   // lane channel-reauth-visible
  if (dead) notes.push(dead);
  if (a.enabled === false) {
    line(t('disabled'), { verbs: [btn(t('Enable'), () => put(`/api/channels/adapters/${encodeURIComponent(a.id)}`, { enabled: true }))] });
  } else if (auth.state === 'connected') {
    // the built-in row's login IS this instance (`auth.self`), never a named user;
    // a sliding token (`renews`) counts down only once renewals have stopped
    const eta = auth.expiresAt ? reauthEta(auth.expiresAt) : null;
    const soon = auth.expiresAt && (Number(auth.expiresAt) - Date.now()) < (auth.renews ? 86400e3 : REAUTH_SOON_MS);
    if (soon && eta) {
      const who = auth.self ? t('connected — this instance') : auth.user ? t('connected as {user}', { user: auth.user }) : t('connected');
      const rw = chanCaps.reauthWhyText('expiring', Number(auth.expiresAt) - Date.now() <= 0 ? 'overdue' : auth.renews ? 'renewals-stopped' : 'expires', { eta }, { t });   // lane channel-row-notices
      line(`${who} · ${rw.text}`, { warn: rw.warn });
    }
    if (auth.keyFile) line(keyFileWords(auth.keyFile.code, auth.keyFile.file), { warn: true });
  } else if (auth.state === 'vault-locked') {
    line(t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)'), { warn: true, verbs: [btn(t('Unlock'), () => window.dispatchEvent(new CustomEvent('vs-vault-door')))] });   // r2: the door
  } else if (auth.state === 'expired') {
    // `auth.why` is a CODE (token-expired / refresh-refused / …) — worded here (a3 i18n)
    line(t('needs re-authorization ({why})', { why: chanCaps.authWhyText(auth.why || 'token-expired', { t }) }), { warn: true });
  } else if (auth.state === 'needs-credentials') {
    // an adapter that resolves its own credential (the fake fixtures)
    // carries the store's code on `auth.whyCode` — NEVER the raw `why`
    // sentence (the store's English contract)
    const cred = a.credential || {};
    const why = R.credentialWhyText({ whyCode: cred.whyCode || auth.whyCode || null, whyParams: cred.whyParams || auth.whyParams || null }, { t }) || chanCaps.authWhyText('no-credentials', { t });
    line(t('application credential missing ({why})', { why }), { warn: true });
  }
  if (a.lastAuthError) line(t('Last connect failed: {error}', { error: a.lastAuthError }), { warn: true });
  if (a.consecutiveFailures >= 3 && a.lastPass) {
    const s = t('{n} failed passes ({code})', { n: a.consecutiveFailures, code: chanCaps.errorCodeText((a.lastPass && a.lastPass.code) || 'failed', { t }) });
    line(s + (a.lastPass.error ? ` — ${a.lastPass.error}` : '') + (a.failureItem ? ` — ${t('a "For you" item was filed')}` : ''), { warn: true });
  }
  // lane R5: a SOURCE says what an account card says — the pass state (a vendor's RATE wait by its name,
  // a failure's retry, before the third failure takes the line above) and the FIRST READ — whatever its
  // auth line says (a source that passes without a login, the fixtures, still reads)
  if (!a.builtin && a.enabled !== false) {
    const ps = chanCaps.passStateText(a, { t, now: Date.now() });
    if (ps.note && !(a.consecutiveFailures >= 3)) line(ps.note, { warn: true });
    const lb = a.budget ? chanCaps.learnedBudgetText(a.budget, { t, vendor: a.vendor ? t(a.vendor) : '' }) : '';   // lane gmail-quota-share
    if (lb) line(lb, { warn: true });
    const fr = a.scheduler ? chanCaps.firstReadText(a.scheduler, { t }) : '';
    if (fr) line(fr);
  }
  // P1b: THE PUSH LANE'S SENTENCE when the product has WITHDRAWN the claim or
  // the lane is unavailable — drawn WITH its numbers and the "re-declare to
  // retry" verb beside it: a demotion is cleared by the party that made the
  // claim, never by the counters. A healthy push lane says nothing here (the
  // rows' `live` chips are its evidence; the sentence lives in Push…).
  // lane channel-row-notices: the same one short line + 「知道了」 + ⓘ as an account's (a source has no setup card)
  const pp = pushNoticeParts(a, []);
  if (pp && pp.line) notes.push(pp.line);
  const fold = pp ? infoFold(a, pp.details) : null;
  if (fold && pp.line) { pp.line.insertBefore(infoToggle(a, fold), pp.line.querySelector('.chan-push-ack')); notes.push(fold); }
  return notes;
}

/** The state dot's tooltip: the lane in words + the §21-item-3 proof line
 *  (a real send's observed sender_type), data a user reads on demand. */
function dotTitle(a) {
  const bits = [laneNote(a.lane)];
  if (a.identityObserved) {
    const o = a.identityObserved;
    let s = t('Last real send was attributed by the platform to {who} ({when})', { who: o.senderType === 'user' ? t('the user') : t('an app / bot'), when: when(o.at, { words: true }) });
    if (o.declared === 'unknown') s += ' — ' + t('this channel\'s identity declaration is still unverified in code; this measurement is what settles it');
    bits.push(s);
  }
  return bits.filter(Boolean).join('\n');
}

/** The `channel-adapter` ⋯ menu — every verb the section used to spread above
 *  its rows (a1 D1/D2/Z5), state-driven: only the verbs that exist for THIS
 *  row. ctx = { app, adapter, convs, kinds }.
 *
 *  AN ACCOUNT'S ⋯ FOLLOWS THE STORAGE ROW'S ACTION ORDER (r4 §8.1 #6, D6):
 *  Open conversation window (= Browse) → Search messages… → Hand to an
 *  agent… / Conversations matching a rule… (2026-09-26: the account and
 *  pattern grains — there is no Track… any more, every conversation is
 *  fetched) → Options → Push… ‖ Re-authorize / Connect → Duplicate… →
 *  Disconnect → Remove… ‖ Disable. */
export function registerChannelAdapterMenu() {
  const M = 'channel-adapter';
  const A = (c) => c.adapter;
  const acct = (c) => !!A(c).connectable;
  // design 008: an account's rows may not be loaded (its head is the newest 30) — the verbs ask its COUNT (`count`, the
  // kept facts) and the loaded rows only for what they open (the newest, which the head always holds)
  const convCount = (c) => (Number.isFinite(c.count) ? c.count : (c.convs || []).length);
  // lane webhook-section-place: an inbound door's New path… heads its menu (the head-row button's glyph-only form keeps the word here)
  registerMenuItem({ menu: M, group: '1_rows', order: 1, when: (c) => offersPaths(A(c)), label: () => t('New path…'), run: (c) => showNewPathDialog(c.app, { adapterId: A(c).id }) });
  // lane webhook-pair-join (B-5ee0 a): the JOIN door — paste a pairing code another VibeSpace's owner gave you
  registerMenuItem({ menu: M, group: '1_rows', order: 2, when: (c) => offersPaths(A(c)), label: () => t('Join with a pairing code…'), run: (c) => showJoinDialog(c.app) });
  registerMenuItem({ menu: M, group: '1_rows', order: 5, when: (c) => acct(c) && convCount(c) > 0, label: () => t('Open conversation window'), run: (c) => openConversationOf(c.app, c.convs) });
  registerMenuItem({ menu: M, group: '1_rows', order: 8, when: (c) => !A(c).builtin && convCount(c) > 0, label: () => t('Search messages…'), run: (c) => showSearchDialog(c.app, A(c)) });
  // R4 (2026-09-27, design §7.3): TWO OPERATIONS, ACCESS FIRST — who may see
  // and act on the whole account, then who is woken; a rule's conversations
  // are a grain of their own (a new rule starts with its access)
  // lane account-policy-door (userW 2026-10-07): the WHOLE account's sending policy + its access + its Notify door
  registerMenuItem({ menu: M, group: '1_rows', order: 9, when: (c) => !A(c).builtin, label: () => t('Reach & policy…'), run: (c) => showAccountReachDialog(c.app, A(c)) });
  registerMenuItem({ menu: M, group: '1_rows', order: 10, when: (c) => !A(c).builtin, label: () => t('Grant access…'), run: (c) => showGrantAccessDialog(c.app, { kind: 'account', adapter: A(c) }) });
  registerMenuItem({ menu: M, group: '1_rows', order: 11, when: (c) => !A(c).builtin, label: () => t('Notify…'), run: (c) => showNotifyDialog(c.app, { kind: 'account', adapter: A(c) }) });
  // B-2198: the RAW API pass-through — who may call this account's vendor API, at which tier (off until granted)
  registerMenuItem({ menu: M, group: '1_rows', order: 11.5, when: (c) => !A(c).builtin && !!A(c).rawApi, label: () => t('API access…'), run: (c) => showApiAccessDialog(c.app, A(c).id) });
  registerMenuItem({ menu: M, group: '1_rows', order: 12, when: (c) => !A(c).builtin, label: () => t('Conversations matching a rule…'), run: (c) => showGrantAccessDialog(c.app, { kind: 'pattern', adapter: A(c), id: null }) });
  // lane decision-attention (design §2.8): the account's "never judge" — shown while the LLM plugin judges the first screen
  // (or to undo it); the field lives on the account record, the engine skips the account's rows
  registerMenuItem({ menu: M, group: '1_rows', order: 13, when: (c) => !A(c).builtin && (A(c).judge === 'never' || !!c.judging), label: (c) => (A(c).judge === 'never' ? t('Judge this account again') : t('Never judge this account')), tooltip: (c) => (A(c).judge === 'never' ? undefined : t('Its messages no longer go to the judging model, nor do those you marked ✓ / ✗ in it before. Your marks are kept: “Judge this account again” brings them back.')), run: (c) => put(`/api/channels/adapters/${encodeURIComponent(A(c).id)}`, { judge: A(c).judge === 'never' ? null : 'never' }).catch((e) => showToast(e.message, { type: 'error' })) });
  registerMenuItem({ menu: M, group: '1_rows', order: 20, when: (c) => (A(c).optionsSchema || []).length > 0, label: () => t('Options'), run: (c) => showOptionsDialog(c.app, A(c)) });
  registerMenuItem({ menu: M, group: '1_rows', order: 30, when: (c) => !!A(c).push, label: () => t('Push…'), tooltip: (c) => pushWhat(A(c)), run: (c) => showPushDialog(c.app, A(c)) });
  // P4: THE SENDER HONESTY SWITCH (§9.5) — per channel, OFF by default, drawn
  // only where the capability row allows sending (the digest hands `null`
  // for a read-only adapter). The row's check glyph says the state; the
  // label says whether the instance default is what applies. An ACCOUNT
  // carries it in its Edit dialog (D6: the ⋯ is the storage row's order).
  const sender = (c) => !acct(c) && !!A(c).senderHonestyLine;
  registerMenuItem({ menu: M, group: '2_send', order: 0, separator: true, when: sender });
  registerMenuItem({
    menu: M, group: '2_send', order: 10,
    when: sender,
    label: (c) => { const h = A(c).senderHonestyLine; return t('Sender line: {v}', { v: h.effective ? t('on') : t('off') }) + (h.record === null ? ' ' + t('(instance default)') : ''); },
    labelHtml: (c) => { const h = A(c).senderHonestyLine; const label = t('Sender line: {v}', { v: h.effective ? t('on') : t('off') }) + (h.record === null ? ' ' + t('(instance default)') : ''); return `<span class="chan-menu-check${h.effective ? ' chan-menu-check-on' : ''}" data-honesty-line="${h.effective ? 'on' : 'off'}">${h.effective ? UI_ICONS.check : ''}</span>${escHtml(label)}`; },
    tooltip: () => t('When on, a message an AGENT drafted goes out with one trailing line naming the agent. Your own drafts never get one. The approval card says who the recipient will see either way.'),
    run: (c) => put(`/api/channels/adapters/${encodeURIComponent(A(c).id)}`, { senderHonestyLine: !A(c).senderHonestyLine.effective }),
  });
  registerMenuItem({ menu: M, group: '2_send', order: 20, when: (c) => sender(c) && A(c).senderHonestyLine.record !== null, label: () => t('Use instance default'), run: (c) => put(`/api/channels/adapters/${encodeURIComponent(A(c).id)}`, { senderHonestyLine: null }) });
  registerMenuItem({ menu: M, group: '3_auth', order: 0, separator: true, when: acct });
  registerMenuItem({ menu: M, group: '3_auth', order: 10, when: (c) => acct(c) && !(A(c).flow && A(c).flow.running), label: (c) => ((A(c).auth || {}).state === 'connected' ? t('Re-authorize') : t('Connect')), run: (c) => showReauthAccountDialog(c.app, A(c), { kinds: c.kinds }) });
  // r4 §8.1 #2: a SIBLING account — the same type, client, filters and push
  // claim, its OWN sign-in (the token is never copied)
  registerMenuItem({ menu: M, group: '3_auth', order: 15, when: acct, label: () => t('Duplicate…'), run: (c) => showDuplicateAccountDialog(c.app, A(c), { kinds: c.kinds }) });
  registerMenuItem({
    menu: M, group: '3_auth', order: 20,
    when: (c) => acct(c) && ((A(c).auth || {}).tokenHeld || (A(c).auth || {}).state !== 'unknown'),
    label: () => t('Disconnect'),
    run: async (c) => {
      const a = A(c);
      const yes = await showConfirmDialog({ title: t('Disconnect'), message: t('Disconnect {label}? The token is dropped; conversations stay.', { label: accountName(a) }), confirmText: t('Disconnect'), danger: true });
      if (yes) await post(`/api/channels/adapters/${encodeURIComponent(a.id)}/disconnect`, {});
    },
  });
  // r4 §8.1 #5 (D5): refused BY NAME while anything still points at the account
  registerMenuItem({ menu: M, group: '3_auth', order: 30, when: acct, label: () => t('Remove…'), run: (c) => removeAccount(c.app, A(c)) });
  registerMenuItem({ menu: M, group: '4_state', order: 0, separator: true });
  registerMenuItem({ menu: M, group: '4_state', order: 10, label: (c) => (A(c).enabled === false ? t('Enable') : t('Disable')), run: (c) => put(`/api/channels/adapters/${encodeURIComponent(A(c).id)}`, { enabled: A(c).enabled === false }) });
}

/** THE OVERRIDE CHOICES (2026-09-26): Automatic (the activity tier) and the
 *  owner's five — the current one checked; a pick PUTs and the broadcast
 *  repaints every client. */
function refreshChoices(conv) {
  const cur = conv && conv.refresh ? conv.refresh.every : null;
  const put1 = (every) => api(`/api/channels/${encodeURIComponent(conv.adapterId)}/${encodeURIComponent(conv.id)}/refresh`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ every }) });
  const tierWord = conv && conv.cadence && conv.cadence.tier ? (conv.cadence.tier === 'hot' ? t('busy') : conv.cadence.tier === 'warm' ? t('recent') : t('quiet')) : '';
  const rows = [
    [null, cur === null && conv && conv.cadence && conv.cadence.source !== 'override' ? t('Automatic ({tier}, every {age})', { tier: tierWord, age: chanCaps.humanAge(conv.cadence.seconds) }) : t('Automatic (by activity)')],
    [30, t('Every 30 seconds')], [60, t('Every minute')], [300, t('Every 5 minutes')], [900, t('Every 15 minutes')], ['paused', t('Paused')],
  ];
  // the checked row wears the menu's own check (a CSS glyph, the sender-line row's) — never a text symbol
  return rows.map(([v, label]) => ({ label, labelHtml: `<span class="chan-menu-check${cur === v ? ' chan-menu-check-on' : ''}" data-refresh-choice="${escHtml(String(v))}">${cur === v ? UI_ICONS.check : ''}</span>${escHtml(label)}`, action: () => put1(v) }));
}

/** The `channel-row` menu. P0a contributes only the verbs that DO something;
 *  assign / filter / reach belong to later phases and a menu row that opens
 *  nothing is the declared-but-inert slot this design argues against. */
export function registerChannelsMenus() {
  const M = 'channel-row';
  registerMenuItem({
    menu: M, group: '1_open', order: 10,
    label: () => t('Open'),
    run: (c) => c.app.openChannel(c.conv.adapterId, c.conv.id),
  });
  registerMenuItem({
    menu: M, group: '2_state', order: 0, separator: true,
  });
  // 2026-09-26: no Track / Stop tracking — every conversation of a linked
  // account is fetched; the owner decides HOW OFTEN (the override below)
  registerMenuItem({
    menu: M, group: '2_state', order: 10,
    when: (c) => c.conv.unread > 0,
    label: () => t('Mark read'),
    run: (c) => {
      const at = `${c.conv.adapterId}/${c.conv.id}`, seen = seenGaps(at);   // B-7169: the lines of what was brought later that this page has shown, each told once
      return api(`/api/channels/${encodeURIComponent(c.conv.adapterId)}/${encodeURIComponent(c.conv.id)}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(seen.length ? { seen } : {}) }).then((r) => { if (r && r.ok) gapsTold(at, seen); return r; });
    },
  });
  registerMenuItem({
    menu: M, group: '2_state', order: 20,
    label: () => t('Refresh now'),
    run: async (c) => {
      const r = await api(`/api/channels/${encodeURIComponent(c.conv.adapterId)}/${encodeURIComponent(c.conv.id)}/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      // r5: a refresh the loop has not answered within its bound says so (the window updates when it lands) — never 'Up to date'
      if (r) showToast(r.pending ? t('Refresh still running — the conversation updates when it lands') : r.appended ? t('{n} new message(s)', { n: r.appended }) : t('Up to date'));
    },
  });
  // B-5ab4 step 3A U2: the WINDOW's switch — this conversation's earlier messages, all of them (inside its account's walk: no item — the account's card says it)
  registerMenuItem({
    menu: M, group: '2_state', order: 25,
    when: (c) => chanCaps.walkMenuOf(walkState.get(String(c.conv.adapterId)), c.conv.id) === 'fetch',   // r7863: none on a record of another shape or an account turned off
    label: () => t('Fetch all earlier messages'),
    run: (c) => walkPress(c.conv.adapterId, c.conv.id, 'start'),
  });
  registerMenuItem({
    menu: M, group: '2_state', order: 26,
    when: (c) => chanCaps.walkMenuOf(walkState.get(String(c.conv.adapterId)), c.conv.id) === 'stop',
    label: () => t('Stop fetching earlier messages'),
    run: (c) => walkPress(c.conv.adapterId, c.conv.id, 'stop'),
  });
  // THE OWNER'S OVERRIDE ("Refresh every ▸", design §6.2): persisted, broadcast,
  // the checked row is the conversation's current choice
  registerMenuItem({
    menu: M, group: '2_state', order: 30,
    label: () => t('Refresh every'),
    children: (c) => refreshChoices(c.conv),
  });
  // P2: assign + filter (design §7) — the CONVERSATION grain; the account
  // and pattern grains live on the account card's ⋯ (§7.3, 2026-09-26)
  registerMenuItem({
    menu: M, group: '3_assign', order: 10, separator: true,
  });
  // R4: the CONVERSATION grain's two operations, access first
  registerMenuItem({
    menu: M, group: '3_assign', order: 20,
    label: () => t('Grant access…'),
    run: (c) => showGrantAccessDialog(c.app, { kind: 'conversation', conv: c.conv }),
  });
  registerMenuItem({
    menu: M, group: '3_assign', order: 22,
    label: () => t('Notify…'),
    run: (c) => showNotifyDialog(c.app, { kind: 'conversation', conv: c.conv }),
  });
  // P3: who may see this conversation (with each grant's origin) + its
  // sending policy — one dialog (design §8, §9.1).
  registerMenuItem({
    menu: M, group: '3_assign', order: 30,
    label: () => t('Reach & policy…'),
    run: (c) => showReachDialog(c.app, c.conv),
  });
}

/** The ⚙ gear row — registered HERE, by the module that owns the feature
 *  (gear-menu.js never learns its name); since 2.369.124 it files itself
 *  under the Communication ▸ head with `parent:'comm'` (the tree fixture in
 *  scripts/test-contributions.mjs reads this spec off the source). No `when`
 *  gate any more (2.369.125, docs/design-mobile-gaps.md #2): the row used to
 *  hide itself wherever the rail did not exist, which on a phone — where the
 *  rail is never built — meant the whole Communication panel had NO entry
 *  point. focusChannelsPanel carries jobs-panel's ladder: rail when it
 *  exists, a window otherwise. */
export function registerChannelsGearRow() {
  registerMenuItem({
    menu: 'gear', parent: 'comm', order: 10, // under Communication ▸ (gear-menu.js head 'comm'; For you 5 · this 10 · Outbox 20)
    icon: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/></svg>',
    label: () => t('Channels…'),
    run: (c) => c.app.openChannels(),
  });
}

/** Sections a user folded — per page session (the panel is rebuilt on every
 *  engine pass; a fold must survive the rebuild, not the reload). */
const COLLAPSED = new Set();
/** Sections a user EXPLICITLY OPENED (overrides a default fold). */
const EXPANDED = new Set();
/** lane channel-row-notices: the accounts whose ⓘ fold the person opened — per page session, like the folds. */
const INFO_OPEN = new Set();
/** lane attention-predicate-shared: the 「需要我」 bands the person opened (「还有 N 条 — 展开」) — per page session, like the folds. */
const NEEDS_OPEN = new Set();
/** lane channels-fold-default: each ACCOUNT section's default fold, decided at its first draw on this page and HELD
 *  (a row that comes to need the person later never opens a list under their hand — the folded head's count and dot
 *  rise instead). The person's own open / close is user state (`channelsPanelFolds['acct:<id>']`) and wins. */
const DEFAULT_FOLD = new Map();
/** row B-adb0: the ACCOUNTS PART's own default (null = not decided yet, true = folded so far, false = it stood open, and stays so): a part
 *  that folds at a later draw takes every head away under the hand. The person's own choice (`accounts`) wins. */
let ACCOUNTS_FOLD = null;
/** The accounts of the last draw — the fold map written back keeps only theirs (it never outlives an account). */
let LIVE_ACCOUNTS = null;
/** The archived-groups fold (per page session — a list the user asked to see). */
let ARCHIVED_OPEN = false;
/** THE LONG LISTS (2026-09-26: an account is an aggregated IM — 873
 *  conversations is a real account): the first screen and each account card
 *  draw the newest rows first and the rest behind "Show all" (per page
 *  session, like the folds). */
//  design 008 (B-3cf8): the rows beyond come from the server, a page as the list's END comes near (60 in All, 200 in an
//  account — src/lib/channel-rows.js; owner 2026-10-03: seamless, no "Show more"); "Show all N" built every row in the
//  DOM and needed every row on the client.
const SEARCH_DEBOUNCE_MS = 250;
// owner 2026-10-03 (seamless lists): a re-read keeps the range a list had — at most this many pages of PAGE_MAX
const REREAD_PAGES = 10;
// a screen the pages do not fill reads on by itself — at most this many pages while the list's end stays in view
const FILL_PAGES = 5;
// r9038 (a): a search answered «busy» (or an ask that failed) is asked again after this, doubled each time, at most the max — while its words stand
const SEARCH_REASK_MS = 2000, SEARCH_REASK_MAX_MS = 30000;
const raf = (f) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(f, 16));
/** R3 (2026-09-26, design §23 — the owner: "开头不要把所有消息都放进来 … 只放重要
 *  消息/conversation … 并展示一个小tag表示状态"): the first screen is the
 *  ATTENTION list (`focus`, the default) and the whole list is one switch away
 *  (`all`) — per page session, like the folds. */
let VIEW = 'focus';

// ── THE SECONDARY SECTIONS' FOLDS (g3): persisted in user state
// (`channelsPanelFolds`, PATCH merge-only, the jobsPanelFolds pattern) —
// loaded ONCE per page, kept in step with other clients by the
// `user-state-updated` broadcast. ──
let FOLDS = null;
let FOLDS_READ = false;   // B-225b R4: FOLDS / SEEN hold the hub's maps (a landed read, or its broadcast) — written whole only then
let SEEN_READ = false;
let foldsWired = false;
/** lane channel-row-notices: THE NOTICES PUT AWAY — user state `channelsNoticesSeen` {accountId: the state's sig}, loaded with the
 *  folds (one GET), written whole (PATCH merge-only), kept to the live accounts; a notice whose state changed is shown again. */
let SEEN = null;
const seenFrom = (st) => { const s = st && st.channelsNoticesSeen; return s && typeof s === 'object' && !Array.isArray(s) ? Object.fromEntries(Object.entries(s).filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && v.length <= 200)) : {}; };
/** U3c unit C (主开发 r11120 C2): THE OLDER MAILS' END LINES stand until the person has SEEN the account's page once — user state
 *  `channelsOldMailSeen` {accountId: the end's sig}, loaded with the folds (one GET), written whole (PATCH merge-only), kept to the live
 *  accounts. A line drawn VISIBLE in this tab stands for the tab's life (OM_SHOWN); another tab drops it once the seen mark lands; the next
 *  page that meets a seen sig draws nothing. r11839 M2: the mark is written only at a draw into an OPEN section (a folded one hides its
 *  notes: drawn there, the line is still owed) or at the press that unfolds it — chanCaps.oldMailSeenStep. */
let OM_SEEN = null, OM_SEEN_READ = false;
const OM_SHOWN = new Set();
const omSeenFrom = (st) => { const s = st && st.channelsOldMailSeen; return s && typeof s === 'object' && !Array.isArray(s) ? Object.fromEntries(Object.entries(s).filter(([k, v]) => typeof k === 'string' && typeof v === 'string')) : {}; };
function oldMailLineShown(id, v, open = true) {
  const key = `${id}\n${v && v.sig}`;
  const s = chanCaps.oldMailSeenStep(v, { open, shownHere: OM_SHOWN.has(key), seen: OM_SEEN ? OM_SEEN[id] : null, seenRead: OM_SEEN_READ });   // r11839 M2
  if (s.draw && open && v && v.line === 'end') OM_SHOWN.add(key);   // drawn VISIBLE in this tab: it stands here for the tab's life
  if (!s.mark) return s.draw;
  const next = { ...(OM_SEEN || {}), [id]: String(v.sig) };
  OM_SEEN = LIVE_ACCOUNTS ? Object.fromEntries(Object.entries(next).filter(([k]) => k === id || LIVE_ACCOUNTS.has(k))) : next;
  fetch('/api/user-state', { method: 'PATCH', headers: JSON_HDR, body: JSON.stringify({ channelsOldMailSeen: OM_SEEN }) }).catch(() => {});
  return s.draw;
}
function setSeen(id, sig) {
  const next = { ...(SEEN || {}), [id]: sig };
  SEEN = LIVE_ACCOUNTS ? Object.fromEntries(Object.entries(next).filter(([k]) => k === id || LIVE_ACCOUNTS.has(k))) : next;
  if (!SEEN_READ) return;   // B-225b R4: never read (a held list) — put away on this view only, never written WHOLE over the hub's
  fetch('/api/user-state', { method: 'PATCH', headers: JSON_HDR, body: JSON.stringify({ channelsNoticesSeen: SEEN }) }).catch(() => {});
}
/** lane channels-fold-default: this page's fold PATCHes in flight — the broadcast echo of an EARLIER one is older than
 *  FOLDS (two quick presses: fold, open — the first echo would fold the section again under the person's hand) */
let FOLD_WRITES = 0;
/** Every live panel's `{c, draw}` — a fold another client made repaints them
 *  all; a panel no longer in the document is pruned at the next dispatch. */
const FOLD_LISTENERS = new Set();
async function loadFolds(app) {
  if (!foldsWired) {
    foldsWired = true;
    app.ws.onGlobal((msg) => { if (msg.type === 'user-state-updated' && msg.state && msg.state.channelsNoticesSeen) { SEEN = seenFrom(msg.state); SEEN_READ = true; } });   // lane channel-row-notices
    app.ws.onGlobal((msg) => { if (msg.type === 'user-state-updated' && msg.state && msg.state.channelsOldMailSeen) { OM_SEEN = omSeenFrom(msg.state); OM_SEEN_READ = true; } });   // U3c unit C (C2)
    app.ws.onGlobal((msg) => { if (msg.type === 'user-state-updated' && msg.state && msg.state.channelsPanelFolds) { if (FOLD_WRITES > 0) return; FOLDS = foldsFrom(msg.state); FOLDS_READ = true; for (const l of [...FOLD_LISTENERS]) { if (!l.c.isConnected) { FOLD_LISTENERS.delete(l); continue; } try { l.draw(); } catch {} } } });
  }
  if (FOLDS && FOLDS_READ) return FOLDS;
  const st = await fetchJson('/api/user-state');
  if (!stateLanded(st)) { if (!FOLDS) FOLDS = foldsFrom({}); if (!SEEN) SEEN = {}; if (!OM_SEEN) OM_SEEN = {}; return FOLDS; }   // B-225b R4: no map read (a held list) — the defaults drawn, nothing written
  FOLDS = foldsFrom(st); FOLDS_READ = true;
  SEEN = seenFrom(st); SEEN_READ = true;   // lane channel-row-notices
  OM_SEEN = omSeenFrom(st); OM_SEEN_READ = true;   // U3c unit C (C2)
  return FOLDS;
}
function setFold(part, folded) {
  FOLDS = foldsToWrite({ ...(FOLDS || {}), [part]: !!folded }, LIVE_ACCOUNTS);
  if (!FOLDS_READ) return;   // B-225b R4: the map was never read — this fold is the view's only, never written WHOLE over the hub's
  FOLD_WRITES++;
  fetch('/api/user-state', { method: 'PATCH', headers: JSON_HDR, body: JSON.stringify({ channelsPanelFolds: FOLDS }) }).catch(() => {}).finally(() => { FOLD_WRITES = Math.max(0, FOLD_WRITES - 1); });
}

/** A row's time: HH:MM today, "Yesterday", else the date in the DEVICE's language. */
function rowTime(ms, now = Date.now()) {
  if (!ms) return '';
  const d = new Date(ms), n = new Date(now);
  if (d.toDateString() === n.toDateString()) return clockOf(ms);
  if (d.toDateString() === new Date(now - 86400e3).toDateString()) return t('Yesterday');
  return dateOf(ms, { now });
}

/** THE GROUP ROW's menu (a group, not a channel conversation — its verbs are
 *  the group's own; a channel row keeps the `channel-row` contributions). */
function groupMenu(app, g) {
  const items = [{ label: t('Open'), action: () => app.openChannel(GROUP_ADAPTER_ID, g.id) }];
  items.push({ label: t('Members & notifications…'), action: () => showGroupDetail(app, g) });
  if (!g.archivedAt) {
    if (!(g.pair && g.pair.length)) items.push({ label: t('Invite…'), action: () => showGroupMembersDialog(app, { group: g }) });
    items.push({ separator: true });
    items.push({ label: t('Rename…'), action: () => renameGroup(g) });
    items.push({ label: t('Archive'), action: () => archiveGroup(g) });
  }
  return items;
}

/** THE FIRST SCREEN'S FILTER (R3, design §23.4): one search box over the rows
 *  the panel already holds (title / source / last line) — a query, never an
 *  account field (the oauth-field-parity census names this owner). */
function filterBox(onInput) {
  const row = chanEl('div', 'chan-find');
  const input = document.createElement('input');
  input.type = 'search'; input.className = 'chan-find-input'; input.dataset.channelFilter = '1';
  input.placeholder = t('Filter…');
  input.title = t('Filter conversations');
  input.spellcheck = false;
  input.addEventListener('input', onInput);
  row.appendChild(input);
  return { row, input };
}

/**
 * Render the rail panel into `c`. THE FIRST SCREEN IS THE GROUP LIST (design
 * §22, the owner's IM model): every agent group and every conversation of a
 * connected account (2026-09-26: an aggregated IM — there is no track step)
 * in ONE list sorted by last activity — row = glyph + name + time / source
 * chip + last line + unread. The accounts (connect, re-authorize, search,
 * the account / pattern grains, the per-account conversation rows with
 * Refresh every / Assign / Reach) and the MESSAGE WATCHER (the built-in
 * agents-as-sources section) are SECONDARY sections below, each folded by
 * the user and the fold persisted.
 *
 * Renders ONCE per tab entry (the rail's renders-once guard) and repaints IN
 * PLACE from the two broadcasts — `channels-updated` carries the recomputed
 * digest, `channel-groups-updated` the recomputed group list — so a repaint
 * costs no fetch (the cache-invalidation law: one dirty signal, one computation).
 */
export function renderChannelsPanel(app, c) {
  const bar = document.createElement('div');
  bar.className = 'chan-bar';
  const summary = document.createElement('div');
  summary.className = 'chan-summary';
  bar.appendChild(summary);
  // g3: "New group" — the owner's explicit act (D1: a group exists only by an action)
  const newBtn = btn('', () => showGroupMembersDialog(app), 'chan-newgroup-btn');
  newBtn.dataset.newGroup = '1';
  newBtn.title = t('New group — pick live agent sessions to talk with');
  const newLabel = document.createElement('span');
  newLabel.className = 'chan-newgroup-label';
  newLabel.textContent = t('New group');
  newBtn.append(icon('plus', 12), newLabel);
  // P3: the Outbox entry point, with the awaiting count from the digest.
  const outboxBtn = btn('', () => app.openChannelOutbox(), 'chan-outbox-btn');
  outboxBtn.dataset.outboxButton = '1';
  const outboxLabel = document.createElement('span');
  outboxLabel.className = 'chan-outbox-label';
  outboxLabel.textContent = t('Outbox');
  const outboxCount = document.createElement('span');
  outboxCount.className = 'chan-outbox-count';
  // the glyph carries the button where the label cannot fit (MEASURED: the
  // 260px sidebar leaves 172px for the bar; the summary + the word do not both fit)
  outboxBtn.append(icon('outbox', 12), outboxLabel);
  // lane attention-policy (owner 2026-10-13): THE DOOR to how "needs attention" is decided — the Settings window's own
  // block of rows (settings-ui renderBlock, never a copy): a popover on a desk, a sheet on a phone. A switch flipped
  // there redraws this list at once (`attnPolicy` is read per draw; the server's first read holds every rule's rows).
  const attnBtn = btn('', () => openAttentionDoor(app, attnBtn), 'chan-attn-door');
  attnBtn.dataset.attentionDoor = '1';
  attnBtn.title = t('How "needs attention" is decided');
  attnBtn.setAttribute('aria-label', attnBtn.title);
  // lane chan-attn-door-icon (fleet inc-mv7egwmp-u4ql, 2026-10-14): THE COG ALONE at every width — the ⚙ System button's
  // own (UI_ICONS.cog, 14 px) in a 24 px square; the words ride title + aria-label (a label beside it made a long button
  // in a wide panel / a Channels window: 「设置按钮应该本来只有个 icon 大小」)
  attnBtn.append(icon('cog', 14));
  const attnPolicy = () => (app.settings ? attentionPolicy((k) => app.settings.get(k)) : null);
  const onPolicy = () => { if (c.isConnected && groups !== null) draw(); };
  for (const code of ATTENTION_RULES) app.settings?.on?.(`channels.attention.rule.${code}`, onPolicy);
  // lane attention-predicate-shared (decision 4): the owner's band switches + the cap (their ONE reader, settingsPolicy) —
  // a change redraws 「需要我」 at once, like a rule's switch
  const bandPolicy = () => settingsPolicy((k) => app.settings?.get?.(k), { expanded: NEEDS_OPEN });
  for (const b of BANDS) app.settings?.on?.(bandKey(b.code), onPolicy);
  app.settings?.on?.(CAP_KEY, onPolicy);
  // R3 (§23): THE HEADER IS THE VIEW SWITCH — "{n} need attention" | "All {n}"
  // (a `chan-seg`, the Outbox window's Awaiting | All grammar) in the summary's
  // place; a click redraws from the digest already in hand (no fetch)
  const seg = chanEl('div', 'chan-seg chan-view-seg');
  const segFocus = chanEl('button', 'jobs-btn chan-view-btn');
  segFocus.type = 'button'; segFocus.dataset.view = 'focus';
  const segAll = chanEl('button', 'jobs-btn chan-view-btn');
  segAll.type = 'button'; segAll.dataset.view = 'all';
  for (const b of [segFocus, segAll]) b.onclick = (ev) => { ev.stopPropagation(); VIEW = b.dataset.view; drawOwn(); wantAll(); };
  /** design 008: All draws its OWN list (newest first, read from the server) — read on first view or when stale. */
  function wantAll() {
    if (VIEW !== 'all') return;
    const l = store.lists.get('all');
    if (!l || !l.loaded || l.stale) readList('all').catch(() => {});
  }
  seg.append(segFocus, segAll);
  summary.appendChild(seg);
  // …and the FILTER over the rows the list shows (title / source / last line),
  // outside the repainted list so a broadcast never eats a keystroke
  const { row: find, input: findInput } = filterBox(() => { drawOwn(); queueSearch(); });
  // the second row: the filter, then the two actions (New group, Outbox) — the switch
  // above gets the WHOLE width (measured: beside the two buttons at the 188 px rail it
  // cut "1 需关注" to "1 需…" and "全部 8" to "全…")
  find.append(newBtn, outboxBtn, attnBtn);
  const root = document.createElement('div');
  root.className = 'chan-list';
  c.append(bar, find, root);

  /** The two inputs the list is drawn from — `digest` = the accounts, counts and totals of the last read / broadcast
   *  (design 008: its rows live in `store`, keyed), `groups` the group list (replaced whole by its broadcast). */
  let digest = null, groups = null;
  let groupsPausedNow = false;   // B-f276 1c (r1143 (6)): the groups' list refused store-blocked — an empty list then is no truth («No groups yet» never drawn)
  const store = createRowStore();
  // design 008: A LIST READ FROM THE SERVER — a page (its end came near), a re-read of what a stale list had, the search.
  //  One read per list at a time; a row a broadcast wrote while the page was on its way keeps the broadcast's copy.
  const reading = new Set();
  // B-f37d C4b (主开发 r8892 line 5): THE SEARCH's REQUESTER — this panel's own id (on the hub a newer ask of it supersedes its older
  //  scan of older mail) — and the words its search read in flight asks: a NEWER query is asked at once, never dropped behind it (the
  //  older answer is dropped by its words when it lands)
  const SEARCHER = `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`;
  let searchQ = null;
  let searchAgain = false;   // r9156 (2): a re-read of the same words arrived while the search's read was in flight
  async function readList(name, { more = false, q = '' } = {}) {
    if (!c.isConnected) return;
    // r9156 (2): a re-read of the SAME words (the whole push at an archive's ready) that arrives while the search's read is in flight is
    // never dropped — remembered, and asked once more when that read ends
    if (reading.has(name) && !(name === 'search' && !more && q !== searchQ)) { if (name === 'search' && !more && q === searchQ) searchAgain = true; return; }
    if (name === 'search') ensureList(store, 'search', { q });
    const qs = pageQueryOf(store, name, { more });
    if (name === 'search') { qs.who = SEARCHER; if (!more && q !== searchQ) searchAgain = false; searchQ = q; }
    const total0 = name === 'search' && more ? (store.lists.get(name) || {}).total : null;
    const gen = store.gen;
    const l0 = store.lists.get(name);
    // a RE-READ keeps the RANGE the list had (owner 2026-10-03: a reconnect / a whole broadcast never jumps a list back
    //  to its top) — pages of PAGE_MAX until it holds what it held, at most REREAD_PAGES
    const want = more || !l0 ? 0 : Math.max(l0.had || 0, l0.keys.size);
    reading.add(name);
    if (more && digest !== null && groups !== null) draw();   // the skeleton row at the list's end while the page is read
    let landed = false;
    try {
      const url = (x) => '/api/channels/rows?' + new URLSearchParams(x).toString();
      let page = await fetchJson(url(qs));
      if (want > PAGE_MAX && page && !page.error) {
        const acc = [...(page.rows || [])];
        for (let k = 1; k < REREAD_PAGES && page.next && acc.length < want; k++) {
          const nx = await fetchJson(url({ ...qs, limit: String(PAGE_MAX), beforeAt: String(page.next.lastAt), beforeKey: page.next.key }));
          if (!nx || nx.error) break;
          acc.push(...(nx.rows || []));
          page = nx;
        }
        page = { ...page, rows: acc };
      }
      // B-f37d C4a: a page refused by the older mail's own code keeps the rows and the cursor and SAYS so at the list's end
      if (page && page.error && /^(archive-|cold-)/.test(String(page.code || ''))) { const lc = store.lists.get(name); if (lc) lc.coldCode = String(page.code); }
      if (!c.isConnected || !page || page.error) return;
      if (name === 'search' && (store.lists.get('search') || {}).q !== q) return;   // the words moved on while it was read
      applyPage(store, name, page, { replace: !more, gen, q });
      landed = true;
      // B-f37d C4b (主开发 r8892 line 5): the search's FIRST answer is the hot matches and «searching» (or «busy»: a turn awaited) —
      //  drawn now; then the awaited ask (older=wait), answered at the scan's end or its bound. r9038 (a): NO STATE STANDS WITH NOTHING
      //  LEFT THAT CAN CHANGE IT — while the answer still says «searching» (a scan past the ask's bound) the page asks again at once (the
      //  ask itself waits for the scan); «busy» (no turn: the queue full, or a turn waited past its bound) or an ask that failed is asked
      //  again after a pause that grows (SEARCH_REASK_MS, doubled, at most SEARCH_REASK_MAX_MS) — as long as these words are the search
      //  and the panel stands; so «older mail is searched when one ends» is what happens
      let st = name === 'search' && page.archive ? page.archive.state : null;
      if (st === 'searching' || st === 'busy') {
        if (digest !== null && groups !== null) draw();
        let pause = SEARCH_REASK_MS;
        for (;;) {
          const gen2 = store.gen;
          const later = await fetchJson(url({ ...qs, older: 'wait' }));
          if (!c.isConnected || (store.lists.get('search') || {}).q !== q || searchQ !== q) break;
          if (later && !later.error) applyPage(store, name, later, { replace: !more, gen: gen2, q });
          if (later && !later.error && !later.archive) break;   // r9156 (4): an answer with no archive part (the account removed, the scope gone): nothing older to ask for
          st = later && !later.error && later.archive ? later.archive.state : 'failed';
          if (st !== 'searching' && st !== 'busy' && st !== 'failed') break;
          if (digest !== null && groups !== null) draw();
          if (st !== 'searching') { await new Promise((z) => setTimeout(z, pause)); pause = Math.min(SEARCH_REASK_MAX_MS, pause * 2); }
          if (!c.isConnected || (store.lists.get('search') || {}).q !== q || searchQ !== q) break;
        }
      }
      // a deeper page scans again from its cursor: its total counts the older matches it found — the list keeps the larger, open
      if (total0 != null) { const l = store.lists.get(name); if (l && l.archive && l.archive.open) l.total = Math.max(Number(total0) || 0, Number(l.total) || 0); }
    } finally {
      if (name !== 'search' || searchQ === q) reading.delete(name);
      if (c.isConnected && digest !== null && groups !== null) draw();
      // r9156 (2): a re-read of these words dropped while this read ran is asked once more now
      if (name === 'search' && !more && searchAgain && searchQ === q && c.isConnected) { searchAgain = false; readList('search', { q }).catch(() => {}); }
      // A WHOLE PUSH THAT MET THIS READ asked for the list anew, and that was dropped (one read a list): its page leaves the list stale, and it is read
      // again now. Once a push: the page of that read is no older than the push, and lifts the mark; a read that failed asks for nothing here
      else if (landed && (store.lists.get(name) || {}).stale) reread([name]);
      // a screen the new rows do not fill reads on (FILL_PAGES bounds it)
      if (landed) raf(() => { const el = ends.get(name); if (el && el.isConnected && nearEnd(el)) pull(name); });
    }
  }
  // THE LIST'S END LOADS ITSELF (owner 2026-10-03: no "Show more" — seamless): a sentinel after the last row, watched by
  //  an IntersectionObserver ONE SCREEN AHEAD (rootMargin = the scroll box's height), reads the next page; a skeleton row
  //  stands there while it is read; at the end, nothing. A screen the pages do not fill reads on — at most FILL_PAGES
  //  pages while the view does not move down the list, so a maximize / a resize can not chain reads without bound; the
  //  end leaving the view, a scroll further down, or focus reaching it starts a new count. These are our own row pages, not a vendor's metered
  //  list (channel-paging's "a scroll is not intent" rule is about those).
  const ends = new Map();    // list name → its kept end element
  const chain = new Map();   // list name → pages read while its end stayed in view
  const chainTop = new Map();   // list name → the scroll box's scrollTop at its last read
  let io = null, ioRoot = null, scrollAt = null, scrollQueued = false;
  const scrollTopOf = () => (ioRoot ? ioRoot.scrollTop : ((document.scrollingElement || document.documentElement || {}).scrollTop || 0));
  function pull(name) {
    const l = store.lists.get(name);
    if (!l || !l.next || reading.has(name) || !c.isConnected) return;
    // a person scrolling DOWN asks again each time (verify r1: a fling that kept the end in view stopped after
    //  FILL_PAGES) — the bound is for reads the view did not move for; a resize never moves scrollTop down the list
    const top = scrollTopOf();
    if (top > (chainTop.has(name) ? chainTop.get(name) : Infinity)) chain.set(name, 0);
    chainTop.set(name, top);
    const n = chain.get(name) || 0;
    if (n >= FILL_PAGES) return;
    chain.set(name, n + 1);
    readList(name, { more: true, q: name === 'search' ? (findInput.value || '').trim() : '' }).catch(() => {});
  }
  /** The scroll box a list's end is watched in — the one that SCROLLS (`scrollerOf`: an `overflow: auto` box as tall as
   *  its content scrolls nothing; verify r1: watching one made every end "near" and its scrollTop never moved) — else
   *  the viewport (nothing overflows yet: every end is in view, and the fill bound holds). */
  function scrollRootOf() { return scrollerOf(); }
  /** Is the end drawn (a folded card's is not) and within one screen below what its scroll box shows? */
  function nearEnd(el) {
    if (!el.getClientRects().length) return false;
    const r = el.getBoundingClientRect(), box = ioRoot ? ioRoot.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    return r.bottom >= box.top && r.top <= box.bottom + (box.bottom - box.top);
  }
  function watchEnd(el) {
    if (typeof IntersectionObserver !== 'function') return;
    const r = scrollRootOf();
    if (!io || ioRoot !== r) {
      if (io) io.disconnect();
      ioRoot = r;
      io = new IntersectionObserver((entries) => {
        if (!c.isConnected) { io.disconnect(); return; }
        for (const e of entries) { const name = e.target.dataset.list; if (!e.isIntersecting) chain.set(name, 0); else pull(name); }
      }, { root: r, rootMargin: '0px 0px 100% 0px' });
      if (scrollAt) scrollAt.removeEventListener('scroll', onScroll);
      scrollAt = r || window;
      scrollAt.addEventListener('scroll', onScroll, { passive: true });
      for (const s of ends.values()) if (s.isConnected) io.observe(s);
    }
    io.observe(el);
  }
  /** A scroll with an end still in view (the observer only speaks when it crosses) — once a frame; a panel gone lets go. */
  function onScroll() {
    if (!c.isConnected) { if (scrollAt) scrollAt.removeEventListener('scroll', onScroll); if (io) io.disconnect(); return; }
    if (scrollQueued) return;
    scrollQueued = true;
    raf(() => { scrollQueued = false; for (const [name, el] of ends) if (el.isConnected && nearEnd(el)) pull(name); });
  }
  /** B-f37d C4a (主开发 r8567 line 10): THE END ROW of a list over older mail — what the archive behind it is doing, in words: being
   *  read (not asked yet, pending, a page read late), cannot be read now (failed, held, a page refused), not searched here yet (a
   *  filter); lines left unread with their count. A plain status row, never a control. `acct`: an account card's own archive state. */
  function coldNoteEl(name, acct = null) {
    const l = store.lists.get(name);
    const a = l && l.archive && typeof l.archive === 'object' ? l.archive : null;
    const words = [], st0 = archiveNoteState(l, acct);   // r9879 M: the list's state and the card's own, read by the client store's one rule
    if (st0 === 'reading') words.push(t('Older mail is being read…'));
    else if (st0 === 'cannot') words.push(t('The older mail of this account cannot be read now'));
    else if (st0 === 'unread') words.push(t('Older mail is not read yet — it is read when this list reaches its end'));   // B-f37d C5 unit C's follow (主开发 r9765 (1)): not read is never empty
    // B-f37d C4b (主开发 r8892 lines 1 and 8): THE SEARCH's STATE in words — searching, a part not searched (counted, never «empty»),
    //  further down as one scrolls, many searches running; «No conversation matches» is drawn only at «done»
    const ss = a && typeof a.state === 'string' ? a.state : null;
    if (ss === 'searching') words.push(t('Searching older mail…'));
    else if (ss === 'busy') words.push(t('Many searches are running — older mail is searched when one ends'));
    else if (ss === 'over') words.push(t('Older mail further down is searched as you scroll'));
    // r9038: a part not searched is said whenever it is counted — beside «over» too (a torn segment stays counted in every later
    // search); the parts counted only (an account not searched is said by its own state's words above)
    if ((ss === 'unread' || ss === 'over') && Number(a.parts) > 0 && Number(a.of) > 0) words.push(t('Part of the older mail could not be searched ({n} of {m} parts)', { n: Number(a.parts), m: Number(a.of) }));
    else if (ss === 'unread' && Number(a.parts) > 0 && !words.length) words.push(t('The older mail of this account cannot be read now'));
    if (a && Number(a.unread) > 0) words.push(t('{n} older threads could not be read now', { n: Number(a.unread) }));
    if (!words.length) return null;
    const el = chanLine('empty-hint chan-groups-empty chan-list-note', words.join(' · '));
    el.setAttribute('role', 'status');
    return el;
  }
  /** The END of a paged list: while the server has more, the sentinel (a skeleton row while a page is read); else null. */
  function endOfList(name) {
    const l = store.lists.get(name);
    if (!l || !l.next) return null;
    const el = keep('end:' + name, () => {
      const s = document.createElement('div');
      s.className = 'chan-list-end';
      s.dataset.list = name;
      s.tabIndex = 0;   // the keyboard and a screen reader reach the end too — focus there reads the next page
      s.addEventListener('focus', () => { chain.set(name, 0); pull(name); });
      return s;
    });
    const busy = reading.has(name);
    el.classList.toggle('chan-row-skeleton', busy);
    if (busy) { el.setAttribute('role', 'status'); el.setAttribute('aria-busy', 'true'); } else { el.removeAttribute('role'); el.removeAttribute('aria-busy'); }
    el.setAttribute('aria-label', busy ? t('Loading more conversations…') : t('More conversations load here'));
    ends.set(name, el);
    raf(() => { if (el.isConnected) watchEnd(el); });
    return el;
  }
  // focus on the LAST row's own parts (its ⋯ button) reads on too
  root.addEventListener('focusin', (ev) => {
    const row = ev.target && ev.target.closest ? ev.target.closest('.chan-grow, .chan-row') : null;
    const end = row && row.nextElementSibling;
    if (end && end.classList.contains('chan-list-end')) { chain.set(end.dataset.list, 0); pull(end.dataset.list); }
  });
  /** The lists a first read / reconnect / whole broadcast left stale: the one on screen re-reads now, the rest on view. */
  function reread(names) {
    for (const n of names || []) {
      if (n === 'all' && VIEW === 'all') readList('all').catch(() => {});
      else if (n === 'search' && (findInput.value || '').trim()) readList('search', { q: (findInput.value || '').trim() }).catch(() => {});
      else if (n.startsWith('account:')) readList(n).catch(() => {});
    }
  }
  // the filter's SERVER half (design 008): the attention rows filter locally at once; 250 ms after the last keystroke
  //  the server answers how many rows of All match ("{n} more in All") — and the All view pages that answer
  let searchTimer = null;
  function queueSearch() {
    if (searchTimer) clearTimeout(searchTimer);
    const q = (findInput.value || '').trim();
    if (!q) { store.lists.delete('search'); return; }
    searchTimer = setTimeout(() => { searchTimer = null; readList('search', { q }).catch(() => {}); }, SEARCH_DEBOUNCE_MS);
  }

  /** The nearest scroll container above the list (the rail's `#all-sessions-list`,
   *  a window's content) — the thing whose scrollTop a repaint must not move. */
  function scrollerOf() {
    for (let n = root.parentElement; n; n = n.parentElement) {
      if (n === document.body) return null;
      const oy = getComputedStyle(n).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n;
    }
    return null;
  }

  /** THE ROWS IN VIEW STAY WHERE THEY ARE when the hub's word changes something above them (B-9506): a message takes its conversation to the top, a hint goes. What the
   *  browser's own scroll anchoring does of it is not relied on: Safari has none, and Chrome left these rows to slide. Measured behind the draw, so what it did do is not done twice. → null: nothing to hold */
  function rowsInView(scroller) {
    if (!scroller || !(scroller.scrollTop > 0)) return null;
    const all = () => [...root.querySelectorAll('[data-grow], [data-conv]')], keyOf = (x) => (x.dataset.grow ? 'g ' + x.dataset.grow : 'c ' + x.dataset.conv);
    const at = scroller.getBoundingClientRect(), was = [];   // a row in a folded part has no box: it stands nowhere
    for (const el of all()) { const box = el.getBoundingClientRect(); if (box.height && box.top < at.bottom && box.bottom > at.top && was.push({ key: keyOf(el), el, top: box.top }) === 6) break; }
    return { moved: () => {
      const gone = was.some((x) => !x.el.isConnected), fresh = new Map(gone ? all().map((x) => [keyOf(x), x]) : []), now = new Map();
      for (const x of was) { const el = x.el.isConnected ? x.el : fresh.get(x.key), box = el && el.getBoundingClientRect(); if (box && box.height) now.set(x.key, box.top); }
      return rowsShift(was, now) / (at.height / scroller.offsetHeight || 1);   // a box is told in the screen's pixels, a place in the list's own
    } };
  }
  /**
   * WHAT STANDS ON TOP OF THE LIST AND GOES BY THE HUB'S WORD WAITS FOR THE HAND (B-9506). With no group and nothing attended a hint of 138 px stands above every row; the first group,
   * or the first conversation that needs somebody, took it away, and every row below slid up under a pointer on its way to one. While a hand is at work over the list (it moved or
   * pressed within HAND_MS) and that place is in sight, such a draw waits: until the pointer has left, or lies still, HAND_MAX_MS at most. A person's own act (another view, other words, a fold) draws at once.
   */
  const HAND_MS = 1500, HAND_MAX_MS = 6000;
  let handAt = null, handWait = null, waitsSince = null, hintStood = null;   // `hintStood`: { hint, asked } of the last draw
  const handStops = () => { if (handWait === null) return false; clearTimeout(handWait); handWait = null; return true; };
  for (const k of ['pointermove', 'pointerdown']) root.addEventListener(k, () => { handAt = performance.now(); }, { passive: true });
  // a finger that taps leaves BEFORE its click is told: only a pointer's leaving ends the wait
  root.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'touch') return; handAt = null; if (handStops()) draw(); }, { passive: true });
  function hintWaits(hint, asked) {
    handStops();
    const now = performance.now(), list = boxes.get('groups'), free = ownAct || handAt === null || !hintStood || !list || hint === hintStood.hint || asked !== hintStood.asked;
    const left = free ? 0 : Math.min(HAND_MS - (now - handAt), HAND_MAX_MS - (now - (waitsSince ??= now)));
    if (left > 0) {
      const head = list.firstElementChild, line = head && head.matches('.chan-groups-empty') ? head : null, view = scrollerOf(), edge = view ? view.getBoundingClientRect().top : 0, box = (line || list).getBoundingClientRect();
      if (line ? box.bottom > edge : box.top >= edge - 1) { handWait = setTimeout(() => { handWait = null; draw(); }, left); return true; }
    }
    hintStood = { hint, asked }; waitsSince = null;
    return false;
  }
  /** A person's own act on this list opens or folds something: the list's place is left as it stands, and what is under the press may move. */
  let ownAct = false;
  const drawOwn = () => { ownAct = true; try { draw(); } finally { ownAct = false; } };

  /** REPAINT IN PLACE (a1 D12): the new tree is built into a fragment and
   *  swapped in with ONE `replaceChildren` — the scroller never sees an empty
   *  list, so its scrollTop is restored exactly where the user left it, the
   *  module-level fold sets keep every collapsed section, and nothing is
   *  fetched (the digest / the group list on the broadcast IS the computation). */
  function draw() {
    if (!c.isConnected) return;
    const scroller = scrollerOf();
    const keepTop = scroller ? scroller.scrollTop : 0;
    const stood = ownAct ? null : rowsInView(scroller);
    // IN PLACE (verify round 4): the top-level nodes, the group list, every part, every account section and its
    // rows box are KEPT across draws and reconciled — a node already where it belongs is never detached, so the
    // 879-row lists are not re-laid out per broadcast and a click in flight on a row survives it
    const top = build(digest || {});
    if (!top) return;   // B-9506: this one waits for the hand over the list (hintWaits)
    pruneMemo();
    reconcile(root, top);
    if (scroller && scroller.scrollTop !== keepTop) scroller.scrollTop = keepTop;
    const moved = stood ? stood.moved() : 0;
    if (moved) scroller.scrollTop += moved;   // from where it stands: near its end a list that lost height has been cut back already
    raf(() => { if (root.isConnected) fitRowPills(root); });   // int214: the pills' forms for the room the rows have now
  }

  /** A SECONDARY section (Accounts / Message watcher): a fold head + a body;
   *  the fold is the user's, persisted (`channelsPanelFolds`). */
  function part(key, label, countText, fill, foldedByDefault = false) {
    const p = keep('part:' + key, () => {
      const el = document.createElement('div');
      el.dataset.part = key;
      const h = document.createElement('div');
      h.className = 'chan-part-head';
      h.appendChild(icon('chevronDown', 10, 'chan-part-chev'));
      const nm = document.createElement('span');
      nm.className = 'chan-part-name';
      h.appendChild(nm);
      const b = document.createElement('div');
      b.className = 'chan-part-body';
      el.append(h, b);
      return el;
    });
    // lane channels-fold-default: a literal boolean is the person's choice; none (Accounts' `null`) ⇒ the derived default
    const choice = FOLDS ? FOLDS[key] : null;
    const folded = typeof choice === 'boolean' ? choice : !!foldedByDefault;
    p.className = 'chan-part' + (folded ? ' chan-part-collapsed' : '');
    const h = p.firstChild, b = p.lastChild;
    h.querySelector('.chan-part-name').textContent = label;
    let n = h.querySelector('.chan-part-count');
    if (countText) { if (!n) { n = document.createElement('span'); n.className = 'chan-part-count'; h.appendChild(n); } n.textContent = countText; } else if (n) n.remove();
    h.onclick = () => { const now = !p.classList.contains('chan-part-collapsed'); p.classList.toggle('chan-part-collapsed', now); setFold(key, now); if (!now && typeof partUnfolded[key] === 'function') partUnfolded[key](); };   // r11970 (A): the press that unfolds the part marks what it brings into sight
    const items = [];
    fill({ appendChild: (x) => { items.push(x); return x; } }, folded);
    reconcile(b, items);
    return p;
  }

  let pausedNow = null;   // B-f276 A3: the digest's held files (null = not paused) — an empty list then is no truth
  let readingNow = null;  // r12339: the index read in steps after the start — { done, of } (bytes) while it reads; the held line's reading form
  let listNow = false;    // B-adb0: the list stands (channelsListStands) — only then does a draw decide a default that is held
  function build(d) {
    listNow = !!store.wholeGen && channelsListStands(d);   // a partial word that came before the first answer names accounts and no rows
    pausedNow = d && d.paused && Array.isArray(d.paused.files) && d.paused.files.length ? d.paused.files : null;
    readingNow = pausedNow && d.paused.reading && typeof d.paused.reading === 'object' ? d.paused.reading : null;
    const top = [];
    const into = { appendChild: (x) => { top.push(x); return x; } };
    const adapters = (d && d.adapters) || [];
    walkState.clear(); for (const a of adapters) if (a && a.id) walkState.set(String(a.id), { kind: a.walkKind || null, bounded: !!a.walkBounded, walk: a.walk || null, enabled: a.enabled !== false, row: { walkKind: a.walkKind || null, walkWhy: a.walkWhy || null, walkBounded: !!a.walkBounded, walkLogBytes: a.walkLogBytes, walkLogPartial: !!a.walkLogPartial } });   // B-5ab4 step 3A U2: the window's menu reads it
    const badges = accountBadges(adapters);   // lane channels-badges: this build's ONE map — the rows and the cards read it
    curBadges = badges;   // lane channels-list-polish: the per-account rows wear their account's badge too
    curSystems = new Set(adapters.filter(offersPaths).map((a) => a.id));   // lane webhook-l2-ui: their rows wear the robot, muted
    // design 008: the ATTENTION rows the store holds — the server's list (verify r1: a held row's stale tag never draws
    //  it here); All and each account draw their own lists below
    const convs = focusRowsOf(store, Date.now());
    const { rows, archived } = groupListRows({ groups: groups || [], conversations: convs, adapters, untitled: (kind) => chanCaps.untitledText(kind, { t }) });
    // R3 (§23): the ATTENTION list by default — what matters, one tag each (PURE firstScreen / statusTag)
    const q = findInput.value || '';
    const now = Date.now();
    const fs = firstScreen(rows, { view: VIEW, q, now, policy: attnPolicy() });
    // design 008: THE COUNTS are the server's (kept facts) — the attention rows past the first read's cut and every row
    //  of All are not on this client; All draws its own paged list (`search` under a query), groups interleaved by
    //  activity down to the list's edge (a group older than the last row read waits for the next page)
    const groupN = rows.filter((r) => r.kind === 'group').length;
    const counts = (d && d.counts) || null;
    const allN = counts ? groupN + (Number(counts.all) || 0) : fs.all;
    const focusN = fs.focus + (Number(store.cut) || 0);
    const allName = q.trim() ? 'search' : 'all';
    const allList = store.lists.get(allName) || null;
    const allReady = !!(allList && allList.loaded);
    const hint = groupsPausedNow || pausedNow ? 'paused' : !rows.length && !q.trim() ? 'none' : fs.view === 'focus' && !focusN ? 'focus' : '';   // the line on top of the list, if one is due
    if (hintWaits(hint, `${fs.view} ${q}`)) return null;
    if (fs.view === 'all') {
      const listed = groupListRows({ groups: groups || [], conversations: listRows(store, allName), adapters, untitled: (kind) => chanCaps.untitledText(kind, { t }) }).rows;
      fs.shown = filterRows(allList && allList.next ? listed.filter((r) => r.kind !== 'group' || !afterCursor(r, allList.next)) : listed, q);
    } else if (q.trim()) {
      // "{n} more in All": the server's matches over every row, less the attention rows shown
      const sl = store.lists.get('search');
      fs.moreInAll = sl && sl.loaded && sl.q === q.trim() ? Math.max(0, (Number(sl.total) || 0) - fs.shown.filter((r) => r.kind === 'conv').length) : 0;
      fs.moreOpen = !!(sl && sl.archive && sl.archive.open);   // B-f37d C4b: older mail not all searched — the count is open («{n}+»)
    }
    // lane attention-predicate-shared (decision 7): THE FIRST SCREEN SPLITS — 「需要我」 = the rows a person or an agent waits
    //  on, placed by the attention list's bands (≤ the cap on screen, the rest folded BY BAND, 搁置 at the tail), above
    //  「相关」 (context: handed over, read, replied, held, the agent groups) folded under it. The attention view without a
    //  query only — a query searches everything and nothing folds under it (the internal block's rule)
    const split = fs.view === 'focus' && !q.trim() && fs.shown.length ? firstScreenSplit(fs.shown, now, { policy: attnPolicy(), bands: bandPolicy(), needsMe }) : null;
    const words = viewSwitchText({ focus: focusN, all: allN });
    segFocus.textContent = words.focus; segFocus.title = t('What needs you or an agent: handed to an agent, read by one in the last 24 h, awaiting your approval, a held wake, or a reply of yours in the last 24 h');
    segAll.textContent = words.all; segAll.title = t('Every conversation of every connected account, newest first');
    segFocus.classList.toggle('chan-seg-on', fs.view === 'focus');
    segAll.classList.toggle('chan-seg-on', fs.view === 'all');
    segFocus.setAttribute('aria-pressed', String(fs.view === 'focus'));
    segAll.setAttribute('aria-pressed', String(fs.view === 'all'));
    const awaiting = Number(d && d.awaitingTotal) || 0;
    outboxCount.textContent = String(awaiting);
    if (awaiting) { if (!outboxCount.isConnected) outboxBtn.appendChild(outboxCount); } else outboxCount.remove();
    outboxBtn.classList.toggle('chan-outbox-attn', awaiting > 0);
    outboxBtn.title = awaiting ? t('Outbox ({n} awaiting)', { n: awaiting }) : t('Outbox');

    // r3: a store file set aside (or BLOCKED) at boot is said HERE, on the
    // first screen — accounts that vanished with an unreadable adapters.json
    // were otherwise unexplained unless the For-you inbox was opened
    for (const q of (d && d.quarantined) || []) {
      // B-f276: a file whose READ failed is HELD — nothing set aside, nothing written over — and the line names what lifts it
      // B-f276 1b (r809): every entry is a HOLD — damaged (its one door: For you), appeared since the start, started empty, or a read that failed
      {
        const held = q.done && q.to ? t("{what} was started empty — its damaged bytes are kept as {where}", { what: heldName(q.file), where: q.to })
          : q.loadedAt ? t('{what} read again and is loaded', { what: heldName(q.file) })
          : q.kind === 'damaged' ? t("{what} could not be read as itself (damaged) — it is held: nothing set aside or written over; start it empty from For you, or put a good copy back", { what: heldName(q.file) })
          : q.kind === 'appeared' ? t("{what} appeared since the start (or its storage does not keep file numbers stable) — it is kept as it is and loaded at the next start of VibeSpace", { what: heldName(q.came || q.file) })
          : q.file === 'index.json' && !q.readsAt ? t('Channels paused: {what} could not be read — nothing is fetched or sent until it reads again; once it reads, restart VibeSpace to load it', { what: heldName(q.file) })
          : q.lifts === 'next-start'
            ? (q.readsAt ? t('{what} reads again — restart VibeSpace to load it', { what: heldName(q.file) }) : t('{what} could not be read — it is held: nothing set aside or written over; once it reads, it is loaded at the next start of VibeSpace', { what: heldName(q.file) }))
            : q.file === 'adapters.json' ? t('{what} could not be read — it is held: nothing set aside or written over; your accounts come back by themselves when it reads', { what: heldName(q.file) })
              : t('{what} could not be read — it is held: nothing set aside or written over; it loads by itself when it reads', { what: heldName(q.file) });
        into.appendChild(noteLine('chan-quarantine-note', held, { warn: !q.loadedAt && !q.done }));
        continue;
      }
    }
    // r2943 (B-92fc, L1): WHAT IS LEFT of a removed account's local copy — said HERE, on the first screen, with its one press: nothing
    // removes it by itself (never at a start, never on a timer); «Try again» is the person's
    for (const pl of (d && d.purgeLeft) || []) into.appendChild(purgeLeftLine(pl));

    // ── THE FIRST SCREEN: the group list (ONE element across draws, its rows reconciled) ──
    const listEl = keep('groups', () => { const l = document.createElement('div'); l.className = 'chan-groups'; return l; });
    listEl.dataset.view = fs.view;
    const listKids = [];
    const list = { appendChild: (x) => { listKids.push(x); return x; } };
    if (groupsPausedNow && !pausedNow) {
      list.appendChild(chanLine('empty-hint chan-groups-empty chan-paused', t('The agent groups are paused — a file of theirs could not be read, so this list is not the whole list; nothing is sent until it reads again')));   // B-f276 1c
    } else if (pausedNow && readingNow) {   // r12339 (主开发 r12339 (5)): the held line's READING form — no control, gone by itself at the landing (the digest then carries no `reading`)
      const stalled = readingNow.stalledSince ? clockOf(readingNow.stalledSince) : null;   // r12348 M2: a read that has not moved says since when (the engine redraws at the stall)
      list.appendChild(chanLine('empty-hint chan-groups-empty chan-paused', readingNow.failed ? t('The channels did not start: a step of this start failed before the list of conversations was read — restart VibeSpace') : readingNow.notAsked ? t('The channels are starting: this start has not reached the read of the list of conversations since {time}; nothing is fetched or sent until it is read', { time: clockOf(readingNow.since) }) : stalled ? t('The channels are starting: the read of the list of conversations has not moved since {time}. Check the storage that holds VibeSpace\'s data — the read goes on by itself once it answers; nothing is fetched or sent until then', { time: stalled }) : t('The channels are starting: the list of conversations is being read, so this list is not shown yet; nothing is fetched or sent until it is read')));   // no figure: the page draws it once (a figure would stand still while the read goes on)
    } else if (pausedNow) {
      list.appendChild(chanLine('empty-hint chan-groups-empty chan-paused', t('The channels are paused: {what} could not be read, so this list is not the whole list; nothing is fetched or sent until it reads again', { what: heldName(pausedNow[0]) })));   // B-f276 (r566 #8)
    } else if (hint === 'none') {   // B-f37d C4b: under a query the search's own answer is said (no group and no attention row never hide «No conversation matches»)
      list.appendChild(chanLine('empty-hint chan-groups-empty', t('No groups yet. "New group" starts one with live agent sessions; an agent can too (vibespace-msg group create). Every conversation of an account you connect below appears here as well.')));
    } else if (hint === 'focus') {
      list.appendChild(chanLine('empty-hint chan-groups-empty chan-focus-empty', t('Nothing here needs you or an agent yet. A conversation appears here when you hand it to an agent, an agent reads it, a draft waits for your approval, a wake is held, or you reply in it. Every conversation is under All ({n}).', { n: allN })));
    } else if (!fs.shown.length && q.trim() && (fs.view === 'focus' || (allReady && !(allList.archive && allList.archive.state && allList.archive.state !== 'done')))) {   // B-f37d C4b: over older mail, only at «done»
      list.appendChild(chanLine('empty-hint chan-groups-empty', t('No conversation matches "{q}".', { q: q.trim() })));
      // lane channel-names-readable: …and why a search by a person's other name can find nothing (the account named)
      if (/\p{L}/u.test(q)) for (const ad of adapters) if (ad && ad.namesReadable && ad.namesReadable.ok === false) list.appendChild(chanLine('empty-hint chan-groups-empty chan-names-empty', `${ad.label || ad.id}: ${chanCaps.namesSearchText(ad.namesReadable, { t })}`));
    }
    // the ALL view is the server's pages — its end reads the next one as it comes near (design 008; owner 2026-10-03:
    //  seamless, no button); the attention list is short by construction
    // lane channels-badges: VibeSpace's own talk is ONE block under its head (PURE internalBlock); folded the head alone
    //  stands for it — a row that needs the owner keeps its own row on top. A query searches everything: nothing folds
    //  under it. lane channels-fold: FOLDED BY DEFAULT (foldsFrom) — the user's unfold is user state, synced
    if (split) drawNeeds(split, list, now);
    const relOpen = !split || !(FOLDS || foldsFrom(null)).related;
    if (split && (split.related.length || split.needs.list.length)) list.appendChild(relatedHead(split.related, relOpen));
    const ib = internalBlock(split ? (relOpen ? split.related : []) : fs.shown, { folded: (FOLDS || foldsFrom(null)).internal && !q.trim(), now });
    // lane internal-rows-look (the owner, 2026-10-09: "这个 VibeSpace 内部的聊天群视觉上很难和其他的外部的区分开"): THE BLOCK IS
    //  A BAND — the head and the internal rows right under it sit inside ONE kept container (the keep() precedent: its
    //  rows reconciled, never replaced); folded, the head alone. A row that needs the owner (on top while folded) stays
    //  out of it — its avatar still says "ours"
    const band = ib.block ? keep('internal-band', () => { const el = document.createElement('div'); el.className = 'chan-iband'; el.dataset.internalBand = '1'; return el; }) : null;
    const bandKids = [];
    let inBand = false;
    for (const r of ib.rows) {
      inBand = r.kind === 'internal-head' || (inBand && isInternal(r));
      if (r.kind === 'internal-head') list.appendChild(band);
      (inBand ? bandKids : listKids).push(r.kind === 'internal-head' ? internalHead(r.block) : groupRow(r, now));
    }
    if (band) { band.classList.toggle('chan-iband-folded', ib.block.folded); reconcile(band, bandKids); }
    // lane channel-avatars: the attention list warms its VISIBLE direct chats' pictures (≤ Av.WARM_MAX — never an account sweep)
    warmAvatars(ib.rows.filter((r) => r && r.conv && r.conv.peer).slice(0, 40).map((r) => ({ account: r.conv.adapterId, author: r.conv.peer, conv: r.conv.id })));
    const allEnd = fs.view === 'all' ? endOfList(allName) : null;
    if (allEnd) list.appendChild(allEnd);
    const allNote = fs.view === 'all' ? coldNoteEl(allName) : null;   // B-f37d C4a: the older mail behind the list, in words
    if (allNote) list.appendChild(allNote);
    if (fs.moreInAll > 0) {
      const more = moreToggle(fs.moreOpen ? t('{n}+ more in All', { n: fs.moreInAll }) : t('{n} more in All', { n: fs.moreInAll }), () => { VIEW = 'all'; drawOwn(); wantAll(); });
      more.dataset.moreInAll = String(fs.moreInAll);
      list.appendChild(more);
    }
    // a query is also a MESSAGE search: every connected account's local logs, the existing search dialog
    const accountsToSearch = adapters.filter((a) => !a.builtin);
    if (q.trim().length >= 2 && accountsToSearch.length) {
      const sm = moreToggle(t('Search messages for "{q}"', { q: q.trim() }), () => showSearchDialog(app, accountsToSearch, { q: q.trim() }));
      sm.dataset.searchMessages = '1';
      list.appendChild(sm);
    }
    if (archived.length) {
      const tog = document.createElement('div');
      tog.className = 'chan-archived-toggle' + (ARCHIVED_OPEN ? ' chan-archived-open' : '');
      tog.appendChild(icon('chevronDown', 9, 'chan-part-chev'));
      tog.appendChild(chanLine('chan-archived-label', t('Archived groups ({n})', { n: archived.length })));
      tog.onclick = () => { ARCHIVED_OPEN = !ARCHIVED_OPEN; drawOwn(); };
      list.appendChild(tog);
      if (ARCHIVED_OPEN) for (const r of archived) list.appendChild(groupRow(r));
    }
    reconcile(listEl, listKids);
    into.appendChild(listEl);

    // ── SECONDARY: the accounts (every non-built-in adapter + Connect) ──
    const accounts = accountSectionOrder(adapters.filter((a) => !a.builtin));   // lane webhook-section-place: built-in doors LAST
    const watcher = adapters.filter((a) => a.builtin);
    // THE ACCOUNT MODEL: how many accounts each kind holds (a lone one keeps
    // the kind's label; further ones are numbered in record order until the
    // token names them) and which is the n-th
    const siblings = new Map();
    const ordinal = new Map();
    for (const a of adapters) { const n = (siblings.get(a.kind) || 0) + 1; siblings.set(a.kind, n); ordinal.set(a.id, n); }
    const kinds = (d && Array.isArray(d.kinds)) ? d.kinds : [];
    // lane channels-fold-default: every account section's fold this draw — Accounts itself opens folded when all are, and once open never folds by itself (B-adb0)
    LIVE_ACCOUNTS = new Set(adapters.map((a) => a.id));
    curFolds = new Map(accounts.map((a) => [a.id, foldOf(a, listRows(store, accountList(a.id)), q, now)]));
    const partFold = accountsPartFold({ held: ACCOUNTS_FOLD, folds: accounts.map((a) => curFolds.get(a.id)), stands: FOLDS_READ && listNow });
    ACCOUNTS_FOLD = partFold.held;
    partUnfolded.accounts = () => {   // r11970 (A): the Accounts part unfolded by the person — each open section's end line now in sight is marked (a line with words only)
      accountsPartFolded = false;
      for (const a of accounts) { const fo = curFolds.get(a.id); if (fo && !fo.folded && a.oldMail && chanCaps.oldMailLineText(a.oldMail, { t })) oldMailLineShown(a.id, a.oldMail, true); }
    };
    into.appendChild(part('accounts', t('Accounts'), accounts.length ? String(accounts.length) : '', (b, partFolded) => {
      accountsPartFolded = partFolded === true;   // r11970 (A): the line's open flag reads this fold too
      if (!accounts.length && !kinds.length) b.appendChild(chanLine('empty-hint empty-hint-inline', t('No account connected.')));
      for (const a of accounts) b.appendChild(section(a, listRows(store, accountList(a.id)), siblings, ordinal, badges.get(a.id)));
      // ONE entry at the bottom (r4 §8.1 #6/#11 — the storage footer's
      // "Connect storage"): the type-first dialog serves every type, so the
      // per-kind buttons and "Add account…" are retired
      if (kinds.length) {
        const blk = document.createElement('div');
        blk.className = 'chan-sec chan-connect';
        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'mounts-btn chan-connect-btn';
        cb.dataset.connectAccount = '1';
        const lab = document.createElement('span');
        lab.className = 'chan-connect-label';
        lab.textContent = t('Connect an account ({types})', { types: kinds.map((k) => k.label || k.kind).join(', ') });
        cb.append(icon('plus', 13), lab);
        cb.onclick = () => showConnectAccountDialog(app, kinds);
        blk.appendChild(cb);
        b.appendChild(blk);
      }
    }, partFold.folded));
    // ── SECONDARY: the message watcher (agents as SOURCES: track / assign / filter) ──
    if (watcher.length) {
      into.appendChild(part('watcher', t('Message watcher'), '', (b) => {
        b.appendChild(chanLine('chan-part-note', t('Follow a live agent session as a source: assign or filter it for another agent. To talk WITH agents, use a group.')));
        for (const a of watcher) b.appendChild(section(a, listRows(store, accountList(a.id)), siblings, ordinal, badges.get(a.id)));
      }));
    }
    return top;
  }

  /** lane channels-badges: THE HEAD of VibeSpace's own talk — chevron · the VibeSpace badge (the same element its rows
   *  wear) · "VibeSpace internal" · (N) · @-you · unread — a BUTTON: a click (Enter / Space) folds or unfolds the block. A KEPT
   *  node patched in place (the account head's rule): a press in flight survives a broadcast. */
  function internalHead(b) {
    const h = keep('internal-head', () => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'chan-ihead';
      el.dataset.internalHead = '1';
      el.appendChild(icon('chevronDown', 10, 'chan-part-chev'));
      el.appendChild(accountBadge(INTERNAL_BADGE, 'chan-ihead-badge'));
      el.append(chanEl('span', 'chan-ihead-name'), chanEl('span', 'chan-ihead-count'), chanEl('span', 'chan-ihead-at'), chanEl('span', 'chan-grow-unread chan-ihead-unread'));
      return el;
    });
    const [, , nm, cnt, at, un] = h.childNodes;
    h.classList.toggle('chan-ihead-folded', b.folded);
    h.setAttribute('aria-expanded', String(!b.folded));
    nm.textContent = t('VibeSpace internal');
    cnt.textContent = `(${b.n})`;
    at.textContent = b.atYou ? t('@you {n}', { n: b.atYou }) : '';
    at.style.display = b.atYou ? '' : 'none';
    un.textContent = String(b.unread);
    un.style.display = b.unread ? '' : 'none';
    un.title = t('{n} unread', { n: b.unread });
    h.title = b.folded ? t('Show VibeSpace internal talk — your agent groups and agent chats')
      : t('Fold VibeSpace internal talk into this one row — anything that @-mentions you or awaits you keeps its own row');
    const toggle = () => { setFold('internal', !b.folded); drawOwn(); };
    h.onclick = toggle;
    return h;
  }

  // ── lane attention-predicate-shared (design q-044 decision 7): 「需要我」 and 「相关」 ──
  /** A first-screen SECTION HEAD: 「需要我 · N」 (a plain head) or 「相关 · N」 (a fold, the internal head's grammar). */
  function attnHead(key, label, n, fold = null) {
    const h = keep('attn-head:' + key, () => {
      const el = fold ? document.createElement('button') : document.createElement('div');
      if (fold) el.type = 'button';
      el.className = 'chan-attn-head';
      el.dataset.attnSection = key;
      if (fold) el.appendChild(icon('chevronDown', 10, 'chan-part-chev'));
      el.append(chanEl('span', 'chan-attn-name'), chanEl('span', 'chan-attn-count'));
      return el;
    });
    h.querySelector('.chan-attn-name').textContent = label;
    h.querySelector('.chan-attn-count').textContent = `(${n})`;
    if (fold) {
      h.classList.toggle('chan-attn-folded', !fold.open);
      h.setAttribute('aria-expanded', String(fold.open));
      h.onclick = fold.toggle;
    }
    return h;
  }
  /** 「需要我」: its head, then each band in the list's order — the band's name and count, its shown rows (the same row
   *  renderer as every first-screen row), and its fold 「还有 N 条 — 展开」 (opens the band in place, per page session); a
   *  band the owner switched off is said ONCE on band 5's head (decision 4 — never silently empty). */
  function drawNeeds(split, list, now) {
    const nm = split.needs;
    const head = attnHead('needs', t('Needs me'), nm.list.length);
    head.title = t('A person or an agent is waiting for you here');
    list.appendChild(head);
    if (!nm.list.length) list.appendChild(keep('attn-none', () => chanLine('empty-hint chan-attn-none', t('Nothing waits for you right now'))));
    for (const b of nm.bands) {
      const bh = keep('attn-band:' + b.band, () => { const el = chanEl('div', 'chan-attn-band'); el.dataset.band = String(b.band); el.append(chanEl('span', 'chan-attn-band-name'), chanEl('span', 'chan-attn-band-n')); return el; });
      bh.firstChild.textContent = t(b.name);
      bh.lastChild.textContent = String(b.rows.length);
      list.appendChild(bh);
      if (b.band === 5) for (const o of nm.off) {
        const note = keep('attn-off:' + o.band, () => { const el = chanEl('div', 'chan-attn-off'); el.dataset.bandOff = o.code; return el; });
        note.textContent = o.to ? t('{band} is switched off — {n} of its rows sit with Other questions', { band: t(o.name), n: o.n }) : t('Other questions is switched off — {n} rows wait behind the fold', { n: o.n });
        list.appendChild(note);
      }
      for (const id of b.shown) { const r = split.byKey.get(id); if (r) list.appendChild(groupRow(r, now)); }
      // the band's fold is a TOGGLE on its head line, in a fixed slot (the tray's grammar — the owner 2026-10-19: a control
      // never slides into the spot another just vacated): 「还有 N 条 — 展开」 ⇄ 「收起」
      const open = NEEDS_OPEN.has(b.band);
      let f = bh.querySelector(':scope > .chan-attn-fold');
      if (b.hidden.length || open) {
        if (!f) { f = document.createElement('button'); f.type = 'button'; f.className = 'chan-attn-fold'; bh.appendChild(f); }
        f.dataset.band = String(b.band);
        f.dataset.state = open ? 'open' : 'folded';
        f.setAttribute('aria-expanded', String(open));
        f.textContent = open ? t('Show less') : t(FOLD_HEAD, { n: b.hidden.length });
        f.onclick = () => { if (open) NEEDS_OPEN.delete(b.band); else NEEDS_OPEN.add(b.band); drawOwn(); };
      } else if (f) f.remove();
    }
  }
  /** 「相关」's head — a fold, FOLDED by default (user state `channelsPanelFolds.related`, synced like every fold). */
  function relatedHead(rows, open) {
    const h = attnHead('related', t('Related'), rows.length, { open, toggle: () => { setFold('related', open); drawOwn(); } });
    h.title = t('Handed to an agent, read by one, replied, a held wake, the agent groups — context, not a wait');
    return h;
  }

  /** ONE row of the first screen: an agent group or a conversation of a linked account. */
  // KEYED ROWS, REUSED WHILE THEIR WORDS ARE THE SAME (verify round 4, 2026-09-27): `draw()` rebuilt every row
  //  on every broadcast — with "Show all" open over 879 conversations a PARTIAL digest naming ONE row cost 90–115 ms
  //  of main thread (measured: 37 % of the thread and a 108 ms p95 frame at four broadcasts a second; a 100 ms hitch
  //  per pass during a first ingest). A row is memoised by its key and the SIGNATURE of everything it prints (the
  //  For-you precedent, reconcileKeyed); the handlers read the entry's CURRENT record, never the one they were
  //  built with. A row that left the digest leaves the memo at the next draw.
  const rowMemo = new Map();   // key → { sig, el, r }
  let memoSeen = new Set();
  // A CONTAINER kept across draws by key (the group list, a part, an account section, its rows box) — its
  //  children are reconciled, never replaced. A key not drawn this time leaves the memo.
  const boxes = new Map();
  let boxSeen = new Set();
  function keep(key, make) { boxSeen.add(key); let n = boxes.get(key); if (!n) { n = make(); boxes.set(key, n); } return n; }
  function memoRow(key, sig, r, build) {
    memoSeen.add(key);
    const ent = rowMemo.get(key);
    if (ent && ent.sig === sig) { ent.r = r; return ent.el; }
    const next = { sig, r, el: null };
    rowMemo.set(key, next);
    next.el = build(() => rowMemo.get(key) ? rowMemo.get(key).r : r);
    return next.el;
  }
  function pruneMemo() {
    for (const k of [...rowMemo.keys()]) if (!memoSeen.has(k)) rowMemo.delete(k);
    for (const k of [...boxes.keys()]) if (!boxSeen.has(k)) boxes.delete(k);
    memoSeen = new Set(); boxSeen = new Set();
  }

  /** lane decision-attention: ✓ / ✗ on a judged row → POST /api/channels/decision/label (the row re-draws from the broadcast). */
  function judgeButtons(cur) {
    const box = chanEl('span', 'chan-judge');
    for (const [label, glyph, tip] of [['needs', '✓', t('Yes — this needs me')], ['not', '✗', t('No — this does not need me')]]) {
      const b = chanEl('button', 'chan-judge-btn', glyph);
      b.type = 'button'; b.dataset.judge = label; b.title = tip; b.setAttribute('aria-label', tip);
      b.onclick = async (ev) => {
        ev.stopPropagation();
        const x = cur();
        b.disabled = true;
        try { await post('/api/channels/decision/label', { key: x.key, lastAt: x.lastAt, label }); showToast(label === 'not' ? t('Noted — this message is off the list') : t('Noted — the judge learns from it')); }
        catch (e) { showToast(e.message, { type: 'error' }); b.disabled = false; }
      };
      box.appendChild(b);
    }
    return box;
  }
  function groupRow(r, now = Date.now()) {
    const st = r.kind === 'conv' ? (listingTag(r, now, attnPolicy()) || statusTag(r, now)) : null;   // lane attention-policy: the tag that listed it, else its fact (a part listed nothing: B-574d)
    const tag = statusTagParts(st, { now });
    const sig = JSON.stringify(['g', r.kind, r.id, r.adapterId, r.title, r.lastAt, r.unread, r.archived, r.pair, r.memberCount, r.sourceLabel, r.lastText, r.lastRaw, r.conv && r.conv.atYouText, !!(r.group && r.group.lastCleared), r.conv ? r.conv.kind : '', rowTime(r.lastAt), st && st.code, tag, r.account, isInternal(r)]);   // r.group.lastCleared: the last line drawn as the cleared sentence ("Clear content…", the merge onto master's signature census)
    return memoRow('g:' + r.key, sig, r, (cur) => groupRowBuild(r, now, cur, st, tag));
  }
  function groupRowBuild(r, now, cur, st, tag) {
    const el = document.createElement('div');
    const own = isInternal(r);   // lane internal-rows-look: VibeSpace's own talk — the mark avatar, the muted kind chip
    el.className = 'chan-grow' + (r.unread ? ' chan-grow-unread-on' : '') + (r.archived ? ' chan-grow-archived' : '') + (own ? ' chan-grow-internal' : '');
    el.dataset.grow = r.key;
    el.dataset.at = String(r.lastAt || 0);   // the activity instant the list is ordered by
    if (r.kind === 'group') el.dataset.group = r.id;
    // THE LOOK (channel-polish): the conversation's avatar — the SAME circle its window's bar wears
    // (an agent group the people glyph, a mail thread the mail glyph, a chat the title's initials)
    // B-5fe1: …wearing its ACCOUNT's badge (the vendor glyph on the account's own hue — two Lark accounts differ)
    el.appendChild(convAvatar({ key: r.key, title: r.title, kind: r.conv ? r.conv.kind : '', group: r.kind === 'group', internal: own, badge: r.account, pic: r.conv && r.conv.peer ? { account: r.conv.adapterId, author: r.conv.peer } : null }, null, 'chan-grow-av'));
    const line = document.createElement('div');
    line.className = 'chan-grow-line';
    const title = document.createElement('span');
    title.className = 'chan-grow-title';
    title.textContent = r.title;
    title.title = r.title;
    line.appendChild(title);
    // B-5fe1: with ≥ 2 accounts of one kind the title line says WHICH account, in small text (line 2's source chip
    // then stays away — one account name per row)
    const acct = r.account && r.account.multi ? r.account.label : '';
    if (acct) { const ac = chanEl('span', 'chan-grow-acct', acct); ac.title = t('From your {label} account', { label: acct }); line.appendChild(ac); }
    const at = document.createElement('span');
    at.className = 'chan-grow-at';
    at.textContent = rowTime(r.lastAt);
    if (r.lastAt) at.title = when(r.lastAt, { full: true });
    line.appendChild(at);
    el.appendChild(line);
    const sub = document.createElement('div');
    sub.className = 'chan-grow-sub';
    const srcTitle = r.kind === 'group' ? (r.pair ? t('A direct conversation between two agents') : t('An agent group · {n} members', { n: r.memberCount })) : t('From your {label} account', { label: r.sourceLabel });
    // R3 (§23): ONE small TAG says why the row matters (statusTag's first match, worded by statusTagParts);
    // it takes the source chip's slot on line 2 — under the title on every width — and the source rides its title
    if (tag) {
      const g = chanEl('span', `chan-grow-tag chan-tag-${tag.tone}`);
      g.dataset.tag = st.code;
      if (tag.icon) g.appendChild(icon(tag.icon, 9));
      if (tag.before) g.appendChild(chanEl('span', 'chan-tag-words', tag.before));
      if (tag.who) g.appendChild(chanEl('span', 'chan-tag-who', tag.who));
      if (tag.after) g.appendChild(chanEl('span', 'chan-tag-words', tag.after));
      g.title = `${tag.title} · ${srcTitle}`;
      sub.appendChild(g);
      // lane decision-attention (D2): a JUDGED row carries the person's two answers — each a labeled example the judge
      // learns from; "not" drops the tag at once (the label wins over the verdict)
      if (st.code === 'judged') sub.appendChild(judgeButtons(cur));
    } else if (!acct) {
      const src = document.createElement('span');
      src.className = 'chan-src-chip' + (own ? ' chan-src-chip-internal' : '');
      src.textContent = r.kind === 'group' ? (r.pair ? t('Direct') : t('Agents')) : r.sourceLabel;
      src.title = srcTitle;
      sub.appendChild(src);
    }
    const last = document.createElement('span');
    last.className = 'chan-grow-last';
    // a system line in the reader's words (its structure rides as lastRaw — lane ui-language); a message as written
    last.textContent = groupLastLine(r);
    // lane attention-rule-at-you: a row listed for an @ of the owner quotes the mentioning message
    if (st && st.code === 'at-you' && r.conv && r.conv.atYouText) last.textContent = (r.conv.atYouWho ? r.conv.atYouWho + ': ' : '') + r.conv.atYouText;
    // "Clear content…": the newest line was cleared — the sentence in this device's words, dimmed
    if (r.group && r.group.lastCleared) { last.textContent = clearedText(); last.classList.add('rc-cleared'); }
    sub.appendChild(last);
    if (r.unread) {
      const u = document.createElement('span');
      u.className = 'chan-grow-unread';
      u.textContent = String(r.unread);
      u.title = t('{n} unread', { n: r.unread });
      sub.appendChild(u);
    }
    el.appendChild(sub);
    el.onclick = () => { const x = cur(); app.openChannel(x.adapterId, x.id); };
    el.oncontextmenu = (ev) => {
      ev.preventDefault();
      const x = cur();
      if (x.kind === 'group') showContextMenu(ev.clientX, ev.clientY, groupMenu(app, x.group));
      else showContextMenu(ev.clientX, ev.clientY, menuItems('channel-row', rowMenuCtx(app, x.conv)));
    };
    return el;
  }

  /** THE ACCOUNT CARD (r4 §2.5 / §8.1 #1, the mockup `account-card`): head =
   *  chevron · type glyph · name · client chip · dot · conversations · ✎ · ⋯;
   *  under it the health line OR the error line + Re-authorize button, the
   *  account / pattern grains (R4 §7.3: "Access: … · Notify: …", each rule
   *  on its own line), then EVERY conversation as ↳ rows
   *  (newest first, the rest behind "Show all"). */
  function accountCard(a, mine, siblings, ordinal, badge) {
    const kinds = (digest && digest.kinds) || [];
    const listed = mine.filter((x) => !x.unlisted).sort((x, y) => (y.lastAt || 0) - (x.lastAt || 0));
    const secEl = keep('sec:' + a.id, () => { const el = document.createElement('div'); el.dataset.adapter = a.id; return el; });
    const secKids = [];
    const sec = { appendChild: (x) => { secKids.push(x); return x; }, classList: secEl.classList };
    const fo = curFolds.get(a.id) || { folded: false, virtual: false, needN: 0, matchRows: [] };
    const folded = fo.folded;
    secEl.className = 'chan-sec chan-account' + (folded ? ' chan-collapsed' : '') + (a.authState === 'expired' || a.authState === 'pending' ? ' chan-sec-dead' : '');   // lane channel-reauth-visible: the red left edge
    secEl.dataset.fold = fo.virtual ? 'filter' : folded ? 'folded' : 'open';
    // THE HEAD IS A KEPT NODE, PATCHED IN PLACE (verify round 6, 2026-09-27): round 5 kept a head rebuilt EQUAL, but
    //  the count's title ("{n} conversations · {k} unread") changes on every message a broadcast brings, so on a busy
    //  account a trusted 300 ms press on ⋯ across one such broadcast was still lost (3/3 reproduced; 10 % of presses at
    //  a message every 3 s, 70 % under the ingest storm). The skeleton is built ONCE per account (`keep`) and every
    //  draw patches its words — the name, the client chip, the dot, the count — on the same elements; the handlers
    //  are re-assigned so they read the current records. A press in flight is never detached.
    const h = keep('head:' + a.id, () => {
      const el = document.createElement('div');
      el.className = 'chan-sec-head folder-header';
      el.appendChild(icon('chevronDown', 10, 'chan-sec-chev'));
      el.appendChild(document.createElement('span'));   // [1] the kind tile (replaced only when the glyph / kind changes)
      const nm0 = document.createElement('b'); nm0.className = 'chan-sec-name'; el.appendChild(nm0);
      const cc0 = document.createElement('span'); cc0.className = 'chan-chip chan-cred-chip'; cc0.style.display = 'none'; el.appendChild(cc0);
      const dot0 = document.createElement('span'); dot0.className = 'chan-dot'; el.appendChild(dot0);
      const cnt0 = document.createElement('span'); cnt0.className = 'chan-sec-count'; el.appendChild(cnt0);
      el.appendChild(foldBitsEl());   // lane channels-fold-default: what the folded section holds
      const edit0 = document.createElement('button'); edit0.type = 'button'; edit0.className = 'mounts-icon-btn chan-sec-edit';
      edit0.appendChild(icon('pencil', 13));   // the library's own static SVG through the ONE icon helper (§17; no innerHTML here — the groups-ui XSS census)
      el.appendChild(edit0);
      const more0 = document.createElement('button'); more0.type = 'button'; more0.className = 'icon-btn chan-sec-more';
      more0.appendChild(icon('more', 13));
      el.appendChild(more0);
      return el;
    });
    const [, tileSlot, nm, cc, dot, cnt, fold, edit, more] = h.childNodes;
    const name = accountName(a, siblings.get(a.kind) || 1, ordinal.get(a.id) || 1);
    // lane channels-badges (the owner: "至少应该在账号下面把图标对应上"): the account's icon IS the badge its conversations
    //  wear — ONE record (accountBadges: the same glyph on the same hue), ONE element (accountBadge), titled by its name
    const tile = accountBadge(badge, 'chan-sec-kind', name);
    if (!tileSlot.isEqualNode(tile)) tileSlot.replaceWith(tile);
    if (nm.textContent !== name) nm.textContent = name;
    if (h.title !== name) h.title = name;
    // the CLIENT chip: the OAuth client this account signs in through (a preset by its label, or its own)
    const chipText = clientChipText(a);
    cc.style.display = chipText ? '' : 'none';   // (an author `display` on .chan-chip would outrank the hidden attribute)
    if (chipText) { if (cc.textContent !== chipText) cc.textContent = chipText; cc.title = t('The OAuth client this account signs in through — switching it means signing in again.'); }
    const dotState = accountDot(a);
    const dotClass = 'chan-dot chan-dot-' + dotState;
    if (dot.className !== dotClass) dot.className = dotClass;
    if (dot.dataset.state !== dotState) dot.dataset.state = dotState;
    const dTitle = dotTitle(a);
    if (dot.title !== dTitle) dot.title = dTitle;
    // design 008: the account's numbers are the kept facts (its rows are the head + the pages read)
    const total = accountCount(a, listed.length);
    const unreadN = a.scheduler && Number.isFinite(a.scheduler.unread) ? a.scheduler.unread : listed.reduce((n, x) => n + (Number(x.unread) || 0), 0);
    const archiveUnread = archiveNotReady(a.archive);   // B-f37d C5 unit C's follows (r9765 (1), r9879 (1)): a partial total never drawn as the whole
    const cntText = cardCount(total, a.archive);
    if (cnt.textContent !== cntText) cnt.textContent = cntText;
    const cntTitle = archiveUnread ? t('{n} conversations here · older mail not read yet', { n: total }) : unreadN ? t('{n} conversations · {k} unread', { n: total, k: unreadN }) : t('{n} conversations', { n: total });
    if (cnt.title !== cntTitle) cnt.title = cntTitle;
    foldBits(fold, unreadN, fo.needN);
    edit.title = t('Edit the account (client, filters, push)');
    edit.setAttribute('aria-label', t('Edit'));
    edit.onclick = (ev) => { ev.stopPropagation(); showEditAccountDialog(app, a, { kinds }); };
    more.title = t('More actions');
    const openMenu = (x, y) => showContextMenu(x, y, menuItems('channel-adapter', { app, adapter: a, convs: mine, count: total, kinds, judging: !!(digest && digest.judging) }));
    // `ev.currentTarget`, never `more`: the handler is re-assigned onto the KEPT button every draw
    more.onclick = (ev) => { ev.stopPropagation(); const r = ev.currentTarget.getBoundingClientRect(); openMenu(r.left, r.bottom + 2); };
    h.onclick = () => {
      const nowFolded = !sec.classList.contains('chan-collapsed');
      sec.classList.toggle('chan-collapsed', nowFolded);
      setFold(accountFoldKey(a.id), nowFolded);   // lane channels-fold-default: the person's choice, kept (user state)
      if (!nowFolded && a.oldMail && !accountsPartFolded && chanCaps.oldMailLineText(a.oldMail, { t })) oldMailLineShown(a.id, a.oldMail, true);   // r11839 M2: the press that unfolds it shows the end line — seen now (r11970: only a line with words)
    };
    h.oncontextmenu = (ev) => { ev.preventDefault(); openMenu(ev.clientX, ev.clientY); };
    sec.appendChild(h);
    for (const n of accountLines(app, a, kinds, { open: chanCaps.oldMailLineOpen({ sectionFolded: folded, partFolded: accountsPartFolded }) })) sec.appendChild(n);
    // THE ACCOUNT AND PATTERN GRAINS (§7.3): one line each, the editor on click
    for (const n of grainLines(a)) sec.appendChild(n);
    const rowsEl = keep('rows:' + a.id, () => { const el = document.createElement('div'); el.className = 'chan-rows'; return el; });
    const rowKids = [];
    const rows = { appendChild: (x) => { rowKids.push(x); return x; } };
    // a filter opened this section (it is folded otherwise): its MATCHES, not its whole list
    for (const conv of fo.virtual ? fo.matchRows : listed) rows.appendChild(row(conv, { child: true }));
    if (!fo.virtual) moreRows(a, rows);
    if (!listed.length && !pausedNow && a.enabled !== false && (a.auth || {}).state === 'connected' && !archiveNotReady(a.archive)) rows.appendChild(chanLine('empty-hint empty-hint-inline chan-sec-empty', t('No conversations yet — the first pass lists them.')));
    reconcile(rowsEl, rowKids);
    sec.appendChild(rowsEl);
    reconcile(secEl, secKids);
    return secEl;
  }
  /** design 008: an account's list read past its head — its end reads the next page (200) as it comes near (seamless). */
  function moreRows(a, rows) {
    const end = endOfList(accountList(a.id));
    if (end) rows.appendChild(end);
    const note = coldNoteEl(accountList(a.id), a.archive && a.archive.state !== 'ready' ? a.archive : null);   // B-f37d C4a
    if (note) rows.appendChild(note);
  }
  /** An account's listed conversations — the kept facts (`counts.byAdapter`), else what is held. */
  function accountCount(a, held) {
    const by = digest && digest.counts && digest.counts.byAdapter;
    return by && Number.isFinite(by[a.id]) ? by[a.id] : held;
  }
  /** "{n} more in All" / "Search messages for …" — a quiet text button under a list. */
  function moreToggle(label, onClick) {
    const b = btn(label, onClick, 'chan-more-btn');
    b.dataset.showAll = '1';
    return b;
  }
  /** The account card's grain lines (R4): the WHOLE ACCOUNT's two facts —
   *  "Access: A (may send), Group · 工作 (drafts) · Notify: A wake per batch"
   *  — and one line per rule ("Rule: title contains … → Access: … · Notify:
   *  …"). A click offers the two operations (Grant access… / Notify…). */
  function grainLines(a) {
    const out = [];
    const line = (grain, text, title, target) => {
      const l = document.createElement('div');
      l.className = 'chan-row-assign chan-grain-line';
      l.dataset.grain = grain;
      l.appendChild(icon('filter', 10));
      const tx = document.createElement('span');
      tx.textContent = text;
      l.appendChild(tx);
      l.title = title;
      l.onclick = (ev) => { ev.stopPropagation(); showGrainMenu(app, target, ev.clientX, ev.clientY); };
      return l;
    };
    const g = a.accountGrain;
    if (g && ((g.access || []).length || (g.watchers || []).length)) out.push(line('account', grainSummaryText(g), t('The whole account: who may see and act on every conversation, and who is woken. Click for Grant access… / Notify….'), { kind: 'account', adapter: a }));
    for (const pa of a.patterns || []) out.push(line('pattern', t('Rule: {rule} → {grant}', { rule: pa.patternLabel || '', grant: grainSummaryText(pa) }), t('Conversations matching this rule — now and later. Click for Grant access… / Notify….'), { kind: 'pattern', adapter: a, id: pa.id }));
    return out;
  }

  /** One ADAPTER section: an ACCOUNT (connectable) is the credential-first
   *  card (`accountCard`); a SOURCE — the built-in agents watcher, a
   *  scan-only fixture — lists every conversation it discovered. */
  function section(a, mine, siblings, ordinal, badge) {
    if (a.connectable) return accountCard(a, mine, siblings, ordinal, badge);
    const secEl = keep('sec:' + a.id, () => { const el = document.createElement('div'); el.dataset.adapter = a.id; return el; });
    const secKids = [];
    const sec = { appendChild: (x) => { secKids.push(x); return x; }, classList: secEl.classList };
    // The built-in Agents adapter lists every live session on this instance —
    // a list the sidebar already shows. Until one of them is assigned it is
    // folded by default (owner 2026-09-21: "展示一堆agents意义不明"), and a
    // caption says what assigning does; an explicit open/close survives repaints.
    const builtinAgents = !!a.builtin;
    const nothingAssigned = mine.length > 0 && !mine.some((x) => x.assignment);
    // lane channels-fold-default: every other source folds like an account (curFolds); the agents watcher keeps its rule
    const fo = builtinAgents ? null : (curFolds.get(a.id) || { folded: false, virtual: false, needN: 0, matchRows: [] });
    const folded = fo ? fo.folded : EXPANDED.has(a.id) ? false : (COLLAPSED.has(a.id) || nothingAssigned);
    secEl.className = 'chan-sec' + (folded ? ' chan-collapsed' : '') + (a.authState === 'expired' || a.authState === 'pending' ? ' chan-sec-dead' : '');   // lane channel-reauth-visible
    if (fo) secEl.dataset.fold = fo.virtual ? 'filter' : folded ? 'folded' : 'open';
    const h = document.createElement('div');
    h.className = 'chan-sec-head folder-header';
    h.appendChild(icon('chevronDown', 10, 'chan-sec-chev'));
    // THE LOOK (channel-polish): the account's kind as a small tile on its hue (paint — the name follows)
    h.appendChild(accountBadge(badge, 'chan-sec-kind', a.label || a.id));   // lane channels-badges: the card's icon = its rows' badge
    const nm = document.createElement('b');
    nm.className = 'chan-sec-name';
    const kindCount = siblings.get(a.kind) || 1;
    const name = accountName(a, kindCount, ordinal.get(a.id) || 1);
    nm.textContent = name;
    // under a 180px container the name hides and the glyph + count stand for it; the tooltip keeps the kind beside the account
    h.title = name === (a.label || a.id) ? name : `${a.label || a.id} · ${name}`;
    h.appendChild(nm);
    const dot = document.createElement('span');
    dot.className = 'chan-dot chan-dot-' + adapterDot(a);
    dot.title = dotTitle(a);
    h.appendChild(dot);
    // lane webhook-section-place (the owner, 2026-10-12: "这个新建路径其实应该放在webhook提示右侧"): an inbound door's ONE
    //  action lives ON its head row — right of the name, before the count and the ⋯; btn stops the press (the head never
    //  folds). Narrow (a phone, a ≤ 300 px panel) the glyph alone: the word rides its tooltip and heads the ⋯ menu
    if (offersPaths(a)) {
      const np = btn('', () => showNewPathDialog(app, { adapterId: a.id }), 'chan-wh-new');
      const lab = document.createElement('span');
      lab.className = 'chan-wh-new-label';
      lab.textContent = t('New path…');
      np.append(icon('plus', 11), lab);
      np.title = t('New path…');
      np.setAttribute('aria-label', t('New path…'));
      np.dataset.whNewPath = a.id;
      h.appendChild(np);
    }
    const cnt = document.createElement('span');
    cnt.className = 'chan-sec-count';
    const total = accountCount(a, mine.length);
    cnt.textContent = cardCount(total, a.archive);   // r9879 (1): a partial total is never drawn as the whole, a source's too
    cnt.title = t('{n} conversations', { n: total });
    h.appendChild(cnt);
    if (fo) { const fb = foldBitsEl(); foldBits(fb, mine.reduce((n, x) => n + (x.unlisted ? 0 : Number(x.unread) || 0), 0), fo.needN); h.appendChild(fb); }
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'icon-btn chan-sec-more';
    more.title = t('More actions');
    more.appendChild(icon('more', 13));
    const openMenu = (x, y) => showContextMenu(x, y, menuItems('channel-adapter', { app, adapter: a, convs: mine, count: total, kinds: (digest && digest.kinds) || [], judging: !!(digest && digest.judging) }));
    // `ev.currentTarget`, never `more`: reconcile may adopt this handler onto the KEPT button (round 5) and `more` is then the fresh, detached one
    more.onclick = (ev) => { ev.stopPropagation(); const r = ev.currentTarget.getBoundingClientRect(); openMenu(r.left, r.bottom + 2); };
    h.appendChild(more);
    h.onclick = () => {
      const nowFolded = !sec.classList.contains('chan-collapsed');
      sec.classList.toggle('chan-collapsed', nowFolded);
      if (fo) setFold(accountFoldKey(a.id), nowFolded);   // lane channels-fold-default
      else if (nowFolded) { COLLAPSED.add(a.id); EXPANDED.delete(a.id); } else { COLLAPSED.delete(a.id); EXPANDED.add(a.id); }
    };
    h.oncontextmenu = (ev) => { ev.preventDefault(); openMenu(ev.clientX, ev.clientY); };
    sec.appendChild(h);
    if (builtinAgents) {
      const note = document.createElement('div');
      note.className = 'chan-sec-note';
      note.textContent = nothingAssigned
        ? t('Your live agent sessions on this instance — the same list as the sidebar. Assign one to another agent to have its messages followed.')
        : t('Your live agent sessions on this instance. Assigned ones wake the agent they are handed to.');
      sec.appendChild(note);
    }
    // the status line(s) — only when there is something to say (a1 D1/D6)
    for (const n of adapterNotes(app, a)) sec.appendChild(n);
    // r3223 (1): an inbound door's own list held, or started empty from torn bytes this run — said in the account's section, where a
    // person looks once no path is left (never only inside one path's dialog)
    { const lw = offersPaths(a) ? listNoteWords(a.listNote, { held: (code) => heldWordsOf({ code }) }) : null; if (lw) sec.appendChild(noteLine('chan-sec-note', lw, { warn: true })); }
    // a SOURCE that is not built in takes the account and pattern grains too (§7.3)
    if (!builtinAgents) for (const n of grainLines(a)) sec.appendChild(n);
    const rowsEl = keep('rows:' + a.id, () => { const el = document.createElement('div'); el.className = 'chan-rows'; return el; });
    const rowKids = [];
    const rows = { appendChild: (x) => { rowKids.push(x); return x; } };
    const listed = mine.filter((x) => !x.unlisted).sort((x, y) => (y.lastAt || 0) - (x.lastAt || 0));
    if (!listed.length && !pausedNow) {   // B-f276: a paused list's empty section is no truth
      const e = document.createElement('div');
      e.className = 'empty-hint empty-hint-inline chan-sec-empty';
      e.textContent = offersPaths(a) ? t('No path yet — each path is an address another system can call.') : t('No conversations discovered yet.');
      rows.appendChild(e);
    }
    for (const conv of fo && fo.virtual ? fo.matchRows : listed) rows.appendChild(row(conv));
    if (!(fo && fo.virtual)) moreRows(a, rows);
    reconcile(rowsEl, rowKids);
    sec.appendChild(rowsEl);
    reconcile(secEl, secKids);
    return secEl;
  }

  let curBadges = new Map();
  /** lane channels-fold-default: this draw's account folds (`foldOf`), by account id */
  let curFolds = new Map();
  /** r11970 (A): this draw's «Accounts» part fold — a folded part hides every section in it (the line's open flag reads it) */
  let accountsPartFolded = false;
  /** r11970 (A): what a part's unfolding press brings into sight, by the part's key (this draw's) */
  const partUnfolded = {};
  /** An ACCOUNT section's fold this draw (PURE accountFold) + what its folded head says: the rows that need the person
   *  (its rows and its attention rows the client holds) and, under a filter, the rows that match (its rows and the
   *  server's search answer for it — a search result is never hidden by a fold). */
  function foldOf(a, mine, q, now) {
    const own = new Map();
    for (const r of mine) if (r && r.key) own.set(r.key, r);
    for (const r of focusRowsOf(store, now)) if (r && r.key && r.adapterId === a.id && !own.has(r.key)) own.set(r.key, r);
    let needN = 0;
    for (const r of own.values()) if (needsYou(r, now)) needN++;
    if (oldMailNeedsYou(a.oldMail)) needN++;   // r11839 M2: a hold of the older mails' run a person must lift is the account needing them
    // held from the first draw of a list that STANDS: while the hub reads its list (a start) no row is there yet, and a default held then kept a section folded for
    // the life of the page, whatever in it needed the person
    const byRule = accountFoldDefault({ needN, dot: a.connectable ? accountDot(a) : adapterDot(a) });
    if (!DEFAULT_FOLD.has(a.id) && listNow) DEFAULT_FOLD.set(a.id, byRule);
    let matchRows = [];
    if (q.trim()) {
      const pool = new Map(own);
      const sl = store.lists.get('search');
      if (sl && sl.q === q.trim()) for (const r of listRows(store, 'search')) if (r && r.key && r.adapterId === a.id && !pool.has(r.key)) pool.set(r.key, r);
      matchRows = accountMatches([...pool.values()], q).sort((x, y) => (y.lastAt || 0) - (x.lastAt || 0));
    }
    const choice = FOLDS ? FOLDS[accountFoldKey(a.id)] : null;
    return { ...accountFold({ choice, held: DEFAULT_FOLD.has(a.id) ? DEFAULT_FOLD.get(a.id) : byRule, matches: matchRows.length, q }), needN, matchRows };
  }
  /** THE FOLDED HEAD SAYS WHAT IS INSIDE (lane channels-fold-default): "· 3 need attention" (the accent) "· 642 unread"
   *  and a dot while something in it needs the person — CSS shows the span only while the section is folded. */
  function foldBits(el, unreadN, needN) {
    const [need, un, news] = el.childNodes;
    // B-243d (主开发 r8650, lane nl-mounts): THE COUNT IS NEVER CUT SILENTLY — its digits (and what the language puts before them) in
    // a span that never gives way, the rest of the sentence in one that may, with an ellipsis; the whole sentence on hover
    const [sepEl, nEl, wEl] = need.childNodes;
    const whole = needN ? t('{n} need attention', { n: needN }) : '';
    const at = whole.indexOf(String(needN)), cut = at >= 0 ? at + String(needN).length : whole.length;
    const sepText = needN ? '· ' : '', nText = needN ? whole.slice(0, cut) : '', wText = needN ? whole.slice(cut) : '';
    if (sepEl.textContent !== sepText) sepEl.textContent = sepText;
    if (nEl.textContent !== nText) nEl.textContent = nText;
    if (wEl.textContent !== wText) wEl.textContent = wText;
    if (need.title !== whole) need.title = whole;
    // the floors, in ch (a wide glyph counts two): the digits' own room (under 160 px of panel the digits stand alone), and with the
    // separator and one ellipsis beside them — never the sentence's whole width (a floor that wide pushed the head's buttons off a list)
    const chOf = (x) => [...x].reduce((a, c) => a + (c.codePointAt(0) > 0x2e7f ? 2 : 1), 0);
    el.style.setProperty('--fold-n', needN ? `${chOf(nText)}ch` : '0px');
    el.style.setProperty('--fold-need-min', needN ? `${chOf(sepText + nText) + 1}ch` : '0px');
    need.style.display = needN ? '' : 'none';
    const unText = unreadN ? '· ' + t('{n} unread', { n: unreadN }) : '';
    if (un.textContent !== unText) un.textContent = unText;
    news.style.display = needN ? '' : 'none';
    el.dataset.need = String(needN);
    el.dataset.unread = String(unreadN);
  }
  const foldBitsEl = () => { const el = chanEl('span', 'chan-sec-fold'), need = chanEl('span', 'chan-sec-fold-need'); need.append(chanEl('span', 'chan-sec-fold-sep'), chanEl('span', 'chan-sec-fold-n'), chanEl('span', 'chan-sec-fold-w')); el.append(need, chanEl('span', 'chan-sec-fold-unread'), chanEl('span', 'chan-sec-news')); return el; };   // B-243d: the count's digits apart from its words
  let curSystems = new Set();
  function row(conv, { child = false } = {}) {
    // THE SIGNATURE NAMES EVERY FACT THE ROW PRINTS (verify round 5, 2026-09-27): line 3 is assignmentSummary(conv)
    //  = the WHOLE `access` and `watchers` lists, while round 4 signed only `assignment` (the FIRST watcher / access
    //  row) — a second principal granted access, or the second watcher's cadence, never reached the row until an
    //  unrelated field moved (reproduced: "Access: Alpha" after "Access: [Alpha, Beta]" was saved). The fast census
    //  (test-channels-groups-ui §3) reads every `conv.<field>` the builder and its helpers touch against this list.
    const sig = JSON.stringify(['r', child, conv.adapterId, conv.id, conv.title, conv.kind, conv.unread, conv.freshness, conv.participants, conv.outbox && conv.outbox.awaiting, conv.peer, conv.lastAt, conv.lastText, conv.lastRecalled, conv.lastWho, rowTime(conv.lastAt), curBadges.get(conv.adapterId) || null, conv.waits, conv.assignment, conv.access, conv.watchers, conv.held]);
    return memoRow(`${child ? 'c' : 'r'}:${conv.adapterId}/${conv.id}`, sig, conv, (cur) => rowBuild(conv, child, cur));
  }
  function rowBuild(conv, child, cur) {
    // lane channels-list-polish (the owner: "整体做的更接近一个聊天工具的列表"): THE ATTENTION ROW'S SHAPE — the avatar
    // (its account's badge on top), the name + the time, the LAST MESSAGE's first line ("who: text", textContent) + the
    // freshness pill + the counts (int214, the coordinator's call B); the access/notify line ONLY when this
    // conversation's own grain differs from the account's
    const m = listRowModel(conv);
    const el = document.createElement('div');
    el.className = 'chan-row chan-row-chat session-item-card' + (child ? ' chan-row-child' : '') + (conv.unread ? ' chan-row-unread' : '');
    el.dataset.conv = `${conv.adapterId}/${conv.id}`;
    el.appendChild(convAvatar({ key: `${conv.adapterId}/${conv.id}`, title: conv.title || '', kind: conv.kind || '', badge: curBadges.get(conv.adapterId) || null, pic: conv.peer ? { account: conv.adapterId, author: conv.peer } : null, glyph: curSystems.has(conv.adapterId) ? 'robot' : null }, null, 'chan-row-av'));
    if (conv.peer) warmAvatars([{ account: conv.adapterId, author: conv.peer, conv: conv.id }]);   // deduped, the answered skipped
    // line 1: the title + the time (int214, the coordinator's call B: the freshness pill is on line 2)
    const line = document.createElement('div');
    line.className = 'chan-row-line';
    const title = document.createElement('span');
    title.className = 'chan-row-title';
    title.textContent = conv.title || chanCaps.untitledText(conv.kind, { t });   // lane lark-search-poll: never the raw vendor id
    // the 172px default rail truncates a long title; the tooltip keeps it readable — and
    // carries the freshness sentence, which the ≤180px container hides as a pill
    const fresh = chanCaps.freshnessText(conv.freshness || {}, { t }) || t('unknown');
    title.title = `${conv.title || conv.id} — ${fresh}`;
    line.appendChild(title);
    if (m.at) { const at = chanEl('span', 'chan-row-at', rowTime(m.at)); at.title = when(m.at, { full: true }); line.appendChild(at); }
    el.appendChild(line);
    // line 2: the last message ("who: text") + the ONE freshness pill (the honesty contract — every row is fetched,
    // 2026-09-26, so every row has its claim; whole or folded to its glyph, never cut) + the needs-you badges (right)
    const sub = document.createElement('div');
    sub.className = 'chan-row-sub';
    const who = document.createElement('span');
    who.className = 'chan-row-who chan-row-last';
    if (m.who) who.appendChild(chanEl('span', 'chan-row-lastwho', (m.who.self ? t('You') : m.who.name) + ': '));
    who.appendChild(document.createTextNode(m.recalled ? t('recalled a message') : (m.last || conv.participants || '')));
    if (m.recalled) who.classList.add('chan-row-recalled');
    sub.appendChild(who);
    sub.appendChild(chip(conv.freshness));
    const awaiting = conv.outbox && conv.outbox.awaiting ? Number(conv.outbox.awaiting) : 0;
    const unread = conv.unread ? Number(conv.unread) : 0;
    // P3: proposals awaiting approval on this row — the badge the pointer
    // degrades to when the inbox refuses the item (§9.2).
    if (awaiting) {
      const o = document.createElement('span');
      o.className = 'chan-awaiting';
      o.appendChild(icon('check', 9));
      const n = document.createElement('span');
      n.textContent = String(awaiting);
      o.appendChild(n);
      o.title = t('{n} to approve', { n: awaiting }) + ' — ' + t('Proposals awaiting your approval — open the conversation or the Outbox.');
      sub.appendChild(o);
    }
    if (unread) {
      const b = document.createElement('span');
      b.className = 'chan-unread';
      b.textContent = String(unread);
      b.title = t('{n} unread', { n: unread });
      sub.appendChild(b);
    }
    if (awaiting || unread) {
      // the narrow rail's ONE pill (the container query flips it in)
      const needs = document.createElement('span');
      needs.className = 'chan-row-needs';
      needs.textContent = String(awaiting + unread);
      needs.title = [awaiting ? t('{n} to approve', { n: awaiting }) : '', unread ? t('{n} unread', { n: unread }) : ''].filter(Boolean).join(' · ');
      sub.appendChild(needs);
    }
    el.appendChild(sub);
    // line 3 (P2 → lane channels-list-polish): the assignment ONLY where it DIFFERS from the account's (the conversation's
    // own grain), worded as that difference; a held/stashed last wake says so in amber on any row
    const held = !!conv.held, waits = held && conv.waits === true;   // `waits`: it goes by itself, nothing for a person to look at
    if (conv.assignment && (m.grainLine || held)) {
      const asg = document.createElement('div');
      asg.className = 'chan-row-assign' + (held && !waits ? ' chan-warn' : '');
      asg.dataset.grain = conv.assignment.source || 'conversation';
      asg.appendChild(icon('filter', 10));   // the glyph is an SVG (§17) — the sentence used to start with a '→'
      const asgText = document.createElement('span');
      asgText.textContent = (m.grainLine ? t('Unlike the account: {grant}', { grant: assignmentSummary(conv) }) : '') + (held ? (m.grainLine ? ' · ' : '') + (waits ? t('last wake waits, goes by itself') : t('last wake held')) : '');
      asg.appendChild(asgText);
      asg.title = waits ? t('The last wake waits and goes by itself — open the conversation\'s Assign & filter for the reason') : held ? t('Last wake was held or stashed — open the conversation\'s Assign & filter for the reason') : assignmentSummary(conv);
      el.appendChild(asg);
    }
    el.onclick = () => { const x = cur(); app.openChannel(x.adapterId, x.id); };
    el.oncontextmenu = (ev) => {
      ev.preventDefault();
      showContextMenu(ev.clientX, ev.clientY, menuItems('channel-row', rowMenuCtx(app, cur())));
    };
    return el;
  }

  // A LIST FETCHED BEFORE A NEWER BROADCAST NEVER REPLACES IT (lane-redact verify r6 — the r5 ⑧ class, reproduced in
  // chrome): the reconnect refresh's /api/channel-groups, answered before a "Clear content…" of a group's newest message
  // and parsed after the clear's `channel-groups-updated`, drew the cleared words back as the group row's last line. Every
  // group list this panel applies bumps `groupsGen`; a refresh keeps its answer only when none landed while it waited.
  let groupsGen = 0;
  async function refresh() {
    const g0 = groupsGen;
    const [d, g] = await Promise.all([fetchJson('/api/channels'), fetchJson('/api/channel-groups'), loadFolds(app)]);
    if (!c.isConnected) return;
    if (d && d.error) { root.textContent = ''; const e = document.createElement('div'); e.className = 'empty-hint'; e.textContent = d.error; root.appendChild(e); return; }
    // design 008: the FIRST READ (bounded) — a reconnect's too; the lists it leaves stale are re-read below
    const stale = applyFirst(store, d, Date.now());
    digest = store.meta;
    // a refused group list is an EMPTY list plus a toast — the channel half still draws
    if (groupsGen !== g0) { /* a broadcast's list landed while this one was on its way — it is newer */ }
    else if (g && !g.error) { groups = Array.isArray(g.groups) ? g.groups : []; groupsPausedNow = false; }
    else { groups = []; groupsPausedNow = !!(g && g.code === 'store-blocked'); if (g && g.code !== 'unavailable' && !groupsPausedNow) showToast(groupErrorText(g), { type: 'error' }); }   // paused: said in the list, not a toast
    draw();
    reread(stale);
    wantAll();
  }

  // THE HANDLER IS HELD IN A NAMED CONST AND REMOVED BY NAME (r2) — see the
  // same note in channel-window.js, including the measurement: the
  // load-bearing half is `onGlobal` returning its own unsubscribe, and this
  // form is the belt. `off?.()` on the result of `onGlobal` was a no-op while
  // that method returned undefined, so every rail repaint left another live
  // handler behind.
  //
  // TWO BROADCASTS, EACH CARRYING ITS OWN RECOMPUTED HALF (g3): the digest on
  // `channels-updated`, the group list on `channel-groups-updated` — neither
  // repaint fetches (test-channels-e2e ⑬ counts the /api/channels fetches).
  const onBroadcast = (msg) => {
    if (!c.isConnected) return;
    if (msg.type === 'channel-groups-updated') {
      if (!Array.isArray(msg.groups)) return;
      groups = msg.groups; groupsGen++; groupsPausedNow = false;   // B-f276 1c (N3): a list that came is the list   // kept even before the first paint: the refresh on its way keeps this newer list
      if (digest === null) return;   // the first paint is refresh()'s
      draw();
      return;
    }
    if (msg.type !== 'channels-updated') return;
    // design 008: a partial broadcast patches the held rows by key (the never-loaded rule); a whole one is the FIRST
    //  READ's bounded shape — the list on screen re-reads what it had (≤ 200 rows), never a fetch per partial
    if (msg.digest) { const r = applyBroadcast(store, msg.digest, Date.now()); digest = store.meta; if (groups !== null) draw(); reread(r.refetch); } else refresh().catch(() => {});
  };
  app.ws.onGlobal(onBroadcast);
  // A BROADCAST SENT WHILE THE SOCKET WAS DOWN NEVER ARRIVES (lane R2 verify
  // r3, the desktop-app-prefs / For-you rule): a partial digest missed during
  // a reconnect left a row's unread / freshness / held-hits stale until the
  // next WHOLE digest (an account-level change — passes are partial). Re-read
  // on every reconnect; the first paint is refresh()'s own (`digest === null`).
  const onState = (up) => { if (up && digest !== null && c.isConnected) refresh().catch(() => {}); };
  app.ws.onStateChange?.(onState);
  const foldListener = { c, draw };
  FOLD_LISTENERS.add(foldListener);
  refresh().catch(() => {});
  return () => {
    handStops(); FOLD_LISTENERS.delete(foldListener); try { app.ws.offGlobal(onBroadcast); } catch {} try { app.ws.offStateChange?.(onState); } catch {}
    for (const code of ATTENTION_RULES) app.settings?.off?.(`channels.attention.rule.${code}`, onPolicy);
  };
}

// RECONCILE a parent's children with `out` IN PLACE (verify round 4, 2026-09-27): a node not wanted leaves first,
//  then every wanted node is put at its index — a node already there is NEVER touched (a detached row re-laid out
//  879 rows per broadcast and lost the click in flight on it). Exported for the suite.
//
//  A NODE REBUILT THE SAME IS KEPT (verify round 5, 2026-09-27): the rows are memoised, but every other node —
//  an account section's HEAD (the fold, ⋯, ✎, Re-authorize), its grain lines, "Show all", the archived toggle —
//  is built fresh per draw, so a trusted click on ⋯ across a broadcast was lost exactly as round 4's row click
//  (reproduced: the menu never opened, the fold never toggled). A fresh node structurally EQUAL to the one at its
//  place (`isEqualNode`: tag, attributes, text, children) is the same thing said again: the old node stays and
//  only its handler PROPERTIES are refreshed from the new one (the panel wires `onclick` / `oncontextmenu`, never
//  addEventListener, on the nodes it rebuilds — test-channels-groups-ui §3 is the census), so the handlers read
//  the current records. A node that changed is replaced as before.
const HANDLER_PROPS = Object.freeze(['onclick', 'oncontextmenu']);
function adoptHandlers(keptNode, freshNode) {
  for (const k of HANDLER_PROPS) if (keptNode[k] !== freshNode[k]) keptNode[k] = freshNode[k];
  const a = keptNode.childNodes, b = freshNode.childNodes;
  for (let i = 0; i < a.length && i < b.length; i++) if (a[i].nodeType === 1 && b[i].nodeType === 1) adoptHandlers(a[i], b[i]);
}
/** lane attention-policy: THE DOOR — the Settings block 'attention' (settings-ui renderBlock: the SAME rows the Settings
 *  window draws) as a popover under the ⚙ on a desk, as a sheet on a phone; "Open in Settings" opens the window on it. */
function openAttentionDoor(app, anchor) {
  const ui = app._settingsUI;
  if (!ui || typeof ui.renderBlock !== 'function') return;
  const block = ui.renderBlock('attention');
  let close = () => { };
  const more = btn(t('Open in Settings'), () => { close(); ui.open({ search: t('Needs attention · how it is decided') }); }, 'chan-attn-more');
  if (app.isMobile) {
    // one subject: how the one attention rule is decided — the same words for every account
    const shell = createModalShell({ id: 'chan-attn-sheet', title: t('How "needs attention" is decided'), dialogClass: 'chan-dialog chan-attn-sheet', escapeToClose: true, kind: 'form' });
    if (shell.raised) return;   // raised: the same subject's form, as it was
    shell.body.append(block, more);
    close = shell.close;
  } else {
    const pop = createPopover(anchor, 'chan-attn-pop');
    pop.append(block, more);
    close = () => pop.remove();
  }
}

export function reconcile(parent, out) {
  const want = new Set(out);
  const kids = parent.childNodes;
  // a fresh node equal to the old one at its index is the old one (kept, handlers refreshed)
  for (let i = 0; i < out.length && i < kids.length; i++) {
    const old = kids[i], fresh = out[i];
    if (old === fresh || want.has(old) || !fresh || fresh.isConnected || fresh.nodeType !== 1 || old.nodeType !== 1) continue;
    if (old.isEqualNode(fresh)) { adoptHandlers(old, fresh); out[i] = old; want.add(old); want.delete(fresh); }
  }
  for (const k of [...kids]) if (!want.has(k)) k.remove();
  for (let i = 0; i < out.length; i++) if (kids[i] !== out[i]) parent.insertBefore(out[i], kids[i] || null);
}

// (design 008: `mergeDigest` — the whole list re-sorted on every partial broadcast — is retired; the keyed store's
//  applyBroadcast, src/lib/channel-rows.js, is the rule.)

/** Focus the rail's Channels panel (the ⚙ row and any deep link) — or, where
 *  no rail exists (mobile, `sidebar.activityRail` off), the SAME panel in a
 *  window: openJobsWindow's ladder (2.357.0), mirrored (design-mobile-gaps #2).
 *  Returns the rail truthy / the window record, like app.openJobs. */
export function focusChannelsPanel(app, opts = {}) {
  const sb = app.sidebar;
  if (!opts.forceWindow && sb && sb._railEl && sb.listEl) {
    if (sb._activeTab !== 'channels') sb._railShow('channels');   // the rail's one show door (never the re-click's collapse)
    else {
      if (!sb.isOpen) sb.toggle(true);
      sb.listEl.querySelector('.rail-panel-channels')?.remove();
      sb._renderRailPanel();
    }
    return true;
  }
  return openChannelsWindow(app, opts);
}

/** The window fallback: one singleton 'channels' window hosting the very same
 *  renderChannelsPanel (its broadcast unsubscribe is tied to the window's
 *  listener controller, so a closed window stops repainting). */
export function openChannelsWindow(app, { syncId } = {}) {
  for (const [, w] of app.wm.windows) if (w.type === 'channels') { app.wm.revealWindow(w.id, { replay: !!syncId }); return w; }
  app._hideWelcome?.();
  const winInfo = app.wm.createWindow({ title: t('Channels'), type: 'channels', syncId, openSpec: { action: 'openChannels' }, width: 520, height: 600 });
  const c = document.createElement('div');
  c.className = 'rail-panel rail-panel-channels chan-window';
  winInfo.content.appendChild(c);
  const dispose = renderChannelsPanel(app, c);
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { dispose?.(); } catch {} });
  return winInfo;
}

registerWindowType({
  type: 'channels', label: 'Channels', singleton: true, icon: '',
  // forceWindow: a REPLAY produces the window it names, never the rail panel (verifier r2, see sidebar-rail.js)
  action: 'openChannels', replay: (app, spec, { syncId } = {}) => app.openChannels({ syncId, forceWindow: true }),
});

registerChannelsMenus();
registerChannelAdapterMenu();
registerChannelsGearRow();
