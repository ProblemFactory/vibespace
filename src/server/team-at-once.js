'use strict';
/**
 * AS MANY AT WORK AS WERE SET, AND A LINE FOR THE REST (PURE src/team-at-once.js says who counts and who goes). ORCH: the one keeper of who waits for room in its team.
 *   · THE GATE asks `heldNow` before every turn nobody typed (src/server/spend-guard.js) and refuses by the name `team-busy`, with a place of that conversation's own (`busy:<its key>`). Whoever keeps the words of such a turn says that it waits there (noteGateWait), and only then it stands in the line: a turn that
 *     nobody keeps holds no place.
 *   · ROOM: behind each end of a turn, each change of the team and of a value it is asked who of the line goes, and the gate says the lift of those places. The turn is asked for again by whoever kept it, through the same gate and with its other limits: nothing is begun here.
 *   · ONE THAT WAS CALLED has a minute and a half to begin, and its room is kept meanwhile: it asks at once, and may have to wait for the turn before it on its account (src/spend-authorizer.js isPictureWhy: over in 75 seconds at the latest) or for a write. What holds it longer than that, a limit or an account
 *     that cannot serve, gives its room to the next one.
 *   · ONE THAT WAS LET GO counts from that moment, until its turn is seen to run, and for two minutes at most.
 *   · IN MEMORY: a start of the hub has an empty line, and whatever is kept for such a place says so again (src/server/conversation-deliver.js) and is called in that order.
 * While the Task Groups cannot be read no number holds anybody, and the gate waits by a reason of its own (`hold-unread`, src/server/member-holds.js).
 */
const A1 = require('../team-at-once.js');
const SA = require('../spend-authorizer.js');
const { sameConversation } = require('../task-membership.js');

const CALL_MS = 90e3, OUT_MS = 2 * 60e3, LOOK_MS = 30e3, PLACE = 'busy:';
const placeOf = (key) => `${PLACE}${key}`, keyOfPlace = (p) => (String(p).startsWith(PLACE) ? String(p).slice(PLACE.length) : null);

/**
 * @param {object} o
 * @param {() => object|null} o.tasks      the Task Group store
 * @param {() => Iterable<[string, object]>} o.sessions   the live conversations
 * @param {(s: object, id?: string) => string|null} o.keyOf
 * @param {(s: object) => string} o.turnOf   does its turn run (src/server/turn-facts.js)
 */
function create({ tasks, sessions = () => [], keyOf = () => null, turnOf = () => 'idle', steady = () => performance.now(), callMs = CALL_MS, outMs = OUT_MS, lookMs = LOOK_MS, log = () => { }, gateFree = (places) => require('./spend-guard.js').noteGateFree(['team-busy'], Date.now(), places), onLine = () => { } }) {
  const line = new Map(), out = new Map(); let clock = null, closed = false;   // key → { called: since when | null }, in the order they came (who goes first: src/team-at-once.js inOrder) · key → { hold, at }
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };
  const names = (s, cid) => [cid, s && keyOf(s), s && s._webuiId ? `webui:${s._webuiId}` : null].filter(Boolean).map(String);
  /** the team of one that a layer binds → { T, key, tree } | null */
  function teamOf(mine) { const tk = store(); if (!tk || !mine.length) return null; for (const T of new Set(mine.flatMap((k) => tk.teamsWith(k)))) { const t = tk.get(T); if (!A1.bounds(t.led)) continue; const key = (t.sessions || []).find((x) => mine.some((k) => sameConversation(x, k))); if (key) return { T, key, tree: A1.treeOf(tk.ledOf(T), t.sessions || [], sameConversation) }; } return null; }
  /** who runs now, by the name its team has for it */
  function atWork(tree) { const on = []; for (const [id, s] of sessions()) if (turnOf(s) === 'running') { const mine = names(s, null).concat(`webui:${id}`), m = tree.ones.find((x) => mine.some((k) => sameConversation(x.key, k))); if (m) { on.push(m.key); out.delete(m.key); } } const t = steady(); for (const [k, x] of out) if (t - x.at > outMs) out.delete(k); return new Set([...on, ...tree.ones.map((x) => x.key).filter((k) => out.has(k))]); }
  const told = (keys) => { const tk = store(); if (!tk) return; for (const T of new Set(keys.flatMap((k) => tk.teamsWith(k)))) onLine(T); };   // (the pages show who waits)
  const inLine = (tree, more = null) => A1.inOrder(tree, [...line.keys(), ...(more && !line.has(more) ? [more] : [])].filter((k) => tree.ones.some((x) => x.key === k)));

  /** MAY A TURN THAT NOBODY TYPED BEGIN THERE NOW → null, or { place, n, works, where: the layer that is full, in words, ahead: how many wait before it } */
  function heldNow(session, cid) {
    const t = teamOf(names(session, cid)); if (!t) return null; const works = atWork(t.tree); if (works.has(t.key)) return null;   // (its own turn runs: nothing begins there)
    const l = inLine(t.tree, t.key), { goes, full } = A1.whoGoes(t.tree, { works, line: l }); if (goes.has(t.key)) return null;
    const x = full.get(t.key); return { place: placeOf(t.key), n: x.n, works: x.works, where: A1.layerName(t.tree, x.id), ahead: l.indexOf(t.key) };
  }
  /** its words are kept for that room: now it stands in the line */
  function waits(places) { const its = []; for (const p of [].concat(places || [])) { const k = keyOfPlace(p); if (k === null || closed) continue; const had = line.get(k); if (had) had.called = null; else { line.set(k, { called: null }); its.push(k); } } soon(); if (its.length) told(its); }
  /** the gate said yes */
  function went(session, cid, hold) { const t = teamOf(names(session, cid)); for (const k of t ? [t.key] : names(session, cid)) if (line.delete(k)) told([k]); if (t) out.set(t.key, { hold: hold || null, at: steady() }); }
  /** something else holds it now (`why`): a wait of moments keeps its place, any other gives it to the next one */
  function leaves(session, cid, why) { if (!line.size || SA.isPictureWhy(why) || why === 'ledger-unwritten') return; for (const k of [...line.keys()]) if (names(session, cid).some((n) => sameConversation(n, k))) { line.delete(k); told([k]); soon(); } }
  /** …and that turn began, or it never did */
  function noted(hold) { for (const x of out.values()) if (hold && x.hold === hold) x.at = steady(); }
  function back(hold) { for (const [k, x] of out) if (hold && x.hold === hold) { out.delete(k); soon(); } }
  /** a turn ended: also one so short that nobody saw it run */
  function ended(session) { let was = false; for (const k of out.keys()) if (names(session, null).some((n) => sameConversation(n, k))) { out.delete(k); was = true; } if (was || line.size) soon(); }

  let due = false;
  function soon() { if (due || closed || !line.size) return; due = true; setImmediate(() => { due = false; try { look(); } catch (e) { log(`who of a team goes next could not be asked (${(e && (e.code || e.name)) || 'an error'})`); } }); }
  /** WHO OF THE LINE GOES NOW: each is called once. One whose team says no number any more, or that is in none, goes at once */
  function look() {
    if (closed || !line.size) return arm(); const tk = store(); if (!tk) return arm(); const now = steady(), call = [], seen = new Set(), left = [];
    for (const [k, x] of line) if (x.called !== null && now - x.called >= callMs) { line.delete(k); left.push(k); }
    for (const k of [...line.keys()]) {
      if (seen.has(k)) continue; const t = teamOf([k]); if (!t) { line.delete(k); seen.add(k); call.push(k); left.push(k); continue; }
      const l = inLine(t.tree), works = atWork(t.tree), { goes } = A1.whoGoes(t.tree, { works, line: l.filter((x) => !works.has(x)) }); for (const x of l) { seen.add(x); const row = line.get(x); if (!row) continue; if (works.has(x)) { line.delete(x); call.push(x); left.push(x); } else if (goes.has(x) && row.called === null) { row.called = now; call.push(x); } else if (!goes.has(x)) row.called = null; }
    }
    if (call.length) gateFree(call.map(placeOf)); if (left.length) told(left); arm();
  }
  /** a later look, while somebody waits: for a call that nobody took, and for an end that nobody told of */
  function arm() { if (clock) { clearTimeout(clock); clock = null; } if (closed || !line.size) return; const now = steady(), calls = [...line.values()].filter((x) => x.called !== null).map((x) => x.called + callMs - now); clock = setTimeout(() => { clock = null; look(); }, Math.max(5, Math.min(lookMs, ...calls))); clock.unref?.(); }

  /** who waits in a team, in order → [key]; who counts as at work there is the page's own to see */
  function lineOf(T) { const tk = store(), t = tk && tk.get(T); if (!t || !line.size) return []; const here = t.sessions || [], its = [...line.keys()].map((k) => here.find((x) => sameConversation(x, k))).filter(Boolean); return its.length > 1 ? A1.inOrder(A1.treeOf(tk.ledOf(T), here, sameConversation), its) : its; }
  function stop() { closed = true; if (clock) clearTimeout(clock); clock = null; line.clear(); out.clear(); }
  return { heldNow, waits, went, leaves, noted, back, ended, moved: soon, look, lineOf, stop };
}
let installed = null;
const install = (one) => { installed = one || null; return installed; }, current = () => installed;
module.exports = { create, install, current, placeOf, CALL_MS, OUT_MS };
