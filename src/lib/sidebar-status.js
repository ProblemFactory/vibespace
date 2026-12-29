// A STATUS WORD ON THE LIST (主开发 r19458, lane hub-loop-stalls). Each vibespace-status of each agent reaches every page, and one word drew the whole list of sessions anew: every card thrown away and built again,
// while the person's hand was on it. The hub's frame names whose word it is, so the word is written where it stands:
//   · THE CARD STAYS (renderSessionCard's `_statusNow`): its chip, the chip's hover, the colour of its urgency, its Mark line and, where it is open, its history. A folder that is out of sight draws its cards later, from
//     the words as they are then.
//   · ITS PLACE: a list whose order goes by status says so as it is drawn (`_ordered`), and is put in order again by moving the cards whose word it was. A row that a state filter lets in or out is another list: that alone
//     draws the whole of it.
//   · WHAT COUNTS THEM: the ⚠ at a group's head (`_attnNow`), the line of a team's lead (sidebar-team.js _teamsNow), the ⚠ of the tab (refreshTaskAttention).
//   · FRAMES OF ONE PICTURE ARE ONE: whatever came since the last picture of the screen is written once, right before the next. A page that nobody sees writes nothing until it is shown. A whole draw between has the words already.
// Gates: scripts/test-status-word.mjs (fast), the end of scripts/test-sidebar-scroll.mjs (the real page, 190 rows).

export function installSidebarStatus(Sidebar) {
  const proto = Sidebar.prototype;

  /** the words of these moved. `keys`: the names their records stand under; `cleared`: those of whose history something was cleared */
  proto._statusWords = function (keys, cleared = []) {
    const owed = this._statusOwed || (this._statusOwed = { keys: new Set(), cleared: new Set() });
    for (const k of keys) owed.keys.add(k);
    for (const k of cleared) { owed.keys.add(k); owed.cleared.add(k); }
    if (this._statusFrame) return;
    if (typeof requestAnimationFrame !== 'function') { this._statusWordsNow(); return; }
    this._statusFrame = requestAnimationFrame(() => { this._statusFrame = 0; this._statusWordsNow(); });
  };
  proto._statusWordsNow = function () {
    const owed = this._statusOwed; this._statusOwed = null;   // (null: a whole draw took them along, _render)
    if (owed && !this._patchStatuses(owed)) this._render();
    this.refreshTaskAttention();   // blocked counts feed the groups' attention
  };

  /** a list that stands in an order: `rows` as they are drawn in `box`, the first `n` of them put there by `sort` (in place); `then`: once they stand in another one */
  proto._ordered = function (box, rows, { n = rows.length, sort = (a) => this._sortSessions(a), then = null } = {}) { if (rows.length) (this._orders ||= []).push({ box, rows, n, sort, then }); };

  /** → false: it takes a whole draw */
  proto._patchStatuses = function ({ keys, cleared }) {
    const list = this.listEl; if (!list) return true;
    const under = (s, set) => set.has(this._statusKeyOf(s)) || (!!s.webuiId && set.has('webui:' + s.webuiId)), whose = (s) => under(s, keys);
    // (a row drawn a while ago: a terminal's own word is the one fact of it that moves without a draw, sidebar.js _saysMoved)
    const live = new Map(); for (const s of this._allSessions || []) if (s.webuiId) live.set(s.webuiId, s);
    const now = (s) => { const l = s.webuiId ? live.get(s.webuiId) : null; if (l && l !== s) s.says = l.says; return s; };
    const flat = this._flatRows;   // the flat list under a state filter: who of `rows` is on it
    if (flat && flat.box.isConnected) { const waiting = this._waitingSet(); if (flat.rows.some((s) => whose(s) && flat.on.has(s) !== this._taskViewMatch(now(s), waiting))) return false; }
    const cards = [...list.querySelectorAll('.session-item-card')].filter((c) => c._row && whose(c._row));
    for (const c of cards) { now(c._row); c._statusNow(under(c._row, cleared)); }
    for (const o of this._orders || []) {
      if (!o.box.isConnected || !o.rows.some(whose)) continue;
      const was = o.rows.slice(0, o.n), is = [...was]; is.forEach(now); o.sort(is); if (is.every((s, i) => s === was[i])) continue;
      o.rows.splice(0, o.n, ...is); if (o.box._lazyItems === o.rows) o.box._lazyKey = this._lazyKeyOf(o.rows); placeCards(o.box, is, whose); o.then?.();
    }
    for (const g of list.querySelectorAll('.task-board-item')) g._attnNow?.();
    if (this._attnDrawn) this._attnDrawn.states = this._attnOn().states;
    this._teamsNow?.();
    for (const c of cards) c._fitTags?.();   // (it measures: behind all that is written)
    return true;
  };
}

/** the cards of `rows` that are drawn in `box` (one each, a row of the flat list around it) stand as `rows` does: those that `moved` go to their place, nobody else is touched */
export function placeCards(box, rows, moved = () => true) {
  const at = new Map(); for (const el of box.children) { const c = el._row ? el : el.classList.contains('task-view-row') ? el.querySelector('.session-item-card') : null; if (c && c._row) at.set(c._row, el); }
  const drawn = rows.filter((s) => at.has(s)); if (drawn.length < 2) return;
  const those = new Set(drawn.map((s) => at.get(s))); let end = null; for (const el of box.children) if (those.has(el)) end = el;
  const behind = end.nextSibling, put = (i) => { const el = at.get(drawn[i]), next = i + 1 < drawn.length ? at.get(drawn[i + 1]) : behind; if (el.nextSibling !== next) box.insertBefore(el, next); };
  for (let i = drawn.length - 1; i >= 0; i--) if (moved(drawn[i])) put(i);
  for (let i = drawn.length - 1; i >= 0; i--) put(i);   // (as a rule each stands already)
}
