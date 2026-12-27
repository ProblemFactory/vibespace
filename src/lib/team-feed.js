// WHAT THE PAGE KNOWS OF THE TALKS OF ITS TEAMS (row B-5418; 主开发 r18284, lane bl-design): the hub's groups and the places where members report to the person alone, held ONCE for the lead's cards (./sidebar-team.js) and
// the talk windows (./team-talk.js). Asked for when the first of them wants it, then kept by the hub's own broadcast, and asked for again after the connection was down. No page without a team asks at all.
import { fetchJson } from './utils.js';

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
  return (app._teamFeed = { now: () => data, no: () => no, read, on(fn, signal = null) { heard.add(fn); signal?.addEventListener('abort', () => heard.delete(fn)); } });
}
