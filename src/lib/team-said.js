// WHAT WAS SAID IN A TEAM, ON THIS PAGE (the owner, 2026-12-31): the turns of each of its conversations, as the hub tells them (PURE ../talk-said.js: what the person typed, the last words that answer it, never what was done), held once for a team and drawn in each place that shows them:
// «You and the team» has the words of everybody with the person, a member's row the same words of that one alone. Read a page at a time, then kept by the hub's word at each change of a turn (`talk-said`). No card of what was done comes here, so a talk of days stays small.
import { fetchJson } from './utils.js';
import { clearedText } from './record-clear-ui.js';
import { asksByItself, owe } from './late-focus.js';
import { twinOf, joined, inFile } from '../talk-said.js';

const held = new Map();   // the team → its store: whoever draws it last lets it go
const PAGE = 60, FILLS = 8, AWAY = 12;

/** → { now(key): { turns, now, works, asks, more, posts?, unread?: why not all of it could be read } | null: not read yet, all(): every key that was read, sends(): what went to several, failed(), above(key, { press }): a page of older ones, want(key): it is asked for now, before(): more of whoever is archived, again(keys): …once more, at a press, on(fn, signal, win) }
 *  WHOSE ASK IT IS (row B-0577): a part may lie on a paired machine, whose Hub automation list says who may look there. The window says it (`win`, ./late-focus.js): one that a layout laid again and nobody touched asks by itself, also as the connection comes back; what a machine did not let it see is asked for again at the person's first act there */
export function saidOf(app, team) {
  const had = held.get(team); if (had) return had; const parts = new Map(), heard = new Set(), wins = new Set(), out = new Map(); let asked = null, failed = null, sends = [], away = [], batch = null;   // (`away`: whoever is archived and was not read yet. A team that opened a hundred helpers in a month reads a hundred files otherwise, as often as a page is loaded)
  const tell = (key) => { for (const fn of [...heard]) fn(key); }, itself = () => wins.size > 0 && [...wins].every((w) => asksByItself(w));
  /** THE ONE ASK. Behind it, where it went by itself and a machine said that it was not to be looked at: that part is owed */
  const ask = async (q) => {
    const byItself = itself(), r = await fetchJson(`/api/teams/${encodeURIComponent(team)}/said?${new URLSearchParams(q)}`, { byItself }); if (byItself && r && Array.isArray(r.parts) && r.parts.some((x) => x.unread === 'not-looked')) for (const w of wins) owe(w, 'said', () => store.again([...parts].filter(([, p]) => p.unread === 'not-looked').map(([k]) => k))); return r;
  };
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
  /** HOW FAR BACK A PART IS WHOLE is the last page's own word (`next`), and not the oldest turn that is held. The page may have heard nothing for a while (its connection was down, or nobody showed this team), and the newest turns then lie beside older ones with a hole between: whoever looks there has the hole filled from `next` on, and what was held stays where it was */
  const take = (x, { page = false } = {}) => { if (x.room) for (const [k, q] of parts) if (k !== x.key && q.room === x.room) parts.delete(k); const p = parts.get(x.key) || { turns: [] }, other = !page && !!x.src && !!p.src && x.src !== p.src; p.src = x.src || (page ? null : p.src); parts.set(x.key, p); Object.assign(p, { now: x.now, works: !!x.works, asks: x.asks || [], ...(page ? { room: x.room } : {}), ...(page ? { more: !!x.more, next: x.next || null, unread: x.unread || null } : {}) }); if (x.turns) lay(p, x.key, x.turns, { page, list: !!x.src }); posts(p, x); if (other || x.anew) again(x.key); };   // (`other`: the turns that are held here have other names now; the room is one member's for good: after a clear its conversation goes on under another name, and its page has what was said before as well)
  /** one of them, read by itself. What could not be read is no «nothing was said»: why is kept (`unread`) */
  const one = (key, q = {}) => out.get(key) || out.set(key, ask({ key, limit: PAGE, ...q }).then((r) => { const x = r && r.parts && r.parts[0]; if (x) take(x, { page: true }); else parts.set(key, { works: false, now: null, asks: [], more: false, turns: [], ...parts.get(key), unread: r && r.code === 'no_member' ? 'no-file' : 'unreadable' }); tell(key); }).finally(() => out.delete(key))).get(key);
  const each = (l) => Promise.all([1, 2].map(async () => { while (l.length && heard.size) await one(l.shift()); }));
  /** all of them: whoever runs here at once, each of the others by itself, for its file is looked at */
  let twice = false; const read = () => { if (asked) twice = true; return (asked = asked || (async () => {   // (`twice`: the connection was down and is back while a read was under way, whose answers may be older than what was missed: it is read once more)
    const r = await ask({ limit: PAGE }); if (!r || !Array.isArray(r.parts)) { failed = r || {}; return tell(null); } failed = null; sends = r.sends || []; for (const x of r.parts) take(x, { page: true }); tell(null);
    away = (r.away || []).filter((k) => !parts.has(k) || parts.get(k).unread); await each([...(r.rest || []), ...away.splice(0, AWAY)]);
  })().finally(() => { asked = null; if (twice && heard.size) { twice = false; return read(); } twice = false; if (away.length) tell(null); })); };
  const watch = (on) => app.ws.send({ type: 'team-said-watch', team, on });
  /** …what one of them told the person by itself is a line of its small group: the hub says that the group changed, and its newest page is asked for. So is the first page of one that came into the team after this page read it */
  const anew = new Set(); let timer = null; const again = (key) => { anew.add(key); if (!timer) timer = setTimeout(async () => { timer = null; for (const k of [...anew]) { anew.delete(k); const r = await ask({ key: k, limit: parts.has(k) ? 10 : PAGE }), x = r && r.parts && r.parts[0], p = parts.get(k); if (x) { take(p ? { ...x, more: p.more, next: p.next, unread: x.unread || p.unread } : x, { page: true }); tell(k); } } }, 300); };
  app.ws.onGlobal((m) => { if (m.type === 'channel-groups-updated') { const mine = (m.cleared || []).filter((c) => c && c.record); for (const c of mine) gone.add(`r:${c.record.id}`); if (mine.length) { for (const p of parts.values()) { p.turns = p.turns.map(kept); posts(p, { teamRoom: p.teamRoom, posts: p.posts }); } tell(null); } if (heard.size) for (const [key, p] of parts) if ((p.room && (m.changed || []).includes(p.room)) || (p.teamRoom && (m.changed || []).includes(p.teamRoom))) again(key); return; } if (m.team !== team) return; if (m.type === 'talk-sends') { sends = m.sends || []; tell(null); } else if (m.type === 'talk-said') { if (parts.has(m.key) && m.turns) { take(m); tell(m.key); } else again(m.key); } });   // (with no turns: one of them is to be asked for anew)
  app.ws.onStateChange?.((up) => { if (up && heard.size) { watch(true); read(); } });   // (the hub's note of this page went with the socket)
  const store = {
    now: (key) => parts.get(key) || null, all: () => [...parts.keys()], sends: () => sends, failed: () => failed, read,
    /** where a picture of the person's is read from: the chat it was sent in */
    pictureOf: (key, line, n) => (line.pics && line.pics[n]) || `/api/teams/${encodeURIComponent(team)}/picture?${new URLSearchParams({ key, n: String(n), ...(line.card ? { card: line.card } : { line: String(line.line) }), ...(itself() ? {} : { press: '1' }) })}`,
    /** a page of older ones. `press`: the person reads back. Else the talk fills what stands in sight by itself, and no further than some pages: what is missing then is said (./chat-said.js) */
    async above(key, { press = true, again: once = false } = {}) {
      const p = parts.get(key), before = p && (p.next || (p.turns[0] || {}).at); if (!p || !p.more || p.reading || !before || (p.unread && !once)) return; if (press) p.filled = 0; else if ((p.filled || 0) >= FILLS) return; else p.filled = (p.filled || 0) + 1;
      p.reading = true; const r = await ask({ key, before, limit: PAGE, ...(press && !itself() ? { press: 1 } : {}) }); p.reading = false; const x = r && r.parts && r.parts[0]; if (!x) return; if ((p.next || (p.turns[0] || {}).at) !== before) return tell(key); lay(p, key, x.turns, { page: true, before }); p.next = x.next || null; p.more = x.unread ? x.unread !== 'no-file' : !!x.more && (p.next || (p.turns[0] || { at: before }).at) < before; p.unread = x.unread || null; posts(p, x); tell(key);   // (the connection came back meanwhile, and the part is whole from another place on than the one it was asked from: laid there it would hide a hole. Who looks asks anew. A page that came no further back is the last one; and one that could not be read is no beginning: it is asked for again at a press)
    },
    want: (key) => (parts.has(key) ? undefined : one(key)),
    /** the top of the talk is in sight: the next of those that are archived, one batch at a time. Whoever draws hears when it is home, and asks again where the top is in sight still: a batch in which nobody ever wrote to the person moves nothing */
    before: () => { if (batch || asked) return; away = away.filter((k) => !parts.has(k)); if (away.length) batch = each(away.splice(0, AWAY)).finally(() => { batch = null; tell(null); }); },
    again: (keys) => (failed ? read() : Promise.all(keys.map((k) => { const p = parts.get(k); return p && p.more && (!p.unread || p.turns.length) ? store.above(k, { again: true }) : one(k, { press: 1 }); }))),
    /** is more of it on its way? */
    reading: (key) => out.has(key) || !!parts.get(key)?.reading, filled: (key) => (parts.get(key)?.filled || 0) >= FILLS,
    on(fn, signal, win = null) { const first = !heard.size; heard.add(fn); if (win) wins.add(win); if (first) { watch(true); read(); } signal?.addEventListener('abort', () => { heard.delete(fn); if (win) wins.delete(win); if (!heard.size) watch(false); }); },
  };
  held.set(team, store); return store;
}
/** the person's words, to whoever they name → { ok, sent, not } | the hub's refusal */
export const sayTo = (team, { to, named, text, pictures }) => fetchJson(`/api/teams/${encodeURIComponent(team)}/say`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to, named, text, pictures }) });
