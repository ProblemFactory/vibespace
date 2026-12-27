'use strict';
/**
 * THE BROWSER GOES ALONG with the conversation that begins in its window (row B-8656, part three; the owner's word, 主开发 r18314 / r18328) — PURE.
 *
 * A window's program goes on with a new conversation: a clear, a plan accepted with a fresh start, a branch. The browser that stands open there goes
 * along. Everything the hub holds of a browser is named by its KEY (`bk-<8 hex>`), so ONE fact moves, whose key it is, and the rest hangs on it.
 *
 * THE DURABLE FACT is a STEP in the window's own record: { key, from, to, at, pick, cap } (`browserWent`, the oldest first), written with the ids in one patch.
 * The bindings (src/server/browser-bindings.js), the note in the browser's folder and its row in the kept list follow it, and are made anew from it
 * at a start of the hub. So `follow` is asked as often as anybody likes: what stands already stays as it is.
 *   · the steps of a key are followed in their order, by the ids they name: two clears of one moment give the key to the last conversation, whichever
 *     of them the store knew
 *   · a key that is somebody else's by now, or a conversation that has another browser by now, is left as it is, and the answer says so
 * AND WHO HAD IT BEFORE is kept beside the bindings (`before`: conversation → [{ key, until }]): what was done in a browser is found by its key, and
 * the conversation that was left shows its own part, up to the step (`spansOf`).
 * WHAT A PERSON PICKED FOR THE ONE BEFORE STAYS ITS OWN TOO (主开发 r18415): the named profile and the number of browsers hang on the key, which is the next one's now. As they stood when
 * that one was left they are said in the step (`pick`, `cap`) and stand in its row of `before`: opened again, or forked, it has them under its new key, as a fork has its parent's
 * (`leftRef` is how a start names it where a fork names its parent's key).
 * A STEP WAITS (`waits`; 主开发 r18431) till somebody speaks to the one it leads to: a window that ends before that leaves one that nobody can open. It stands in the record, and nothing
 * follows it: the browser is the last one's that somebody spoke to, though the window has it in hand. Another one begun before that word takes the place of the one nobody spoke to.
 */
const KEY_RE = /^bk-[0-9a-f]{8}$/;
const WENT_MAX = 32;      // steps one window's record names (the oldest have long been followed)
const BEFORE_EACH = 8;    // browsers one conversation is remembered to have had before
const BEFORE_MAX = 4096;  // conversations that are remembered so: as many as have a binding
const ID_MAX = 200;
const idOk = (x) => typeof x === 'string' && x.length > 0 && x.length <= ID_MAX && !/[\u0000-\u001f]/.test(x);
const timeOf = (t) => (Number.isFinite(Number(t)) && Number(t) > 0 ? Math.round(Number(t)) : 0);
/** the pick of a key and a person's own number of its browsers, as a step or a row of `before` says them: null = none, absent = not known (its list could not be read then: what the key has now is asked) */
const pickOf = (p) => (p && typeof p === 'object' && /^bp-[0-9a-f]{8}$/.test(String(p.profileId || '')) ? { profileId: String(p.profileId), origin: /^[a-z-]{1,20}$/.test(String(p.origin || '')) ? String(p.origin) : 'conversation', at: timeOf(p.at), by: p.by === 'agent' ? 'agent' : 'user' } : null);
const picksOf = (w) => ({ ...(w.pick === null || pickOf(w.pick) ? { pick: pickOf(w.pick) } : {}), ...(w.cap === null || (Number.isInteger(w.cap) && w.cap > 0) ? { cap: w.cap } : {}) });
/** a conversation that was left, named where a start names the KEY whose pick it copies */
const leftRef = (cid) => (idOk(cid) ? `left:${cid}` : ''), leftIn = (ref) => (/^left:./.test(String(ref || '')) ? String(ref).slice(5) : '');

/** the steps `v` names, in their order; what is no step is left out. `had`: the window browsed with no browser yet, so this step stands only where `from` had that key before then (the window's start) · `waits`: nobody has spoken to `to` yet */
const wentOf = (v) => stepsOf(v).slice(-WENT_MAX);
/** …those that are followed, and the last one where it waits, or null */
const dueOf = (v) => stepsOf(v).filter((w) => !w.waits), openOf = (v) => { const [w] = Array.isArray(v) ? stepsOf(v.slice(-1)) : []; return w && w.waits ? w : null; };
/** …of several windows' records in one list: all of them */
function stepsOf(v) {
  return (Array.isArray(v) ? v : []).filter((w) => w && typeof w === 'object' && KEY_RE.test(String(w.key || '')) && idOk(w.from) && idOk(w.to) && w.from !== w.to && timeOf(w.at))
    .map((w) => ({ key: String(w.key), from: w.from, to: w.to, at: timeOf(w.at), ...(timeOf(w.had) ? { had: timeOf(w.had) } : {}), ...(w.waits === true ? { waits: true } : {}), ...picksOf(w) }));
}
/** …with one step more. No two steps of a record are of one moment: the parts of a browser's record are told apart by it (`spansOf`). One that waited is no step of its own then: that browser goes on from the one it left, as it was left */
function withStep(went, step) {
  const l = wentOf(went), open = openOf(l), last = l[l.length - (open ? 2 : 1)], { waits: _w, ...as } = open && open.key === step.key ? { ...open, to: step.to } : step; if (open) l.pop();
  return wentOf([...l, { ...as, at: Math.max(timeOf(as.at), last ? last.at + 1 : 0), ...(step.waits ? { waits: true } : {}) }]);
}

/** `before` as it may be read: conversation → [{ key, until }], the oldest first */
function beforeOf(v) {
  const out = {};
  for (const [sid, l] of Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})) {
    const rows = (Array.isArray(l) ? l : []).filter((x) => x && KEY_RE.test(String(x.key || '')) && timeOf(x.until)).map((x) => ({ key: String(x.key), until: timeOf(x.until), ...picksOf(x) }));
    if (idOk(sid) && rows.length) out[sid] = rows.slice(-BEFORE_EACH);
  }
  return out;
}
function bounded(before) {
  const all = Object.entries(before); if (all.length <= BEFORE_MAX) return before;
  const last = ([, l]) => l[l.length - 1].until;
  return Object.fromEntries(all.sort((a, b) => last(b) - last(a)).slice(0, BEFORE_MAX));
}
const holderOf = (by, key) => { for (const [sid, v] of Object.entries(by)) if (v && v.key === key) return sid; return ''; };

/**
 * THE STEPS FOLLOWED (none that waits) in the bindings' document `doc` ({ byConversation, before? }, never changed here) → { byConversation, before, changed, keys }.
 * `keys`: one row a key, { key, is, to, holder }:
 *   moved     the last conversation of its steps has it now
 *   stands    it had it already
 *   anothers  `holder`, which none of the steps names, has the key: nothing moved
 *   has-own   the last conversation has another browser by now: nothing moved
 *   new       (a first step with `had`) the start of the window had made that key: no browser stands there, and nothing goes along
 */
function follow(doc, went) {
  const by = { ...((doc && doc.byConversation) || {}) }, before = beforeOf(doc && doc.before), keys = []; let changed = false;
  const chains = new Map(); for (const w of dueOf(went).sort((a, b) => a.at - b.at)) { const l = chains.get(w.key) || []; if (!l.some((x) => x.at === w.at && x.from === w.from && x.to === w.to)) chains.set(w.key, [...l, w]); }   // (of several windows' records: in the order they were taken, whichever was read first, each of them once)
  for (const [key, steps] of chains) {
    const { to, at } = steps[steps.length - 1], named = new Set(steps.flatMap((w) => [w.from, w.to])), holder = holderOf(by, key), own = by[to] && KEY_RE.test(String(by[to].key || '')) ? String(by[to].key) : '';
    if (holder && !named.has(holder)) { keys.push({ key, is: 'anothers', to, holder }); continue; }
    if (own && own !== key) { keys.push({ key, is: 'has-own', to, holder }); continue; }
    if (steps[0].had && (!holder || (holder === steps[0].from && !(Number(by[holder].at) < steps[0].had)))) { keys.push({ key, is: 'new', to, holder }); continue; }
    if (holder !== to) { if (holder) delete by[holder]; by[to] = { key, at }; changed = true; }
    for (const w of steps) {
      const l = before[w.from] || []; if (l.some((x) => x.key === key && x.until === w.at)) continue;
      before[w.from] = [...l, { key, until: w.at, ...picksOf(w) }].sort((a, b) => a.until - b.until).slice(-BEFORE_EACH); changed = true;
    }
    keys.push({ key, is: holder === to ? 'stands' : 'moved', to, holder });
  }
  return { byConversation: by, before: bounded(before), changed, keys };
}
/** does a step of `went` lead `key` from `holder` to `sid`: the binding that is still another's is on its way then, and nothing is wrong */
function onItsWay(went, key, holder, sid) {
  const steps = dueOf(went).filter((w) => w.key === key);
  return steps.length > 0 && steps[steps.length - 1].to === sid && steps.some((w) => w.from === holder || w.to === holder);
}
/** THE PARTS OF A BROWSER'S RECORD THAT ARE `sid`'s → [{ key, from, until }], the oldest first; `from` 0 = from the beginning, `until` null = it has that browser now */
function spansOf(doc, sid) {
  const before = beforeOf(doc && doc.before), ends = new Map();
  for (const l of Object.values(before)) for (const x of l) ends.set(x.key, [...(ends.get(x.key) || []), x.until]);
  const since = (key, until) => Math.max(0, ...(ends.get(key) || []).filter((t) => t < until));
  const out = (before[sid] || []).map((x) => ({ key: x.key, from: since(x.key, x.until), until: x.until })), now = ((doc && doc.byConversation) || {})[sid];
  if (now && KEY_RE.test(String(now.key || ''))) out.push({ key: String(now.key), from: since(String(now.key), Infinity), until: null });
  return out;
}
/** …is something done at `at` in the browser of `key` (a helper's `<key>.<n>` counts as its parent's) in one of these parts → true, false, or null: none of them is of that browser. What was done in the very moment of a step belongs to the one before */
function inParts(parts, key, at) {
  const k = String(key || '').replace(/\.\d+$/, ''), its = (Array.isArray(parts) ? parts : []).filter((p) => p.key === k);
  return its.length ? its.some((p) => (!p.from || at > p.from) && (p.until === null || at <= p.until)) : null;
}
/** WHAT WAS PICKED for a conversation as its browser went along, the last time one did → { key, pick?, cap? } (`key`: the browser's, for what is absent), or null. (Whether it has another one by now is the asker's to know: a start whose
 *  pick is judged later names it by then) */
function leftPick(doc, sid) { const l = beforeOf(doc && doc.before)[sid] || [], x = l[l.length - 1]; return x ? { key: x.key, ...picksOf(x) } : null; }
module.exports = { WENT_MAX, BEFORE_EACH, BEFORE_MAX, wentOf, stepsOf, dueOf, openOf, withStep, beforeOf, follow, onItsWay, spansOf, inParts, leftPick, leftRef, leftIn };
