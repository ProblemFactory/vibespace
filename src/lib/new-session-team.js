// A NEW TEAM, IN THE FORM OF A NEW SESSION (row B-5418; 主开发 r18278 / r18288 after the owner's picture «一个对话 | 一个小组», lane bl-design). The switch at the head of the form turns it: the name is the team's,
// it belongs to the Task Groups that are ticked (as many as a conversation's: ./group-picker.js) or stands by itself, and the rest of the form is its LEAD's, chosen as any new conversation is, or one that runs already. The limits stand under a fold (./team-limits.js).
//
// WHAT CREATE DOES. A lead that runs: the team is made with it, in one step of the hub. A new one: the team is made first and waits for its lead (GET lists do not draw it), the start goes the way of every start with
// `leads`, and the moment its window stands it leads. A start that is refused takes the team away again (src/server/team-press.js),
// and what was entered stands in the form for the next press.
// A NEW LEAD FOR A TEAM THAT IS MADE (its page's «Change the lead…», ./team-window.js) is one conversation: the form's other side, with the team ticked, and a line that says what it will be. It leads from the moment its
// window stands, in the place of the one the page showed.
// THE RIGHT COLUMN IS NOT DRAWN: what a team may use it has from the group it stands in; what more the lead shall have is given to it like to any conversation. So a tick made before the switch is not sent.
import { escHtml, fetchJson, showToast } from './utils.js';
import { t } from './i18n.js';
import { terminalOnly } from './agent-meta.js';
import { formOf, groupsBack, isTeam, limitsFrom, missing, mostFrom, oneTeam } from './team-model.js';
import { folderFollows } from './new-session-model.js';
import { limitsEditor, limitsLine, mostWords } from './team-limits.js';
import { cannotLead, teamNo, uiName } from './team-words.js';
import { PARENTS_MOST, sameConversation } from '../task-membership.js';

const $ = (id) => document.getElementById(id);
const option = (value, words, { on = false, off = false } = {}) => `<option value="${escHtml(value)}"${on ? ' selected' : ''}${off ? ' disabled' : ''}>${escHtml(words)}</option>`;
/** the options of a select, written only where they are others than the ones that stand: a list that is open is not closed under the hand */
const fill = (sel, html, value) => { if (sel._html !== html) { sel._html = html; sel.innerHTML = html; } if (sel.value !== value) sel.value = value; };

export function installNewSessionTeam(App) {
  /** the team this form makes → { about, lead, form, who, … } | null: it starts a conversation */
  App.prototype._nsTeam = function () { return (this._ns && this._ns.team) || null; };
  /** …or the team that is made and that this conversation shall lead → { id, title, from, who } | null */
  App.prototype._nsLeads = function () { return (this._ns && !this._ns.team && this._ns.leads) || null; };
  /** whoever leads is a chat on this machine */
  App.prototype._nsLeading = function () { return this._nsTeam() || this._nsLeads(); };
  App.prototype._nsHere = function () { const host = $('input-host'); if (host && host.value) { host.value = ''; host.dispatchEvent(new Event('change', { bubbles: true })); } };
  /** THE MACHINE A CONVERSATION WAS TO RUN ON is put away with what belongs to it, its account and its folder: that folder is none of this machine's. The way back brings them again */
  App.prototype._nsHostAway = function () {
    const ns = this._ns, host = $('input-host')?.value || ''; ns.there = host ? { host, account: $('input-account')?.value || '', folder: ns.folder, text: $('input-cwd')?.value || '' } : null;
    if (host) ns.folder = null; this._nsHere();
  };
  App.prototype._nsHostBack = function () {
    const ns = this._ns, at = ns.there, sel = $('input-host'), acct = $('input-account'), put = (s, v) => { if (!s || s.value === v || ![...s.options].some((o) => o.value === v)) return; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); };
    ns.there = null; if (!at) return; const own = !folderFollows(at.folder); ns.folder = own ? at.folder : null; put(sel, at.host); put(acct, at.account);
    if (own) { const i = $('input-cwd'); if (i) i.value = at.text; this._cwdField?.set(at.text, { commit: false }); }
  };
  /** `id` is one of the team alone: of the groups a form held, no other team stays beside it */
  App.prototype._nsWithTeam = function (id) { return oneTeam([id, ...this._nsTaskIds().filter((x) => x !== id)], id, (x) => isTeam(this.sidebar?._taskById?.(x))).ids; };
  /** a kept form that was to open a login shell: whoever leads, and whoever is led, runs an agent program */
  App.prototype._nsAgentOn = function () { if (terminalOnly($('input-backend')?.value || 'claude')) this._nsKind?.('chat'); };
  App.prototype._nsLeadIn = async function (leads) {
    this._nsAgentOn(); this._nsWhat('conv'); const ns = this._ns, id = leads.id, had = this._nsLeads(); if (!ns) return; ns.leads = { ...leads, who: null }; if (!had) this._nsHostAway();   // (a form that was kept for a lead has its machine put away already)
    this._nsSetGroups(this._nsWithTeam(id), { why: 'leads' });
    const r = await fetchJson(`/api/teams/leaders?team=${encodeURIComponent(id)}`); if (this._ns !== ns || !ns.leads || ns.leads.id !== id) return; ns.leads.who = r && r.ok ? r : null; this._nsPaintFoot();
  };
  /** A FORM THAT WAS KEPT FOR A NEW LEAD IS ASKED FOR AGAIN BY A DOOR THAT NAMES NO TEAM: it starts an ordinary conversation then, which takes nobody's place. The rest of what was entered stands */
  App.prototype._nsLeadOut = function () { const l = this._nsLeads(); if (!l) return; this._ns.leads = null; this._nsHostBack(); this._nsSetGroups(this._nsTaskIds().filter((id) => id !== l.id), { why: 'leads' }); };
  /** what the start of such a one carries besides */
  App.prototype._nsLeadSend = function () {
    const l = this._nsLeads(), ns = this._ns; if (!l) return {};
    return { taskId: l.id, taskIds: this._nsWithTeam(l.id), leads: l.id, leadsFrom: l.from || null, onCreateEnd: (how, msg) => {
      if (how === 'created') this._nsLedSaid(l.id, l.title, msg); else if (how === 'refused') this._nsLeadRefused(ns, t('The new lead could not be started: the team “{team}” is as it was.', { team: l.title }), () => { const g = this.sidebar?._taskById?.(l.id); return g && isTeam(g) && !g.archived ? { taskIds: [l.id], leads: { id: l.id, title: g.title, from: g.led.lead || null } } : {}; });
    } };
  };
  /** A LEAD'S START WAS REFUSED (its own window says why): what became of the team is said, and what was entered stands for the next press, unless another form was begun since. `asks`: how the form is asked for then: over whoever
   *  leads by that press, for one that was refused because another took the place would be refused each time */
  App.prototype._nsLeadRefused = function (ns, words, asks = () => ({})) {
    const mine = this._ns === ns && !!$('dialog-new-session')?.classList.contains('hidden'); if (mine) this._nsKept = { at: Date.now() };
    showToast(mine ? `${words} ${t('What you entered was kept.')}` : words, { type: 'error', duration: 12000, ...(mine ? { action: { label: t('Open the form'), run: () => this.showNewSessionDialog(asks()) } } : {}) });
  };
  /** the conversation runs: does it lead, too */
  App.prototype._nsLedSaid = function (id, title, msg) {
    if (msg && msg.leads !== id) showToast(t('The conversation runs, but it does not lead the team “{team}”. Choose a lead on the team’s page.', { team: title }), { type: 'error', duration: 12000, action: { label: t('Open the team'), run: () => this.openTeam(id) } });
  };
  /** the agent programs of the form, in its order */
  App.prototype._nsAgents = function () { return [...($('input-backend')?.options || [])].filter((o) => !o.hidden && !terminalOnly(o.value)).map((o) => o.value); };
  /** THE SWITCH. The groups that are ticked go along both ways, all of them; only a team that was ticked for the conversation stays behind while the form is a team's (`aside`), for there is no team in a team, and the form says so. What a team was to be about stays with it. While teams are not open (src/team-record.js) there is no such side: whatever door asks for it, a form that was kept too, the form stays a conversation's */
  App.prototype._nsWhat = function (what) {
    const ns = this._ns; if (!ns || (what === 'team') === !!ns.team || (what === 'team' && !this.sidebar?._teamsOpen)) return;
    if (what === 'team') {
      const ids = ns.taskIds, aside = ids.filter((id) => isTeam(this.sidebar?._taskById?.(id))); ns.convIds = ids;
      ns.team = { ...(ns.teamKept || { about: '', lead: null, form: formOf(null, this._nsAgents()), open: false, who: null }), aside };
      this._nsHostAway();   // (a team works on this machine)
      this._nsLoadLeaders(); this._nsSetGroups(ids.filter((id) => !aside.includes(id)), { why: 'team' });
    } else { const { aside } = ns.team; ns.teamKept = ns.team; ns.team = null; this._nsHostBack(); this._nsSetGroups(groupsBack(ns.taskIds, ns.convIds || [], aside || []), { why: 'team' }); this._nsCwdState(ns.cwd); }
    try { window.__vsOp?.('ns-what', { what }); } catch { }
  };
  /** …for a new team in these groups, whatever the form held (one that was kept). `lead`: the conversation that shall lead it, by its key */
  App.prototype._nsTeamFor = function (ids, lead = null) {
    this._nsAgentOn(); this._nsWhat('team'); const up = (ids || []).filter((id) => { const g = this.sidebar?._taskById?.(id); return g && !g.archived && !isTeam(g); }); if (up.length && this._nsTeam()) { this._nsTeam().aside = []; if (this._nsTaskIds().join(',') !== up.join(',')) this._nsSetGroups(up, { why: 'team' }); }
    const team = this._nsTeam(); if (lead && team) { team.lead = lead; this._nsRender(); if (team.who) this._nsLoadLeaders(); }
  };
  App.prototype._nsLoadLeaders = async function () {
    const ns = this._ns, r = await fetchJson('/api/teams/leaders'); if (this._ns !== ns || !ns.team) return;
    const team = ns.team; team.who = r && r.ok ? r : { leaders: [], agents: [], error: teamNo(r) };
    // (one that was named from its own card, before the hub had said who may: it cannot, and the reason is said; else it is taken by the name the list has it by)
    const l = team.lead && (team.who.leaders || []).find((x) => sameConversation(x.key, team.lead)); if (l && cannotLead(l)) { team.lead = null; showToast(teamNo({ code: 'cannot_lead', ...l }), { type: 'error' }); this._nsRender(); } else if (l) team.lead = l.key;
    this._nsPaintTeam(); this._nsPaintFoot();
  };

  /** built once a page: the switch, the team's own rows, its limits */
  App.prototype._nsTeamSetup = function () {
    const what = $('ns-what'), row = $('row-team'), lim = $('ns-team-limits'); if (!what || !row || !lim || row.firstChild) return;
    what.addEventListener('click', (e) => { const b = e.target.closest('button[data-what]'); if (b) this._nsWhat(b.dataset.what); });
    row.innerHTML = `<label class="ns-row"><span class="ns-lab"><span>${escHtml(t('Roughly what it does'))}</span><span class="ns-lab-hint">${escHtml(t('optional, you can change it any time'))}</span></span><input type="text" id="ns-team-about" autocomplete="off"></label>
      <div class="ns-row"><span class="ns-lab"><span>${escHtml(t('Lead'))}</span><span class="ns-lab-hint" id="ns-team-how"></span></span><div class="ns-team-led" id="ns-team-led"><b></b><button type="button" class="agent-btn" data-team-new>${escHtml(t('Start a new one instead'))}</button></div>
        <select id="ns-team-pick" aria-label="${escHtml(t('Use a conversation that runs as the lead'))}"></select><span class="ns-lab-hint">${escHtml(t('The lead opens the members and splits the work among them. You can change the lead any time.'))}</span></div>`;
    row.addEventListener('input', (e) => { if (e.target.id === 'ns-team-about' && this._nsTeam()) this._nsTeam().about = e.target.value; });
    row.addEventListener('change', (e) => {
      const team = this._nsTeam(); if (!team) return;
      if (e.target.id === 'ns-team-pick' && e.target.value) { team.lead = e.target.value; this._nsRender(); row.querySelector('[data-team-new]')?.focus(); }
    });
    row.addEventListener('click', (e) => { if (!e.target.closest('[data-team-new]') || !this._nsTeam()) return; e.preventDefault(); this._nsTeam().lead = null; this._nsRender(); $('ns-team-pick')?.focus(); });
    lim.innerHTML = `<button type="button" class="ns-more-toggle" aria-expanded="false"><span class="ns-chev" aria-hidden="true">›</span><b>${escHtml(t('Advanced options'))}</b><span class="ns-more-names"></span></button><div class="ns-more-body"></div>`;
    lim.querySelector('.ns-more-toggle').addEventListener('click', () => { const team = this._nsTeam(); if (!team) return; team.open = !team.open; this._nsPaintTeam(); });
    $('input-session-name')?.addEventListener('input', () => { if (this._nsTeam()) this._nsPaintFoot(); });
  };

  /** every redraw of the form */
  App.prototype._nsPaintTeam = function () {
    this._nsTeamSetup(); const dlg = $('dialog-new-session'), what = $('ns-what'), row = $('row-team'), lim = $('ns-team-limits'); if (!what || !row || !lim) return;
    const shell = terminalOnly($('input-backend')?.value || 'claude'), team = shell ? null : this._nsTeam(), name = $('input-session-name');
    const leads = this._nsLeads(), line = $('ns-leads'); what.classList.toggle('hidden', shell || !!leads || !this.sidebar?._teamsOpen); if (line) { line.classList.toggle('hidden', !leads); line.textContent = leads ? t('This conversation will lead the team “{team}”.', { team: leads.title }) : ''; } dlg.classList.toggle('ns-leads-team', !!leads); dlg.classList.toggle('ns-team', !!team); dlg.classList.toggle('ns-team-has-lead', !!(team && team.lead));
    for (const b of what.querySelectorAll('button[data-what]')) { const on = (b.dataset.what === 'team') === !!team; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    const label = document.querySelector('#row-session-name .ns-lab > span'); if (label) label.textContent = team ? t('Team name') : t('Session Name');
    const go = dlg.querySelector('.btn-create'); if (go) go.textContent = team ? t('Create') : t('Create Session');
    if (!team) return; if (name) name.placeholder = t('e.g. Website relaunch');
    const about = $('ns-team-about'); if (about && about.value !== team.about) about.value = team.about;
    const who = team.who, rows = (who && who.leaders) || [], led = team.lead && rows.find((l) => l.key === team.lead);
    $('ns-team-how').textContent = team.lead ? t('a conversation that runs') : ''; $('ns-team-led').querySelector('b').textContent = team.lead ? (led && led.name) || team.lead : '';
    fill($('ns-team-pick'), option('', t('A new conversation, set up below')) + (who && who.error ? option('-', who.error, { off: true }) : '') + (rows.length ? `<optgroup label="${escHtml(t('Use a conversation that runs as the lead'))}">` : '') + rows.map((l) => { const why = cannotLead(l), n = l.name || l.key; return option(l.key, why ? `${n} (${why})` : n, { off: !!why }); }).join('') + (rows.length ? '</optgroup>' : ''), '');
    const agents = this._nsAgents(), models = (a) => this.getSessionOptions(a).models || [], accountOf = (a) => { const r = ((this._nsTeam() || {}).who || {}).agents, row = (r || []).find((x) => x.id === a); return row ? row.account : undefined; }, tog = lim.querySelector('.ns-more-toggle'), body = lim.querySelector('.ns-more-body'); team.form = agents.every((a) => team.form.agents[a]) ? team.form : formOf(limitsFrom(team.form), agents);
    const says = () => { lim.querySelector('.ns-more-names').textContent = team.open ? t('unchanged means the usual') : limitsLine(team.form, agents, models, accountOf); };
    tog.setAttribute('aria-expanded', String(!!team.open)); says();
    if (!team.open) { body.replaceChildren(); this._nsTeamEd = null; } else if (!this._nsTeamEd || this._nsTeamEd.of !== team) {
      const ed = limitsEditor({ form: team.form, agents, modelsOf: models, accountOf, changed: () => { team.most = ed.most(); this._nsPaintFoot(); } }); this._nsTeamEd = Object.assign(ed, { of: team }); body.replaceChildren(ed.el);
    } else this._nsTeamEd.notes();
  };

  /** WHAT HOLDS THE PRESS → a refusal as the footer draws it | null: nothing | undefined: the form's own rows are asked, for a new conversation is started */
  App.prototype._nsTeamHolds = function () {
    const team = this._nsTeam(), agent = $('input-backend')?.value || 'claude', leads = this._nsLeads(), cannot = (why) => ({ row: 'backend', key: null, text: t('{agent} cannot lead: {why}', { agent: uiName(agent), why: cannotLead({ reason: why }) || why }) });
    if (leads) { const no = terminalOnly(agent) ? 'not_told' : missing({ title: '-', agent, agents: leads.who && leads.who.agents })?.why; return no ? cannot(no) : undefined; }
    if (!team || terminalOnly(agent)) return undefined; if (this._nsGroups().length > PARENTS_MOST) return { row: 'groups', key: null, text: t('A team belongs to at most {n} Task Groups: take some away.', { n: PARENTS_MOST }) };
    const no = missing({ title: $('input-session-name')?.value || '', most: this._nsTeamEd ? this._nsTeamEd.most() : team.form.most, lead: team.lead, agent, agents: team.who && team.who.agents });
    if (!no) return team.lead ? null : undefined;
    return no.why === 'name' || no.why === 'most' ? { row: no.row, key: null, text: no.why === 'name' ? t('Give the team a name first') : mostWords() } : cannot(no.why);
  };
  /** CREATE IS PRESSED → true: answered here (something holds it, or the lead runs already and nothing is started); false: a new conversation is started like any other, and ends in _nsTeamStart */
  App.prototype._nsTeamPress = function () {
    const no = this._nsTeamHolds(), team = this._nsTeam(); if (no === undefined || !(team || no)) return false;
    if (no) { showToast(t('Cannot create yet: {why}', { why: no.text }), { type: 'error' }); this._nsReveal(no.row); return true; }
    const ns = this._ns, turn = this._nsTurn || 0, title = $('input-session-name').value.trim();
    this._nsTeamMake(team.lead).then((r) => {   // (the form may have been closed meanwhile, and another one begun or this one opened again: what stands is let be)
      if (!r) return; const shut = $('dialog-new-session').classList.contains('hidden'), mine = this._ns === ns; if (mine && shut) this._nsKept = null; if (mine && !shut && turn === (this._nsTurn || 0)) { this.hideDialogs(); this.openTeam(r.team, { takes: team.lead }); return; }   // (its talk stands open, with its lead's chat in it)
      showToast(t('The team “{team}” is made', { team: title }), { duration: 9000, action: { label: t('Open the team'), run: () => this.openTeam(r.team, { takes: team.lead }) } });
    });
    return true;
  };
  /** the team is made → the hub's answer | null: said, and the form stands as it was. One press at a time, of this form: a press of a form closed since, whose team is not to be, holds up nobody */
  App.prototype._nsTeamMake = async function (lead) {
    const team = this._nsTeam(), ns = this._ns, turn = this._nsTurn || 0, press = `form ${turn}`; if (!team || (ns.teamBusy && (lead || ns.teamBusy === press))) { if (team && ns.teamBusy !== press) showToast(t('This team is being made already')); return null; }
    const most = mostFrom(this._nsTeamEd ? this._nsTeamEd.most() : team.form.most); if (most !== null) team.form.most = most; ns.teamBusy = press;
    const body = { title: ($('input-session-name')?.value || '').trim(), ...(team.about.trim() ? { objective: team.about.trim() } : {}), parents: this._nsGroups().map((g) => g.id), limits: limitsFrom(team.form), ...(lead ? { lead } : {}) };
    let r = null; try { r = await fetchJson('/api/teams', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } finally { if (ns.teamBusy === press) ns.teamBusy = null; }
    if (!r || !r.ok) { showToast(teamNo(r), { type: 'error' }); if (this._nsTeam() === team) this._nsLoadLeaders(); return null; }
    if (turn !== (this._nsTurn || 0) && !lead) {   // (the form was closed meanwhile: nobody is to be started. Closed by the person that is no news; closed and kept it is, unless Create was pressed again since: app.js `over`)
      this._nsTeamDrop(r.team); if (this._nsKept && this._nsPress === press) showToast(t('Nothing was started — the form was closed before the team was made'), { type: 'error' }); return null;
    }
    return r;
  };
  /** …the one that was to have a new lead goes again. Not answered: the hub takes it away itself, an hour later or at its next start */
  App.prototype._nsTeamDrop = function (id) { return fetchJson(`/api/teams/${encodeURIComponent(id)}`, { method: 'DELETE' }); };
  /** the start of a new lead, `send` as every start is sent → true: it is on its way */
  App.prototype._nsTeamStart = async function (send) {
    const ns = this._ns, title = send.name, r = await this._nsTeamMake(null); if (!r) return false; const id = r.team;
    this.createSession({ ...send, ticked: { channels: [], keys: [] }, taskId: id, taskIds: [id], leads: id, onCreateEnd: (how, msg, win) => {
      if (how === 'closed' && msg && msg.asksFirst) { this._nsTeamDrop(id); return; }   // (its window was closed over the question about its folder: nothing has run, and nothing will)
      if (how === 'refused') { this._nsTeamDrop(id); this._nsLeadRefused(ns, t('The team “{team}” was not made: its lead could not be started.', { team: title })); return; }
      if (how !== 'created') return; this.sidebar?._teamFold?.(id, true); if (msg && msg.leads === id && win && this.wm.windows.get(win.id) === win) this.openTeam(id, { takes: win });   // (the window it began in becomes the team's, with its chat in it)
      this._nsLedSaid(id, title, msg);
    } });
    return true;
  };
}
