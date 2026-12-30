// A MUTED CONVERSATION, TASK GROUP OR DESKTOP ON THIS PAGE (主开发 r19459 / r19462, the owner's wish: «switch off the blinking of one desktop,
// silence a conversation or a Task Group»).
//
// The mark stands where the thing itself is kept, so every screen has it: a conversation's with its own settings (user-state
// `sessionConfigs[key].muted`), a Task Group's in its record (`muted`: for all its conversations, those of its teams and of the groups under
// it too), a desktop's in its record (`desktopMeta[].muted`: for every window on it). What a wait then shows is ONE decision (src/desktop-switch.js
// waitSign); here is who muted a window, the mark that says so, and the one place that writes a window's `_muted` / `_asks` (sync, first in the
// taskbar's funnel: every change of a sign goes through that). A mute takes away the blink and the pop-up, never the fact: For you keeps its
// item, and what waits for an answer keeps a still yellow point.
import { t } from './i18n.js';
import { escHtml } from './utils.js';
import { UI_ICONS } from './icons.js';
import { windowSign, windowWaits } from '../desktop-switch.js';
import { terminalOnly } from './agent-meta.js';
import { conversationOf, sessionOf } from './desktop-record.js';

/** a row or a tile wears a sign: it blinks, or it stands still in yellow, or neither */
export function wearSign(el, sign) { el.classList.toggle('waiting', sign === 'blinking'); el.classList.toggle('wait-still', sign === 'steady'); }

const RULE = () => t('A finished turn neither blinks nor pops up. A question still stands here and in For you.');
/** what the struck bell says when the pointer rests on it: who muted it (`by`: 'self' | 'group' | 'desktop'), whether it waits for an answer now; `unsaid` = a terminal whose program gives no word of itself: that it is idle is all that is known */
export function muteWords({ by = 'self', name = '' } = {}, sign = 'none', unsaid = false) {
  const who = by === 'group' ? t('Muted with the Task Group “{name}”', { name }) : by === 'desktop' ? t('Muted with its desktop') : t('Muted');
  return [sign !== 'steady' ? '' : unsaid ? t('It is idle. Whether it waits for an answer is not known here') : t('It waits for your answer'), who, RULE()].filter(Boolean).join(' · ');
}
/** the struck bell as text, for a row that is written as text: a card's name, a group's head, a desktop's name */
export const muteBell = (words = '') => `<span class="mute-mark" role="img" title="${escHtml(words)}" aria-label="${escHtml(words)}">${UI_ICONS.bellOff}</span>`;
/** a window's mark, before its title (a long title never cuts it off): the bell where the conversation or its group is muted, the still point where
 *  it waits for an answer; null = none. A window muted with its desktop has no bell of its own: the desktop has it */
export function windowMark(win) {
  const m = win && win._muted, sign = windowSign(win), bell = !!m && m.by !== 'desktop';
  if (!m || (!bell && sign !== 'steady')) return null;
  const el = document.createElement('span'), words = muteWords(m, sign, win._unsaid); el.className = 'mute-mark'; el.dataset.key = `${m.by}:${m.name || ''}:${sign}${win._unsaid ? ':unsaid' : ''}`;
  if (bell) el.innerHTML = UI_ICONS.bellOff;
  if (sign === 'steady') el.append(document.createElement('i'));
  el.title = words; el.setAttribute('role', 'img'); el.setAttribute('aria-label', words);
  return el;
}

/** the names one conversation goes by: its own, its live session's (`webui:`), and the one its settings stand under while it has no id of its own yet */
const namesFor = (backend, id, live) => [id && `${backend || 'claude'}:${id}`, live && `webui:${live}`, live && `${backend || 'claude'}:${live}`].filter(Boolean);
const namesOfWin = (w) => { const spec = w._openSpec || {}; return namesFor(spec.backend, spec.backendSessionId, spec.serverId); };
const namesOfRow = (s) => [...(s.sessionKey ? [s.sessionKey] : []), ...namesFor(s.backend, s.sessionId, s.webuiId)];
const namesOfHeld = (e) => namesFor(e.backend || (e.openSpec || {}).backend, conversationOf(e), sessionOf(e));   // (an entry of a desktop's record: src/lib/desktop-record.js)
/** may a terminal's window wait for an answer: its program says so, but for a menu that the person opened; or it says nothing at all (an older build, the question of
 *  trust, another program) and stands idle: whether that turn is over or it asks, nobody here can tell. A plain shell asks nothing */
const terminalAsks = (w) => !!w._says && w._says.is === 'waiting' && w._says.kind !== 'dialog';
const terminalSilent = (w) => !w._says && w.type === 'terminal' && !terminalOnly((w._openSpec || {}).backend) && windowWaits(w);

/** `rowOf(win)` = the list's row of a window's conversation (taskbar.js sessionForWin) */
export function createMutes(app, { rowOf = () => null } = {}) {
  const side = () => app.sidebar || {}, groups = () => (Array.isArray(side()._tasks) ? side()._tasks : []);
  /** the groups whose conversations are muted, each with the one that has the mark: a muted one, and whatever stands under it; and what a membership is asked by, read once */
  const mutedGroups = () => {
    const marked = groups().filter((g) => g && g.muted === true && !g.archived); if (!marked.length) return [];
    return groups().filter((g) => g && !g.archived).map((g) => [g, g.muted === true ? g : marked.find((m) => Array.isArray(g.ancestors) && g.ancestors.includes(m.id))]).filter(([, m]) => m).map(([g, m]) => [g, m, side()._groupFacts?.(g, true)]);
  };
  const byKey = (key) => ((side()._sessionConfigs || {})[key] || {}).muted === true;
  /** WHO IS MUTED NOW, read once a pass: where nothing is, no window and no row is looked at. `on(names)`: does a conversation stand on muted desktops alone? A desktop that this
   *  page has not opened yet has no window here: its record names what stands on it */
  function facts() {
    const under = mutedGroups(), desks = new Set((app.desktopManager?.desktops || []).filter((d) => d && d.muted).map((d) => d.id)); let at = null;
    const stands = () => {
      const m = new Map(), put = (names, desk) => { for (const n of names) m.set(n, (m.get(n) || new Set()).add(desk)); }, all = app.wm?.windows || new Map();
      for (const w of all.values()) if (w._desktopId) put(namesOfWin(w), ((w._tabChain && all.get(w._tabChain.tabs[0])) || w)._desktopId);
      for (const [desk, rec] of app.desktopManager?._savedStates || []) for (const e of (rec && rec.windows) || []) if (e && !all.has(e.winId || e.id)) put(namesOfHeld(e), desk);
      return m;
    };
    return { under, desks, on: (names) => { if (!desks.size) return false; at = at || stands(); const ids = names.flatMap((n) => [...(at.get(n) || [])]); return ids.length > 0 && ids.every((d) => desks.has(d)); } };
  }
  let pass = null; const read = () => { if (!pass) { pass = facts(); queueMicrotask(() => { pass = null; }); } return pass; };
  /** who muted the conversation of this row of the list, or null: its own mark, or its Task Group's */
  function session(s, f = read()) {
    if (!s) return null;
    if ((side().getSessionConfig?.(s) || {}).muted === true) return { by: 'self' };
    const hit = f.under.find(([g, , asked]) => side()._membership?.(g, s, asked)); return hit ? { by: 'group', name: hit[1].title || '' } : null;
  }
  /** …of this window: its conversation's own mark, its group's, its desktop's (a tab stands on the desktop of its group's first window) */
  function window(win, f = read()) {
    if (!win) return null;
    if (namesOfWin(win).some(byKey)) return { by: 'self' };
    if (f.under.length) { const m = session(rowOf(win), f); if (m) return m; }
    const frame = (win._tabChain && app.wm?.windows?.get(win._tabChain.tabs[0])) || win;
    return f.desks.has(frame._desktopId) ? { by: 'desktop' } : null;
  }
  /** is the conversation of this row quiet: by itself, by its group, or because it stands on muted desktops alone */
  const quiet = (s) => !!s && (!!session(s) || read().on(namesOfRow(s)));
  /** …the one that goes by one of these names: whose an item of For you is, or whom it is about. Such an item comes without a pop-up */
  function arrives(...keys) {
    return keys.some((key) => {
      if (typeof key !== 'string' || !key.includes(':')) return false; if (byKey(key)) return true;
      const f = read(); if (!f.under.length && !f.desks.size) return false;
      const live = key.startsWith('webui:') ? key.slice(6) : '', s = (side()._allSessions || []).find((x) => x && (live ? x.webuiId === live : side()._getSessionStateKey?.(x) === key));
      return s ? quiet(s) : f.on([key]);
    });
  }
  /** THE ONE WRITER of what a window's sign is judged by, and of what its title bar draws */
  let drawn = '[[],[]]';
  function sync() {
    pass = null; const f = read(); let moved = false;
    for (const w of app.wm?.windows?.values?.() || []) {
      const m = window(w, f), was = w._muted || null;
      if (!m && !was) continue;
      moved = moved || !m !== !was;
      const asks = !!m && ((w._inboxBadge && w._inboxBadge.count > 0) || terminalAsks(w)); w._unsaid = !!m && !asks && terminalSilent(w); w._muted = m; w._asks = asks || w._unsaid;
      if (m) w.element.dataset.wait = windowSign(w); else delete w.element.dataset.wait;
      app.wm.placeMute?.(w);
    }
    if (!app.sidebar) return;
    if (moved) { app.sidebar._lastAttnSig = null; if (app.sidebar._attnDrawn) app.sidebar._attnDrawn.rest = null; }   // the board's own signs are read again (refreshTaskAttention, same funnel), and it is drawn anew: it compares what it was drawn from, and a mute that changed is no waiting window and no status word (主开发 r19458)
    const now = JSON.stringify([[...f.desks].sort(), f.under.map(([g]) => g.id).sort()]); if (now !== drawn) { drawn = now; app.sidebar._render?.(); }   // …and the cards of whoever is muted that way: none of them pulses
  }
  return {
    sync, session, window, quiet, arrives, hides: (win) => windowSign(win) === 'none', group: (g) => !!g && read().under.some(([x]) => x.id === g.id), isMuted: (s) => (side().getSessionConfig?.(s) || {}).muted === true,
    /** a person's press, on this screen: kept with the conversation's settings, and so on every other one. `on` = what the pressed row said */
    mute(s, on = !this.isMuted(s)) { const sb = side(); if (this.isMuted(s) === on) return; sb.setSessionConfig(s, { ...(sb.getSessionConfig(s) || {}), muted: on || undefined }); sb._render?.(); app.updateTaskbar(); },
  };
}
