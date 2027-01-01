/**
 * inbox-window-layout.js — PURE (imports nothing, DOM-free): the For-you
 * WINDOW's arithmetic (docs/design-user-inbox-reply.md §9, 2026-09-27).
 *
 * The owner: "有时候agent给我发好几条很长的消息，在这么小的面板很难review，给我做一个
 * 对长文本更友好的"展开详情"面板吧，可以打开一个独立窗口来查看和处理这个inbox里的消息。"
 * The window (src/lib/inbox-window.js) is a mail client over the SAME store and
 * the SAME row order the popup uses (user-todos-layout.js openLayout/nextLayout/
 * entriesFor/splitNotices/noticeGroups — one implementation); what is NEW about
 * it is decided here, so every rule is a table in scripts/test-inbox-window-model.mjs:
 *
 *   nextSelection(entries, resolvedId) — THE MAIL-CLIENT RULE: after THIS client
 *                                        resolved the selected item, the next OPEN
 *                                        entry below it, else the previous open one
 *                                        above it, else nothing
 *   holdSelection(entries, selectedId) — what stays selected when the list changes
 *                                        under it (a broadcast, a filter, a tab)
 *   paneMode(width, {touch})           — one pane or two (NARROW_PX, the ONE
 *                                        threshold) and the row floor on touch
 *   scopeRows(entries, {sessionKey, query, tab, textOf}) — the rows the left
 *                                        pane lists: the tab, the session scope,
 *                                        the text filter
 *   readOnSight(item)                  — a notice that asks nothing is READ by being read: on screen
 *                                        NOTICE_READ_MS in the pane, or left by ‹ back (lane inbox-fyi-mark-all)
 *   rowPreview(detail, max)            — the list row's one-line cut of the detail
 *                                        (plain words: markdown marks dropped)
 *   itemView(item, ctx)                — the right pane as STRUCTURE: its meta
 *                                        words (t and the word functions injected),
 *                                        the option chips, the reply verdict, the
 *                                        action row, the text Copy puts on the
 *                                        clipboard
 *
 * `entries` everywhere = the window's flat list in DISPLAY order, each
 * `{item, resolved, notice?, key?}` (the popup's entry shape — resolved = the
 * row left `open` and holds its slot until the next open).
 */

/** Below this width (CSS px of the window's content) the window shows ONE pane
 *  at a time — the list, or the item with a ‹ back button. Two panes need a
 *  list of ~260 px beside an item pane still wide enough to read prose. */
export const NARROW_PX = 620;
/** A list row's minimum height on a touch device (the house touch target). */
export const TOUCH_ROW_PX = 36;
/** The two list pages: the asks (needs you) and the for-your-information notices. */
export const TABS = Object.freeze(['actions', 'notices']);

/** A notice shown this long in the item pane is read (lane inbox-fyi-mark-all, the owner 2026-10-22: 「既然是仅供知晓
 *  还让我一个一个确认很弱智」) — long enough that arrowing past a row reads nothing, short enough that opening one does. */
export const NOTICE_READ_MS = 1500;

/** THE READ-ON-SIGHT RULE: an OPEN notice that asks nothing — no producer button (Check again, Show window,
 *  Re-authorize…), no option chips, no card, no door — is resolved by being read (the same status write as Mark done;
 *  the window does not move the selection). A notice that offers a button stays open until it is pressed or marked:
 *  resolving it under the reader's pointer would take the button away mid-read. */
export function readOnSight(item) {
  const i = item || {};
  return i.kind === 'notice' && i.status === 'open' && !i.action && !i.card && !i.open && !(Array.isArray(i.options) && i.options.length);
}

const idOf = (e) => (e && e.item ? e.item.id : null);
const isOpenEntry = (e) => !!(e && e.item && !e.resolved);

/**
 * THE MAIL-CLIENT RULE (§9): the user resolved `resolvedId` (Done / Dismiss /
 * a reply that resolved it) from this window. The selection moves to the next
 * OPEN entry after it in display order, else the previous open entry before
 * it, else nothing (null). The resolved entry itself is skipped whatever it
 * says — the call is made before the store's broadcast arrives, while the
 * list still shows it open. An id the list does not hold ⇒ the first open
 * entry (or null).
 */
export function nextSelection(entries, resolvedId) {
  const list = (Array.isArray(entries) ? entries : []).filter((e) => e && e.item);
  const at = list.findIndex((e) => idOf(e) === resolvedId);
  if (at < 0) { const first = list.find(isOpenEntry); return first ? idOf(first) : null; }
  for (let k = at + 1; k < list.length; k++) if (isOpenEntry(list[k]) && idOf(list[k]) !== resolvedId) return idOf(list[k]);
  for (let k = at - 1; k >= 0; k--) if (isOpenEntry(list[k]) && idOf(list[k]) !== resolvedId) return idOf(list[k]);
  return null;
}

/**
 * What stays selected when the list changes under the selection (a broadcast,
 * the filter, a tab, the scope): the same id while the list still shows it —
 * open OR resolved in place (a row another client resolved stays readable,
 * dimmed: the selection never jumps away from what the user is reading) —
 * else the first OPEN entry, else null (a resolved row is never selected by
 * itself).
 */
export function holdSelection(entries, selectedId) {
  const list = (Array.isArray(entries) ? entries : []).filter((e) => e && e.item);
  if (selectedId != null && list.some((e) => idOf(e) === selectedId)) return selectedId;
  const first = list.find(isOpenEntry);
  return first ? idOf(first) : null;
}

/**
 * One pane or two. `width` = the window content's measured width in CSS px;
 * unmeasurable (0 / NaN — a minimized or display:none window) ⇒ null: keep
 * the mode you have (a hidden window must not flip to one pane and back).
 * `touch` (a coarse pointer) lifts every list row to TOUCH_ROW_PX.
 * @returns {{mode: 'single'|'split', rowMin: number}|null}
 */
export function paneMode(width, { touch = false } = {}) {
  const w = Number(width);
  if (!Number.isFinite(w) || w <= 0) return null;
  return { mode: w < NARROW_PX ? 'single' : 'split', rowMin: touch ? TOUCH_ROW_PX : 0 };
}

/** WHICH OF THE TWO A WINDOW SHOWS AS ITS WIDTH IS MEASURED (row B-5418): with both panes drawn there is no choice (`list` is kept for
 *  the day it gets narrow). With one, an item that a door named before the window had a width (`asked`: a phone draws it first and
 *  measures it behind) is what the person came for, as long as it is the one selected; anything else stays as it stands. */
export function viewAsMeasured({ mode, was, view, asked = null, selected = null } = {}) {
  if (mode !== 'single') return mode === was ? view : 'list';
  return asked && asked === selected ? 'item' : view;
}

/** The text the filter searches when the caller does not word the item itself. */
const defaultText = (i) => [i.text, i.detail, i.sessionName, ...(Array.isArray(i.options) ? i.options : [])].filter((x) => typeof x === 'string').join('\n');

/**
 * The rows the left pane lists, in the order given:
 *   tab        'actions' ⇒ entries NOT marked `notice`; 'notices' ⇒ only those;
 *              anything else ⇒ both
 *   sessionKey a key or a list of keys (one session answers for its
 *              `<backend>:<id>` AND `webui:<id>` keys); empty ⇒ every session
 *   query      whitespace-separated terms, case-insensitive, EVERY term must
 *              appear in `textOf(item, entry)` (the caller words it — the
 *              device's own t() words of an i18n item, the session name)
 */
export function scopeRows(entries, { sessionKey = null, query = '', tab = null, textOf = null } = {}) {
  const keys = Array.isArray(sessionKey) ? sessionKey.filter((k) => typeof k === 'string' && k) : (typeof sessionKey === 'string' && sessionKey ? [sessionKey] : []);
  const ks = new Set(keys);
  const terms = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const words = typeof textOf === 'function' ? textOf : (i) => defaultText(i);
  return (Array.isArray(entries) ? entries : []).filter((e) => {
    if (!e || !e.item) return false;
    if (tab === 'actions' && e.notice) return false;
    if (tab === 'notices' && !e.notice) return false;
    if (ks.size && !ks.has(e.item.sessionKey)) return false;
    if (terms.length) {
      const hay = String(words(e.item, e) || '').toLowerCase();
      if (!terms.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/**
 * THE LIST ROW'S CUT FORM of a detail: its first non-blank line, verbatim
 * (lane foryou-honest: no markdown mark is dropped any more — the pane is no
 * longer markdown, and the strip ate the agent's `__tests__/`), cut at `max`
 * with an ellipsis. The pane shows the whole text; this is only the row's hint.
 */
export function rowPreview(detail, max = 160) {
  // lane foryou-honest (P1-2): the words EXACTLY as written — no markdown mark is stripped (the strip made the agent's
  // `B __tests__/` read «B tests__/»); the pane draws the same words through the tray's renderer
  // lane ui-language (the walk's for-you-6, 主开发's ruling: the pane stays never-markdown; the LIST subtitle drops the line's
  // LEADING heading / quote mark and a `…` pair's backticks — never an underscore: `B __tests__/` stays as written)
  const plain = (String(detail || '').split('\n').find((l) => l.trim()) || '').trim().replace(/^(?:#{1,6}|>)\s+/, '').replace(/`([^`\n]+)`/g, '$1');
  return plain.length > max ? plain.slice(0, Math.max(0, max - 1)).trimEnd() + '…' : plain;
}

const URGENCIES = ['low', 'normal', 'high', 'urgent'];
/** lane vault-standing-request r8: a run card's «Allow for 1 hour» is drawn only beside its words — the door's `facts.window`
 *  (a card whose facts the store dropped offers none). */
const windowWordsFiled = (i) => { const w = i && i.facts && typeof i.facts === 'object' ? i.facts['window'] : null; return !!(w && typeof w === 'object' && w.offered === true); };

/**
 * THE ITEM PANE AS STRUCTURE. `ctx` (every word injected, so the rules are a
 * table and the window only paints):
 *   t, words (the item's title as the device words it), detail, name (the
 *   session's display name), origin ({origin, label} — the producer, label an
 *   English t() key), notice (bool), resolved (bool — the entry's view, which
 *   may lead the item's own status by a broadcast), reply ({show, enabled,
 *   why, code} — replyButtonState), ago(ts), expires(ts), resolvedBy(by), endCode(item) (r8),
 *   detailState ('whole' | 'loading' | 'failed' — a resolved item's snapshot
 *   carries a 300-char preview; the window loads the rest) + loadError;
 *   settingAsk ({press} — lane setting-doors pick 2: a proposed change's verdict against the value NOW, the caller's reading);
 *   proposalAsk ({end} — lane login-request-card piece 3b: a proposal card, its kind — the caller's reading).
 * Returns {id, sessionKey, title, detail, name, urgency, notice, resolved,
 *   status, meta:[{kind, text}], replied, youSaid (every reply's line, the last one last), options:[{idx, label}],
 *   reply:{show, enabled, why}, actions:[id…], producer, copy,
 *   cut: null | {state:'loading'|'failed', text}} (the sentence under a
 *   detail that is not yet whole — never silent).
 *   actions: open ⇒ reply? (only with a reply surface) · done · dismiss ·
 *   copy · producer?; resolved ⇒ reopen · copy. The reply box, the chips and
 *   the producer's button exist only while the item is OPEN (a resolved item
 *   is reopened first, the popup's rule) — save for a box that is in the
 *   person's hand as its question closes (ctx.inHand, row B-5418).
 */
export function itemView(item, ctx = {}) {
  const t = typeof ctx.t === 'function' ? ctx.t : (s) => s;
  const i = item || {};
  const resolved = !!ctx.resolved || (typeof i.status === 'string' && i.status !== 'open');
  const notice = !!ctx.notice;
  const urgency = URGENCIES.includes(i.urgency) ? i.urgency : 'normal';
  const meta = [];
  if (resolved) {
    const by = typeof ctx.resolvedBy === 'function' ? ctx.resolvedBy(i.resolvedBy, i) : '';
    meta.push({ kind: 'status', text: typeof ctx.statusWords === 'function' ? ctx.statusWords(i) : i.status === 'dismissed' ? t('dismissed') : t('done') }); // r3: a hidden pointer's words (the caller's)
    if (by) meta.push({ kind: 'by', text: by });
    const code = typeof ctx.endCode === 'function' ? ctx.endCode(i) : ''; // r8: an end the client cannot classify — its code beside «outcome unknown» (monospace)
    if (code) meta.push({ kind: 'code', text: code });
  } else {
    meta.push({ kind: notice ? 'notice' : 'urgency', text: notice ? t('notice') : t(urgency) });
  }
  if (typeof ctx.ago === 'function' && Number.isFinite(i.createdAt)) meta.push({ kind: 'age', text: ctx.ago(i.createdAt) });
  if (!resolved && typeof ctx.expires === 'function') { const ex = ctx.expires(i.expiresAt); if (ex) meta.push({ kind: 'expires', text: ex }); }
  if (resolved && typeof ctx.ago === 'function' && Number.isFinite(i.resolvedAt)) meta.push({ kind: 'resolved-at', text: ctx.ago(i.resolvedAt) });
  if (ctx.origin && ctx.origin.label) meta.push({ kind: 'origin', text: t(ctx.origin.label) });
  // THE REPLY SURFACE: `why` is the one sentence the pane shows with it — a
  // box whose direct send the verdict refuses says the fact (the box itself is
  // never disabled: the window draws src/inbox-reply.js replyBoxView — an ended
  // conversation's send reopens it, lane inbox-reply-dead-session); an item with NO box says
  // where it is answered instead (a helper's card, the job panel) — except an
  // item that is not from an agent session at all (`no_session`: a login /
  // spend notice), where "nothing to reply to" would be noise on every pane.
  const rs = ctx.reply && typeof ctx.reply === 'object' ? ctx.reply : { show: false, enabled: false, why: '' };
  // design 009: an app install's ONE card — TWO buttons by its state (Install / Not now · Try again · Open once installed);
  // Reply, Mark done, Ignore, Copy and Clear content… behind its ⋯ (Reply opens the box only when asked for there)
  const card = i.action && i.action.type === 'app-install' && i.card && typeof i.card === 'object' ? i.card : null;
  const cardOpen = !!(card && card.state === 'done' && card.result && Array.isArray(card.result.rows) && card.result.rows.some((r) => r && r.id));
  // row B-5418: A QUESTION THAT CLOSES UNDER THE PERSON'S HAND (`ctx.inHand`, the caller's reading: words, a picture or the caret in its
  // box): the box stays, its send with it, and `over` is what stands above it, the record's own words: that it is done, and by whom
  // (whoever leads the team answered: what it said too). The words still go out, as the tray's do: the item's end is not touched by them
  const late = resolved && !!ctx.inHand && !!rs.show;
  const ledTo = late && i.resolvedBy === 'lead' && i.leadAnswer && typeof i.leadAnswer.text === 'string' ? i.leadAnswer.text : '';
  const reply = late ? { show: true, enabled: !!rs.enabled, why: rs.enabled ? '' : String(rs.why || ''), over: [...meta.filter((m) => m.kind === 'status' || m.kind === 'by').map((m) => m.text), ...(ledTo ? [ledTo.length > 200 ? ledTo.slice(0, 200) + '…' : ledTo] : [])].join(' · ') }
    : card && !ctx.replyOpen ? { show: false, enabled: false, why: '' } : resolved ? { show: false, enabled: false, why: '' }
    : rs.show ? { show: true, enabled: !!rs.enabled, why: rs.enabled ? '' : String(rs.why || '') }
    : { show: false, enabled: false, why: rs.code && rs.code !== 'no_session' ? String(rs.why || '') : '', code: rs.code ? String(rs.code) : '' }; // lane ui-needs-a-button: the code rides (a parked ask's door is drawn off card_item)
  const optList = Array.isArray(ctx.options) ? ctx.options : Array.isArray(i.options) ? i.options : []; // lane foryou-honest: ctx.options = the model's (explicit, else the detail's parsed — PURE src/ask-options.js)
  const options = !resolved && reply.show ? optList.map((label, idx) => ({ idx, label: String(label) })) : [];
  const producer = !resolved && i.action && i.action.type === 'reset-credit' && i.action.accountKey
    ? { type: 'reset-credit', accountKey: i.action.accountKey, sessionId: i.action.sessionId || null } : null;
  // lane-pairing ⑥: an exit's "ask me each time" item is answered HERE — Allow / Deny first (never a producer button)
  const exitAsk = !resolved && i.action && i.action.type === 'exit-run-ask' && i.action.askId ? { askId: i.action.askId, cmd: String(i.action.cmd || '') } : null;
  // lane hub-act-ask: a hub act held on a cluster instance — Allow once / Always on this machine / Deny, first
    const hubAsk = !resolved && i.action && (i.action.type === 'hub-act-ask' || i.action.type === 'automation-ask' || i.action.type === 'pool-cross-provider' || i.action.type === 'pool-bound-move' || i.action.type === 'vault-run-ask' || i.action.type === 'vault-grant-ask' || i.action.type === 'vault-words-ask' || i.action.type === 'vault-job-ask' || i.action.type === 'sign-in-ask' || i.action.type === 'team-ask') && i.action.askId && !i.action.saving ? { askId: String(i.action.askId), type: i.action.type, always: i.action.always !== false && !i.action.late, window: i.action.window === true && !i.action.late && windowWordsFiled(i), standing: i.action.standing === true, command: i.action.command === true, lost: !!(i.action.late && i.action.restartLost === true), groups: String(i.action.groups || '').split(' ').filter(Boolean) } : null;   // lane key-instance-scope: an automation card's Task Groups (its 这些岗位的会话 choice) // lane vault-run-door: an agent's run held on its card (no «always» for a shell / an interpreter / an unknown destination) // q-053 P0b: a pool's cross-provider card too (Always = this pool) // design q-046: a held automation call answers the same three ways // lane wake-approve-card r8: a LATE card (`action.late`) never «always» — its door refuses it
  // lane vault-paste-request: an agent's request for a secret — Paste and save… (THE box, as a dialog) / Refuse, first
  const secretAsk = !resolved && i.action && i.action.type === 'secret-request' && i.action.requestId && !i.action.saving ? { requestId: String(i.action.requestId) } : null;
  // lane browser-propose: the agent's browser proposal is answered HERE too — Approve / Reject first (the plan is the detail)
  const proposal = !resolved && i.action && (i.action.type === 'browser-proposal' || i.action.type === 'channel-watch-request' || i.action.type === 'channel-access-request') && i.action.id ? { id: i.action.id, shown: String(i.action.shown || '') } : null;   // lane channel-agent-watch: an agent's wake request too
  // Layer 0 apps: an agent's install proposal — Install… (THE install dialog, the plan first) / Not now, answered here too
  const appAsk = !resolved && i.action && i.action.type === 'app-install' && i.action.id ? { id: i.action.id, host: i.action.host || 'local' } : null;
  // lane browser-unresponsive: a hung browser's ONE item carries its way out — Restart, first (the profile's id only)
  const restartAsk = !resolved && i.action && i.action.type === 'browser-restart' && i.action.profileId ? { profileId: String(i.action.profileId) } : null;
  // a row that DECLARES its buttons (foryou-actions buttonsOf — lane queued-is-not-woke's messages-waiting: Open the conversation), first
  const rowBtns = !resolved && i.action && typeof ctx.buttonsOf === 'function' ? ctx.buttonsOf(i.action.type, i.action) : null;   // the caller hands the registry's reader in (this file imports nothing)
  // B-0b8c (lane browser-probe-transient): the browser version could not be read — Check again (one probe now), first
  // …and (lane cli-self-measure) a held Claude Code's check failed / could not run / was stopped — Check again (the hub's own check once more): ONE verb family
  // …and (B-5ce7) a parked mount — Reconnect (its row names the verb), the same family
  const checkAsk = !resolved && i.action && (i.action.type === 'browser-floor-check' || i.action.type === 'cli-check-again' || i.action.type === 'mount-reconnect' || i.action.type === 'queued-file-unread' || i.action.type === 'usage-reading-unread' || i.action.type === 'readings-unproven' || i.action.type === 'urgent-many' || i.action.type === 'channel-store-damaged') ? i.action.type : null;   // B-f276 1b: a damaged channels file's Start it empty
  // lane channel-names-readable: a channel account's sign-in lacks a permission — Re-authorize…, first
  const reauthAsk = !resolved && i.action && i.action.type === 'channel-reauth' && i.action.adapterId ? { adapterId: String(i.action.adapterId) } : null;
  const cardActs = !card ? null : resolved ? [...(late ? ['reply'] : []), ...(cardOpen ? ['app-open'] : []), 'reopen', 'copy']
    : card.state === 'installing' ? ['more'] : card.state === 'failed' ? ['app-retry', 'more'] : card.state === 'done' ? [...(cardOpen ? ['app-open'] : []), 'more'] : ['app-install', 'app-reject', 'more'];
  // lane app-display-notify-sink: an app's notification that needs the person — Show window, first (the app's id only)
  const appNoteAsk = !resolved && i.action && i.action.type === 'desktop-app-notify' && i.action.appId ? { appId: String(i.action.appId) } : null;
  // lane controls-that-lie: an ask that names a GRANT carries the grant — «Let this conversation use …», first (it DOES it)
  const grantAsk = !resolved && !i.clearedAt && i.action && i.action.type === 'browser-grant' && i.action.profileId ? { profileId: String(i.action.profileId), label: String(i.action.label || i.action.profileId) } : null;
  // lane setting-doors pick 2: an ask that PROPOSES one change of one setting — its ONE press («Raise to 1600 until 22:00»), first,
  // only while THE verdict against the value NOW allows it (`ctx.settingAsk` = the caller's reading, user-todos-row settingCardOf —
  // this file imports nothing); a change that cannot be pressed says why in its box, never a button
  const settingAsk = !resolved && !i.clearedAt && ctx.settingAsk && typeof ctx.settingAsk === 'object' ? { press: !!ctx.settingAsk.press } : null;
  // lane ui-needs-a-button pick 6: A POINTER'S DOOR its registry row declares (`ctx.door` — the caller asks foryou-actions doorOf;
  // this file imports nothing): ONE button that opens where its question lives («Open the Outbox»), first; its closers stay
  const door = !resolved && ctx.door && typeof ctx.door === 'object' && typeof ctx.door.verb === 'string' && ctx.door.verb
    ? { opens: String(ctx.door.opens || ''), verb: ctx.door.verb, title: String(ctx.door.title || ctx.door.verb) } : null;
  // lane login-request-card (piece 3b): THE PROPOSAL CARD — «Terminate selected» · «Keep all» (the wake kind: «Allow the ticked ones» ·
  // «Keep all as they are»), first (`ctx.proposalAsk` = the caller's reading, user-todos-row proposalCardOf — {end}; this file imports nothing)
  const proposalAsk = !resolved && !i.clearedAt && ctx.proposalAsk && typeof ctx.proposalAsk === 'object' ? { end: !!ctx.proposalAsk.end } : null;
  const actions = resolved ? [...(late ? ['reply'] : []), 'reopen', 'copy'] : [...(door ? ['door'] : []), ...(settingAsk && settingAsk.press ? ['setting-press'] : []), ...(proposalAsk ? (proposalAsk.end ? ['endprop-go', 'endprop-keep'] : ['endprop-save', 'endprop-keep']) : []), ...(grantAsk ? ['browser-grant'] : []), ...(appNoteAsk ? ['desktop-app-show'] : []), ...(restartAsk ? ['browser-restart'] : []), ...(rowBtns ? rowBtns.map((b) => 'btn:' + b.answer) : []), ...(checkAsk ? [checkAsk] : []), ...(reauthAsk ? ['channel-reauth'] : []), ...(exitAsk ? ['exit-allow', 'exit-deny'] : []), ...(hubAsk && hubAsk.type === 'vault-job-ask' ? ['job-allow', 'hub-deny'] : hubAsk && hubAsk.type === 'vault-words-ask' ? ['words-allow', 'hub-deny'] : hubAsk && hubAsk.type === 'team-ask' ? ['team-allow', 'hub-deny'] : hubAsk && hubAsk.type === 'vault-grant-ask' && hubAsk.standing ? ['grant-standing', 'hub-deny'] : hubAsk ? ['hub-once', ...(hubAsk.type === 'vault-grant-ask' ? ['grant-8h'] : hubAsk.type === 'vault-run-ask' ? [...(hubAsk.window ? ['shape-window'] : []), ...(hubAsk.always ? ['shape-always'] : [])] : [hubAsk.type === 'automation-ask' ? 'auto-always' : hubAsk.type === 'pool-cross-provider' ? 'pool-always' : hubAsk.type === 'pool-bound-move' ? 'pool-bound-always' : 'hub-always']), 'hub-deny'] : []), ...(secretAsk ? ['secret-paste', 'secret-deny'] : []), ...(proposal ? ['proposal-approve', 'proposal-reject'] : []), ...(appAsk ? ['app-install', 'app-reject'] : []), ...(reply.show ? ['reply'] : []), 'done', 'dismiss', 'copy', ...(producer ? ['producer'] : [])];
  // row B-5418: one of a team asks (`ctx.team`, the caller's reading: src/team-answer.js): behind the answer that lasts stands the one that gives the same to nobody else of its team
  if (!resolved && ctx.team) for (const a of ['browser-grant', 'auto-always', 'shape-always', 'grant-standing', 'proposal-approve']) if (actions.includes(a)) actions.splice(actions.indexOf(a) + 1, 0, `${a}-alone`);
  if (hubAsk && hubAsk.lost) actions.splice(actions.indexOf('hub-once'), 1);   // lane wake-approve-card r8: a LATE run card after a restart (vault-agent-own r23 `restartLost`) — an Allow would mint nothing: 拒绝 alone
  // lane wake-approve-card r2: A DECISION ROW HAS TWO VERBS — `ctx.closers` (the caller asks the registry's closersOf; this file
  // imports nothing): false / [] draws no Mark done / Dismiss beside its Approve / Deny, and no Reopen once it is decided;
  // r3: ['hide'] = A POINTER — its Dismiss is «Hide» (no Mark done; nothing once hidden — it comes back by itself)
  const closers = Array.isArray(ctx.closers) ? ctx.closers : ctx.closers === false ? [] : null;
  const verbs = !closers ? actions : actions.flatMap((a) => (a !== 'done' && a !== 'dismiss' && a !== 'reopen' ? [a] : closers.includes(a) ? [a] : a === 'dismiss' && closers.includes('hide') ? ['hide'] : []));
  const title = String(ctx.words != null ? ctx.words : (i.text || ''));
  const detail = String(ctx.detail != null ? ctx.detail : (i.detail || ''));
  // B-51dd: what the reply said — its text, the pictures it carried, or both (user-todos-row.js replyWords' words; this file imports nothing)
  const repliedBy = (r) => { const text = r && typeof r.text === 'string' ? r.text : '', pics = r && Number(r.pictures) > 0 ? t('{n} picture(s)', { n: Number(r.pictures) }) : ''; return (text && pics ? `${text} · ${pics}` : text || pics) || null; };
  const replied = repliedBy(i.reply), repliedBefore = ((i.reply && Array.isArray(i.reply.before) && i.reply.before) || []).map(repliedBy).filter(Boolean);   // row B-5418: …and what was answered before it, the earliest first
  const youSaid = [...repliedBefore, ...(replied ? [replied] : [])].map((text) => t('You replied: {text}', { text })).join('\n');
  const copy = title + (detail ? '\n\n' + detail : '') + (youSaid ? '\n\n---\n\n' + youSaid : '');
  // THE CUT SENTENCE: a detail that is a preview says so while the rest loads, and names the
  // reason when it could not be loaded — the pane never shows 300 chars as if they were all
  const state = ctx.detailState === 'loading' || ctx.detailState === 'failed' ? ctx.detailState : 'whole';
  const cut = state === 'whole' ? null
    : state === 'loading' ? { state, text: t('Showing the first {n} characters — loading the rest…', { n: detail.length }) }
    : { state, text: t('Could not load the rest of the text: {why}', { why: String(ctx.loadError || '') }) };
  return {
    id: i.id || null, sessionKey: i.sessionKey || null, title, detail, name: String(ctx.name || ''),
    urgency: resolved || notice ? '' : urgency, notice, resolved, status: resolved ? (i.status === 'dismissed' ? 'dismissed' : 'done') : 'open',
    meta, replied, youSaid, options, reply, actions: cardActs || verbs, producer, exitAsk, hubAsk, proposal, appAsk, restartAsk, grantAsk, settingAsk, door, copy, cut,
  };
}
