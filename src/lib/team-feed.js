// WHAT THE PAGE KNOWS OF THE TALKS OF ITS TEAMS (row B-5418; 主开发 r18284, lane bl-design): the hub's groups and the places where members report to the person alone, held ONCE for the lead's cards (./sidebar-team.js) and
// the talk windows (./team-talk.js). Asked for when the first of them wants it, then kept by the hub's own broadcast, and asked for again after the connection was down. No page without a team asks at all.
// AN ANSWER SEEN IN A MEMBER'S OWN CHAT IS SEEN IN ITS ROOM: a press, a key or the wheel in that chat is a look at it, and the hub tells every other page. What a page draws by itself is none, nor is anything the person does beside it.
import { fetchJson } from './utils.js';
import { liveIdOf } from '../task-membership.js';
import { answeredIn } from './team-rooms.js';

/** → { now(): { groups, alone } | null: not read yet, no(): what the hub answered instead, read(), on(fn, signal) } */
export function teamFeed(app) {
  if (app._teamFeed) return app._teamFeed;
  const heard = new Set(); let data = null, no = null, turn = 0;
  const tell = () => { for (const fn of [...heard]) fn(); };
  async function read() {
    const mine = ++turn, r = await fetchJson('/api/channel-groups'); if (mine !== turn) return;   // (a broadcast came meanwhile: it is newer)
    if (r && Array.isArray(r.groups)) { data = { groups: r.groups, alone: r.alone || [] }; no = null; } else no = r || {}; tell();
  }
  app.ws.onGlobal((msg) => { if (msg.type !== 'channel-groups-updated' || !Array.isArray(msg.groups)) return; turn++; no = null; data = { groups: msg.groups, alone: msg.alone || (data ? data.alone : []) }; tell(); });
  app.ws.onStateChange?.((up) => { if (up) read(); }); read();
  const telling = new Set(), look = (e) => {
    if (!data || !data.alone.some((g) => g.answered)) return; let cids = [];
    for (const [wid, view] of app.sessions || []) { const w = app.wm.windows.get(wid); if (!view?.sessionId || !w?.content?.contains(e.target)) continue; const s = (app.sidebar?._allSessions || []).find((x) => liveIdOf(x) === view.sessionId), key = s ? String(app.sidebar._memberKey(s) || '') : ''; cids = [key.slice(key.indexOf(':') + 1), w._openSpec?.backendSessionId].filter(Boolean); break; }
    for (const id of answeredIn(data, cids)) if (!telling.has(id)) { telling.add(id); fetchJson(`/api/channel-groups/${encodeURIComponent(id)}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat: true }) }).finally(() => telling.delete(id)); }
  };
  if (typeof document !== 'undefined') for (const what of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(what, look, { capture: true, passive: true });
  return (app._teamFeed = { now: () => data, no: () => no, read, on(fn, signal = null) { heard.add(fn); signal?.addEventListener('abort', () => heard.delete(fn)); } });
}
