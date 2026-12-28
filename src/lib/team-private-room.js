// THE PERSON'S TALK WITH ONE MEMBER OF A TEAM, ON THE PAGE (row B-5418; 主开发 r18284 / r18288 after the owner's picture, lane bl-design): one room of the team's talk window (./team-talk.js). It is that member's own chat without its
// work: what the person typed there, the last words of each such turn, what the member reported, and its open questions. The hub reads it anew for each page (src/server/private-rooms.js), so this page never puts one together:
// it asks again when the member's turn begins or ends and when a report comes, and what is older stays as it stood (PURE ./team-rooms.js joined).
// THE QUESTIONS ARE FOR YOU'S OWN ROWS (app.foryouRows: one record, one answer for every place), below the talk and not among it, so no page that is drawn anew touches a box somebody writes in.
// Every word of an agent's reaches the page as text; its last words as Markdown, through the one cleaner.
import { fetchJson, showToast } from './utils.js';
import { t } from './i18n.js';
import { el, btn } from './channel-chrome.js';
import { stamp, daySeparator } from './channel-window.js';
import { lastWordsBody } from './last-words-view.js';
import { needsOf } from '../foryou-actions.js';
import { autosizeEditor } from './channel-editor-size.js';
import { attachDictation, voiceField } from './voice-input.js';
import { enterSubmits } from './chat-enter-keys.js';
import { groupErrorText, groupSysWords } from './channel-words.js';
import { noticeWords } from './notice-words.js';
import { inboxModel } from './user-todos-actions.js';
import { boxInUse } from './user-todos-row.js';
import { above, joined, waiting, withCleared } from './team-rooms.js';
import { isCleared, clearedText } from './record-clear-ui.js';
import { asksByItself, owe, untilActed } from './late-focus.js';
import { notLookedWords } from './reader-words.js';

const PAGE = 50, EMPTY_MAX = 5;     // lines a page · pages without a line asked for in one go (a page of commands alone has none)
const LANDS_MS = 1500;             // …after a send: by then the chat's own list has the line
const FOLD_LINES = 5, FOLD_CHARS = 420;
const url = (id, tail = '') => `/api/channel-groups/${encodeURIComponent(id)}${tail}`;
/** a long one is folded, and unfolded for good (`open`: the ones that are) */
export function foldLong(body, words, id, open) {
  if (open.has(id) || (words.split('\n').length <= FOLD_LINES && words.length <= FOLD_CHARS)) return null; body.classList.add('team-t-long');
  const b = btn(t('Show all'), () => { open.add(id); body.classList.remove('team-t-long'); b.remove(); }, 'team-t-all'); return b;
}

/**
 * `room()`: its row in the list as it is now (./team-rooms.js) | null · `keys()`: under which the member's questions stand · `runs()`: does its turn run · `state()`: 'live' | 'stopped' | 'terminal' | '' · `head(bar)` · `openChat()` · `lead()`: is it the lead's · `win`: the window it stands in
 * → { moved(): what the lists say has changed, close() }
 */
export function openPrivateRoom(app, pane, id, { bar, list, foot }, { win, room, keys, runs, state, head, openChat, lead }) {
  const signal = pane._listenerCtl.signal, open = new Set(), shown = new Set(); let had = null, sent = [], gone = new Map(), unread = null, no = null, turn = 0, drawn = '', asks = null, busy = '', up = false, tail = true, reading = false, mark = '', timer = null, box = null;
  const name = () => room()?.group.name || t('unknown');

  // ── what was said ──
  /** the newest page. A window that a layout laid and nobody touched asks by itself (./late-focus.js): what a machine then holds back is said, and asked for again as the person at the first act in the window */
  async function read({ press = false } = {}) {
    if (signal.aborted) return; const mine = ++turn, itself = asksByItself(win), r = await fetchJson(`/api/channel-groups/${encodeURIComponent(id)}/messages?limit=${PAGE}${press ? '&press=1' : ''}`, { byItself: itself, signal: itself ? untilActed(win) : undefined }); if (signal.aborted || mine !== turn) return;
    const cut = itself && !r && !asksByItself(win); if (cut || (itself && r && r.unread === 'not-looked')) owe(win, `room:${id}`, () => read()); if (cut) return;
    if (!r || !r.ok) { no = groupErrorText(r); return draw(); }
    no = null; unread = r.unread || null; had = joined(had, withCleared(r, gone)); sent = waiting(sent, had.records); draw(); if (!had.records.length && had.more) older();
  }
  async function older() {
    if (reading || !had || !had.more) return; reading = true;
    try { for (let i = 0; i < EMPTY_MAX && had.more; i++) { const n = had.records.length, from = had.next, r = await fetchJson(`/api/channel-groups/${encodeURIComponent(id)}/messages?limit=${PAGE}&before=${from}`, { byItself: asksByItself(win) }); if (signal.aborted) return; if (had.next !== from) break; if (!r || !r.ok) { showToast(groupErrorText(r), { type: 'error' }); break; } had = above(had, withCleared(r, gone)); unread = unread || r.unread || null; if (had.records.length > n) break; } }
    finally { reading = false; } const from = list.scrollHeight - list.scrollTop; draw(); list.scrollTop = list.scrollHeight - from;
  }
  const again = () => read({ press: true });
  const onCleared = (msg) => { if (msg.type !== 'channel-groups-updated' || !Array.isArray(msg.cleared)) return; const mine = msg.cleared.filter((c) => c && c.groupId === id && c.record); for (const c of mine) gone.set(c.vendorId, c.record); if (mine.length && had) { had = withCleared(had, gone); draw(); } };
  const onState = (up) => { if (up) read(); }, onTalk = (msg) => { if (msg.type === 'team-talk-moved' && msg.groupId === id) read(); };   // (what was said meanwhile was told to no page · a turn ended in its chat, whoever began it)
  app.ws.onGlobal(onCleared); app.ws.onGlobal(onTalk); app.ws.onStateChange?.(onState); signal.addEventListener('abort', () => { app.ws.offGlobal(onCleared); app.ws.offGlobal(onTalk); app.ws.offStateChange?.(onState); });
  const UNREAD = { 'not-looked': notLookedWords, machine: () => t('The machine it runs on does not answer now: this is what VibeSpace has here.'), 'no-file': () => t('The record of its chat is not there any more: this is what it reported.'), unreadable: () => t('Its chat could not be read just now: this is what VibeSpace has here.') };
  const line = (cls, words) => el('div', cls, words);
  function row(r, prev) {
    const raw = r.raw || {}, me = !!(r.author && r.author.isSelf), more = !!prev && !!(prev.author && prev.author.isSelf) === me && !(prev.raw && prev.raw.kind && prev.raw.kind !== 'message') && r.at - prev.at < 5 * 60e3;
    if (raw.kind && raw.kind !== 'message') { const s = el('div', 'chanmsg chanmsg-sys'); s.appendChild(line('chanmsg-sys-line', `${groupSysWords(raw, raw.by, raw.member) || r.text || ''} · ${stamp(r.at)}`)); return s; }
    const e = el('div', `chanmsg ${me ? 'chanmsg-self' : 'chanmsg-agent'}${more ? ' chanmsg-cont' : ''}`); e.dataset.id = r.id; if (!more) { const h = el('div', 'chanmsg-head'); h.append(el('b', '', me ? t('You') : name()), el('span', 'chanmsg-at', stamp(r.at))); e.appendChild(h); }
    if (isCleared(r)) { e.classList.add('chanmsg-cleared'); e.appendChild(line('chanmsg-body rc-cleared', clearedText())); return e; }
    if (raw.quote) e.appendChild(line('team-t-quote', raw.quote));
    if (raw.behind && !shown.has(r.id)) { e.appendChild(btn(t('The last words of its turn'), () => { shown.add(r.id); draw(true); }, 'team-t-all')); return e; }
    if (r.text) { const b = !me && raw.words ? lastWordsBody(r.text) : el('div', 'chanmsg-body', r.text); e.appendChild(b); const all = foldLong(b, r.text, r.id, open); if (all) e.appendChild(all); }
    if (raw.pictures) e.appendChild(line('team-t-said', t('Pictures with it: {n}', { n: raw.pictures })));
    if (Array.isArray(raw.filePaths) && raw.filePaths.length) { const at = el('div', 'chanmsg-atts'); for (const f of raw.filePaths) { const b = el('button', 'chanmsg-att'); b.type = 'button'; b.title = f; b.appendChild(el('span', 'chanmsg-att-name', f.split('/').pop())); b.onclick = () => app.openFile(f, f.split('/').pop(), { host: raw.host || undefined, attended: true }); at.appendChild(b); } e.appendChild(at); }
    if (raw.cut) { const c = btn(t('It is cut short here. The rest is in its chat.'), openChat, 'team-t-all'); e.appendChild(c); }
    if (raw.stopped) e.appendChild(line('team-t-said', t('Its turn was stopped.')));
    return e;
  }
  const atEnd = () => list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  function draw(anew = false) {
    const recs = (had ? had.records : []).filter((r) => !(r.raw && r.raw.newest && runs())), sig = JSON.stringify([recs.map((r) => [r.id, r.at, r.text.length, r.raw]), had && had.more, sent.map((s) => s.at), unread, no, name(), gone.size]); if (sig === drawn && !anew) return; drawn = sig;
    const end = atEnd(), was = list.scrollTop, frag = document.createDocumentFragment(); let prev = null, day = null;
    if (had && had.more) frag.appendChild(btn(t('Show earlier'), older, 'team-t-more'));
    if (unread) { const u = line('team-t-unread', UNREAD[unread]?.() || UNREAD.unreadable()); u.setAttribute('role', 'note'); if (unread !== 'no-file') u.append(' ', btn(t('Try again'), again)); frag.appendChild(u); }
    if (no) { const u = line('chanwin-err', no); u.append(' ', btn(t('Try again'), again)); frag.appendChild(u); }
    for (const r of [...recs, ...sent.map((s) => ({ id: `sent-${s.at}`, at: s.at, text: s.text, author: { isSelf: true }, raw: { chat: true } }))]) { const d = daySeparator(r.at); if (d.dataset.day !== day) { frag.appendChild(d); day = d.dataset.day; prev = null; } const e = row(r, prev); if (r.id.startsWith('sent-')) e.classList.add('team-t-sent'); frag.appendChild(e); prev = r; }
    if (had && !recs.length && !sent.length && !had.more && !no) frag.appendChild(line('chanwin-empty', lead() ? t('This is where you talk with the lead alone.') : t('Nothing was said yet. Write to it: it can answer you any time.'))); if (!had && !no) frag.appendChild(line('chanwin-empty', t('Loading…')));
    list.replaceChildren(frag); list.scrollTop = end ? list.scrollHeight : was;
  }
  list.addEventListener('scroll', () => { tail = atEnd(); if (list.scrollTop < 4 && had && had.more) older(); }, { signal });
  // whoever is at the newest line stays there as the list's own height changes: a question comes or goes below it, the box grows, the window is resized (as in ./channel-window.js). A press that unfolds a long one leaves the end behind
  list.addEventListener('click', () => { tail = atEnd(); }, { signal });
  if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { if (tail && list.clientHeight > 0) list.scrollTop = list.scrollHeight; }); ro.observe(list); signal.addEventListener('abort', () => ro.disconnect()); }

  // ── what it asks ──
  const model = inboxModel(app), asked = new Map();   // (the questions that stand here, as they were last drawn: id → item)
  function questions() {
    const rows = app.foryouRows; if (!rows) return; const mine = needsOf(model.todos.open, [...keys()]).map((n) => n.item);   // (the very ones its chat shows)
    if (!asks) { if (!mine.length) return; asks = el('div', 'team-t-asks'); rows.wire(asks); foot.before(asks); asks.addEventListener('focusout', () => setTimeout(left, 0), { signal }); asks.addEventListener('ut-box-left', () => setTimeout(questions, 0), { signal }); }
    // one that was answered somewhere else, while its answer is being written here, stays under the one who writes, as it does in its chat (./chat-needs-card.js), and goes once the box is left
    const now = model.todos, kept = [...asks.querySelectorAll('.ut-item')].filter((e) => !mine.some((i) => i.id === e.dataset.id) && boxInUse(e.querySelector('.ut-reply'))).map((e) => now.resolved.find((i) => i.id === e.dataset.id) || asked.get(e.dataset.id)).filter(Boolean);
    const all = [...mine.map((item) => ({ item })), ...kept.map((item) => ({ item, resolved: true }))].sort((a, b) => (a.item.createdAt || 0) - (b.item.createdAt || 0)); asked.clear(); for (const e of all) asked.set(e.item.id, e.item);   // (in their own order, so none that stands is moved)
    asks.hidden = !all.length; rows.reconcile(asks, all); rows.arm(asks); rows.sweep();
  }
  /** the box was left: one whose question is closed folds by the row's own way out, which keeps its words as a draft */
  function left() {
    if (signal.aborted || !document.hasFocus()) return; const open = new Set(model.todos.open.map((i) => i.id));
    for (const e of asks.querySelectorAll('.ut-item')) { const b = e.querySelector('.ut-reply'); if (b && !open.has(e.dataset.id) && !b.contains(document.activeElement)) app.foryouRows.fold(b); }
  }
  model.on('todos', () => { if (!signal.aborted) questions(); }, { signal });

  // ── the box ──
  const says = () => {
    if (state() !== 'stopped') up = false; if (busy || up) return up || busy === 'start' ? t('Starting {name}…', { name: name() }) : t('Sending…'); const r = room(); if (!r || r.away) return t('It is archived. What was said is still here.');
    const s = state(); if (s === 'stopped') return t('{name} is stopped: what you write starts it.', { name: name() });
    return lead() ? t('Only the lead reads this.') : t('The lead can look up what the two of you say.');
  };
  function footer() {
    const r = room(), kind = !r || r.away ? 'away' : state() === 'terminal' ? 'terminal' : 'open';
    if (box && box.kind === kind) { box.follow?.(); return; }
    if (box && box.kind === 'open' && box.ta.value.trim()) { box.follow(); return; }   // (what was typed stays, whatever became of the member: the send says so)
    foot.textContent = '';
    if (kind !== 'open') { const ro = el('div', 'chanwin-readonly'); ro.appendChild(el('span', '', kind === 'away' ? t('It is archived. What was said is still here.') : t('It runs in a terminal: write to it there.'))); if (kind === 'terminal') ro.appendChild(btn(t('Its terminal'), openChat)); foot.appendChild(ro); box = { kind }; return; }
    const comp = el('div', 'chanwin-composer team-t-box'), ta = document.createElement('textarea'), foots = el('div', 'chanwin-composer-row'), note = el('div', 'chanwin-note', ''), go = btn(t('Send'), null, 'mounts-btn-primary');
    ta.rows = 2; ta.dataset.teamTalk = '1'; foots.append(note, go); comp.append(voiceField(ta, attachDictation(ta)), foots); foot.appendChild(comp); autosizeEditor(ta, { minRows: 2 });
    const follow = () => { ta.placeholder = t('Write to {name}…', { name: name() }); ta.setAttribute('aria-label', ta.placeholder); note.textContent = says(); };
    ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && enterSubmits(e)) { e.preventDefault(); go.click(); } });
    go.onclick = async () => {
      const text = ta.value.trim(); if (!text) { ta.focus(); return; } if (busy) return; busy = state() === 'stopped' ? 'start' : 'send'; go.classList.add('is-busy'); go.setAttribute('aria-busy', 'true'); follow();
      const at = Date.now(), r = await fetchJson(url(id, '/post'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) }); up = !!(r && r.ok) && busy === 'start'; busy = ''; go.classList.remove('is-busy'); go.removeAttribute('aria-busy'); follow();   // (`up`: it runs, and this page's list says so in a moment)
      const no = r && r.ok ? null : r && r.i18n ? noticeWords({ i18n: r.i18n }, t) : groupErrorText(r); if (no) showToast(signal.aborted ? `${name()}: ${no}` : no, { type: 'error' }); if (no || signal.aborted) return;   // (the words stay in the box; where the window was closed meanwhile it is still said)
      if (ta.value.trim() === text) { ta.value = ''; ta._autosize?.fit(); }
      if (r.aside) showToast(t('That is a command: what comes of it stands in its chat.')); else sent.push({ at, text }); draw(); list.scrollTop = list.scrollHeight; clearTimeout(timer); timer = setTimeout(() => { if (signal.aborted) return; up = false; follow(); read(); }, LANDS_MS);
    };
    box = { kind, ta, follow }; follow();
  }

  // ── what moves it ──
  const seen = () => { const r = room(); return JSON.stringify([state(), runs(), r && [r.group.lastAt, r.group.members[0].member, r.away]]); };
  const markRead = () => { if (room()?.news) fetchJson(url(id, '/read'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {}); };   // (opening it and touching it are acts of the person; a page that is drawn, and a window that a layout laid again, are none)
  pane.element.addEventListener('pointerdown', markRead, { signal });
  signal.addEventListener('abort', () => { clearTimeout(timer); if (asks) app.foryouRows?.stash?.(asks); });
  function moved() { head(bar); footer(); questions(); const s = seen(); if (s !== mark) { mark = s; read(); } else draw(); }
  moved(); if (!asksByItself(win)) markRead(); return { moved };
}
