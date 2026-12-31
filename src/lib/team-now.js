// WHAT EACH OF A TEAM DOES NOW, FOR EVERY PLACE OF THE PAGE THAT SHOWS NO WORDS OF THEIRS (the owner, 2026-12-31: «多区分几种状态可能更好，比如在写，在工作，执行指令，待等等等»): the board, the team's page, its chart. The hub's one reading (src/server/team-said.js `doing`), the same the talk has at its foot, held once for a team.
// What the list itself knows (./team-model.js doesNow) stays the judge of whether one works, waits or rests; this only says WHICH work it is. Where the hub says nothing of one (a terminal, a chat that is not loaded), the list's word stands.
import { doesWords, longOf } from './chat-said.js';

const held = new Map(), LONG_MS = 60e3;   // from here on it is said how long
/** → { say(key, does): the word for one that works, '' where the list's own word stands · on(fn, signal): told at each change; asked of the hub while somebody listens } */
export function nowOfTeam(app, team) {
  const had = held.get(team); if (had) return had; const heard = new Set(); let states = {};
  const watch = (on) => app.ws.send({ type: 'team-said-watch', team, on, now: true });
  app.ws.onGlobal((m) => { if (m.type === 'talk-now' && m.team === team) { states = m.states || {}; for (const fn of [...heard]) fn(); } });
  app.ws.onStateChange?.((up) => { if (up && heard.size) watch(true); });   // (the hub's note of this page went with the socket)
  const it = {
    say(key, does) { const n = states[key]; if (does !== 'works' || !n || n.does === 'rests' || n.does === 'you') return ''; const ms = n.at ? Date.now() - n.at : 0; return [doesWords(n), ms >= LONG_MS ? longOf(ms) : ''].filter(Boolean).join(' · '); },
    on(fn, signal) { const first = !heard.size; heard.add(fn); if (first) watch(true); signal?.addEventListener('abort', () => { if (heard.delete(fn) && !heard.size) { states = {}; watch(false); } }); },
  };
  held.set(team, it); return it;
}
