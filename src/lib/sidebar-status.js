// A STATUS WORD ON THE LIST (主开发 r19458, lane hub-loop-stalls). Each vibespace-status of each agent reaches every page, and one word drew the whole list of sessions anew: every card thrown away and built again,
// while the person's hand was on it. The hub's frame names whose word it is, so the word is written where it stands:
//   · THE CARD STAYS (renderSessionCard's `_statusNow`): its chip, the chip's hover, the colour of its urgency, its Mark line and, where it is open, its history. A folder that is out of sight draws its cards later, from
//     the words as they are then.
//   · ITS PLACE: a list whose order goes by status says so as it is drawn (`_ordered`), and is put in order again by moving the cards whose word it was. A row that a state filter lets in or out is another list: that alone
//     draws the whole of it.
//   · WHAT COUNTS THEM: the ⚠ at a group's head (`_attnNow`), the line of a team's lead (sidebar-team.js _teamsNow), the ⚠ of the tab (refreshTaskAttention).
//   · WHAT CAME ALONG WITH IT, for a word was a whole draw: the newest facts of every row (`_rowsNow`), and the places that follow from them.
//   · NOT WHAT WAS CLEARED: "Clear content…" of a status or of an Activity line is a whole draw at once, on whatever list (sidebar-tasks.js): nothing that was drawn before it stays in the page's hands.
//   · FRAMES OF ONE PICTURE ARE ONE: whatever came since the last picture of the screen is written once, right before the next. A page that nobody sees writes nothing until it is shown. A whole draw between has the words already.
// A RUN OF CHANGES IN THE GROUPS IS DRAWN TOGETHER (task 29; the person, 2027-01-02: «左侧侧边栏一直在刷新»). A lead that put its team in order wrote ten changes in ten seconds, and each threw the whole list away and built it again. `_drawRun`: the first is
// drawn at once, what follows it once a second at most, and the last one always; a whole draw for another reason has what was owed along. While a row is pressed or dragged, or a field of the list is written in, nothing is taken from under the hand.
// Gates: scripts/test-status-word.mjs (fast), the end of scripts/test-sidebar-scroll.mjs (the real page, 190 rows).

/** WHAT A CARD SHOWS OF ITS ROW that neither asks for a draw by itself (the digest, sidebar.js) nor is written in place (session-card.js `_factsNow`): seldom, so one of another kind has the list drawn whole at the next word. A new fact of a
 *  row that the card shows belongs to one of the three (test-status-word 8) */
const wholeOf = (s) => JSON.stringify([s.cwd, s.host, s.hostName, s.webuiMode, s.stopReason, s.status === 'stopped' && [s.liveness === 'unknown', s.waiting], !!s.stale, s.staleWhy].map((v) => v ?? null));

const RUN_MS = 1000, HAND_MS = { press: 10000, drag: 10000, typed: 3000 };   // (a hand that is said to be there for longer than that: its end was lost, or it rests)

export function installSidebarStatus(Sidebar) {
  const proto = Sidebar.prototype;

  /** the groups changed: the list is drawn, now or with what comes behind it */
  proto._drawRun = function () {
    if (this._runTimer) return; const at = performance.now(), left = (this._runAt ?? -RUN_MS) + RUN_MS - at;
    if (left <= 0 && !this._handOn(at)) { this._render(); this._runAt = at; return; }
    this._runTimer = setTimeout(() => { this._runTimer = null; this._drawRun(); }, left > 0 ? left : 100);
  };
  /** …a whole draw has it along (sidebar.js _render) */
  proto._runDrawn = function () { if (!this._runTimer) return; clearTimeout(this._runTimer); this._runTimer = null; this._runAt = performance.now(); };
  /** is a hand on the list: a press that has not ended, something held over it or taken from it, a field that is written in */
  proto._handOn = function (at = performance.now()) { const h = this._hand; return !!h && Object.keys(HAND_MS).some((k) => h[k] !== undefined && at - h[k] < HAND_MS[k]); };
  proto._handHeard = function () {
    const h = this._hand = {}, list = this.listEl, now = (k) => { h[k] = performance.now(); }, field = (e) => e.target.matches?.('input, textarea, select') && now('typed');
    list.addEventListener('pointerdown', () => now('press'), true); list.addEventListener('dragstart', () => now('drag'), true); for (const t of ['keydown', 'input']) list.addEventListener(t, field, true); list.addEventListener('focusout', () => { delete h.typed; }, true);
    document.addEventListener('dragover', (e) => { if (h.drag !== undefined || list.contains(e.target)) now('drag'); }, true);   // (said again and again for as long as it is held)
    for (const [t, ...ends] of [['pointerup', 'press'], ['pointercancel', 'press'], ['dragend', 'press', 'drag'], ['drop', 'press', 'drag']]) document.addEventListener(t, () => { for (const k of ends) delete h[k]; }, true);
  };

  /** the words of these moved. `keys`: the names their records stand under */
  proto._statusWords = function (keys) {
    const owed = this._statusOwed || (this._statusOwed = new Set());
    for (const k of keys) owed.add(k);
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

  /** …put in its order again: the cards of those that `moved` go to their places */
  proto._inOrder = function (o, moved) {
    const was = o.rows.slice(0, o.n), is = [...was]; o.sort(is); if (is.every((s, i) => s === was[i])) return;
    o.rows.splice(0, o.n, ...is); if (o.box._lazyItems === o.rows) o.box._lazyKey = this._lazyKeyOf(o.rows); placeCards(o.box, is, moved); o.then?.();
  };

  /** EVERY DRAW TAKES THE ROWS OF ITS MOMENT, and a word was a draw: whatever a row says without asking for one (sidebar.js LIVE_SESSION_FACTS, `digest: null`: the agent's steps, what it is billed to; and the time of its record, by which it
   *  stands among its equals) came along with the next word of anybody. So each row that was drawn takes the facts of the newest one: its card, its place, a folder that is drawn later and whatever a press on them hands on are of now.
   *  → 0: no list came since · 1: one did · -1: a card shows something of it that nobody writes in place (`wholeOf`), which takes a whole draw */
  proto._rowsNow = function (cards) {
    const now = this._allSessions; if (!this._rowsDrawn || this._rowsAs === now) return 0;
    const name = (s) => `${s.webuiId || ''} ${s.runsIn || ''} ${this._getSessionStateKey(s)}`, by = new Map(), is = new Map();
    for (const s of now || []) { const k = name(s); by.set(k, by.has(k) ? null : s); }   // (two of one name: neither is taken for the other)
    for (const r of this._rowsDrawn) { const s = by.get(name(r)); if (s && s !== r) is.set(r, s); }
    if (cards.some((c) => { const s = is.get(c._row); return !!s && wholeOf(s) !== wholeOf(c._row); })) return -1;
    for (const [r, s] of is) { for (const k of Object.keys(r)) if (!(k in s)) delete r[k]; Object.assign(r, s); }
    this._rowsAs = now; return 1;
  };

  /** → false: it takes a whole draw */
  proto._patchStatuses = function (keys) {
    const list = this.listEl; if (!list) return true;
    const cards = [...list.querySelectorAll('.session-item-card')].filter((c) => c._row), came = this._rowsNow(cards); if (came < 0) return false;
    const whose = (s) => keys.has(this._statusKeyOf(s)) || (!!s.webuiId && keys.has('webui:' + s.webuiId));
    const flat = this._flatRows;   // the flat list under a state filter: who of `rows` is on it
    if (flat && flat.box.isConnected) { const waiting = this._waitingSet(); if (flat.rows.some((s) => whose(s) && flat.on.has(s) !== this._taskViewMatch(s, waiting))) return false; }
    const wrote = cards.filter((c) => { const mine = whose(c._row); if (mine) c._statusNow(); return (came > 0 && c._factsNow()) || mine; });
    for (const o of this._orders || []) {
      if (!o.box.isConnected || !(came > 0 || o.rows.some(whose))) continue;
      this._inOrder(o, whose);
    }
    for (const g of list.querySelectorAll('.task-board-item')) g._attnNow?.();
    if (this._attnDrawn) this._attnDrawn.states = this._attnOn().states;
    this._teamsNow?.();
    for (const c of wrote) c._fitTags?.();   // (it measures: behind all that is written)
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
