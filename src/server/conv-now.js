'use strict';
/**
 * WHAT EACH CONVERSATION THAT RUNS HERE DOES NOW, TOLD TO THE PAGES THAT SHOW IT (the owner, 2026-12-31: «写着5个在忙，打开之后又不知道是哪5个… 可以采集对应对话的真正的状态»; the states: PURE ../conv-now.js).
 * Read out of the conversation itself: its turn (./turn-facts.js), what it stands still for (../helper-ask.js chipAsksOf), and the end of its list, by the reading that the talk with a team has at its foot (../talk-said.js nowOf). A list begins with the hub, so no history is loaded for it.
 *   watch    a page says that it shows states, and gets all of them at once; from then on what moved, at most every TELL_MS and only where the word is another. A hub that nobody looks at costs one look at a set for each change of a chat.
 *   heard    one change of a chat's list, or of its turn: that one is read again with the next telling, and nobody else is
 * HELPERS THAT WORK ON AFTER ITS TURN (Claude's go on behind it, and it says «idle» only once they are through: its turn has its result by then, src/message-manager.js `_turnLive`) are told by the program's own list of what runs behind (src/message-manager.js `_bgTasks`); a program that lists none says nothing of them, and then nothing is said.
 * Of a terminal the hub reads nothing here: what its program says of itself is on its row (../terminal-says.js), and the page's verdict takes it.
 */
const SAID = require('../talk-said.js');
const { turnOf, turnKnown } = require('./turn-facts.js');
const { chipAsksOf } = require('../helper-ask.js');

const TELL_MS = 1000, CARDS = 80, AT_ONCE = 12;   // the pages are told at most so often · so many cards of the end are read · so many conversations in one turn of the loop

/** `sessions()`: what runs here, id → session · `keyOf(session)`: the name its row has on the page's list · `nextOf(session)`: when it goes on by an appointment of its own (./goes-on-at.js), null: there is none */
function create({ sessions, keyOf, nextOf = () => null, now = () => Date.now(), later = setTimeout, warn = () => {} }) {
  const looks = new Set(), said = new Map(), moved = new Map(); let due = false;
  /** helpers and workflows of its own that work on now, by its program's word */
  const helped = (s) => { const l = s._normalizer._bgTasks; return Array.isArray(l) && l.some((t) => /^(agent|workflow)$/.test(String(t.type || ''))); };
  /** → { does, at, next?: it rests till then } | null: nobody can say it here */
  function read(id, s) {
    const l = s && s.mode === 'chat' && s._normalizer && s._normalizer.messages; if (!Array.isArray(l) || !turnKnown(s)) return null;
    const on = turnOf(s) !== 'idle', fold = SAID.of(l.length > CARDS ? l.slice(-CARDS) : l), asks = chipAsksOf(s); if (!on && fold.open) SAID.over(fold, (fold.turns[fold.turns.length - 1] || {}).seen || now());
    const n = SAID.nowOf(fold, { works: on, waits: asks.length ? asks[asks.length - 1].at : 0 }), does = n.does !== 'you' && (!on || s._normalizer._turnLive === false) && helped(s) ? 'helpers' : n.does, next = does === 'rests' ? nextOf(s) : null; return { does, at: (on ? n.at : null) || n.since || null, ...(next ? { next } : {}) };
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
  function tell() {
    due = false; const states = {}; for (const [id, s] of [...moved]) { moved.delete(id); const x = look(id, s), is = x && JSON.stringify(x[1]); if (x && said.get(x[0]) !== is) { said.set(x[0], is); states[x[0]] = x[1]; } }
    if (Object.keys(states).length) for (const ws of looks) send(ws, { states });
  }
  const it = { watch, heard, read, tell }; up = it; return it;
}
/** did the turn that is ending take a step (a command, a file, a helper)? null: nobody can say it here, a terminal or a chat without a list */
function acted(s) { const l = s && s.mode === 'chat' && s._normalizer && s._normalizer.messages; if (!Array.isArray(l) || !l.length) return null; const t = SAID.of(l.length > CARDS ? l.slice(-CARDS) : l).turns.pop(); return t ? t.steps > 0 : null; }
let up = null; const current = () => up;
module.exports = { create, current, acted, TELL_MS, CARDS };
