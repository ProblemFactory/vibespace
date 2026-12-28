// A TEAM IN THE LIST OF TASK GROUPS (row B-5418; 主开发 r18278 / r18288 after the owner's picture, lane bl-design). Its lead's card stands for it: who leads, how many it has and how many of them work, and the press that
// unfolds them below it. A team that belongs to a group is drawn in that group's block, before the group's own conversations; one that belongs to none is a block of its own (./team-model.js blocksOf says which).
// The cards are the list's own cards: what a conversation shows and does there, it shows and does here. A member that waits for the person is said on the lead's card while the team is folded. A turn that begins or a question
// that is left redraws no list: what the lead's card says of its members is written anew by itself (_teamsNow).
import { t as tr } from './i18n.js';
import { showConfirmDialog, showToast } from './utils.js';
import { track } from './telemetry-client.js';
import { sameConversation, liveIdOf } from '../task-membership.js';
import { blocksOf, doesNow, isTeam, lineOf, turnOf } from './team-model.js';

const foldKey = (id) => 'team:' + id;
/** a row by the name the list highlights it by (sidebar.js highlightSession) */
const nameOfRow = (s) => (s.early?.fork ? `webui:${s.webuiId}` : s.sessionId);
const div = (cls, text = '') => { const el = document.createElement('div'); el.className = cls; if (text) el.textContent = text; return el; };
const button = (cls, text, press) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', (e) => { e.stopPropagation(); press(); }); return b; };
const chip = (cls, text, tip = '') => { const el = document.createElement('span'); el.className = 'session-card-badge ' + cls; el.textContent = text; if (tip) el.dataset.tip = tip; return el; };

export function installSidebarTeam(Sidebar) {
  const proto = Sidebar.prototype;

  /** the teams drawn in this group's block, itself where it is one */
  proto._teamsIn = function (task) { return !task ? [] : isTeam(task) ? [task] : blocksOf(this._taskBoardOrder()).inside.get(task.id) || []; };
  proto._teamIsOpen = function (id) { return this._expandedFolders.has(foldKey(id)); };
  proto._teamFold = function (id, open = !this._teamIsOpen(id)) {
    if (open) this._expandedFolders.add(foldKey(id)); else this._expandedFolders.delete(foldKey(id));
    this._render(); this._keepFolds();
  };

  /** WHO OF IT IS ON THIS LIST → { team, lead: its row or null, members: the others' rows, all, names: under which each is counted as drawn } */
  proto._teamFaces = function (team, sessions) {
    const at = this._membersOf(team, sessions), key = team.led.lead || null, members = []; let lead = null;
    for (const [name, { s }] of at) if (key && sameConversation(name, key)) lead = s; else if (s) members.push(s);
    return { team, lead, members, all: lead ? [lead, ...members] : members, names: [...at.keys()] };
  };
  /** what its line says of the members now: the hub's turn of each that runs, the state it declared, the questions it left in For you */
  proto._teamLine = function (members) {
    const live = new Map((this._webuiSessions || []).map((s) => [s.id, s]));
    return lineOf(members.map((s) => doesNow({ runs: s.status === 'live' || s.status === 'tmux', turn: turnOf(live.get(liveIdOf(s))), state: this.getSessionStatus(s)?.state, asks: this.app.sessionAsks?.count?.(s) || 0 })));
  };

  /** ITS BLOCK. `drop(el, id, mark)`: the list's own drop target, where it has one */
  proto._teamBlock = function (faces, { drop = null } = {}) {
    const { team, lead, members } = faces, open = this._teamIsOpen(team.id), el = div('team-block'), card = lead ? this._buildSessionCard(lead, { showCwd: false, group: team.id }) : this._teamNoLead(team);
    el._teamOf = team.id; el._teamLead = lead ? nameOfRow(lead) : null; el._teamKids = members.map(nameOfRow); card.classList.add('team-lead');
    const lines = card.querySelector('.session-card-lines'), head = div('team-head');
    // (the marks stand on the team's own lines, which wrap: beside the name they took all of its room in a list of the usual width)
    if (lead) head.appendChild(chip('badge-team-lead', tr('Lead'), tr('It opens, directs and ends the members of this team'))); head.appendChild(div('session-card-sub team-name', tr('Team: {team}', { team: team.title }))); lines?.appendChild(head);
    const row = div('team-row'), fold = button('team-fold', '', () => this._teamFold(team.id, !open)); let waits = null;
    el._teamNow = () => {
      const line = this._teamLine(members), words = !line.n ? tr('No members yet') : line.busy ? tr('Members: {n}, at work: {m}', { n: line.n, m: line.busy }) : tr('Members: {n}', { n: line.n }), tip = !open && line.waits ? tr('Members that wait for you: {n}', { n: line.waits }) : '';
      if (fold.textContent !== words) fold.textContent = words; if (!tip) { waits?.remove(); waits = null; } else if (!waits) fold.after(waits = chip('badge-team-waits', tr('waits for you'), tip)); else if (waits.dataset.tip !== tip) waits.dataset.tip = tip;
    };
    fold.setAttribute('aria-expanded', String(open)); row.append(fold, button('team-go', tr('Open the team'), () => this.app.openTeam?.(team.id))); lines?.appendChild(row); el._teamNow();
    row.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this._showTaskContextMenu(e.clientX, e.clientY, team.id); });
    el.appendChild(card); if (open) el.appendChild(this._teamMembers(faces)); if (drop) drop(el, team.id, card); return el;
  };
  /** WHAT THE LEADS' CARDS SAY, as it is now: asked for at each list of what runs and each change of For you (sidebar.js, user-todos-panel.js), for neither draws the list again */
  proto._teamsNow = function () { for (const el of this.listEl?.querySelectorAll('.team-block') || []) el._teamNow?.(); };
  /** …its members below the lead's card, each with what it is here for */
  proto._teamMembers = function ({ team, members, lead }) {
    const box = div('team-kids'), said = team.led.members || []; this._sortSessions(members);
    for (const s of members) {
      const m = said.find((x) => sameConversation(x.key, this._memberKey(s))), words = m && m.for;
      try { const card = this._buildSessionCard(s, { showCwd: !words, group: team.id }); if (words) { const sub = div('session-card-sub team-for', words); sub.dataset.tip = words; card.querySelector('.session-card-lines')?.appendChild(sub); } box.appendChild(card); }
      catch (e) { try { track('error', 'sidebar-team-card', String((e && e.name) || 'an error')); } catch { /* one card, not the list */ } }
    }
    if (!members.length) box.appendChild(div('empty-hint', lead ? tr('Say the first word to the lead and it sets to work.') : tr('No members yet')));
    return box;
  };
  /** in the place of the lead's card, where nobody leads or the lead is not on this list */
  proto._teamNoLead = function (team) {
    const card = div('session-item-card team-nolead'), row = div('session-card-row'), lines = div('session-card-lines'), main = div('session-card-main'), name = document.createElement('span'), nobody = !team.led.lead;
    name.className = 'session-card-name'; name.textContent = nobody ? tr('Nobody leads this team') : tr('Its lead is not on this list now'); main.appendChild(name); lines.appendChild(main); row.appendChild(lines); card.appendChild(row);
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
  /** `go`: what archives them. It runs at once where no team loses its lead, else after a yes */
  proto._archiveAsks = function (rows, go) {
    const teams = this._teamsLedBy(rows); if (!teams.length) return go();
    return void showConfirmDialog({ title: tr('Archive the lead of a team'), message: this._leadAwayWords(teams), confirmText: tr('Archive') }).then((yes) => { if (yes) go(); });
  };

  /** WHAT A PERSON CANNOT SEE FROM THE PRESS that puts a conversation into a team: from here on another one directs it, and holds what it may do unasked. `done`: the hub's answer, awaited; said once it is a yes */
  proto._saysJoined = function (id, done) {
    const team = this._taskById(id); if (!isTeam(team)) return;
    done.then((r) => { if (r) showToast(team.led.lead ? tr('It is of the team “{team}” now: the lead directs it, and it does no more without asking you than the lead may.', { team: team.title }) : tr('It is of the team “{team}” now.', { team: team.title }), { duration: 9000 }); });
  };
  /** …the same before the one that leads `id` is taken out of it → the person's answer, awaited | null: it does not lead there, and nobody is asked */
  proto._leadAsks = function (id, rowOrKey) {
    const teams = this._teamsLedBy([rowOrKey]).filter((g) => g.id === id); if (!teams.length) return null;
    return showConfirmDialog({ title: tr('Take the lead out of its team'), message: this._leadAwayWords(teams), confirmText: tr('Take out') });
  };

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
