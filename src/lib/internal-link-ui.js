// THE PRESS OF A LINK OF THE SCHEME (lane login-request-card piece 1 — the design's «Internal links»; the owner, 2026-11-16: chat may
// carry VibeSpace-internal links that open a conversation or jump to a desktop). The plan is PURE (src/internal-link.js pressPlan — one
// table per target); every act here is the page's OWN door, none written twice: a built window → app.goToWinId (its desktop, its tab,
// the flash — the sidebar's, the window list's and For-you's go-to); a row on a desktop not built → desktopManager.switchTo + the same
// go-to; running with no window → app.attachSession, then a toast naming the desktop on show; ENDED with no window → the two-item menu
// («Resume here» = app.resumeSession with the row's own options, no first message · «Read its history» = app.viewSession); archived → a
// toast naming the door; a desktop → switchTo; a setting → app.openSettingAt; a team → app.openTeam. A PRESS ONLY NAVIGATES: nothing here sends, ends,
// archives or grants. Right-click / long-press = «Go» · «Copy link».
import { onlyRead } from './agent-meta.js';
import { t, tc } from './i18n.js';
import { showToast, showContextMenu, copyText } from './utils.js';
import { pressPlan, linkOf, teamRef } from '../internal-link.js'; // PURE (CJS): THE grammar + THE table of presses
import { sessionRowOf } from './user-todos-actions.js'; // THE row a conversation key names (the sidebar's own key derivation, exported once)
import { agentOptsOf } from './session-card.js'; // a row's resume / view options (ONE definition)
import { enterRow, windowOf } from './resume-pacer.js'; // row B-8c35: the window a row's conversation runs in
import { cardPressPlan } from '../card-address.js'; // PURE (CJS): r12613 B — what a press on this hub's own card does, by kind
import { currentRows as outboxRows } from './outbox-feed.js'; // r12613 B: the Outbox drafts the page holds
import { isTeam } from './team-model.js';
import { startNow } from './late-focus.js'; // B-c87d: the other-desktop go-to lands after the switch: it asks the late-focus door from the press's start
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place

const backendOf = (key) => { const i = String(key || '').indexOf(':'); return i > 0 ? String(key).slice(0, i) : ''; };
const idOf = (key) => { const i = String(key || '').indexOf(':'); return i > 0 ? String(key).slice(i + 1) : ''; };
const nameOfRow = (app, s) => nameOfConv(app.sidebar, s, { own: true });   // (it goes along with what is opened)

/** The window of conversation `key` built on this page (live or history) → its window id, or null. */
export function builtWindowOf(app, key, row = null) {
  const backend = backendOf(key), cid = idOf(key);
  for (const [winId, term] of app?.sessions || []) {
    const spec = app.wm?.windows?.get(winId)?._openSpec;
    if (spec && (spec.backend || 'claude') === backend && String(spec.backendSessionId || '') === cid) return winId;
    if (windowOf(row) && term?.sessionId === windowOf(row)) return winId;
  }
  return null;
}

/** the Task Group of a team's link, where it is one that somebody leads */
const teamOf = (app, ref) => { const g = app?.sidebar?._taskById?.(teamRef(ref).id); return g && isTeam(g) ? g : null; };

/** What this page knows of a target → { state: 'known' | 'unknown' | 'unsure', name }. `unsure` = the page has not read its list
 *  yet (a link drawn before the sidebar's first answer): drawn as a link with no name; the press asks again. */
export function targetOf(app, kind, ref) {
  if (kind === 'conversation') {
    const list = app?.sidebar?._allSessions;
    const row = sessionRowOf(app, ref);
    if (row) return { state: 'known', name: nameOfConv(app.sidebar, row) };
    if (builtWindowOf(app, ref)) return { state: 'known', name: '' };
    return { state: list && list.length ? 'unknown' : 'unsure', name: '' };
  }
  if (kind === 'desktop') {
    const desks = app?.desktopManager?.desktops || [];
    const d = desks.find((x) => x && x.id === ref);
    return d ? { state: 'known', name: d.name || '' } : { state: desks.length ? 'unknown' : 'unsure', name: '' };
  }
  if (kind === 'team') { const g = teamOf(app, ref); return g ? { state: 'known', name: g.title || '' } : { state: app?.sidebar?._tasksLoaded ? 'unknown' : 'unsure', name: '' }; }
  return { state: 'known', name: '' };
}

/** The page's facts for a press on `kind`/`ref` (pressPlan's input). */
export function pressFacts(app, kind, ref, opens = null) {   // `opens`: the line of a cleared chat, whose conversation lies on that chat's machine
  if (kind === 'desktop') return { has: (app?.desktopManager?.desktops || []).some((x) => x && x.id === ref) };
  if (kind === 'team') return { has: !!teamOf(app, ref) };
  if (kind !== 'conversation') return {};
  const listed = sessionRowOf(app, ref), s = listed && opens && (listed.host || null) !== (opens.host || null) ? null : listed;   // (a copy of the same id on another machine is not the one that was cleared)
  const win = builtWindowOf(app, ref, s);
  const dm = app?.desktopManager;
  const held = !win ? dm?.heldRowOf?.({ backend: backendOf(ref), backendSessionId: idOf(ref), hostId: s?.host || null }) : null;
  const heldDesk = held && held.desk && held.desk !== dm.activeDesktopId ? held.desk : null;
  let archived = false;
  try { archived = !!(s && app.sidebar?.isArchived?.(s)); } catch { }
  const row = s ? { live: !!windowOf(s), ended: s.status === 'stopped', archived, tmux: s.status === 'tmux' && !!s.tmuxTarget } : null;
  return { win, heldDesk, held, row, s };
}

const IO = { toast: showToast, menu: showContextMenu, copy: copyText, open: (href) => window.open(href, '_blank', 'noopener') };
/** Where a menu opens: the press's point — or, a keyboard Enter (a click with no point), under the link itself (`at.el`). */
const pointOf = (at = {}) => { if (at.x || at.y) return { x: at.x || 0, y: at.y || 0 }; const r = at.el && typeof at.el.getBoundingClientRect === 'function' ? at.el.getBoundingClientRect() : null; return r ? { x: r.left, y: r.bottom } : { x: 0, y: 0 }; };   // the page's own toast / menu / clipboard (a suite passes its recorders)

/** THE PRESS. `at` = {x, y} of the press (the ENDED-no-window menu opens there). → the plan's name (for the caller's log). `at.opens` = {name, cwd, host}: the line of a chat that was cleared
 *  (row B-8656), whose press opens the conversation before: one that has ended is shown at once, an archived one too, and so is one this page's list does not have yet, for the hub said that it is there. */
export function pressLink(app, kind, ref, at = {}, io = IO) {
  const f = pressFacts(app, kind, ref, at.opens);
  const plan = pressPlan(kind, f);
  const dm = app?.desktopManager;
  const s = f.s;
  if (at.opens && kind === 'conversation' && (plan === 'menu' || plan === 'archived' || plan === 'unknown')) {
    if (s) app.viewSession(s.sessionId, s.cwd, nameOfRow(app, s), agentOptsOf(s));
    else app.viewSession(idOf(ref), at.opens.cwd || '', at.opens.name || '', { backend: backendOf(ref), backendSessionId: idOf(ref), hostId: at.opens.host || undefined });
    return 'view';
  }
  if (plan === 'win') app.goToWinId(f.win);
  else if (plan === 'desk') { const at = startNow();   // B-c87d r945: the link's press hands its start (a composer left on the old desktop must not drop this go-to's focus)
    Promise.resolve(dm.switchTo(f.heldDesk)).then(() => { const w = f.held && app.wm?.windows?.get(f.held.id) ? f.held.id : builtWindowOf(app, ref, s); if (w) app.goToWinId(w, { since: at }); }); }
  else if (plan === 'attach') {
    if (s.runsIn) enterRow(app, s, nameOfRow(app, s)); else app.attachSession(s.webuiId, s.webuiName || nameOfRow(app, s), s.cwd, { mode: s.webuiMode, ...agentOptsOf(s) });
    const desk = (dm?.desktops || []).find((d) => d && d.id === dm.activeDesktopId);
    io.toast(t('Opened on {desktop} — it had no window.', { desktop: desk?.name || '' }));
  } else if (plan === 'menu') {
    const name = nameOfRow(app, s), opts = agentOptsOf(s), pt = pointOf(at);
    io.menu(pt.x, pt.y, [
      ...(onlyRead(s) ? [] : [{ label: tc('link', 'Resume here'), action: () => app.resumeSession(s.sessionId, s.cwd, name, opts) }]),
      { label: t('Read its history'), action: () => app.viewSession(s.sessionId, s.cwd, name, opts) },
    ]);
  } else if (plan === 'archived') io.toast(t('This conversation is archived — open it from the archived list in the sidebar.'));
  else if (plan === 'tmux') app.attachTmuxSession(s.tmuxTarget, nameOfRow(app, s), s.cwd);   // the sidebar's own road for a tmux pane
  else if (plan === 'outside') io.toast(t('This session is running outside VibeSpace'), { type: 'error' });
  else if (plan === 'switch') dm.switchTo(ref);
  else if (plan === 'settings') app.openSettingAt?.(ref);
  else if (plan === 'team') { const { id, tab, row } = teamRef(ref); app.openTeam(id, { tab: tab || 'talk', row }); }
  else io.toast(kind === 'desktop' ? t('unknown desktop') : kind === 'team' ? t('unknown team') : t('unknown conversation'), { type: 'error' });
  return plan;
}

/** r12613 B: does the page HOLD this card's item open? A For-you item in the panel's open list; a reach (rq-) or wake (wr-) request
 *  the open For-you item its id rides (app.foryouHeld, user-todos-panel); an Outbox draft awaiting approval in the feed the page holds. */
export function cardHeld(app, kind, id) {
  const held = app?.foryouHeld;
  if (kind === 'foryou') return !!held?.item?.(id);
  if (kind === 'request') return !!held?.request?.(id);
  if (kind === 'outbox') return (outboxRows().proposals || []).some((p) => p && p.id === id && p.state === 'awaiting-approval');
  return false;
}
/** THE PRESS OF THIS HUB's OWN CARD ADDRESS (r12613 B, 主开发 r12617): the item where the person already is — the For-you window
 *  at the item (the needs card's own door), the Outbox at the draft (its own show door) — or, by cardPressPlan, the one-card page
 *  in a new tab as before (`href` as written: an id the page does not hold, a frontend's pairing request). → the plan's name. */
export function pressCard(app, kind, id, href, at = {}, io = IO) {
  const plan = cardPressPlan(kind, cardHeld(app, kind, id));
  if (plan === 'foryou') app.openInbox({ itemId: kind === 'request' ? app.foryouHeld.request(id).id : id });
  else if (plan === 'outbox') app.openChannelOutbox({ show: id });
  else io.open(href);
  return plan;
}

/** Right-click / long-press: «Go» · «Copy link». `flash(words)` = the caller's own «Copied!». */
export function linkMenu(app, kind, ref, at = {}, flash = null, io = IO) {
  const pt = pointOf(at);
  io.menu(pt.x, pt.y, [
    { label: t('Go'), action: () => pressLink(app, kind, ref, at, io) },
    { label: t('Copy link'), action: () => Promise.resolve(io.copy(linkOf(kind, ref))).then(() => { if (flash) flash(t('Copied!')); }) },
  ]);
}
