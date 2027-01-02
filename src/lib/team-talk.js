// THE TALK WITH A TEAM (row B-5418; 主开发 r18284 / r18288 after the owner's picture, lane bl-design; the owner's words of 2026-12-31): the first of the four parts of the team's window (./team-window.js). At the left the rooms (the whole team, the lead, each
// member, the small groups), at the right the one that is open.
// THE TALK WITH ONE OF THEM IS THAT CONVERSATION'S OWN WINDOW, taken into this one: its place here is a SEAT (./tab-group.js _seatOf), and whoever sits in it is a window like any other, with its box, its pictures, its commands, its resume. So there is one chat of a
// conversation on the page and never a second, and what is typed in one place cannot be missing in another. THE ONE RULE (seatFor): a conversation of a team opens in its team's window; one that stands in a window of its own is gone to there, and a press on its
// room, or on «Show it here», takes it in. This window closed, whoever was taken in from a window of its own is given back to its place, the others are put away; all of them run on.
// THE ROOM OF SEVERAL IS DRAWN BY WHAT ITS GROUP IS DRAWN BY EVERYWHERE (./channel-window.js openGroupWindow, with this window's own head and words), and stays as it is until the window closes, out of sight and out of reach: what was typed in it, where it was read to.
// Which rooms there are and what is new comes from the page's one feed (./team-feed.js).
import { fetchJson, isTouchDevice, lastPersonAct, pageClock, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { el, btn, icon } from './channel-chrome.js';
import { openGroupWindow } from './channel-window.js';
import { groupErrorText, groupLastLine, wakeEchoText } from './channel-words.js';
import { refusalWhy } from './image-attach.js';
import { wakeCount } from './channel-groups-view.js';
import { touches, metaChanged, windowVerdict } from '../task-delta.js';
import { isTeam } from './team-model.js';
import { heldOf } from '../team-record.js';
import { liveIdOf } from '../task-membership.js';
import { stands, nameOf, openChatOf, openTeam, rowOf, goesFar, waitsFar } from './team-window.js';
import { teamFeed } from './team-feed.js';
import { AMONG, callsFor, chatInstead, oneTalk, roomBy, roomsOf, withTyped, writing } from './team-rooms.js';
import { saidOf, sayTo } from './team-said.js';
import { convNow, nowWords, paintNow, wordOf } from './conv-now.js';
import { reachOf } from './team-at.js';
import { amongOf } from './team-among.js';
import { clockOf } from './page-time.js';
import { firstLine } from '../talk-said.js';
import { iconEl } from './team-cast.js';

const LOOK_MS = 300, NARROW = 620, HERE_MS = 60e3, SEATS = 6;   // a burst of lists is one look · so wide, and one room is shown at a time · so long after a press or a key in it the person is taken to be looking at it still · so many chats stay open in it
const post = (id, verb, body) => fetchJson(`/api/channel-groups${id ? `/${encodeURIComponent(id)}/${verb}` : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const chip = (cls, words) => el('span', `session-card-badge ${cls}`, words);

const cidOf = (key) => String(key || '').slice(String(key || '').indexOf(':') + 1), backendOf = (key) => String(key || '').slice(0, Math.max(0, String(key || '').indexOf(':'))) || 'claude';
/** the conversation a window shows, by what it was opened with */
const specOf = (w) => w._openSpec || w._conversation || null;
/** THE WINDOW OF THE CONVERSATION `key` ON THIS PAGE → the window | null. The one that runs it first, else one that shows its history */
export function windowOf(app, key) {
  const s = rowOf(app.sidebar, key), live = s && liveIdOf(s), all = [...app.wm.windows.values()].filter((w) => w.type === 'chat' || w.type === 'terminal');
  return (live && all.find((w) => app.sessions.get(w.id)?.sessionId === live || specOf(w)?.serverId === live)) || all.find((w) => { const x = specOf(w); return !!x && x.backendSessionId === cidOf(key) && (x.backend || 'claude') === backendOf(key) && (x.agentKind || 'primary') === 'primary'; }) || null;
}
/** THE TEAM'S WINDOW WAITS ON A DESKTOP THAT THIS PAGE HAS NOT BUILT: the person is taken there first, and the chat is opened in it (`again`) → true | false */
export const farFirst = (app, { backend = 'claude', backendSessionId } = {}, again) => { const key = backendSessionId && `${backend}:${backendSessionId}`, team = key && !app.stage?.isActive && app.sidebar?._teamOf?.(key); return !!team && goesFar(app, team.id, again); };
/** …where one of a team stands already, a person's look at its history goes there → the window | null */
export const standsFor = (app, { backend = 'claude', backendSessionId } = {}) => { const key = backendSessionId && `${backend}:${backendSessionId}`; return key && app.sidebar?._teamOf?.(key) ? windowOf(app, key) : null; };
/** THE ONE RULE: where a conversation of a team is born that a person opens → what createWindow is told of its place | null: it is of no team at work. The team's window comes to the front for it, or is made */
export function seatFor(app, { backend = 'claude', backendSessionId } = {}) {
  const key = backendSessionId && `${backend}:${backendSessionId}`, team = key && !app.stage?.isActive && app.sidebar?._teamOf?.(key); if (!team) return null;   // (on the Stage one conversation is shown at a time, by its own rules)
  if (waitsFar(app, team.id)) return null;   // (…and `farFirst` was not asked: it stands by itself here, with the press that takes it there at its box)
  const win = openTeam(app, team.id, { room: cidOf(key), comes: true }); if (!win || !win._seat) return null;
  if (win._hiddenByDesktop) queueMicrotask(() => app.wm.revealWindow(win.id));   // (its window stands on another desktop: once whoever comes sits there, the person is taken to them)
  return { hostId: win.id, seat: true };
}
/** WHERE A CHAT GOES THAT LEAVES ITS SEAT → the place it was taken from | null: beside the team's window. Put out by a press it is wanted in sight, so a place on another desktop is not its place then; a window that closes gives everybody back to where they were */
export const backTo = (from, { hand, here }) => (from && !(hand && from.desk && here && from.desk !== here) ? from : null);
/** …asked for by its team and its room */
/** THE WINDOW OF A TEAM IS SEEN AS ONE (./tab-group.js seenWhole): a press anywhere in it, whatever part of it stands on show and whoever keeps that press for itself; and the person who comes back to the page while it is in front */
export function seenAsOne(wm, win, signal) {
  const back = () => { if (document.hasFocus() && !document.hidden && wm.inFront(win)) wm.seenWhole(win); };
  win.element.addEventListener('pointerdown', () => wm.seenWhole(win), { capture: true, signal }); window.addEventListener('focus', back, { signal }); document.addEventListener('visibilitychange', back, { signal });
}
export const openTeamTalk = (app, id, { syncId, room = null, laid = false } = {}) => openTeam(app, id, { syncId, tab: 'talk', room, laid });

/**
 * THE TALK, as a part of the window `win` of the team `id`. `room`: who was asked for ('all', a member's conversation or a group's id; null: nobody, so the lead) · `laid`: a layout brings the window back, no press asked for anybody · `comes`: the window of that one is on its way here · `takes`: …stands somewhere else, and is taken in · `guest`: that window itself, where who it shows has no name of its own yet ·
 * `spec`: how the layout names it · `shows`: this part of the window is on show from the beginning → { el, begin() once the window is whole, go(to), shown(on), pressed(), follow() }
 */
export function talkOf(app, win, id, { room = null, laid = false, comes = false, takes = false, guest = null, spec, shows = true }) {
  const sidebar = app.sidebar, wm = app.wm, feed = teamFeed(app), team = () => { const g = sidebar._taskById(id); return g && isTeam(g) ? g : null; }, signal = win._listenerCtl.signal;
  const root = el('div', 'team-t'), side = el('div', 'team-t-side'), thread = el('div', 'team-t-thr'), box = el('div', 'team-t-rooms'), wait = el('div', 'empty-hint team-t-wait'); box.setAttribute('role', 'list');
  side.append(box); root.append(side, thread, wait); if (room) root.classList.add('in-room');
  const panes = new Map(); let want = (room !== 'all' && room) || 'lead', asked = !laid && !comes, at = null, timer = null, unfolded = false, drawn = '', list = { rooms: [], others: [] }, sits = null, on = shows, stays, begun = false, instead = !!guest || takes, stood = laid;   // `stood`: whoever sits here sat here as the layout laid this window, and nobody pressed yet · `asked`: a press asked for `want`, and the rooms are not read yet, or another part of the window is on show; `sits`: the window that is shown in the seat; `stays`: whom this page shows there, also while another part is on show; null: nobody, by a press here

  // ── who is who ──
  const keyFor = (cid) => { const g = team(); return (g && [g.led.lead, ...(g.led.members || []).map((m) => m.key)].find((k) => k && k.slice(k.indexOf(':') + 1) === cid)) || `${list.rooms.find((r) => r.kind === 'one' && r.cid === cid)?.group.backend || 'claude'}:${cid}`; };   // (whoever is archived is in no list of the team's: its small group says which program it is of)
  const leadCid = () => { const k = team()?.led.lead || ''; return k.slice(k.indexOf(':') + 1); };
  const seenAs = (cid) => stands(app, keyFor(cid)), forOf = (cid) => (team()?.led.members || []).find((m) => m.key === keyFor(cid))?.for || '';
  const named = (m) => nameOf(app, { key: keyFor(m.member), name: m.name }), chatOf = (cid, name) => openChatOf(app, keyFor(cid), name);
  const nameOfRoom = (r) => (r.kind === 'all' ? t('Whole team') : r.kind === 'among' ? t('Between members') : r.lead ? t('You and the team') : r.kind === 'one' ? named(r.group.members[0]) : r.kind === 'pair' ? r.group.members.map(named).join(' · ') : r.group.name);
  const roomNow = (rid) => roomBy(list, rid), leadId = () => leadCid() || 'all';
  /** ONE PLACE TO WRITE (the owner, 2026-12-31): the talk of the person with the whole team is the lead's chat, whose box reaches everybody; what the members say to each other stands beside it, to be read; then each member, the same talk with that one alone. The room of all and the talks of two have no row of their own */
  const store = saidOf(app, id);
  /** whoever opened helpers for itself is called together with them */
  const withHelpers = (r) => { const key = keyFor(r.cid), own = r.lead ? [] : (team()?.led.members || []).filter((m) => m.by === key && list.rooms.some((x) => x.kind === 'one' && !x.away && keyFor(x.cid) === m.key)); return own.length ? { together: { name: t('{name} and {n} helpers', { name: named(r.group.members[0]), n: own.length }), keys: [key, ...own.map((m) => m.key)] } } : {}; };
  /** is it on hold now, by the word of its lead (the team's own record, which every page has) */
  const holds = (key) => { const g = team(); return !!g && !!heldOf(g.led, g.sessions, [key], Date.now()); };
  /** …and what one does now, in the words of every place (sidebar `_nowOf`): what was read of its talk may be a moment older, or know nothing of a hold, and two words for one member in one window were the fault that this cures */
  const nowSaid = (s) => (s && s.now ? nowWords(s.now) : '');
  const people = () => list.rooms.filter((r) => r.kind === 'one' && !r.away).map((r) => { const s = seenAs(r.cid); return { key: keyFor(r.cid), name: named(r.group.members[0]), lead: r.lead, ...withHelpers(r), held: holds(keyFor(r.cid)), off: !s.does || s.at === 'stopped', starts: s.at === 'stopped', dot: s.does || 'off', for: forOf(r.cid), does: nowSaid(s) }; });
  const nameByKey = (k) => { const r = list.rooms.find((x) => x.kind === 'one' && keyFor(x.cid) === k); return r ? named(r.group.members[0]) : nameOf(app, { key: k }); };

  // ── the rooms ──
  /** over the members: what a press on one of them is for. The same names stand in the list at the left, and nobody could tell what these here do */
  const alone = () => el('div', 'team-t-sub', t('Direct messages'));
  function rowOf(r) {
    const g = r.group, one = r.kind === 'one' ? seenAs(r.cid) : null, b = el('button', `team-t-room${r.id === at ? ' on' : ''}${r.news && !r.out ? ' new' : ''}`), first = el('span', 'team-t-l1'); b.type = 'button'; b.dataset.room = r.id; if (r.id === at) b.setAttribute('aria-current', 'true');
    if (!one || r.lead) first.appendChild(icon(r.lead ? 'chat' : 'users', 13)); else first.appendChild(iconEl(keyFor(r.cid))); first.appendChild(el('span', 'team-t-name', nameOfRoom(r)));
    if (one && one.asks && !(one.now && one.now.does === 'you')) first.appendChild(chip('badge-team-waits', wordOf('you'))); else if (r.away) first.appendChild(el('span', 'team-t-said', t('archived'))); else if (r.news && !r.out) { const n = chip('badge-team-news', String(r.news)); n.title = t('New messages: {n}', { n: r.news }); first.appendChild(n); }
    const under = el('span', 'team-t-l2', underName(r, g, one)); if (one && !r.lead) { b.title = forOf(r.cid); if (one.now) { const now = paintNow(el('span'), one.now, { brief: true }); delete now.dataset.tip; under.replaceChildren(now); } } b.append(first, under); return b;   // (the state by its sign and its word, as in the list: a dot beside the word said nothing of its own)
  }
  /** the line under a name: the newest words of the one talk, what a member does now. What it is here for stands at the pointer, over its talk and on the members' page: cut to some letters here it was taken for its last words */
  function underName(r, g, one) {
    if (r.kind === 'among') return t('Messages between members'); if (!one) return (g.lastCleared ? '' : groupLastLine(g)).split('\n')[0]; const p = store.now(keyFor(r.cid)), u = p && p.turns[p.turns.length - 1];
    if (r.lead) return u && u.said ? firstLine(u.said.text) : ''; return nowSaid(one);
  }
  function drawRooms() {
    const sig = JSON.stringify([at, unfolded, ...[list.rooms, list.others].map((l) => l.map((r) => [r.id, nameOfRoom(r), r.news, r.away, r.out, r.lead, r.group.lastText, r.group.lastRaw, r.cid && [seenAs(r.cid), underName(r, r.group, seenAs(r.cid))]]))]); if (sig === drawn) return; drawn = sig;
    const on = box.contains(document.activeElement) ? document.activeElement.dataset.room : null, rows = list.rooms.flatMap((r, i, all) => (r.kind === 'one' && !r.lead && !(all[i - 1] || {}).cid ? [alone(), rowOf(r)] : [rowOf(r)]));
    if (list.others.length) { const f = btn(t('Groups you are not in: {n}', { n: list.others.length }), () => { unfolded = !unfolded; drawRooms(); }, 'team-t-fold'); f.dataset.room = ''; f.setAttribute('aria-expanded', String(unfolded)); rows.push(f, ...(unfolded ? list.others.map(rowOf) : [])); }
    const was = box.scrollTop; box.replaceChildren(...rows); box.scrollTop = was; if (on !== null) { const held = rows.find((b) => b.dataset.room === on); if (held) held.focus({ preventScroll: true }); }
  }
  box.addEventListener('click', (e) => { const b = e.target.closest('.team-t-room'); if (b) go(b.dataset.room, { hand: true }); });

  // ── one room ──
  /** its head: who is in it, and the press that leads to the chat behind it */
  function headOf(bar, rid) {
    const r = roomNow(rid), more = panes.get(rid)?.more; if (!r) return; const g = r.group, name = nameOfRoom(r), cid = r.kind === 'one' ? r.cid : null, who = g.members.map(named);
    const says = r.lead ? t('Lead: {name}, {n} members', { name: named(r.group.members[0]), n: list.rooms.filter((x) => x.kind === 'one' && !x.lead && !x.away).length }) : r.kind === 'among' ? t('Read only') : r.kind === 'one' ? forOf(r.cid) : r.kind === 'all' ? t('{n} agents and you', { n: g.members.length }) : r.out ? who.join(t(', ')) : t('{names} and you', { names: who.join(t(', ')) }), sig = JSON.stringify([name, says, r.lead, r.kind, r.away, r.out, cid, !!more, r.kind === 'one' && !!sits, sits && app.sessions.get(sits)?.talkIsSaid?.()]); if (bar._sig === sig && bar.firstChild) return; bar._sig = sig;
    const back = btn('', () => { root.classList.remove('in-room'); stays = null; nobody(); }, 'team-t-back'), col = el('div', 'chanwin-head'), row = el('div', 'chanwin-title-row'); back.appendChild(icon('chevronLeft', 14)); back.setAttribute('aria-label', t('All conversations')); if (r.kind === 'one' && !r.lead) row.appendChild(iconEl(keyFor(r.cid))); row.appendChild(el('b', '', name)); if (r.kind === 'one' && !r.lead) row.append(chip('badge-team-lead is-member', tc('team', 'Member')), readBy()); if (r.away) row.appendChild(el('span', 'team-t-said', t('archived')));
    col.appendChild(row); if (says) col.appendChild(el('div', 'chanwin-meta', says)); bar.replaceChildren(back, col, ...(cid && !r.lead ? [seeAmong(r)] : []), ...(cid && sits ? [switcher(), ownWindow()] : []), ...(more && r.kind === 'few' && !r.out ? [more] : []));
  }
  /** what stands in the talk: what was said, or all that was done; the choice is of this talk, on this device */
  const switcher = () => { const g2 = el('div', 'team-t-shows'), v = sits && app.sessions.get(sits), now = v?.talkIsSaid && !v.talkIsSaid() ? 'all' : 'said'; g2.setAttribute('role', 'group'); g2.setAttribute('aria-label', tc('team', 'Display')); for (const [what, words] of [['said', t('Messages only')], ['all', t('Full process')]]) { const b = btn(words, () => (sits && app.sessions.get(sits))?.talkShow?.(what)); b.setAttribute('aria-pressed', String(what === now)); g2.appendChild(b); } return g2; };
  const seeAmong = (r) => { const b = btn('', () => amongOnly([keyFor(r.cid)]), 'team-t-among'); b.append(icon('users', 13), el('span', '', t('Messages with other members'))); return b; };
  const amongOnly = (keys) => { go(AMONG, { hand: true }); panes.get(AMONG)?.among.only(keys); };
  /** a press on what a member said to another: into the one talk, that one named, its words quoted */
  const about = (r) => { go(leadId(), { hand: true }); const w = sits && wm.windows.get(sits), v = w && app.sessions.get(w.id), x = v && v._reach; if (!x) return; x.quotes({ head: `${nameByKey(r.from)} → ${r.all ? t('Whole team') : r.room || r.to.map(nameByKey).join(t(', '))} · ${clockOf(r.at)}`, text: r.text }); if (r.from !== keyFor(leadCid())) x.name(r.from); else v.focus(); };
  const join = async (rid, into) => { const r = await post(rid, 'person', { in: into }); if (!r || !r.ok) showToast(groupErrorText(r), { type: 'error' }); };
  /** what a group's window says otherwise here (./channel-window.js openGroupWindow) */
  const wordsOf = (rid) => ({
    head: (bar, g, more) => { const p = panes.get(rid); if (p) p.more = more; headOf(bar, rid); }, leave: () => join(rid, false), openChat: (cid, rest) => go(cid, { hand: true }),   // (a name leads to the talk with it, and what was cut short here stands there whole)
    shut: (g) => { const pair = !!g.pair, out = g.person === false; if (g.archivedAt || !(pair || out)) return null; const ro = el('div', 'chanwin-readonly'); ro.appendChild(el('span', '', pair ? t('A direct conversation between two members. You can read it, and it doesn’t notify you.') : t('You are not in this group. You can read it, and it doesn’t notify you.'))); if (!pair) ro.appendChild(btn(t('Join'), () => join(rid, true), 'mounts-btn-primary')); return ro; },
    placeholder: () => t('Type a message…'), empty: () => (roomNow(rid)?.kind === 'all' && !seenAs(leadCid()).turns ? t('Team created. The lead starts once you send the first message.') : t('No messages yet.')), chip: (cid) => (cid && cid === leadCid() ? chip('badge-team-lead', t('Lead')) : null),
    line: (g, w) => { const c = callsFor(g, w), names = c.names.join(t(', ')), said = c.how === 'named' ? t('To {names}', { names }) : c.how === 'all' ? t('Notifies all {n} members', { n: c.names.length }) : c.how === 'taker' ? t('To {name}. Type @ and a name to choose someone else.', { name: names }) : t('Notifies nobody. Members read it the next time they run.'); return [said, c.off.length ? t('Will be started: {names}', { names: c.off.join(t(', ')) }) : '', c.terminal.length ? t('Running in a terminal, so replies stay there: {names}', { names: c.terminal.join(t(', ')) }) : ''].filter(Boolean).join(' '); },
    sent: (r) => { const w = wakeCount(r); if (w.refused || w.paced || w.asked) showToast(wakeEchoText(r), { type: 'warn' }); },
  });
  function paneOf(r) {
    if (r.kind === 'one') return own; const had = panes.get(r.id); if (had) return had; const element = el('div', 'team-t-pane'), bar = el('div', 'chanwin-bar team-t-bar'), lines = el('div', 'chanwin-list'), foot = el('div', 'chanwin-foot'), typ = el('div', 'team-t-typ'), p = { id: r.id, element, bar, typ, _listenerCtl: new AbortController(), row: r, get _byItself() { return win._byItself; } };   // (whose the window is, its rooms ask: ./late-focus.js)
    lines.tabIndex = -1; typ.setAttribute('role', 'status'); element.append(bar, lines, typ, foot); thread.appendChild(element); panes.set(r.id, p); if (r.kind === 'among') { p.among = amongOf(app, id, { people, nameOf: nameByKey, about, signal }); lines.remove(); foot.remove(); typ.before(p.among.el); return p; } openGroupWindow(app, p, r.id, { bar, list: lines, foot }, wordsOf(r.id)); return p;
  }

  // ── the seat: the talk with one of them ──
  const own = { element: el('div', 'team-t-pane team-t-own'), bar: el('div', 'chanwin-bar team-t-bar'), seat: el('div', 'team-t-seat'), none: el('div', 'empty-hint team-t-none') }; own.element.append(own.bar, own.seat); own.seat.appendChild(own.none); thread.appendChild(own.element);
  const chain = () => { const c = win._tabChain; return c && c.tabs[0] === win.id ? c : null; }, keyIn = (w) => { const x = w && specOf(w); return x && x.backendSessionId ? `${x.backend || 'claude'}:${x.backendSessionId}` : null; };
  const roomIn = (w) => { const k = keyIn(w), r = k && roomBy(list, cidOf(k)); if (r && r.kind === 'one') return r; const sid = w && app.sessions.get(w.id)?.sessionId; return (sid && list.rooms.find((x) => x.kind === 'one' && seenAs(x.cid).webuiId === sid)) || null; };   // (one that was cleared goes on as another conversation, in the same window and the same room)
  const nobody = () => { const c = chain(); if (c && c.active !== 0) wm.switchTab(c, 0); };
  /** WHOEVER SITS HERE OUT OF SIGHT IS SHOWN AGAIN, where the open room is theirs: this part of the window comes back, a narrow window is drawn wide, a layout brought the window back. The window in front stays the one in front */
  const seatAgain = () => {
    const r = on && !sits && (at ? roomNow(at) : roomBy(list, want === 'lead' ? leadId() : want)), c = chain(), w = r && r.kind === 'one' && c ? windowOf(app, keyFor(r.cid)) : null, i = w ? c.tabs.indexOf(w.id) : -1; if (i < 1 || (root.classList.contains('narrow') && !root.classList.contains('in-room'))) return false;
    const was = wm.activeWindowId, mine = c.tabs.includes(was); wm.switchTab(c, i); if (!mine && was && wm.activeWindowId !== was) { wm.activeWindowId = was; wm.syncHiddenViews?.(); wm._notify(); } return true;
  };
  /** `w` takes its seat here, out of whatever place it has; where that is a window of its own it is remembered, and given back as this window closes (not of the one in whose very place this window was made: `instead`) */
  function take(w) {
    const v = app.sessions.get(w.id); v?.setHidden?.('seat', true);   // row B-5418: moved about, a chat forgets where its reader stood; one that is hidden meanwhile comes back to its end, or to that place
    const c = w._tabChain, dm = app.desktopManager, max = !c && !!w.isMaximized; wm.witnessGeometry(w.id); if (w.isMinimized) wm.restore(w.id); if (max) wm.toggleMaximize(w.id); if (c) wm._detachFromChain(c, w.id); else if (!instead) w._tookFrom = { ...wm._rectSnap(w), desk: w._desktopId || null, max }; instead = false;
    if (win._tabChain && !chain()) wm._detachFromChain(win._tabChain, win.id); if (dm && w._desktopId && win._desktopId && w._desktopId !== win._desktopId) { try { dm.moveWindowToDesktop(w.id, win._desktopId); } catch { /* the group below puts it there */ } }
    const mine = chain(); if (mine) wm.addToTabChain(mine, w); else wm.createTabChain(win, w); wm._noteChainAct?.([win.id, w.id]); v?.setHidden?.('seat', false);
  }
  /** …and leaves it for a window of its own: the one it had, or one beside this */
  function out(w, { hand = true } = {}) {
    const c = w._tabChain, from = backTo(w._tookFrom, { hand, here: win._desktopId || null }), f = win.element, dm = app.desktopManager; w._tookFrom = null; talksNot(w); nobody(); wm.witnessChain(c, [w.id]); wm._detachFromChain(c, w.id); wm._noteChainAct?.([win.id, w.id]);
    const s = w.element.style; if (from) Object.assign(s, { left: from.left, top: from.top, width: from.width, height: from.height }); else { const wide = Math.max(420, own.seat.clientWidth || 700), room = (f.parentNode?.clientWidth || Infinity) - wide; Object.assign(s, { left: `${Math.max(f.offsetLeft + 40, Math.min(f.offsetLeft + side.offsetWidth + 20, room))}px`, top: `${f.offsetTop + 40}px`, width: `${wide}px`, height: `${Math.max(360, f.offsetHeight - 40)}px` }); }   // (beside the list of the rooms, where there is place: the press that brings it back stays in sight)
    w.gridBounds = null; wm._keepReachable(w); wm._captureGridBounds(w); wm.witnessGeometry(w.id); if (from && from.max) wm.toggleMaximize(w.id); if (from && from.desk && dm && from.desk !== w._desktopId) { try { dm.moveWindowToDesktop(w.id, from.desk); } catch { /* that desktop is gone: it stands here */ } }
    if (hand) { wm.revealWindow(w.id); app.sessions.get(w.id)?.focus?.(); } w.onResize?.(); wm._notify(); app.sessions.get(w.id)?.noteTeam?.();
  }
  /** THAT THE LEAD CAN READ ALONG, beside a member's name, in words: an eye there was taken for «I can see it». No press: in a frame it looked like one */
  const readBy = () => { const b = el('span', 'team-t-eye', t('Visible to the lead')), words = t('The lead of its team can read what you write here.'); b.dataset.tip = words; b.setAttribute('aria-label', words); return b; };
  const ownWindow = () => { const b = btn('', () => { const w = sits && wm.windows.get(sits); if (w) out(w); }, 'team-t-out'); b.appendChild(icon('external', 13)); b.title = t('Open in a separate window'); b.setAttribute('aria-label', b.title); return b; };
  /** WHOEVER SITS HERE SHOWS THE TALK: the lead's chat everybody's words with the person, a member's the words of that one; its own box writes to whoever is named in it */
  function talks(w, r) {
    const v = app.sessions.get(w.id), sits1 = r && `${r.id} ${leadCid()}`; if (!r || !v?.talkOf || v._talkRoom === sits1) return; v._talkRoom = sits1; const key = keyFor(r.cid), ctl = new AbortController(); v._talkSits?.abort(); v._talkSits = ctl; signal.addEventListener('abort', () => ctl.abort(), { signal: ctl.signal }); w._listenerCtl?.signal.addEventListener('abort', () => ctl.abort(), { signal: ctl.signal });
    v.talkOf({ store, room: r.id, cid: r.cid, stood, iconOf: iconEl, who: r.lead ? null : key, lead: keyFor(leadCid()), nameOf: nameByKey, stop: (k) => { const wid = seenAs(cidOf(k)).webuiId; if (wid) app.ws.send({ type: 'interrupt', sessionId: wid }); }, sidOf: (k) => seenAs(cidOf(k)).webuiId || null, doesOf: (k) => seenAs(cidOf(k)).now, changed: () => { if (sits === w.id) { const x = roomNow(at); if (x) headOf(own.bar, x.id); } }, elsewhere: (turn) => (turn.who === key ? false : (go(cidOf(turn.who), { hand: true }), setTimeout(() => { const x = sits && app.sessions.get(sits); if (x && x !== v) x.talkWhole?.(turn); }, 400), true)) });
    if (v._chatInput) { v._reach = reachOf(v._chatInput, { people, self: () => key, signal: ctl.signal, send: async (m) => { if (!r.lead && !m.to.includes(key)) go(leadId(), { hand: true }); else v._talk?.end(); const x = await sayTo(id, { to: m.to, named: m.named, text: m.text, pictures: m.attachments.map((a) => ({ mediaType: a.mediaType, data: a.base64 })) }), not = (x && x.not) || [];
      const unreached = () => [t('Not delivered to {names}', { names: not.map((y) => nameByKey(y.key)).join(t(', ')) }), not.find((y) => y.picture) ? refusalWhy(not.find((y) => y.picture).picture, t) : ''].filter(Boolean).join(' · ');
      if (!x || !x.ok) { m.back(); showToast(not[0] ? (not[0].picture ? unreached() : groupErrorText(not[0])) : (x && x.error) || t('server unreachable'), { type: 'error' }); } else { m.went(); if (not.length) showToast(unreached(), { type: 'warn' }); } } }); v._chatInput._textarea.placeholder = r.lead ? t('Type a message…') : t('Message {name}…', { name: named(r.group.members[0]) }); } v._statusBar?.setWhose?.(t('Settings of {name}', { name: named(r.group.members[0]) }));   // (its model, its mode, what it may do: of this one alone, and the row says of whom)
  }
  const talksNot = (w) => { w._sitsIn = null; const v = app.sessions.get(w.id); if (!v || !v._talkRoom) return; v._talkRoom = null; v._talkSits?.abort(); v._reach = null; v.talkOf?.(null); v._statusBar?.setWhose?.(''); if (v._chatInput) v._chatInput._textarea.placeholder = t('Type a message...'); };
  win._seat = {
    el: own.seat,
    /** the group says who is shown in the seat, at each change of it; what follows is drawn once whoever comes is whole */
    shown: (wid) => { if (wid === sits) return; sits = wid; if (wid) asked = false; queueMicrotask(() => { if (signal.aborted) return; const w = sits && wm.windows.get(sits); if (w && !on) { stays = w.id; nobody(); return; } if (w) { stays = w.id; const r = roomIn(w); at = r ? r.id : null; want = r ? specFor(r) : cidOf(keyIn(w)); root.classList.add('in-room'); app.sessions.get(w.id)?.noteTeam?.(); w._sitsIn = () => { if (sits === w.id && !signal.aborted) draw(); }; talks(w, r); fewer(); } draw(); }); },   // (somebody comes while another part of the window is on show: it stays the one on show, and they are there when the person comes back to the talk)
    /** a press of the person's names somebody who sits here (./window.js revealWindow): this part of the window comes on show */
    front: () => { if (!on) win._teamTab?.('talk'); },
    /** the group is built again, for another page changed who is in it: whom this page showed stays → its id, this window's own where nobody was, undefined: nothing was shown here yet, so the record says it */
    keeps: () => (stays === undefined ? undefined : on && stays && wm.windows.has(stays) ? stays : win.id),
    /** this window closes: one that was taken in from a window of its own goes back there, any other is put away. Nobody is ended by it, whatever the setting says of a chat's own ✕ */
    out,
    leave: (w) => { if (w._tookFrom) return out(w, { hand: false }); w._closeEnds = () => false; return wm.closeWindow(w.id); },
  };
  /** SO MANY CHATS STAY OPEN HERE, each as it was left; of more, whoever was looked at longest ago is put away, and opened anew by the next press on its room (what was typed in its box is kept with the conversation). One that came from a window of its own stays: it has a place to go back to */
  function fewer() { const c = chain(), inside = c ? c.tabs.slice(1) : []; if (inside.length <= SEATS) return; const late = (x) => { const i = (c.recent || []).indexOf(x); return i < 0 ? Infinity : i; }, w = inside.filter((x) => x !== sits).sort((a, b) => late(b) - late(a)).map((x) => wm.windows.get(x)).find((x) => x && !x._tookFrom && !app.sessions.get(x.id)?.holdsPictures?.()); if (w) win._seat.leave(w); }
  /** what stands in the seat's place while nobody sits there: where that talk is, and the press that brings it here */
  function nobodyHere(r) {
    const key = r && keyFor(r.cid), its = key && windowOf(app, key), w = its && !(wm.seated(its) && its._tabChain === chain()) ? its : null, sig = JSON.stringify([r && r.id, !!w, r && r.away, !!sits]); if (own.none._sig === sig) return; own.none._sig = sig; own.none.replaceChildren(); own.none.hidden = !!sits || !r; if (own.none.hidden) return;
    own.none.append(el('p', '', w ? t('This conversation is open in a separate window.') : t('This conversation is not open yet.')), ...(w ? [btn(t('Go to window'), () => app.goToWinId(w.id)), btn(t('Show it here'), () => go(r.id, { hand: true }), 'mounts-btn-primary')] : [btn(t('Open it'), () => go(r.id, { hand: true }), 'mounts-btn-primary')]));
  }
  /** how the layout names it: by whom it is with, for a member's own room goes along when its chat is cleared */
  const specFor = (r) => (r.kind === 'all' ? 'all' : r.kind === 'one' ? r.cid : r.id);
  /** → true: whom it was asked for has no room here, and their chat was opened by itself (it stands in front then). Into the room `to`: 'all', a member's conversation or a group's id. `hand`: a press of the person's here · `takes`: …on that very room, so its talk comes here from wherever it stands */
  function go(to, { hand = false, takes = hand } = {}) {
    if (hand) stood = false; want = to === 'lead' || to === 'all' ? leadId() : to; const r = roomBy(list, want);
    if (!r) { const g = team(), key = hand && g ? chatInstead(feed.now(), g, want) : null; if (key) { if (!at) want = 'lead'; openChatOf(app, key, nameOf(app, { key })); } draw(); return !!key; }   // (a talk that has no room here any more: its chat is opened all the same)
    at = r.id; unfolded = unfolded || list.others.includes(r); spec.room = specFor(r); if (hand) { stays = null; root.classList.add('in-room'); if ((r.news || r.has) && !r.out) readIt(r); }
    if (r.kind !== 'one') { nobody(); if (hand && r.kind === 'among') queueMicrotask(() => panes.get(AMONG)?.among.end()); } else {
      const key = keyFor(r.cid), w = windowOf(app, key), c = chain(), i = w && c ? c.tabs.indexOf(w.id) : -1;
      if (i > 0) { stays = w.id; if (c.active !== i) wm.switchTab(c, i); } else if (hand && w && takes) take(w); else if (hand && !w) openChatOf(app, key, nameOfRoom(r)); else nobody();
    }
    drawRooms(); show(); if (hand && !isTouchDevice()) { const w = sits && wm.windows.get(sits), ta = r.kind === 'one' ? null : paneOf(r).element.querySelector('.chanwin-foot textarea'); if (r.kind === 'one' && w) app.sessions.get(w.id)?.focus?.(); else ta?.focus({ preventScroll: true }); } return undefined;
  }
  /** which pane is on show, and what is said in the seat's */
  function show() {
    const r = at ? roomNow(at) : null, p = r ? paneOf(r) : sits ? own : null;
    for (const x of [own, ...panes.values()]) { x.element.inert = x !== p; x.element.classList.toggle('on', x === p); }
    if (p && p.among) headOf(p.bar, r.id); if (p === own) { if (r) headOf(own.bar, r.id); else { own.bar._sig = null; own.bar.replaceChildren(el('b', '', wm.windows.get(sits)?.title || ''), ownWindow()); } nobodyHere(r); }
  }

  // ── what is drawn, and what moves it ──
  /** THE ROOM ON SHOW, WHILE SOMEBODY IS THERE, HAS NOTHING NEW: this window is in front, the browser too, and a press or a key fell into it a moment ago. What a page draws by itself, with nobody at it, is seen by nobody */
  const readIt = (r) => { for (const x of r.lead ? list.rooms.filter((y) => y === r || y.has) : [r]) post(x.id, 'read', {}); };   // (an answer of any of them stands in the one talk, and is counted there alone)
  let told = ''; function seenHere() {
    const r = on && at && roomNow(at), a = r && (r.news || r.has) && !r.out && document.hasFocus() ? lastPersonAct() : null; if (!a || !a.target || pageClock() - a.at > HERE_MS || !win.content.contains(a.target)) return;
    const mark = `${r.id} ${r.news} ${(r.lead ? list.rooms.filter((x) => x === r || x.has) : [r]).map((x) => x.group.lastAt || 0)}`; if (mark !== told) { told = mark; readIt(r); }
  }
  const typed = (p) => [...p.element.querySelectorAll('.chanwin-foot textarea')].some((x) => x.value.trim());
  function draw() {
    if (signal.aborted) return; const g = team(), v = windowVerdict(g, { loaded: sidebar._tasksLoaded, unread: sidebar._tasksUnread }), data = feed.now();
    list = withTyped(oneTalk(roomsOf(data || {}, g)), [...panes.values()].filter((p) => !p.among && typed(p)).map((p) => p.row)); const none = !list.rooms.length && !list.others.length && !sits;
    root.classList.toggle('is-waiting', none); if (none) { const no = v === 'show' && !data ? feed.no() : null; wait.textContent = v === 'held' ? t('Task Groups cannot be read right now — this window stays and fills in when they read again') : no ? groupErrorText(no) : v === 'show' && data ? t('This team has no members yet.') : t('Loading…'); if (no) wait.append(' ', btn(t('Try again'), feed.read)); return; }
    const all = [...list.rooms, ...list.others]; for (const [rid, p] of [...panes]) if (!all.some((r) => r.id === rid)) { p._listenerCtl.abort(); p.element.remove(); panes.delete(rid); if (at === rid) at = null; }
    const w = sits && wm.windows.get(sits), here = w && roomIn(w); if (w) { at = here ? here.id : null; if (here) { spec.room = specFor(here); talks(w, here); } } else if (at && !roomNow(at)) at = null;
    if (g && data && all.length && on && begun) {
      if (asked) { asked = false; const into = takes; takes = false; if (!(app.isMobile && !room)) return void go(want, { hand: true, takes: into }); }   // (nobody asked for the first room there is: a phone shows the list)
      else if (stays === undefined && chain()) { stays = sits || null; if (!sits && seatAgain()) return; }   // (the layout has the chats that sat here, and no page was looking at one as it was saved)
    }
    if (!w && !at) { const to = roomBy(list, want === 'lead' ? leadId() : want); if (to) { at = to.id; spec.room = specFor(to); } }
    drawRooms(); show(); for (const [rid, p] of panes) { const r = roomNow(rid); p.row = r; if (p.among) { p.among.draw(); headOf(p.bar, rid); continue; } const names = writing(r, (cid) => seenAs(cid).turns); p.typ.textContent = names.length ? t('{names}: typing…', { names: names.join(t(', ')) }) : ''; headOf(p.bar, rid); } if (w) app.sessions.get(w.id)?._reach?.say(); seenHere();   // (who is stopped or on hold may have changed under words that stand in the box)
  }
  const look = () => { if (!timer) timer = setTimeout(() => { timer = null; draw(); }, LOOK_MS); };
  const heard = (msg) => { if (msg.type === 'tasks-updated' ? touches(msg, id) || metaChanged(msg) : ['active-sessions', 'user-todos-updated', 'session-status-updated', 'user-state-updated'].includes(msg.type)) look(); };
  const unhear = sidebar.hearList(look);   // (whoever stopped is on the list as that with a later poll, and no message says so)
  const narrow = () => { if (!root.clientWidth) return; const was = root.classList.contains('narrow'), is = root.clientWidth <= NARROW; root.classList.toggle('narrow', is); if (was && !is && on) seatAgain(); }, ro = typeof ResizeObserver === 'function' ? new ResizeObserver(narrow) : null; ro?.observe(root);   // (no container of the stylesheet's: what stands fixed in a chat would be held to it)
  seenAsOne(wm, win, signal);
  own.element.addEventListener('pointerdown', () => { const r = at && roomNow(at); if (r && (r.news || r.has)) readIt(r); }, { signal, capture: true });
  app.ws.onGlobal(heard); feed.on(draw, signal); store.on(() => look(), signal, win); convNow(app).on(() => { if (begun && !signal.aborted) drawRooms(); }, signal);
  signal.addEventListener('abort', () => { clearTimeout(timer); ro?.disconnect(); app.ws.offGlobal(heard); unhear(); for (const p of panes.values()) p._listenerCtl.abort(); });
  return {
    el: root, follow: draw, take,
    /** the window is whole: whoever was asked for is opened, or taken in */
    begin() { begun = true; if (guest) { asked = false; take(guest); } narrow(); draw(); },
    go(to, { comes: coming = false, takes: into = false } = {}) { room = cidOf(to); takes = into; root.classList.add('in-room'); if (coming) { want = room; asked = false; } else if (feed.now()) return go(room, { hand: true, takes }) === true; else { want = room; asked = true; } return false; },
    /** this part of the window is shown, or another is: whoever sits here is out of sight then, as behind another tab, and is there again afterwards */
    shown(is) { if (is === on) return; on = is; if (!is) nobody(); else { const c = chain(), i = stays && c ? c.tabs.indexOf(stays) : -1; if (i > 0) wm.switchTab(c, i); narrow(); draw(); } },
    /** a press on this part's name: where nobody sits and no room is open yet, the talk with the lead is opened, as with every press that leads here */
    pressed() { if (sits || !feed.now() || (app.isMobile && !root.classList.contains('in-room'))) return; const r = at && roomNow(at); if (!r || r.kind === 'one') { if (!seatAgain()) go(r ? specFor(r) : want, { hand: true, takes: false }); } },
  };
}

registerWindowType({
  // ui-words: the name of the type, worded where it is drawn (window-types.js windowKindWords)
  type: 'team-talk', label: 'Team talk',
  icon: svgIcon16('<path d="M2.2 3.2h8.6v5.6H6L3.6 11V8.800H2.200z"/><path d="M12.200 6h1.600v5.400h-1.200v2l-2.200-2H7.400v-1"/>'),
  action: 'openTeamTalk', replay: (app, spec, { syncId } = {}) => app.openTeamTalk(spec.teamId, { syncId, room: spec.room, laid: true }),
});
