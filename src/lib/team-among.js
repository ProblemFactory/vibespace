// WHAT THE MEMBERS OF A TEAM SAY TO EACH OTHER (the owner, 2026-12-31: «组员之间的对话为啥要在这个组长对话里显示？你本来设计的全组对话呢？»): one place for all of it, by time, to read: the lead's orders, the members' reports, what two of them agree, what is told to all who hold an area. Who to whom, the hour, the first two lines, the rest at a press.
// Nothing is written here, so nobody has to choose where to write: a press on a message leads into the one talk, with its sender named and its words quoted.
import { el, btn, icon } from './channel-chrome.js';
import { fetchJson, copyText, showContextMenu } from './utils.js';
import { clockOf, dateOf } from './page-time.js';
import { clearedText } from './record-clear-ui.js';
import { lastWordsBody } from './last-words-view.js';
import { t } from './i18n.js';
import { iconEl } from './team-cast.js';

const PAGE = 120, AT_END = 48;
/** what a lead answered a member's program: that is between the two */
const LED = new Set(['led-yes', 'led-no', 'led-words']);
/** PURE: is it between them? None chosen: all of it; one: whatever it says and is told; several: what goes from one of them to another */
export const between = (r, who) => { if (!who.length) return true; if (r.kind === 'event') return (who.length === 1 && (r.names || []).includes(who[0])) || (LED.has(r.event) && who.includes(r.from) && (who.length === 1 || (r.names || []).some((k) => who.includes(k)))); const to = r.to || []; return who.length === 1 ? r.from === who[0] || to.includes(who[0]) : who.includes(r.from) && to.some((k) => k !== r.from && who.includes(k)); };

/** `people()`: [{ key, name, lead, dot }] · `nameOf(key)` · `about(record)`: the press «say a word on this» → { el, draw(), only(keys) } */
export function amongOf(app, team, { people, nameOf, about, signal }) {
  const root = el('div', 'among'), bar = el('div', 'among-who'), list = el('div', 'among-list'), open = new Set(); let who = [], records = null, more = false, no = null, pinned = true, reading = false, drawn = ''; list.tabIndex = -1; root.append(bar, list);
  const gone = new Set(), kept = (r) => (gone.has(r.id) || r.cleared ? { ...r, cleared: true, text: clearedText() } : r);   // (what a clear named is shown as cleared, also by an answer that was on its way)
  const nm = (k, r) => (k ? (r.called || {})[k] || nameOf(k) || t('Somebody') : t('You'));
  async function read(before = null) {
    if (reading) return; reading = true; const r = await fetchJson(`/api/teams/${encodeURIComponent(team)}/among?limit=${PAGE}${before ? `&before=${before}` : ''}`); reading = false; if (signal.aborted) return; if (!r || !Array.isArray(r.records)) { no = r || {}; draw(); return; }
    const high = list.scrollHeight, top = list.scrollTop; no = null; if (before || !records) more = !!r.more; { const ids = new Set(r.records.map((x) => x.id)); records = [...(records || []).filter((x) => !ids.has(x.id)), ...r.records.map(kept)].sort((a, b) => a.at - b.at); } draw(); if (before) list.scrollTop = top + list.scrollHeight - high;
  }
  function chips() {
    const all = people(), sig = JSON.stringify([who, all]); if (sig === drawn) return; drawn = sig; const one = (key, name, dot) => { const b = btn('', () => { who = key === null ? [] : who.includes(key) ? who.filter((k) => k !== key) : [...who, key]; draw(); list.scrollTop = list.scrollHeight; }, 'among-chip'), on = key === null ? !who.length : who.includes(key); if (dot) { const d = el('span', 'team-dot'); d.dataset.does = dot; b.append(d, iconEl(key)); } b.appendChild(el('span', '', name)); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); return b; };
    const was = bar.scrollLeft; bar.replaceChildren(one(null, t('Everybody')), ...all.map((p) => one(p.key, p.name, p.dot || 'off'))); bar.scrollLeft = was;
  }
  function said(r) {
    const e = el('div', 'among-one'), b = el('div', 'among-words'), id = r.id, is = open.has(id); if (is) b.appendChild(lastWordsBody(r.text)); else b.textContent = r.text.replace(/\n{2,}/g, '\n'); b.classList.toggle('is-cut', !is); e.append(el('span', 'chat-said-at', clockOf(r.at)), b); e._id = id;
    const acts = el('div', 'among-acts'), say = btn('', () => about(r), 'among-say'); say.append(icon('reply', 12), el('span', '', t('Say a word on this'))); acts.appendChild(say); e.appendChild(acts);
    b.onclick = (ev) => { if (ev.target.closest('a') || String(getSelection?.() || '')) return; if (open.has(id)) open.delete(id); else open.add(id); const y = b.getBoundingClientRect().top; e.replaceWith(said(r)); const n = [...list.querySelectorAll('.among-one')].find((x) => x._id === id); if (n) list.scrollTop += n.querySelector('.among-words').getBoundingClientRect().top - y; pinned = false; };
    e.oncontextmenu = (ev) => { if (ev.target.closest('a')) return; ev.preventDefault(); showContextMenu(ev.clientX, ev.clientY, [{ label: t('Say a word on this'), action: () => about(r) }, { label: t('Copy'), action: () => copyText(r.text) }]); }; return e;
  }
  const EVENTS = { put: (r) => t('{who} brought {name} into the team', { who: t('You'), name: r.names.map((k) => nm(k, r)).join(t(', ')) }), opened: (r) => t('{who} opened {name}', { who: nm(r.from, r), name: r.names.map((k) => nm(k, r)).join(t(', ')) }), group: (r) => t('{who} opened the room “{name}”', { who: nm(r.from, r), name: r.what || '' }),
    'led-yes': (r) => t('{who} allowed {name} this one step: {what}', { who: nm(r.from, r), name: nm(r.names[0], r), what: r.what || '' }), 'led-no': (r) => t('{who} did not allow {name} this step: {what}', { who: nm(r.from, r), name: nm(r.names[0], r), what: r.what || '' }), 'led-words': (r) => t('{who} answered a question of {name}’s: {what}', { who: nm(r.from, r), name: nm(r.names[0], r), what: r.what || '' }) };
  function draw() {
    if (signal.aborted) return; chips(); if (!records) { list.replaceChildren(el('div', 'empty-hint', no ? t('What they say to each other could not be read just now.') : t('Loading…'))); return; }
    const out = [], mine = records.filter((r) => between(r, who)); let head = null, day = null; const was = pinned;
    for (const r of mine) {
      const d = new Date(r.at).toDateString(); if (d !== day) { day = d; head = null; out.push(el('div', 'chat-said-day', dateOf(r.at, { words: true }))); }
      if (r.kind === 'event') { head = null; const x = el('div', 'among-event'); x.append(el('span', 'chat-said-at', clockOf(r.at)), el('span', '', (EVENTS[r.event] || (() => ''))(r))); out.push(x); continue; }
      const to = r.all ? t('Whole team') : r.room || r.to.map((k) => nm(k, r)).join(t(', ')), h = `${r.from} ${to}`; if (h !== head) { head = h; const b = el('div', 'among-head'); b.append(iconEl(r.from), el('b', '', nm(r.from, r)), el('span', 'among-arrow', '→'), ...(!r.all && !r.room && r.to.length === 1 ? [iconEl(r.to[0])] : []), el('span', 'among-to', to)); out.push(b); } out.push(said(r));
    }
    if (!mine.length) out.push(el('div', 'empty-hint', who.length ? t('Nothing was said between them yet.') : t('They have not said anything to each other yet.'))); list.replaceChildren(...out); if (was) list.scrollTop = list.scrollHeight;
  }
  list.addEventListener('scroll', () => { pinned = list.scrollHeight - list.scrollTop - list.clientHeight <= AT_END; if (list.scrollTop < 200 && more && records.length) read(records[0].at); }, { passive: true });
  // a new word among them: the hub says that a group changed, and the newest page is asked for once, now or as this room comes on show
  let late = false, timer = null; const again = () => { if (!root.clientHeight) { late = true; return; } late = false; clearTimeout(timer); timer = setTimeout(() => read(), 400); };
  const hear = (m) => { const mine = m.type === 'channel-groups-updated' ? (m.cleared || []).filter((c) => c && c.record) : []; for (const c of mine) gone.add(c.record.id); if (mine.length && records) { records = records.map(kept); draw(); }
    if (records && m.type === 'channel-groups-updated' && m.changed && m.changed.length) again(); }; app.ws.onGlobal(hear); signal.addEventListener('abort', () => { clearTimeout(timer); app.ws.offGlobal(hear); }); read();
  let led = ''; const answered = () => { const a = (app.sidebar?._tasks || []).find((x) => x.id === team)?.led?.asks, sig = JSON.stringify((a && a.last) || {}); if (sig === led) return; const first = led === ''; led = sig; if (!first && records) again(); }; answered(); const unhear = app.sidebar?.hearList?.(answered); if (unhear) signal.addEventListener('abort', unhear);   // (no message of a group says that a lead answered a program)
  return { el: root, draw() { if (late) again(); draw(); }, only(keys) { who = keys; pinned = true; draw(); list.scrollTop = list.scrollHeight; }, end() { list.scrollTop = list.scrollHeight; pinned = true; } };
}
