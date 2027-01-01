'use strict';
/**
 * WHAT EACH CONVERSATION THAT RUNS HERE DOES NOW, TOLD TO THE PAGES THAT SHOW IT (the owner, 2026-12-31: «写着5个在忙，打开之后又不知道是哪5个… 可以采集对应对话的真正的状态»; the states: PURE ../conv-now.js).
 * Read out of the conversation itself: its turn (./turn-facts.js), what it stands still for, and for whom (./team-approvals.js stands), and the end of its list, by the reading that the talk with a team has at its foot (../talk-said.js nowOf). A list begins with the hub, so no history is loaded for it.
 *   watch    a page says that it shows states, and gets all of them at once; from then on what moved, at most every TELL_MS and only where the word is another. A hub that nobody looks at costs one look at a set for each change of a chat.
 *   heard    one change of a chat's list, or of its turn: that one is read again with the next telling, and nobody else is · `sees`: …or of what its list sees of it, which no card shows
 * HELPERS THAT WORK ON AFTER ITS TURN (Claude's go on behind it, and it says «idle» only once they are through: its turn has its result by then, src/message-manager.js `_turnLive`) are told by the program's own word (`helpersNow`); of one that says none, nothing is said.
 * Of a terminal the hub reads nothing here: what its program says of itself is on its row (../terminal-says.js), and the page's verdict takes it.
 */
const SAID = require('../talk-said.js');
const { turnOf, turnKnown } = require('./turn-facts.js');
const standsOf = (s) => require('./team-approvals.js').current().stands(s);   // what of it waits for the person, and what for its lead

/**
 * WHAT IT DOES NOW, by the end of its list and by its program's own word → nowOf's answer. The one reading for a list of conversations (here) and for the foot of a talk (./team-said.js). WHAT IS SEEN IS SAID, AND WHAT IS NOT SEEN IS NOT GUESSED (主开发 r19864):
 *   a step that runs        by its card. Of several at once the newest that runs still: one that ended beside it ends nothing
 *   writes, thinks, works   by what the program's list sees of it just now (`seesNow` of each normalizer: a text or a thought whose pieces come, a tool's input that is written out); nothing seen: «on», it works. That a whole text or thought was the last card is no sign of it
 *   helpers                 in its turn: a helper's card, or a call of its own that waits for them · behind its turn: while its program says that some work on (`helpersNow`). One that lists none: nothing is said of them
 * A HUB THAT BEGAN ANEW has an empty list of each chat, and its program went on: what stood open then is in its wrapper's own file (`restored`), and counts until its program says another thing
 */
function nowIn(s, fold, { works, asks = [] }) {
  const mm = s._normalizer, kept = s._nowKept || NONE, still = asks.filter((a) => !skippedIn(s, a)).pop(), n = SAID.nowOf(fold, { works, waits: still ? still.at : 0 }); if (n.does === 'you') return n; if (works && kept.asks.length) return { ...n, does: 'you', at: null };
  const left = works ? null : asks.filter((a) => skippedIn(s, a) && a.at >= ((fold.turns[fold.turns.length - 1] || {}).at || 0)).pop(); if (left) return { does: 'you', since: left.at, at: left.at, left: true };   // (`left`: its turn is over and the question stands: src/conv-now.js)
  if (!works && kept.left.length) return { does: 'you', since: null, at: null, left: true }; if (!works && still) return { does: 'you', since: still.at, at: still.at, left: true };   // (a helper that works on behind the turn asks: the turn's own are over with it)
  if ((!works || mm._turnLive === false) && (mm.helpersNow?.() ?? kept.helpers) > 0) return { ...n, does: 'helpers' };
  if (!works) return n; const step = stepOn(mm.messages, mm._turnStartPending), sees = mm.seesNow?.() || null;
  return step && sees !== 'thinks' && sees !== 'writes' && (step.does !== 'helpers' || !sees) ? { ...n, ...step } : { ...n, does: sees || 'on' };   // (what it does itself goes before what runs on beside it: a helper, a command that it left open)
}
const NONE = Object.freeze({ helpers: null, asks: Object.freeze([]), left: Object.freeze([]) });
/** …what its wrapper's file (`side`) says of it as the hub's start reads it, by its program's own row (src/harnesses/now-from.js `kept`) */
function restored(s, side) { const H = require('../harnesses/index.js'), of = s.backend || 'claude', kept = side && H.has(of) ? (H.get(of).nowFrom || {}).kept : null; s._nowKept = kept ? { ...NONE, ...kept(side), on: turnOf(s) !== 'idle' } : null; }
/** …and a question of those is settled by the record that names it, in whichever program's way; each of its turn's own is over with that turn, and one that was left out with the next */
function settled(s, m) {
  const k = s._nowKept; if (!k || !(k.asks.length || k.left.length)) return; const p = m && m.payload, id = m && (m.kind === 'permission_resolved' ? m.requestId : m.type === 'server_request_resolved' ? p && p.id : null), on = turnOf(s) !== 'idle', but = (l) => (id == null ? l : l.filter((x) => x !== String(id)));
  k.asks = on ? but(k.asks) : []; k.left = on && !k.on ? [] : but(k.left); k.on = on;
}
/** ONE THAT STANDS STILL FOR NOBODY: a program that cannot ask in the middle of its turn (Antigravity) leaves the step out, goes on, and its card offers to run it after all. While that turn runs it says what it does; once it is over, what was left out in it waits for the person, till they answer or the next turn begins */
const skippedIn = (s, a) => { const id = a.msgId || a.card, m = id ? s._normalizer.messageIndex?.get(id) : null; return isSkipped(m); }, isSkipped = (m) => !!(m && m.permission && m.permission.skipped);
/** the newest step of the turn at the end of a list that runs still → { does, at } | null */
function stepOn(l, none = false) {
  if (!none) for (let i = l.length - 1, n = 0; i >= 0 && n < CARDS; i--, n++) { const c = l[i]; if (c.role === 'user' && c.turnStart !== false && !c.midTurn && !isResult(c)) return null; if (c.role === 'tool' && !isSkipped(c) && !SAID.isDone(c)) return { does: { helper: 'helpers', command: 'runs' }[SAID.kindOf(c)] || 'works', at: Number(c.ts) || null }; if (c.turnStart === true) return null; }   // (a turn that the program began itself has no card of a person's; `none`: it has none at all yet)
  return null;
}
const isResult = (c) => Array.isArray(c.content) && c.content.some((b) => b && b.type === 'tool_result');

const TELL_MS = 1000, CARDS = 80, AT_ONCE = 12;   // the pages are told at most so often · so many cards of the end are read · so many conversations in one turn of the loop

/** `sessions()`: what runs here, id → session · `keyOf(session)`: the name its row has on the page's list · `nextOf(session)`: when it goes on by an appointment of its own (./goes-on-at.js), null: there is none */
function create({ sessions, keyOf, nextOf = () => null, now = () => Date.now(), later = setTimeout, warn = () => {} }) {
  const looks = new Set(), said = new Map(), moved = new Map(); let due = false;
  /** → { does, at, next?: it rests till then } | null: nobody can say it here */
  function read(id, s) {
    const l = s && s.mode === 'chat' && s._normalizer && s._normalizer.messages; if (!Array.isArray(l) || !turnKnown(s)) return null;
    const on = turnOf(s) !== 'idle', fold = SAID.of(l.length > CARDS ? l.slice(-CARDS) : l), { asks, lead } = standsOf(s); if (!on && fold.open) SAID.over(fold, (fold.turns[fold.turns.length - 1] || {}).seen || now());
    if (on && lead) return { does: 'lead', at: lead }; const n = nowIn(s, fold, { works: on, asks }), next = n.does === 'rests' ? nextOf(s) : null; return { does: n.does, at: (on || n.left ? n.at : null) || n.since || null, ...(n.left ? { left: true } : {}), ...(next ? { next } : {}) };
  }
  function look(id, s) { try { const key = keyOf(s); return key ? [key, read(id, s)] : null; } catch (e) { warn(`[conv-now] what a conversation does was not read (${(e && (e.code || e.name)) || 'an error'})`); return null; } }
  const send = (ws, msg) => { if (ws.readyState === 1) try { ws.send(JSON.stringify({ type: 'conv-now', ...msg })); } catch { /* (its close takes it off) */ } };
  /** all of them, some at a time */
  async function all() { const out = {}; let n = 0; for (const [id, s] of sessions()) { if (++n % AT_ONCE === 0) await new Promise(setImmediate); const x = look(id, s); if (x && x[1]) { out[x[0]] = x[1]; if (!moved.has(id)) said.set(x[0], JSON.stringify(x[1])); } }   // (one that moved a moment ago is told to the other pages yet: written down here, they never would be)
    return out; }
  async function watch(ws, on) {
    if (!on) { looks.delete(ws); if (!looks.size) { said.clear(); moved.clear(); } return; }
    if (!looks.has(ws)) { looks.add(ws); ws.once('close', () => { void watch(ws, false); }); } send(ws, { whole: true, states: await all() });
  }
  function heard(id, s) { if (!looks.size || !s) return; moved.set(id, s); if (!due) { due = true; const t = later(tell, TELL_MS); t?.unref?.(); } }
  /** a job changed: whoever is told to go on at an hour is asked again, for that job may be called off, or set for another one */
  function jobMoved() { if (looks.size && [...said.values()].some((is) => is.includes('"next":'))) for (const [id, s] of sessions()) if ((said.get(keyOf(s)) || '').includes('"next":')) heard(id, s); }
  function tell() {
    due = false; const states = {}; for (const [id, s] of [...moved]) { moved.delete(id); const x = look(id, s), is = x && JSON.stringify(x[1]); if (x && said.get(x[0]) !== is) { said.set(x[0], is); states[x[0]] = x[1]; } }
    if (Object.keys(states).length) for (const ws of looks) send(ws, { states });
  }
  const it = { watch, heard, jobMoved, read, tell, looked: () => looks.size > 0 }; up = it; return it;
}
/** did the turn that is ending take a step (a command, a file, a helper)? null: nobody can say it here, a terminal or a chat without a list */
function acted(s) { const l = s && s.mode === 'chat' && s._normalizer && s._normalizer.messages; if (!Array.isArray(l) || !l.length) return null; const t = SAID.of(l.length > CARDS ? l.slice(-CARDS) : l).turns.pop(); return t ? t.steps > 0 : null; }
let up = null; const current = () => up;
/** WHAT A LIST SEES OF IT MOVES WITHOUT A CARD OF ITS OWN (a thought begins, a tool's input is written out, a helper ends behind the turn): asked behind every live record of a chat (./session-stdout.js helpersFor), and told where the word is another and a page looks */
const sights = new WeakMap();   // session → what its list saw last
function sees(id, s, m = null) {
  settled(s, m);
  const said = require('./team-said.js').current(), mm = s._normalizer; if (!mm) return; if (!(up?.looked() || said?.looked())) { sights.delete(s); return; }   // (a page that looks later is told all anew: what was seen before it is nothing it knows)
  const k = s._nowKept || NONE, is = `${mm.seesNow?.()} ${mm.helpersNow?.()} ${k.asks.length} ${k.left.length}`; if (sights.get(s) === is) return; sights.set(s, is); up?.heard(id, s); said?.heard(id, s, null);
}
module.exports = { create, current, acted, nowIn, sees, restored, TELL_MS, CARDS };
