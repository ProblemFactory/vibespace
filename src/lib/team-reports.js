// WHAT ONE OF A TEAM REPORTED TO THE PERSON ALONE, OVER ITS CHAT (row B-5418; the owner's words of 2026-12-31). A report (`vibespace-team report user …`) is a line of that member's small group and no message of its chat, where it is a command among others: so the
// newest one stands here, one line high, over the talk it belongs to (./team-talk.js), and unfolds with those before it. One that is new to the person is unfolded as the room is opened. Every word of an agent's reaches the page as text.
import { fetchJson } from './utils.js';
import { t } from './i18n.js';
import { el, icon } from './channel-chrome.js';
import { stamp } from './channel-window.js';
import { isCleared, clearedText } from './record-clear-ui.js';
import { asksByItself, untilActed } from './late-focus.js';

const LIMIT = 20;   // reports read in one go
/** `box`: where it stands, `win`: whose window that is → { of(room | null) }: whose reports are shown now (./team-rooms.js, a room of one) */
export function reportsOver(app, box, { win, signal }) {
  let room = null, had = [], turn = 0, asked = '', open = false, sig = ''; const seen = new Map(), gone = new Map();   // `seen`: the room → the time of the newest report that was folded away by hand · `gone`: the records that a clear named, as they are now
  /** words that were cleared go out of what is shown, and an answer that was on its way when they went does not bring them back */
  const cleared = (list) => list.map((x) => gone.get(x.vendorId) || x), onCleared = (msg) => { if (msg.type !== 'channel-groups-updated' || !Array.isArray(msg.cleared)) return; const mine = msg.cleared.filter((c) => c && c.record && room && c.groupId === room.id); for (const c of mine) gone.set(c.vendorId, c.record); if (mine.length) { had = cleared(had); draw(); } };
  app.ws.onGlobal(onCleared); signal.addEventListener('abort', () => app.ws.offGlobal(onCleared));
  async function read(r, mark) {
    const mine = ++turn, itself = asksByItself(win), got = await fetchJson(`/api/channel-groups/${encodeURIComponent(r.id)}/messages?reports=1&limit=${LIMIT}`, { byItself: itself, signal: itself ? untilActed(win) : undefined }); if (signal.aborted || mine !== turn) return;
    if (!got || !got.ok) { asked = ''; return; }   // (asked again as the list moves; the room's row has the words of the newest one meanwhile)
    asked = mark; had = cleared(got.records.filter((x) => !(x.raw && x.raw.kind && x.raw.kind !== 'message'))).reverse(); draw();
  }
  const files = (rec) => { const raw = rec.raw || {}, list = Array.isArray(raw.filePaths) ? raw.filePaths : []; if (!list.length) return null; const at = el('div', 'chanmsg-atts'); for (const f of list) { const b = el('button', 'chanmsg-att'); b.type = 'button'; b.title = f; b.appendChild(el('span', 'chanmsg-att-name', f.split('/').pop())); b.onclick = () => app.openFile(f, f.split('/').pop(), { host: raw.host || undefined, attended: true }); at.appendChild(b); } return at; };
  function draw() {
    const now = JSON.stringify([room && room.id, open, had.map((x) => [x.id, x.at, isCleared(x)])]); if (now === sig) return; sig = now; box.hidden = !room || !had.length; if (box.hidden) return void box.replaceChildren();
    const first = had[0], words = (x) => (isCleared(x) ? clearedText() : x.text || ''), head = el('button', 'team-t-toldhead'); head.type = 'button'; head.setAttribute('aria-expanded', String(open)); head.append(icon('chevronRight', 11), el('b', '', t('Reported to you')), el('span', 'team-t-said', stamp(first.at)), el('span', 'team-t-toldline', open ? '' : words(first).split('\n')[0]));
    head.onclick = () => { open = !open; if (!open) seen.set(room.id, first.at); draw(); }; const list = el('div', 'team-t-toldlist'); if (open) for (const [i, x] of had.entries()) { const row = el('div', 'team-t-toldrow'); if (i) row.appendChild(el('span', 'team-t-said', stamp(x.at))); row.appendChild(el('div', 'chanmsg-body', words(x))); const at = files(x); if (at) row.appendChild(at); list.appendChild(row); }
    box.replaceChildren(head, ...(open ? [list] : []));
  }
  return {
    of(r) {
      const other = (r && r.id) !== (room && room.id); if (other) { had = []; asked = ''; turn++; open = false; } room = r || null; if (!r || !r.group.lastText) return draw();
      if (r.news && (seen.get(r.id) || 0) < (Number(r.group.lastAt) || 0)) open = true; const mark = `${r.id} ${r.group.lastAt || 0} ${r.group.lastCleared ? 1 : 0}`; if (mark !== asked) { asked = mark; read(r, mark); } return draw();
    },
  };
}
