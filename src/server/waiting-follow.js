'use strict';
/**
 * WHAT WAITS FOR A CONVERSATION GOES ON WITH IT (row B-8893's second part, 主开发 r17058). A resume may give a conversation
 * another id. Its groups, grants, status, To-do and jobs move with it; the messages that wait for it, the deliveries the ladder
 * tries again and the wakes it is owed stood under the earlier id, where nobody reads them. This is the ONE that moves them:
 *   · which thing goes where is not said here: src/task-membership.js `heldFor` says it, for the jobs' notices as for these;
 *   · what stands where is its keeper's: `add(keeper)`, the list and the park (src/server/conversation-deliver.js) and the
 *     hand-over's marks (src/server/stash-handover.js). A keeper says what it has and moves its own;
 *   · one ask of the Task Groups' list for everything (src/server/groups-hold.js namesNow), then the moves, in one turn of the loop.
 * Every ask is about all that is here, so there is no queue of changes to lose: asking twice moves nothing twice, and what could not
 * go yet (the list not readable, a thing in somebody's hands) goes at the next ask.
 * A MOVE IS NO EVENT: it wakes nobody, posts nothing, counts nothing, and drops nothing at a bound.
 * WHERE NOBODY CAN SAY WHOSE A THING IS it stays where it is and is kept (`keeps`): no road gives it to whoever has that id now.
 * But for what its producer DATED BACK (`orAt`): where it may have that id still, it stands there as whatever is filed under it now does.
 */
const { heldFor, standsSince } = require('../task-membership.js');
const HOLD = require('./groups-hold.js');

/** `closed()`: the hub is stopping, nothing is moved any more: the next start asks */
function create({ log = () => {}, closed = () => false, soon = (fn) => { const t = setImmediate(fn); if (t && t.unref) t.unref(); return t; } } = {}) {
  // a keeper: { waiting() → [{ cid, e, key? (what stands for `e` from one ask to the next, where `e` is made for the ask), shown?, is?: 'messages' | 'wakes', went(to, at) }], moved(cids, keptCids), lifted?(), after?() }. `went` → true: it went; false: it cannot now (in somebody's hands); null: whoever filed it
  // says it stays. `lifted`: the names can be asked again; `after`: something moved, in any keeper. Both judge what is there, and so they run when this turn of the loop is over (secondHalf), never inside the hook of a change
  const keepers = [];
  const unplaced = new WeakSet();   // the changes do not show whose it is
  let placed = new WeakSet();       // …and what stands under its conversation's present id, by the last ask of everything
  let owed = false, timer = null, failed = false;   // `failed`: the last pass threw, and none has gone well since
  const cannotSay = (n) => { if (n) log(`[deliver] ${n} thing${n === 1 ? '' : 's'} that wait${n === 1 ? 's' : ''} for a conversation: what is kept of its earlier ids does not show whose ${n === 1 ? 'it is' : 'they are'}, kept under the id it was filed under`); };   // once a thing
  function add(keeper) { keepers.push(keeper); return () => { const i = keepers.indexOf(keeper); if (i >= 0) keepers.splice(i, 1); }; }
  /** what the conversations are called now, or null: not known just now (a list that cannot be asked is one that does not say) */
  function ask(list) { let now = null; try { now = HOLD.namesNow(list); } catch { now = null; } return Array.isArray(now) && now.length === list.length ? now : null; }
  /** may a thing be told from where it stands? Not while the list cannot be asked, nor behind a pass that threw: what should have moved may stand under the earlier id still, and that is somebody else's by now */
  const known = () => !failed && !!ask([]);
  /** is what was filed under `cid` at `at` still its own? false: it went on, or nobody can say just now */
  function stays(cid, at) { const f = heldFor(String(cid), { filedAt: Number(at) || 0 }), now = ask(f.asks), to = now && f.whose(now); return !!to && to.id === String(cid); }
  /** WHAT IS FILED UNDER `cid` NOW IS DATED BEHIND EVERY CHANGE OF THAT ID THE LIST KNOWS: `now`, and where the clock stands before one of them (it went back since) just after it (task-membership laterBehind).
   *  By the clock alone it would be older than a change it came after, and would go along with the one that left. A time given to a thing is never moved again (主开发 r17058 (a)); the list not readable: `now` */
  function stamp(cid, now) { const x = (ask([{ id: String(cid), at: now, behind: true }]) || [])[0]; return x ? x.at : now; }
  /** …of one id, as of `at`; null: not known */
  const nameNow = (cid, at) => { const now = ask([{ id: String(cid), at: Number(at) || 0 }]); return now ? now[0].id : null; };
  /** `change` ({ from, to, at }): the hook's own ask, in the very turn in which `from` got another id. What stands under it was filed BEFORE that, also what is dated later (the clock went back since it was
   *  filed), and goes where THAT change led, whatever else the list has: the list goes by the clock, and where that went back it has the change before what it took along, or an earlier change of this conversation
   *  after this one and would lead on along it (for a change back, to the very id that was just left), or has not kept this one at all. Dated behind what the list knows of the id it goes to (stamp), it stays there at
   *  every later ask. What had gone on BEFORE this change already (`until`: the list along the changes up to it; its move is still owed) is the list's to say, and what nobody can place stays. At any later ask nobody
   *  can tell a thing dated after the change from one of whoever opened that id again: it stays */
  const leaves = (cid, change) => !!change && cid === String(change.from), asked = (x, change) => (leaves(x.w.cid, change) ? [...x.asks, ...x.asks.map((a) => ({ ...a, until: Number(change.at) - 1 }))] : x.asks);
  function goesTo(x, now, led) {
    const n = x.asks.length, to = x.whose(now.slice(0, n)), before = now.length > n ? x.whose(now.slice(n)) : null;
    return before && before.id === x.w.cid ? led : to;
  }
  /** THE KEEPERS' SECOND HALF, when this turn of the loop is over. The hook moves what waits BEFORE it moves the grants (src/server/task-groups-wiring.js followIdChange). `after` asks each road's gate again of what has just
   *  moved: asked in the hook's own turn, under an id whose grants are still on their way, the channels' gate takes a message out and makes a receipt say that the access is gone. A turn later every row that goes along has gone. What throws
   *  there is caught there (nobody stands behind a later turn, it would end the hub) and said, and the other keepers go on */
  const second = new Set(); let halfTimer = null;
  function secondHalf(which) {
    second.add(which); if (halfTimer) return;
    halfTimer = soon(() => {
      halfTimer = null; const due = ['lifted', 'after'].filter((name) => second.has(name)); second.clear(); if (closed()) return;
      for (const name of due) for (const q of [...keepers]) if (q[name]) { try { q[name](); } catch (e) { log(`[deliver] what waits for conversations could not be looked at again after ${name === 'after' ? 'a move' : 'the Task Group list was read'} (${(e && (e.code || e.name)) || 'an error'}); the rest goes on`); } }
    });
  }
  /** A THING DATED BACK carries both times (row B-f271, 主开发 r17515; a comment filed while the names could not be asked: doc-engine standsAs): `filedAt`, when its conversation was on record under this id, and `orAt`,
   *  when its words came. By the first nobody can say whose it is (`now`, the answer for it). WHERE IT MAY HAVE THAT ID STILL it stands by the second from here on: kept by the first, no turn would ever have it
   *  → true: it is asked for once more. Behind what the list knows of that id (stamp), as whatever is filed there now: a change learned at the update may have come as late as the repair that learned it, behind
   *  the words, and by their own time alone it would be in doubt again. It may have had that id still AT THE WORDS and have left it since, by a change the list shows: by their own time it goes along with that one.
   *  Where the list shows that the one it was for has LEFT that id, and not whose it is, it stays kept and is said: whoever has that id now is another */
  const byItsWords = (cid, e, now) => {
    const at = Number(e.orAt) || 0, id = String(cid), maybe = (at && now && now.maybe) || []; if (!maybe.length) return false;
    if (maybe.includes(id)) e.filedAt = stamp(cid, at);
    else { const then = (ask([{ id, at, kept: true }]) || [])[0]; if (!then || then.maybe || then.id === id || !maybe.includes(then.id)) return false; e.filedAt = at; }
    delete e.orAt; return true;
  };
  /** ONE PASS over everything that waits → { messages, wakes, other } (how many went), or null: nothing could be asked now (owed). A pass that throws is owed too, and said once until one goes well: most are asked for by a timer or a list, where nobody would catch it. Until then nothing is handed out on a guess (known) */
  function follow(o) { try { const r = pass(o); if (r) failed = false; return r; } catch (e) { owed = true; if (!failed) log(`[deliver] what waits for conversations could not be asked whether it goes on under another id (${(e && (e.code || e.name)) || 'an error'}); it is asked again`); failed = true; return null; } }
  function pass({ say = false, change = null } = {}) {
    if (closed()) return null; let unsure = 0; const led = change ? { id: String(change.to), at: stamp(change.to, Number(change.at)) } : null;
    const all = keepers.flatMap((k) => k.waiting().map((w) => ({ k, w, ...heldFor(w.cid, w.e, { shown: w.shown !== false }) }))), out = { messages: 0, wakes: 0 };
    const now = ask(all.flatMap((x) => asked(x, change)));
    if (!now) { owed = true; return null; }
    const goes = []; let k = 0; for (const x of all) { const its = now.slice(k, k += asked(x, change).length); goes.push([x, goesTo(x, its, led), its[x.asks.length - 1]]); }
    if (goes.filter(([x, to, its]) => !to && byItsWords(x.w.cid, x.w.e, its)).length) return pass({ say, change });   // (each once: the time is gone with it)
    const lifts = owed; owed = false; placed = new WeakSet();
    const touched = new Map(keepers.map((q) => [q, { cids: new Set(), kept: new Set() }]));
    for (const [{ k: q, w }, to] of goes) {
      const t = touched.get(q), key = w.key || w.e;
      if (!to) { if (!unplaced.has(key)) { unplaced.add(key); t.kept.add(w.cid); unsure++; } continue; }
      if (unplaced.delete(key)) t.kept.add(w.cid);
      const did = to.id === w.cid ? null : w.went(to.id, to.at);
      if (did === null) placed.add(w.e);
      if (!did) continue;
      t.cids.add(w.cid); t.cids.add(to.id);
      if (w.is) out[w.is]++;
    }
    for (const [q, t] of touched) if (t.cids.size || t.kept.size) q.moved([...t.cids], [...t.kept]);
    cannotSay(unsure);
    if (lifts) secondHalf('lifted');
    if (out.messages || out.wakes) secondHalf('after');
    if (say && (out.messages || out.wakes)) log(`[deliver] conversations that go on under another id: ${out.messages} waiting message(s) and ${out.wakes} parked deliver${out.wakes === 1 ? 'y' : 'ies'} follow them`);
    return out;
  }
  /** …once this turn of the loop is over: a claim has ended, a frame came back, a list reads again */
  function followSoon() { if (timer || closed()) return; timer = soon(() => { timer = null; follow({ say: true }); }); }
  /** MAY THIS BE HANDED OUT UNDER `cid` NOW? `began`: since when the session that has that id now has run (null: none does here). What came while it ran is
   *  its own, whatever the list says. For the rest: a thing nobody could place is kept, and while the names cannot be asked everything is (never drained to a guess). One that came
   *  back from somebody's hands since the last ask is asked for here: it may be on its way to another id */
  function keeps(cid, began = null) {
    const own = (e) => began !== null && !(standsSince(e) < began);
    if (!known()) return (e) => { if (own(e)) return false; owed = true; return true; };
    const kept = (e) => {
      if (own(e) || placed.has(e)) return false;
      if (unplaced.has(e)) return true;
      const f = heldFor(cid, e), now = ask(f.asks), to = now && f.whose(now);
      if (to && to.id === String(cid)) { placed.add(e); return false; }
      if (now && !to) { if (byItsWords(cid, e, now[f.asks.length - 1])) return kept(e); unplaced.add(e); cannotSay(1); } else followSoon();
      return true;
    };
    return kept;
  }
  /** the hub's wiring (mounts-plugins-wiring, groups-hold namesOver), as the jobs' records have it: asked once that list is known at this start, again at each change of it while an ask is owed, and by
   *  the hook of an id change (`waitingFollow`, provided to conversation-ops) */
  function setNames({ first }) {
    first(() => follow({ say: true }));
    HOLD.onStoreChange(() => { if (owed) followSoon(); });
    require('./conversation-ops.js').provide({ waitingFollow: (change) => follow({ change }) });
  }
  /** `due()`: an ask of everything stands out (nothing could be asked at the last one, or one comes at the end of this turn of the loop) */
  return { add, follow, followSoon, setNames, keeps, stays, nameNow, stamp, known, due: () => owed || !!timer, notShown: (e) => unplaced.has(e) };
}

/** what a thing says of the id it stands under, for the copy that goes on in its place (a parked delivery that falls to the list, a frame's originals) */
function standsOf(e) {
  const at = Number(e && e.filedAt) || standsSince({ ...e, namedAt: 0 });
  return { ...(at ? { filedAt: at } : {}), ...(e && Number(e.orAt) > 0 ? { orAt: Number(e.orAt) } : {}), ...(e && Number(e.namedAt) > 0 ? { namedAt: Number(e.namedAt) } : {}), ...(e && e.filedFor ? { filedFor: String(e.filedFor) } : {}) };
}
/** `e` goes on under another id: since when, and the FIRST id it was filed under (its producer asks for it by that one). Its own times stay as they are */
function wentOn(e, from, at) { if (Number(at) > 0) e.namedAt = Number(at); if (!e.filedFor) e.filedFor = String(from); return e; }

module.exports = { create, standsOf, wentOn };
