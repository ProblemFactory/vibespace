'use strict';
/**
 * WHERE DOES THIS RIGHT COME FROM? (the owner, 2026-12-31: whoever leads a team, and the user, can soon see the source of each right of a member, back to who gave it and when.) ORCH: asks the doors, reads the book of decisions, and puts the two together.
 *   · THE DOOR IS ASKED FIRST, always: by which entries one has a thing (src/server/team-gives.js `lets`, over the doors' own lists), by which roads a conversation is of a Task Group (src/task-groups.js `wayInto`), in which mode it runs (its own record). The book says who and when, and never whether.
 *   · EACH ENTRY IS A ROAD: by name or for everyone, the line of that entry; a share, its line and then the same question for whoever shared it; whoever leads, its line, and who made it the lead; a Task Group, the line of the group's entry, and then how this one is of that group, each group above the last one a step.
 *   · A PERSON, the agent program and whoever is not known end a road. An agent and VibeSpace's own rules lead on to the rights that the line leans on (src/trail.js walk), at most twelve steps, none of them twice.
 *   · WHO GAVE IT IS WHO GAVE THAT VALUE: a line that only put one back (a write that failed, a later step that failed, a conversation opened again in the mode it had) is passed by (src/trail.js newest), and VibeSpace's own step behind a cleared chat leads on to whoever shared it.
 *   · WHAT ONE MAY NOT USE NOW: each entry that stands by the book and reached it once is a road, with the door's own reason: left out, kept from it by its team, its time is over, whoever shared it has it no more; of a Task Group, where the way to that group broke (src/trail.js wayTo). What was taken back is
 *     said only where no such entry stands. Where nothing fits: no line says why.
 *   · WHOM IS IT TOLD? The person's page may ask of everybody. An agent asks of itself, and of a member whose rights it may see (team-gives `mayAsk`). It reads «the user», never the device; a conversation outside of its team is «another conversation», a Task Group that it is not in «another Task Group», both with no name,
 *     and no key that holds such an id goes out. What moved, the settings and the reason of a step are told where it is about one whose rights it may see (`about`); of any other step who, when and whom. Everything passes the one belt toward an agent.
 *   · READ OFF THE HUB'S LOOP, one question at a time, the same one asked twice in one read; its bound is the book's (5 s), and then the answer is `not_ready`, never «nobody».
 */
const T = require('../trail.js'), { K, partsOf, safeKey } = T;
const W = require('../why-words.js');
const GM = require('../grant-model.js');
const RIGHTS = require('../team-rights.js');
const { YOU: TREE_YOU } = require('../team-tree.js');
const TR = require('../team-record.js'), TT = require('../trail-team.js'), LAB = require('../team-labels.js'), VAL = require('../team-values.js'), PAY = require('../team-pay.js'), { TO_NOBODY } = TR;
const { SAME } = require('./team-manage.js');
const { modeNotRead } = require('../resume-continuity.js');
const { conversationOf, sameConversation } = require('../task-membership.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
/** the whole of one answer: so many steps, and so many people asked about */
const DEPTH = T.DEPTH_MAX, ROADS_MAX = 40, NEAR_MAX = 6, ANSWERS_MAX = 10;
/** the store that a key is of: when the record began for it */
const STORE = { grant: 'grants', except: 'grants', block: 'grants', in: 'task-groups', out: 'task-groups', parent: 'task-groups', folder: 'task-groups', group: 'task-groups', ...Object.fromEntries(T.TEAM_HEADS.map((h) => [h, 'task-groups'])), 'folder-program': 'folders', 'hub-acts': 'machines', 'run-ask': 'machines' };
/** …VibeSpace's rules that only carry a place on: behind such a step stands who gave it, or that no line says so */
const CARRIES = ['clear', 'window-went-on'];
const FIRST = ['conversation', 'group', 'everyone', 'post', 'member'];
/** the doors that show a conversation nothing of what it has no right to: an agent hears of such a thing that there is none, where the book never had it on a list for it */
const HIDES = ['channel-reach', 'channel-api'];

/**
 * @param {object} o
 * @param {() => object} o.book      the book of decisions (src/server/trail.js): `ask`
 * @param {(key: string, o: object) => Promise<object>} o.factsOf   who a conversation is to the doors (src/server/may-use.js)
 * @param {(word: string, facts: object) => object} o.lets          by which entries it has a thing (src/server/team-gives.js)
 * @param {(ask: object, caller: object) => object} o.mayAsk        whose rights may whoever asks see (the same file)
 * @param {() => object} o.tasks      the Task Groups
 * @param {() => Iterable<[string, object]>} o.sessions
 * @param {(s: object, id: string) => string} o.keyOf               a live conversation's key, '' while it has none
 * @param {(key: string) => Promise<string|null|false>} o.lastMode  in which mode one that does not run ran last (null: not known; false: in a terminal, whose mode nobody hears)
 * @param {(key: string) => string|null} o.nameOf                   the name that the person gave it
 * @param {(text: string, max: number) => string} o.belt            toward an agent, one line
 * @param {(ms: number) => string} o.when                           a time, in the person's zone; `day`: its date alone
 */
function create({ book, factsOf, lets, mayAsk, tasks, sessions, keyOf, lastMode = async () => null, nameOf = () => null, belt = (t) => String(t), when, day, steps = null, yourModes = () => ({}) }) {
  /** what whoever a line names is called now: one id may have been two conversations', so it goes by the line */
  const nowIn = (a, line) => (id) => (line && a.now[`${id} ${line.n}`]) || id;
  // ── who is who ──
  const liveOf = (cid) => { for (const [id, s] of sessions()) { const k = keyOf(s, id); if (`webui:${id}` === cid || (k && conversationOf(k) === cid)) return { id, s, key: k || `webui:${id}` }; } return null; };
  const keyIn = (cid, T1) => { const hit = liveOf(cid); if (hit) return { key: hit.key, webuiId: hit.id }; const g = T1 && !tasks().isHeldUnread() ? groupAt(T1) : null, k = ((g && g.sessions) || []).find((x) => sameConversation(x, cid)); return k ? { key: k, webuiId: '' } : null; };
  const groupAt = (id) => { try { return tasks().get(id) || null; } catch { return null; } };   // (the store throws for one that is not there)
  const nameNow = (cid) => { const hit = liveOf(cid); return (hit && hit.s.name) || nameOf(hit ? hit.key : cid) || null; };
  /** whom `who` knows: { agent, me, here: the conversations of its team, groups: those it is in or under, may(id): may it see that one's rights }. The person: everybody. `left`: the Task Groups that the one asked about was of and is no more, by the book: an agent is told that, and no name. `before`: the id that a conversation had before its chat was cleared → its id now: who may see the one may see the other */
  function viewer(who) {
    const before = new Map(), is = (cid) => before.get(cid) || cid, sees = (cid) => !who.agent || is(cid) === who.me || who.here.has(is(cid)), line = (t, max) => belt(String(t), max), left = new Set();
    const call = (cid, name = null) => { if (who.agent && cid && cid === who.me) return 'you'; if (!cid || !sees(cid)) return 'another conversation'; if (before.has(cid)) return `the conversation before ${who.agent && is(cid) === who.me ? 'it' : call(is(cid))}`; const n = nameNow(cid) || name; return n ? `"${line(n, 80)}"` : line(cid, 80); };
    const group = (id) => { if (who.agent && !who.groups.has(id)) return left.has(id) ? 'that Task Group' : 'another Task Group'; const tk = tasks(), n = tk && typeof tk.lineageNameOf === 'function' ? tk.lineageNameOf(id) : null; return n ? `"${line(n, 120)}"` : who.agent ? 'another Task Group' : id; };
    /** may it be handed this key as it stands: only where it knows each one that stands in it */
    const keys = (k) => { if (!who.agent) return true; const p = partsOf(k); if (!T.idsIn(k).every(sees)) return false; if (['in', 'out', 'parent', 'folder', 'group', ...T.TEAM_HEADS].includes(p.head)) return who.groups.has(p.a) && (p.head !== 'parent' || who.groups.has(p.rest)); const w = p.who ? W.whomOf(p.who) : null; return !w || !['group', 'post', 'member'].includes(w.kind) || who.groups.has(w.kind === 'group' ? w.id : w.team); };
    /** …and what was set there: of the one it asks about, or of one whose rights it may see; of everyone, and of a Task Group that it is in. `on`: what each one is called by now */
    const about = (k, on = (id) => id) => { if (!who.agent) return true; const p = partsOf(k), w = p.who ? W.whomOf(p.who) : null, ids = w ? (w.kind === 'conversation' || w.kind === 'member' ? [w.id] : []) : T.idsIn(k); return ids.length ? ids.map((id) => is(on(id))).every((id) => id === who.me || who.may(id)) : w ? w.kind === 'everyone' || (w.kind === 'group' && who.groups.has(w.id)) : keys(k); };
    return { ...who, left, before, sees, call, group, keys, about, belt: line, tells: (l) => l.by.kind !== 'agent' || sees(l.by.id) };
  }

  // ── the roads ──
  const theGroup = (V, id) => W.theGroup(V.group, id), idOf = (F) => F.cid || `webui:${F.webuiId}`, are = (me) => (me === 'you' ? 'are' : 'is');
  /** how one is of the Task Group G → roads: [{ k } | { none } | { head }] */
  function intoGroup(F, G, V, depth, me) {
    const ways = tasks().wayInto(F.place, G); if (ways === null) return null;
    return ways.map((w) => { const own = V.group(w.group), at = w.by === 'folder' ? `${me} ${me === 'you' ? 'are' : 'is'} in ${own} by the folder ${V.groups && V.agent && !V.groups.has(w.group) ? 'it works in' : V.belt(partsOf(w.key || '').rest || 'it works in', 300)}` : null;
      return [...(at ? [{ depth, head: at }] : []), w.key ? { depth, k: w.key } : { depth, none: 'start' }, ...w.up.map((k) => ({ depth, k })), ...[...new Set([w.group, G])].map((g) => ({ depth, k: K.group(g), back: true }))]; });
  }
  /** by which entries it has the thing → roads, each a list of steps; a key stands there as `k`, its lines come from the book */
  async function toThing(F, word, V, depth, on) {
    const l = lets(word, F); if (!l.ok || l.own || !l.hits.length) return { l, roads: [] };
    const me = V.call(idOf(F)), its = [...l.hits].map((h) => ({ h, at: GM.placeOf(h.entry) })).sort((a, b) => FIRST.indexOf(a.at.kind) - FIRST.indexOf(b.at.kind)).slice(0, ROADS_MAX), roads = [], seen = new Set();
    for (const { h, at } of its) {
      const k = K.hit(h); if (seen.has(k)) continue; seen.add(k); const step = { depth, k, ...(String(h.row.resource) !== l.x.id && l.x.door !== 'automation-key-use' ? { part: String(h.row.resource) } : {}) };
      if (at.kind === 'post') { roads.push([step, { depth: depth + 1, k: K.lead(at.team, TT.mid(F.key)) }]); continue; }
      if (at.kind === 'group') {
        const ways = intoGroup(F, at.id, V, depth + 1, me), head = { depth, head: `${me} ${me === 'you' ? 'have' : 'has'} it by ${theGroup(V, at.id)}:` };
        roads.push([head, { ...step, depth: depth + 1, named: true }, ...(ways === null ? [{ depth: depth + 1, none: 'line' }] : ways.flat())]); continue;
      }
      if (at.kind !== 'member') { roads.push([step]); continue; }
      const road = [{ ...step, own: true }], from = conversationOf(at.from), who = `${from} ${l.x.door}:${l.x.id}`;
      if (on.includes(who)) road.push({ depth: depth + 1, none: 'circle' }); else if (depth + 1 >= DEPTH) road.push({ depth: depth + 1, none: 'too-deep' });
      else {
        const hit = keyIn(from, at.team), f = hit ? await factsOf(hit.key, { webuiId: hit.webuiId }) : null, up = f && f.ok ? await toThing(f.facts, `${l.x.door}:${l.x.id}`, V, depth + 1, [...on, who]) : null;
        if (up && up.roads.length) road.push(...up.roads.flat()); else road.push({ depth: depth + 1, none: up && up.l.own ? 'line' : 'giver' });
      }
      roads.push(road);
    }
    return { l, roads };
  }
  // ── the book, and the two put together ──
  /** roads with keys → roads with their lines. A road that leans on the doors (`own`: a share) goes as far as whoever acted there, behind VibeSpace's own steps, for the doors lead on from that one; any other goes as far as the book leads. `door`: of which thing the answer is */
  function laid(roads, a, V, subject = '', door = '') {
    /** a label of a team, as it is called now (src/team-labels.js): told where that team's title is, for it says as much */
    const titled = (T) => !V.agent || V.groups.has(T), label = (id, T0 = null) => { if (T0 && !titled(T0)) return V.left.has(T0) ? 'a label of that team' : 'a label of another team'; const tk = tasks(); for (const T of tk ? tk.teams({ all: true }) : []) { const l = ((tk.ledOf(T) || {}).labels || []).find((x) => x.id === id); if (l) return `"${belt(l.name, 60)}"`; } return 'a label that is gone'; };
    const out = [], put = (road, s) => { const on = nowIn(a, s.line), env = { ...V, label, titled, day, when, subject, door, about: (k) => V.about(k, on) }, began = s.k ? a.begun[STORE[partsOf(s.k).head]] || null : null, x = W.sentenceOf(s, { ...env, began, call: (id, name) => V.call(on(id), name) }); road.push(publicOf(s, x, V, a)); };
    // (a cleared chat: the very key it carried on, with one other name in it. That one is «the conversation before it», and no other one that stands in such a line)
    for (const x of Object.values(a.walks).flat()) if (x.line && x.line.by.kind === 'hub' && x.line.by.id === 'clear') { const its = T.idsIn(x.set.k), on = nowIn(a, x.line); for (const k of x.line.under || []) { const had = T.idsIn(k), i = had.findIndex((id, j) => id !== its[j]); if (i < 0 || had.length !== its.length || T.withId(k, had[i], its[i]) !== x.set.k) continue; const was = on(had[i]), is = V.before.get(on(its[i])) || on(its[i]); if (was !== is) V.before.set(was, is); } }
    for (const r of roads) {
      const road = []; for (const s of r) {
        if (!s.k) { put(road, s); continue; }
        if (s.back) { const g = (a.walks[safeKey(s.k)] || [])[0], was = (g && g.line && g.set.from) || {}, is = (g && g.line && g.set.to) || {}; if (!(was.archived === true && is.archived === false)) continue; }   // (a Task Group that was put away, and is back: since then it holds again)
        const way = a.walks[safeKey(s.k)] || [], begun = a.begun[STORE[partsOf(s.k).head]] !== null, last = way[0];
        if (!last || !last.line || (last.set.to === null && !s.ended)) { put(road, { ...s, line: null, none: !begun ? 'unbegun' : last && last.line ? 'changed' : 'line' }); continue; }
        const to = s.own ? way.findIndex((x) => !x.line || x.line.by.kind !== 'hub') : -1;
        for (const [i, x] of (to < 0 ? way : way.slice(0, to + 1)).entries()) { const depth = s.depth + x.depth; put(road, { ...x, depth, ...(i ? {} : { ...(s.part ? { part: s.part } : {}), ...(s.named ? { named: true } : {}) }) }); if (!s.own && x.line && !x.line.old && !x.line.found && ['agent', 'key'].includes(x.line.by.kind) && !['saved', 'ran', 'default'].includes(x.line.how) /* (whoever opened it so gave it nothing) */ && !T.leansOn(x.line, x.set.k).length) put(road, { depth: depth + 1, none: restOf(x.set.k, x.line) }); else if (!s.own && x.line && CARRIES.includes(x.line.by.kind === 'hub' ? x.line.by.id : '') && T.partsOf(x.set.k).who === undefined && !T.leansOn(x.line, x.set.k).length) put(road, { depth: depth + 1, none: 'line' }); }
      }
      out.push(road);
    }
    return out;
  }
  /** what no line says, where an agent's act leans on nothing that stands in the book: of a team, by which right inside it; of any other Task Group, who lets it manage them */
  const restOf = (k, line = null) => { const p = partsOf(k), led = STORE[p.head] === 'task-groups' ? tasks().ledOf(p.a) : null; return led ? 'team' : STORE[p.head] === 'task-groups' ? 'groups' : p.head === 'mode' && !(line && line.by.kind === 'key') ? 'team' : 'right'; };
  /** one step as it goes out */
  function publicOf(s, x, V, a) {
    const l = s.line, out = { depth: s.depth, say: V.agent ? belt(x.say, 1200) : x.say }; if (s.part) { out.part = belt(s.part, 300); out.say += `, by the list of ${out.part}`; } if (x.whole) out.whole = true;
    if (s.k && V.keys(s.k)) out.k = s.k; if (s.none || !l) { if (s.at) out.at = s.at; if (s.none || !s.head) out.none = s.none === 'line' || NOT_RECORDED.includes(s.none) ? 'not-recorded' : s.none; return out; }
    const by = l.by, on = nowIn(a, l), whose = by.kind === 'agent' ? on(by.id) : null, seen = !whose || V.sees(whose);
    Object.assign(out, { act: l.act, at: l.at, ...(V.about(s.set.k, on) ? { from: s.set.from, to: s.set.to } : {}), by: V.agent ? { kind: by.kind, ...(whose && seen ? { name: V.call(whose, by.name).replace(/^"|"$/g, '') } : {}), ...(by.kind === 'hub' ? { id: by.id } : {}) } : { ...by, ...(whose ? { id: whose, name: nameNow(whose) || by.name } : {}) } });
    if (l.how) out.how = l.how; if (l.old) out.none = 'before'; if (l.found) out.none = 'found'; if (x.change) out.change = x.change; if (x.reason) out.why = x.reason; if (l.ask && !V.agent) out.ask = l.ask; if (s.again) out.again = s.again; return out;
  }
  const NOT_RECORDED = ['groups', 'team', 'right', 'start', 'changed', 'unsaid'];
  /** where the one asked about is now, by the door's own word: for the way to a Task Group that it is of no more */
  const at = (F) => ({ mine: (F.groups || []).map((g) => String(g.id)), cwds: F.place && F.place.cwd ? [String(F.place.cwd)] : [], host: (F.place && F.place.hostId) || null, home: tasks().homeFolder || '' });
  /** one read of the book for all the keys of some roads */
  const read = async (roads, more = {}) => {
    const keys = [...new Set(roads.flat().filter((s) => s.k).map((s) => safeKey(s.k)))], r = await book().ask('why', { ...more, keys, stores: [...new Set(Object.values(STORE))] });
    return r.ok ? r : no('not_ready', 'the record of decisions could not be read just now: ask again in a moment');
  };

  // ── the four questions ──
  const nameOfThing = (x, name) => (name && name !== x.id ? `"${belt(name, 200)}" (${belt(`${x.door}:${x.id}`, 300)})` : belt(`${x.door}:${x.id}`, 300));
  async function aboutThing(F, word, V) {
    const { l, roads } = await toThing(F, word, V, 0, []), id = idOf(F), me = V.call(id), { x } = l, thing = x ? `${x.door}:${x.id}` : '';
    // the same words for what there is not, what it never had and what it is not shown
    const none = () => no('no_such_thing', `there is no "${belt(word, 200)}" that ${me} may use, and this record has no line that ${me} ever could. A thing goes by its name, or by the word <door>:<id>`, l.dark ? { dark: l.dark } : {});
    if (!l.ok) return l.code === 'no_such_thing' ? none() : l;
    if (l.own) return { thing, holds: true, title: `${nameOfThing(x, l.name)}: ${me} ${me === 'you' ? 'have' : 'has'} that as its own`, roads: [[{ depth: 0, say: `${me} stored it ${me === 'you' ? 'yourself' : 'itself'}: nobody gave it` }]] };
    if (roads.length) {
      const team = tasks().teamsWith(F.key)[0] || '', kept = `not|${team}|`; let a = await read(roads, team ? { near: [kept], me: id } : {}); if (!a.ok) return a;
      // (what its team kept from it after that, and gave it again: since then it may, by what stood all the while)
      const since = Math.max(0, ...roads.map((r) => (r[0].k && (a.walks[safeKey(r[0].k)] || [])[0]) || {}).map((w) => (w.line ? w.line.n : 0))), its = (l.things || []).map((t) => GM.thingOf(t.door, t.resource)), ofIt = (k) => { const [, , , door, ...rest] = k.split('|'); return door === 'all' || its.includes(GM.thingOf(door, rest.join('|'))); };
      const again = a.near.filter((n) => n.set.to === null && n.line.n > since && ofIt(n.k)).sort((p, q) => q.line.n - p.line.n)[0]; if (again) { roads.push([{ depth: 0, k: again.k, ended: true }]); a = await read(roads); if (!a.ok) return a; }
      return { thing, holds: true, title: `${nameOfThing(x, l.name)}: ${me} may ${mayOf(l)}`, roads: laid(roads, a, V, me, x.door) };
    }
    const gone = await lost(F, l, V); if (!gone.roads) return gone.ok === false ? gone : none();
    const b = await read(gone.roads); return b.ok ? { thing, holds: false, title: `${nameOfThing(x, V.agent && HIDES.includes(x.door) ? '' : l.name)}: ${me} may not use it now`, roads: laid(gone.roads, b, V, me, x.door) } : b;
  }
  /** WHY IT MAY NOT USE THAT. What reached it once: an entry for itself, a share, everyone's, and one of a Task Group that it was of, each with what closed it → { roads }, {}: nothing ever did by the book, or a refusal. Asked of whoever shared it as well
   *  (`depth`, `on`: whose shares led there), for what closed that one's way closed this one's; of that one the road that was closed last is enough */
  async function lost(F, l, V, depth = 0, on = []) {
    const id = idOf(F), { x } = l, a = await read([], { near: [...l.homes.flatMap((h) => ['grant', 'except'].map((w) => `${w}|${x.door}|${h}|`)), 'lead|'], me: id, at: at(F) }); if (!a.ok) return a;
    const led = new Map(a.near.filter((n) => partsOf(n.k).head === 'lead' && n.set.to === null).map((n) => [partsOf(n.k).a, n]));   // (the teams that it led once, and leads no more)
    const whom = (n) => W.whomOf(partsOf(n.k).who), its = a.near.filter((n) => { if (partsOf(n.k).head === 'lead' || carried(n)) return false; const w = whom(n); return w.kind === 'everyone' || ((w.kind === 'conversation' || w.kind === 'member') && w.id === id) || (w.kind === 'group' && !!n.way) || (w.kind === 'post' && (led.has(w.team) || (!V.agent && tasks().teamsWith(F.key).includes(w.team)))); }).sort((p, q) => q.line.n - p.line.n);
    const before = (n) => { const w = whom(n); return w.kind === 'post' && led.has(w.team) && led.get(w.team).line.n > n.line.n ? led.get(w.team) : null; }, seen = its.filter((n) => !V.agent || whom(n).kind !== 'post' || before(n)), gives = (n) => partsOf(n.k).head === 'grant';   // (what whoever leads has is told to whoever leads, or led while it stood)
    if (!depth && V.agent && HIDES.includes(x.door) && !seen.some((n) => gives(n) && whom(n).kind !== 'everyone' && partsOf(n.k).resource === x.id)) return {};   // (one chat of an account it had: whether that chat is there is not its to hear)
    const out = seen.filter((n) => !gives(n) && n.set.to !== null && !(n.way && n.way.k)), stands = seen.filter((n) => gives(n) && n.set.to !== null), went = out.length ? [] : seen.filter((n) => gives(n) && n.set.to === null).slice(0, 1), mine = [...out, ...went, ...stands].slice(0, NEAR_MAX);
    if (!mine.length) return {};
    for (const n of mine) if (n.way && whom(n).kind === 'group') V.left.add(whom(n).id);
    const over = await Promise.all(mine.map(async (n) => [{ depth, k: n.k, ended: true }, ...(gives(n) && n.set.to !== null ? await whyNot(F, l, n, V, depth, on, out.length > 0, before(n)) : [])])), b = await read(over); if (!b.ok) return b;
    // (what was taken back is why, but where something that stands was closed later than that)
    const shut = over.map((r, i) => Math.max(stands.includes(mine[i]) ? 0 : mine[i].line.n, ...r.slice(1).map((s) => { const w = s.k ? (b.walks[safeKey(s.k)] || [])[0] : null; return w && w.line ? w.line.n : 0; }))), last = Math.max(0, ...shut.filter((n, i) => stands.includes(mine[i])));
    if (depth) return { roads: [over[shut.indexOf(Math.max(...shut))]] };
    return { roads: over.filter((r, i) => !(mine[i] === went[0] && went[0].line.n < last)) };
  }
  /** VibeSpace's own step that carried it on, as the chat of whoever shared it was cleared: it stands under the other name, so nothing was taken */
  function carried(n) {
    if (n.set.to !== null || n.line.by.kind !== 'hub' || !CARRIES.includes(n.line.by.id)) return false; const p = partsOf(n.set.k), w = W.whomOf(p.who);
    return w.kind === 'member' && n.line.sets.some((s) => { const q = partsOf(s.k), v = s.to !== null && q.head === p.head && q.door === p.door && q.resource === p.resource ? W.whomOf(q.who) : null; return !!v && v.kind === 'member' && v.team === w.team && v.id === w.id; });
  }
  /** WHY AN ENTRY THAT STANDS BY THE BOOK LETS IT IN NO MORE, by the door's own reasons → its steps */
  async function whyNot(F, l, n, V, depth, on, left, was = null) {
    const w = W.whomOf(partsOf(n.k).who), v = n.set.to && typeof n.set.to === 'object' ? n.set.to : {}, ends = Array.isArray(v.scopes) && v.scopes.length ? v.scopes.map((s) => s.until) : [v.until], of = (none) => [{ depth: depth + 1, none }], by = (k) => [{ depth: depth + 1, k, ended: true }];
    if (left) return of('out'); if (w.kind === 'group' && n.way && n.way.k) return by(n.way.k);   // (what its team keeps from it is kept of the team's own alone)
    if (l.kept && (w.kind === 'group' || w.kind === 'member')) { const k = withheld(F, l); return k ? [{ depth: depth + 1, k }] : of('line'); }
    if (ends.every((t) => typeof t === 'number' && t <= Date.now())) return of('over');
    if (w.kind === 'member') {
      const from = keyIn(w.from, w.team), here = (k) => !!k && tasks().teamsWith(k).includes(w.team), went = !here(F.key) ? await outOf(w.team, idOf(F)) : here(from && from.key) ? null : await outOf(w.team, w.from); if (went) return by(went); if (!here(F.key)) return of('unsaid');   // (a share ends with the place of either of the two)
      const f = from ? await factsOf(from.key, { webuiId: from.webuiId }) : null, h = f && f.ok ? lets(`${l.x.door}:${l.x.id}`, f.facts) : null, who = `${w.from} ${l.x.door}:${l.x.id}`; if (!h || (h.ok && h.hits.length)) return of('giver-gone');
      const up = h.ok && !on.includes(who) && depth + 2 < DEPTH ? await lost(f.facts, h, V, depth + 2, [...on, who]) : {}; return [...of('giver-lost'), ...(up.roads ? up.roads[0] : [])];
    }
    if (w.kind === 'group') return of('unsaid'); return was ? by(was.k) : of(w.kind === 'post' ? 'not-lead' : 'unsaid');
  }
  /** how that one came to be of the Task Group no more: the last word of its place there, or of the mark that holds it out → its key, or null */
  async function outOf(group, id) {
    const a = await read([], { near: [`in|${group}|`, `out|${group}|`], me: id }); if (!a.ok) return null;
    const l = a.near.filter((n) => (partsOf(n.k).head === 'out') === (n.set.to !== null)).sort((p, q) => q.line.n - p.line.n || (partsOf(p.k).head === 'out' ? -1 : 1))[0]; return l ? l.k : null;
  }
  /** what of the team's record keeps it from that one (src/team-record.js notFor) → its key in the book, or null */
  const withheld = (F, l) => tasks().teamsWith(F.key).flatMap((id) => ((tasks().ledOf(id) || {}).notFor || []).map((r) => ({ id, r }))).filter(({ r }) => r.shares === undefined && sameConversation(r.key, F.key) && (r.all || l.things.some((t) => GM.thingOf(t.door, t.resource) === GM.thingOf(r.door, r.resource)))).map(({ id, r }) => TT.notKey(id, r))[0] || null;
  const mayOf = (l) => (l.x.door === 'channel-reach' ? (l.x.sends || l.hits.some((h) => h.entry.authority === 'send') ? 'send there' : 'use it') : l.x.door === 'exit' ? (/:run$/.test(l.x.id) ? 'run commands there' : 'go out to the internet through it') : 'use it');

  /** A RIGHT INSIDE A TEAM (`manage:<right>`): the team's own record says whether it has it and by which rows (src/team-rights.js), the book who gave each of them, over whom, and by which right */
  async function aboutRight(F, word, V) {
    const me = V.call(idOf(F)), tk = tasks(), id = tk.teamsWith(F.key)[0] || null, said = word.replace(/^manage:/i, '').trim().toLowerCase(), act = Object.hasOwn(SAME, said) ? SAME[said] : said; if (!id) return no('no_team', `${me} ${are(me)} in no team, and such a right is one inside a team`);
    const team = tk.ledOf(id), S = RIGHTS.standing(team, tk.get(id).sessions || []), is = S.at(F.key), cid = TT.mid(F.key), does = RIGHTS.DOES[act], may = does ? S.has(is, act) : null, thing = `manage:${act}`; if (!does) return no('no_such_thing', `there is no right "${belt(said, 40)}" in a team: ${Object.keys(RIGHTS.DOES).map((a) => `manage:${a}`).join(', ')}`);
    const over = (word1) => `${does}${/(?:of|to|from|about|with|archive)$/.test(does) ? ` ${word1}` : ''} in ${V.group(id)}`, leads = { depth: 0, head: 'whoever leads a team has that right' };
    // …by the label that it leads (src/team-labels.js): `own`, over whoever else stands in it
    const here = tk.get(id).sessions || [], own = is && is !== S.lead && LAB.ACTS.includes(act) ? S.places.find((p) => p.lead === is) || null : null, byOwn = () => [{ depth: 0, head: 'whoever leads a label of a team has that right in it' }, { depth: 1, k: K.labelLead(id, own.id, cid) }], under = async () => read([[{ k: K.labelLead(id, own.id, cid) }]], { whole: [`in|${id}|`, `under|${id}|`, `label|${id}|`], me: cid });
    if (may) {
      let mine1 = []; if (own && (TO_NOBODY.includes(act) || own.reach.some((x) => x !== is))) { const x = await under(); if (!x.ok) return x; const l = (x.walks[safeKey(K.labelLead(id, own.id, cid))] || [])[0], first = l && l.line && !TO_NOBODY.includes(act) ? TT.firstUnder(id, LAB.treeOf(team, here, sameConversation), own, is, x.near, l.line.n) : null; mine1 = [[...byOwn(), ...(first ? [{ depth: 1, k: first }] : [])]]; }
      const roads = is === S.lead ? [[leads, { depth: 1, k: K.lead(id, cid) }]] : [...mine1, ...S.rowsOf(is).filter((r) => r.act === act && r.stands !== false).flatMap((r) => TT.keysOf(id, { ...r, to: is })).slice(0, ROADS_MAX).map((k) => [{ depth: 0, k }])], still = !!team.labels && !!RIGHTS.standing({ ...team, lead: null }, here).has(is, act) /* (from a label's place it holds while nobody leads the team as well) */, L = is === S.lead || !S.lead ? '' : still ? '' : K.lead(id, TT.mid(S.lead)), a = await read(L ? [...roads, [{ depth: 0, k: L }]] : roads); if (!a.ok) return a;
      // (while nobody led the team it gave nothing, nor over whoever led it: the act that made this one the lead gave it back, where no road names that act already)
      const led = L ? (a.walks[safeKey(L)] || [])[0] : null, past = led && led.line ? led.line.sets.filter((s) => partsOf(s.k).head === 'lead' && s.to === null).map((s) => nowIn(a, led.line)(partsOf(s.k).rest)) : [], over1 = S.rowsOf(is).filter((r) => r.act === act);
      const n = led && led.line && !led.line.old && !led.line.found && led.set.to !== null && (!past.length || (over1.length && over1.every((r) => Array.isArray(r.over) && r.over.length && r.over.every((k) => past.includes(TT.mid(k)))))) ? led.line.n : 0, rows = roads.map((r) => a.walks[safeKey(r[r.length - 1].k)] || []);
      if (n && rows.some((r) => r[0] && r[0].line && r[0].line.n < n) && !rows.flat().some((s) => s.line && s.line.n === n)) roads.push([{ depth: 0, k: L }]);
      return { thing, holds: true, title: `${thing}: ${me} may ${over('others')}`, roads: laid(roads, a, V, me) };
    }
    // nobody leads: what it was given stands, and gives nothing till somebody does
    /** …by its label, in which nobody else stands now: who let it lead there, and how the last one went (`x`: what the book says of who is in the team, and of its labels) */
    const empty = (x) => { const left = own ? TT.leftUnder(id, LAB.treeOf(team, here, sameConversation), own, cid, x.near) : null; return own ? [[...byOwn(), { depth: 1, head: 'nobody else stands in that label now' }, ...(left ? [{ depth: 2, k: left, ended: true }] : [])]] : []; };
    const has = S.lead ? [] : S.rowsOf(is).filter((r) => r.act === act).flatMap((r) => TT.keysOf(id, { ...r, to: is })).slice(0, ROADS_MAX);
    if (has.length) {
      const x = await read([], { whole: [`lead|${id}|`, ...(own ? [`in|${id}|`, `under|${id}|`, `label|${id}|`] : [])], me: cid }); if (!x.ok) return x; const gone = x.near.filter((n) => partsOf(n.k).head === 'lead' && n.set.to === null).sort((p, q) => q.line.n - p.line.n)[0], roads = [...empty(x), ...has.map((k) => [{ depth: 0, k }, { depth: 1, head: team.labels ? 'nobody leads the team now, so what hangs on its lead gives nothing until somebody does' : 'nobody leads the team now, so nobody has a right in it until somebody does' }, ...(gone ? [{ depth: 2, k: gone.k, ended: true }] : [])])], b = await read(roads);
      return b.ok ? { thing, holds: false, title: `${thing}: ${me} may not ${over('anybody')} now`, roads: laid(roads, b, V, me) } : b;
    }
    // …or it reaches nobody: whoever it is over is in the team no more, or leads it. One that it had besides, and that went since, comes first
    const mine = S.lead && is !== S.lead ? S.rowsOf(is).filter((r) => r.act === act) : [], keys = is && is === S.lead ? [K.lead(id, cid)] : mine.flatMap((r) => TT.keysOf(id, { ...r, to: is })).slice(0, ROADS_MAX);
    if (keys.length || own) {
      const all = is === S.lead || mine.some((r) => r.over === 'team'), whom = new Set(mine.flatMap((r) => (Array.isArray(r.over) ? r.over : [])).map((k) => TT.mid(k))), x = await read([], { near: [`right|${id}|${act}|`, ...(LAB.ACTS.includes(act) ? [`label-lead|${id}|`] : [])], whole: [`in|${id}|`, ...(own ? [`under|${id}|`, `label|${id}|`] : [])], me: cid }); if (!x.ok) return x;
      const last = (fn) => x.near.filter((n) => n.set.to === null && fn(n)).sort((p, q) => q.line.n - p.line.n)[0], gone = last((n) => partsOf(n.k).head === 'in' && partsOf(n.k).rest !== cid && (all || whom.has(partsOf(n.k).rest))), went = last((n) => (partsOf(n.k).head === 'label-lead' || n.k.split('|')[4] === cid) && !(n.line.by.kind === 'hub' && CARRIES.includes(n.line.by.id)));
      const stand = keys.map((k) => [...(is === S.lead ? [leads] : []), { depth: is === S.lead ? 1 : 0, k }, { depth: 1, none: 'alone' }, ...(gone ? [{ depth: 2, k: gone.k, ended: true }] : [])]), roads = [...(went && went.line.n > (gone ? gone.line.n : 0) - 1 ? [[{ depth: 0, k: went.k, ended: true }]] : []), ...empty(x), ...stand], b = await read(roads);
      return b.ok ? { thing, holds: false, title: `${thing}: ${me} may not ${over('anybody')} now`, roads: laid(roads, b, V, me) } : b;
    }
    // it may not. What it had once, by the book: the last right that went, or that it led the team
    const a = await read([], { near: [`right|${id}|${act}|`, `lead|${id}|`, ...(LAB.ACTS.includes(act) ? [`label-lead|${id}|`] : [])], me: cid }); if (!a.ok) return a;
    const went = a.near.filter((n) => n.set.to === null && (['lead', 'label-lead'].includes(partsOf(n.k).head) || n.k.split('|')[4] === cid)).sort((p, q) => q.line.n - p.line.n)[0]; if (!went) return no('no_such_thing', `${me} may not ${over('anybody')}, and this record has no line that ${me} ever could`);
    const roads = [[...(partsOf(went.k).head === 'lead' ? [leads] : []), { depth: partsOf(went.k).head === 'lead' ? 1 : 0, k: went.k, ended: true }]], b = await read(roads); return b.ok ? { thing, holds: false, title: `${thing}: ${me} may not ${over('anybody')} now`, roads: laid(roads, b, V, me) } : b;
  }
  /** WHAT WAS DECIDED OF ITS TEAM, AND OF IT THERE (`team:lead`, `team:limits`, `team:hold`, `team:material`): who leads and who said so; each limit; whether it is on hold; what it is told of the team's material */
  async function aboutTeam(F, word, V) {
    const me = V.call(idOf(F)), tk = tasks(), id = tk.teamsWith(F.key)[0] || null, what = word.slice(5).trim().toLowerCase(), thing = `team:${what}`, cid = TT.mid(F.key); if (!id) return no('no_team', `${me} ${are(me)} in no team`);
    const team = tk.ledOf(id), raw = tk.get(id).led, own = `${V.group(id)}`, answer1 = async (title, keys, { holds = true, ended = false, beside = [] } = {}) => { const roads = [...keys.slice(0, ROADS_MAX).map((k) => [{ depth: 0, k, ...(ended ? { ended: true } : {}) }]), ...beside], a = await read(roads); return a.ok ? { thing, holds, title, roads: laid(roads, a, V, me) } : a; };
    /** …what stood once and is over: the last line of it, where there is one */
    const over = async (title, near, none, whole = false) => { const a = await read([], { ...(whole ? { whole: near } : { near }), me: cid }); if (!a.ok) return a; const last = a.near.filter((n) => n.set.to === null).sort((p, q) => q.line.n - p.line.n)[0]; return last ? answer1(title, [last.k], { holds: false, ended: true }) : { thing, holds: false, title, roads: [[{ depth: 0, say: none, none: 'not-recorded' }]] }; };
    if (what === 'lead') { const C = team.lead ? V.call(conversationOf(team.lead)) : ''; return team.lead ? answer1(`${C} ${C === 'you' ? 'lead' : 'leads'} ${own}`, [K.lead(id, TT.mid(team.lead))]) : over(`nobody leads ${own} now`, [`lead|${id}|`], W.NONE.line, true); }
    if (what === 'label') { const m = team.members.find((x) => x.lid && sameConversation(x.key, F.key)), l = m && (team.labels || []).find((x) => x.id === m.lid); return l ? answer1(`${me} ${me === 'you' ? 'stand' : 'stands'} under the label "${belt(l.name, 60)}" of ${own}`, [K.under(id, cid), ...(l.lead ? [K.labelLead(id, l.id, TT.mid(l.lead))] : []), K.label(id, l.id)]) : over(`${me} ${me === 'you' ? 'stand' : 'stands'} under no label of ${own}`, [`under|${id}|`], `this record has no line that ${me} ever did`); }
    if (what === 'limits') return answer1(`the limits of ${own}: at most ${team.limits.most} members`, Object.keys(TT.trailPart(raw, id)).filter((k) => partsOf(k).head === 'limit'));
    if (what === 'hold') { const h = TR.heldOf(raw, tk.get(id).sessions || [], [F.key], Date.now()), late = h ? null : TR.holds(raw).find((x) => sameConversation(x.key, F.key)); if (late) { const r = [[{ depth: 0, k: K.hold(id, cid) }, { depth: 1, none: 'over' }]], a = await read(r); return a.ok ? { thing, holds: false, title: `${me} ${are(me)} on hold no more`, roads: laid(r, a, V, me) } : a; } return h ? answer1(`${me} ${are(me)} on hold ${h.until ? `until ${when(h.until)}` : 'until somebody lifts it'}`, [K.hold(id, cid)]) : over(`${me} ${are(me)} not on hold`, [`hold|${id}|`], `this record has no line that ${me} ever ${me === 'you' ? 'were' : 'was'}`); }
    if (what === 'material') { const c = TR.toldOf(raw, tk.get(id).sessions || [], [F.key]); return c ? answer1(`${me} ${are(me)} told ${c.off ? 'nothing' : 'a part'} of the material of ${own} by ${me === 'you' ? 'yourself' : 'itself'}`, [K.told(id, cid)]) : over(`${me} ${are(me)} told all of the material of ${own}`, [`told|${id}|`], 'nobody chose otherwise by this record'); }
    if (Object.hasOwn(VAL.SAID, what)) {   // (what the layers of its team let it have, or what was picked for it alone: src/team-values.js)
      const here = tk.get(id).sessions || [], tree = LAB.treeOf(team, here, sameConversation), m = tree.ones.find((x) => sameConversation(x.key, F.key)) || { lid: null }, x = ['money', 'many', 'below', 'models'].includes(what) ? VAL.atLayer(tree, m.lid, what) : VAL.hasOf(tree, m.key, what), said = VAL.SAID[what];
      // (a mode that the person picked in its own window stands over all of these, and has no row among them: the line of that mode says who)
      const hand = what === 'mode' ? yourModes(id)[m.key] : null; if (hand && !(x && x.word.at0 === 'own' && x.word.by === TREE_YOU)) return answer1(`${said} for ${me} in ${own}: ${belt(hand, 80)}, picked for it by hand, and that stands`, [K.mode(cid)]);
      if (!x) return over(`${said} for ${me}: nobody set anything of it in ${own}`, [`team-value|${id}|`], 'by this record nobody did'); const at0 = x.word.at0, place = (p) => (p === 'you' || p === 'team' ? p : LAB.placeOf(p));
      const keyAt = (w) => (at0 === 'own' ? K.value(id, cid, what, VAL.pickedBy(w.by)) : K.value(id, place(at0), what === 'model' ? 'models' : what, place(w.place)));
      return answer1(`${said} for ${me} in ${own}: ${belt(VAL.valueSaid(what, x.v), 300)}`, [keyAt(x.word), ...(at0 !== 'own' && at0 !== 'team' && m.lid ? [K.under(id, cid)] : [])],   // (…and who put it under that label)
        { beside: (x.over || []).map((w) => [{ depth: 0, head: `it stands over ${belt(VAL.valueSaid(at0 === 'own' || what !== 'model' ? what : 'models', w.v), 300)}, which holds again once the user takes theirs back:` }, { depth: 1, k: keyAt(w) }]) });
    }
    if (what === 'pay') {   // (src/team-pay.js; before there was such a right it was a word of the limits)
      const r = PAY.coverOf(team, F.key, { agent: F.key.slice(0, F.key.indexOf(':')), is: sameConversation }), on = 'on accounts billed by use', who = r && r.to === PAY.TEAM ? `whoever is in ${own}` : me; if (r && PAY.isOut(r, F.key, sameConversation)) return answer1(`${me} may spend nothing ${on} in ${own}: the user keeps it from what whoever is in it may spend`, [K.teamPay(id, cid), K.teamPay(id, PAY.TEAM)]); const own1 = [K.teamPay(id, cid)], held = PAY.heldBy(team, F.key, { agent: F.key.slice(0, F.key.indexOf(':')), is: sameConversation });
      if (r && r.off) return answer1(r.shut === 'none' ? `${me} may spend nothing ${on} in ${own}: the user said so` : `${me} may spend nothing ${on} in ${own}: it went out of the team with an amount of its own, and that ended there; the user says anew what it may spend`, own1); if (!r) return over(held ? `${me} may spend nothing ${on} in ${own} by itself` : `nobody said in ${own} what ${me} may spend ${on}: nothing is counted or stopped there, and it runs on one only where the user puts it, or its pool goes over to one`, [`team-pay|${id}|`], held ? 'what it might was taken back' : 'by this record nobody let it');
      return r.old ? answer1(`${who} may spend ${on}, with no limit and no end: that was allowed in the advanced options, before there was an amount to it`, PAY.oldOf(team.limits).map((a) => K.limit(id, `agent:${a}`))) : answer1(`${who} may spend ${on}: ${PAY.said(r, when)}`, [K.teamPay(id, r.to === PAY.TEAM ? r.to : cid)]);
    }
    return no('no_such_thing', `there is no "${belt(word, 60)}": team:lead, team:label, ${Object.keys(VAL.SAID).map((k) => `team:${k}`).join(', ')}, team:pay, team:limits, team:hold, team:material`);
  }

  async function aboutMode(F, V) {
    const cid = idOf(F), hit = F.live ? liveOf(cid) : null, s = hit && hit.s, ran = s ? null : await lastMode(F.key).catch(() => null), unheard = s ? s.mode === 'terminal' || modeNotRead(s) : ran === false, now = unheard ? null : s ? s._permissionMode || '' : ran, me = V.call(cid), k = K.mode(cid);   // (a key pressed in a terminal changes the mode, and VibeSpace does not hear it: nobody says then in which one it runs)
    const a = await read([[{ depth: 0, k }]], { said: K.answer(cid) }); if (!a.ok) return a;
    const way = a.walks[k] || [], last = way[0] && way[0].line ? way[0] : null, says = last ? (last.set.to && last.set.to.mode) || '' : null, free = s && typeof steps === 'function' ? steps(s) : false;
    const [road] = last ? laid([[{ depth: 0, k }]], a, V, me) : [[]], next = !s && !!last && last.line.how === 'next' && !last.again, differs = now !== null && says !== null && says !== now && !next;
    if (differs || !last) road.unshift({ depth: 0, k: V.keys(k) ? k : undefined, none: 'not-recorded', say: differs ? `in "${belt(now || 'the mode of its own settings', 60)}" since, and no line says by whom; the last one is:` : W.NONE.line });
    const named = (m) => (m ? `"${belt(m, 60)}"` : 'the mode of its own settings'), is = me === 'you' ? 'you run in' : s ? `${me} runs in` : `${me} does not run now; it ran last in`;
    const dark = `in which mode ${me} ${s ? (me === 'you' ? 'run' : 'runs') : 'ran last'} VibeSpace cannot tell${s && s.mode !== 'terminal' ? '' : ': it does not hear of one that is changed in a terminal'}. ${last ? 'The last that it knows of:' : ''}`.trim();
    return { thing: 'mode', holds: !!s, mode: unheard ? null : now === null ? says : now, title: unheard ? dark : `${is} ${now === null && says === null ? 'a mode that is not known' : named(now === null ? says : now)}${next && says !== now ? `, and from its next start on in ${named(says)}` : ''}${free ? ': it asks about nothing' : ''}`, roads: [road],
      ...(a.said.length ? { answers: a.said.slice(0, ANSWERS_MAX).map((x) => ({ depth: 1, say: W.answerOf(x, { ...V, call: (id, name) => V.call(nowIn(a, x.line)(id), name) }), at: x.line.at, said: x.set.to.said, ...(x.set.to.tool ? { tool: x.set.to.tool } : {}), ...(x.set.to.programs ? { programs: x.set.to.programs } : {}) })) } : {}) };
  }
  async function aboutGroup(F, G, V) {
    const id = idOf(F), me = V.call(id), roads = groupAt(G) ? intoGroup(F, G, V, 0, me) : []; if (roads === null) return no('not_ready', 'who is in what cannot be told right now: ask again in a moment');
    if (roads.length) { const a = await read(roads); if (!a.ok) return a; return { thing: `group:${G}`, holds: true, title: `${me} ${are(me)} in ${V.group(G)}`, roads: laid(roads, a, V, me) }; }
    const a = await read([], { group: G, me: id, at: at(F) }); if (!a.ok) return a; if (!a.way) return no('no_such_thing', `there is no Task Group "${belt(G, 120)}" that ${me} ${are(me)} in, or ever ${me === 'you' ? 'were' : 'was'} by this record`);
    V.left.add(G); const way = [[a.way.k ? { depth: 0, k: a.way.k, ended: true } : { depth: 0, none: 'changed' }]], b = await read(way); return b.ok ? { thing: `group:${G}`, holds: false, title: `${me} ${are(me)} not in ${V.group(G).startsWith('"') ? V.group(G) : 'that Task Group'}`, roads: laid(way, b, V, me) } : b;
  }

  /** `who`: whom it is told to (viewer) → the answer, with `text` for an agent's command */
  async function answer(key, webuiId, thing, V) {
    const t = String(thing || '').trim(); if (!t) return no('what_missing', 'say what: a thing by its name or its word, mode, group:<id>, manage:<right>, or team:lead');
    const tk = tasks(); if (!tk || tk.isHeldUnread()) return no('TASK_GROUPS_UNREAD', tk ? tk.unreadRefusal('where a right comes from') : 'the Task Groups are not read yet: ask again in a moment');
    const f = await factsOf(key, { webuiId }); if (!f.ok) return f.code === 'list_paused' ? no('not_ready', f.error) : no('no_member', f.error || 'there is no such conversation');
    const r = t === 'mode' ? await aboutMode(f.facts, V) : /^group:/.test(t) ? await aboutGroup(f.facts, t.slice(6).trim(), V) : /^manage:/i.test(t) ? await aboutRight(f.facts, t, V) : /^team:/i.test(t) ? await aboutTeam(f.facts, t, V) : await aboutThing(f.facts, t, V); if (r.ok === false) return r;
    const title = V.agent ? belt(r.title, 1200) : r.title; return { ok: true, ...r, title, text: W.textOf({ title, roads: r.roads, answers: r.answers || [], when }) };
  }

  // ── one at a time, and the same one once ──
  const asked = new Map(); let line = Promise.resolve();
  function once(id, fn) {
    if (asked.has(id)) return asked.get(id); if (asked.size >= 20) return Promise.resolve(no('not_ready', 'too many are asking at this moment: ask again in a moment'));
    const p = line.then(fn).catch((e) => (e && (e.paused === true || ['TASK_GROUPS_UNREAD', 'vault_locked'].includes(e.code)) ? no(['TASK_GROUPS_UNREAD', 'vault_locked'].includes(e.code) ? e.code : 'not_ready', belt(e.message, 700)) : Promise.reject(e))).finally(() => asked.delete(id)); line = p.catch(() => { }); asked.set(id, p); return p;
  }
  /** THE PERSON'S PAGE asks of one conversation */
  const whyPerson = ({ key, webuiId = '', thing } = {}) => (typeof key !== 'string' || !key ? Promise.resolve(no('no_member', 'say which conversation (key=<backend>:<id>)')) : once(JSON.stringify(['person', key, webuiId, thing]), () => answer(key, String(webuiId || ''), thing, viewer({ agent: false, here: new Set(), groups: new Set(), may: () => true }))));
  /** AN AGENT asks of itself, or of a member of its team (`of`) */
  function whyAgent({ thing, of = null } = {}, caller) {
    const team = mayAsk({}, caller), w = team.ok ? team.w : null, me = caller.conversationId || (caller.scope ? `webui:${caller.scope}` : ''); let key = caller.sessionKey || `webui:${caller.scope || ''}`, webuiId = caller.scope || '';
    if (of !== null) { if (!team.ok) return Promise.resolve(team.code === 'not_in_team' ? no('no_team', `${team.why}. About yourself: leave --of out`) : team); const m = mayAsk({ member: of }, caller); if (!m.ok) return Promise.resolve(m); if (m.key !== w.me) { key = m.key; webuiId = ''; } }
    const here = new Set((w ? w.here : []).map(conversationOf)), groups = new Set([...(caller.groups || []), ...(caller.inherited || [])].map((g) => String((g && g.id) || g)));
    return once(JSON.stringify(['agent', me, key, thing]), () => answer(key, webuiId, thing, viewer({ agent: true, me, here, groups, may: (id) => team.ok && mayAsk({ member: id }, caller).ok })));
  }
  return { whyPerson, whyAgent };
}

module.exports = { create };
