// THE For-you inbox's CLIENT MODEL — the one store of items on this client and
// every verb on an item, shared by every surface that shows them: the popup +
// the phone sheet + the title-bar mini inbox (src/lib/user-todos-panel.js) and
// the For-you WINDOW (src/lib/inbox-window.js, docs/design-user-inbox-reply.md
// §9, 2026-09-27).
//
// Why a module of its own: the window is a second surface over the SAME items,
// the SAME live facts and the SAME verbs. Everything below moved VERBATIM out
// of user-todos-panel.js (its comments came with it) — the store + the three
// broadcasts, the live facts (`active-sessions` ⇒ the running dot and the reply
// verdict), the words of an item, jump-to-the-session, the status POST, the
// reply POST with its two toasts, the producer's action — so the popup and the
// window cannot drift: one implementation, two painters. Each surface keeps
// only what is its own (the popup's layout while open, its folds, the window's
// selection); a surface SUBSCRIBES (`on('todos' | 'live' | 'status', fn,
// {signal})`) and paints.
//
// `inboxModel(app)` is memoized on the app: the first caller (the panel's
// install at boot) builds it, the window asks for the same one.
import { t, resolveLang } from './i18n.js';
import { wordsFor as mountWords } from '../mount-error-words.js'; // B-af94: a check door's refusal by code (a mount's Reconnect) in the reader's language
import { i18nParams } from './stopped-why.js'; // B-a5a4 cure 2: a refusal's interface words in the reader's language
import { settingsDoor } from './need-line.js'; // lane ui-needs-a-button pick 5: a check's switch
import { isProposal, pressWords } from '../end-proposal.js'; // PURE (CJS, lane login-request-card piece 3b): THE proposal card's type, spelled once
import { wakeGrantRowsNode, loadWakeGrantRows, wakeGrantHeldNode } from './wake-grant-rows.js'; // piece 7's ONE helper — the proposal card's job rows (lane login-request-card piece 3b)
import { ROW_OF as FORYOU_ROW_OF, buttonsOf, opensOf, AGENT_UPDATE_PRESS_WORDS } from '../foryou-actions.js';   // lane vault-use-grants round 7: the For-you action registry — which items declare `localizeDetail` (a registry read, never a type-literal branch — §78)
import { fetchJson, showToast, sayTodosNotSaved } from './utils.js';
import { notMadeWords } from './pool-priority-model.js'; // PURE: a press the hub could not make, in the strip's own words (主开发 r16849)
import { openTerminalMoveDialog } from './pool-terminal-move-dialog.js';   // B-ca30 unit 2: the terminal notice press, its confirm
import { replyButtonState, liveDotState, LIVE_DOT_WHY, restoreDetails, badgeWords, saidLine, itemTextOf, itemDetailLinesOf, itemRecordLinesOf, itemFoldLinesOf } from './user-todos-layout.js'; // PURE: the reply verdict + the running dot (design-user-inbox-reply D1.5/D1.7); restoreDetails = the whole detail this client already saw survives a snapshot that previews it
import { showInstallDialog, launchDpr, launchUiScale } from './desktop-app-launcher.js';
import { agentUpdateAction, isAgentOld } from './agent-update-door.js'; // B-bd27 X1: a refusal for an old agent carries its door as the toast's action
import { appRefusalText } from './app-install-dialog.js'; // a refusal code → the user's words (busy, a decided proposal…)
import { shownDigest, openRowOf } from './app-card-model.js'; // design 009: the digest of the card pressed; the row an Installed card opens // Layer 0 apps: THE install dialog an agent's install proposal opens (the same component as "Install xpra on {machine}…")
import { openResetCreditDialog } from './reset-credit-dialog.js'; // THE one reset-credit confirm dialog (design-reset-credits p2): the ask-mode item's button
import { routeErrorText } from './channel-words.js'; // row B-88b4: an Approve refused by who has access there, in the page's own sentence
import { showReauthAccountDialog } from './channel-account-dialogs.js'; // lane channel-names-readable: a `channel-reauth` item's verb = THE account's Re-authorize dialog
import { pressInternalLink, pressOwnCard } from './internal-link-door.js'; // lane login-request-card piece 1: THE press of a link of the scheme (the page's door)
import { askArtifactRow, askArtifactProbe, linkTarget } from './foryou-links.js'; // PURE (lane foryou-attachments): an ask's chip → its artifact row + the open-time probe; a link in the words → its target
import { clearRecords, isCleared, clearedText } from './record-clear-ui.js'; // "Clear content…" (2026-09-28): THE confirm dialog + request path; a cleared item's words
import { revealLeftMs, revealHeaders, askRevealPassword, forgetReveal, heldPressWords } from './vault-reveal.js'; // lane vault-run-door: a held run's «always» asks 验证是你 FIRST, in the press's own task
import { replyBoxView } from '../inbox-reply.js'; // PURE (lane inbox-reply-dead-session): THE reply box both surfaces draw — never disabled
import { grantReplyText, keptLinkRefused } from '../ask-grant.js'; // PURE (lane controls-that-lie): an ask that names a grant — the answer the agent reads
import { openTakeover } from './browser-takeover-queue.js'; // lane browser-takeover-queue: a takeover request's item opens its live view
import { refusalWords as whoRefusalWords, notLetInWords } from './browser-who-model.js'; // «Who can use it»'s own refusal words (the dialog's)
import { wayWords } from './browser-way-words.js';   // row B-1c15: …and those of a paired computer that it goes out by
import { restartRefusalWords } from './browser-build-model.js'; // B-53df: the browser-restart item's refusal by its code (PURE words)
import { startSaid } from '../browser-fact.js'; // r15311 (2): a start whose time ran out, in the page's language
import { PROXY_REFUSALS } from './browser-proxy-model.js'; // B-7aef (主开发 r2863): the restart's proxy refusal …
import { sayProxyRefusal } from './browser-proxy-dialog.js'; // … said with ITS press (the profile's own move, aimed at the id the hub's answer names)
import { humanRefusalText } from '../browser-human.js'; // B-53df: … the person's own browsing words first (PURE)
import { showApiAccessDialog } from './channel-api-dialog.js'; // r5809: a card of many's item opens THAT account's API access, where the card waits
import { heldRefusalText, sayLogOwed, decidedNotSaved } from './channel-api-card-view.js'; // the follow-owed read: an unknown Task Group refusal in the page's words; r11877 M1: the owed word on this door too
import { titleWords } from '../channel-api-card.js'; // PURE (lane card-grammar-exceptions): a raw-API proposal's item says its card's title
import { postSecretAnswer, answerJobSecrets } from './vault-paste-box.js'; // lane vault-paste-request: a paste request's answer (the value rides ONE body, never a toast)
import { refusalText as pictureRefusalText } from './image-attach.js'; // B-51dd: a picture the route refused — the picture door's own words
import { dropSentPictures } from './reply-pictures.js'; // B-51dd: a sent reply removes exactly the pictures it carried, and every box showing the item redraws
import { noteHubClock, settingCardOf, noteSettingPresent, untilClock, proposalTicksOf, PROPOSAL_TICKS, paintWorking } from './user-todos-row.js'; // lane wake-approve-card r8: THE hub clock a card's countdown counts by (every snapshot — the broadcast, the GETs — carries the server's `now`; setTodos notes it)
import { saidWith, doneOf, tFor, SAYS as PLACE_SAYS } from '../team-answer.js'; // PURE (CJS, row B-5418): one of a team asked — what a press says of the place its card drew, and who has it then
import { isPointer, hidWordsOf, clockWords, headWordOf, wayOf, arrivalWords, onScreen } from '../foryou-actions.js'; // PURE (lane wake-approve-card r3): a pointer hides — its ✕ is «Hide», no Undo; r4: an expired ask's end in words; lane ui-needs-a-button pick 6: the door a row declares
import { PROPOSABLE, isSettingChange } from '../ask-setting.js';
import { clockOf } from './page-time.js'; // lane ui-language: THE one formatter of a time a person reads — the agent's reply says the owner's clock through it (lane setting-doors pick 2) // PURE (CJS, lane setting-doors pick 2): a held row's default (a hold's `before` null)
import { askOptions } from '../ask-options.js'; // PURE (lane foryou-honest): an ask's chips — the explicit options, else its detail's «A …；B …» / «是 / 否» parsed
import { windowRowOf, openedAs } from './resume-pacer.js'; // row B-8c35: the window that a conversation runs in; row B-8374: what its open says of it
import { answerRelogin } from './relogin-ask.js';   // a held sign-in's two answers: one door for the row, its menu and this item
import { answerNoSignIn } from './browsers-dialog.js'; // row B-bc56: no password is set — its two presses
import { answerPluginNews } from './plugin-news-ui.js'; // row B-44c1: a plugin's new version — See what changed… / Skip this version
import { oneAfterAnother } from '../pool-terminal-move.js'; // B-ca30 (主开发 r13588 small 2): a press's handed restarts, one after another
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place
import { asListed } from './team-model.js';   // what is over, or lies with a lead, is said nowhere

/** the presses whose whole answer is another module's, by the door that the item's row declares */
const DOOR_PRESS = Object.freeze({
  'new-version': answerPluginNews,   // row B-44c1: See what changed… / Skip this version
  'no-sign-in': (app, action, answer) => answerNoSignIn(app, answer),   // row B-bc56: Set password… / Ask each browser for a code from now on
});

/** The badge's tiers — ONE spelling shared by the taskbar / nav button, the
 *  popup's Inbox tab and the window's Actions tab (B-328d: "same words as the badge"). */
export function tierCounts(action) {
  const cu = action.filter((i) => i.urgency === 'urgent').length;
  const ch = action.filter((i) => i.urgency === 'high').length;
  return { cu, ch, cn: action.length - cu - ch };
}
/** …and its WORDS ("2 urgent · 1 normal — waiting on you"). lane foryou-honest (the stress evaluation's P1-1): `total` =
 *  THE honest count (user-todos-layout openCount — every open action item, `action` = its loud bands-1–4 part): with any
 *  item open the words never say «Nothing waiting on you» — a quiet-only count reads «21 waiting on you — none pressing»,
 *  a loud one adds «· 18 more, none pressing». */
export function actionWords(action, total = action.length) { return badgeWords(action, total, t); } // the sentence is PURE (user-todos-layout.js badgeWords)
/** B-44f3: a HELD store's line — the snapshot's `held` (For you could not read its saved list: nothing can be filed or changed
 *  until it reads) → its words, else null. Drawn where «Nothing needs you» / «all clear» would stand: an unread list is never
 *  «nothing» (the store keeps no item for it — it cannot be written while held). */
export function heldWords(todos) {
  const h = todos && todos.held;
  if (!h || typeof h !== 'object') return null;
  const p = { file: String(h.file || 'user-todos.json'), code: String(h.code || '?') };
  return h.damaged ? t("For you's saved list is damaged and could not be set aside ({file}) — it is kept exactly as it is, and nothing can be filed or changed until it is fixed.", p)
    : t('For you cannot read its saved list right now ({file}: {code}) — nothing can be filed or changed until it reads. It is read again soon.', p);
}

/** THE SIDEBAR ROW a conversation key names — exported ONCE (lane login-request-card piece 1: a link of the scheme names its
 *  conversation by the same key): the sidebar's OWN canonical key derivation (the one the status chips use) — an ad-hoc
 *  reimplementation would drift from it. webui:<serverId> covers items filed before the backend id existed. */
export function sessionRowOf(app, key) {
  return (app?.sidebar?._allSessions || []).find((s) => {
    if (s.webuiId && `webui:${s.webuiId}` === key) return true;
    try { return app.sidebar._getSessionStateKey(s) === key; }
    catch { return `${s.backend || 'claude'}:${s.sessionId}` === key; }
  }) || null;
}

/** lane login-request-card (piece 3b): THE PROPOSAL CARD's job rows through piece 7's ONE helper (src/lib/wake-grant-rows.js — name,
 *  kind, next fire, a tick; no second form of those rows) — the tray, the mini inbox, the chat's card and the For-you window's pane
 *  mount them HERE. An end card's row loads the jobs its conversation owns (ticks = the STORED grant, written before the end); a wake
 *  card's rows are the proposed jobs drawn TICKED (the proposal: «Allow the ticked ones» is the one press that approves; an untick
 *  keeps that job as it is). The handle stays on the place (`place._wake` — the press reads its ticks). Mounted once per drawn place.
 *  `itemOf(place)` → the item the place belongs to. */
export function mountProposalRows(container, itemOf) {
  if (!container || typeof container.querySelectorAll !== 'function') return;
  // the person's ticks are remembered per item, so a redraw (a refreshed card, a repaint) never drops one in a box in use (law 4)
  for (const box of container.querySelectorAll('.ut-proposal-card:not([data-ticks])')) {
    box.dataset.ticks = '1';
    const it0 = typeof itemOf === 'function' ? itemOf(box) : null;
    if (!it0 || typeof box.addEventListener !== 'function') continue;
    box.addEventListener('change', (e) => {
      const x = e && e.target; if (!x || x.type !== 'checkbox') return;
      const m = proposalTicksOf(it0.id);
      if (x.classList && x.classList.contains('ut-ep-check') && x.dataset.key) m.ends.set(x.dataset.key, !!x.checked);
      else if (x.dataset && x.dataset.id) m.jobs.set(x.dataset.id, !!x.checked);
    });
  }
  const held = (it, node) => { const m = it && PROPOSAL_TICKS.get(it.id); if (!m || !m.jobs.size || !node || typeof node.querySelectorAll !== 'function') return; for (const cb of node.querySelectorAll('input[type=checkbox][data-id]')) if (m.jobs.has(cb.dataset.id)) cb.checked = m.jobs.get(cb.dataset.id); };
  for (const place of container.querySelectorAll('.ut-proposal-card [data-place="piece-7"]:not([data-mounted])')) {
    place.dataset.mounted = '1';
    const it = typeof itemOf === 'function' ? itemOf(place) : null;
    if (place.classList.contains('ut-wp-rows')) {
      // each row names the conversation its job would WAKE (its owner — not always the proposer), and a wake is a billed turn (laws 1, 7)
      const h = wakeGrantRowsNode(((it && it.card && it.card.rows) || []).map((r) => ({ ...r, grant: true })), { head: t('Each ticked job may resume the conversation named on its row after that conversation is ended — every resume starts a turn billed to that conversation’s account:') });
      place._wake = h; place.replaceChildren(h.node); held(it, h.node); continue;
    }
    const key = (place.closest('.ut-ep-row') || {}).dataset?.key || '';
    loadWakeGrantRows(key.slice(key.indexOf(':') + 1)).then((rows) => { if (!place.isConnected) return; if (!rows.length) { if (rows.held) place.replaceChildren(wakeGrantHeldNode()); return; } const h = wakeGrantRowsNode(rows, { head: t('Its jobs and schedules — a ticked one may resume it after you terminate it (stored with «Terminate selected»; every resume starts a billed turn):') }); place._wake = h; place.replaceChildren(h.node); held(it, h.node); }).catch(() => { });
  }
}
/** …and what a press on that card sends, read off its drawn nodes: the ticked conversations, the changed job ticks (an end), the
 *  ids left ticked (a wake's «Allow the ticked ones»). `answer` = the pressed button's data-answer. */

export function proposalPressOf(box, answer) {
  const go = answer === 'terminate', wake = !!(box && box.dataset && box.dataset.kind === 'wake');
  const terminate = go && box ? [...box.querySelectorAll('.ut-ep-check')].filter((x) => x.checked).map((x) => x.dataset.key) : [];
  const places = box ? [...box.querySelectorAll('[data-place="piece-7"]')].filter((p) => p._wake) : [];
  const wakeTicks = go ? places.flatMap((p) => p._wake.changes()) : [];
  const grant = wake && answer === 'save' ? places.flatMap((p) => [...p.querySelectorAll('input[type=checkbox][data-id]')].filter((x) => x.checked).map((x) => x.dataset.id)) : null;
  const drawn = box && box.dataset ? box.dataset.sig || null : null;   // THE drawing the press answers (law 4) — the hub acts only on it
  return { go, wake, terminate, wakeTicks, grant, drawn };
}

export function inboxModel(app) {
  if (app._inboxModel) return app._inboxModel;
  let todos = { open: [], resolved: [] };
  let loaded = false; // false until the first snapshot (a surface never judges an empty store it has not read)
  const listeners = { todos: new Set(), live: new Set(), status: new Set() };
  const emit = (kind, arg) => { for (const fn of [...listeners[kind]]) { try { fn(arg); } catch (e) { console.warn('[inbox] listener failed:', e); } } };

  const sessionFor = (key) => sessionRowOf(app, key);
  const displayName = (s) => nameOfConv(app.sidebar, s);
  // THE WORDS OF AN ITEM (a3 i18n, 2026-09-21): a producer that filed its
  // sentences as STRUCTURE (`i18n.text/detail/source` = `{key, params}`) is
  // worded HERE with the device's t(); an item without it is its own words
  // (an agent's ask). The English `text` stays the store's dedupe key.
  // A CLEARED item (clearedAt — "Clear content…", 2026-09-28) reads the cleared sentence in this
  // device's language and has no detail: the store dropped its words, its i18n and its detail
  // card grammar (lane card-grammar-exceptions): a raw-API proposal says its CARD's title (`card.head`, the words the
  // chat card and the Outbox row say — never the raw path), worded here like the card does
  // lane vault-key-row-compact: a param may be WORDS (`{key}` — a verb's own words): said in this language before the sentence is filled
  // lane owner-press-attended: a param may be an INSTANT (`{at}` — an epoch): said in this device's zone, never the hub's;
  // r2: or an INSTANT CLAUSE (`{at, key, gone}`) said «… now» once it has passed — ONE renderer, user-todos-layout saidLine
  const said = (l) => saidLine(l, t), saidOf = (i) => (l) => saidLine(l, tFor(i, t));   // saidOf (row B-5418): the lines of a card whose answer goes to a place in a team (src/team-answer.js LINES)
  // B-99f7: `{ arrival: true }` — what an ARRIVAL says (the toast, its re-word, the announce card): a run ask's own card headline and
  // where it sends (foryou-actions arrivalWords), else the item's words as everywhere; a cleared item: its sentence first
  const wordsOf = (i, o) => (isCleared(i) ? clearedText() : (o && o.arrival && arrivalWords(i, { t })) || (i && i.card && i.card.kind === 'api-call' && i.card.head ? titleWords(i.card.head, { t, lang: resolveLang() }) : itemTextOf(i, said)));
  /** The detail as LINES (the Vault window's band: its first line is a use failure's cause, the rest sit under one fold). */
  // lane vault-use-grants round 7: a plain-detail line is run through t() ONLY for an item whose registry row DECLARES
  // `localizeDetail` (the vault RUN card) — so its one FIXED line (the «Always» switch line, zh + ja) shows in the owner's
  // language. Every OTHER item's plain detail passes through UNtouched: r6 ran t() over every item's every line, which
  // translated bare words like "Yes"/"Cancel" and (before t() was hardened) rendered "constructor" as the Object constructor.
  // The gate is a REGISTRY read (ROW_OF keyed by the action type), not a type-literal branch (§78's id-branch ratchet).
  const tLine = (i, l) => (l && i && i.action && FORYOU_ROW_OF[i.action.type] && FORYOU_ROW_OF[i.action.type].localizeDetail ? tFor(i, t)(l) : l);
  const detailLinesOf = (i) => (isCleared(i) ? [] : i && i.i18n && Array.isArray(i.i18n.detail) && i.i18n.detail.length ? itemDetailLinesOf(i, saidOf(i)) : itemDetailLinesOf(i, said).map((l) => tLine(i, l)));   // int361: owner-press-attended's ONE line reader + vault-use-grants r7's registry-gated t()
  const detailOf = (i) => (isCleared(i) ? '' : i && i.i18n && Array.isArray(i.i18n.detail) && i.i18n.detail.length ? detailLinesOf(i).join('\n') : String((i && i.detail) || '').split('\n').map((l) => tLine(i, l)).join('\n'));
  /** lane owner-press-attended r3: the detail as the RECORD a Copy says — a fold («And 6 more producers.») said as the rows it
   *  folds (the fold is for the eye, not the record) */
  const foldOf = (i) => (isCleared(i) ? [] : itemFoldLinesOf(i, said));   // lane ui-plain-words: the item's mechanics, drawn under ONE «技术细节» fold
  const recordOf = (i) => (isCleared(i) ? '' : i && i.i18n && Array.isArray(i.i18n.detail) && i.i18n.detail.length ? itemRecordLinesOf(i, saidOf(i)).join('\n') : (i && i.detail) || '');
  const nameFor = (key, items) => {
    const s = sessionFor(key);
    const spoken = items.find((i) => i.i18n && i.i18n.source && i.i18n.source.key);
    // lane ui-language: a system producer's filed head (`Manage Agents`, `Vault` …) is worded HERE, never in the store
    return (s && displayName(s)) || (spoken && t(spoken.i18n.source.key)) || headWordOf(items.find((i) => i.sessionName)?.sessionName, t)
      || (key.includes(':') ? key.split(':')[1].slice(0, 8) : key);
  };
  /** THE ONE LANDING of a For-you door (lane needs-card-tail R5 — the owner 2026-10-28: «inbox点消息跳转会对话的时候，可以考虑
   *  直接跳转到对应的上下文（agent发送这个inbox消息的时候的聊天位置）可能更有用一些»): once the conversation's chat view
   *  stands (a window opened just now learns its history and the store a moment later — retried for a few seconds), `item`
   *  lands at the record that filed it (chat-view.js landOnItem → chat-needs-card.js land: its card opened there, the
   *  history read up to it; not found: nothing moves, but an open one
   *  proven to have no record ends at the newest message; either is said). A door is a PRESS — nothing else calls it, so a broadcast never
   *  moves a reader. scripts/test-user-todos-layout.mjs's door census: every conversation open from a For-you row is in
   *  `jump`, and each lands through here. THE DISPLACEMENT LAW (r2): a newer door press drops an older one still waiting
   *  for its view, and the press time goes with the landing (a move the reader made while the window opened cancels it). */
  let doorGen = 0;
  const landOnFiling = (item) => {
    if (!item || !item.id) return;
    const keys = [item.sessionKey, item.about].filter((k) => typeof k === 'string' && k);
    const gen = ++doorGen, since = Date.now();
    let n = 0;
    const tryLand = () => {
      if (gen !== doorGen) return;
      for (const [winId, v] of app.sessions || []) {
        if (!v || v._disposed || typeof v.landOnItem !== 'function') continue;
        const wk = app.foryouRows?.keysForWin?.(winId) || [];
        if (!wk.some((k) => keys.includes(k))) continue;
        if (v._historyNotShown && n < 36) continue;   // a history kept back while its window was hidden is on its way: it draws the window anew, and would take the landing with it
        if (loaded && ((v._messages && v._messages.length) || v._total > 0)) { v.landOnItem(item, { since }).catch(() => {}); return; }
      }
      if (++n < 40) setTimeout(tryLand, 250);
    };
    setTimeout(tryLand, 50);
  };
  // lane ui-needs-a-button pick 6: THE OPENERS a registry row's `door` names (src/foryou-actions.js doorOf — a pointer whose
  // question lives in a window of its own: the account's composed messages awaiting approval live in the Outbox). A registry
  // read, never a type-literal branch (§78); a door with no opener here is no door (no button, no jump)
  const ROW_DOORS = { outbox: () => app.openChannelOutbox?.(), apiAccess: (item) => (item && item.action && item.action.cred ? showApiAccessDialog(app, String(item.action.cred)) : null) /* r5809: a card of many */, storage: (item) => app.openMountReauth?.(item && item.action ? item.action.mountId : null) /* B-e40d: a replaced preset client's Re-authorize */, oat: (item) => app.openOatDialog?.(item && item.action ? item.action.accountId : null), account: (item) => app.openAccountRow?.(item && item.action ? item.action.accountId : null) /* .468: a question of an account's row */, window: (item) => app.openDesktopApp?.(item && item.action ? String(item.action.handle || '') : '') /* B-47aa U1: the window fill's live view, where its panel stands */, connection: (item) => app.openConnectionSignIn?.(item && item.action ? String(item.action.connection || '') : '') /* row B-2565 U2: THAT connection's sign-in dialog */, vault: () => { try { window.dispatchEvent(new CustomEvent('vs-vault-door')); } catch { } } /* B-627b follow 4: the locked item's «Unlock…» — the strip's own door */, frontendCard: (item) => { const id = item && item.action ? String(item.action.requestId || '') : ''; if (/^fr-[0-9a-f]{12}$/.test(id)) window.open(`/card.html#frontend/${id}`, '_blank', 'noopener'); } /* row B-3dc8 P2 U2b: the pairing request's card page — the press lives there alone */ };   // B-8703 (r4450): the identity check's items open THAT account's long-lived token dialog
  const rowDoorOf = (item) => { const d = wayOf(item); return d && typeof ROW_DOORS[d.opens] === 'function' ? d : null; };
  /** row B-8c64: an item that a job filed ABOUT a conversation: its row's own button opens that conversation, so it is no question of the job's form */
  const namesConversation = (item) => (buttonsOf(item?.action?.type) || []).some((b) => b.door === 'jump');
  /** Go to where an item is answered. `close` = the calling surface's own
   *  "I am leaving" (the popup hides itself; the window stays). */
  const jump = (key, item, { close = () => {} } = {}) => {
    // a job-borne item opens its ANSWER surface directly regardless of which
    // group it sits in (2.357.0: items are attributed to the OWNER session
    // now, so the key is usually a real session — the actionable thing is
    // still the job's form, which focusJobsPanel lands on in the sidebar)
    if (item?.jobId && !namesConversation(item)) { close(); app.openJobInteract?.(item.jobId); return; }
    // lane foryou-plugin-notices: an item that DECLARES its door (`open` — src/user-todos.js normalizeOpen) opens THERE: a
    // plugin's reminder lands on the plugin's own sheet with what it suggests already chosen (its key is no session — the
    // click used to end in "Session not found")
    if (item?.open?.kind === 'plugin-settings') { close(); app.openPluginDoor?.(item.open); return; }
    if (key === 'jobs') { close(); app.openJobs?.(); return; }
    // Account-level items (login-session expiry, 2026-09-07) belong to the
    // INSTANCE, not a session — the actionable surface is Manage Agents, the
    // same shape the 'jobs' bucket uses. Without this branch the click fell
    // through to "Session not found in the list yet", i.e. a dead end on an
    // item whose whole point is that the user must act.
    if (key === 'accounts') { close(); app._showAgentsDialog?.(); return; }
    // B-c127: an item ABOUT a channel conversation (an approval pointer, a reach request, an unknown outcome) opens
    // THAT conversation — its 'channels' group is no session, and the click used to end in "Session not found"
    if (['open-channel', 'channel-access-request'].includes(item?.action?.type) && item.action.adapterId && item.action.convId) { close(); app.openChannel?.(item.action.adapterId, item.action.convId); return; }   // r8831 (4): an access request's line still opens it
    // lane ui-needs-a-button pick 6: a pointer whose row declares its DOOR («Open the Outbox») opens THERE — the account's composed
    // messages have no conversation, and its 'channels' group is no session (the click ended in «Session not found»)
    const rd = rowDoorOf(item);
    if (rd) { close(); ROW_DOORS[rd.opens](item); return; }
    // lane vault-relock-door: the restart notice's door opens the unlock dialog (its key 'vault' is no session; the body click used to end in "Session not found")
    if (item?.action?.type === 'vault-unlock') { close(); try { window.dispatchEvent(new CustomEvent('vs-vault-door')); } catch { } return; }
    // lane vault-window-v2: a failed use / a rotate suggestion lands on ITS row in the Vault window (the window's 「需要你」 draws the same item)
    if (item?.action?.type === 'vault-use-failed' || item?.action?.type === 'vault-rotate' || item?.action?.type === 'vault-policy-approved' || item?.action?.type === 'vault-store-refused' || item?.action?.type === 'vault-grant-stale') { close(); app.replayOpenSpec?.({ action: 'openVault', focus: String(item.action.entry || '') }); return; }   // + vault-policy-approved (R4): the entry's row (its policy / Revoke); + vault-store-refused / vault-grant-stale (r3–r5): the Vault window, to switch each entry on again
    // lane lg-remote-hardening (主开发's verdict of 2026-11-18): an item whose row DECLARES the dialog it opens (foryou-actions
    // opensOf — a machine whose ssh host key changed) opens THAT machine's Host key… dialog; its 'machines' key alone would land
    // on Manage Agents, which has no host-key control
    { const op = opensOf(item); if (op && op.dialog === 'host-key-dialog') { close(); app.sidebar?._showHostKeyDialog?.({ id: op.hostId, name: op.name }); return; } }
    // lane device-upgrade-stuck: a machine-level item (a device agent whose update failed) lands on the machines in Remote
    if (key === 'machines') { close(); app.sidebar?.toggle?.(true); app.sidebar?._railShow?.('mounts'); return; }
    // row B-1c52: a terminal that a start of the hub has not read yet runs under another name in the list: its own window, which waits there till it is read, never another row of its conversation (that one says
    // «outside VibeSpace», or resumes it)
    const own = item?.action && onScreen(item) ? String(item.action.sessionId) : '', unread = own && !sessionFor(`webui:${own}`) ? (app.sidebar?._allSessions || []).find((x) => x.standsFor === own) : null;
    if (item?.action && onScreen(item) && sessionFor(`webui:${item.action.sessionId}`)) key = `webui:${item.action.sessionId}`;   // row B-1c52: that very terminal (a fork's conversation is its source's until its first word)
    const s = unread ? { ...unread, webuiId: own, webuiName: item.sessionName || unread.webuiName, webuiMode: 'terminal' } : sessionFor(key);
    if (!s) { showToast(t('Session not found in the list yet — try from the sidebar'), { type: 'error' }); return; }
    close();
    const w = windowRowOf(app, s);   // row B-8c35: …or the row whose window it runs in
    if (w.webuiId) {
      // goToWindow only works when a window is OPEN for it — a live session
      // whose window was closed needs a re-attach instead of a silent no-op.
      const hasWindow = [...app.sessions.values()].some((term) => term.sessionId === w.webuiId);
      if (item?.action && onScreen(item)) app.landOnTerminal?.(w.webuiId, item.action.call);   // row B-1c52: its cards would cover what is asked (`call`: the very ask, in a conversation of the third mode). Before the window is gone to: the face on show gets the keys
      if (hasWindow) app.goToWindow(w.webuiId);
      else app.attachSession(w.webuiId, w.webuiName || displayName(w), w.cwd, { mode: w.webuiMode, ...openedAs(w) });
      // A HELPER's ask (lane S1): land ON the card that waits, not just in its conversation.
      // A window opened just now learns its asks from the attach — retried for a few seconds.
      if ((item?.action?.type === 'helper-ask' || item?.action?.type === 'main-ask') && item.action.requestId) { // lane parked-ask-inbox: a conversation's own ask too
        const rid = item.action.requestId;
        let n = 0;
        const tryJump = () => {
          const view = [...app.sessions.values()].find((v) => v && v.sessionId === w.webuiId && typeof v.jumpToPendingAsk === 'function');
          if (view && (view._pendingAsks || []).some((a) => String(a.requestId) === String(rid))) { view.jumpToPendingAsk(rid).catch(() => {}); return; }
          if (++n < 20) setTimeout(tryJump, 250);
        };
        setTimeout(tryJump, 50);
      } else if (item?.action && onScreen(item)) { /* row B-1c52: filed by no record of the conversation: its terminal is where it is answered */ } else landOnFiling(item); // lane needs-card-tail (R5): every other item lands at the record that filed it
    } else if (s.status === 'tmux') app.attachTmuxSession(s.tmuxTarget, displayName(s), s.cwd);
    else if (s.status === 'stopped') { app.resumeSession(s.sessionId, s.cwd, displayName(s), { backend: s.backend, hostId: s.hostId || s.host || undefined }); landOnFiling(item); }
    else showToast(t('This session is running outside VibeSpace'), { type: 'error' });
  };
  // ── WHAT AN ITEM SHOWS (lane foryou-attachments, owner 2026-10-09 "经常 agent 会让我 review 一个产物/文件/网页，我却没法
  // 轻易从 inbox 里打开") — its --artifact chips and the paths / links in its words; ONE verb each for the tray and the window ──
  /** A chip: the open-time re-check (a file / design / page gone since the ask ⇒ a toast that SAYS so, never silent), then
   *  THE ONE artifact open door (artifacts-window.js openArtifactRow — the asking conversation's chat view when this client
   *  shows it, else the row's own facts: a file in its viewer on its host, a design in the Design window, a page by /p/). */
  const openArtifact = async (item, k) => {
    const a = item && Array.isArray(item.artifacts) ? item.artifacts[k] : null;
    const row = askArtifactRow(a);
    if (!row) return false;
    const pr = askArtifactProbe(a);
    let gone = false;
    try {
      const r = await fetch(pr.url, { method: pr.method });
      // B-23e5 (a): a storage that did not answer is said as such — never «is gone» (the For-you open itself stays unmarked: its own row)
      if (r.status === 503) { showToast(t('{name}: its folder did not answer — try again in a moment', { name: row.name }), { type: 'error', history: { m: t('The folder of an attachment did not answer'), ref: { kind: 'todo', id: item.id } } }); return false; }
      const j = pr.method === 'GET' ? await r.json().catch(() => null) : null;
      gone = !r.ok || !!(j && (j.error || (row.kind !== 'design' && j.isDirectory)));
    } catch { gone = false; } // unreachable server: the door says what it can
    if (gone) { showToast(row.kind === 'page' ? t('{name} is no longer published', { name: row.name }) : t('{name} is gone — nothing at {path} any more', { name: row.name, path: row.path }), { type: 'error', history: { m: t('An attachment is gone'), ref: { kind: 'todo', id: item.id } } }); return false; } // the history keeps the head + a ref, never the item's words
    const s = sessionFor(item.sessionKey);
    const { openArtifactRow } = await import('./artifacts-window.js');
    openArtifactRow(app, (s && s.webuiId) || '', row);
    return true;
  };
  /** A link in the words (src/lib/foryou-links.js): a URL / mail address / page per the chat's link convention (a new
   *  tab); a path probed on the ASKER's host against its cwd (the chat's candidates) — a folder opens the explorer there,
   *  nothing found ⇒ a toast that says so. */
  const openLink = async (item, kind, ref, at = {}) => {   // `at` = the press's point (an ENDED conversation's two-item menu opens there)
    if (pressOwnCard(ref, at)) return true;   // r12613 B: THIS hub's own card address — its item in place (or the card page, as before)
    const tg = linkTarget(kind, ref, { cwd: (item && item.cwd) || '', host: (item && item.hostId) || '' });
    if (!tg) return false;
    if (tg.open === 'url' || tg.open === 'mail') { window.open(tg.href, '_blank', 'noopener'); return true; }
    if (tg.open === 'page') { window.open(new URL(tg.path, location.origin).href, '_blank', 'noopener'); return true; }
    if (tg.open === 'setting') { app.openSettingAt?.(tg.key); return true; }   // lane setting-doors pick 1: THE door — Settings on that row; it opens, never writes
    if (tg.open === 'conversation' || tg.open === 'desktop' || tg.open === 'team') { pressInternalLink(tg.open, tg.key || tg.id || tg.ref, at); return true; }   // lane login-request-card piece 1: the page's door — it only navigates
    const host = tg.host || undefined;
    for (const c of tg.cands) {
      const info = await fetchJson(`/api/file/info?path=${encodeURIComponent(c)}${host ? '&host=' + encodeURIComponent(host) : ''}`);
      if (info && /^storage_/.test(String(info.code || ''))) { showToast(t('{name}: its folder did not answer — try again in a moment', { name: String(ref) }), { type: 'error', history: { m: t('The folder of a link in an item did not answer'), ref: { kind: 'todo', id: item && item.id } } }); return false; }   // B-23e5 (a): never «Not found» for a storage that did not answer; the history keeps the head + a ref (r2960)
      if (!info || info.error) continue;
      if (info.isDirectory) app.openFileExplorer?.(c, { host });
      else app.openFile?.(c, c.split('/').pop(), { host, ...(tg.line ? { line: tg.line } : {}) });
      return true;
    }
    showToast(t('Not found: {path}', { path: String(ref) }), { type: 'error', history: { m: t('A link in an item was not found'), ref: { kind: 'todo', id: item && item.id } } });
    return false;
  };
  // r10866 (主开发, lane card-door-in-chat — A PRESS SAYS WHAT IT SAW): every press that ends, answers or acts on an item carries
  // `shown` — the digest of the copy its row DREW (the snapshot's `rowShown`, kept on the row at its paint; never read again at the
  // press). A door that finds the item moved refuses `changed_since_shown` with nothing changed, sent or applied: the row says ONE
  // line in its own note place (movedOf) until its next press — no toast, no dialog — and the page reads the list again at once.
  const moved = new Map();   // item id → when its last press here was refused as moved
  const batchMoved = new Map();   // a batch's head (a band, the notices head) → how many ids it left as they are
  const movedWords0 = () => t('This changed since you looked — nothing was done; read it again');   // the row's one line (its words, said once)
  // device-update unit 3 — THE OWNER's FORM A (主开发 r14914 (4)): «Try once more» REFUSED says its sentence on the item's OWN line (the
  // moved line's place: one line, no toast) until its next press; a try that started says nothing here (its end is the item's own words)
  const pressSaid = new Map();   // item id → { code: the press door's refusal code, sig: the item's words when it was said }
  // round 396 S3: the refusal's line is CLEARED once its item is re-worded (a later try's end, its stopped form) or gone — never a stale
  // «not connected» under fresh words (read at each snapshot the page applies)
  const wordsSig = (i) => { if (!i) return null; const s = `${i.text || ''}\n${JSON.stringify(i.i18n || null)}`; let h = 5381; for (let k = 0; k < s.length; k++) h = ((h * 33) ^ s.charCodeAt(k)) | 0; return `${s.length}:${h}`; };   // a HASH of the words (never the words: test-record-clear-census H3 / H4)
  const pressStale = () => { for (const [id, p] of pressSaid) if (wordsSig(byId(id)) !== p.sig) pressSaid.delete(id); };
  const movedWords = (id) => (id != null && pressSaid.has(id) ? t(AGENT_UPDATE_PRESS_WORDS[pressSaid.get(id).code] || AGENT_UPDATE_PRESS_WORDS.failed) : movedWords0());
  const pressed = (id) => { const a = moved.delete(id), b = pressSaid.delete(id); if (a || b) emit('todos', todos); };
  const refusedMoved = (ids) => {
    for (const id of [].concat(ids)) moved.set(id, Date.now());
    const g0 = gen;   // the list read again: a page that slept, a tab not yet repainted, draws the item as it stands
    fetchJson('/api/user-todos').then((d) => { if (gen === g0 && d?.todos) setTodos(d.todos); else emit('todos', todos); });
  };
  // 主开发 r10911 — A PRESS THAT WAITS FOR ITS ANSWER SHOWS THAT IT WAITS: the presses in flight (`${id}|${control}`), drawn working at
  // every paint of every surface (user-todos-row.js paintWorking); a second press of the same control does nothing; the state ends
  // when the press's own promise settles — its answer, a refusal or the link's loss — never on a clock of the page's own
  const working = new Set();
  const workingWords = () => t('Working…');
  const isWorking = (id, key) => working.has(`${id}|${key}`);
  const paintWorkingNow = (id) => { try { for (const r of document.querySelectorAll(`[data-id="${CSS.escape(String(id))}"]`)) paintWorking(r, id, isWorking, workingWords()); } catch { } };
  const trackWorking = (id, key, p) => { const k = `${id}|${key}`; working.add(k); paintWorkingNow(id); return Promise.resolve(p).finally(() => { working.delete(k); paintWorkingNow(id); }); };
  /** What a paint draws of `ids` NOW ({id: digest}) — a batch's head keeps it beside the ids it chose at the same paint. */
  const drawnShownOf = (ids) => { const o = {}; for (const id of ids || []) { const it = byId(id); if (it && it.rowShown) o[id] = it.rowShown; } return o; };
  /** ✓ / ✕ / ↺ → POST /api/user-todos/:id {status, shown}. Resolves the item as the hub left it (truthy) on success; false when
   *  refused (a moved item: its row's line; any other refusal: a toast). */
  const setStatus = async (id, status, { shown = null, quiet = false } = {}) => {   // r11006 R1: `quiet` = a read nobody pressed (the sight-read): no line on a refusal
    // 主开发 r11067 — QUIET MEANS QUIET: a read nobody pressed says nothing on ANY failure (no line, no toast — T4), and it never clears
    // the «this changed» line the person's OWN refused press drew on that item (T6: only a press of the person's ends that line)
    if (!quiet) pressed(id);
    // fetchJson never throws (returns null / the parsed {error} body) — check
    // the success flag or the failure is a silent no-op.
    const r = await fetchJson(`/api/user-todos/${encodeURIComponent(id)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(shown ? { status, shown } : { status }) });
    if (r && r.code === 'changed_since_shown') { refusedMoved(quiet ? [] : id); return false; }   // r10866: nothing changed — said on the row (r11006 R1: never for a press nobody made; the list read again)
    if (r && r.code === 'todos-not-on-disk') { if (!quiet) sayTodosNotSaved(r); return true; }   // B-0248: the change stands; its write is not on disk yet — said, never «could not»
    if (r && r.code === 'ask_saving') { if (!quiet) showToast(t('The permission is being saved…')); return false; }   // B-574d: its card closes by itself
    if (!r || !r.success) { if (!quiet) showToast(t('Could not update the item') + (r?.error ? `: ${r.error}` : ''), { type: 'error' }); return false; }   // r11067 T4: never a toast of a read nobody pressed
    return r.item || true;
  };
  /** Does `jump` open the item's own DOOR (a job's form, a plugin's sheet, Manage Agents, a channel, the Outbox, the vault) rather than its
   *  conversation? (jump's own early returns, in its order) — a tray row's body tap still opens a door; only a jump to the
   *  conversation became «open the row in place» (lane foryou-honest P3-8). */
  const isDoor = (key, item) => !!((item?.jobId && !namesConversation(item)) || item?.open?.kind === 'plugin-settings' || key === 'jobs' || key === 'accounts' || key === 'machines'
    || (['open-channel', 'channel-access-request'].includes(item?.action?.type) && item.action.adapterId && item.action.convId) || !!rowDoorOf(item)
    || ['vault-unlock', 'vault-use-failed', 'vault-rotate', 'vault-policy-approved', 'vault-store-refused', 'vault-grant-stale'].includes(item?.action?.type));
  /** ✓ / ✕ ON AN ITEM (lane foryou-honest, the stress evaluation's P3-2: one press decided it — no toast, the ↺ two screens
   *  away): the status POST, then ONE toast with Undo for 6 s — the ↺ road (status open) on the same item. */
  const resolveOne = async (id, status, { shown = null } = {}) => {   // r10866: `shown` = what the pressed row drew
    const wait = onScreen(byId(id)); // row B-1c52: one wait is told once, so this one does not come back
    const hide = isPointer(byId(id)); // lane wake-approve-card r3: A POINTER HIDES — said as such, no Undo (it comes back by itself while it is open)
    const ok = await setStatus(id, status, { shown });
    if (ok && wait) { showToast(t('Hidden: VibeSpace does not remind you of this wait again'), { duration: 6000 }); return ok; }
    const says = ok && hide ? hidWordsOf(byId(id)) : null; if (says) { showToast(t(says.key, says.params), { duration: 6000 }); return ok; }   // .468: one that does not come back by itself says where its question stands
    if (ok && hide) { showToast(t('Hidden — nothing was decided; it comes back while it is still open'), { duration: 6000 }); return ok; }
    // the Undo is a press too: it carries the item as THIS press left it — the item's own door read once at this press's answer, never
    // the list read at the Undo's own press
    const afterP = ok ? fetchJson(`/api/user-todos/${encodeURIComponent(id)}`).then((r) => (r && typeof r.rowShown === 'string' ? r.rowShown : null)) : null;
    if (ok) showToast(status === 'done' ? t('Marked done') : t('Dismissed'), { duration: 6000, actions: [{ label: t('Undo'), run: async () => setStatus(id, 'open', { shown: await afterP }) }] });
    return ok;
  };
  /** THE CHIPS OF AN ITEM (PURE askOptions over the words this device shows): the agent's options, else its detail's. */
  const optionsFor = (i) => askOptions(i, detailOf(i));
  /** r10866: a batch press left `n` moved ids as they are — ONE line on its head (batchMovedOf) until its next press; the list read again. */
  const noteBatchMoved = (head, n) => { batchMoved.set(head, n); refusedMoved([]); };
  /** «Mark all read» (lane inbox-fyi-mark-all) — THE notices' bulk verb (the window's notices tab, the popup's and the
   *  phone page's notices head): ONE POST for every id (PURE noticeReadAll chose them) ⇒ the store's ONE write + ONE
   *  broadcast, so every count drops in the same tick on every client; then a 5 s Undo toast that brings exactly the
   *  notices this press read back open (…/unread). A failure is said by name. Resolves the ids it read (null = refused). */
  const readNotices = async (ids, { shown = null, head = 'notices' } = {}) => {   // r10866: `shown` = {id: digest} its head's paint chose
    const list = Array.isArray(ids) ? ids.filter((x) => typeof x === 'string' && x) : [];
    if (!list.length) return [];
    if (batchMoved.delete(head)) emit('todos', todos);
    const post = (door, body) => fetchJson(`/api/user-todos/notices/${door}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const r0 = await post('read-all', shown ? { ids: list, shown } : { ids: list });
    const r = r0 && r0.code === 'todos-not-on-disk' ? { ...r0, ok: true } : r0;   // B-0248: read in memory, its write not on disk yet — said below, the Undo still offered
    if (r0 && r0.code === 'todos-not-on-disk') sayTodosNotSaved(r0);
    if (!r || !r.ok) { showToast(t('Could not update {n} items: {why}', { n: list.length, why: r && r.error ? r.error : t('server unreachable') }), { type: 'error' }); return null; }
    const read = Array.isArray(r.changed) ? r.changed : [];
    if (Array.isArray(r.moved) && r.moved.length) noteBatchMoved(head, r.moved.length);   // r10866: left as they are — said on the head
    if (read.length) {
      showToast(t('{n} notices marked read', { n: read.length }), { duration: 5000, actions: [{ label: t('Undo'), run: async () => {
        const u = await post('unread', r.shownAfter ? { ids: read, shown: r.shownAfter } : { ids: read });   // r10866: as THIS press left them
        if (u && u.code === 'todos-not-on-disk') { sayTodosNotSaved(u); return; }
        if (!u || !u.ok) showToast(t('Could not update {n} items: {why}', { n: read.length, why: u && u.error ? u.error : t('server unreachable') }), { type: 'error' });
      } }] });
    }
    return read;
  };
  /** A reply REOPENED its ended conversation (lane inbox-reply-dead-session): that conversation's window opens on THIS
   *  page — a window still showing it ended (a read-only / view-only one) is its ROW, re-opened as itself with the reopened session
   *  (lane phone-resume-keeps-layout r2: session-lifecycle _reopenWin / _attachInRow — same id, same place); a second one closes. */
  const openReopened = (r, at = null) => {   // B-c87d r671: `at` = the reply's start, read at its press (before the reply's wait)
    const c = (r && r.conversation) || {};
    let row = null;
    try { row = app._reopenRowOf(c, r.sessionId); } catch { }   // THE ROW LOOP, shared with the pages that follow a resume nobody pressed (session-lifecycle)
    const opts = { mode: 'chat', backend: c.backend || 'claude', backendSessionId: c.backendSessionId || undefined, hostId: c.hostId || undefined, openAt: at };
    try { if (row) app._attachInRow(row, r.sessionId, c.name || '', c.cwd || '', opts); else app.attachSession(r.sessionId, c.name || '', c.cwd || '', opts); }
    catch (e) { showToast(t('Could not open the conversation: {why}', { why: e.message }), { type: 'error' }); }
  };
  // THIS page's last refused send per item ({code, why}) — the box's note says it until the next send (never silent)
  const replyFailures = new Map();
  /** THE REPLY (design-user-inbox-reply D1): POST /api/user-todos/:id/reply —
   *  the typing path, quoted. Both outcomes reach the user as a toast; resolves
   *  true when the reply was sent (the caller then clears its box + draft). A
   *  reply to a conversation that ENDED reopens it (`reopened` — its window opens here). */
  const postReply = async (id, text, { sentToast = null, failWords = null, pictures: pics = null, shown = null, movedSaid = null } = {}) => {   // r10866: `shown` = the row's paint; `movedSaid` = what a press that already changed something says beside a moved refusal   // `failWords(why)` (lane setting-doors pick 2): a press that changed something says it beside the failure   // `sentToast` (lane controls-that-lie): a grant's own words replace «Reply sent»; `pictures` (B-51dd): the box's pictures ride the reply
    // fetchJson never throws — a null (network) or an {error, code} body is a
    // FAILURE the user must see (no silent failures); the box keeps its text (and its pictures)
    const images = Array.isArray(pics) && pics.length ? pics.map((p) => ({ mediaType: p.mediaType, base64: p.base64, name: p.name })) : null;
    const at = app._openStartNow?.();   // B-c87d r671: a reopen's start is THIS press, read before the reply's network wait
    pressed(id);
    const r = await fetchJson(`/api/user-todos/${encodeURIComponent(id)}/reply`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, ...(images ? { images } : {}), ...(shown ? { shown } : {}) }) });
    if (r && r.ok) {
      replyFailures.delete(id); drafts.delete(id); if (images) dropSentPictures(pictures, id, pics);
      if (r.reopened) { showToast(t('Reopened the conversation and sent your reply')); openReopened(r, at); }
      else showToast(sentToast || t('Reply sent'));
      if (r.written === false) sayTodosNotSaved(r);   // B-0248: the reply went; the item's resolve is not on disk yet
      return true;
    }
    // a refused picture is worded with the limits the route judged it by (its `picture.limits`: THAT harness's numbers); a reply the
    // just-reopened conversation cannot take yet carries its words as a key (`words`) — said in the page's language (batch 20 cure)
    // B-3dc8 r6502 (g): the route could not place the failure (the send was called; its fate unknown) — never «could not reply», which
    // invites a second send: the app's own words, look at the conversation first; the box keeps the text
    // r6552 (8): the caller's own failure words carry it (a press that changed something says so), and the box's note keeps it after the toast
    // r10866: nothing was sent — the row says so in its own place (the box keeps the text); a press that already changed something
    // (a setting, a grant) says that too, by its own words
    if (r && r.code === 'changed_since_shown') { refusedMoved(id); const said = movedSaid || failWords; if (said) showToast(said(movedWords()), { type: 'warn', duration: 12000 }); return false; }
    if (r && r.mayHaveSent) { const may = t('It may have been sent — look at the conversation before sending again.'); replyFailures.set(id, { code: 'may_have_sent', why: may }); showToast(failWords ? failWords(may, { mayHaveSent: true }) : may, { type: 'warn', duration: 12000 }); return false; }
    const why = r && r.code === 'bad_image' && r.picture ? pictureRefusalText([r.picture], t) : r && r.words && r.words.key ? t(r.words.key, r.words.params || {}) : r && r.i18n && r.i18n.key ? t(r.i18n.key, i18nParams(r.i18n)) : r && r.error ? t(r.error) : t('server unreachable');   // B-a5a4 follow-up r2: a refusal naming an account (its i18n); batch 20's: a picture by its harness's numbers, a reopen's words
    replyFailures.set(id, { code: (r && r.code) || 'unreachable', why });
    if (r && r.reopened && r.sessionId) openReopened(r, at); // reopened, but the reply did not go: the conversation is open — show it
    showToast(r && r.code === 'resume_failed' ? t('Could not reopen the conversation: {why}', { why }) : failWords ? failWords(why) : t('Could not reply: {why}', { why }), { type: 'error' });
    return false;
  };
  /** "CLEAR CONTENT…" (2026-09-28): THE verb both surfaces offer on an item's menu —
   *  the ONE confirm dialog (its time + first words), then POST /api/records/clear;
   *  the store's broadcast repaints every client. Resolves true when it cleared. */
  const clearContent = async (id) => {
    const it = byId(id);
    if (!it || isCleared(it)) return false;
    const r = await clearRecords([{ kind: 'todo', id: it.id, at: it.createdAt, words: wordsOf(it) }]);
    return !!(r && r.ok && r.cleared);
  };
  /** The item's context-menu rows (the popup's and the window's): today only Clear content…. */
  const menuFor = (id) => { const it = byId(id); return it && !isCleared(it) ? [{ label: t('Clear content…'), action: () => { clearContent(id); } }] : []; };
  /** AN ASK THAT NAMES A GRANT, PERFORMED (lane controls-that-lie, naive study round 4 R1 — «Granted access» only typed two
   *  words): «Who can use it» gains the asking conversation by the owner's own press (PATCH {asked}: the keeper's `letAsker`,
   *  which writes that one line and asks what the press would give) — and ONLY THEN the agent is answered on the
   *  reply road (the item resolves `by your reply`, the words in it are `grantReplyText`'s). A refusal is said by name and
   *  the item stays open; nothing is typed to the agent before the grant landed. Resolves true when both ran.
   *  主开发 r10869 (A PRESS SAYS WHAT IT SAW — the heaviest allowing press): THE ORDER TURNED — the item's own door is asked FIRST
   *  with what the row drew (GET /api/user-todos/:id?shown=, judged, nothing written); only on its yes the profile write, then
   *  the closing reply on the same drawn copy. A moved item: nothing written, its row redrawn with the one line. */
  /** row B-5418: what a press said of the place its card drew was not so any more, or could not be read: nothing was given → its words | null (another refusal) */
  const placeWhy = (r) => (r && PLACE_SAYS[r.code] ? t(PLACE_SAYS[r.code]) : null);
  /** …and who has it, once it was given → its words | null (no team: the door's own) */
  const placeDone = (rec, answer, extra) => { const w = doneOf(rec, answer, !!(extra && extra.alone)); return w ? t(w.key, w.params) : null; };
  /** …and why nothing was given: the toast, in the page's own words where it knows the code */
  const grantRefused = (r, label) => {
    const err = (w, duration = 9000) => [w, { type: 'error', duration }], code = (r && r.code) || '', own = placeWhy(r) || notLetInWords(r, label, t) || whoRefusalWords(code === 'groups_unreadable' ? { code: 'TASK_GROUPS_UNREAD' } : r, t); if (own) return err(own);
    // 主开发 r7853 (5): a kept linked VibeSpace's row whose link no longer stands — to the dialog, to untick it (never dropped here)
    if (keptLinkRefused(r)) return err(t('{label} still lists a linked VibeSpace that is not linked now — open the Agent browser panel → {label} → Who can use it, untick it, then press again', { label }), 12000);
    return err(t('Could not change who can use it') + ' — ' + (wayWords(code, t) || (code === 'store_unread' ? t('the list could not be read; open the Agent browser panel → {label} → Who can use it', { label }) : (r && r.error) || t('server unreachable'))));
  };
  const grantBrowser = async (rec, { itemShown = null, alone = false } = {}) => {
    const pid = String(rec.action.profileId || ''), label = String(rec.action.label || pid);
    pressed(rec.id);
    if (itemShown) {
      const chk = await fetchJson(`/api/user-todos/${encodeURIComponent(rec.id)}?shown=${encodeURIComponent(itemShown)}`);
      if (chk && chk.holds === false) { refusedMoved(rec.id); return false; }
      if (!chk || chk.holds !== true) { showToast(t('Could not change who can use it') + ' — ' + ((chk && chk.error && t(chk.error)) || t('server unreachable')), { type: 'error', duration: 9000 }); return false; }   // not judged: nothing written
    }
    const live = sessionFor(rec.sessionKey);
    const sid = live && live.webuiId ? String(live.webuiId) : '';
    if (!sid) { showToast(t('The conversation that asked is not running — open it, then press again'), { type: 'error', duration: 9000 }); return false; }
    // the hub puts whoever asked on the list (one of a team: its place there, or this one alone), and nobody else's line: no list of this page's own goes there. What the paired computer that it goes out by says is asked there too, before anything is written
    const plan = await fetchJson(`/api/browser/profiles/${encodeURIComponent(pid)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ asked: sid, ...saidWith(rec, 'grant', alone) }) });
    if (!plan || plan.error) { showToast(...grantRefused(plan, label)); return false; }
    return postReply(rec.id, grantReplyText({ label, profileId: pid, already: !!plan.already }), {
      shown: itemShown,   // r10866: the closing reply judged on the same drawn copy
      movedSaid: (why) => t('{label}: this conversation may use it now — but the agent could not be told: {why}', { label, why }),   // r10866: the grant DID land: said with it
      sentToast: (plan.already ? t('{label} was already open to this conversation — the agent was told', { label }) : placeDone(rec, 'grant', { alone }) || t('{label}: this conversation may use it now — the agent was told', { label })) + (plan.waits ? ' · ' + t('not until this copy’s own conversation is known') : ''),
    });
  };
  /** lane setting-doors pick 2 — A PROPOSED CHANGE, TAKEN IN ONE PRESS: the owner's page POSTs the change the item carries (its key,
   *  value and «until» — the hub built them from the schema; never re-typed) with the value the card SHOWED as now (`shown`, the
   *  button's own, else the card's reading now); the hub judges it again and makes it ONE act (src/server/setting-holds.js press:
   *  the hold on disk before the value). 409 moved ⇒ said, the card redrawn on the hub's present value — nothing is pressed again
   *  by itself; any other refusal ⇒ the hub's words, the item stays open; 200 ⇒ the agent is answered on the reply road with what
   *  was done (the item resolves «by your reply»). A press of the owner's page (fetchJson from the page — its own marks, never a
   *  bearer). Resolves true when both ran. */
  const pressSetting = async (rec, { shown, itemShown = null } = {}) => {   // r10866: `itemShown` = what the row drew of the item — judged BEFORE the value
    const card = settingCardOf(rec, t);
    if (!card) return false;
    const num = (v) => (v === null || v === undefined || v === '' || typeof v === 'boolean' ? NaN : Number(v));   // ask-setting's NUM: an absent field is NO number (Number(null) is 0)
    const a = rec.action, key = card.key;
    const showed = Number.isFinite(num(shown)) ? num(shown) : card.now;
    const body = { key, value: card.value, shown: showed, ...(Number.isFinite(num(a.untilRel)) ? { untilRel: num(a.untilRel) } : Number.isFinite(num(a.untilAt)) ? { untilAt: num(a.untilAt) } : {}), ...(itemShown ? { item: rec.id, itemShown } : {}) };
    pressed(rec.id);
    const r = await fetchJson('/api/setting-holds/press', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r && r.code === 'changed_since_shown') { refusedMoved(rec.id); return false; }   // r10866: nothing applied — said on the row
    if (!(r && r.ok)) {
      if (r && !r.presentNone && Number.isFinite(num(r.present))) noteSettingPresent(key, num(r.present));   // the card follows the hub's present value — never a 0 the hub said for a row holding no number (B-0a33, owed 08:03Z: the card keeps «none»)
      if (r && r.code === 'moved') { showToast(t('It changed meanwhile — look again'), { type: 'warn', duration: 9000 }); return false; }   // B-7a51: a refused press — the person's failed act never yields
      // worded BY ITS CODE in the page's language (the check's words-6: never the hub's English sentence inside zh / ja)
      const said = {
        same: () => t('It is already {value} — nothing to change', { value: r.presentNone ? t('none') : num(r.present) }),   // cure 2: «none» over a blank, never 0
        passed: () => t('That moment ({time}) has passed — change it on the row', { time: Number.isFinite(num(a.untilAt)) ? untilClock(num(a.untilAt), t) : '' }),
        'raise-needs-until': () => t('A raise needs its «until» — change it on the row'),
        'raise-over-hold': () => t('{value} would stay above {back}, the value before the hold — a raise needs its «until»; change it on the row', { value: card.value, back: r.lastingNone ? t('none') : num(r.lasting) }),
        'not-durable': () => t('the hold could not be written to disk, so nothing changed'),
        setting_holds_unread: () => t('the record of raised ceilings could not be read — no timed raise is taken until it reads; you can still lower a ceiling on its row'),   // r3004: the holds' file is held — no timed raise is taken until it reads (r3095: and a lower on the row still is)
        setting_holds_starting: () => t('VibeSpace has just started and nothing was changed — press again in a moment'),   // r15120: the start's read of that file has not answered yet
        'write-failed': () => t('the setting could not be written, so nothing changed'),
        spend_row_owner_only: () => t('only your own page can change it — nothing changed'),
      };
      const why = !r ? t('server unreachable') : said[r.code] ? said[r.code]() : t('this change cannot be pressed here — change it on the row');
      showToast(t('Could not change it: {why}', { why }) + ` — vibespace://settings/${key}`, { type: 'error', duration: 9000 });   // the row's door (a toast draws the link as one)
      return false;
    }
    const value = num(r.value), untilAt = Number.isFinite(num(r.untilAt)) ? num(r.untilAt) : null;
    const noBack = r.before != null && !(Number.isFinite(num(r.before)) && num(r.before) >= 0);   // B-0a33 cure: back to a row holding no number — «none», never the default
    const back = noBack ? t('none') : Number.isFinite(num(r.before)) ? num(r.before) : PROPOSABLE[key] ? PROPOSABLE[key].def : null;   // `before` null = the row's default
    // the agent's words (the reply road — plain English, like a grant's): what the row holds now and, when timed, the moment (the
    // owner's clock, and the instant itself) and what it returns to by itself
    const text = untilAt != null
      ? `${value > showed ? 'Set' : 'Lowered'} ${key} to ${value} until ${clockOf(untilAt)} (then ${noBack ? 'none — no number, every turn nobody typed refused' : back}; ${new Date(untilAt).toISOString().slice(0, 16)}Z)`
      : `${value > showed ? 'Set' : 'Lowered'} ${key} to ${value}`;
    return postReply(rec.id, text, {
      shown: itemShown,   // r10866: the closing reply judged on the same drawn copy
      sentToast: untilAt != null ? t('{label}: {value} until {time}, then {back} — the agent was told', { label: card.label, value, time: untilClock(untilAt, t), back })
        : t('{label}: {value} from now on — the agent was told', { label: card.label, value }),
      // the row DID change: a reply that failed says both (the check's words-8), never a plain failure
      // B-3dc8 r6597 S7: a reply whose fate is unknown is said as such — never «could not be told» beside «may have been sent»
      failWords: (why, o) => (o && o.mayHaveSent ? (untilAt != null ? t('{label}: changed to {value} until {time} — the agent may have been told: look at the conversation before telling it again.', { label: card.label, value, time: untilClock(untilAt, t) })
        : t('{label}: changed to {value} — the agent may have been told: look at the conversation before telling it again.', { label: card.label, value }))
        : untilAt != null ? t('{label}: changed to {value} until {time} — but the agent could not be told: {why}', { label: card.label, value, time: untilClock(untilAt, t), why })
        : t('{label}: changed to {value} — but the agent could not be told: {why}', { label: card.label, value, why })),
    });
  };
  /** lane login-request-card (piece 3b) — THE PROPOSAL CARD's press: the ticked rows (`terminate`, keys) to the person's door, which
   *  judges each row again (a row that started something since the drawing is NOT ended and comes back with what changed; one that
   *  ended meanwhile is said). An empty list = «Keep all». The proposer hears the answer at its next turn (the hub's stash — free). */
  const pressProposal = async (rec, { terminate = [], wakeTicks = [], grant = null, drawn = null } = {}) => {
    // the press carries THE drawing it answers (law 4): a card that changed since is redrawn by the hub, never acted on
    const r = await fetchJson(`/api/end-proposals/${encodeURIComponent(rec.id)}/answer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(grant ? { drawn, grant } : { drawn, terminate, wakeTicks }) });
    if (r && r.code === 'card_changed') { showToast(t('This card changed since you looked at it — read it again, then press')); return false; }
    if (r && r.code === 'answering') { showToast(t('This card is being answered on another page')); return false; }
    // EVERYTHING the press did, once, with the true reason (law 5) — what landed is said even when something was refused
    const said = pressWords(r).map((w) => t(w.key, w.params));
    if (!(r && (r.ok || said.length))) { showToast(t('Could not answer the proposal: {why}', { why: (r && (r.why || r.error)) || t('server unreachable') }), { type: 'error', duration: 9000 }); return false; }
    const tail = r.told === false ? t('The agent could not be told — tell it in chat.') : t('The agent will read it at its next turn.');
    showToast(`${said.join(' · ')}. ${tail}`, { duration: r.ok ? 6000 : 9000, ...(r.ok ? {} : { type: 'error' }) });
    return !r.open;
  };
  /** A PRODUCER'S ACTION (design-reset-credits p2): the client maps the item's
   *  `action.type` to a verb it owns. Today: the reset-credit confirm dialog. */
  const runAction = async (rec, answer = null, extra = {}) => {   // `extra.reach` (lane key-instance-scope): an automation card's picked reach
    if (rec && rec.action && rec.action.type === 'browser-grant') return grantBrowser(rec, extra);   // r10869: `extra.itemShown` = the row's paint
    if (rec && isSettingChange(rec.action)) return pressSetting(rec, extra);   // lane setting-doors pick 2: the change an ask proposes, in ONE press (`extra.shown` = the value the pressed button drew)
    if (rec && isProposal(rec.action)) return pressProposal(rec, extra);   // lane login-request-card (piece 3b): the person's own Terminate over the ticked rows / «Keep all» / the wake ticks
    if (rec && rec.action && rec.action.type === 'browser-takeover') {
      // lane browser-takeover-queue: ONE record — the item IS the request: its live view, the input side offered (the view's
      // Take over; the agent's words in its bar); the request as the app's queue holds it (else the item's own facts)
      const req = (app._browserTakeovers || []).find((r) => r && r.id === rec.action.requestId) || { id: rec.action.requestId, browserKey: rec.action.browserKey, profileId: rec.action.profileId || null, sessionId: null };
      return !!openTakeover(app, req, { take: false });
    }
    if (rec && rec.action && rec.action.type === 'channel-reauth') {
      // lane channel-names-readable: the account's sign-in lacks a permission — ITS Re-authorize dialog (the channels
      // engine resolves the item once the permission works)
      const d = await fetchJson('/api/channels?scope=accounts');
      const acct = d && !d.error ? (d.adapters || []).find((x) => x.id === rec.action.adapterId) : null;
      if (!acct) { showToast((d && d.error) || t('That account is gone'), { type: 'error' }); return false; }
      showReauthAccountDialog(app, acct, { kinds: d.kinds || [] });
      return true;
    }
    if (rec && rec.action && rec.action.type === 'desktop-app-notify') {
      // lane app-display-notify-sink: an app's notification that needed the person — its window, raised; the hub resolves the item
      const appId = String(rec.action.appId || '');
      app.openDesktopApp(appId);
      const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(appId)}/notifications/seen`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      return !!(r && r.ok);
    }
    if (rec && rec.action && rec.action.type === 'browser-restart') {
      // lane browser-unresponsive: a HUNG browser's ONE way out — THE user's Restart (cookie route; the keeper's recovery
      // tells every conversation on it and resolves this item)
      const r = startSaid(await fetchJson(`/api/browser/profiles/${encodeURIComponent(rec.action.profileId)}/restart`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), t);
      if (r && r.browser) { showToast(t('Restarted {label}', { label: String(r.browser.label || rec.action.profileId) })); return true; }
      if (r && PROXY_REFUSALS.includes(r.code)) { sayProxyRefusal(r, t('Could not restart the browser')); return false; }   // B-7aef: its press, never the card's path
      showToast((r && r.error && restartRefusalWords(r, { label: String((((app._browserProfiles && app._browserProfiles.profiles) || []).find((x) => x && x.id === rec.action.profileId) || {}).label || ''), human: humanRefusalText }, t)) || (r && r.error) || t('Could not restart the browser'), { type: 'error' });
      return false;
    }
    // A «CHECK AGAIN» ROW THAT DECLARES ITS DOOR (lane cli-self-measure, ruling R6 — the held Claude Code's: the hub runs its own
    // check once more NOW, whatever the pacing; cookie route, attended): the registry row names the route and the words, so the
    // model reads the row and never branches on its type; the item resolves itself while it runs and comes back only on a FAIL
    const checkRow = rec && rec.action ? FORYOU_ROW_OF[rec.action.type] : null;
    if (checkRow && typeof checkRow.checkRoute === 'string') {
      // B-5ce7: a route naming the item's own field ({mountId}) is filled from its action — a row for one thing among many
      const route = checkRow.checkRoute.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(String((rec.action && rec.action[k]) || '')));
      const r = await fetchJson(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const said = checkRow.checkSaid || {};
      // what the press did, said as it is (small 1): a check already running is NOT restarted — it says how long is left
      if (r && r.ok && r.already) { showToast(t(said.already, { n: String(Number(r.leftMin) || 1) })); return true; }
      // lane ui-needs-a-button pick 5: a check that is turned off — its toast opens the switch the row declares (checkOffSetting)
      if (r && r.ok) { showToast(t(r.state === 'pass' || r.state === 'fixture' ? said.done : r.state === 'checking' ? said.started : r.state === 'queued' && said.queued ? said.queued : r.state === 'off' ? said.off : said.none), r.state === 'off' && checkRow.checkOffSetting ? { action: settingsDoor(app, checkRow.checkOffSetting, { label: t('Turn on…') }) || undefined } : {}); return true; }
      showToast((r && r.code && String(checkRow.checkRoute).startsWith('/api/mounts/') && mountWords(r.code, r.params, { t, lang: resolveLang() })) || (r && r.error) || t(said.failed) + (r && r.code ? ` (${String(r.code).slice(0, 40)})` : ''), { type: 'error' });   // B-af94 (its read 2): a mount door's code in the reader's words — another door's code names its own thing (startsWith, never a regex literal: test-desktop-small's toast census reads an escaped slash before the closing one as a comment); B-e3fe follow-up cure (small 2): a route that answers only a code — the declared sentence first, the code after it
      return false;
    }
    if (rec && rec.action && rec.action.type === 'browser-floor-check') {
      // B-0b8c (lane browser-probe-transient): the browser-version notice's Check again — ONE probe now (cookie route); an
      // answer withdraws the item server-side, a miss is said and the item stays
      const r = await fetchJson('/api/browser/floor/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (r && r.floor && r.floor.state !== 'unknown') { showToast(t('The browser version reads again: {version}', { version: String(r.version || t('not installed')) })); return true; }
      showToast((r && r.error) || t('Still no answer: {why}', { why: String((r && r.lastProbe && r.lastProbe.why) || t('no answer')) }), { type: 'error' });
      return false;
    }
    // A ROW'S DECLARED BUTTON (foryou-actions buttonsOf — lane queued-is-not-woke's messages-waiting): 'jump' = the item's
    // conversation, its only door
    { const btn = rec && rec.action ? (buttonsOf(rec.action.type, rec.action) || []).find((b) => b.answer === answer) : null;
      if (btn && btn.door === 'jump') { jump(rec.sessionKey || null, rec); return true; }
      if (btn && btn.door === 'job-secrets') return answerJobSecrets(answer);
      if (btn && btn.door === 'team-go') {   // piece 3 of spending: a member that was put off goes on by the user's word (cookie route; an agent's bearer is refused)
        const r = await fetchJson(`/api/teams/${encodeURIComponent(String(rec.action.team || ''))}/hold`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hold: answer.slice(answer.indexOf(':') + 1), on: false }) });
        if (r && r.ok) { showToast(r.already ? t('{name} was not put off any more', btn.params) : t('{name} goes on now', btn.params)); return true; }
        showToast((r && r.error) || t('server unreachable'), { type: 'error' }); return false;
      }
      if (btn && btn.door === 'team-pay') {   // the money of a team for an account billed by use: more and where it went stand on the page of the team, and the item stays until it is given; «that is all» is the user's word (cookie route; an agent's bearer is refused): the team's is taken back, and one of it spends nothing any more, for with its own taken back alone it would go on with the team's
        const a = rec.action, team = String(a.team || ''), to = String(a.to || ''); if (answer !== 'enough') { app.openTeam?.(team, answer === 'more' ? { pay: to } : { spent: to }); return false; }
        const r = await fetchJson(`/api/teams/${encodeURIComponent(team)}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(to === 'team' ? { to, off: true } : { to, none: true }) });
        if (r && r.ok) return true; showToast((r && r.error) || t('server unreachable'), { type: 'error' }); return false;
      }
      if (btn && btn.door === 'hub-mark') {   // row B-456e U1: the person's word on this data folder (cookie route; an agent's bearer is refused)
        const r = await fetchJson('/api/browser/hub-doubt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer, hub: rec.action && typeof rec.action.hub === 'string' ? rec.action.hub : null }) });   // 主开发 r11479: the press names the doubt its row showed
        if (r && r.ok) { showToast(answer === 'move' ? t('This VibeSpace takes its browsers back') : t('This VibeSpace keeps its own mark')); return true; }
        // 主开发 r10879 (a): «not taken yet» says the true state — what is still read or written, nothing changed, asking again is safe
        const c = r && r.code;
        // 主开发 r11005 / r11015: «replaced» (said only once the newer answer is on disk) and «no question» are no failure — the answer that
        // counts stands, named as the disk holds it (or none stands); «not taken yet» speaks of this press's own answer, never «nothing changed»
        if (c === 'answer_replaced' || c === 'no_doubt') { showToast(c === 'answer_replaced' ? t('A newer answer replaced this one: that newer answer is written and is the one in force.') : r.answered === 'move' ? t('This question is already answered: «It moved here» is written and in force.') : r.answered === 'copy' ? t('This question is already answered: «It is a copy» is written and in force.') : t('There is no question standing about this data folder.')); return true; }
        showToast(c === 'answer_still_reading' ? t('Not taken yet: this answer is not written — this VibeSpace is still reading which of its browsers are its own. Asking again is safe.')
          : c === 'answer_not_written' ? (r.newer ? (r.refused ? t('Not taken yet: a newer answer was given after this one and is not written — the store refused its write. The store tries it again by itself; once it is written, the newer answer is the one in force.') : t('Not taken yet: a newer answer was given after this one and is not written yet — the storage is slow. Once it is written, the newer answer is the one in force.')) : (r.refused ? t('Not taken yet: this answer is not written — the store refused its write. The store tries it again by itself, and the answer comes into force once it is written; asking again is safe (a newer answer replaces it).') : t('Not taken yet: this answer is not written yet — the storage is slow. It comes into force by itself once it is written, and asking again is safe (a newer answer replaces it).')))
          : c === 'answer_not_taken' && r.partial ? (r.newer ? t('Not finished: a newer answer was given after this one, and its step into force did not finish ({what}). Part of it stands in this run; the next start completes it from what was written.', { what: String(r.what || '') }) : t('Not finished: its step into force did not finish ({what}). Part of it stands in this run; the next start completes it from what was written.', { what: String(r.what || '') }))   // 主开发 r11080
          : c === 'answer_not_taken' ? (r.newer ? t('Not taken: a newer answer was given after this one; it is written, but its step into force failed ({what}). It is not in force in this run; the next start completes it from what was written, or answer again.', { what: String(r.what || '') }) : t('Not taken: the answer is written, but its step into force failed ({what}). It is not in force in this run; the next start completes it from what was written, or answer again.', { what: String(r.what || '') }))   // 主开发 r11074 T2
          : c === 'question_unread' ? (r.unread === 'mark' ? t('Not taken: this data folder\'s own mark could not be read, so the question about it cannot be answered now. VibeSpace reads it again only when VibeSpace itself starts again (restart VibeSpace to read it now); the question stays open until then.') : t('Not taken: this data folder\'s old place could not be read yet, so the question about it cannot be answered now. VibeSpace reads it again only when VibeSpace itself starts again (restart VibeSpace to read it now); the question stays open until then.'))   // 主开发 r11074 T4: the item stays open
          : c === 'question_changed' ? t('Not taken: this question is not the one standing now — nothing was answered and nothing moved. Open For you again to see the question that stands.')
          : (r && r.error) || t('The answer was not taken'), { type: 'error' }); return false;
      }   // B-ef1b: the retired job-secrets notice's two buttons (move into the vault / delete the file)
      if (btn && btn.door === 'agent-update') {   // device-update unit 3 (form A): «Try once more» — ONE try now of this machine's agent update (the person's cookie door)
        const hostId = rec.action && typeof rec.action.hostId === 'string' ? rec.action.hostId : '';
        const r = await fetchJson(`/api/hosts/${encodeURIComponent(hostId)}/agent-update`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        if (r && r.ok) { if (pressSaid.delete(rec.id)) emit('todos', todos); return true; }   // the try runs: its end re-words the item, or it goes
        pressSaid.set(rec.id, { code: (r && typeof r.code === 'string' && r.code) || 'failed', sig: wordsSig(byId(rec.id) || rec) }); emit('todos', todos); return false;
      }
      if (btn && btn.door === 'relogin-answer') return answerRelogin(String(rec.action.accountId || ''), answer, { at: rec.action.askedAt, name: ((app._accounts && app._accounts.accounts) || []).find((a) => a.id === rec.action.accountId)?.name || '' });   // a held sign-in's answer, as on its row (relogin-ask.js); the hub closes the item
      if (btn && Object.hasOwn(DOOR_PRESS, btn.door)) return DOOR_PRESS[btn.door](app, rec.action, answer);
      if (btn && btn.door === 'terminal-move') return (await openTerminalMoveDialog(app, rec)) === 'moved';   // B-ca30 unit 2: Move now… (the confirm says first; the pressing page restarts it)
      if (btn && btn.door === 'connect') return !!(await app.openChannelConnect(String(rec.action.kind || ''), { flowId: typeof rec.action.flowId === 'string' ? rec.action.flowId : null }));   // B-8edd: the Connect dialog on the item's type, showing ITS sign-in
    }
    if (rec && rec.action && rec.action.type === 'exit-run-ask') {
      // lane-pairing ⑥: THE person's answer to an agent's command on a machine (cookie route; an agent's bearer is
      // refused human_only). The server resolves the item; a failure is said, never swallowed.
      const r = await fetchJson(`/api/exits/asks/${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer }) });
      if (r && r.ok) { showToast(r.state === 'allowed' ? t('allowed') : t('denied')); return true; }
      const code = r && r.code;
      const w = code === 'ask_settled' ? t('Already answered') : code === 'ask_expired' ? t('Too late — it was refused after 60 s') : code === 'ask_unknown' ? t('That request is gone')
        : code === 'ask_changed' ? t('The request changed after it was shown — nothing ran') : (r && r.error) || t('server unreachable'); // verify-r5 X1
      showToast(w, { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'hub-act-ask') {
      // lane hub-act-ask (design q-042 D4): THE person's answer to a hub act held on a cluster instance (cookie route; any
      // bearer is refused human_only) — once / always (the machine's Hub automation list → Always allow, every kind) / deny.
      // The server resolves the item; a failure is said, never swallowed.
      const r = await fetchJson(`/api/hub-acts/asks/${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer }) });
      if (r && r.ok) { showToast(r.state === 'always' ? t('Always allowed on {machine} — its Hub automation is Always allow now', { machine: String(r.machine || rec.action.machine || '') }) : r.state === 'allowed' ? t('allowed') : t('denied')); return true; }
      const code = r && r.code;
      showToast(code === 'ask_settled' ? t('Already answered') : code === 'ask_expired' ? t('Too late — it was refused after 60 s') : code === 'ask_unknown' ? t('That request is gone') : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'pool-cross-provider') {
      // q-053 P0b (decision ①): THE owner's answer to a pool's move to ANOTHER provider (cookie route; an agent's bearer is
      // refused) — once (this conversation, now) / always (the pool's crossProvider = allow) / deny. The engine re-judges
      // before anything moves and says what it found; the item is resolved server-side.
      const r = await fetchJson(`/api/accounts/pool-cross/asks/${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer }) });
      if (r && r.ok) {
        // B-ca30 (the owner's A, 主开发 r13566 (7), (8)): the restart this press started NOW, handed to THIS page — run here (attended: not counted)
        if (r.restart && Array.isArray(r.restart.affected)) oneAfterAnother(r.restart.affected, (sess) => app._poolColdRestart?.(sess, r.restart.poolId)).catch(() => { });   /* r13588 small 2: one after another */
        // (B-d578 F2 cure) the FALLBACK item answers how many it queued — the moves are made a few at a time, each judged again: the count, never «moved»
        if (rec.action.fallback && r.state !== 'denied') { const n = Number(r.queued) || 0, al = Number(r.already) || 0, under = al ? t('Already on the way: {n} — each conversation says in its own line where it went', { n: al }) : '', none = notMadeWords(r, t); /* (F2 cure 2, r3041 (a)) QUEUED, never «moving»: the hub says each move as it is made; one already on its way is told as that, never as queued (主开发 r16799) */ if (under && (n || r.state === 'always')) showToast(under, { type: 'info' }); if (none && (n || under || r.state === 'always')) showToast(none, { type: 'info' }); showToast(n === 1 ? t('1 conversation is queued to move to the fallback — it restarts there when its turn is over; a refusal is said in its own line') : n ? t('{n} conversations are queued to move to the fallback — each restarts there when its turn is over; a refusal is said in its own line', { n }) : none && r.state === 'always' ? t('This pool now moves a conversation to its fallback by itself') : r.state === 'always' ? t('This pool now moves a conversation to its fallback by itself — none waits right now') : under || none || t('Nothing moved — no conversation waits any more'), { type: n ? 'success' : 'info' }); return true; }
        showToast(r.state === 'denied' ? t('denied') : r.pending ? (r.state === 'always' ? t('Allowed — this pool now moves a conversation to another provider by itself; this one moves when its restart\'s turn in line comes') : t('Allowed — the conversation moves to the other provider when its restart\'s turn in line comes')) /* B-87fd r6166 M2: a cross move still in the hub line is never «Nothing moved» — the pool card's own answer; the held-messages press road below never reads a pending word (test-wake-approve-card-pins (d)) */ : r.moved ? (r.state === 'always' ? t('Moved — this pool now moves a conversation to another provider by itself') : t('Moved — the conversation restarts on the other provider')) : r.why === 'gone' ? t('Nothing moved — the conversation is gone') : r.why === 'went-on' ? t('Nothing moved — its window went on in a new conversation (after a /clear, for example)') /* row B-8c35 */ : r.why === 'own-provider-again' ? t('Nothing moved — a member of its own provider can take it again') : r.why === 'press-no-page' ? t('Nothing moved — no page could restart it now; nothing was ended or counted') /* B-ca30 (主开发 r13588 small 4): a pressed restart that reached no page */ : r.why === 'no-client' ? t('Nothing moved — no open page could restart it; the pool asks again') : t('Nothing moved — that member cannot take it now'));
        return true;
      }
      showToast(r && r.code === 'ask_unknown' ? t('That request is gone') : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'automation-ask') {
      // design q-046 (lane automation-keys-core): THE person's answer to an automation call held for a grant (cookie route;
      // any bearer is refused human_only) — once (this call) / always (the key granted to that conversation) / deny.
      // lane key-instance-scope: + the grant's REACH the card offered (opened / groups / instance; absent = opened)
      const reach = extra && typeof extra.reach === 'string' && extra.reach ? extra.reach : null;
      const r = await fetchJson(`/api/automation/asks/${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer, ...(reach ? { reach } : {}), ...saidWith(rec, answer, extra.alone) }) });
      if (r && r.ok) { showToast(r.state === 'always' ? placeDone(rec, answer, extra) || (reach === 'instance' ? t('Granted — the key now reaches every conversation here from that conversation (the Vault window lists it)') : t('Granted — the key is listed with this conversation in the Vault window')) : r.state === 'allowed' ? t('allowed') : t('denied')); return true; }
      const code = r && r.code;
      showToast(placeWhy(r) ? placeWhy(r) : code === 'not_written' ? t('Not saved: the storage did not write your answer, so nothing ran. The agent can ask again.') : code === 'ask_settled' ? t('Already answered') : code === 'ask_expired' ? t('Too late — it was refused after 60 s') : code === 'ask_unknown' ? t('That request is gone') : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'vault-run-ask') {
      // lane vault-run-door (design q-043 §8.3): THE person's answer to an agent's run held on its card (cookie route; any
      // bearer is refused human_only) — once (this run) / always (lane vault-use-grants: a STANDING APPROVAL — this conversation × the run's HOSTS, 30 days: the
      // second password again — 验证是你 opens FIRST, in the press's own task, never a round trip late) / deny.
      // r7 (lane vault-standing-request): «Allow for 1 hour» (`window`) writes a standing grant too — 验证是你 first, the same way
      if ((answer === 'always' || answer === 'window') && !revealLeftMs() && !(await askRevealPassword())) return false;
      const r = await fetchJson(`/api/vault/run/asks/${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(answer === 'always' || answer === 'window' ? revealHeaders() : {}) }, body: JSON.stringify({ answer, ...saidWith(rec, answer, extra.alone) }) });
      if (r && r.ok && r.notKept) { showToast(r.notKept === 'window' ? t('Allowed this time. The 1-hour permission could not be saved, so you will be asked again next time.') : t('Allowed this time. The standing permission could not be saved, so you will be asked again next time.'), { type: 'warn', duration: 12000 }); return true; }   // B-574d (主开发 r17816): the run went at the press; its standing half did not reach the disk
      if (r && r.ok) { showToast(r.outcome === 'window' ? t('Allowed this conversation for 1 hour — each use shows a notice; take it back in the Vault window') : r.outcome === 'always' && placeDone(rec, answer, extra) ? placeDone(rec, answer, extra) : r.outcome === 'always' && r.command ? t('A standing approval for this command — the Vault window lists it; a changed program or script asks again') : r.outcome === 'always' ? t('A standing approval: this conversation may use it for these hosts for 30 days — the Vault window lists it') : r.outcome === 'allowed' ? t('allowed') : r.outcome === 'late-allowed' ? t('let through once · waiting for it to run again') : r.outcome === 'denied' ? t('denied') : `${t('outcome unknown')} · ${String(r.outcome || '')}`); return true; }   // `outcome` (the vault door lays its facts' `state` over an answer) — lane vault-use-grants: «Always» = a vault-use grant — r8: a LATE Allow (r20b's 'late-allowed') is never read as «denied»; an outcome these words do not know is said as one
      const code = r && r.code;
      if (code === 'reveal_needs_password') forgetReveal();
      showToast(placeWhy(r) ? placeWhy(r) : code === 'store_held' || code === 'vault_use_marks_unread' ? heldPressWords(r) : code === 'ask_settled' ? t('Already answered') : code === 'ask_expired' ? t('Too late — it was refused after 60 s') : code === 'ask_unknown' ? t('That request is gone')
        : code === 'ask_changed' ? t('The request changed after it was shown — nothing ran') : code === 'ask_redrawn' ? t('What this card writes changed since you saw it — read it again and answer again') : (r && r.error) || t('server unreachable'), { type: 'error' });   // lane vault-standing-request r4 (B): the card is drawn again in place
      return false;
    }
    // B-4373 step 2 (主开发 r13915): a declared door whose answer is a MOVE — a member-bound pool's card «Move it to …?» (its answer names
    // its `state`; the sign-in door's names its `outcome`): deny ⇒ nothing moves; a move that landed is started again by THIS page's own
    // tail (road (a): a resume on the account it landed on; `goesOn`: the hub continues it there); one that did not says the mover's own words (where it stands)
    const moveAnswered = (r, row = null) => {
      if (r.ok && r.state === 'denied') { showToast(t('denied')); return true; }
      // r13970 (a) / r13971 (2): «Always», pressed when its named account had no room — the pool's own rule moved it elsewhere (its page is told by the hub; the reply came after the move)
      if (r.ok && r.state === 'pool-moved') { showToast((Array.isArray(r.parts) ? r.parts : []).map((x) => t(x.key, x.params || {})).join(' ')); return true; }
      if (r.ok) {
        if (r.byHub) { showToast(t('Moved to {to}.', { to: String(r.toName || '') })); return true; }   // round 425: this page had no row and no window of it — the hub starts it there
        const started = r.live === true && r.restartOn ? app._poolBoundRestart?.({ backend: r.backend, backendSessionId: r.backendSessionId, webuiId: r.webuiId, restartOn: r.restartOn, fromAccountName: r.fromAccountName, toName: r.toName, goesOn: r.goesOn, row }) : false;
        if (!started) showToast(t('Moved to {to}. Resume it there.', { to: String(r.toName || '') }));
        return true;
      }
      const said = Array.isArray(r.parts) && r.parts.length ? r.parts.map((x) => t(x.key, x.params || {})).join(' ') : null;
      // round 313 R3 (主开发 r13962): a move that ENDED the CLI and was taken back names the account it stays on (restartOn): THIS page
      // starts it again there, as the release's switcher does — never left stopped
      if (r.live === true && r.restartOn && app._poolBoundRestart?.({ backend: r.backend, backendSessionId: r.backendSessionId, webuiId: r.webuiId, restartOn: r.restartOn, fromAccountName: r.fromAccountName, toName: r.toName, moved: false, parts: r.parts || [] })) return false;
      showToast(r.live === true && r.restartOn ? `${said || t('The move did not happen.')} ${t('It did not start again — resume it there.')}` : (said || r.error || r.said || t('server unreachable')), { type: 'error' });
      return false;
    };
    const declaredDoor = rec && rec.action && rec.action.askId && FORYOU_ROW_OF[rec.action.type] ? FORYOU_ROW_OF[rec.action.type].answers : null;
    if (typeof declaredDoor === 'string' && declaredDoor.startsWith('/api/')) {
      // B-1bdf unit 1 (lane bl-windows, 主开发 r6856): a row that DECLARES its answer door (src/foryou-actions.js `answers` — the
      // sign-in notice): the person's answer (a cookie route; a bearer is refused by name) — once (the agent's NEXT try passes) /
      // always (this conversation, a grants row) / deny (refused, no new card for the hour)
      const starts = FORYOU_ROW_OF[rec.action.type].startsHere === true, row = starts ? app._poolBoundRowOf?.(rec.sessionKey) || null : null;   // round 425: what THIS page can start after the move — read at the press (the move ends the run its row names)
      // (row B-5418: a word that is none of this row's answers is a fault of the page that drew it. It is said and nothing is sent: turned into a no, a person's yes was a refusal)
      if (answer !== 'deny' && !(FORYOU_ROW_OF[rec.action.type].picks || ['once', 'always']).includes(answer)) { showToast(t('That answer does not belong to this question, so nothing was sent. Answer it in the list For you.'), { type: 'error' }); return false; }
      const r = await fetchJson(`${declaredDoor}${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer, ...(starts ? { here: !!row } : {}) }) });
      if (r && typeof r.state === 'string') return moveAnswered(r, row);   // B-4373 step 2: a move's answer (read off the answer, never the type)
      if (r && r.ok && r.say && typeof r.say.key === 'string') { showToast(t(r.say.key, r.say.params || {})); return true; }   // row B-5418: the door's own words
      if (r && r.ok) { showToast(r.outcome === 'always' ? t('Allowed for this conversation — take it back in its Properties, under What it may use') : r.outcome === 'once' ? t('Allowed once — the agent\'s next try goes through') : t('Refused — the agent is told on its next try')); return true; }
      showToast((r && r.code) === 'ask_restarted' ? t('VibeSpace restarted before you answered — the card is closed; the agent is asked again at its next try') : (r && r.code) === 'ask_unknown' ? t('That request is gone') : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'vault-words-ask') {
      // lane vault-entry-description: THE person's answer to an agent's proposal of an entry's new name / description (cookie
      // route; any bearer refused) — words, never a value: a click (no second password). Allow writes them; Deny keeps them.
      const r = await fetchJson(`/api/vault/words-asks/${encodeURIComponent(rec.action.askId)}/answer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: answer === 'deny' ? 'deny' : 'allow' }) });
      if (r && r.ok) { showToast(r.outcome === 'applied' ? t('Allowed — the entry carries the new words') : t('Refused — the agent is told on its next turn')); return true; }
      const code = r && r.code;
      showToast(code === 'ask_settled' ? t('Already answered') : code === 'ask_unknown' ? t('That request is gone') : code === 'entry_unknown' ? t('That entry is not in the vault any more') : (r && r.error) || t('server unreachable'), { type: 'error' });   // a lock withdraws a proposal (its card is gone)
      return false;
    }
    if (rec && rec.action && rec.action.type === 'vault-job-ask') {
      // lane vault-job-approval (design-vault-service-secret L1b): THE person's answer to a Background job's approval card (cookie
      // route; any bearer is refused human_only). Allow lets a program hold the value at each start — 验证是你 opens FIRST, in the
      // press's own task (the route checks this page's window); Deny is a click (the job is refused).
      if (answer !== 'deny' && !revealLeftMs() && !(await askRevealPassword())) return false;
      const r = await fetchJson(`/api/vault/job/asks/${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(answer !== 'deny' ? revealHeaders() : {}) }, body: JSON.stringify({ answer: answer === 'deny' ? 'deny' : 'allow' , rev: Number(rec.action.rev) || null}) });
      if (r && r.ok) {
        const st = String(r.state || '');
        showToast(r.outcome !== 'allowed' ? t('Denied — the job was not started') : st === 'waiting' && r.waitFor === 'approval' ? t('Allowed — it still waits for another of its approvals') : st === 'waiting' ? t('Allowed — it starts once the vault is unlocked') : ['failed', 'interrupted', 'down'].includes(st) ? t('Allowed — but the job did not start: Background Work says why') : t('Allowed — the job starts with the secret'));
        return true;
      }
      const code = r && r.code;
      if (code === 'reveal_needs_password') forgetReveal();
      // stage L3's F1 (主开发 r2528 (e)): the card was drawn again since this page drew it — nothing written, the person reads it again
      showToast(code === 'ask_settled' ? t('Already answered') : code === 'ask_unknown' ? t('That request is gone') : code === 'ask_over' ? t('The job that asked is gone — nothing was written') : code === 'job_card_changed' ? t('The card changed since you saw it — nothing was written; read it again and answer it') : code === 'card_not_whole' ? t('This card was made by an earlier version and does not show the whole of what it would allow. It is drawn again once the vault is unlocked — nothing was written') : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'vault-grant-ask') {
      // lane vault-manual-and-lock (design q-043 D4): THE person's answer to an agent's request for a stored secret (cookie
      // route; any bearer is refused human_only) — once (its next run) / 8h (every run for 8 hours) / deny. A click: a grant
      // never outlives 8 hours nor a lock, and each new kind of command still shows its own card. A grant opens the entry the
      // way the row's switch does, so Allow asks 验证是你 FIRST, in the press's own task (Deny is a click).
      if (answer !== 'deny' && !revealLeftMs() && !(await askRevealPassword())) return false;
      const r = await fetchJson(`/api/vault/request/asks/${encodeURIComponent(rec.action.askId)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(answer !== 'deny' ? revealHeaders() : {}) }, body: JSON.stringify({ answer, ...saidWith(rec, answer, extra.alone) }) });
      if (r && r.ok) { const f = r.grantedFor || (r.outcome === 'granted-once' ? 'once' : r.outcome === 'granted' ? '8h' : null); showToast(f === 'standing' ? placeDone(rec, answer, extra) || t('Allowed until you take it back — its row in the Vault window lists it') : f === '8h' ? t('Granted for 8 hours — a lock ends it') : f === 'once' ? t('Granted for its next run') : t('denied')); return true; }   // lane vault-standing-request: + a standing Allow   // r6: `grantedFor` (additive; an answer without it reads its `outcome` as the production client does)   // `outcome` (the vault door lays its facts' `state` over an answer)
      const code = r && r.code;
      if (code === 'reveal_needs_password') forgetReveal();
      showToast(placeWhy(r) ? placeWhy(r) : code === 'store_held' || code === 'vault_use_marks_unread' ? heldPressWords(r) : code === 'ask_settled' ? t('Already answered') : code === 'ask_saving' ? t('Your answer is being saved. One moment.') : code === 'ask_unknown' ? t('That request is gone')
        : code === 'ask_changed' ? t('The request changed after it was shown — nothing ran') : code === 'ask_redrawn' ? t('What this card writes changed since you saw it — read it again and answer again') : (r && r.error) || t('server unreachable'), { type: 'error' });   // r4 (B)
      return false;
    }
    if (rec && rec.action && rec.action.type === 'secret-request') {
      // lane vault-paste-request: THE owner's answer to an agent's request for a secret (cookie route; any bearer is refused
      // human_only) — store (the field's value, in the request body only) / deny. The server resolves the item and tells the
      // agent on its next turn; a refusal (locked, the field's rule) is said in the box and a toast — never with the value.
      return postSecretAnswer(rec, answer === 'store' ? 'store' : 'deny', { value: answer === 'store' && extra && typeof extra.value === 'string' ? extra.value : null, name: answer === 'store' && extra && typeof extra.name === 'string' ? extra.name : undefined, note: answer === 'store' && extra && typeof extra.note === 'string' ? extra.note : undefined, login: answer === 'store' && extra && extra.login ? extra.login : null, totp: answer === 'store' && extra && extra.totp ? extra.totp : null, file: answer === 'store' && extra && extra.file ? extra.file : null, decrypt: answer === 'store' && extra && extra.decrypt ? extra.decrypt : null, onRefusal: extra && extra.onRefusal });   /* decrypt: B-0830 U3b */   // totp: lane totp-request-card (the two-step field set's body + the tick)   // name / note: lane vault-entry-description (the owner's words in the box) · login: lane login-request-card (a website login's fields)
    }
    if (rec && rec.action && ['channel-watch-request', 'channel-held-digest', 'channel-access-request'].includes(rec.action.type)) {
      // 主开发 r8831: an agent's ACCESS REQUEST (rq-) answered ON its item — the Reach dialog's two presses, the same decide route; a
      // request decided or gone elsewhere is SAID («That request was already decided» / «That request is gone») and the server closes its item
      const access = /^rq-/.test(String(rec.action.id || ''));
      // lane channel-agent-watch W1: an agent asked to be WOKEN by a conversation — Approve writes exactly what the item
      // says, through the access request's own decide route (the one door; never a second approval surface). r6: a held
      // digest (hits a boot found older than their window × 24) is decided on the same route — Deliver / Discard
      const held = rec.action.type === 'channel-held-digest';
      const r = await fetchJson(`/api/channels/reach-requests/${encodeURIComponent(rec.action.id)}/${answer === 'reject' ? 'deny' : 'approve'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(saidWith(rec, answer, extra.alone)) });
      const dd = held && r && r.dropped && typeof r.dropped === 'object' && Number(r.dropped.k) > 0 ? { k: Number(r.dropped.k), m: Number(r.dropped.of) || 0, d: Number(r.dropped.n) || 0, agent: String(r.dropped.agent || '') } : null;
      const droppedWords = dd ? ' · ' + (r.dropped.why === 'not-covered' ? t('the rule no longer covers {k} of {m} conversations — {d} held messages dropped', dd) : t('{k} of {m} conversations no longer wake {agent} — {d} held messages dropped', dd)) : '';   // r12: the part dropped before the press (its watcher no longer woken by those conversations) — what it could not deliver, said; r13: in the not-in-effect toast too
      if (r && r.ok && held) { const skippedWords = Number(r.skipped) > 0 ? ' · ' + t('{n} unreadable rows skipped', { n: Number(r.skipped) }) : '';   // r9: a row that was not a record, said
        const still = Number(r.stillHeld) || 0;   // r15: what this press did not get to the agent stays in the request — its card stays open with it (never «delivered» for a row still pending)
        const stillWords = still > 0 && r.delivered ? ' · ' + t('{n} held messages stay on the card — Deliver again, or Discard them', { n: still }) : '';
        showToast((answer === 'reject' ? t('Discarded {n} messages — nothing was sent', { n: Number(r.discarded) || 0 }) : r.delivered ? (Number(r.carried) > Number(r.n) ? t('Delivered {n} held messages with {m} newer ones — one turn for the agent', { n: Number(r.n) || 0, m: Number(r.carried) - Number(r.n) }) : t('Delivered {n} messages — one turn for the agent', { n: Number(r.n) || 0 })) : r.why === 'nothing-left' ? t('Nothing was left to deliver — its conversations are gone') : still > 0 && !r.stashed ? t('Not delivered now ({why}) — the {n} messages stay held: Deliver again, or Discard them', { why: r.why || t('refused'), n: still }) : r.byItself ? t('Not delivered yet ({why}) — they go by themselves as soon as that is over', { why: r.why || t('refused') }) : t('Not delivered now ({why}) — they go with its next delivery', { why: r.why || t('refused') })) + droppedWords + stillWords + skippedWords, r.delivered === false && answer !== 'reject' ? { type: 'error' } : undefined); return true; }   // r8: the count the press touched (the decision's own store — exactly the card's); r15: «n» = what went
      if (r && r.ok) { showToast(answer === 'reject' ? t('Denied — nothing changed') : access ? placeDone(rec, answer, extra) || t('Approved — that agent conversation can see this conversation now') : t('Approved — the agent is woken by it from now on')); return true; }
      // r10: a held Deliver the rule cannot take now (its watcher not running / not woken by it) — the rows stay held, said; or its rule is gone — ended, said
      if (held && r && r.code === 'not-in-effect') { showToast((r.why === 'not-running' ? t('{agent} is not running — the {n} messages stay held: Deliver once it runs, or Discard them', { agent: r.agent || '', n: Number(r.n) || 0 }) : t('{agent} is not woken by this rule now (not in its group, or left out of it) — the {n} messages stay held: Deliver once it is, or Discard them', { agent: r.agent || '', n: Number(r.n) || 0 })) + droppedWords, { type: 'error' }); return false; }   // r13: + the part the press dropped
      if (held && r && r.code === 'rule-gone') { showToast(r.why === 'access-removed' ? t('the access they were held under was removed — {n} messages discarded', { n: Number(r.n) || 0 }) : r.why === 'not-covered' ? (Number(r.convs) > 1 ? t('the rule no longer covers its {m} conversations — {n} messages discarded', { m: Number(r.convs), n: Number(r.n) || 0 }) : t('the rule no longer covers this conversation — {n} messages discarded', { n: Number(r.n) || 0 })) : t('the rule they were held for was removed — {n} messages discarded', { n: Number(r.n) || 0 }), { type: 'error' }); return false; }
      // r4: past its end (either side of the minute sweep) ⇒ ONE 409 `expired` with its end — said in the owner's language
      showToast(placeWhy(r) ? placeWhy(r) : (r && r.code === 'expired') ? t('This request expired on {date} — the agent can ask again', { date: clockWords(r.expiredAt) }) : (r && r.code === 'bad-state') ? t('That request was already decided') : (r && r.code === 'not-found') ? t('That request is gone') : (r && (r.code === 'grants-unread' || r.code === 'watcher-needs-access')) ? routeErrorText(r) : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'channel-api-proposal') {
      // B-2198 part 2: the raw-API proposal's Approve / Reject where it appears — the card's own route, naming the digest this item showed
      const id = encodeURIComponent(rec.action.id);
      const r = answer === 'reject'
        ? await fetchJson(`/api/channels/api/proposals/${id}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
        : await fetchJson(`/api/channels/api/proposals/${id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: rec.action.shown }) });
      if (r && r.ok) { showToast(r.notOnDisk && answer !== 'reject' ? t('It ran, but its outcome is not on disk yet (the storage did not write it); it is written again. If VibeSpace restarts first, this card stays at «Running…» — the call ran once and never runs again.') : answer === 'reject' ? t('Rejected — the agent is told on its next turn') : t('Approved — the card in the conversation shows how it went'), r.notOnDisk ? { type: 'warn' } : undefined); sayLogOwed(r); return true; }   // B-574d (r5041 (b)): an outcome not on disk is said; r11877 M1: the log line left, its own sentence
      if (decidedNotSaved(r)) { sayLogOwed(r); return true; }   // a Reject that stands: the agent is told as it lies on the disk
      showToast(r && r.code === 'not-pending' ? t('That request was already decided') : r && r.code === 'proposal_changed' ? t('That card changed after it was shown — nothing ran; read it again') : heldRefusalText(r && r.code) || (r && r.error) || t('server unreachable'), { type: 'error' });
      sayLogOwed(r);   // r11877 M1: a refused press's owed word too (nothing ran, the record or its refused line left)
      return false;
    }
    if (rec && rec.action && rec.action.type === 'save-login') {
      // lane browser-login: a person's own sign-in in the agent browser (Save / Update / Not now) OR an agent-generated pending
      // password awaiting human promotion (Confirm / Discard); the digest of what this row showed rides `shown`.
      const r = await fetchJson(`/api/browser/logins/cards/${encodeURIComponent(rec.action.id)}/${answer === 'reject' ? 'reject' : 'approve'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: rec.action.shown }) });
      if (r && r.ok) {
        showToast(r.confirmed ? t('Confirmed the password in the vault') : r.discarded ? t('Discarded the pending password') : answer === 'reject' ? t('Not saved — the password was forgotten') : r.updated ? t('Updated the login in the vault') : t('Saved the login to the vault'));
        return true;
      }
      showToast(r && r.code === 'card_changed' ? t('That card changed after it was shown — nothing was saved; read it again') : r && r.code === 'card_gone' ? t('That card is no longer open — the password was not kept') : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'browser-surface') {
      // lane browser-surfaces: a browser prompt only the owner can answer — Approve presses its answer that needs no typing,
      // Reject refuses it; the digest of what this row showed rides `shown` (a prompt that changed since answers nothing)
      const r = await fetchJson(`/api/browser/surfaces/${encodeURIComponent(rec.action.id)}/${answer === 'reject' ? 'reject' : 'approve'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: rec.action.shown }) });
      if (r && r.ok) { showToast(answer === 'reject' ? t('Refused — the page was told') : t('Answered — the page moves on')); return true; }
      showToast(r && r.code === 'surface_changed' ? t('That prompt changed after it was shown — nothing was answered; read it again') : r && r.code === 'no_dialog' ? t('That prompt is no longer open') : (r && r.error) || t('server unreachable'), { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'browser-proposal') {
      // lane browser-propose: THE person's answer to an agent's proposal, where it appears — the same route the chat card
      // presses, with the digest of what this row showed (`shown`); the proposal's card patches itself, the runner answers
      // this item. A refusal is said by name, never swallowed.
      const id = encodeURIComponent(rec.action.id);
      // lane passkey-ui: a passkey card's choice (pk:once | pk:always | pk:no | pk:never) — the approve route with {shown, choice}
      if (/^pk:(once|always|no|never)$/.test(String(answer))) {
        const choice = String(answer).slice(3);
        const rr = await fetchJson(`/api/browser/proposals/${id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: rec.action.shown, choice }) });
        if (rr && rr.ok) { showToast(choice === 'no' || choice === 'never' ? t('Refused — the page was told it was not allowed') : String(rec.action.choices || '') === 'once no' ? t('Allowed — the agent may register the passkey now') : t('Allowed — the page signs in')); return true; }
        showToast(rr && rr.code === 'proposal_changed' ? t('That card changed after it was shown — nothing ran; read it again') : rr && rr.code === 'proposal_state' ? t('That proposal was already decided') : (rr && rr.error) || t('server unreachable'), { type: 'error' });
        return false;
      }
      const r = answer === 'reject'
        ? await fetchJson(`/api/browser/proposals/${id}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
        : await fetchJson(`/api/browser/proposals/${id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: rec.action.shown }) });
      if (r && r.ok) { showToast(answer === 'reject' ? t('Rejected — the agent is told the next time it opens that site') : t('Approved — the card in the conversation shows how it goes')); return true; }
      const code = r && r.code;
      const w = code === 'proposal_changed' ? t('That card changed after it was shown — nothing ran; read it again') : code === 'proposal_state' ? t('That proposal was already decided')
        : code === 'proposal_unavailable' ? t('Nothing can be approved here — the card says why') : (r && r.error) || t('server unreachable');
      showToast(w, { type: 'error' });
      return false;
    }
    if (rec && rec.action && rec.action.type === 'app-install') {
      // Layer 0 apps (docs/design-app-persistence.zh.md §3.1): an agent's install proposal — Install… opens THE install
      // dialog on it (its fresh plan; the run is the user's press there), Not now declines it. A refusal is said by name.
      const id = String(rec.action.id || '');
      if (answer === 'reject') {
        const r = await fetchJson(`/api/apps/proposals/${encodeURIComponent(id)}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        if (r && r.ok) { showToast(t('Declined — the agent is told on its next turn')); return true; }
        showToast(r && r.code === 'proposal_state' ? t('That proposal was already decided') : (r && r.error) || t('server unreachable'), { type: 'error' });
        return false;
      }
      const host = rec.action.host || 'local';
      if (answer === 'open') {
        // design 009: Installed · Open — the app the install added, started like a card in Apps
        const row = openRowOf(rec.card);
        if (!row) return false;
        const r = await fetchJson('/api/desktop/apps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appId: row, dpr: launchDpr(), uiScale: launchUiScale(), ifRunning: 'attach', ...(host !== 'local' ? { host } : {}) }) }); // lane app-launch-singleton: a running one is opened, never started twice
        if (!r || r.error) { showToast((r && r.error) || t('Could not launch the application'), { type: 'error' }); return false; }
        if (r.attached) showToast(t('It was already running — its window is open'));
        app.openDesktopApp(r.id);
        return true;
      }
      if (rec.card) {
        // design 009: THE ONE CLICK — the card's Install (or Try again) runs the stored plan; `shown` = the digest of the card
        // this client drew. A card that is not the proposal as it stands is refused (nothing ran) and re-reads itself.
        const r = await fetchJson(`/api/apps/proposals/${encodeURIComponent(id)}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: shownDigest(rec.card) }) });
        if (r && r.ok) return true; // the card follows the run (the store's broadcast)
        const code = r && r.code;
        showToast(code === 'plan_changed' ? t('The plan changed — take another look.') : (code && appRefusalText(code)) || (r && r.error) || t('server unreachable'), { type: 'error', action: isAgentOld(code) ? agentUpdateAction(host, { app }) : undefined });
        return false;
      }
      showInstallDialog({ hostId: host, label: host !== 'local' ? host : null }, { what: 'app', proposalId: id }); // an item filed before the one card
      return true;
    }
    if (!rec || !rec.action || rec.action.type !== 'reset-credit') return false;
    openResetCreditDialog(app, { accountKey: rec.action.accountKey, sessionId: rec.action.sessionId || null, todoId: rec.id });
    return true;
  };

  // ── LIVE FACTS (design-user-inbox-reply D1.5/D1.7) ────────────────────────
  // The last `active-sessions` payload, keyed the way items are: the payload's
  // own `sessionKey` (`<backend>:<backendSessionId>`) and `webui:<id>` (an item
  // filed before the backend id existed). A chat entry wins over another entry
  // under the same key. It feeds ONLY the dot and the reply controls — patched
  // in place (patchLive), never a row re-render.
  let liveByKey = new Map();
  // webui id → the payload's own sessionKey (chunk 3: a window's view knows
  // only the webui id; its items are keyed by the session key)
  let keyByWebuiId = new Map();
  const ingestLive = (sessions) => {
    const m = new Map();
    const kw = new Map();
    for (const s of sessions || []) {
      if (!s || !s.id) continue;
      if (s.sessionKey) kw.set(s.id, s.sessionKey);
      const fact = { live: true, mode: s.mode || 'terminal', remoteState: s.remoteState || null, linkHolds: s.linkHolds === true, turn: s.turn || null, says: s.says || null };
      for (const k of [s.sessionKey, `webui:${s.id}`]) {
        if (!k) continue;
        const prev = m.get(k);
        if (!prev || (prev.mode !== 'chat' && fact.mode === 'chat')) m.set(k, fact);
      }
    }
    liveByKey = m;
    keyByWebuiId = kw;
  };
  try { ingestLive(app.sidebar?._webuiSessions); } catch { }
  const factFor = (key) => liveByKey.get(key) || null;
  const keyForWebui = (wid) => keyByWebuiId.get(wid);
  /** The webui ids whose live session reports `key` (a status stored under `webui:<id>`). */
  const webuiIdsFor = (key) => [...keyByWebuiId].filter(([, k]) => k === key).map(([wid]) => wid);
  /** Every key ONE session's items may carry: `key` itself, its `webui:<id>`
   *  twin(s) while the session is live, and — for a `webui:<id>` key — the
   *  payload's own `<backend>:<id>` key. The window's session scope. */
  const keysFor = (key) => {
    if (!key || typeof key !== 'string') return [];
    const out = [key];
    const add = (k) => { if (k && !out.includes(k)) out.push(k); };
    if (key.startsWith('webui:')) add(keyForWebui(key.slice(6)));
    for (const wid of webuiIdsFor(key)) add(`webui:${wid}`);
    return out;
  };
  const replyState = (i) => replyButtonState(i, factFor(i.sessionKey));
  /** THE box both surfaces draw for item `i` (PURE replyBoxView): the verdict's fact said in its note, "Reopen and
   *  send" on an ended conversation, this page's last refusal of it — and never a disabled control. */
  const replyBox = (i) => replyBoxView(replyState(i), replyFailures.get(i.id) || null);
  /** A `.ut-live-dot[data-key]` brought to its session's current fact (D1.7). */
  const patchDot = (dot) => {
    const st = liveDotState(factFor(dot.dataset.key));
    if (dot.dataset.state !== st) dot.dataset.state = st;
    const title = t(LIVE_DOT_WHY[st] || LIVE_DOT_WHY.off);
    if (dot.title !== title) { dot.title = title; dot.setAttribute('aria-label', title); }
  };
  // THE BOARD STATE (design-user-inbox-reply §4 h, chunk 4): the session's own
  // board state (vibespace-status) — the sidebar-tasks mixin already holds
  // `_sessionStatuses` and its broadcast; the inbox only reads it. An item keyed
  // `<backend>:<id>` may have its status still under `webui:<id>`.
  const boardWord = (state) => (state === 'needs-input' ? t('needs input') : state === 'blocked' ? t('blocked') : state === 'review' ? t('review') : '');   // (whether it works is seen on its card, and is nobody's word)
  const statusFor = (key) => {
    const st = app.sidebar?._sessionStatuses || {};
    if (st[key]) return asListed(st[key]);
    for (const wid of webuiIdsFor(key)) if (st[`webui:${wid}`]) return asListed(st[`webui:${wid}`]);
    return null;
  };
  /** {rec, word, why} of a session's board state ('' word = nothing the chip shows), or null. `why` = the chip's
   *  tooltip: the agent's reason, or — once the owner cleared it — the cleared sentence in THIS device's words (lane-redact
   *  verify r4: both chips printed the stored English key on a zh / ja device). */
  const boardOf = (key) => { const rec = statusFor(key); return rec ? { rec, word: boardWord(rec.state), why: typeof rec.reason === 'string' ? (isCleared(rec) ? clearedText() : rec.reason) : '' } : null; };
  const byId = (id) => todos.open.find((i) => i.id === id) || todos.resolved.find((i) => i.id === id) || null;
  const drafts = new Map(); // item id → the text of a FOLDED / unsent reply box (the popup's, the mini inbox's and the window's — one draft per item)
  const pictures = new Map(); // B-51dd: item id → the pictures its reply box holds (src/lib/reply-pictures.js) — kept beside the draft, cleared by a sent reply

  // THE WHOLE DETAIL (2026-09-27): a snapshot carries a RESOLVED item's detail as a
  // 300-char preview (`detailTruncated`, the store's previewOf — history never grows the
  // broadcast). `fullById` remembers every whole detail this client has seen, so the
  // item the reader has open never shrinks under them when another client resolves it
  // (PURE restoreDetails); a previewed item this client never saw whole is fetched on
  // demand (ensureDetail → GET /api/user-todos/:id, single-flight, patched in place).
  let fullById = new Map();
  // every snapshot applied bumps `gen`: a list FETCHED before a newer snapshot landed never replaces it (lane-redact verify
  // r5 — the reconnect resync's answer could arrive after a clear's broadcast and bring the item's words back on screen)
  let gen = 0;
  const setTodos = (next) => { gen++; noteHubClock(next && next.now); const r = restoreDetails(next || { open: [], resolved: [] }, fullById); todos = r.todos; fullById = r.fullById; loaded = true; if (pressSaid.size) pressStale(); emit('todos', todos); };
  const detailLoads = new Map(); // id → the in-flight load (single-flight)
  /** Resolves to `{detail, error}`: the item's whole detail (the item patched in place and
   *  a `todos` emit when the rest arrives), or the reason it could not be loaded — the
   *  caller shows it (no silent failure). An item carried whole answers at once. */
  const ensureDetail = (id) => {
    const it = byId(id);
    if (!it) return Promise.resolve({ detail: null, error: t('item not found') });
    if (!it.detailTruncated) return Promise.resolve({ detail: it.detail, error: null });
    if (detailLoads.has(id)) return detailLoads.get(id);
    const p = fetchJson(`/api/user-todos/${encodeURIComponent(id)}`).then((r) => {
      detailLoads.delete(id);
      const whole = r && r.item && typeof r.item.detail === 'string' ? r.item.detail : null;
      // cleared while the GET was in flight ("Clear content…"): the words it fetched are gone — never hand them to Copy
      if (isCleared(byId(id)) || (r && r.item && isCleared(r.item))) return { detail: '', error: null };
      if (whole == null) return { detail: null, error: r && r.error ? t(r.error) : t('server unreachable') }; // fetchJson never throws: null = unreachable, {error} = the route's word
      fullById.set(id, whole);
      const r2 = restoreDetails(todos, fullById); todos = r2.todos; fullById = r2.fullById;
      emit('todos', todos);
      return { detail: whole, error: null };
    });
    detailLoads.set(id, p);
    return p;
  };
  let liveSeen = false; // a broadcast beat the initial fetch — don't clobber it with the older snapshot
  app.ws.onGlobal((msg) => { if (msg.type === 'user-todos-updated' && msg.todos) { liveSeen = true; setTodos(msg.todos); } });
  // THE LIVE FACTS (D1.7): the session list's own broadcast — the running dot and
  // the reply controls are patched in place, rows are never re-rendered for it
  app.ws.onGlobal((msg) => { if (msg.type === 'active-sessions' && Array.isArray(msg.sessions)) { ingestLive(msg.sessions); emit('live'); } });
  // THE BOARD CHIP (chunk 4): the sidebar-tasks mixin stores the statuses from
  // the same broadcast — told after it (a microtask: handler order is not ours
  // to rely on), chips only, never a row
  app.ws.onGlobal((msg) => { if (msg.type === 'session-status-updated' && msg.statuses) queueMicrotask(() => emit('status')); });
  // Resync on reconnect — items filed while offline would otherwise stay
  // invisible until the next unrelated change re-broadcasts.
  app.ws.onStateChange?.((connected) => {
    if (connected) { const g0 = gen; fetchJson('/api/user-todos').then((d) => { if (d?.todos && gen === g0) setTodos(d.todos); }); }
  });
  fetchJson('/api/user-todos').then((d) => { if (d?.todos && !liveSeen) setTodos(d.todos); });

  const model = {
    get todos() { return todos; },
    get loaded() { return loaded; },
    byId, sessionFor, displayName, wordsOf, detailOf, recordOf, detailLinesOf, nameFor, jump, isDoor, setStatus, resolveOne, optionsFor, readNotices, postReply, runAction, ensureDetail, clearContent, menuFor, isCleared, openArtifact, openLink,
    ingestLive, factFor, keyForWebui, webuiIdsFor, keysFor, replyState, replyBox, patchDot, boardOf, drafts, pictures,
    /** lane setting-doors pick 2: every surface draws its rows again on the snapshot it holds — a fact a row reads that is no item's
     *  changed (a proposed change's value NOW, a hold): the app calls it on the settings store's change and the holds' broadcast */
    redraw() { if (loaded) emit('todos', todos); },
    /** r10866 (A PRESS SAYS WHAT IT SAW): a row whose last press was refused because its item moved says ONE line in its own note
     *  place until its next press (`movedOf`, its words `movedWords`); a batch head the same (`batchMovedOf` → how many it left). */
    movedOf: (id) => moved.has(id) || pressSaid.has(id), movedWords,   // device-update unit 3: a refused «Try once more» rides the same line
    batchMovedOf: (head) => batchMoved.get(head) || 0, batchMovedWords: (n) => t('{n} changed since you looked — left as they are; read them again', { n }),
    noteBatchMoved, drawnShownOf, clearBatchMoved: (head) => { if (batchMoved.delete(head)) emit('todos', todos); },
    /** r10911: a press in flight — `trackWorking(id, controlKey, promise)` marks it on every surface until it settles; `isWorking` the guard. */
    isWorking, trackWorking, workingWords,
    /** THE row renderer's context (src/lib/user-todos-row.js) — the words,
     *  names and the live verdict; a surface passes it (or a copy with its flags) */
    rowCtx: { t, nameFor, wordsOf, detailOf, foldOf, replyState, optionsOf: optionsFor, lang: resolveLang },
    /** Subscribe: `todos` (every snapshot, the store's order), `live` (an
     *  active-sessions payload was ingested), `status` (the board statuses
     *  moved). A surface that closes passes its AbortSignal (or calls the
     *  returned off). */
    on(kind, fn, { signal } = {}) {
      const set = listeners[kind];
      if (!set || typeof fn !== 'function') throw new Error(`inboxModel.on: unknown event ${kind}`);
      set.add(fn);
      const off = () => set.delete(fn);
      if (signal) { if (signal.aborted) off(); else signal.addEventListener('abort', off, { once: true }); }
      return off;
    },
  };
  model.rowCtx.replyBox = replyBox; // the row's box (lane inbox-reply-dead-session): never disabled — the fact said, an ended conversation reopened
  model.rowCtx.movedOf = (id) => moved.has(id) || pressSaid.has(id); model.rowCtx.movedWords = movedWords;
  model.rowCtx.isWorking = isWorking; model.rowCtx.workingWords = workingWords;   // r10911: every repaint draws the press in flight   // r10866: the row's one line (user-todos-row.js movedLine)
  app._inboxModel = model;
  return model;
}
