// A TEAM'S WINDOW (row B-5418; 主开发 r18278 / r18281 / r18288 after the owner's picture, lane bl-design; the owner's words of 2026-12-31): the one place of a team, one window each. Four parts, by name at its head: the talk (./team-talk.js), its members (./team-members.js, and beside them the panel of one: ./team-panel.js), its chart (./team-chart-view.js), and its settings,
// which hold from the moment they are changed. What the group is (its name, where it belongs, what it is about) is read from the page's own list and written by the group's own door; who is in it, the limits and what the person allowed is asked of
// GET /api/teams/:id, at the opening and whenever the group or one of its conversations moved. At the right of the head stands what the accounts have left that the team runs on (./team-room.js).
// WHAT THE PERSON DOES WITH A MEMBER is what a conversation's card does, by the same doors (./session-card.js): open, stop, resume, archive. WHO LEADS is changed here alone, over the one this page showed.
import { escHtml, fetchJson, showConfirmDialog, showContextMenu, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { menuItems, runCommand } from './contributions.js';
import { rowContext } from './session-card.js';
import { enterRow } from './resume-pacer.js';
import { personChange, personPut, holdFill, PROSE } from './person-input.js';
import { touches, metaChanged, windowVerdict } from '../task-delta.js';
import { sameConversation, liveIdOf } from '../task-membership.js';
import { formOf, inPlaceOf, isTeam, kindOfNow, limitsFrom, mostFrom, parentsStand, placeNow } from './team-model.js';
import { groupsListed, parentsField } from './group-picker.js';
import { limitsEditor, mostWords } from './team-limits.js';
import { cannotLead, teamNo, uiName } from './team-words.js';
import { usesOf } from './team-uses.js';
import { askRights, managesSome, rightRows, speaksFirst } from './team-managing.js';
import { askTold, toldWords } from './team-telling.js';
import { chartOf } from './team-chart-view.js';
import { teamFeed } from './team-feed.js';
import { talkOf, windowOf } from './team-talk.js';
import { convNow, nowWords } from './conv-now.js';
import { answerLine, answersOf, onAnswers } from './lead-asks.js';
import { techFoldHtml } from './plain-words.js';   // THE door of a fold
import { clockOf } from './page-time.js';
import { askOf, backAgain, castOf, convHtml, fillNow, isOf } from './team-cast.js';
import { columnsIn, listHtml, membersHtml } from './team-members.js';
import { panelOf } from './team-panel.js';
import { accountsHtml, accountsNow, farNow, roomBox, spentPress } from './team-room.js';
import { bookPart } from './team-book.js';
import { spentOf, usedPart } from './team-spent.js';
import { payBox, payLine, payOf } from './team-pay-box.js';
import { lateFocus, startNow } from './late-focus.js';
import { markHere, pressOn, row as lineOf, sayUndo } from './team-bits.js';
import { archiveMember, cutsShort, isOn, runsNow } from './team-archive.js';
import { tasksView } from './team-tasks.js';
import { tasksFeed } from './team-tasks-feed.js';
import { handOf, standing } from './team-tasks-model.js';
import { lidIn, placeOf, tasksIn } from './team-labels-model.js';
import { RARE, RULES, ruleAct, valuesHtml } from './team-values.js';
import { introOf } from './team-intro.js';
import { askMember } from './team-newcomer.js';
import { UI_ICONS } from './icons.js';
import { askName } from './team-label-boxes.js';

const TABS = ['talk', 'tasks', 'members', 'chart', 'settings'];   // (the first is where a page opens that nobody asked a tab of)
const TAB = { talk: () => tc('team', 'Talk'), tasks: () => tc('team', 'Tasks'), members: () => tc('team', 'Members'), chart: () => tc('team', 'Chart'), settings: () => t('Settings') }, ASIDE = ['tasks', 'members'];   // (beside these two stands the panel of one)
const LIST_MS = 300, EDGE = 28, PANEL = 336, SHEET = 760;   // a burst of lists is one look · what stands beside the columns of the members · as wide the panel of one is, and up to this width of the window it lies over them as a sheet (public/style.css has both)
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
/** …or of what another computer's list, where this page has read it, says of it (the row of its card there) */
export const listedRow = (sidebar, key) => { if (!sidebar) return null; const own = rowOf(sidebar, key); if (own) return own; for (const st of sidebar._wbRemoteHosts?.values() || []) for (const r of (st && st.sessions) || []) { const s = sidebar._remoteToCardSession(r); if (sameConversation(sidebar._memberKey(s), key)) return s; } return null; };
/** its own window, as its card opens it */
const openRow = (app, s) => { const c = rowContext(app, s); return s.status === 'stopped' ? runCommand('session.viewHistory', c) : s.status === 'tmux' ? runCommand('session.viewTmux', c) : s.webuiId && !s.runsIn ? runCommand('session.focusWindow', c) : enterRow(app, s, c.displayName); };
/** …of the conversation `key`, or it is said that this page does not have it */
export function openChatOf(app, key, name = '') { const s = listedRow(app.sidebar, key); if (s) return openRow(app, s); showToast(t('“{name}” is not on this page’s list of conversations now', { name: name || key }), { type: 'error' }); return undefined; }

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

const COMMAND = { stop: 'session.terminate', archive: 'session.toggleArchive', restart: 'session.restart' };
/** IS ANYTHING LOST OR CUT SHORT AS IT IS ARCHIVED: it is at work, or a right goes with it. Then it is asked first, and the press says so with its dots. (`runs`: one that is stopped with its question open does nothing that could go on) */
const archiveAsks = (app, m) => !!m.s && ((runsNow(m) && cutsShort(m) !== 'rest') || !!(app.sidebar._awayWords?.([m.s]) || []).length);
/** WHAT A PRESS IN THE PANEL DOES WITH ONE OF A TEAM, by the same doors as its card (./session-card.js). `moved()`: the page reads the team again */
async function memberDoes(app, facts, m, name, { moved }) {
  const sidebar = app.sidebar, { id } = facts, s = m.s; if (['rights', 'told'].includes(name) && sidebar._taskById(id)?.archived) return void showToast(teamNo({ code: 'team_away' }), { type: 'error' });
  if (name === 'rights') return askRights({ teamId: id, member: m.facts, name: m.name, others: facts.members.filter((x) => !x.lead && !sameConversation(x.key, m.key)).map((x) => ({ key: x.key, name: nameOf(app, x) })), nameOf: (key) => nameOf(app, facts.members.find((x) => sameConversation(x.key, key)) || { key }), moved });
  if (name === 'told') return askTold({ teamId: id, member: m.key, name: m.name, moved });
  if (!s) return name === 'archive' ? void sidebar.toggleArchive(m.key) : void showToast(t('“{name}” is not on this page’s list of conversations now', { name: m.name }), { type: 'error' });   // (one that ended before its first turn: its program kept no record and no list has it, so it is archived by its name)
  const x = rowContext(app, s); if (name === 'resume') return app.resumeSession(s.sessionId, s.cwd, x.customName || s.name, { ...x.agentOpts });
  if (name === 'out') { if (await showConfirmDialog({ title: t('Take {name} out of the team?', { name: m.name }), message: [t('Its conversation goes on by itself.'), ...(sidebar._rightsAwayWords?.([s]) || [])], confirmText: tc('team', 'Take out') }) && await sidebar._taskUnbind(id, s)) moved(); return undefined; }
  const away = sidebar.isArchived(s); if (name === 'archive' && !away) {
    const on = runsNow(m), lost = sidebar._awayWords?.([s]) || [], rowNow = () => rowOf(sidebar, m.key);
    const hubRuns = async () => { const r = await fetchJson(url(id)), f = r && r.ok && r.team.members.find((y) => sameConversation(y.key, m.key)); return f ? !!f.runs : null; };
    if (!(await archiveMember({ app, m, x, is: on ? cutsShort(m) : 'rest', lost, rowNow, hubRuns }))) return undefined; moved();
    // (as it was: in its team, and then running where it ran, for its chat is opened in the team's window only once it is of the team. A right that went with it does not come back, and that was asked before: of such a one nothing is offered that would not bring it back as it was)
    if (!lost.length) sayUndo(t('{name} is archived', { name: m.name }), async () => { await backAgain(app, id, m.key); const now = rowNow() || s; if (on && !isOn(rowNow())) app.resumeSession(now.sessionId, now.cwd, x.customName || now.name, { ...x.agentOpts }); moved(); }); return undefined;
  }
  // (in the words of the press that led here: «ends, and goes on when you resume it», and then «the process will be killed» in red, turned three of three readers back)
  if (name === 'stop') x.endSays = { title: t('Stop it'), message: [t('{name} stops here. Its work stands still until you resume it.', { name: m.name }), t('What it runs in the background ends too.')], confirmText: t('Stop it'), danger: false };
  await runCommand(COMMAND[name], x); moved(); return undefined;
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

/** THE WINDOW. One a team: asked for again it comes to the front, with the part that was asked for. `room`: whom the talk is asked for with · `laid`: a layout brings it back, no press asked for anybody · `comes`: the window of that one is on its way into the talk (./team-talk.js seatFor) · `takes`: a conversation of the team, by its key or as the window that shows it, that is taken into the talk; where this one is made for it, it stands where that one stood · `spent`, `pay`: it opens at what that one used, or at the money that it may spend by use (a member's key, a label in its place, anything else: the whole team) */
export function openTeam(app, id, { syncId, tab, row = null, room = null, laid = false, comes = false, takes = null, spent: usedBy = null, pay: payTo = null } = {}) {
  const shows = usedBy ? { act: 'p-used', whose: usedBy } : payTo ? { act: 'p-pay', whose: payTo } : null, guest = takes && typeof takes === 'object' && app.wm.windows.get(takes.id) === takes ? takes : null, key = typeof takes === 'string' ? takes : null;
  const sidebar = app.sidebar, had = windowIs(app, id); if (!had && !syncId && !laid && !comes) { const asked = arguments[2]; if (goesFar(app, id, () => openTeam(app, id, asked))) return null; }
  if (had) {
    if (comes) { const c = had._tabChain; if (c && c.tabs[0] !== had.id) app.wm._detachFromChain(c, had.id); if (had.isMinimized) { app.wm.witnessGeometry(had.id); app.wm.restore(had.id); } had._teamTalk.go(room, { comes }); had._teamTab('talk'); return had; }   // (it comes to the front with whoever comes)
    // CHOSEN FIRST, REVEALED LAST: a reveal shows whoever sits there as it is asked, also behind a change of the desktop, so what is chosen after it would be lost
    let away = false; if (guest || key) { had._teamTab('talk'); if (guest) had._teamTalk.take(guest); else away = had._teamTalk.go(key, { takes: true }); } else { if (TABS.includes(tab)) had._teamTab(tab, row); if (shows) had._teamShows(shows); if (room && !laid) { had._teamTab('talk'); away = had._teamTalk.go(room); } }
    if (!away) app.wm.revealWindow(had.id, { replay: !!syncId }); return had;   // (…and not over the chat of one who has no room here: that one was opened by itself)
  }
  const task = () => { const g = sidebar._taskById(id); return g && isTeam(g) ? g : null; };

  const openSpec = { action: 'openTeam', teamId: id }; let at = shows ? 'members' : TABS.includes(tab) ? tab : TABS[0]; if (at !== TABS[0]) openSpec.tab = at; if (room) openSpec.room = room;
  const stood = guest || (key && windowOf(app, key)), box = stood && !stood._tabChain && !stood.isMinimized && !stood._hiddenByDesktop ? stood.element : null, whole = !!box && stood.isMaximized; if (key) room = key.slice(key.indexOf(':') + 1);
  const win = app.wm.createWindow({ title: task()?.title || t('Team'), type: 'team', syncId, openSpec, ...(box && !whole ? inPlaceOf({ x: box.offsetLeft, y: box.offsetTop, width: box.offsetWidth, height: box.offsetHeight }, SIZE, app.wm._workspaceBox?.()) : SIZE) }); if (whole) { app.wm.witnessGeometry(win.id); app.wm.toggleMaximize(win.id); } win._teamId = id;
  const root = document.createElement('div'); root.className = 'team-w';
  root.innerHTML = '<div class="team-w-top"><div class="sidebar-subtabs team-w-tabs" role="tablist"></div><div class="team-w-head"></div></div><div class="team-w-note" role="note"></div><div class="team-w-mid"><div class="team-w-body"></div></div>'; win.content.appendChild(root);
  const head = root.querySelector('.team-w-head'), tabs = root.querySelector('.team-w-tabs'), body = root.querySelector('.team-w-body'), mid = root.querySelector('.team-w-mid'), noteAt = root.querySelector('.team-w-note');
  let wants = shows, named = at === 'settings' ? row : null, facts = null, no = null, known = false, turn = 0, closed = false, timer = null, sheet = null, chart = null;   // `facts`: the hub's answer; `no`: why there is none; `known`: it stood on this page's list, which hears of a new one a moment after the hub's answer; `sheet`: the settings as they are drawn, kept while something else stands there, with what was typed in them; `chart`: the picture, kept likewise; `named`: the one of the settings that a link asked for (src/internal-link.js), till it is shown

  // what each may use (./team-uses.js), behind a press in its panel, and beside its card on the chart; where it was given by name is that conversation's Properties
  const uses = usesOf(id, { press, leadOf: () => facts && facts.lead, drawn: (anew) => { if (at === 'members') return panel.used(); if (anew) chart?.anew(); return draw(); }, props: (key) => { const s = rowOf(sidebar, key); if (s) return app.openSessionProps(s, { section: 'may-use' }); return openChatOf(app, key, nameOf(app, facts.members.find((m) => m.key === key) || { key })); } });

  /** who is in it now, as this page has it (./team-cast.js) | null: not known yet */
  const cast = () => { const c = facts ? castOf(app, facts, (m) => nameOf(app, m)) : null; if (c) { let d; const now = () => { if (d === undefined) d = tasksNow(c); return d; }; c.hand = (key) => (now() ? handOf(now(), key) : { task: null, n: 0 }); c.lies = (lid) => (now() ? tasksIn(c.led, lid, now().tasks).length : 0); c.loose = (lid) => (now() ? now().tasks.filter((x) => x.lid === lid && !x.by.length).length : 0); } return c; };
  /** does this hub know of that */
  const knows = (k) => !!facts && (facts.knows || []).includes(k);
  /** its tasks as they lie now: the hub's list, and over it what this page knows of who is stopped and who asks (./team-tasks-model.js) | null: not read yet */
  const feed = tasksFeed(app, id), tasksNow = (c = cast()) => { const d = feed.now(); return !d || !c ? null : standing(d, { stopped: new Map(c.members.filter((m) => !m.away && isOf(m) === 'stopped').map((m) => [m.key, m.now.at || 0])), asks: c.members.filter((m) => m.s && isOf(m) === 'you').map((m) => ({ key: m.key, name: m.name, text: askOf(app, m), since: app.sessionAsks?.since?.(m.s) || m.now.at || Date.now() })) }); };
  /** WHAT IT USED (./team-spent.js), and the box of it, at the window's head or at a line of a panel, where it opens at its own place. A press on a name in it opens that one's panel */
  /** the accounts that it runs on: how each stands by this page's own reading, and what its hub adds to that (`accounts` of the tasks): which part of the week was this team's, whether it lasts, and the real money */
  const itsAccounts = () => accountsNow(app, cast(), (feed.now() || {}).accounts || null);
  const spent = spentOf(id, { drawn: () => { if (!closed) panel.used(); } }), usedBox = (btn, path = []) => { accounts = roomBox(btn, itsAccounts, () => farNow(app, cast()), knows('spent') ? (el, o) => usedPart(el, { cast, spent, path, ...o, go: (act, b) => { o.shut(); if (!ASIDE.includes(at)) setTab('members'); panel.act(act, b); } }).read() : null, knows('pay') ? (b) => payBox(b, cast(), null, { then: read }) : null); };
  /** THE PANEL of one of them, beside the members */
  const panel = panelOf({ cast, uses, used: { seen: spent.seen, looks: spent.looks, open: usedBox }, says: (m) => saysOf(m.facts, { panel: true }), does: (m, name) => memberDoes(app, facts, m, name, { moved: read }), asks: (m) => archiveAsks(app, m), open: (m) => openRow(app, m.s), card: (m, p) => showContextMenu(p.x, p.y, menuItems('session-card', { ...rowContext(app, m.s), ofTeam: !m.lead, card: null, event: { clientX: p.x, clientY: p.y } })), task: (x) => { if (at !== 'tasks') setTab('tasks'); panel.close(); if (tasks.open() !== x) tasks.pick(x); }, its: (key) => { if (at !== 'tasks') setTab('tasks'); panel.close(); tasks.of(key); }, changed: read, moved: () => { aside(); if (ASIDE.includes(at)) draw(); }, to: (w) => goTo(w) });
  /** …and THE TASKS, whose page stands in the same place and comes back as the panel is shut */
  const tasks = tasksView({ app, feed, cast, list: () => tasksNow(), conv: (key) => panel.open(key), chat: (m) => openRow(app, m.s), resume: (m) => memberDoes(app, facts, m, 'resume', { moved: read }), menu: (e) => panel.menu(e), picked: ({ itself = false } = {}) => { if (!itself) panel.close(); aside(); }, signal: win._listenerCtl.signal }), aside = () => { const on = !!panel.sel(); root.classList.toggle('paneled', on || (at === 'tasks' && !!tasks.open())); tasks.page.classList.toggle('under', on); }; mid.append(panel.el, tasks.page);
  feed.on(() => { if (at === 'members' && !closed) draw(); }, win._listenerCtl.signal);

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
  /** …said anew in place as it moves, and each while, for the times go on: nothing else of the list does */
  const finer = () => { if (!facts || body.hidden) return; heads(); if (at === 'members') fillNow(cast(), body); else if (at === 'tasks') tasks.draw(); else if (at === 'chart') chart?.follow(); panel.finer(); };
  /** one of this team by its key, as the page calls it */
  const called = (key) => nameOf(app, facts.members.find((m) => sameConversation(m.key, key)) || { key });
  /** the presses of one that does not lead: what its card does, and what is done to it here alone */
  const doesTo = (m) => { const s = rowOf(sidebar, m.key), away = !!s && sidebar.isArchived(s); return `${s && m.runs ? press('stop', t('Stop it…')) : s && !away ? press('resume', t('Resume')) : ''}${s || !m.runs ? press('archive', away ? t('Unarchive') : archiveAsks(app, cast()?.who(m.key) || { s: null }) ? t('Archive…') : t('Archive')) : ''}${m.runs && !away ? press('lead', facts.lead ? t('Let it lead…') : t('Let it lead')) : ''}${away ? '' : press('rights', t('Change its rights…')) + press('told', t('What it is told…'))}`; };
  const rowsOfTeam = () => task() || {}, ledOpen = new Set(); onAnswers(() => { body._html = null; draw(); }, win._listenerCtl.signal);
  /** what is to be said of one, in its panel (`panel`: what stands there in a form of its own is left out) and beside its card on the chart */
  const saysOf = (m, { panel: inPanel = false } = {}) => {
    const says = []; if (m.lead) return '';
    if (m.more) says.push(`<div class="team-w-says">${m.more === 'unknown' ? escHtml(t('In which permission mode it runs is not known here, so it may do more without asking you than its lead.')) : `${escHtml(t('It may do more without asking you than its lead, until its next start.'))} ${press('restart', t('Restart now'))}`}</div>`);
    if (m.picked && !(inPanel && knows('values'))) says.push(`<div class="team-w-says">${escHtml(t('You picked its permission mode by hand, and that stands, whatever its lead may do.'))}</div>`);
    if (m.asks) says.push(`<div class="team-w-says">${escHtml(t('It asks you before each step: the mode of its lead is not one its agent has. A mode you pick for it in its chat stands.'))}</div>`);
    if (!inPanel && toldWords(m.told)) says.push(`<div class="team-w-says">${escHtml(toldWords(m.told))}</div>`);
    for (const q of app.sessionAsks?.withLead?.(m.key) || []) says.push(`<div class="team-w-says team-w-asks">${escHtml(t('Asks the lead: {question}', { question: q }))}</div>`);   // (…none of the person's, who may read all of it here)
    const asks = (rowsOfTeam().led || {}).asks; for (const r of (asks ? asks.rows : []).filter((x) => x.with === 'lead' && sameConversation(x.key, m.key)).slice(0, 1)) says.push(`<div class="team-w-says team-w-asks">${escHtml(t('Its program asks whether it may, and the lead has it: {time}', { time: clockOf(r.since) }))}</div>`);
    { const l = answersOf(rowsOfTeam(), m.key); says.push(techFoldHtml(l.map((a) => answerLine(t, a)), { summary: t('What the lead answered its program for you: {n}', { n: l.length }), open: ledOpen.has(m.key), className: 'team-w-says team-w-answers' })); }   // (each of them can be looked up: what, yes or no, when; none of them = no fold)
    if (!inPanel && m.goneOn) says.push(`<div class="team-w-says">${escHtml(t('Its window was cleared and goes on as another conversation of this team.'))}</div>`);
    return says.join('');
  };
  /** what holds while the lead is stopped: a right that a member was given does not hang on whether the lead runs */
  const leadStops = () => { const some = facts.members.filter((m) => !m.lead && managesSome(m)).map((m) => nameOf(app, m)); return some.length ? t('The lead is stopped. Until it runs again, only who has a right to it opens, directs or ends members: {names}', { names: some.join(t(', ')) }) : t('The lead is stopped: until it runs again, nobody opens, directs or ends the members.'); };
  /** …and while it runs in a terminal: nobody opens members or changes a mode then, for that is held to the lead's own, and what a member has a right to end it ends */
  const leadTyped = () => { const some = facts.members.filter((m) => !m.lead && managesSome(m, ['end'])).map((m) => nameOf(app, m)); return some.length ? t('The lead runs in a terminal now, and only a chat leads: until it is resumed as a chat, or another one leads, nobody opens members or changes their mode, and only who has a right to it stops or archives them: {names}', { names: some.join(t(', ')) }) : t('The lead runs in a terminal now, and only a chat leads: until it is resumed as a chat, or another one leads, nobody opens, directs or ends the members.'); };
  const NOBODY_LEADS = () => t('Nobody leads this team. Its members stay as they are, and nobody opens, directs or ends them until somebody leads.');
  /** WHAT IS TO BE SAID OF THE WHOLE TEAM over its members, and the press that mends it: nobody leads it, its lead is stopped, or runs in a terminal, where it leads nobody (the chart says it in its own room) */
  const noteHtml = () => { const lead = facts.members.find((m) => m.lead); return task()?.archived ? '' : !lead ? `<span>${escHtml(NOBODY_LEADS())}</span>${press('swap', t('Choose a lead…'))}` : !lead.runs ? `<span>${escHtml(leadStops())}</span>${rowOf(sidebar, lead.key) ? press('resume-lead', t('Resume')) : ''}` : lead.terminal ? `<span>${escHtml(leadTyped())}</span>` : ''; };
  // ── the members ──
  let found = '', only = false, cols = 0, told = ''; const shut = new Set(), sides = new Map();   // `shut`: the labels whose people are folded; `sides`: in which column each of them stands; `only`: those at work alone, till the press again or till nobody works any more
  /** as wide as the members may be: where the panel of one has room beside them it takes its part, and they stand in as many columns as are left (laid over the last one, with the others pushed aside, two of two missed whoever had gone out of sight, the lead among them) */
  const beside = () => !!panel.sel() && mid.clientWidth > SHEET, room1 = () => mid.clientWidth - EDGE - (beside() ? panel.el.offsetWidth || PANEL : 0);
  /** the one that the panel is of is brought into sight, once: above it, where it is a sheet over them */
  const covers = () => {
    const over = panel.sel() ? panel.el : at === 'tasks' && tasks.open() ? tasks.page : null, is = panel.sel() || (over ? `task ${tasks.open()}` : ''), sheet = !!over && mid.clientWidth <= SHEET; mid.style.setProperty('--tw-under', sheet ? `${over.offsetHeight + 12}px` : ''); if (is === told) return; told = is; const one = is && body.querySelector('.tw-row.sel, .tk-row.sel'); if (!one) return;
    const z = mid.getBoundingClientRect().width / mid.offsetWidth || 1, mine = one.getBoundingClientRect(), of = body.getBoundingClientRect(), down = mine.bottom - (sheet ? over.getBoundingClientRect().top : of.bottom), up = mine.top - of.top; if (down > 0) body.scrollTop += Math.ceil(down / z) + 6; else if (up < 0) body.scrollTop += Math.floor(up / z) - 6;
  };
  /** the names that are looked for: the list alone is written anew, for the hand is in the field above it */
  const relist = () => { const c = cast(), old = body.querySelector('.tw-cols'); if (!c || !old) return; const made = document.createElement('div'); made.innerHTML = listHtml(c, { cols, sel: panel.sel(), q: found, works: only, shut, sides }); old.replaceWith(made.firstElementChild); fillNow(c, body); body._html = null; };
  body.addEventListener('input', (e) => { if (!e.target.matches('[data-find]')) return; found = e.target.value.trim(); relist(); covers(); });
  body.addEventListener('contextmenu', (e) => { if (at === 'members' && !e.defaultPrevented) panel.menu(e); });
  const sized = new ResizeObserver(() => { if (!closed && at === 'members' && columnsIn(room1()) !== cols) draw(); }); sized.observe(mid);

  /** the chart: made at its first showing. Beside a card stand its presses: the talk with it, and what the members' part does */
  const picture = () => {
    const stateOf = (m) => { const s = rowOf(sidebar, m.key), away = !!s && sidebar.isArchived(s); return { does: away ? null : doing(m), words: wordsOf(m) }; };
    const whereOf = (key) => { const s = rowOf(sidebar, key); return s ? [uiName(s.backend || 'claude'), s.cwd].filter(Boolean) : []; }, isNow = (was, is) => was.startsWith('webui:') && (sidebar._webuiSessions || []).some((w) => w.id === was.slice(6) && (w.backendSessionId || w.claudeSessionId) === is.slice(is.indexOf(':') + 1));
    const actsOf = (m) => `${press('open', tc('team', 'Talk'))}${m.lead ? `${!m.runs && rowOf(sidebar, m.key) ? press('resume', t('Resume')) : ''}${press('swap', t('Change the lead…'))}` : doesTo(m)}`;
    const note = () => { const lead = facts.members.find((m) => m.lead); return !lead ? `<span>${escHtml(NOBODY_LEADS())}</span> ${press('swap', t('Choose a lead…'))}` : lead.runs && !lead.terminal ? '' : `<span>${escHtml(lead.runs ? leadTyped() : leadStops())}</span>`; };
    const c = chartOf({ teamId: id, facts: () => facts, nameOf: called, labelOf: (lid) => (cast() || { of: () => null }).of(lid), openLabel: (lid) => { setTab('members'); panel.open(placeOf(lid)); }, stateOf, whereOf, actsOf, saysOf, isNow, note, uses, press, put }); teamFeed(app).on(c.heard, win._listenerCtl.signal); return c;
  };

  /** the settings: built once, and then each part follows what is known, never under a hand that writes there */
  function settings() {
    const el = document.createElement('div'), kept = (k) => `<div class="team-w-f team-w-kept" data-of="${k}" role="status" hidden><span>${escHtml(t('Not saved'))}</span>${press('resend', t('Try again'))}</div>`; el.className = 'team-w-set';
    // WHAT SOMEBODY LOOKS FOR HERE STANDS OPEN: its name, who leads it, how far everybody in it may go. What each may do is a press away, and so is what is set once: its words say of what kind it is (five doors under each other were a list to be learned)
    const fold = (k, words, html) => `<section class="team-w-more" data-more="${k}"><button type="button" class="tl-fold" data-act="more-${k}" aria-expanded="false">${escHtml(words)}${UI_ICONS.chevronRight}</button><div hidden>${html}</div></section>`, part = (k, words, html) => `<div class="team-w-f" data-f="${k}"><span>${escHtml(words)}</span>${html}</div>`;
    el.innerHTML = `<label class="team-w-f"><span>${escHtml(t('Team name'))}</span><input type="text" data-f="title" autocomplete="off"></label>${kept('title')}${part('lead-row', t('Lead'), '<div data-f="lead" class="team-w-led"></div>')}
      ${part('whole-row', t('What holds for everybody in it'), `<ul class="tl-vs" data-f="whole"></ul><p class="team-w-hint">${escHtml(t('The others tell the lead. Whoever you write to can answer you.'))}</p>`)}${fold('who', t('What each may do'), '<div data-f="who" class="team-w-who"></div>')}${fold('book', t('Change history'), '<div data-f="book"></div>')}
      ${fold('rest', t('Settings that are rarely changed'), `${part('rare-row', t('More rules'), '<ul class="tl-vs" data-f="rare"></ul><div data-f="limits"></div>')}<label class="team-w-f"><span>${escHtml(t('Roughly what it does'))}</span><textarea data-f="about" rows="2"></textarea></label>${kept('about')}<div class="team-w-f" data-f="parents"><span>${escHtml(t('Which Task Groups it belongs to'))} <span class="team-w-also">${escHtml(t('several allowed'))}</span></span></div>
        ${part('intro', t('What its lead is told'), '')}${part('allowed-row', t('What you allowed this team'), '<ul data-f="allowed" class="team-w-allowed"></ul>')}`)}<p class="team-w-hint">${escHtml(t('Changes take effect at once.'))}</p>`;
    const f = (k) => el.querySelector(`[data-f="${k}"]`), title = f('title'), about = f('about'), parents = parentsField({ sidebar, id, drawn: () => { if (!closed) draw(); } }); f('parents').appendChild(parents.el); let intro = null, book = null, bookAt = null;
    /** a fold, opened or shut (`on`), by its name */
    const opens = (k, on = null) => { const at1 = el.querySelector(`[data-more="${k}"]`), b = at1.firstElementChild, is = on === null ? b.getAttribute('aria-expanded') !== 'true' : on; b.setAttribute('aria-expanded', String(is)); b.nextElementSibling.hidden = !is; if (k === 'rest' && is && !intro && knows('intro')) f('intro').append((intro = introOf({ teamId: id })).el); if (k === 'book' && is) { book ||= bookPart(f('book'), { teamId: id, cast, go: (act, b) => { setTab('members'); panel.act(act, b); }, to: goTo }); bookAt = facts; book.read(); } follow(); };
    let form = null, stamp = null, busy = false, again = false, ed = null;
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
      const lead = facts.members.find((m) => m.lead); const c = cast(); put(f('lead'), `${c.lead ? convHtml(c.lead, { act: '' }) : `<b>${escHtml(t('Nobody leads this team'))}</b>`}${press('swap', lead ? t('Change the lead…') : t('Choose a lead…'))}`);
      const first = c.members.filter((m) => m.lead || (lead && speaksFirst(m.facts))), names = first.length ? `<span class="tw-p-names">${first.map((m) => convHtml(m, { act: '' })).join('')}</span>` : escHtml(t('Nobody does now')); put(f('whole'), `${c.rules ? valuesHtml(c, null, RULES) : ''}${c.pays ? payLine(c, null, 'pay') : ''}${lineOf(t('Who may come to you first'), names)}`); put(f('rare'), c.rules ? valuesHtml(c, null, RARE) : ''); f('intro').hidden = !knows('intro'); el.querySelector('[data-more="book"]').hidden = !knows('book'); if (book && bookAt !== facts && !f('book').parentNode.hidden) { bookAt = facts; book.stale(); }   // (the team was read anew: something of it changed)
      // (of each what it may do to the others, and the press that changes it: the same words as in its panel)
      if (!f('who').parentNode.hidden) put(f('who'), c.members.filter((m) => !m.lead && !m.away).map((m) => `<div class="team-w-one" data-key="${escHtml(m.key)}"><div>${convHtml(m, { act: '' })}${press('rights', t('Change its rights…'))}</div><div class="tw-may">${rightRows(m.facts, (k) => (c.who(k) || c.of(lidIn(k)) || {}).name || k, m.charge ? [[t('Whoever stands under “{label}”', { label: m.charge.name }), tc('team', 'as whoever leads the team')]] : [])}</div></div>`).join('') || `<p class="empty-hint">${escHtml(t('No members yet'))}</p>`);
      if (!ed) { form = stands(); stamp = facts.stamp; ed = limitsEditor({ form, agents: agents(), modelsOf: models, layered: () => knows('values'), pays: () => (knows('pay') ? { stands: !!payOf(cast()), open: (b) => payBox(b, cast(), null, { then: read }) } : null), accountOf: (a) => (facts.accounts || {})[a], changed: save }); f('limits').appendChild(ed.el); ed.el.addEventListener('focusout', () => { if (!closed) follow(); }); } else if (!busy && !ed.typing() && stamp !== facts.stamp) { stamp = facts.stamp; if (!same(form, stands())) ed.set(form = stands()); } ed.notes();
      const row = (folder, agent) => `<li data-folder="${escHtml(folder)}" data-key="${escHtml(folder + '|' + (agent || ''))}"${agent ? ` data-agent="${escHtml(agent)}"` : ''}><span>${escHtml(agent ? t('The settings that stand in {folder}, for {agent}', { folder, agent: uiName(agent) }) : t('Working in {folder}', { folder }))}</span>${press('back', t('Take back'))}</li>`;
      f('allowed-row').hidden = !(facts.folders.length || facts.seen.length); put(f('allowed'), [...facts.folders.map((x) => row(x, null)), ...facts.seen.map((x) => row(x.folder, x.agent))].join(''));
    }
    return { el, follow, resend: (k) => SEND[k](), mark: (row) => { if (!ed) return null; opens('rest', true); return ed.mark(row); }, lay: ({ fold: k, limit }) => { if (k) opens(k, true); if (limit && ed) ed.mark(limit); }, place: ({ limit, sel }) => { const b = limit ? (ed && ed.at(limit)) || (limit === 'alone' ? el.querySelector('li[data-k="mode"]') : null) : el.querySelector(sel); return b && (b.closest('.tl-v, .team-w-one, .team-w-f > ul > li') || b); }, opens };   // (`lay`: what a line of the book is set in, laid open once; `place`: where it stands then, asked again and again, so it changes nothing. That every step asks is a value of the mode as soon as the layers say it)
  }

  /** THE HEAD: what is wrong with it, and what the accounts have left that it runs on. Where it runs on none that this page knows, to which Task Groups it belongs, which stands in its settings too */
  let accounts = null; const heads = () => {
    const g = task(); if (!g) return; const up = parentsStand(g, (p) => sidebar._taskById(p)).map((p) => sidebar._taskById(p)), runsOn = facts && !g.archived ? accountsHtml(itsAccounts()) : '', counts = !runsOn && knows('spent') && !g.archived ? spentPress() : '';
    put(head, `${up.length && !runsOn ? `<span class="team-w-of">${escHtml(groupsListed(up))}</span>` : ''}${g.archived ? `<span class="team-w-nobody" role="note">${escHtml(t('This team is archived.'))} ${press('unarchive', t('Unarchive'))}</span>` : ''}${facts && no ? `<span class="team-w-nobody" role="status">${escHtml(t('It could not be read again just now: this is how it stood before.'))} ${press('again', t('Try again'))}</span>` : ''}${runsOn}${counts}`); accounts?.draw();
  };
  function draw() {
    if (closed) return; const g = task(), v = windowVerdict(g, { loaded: sidebar._tasksLoaded, unread: sidebar._tasksUnread }); known = known || !!g; if (v === 'gone' && known) { app.wm.closeWindow(win.id); return; }
    const wait = v !== 'show' ? (v === 'held' ? t('Task Groups cannot be read right now — this window stays and fills in when they read again') : t('Loading…')) : facts ? null : no || t('Loading…'); root.classList.toggle('team-w-wait', !!wait); const said = at === 'talk' && !!g; root.classList.toggle('in-talk', said); mid.hidden = said; body.hidden = said; talk.el.hidden = !said;
    if (g) { app.wm.setTitle(win.id, g.title); heads(); }
    was = seen();
    put(tabs, TABS.map((k) => `<button type="button" class="sidebar-subtab${k === at ? ' active' : ''}" role="tab" aria-selected="${k === at}" data-act="tab-${k}">${escHtml(TAB[k]())}</button>`).join(''));
    root.dataset.at = at; put(noteAt, !wait && at === 'members' ? noteHtml() : ''); panel.el.classList.toggle('off', !!wait || !ASIDE.includes(at)); tasks.page.classList.toggle('off', !!wait || at !== 'tasks');
    const pic = !wait && at === 'chart'; body.classList.toggle('team-w-pic', pic); if (!pic) chart?.shown(false);
    if (said) return void talk.follow();
    if (wait) { put(body, `<div class="empty-hint" role="status">${escHtml(wait)}${no && v === 'show' ? ` ${press('again', t('Try again'))}` : ''}</div>`); return; }
    if (at === 'members') { const c = cast(); if (!c.all.works) only = false; cols = columnsIn(room1()); put(body, membersHtml(c, { cols, sel: panel.sel(), q: found, only, shut, sides })); fillNow(c, body); panel.draw(); covers(); if (wants) { const k = wants; wants = null; showsOf(k); } return; }
    if (at === 'tasks') { if (tasks.el.parentNode !== body) { body._html = null; body.replaceChildren(tasks.el); } tasks.draw(); panel.draw(); covers(); return; }
    if (pic) { chart = chart || picture(); if (chart.el.parentNode !== body) { body._html = null; body.replaceChildren(chart.el); } chart.follow(); chart.shown(true); return; }
    sheet = sheet || settings(); if (sheet.el.parentNode !== body) { body._html = null; body.replaceChildren(sheet.el); } sheet.follow(); if (named && facts) { const k = named; named = null; requestAnimationFrame(() => { const b = closed ? null : sheet.mark(k); if (!b) return; intoSight(body, b); }); }   // (a frame later: it may have been put away till now. The page behind the window never scrolls by it)
  }

  // ── what a press does ──
  /** …at what one used (`act` 'p-used'), or at the money that it may spend by use ('p-pay'). `whose`: a member's key, or a label in its place: its panel, and the box as its line opens it, or beside the press that leads to it where it has no such line; of one that is not here the whole team's */
  const showsOf = ({ act, whose }) => requestAnimationFrame(() => {
    if (closed || at !== 'members' || !facts) return; const c = cast(), m = c.who(whose), top = head.querySelector('[data-act="room"]'); panel.open(whose); const here = !!panel.sel(), b = here && panel.el.querySelector(`[data-act="${act}"]`); if (b) return void panel.act(act, b);
    const by = (here && panel.el.querySelector('[data-act="p-more"]')) || top || tabs; if (act === 'p-pay') { if (c.pays) payBox(by, c, here ? m : null, { then: read }); } else if (top) usedBox(top);
  }); win._teamShows = (x) => { if (at !== 'members') setTab('members'); wants = x; draw(); };
  /** one place of what scrolls, brought to its middle; the page behind the window never scrolls by it */
  const intoSight = (box, e) => { const c = box.getBoundingClientRect(), r = e.getBoundingClientRect(), z = c.height / box.offsetHeight || 1; box.scrollTop += (r.top - c.top) / z - Math.max(0, (box.clientHeight - r.height / z) / 2); };
  /** TO WHERE A LINE OF THE BOOK IS SET (./team-book.js wayOf), and marked there till the next press: the settings of the team, or the panel of one. What has its place in a menu alone is shown with the menu open, and money that one has no line for with its box */
  const goTo = (w) => {
    const team = w.at === 'team', since = startNow(); if (team) setTab('settings'); else { if (!ASIDE.includes(at)) setTab('members'); panel.open(w.at, { all: true }); }
    requestAnimationFrame(() => {
      if (closed || (team ? at !== 'settings' || !sheet : !panel.sel())) return; if (team) sheet.lay(w); const whose = panel.sel(), line = () => { if (team) return sheet.place(w); const b = panel.sel() === whose && panel.el.querySelector(w.sel); return b && (b.closest('.tl-v') || b); }, e = markHere(team ? body : panel.el, line, w.was); if (!e) return w.sel === '[data-act="p-pay"]' ? showsOf({ act: 'p-pay', whose: w.at }) : void showToast(t('This setting is not available here now'), { type: 'error' });
      intoSight(team ? body : panel.el, e); if (w.menu) return void panel.act('p-more', e); const b = e.matches('button') ? e : e.querySelector('button'); if (b) lateFocus({ focus: () => b.focus({ preventScroll: true }) }, { win, since });
    });
  };
  const setTab = (k, one = null) => { if (k !== at) { panel.close(); if (k === 'tasks') feed.read(); } at = k; named = one; aside(); if (k === TABS[0]) delete openSpec.tab; else openSpec.tab = k; draw(); talk.shown(k === 'talk'); };
  let asks = false; const once = async (fn) => { if (asks) return; asks = true; try { if (await fn()) read(); } finally { asks = false; } };   // (who leads: one question at a time, the hub is asked before it opens)
  async function act(name, el) {
    if (name.startsWith('tab-')) { setTab(name.slice(4)); return at === 'talk' ? talk.pressed() : undefined; } if (name === 'again') return read(); if (name === 'unarchive') return void sidebar._taskUpdate(id, { archived: false }).then(() => read()); if (!facts) return undefined;
    const holds = el.closest('[data-key]'), key = holds && holds.dataset.key;
    if (name === 'back') { const r = await ask(id, '/folders', { folder: holds.dataset.folder, ...(holds.dataset.agent ? { agent: holds.dataset.agent } : {}) }, 'DELETE'); if (!r || !r.ok) showToast(teamNo(r), { type: 'error' }); return read(); }
    if (name === 'works') { only = !only; body.scrollTop = 0; return draw(); } if (name === 'l-turn') { const k = el.dataset.lid; if (shut.has(k)) shut.delete(k); else shut.add(k); return draw(); } if (name === 'l-new') return askName(el, cast(), null, read, { made: panel.made }); if (name === 'm-new') return askMember(el, cast(), null, () => read()); if (el.closest('.team-w-set') && ruleAct(name, el, cast(), () => read())) return undefined; if (name.startsWith('more-')) return sheet.opens(name.slice(5)); if (name.startsWith('p-')) return panel.act(name, el); if (name === 'room') { usedBox(el); return undefined; } if (name === 'pay') return payBox(el, cast(), null, { then: read });
    if (name === 'resume-lead') { const s = rowOf(sidebar, facts.lead), c = s && rowContext(app, s); return s ? app.resumeSession(s.sessionId, s.cwd, c.customName || s.name, { ...c.agentOpts }) : undefined; }
    if (name.startsWith('c-')) return chart.act(name, el); if (name === 'uses' || name.startsWith('use-')) return uses.act(name, el);
    if (['swap', 'lead', 'rights', 'told'].includes(name) && task()?.archived) return void showToast(teamNo({ code: 'team_away' }), { type: 'error' });
    if (name === 'rights') { const m = facts.members.find((x) => x.key === key); return m && !m.lead ? askRights({ teamId: id, member: m, name: nameOf(app, m), others: facts.members.filter((x) => !x.lead && x !== m).map((x) => ({ key: x.key, name: nameOf(app, x) })), nameOf: called, moved: read }) : undefined; }
    if (name === 'told') { const m = facts.members.find((x) => x.key === key); return m && !m.lead ? askTold({ teamId: id, member: key, name: nameOf(app, m), moved: read }) : undefined; }
    if (name === 'resend') return sheet?.resend(el.closest('[data-of]').dataset.of);
    if (name === 'swap') return once(() => askLead(app, facts)); if (name === 'lead') return once(() => (facts.lead ? askLead(app, facts, key) : setLead(app, facts, key)));
    // (a stop and an archive are one thing wherever they are pressed: the chart's only marked, and whoever worked went on unseen)
    if (key && ['stop', 'archive'].includes(name)) { const m = cast()?.who(key); if (m && !m.lead) return memberDoes(app, facts, m, name, { moved: read }); }
    const s = key && rowOf(sidebar, key); if (!s && key && name === 'archive') return void sidebar.toggleArchive(key);   // (it ended before its first turn, so its program kept no record and no list has it: it is archived by its name)
    if (!s) return key ? void showToast(t('“{name}” is not on this page’s list of conversations now', { name: nameOf(app, facts.members.find((m) => m.key === key) || { key }) }), { type: 'error' }) : undefined; const c = rowContext(app, s);
    if (name === 'open') return openRow(app, s);
    if (name === 'resume') return app.resumeSession(s.sessionId, s.cwd, c.customName || s.name, { ...c.agentOpts });
    await runCommand(COMMAND[name], c); return undefined;
  }
  root.addEventListener('toggle', (e) => { const d = e.target, key = d.classList?.contains('team-w-answers') && d.closest('[data-key]')?.dataset.key; if (key) ledOpen[d.open ? 'add' : 'delete'](key); }, true);   // (the list stays open as it is drawn anew)
  root.addEventListener('click', (e) => { const b = pressOn(e, '[data-act]'); if (b && root.contains(b) && !b.disabled) act(b.dataset.act, b); });

  // ── what moves it ──
  const look = () => { if (!timer) timer = setTimeout(() => { timer = null; if (closed) return; if (stale || seen() !== was) { stale = false; read(); } draw(); }, LIST_MS); };
  const heard = (msg) => { if (msg.type === 'tasks-updated') { if (touches(msg, id)) read(); else if (metaChanged(msg)) draw(); } else if (msg.type === 'accounts-updated') { stale = true; look(); } else if (['active-sessions', 'user-todos-updated', 'session-status-updated', 'user-state-updated'].includes(msg.type)) look(); };
  app.ws.onGlobal(heard); convNow(app).on(finer, win._listenerCtl.signal); win._teamTab = setTab; const unhear = sidebar.hearList(look);   // (whoever stops leaves the running ones at once, and comes back as a stopped one with a later list)
  const before = win.onClose; win.onClose = () => { closed = true; clearTimeout(timer); sized.disconnect(); feed.drop(); chart?.drop(); uses.drop(); app.ws.offGlobal(heard); unhear(); before?.(); };
  draw(); read(); talk.begin(); return win;   // (whoever the talk opens comes by the one rule, which asks this window for its parts: it is whole by now)
}

registerWindowType({
  // ui-words: the name of the type, worded where it is drawn (window-types.js windowKindWords)
  type: 'team', label: 'Team',
  icon: svgIcon16('<circle cx="8" cy="4" r="2.2"/><circle cx="3.6" cy="12" r="1.8"/><circle cx="12.4" cy="12" r="1.8"/><path d="M8 6.2v2.6M3.6 10.2V8.8h8.8v1.4"/>'),
  action: 'openTeam', replay: (app, spec, { syncId } = {}) => app.openTeam(spec.teamId, { syncId, tab: spec.tab, room: spec.room || null, laid: true }),
});
