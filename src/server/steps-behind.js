'use strict';
/**
 * steps-behind.js — THE STEPS OF A CONVERSATION, TOLD BEHIND ITS WINDOW's FIRST ANSWER (主开发 r19447, row B-512b; lane lg-vault-file) ⇒ kb-file-structure «THE LAST SCREEN FIRST».
 *
 * A window's answer waits for no look through the whole file (src/session-store.js `_stepsDue`): it says `stepsDue` and brings no list. Once it is sent the look goes, ONE CONVERSATION AFTER THE OTHER, so that eight windows of a desktop do not
 * have the reader's workers read eight files at once while their cards are still asked for: the one asked for last goes first, for a person has just opened it; one whose pages are all gone is not read; and one that takes long (a storage that does not answer) is left to itself, and the next begins. The list goes out as the word every
 * page knows, `todos`, with `late: true`: it is no news, so a strip that a person has put away stays away.
 * WHAT WAS SAID MEANWHILE COUNTS MORE: the agent wrote its steps anew while the look was on its way, or the chat was cleared. The older list is not told behind that word; a window that came after it, and was told that they are looked for, hears it at once.
 * But one step ticked off is said with those alone that the loaded part of the file knows (src/message-manager.js _emitHarnessTodos): the file is read on to its end, and its list is told where it is the longer one and holds all that was said.
 */
const { stepsHome } = require('../session-store.js');

const out = new WeakMap();   // a conversation → { said: the list its agent wrote since the look was asked for, told: the promise below }
const TURN_MS = 10000;   // how long the next one waits for a look at most
const line = [];
let busy = false;
async function goOn() {
  if (busy) return;
  busy = true;
  try {
    while (line.length) {
      let t = null;
      await Promise.race([line.pop()(), new Promise((r) => { t = setTimeout(r, TURN_MS); })]);
      clearTimeout(t);
    }
  } finally { busy = false; }
}
const tell = (session, todos) => { session._normalizer._emit({ op: 'meta', subtype: 'todos', data: todos, late: true }); };
const nobody = (session) => session.clients instanceof Map && !session.clients.size;
/** `list` is `said` and more: it has each step of it, as far along. A step of the Task tools is said live by its number and its name («#7 Write the log», src/message-manager.js), and the file's list has the name alone */
const isStep = (a, b) => b.status === a.status && (b.content === a.content || b.content === String(a.content).replace(/^#\d+ /, ''));
const holds = (list, said) => said.length > 0 && Array.isArray(list) && list.length > said.length && said.every((a) => list.some((b) => isStep(a, b)));

/** `read` = the look itself → the steps, or null: nobody can say. → a promise: were the pages told of what it found? */
function behind(session, read = stepsHome) {
  if (!session || !session._normalizer) return Promise.resolve(false);
  const was = out.get(session);
  if (was) {
    if (was.said) tell(session, was.said);
    const at = line.indexOf(was.turn); if (at >= 0) line.push(...line.splice(at, 1));   // still in the line: a person has opened it once more
    return was.told;
  }
  const w = { said: null, told: null, turn: null };
  const hear = (op) => { if (op && op.op === 'meta' && op.subtype === 'todos' && op.late !== true) w.said = op.data; };
  session._normalizer.onOp(hear);   // (a list drawn anew takes its listeners along: src/normalizers.js)
  const look = async () => {
    try {
      let todos = nobody(session) ? null : await read(session);
      if (w.said && w.said.length && todos) todos = await read(session, true);
      if (!Array.isArray(todos) || !session._normalizer || (w.said && !holds(todos, w.said))) return false;
      tell(session, todos);
      return true;
    } catch (e) { console.warn(`[steps] the look behind a window's answer failed: ${(e && e.code) || 'an error'}`); return false; }
    finally { out.delete(session); session._normalizer?.offOp(hear); }
  };
  w.told = new Promise((r) => { line.push(w.turn = () => look().then(r)); });
  out.set(session, w);
  goOn();
  return w.told;
}

module.exports = { behind };
