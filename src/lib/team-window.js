// A TEAM'S WINDOW (row B-5418; 主开发 r18278 / r18281 / r18288 after the owner's picture, lane bl-design; the owner's words of 2026-12-31): the one place of a team, one window each. Four parts, by name at its head: the talk (./team-talk.js), its members, its chart (./team-chart-view.js), and its settings,
// which hold from the moment they are changed. What the group is (its name, where it belongs, what it is about) is read from the page's own list and written by the group's own door; who is in it, the limits and what the person allowed is asked of
// GET /api/teams/:id, at the opening and whenever the group or one of its conversations moved.
// WHAT THE PERSON DOES WITH A MEMBER is what a conversation's card does, by the same doors (./session-card.js): open, stop, resume, archive. WHO LEADS is changed here alone, over the one this page showed.
import { escHtml, fetchJson, showConfirmDialog, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { runCommand } from './contributions.js';
import { rowContext } from './session-card.js';
import { enterRow } from './resume-pacer.js';
import { personChange, personPut, holdFill, PROSE } from './person-input.js';
import { touches, metaChanged, windowVerdict } from '../task-delta.js';
import { sameConversation, liveIdOf } from '../task-membership.js';
import { formOf, inPlaceOf, isTeam, kindOfNow, limitsFrom, mostFrom, parentsStand, placeNow, turnOf, waitsFirst } from './team-model.js';
import { groupsListed, parentsField } from './group-picker.js';
import { limitsEditor, mostWords } from './team-limits.js';
import { cannotLead, teamNo, uiName } from './team-words.js';
import { usesOf } from './team-uses.js';
import { askRights, managesSome, rightChips, speaksFirst } from './team-managing.js';
import { askTold, toldWords } from './team-telling.js';
import { chartOf } from './team-chart-view.js';
import { teamFeed } from './team-feed.js';
import { talkOf, windowOf } from './team-talk.js';
import { convNow, nowWords } from './conv-now.js';
import { answerLine, answersOf, onAnswers } from './lead-asks.js';
import { techFoldHtml } from './plain-words.js';   // THE door of a fold
import { clockOf } from './page-time.js';

const TABS = ['talk', 'members', 'chart', 'settings'];   // (the first is where a page opens that nobody asked a tab of)
const LIST_MS = 300;   // a burst of lists is one look
const url = (id, tail = '') => `/api/teams/${encodeURIComponent(id)}${tail}`;
const ask = (id, tail, body, method = 'POST') => fetchJson(url(id, tail), { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const option = (value, words, { on = false, off = false } = {}) => `<option value="${escHtml(value)}"${on ? ' selected' : ''}${off ? ' disabled' : ''}>${escHtml(words)}</option>`;
const press = (act, words, cls = '') => `<button type="button" class="agent-btn ${cls}" data-act="${act}">${escHtml(words)}</button>`;
/** a conversation of this page's list by its key, and how the list calls it */
export const rowOf = (sidebar, key) => (sidebar._allSessions || []).find((s) => sameConversation(sidebar._memberKey(s), key)) || null;
export const nameOf = (app, m) => { const s = rowOf(app.sidebar, m.key), team = app.sidebar._teamOf?.(m.key); return (team && app.sidebar._teamCalls(team, s, m.key, m.name)) || (s && rowContext(app, s).displayName) || m.name || m.key; };   // (one of a team never by its folder, ./team-model.js calledOf)

/** WHAT THE PAGE'S LIST SAYS OF THE CONVERSATION `key` NOW → { does (./team-model.js kindOfNow), now: its state (../conv-now.js), turns: its turn runs, asks: its open questions, at: 'live' | 'terminal' | 'stopped' | '' where this page does not have it, webuiId } */
export function stands(app, key) {
  const sidebar = app.sidebar, s = rowOf(sidebar, key); if (!s) return { does: null, now: null, turns: false, asks: 0, at: '', webuiId: null };
  const id = liveIdOf(s), w = id && (sidebar._webuiSessions || []).find((x) => x.id === id), at = placeNow(s, w), asks = app.sessionAsks?.count?.(s) || 0;
  const now = sidebar._nowOf(s); return { does: kindOfNow(now.does), now, turns: !!w && w.mode === 'chat' && w.turn === 'running', asks, at, webuiId: id || null };
}
/** its own window, as its card opens it */
const openRow = (app, s) => { const c = rowContext(app, s); return s.status === 'stopped' ? runCommand('session.viewHistory', c) : s.status === 'tmux' ? runCommand('session.viewTmux', c) : s.webuiId && !s.runsIn ? runCommand('session.focusWindow', c) : enterRow(app, s, c.displayName); };
/** …of the conversation `key`, or it is said that this page does not have it */
export function openChatOf(app, key, name = '') { const s = rowOf(app.sidebar, key); if (s) return openRow(app, s); showToast(t('“{name}” is not on this page’s list of conversations now', { name: name || key }), { type: 'error' }); return undefined; }

/**
 * WHO LEADS IT, ASKED AND CHANGED. `facts`: the team as GET /api/teams/:id gave it; `pick`: the key that is chosen as the question opens. A new conversation is started in the form of every start and leads once it runs;
 * one that runs takes the place at once. → true: another one leads now
 */
export async function askLead(app, facts, pick = null) {
  const sidebar = app.sidebar, { id, title, members } = facts, was = facts.lead, r = await fetchJson(`/api/teams/leaders?team=${encodeURIComponent(id)}`);
  if (!r || !r.ok) { showToast(teamNo(r), { type: 'error' }); return false; }
  const may = (r.leaders || []).filter((l) => !(was && sameConversation(l.key, was))), inside = (l) => members.some((m) => sameConversation(m.key, l.key)), still = members.filter((m) => !m.lead && !may.some((l) => sameConversation(l.key, m.key)));
  const no = pick && may.find((l) => l.reason && sameConversation(l.key, pick)); if (no) { showToast(teamNo({ code: 'cannot_lead', ...no }), { type: 'error' }); return false; }
  const line = (l) => { const why = cannotLead(l), n = nameOf(app, l); return option(l.key, why ? `${n} (${why})` : n, { on: !!pick && !why && sameConversation(l.key, pick), off: !!why }); };
  const group = (words, list) => (list.length ? `<optgroup label="${escHtml(words)}">${list.map(line).join('')}</optgroup>` : '');
  const box = document.createElement('label'); box.className = 'team-w-ask';
  box.innerHTML = `<span>${escHtml(t('New lead'))}</span><select>${option('', t('Start a new conversation'))}${group(tc('team', 'Members'), [...may.filter(inside), ...still.map((m) => ({ key: m.key, name: m.name, reason: 'not_running' }))])}${group(t('Other conversations'), may.filter((l) => !inside(l)))}</select>`;
  const old = was ? nameOf(app, members.find((m) => m.lead) || { key: was }) : null;
  const message = old ? [t('“{name}” becomes an ordinary member. Whether it stays or is archived, the new lead decides.', { name: old }), t('The limits, the settings and the folders you allowed this team stay as they are. What you gave “{name}” itself stays with it.', { name: old })] : [t('Nobody leads this team now. The new lead opens, directs and ends its members.')];
  if (!(await showConfirmDialog({ title: was ? t('Change the lead') : t('Choose a lead'), message, confirmText: was ? t('Change') : t('Choose'), extra: box }))) return false;
  const key = box.querySelector('select').value;
  if (!key) { const s = was && rowOf(sidebar, was), here = s && !s.host ? s : null; app.showNewSessionDialog({ taskIds: [id], leads: { id, title, from: was }, ...(here && here.cwd ? { cwd: here.cwd } : {}), ...(here && here.backend ? { backend: here.backend } : {}) }); return false; }
  return setLead(app, facts, key);
}
/** …the conversation `key` leads from now on, over the one this page showed */
export async function setLead(app, facts, key) {
  const r = await ask(facts.id, '/lead', { lead: key, from: facts.lead });
  if (!r || !r.ok) { showToast(teamNo(r), { type: 'error' }); return false; }
  showToast(t('“{name}” leads the team now', { name: nameOf(app, { key: r.lead || key }) })); return true;
}

const windowIs = (app, id) => [...app.wm.windows.values()].find((w) => w._teamId === id) || null, FAR_MS = 100, FAR_TRIES = 30;
/** ITS WINDOW WAITS ON A DESKTOP THAT THIS PAGE HAS NOT BUILT (a page just loaded has built the one on show alone) → where, or null. A second window here would part the team from the chats that sit in the first */
export const waitsFar = (app, id) => (windowIs(app, id) ? null : app.desktopManager?.heldElsewhere?.((w) => (w.openSpec?.action === 'openTeam' || w.openSpec?.action === 'openTeamTalk') && w.openSpec.teamId === id) || null);
/** …the person is taken there, as to a chat that waits so (desktop-manager.js revealHeldSession), and `then` runs once it stands → true | false: it waits nowhere */
export function goesFar(app, id, then) {
  const far = waitsFar(app, id); if (!far) return false; let tries = 0;
  const stands = () => { if (windowIs(app, id) || ++tries > FAR_TRIES) then(); else setTimeout(stands, FAR_MS); }; Promise.resolve(app.desktopManager.switchTo(far.desk)).then(stands, stands); return true;
}

const SIZE = { width: 1100, height: 780 };

/** THE WINDOW. One a team: asked for again it comes to the front, with the part that was asked for. `room`: whom the talk is asked for with · `laid`: a layout brings it back, no press asked for anybody · `comes`: the window of that one is on its way into the talk (./team-talk.js seatFor) · `takes`: a conversation of the team, by its key or as the window that shows it, that is taken into the talk; where this one is made for it, it stands where that one stood */
export function openTeam(app, id, { syncId, tab, row = null, room = null, laid = false, comes = false, takes = null } = {}) {
  const guest = takes && typeof takes === 'object' && app.wm.windows.get(takes.id) === takes ? takes : null, key = typeof takes === 'string' ? takes : null;
  const sidebar = app.sidebar, had = windowIs(app, id); if (!had && !syncId && !laid && !comes) { const asked = arguments[2]; if (goesFar(app, id, () => openTeam(app, id, asked))) return null; }
  if (had) {
    if (comes) { const c = had._tabChain; if (c && c.tabs[0] !== had.id) app.wm._detachFromChain(c, had.id); if (had.isMinimized) { app.wm.witnessGeometry(had.id); app.wm.restore(had.id); } had._teamTalk.go(room, { comes }); had._teamTab('talk'); return had; }   // (it comes to the front with whoever comes)
    // CHOSEN FIRST, REVEALED LAST: a reveal shows whoever sits there as it is asked, also behind a change of the desktop, so what is chosen after it would be lost
    let away = false; if (guest || key) { had._teamTab('talk'); if (guest) had._teamTalk.take(guest); else away = had._teamTalk.go(key, { takes: true }); } else { if (TABS.includes(tab)) had._teamTab(tab, row); if (room && !laid) { had._teamTab('talk'); away = had._teamTalk.go(room); } }
    if (!away) app.wm.revealWindow(had.id, { replay: !!syncId }); return had;   // (…and not over the chat of one who has no room here: that one was opened by itself)
  }
  const task = () => { const g = sidebar._taskById(id); return g && isTeam(g) ? g : null; };

  const openSpec = { action: 'openTeam', teamId: id }; let at = TABS.includes(tab) ? tab : TABS[0]; if (at !== TABS[0]) openSpec.tab = at; if (room) openSpec.room = room;
  const stood = guest || (key && windowOf(app, key)), box = stood && !stood._tabChain && !stood.isMinimized && !stood._hiddenByDesktop ? stood.element : null, whole = !!box && stood.isMaximized; if (key) room = key.slice(key.indexOf(':') + 1);
  const win = app.wm.createWindow({ title: task()?.title || t('Team'), type: 'team', syncId, openSpec, ...(box && !whole ? inPlaceOf({ x: box.offsetLeft, y: box.offsetTop, width: box.offsetWidth, height: box.offsetHeight }, SIZE, app.wm._workspaceBox?.()) : SIZE) }); if (whole) { app.wm.witnessGeometry(win.id); app.wm.toggleMaximize(win.id); } win._teamId = id;
  const root = document.createElement('div'); root.className = 'team-w';
  root.innerHTML = '<div class="team-w-top"><div class="sidebar-subtabs team-w-tabs" role="tablist"></div><div class="team-w-head"></div></div><div class="team-w-body"></div>'; win.content.appendChild(root);
  const head = root.querySelector('.team-w-head'), tabs = root.querySelector('.team-w-tabs'), body = root.querySelector('.team-w-body');
  let named = at === 'settings' ? row : null, facts = null, no = null, known = false, turn = 0, closed = false, timer = null, sheet = null, chart = null;   // `facts`: the hub's answer; `no`: why there is none; `known`: it stood on this page's list, which hears of a new one a moment after the hub's answer; `sheet`: the settings as they are drawn, kept while something else stands there, with what was typed in them; `chart`: the picture, kept likewise; `named`: the one of the settings that a link asked for (src/internal-link.js), till it is shown

  // what each may use (./team-uses.js), under its line where it was asked for; where it was given by name is that conversation's Properties
  const uses = usesOf(id, { press, leadOf: () => facts && facts.lead, drawn: (anew) => { if (anew) { if (at === 'members') body._html = null; else chart?.anew(); } draw(); }, props: (key) => { const s = rowOf(sidebar, key); if (s) return app.openSessionProps(s, { section: 'may-use' }); return openChatOf(app, key, nameOf(app, facts.members.find((m) => m.key === key) || { key })); } });

  // the talk stands from the window's beginning to its end, whichever part is shown: whoever sits in it is a window (./team-talk.js)
  const talk = talkOf(app, win, id, { room, laid, comes, takes: !!key, guest, spec: openSpec, shows: at === 'talk' }); root.appendChild(talk.el); win._teamTalk = talk;

  // ── what is known ──
  async function read() {
    const mine = ++turn, r = await fetchJson(url(id)); if (closed || mine !== turn) return;
    if (r && r.code === 'no_team' && !task()) { if (!known && !syncId) showToast(teamNo(r), { type: 'error' }); app.wm.closeWindow(win.id); return; }
    if (r && r.ok) { facts = r.team; no = null; uses.only(facts.members.map((m) => m.key)); uses.heard(); chart?.heard(); } else no = teamNo(r); draw();
  }
  const agents = () => app._nsAgents?.() || [], models = (a) => app.getSessionOptions(a).models || [];
  const live = () => new Map((sidebar._webuiSessions || []).map((s) => [s.id, s]));
  /** what one does now, by the one reading of every place (sidebar `_nowOf`); of one that this page's list does not have, what the hub said of the team */
  const nowOf = (m) => { const s = rowOf(sidebar, m.key); return s ? sidebar._nowOf(s) : { does: m.runs ? 'on' : 'stopped', at: null }; }, doing = (m) => kindOfNow(nowOf(m).does);
  /** what moved of its conversations since the last look: the hub is asked again only for that */
  const seen = () => { const on = live(); return JSON.stringify((facts ? facts.members : []).map((m) => { const s = rowOf(sidebar, m.key), w = s && on.get(liveIdOf(s)); return [m.key, s && s.status, w && w.turn, w && w.permissionMode, !!s && sidebar.isArchived(s)]; })); };
  let was = '[]', stale = false;   // (`stale`: the accounts changed, so of what kind the ones are that the settings give may be another by now)

  // ── what is drawn ──
  /** written only where it is other than what stands, and the hand stays on what it held */
  const put = (el, html) => {
    if (el._html === html) return; el._html = html; const on = document.activeElement, act = on && el.contains(on) ? on.dataset.act : null, key = act ? on.closest('[data-key]')?.dataset.key : null; el.innerHTML = html; if (!act) return;
    [...el.querySelectorAll('[data-act]')].find((b) => b.dataset.act === act && (b.closest('[data-key]')?.dataset.key || null) === (key || null))?.focus();
  };
  /** how one stands, in a word; of one that is stopped both: that it is, and that it asked something. Of one that is archived and runs both, too: it runs on under that mark, which a resume does not take back either. (Its dot stays quiet) */
  const wordsOf = (m) => { const s = rowOf(sidebar, m.key), away = !!s && sidebar.isArchived(s), n = nowOf(m), runs = m.runs; return [away ? t('archived') : runs || n.does === 'stopped' ? null : t('stopped'), (runs || !away) && !(away && n.does === 'stopped') ? nowWords(n) : null].filter(Boolean).join(' · '); };
  const inWord = (m) => `<span class="team-w-does">${escHtml(wordsOf(m))}</span>`;
  /** …said anew in place as it moves, and each while, for the times go on: nothing else of the list does */
  const finer = () => { if (!facts || body.hidden) return; if (at === 'members') for (const e of body.querySelectorAll('[data-key] .team-w-does')) { const key = e.closest('[data-key]').dataset.key, m = facts.members.find((x) => x.key === key), words = m ? wordsOf(m) : '', dot = e.closest('.team-w-m')?.querySelector('.team-dot'); if (m && e.textContent !== words) e.textContent = words; if (m && dot && !sidebar.isArchived(rowOf(sidebar, key) || {})) dot.dataset.does = doing(m) || 'off'; } else if (at === 'chart') chart?.follow(); };
  /** one of this team by its key, as the page calls it */
  const called = (key) => nameOf(app, facts.members.find((m) => sameConversation(m.key, key)) || { key });
  const byName = (m) => `<button type="button" class="team-w-name" data-act="open">${escHtml(nameOf(app, m))}</button>`;
  /** the presses of one that does not lead: what its card does, and what is done to it here alone */
  const doesTo = (m) => { const s = rowOf(sidebar, m.key), away = !!s && sidebar.isArchived(s); return `${s && m.runs ? press('stop', t('Stop')) : s && !away ? press('resume', t('Resume')) : ''}${s || !m.runs ? press('archive', away ? t('Unarchive') : t('Archive')) : ''}${m.runs && !away ? press('lead', facts.lead ? t('Let it lead…') : t('Let it lead')) : ''}${away ? '' : press('rights', t('Change its rights…')) + press('told', t('What it is told…'))}`; };
  const rowsOfTeam = () => task() || {}, ledOpen = new Set(); onAnswers(() => { body._html = null; draw(); }, win._listenerCtl.signal);
  /** what is to be said of one, under its line and beside its card */
  const saysOf = (m) => {
    const says = []; if (m.lead) return '';
    if (m.more) says.push(`<div class="team-w-says">${m.more === 'unknown' ? escHtml(t('In which permission mode it runs is not known here, so it may do more without asking you than its lead.')) : `${escHtml(t('It may do more without asking you than its lead, until its next start.'))} ${press('restart', t('Restart now'))}`}</div>`);
    if (m.picked) says.push(`<div class="team-w-says">${escHtml(t('You picked its permission mode by hand, and that stands, whatever its lead may do.'))}</div>`);
    if (m.asks) says.push(`<div class="team-w-says">${escHtml(t('It asks you before each step: the mode of its lead is not one its agent has. A mode you pick for it in its chat stands.'))}</div>`);
    if (toldWords(m.told)) says.push(`<div class="team-w-says">${escHtml(toldWords(m.told))}</div>`);
    for (const q of app.sessionAsks?.withLead?.(m.key) || []) says.push(`<div class="team-w-says team-w-asks">${escHtml(t('Asks the lead: {question}', { question: q }))}</div>`);   // (…none of the person's, who may read all of it here)
    const asks = (rowsOfTeam().led || {}).asks; for (const r of (asks ? asks.rows : []).filter((x) => x.with === 'lead' && sameConversation(x.key, m.key)).slice(0, 1)) says.push(`<div class="team-w-says team-w-asks">${escHtml(t('Its program asks whether it may, and the lead has it: {time}', { time: clockOf(r.since) }))}</div>`);
    { const l = answersOf(rowsOfTeam(), m.key); says.push(techFoldHtml(l.map((a) => answerLine(t, a)), { summary: t('What the lead answered its program for you: {n}', { n: l.length }), open: ledOpen.has(m.key), className: 'team-w-says team-w-answers' })); }   // (each of them can be looked up: what, yes or no, when; none of them = no fold)
    if (m.goneOn) says.push(`<div class="team-w-says">${escHtml(t('Its window was cleared and goes on as another conversation of this team.'))}</div>`);
    return says.join('');
  };
  function memberHtml(m, on) {
    const s = rowOf(sidebar, m.key), does = doing(m), away = !!s && sidebar.isArchived(s), acts = `${doesTo(m)}${uses.button(m)}`;
    return `<li class="team-w-m" data-key="${escHtml(m.key)}"><span class="team-dot" data-does="${(!away && does) || 'off'}" aria-hidden="true"></span><div class="team-w-who">${byName(m)}${inWord(m)}${m.for ? `<div class="team-w-for">${escHtml(m.for)}</div>` : ''}${rightChips(m, called)}${saysOf(m)}</div><div class="team-w-acts">${acts}</div>${uses.html(m)}</li>`;
  }
  /** what holds while the lead is stopped: a right that a member was given does not hang on whether the lead runs */
  const leadStops = () => { const some = facts.members.filter((m) => !m.lead && managesSome(m)).map((m) => nameOf(app, m)); return some.length ? t('The lead is stopped. Until it runs again, only who has a right to it opens, directs or ends members: {names}', { names: some.join(t(', ')) }) : t('The lead is stopped: until it runs again, nobody opens, directs or ends the members.'); };
  /** …and while it runs in a terminal: nobody opens members or changes a mode then, for that is held to the lead's own, and what a member has a right to end it ends */
  const leadTyped = () => { const some = facts.members.filter((m) => !m.lead && managesSome(m, ['end'])).map((m) => nameOf(app, m)); return some.length ? t('The lead runs in a terminal now, and only a chat leads: until it is resumed as a chat, or another one leads, nobody opens members or changes their mode, and only who has a right to it stops or archives them: {names}', { names: some.join(t(', ')) }) : t('The lead runs in a terminal now, and only a chat leads: until it is resumed as a chat, or another one leads, nobody opens, directs or ends the members.'); };
  const NOBODY_LEADS = () => t('Nobody leads this team. Its members stay as they are, and nobody opens, directs or ends them until somebody leads.');
  function membersHtml() {
    const lead = facts.members.find((m) => m.lead), on = live(), rest = waitsFirst(facts.members.filter((m) => !m.lead), (m) => doing(m) === 'waits');
    const ended = !!lead && !lead.runs, top = lead ? `<div class="team-w-led" data-key="${escHtml(lead.key)}"><span class="badge-team-lead session-card-badge">${escHtml(t('Lead'))}</span>${byName(lead)}${inWord(lead)}${ended && rowOf(sidebar, lead.key) ? press('resume', t('Resume')) : ''}${press('swap', t('Change the lead…'))}${uses.button(lead)}${ended ? `<div class="team-w-says" role="note">${escHtml(leadStops())}</div>` : lead.terminal ? `<div class="team-w-says" role="note">${escHtml(leadTyped())}</div>` : ''}${uses.html(lead)}</div>`
      : `<div class="team-w-led team-w-nobody" role="note"><span>${escHtml(NOBODY_LEADS())}</span>${press('swap', t('Choose a lead…'))}</div>`;
    return `${top}${rest.length ? `<ul class="team-w-list">${rest.map((m) => memberHtml(m, on)).join('')}</ul>` : `<div class="empty-hint">${escHtml(t('No members yet'))}</div>`}<p class="team-w-hint">${escHtml(t('The lead sees to them, and you can do it yourself any time. At most {n} members; archived ones do not count.', { n: facts.limits.most }))}</p>`;
  }

  /** the chart: made at its first showing. Beside a card stand its presses: the talk with it, and what the members' part does */
  const picture = () => {
    const stateOf = (m) => { const s = rowOf(sidebar, m.key), away = !!s && sidebar.isArchived(s); return { does: away ? null : doing(m), words: wordsOf(m) }; };
    const whereOf = (key) => { const s = rowOf(sidebar, key); return s ? [uiName(s.backend || 'claude'), s.cwd].filter(Boolean) : []; }, isNow = (was, is) => was.startsWith('webui:') && (sidebar._webuiSessions || []).some((w) => w.id === was.slice(6) && (w.backendSessionId || w.claudeSessionId) === is.slice(is.indexOf(':') + 1));
    const actsOf = (m) => `${press('open', tc('team', 'Talk'))}${m.lead ? `${!m.runs && rowOf(sidebar, m.key) ? press('resume', t('Resume')) : ''}${press('swap', t('Change the lead…'))}` : doesTo(m)}`;
    const note = () => { const lead = facts.members.find((m) => m.lead); return !lead ? `<span>${escHtml(NOBODY_LEADS())}</span> ${press('swap', t('Choose a lead…'))}` : lead.runs && !lead.terminal ? '' : `<span>${escHtml(lead.runs ? leadTyped() : leadStops())}</span>`; };
    const c = chartOf({ teamId: id, facts: () => facts, nameOf: called, stateOf, whereOf, actsOf, saysOf, isNow, note, uses, press, put }); teamFeed(app).on(c.heard, win._listenerCtl.signal); return c;
  };

  /** the settings: built once, and then each part follows what is known, never under a hand that writes there */
  function settings() {
    const el = document.createElement('div'), kept = (k) => `<div class="team-w-f team-w-kept" data-of="${k}" role="status" hidden><span>${escHtml(t('Not saved'))}</span>${press('resend', t('Try again'))}</div>`; el.className = 'team-w-set';
    el.innerHTML = `<label class="team-w-f"><span>${escHtml(t('Team name'))}</span><input type="text" data-f="title" autocomplete="off"></label>${kept('title')}<div class="team-w-f" data-f="parents"><span>${escHtml(t('Which Task Groups it belongs to'))} <span class="team-w-also">${escHtml(t('several allowed'))}</span></span></div>
      <label class="team-w-f"><span>${escHtml(t('Roughly what it does'))}</span><textarea data-f="about" rows="2"></textarea></label>${kept('about')}<div class="team-w-f"><span>${escHtml(t('Lead'))}</span><div data-f="lead" class="team-w-led"></div></div><div class="team-w-f"><span>${escHtml(t('Who speaks to you first'))}</span><div data-f="first" class="team-w-chips"></div><p class="team-w-hint">${escHtml(t('The others tell the lead. Whoever you write to can answer you.'))}</p></div>
      <div class="team-w-f"><span>${escHtml(t('Advanced options'))}</span><div data-f="limits"></div></div><div class="team-w-f" data-f="allowed-row"><span>${escHtml(t('What you allowed this team'))}</span><ul data-f="allowed" class="team-w-allowed"></ul></div><p class="team-w-hint">${escHtml(t('Changes take effect at once.'))}</p>`;
    const f = (k) => el.querySelector(`[data-f="${k}"]`), title = f('title'), about = f('about'), parents = parentsField({ sidebar, id, drawn: () => { if (!closed) draw(); } }); f('parents').appendChild(parents.el); let form = null, stamp = null, busy = false, again = false, ed = null;
    // WHAT WAS TYPED IS NEVER WRITTEN OVER: `_stood` is what the hub was last known to hold. Another text in the box is the person's until the hub has it, by this page's save or by any other, and where its save failed the line under it
    // says so and sends it again. While nobody can say what the hub holds (the Task Groups are not read) nothing is taken for held
    const fill = (box, v) => {
      const under = document.activeElement === box, mine = box._stood !== undefined && box.value !== box._stood && box.value !== v && (under || personPut(box)); el.querySelector(`[data-of="${box.dataset.f}"]`).hidden = !mine || under || !!box._goes; if (mine) return;
      if (box.value !== v) box.value = v; box._stood = v; holdFill(box);
    };
    const send = async (box, field, v) => { const typed = box.value; box._goes = (box._goes || 0) + 1; const r = await sidebar._taskUpdate(id, { [field]: v }); box._goes -= 1; if (r) box._stood = typed; if (!closed) draw(); };
    const SEND = { title: () => { const v = title.value.trim(), g = task(); if (!g) return undefined; if (v && v !== g.title) return send(title, 'title', v); title._stood = title.value; return follow(); }, about: () => { const v = about.value, g = task(); if (!g) return undefined; if (v !== (g.objective || '')) return send(about, 'objective', v); about._stood = v; return follow(); } };
    for (const box of [title, about]) { box.onchange = personChange(box, SEND[box.dataset.f], PROSE); box.addEventListener('blur', () => { if (!closed) follow(); }); }
    const same = (a, b) => JSON.stringify(limitsFrom(a)) === JSON.stringify(limitsFrom(b)), stands = () => formOf(facts.limits, agents());
    async function save() {
      if (mostFrom(ed.most()) === null) showToast(mostWords(), { type: 'error' }); if (busy) { again = true; return; } if (same(form, stands())) return; busy = true;
      try {
        do {
          // (the window may be closed by now: what was changed before that is still sent, and a refusal is still said. Only nothing is drawn any more)
          again = false; const r = await ask(id, '/limits', { limits: limitsFrom(form), base: stamp });
          if (r && r.limits) { facts = { ...facts, limits: r.limits, stamp: r.stamp }; stamp = r.stamp; } if (!r || !r.ok) { again = false; showToast(teamNo(r), { type: 'error' }); form = stands(); if (!closed) ed.set(form); }
        } while (again);
      } finally { busy = false; } if (!closed) read();   // (who may do more than its lead, now)
    }
    function follow() {
      const g = task(); if (!g || !facts) return; fill(title, g.title); fill(about, g.objective || ''); parents.follow();
      const lead = facts.members.find((m) => m.lead); put(f('lead'), `<b>${escHtml(lead ? nameOf(app, lead) : t('Nobody leads this team'))}</b>${press('swap', lead ? t('Change the lead…') : t('Choose a lead…'))}`);
      put(f('first'), facts.members.filter((m) => m.lead || (lead && speaksFirst(m))).map((m) => `<span class="team-w-chip">${escHtml(nameOf(app, m))}</span>`).join('') || `<span>${escHtml(t('Nobody does now'))}</span>`);
      if (!ed) { form = stands(); stamp = facts.stamp; ed = limitsEditor({ form, agents: agents(), modelsOf: models, accountOf: (a) => (facts.accounts || {})[a], changed: save }); f('limits').appendChild(ed.el); ed.el.addEventListener('focusout', () => { if (!closed) follow(); }); } else if (!busy && !ed.typing() && stamp !== facts.stamp) { stamp = facts.stamp; if (!same(form, stands())) ed.set(form = stands()); } ed.notes();
      const row = (folder, agent) => `<li data-folder="${escHtml(folder)}" data-key="${escHtml(folder + '|' + (agent || ''))}"${agent ? ` data-agent="${escHtml(agent)}"` : ''}><span>${escHtml(agent ? t('The settings that stand in {folder}, for {agent}', { folder, agent: uiName(agent) }) : t('Working in {folder}', { folder }))}</span>${press('back', t('Take back'))}</li>`;
      f('allowed-row').hidden = !(facts.folders.length || facts.seen.length); put(f('allowed'), [...facts.folders.map((x) => row(x, null)), ...facts.seen.map((x) => row(x.folder, x.agent))].join(''));
    }
    return { el, follow, resend: (k) => SEND[k](), mark: (row) => (ed ? ed.mark(row) : null) };
  }

  function draw() {
    if (closed) return; const g = task(), v = windowVerdict(g, { loaded: sidebar._tasksLoaded, unread: sidebar._tasksUnread }); known = known || !!g; if (v === 'gone' && known) { app.wm.closeWindow(win.id); return; }
    const wait = v !== 'show' ? (v === 'held' ? t('Task Groups cannot be read right now — this window stays and fills in when they read again') : t('Loading…')) : facts ? null : no || t('Loading…'); root.classList.toggle('team-w-wait', !!wait); const said = at === 'talk' && !!g; root.classList.toggle('in-talk', said); body.hidden = said; talk.el.hidden = !said;
    if (g) {
      app.wm.setTitle(win.id, g.title); const up = parentsStand(g, (p) => sidebar._taskById(p)).map((p) => sidebar._taskById(p));
      put(head, `${up.length ? `<span class="team-w-of">${escHtml(groupsListed(up))}</span>` : ''}${g.archived ? `<span class="team-w-nobody" role="note">${escHtml(t('This team is archived.'))} ${press('unarchive', t('Unarchive'))}</span>` : ''}${facts && no ? `<span class="team-w-nobody" role="status">${escHtml(t('It could not be read again just now: this is how it stood before.'))} ${press('again', t('Try again'))}</span>` : ''}`);
    }
    was = seen();
    put(tabs, TABS.map((k) => `<button type="button" class="sidebar-subtab${k === at ? ' active' : ''}" role="tab" aria-selected="${k === at}" data-act="tab-${k}">${escHtml(k === 'talk' ? tc('team', 'Talk') : k === 'chart' ? tc('team', 'Chart') : k === 'members' ? tc('team', 'Members') : t('Settings'))}</button>`).join(''));
    const pic = !wait && at === 'chart'; body.classList.toggle('team-w-pic', pic); if (!pic) chart?.shown(false);
    if (said) return void talk.follow();
    if (wait) { put(body, `<div class="empty-hint" role="status">${escHtml(wait)}${no && v === 'show' ? ` ${press('again', t('Try again'))}` : ''}</div>`); return; }
    if (at === 'members') { put(body, `<div class="team-w-members">${membersHtml()}</div>`); finer(); return; }
    if (pic) { chart = chart || picture(); if (chart.el.parentNode !== body) { body._html = null; body.replaceChildren(chart.el); } chart.follow(); chart.shown(true); return; }
    sheet = sheet || settings(); if (sheet.el.parentNode !== body) { body._html = null; body.replaceChildren(sheet.el); } sheet.follow(); if (named && facts) { const k = named; named = null; requestAnimationFrame(() => { const b = closed ? null : sheet.mark(k); if (!b) return; const c = body.getBoundingClientRect(), r = b.getBoundingClientRect(); body.scrollTop += r.top - c.top - Math.max(0, (body.clientHeight - r.height) / 2); }); }   // (a frame later: it may have been put away till now. The page behind the window never scrolls by it)
  }

  // ── what a press does ──
  const setTab = (k, one = null) => { at = k; named = one; if (k === TABS[0]) delete openSpec.tab; else openSpec.tab = k; draw(); talk.shown(k === 'talk'); };
  let asks = false; const once = async (fn) => { if (asks) return; asks = true; try { if (await fn()) read(); } finally { asks = false; } };   // (who leads: one question at a time, the hub is asked before it opens)
  const COMMAND = { stop: 'session.terminate', archive: 'session.toggleArchive', restart: 'session.restart' };
  async function act(name, el) {
    if (name.startsWith('tab-')) { setTab(name.slice(4)); return at === 'talk' ? talk.pressed() : undefined; } if (name === 'again') return read(); if (name === 'unarchive') return void sidebar._taskUpdate(id, { archived: false }).then(() => read()); if (!facts) return undefined;
    const holds = el.closest('[data-key]'), key = holds && holds.dataset.key;
    if (name === 'back') { const r = await ask(id, '/folders', { folder: holds.dataset.folder, ...(holds.dataset.agent ? { agent: holds.dataset.agent } : {}) }, 'DELETE'); if (!r || !r.ok) showToast(teamNo(r), { type: 'error' }); return read(); }
    if (name.startsWith('c-')) return chart.act(name, el); if (name === 'uses' || name.startsWith('use-')) return uses.act(name, el);
    if (['swap', 'lead', 'rights', 'told'].includes(name) && task()?.archived) return void showToast(teamNo({ code: 'team_away' }), { type: 'error' });
    if (name === 'rights') { const m = facts.members.find((x) => x.key === key); return m && !m.lead ? askRights({ teamId: id, member: m, name: nameOf(app, m), others: facts.members.filter((x) => !x.lead && x !== m).map((x) => ({ key: x.key, name: nameOf(app, x) })), nameOf: called, moved: read }) : undefined; }
    if (name === 'told') { const m = facts.members.find((x) => x.key === key); return m && !m.lead ? askTold({ teamId: id, member: key, name: nameOf(app, m), moved: read }) : undefined; }
    if (name === 'resend') return sheet?.resend(el.closest('[data-of]').dataset.of);
    if (name === 'swap') return once(() => askLead(app, facts)); if (name === 'lead') return once(() => (facts.lead ? askLead(app, facts, key) : setLead(app, facts, key)));
    const s = key && rowOf(sidebar, key); if (!s && key && name === 'archive') return void sidebar.toggleArchive(key);   // (it ended before its first turn, so its program kept no record and no list has it: it is archived by its name)
    if (!s) return key ? void showToast(t('“{name}” is not on this page’s list of conversations now', { name: nameOf(app, facts.members.find((m) => m.key === key) || { key }) }), { type: 'error' }) : undefined; const c = rowContext(app, s);
    if (name === 'open') return openRow(app, s);
    if (name === 'resume') return app.resumeSession(s.sessionId, s.cwd, c.customName || s.name, { ...c.agentOpts });
    await runCommand(COMMAND[name], c); return undefined;
  }
  root.addEventListener('toggle', (e) => { const d = e.target, key = d.classList?.contains('team-w-answers') && d.closest('[data-key]')?.dataset.key; if (key) ledOpen[d.open ? 'add' : 'delete'](key); }, true);   // (the list stays open as it is drawn anew)
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && root.contains(b) && !b.disabled) act(b.dataset.act, b); });

  // ── what moves it ──
  const look = () => { if (!timer) timer = setTimeout(() => { timer = null; if (closed) return; if (stale || seen() !== was) { stale = false; read(); } draw(); }, LIST_MS); };
  const heard = (msg) => { if (msg.type === 'tasks-updated') { if (touches(msg, id)) read(); else if (metaChanged(msg)) draw(); } else if (msg.type === 'accounts-updated') { stale = true; look(); } else if (['active-sessions', 'user-todos-updated', 'session-status-updated', 'user-state-updated'].includes(msg.type)) look(); };
  app.ws.onGlobal(heard); convNow(app).on(finer, win._listenerCtl.signal); win._teamTab = setTab; const unhear = sidebar.hearList(look);   // (whoever stops leaves the running ones at once, and comes back as a stopped one with a later list)
  const before = win.onClose; win.onClose = () => { closed = true; clearTimeout(timer); chart?.drop(); uses.drop(); app.ws.offGlobal(heard); unhear(); before?.(); };
  draw(); read(); talk.begin(); return win;   // (whoever the talk opens comes by the one rule, which asks this window for its parts: it is whole by now)
}

registerWindowType({
  // ui-words: the name of the type, worded where it is drawn (window-types.js windowKindWords)
  type: 'team', label: 'Team',
  icon: svgIcon16('<circle cx="8" cy="4" r="2.2"/><circle cx="3.6" cy="12" r="1.8"/><circle cx="12.4" cy="12" r="1.8"/><path d="M8 6.2v2.6M3.6 10.2V8.8h8.8v1.4"/>'),
  action: 'openTeam', replay: (app, spec, { syncId } = {}) => app.openTeam(spec.teamId, { syncId, tab: spec.tab, room: spec.room || null, laid: true }),
});
