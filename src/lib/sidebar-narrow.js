// THE LIST OF TASK GROUPS UNDER A SEARCH OR A FILTER (the owner's question of 2027-01-02 before a team of which nobody matched: «why is this placeholder shown here?»). The rows were always narrowed; the blocks were not: each group and each team stood there without anybody in it, a team said that
// its lead was not in the list, and a group that it had no conversations.
//   A BLOCK IS DRAWN where somebody of it matches, or where its own name does: then it is drawn whole, as ever, for that is what was looked for (a filter of agents or machines holds all the same)
//   OF A TEAM IN WHICH SOME MATCH, those are shown, unfolded, with how many of how many they are. What a press folds there holds while this search stands, and how the list stands without one is not touched
//   WHAT IS NOT DRAWN IS SAID IN ONE LINE at the end, with the press that clears what narrows the list. One that matches nobody at all says so there too
//   THE NUMBERS AT A HEAD ARE OF WHOEVER IS DRAWN UNDER IT. Who waits for the person and is not drawn is in no number of the list; the mark of the tab, For you and the notices ask everybody, as ever
//   A DRAG still reaches every group: while something is held that a group takes, those without a match stand below that line, by name alone
import { t as tr } from './i18n.js';
import { NON_ARCHIVED } from '../locate-verdict.js';
import { isTeam } from './team-model.js';

/** what narrows the list, by its own settings (sidebar.js _listFilterCtx) → { term, filter: does anything but the search } | null: it is whole. The main conversations alone is how it always stands; the board of the groups knows no filter of states */
export function narrowsOf(c) {
  const filter = !!((c.backendFilter || []).length || (c.hostFilter || []).length || (c.kindFilter && c.kindFilter !== 'primary') || (!c.tasksTab && (c.stoppedOnly || c.activeView || (c.statusOn || []).length < NON_ARCHIVED)));
  return c.term || filter ? { term: c.term || '', filter } : null;
}
/** the press that clears it, by what stands */
export const clearWord = (n) => (!n.filter ? tr('Clear search') : n.term ? tr('Clear search and filters') : tr('Clear filters'));
/** how many blocks are not drawn, in words. `hidden`: the groups themselves */
export function hiddenWord(hidden) {
  const n = hidden.length, teams = hidden.filter(isTeam).length; if (!n) return tr('No matching conversations');
  return !teams ? (n === 1 ? tr('1 more Task Group has no matching conversations') : tr('{n} more Task Groups have no matching conversations', { n })) : teams === n ? (n === 1 ? tr('1 more team has no matching conversations') : tr('{n} more teams have no matching conversations', { n })) : tr('{n} more Task Groups and teams have no matching conversations', { n });
}
const HELD = ['application/x-folder-path', 'application/x-session-id', 'application/x-session-key'];

export function installSidebarNarrow(Sidebar) {
  const proto = Sidebar.prototype;

  /** said once a draw, before anything is drawn (sidebar.js _renderInner): `_narrow` → { term, filter, named(group), rest(): the rows that all but the search lets through, folds: of the teams that are drawn in part, does this one stand open } | null */
  proto._narrowTo = function (ctx, sessions) {
    const n = narrowsOf(ctx), as = n ? JSON.stringify([n, ctx.backendFilter, ctx.hostFilter, ctx.kindFilter]) : ''; if (as !== this._narrowAs) { this._narrowAs = as; this._foldPressed = new Map(); } let rest = null;
    this._narrow = n && { ...n, folds: new Map(), named: (g) => !!n.term && String((g && g.title) || '').toLowerCase().includes(n.term), rest: () => rest || (rest = n.term ? this._filterSessions('').sessions : sessions) };
  };
  /** A BLOCK AS IT IS DRAWN NOW: _blockOf's (sidebar-team.js), with `names`: everybody that is of it, drawn or not · `older`: who was started there and is not in it (row B-16eb) · `shown`: is it drawn at all */
  proto._blockNow = function (task, teams, sessions) {
    const n = this._narrow, whole = !!n && n.named(task), rows = whole ? n.rest() : sessions, b = this._blockOf(task, teams, rows, n && !whole ? (g) => (n.named(g) ? n.rest() : sessions) : null), names = [...b.members.keys(), ...b.teams.flatMap((f) => f.names)];
    if (n) for (const f of b.teams) f.whole = whole || n.named(f.team);
    if (n && !whole) { b.teams = b.teams.filter((f) => f.whole || f.all.length); b.all = [...b.teams.flatMap((f) => f.all), ...b.own]; }
    const older = this._besideTeams(this._startedOlder(task, rows), b.teams); return { ...b, names, older, shown: !n || whole || !!(b.teams.length || b.own.length || older.length) };
  };
  /** …at the end of the list. `hidden`: the groups that are not drawn · `none`: nothing stands above it, so it says that nobody matches and counts no others · `says` false: the list has said already that nobody matches, and the press alone is missing */
  proto._narrowFoot = function (hidden = [], { says = true, none = false } = {}) {
    const n = this._narrow; if (!n) return; const foot = document.createElement('div'), press = document.createElement('button'); foot.className = 'empty-hint sidebar-kind-hint list-narrow-foot';
    if (says) { const words = document.createElement('span'); words.textContent = `${hiddenWord(none ? [] : hidden)} `; foot.appendChild(words); }
    press.type = 'button'; press.className = 'sidebar-kind-hint-btn'; press.textContent = clearWord(n); press.onclick = () => this._clearNarrow(); foot.appendChild(press); this.listEl.appendChild(foot);
    if (!hidden.length) return; const box = document.createElement('div'); box.className = 'narrow-drops';
    for (const g of hidden) { const row = document.createElement('div'), name = document.createElement('span'); row.className = 'folder-header narrow-drop'; name.className = 'folder-path'; name.style.direction = 'ltr'; name.textContent = g.title; row.appendChild(name); this._dropsInto(row, g.id, row); box.appendChild(row); }
    this.listEl.appendChild(box); this._heldHeard();
  };
  /** something is held over the list that a group takes: the rest of the groups stand there while it is (`drops-open`, style.css) */
  proto._heldHeard = function () {
    if (this._holdsHeard) return; this._holdsHeard = true; const list = this.listEl, show = (on) => list.classList.toggle('drops-open', on);
    for (const at of ['dragenter', 'dragover']) list.addEventListener(at, (e) => { if (HELD.some((x) => e.dataTransfer?.types?.includes(x))) show(true); }, true);   // (and at each move: a browser that does not say where the hand went takes every card for the way out)
    list.addEventListener('dragleave', (e) => { if (!list.contains(e.relatedTarget)) show(false); }); list.addEventListener('drop', () => show(false), true); document.addEventListener('dragend', () => show(false));
  };
}
