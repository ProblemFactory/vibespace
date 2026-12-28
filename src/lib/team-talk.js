// A TEAM'S TALK WINDOW (row B-5418; 主开发 r18284 / r18288 after the owner's picture, lane bl-design): the one place where the person talks with a team. At the left the rooms (the whole team, the lead, each member, the small groups), at the right
// the one that is open. Beside it stand the team's own page (./team-window.js) and each member's own chat, a press away.
// A ROOM IS DRAWN BY WHAT ITS GROUP IS DRAWN BY EVERYWHERE (./channel-window.js openGroupWindow, with this window's own head and words); the talk with one member is a view of that member's chat (./team-private-room.js).
// EVERY ROOM THAT WAS OPENED STAYS AS IT IS until the window closes, out of sight and out of reach: what was typed in it, where it was read to. Which rooms there are and what is new comes from the page's one feed (./team-feed.js).
import { fetchJson, isTouchDevice, showConfirmDialog, showToast } from './utils.js';
import { t } from './i18n.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { el, btn, icon } from './channel-chrome.js';
import { openGroupWindow } from './channel-window.js';
import { groupErrorText, groupLastLine, wakeEchoText } from './channel-words.js';
import { wakeCount } from './channel-groups-view.js';
import { inboxModel } from './user-todos-actions.js';
import { touches, metaChanged, windowVerdict } from '../task-delta.js';
import { isTeam } from './team-model.js';
import { stands, nameOf, openChatOf } from './team-window.js';
import { openPrivateRoom } from './team-private-room.js';
import { teamFeed } from './team-feed.js';
import { callsFor, chatInstead, roomBy, roomsOf, withTyped, writing } from './team-rooms.js';

const LOOK_MS = 300;   // a burst of lists is one look
const post = (id, verb, body) => fetchJson(`/api/channel-groups${id ? `/${encodeURIComponent(id)}/${verb}` : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const chip = (cls, words) => el('span', `session-card-badge ${cls}`, words);

/** THE WINDOW. One a team; asked for again it comes to the front, in the room that was asked for (`room`: 'all', a member's conversation or a group's id). One of the team that has no room there: its own chat is opened, and nothing moves in the
 *  talk (./team-rooms.js chatInstead). `laid`: a layout brings the window back, no press asked for anybody */
export function openTeamTalk(app, id, { syncId, room = null, laid = false } = {}) {
  const sidebar = app.sidebar, chatOnly = (want) => { const key = want ? chatInstead(teamFeed(app).now(), sidebar._taskById(id), want) : null; if (key) openChatOf(app, key, nameOf(app, { key })); return !!key; };
  if (!laid && chatOnly(room)) return null; const had = [...app.wm.windows.values()].find((w) => w._talkOf === id); if (had) { app.wm.revealWindow(had.id, { replay: !!syncId }); if (room) had._talkRoom(room); return had; }
  const feed = teamFeed(app), team = () => { const g = sidebar._taskById(id); return g && isTeam(g) ? g : null; }, openSpec = { action: 'openTeamTalk', teamId: id, room: room || 'all' };
  const win = app.wm.createWindow({ title: t('Team talk'), type: 'team-talk', syncId, openSpec, width: 780, height: 620 }), signal = win._listenerCtl.signal; win._talkOf = id;
  const root = el('div', 'team-t'), side = el('div', 'team-t-side'), thread = el('div', 'team-t-thr'), top = el('div', 'team-t-top'), box = el('div', 'team-t-rooms'), wait = el('div', 'empty-hint team-t-wait'); box.setAttribute('role', 'list');
  top.appendChild(btn(t('Talk to…'), () => people(), 'team-t-new')).prepend(icon('plus', 12)); side.append(top, box); root.append(side, thread, wait); win.content.appendChild(root); if (room) root.classList.add('in-room');
  const panes = new Map(); let want = room || 'all', asked = laid ? null : room, own = !!asked, at = null, known = false, timer = null, unfolded = false, drawn = '', list = { rooms: [], others: [] };   // `asked`: whom a press asked for, until the rooms are read; `own`: the window was opened for that one alone

  // ── who is who ──
  const keyFor = (cid) => { const g = team(); return (g && [g.led.lead, ...(g.led.members || []).map((m) => m.key)].find((k) => k && k.slice(k.indexOf(':') + 1) === cid)) || `claude:${cid}`; };
  const leadCid = () => { const k = team()?.led.lead || ''; return k.slice(k.indexOf(':') + 1); };
  const seenAs = (cid) => stands(app, keyFor(cid)), forOf = (cid) => (team()?.led.members || []).find((m) => m.key === keyFor(cid))?.for || '';
  const named = (m) => nameOf(app, { key: keyFor(m.member), name: m.name }), chatOf = (cid, name) => openChatOf(app, keyFor(cid), name);
  const nameOfRoom = (r) => (r.kind === 'all' ? t('Whole team') : r.kind === 'one' ? named(r.group.members[0]) : r.kind === 'pair' ? r.group.members.map(named).join(' · ') : r.group.name);
  const roomNow = (rid) => roomBy(list, rid);

  // ── the rooms ──
  function rowOf(r) {
    const g = r.group, one = r.kind === 'one' ? seenAs(r.cid) : null, b = el('button', `team-t-room${r.id === at ? ' on' : ''}${r.news && !r.out ? ' new' : ''}`), first = el('span', 'team-t-l1'); b.type = 'button'; b.dataset.room = r.id; if (r.id === at) b.setAttribute('aria-current', 'true');
    if (one) { const d = el('span', 'team-dot'); d.dataset.does = one.does || 'off'; d.setAttribute('aria-hidden', 'true'); first.appendChild(d); } else first.appendChild(icon('users', 12)); first.appendChild(el('span', 'team-t-name', nameOfRoom(r)));
    if (r.lead) first.appendChild(chip('badge-team-lead', t('Lead'))); if (one && one.asks) first.appendChild(chip('badge-team-waits', t('waits for you'))); else if (r.away) first.appendChild(el('span', 'team-t-said', t('archived'))); else if (r.news && !r.out) { const n = chip('badge-team-news', String(r.news)); n.title = t('New lines: {n}', { n: r.news }); first.appendChild(n); }
    b.append(first, el('span', 'team-t-l2', (g.lastCleared ? '' : groupLastLine(g)).split('\n')[0] || (one ? forOf(r.cid) : ''))); return b;
  }
  function drawRooms() {
    const sig = JSON.stringify([at, unfolded, ...[list.rooms, list.others].map((l) => l.map((r) => [r.id, nameOfRoom(r), r.news, r.away, r.out, r.lead, r.group.lastText, r.group.lastRaw, r.cid && [seenAs(r.cid), forOf(r.cid)]]))]); if (sig === drawn) return; drawn = sig;
    const on = box.contains(document.activeElement) ? document.activeElement.dataset.room : null, rows = list.rooms.map(rowOf);
    if (list.others.length) { const f = btn(t('Groups you are not in: {n}', { n: list.others.length }), () => { unfolded = !unfolded; drawRooms(); }, 'team-t-fold'); f.dataset.room = ''; f.setAttribute('aria-expanded', String(unfolded)); rows.push(f, ...(unfolded ? list.others.map(rowOf) : [])); }
    const was = box.scrollTop; box.replaceChildren(...rows); box.scrollTop = was; if (on !== null) { const held = rows.find((b) => b.dataset.room === on); if (held) held.focus({ preventScroll: true }); }
  }
  box.addEventListener('click', (e) => { const b = e.target.closest('.team-t-room'); if (b) go(b.dataset.room, { hand: true }); });

  // ── one room ──
  /** its head: who is in it, and the press that leads to the chat behind it */
  function headOf(bar, rid) {
    const r = roomNow(rid), more = panes.get(rid)?.more; if (!r) return; const g = r.group, name = nameOfRoom(r), cid = r.kind === 'one' ? r.cid : r.kind === 'all' ? leadCid() : null, who = g.members.map(named);
    const says = r.kind === 'one' ? forOf(r.cid) : r.kind === 'all' ? t('Agents here, besides you: {n}', { n: g.members.length }) : r.out ? who.join(t(', ')) : t('{names} and you', { names: who.join(t(', ')) }), sig = JSON.stringify([name, says, r.lead, r.kind, r.away, r.out, cid, !!more]); if (bar._sig === sig && bar.firstChild) return; bar._sig = sig;
    const back = btn('', () => root.classList.remove('in-room'), 'team-t-back'), col = el('div', 'chanwin-head'), row = el('div', 'chanwin-title-row'); back.appendChild(icon('chevronLeft', 14)); back.setAttribute('aria-label', t('All talks')); row.appendChild(el('b', '', name)); if (r.lead) row.appendChild(chip('badge-team-lead', t('Lead'))); if (r.away) row.appendChild(el('span', 'team-t-said', t('archived')));
    col.appendChild(row); if (says) col.appendChild(el('div', 'chanwin-meta', says)); bar.replaceChildren(back, col, ...(cid ? [btn(r.kind === 'all' ? t('The lead’s own chat') : t('Its own chat'), () => chatOf(cid, name))] : []), ...(more && r.kind === 'few' && !r.out ? [more] : []));
  }
  const join = async (rid, into) => { const r = await post(rid, 'person', { in: into }); if (!r || !r.ok) showToast(groupErrorText(r), { type: 'error' }); };
  /** what a group's window says otherwise here (./channel-window.js openGroupWindow) */
  const wordsOf = (rid) => ({
    head: (bar, g, more) => { const p = panes.get(rid); if (p) p.more = more; headOf(bar, rid); }, leave: () => join(rid, false), openChat: (cid, rest) => (!rest && roomBy(list, cid) ? go(cid, { hand: true }) : chatOf(cid)),   // (a name leads to the talk with it; `rest`: what was cut short here stands in its chat alone)
    shut: (g) => { const pair = !!g.pair, out = g.person === false; if (g.archivedAt || !(pair || out)) return null; const ro = el('div', 'chanwin-readonly'); ro.appendChild(el('span', '', pair ? t('Two members talk here among themselves. You can read it, and nothing here notifies you.') : t('You are not in this group. You can read it, and nothing here notifies you.'))); if (!pair) ro.appendChild(btn(t('Join'), () => join(rid, true), 'mounts-btn-primary')); return ro; },
    placeholder: () => t('Say something…'), empty: () => (roomNow(rid)?.kind === 'all' ? t('The team is made. Its lead does not start before you say the first word.') : t('Nobody has said anything here yet.')), chip: (cid) => (cid && cid === leadCid() ? chip('badge-team-lead', t('Lead')) : null),
    line: (g, w) => { const c = callsFor(g, w), names = c.names.join(t(', ')), said = c.how === 'named' ? t('Goes to {names}', { names }) : c.how === 'all' ? t('Calls all {n} of them', { n: c.names.length }) : c.how === 'taker' ? t('{name} takes it. Write @ and a name to reach somebody else.', { name: names }) : t('It calls nobody: they read it when they work next.'); return [said, c.off.length ? t('Starts with it: {names}', { names: c.off.join(t(', ')) }) : '', c.terminal.length ? t('Runs in a terminal, so what it says last stays there: {names}', { names: c.terminal.join(t(', ')) }) : ''].filter(Boolean).join(' '); },
    sent: (r) => { const w = wakeCount(r); if (w.refused || w.paced || w.asked) showToast(wakeEchoText(r), { type: 'warn' }); },
  });
  function paneOf(r) {
    const had = panes.get(r.id); if (had) return had; const element = el('div', 'team-t-pane'), bar = el('div', 'chanwin-bar team-t-bar'), lines = el('div', 'chanwin-list'), foot = el('div', 'chanwin-foot'), typ = el('div', 'team-t-typ'), p = { id: r.id, element, bar, typ, _listenerCtl: new AbortController(), own: null, row: r, get _byItself() { return win._byItself; } };   // (whose the window is, its rooms ask: ./late-focus.js)
    lines.tabIndex = -1; typ.setAttribute('role', 'status'); element.append(bar, lines, typ, foot); thread.appendChild(element); panes.set(r.id, p);
    if (r.kind !== 'one') openGroupWindow(app, p, r.id, { bar, list: lines, foot }, wordsOf(r.id));
    else { const cid = () => roomNow(r.id)?.cid || p.row.cid; p.own = openPrivateRoom(app, p, r.id, { bar, list: lines, foot }, {   // (asked for each time: a member whose chat was cleared goes on as another conversation in the same room)
      win, room: () => roomNow(r.id), head: (b) => headOf(b, r.id), openChat: () => chatOf(cid(), nameOfRoom(roomNow(r.id) || p.row)), lead: () => !!roomNow(r.id)?.lead, runs: () => seenAs(cid()).turns, state: () => seenAs(cid()).at,
      keys: () => { const s = seenAs(cid()); return [keyFor(cid()), ...(s.webuiId ? [`webui:${s.webuiId}`, inboxModel(app).keyForWebui(s.webuiId)] : [])]; },
    }); }
    return p;
  }
  /** how the layout names it: by whom it is with, for a member's own room goes along when its chat is cleared */
  const specOf = (r) => (r.kind === 'all' ? 'all' : r.kind === 'one' ? r.cid : r.id);
  /** into the room `to`: 'all', a member's conversation or a group's id. `hand`: a press of the person's here */
  function go(to, { hand = false } = {}) {
    want = to; const r = roomBy(list, to); if (!r) return draw(); at = r.id; unfolded = unfolded || list.others.includes(r); openSpec.room = specOf(r); if (hand) root.classList.add('in-room');
    const stood = panes.has(r.id), p = paneOf(r); if (hand && stood && r.news && !r.out) post(r.id, 'read', {});   // (one that is opened for the first time says so itself)
    for (const x of panes.values()) { x.element.inert = x !== p; x.element.classList.toggle('on', x === p); } drawRooms(); const write = hand && !isTouchDevice() ? p.element.querySelector('.chanwin-foot textarea') : null; if (write) write.focus({ preventScroll: true }); return undefined;
  }

  // ── somebody to talk to: one is the private talk, several are a group ──
  async function people() {
    const g = team(), all = list.rooms.find((r) => r.kind === 'all'); if (!g) return; if (g.archived || !all || all.away) return void showToast(all || g.archived ? t('This team is archived: bring it back first') : t('Nobody is in this team yet.')); const picks = el('div', 'team-t-picks');
    for (const m of all.group.members) { const l = el('label', 'team-t-pick'), c = document.createElement('input'), d = el('span', 'team-dot'); c.type = 'checkbox'; c.value = m.member; d.dataset.does = seenAs(m.member).does || 'off'; const who = el('span', 'team-t-picked'); who.append(d, el('span', 'team-t-name', named(m)), m.member === leadCid() ? chip('badge-team-lead', t('Lead')) : el('span', 'team-t-said', forOf(m.member))); l.append(c, who); picks.appendChild(l); }
    if (!(await showConfirmDialog({ title: t('Talk to…'), message: t('One of them is a private talk, several are a group.'), confirmText: t('Start talking'), extra: picks })) || signal.aborted) return;
    const ids = [...picks.querySelectorAll('input:checked')].map((c) => c.value); if (!ids.length) return void showToast(t('Nobody was chosen.')); if (ids.length === 1) return void (chatOnly(ids[0]) || go(ids[0], { hand: true }));
    const same = list.rooms.find((r) => r.kind === 'few' && r.group.members.length === ids.length && ids.every((x) => r.group.members.some((m) => m.member === x))); if (same) return void go(same.id, { hand: true });
    const r = await post(null, null, { name: all.group.members.filter((m) => ids.includes(m.member)).map(named).join(', '), members: ids, quiet: true, expectWakes: 0 }); if (signal.aborted) return; if (!r || !r.ok || !r.group) return void showToast(groupErrorText(r), { type: 'error' }); root.classList.add('in-room'); go(r.group.id, { hand: true });
  }

  // ── what is drawn, and what moves it ──
  const typed = (p) => [...p.element.querySelectorAll('textarea')].some((x) => x.value.trim());
  function draw() {
    if (signal.aborted) return; const g = team(), v = windowVerdict(g, { loaded: sidebar._tasksLoaded, unread: sidebar._tasksUnread }), data = feed.now(); known = known || !!g; if (v === 'gone' && known) return void app.wm.closeWindow(win.id);
    if (g && data && asked) { const one = asked; asked = null; if (chatOnly(one)) { if (own) return void app.wm.closeWindow(win.id); want = 'all'; } }   // (the rooms are read only now, and that one has none)
    if (g) app.wm.setTitle(win.id, t('{team}: talk', { team: g.title })); list = withTyped(roomsOf(data || {}, g), [...panes.values()].filter(typed).map((p) => p.row)); const none = !list.rooms.length && !list.others.length;
    root.classList.toggle('is-waiting', none); if (none) { const no = v === 'show' && !data ? feed.no() : null; wait.textContent = v === 'held' ? t('Task Groups cannot be read right now — this window stays and fills in when they read again') : no ? groupErrorText(no) : v === 'show' && data ? t('Nobody is in this team yet.') : t('Loading…'); if (no) wait.append(' ', btn(t('Try again'), feed.read)); return; }
    const all = [...list.rooms, ...list.others]; for (const [rid, p] of [...panes]) if (!all.some((r) => r.id === rid)) { p._listenerCtl.abort(); p.element.remove(); panes.delete(rid); if (at === rid) at = null; }
    const to = roomBy(list, want); if (!to && !at) root.classList.remove('in-room');   // (nobody asked for the first room there is: a phone shows the list)
    if (!to ? !at : to.id !== at) go((to || list.rooms[0] || list.others[0]).id); else { openSpec.room = specOf(roomNow(at)); drawRooms(); }   // (a group that was just made is not in the list yet: what is open stays until it is)
    for (const [rid, p] of panes) { const r = roomNow(rid); p.row = r; const names = writing(r, (cid) => seenAs(cid).turns); p.typ.textContent = names.length ? t('{names}: writing…', { names: names.join(t(', ')) }) : ''; if (p.own) p.own.moved(); else headOf(p.bar, rid); }
  }
  const look = () => { if (!timer) timer = setTimeout(() => { timer = null; draw(); }, LOOK_MS); };
  const heard = (msg) => { if (msg.type === 'tasks-updated' ? touches(msg, id) || metaChanged(msg) : ['active-sessions', 'user-todos-updated', 'session-status-updated', 'user-state-updated'].includes(msg.type)) look(); };
  const unhear = sidebar.hearList(look);   // (whoever stopped is on the list as that with a later poll, and no message says so)
  app.ws.onGlobal(heard); feed.on(draw, signal); win._talkRoom = (to) => { asked = feed.now() ? null : to; own = false; go(to, { hand: true }); };
  signal.addEventListener('abort', () => { clearTimeout(timer); app.ws.offGlobal(heard); unhear(); for (const p of panes.values()) p._listenerCtl.abort(); });
  draw(); return win;
}

registerWindowType({
  // ui-words: the name of the type, worded where it is drawn (window-types.js windowKindWords)
  type: 'team-talk', label: 'Team talk',
  icon: svgIcon16('<path d="M2.2 3.2h8.6v5.6H6L3.6 11V8.800H2.200z"/><path d="M12.200 6h1.600v5.400h-1.200v2l-2.200-2H7.400v-1"/>'),
  action: 'openTeamTalk', replay: (app, spec, { syncId } = {}) => app.openTeamTalk(spec.teamId, { syncId, room: spec.room, laid: true }),
});
