// A TEAM IN THE LIST OF TASK GROUPS (row B-5418; 主开发 r18278 / r18288 after the owner's picture, lane bl-design). Its lead's card stands for it: who leads, how many it has and how many of them work, and the press that
// unfolds them below it. A team that belongs to a group is drawn in that group's block, before the group's own conversations; one that belongs to none is a block of its own (./team-model.js blocksOf says which).
// The cards are the list's own cards: what a conversation shows and does there, it shows and does here. A member that waits for the person is said on the lead's card while the team is folded. A turn that begins or a question
// that is left redraws no list: what the lead's card says of its members is written anew by itself (_teamsNow).
// A PRESS ON SUCH A CARD IS ANY CARD'S PRESS, and by the one rule it leads into the team's window, with that one's talk open (./team-talk.js seatFor). How much is new there stands on the lead's card.
import { t as tr, tc } from './i18n.js';
import { showConfirmDialog, showToast } from './utils.js';
import { showContextMenu } from './utils.js';
import { track } from './telemetry-client.js';
import { sameConversation, liveIdOf } from '../task-membership.js';
import { blocksOf, calledOf, doesNow, isMaking, isTeam, lineOf, turnOf, waitsFirst } from './team-model.js';
import { newsOf, oneTalk, roomsOf } from './team-rooms.js';
import { nowOfTeam } from './team-now.js';

const foldKey = (id) => 'team:' + id;
/** a row by the name the list highlights it by (sidebar.js highlightSession) */
const nameOfRow = (s) => (s.early?.fork ? `webui:${s.webuiId}` : s.sessionId);
const div = (cls, text = '') => { const el = document.createElement('div'); el.className = cls; if (text) el.textContent = text; return el; };
const button = (cls, text, press) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', (e) => { e.stopPropagation(); press(e); }); return b; };
const chip = (cls, text, tip = '') => { const el = document.createElement('span'); el.className = 'session-card-badge ' + cls; el.textContent = text; if (tip) el.dataset.tip = tip; return el; };

export function installSidebarTeam(Sidebar) {
  const proto = Sidebar.prototype;

  /** the teams drawn in this group's block, itself where it is one */
  proto._teamsIn = function (task) { return !task ? [] : isTeam(task) ? [task] : blocksOf(this._taskBoardOrder()).inside.get(task.id) || []; };
  proto._teamIsOpen = function (id) { return this._expandedFolders.has(foldKey(id)); };
  proto._teamFold = function (id, open = !this._teamIsOpen(id)) {
    if (open) this._expandedFolders.add(foldKey(id)); else this._expandedFolders.delete(foldKey(id));
    const at = document.activeElement, held = !!at && at.classList.contains('team-fold') && at.closest('.team-block')?._teamOf === id;
    this._render(); this._keepFolds();
    if (held) [...this.listEl.querySelectorAll('.team-block')].find((el) => el._teamOf === id)?.querySelector('.team-fold')?.focus({ preventScroll: true });   // (the list was written anew: the hand stays on the button it pressed)
  };

  /** WHO OF IT IS ON THIS LIST → { team, lead: its row or null, members: the others' rows as they are drawn, all, hidden: the rows of the others that the list leaves out (a search, a filter; one that is archived is no member that was hidden), names: under which each is counted as drawn } */
  proto._teamFaces = function (team, sessions) {
    const at = this._membersOf(team, sessions), key = team.led.lead || null, members = []; let lead = null;
    for (const [name, { s }] of at) if (key && sameConversation(name, key)) lead = s; else if (s) members.push(s);
    this._teamSort(members); const out = new Set([...at].filter(([name, { s }]) => !s && !(key && sameConversation(name, key))).map(([name]) => name));
    return { team, lead, members, all: lead ? [lead, ...members] : members, hidden: out.size && sessions !== this._allSessions ? (this._allSessions || []).filter((s) => out.has(this._memberKey(s)) && !this.isArchived(s)) : [], names: [...at.keys()] };
  };
  /** WHO STANDS IN THE BLOCK OF A GROUP, by both boards → { teams: the faces of the teams drawn in it (itself, where it is one), members: the group's own as _membersOf has them, own: their rows, all: everybody of the block }. `own` and
   *  `all` stand in the order they are drawn: ▶ starts them one by one in this order, the first comes to the front, and a Stop leaves the rest */
  proto._blockOf = function (task, teams, sessions) {
    const faces = teams.map((g) => this._teamFaces(g, sessions)), members = isTeam(task) ? new Map() : this._membersOf(task, sessions), own = this._besideTeams([...members.values()].map((m) => m.s).filter(Boolean), faces);
    this._sortSessions(own); return { teams: faces, members, own, all: [...faces.flatMap((f) => f.all), ...own] };
  };
  /** WHOEVER IS DRAWN IN A TEAM OF A BLOCK IS NOT DRAWN BESIDE IT AGAIN, though the group's own list names it too: one that ran there before it led or joined, which no list takes out → the rest of `rows` */
  proto._besideTeams = (rows, faces) => { const there = new Set(faces.flatMap((f) => f.all)); return there.size ? rows.filter((s) => !there.has(s)) : rows; };
  /** what its line says of the members now: the hub's turn of each that runs, the state it declared, the questions it left in For you */
  proto._teamLine = function (members) {
    const live = this._liveById(); return lineOf(members.map((s) => this._memberDoes(s, live)));
  };
  proto._liveById = function () { return new Map((this._webuiSessions || []).map((s) => [s.id, s])); };
  proto._memberDoes = function (s, live) { return doesNow({ runs: s.status === 'live' || s.status === 'tmux', turn: turnOf(live.get(liveIdOf(s))), state: this.getSessionStatus(s)?.state, asks: this.app.sessionAsks?.count?.(s) || 0 }); };
  /** the order of a team's members: whoever waits for the person first, then as every list (in place) */
  proto._teamSort = function (rows) { const live = this._liveById(); this._sortSessions(rows); return waitsFirst(rows, (s) => this._memberDoes(s, live) === 'waits'); };
  /** what one of a team is called there (./team-model.js calledOf). `s`: its row on this list, or null; `name`: what somebody else calls it → '' for a lead of whom nothing is known: its card says the ordinary thing */
  proto._teamCalls = function (team, s, key = this._memberKey(s), name = '') {
    const talk = (this._teamTalks() || {}).groups, said = (Array.isArray(talk) ? talk : []).find((g) => g.team === team.id), id = key.slice(key.indexOf(':') + 1);
    return calledOf({ s, custom: this.getCustomName?.(s) || '', said: name || said?.members?.find((m) => m.member === id)?.name || '', key, for: (team.led.members || []).find((m) => sameConversation(m.key, key))?.for || '' }) || (team.led.lead && sameConversation(team.led.lead, key) ? '' : tr('Member {id}', { id: id.slice(0, 6) }));
  };
  /** STRAIGHT TO WHAT IT WAITS FOR: its question in For you, else its own chat (or terminal), where a step waits to be allowed */
  proto._toItsQuestion = function (team, s) { if (!this.app.sessionAsks?.show?.(s)) this.app.openTeamTalk?.(team.id, { room: this._memberKey(s) }); };

  /** ITS BLOCK. `drop(el, id, mark)`: the list's own drop target, where it has one; `then`: its members stand in another order, a status word of one having moved it (sidebar-status.js) */
  proto._teamBlock = function (faces, { drop = null, then = null } = {}) {
    const { team, lead, members, hidden = [] } = faces, open = this._teamIsOpen(team.id), el = div('team-block'), card = this._teamLeadCard(team, lead);
    el._teamOf = team.id; el._teamLead = lead ? nameOfRow(lead) : null; el._teamKids = members.map(nameOfRow); card.classList.add('team-lead');
    const lines = card.querySelector('.session-card-lines'), head = div('team-head');
    // (the marks stand on the team's own lines, which wrap: beside the name they took all of its room in a list of the usual width)
    if (lead) head.appendChild(chip('badge-team-lead', tr('Lead'), tr('It opens, directs and ends the members of this team'))); head.appendChild(div('session-card-sub team-name', tr('Team: {team}', { team: team.title }))); lines?.appendChild(head);
    const row = div('team-row'), fold = button('team-fold', '', () => this._teamFold(team.id, !open)), marks = {}, mark = (cls, words, tip, press = null) => { const had = marks[cls]; if (!words) { had?.remove(); delete marks[cls]; } else if (!had) { const made = marks[cls] = press ? button(`session-card-badge ${cls}`, words, press) : chip(cls, words, tip); made.dataset.tip = tip; if (press) made.setAttribute('aria-label', tip); fold.after(made); } else { if (had.textContent !== words) had.textContent = words; if (had.dataset.tip !== tip) { had.dataset.tip = tip; if (press) had.setAttribute('aria-label', tip); } } };
    // THE NUMBER IS A PRESS OF ITS OWN: into the first room that has something new, whatever a press on a card does by the person's settings
    const toNews = () => { const r = oneTalk(roomsOf(this._teamTalks() || {}, team)).rooms.find((x) => x.news && !x.away); this.app.openTeamTalk?.(team.id, { room: r ? r.id : 'all' }); };
    // WHO WAITS FOR THE PERSON IS SAID BY NAME (the person's words of 2026-12-31), and a press leads straight to the question; of several, to a choice among them
    const waiting = () => { const live = this._liveById(); return [...members, ...hidden].filter((s) => this._memberDoes(s, live) === 'waits'); }, saysOf = (s) => `${this._teamCalls(team, s)}: ${this.app.sessionAsks?.line?.(s) || tr('it waits in its chat')}`;
    const toWaits = (e) => { const who = waiting(); if (who.length < 2) return void (who[0] && this._toItsQuestion(team, who[0])); const at = e?.currentTarget?.getBoundingClientRect?.() || { left: 0, bottom: 0 }; showContextMenu(at.left, at.bottom + 4, who.map((s) => ({ label: saysOf(s), action: () => this._toItsQuestion(team, s) }))); };
    let first = ''; el._teamNow = () => {
      if (open) this._teamDoes(team.id, el);
      const line = this._teamLine([...members, ...hidden]), who = line.waits ? waiting() : [], now = who.map((s) => nameOfRow(s)).join(' ');
      if (now !== first) { const was = first.split(' '), is = now.split(' '); first = now; if (el._teamDrawn) for (const o of this._orders || []) if (o.rows === members) this._inOrder(o, (s) => was.includes(nameOfRow(s)) !== is.includes(nameOfRow(s))); }
      const of = !line.n ? tr('No members yet') : line.busy ? tr('Members: {n}, at work: {m}', { n: line.n, m: line.busy }) : tr('Members: {n}', { n: line.n }), words = hidden.length ? `${of} · ${tr('hidden by the filter: {n}', { n: hidden.length })}` : of, told = newsOf(roomsOf(this._teamTalks() || {}, team));
      if (fold.textContent !== words) fold.textContent = words; mark('badge-team-waits', open || !who.length ? '' : who.length === 1 ? tr('{name} waits for you', { name: this._teamCalls(team, who[0]) }) : tr('{n} wait for you', { n: who.length }), who.slice(0, 8).map(saysOf).join(' · '), toWaits); mark('badge-team-news', told ? String(told) : '', tr('New lines in the team’s talk: {n}', { n: told }), toNews);
    };
    fold.setAttribute('aria-expanded', String(open)); row.append(fold, button('team-go', tc('team', 'Chart'), () => this.app.openTeam?.(team.id, { tab: 'chart' }))); lines?.appendChild(row); el._teamNow();
    row.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this._showTaskContextMenu(e.clientX, e.clientY, team.id); });
    const kids = open ? this._teamMembers(faces) : null; this._ordered?.(kids || el, members, { sort: (a) => this._teamSort(a), then: () => { if (faces.all !== members) faces.all.splice(1, members.length, ...members); then?.(); } });
    el._teamDrawn = true; el.appendChild(card); if (kids) { el.appendChild(kids); this._teamDoes(team.id, el); } if (drop) drop(el, team.id, card); return el;
  };
  /** WHICH WORK IT IS, on the line under each member that works, before what it is here for (./team-now.js: the hub's own reading, as in the team's talk and on its page). Asked for while a block of that team stands open on this page */
  proto._teamDoes = function (id, el) {
    const subs = [...(el.querySelectorAll?.('.team-for') || [])].filter((x) => x._says); if (!subs.length || typeof this.app.ws?.onGlobal !== 'function') return; const now = nowOfTeam(this.app, id), live = this._liveById(), looks = this._teamLooks || (this._teamLooks = new Map());
    if (!looks.has(id)) { const ctl = new AbortController(); looks.set(id, ctl); now.on(() => { const open = [...(this.listEl?.querySelectorAll('.team-block') || [])].filter((x) => x._teamOf === id && x.querySelector('.team-kids')); if (!open.length) { looks.delete(id); ctl.abort(); } else for (const x of open) this._teamDoes(id, x); }, ctl.signal); }
    for (const x of subs) { const [key, s, what] = x._says, words = [now.say(key, this._memberDoes(s, live)), what].filter(Boolean).join(' · '); if (x.textContent !== words) x.textContent = words; if (x.hidden !== !words) x.hidden = !words; }
  };
  /** what the page knows of the teams' talks (./team-feed.js), or null; whatever is new there is said on the cards at once */
  proto._teamTalks = function () { const feed = this.app.teamTalks; if (!feed) return null; if (this._heardTalks !== feed) { this._heardTalks = feed; feed.on(() => this._teamsNow()); } return feed.now(); };
  /** WHAT THE LEADS' CARDS SAY, as it is now: asked for at each list of what runs and each change of For you (sidebar.js, user-todos-panel.js), for neither draws the list again */
  proto._teamsNow = function () { for (const el of this.listEl?.querySelectorAll('.team-block') || []) el._teamNow?.(); };
  /** …its members below the lead's card, each with what it is here for */
  proto._teamMembers = function ({ team, members, lead, hidden = [] }) {
    const box = div('team-kids'), said = team.led.members || [];
    for (const s of members) {
      const m = said.find((x) => sameConversation(x.key, this._memberKey(s))), words = m && m.for, called = this._teamCalls(team, s);
      try { const card = this._buildSessionCard(s, { showCwd: !words, group: team.id, called }), what = words && words !== called ? words : '', sub = div('session-card-sub team-for', what); if (what) sub.dataset.tip = what; sub._says = [this._memberKey(s), s, what]; sub.hidden = !what; card.querySelector('.session-card-lines')?.appendChild(sub); box.appendChild(card); }
      catch (e) { try { track('error', 'sidebar-team-card', String((e && e.name) || 'an error')); } catch { /* one card, not the list */ } }
    }
    if (!members.length) box.appendChild(div('empty-hint', hidden.length ? tr('Its members are hidden by the filter above this list.') : lead ? tr('Say the first word to the lead and it sets to work.') : tr('No members yet')));
    return box;
  };
  /** …the lead's card. One that cannot be drawn is a name on a line: the rest of the list stands (as with each member's) */
  proto._teamLeadCard = function (team, lead) {
    if (!lead) return this._teamNoLead(team);
    try { return this._buildSessionCard(lead, { showCwd: false, group: team.id, called: this._teamCalls(team, lead) }); } catch (e) { try { track('error', 'sidebar-team-lead', String((e && e.name) || 'an error')); } catch { /* one card, not the list */ } return this._teamNoLead(team, String(lead.webuiName || lead.name || nameOfRow(lead))); }
  };
  /** in the place of the lead's card, where nobody leads, the lead is not on this list, or its card could not be drawn (`called`) */
  proto._teamNoLead = function (team, called = '') {
    const card = div('session-item-card team-nolead'), row = div('session-card-row'), lines = div('session-card-lines'), main = div('session-card-main'), name = document.createElement('span'), nobody = !team.led.lead;
    name.className = 'session-card-name'; name.textContent = called ? called : nobody ? tr('Nobody leads this team') : tr('Its lead is not on this list now'); main.appendChild(name); lines.appendChild(main); row.appendChild(lines); card.appendChild(row);
    if (nobody && !team.archived) { const sub = div('session-card-sub team-choose'); sub.appendChild(button('team-go', tr('Choose a lead…'), () => this.app.openTeam?.(team.id, { tab: 'settings' }))); lines.appendChild(sub); }
    return card;
  };

  // BEFORE A LEAD IS ARCHIVED (主开发 r18288): an archived conversation leaves its team, so the team is without a lead from then on, and brought back it is a member. That is said first, at every door that archives,
  // and where it is taken out of the team by hand
  /** the teams at work that lose their lead when these go: a row of the list, or its key */
  proto._teamsLedBy = function (rows) {
    const keys = rows.filter((r) => r && !this.isArchived(r)).map((r) => (typeof r === 'object' ? this._memberKey(r) : this._getSessionStateKey(r)));
    return (this._tasks || []).filter((g) => isTeam(g) && !g.archived && g.led.lead && keys.some((k) => sameConversation(k, g.led.lead)));
  };
  proto._leadAwayWords = (teams) => teams.map((g) => tr('The team “{team}” is without a lead from then on: its members stay as they are, and nobody opens, directs or ends them until you choose another.', { team: g.title }));
  /** …and what a member may do to the others of its team goes with it for good, with what it had given on (src/team-record.js managesNoMore): said before the press too, a line a team */
  proto._rightsAwayWords = function (rows) {
    const gone = rows.filter((r) => r && !this.isArchived(r)).map((r) => { const key = typeof r === 'object' ? this._memberKey(r) : this._getSessionStateKey(r), s = typeof r === 'object' ? r : (this._allSessions || []).find((x) => sameConversation(this._memberKey(x), key)); return { key, name: this.getCustomName?.(r) || s?.webuiName || s?.name || key }; });
    return (this._tasks || []).filter((g) => isTeam(g) && !g.archived).flatMap((g) => { const names = gone.filter(({ key }) => key && (g.led.manage || []).some((x) => sameConversation(x.to, key))).map((x) => `“${x.name}”`); return names.length ? [tr('The rights of {names} in the team “{team}” end with that, and do not come back when it is unarchived.', { names: names.join(tr(', ')), team: g.title })] : []; });
  };
  /** all that is said before these are archived */
  proto._awayWords = function (rows) { return [...this._leadAwayWords(this._teamsLedBy(rows)), ...this._rightsAwayWords(rows)]; };
  /** `go`: what archives them. It runs at once where no team loses its lead and nobody a right, else after a yes */
  proto._archiveAsks = function (rows, go) {
    const words = this._awayWords(rows); if (!words.length) return go();
    return void showConfirmDialog({ title: this._teamsLedBy(rows).length ? tr('Archive the lead of a team') : tr('Archive a member of a team'), message: words, confirmText: tr('Archive') }).then((yes) => { if (yes) go(); });
  };

  /** is it of a team that is at work (it leads or it is led): a conversation is of one team alone */
  proto._inTeam = function (row) { return this._getSessionTasks(row).some((g) => isTeam(g) && !g.archived); };
  /** WHAT A PERSON CANNOT SEE FROM THE PRESS that puts a conversation into a team: from here on another one directs it, and holds what it may do unasked. `done`: the hub's answer, awaited; said once it is a yes */
  proto._saysJoined = function (id, done) {
    const team = this._taskById(id); if (!isTeam(team)) return;
    done.then((r) => { if (r) showToast(team.led.lead ? tr('It is of the team “{team}” now: the lead directs it, and it is held to what the lead may do without asking you. Where that cannot be done yet, the team\'s page says so. A permission mode that you picked for it by hand stands.', { team: team.title }) : tr('It is of the team “{team}” now.', { team: team.title }), { duration: 9000 }); });
  };
  /** …the same before the one that leads `id` is taken out of it → the person's answer, awaited | null: it does not lead there, and nobody is asked */
  proto._leadAsks = function (id, rowOrKey) {
    const teams = this._teamsLedBy([rowOrKey]).filter((g) => g.id === id); if (!teams.length) return null;
    return showConfirmDialog({ title: tr('Take the lead out of its team'), message: this._leadAwayWords(teams), confirmText: tr('Take out') });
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
