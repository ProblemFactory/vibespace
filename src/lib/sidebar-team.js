// A TEAM IN THE LIST OF TASK GROUPS (row B-5418; 主开发 r18278 / r18288 after the owner's picture, lane bl-design). Its lead's card stands for it: who leads, how many it has and how many of them work, and the press that
// unfolds them below it. A team that belongs to a group is drawn in that group's block, before the group's own conversations, and where it belongs to several, whole in the block of each; one that belongs to none is a block of its own (./team-model.js blocksOf says which).
// Folded or not is one state of the team, for all its places.
// The cards are the list's own cards: what a conversation shows and does there, it shows and does here. A member that waits for the person is said on the lead's card while the team is folded. A turn that begins or a question
// that is left redraws no list: what the lead's card says of its members is written anew by itself (_teamsNow).
// WHERE ITS MEMBERS STAND UNDER LABELS (the owner, 2026-12-31 19:27 PT: the list stays as it is) those of one label stand together, and its name is a thin line over them that folds them; whoever is in charge of it has the word for that at the beginning of the line that says what it is here for (three of three readers missed it). Nothing else of a label is here. A team without labels is drawn as ever.
// A PRESS ON SUCH A CARD IS ANY CARD'S PRESS, and by the one rule it leads into the team's window, with that one's talk open (./team-talk.js seatFor). How much is new there stands on the lead's card.
import { t as tr, tc } from './i18n.js';
import { showConfirmDialog, showToast } from './utils.js';
import { showContextMenu } from './utils.js';
import { track } from './telemetry-client.js';
import { sameConversation, liveIdOf } from '../task-membership.js';
import { heldOf } from '../team-record.js';
import { blocksOf, calledOf, isMaking, isTeam, turnOf } from './team-model.js';
import { busy, convNow, doesOf, notReached, waits } from './conv-now.js';
import { newsOf, oneTalk, roomsOf } from './team-rooms.js';
import { labelsOf, ledBy, lidOf } from './team-labels-model.js';
import { UI_ICONS } from './icons.js';

const foldKey = (id) => 'team:' + id, labelKey = (team, lid) => `team-label:${team}:${lid || ''}`;
/** the group in whose block a team's stands: a team may stand in several */
const placeOf = (el) => el.closest('.folder-group')?._collapseKey || '';
/** a row by the name the list highlights it by (sidebar.js highlightSession) */
const nameOfRow = (s) => (s.early?.fork ? `webui:${s.webuiId}` : s.sessionId);
const div = (cls, text = '') => { const el = document.createElement('div'); el.className = cls; if (text) el.textContent = text; return el; };
const button = (cls, text, press) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', (e) => { e.stopPropagation(); press(e); }); return b; };
const chip = (cls, text, tip = '') => { const el = document.createElement('span'); el.className = 'session-card-badge ' + cls; el.textContent = text; if (tip) el.dataset.tip = tip; return el; };

export function installSidebarTeam(Sidebar) {
  const proto = Sidebar.prototype;

  /** the teams drawn in this group's block, itself where it is one */
  proto._teamsIn = function (task) { return !task ? [] : isTeam(task) ? [task] : blocksOf(this._taskBoardOrder()).inside.get(task.id) || []; };
  proto._teamIsOpen = function (id) { const part = this._narrow ? this._narrow.folds : null; return part && part.has(id) ? (this._foldPressed.has(id) ? this._foldPressed.get(id) : part.get(id)) : this._expandedFolders.has(foldKey(id)); };   // (drawn in part, a search or a filter says it: ./sidebar-narrow.js)
  proto._teamFold = function (id, open = !this._teamIsOpen(id)) {
    if (this._narrow && this._narrow.folds.has(id)) this._foldPressed.set(id, open); else if (open) this._expandedFolders.add(foldKey(id)); else this._expandedFolders.delete(foldKey(id));
    const at = document.activeElement, block = at && at.classList.contains('team-fold') ? at.closest('.team-block') : null, held = block && block._teamOf === id ? block : null, where = held && placeOf(held), top = held && held.getBoundingClientRect().top;
    this._render(); this._keepFolds(); if (!held) return;
    // (the list was written anew: the hand stays on the button it pressed, in the group where it pressed, and that button stays under it though the team unfolds further up too)
    const all = [...this.listEl.querySelectorAll('.team-block')].filter((el) => el._teamOf === id), now = all.find((el) => placeOf(el) === where) || all[0]; if (!now) return;
    now.querySelector('.team-fold')?.focus({ preventScroll: true }); const by = now.getBoundingClientRect().top - top; if (all.length > 1 && Math.abs(by) > 1) for (const el of [this.listEl, this.listEl.closest('.sidebar-section')]) if (el && el.scrollHeight > el.clientHeight) { el.scrollTop += by; break; }
  };

  /** WHO OF IT IS ON THIS LIST → { team, lead: its row or null, members: the others' rows as they are drawn, all, hidden: the rows of the others that the list leaves out (a search, a filter; one that is archived is no member that was hidden), names: under which each is counted as drawn } */
  proto._teamFaces = function (team, sessions) {
    const at = this._membersOf(team, sessions), key = team.led.lead || null, members = []; let lead = null;
    for (const [name, { s }] of at) if (key && sameConversation(name, key)) lead = s; else if (s) members.push(s);
    this._teamSort(members, team); const out = new Set([...at].filter(([name, { s }]) => !s && !(key && sameConversation(name, key))).map(([name]) => name));
    return { team, lead, members, all: lead ? [lead, ...members] : members, hidden: out.size && sessions !== this._allSessions ? (this._allSessions || []).filter((s) => out.has(this._memberKey(s)) && !this.isArchived(s)) : [], names: [...at.keys()] };
  };
  /** WHO STANDS IN THE BLOCK OF A GROUP, by both boards → { teams: the faces of the teams drawn in it (itself, where it is one), members: the group's own as _membersOf has them, own: their rows, all: everybody of the block }. `own` and
   *  `all` stand in the order they are drawn: ▶ starts them one by one in this order, the first comes to the front, and a Stop leaves the rest */
  proto._blockOf = function (task, teams, sessions, rowsOf = null) {   // `rowsOf(team)`: another list for one of them (a team whose own name is looked for)
    const faces = teams.map((g) => this._teamFaces(g, rowsOf ? rowsOf(g) : sessions)), members = isTeam(task) ? new Map() : this._membersOf(task, sessions), own = this._besideTeams([...members.values()].map((m) => m.s).filter(Boolean), faces);
    this._sortSessions(own); return { teams: faces, members, own, all: [...faces.flatMap((f) => f.all), ...own] };
  };
  /** WHOEVER IS DRAWN IN A TEAM OF A BLOCK IS NOT DRAWN BESIDE IT AGAIN, though the group's own list names it too: one that ran there before it led or joined, which no list takes out → the rest of `rows` */
  proto._besideTeams = (rows, faces) => { const there = new Set(faces.flatMap((f) => f.all)); return there.size ? rows.filter((s) => !there.has(s)) : rows; };
  /** WHAT A ROW OF THE LIST DOES NOW → { does, at, until? } (PURE ../conv-now.js doesOf): the one reading for its card, for its team's line, for what a filter keeps. By the hub's word where it has one (./conv-now.js), else by what the list knows itself */
  proto._nowOf = function (s) {
    if (this._liveAs !== this._webuiSessions) { this._liveAs = this._webuiSessions; this._liveBy = this._liveById(); } const w = this._liveBy.get(liveIdOf(s)), mode = w ? w.mode : s.webuiMode, turn = turnOf(w);
    const n = doesOf({ status: s.status, terminal: s.status === 'tmux' || mode === 'terminal', says: s.says || null, turn: turn || '', hub: convNow(this.app).hub(this._memberKey(s)), hold: this._heldOf(this._memberKey(s)), limit: s.stoppedBy && typeof s.stoppedBy === 'object' ? s.stoppedBy : null, asks: this.app.sessionAsks?.count?.(s) || 0, askedAt: this.app.sessionAsks?.since?.(s) || null, lead: this.app.sessionAsks?.leadSince?.(this._memberKey(s)) || null, away: notReached(s.remoteState), endedAt: s.startedAt || null });
    return n.at || n.does !== 'rests' ? n : { ...n, at: Number(s.startedAt) || null };   // (at rest since before the hub began: by the time of its record)
  };
  /** its team's hold on it now (the team's own record, which every page has) → { at, until } | null */
  proto._heldOf = function (key) { const team = this._teamOf(key); return team ? heldOf(team.led, team.sessions, [key], Date.now()) : null; };
  /** …and what it waits for, which is one press away: its question in For you, else its own chat, where a step waits to be allowed */
  proto._toWhatWaits = function (s) { const team = this._teamOf(this._memberKey(s)); if (this.app.sessionAsks?.show?.(s)) return; if (team) this.app.openTeamTalk?.(team.id, { room: this._memberKey(s) }); else [...(this.listEl?.querySelectorAll('.session-item-card') || [])].find((c) => c._row === s)?.click(); };
  /** does this row wait for the person: by what it does now. Of a terminal of which nobody can say more, by its window, which blinks for them (`waiting`: app getWaitingSessionKeys) */
  proto._needsPerson = function (s, waiting) { const n = this._nowOf(s); return waits(n) || (n.does === 'terminal' && !!waiting && waiting.has(this._waitKeyOf(s))); };
  /** WHO NEEDS THE PERSON NOW → Map: the name of its status → its row. Asked of what runs here and of who has a question open, not of every conversation there ever was */
  proto._needsNow = function () {
    const waiting = this._waitingSet?.() || new Set(), asks = new Set((this.app._inboxModel?.todos?.open || []).map((i) => i && i.sessionKey)), out = new Map();
    for (const s of this._allSessions || []) if ((s.status === 'live' || s.status === 'tmux' || (asks.size && asks.has(this._memberKey(s)))) && this._needsPerson(s, waiting)) out.set(this._statusKeyOf?.(s) || this._memberKey(s), s);
    return out;
  };
  /** …SAID AS THAT MOVES, AND ONLY THEN: a row goes to its place by it, a group's ⚠ counts it, and the tab's. Each of these walks over the groups and who is in them, and something of some state moves every second while anybody works */
  proto._needsMoved = function () {
    const now = new Set(this._needsNow().keys()), was = this._needWas, moved = was ? [...[...now].filter((k) => !was.has(k)), ...[...was].filter((k) => !now.has(k))] : null; if (moved && !moved.length) return; this._needWas = now;
    for (const g of this.listEl?.querySelectorAll('.task-board-item') || []) g._attnNow?.(); this._attnTab?.(); if (moved) this._statusWords?.(moved);
  };
  /** the states moved, or a while went by: every card that is drawn says its own anew, and the lines that count them */
  proto._nowMoved = function () { if (document.hidden) return; if (this._filterMoved?.()) return; for (const c of this.listEl?.querySelectorAll('.session-item-card') || []) if (c._row && c._stateNow) c._stateNow(); this._teamsNow(); this._busyNow(); this.app._mobileNav?.bar?.onList?.(); };   // (…and the head of a phone, which says it of the one on show)
  /** …asked of the hub from the first draw on */
  proto._nowHeard = function () { if (this._nowCtl || typeof this.app.ws?.onGlobal !== 'function') return; this._nowCtl = new AbortController(); convNow(this.app).on(() => this._nowMoved(), this._nowCtl.signal); };
  proto._teamLine = function (members) { const all = members.map((s) => this._nowOf(s)); return { n: all.length, busy: all.filter((n) => busy(n.does)).length, waits: all.filter(waits).length }; };
  /** HOW MANY OF A GROUP OR A FOLDER WORK, beside how many there are (`words`: said in words, on a phone's card, whose green edge goes with it). Green is who works and nothing else: a dot for whatever is open read as «14 at work» over a line that says five */
  proto._busyMark = function (rows, { words = false, of = 0 } = {}) {
    const el = document.createElement('span'), run = rows.filter((s) => s.status === 'live' || s.status === 'tmux'); el.className = 'list-busy';
    el._now = () => { const n = run.filter((s) => busy(this._nowOf(s).does)).length, says = !n ? '' : of ? tc('team', '{n}/{all} active', { n, all: of }) : tc('team', '{n} active', { n }), is = words || of ? says : n ? `${n} /` : ''; if (el.textContent !== is) { el.textContent = is; if (!words && !of) el.dataset.tip = says; } el.hidden = !n; el.closest('.mobile-folder-card')?.classList.toggle('has-live', !!n); };
    el._now(); return el;
  };
  proto._busyNow = function () { for (const el of this.listEl?.querySelectorAll('.list-busy') || []) el._now?.(); };
  proto._liveById = function () { return new Map((this._webuiSessions || []).map((s) => [s.id, s])); };
  proto._memberDoes = function (s) { return this._nowOf(s).does; };
  /** the order of a team's members is the team's own: who came first stands first, whatever one of them does now, so that no row moves under the hand (in place) */
  proto._teamSort = function (rows, team = null) { const at = new Map(((team && team.led.members) || []).map((m, i) => [m.key, i])), labels = team ? this._teamLabels(team) : [], under = new Map(labels.map((l, i) => [l.id, i])), of = new Map(team ? rows.map((s) => { const k = this._memberKey(s); return [s, (at.get(k) ?? 1e6) + (labels.length ? 1e7 * (under.get(lidOf(team.led, k)) ?? labels.length) : 0)]; }) : []); return team ? rows.sort((a, b) => of.get(a) - of.get(b)) : rows; };
  /** the labels of a team, in the order of its own page: each behind the one it stands below (./team-labels-model.js) */
  proto._teamLabels = (team) => ((team.led.labels || []).some((l) => !l.away) ? labelsOf(team.led, []).labels : []);
  /** THE THIN LINE over those of one label: its sign and its name, and a press folds them; folded it says in words who is behind it. `l` null: whoever has none; `cards`: theirs */
  proto._teamLabelLine = function (team, l, cards) {
    const key = labelKey(team.id, l && l.id), b = button('team-label', '', () => { if (this._collapsedFolders.has(key)) this._collapsedFolders.delete(key); else this._collapsedFolders.add(key); this._keepFolds(); b.closest('.team-block')?._teamNow?.(); }), name = document.createElement('span'), says = document.createElement('span'), arrow = document.createElement('span'), sign = document.createElement('span');
    arrow.className = 'team-label-v'; arrow.innerHTML = UI_ICONS.chevronDown; sign.className = 'team-label-i'; if (l) sign.innerHTML = UI_ICONS.tag; says.className = 'team-label-n'; name.textContent = l ? l.name : tc('team', 'No label'); b.append(arrow, sign, name, says); sign.hidden = !l;
    /** who of them is shown: all, none where it is folded, or (`only`) those at work alone, folded or not */
    b._labelNow = (only) => {
      const shut = !only && this._collapsedFolders.has(key), at = cards.filter((c) => c._row && busy(this._nowOf(c._row).does)), words = shut ? [cards.length === 1 ? tc('team', '{n} member', { n: 1 }) : tc('team', '{n} members', { n: cards.length }), at.length ? tc('team', '{n} active', { n: at.length }) : ''].filter(Boolean).join(tc('team', ', ')) : '';
      for (const c of cards) { const off = only ? !at.includes(c) : shut; if (c.hidden !== off) c.hidden = off; } b.hidden = !!only && !at.length; b.setAttribute('aria-expanded', String(!shut)); if (says.textContent !== words) says.textContent = words;
    }; return b;
  };
  /** what one of a team is called there (./team-model.js calledOf). `s`: its row on this list, or null; `name`: what somebody else calls it → '' for a lead of whom nothing is known: its card says the ordinary thing */
  proto._teamCalls = function (team, s, key = this._memberKey(s), name = '') {
    const talk = (this._teamTalks() || {}).groups, said = (Array.isArray(talk) ? talk : []).find((g) => g.team === team.id), id = key.slice(key.indexOf(':') + 1);
    return calledOf({ s, custom: this.getCustomName?.(s) || '', said: name || said?.members?.find((m) => m.member === id)?.name || '', key, for: (team.led.members || []).find((m) => sameConversation(m.key, key))?.for || '' }) || (team.led.lead && sameConversation(team.led.lead, key) ? '' : tr('Member {id}', { id: id.slice(0, 6) }));
  };
  /** …of a row of the list, '' where it is in no team (src/session-name.js nameOfConv, the one reading of every place) */
  proto._nameInTeam = function (s) { const key = this._memberKey(s), team = this._teamOf(key); return team ? this._teamCalls(team, s, key) : ''; };

  /** STRAIGHT TO WHAT IT WAITS FOR: its question in For you, else its own chat (or terminal), where a step waits to be allowed */
  proto._toItsQuestion = function (team, s) { this._toWhatWaits(s); };

  /** ITS BLOCK. `drop(el, id, mark)`: the list's own drop target, where it has one; `then`: its members stand in another order, a status word of one having moved it (sidebar-status.js) */
  proto._teamBlock = function (faces, { drop = null, then = null } = {}) {
    const { team, lead, members, hidden = [], whole = false } = faces, part = !!this._narrow && (hidden.length > 0 || (!lead && !!team.led.lead)); if (part && !whole) this._narrow.folds.set(team.id, members.length > 0);   // (in part: a search or a filter leaves somebody of it out)
    const open = this._teamIsOpen(team.id), el = div('team-block'), card = this._teamLeadCard(team, lead, part);
    el._teamOf = team.id; el._teamLead = lead ? nameOfRow(lead) : null; el._teamKids = members.map(nameOfRow); card.classList.add('team-lead');
    const lines = card.querySelector('.session-card-lines'), head = div('team-head');
    // (the marks stand on the team's own lines, which wrap: beside the name they took all of its room in a list of the usual width)
    if (lead) head.appendChild(chip('badge-team-lead', tr('Lead'), tr('Creates, manages, and stops the members of this team'))); if (lead || !part) head.appendChild(div('session-card-sub team-name', tr('Team: {team}', { team: team.title }))); if (lead || !part) lines?.appendChild(head);
    const row = div('team-row'), fold = button('team-fold', '', () => this._teamFold(team.id, !open)), marks = {}, mark = (cls, words, tip, press = null) => { const had = marks[cls]; if (!words) { had?.remove(); delete marks[cls]; } else if (!had) { const made = marks[cls] = press ? button(cls === 'team-busy' ? `team-go ${cls}` : `session-card-badge ${cls}`, words, press) : chip(cls, words, tip); made.dataset.tip = tip; if (press) made.setAttribute('aria-label', `${words} · ${tip}`); (cls === 'team-busy' ? fold : marks['team-busy'] || fold).after(made); } else { if (had.textContent !== words) had.textContent = words; if (had.dataset.tip !== tip) { had.dataset.tip = tip; if (press) had.setAttribute('aria-label', tip); } } };
    // THE NUMBER IS A PRESS OF ITS OWN: into the first room that has something new, whatever a press on a card does by the person's settings
    const toNews = () => { const r = oneTalk(roomsOf(this._teamTalks() || {}, team)).rooms.find((x) => x.news && !x.away); this.app.openTeamTalk?.(team.id, { room: r ? r.id : 'all' }); };
    // WHO WAITS FOR THE PERSON IS SAID BY NAME (the person's words of 2026-12-31), and a press leads straight to the question; of several, to a choice among them
    const waiting = () => (part ? members : [...members, ...hidden]).filter((s) => waits(this._nowOf(s))), saysOf = (s) => `${this._teamCalls(team, s)}: ${this.app.sessionAsks?.line?.(s) || tr('waiting for you in its conversation')}`;
    const toWaits = (e) => { const who = waiting(); if (who.length < 2) return void (who[0] && this._toWhatWaits(who[0])); const at = e?.currentTarget?.getBoundingClientRect?.() || { left: 0, bottom: 0 }; showContextMenu(at.left, at.bottom + 4, who.map((s) => ({ label: saysOf(s), action: () => this._toWhatWaits(s) }))); };
    // HOW MANY WORK, AND WHICH (the person, the same day: «写着5个在忙，打开之后又不知道是哪5个»): the number is a press that shows those alone, pressed again all of them. The number and the rows are of one reading, so they never differ
    const only = this._teamOnly || (this._teamOnly = new Set()), toBusy = () => { if (only.has(team.id)) only.delete(team.id); else only.add(team.id); if (only.has(team.id) && !open) return this._teamFold(team.id, true); el._teamNow(); };
    el._teamNow = () => {
      const all = part ? members : [...members, ...hidden], n = this._teamLine(all), who = n.waits ? waiting() : [], told = newsOf(roomsOf(this._teamTalks() || {}, team)), on = open && only.has(team.id);
      const words = part && members.length + hidden.length ? tr('Members: {n} · matching: {m}', { n: members.length + hidden.length, m: members.length }) : [n.n ? tr('Members: {n}', { n: n.n }) : tr('No members yet'), ...(hidden.length ? [tr('hidden by the filter: {n}', { n: hidden.length })] : [])].join(' · '); if (fold.textContent !== words) fold.textContent = words;
      mark('team-busy', n.busy || on ? tc('team', '{n} active', { n: n.busy }) : '', on ? tr('Show all of them') : tr('Show only these'), toBusy); marks['team-busy']?.setAttribute('aria-pressed', String(on));
      mark('badge-team-waits', !who.length ? '' : who.length === 1 ? tr('{name} is waiting for you', { name: this._teamCalls(team, who[0]) }) : tr('{n} wait for you', { n: who.length }), who.slice(0, 8).map(saysOf).join(' · '), toWaits); mark('badge-team-news', told ? String(told) : '', tr('New messages in the team’s talk: {n}', { n: told }), toNews);
      const tags = [...el.querySelectorAll('.team-kids > .team-label')]; if (tags.length) for (const b of tags) b._labelNow?.(on); else for (const c of el.querySelectorAll('.team-kids > .session-item-card')) { const off = on && !!c._row && !busy(this._nowOf(c._row).does); if (c.hidden !== off) c.hidden = off; }
      // …and below them how many are not shown, which is the way back
      const box = el.querySelector('.team-kids'), rest = box && on ? box.querySelectorAll(':scope > .session-item-card[hidden]').length : 0; let back = box && box.querySelector(':scope > .team-rest'); if (!rest) back?.remove(); else { if (!back) box.appendChild(back = button('team-go team-rest', '', toBusy)); const say = tc('team', 'Show the other {n}', { n: rest }); if (back.textContent !== say) back.textContent = say; }
    };
    fold.setAttribute('aria-expanded', String(open)); row.append(fold, button('team-go', tc('team', 'Chart'), () => this.app.openTeam?.(team.id, { tab: 'chart' }))); lines?.appendChild(row); el._teamNow();
    row.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this._showTaskContextMenu(e.clientX, e.clientY, team.id); });
    const kids = open ? this._teamMembers(faces) : null; this._ordered?.(kids || el, members, { sort: (a) => this._teamSort(a, team), then: () => { if (faces.all !== members) faces.all.splice(1, members.length, ...members); then?.(); } });
    el._teamDrawn = true; el.appendChild(card); if (kids) el.appendChild(kids); el._teamNow(); this._nowHeard(); if (drop) drop(el, team.id, card); return el;
  };
  /** what the page knows of the teams' talks (./team-feed.js), or null; whatever is new there is said on the cards at once */
  proto._teamTalks = function () { const feed = this.app.teamTalks; if (!feed) return null; if (this._heardTalks !== feed) { this._heardTalks = feed; feed.on(() => this._teamsNow()); } return feed.now(); };
  /** WHAT THE LEADS' CARDS SAY, as it is now: asked for at each list of what runs and each change of For you (sidebar.js, user-todos-panel.js), for neither draws the list again */
  proto._teamsNow = function () { for (const el of this.listEl?.querySelectorAll('.team-block') || []) el._teamNow?.(); this._needsMoved(); };
  /** …its members below the lead's card, each with what it is here for */
  proto._teamMembers = function ({ team, members, lead, hidden = [] }) {
    const box = div('team-kids'), said = team.led.members || [], labels = this._teamLabels(team), under = new Map();
    for (const s of members) {
      const key = this._memberKey(s), m = said.find((x) => sameConversation(x.key, key)), words = m && m.for, called = this._teamCalls(team, s), leads = labels.length && ledBy(team.led, key) ? tc('team', 'In charge') : '';
      try { const card = this._buildSessionCard(s, { showCwd: !words, group: team.id, called }), what = [leads, words && words !== called ? words : ''].filter(Boolean).join(' · '), sub = div('session-card-sub team-for', what); if (what) sub.dataset.tip = what; sub.hidden = !what; sub.classList.toggle('leads', !!leads); card.querySelector('.session-card-lines')?.appendChild(sub);
        if (labels.length) { const l = labels.find((x) => x.id === lidOf(team.led, key)) || null; if (!under.has(l)) { const cards = []; under.set(l, cards); box.appendChild(this._teamLabelLine(team, l, cards)); } under.get(l).push(card); } box.appendChild(card); }
      catch (e) { try { track('error', 'sidebar-team-card', String((e && e.name) || 'an error')); } catch { /* one card, not the list */ } }
    }
    if (!members.length) box.appendChild(div('empty-hint', hidden.length ? (this._narrow ? tr('No matches') : tr('Members are hidden by the filter above this list.')) : lead ? tr('Send the lead a message to get started.') : tr('No members yet')));
    return box;
  };
  /** …the lead's card. One that cannot be drawn is a name on a line: the rest of the list stands (as with each member's) */
  proto._teamLeadCard = function (team, lead, part = false) {
    if (!lead) return this._teamNoLead(team, '', part);
    try { return this._buildSessionCard(lead, { showCwd: false, group: team.id, called: this._teamCalls(team, lead) }); } catch (e) { try { track('error', 'sidebar-team-lead', String((e && e.name) || 'an error')); } catch { /* one card, not the list */ } return this._teamNoLead(team, String(lead.webuiName || lead.name || nameOfRow(lead))); }
  };
  /** WHY A LEAD HAS NO CARD THOUGH NOTHING NARROWS THE LIST → { words, more?: what that may come from, act?: the press that helps, choose?: another one may be chosen } */
  proto._leadGone = function (team) {
    const all = this._allSessions || [], s = all.find((x) => sameConversation(this._memberKey(x), team.led.lead)); if (!all.length) return { words: tr('Loading…') };
    if (s && this.isArchived(s)) return { words: tr('The lead is archived'), act: [tr('Unarchive'), () => this.toggleArchive(s)], choose: true };
    if (s) return { words: tr('The lead is not shown in this list'), act: [tr('Show all kinds'), () => this._showAllAgentKinds()] };   // (it runs as another one's helper, and the list shows the main conversations alone)
    return { words: tr('The lead’s conversation was not found'), more: tr('It was deleted, or the machine it is on cannot be reached.'), choose: true };
  };
  /** in the place of the lead's card, where nobody leads, the lead has no card on this list, or its card could not be drawn (`called`). `part`: a search or a filter leaves it out, and its team's name is all there is to say */
  proto._teamNoLead = function (team, called = '', part = false) {
    const card = div('session-item-card team-nolead'), row = div('session-card-row'), lines = div('session-card-lines'), main = div('session-card-main'), name = document.createElement('span'), nobody = !team.led.lead, gone = called || part || nobody ? null : this._leadGone(team), sub = div('session-card-sub team-choose');
    name.className = 'session-card-name'; name.textContent = called ? called : part ? tr('Team: {team}', { team: team.title }) : nobody ? tr('This team has no lead') : gone.words; main.appendChild(name); lines.appendChild(main); row.appendChild(lines); card.appendChild(row);
    if (gone && gone.more) lines.appendChild(div('session-card-sub team-for', gone.more)); const choose = ((nobody && !part && !called) || (gone && gone.choose)) && !team.archived; if (gone && gone.act) sub.appendChild(button('team-go', ...gone.act)); if (choose) sub.appendChild(button('team-go', tr('Choose a lead…'), () => this.app.openTeam?.(team.id, { tab: 'settings' }))); if (choose || (gone && gone.act)) lines.appendChild(sub);
    return card;
  };

  // BEFORE A LEAD IS ARCHIVED (主开发 r18288): an archived conversation leaves its team, so the team is without a lead from then on, and brought back it is a member. That is said first, at every door that archives,
  // and where it is taken out of the team by hand
  /** the teams at work that lose their lead when these go: a row of the list, or its key */
  proto._teamsLedBy = function (rows) {
    const keys = rows.filter((r) => r && !this.isArchived(r)).map((r) => (typeof r === 'object' ? this._memberKey(r) : this._getSessionStateKey(r)));
    return (this._tasks || []).filter((g) => isTeam(g) && !g.archived && g.led.lead && keys.some((k) => sameConversation(k, g.led.lead)));
  };
  proto._leadAwayWords = (teams) => teams.map((g) => tr('The team “{team}” will have no lead. Its members stay, but nobody creates, manages, or stops them until you choose a new lead.', { team: g.title }));
  /** …and what a member may do to the others of its team goes with it for good, with what it had given on (src/team-record.js managesNoMore): said before the press too, a line a team */
  proto._rightsAwayWords = function (rows) {
    const gone = rows.filter((r) => r && !this.isArchived(r)).map((r) => { const key = typeof r === 'object' ? this._memberKey(r) : this._getSessionStateKey(r), s = typeof r === 'object' ? r : (this._allSessions || []).find((x) => sameConversation(this._memberKey(x), key)); return { key, name: this.getCustomName?.(r) || s?.webuiName || s?.name || key }; });
    return (this._tasks || []).filter((g) => isTeam(g) && !g.archived).flatMap((g) => { const names = gone.filter(({ key }) => key && (g.led.manage || []).some((x) => sameConversation(x.to, key))).map((x) => `“${x.name}”`); return names.length ? [tr('{names}: permissions in the team “{team}” end, and unarchiving does not restore them.', { names: names.join(tr(', ')), team: g.title })] : []; });
  };
  /** all that is said before these are archived */
  proto._awayWords = function (rows) { return [...this._leadAwayWords(this._teamsLedBy(rows)), ...this._rightsAwayWords(rows)]; };
  /** `go`: what archives them. It runs at once where no team loses its lead and nobody a right, else after a yes */
  proto._archiveAsks = function (rows, go) {
    const words = this._awayWords(rows); if (!words.length) return go();
    return void showConfirmDialog({ title: this._teamsLedBy(rows).length ? tr('Archive a team lead') : tr('Archive a team member'), message: words, confirmText: tr('Archive') }).then((yes) => { if (yes) go(); });
  };

  /** is it of a team that is at work (it leads or it is led): a conversation is of one team alone */
  proto._inTeam = function (row) { return this._getSessionTasks(row).some((g) => isTeam(g) && !g.archived); };
  /** WHAT A PERSON CANNOT SEE FROM THE PRESS that puts a conversation into a team: from here on another one directs it, and holds what it may do unasked. `done`: the hub's answer, awaited; said once it is a yes */
  proto._saysJoined = function (id, done) {
    const team = this._taskById(id); if (!isTeam(team)) return;
    done.then((r) => { if (r) showToast(team.led.lead ? tr('Added to the team “{team}”. The lead manages it, and its permissions don’t go beyond the lead’s. If that can’t be applied yet, the team page says so. A permission mode you chose yourself stays.', { team: team.title }) : tr('Added to the team “{team}”.', { team: team.title }), { duration: 9000 }); });
  };
  /** …the same before the one that leads `id` is taken out of it → the person's answer, awaited | null: it does not lead there, and nobody is asked */
  proto._leadAsks = function (id, rowOrKey) {
    const teams = this._teamsLedBy([rowOrKey]).filter((g) => g.id === id); if (!teams.length) return null;
    return showConfirmDialog({ title: tr('Remove the lead from the team'), message: this._leadAwayWords(teams), confirmText: tc('team', 'Remove') });
  };

  /** …and at the box of a chat of a team that stands in a window of its own (`win`) it is said of which team it is, with the press that takes it into the team's window (./chat-input.js setTeam). `sid`: the window's running session → { lead, title, open() } | null: it is of none, or stands there */
  proto._teamAtBox = function (sid, win = null) {
    const s = this.app.openTeamTalk ? (this._allSessions || []).find((x) => x.webuiId === sid) : null, key = s && this._memberKey(s), team = this._teamOf(key);
    return team && !(win && this.app.wm.seated(win)) ? { lead: !!team.led.lead && sameConversation(team.led.lead, key), title: team.title, open: () => this.app.openTeam(team.id, { tab: 'talk', takes: key }) } : null;
  };
  /** in the list of conversations: whoever leads a team says so by its name, and of which team as the pointer rests there. The press on its card is any card's, and leads into the team's window */
  proto._saysLeads = function (card, s) { const g = this._teamOf(this._memberKey(s)); if (g && g.led.lead && sameConversation(g.led.lead, this._memberKey(s))) card.querySelector('.session-card-name')?.after(chip('badge-team-lead', tr('Lead'), tr('It leads the team “{team}”.', { team: g.title }))); };
  /** the team at work that has the conversation `key` | null (who is in it: the record keeps the rows of those who left) */
  proto._teamOf = function (key) { return !key || String(key).startsWith('webui:') ? null : (this._tasks || []).find((g) => isTeam(g) && !g.archived && !isMaking(g) && (g.sessions || []).some((k) => sameConversation(k, key))) || null; };

  /** THE TEAM THAT HAS THIS CONVERSATION, opened with the block it stands in, so its card is there to be shown (sidebar.js _openFolderOf) → true when a team of this list has it */
  proto._openTeamOf = function (sessionId) {
    for (const el of this.listEl.querySelectorAll('.team-block')) {
      const leads = el._teamLead === sessionId; if (!leads && !el._teamKids.includes(sessionId)) continue;
      const block = el.closest('.folder-group'), shut = !!block && block.classList.contains('collapsed'), folded = !leads && !this._teamIsOpen(el._teamOf); if (!shut && !folded) return true;
      if (shut) { this._collapsedFolders.delete(block._collapseKey); this._expandedFolders.add(block._collapseKey); }
      this._teamFold(el._teamOf, folded || this._teamIsOpen(el._teamOf)); return true;
    }
    return false;
  };
}
