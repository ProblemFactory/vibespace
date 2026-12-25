// pool-restart-scenes.mjs — WHAT THE SUITES OF A POOL's RESTART SHARE (B-4b27; lane lg-store-writes): scripts/test-pool-restart-gaps.mjs (a turn that began while the restart waited) and scripts/test-pool-restart-asks.mjs (who
// moves one that waits) were one file, which stood over ten seconds (主开发 r17232). A guard that answers, the lines of a conversation, ten minutes gone by as a fact, a restart that gives way to a turn, a conversation whose process holds
// its member, the words of who asks again, and the red copies, which the slow twins alone load and run. The world: pool-press-world.mjs. NOT a test-*.mjs: the tier census would demand a tier.
import { anchored } from '../scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from '../mutant-copy.mjs';
import { REPO, ENG, nextSid, onFbRec } from './pool-press-world.mjs';
export const RED = process.env.POOL_RESTART_REDS === '1';   // the red copies: loaded and run by the slow twin alone; their anchors are counted here too
/** the red copies of one suite, by the name of its folder: `engX` one fault, `twoFaults` two, `red` a scene run on one (null in the fast row, where the anchors alone are counted) */
export const redsOf = (name) => { const M = mutantCopies(name, REPO), loaded = (text, tag) => (RED ? M.load('src/server/usage-pool-engine.js', text, tag) : null);
  return { engX: (from, to, why, tag) => loaded(anchored(ENG, from, to, why), tag), twoFaults: (one, two, tag) => loaded(anchored(anchored(ENG, ...one), ...two), tag), red: (f, ...a) => (RED ? f(...a) : null) }; };
export const NONE = 150;   // nothing is to come: how long that is looked at (what is to come is waited for much longer, and a red copy's own act too)
export const until = async (w, f, ms = 3000) => { for (let t = 0; t < ms && !f(); t += 25) await w.settle(); return f(); };
export const linesOf = (w, sid) => w.cards.filter((c) => c.sid === sid && !c.text.includes(' can serve again — ')).map((c) => c.text);   // of its restart: that a member it left has room again is another matter
export const guardOf = (w, answer = () => ({ ok: true })) => { const asked = []; w.eng.spendGuard.authorize = (o) => { asked.push(o.reason); return answer(o); }; w.eng.spendGuard.note = w.eng.spendGuard.release = () => { }; return asked; };
/** the clocks of ten minutes that are set from here on, held in hand → `back`: time runs as it did, and how many were set; `over`: they are over */
export const tenMinutes = () => { const held = [], set = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => (ms > 59e4 && ms < 61e4 ? (held.push(f), { unref() { } }) : set(f, ms, ...a)); return { back: () => { globalThis.setTimeout = set; return held.length; }, over: () => held.forEach((f) => f()) }; };
export const NEXT = 'The pool asks again on its next pass.', FEW = 'The pool asks again in a few minutes.', LIMIT = 'The pool asks again when the conversation meets a usage limit. To move it now, end it and resume it.';
export const LAST = 'It is not asked again: end the conversation and resume it to move it.', NOBODY = 'Nothing asks again by itself: press again in a while.', SAYS = [NEXT, FEW, LIMIT, LAST, NOBODY];
export const at = async (ms, f) => { const clock = Date.now; Date.now = () => clock() + ms; try { return await f(); } finally { Date.now = clock; } };   // that much time gone by, as a fact and not a wait
/** each of these restarts gets its place in the hub's line and gives way to a turn that began since, and that turn is over then → the clocks of those that are kept */
export const givesWay = async (w, road, ask, ss) => {
  const open = road.shut(), taken = (s) => s._heldRestartAskedAt > 0; await ask(); if (!(await until(w, () => ss.every(taken)))) throw new Error('NOT FORMED: its place is taken');
  const clocks = tenMinutes(); try { for (const s of ss) s._isStreaming = true; open(); if (!(await until(w, () => !ss.some(taken)))) throw new Error('NOT FORMED: it gave way to the turn'); await w.settle(); } finally { clocks.n = clocks.back(); } for (const s of ss) s._isStreaming = false; return clocks;
};
/** a conversation whose process holds the fallback provider's member (its key rides in its start), its pool's link on Member A: where a plain restart takes it */
export const onHeld = (w, road, extra = {}) => { const s = onFbRec(w, nextSid(), { fromModel: 'sonnet' }); Object.assign(s, { clients: new Map() }, extra); if (road) road.w = w; return s; };
