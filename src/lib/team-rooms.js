// THE ROOMS OF A TEAM, WITHOUT THE PAGE (row B-5418; 主开发 r18284 / r18288 after the owner's picture, lane bl-design). PURE: no element, no word of a language. Which rooms the person sees for a team, in which order, what is new
// in them, and how the pages of a private talk that is read anew each time are joined to what stands on the screen. The groups are the hub's (GET /api/channel-groups `groups` and `alone`, and the same two in each `channel-groups-updated`).
const cidOf = (key) => String(key || '').slice(String(key || '').indexOf(':') + 1);
const at = (g) => Number(g.lastAt) || Number(g.createdAt) || 0;

/**
 * → { rooms, others }: those the person is in, and the groups its members made among themselves. A room: { id, kind: 'all' | 'one' | 'few' | 'pair', group, cid: the member of a private one, lead: it is the lead's, news, away: put away, out: the person is not in it }.
 * TWO MEMBERS' OWN TALK is a group of the team like a small one (`of`), and stands once, as a pair; also where one of the two has left since. One that is older than the team is told by who is in it.
 * THE ORDER STANDS STILL: the whole team, the lead, each member in the order of the team, then the small groups, the newest first. A private room is there for every member, whether something was said in it or not: the list costs no look into a chat, so it
 * cannot know. Of one that is archived it stays where it reported, for that alone is kept outside its chat.
 */
export function roomsOf({ groups = [], alone = [] } = {}, team) {
  const none = { rooms: [], others: [] }; if (!team || !team.led) return none;
  const lead = cidOf(team.led.lead), order = [lead, ...(team.led.members || []).map((m) => cidOf(m.key))], here = new Set(order.filter(Boolean)), rank = (cid) => { const i = order.indexOf(cid); return i < 0 ? order.length : i; };
  const row = (g, kind, more) => ({ id: g.id, kind, group: g, news: Number(g.unread) || 0, away: !!g.archivedAt, out: false, cid: null, lead: false, ...more });
  const all = groups.filter((g) => g && g.team === team.id).map((g) => row(g, 'all')).slice(0, 1);
  const ones = alone.filter((g) => g && g.alone === team.id && g.members && g.members[0]).map((g) => row(g, 'one', { cid: g.members[0].member, lead: g.members[0].member === lead })).filter((r) => !r.away || r.group.lastText).sort((a, b) => a.away - b.away || rank(a.cid) - rank(b.cid) || at(b.group) - at(a.group));
  const two = (g) => Array.isArray(g.pair), few = groups.filter((g) => g && !g.team && !two(g) && g.of === team.id).map((g) => row(g, 'few', { out: g.person === false })).sort((a, b) => at(b.group) - at(a.group));
  const pairs = groups.filter((g) => g && two(g) && g.members.length > 1 && (g.of === team.id || g.members.every((m) => here.has(m.member)))).map((g) => row(g, 'pair', { out: true })).sort((a, b) => at(b.group) - at(a.group));
  return { rooms: [...all, ...ones, ...few.filter((r) => !r.out && !r.away)], others: [...few.filter((r) => r.out || r.away), ...pairs] };
}
/**
 * WHAT SOMEBODY TYPED IN A ROOM AND DID NOT SEND OUTLIVES THE ROOM. A member that leaves without ever having reported takes its room off the list; `held`: the rooms, as they last stood, in which something is typed. One of them that is gone
 * from the list stays in it, put away, until it is sent or taken out
 */
export function withTyped(list, held) {
  const gone = held.filter((r) => r && ![...list.rooms, ...list.others].some((x) => x.id === r.id)).map((r) => ({ ...r, away: true, news: 0 })); if (!gone.length) return list;
  const mine = (r) => r.kind === 'one' || r.kind === 'all'; return { rooms: [...list.rooms, ...gone.filter(mine)], others: [...gone.filter((r) => !mine(r)), ...list.others] };
}
/** …how many lines are new to the person over all of them: what stands on the lead's card. A group the person is not in reminds nobody */
export const newsOf = ({ rooms }) => rooms.reduce((n, r) => n + (r.away ? 0 : r.news), 0);
/** THE TALK WITH ONE MEMBER IS ONE TALK, WHEREVER IT IS READ. `cids`: the ids of the chat that the person is at now → the rooms of those talks whose answer is new still, by their ids (what the member reported stands in the room alone) */
export const answeredIn = ({ alone = [] } = {}, cids) => alone.filter((g) => g && g.answered && !g.archivedAt && (g.members || []).some((m) => cids.includes(m.member))).map((g) => g.id);
/** the room asked for, by its id, its member's conversation or 'all' → a room | null */
export const roomBy = ({ rooms, others }, want) => { const list = [...rooms, ...others], w = String(want || ''); return list.find((r) => r.id === w) || (w === 'all' ? list.find((r) => r.kind === 'all') : list.find((r) => r.kind === 'one' && r.cid === cidOf(w))) || null; };
/**
 * THE TALK WITH ONE OF A TEAM WHERE THERE IS NO SUCH ROOM (主开发 r18931). Of a chat that was cleared the room went along with its window, and a team that is put away has none for whoever never reported. No other room takes its place: what a person writes to one, all of
 * them would read. `data`: the groups as the page read them, null: not yet; `want`: whom a press asked for → the key of that one, whose own chat is to be opened, or null: the room is there, or nobody of the team was asked for
 */
export function chatInstead(data, team, want) {
  if (!data || !team || !team.led || roomBy(roomsOf(data, team), want)) return null; const cid = cidOf(want);
  return (cid && [team.led.lead, ...(team.led.members || []).map((m) => m.key), ...(team.sessions || [])].find((k) => k && cidOf(k) === cid)) || null;
}

/**
 * A PRIVATE TALK IS READ ANEW, AND WHAT STOOD ON THE SCREEN ABOVE THE NEW PAGE STAYS. `had`: { records, more, next } as it stood, `page`: the newest page as the hub gave it. What the page holds down to its floor (`next`) is the page's; what is
 * older is as it was, for nobody changes it. Where so much was said meanwhile that the two do not meet, the older lines go: a hole would look as if nothing lay between
 */
export function joined(had, page) {
  const floor = page.more && page.next ? page.next : -Infinity, last = had && had.records.length ? had.records[had.records.length - 1].at : -Infinity;
  if (!had || floor === -Infinity || last < floor) return { records: page.records, more: !!page.more, next: page.next || null };
  return { records: [...had.records.filter((r) => r.at < floor), ...page.records], more: had.more, next: had.next };
}
/** …and an older page above it */
export const above = (had, page) => { const top = had.records.length ? had.records[0].at : Infinity; return { records: [...page.records.filter((r) => r.at < top), ...had.records], more: !!page.more, next: page.next || null }; };
/** words that were cleared (`gone`: the record's id → the record as it is now) go out of what is shown, and a page that was on its way when they went does not bring them back */
export const withCleared = (page, gone) => (gone.size ? { ...page, records: page.records.map((r) => gone.get(r.vendorId) || r) } : page);
/** what the person wrote here a moment ago and no page has yet: each stands below until a page brings a line of the person's with the same words from that moment on. `slack`: how far two clocks may lie apart */
export function waiting(sent, records, { slack = 60e3 } = {}) {
  const mine = records.filter((r) => r.raw && r.raw.chat && !r.raw.words), used = new Set();
  return sent.filter((s) => { const hit = mine.find((r) => !used.has(r) && r.at >= s.at - slack && r.text.trim().startsWith(s.text.slice(0, 200).trim())); if (hit) used.add(hit); return !hit; });
}
/** WHOM A LINE CALLS, as the box says it before it is sent. `w`: what the hub would wake for it (./channel-groups-view.js wakePreview); a member that is set to hear every message (a small group may have one) is called by each, named or not
 * → { how: 'named' | 'all' | 'taker' | 'nobody', names, off: whoever of them is stopped, and starts with the line, terminal: whoever runs in a terminal, whose last words nobody brings here } */
export function callsFor(group, w) {
  const all = group.members || [], named = w.filter((x) => x.why === 'mention').map((x) => all.find((m) => m.member === x.member)).filter(Boolean), takes = named.length ? null : all.find((m) => m.member === group.taker), first = takes ? [takes] : named, who = [...first, ...all.filter((m) => m.notify === 'always' && !first.includes(m))];
  return { how: !who.length ? 'nobody' : who.length === all.length && all.length > 1 ? 'all' : takes && who.length === 1 ? 'taker' : 'named', names: who.map((m) => m.name), off: who.filter((m) => !m.live).map((m) => m.name), terminal: who.filter((m) => m.terminal).map((m) => m.name) };
}
/** WHO IS WRITING NOW in it: whoever it waits for (`asked`, not ended), and in a private room its one member, whose turn runs. `runs(cid)`: does its turn run → their names */
export const writing = (room, runs) => (room.group.members || []).filter((m) => (room.kind === 'one' || (m.asked || []).some((q) => q.took && !q.end)) && runs(m.member)).map((m) => m.name);

/** AS WHAT A PRIVATE ROOM STANDS: where that changes the page reads it anew. Its chat goes on under another id, or its window as another conversation after a clear: another stand, with not one line new in it */
export const standOf = (r, state, runs) => JSON.stringify([state, runs, r && [r.group.lastAt, r.group.members[0]?.member || null, r.away]]);
