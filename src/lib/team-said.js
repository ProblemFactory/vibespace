// WHAT WAS SAID IN A TEAM, ON THIS PAGE (the owner, 2026-12-31): the turns of each of its conversations, as the hub tells them (PURE ../talk-said.js: what the person typed, the last words that answer it, never what was done), held once for a team and drawn in each place that shows them:
// «Me and the team» has the words of everybody with the person, a member's row the same words of that one alone. Read a page at a time, then kept by the hub's word at each change of a turn (`talk-said`). No card of what was done comes here, so a talk of days stays small.
import { fetchJson } from './utils.js';
import { clearedText } from './record-clear-ui.js';
import { twinOf, joined, inFile } from '../talk-said.js';

const held = new Map();   // the team → its store: whoever draws it last lets it go
const PAGE = 60;

/** → { now(key): { turns, now, works, asks, more, posts?, unread? } | null: not read yet, all(): every key that was read, sends(): what went to several, failed(), older(key), on(fn, signal) } */
export function saidOf(app, team) {
  const had = held.get(team); if (had) return had; const parts = new Map(), heard = new Set(), url = `/api/teams/${encodeURIComponent(team)}/said`; let asked = null, failed = null, sends = [];
  const tell = (key) => { for (const fn of [...heard]) fn(key); };
  /** A RECORD THAT A CLEAR NAMED is shown as cleared, also by an answer that was on its way when it went: `gone` keeps their ids */
  const gone = new Set(), kept = (t) => (gone.has(t.id) || t.cleared ? { ...t, cleared: true, hands: undefined, said: { ...t.said, text: clearedText() } } : t);
  /** ONE TURN STANDS ONCE, whatever name it goes under. A chat is read from its list, where a turn bears the name of its card, or from its file, where it bears its line (`l…`), and which of them it is changes while the page is open: it is loaded, let go of, begun anew with the hub. So a page of turns takes the place of all that is held for the time it covers
   *  (`page`: up to its last turn, up to `before` where an older one was asked for), and one turn, wherever it comes from, takes the place of the one that says the same at the same time under a name of the other source. A word that waits is held as long as it is told, and by a page out of a file, which knows of none (`list`: the hub has that chat's list), till it stands there. What only the file has of a turn stays with it (`joined`) */
  const lay = (p, key, turns, { page = false, before = null, list = true } = {}) => {
    const was = new Map(p.turns.map((t) => [t.id, t])), next = turns.map((x) => { const h = was.get(x.id); return h && h.seen > x.seen ? h : kept({ ...x, who: key }); }), ids = new Set(next.map((t) => t.id)), lo = next.length ? next[0].at : Infinity, hi = before || (next.length ? next[next.length - 1].at + 1 : 0);
    let held = p.turns.filter((t) => !ids.has(t.id) && !(t.apart && !before && list) && !(page && !(t.apart && !list) && t.at >= lo && t.at < hi)); const stand = [];
    for (const t of next) { const twin = was.has(t.id) ? null : twinOf(held.filter((h) => page || inFile(h) !== inFile(t)), t); if (twin) held = held.filter((h) => h !== twin); stand.push(joined(twin, t)); }
    p.turns = [...held, ...stand].sort((a, b) => a.at - b.at);
  };
  /** …and what stands in the room of the whole team between them and the person: the lead's part has it */
  const posts = (p, x) => { if (!x.posts) return; p.teamRoom = x.teamRoom; p.posts = [...new Map([...(p.posts || []), ...x.posts].map((y) => [y.id, gone.has(`r:${y.id}`) || y.cleared ? { ...y, text: clearedText() } : y])).values()]; };
  const take = (x, { page = false } = {}) => { const p = parts.get(x.key) || { turns: [] }, other = !page && !!x.src && !!p.src && x.src !== p.src; p.src = x.src || (page ? null : p.src); parts.set(x.key, p); Object.assign(p, { now: x.now, works: !!x.works, asks: x.asks || [], ...(page ? { room: x.room } : {}), ...(page ? { more: !!x.more, unread: x.unread || null } : {}) }); if (x.turns) lay(p, x.key, x.turns, { page, list: !!x.src }); posts(p, x); if (other || x.anew) again(x.key); };   // (`other`: the turns that are held here have other names now)
  /** all of them: whoever runs here at once, each of the others by itself, for its file is looked at */
  const read = () => (asked = asked || (async () => {
    const r = await fetchJson(`${url}?limit=${PAGE}`); if (!r || !Array.isArray(r.parts)) { failed = r || {}; return tell(null); } failed = null; sends = r.sends || []; for (const x of r.parts) take(x, { page: true }); tell(null);
    const rest = [...(r.rest || [])]; await Promise.all([1, 2].map(async () => { while (rest.length && heard.size) { const key = rest.shift(), one = await fetchJson(`${url}?key=${encodeURIComponent(key)}&limit=${PAGE}`), x = one && one.parts && one.parts[0]; if (x) { take(x, { page: true }); tell(key); } } }));
  })().finally(() => { asked = null; }));
  const watch = (on) => app.ws.send({ type: 'team-said-watch', team, on });
  /** …what one of them told the person by itself is a line of its small group: the hub says that the group changed, and its newest page is asked for. So is the first page of one that came into the team after this page read it */
  const anew = new Set(); let timer = null; const again = (key) => { anew.add(key); if (!timer) timer = setTimeout(async () => { timer = null; for (const k of [...anew]) { anew.delete(k); const r = await fetchJson(`${url}?key=${encodeURIComponent(k)}&limit=${parts.has(k) ? 10 : PAGE}`), x = r && r.parts && r.parts[0], p = parts.get(k); if (x) { take(p ? { ...x, more: p.more } : x, { page: true }); tell(k); } } }, 300); };
  app.ws.onGlobal((m) => { if (m.type === 'channel-groups-updated') { const mine = (m.cleared || []).filter((c) => c && c.record); for (const c of mine) gone.add(`r:${c.record.id}`); if (mine.length) { for (const p of parts.values()) { p.turns = p.turns.map(kept); posts(p, { teamRoom: p.teamRoom, posts: p.posts }); } tell(null); } if (heard.size) for (const [key, p] of parts) if ((p.room && (m.changed || []).includes(p.room)) || (p.teamRoom && (m.changed || []).includes(p.teamRoom))) again(key); return; } if (m.team !== team) return; if (m.type === 'talk-sends') { sends = m.sends || []; tell(null); } else if (m.type === 'talk-said') { if (parts.has(m.key)) { take(m); tell(m.key); } else again(m.key); } });
  app.ws.onStateChange?.((up) => { if (up && heard.size) { watch(true); read(); } });   // (the hub's note of this page went with the socket)
  const store = {
    now: (key) => parts.get(key) || null, all: () => [...parts.keys()], sends: () => sends, failed: () => failed, read,
    /** where a picture of the person's is read from: the chat it was sent in */
    pictureOf: (key, line, n) => (line.pics && line.pics[n]) || `/api/teams/${encodeURIComponent(team)}/picture?${new URLSearchParams({ key, n: String(n), ...(line.card ? { card: line.card } : { line: String(line.line) }) })}`,
    async older(key) { const p = parts.get(key); if (!p || !p.more || p.reading || !p.turns.length) return; p.reading = true; const before = p.turns[0].at, r = await fetchJson(`${url}?key=${encodeURIComponent(key)}&before=${before}&limit=${PAGE}&press=1`); p.reading = false; const x = r && r.parts && r.parts[0]; if (x) { p.more = !!x.more; lay(p, key, x.turns, { page: true, before }); posts(p, x); tell(key); } },
    on(fn, signal) { const first = !heard.size; heard.add(fn); if (first) { watch(true); read(); } signal?.addEventListener('abort', () => { heard.delete(fn); if (!heard.size) watch(false); }); },
  };
  held.set(team, store); return store;
}
/** the person's words, to whoever they name → { ok, sent, not } | the hub's refusal */
export const sayTo = (team, { to, named, text, pictures }) => fetchJson(`/api/teams/${encodeURIComponent(team)}/say`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to, named, text, pictures }) });
